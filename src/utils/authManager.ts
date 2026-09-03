import type { UserRole } from '../types';
import type { AuthResult, AuthSession, RegisterInput } from '../types/auth';
import { apiRequest } from './apiClient';
export type { AuthSession, AuthResult, RegisterInput } from '../types/auth';

// Display cache only. All authority comes from the HTTP-only server session.
let currentSession: AuthSession | null = null;
export function getCurrentSession(): AuthSession | null { return currentSession; }
export async function refreshCurrentSession(): Promise<AuthSession | null> {
  // Retire only obsolete authentication material; participant records are not silently deleted or imported.
  for (const key of ['leap_registered_accounts_v2','leap_auth_session_v2','leap_is_admin_v1','leap_user_role_v1','leap_logged_in_leader_id_v1']) {
    try { localStorage.removeItem(key); } catch { /* Browser storage is optional for server authentication. */ }
  }
  const result = await apiRequest<{ session: AuthSession | null }>('/auth/session');
  currentSession = result.session;
  return currentSession;
}
async function authenticate(path: string, body: unknown): Promise<AuthResult> {
  try {
    const result = await apiRequest<AuthResult>(path, { method: 'POST', body });
    currentSession = result.session ?? null;
    return result;
  } catch (error) { return { success: false, error: error instanceof Error ? error.message : 'Authentication failed.' }; }
}
export const authenticateUser = (identifier: string, password: string) => authenticate('/auth/login', { identifier, password });
export const registerNewAccount = (input: RegisterInput) => authenticate('/auth/register', input);
export async function clearCurrentSession(): Promise<void> {
  await apiRequest('/auth/logout', { method: 'POST', body: {} });
  currentSession = null;
}
export const updateAccountStatus = (id: string, status: 'Approved' | 'Rejected') => apiRequest(`/profiles/${encodeURIComponent(id)}/approval`, { method: 'PATCH', body: { status } });
export const promoteUserRole = (id: string, role: UserRole) => apiRequest(`/profiles/${encodeURIComponent(id)}/role`, { method: 'PATCH', body: { role } });

/**
 * Redeems an administrator-issued recovery token and sets a new password (finding L-02).
 *
 * No session is returned. Holding the token proves possession of a slip of paper, not of
 * the account, so the participant signs in normally afterwards — and every session that
 * was already open on the account has been destroyed by the time this resolves.
 */
export const redeemPasswordReset = (token: string, password: string) =>
  apiRequest<{ success: true }>('/auth/reset-password', { method: 'POST', body: { token, password } });
