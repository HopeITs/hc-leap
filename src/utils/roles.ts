import { UserRole, CityOption } from '../types';

export interface UserRoleDefinition {
  id: UserRole;
  titleEn: string;
  titleAr: string;
  shortTitleEn: string;
  shortTitleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  badgeEn: string;
  badgeAr: string;
  icon: string;
  color: string;
  bgColor: string;
  borderColor: string;
  requiresFullProfile: boolean; // Only 'leader' requires full 16-section profile
  hasCompletionPercentage: boolean; // Only 'leader' tracks completion percentage
  requiresAdminApproval: boolean; // All user/trainer/volunteer/guest roles require admin approval
  canManageAllCenters: boolean; // master_admin
  canManageAssignedCenter: boolean; // master_admin, system_admin
  canApproveAccounts: boolean; // master_admin, system_admin
  canAdjustAttendance: boolean; // master_admin, system_admin
  canEditAdminNotes: boolean; // master_admin, system_admin
  canSeeAdminNotes: boolean; // master_admin, system_admin
  canEditTrainerNotes: boolean; // master_admin, system_admin, trainer
  canSeeTrainerNotes: boolean; // master_admin, system_admin, trainer
  canUploadAnnouncements: boolean; // master_admin, system_admin
  canViewAllProfiles: boolean; // master_admin, system_admin, trainer, volunteer (approved), guest (public)
  canEditOwnProfile: boolean;
  isReadOnly: boolean;
}

