import { randomBytes } from 'node:crypto';
import type { Database, Queryable } from './database';
import { hashPassword, hashToken, HttpError } from './security';

/**
 * Administrator-issued account recovery (finding L-02).
 *
 * There was no recovery path of any kind, against a fifteen-character password minimum.
 * The only remedy for a forgotten password was hand-editing a scrypt hash into the
 * database, which does not scale past the first cohort.
 *
 * Why an administrator issues the token instead of the participant receiving an email:
 * no address in this system has ever been verified. Registration does not confirm one,
 * so an emailed reset link would travel to an address nobody proved they control — which
 * would be a weaker position than having no reset at all. The administrators here already
 * approve every account by hand and know the participants personally, so handing over a
 * token in person or over WhatsApp is stronger identity evidence than an email round
 * trip, and it works on launch day with no mail infrastructure.
 *
 * Nothing below is coupled to that decision. `issueResetToken` returns a token and says
 * nothing about how it travels; adding a delivery function later is an addition, not a
 * change to the schema or to this module.
 */

/**
 * How long an issued token stays valid.
 *
 * Short, because the delivery channel is a person: the administrator is expected to hand
 * it over immediately, not to sit on it. A token that outlives the conversation it was
 * created for is a standing key to somebody's account.
 */
export const RESET_TOKEN_TTL_MINUTES = 30;

export interface IssuedReset {
  /** The plaintext token. Returned exactly once, never stored, never logged. */
  token: string;
  expiresAt: string;
}

/**
 * Issues a reset token for an account, superseding any token issued before it.
 *
 * The delete-then-insert is what enforces "one live token per account": the unique key on
 * `account_id` would otherwise reject the second issue outright, and leaving both alive
 * would mean an administrator who reissues a token has quietly left the first one working.
 */
export async function issueResetToken(tx: Queryable, accountId: string, issuedBy: string): Promise<IssuedReset> {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000);
  await tx.query('DELETE FROM password_resets WHERE account_id = ?', [accountId]);
  await tx.query('DELETE FROM password_resets WHERE expires_at <= UTC_TIMESTAMP(3)');
  await tx.query(
    `INSERT INTO password_resets(token_hash, account_id, issued_by, expires_at)
     VALUES (?, ?, ?, UTC_TIMESTAMP(3) + INTERVAL ? MINUTE)`,
    [hashToken(token), accountId, issuedBy, RESET_TOKEN_TTL_MINUTES]);
  return { token, expiresAt: expiresAt.toISOString() };
}

/**
 * Redeems a token, sets the new password and ends every session on the account.
 *
 * The sessions go because a reset is frequently prompted by exactly the situation where
 * somebody else is holding a live session — a shared machine, a borrowed phone, a
 * suspected compromise. Leaving those alive would make the reset cosmetic.
 *
 * Every failure answers with the same message. Distinguishing "no such token" from
 * "expired" from "already used" would turn this endpoint into an oracle for guessing
 * whether a given token ever existed.
 */
export async function consumeResetToken(db: Database, token: string, password: string): Promise<string> {
  const failure = new HttpError(400, 'This reset link is not valid. Ask an administrator for a new one.');
  if (!/^[a-f0-9]{64}$/.test(token)) throw failure;
  // Hashing before the transaction keeps the ~270 ms scrypt derivation outside the row
  // lock; a reset is not hot, but holding a lock across it for no reason is careless.
  const passwordHash = await hashPassword(password);
  return db.transaction(async tx => {
    const { rows } = await tx.query<{ account_id: string }>(
      `SELECT account_id FROM password_resets
       WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE`,
      [hashToken(token)]);
    const accountId = rows[0]?.account_id;
    if (!accountId) throw failure;
    // Deleted, not marked used: the row's only purpose is to authorise this one call, and
    // a consumed row that lingers is a replay waiting for a bug in the status check.
    await tx.query('DELETE FROM password_resets WHERE token_hash = ?', [hashToken(token)]);
    await tx.query('UPDATE accounts SET password_hash = ? WHERE id = ?', [passwordHash, accountId]);
    await tx.query('DELETE FROM sessions WHERE account_id = ?', [accountId]);
    await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES (?,'account.password_reset_completed',?)",
      [accountId, accountId]);
    return accountId;
  });
}
