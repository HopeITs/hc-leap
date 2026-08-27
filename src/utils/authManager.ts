import { UserRole, CityOption, LeaderProfile } from '../types';
import { DEFAULT_OWNER_ACCOUNT, DEFAULT_OWNER_PROFILE } from '../data/ownerAccount';

export type AccountApprovalStatus = 'Pending Approval' | 'Approved' | 'Rejected';

export interface UserAccount {
  id: string; // matches profile.id
  email: string;
  username: string;
  password: string;
  fullName: string;
  name: string;
  surname: string;
  role: UserRole;
  city: CityOption;
  mobileWhatsapp?: string;
  nationalId?: string;
  createdAt: string;
  isOwner?: boolean;
  status: AccountApprovalStatus;
}

export interface AuthSession {
  profileId: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  city: CityOption;
  isAdmin: boolean;
  loginTimestamp: string;
  status: AccountApprovalStatus;
}

export const AUTH_ACCOUNTS_KEY = 'leap_registered_accounts_v2';
export const AUTH_SESSION_KEY = 'leap_auth_session_v2';

export const OWNER_ACCOUNT: UserAccount = {
  id: DEFAULT_OWNER_PROFILE.id, // 'lead-owner-hcct'
  email: DEFAULT_OWNER_ACCOUNT.email, // 'ct.aleppo1@gmail.com'
  username: DEFAULT_OWNER_ACCOUNT.username, // 'HCCT'
  password: DEFAULT_OWNER_ACCOUNT.password, // 'ownerleap'
  fullName: DEFAULT_OWNER_PROFILE.fullName,
  name: DEFAULT_OWNER_PROFILE.name,
  surname: DEFAULT_OWNER_PROFILE.surname,
  role: 'master_admin',
  city: 'Aleppo',
  mobileWhatsapp: DEFAULT_OWNER_ACCOUNT.mobileWhatsapp,
  nationalId: DEFAULT_OWNER_ACCOUNT.nationalId,
  createdAt: '2024-01-01T00:00:00.000Z',
  isOwner: true,
  status: 'Approved',
};

/**
 * Get all registered accounts (Owner is always guaranteed)
 */
export function getRegisteredAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(AUTH_ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Ensure owner is present and up-to-date
        const filtered = parsed.filter(
          (acc: any) =>
            acc &&
            acc.email?.toLowerCase() !== OWNER_ACCOUNT.email.toLowerCase() &&
            acc.username?.toLowerCase() !== OWNER_ACCOUNT.username.toLowerCase()
        );
        return [OWNER_ACCOUNT, ...filtered];
      }
    }
  } catch (e) {
    console.error('Failed to load registered accounts:', e);
  }
  return [OWNER_ACCOUNT];
}

/**
 * Save registered accounts to localStorage
 */
