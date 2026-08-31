import type { LeaderProfile } from '../types';

// Branding defaults only. Administrators are provisioned on the server, never seeded in browsers.
export const DEFAULT_OWNER_ACCOUNT = { username: 'Program administrator', email: '' };
export const DEFAULT_OWNER_PROFILE: LeaderProfile = {
  id: '', name: '', surname: '', fullName: '', fatherName: '', motherName: '', birthLocation: '',
  birthDate: '', gender: 'Male', address: '', city: '', email: '', photo: '', nationalId: '', mobileWhatsapp: '',
  role: 'guest', status: 'Pending Approval', completionPercentage: 0, createdAt: '', updatedAt: '',
};
