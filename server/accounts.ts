import { randomBytes, randomUUID } from 'node:crypto';
import type { LeaderProfile, UserRole } from '../src/types';
import type { AuthSession, RegisterInput } from '../src/types/auth';
import type { Database, Queryable } from './database';
import { hashPassword, hashToken, HttpError, registrationSchema } from './security';
import { calculateProfileCompleteness } from '../src/utils/completeness';

export interface AccountRow {
  id: string; email: string; username: string; password_hash: string; name: string; surname: string;
  city: string; role: UserRole; status: AuthSession['status']; is_owner: boolean;
}
export function sessionFor(account: AccountRow): AuthSession {
  return { profileId: account.id, email: account.email, username: account.username,
    fullName: `${account.name} ${account.surname}`, role: account.role, city: account.city,
    status: account.status, isAdmin: account.status === 'Approved' && ['master_admin', 'system_admin'].includes(account.role),
    loginTimestamp: new Date().toISOString() };
}
export async function createSession(tx: Queryable, accountId: string, oldToken?: string) {
  const token = randomBytes(32).toString('hex');
  if (oldToken) await tx.query('DELETE FROM sessions WHERE token_hash = $1', [hashToken(oldToken)]);
  await tx.query('DELETE FROM sessions WHERE expires_at <= NOW()');
  await tx.query("INSERT INTO sessions(token_hash, account_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '8 hours')", [hashToken(token), accountId]);
  return token;
}
export async function findSession(db: Queryable, token?: string): Promise<AuthSession | null> {
  if (!token) return null;
  const result = await db.query<AccountRow>(`SELECT a.* FROM accounts a JOIN sessions s ON a.id = s.account_id
    WHERE s.token_hash = $1 AND s.expires_at > NOW() AND a.status <> 'Rejected'`, [hashToken(token)]);
  return result.rows[0] ? sessionFor(result.rows[0]) : null;
}
export async function registerAccount(db: Database, input: RegisterInput, oldToken?: string, bootstrapOwner = false) {
  const value = registrationSchema.parse(input);
  const passwordHash = await hashPassword(value.password);
  const id = randomUUID();
  const timestamp = new Date().toISOString();
  const role = bootstrapOwner ? 'master_admin' : value.role;
  const status = bootstrapOwner ? 'Approved' : 'Pending Approval';
  const profile: LeaderProfile = {
    id, name: value.name, surname: value.surname, fullName: `${value.name} ${value.surname}`,
    fatherName: '', motherName: '', birthLocation: '', birthDate: '', gender: value.gender ?? 'Male',
    address: '', city: value.city, email: value.email, mobileWhatsapp: value.mobileWhatsapp ?? '',
    nationalId: '', photo: '', role, status, group: '',
    completionPercentage: 0, createdAt: timestamp, updatedAt: timestamp,
  };
  profile.completionPercentage = calculateProfileCompleteness(profile);
  try {
    return await db.transaction(async tx => {
      const { rows } = await tx.query<AccountRow>(`INSERT INTO accounts
        (id,email,username,password_hash,name,surname,role,city,status,is_owner)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
        [id,value.email,value.username,passwordHash,value.name,value.surname,role,value.city,status,bootstrapOwner]);
      await tx.query('INSERT INTO profiles(id,data) VALUES ($1,$2)', [id, JSON.stringify(profile)]);
      const token = bootstrapOwner ? '' : await createSession(tx, id, oldToken);
      await tx.query("INSERT INTO audit_events(actor_id,action,target_id) VALUES ($1,'account.register',$1)", [id]);
      return { session: sessionFor(rows[0]), profile: { ...profile, revision: 1 }, token };
    });
  } catch (error) {
    if ((error as { code?: string }).code === '23505') throw new HttpError(409, 'That email or username is already registered.');
    throw error;
  }
}
