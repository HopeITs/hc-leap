import type { Migration } from './types';

const TABLE = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

/**
 * Single-use, expiring password reset tokens.
 *
 * Finding L-02: there was no way to recover an account at all — no reset flow, no
 * recovery mail and no administrator path while registration enforces a password
 * minimum. The only remedy for a forgotten password was someone writing a scrypt hash
 * into `accounts` by hand.
 *
 * Recovery is administrator-issued rather than emailed because no address in this system
 * was ever verified: registration does not confirm one, so a mailed reset link would go
 * to an address nobody proved they own. An administrator who already approved the
 * account issues a token and delivers it out of band. Nothing here is coupled to that
 * choice — adding an email sender later means calling it with the same token, not
 * changing this table.
 *
 * The token is stored as a SHA-256 digest for the same reason session tokens are: a
 * database dump, a backup or a stray log line must not hand anyone a working key. The
 * unique key on `account_id` keeps at most one live token per account, so issuing a new
 * one supersedes the last rather than leaving both open.
 */
export const passwordResets: Migration = {
  version: '0005',
  supersededChecksums: ['45c4f70701377f046ee88bcc19226c183023a157963e936bd9071e6acb36ea35'],
  name: 'password_resets',
  statements: [
    `CREATE TABLE password_resets (
      token_hash CHAR(64) NOT NULL,
      account_id CHAR(36) NOT NULL,
      issued_by CHAR(36) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      expires_at DATETIME(3) NOT NULL,
      PRIMARY KEY (token_hash),
      UNIQUE KEY password_resets_account_idx (account_id),
      KEY password_resets_expiry_idx (expires_at),
      CONSTRAINT password_resets_account_fk FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE,
      CONSTRAINT password_resets_issuer_fk FOREIGN KEY (issued_by) REFERENCES accounts(id) ON DELETE CASCADE
    ) ${TABLE}`,
  ],
};