export const USER_ROLES_CONFIG: Record<UserRole, UserRoleDefinition> = {
  master_admin: {
    id: 'master_admin',
    titleEn: 'Master System Administrator (Program Manager)',
    titleAr: 'مدير النظام الرئيسي (مدير البرنامج)',
    shortTitleEn: 'Program Manager',
    shortTitleAr: 'مدير البرنامج',
    subtitleEn: 'Full Access across all centers & cities',
    subtitleAr: 'صلاحيات كاملة تشمل كافة المراكز والمدن',
    descriptionEn: 'Full access across the entire program. Adjust attendance, add hidden notes, approve accounts, upload announcements, and manage all centers.',
    descriptionAr: 'وصول شامل لكافة أقسام البرنامج: تعديل الحضور، إضافة الملاحظات السرية، اعتماد الحسابات، نشر الإعلانات وإدارة كافة المراكز.',
    badgeEn: 'Master Admin',
    badgeAr: 'مدير رئيسي',
    icon: 'shield_person',
    color: '#073D55',
    bgColor: '#E6F4F6',
    borderColor: '#3AA5AF',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: false,
    canManageAllCenters: true,
    canManageAssignedCenter: true,
    canApproveAccounts: true,
    canAdjustAttendance: true,
    canEditAdminNotes: true,
    canSeeAdminNotes: true,
    canEditTrainerNotes: true,
    canSeeTrainerNotes: true,
    canUploadAnnouncements: true,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: false,
  },
  system_admin: {
    id: 'system_admin',
    titleEn: 'System Administrator (Center Manager)',
    titleAr: 'مدير النظام (مدير المركز)',
    shortTitleEn: 'Center Manager',
    shortTitleAr: 'مدير المركز',
    subtitleEn: 'Full access for specific centers or cities',
    subtitleAr: 'صلاحيات كاملة للمراكز أو المدن المحددة',
    descriptionEn: 'Full access for assigned centers or cities. Adjust attendance, add hidden notes, approve accounts, and upload announcements for assigned areas.',
    descriptionAr: 'صلاحيات كاملة للمركز أو المدينة التابع لها: تعديل الحضور، إضافة الملاحظات السرية، اعتماد الحسابات، ونشر الإعلانات.',
    badgeEn: 'Center Admin',
    badgeAr: 'مدير مركز',
    icon: 'location_city',
    color: '#073D55',
    bgColor: '#F4FAFC',
    borderColor: '#6E98A3',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: false,
    canManageAllCenters: false,
    canManageAssignedCenter: true,
    canApproveAccounts: true,
    canAdjustAttendance: true,
    canEditAdminNotes: true,
    canSeeAdminNotes: true,
    canEditTrainerNotes: true,
    canSeeTrainerNotes: true,
    canUploadAnnouncements: true,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: false,
  },
  leader: {
    id: 'leader',
    titleEn: 'User (Trainee – Leader)',
    titleAr: 'مستخدم (متدرب – قائد)',
    shortTitleEn: 'Trainee / Leader',
    shortTitleAr: 'متدرب / قائد',
    subtitleEn: 'Modification & addition to own 16-section profile',
    subtitleAr: 'تعديل وإضافة على الملف الشخصي المكون من 16 قسماً',
    descriptionEn: 'Standard program participant. Full access to modify and add to own 16-section profile with completion percentage tracking.',
    descriptionAr: 'المشارك في البرنامج القيادي: يمتلك صلاحية تعديل وتعبئة ملفه الشخصي (16 قسماً) مع متابعة نسبة إنجاز الملف.',
    badgeEn: 'Leader',
    badgeAr: 'قائد',
    icon: 'person',
    color: '#073D55',
    bgColor: '#E6F4F6',
    borderColor: '#3AA5AF',
    requiresFullProfile: true,
    hasCompletionPercentage: true,
    requiresAdminApproval: true,
    canManageAllCenters: false,
    canManageAssignedCenter: false,
    canApproveAccounts: false,
    canAdjustAttendance: false,
    canEditAdminNotes: false,
    canSeeAdminNotes: false,
    canEditTrainerNotes: false,
    canSeeTrainerNotes: false,
    canUploadAnnouncements: false,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: false,
  },
  trainer: {
    id: 'trainer',
    titleEn: 'Trainers and Companions',
    titleAr: 'المدربون والمرافقون',
    shortTitleEn: 'Trainer / Companion',
    shortTitleAr: 'مدرب / مرافق',
    subtitleEn: 'View leaders progress & record trainer notes',
    subtitleAr: 'متابعة تقدم القادة وتسجيل ملاحظات التدريب',
    descriptionEn: 'Ability to view all leaders profiles to track progress. Includes dedicated section for recording trainer notes within confidential management notes.',
    descriptionAr: 'الاطلاع على جميع ملفات القادة لمتابعة تطورهم، مع وجود قسم مخصص لتدوين ملاحظاتهم داخل قسم الملاحظات الإدارية السرية.',
    badgeEn: 'Trainer & Companion',
    badgeAr: 'مدرب ومرافق',
    icon: 'clinical_notes',
    color: '#073D55',
    bgColor: '#F4FAFC',
    borderColor: '#6E98A3',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: true,
    canManageAllCenters: false,
    canManageAssignedCenter: false,
    canApproveAccounts: false,
    canAdjustAttendance: false,
    canEditAdminNotes: false,
    canSeeAdminNotes: false,
    canEditTrainerNotes: true,
    canSeeTrainerNotes: true,
    canUploadAnnouncements: false,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: false,
  },
  volunteer: {
    id: 'volunteer',
    titleEn: 'Organization Volunteers',
    titleAr: 'متطوعو المنظمة',
    shortTitleEn: 'Volunteer',
    shortTitleAr: 'متطوع',
    subtitleEn: 'Restricted read-only mode subject to approval',
    subtitleAr: 'عرض مقيد للقراءة فقط لحسابات محددة بعد الموافقة',
    descriptionEn: 'A highly restricted view or "read-only" mode for specific accounts, subject to management approval.',
    descriptionAr: 'صلاحية عرض مقيدة جداً أو وضع القراءة فقط لحسابات محددة وفق موافقة الإدارة.',
    badgeEn: 'Volunteer',
    badgeAr: 'متطوع',
    icon: 'volunteer_activism',
    color: '#073D55',
    bgColor: '#E6F4F6',
    borderColor: '#3AA5AF',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: true,
    canManageAllCenters: false,
    canManageAssignedCenter: false,
    canApproveAccounts: false,
    canAdjustAttendance: false,
    canEditAdminNotes: false,
    canSeeAdminNotes: false,
    canEditTrainerNotes: false,
    canSeeTrainerNotes: false,
    canUploadAnnouncements: false,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: true,
  },
  guest: {
    id: 'guest',
    titleEn: 'Guest',
    titleAr: 'زائر',
    shortTitleEn: 'Guest',
    shortTitleAr: 'زائر',
    subtitleEn: 'Read-only browsing with permission',
    subtitleAr: 'تصفح وقراءة فقط بإذن',
    descriptionEn: 'Read-only access with permission. Can browse public leader profiles and public events.',
    descriptionAr: 'صلاحية قراءة وتصفح فقط بإذن، للاطلاع على الملفات العامة والفعاليات.',
    badgeEn: 'Guest',
    badgeAr: 'زائر',
    icon: 'visibility',
    color: '#778C8E',
    bgColor: '#F4FAFC',
    borderColor: '#C0C0C0',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: true,
    canManageAllCenters: false,
    canManageAssignedCenter: false,
    canApproveAccounts: false,
    canAdjustAttendance: false,
    canEditAdminNotes: false,
    canSeeAdminNotes: false,
    canEditTrainerNotes: false,
    canSeeTrainerNotes: false,
    canUploadAnnouncements: false,
    canViewAllProfiles: true,
    canEditOwnProfile: false,
    isReadOnly: true,
  },
  admin: {
    id: 'master_admin',
    titleEn: 'Master System Administrator (Program Manager)',
    titleAr: 'مدير النظام الرئيسي (مدير البرنامج)',
    shortTitleEn: 'Program Manager',
    shortTitleAr: 'مدير البرنامج',
    subtitleEn: 'Full Access across all centers & cities',
    subtitleAr: 'صلاحيات كاملة تشمل كافة المراكز والمدن',
    descriptionEn: 'Full access across the entire program. Adjust attendance, add hidden notes, approve accounts, upload announcements, and manage all centers.',
    descriptionAr: 'وصول شامل لكافة أقسام البرنامج: تعديل الحضور، إضافة الملاحظات السرية، اعتماد الحسابات، نشر الإعلانات وإدارة كافة المراكز.',
    badgeEn: 'Master Admin',
    badgeAr: 'مدير رئيسي',
    icon: 'shield_person',
    color: '#073D55',
    bgColor: '#E6F4F6',
    borderColor: '#3AA5AF',
    requiresFullProfile: false,
    hasCompletionPercentage: false,
    requiresAdminApproval: false,
    canManageAllCenters: true,
    canManageAssignedCenter: true,
    canApproveAccounts: true,
    canAdjustAttendance: true,
    canEditAdminNotes: true,
    canSeeAdminNotes: true,
    canEditTrainerNotes: true,
    canSeeTrainerNotes: true,
    canUploadAnnouncements: true,
    canViewAllProfiles: true,
    canEditOwnProfile: true,
    isReadOnly: false,
  },
};