export function saveRegisteredAccounts(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(AUTH_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (e) {
    console.error('Failed to save registered accounts:', e);
  }
}

/**
 * Register a new user account
 */
export function registerNewAccount(
  accountData: Omit<UserAccount, 'id' | 'createdAt' | 'isOwner' | 'status'> & {
    status?: AccountApprovalStatus;
  }
): {
  success: boolean;
  account?: UserAccount;
  error?: string;
} {
  const accounts = getRegisteredAccounts();

  const emailLower = accountData.email.trim().toLowerCase();
  const usernameLower = accountData.username.trim().toLowerCase();

  // Check uniqueness of email
  if (accounts.some((acc) => acc.email.toLowerCase() === emailLower)) {
    return {
      success: false,
      error: 'Email is already registered. Please log in or use a different email.',
    };
  }

  // Check uniqueness of username
  if (accounts.some((acc) => acc.username.toLowerCase() === usernameLower)) {
    return {
      success: false,
      error: 'Username is already taken. Please choose another username.',
    };
  }

  const newId = `lead-${Date.now()}`;
  const newAccount: UserAccount = {
    ...accountData,
    id: newId,
    email: accountData.email.trim(),
    username: accountData.username.trim(),
    createdAt: new Date().toISOString(),
    isOwner: false,
    status: accountData.status || 'Pending Approval',
  };

  const updatedAccounts = [...accounts, newAccount];
  saveRegisteredAccounts(updatedAccounts);

  return {
    success: true,
    account: newAccount,
  };
}

/**
 * Validate credentials and log in
 */
export function authenticateUser(identifier: string, password: string): {
  success: boolean;
  session?: AuthSession;
  account?: UserAccount;
  error?: string;
} {
  const cleanId = (identifier || '').trim().toLowerCase();
  const cleanPass = (password || '').trim();

  if (!cleanId || !cleanPass) {
    return {
      success: false,
      error: 'Please enter both your username/email and password.',
    };
  }

  const accounts = getRegisteredAccounts();

  // Find account matching username or email
  const match = accounts.find(
    (acc) =>
      acc.email.toLowerCase() === cleanId ||
      acc.username.toLowerCase() === cleanId
  );

  if (!match) {
    return {
      success: false,
      error: 'No account found with this username or email.',
    };
  }

  if (match.password !== cleanPass) {
    return {
      success: false,
      error: 'Incorrect password. Please try again.',
    };
  }

  const isAdminRole = match.role === 'master_admin' || match.role === 'system_admin' || match.isOwner === true;
  const accountStatus = match.isOwner ? 'Approved' : (match.status || 'Pending Approval');

  const session: AuthSession = {
    profileId: match.id,
    email: match.email,
    username: match.username,
    fullName: match.fullName,
    role: match.role,
    city: match.city,
    isAdmin: isAdminRole,
    status: accountStatus,
    loginTimestamp: new Date().toISOString(),
  };

  saveCurrentSession(session);

  return {
    success: true,
    session,
    account: match,
  };
}

/**
 * Update account approval status (by Owner or Admin)
 */
export function updateAccountStatus(
  userId: string,
  newStatus: 'Pending Approval' | 'Approved' | 'Rejected'
): { success: boolean; error?: string } {
  try {
    const accounts = getRegisteredAccounts();
    const index = accounts.findIndex((acc) => acc.id === userId);

    if (index !== -1) {
      if (accounts[index].isOwner && newStatus !== 'Approved') {
        return {
          success: false,
          error: 'Cannot change the approval status of the primary System Owner account.',
        };
      }

      accounts[index].status = newStatus;
      saveRegisteredAccounts(accounts);
    }

    // If active session belongs to this user, synchronize active session
    const currentSession = getCurrentSession();
    if (currentSession && currentSession.profileId === userId) {
      currentSession.status = newStatus;
      saveCurrentSession(currentSession);
    }

    return { success: true };
  } catch (e) {
    console.error('Failed to update account status:', e);
    return { success: false, error: 'Failed to update account status.' };
  }
}

/**
 * Get active session
 */
export function getCurrentSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (raw) {
      const parsed: AuthSession = JSON.parse(raw);
      if (parsed && parsed.profileId && parsed.role) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to read auth session:', e);
  }
  return null;
}

/**
 * Save active session
 */
export function saveCurrentSession(session: AuthSession): void {
  try {
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    localStorage.setItem('leap_user_role_v1', session.role);
    localStorage.setItem('leap_logged_in_leader_id_v1', session.profileId);
    localStorage.setItem('leap_is_admin_v1', session.isAdmin ? 'true' : 'false');
  } catch (e) {
    console.error('Failed to save auth session:', e);
  }
}

/**
 * Logout and clear session
 */
export function clearCurrentSession(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem('leap_logged_in_leader_id_v1');
    localStorage.removeItem('leap_user_role_v1');
    localStorage.removeItem('leap_is_admin_v1');
  } catch (e) {
    console.error('Failed to clear auth session:', e);
  }
}

/**
 * Super Admin promotes or changes a user account's role
 */
export function promoteUserRole(
  userId: string,
  newRole: UserRole
): { success: boolean; error?: string } {
  try {
    const accounts = getRegisteredAccounts();
    const index = accounts.findIndex((acc) => acc.id === userId);
    
    if (index !== -1) {
      // Protect System Owner from demotion
      if (accounts[index].isOwner && newRole !== 'master_admin') {
        return {
          success: false,
          error: 'Cannot demote the primary System Owner account.',
        };
      }

      accounts[index].role = newRole;
      saveRegisteredAccounts(accounts);
    }

    // If the active session is for this user, update active session
    const currentSession = getCurrentSession();
    if (currentSession && currentSession.profileId === userId) {
      const isAdminRole = newRole === 'master_admin' || newRole === 'system_admin';
      currentSession.role = newRole;
      currentSession.isAdmin = isAdminRole;
      saveCurrentSession(currentSession);
    }

    return { success: true };
  } catch (e) {
    console.error('Failed to promote user role:', e);
    return { success: false, error: 'Failed to update user role.' };
  }
}
