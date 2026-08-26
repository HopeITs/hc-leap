import { UserRole, LeaderProfile } from '../types';

export interface OwnerAccountCredentials {
  email: string;
  username: string;
  password: string;
  role: UserRole;
  fullName: string;
  displayName: string;
  organization: string;
  center: string;
  city: string;
  nationalId?: string;
  mobileWhatsapp?: string;
}

export const DEFAULT_OWNER_ACCOUNT: OwnerAccountCredentials = {
  email: 'ct.aleppo1@gmail.com',
  username: 'HCCT',
  password: 'ownerleap',
  role: 'master_admin',
  fullName: 'HCCT Executive Leadership',
  displayName: 'HCCT (Aleppo)',
  organization: 'Christian Hope Center (HCCT)',
  center: 'Aleppo Leadership Center',
  city: 'Aleppo',
  mobileWhatsapp: '+963 944 100 200',
  nationalId: '02010099881',
};

/**
 * Validates credentials against owner account or authorized admin accounts
 */
export function validateOwnerOrAdminCredentials(identifier: string, pass: string): boolean {
  const cleanId = (identifier || '').trim().toLowerCase();
  const cleanPass = (pass || '').trim();

  // Match Owner Account credentials (User: HCCT, Email: ct.aleppo1@gmail.com, Password: ownerleap)
  const isOwnerEmail = cleanId === DEFAULT_OWNER_ACCOUNT.email.toLowerCase();
  const isOwnerUser = cleanId === DEFAULT_OWNER_ACCOUNT.username.toLowerCase();
  const isOwnerPass = cleanPass === DEFAULT_OWNER_ACCOUNT.password;

  // If user/email matches owner and password matches owner
  if ((isOwnerEmail || isOwnerUser) && isOwnerPass) {
    return true;
  }

  // If username/email left empty or default, and owner password entered
  if (cleanId === '' && isOwnerPass) {
    return true;
  }

  // Direct owner password entry
  if (cleanPass === DEFAULT_OWNER_ACCOUNT.password) {
    return true;
  }

  // Backward compatibility for standard admin passcodes
  if (
    (cleanId === '' || cleanId === 'admin' || cleanId === 'hcct') &&
    (cleanPass === 'admin' || cleanPass === 'admin123')
  ) {
    return true;
  }

  return false;
}

/**
 * Creates the default owner profile object for state initialization if needed
 */
export const DEFAULT_OWNER_PROFILE: LeaderProfile = {
  id: 'lead-owner-hcct',
  name: 'HCCT',
  surname: 'Aleppo',
  fullName: 'HCCT Hope Center (Aleppo)',
  fatherName: 'Hope Center',
  motherName: 'Community Mission',
  birthLocation: 'Aleppo, Syria',
  birthDate: '1990-01-01',
  gender: 'Male',
  address: 'Al-Aziziyah, Christian Hope Center, Aleppo',
  city: 'Aleppo',
  email: DEFAULT_OWNER_ACCOUNT.email,
  photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=400',
  nationalId: DEFAULT_OWNER_ACCOUNT.nationalId,
  mobileWhatsapp: DEFAULT_OWNER_ACCOUNT.mobileWhatsapp,
  role: 'master_admin',
  status: 'Approved',
  cohort: 'Executive Cohort',
  group: 'G01',
  completionPercentage: 100,
  createdAt: '2024-01-01',
  updatedAt: '2024-12-01',
  education: {
    academicQualification: 'Executive Master of Leadership',
    fieldOfStudy: 'Institutional Governance & Community Development',
    academicYear: 'Graduated',
    university: 'University of Aleppo',
  },
  workExperiences: [
    {
      id: 'wx-hcct-01',
      jobTitle: 'Program Director & Center Executive',
      workplace: 'Christian Hope Center, Aleppo',
      jobDescription: 'Directing community initiatives, youth leadership programs, and humanitarian operations.',
      startDate: '2018 - Present',
    },
  ],
  personalIdentity: {
    whoAmI: 'Program Director and steward of the LEAP Leadership Development platform at Christian Hope Center Aleppo.',
    currentAreaOfLeadership: 'Executive administration, center management, and community impact leadership.',
    leadershipEvolution: 'Transformational servant leadership grounded in empowerment, transparency, and regional growth.',
  },
  privateAdminNotes: {
    adminNotesAndEvaluation: 'Default Owner Account (ct.aleppo1@gmail.com / HCCT). Full administrative and system owner privileges.',
    trainersNotes: 'Executive platform owner.',
  },
};
