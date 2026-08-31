import type { CityOption, GenderOption, LeaderProfile, UserRole } from '../types';

export type AccountApprovalStatus = 'Pending Approval' | 'Approved' | 'Rejected';
export interface AuthSession {
  profileId: string;
  email: string;
  username: string;
  fullName: string;
  role: UserRole;
  city: CityOption;
  isAdmin: boolean;
  status: AccountApprovalStatus;
  loginTimestamp: string;
}
export interface RegisterInput {
  name: string;
  surname: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  city: CityOption;
  gender?: GenderOption;
  mobileWhatsapp?: string;
}
export interface AuthResult {
  success: boolean;
  session?: AuthSession;
  profile?: LeaderProfile;
  error?: string;
}