// All roles in the system hierarchy (for administrative management)
export const ALL_USER_ROLES: UserRole[] = [
  'master_admin',
  'system_admin',
  'leader',
  'trainer',
  'volunteer',
  'guest',
];

// Publicly selectable roles during registration / onboarding (excludes administrative roles)
export const PUBLIC_REGISTRATION_ROLES: UserRole[] = [
  'leader',
  'trainer',
  'volunteer',
  'guest',
];

export function doesRoleRequireAdminApproval(role?: UserRole | string): boolean {
  if (!role) return true;
  return role !== 'master_admin' && role !== 'admin';
}

export function getRoleDefinition(role?: UserRole | string): UserRoleDefinition {
  if (!role) return USER_ROLES_CONFIG.leader;
  // Backward compatibility check
  if (role === 'admin') return USER_ROLES_CONFIG.master_admin;
  return USER_ROLES_CONFIG[role as UserRole] || USER_ROLES_CONFIG.leader;
}

export function isMasterAdmin(role?: UserRole | string): boolean {
  return role === 'master_admin' || role === 'admin';
}

export function isCenterAdmin(role?: UserRole | string): boolean {
  return role === 'system_admin';
}

export function isAnyAdmin(role?: UserRole | string): boolean {
  return isMasterAdmin(role) || isCenterAdmin(role);
}

export function canRoleSeeAdminNotes(role?: UserRole | string): boolean {
  return isAnyAdmin(role);
}

export function canRoleSeeTrainerNotes(role?: UserRole | string): boolean {
  return isAnyAdmin(role) || role === 'trainer';
}

export function canRoleEditTrainerNotes(role?: UserRole | string): boolean {
  return isAnyAdmin(role) || role === 'trainer';
}

export function canRoleAdjustAttendance(
  role?: UserRole | string,
  userAssignedCity?: CityOption,
  targetProfileCity?: CityOption
): boolean {
  if (isMasterAdmin(role)) return true;
  if (isCenterAdmin(role)) {
    if (!userAssignedCity || !targetProfileCity) return false;
    return userAssignedCity.trim().toLowerCase() === targetProfileCity.trim().toLowerCase();
  }
  return false;
}

export function canRoleApproveAccounts(
  role?: UserRole | string,
  userAssignedCity?: CityOption,
  targetProfileCity?: CityOption
): boolean {
  if (isMasterAdmin(role)) return true;
  if (isCenterAdmin(role)) {
    if (!userAssignedCity || !targetProfileCity) return false;
    return userAssignedCity.trim().toLowerCase() === targetProfileCity.trim().toLowerCase();
  }
  return false;
}

export function doesRoleRequireFullProfile(role?: UserRole | string): boolean {
  if (!role) return true;
  return role === 'leader';
}

export function doesRoleHaveCompletionPercentage(role?: UserRole | string): boolean {
  if (!role) return true;
  return role === 'leader';
}
