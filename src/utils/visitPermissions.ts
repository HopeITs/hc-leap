import { ProfileVisitPass, UserRole, VisitDuration, LeaderProfile } from '../types';
import { isAnyAdmin } from './roles';

export const VISIT_PASSES_STORAGE_KEY = 'leap_profile_visit_passes_v1';

export const INITIAL_VISIT_PASSES: ProfileVisitPass[] = [
  {
    id: 'pass-sample-1',
    targetProfileId: 'leap-001',
    targetLeaderName: 'Fadi Haddad',
    requesterId: 'leap-003',
    requesterName: 'Rita Shammas',
    requesterRole: 'leader',
    requesterEmail: 'rita.shammas@leapsyria.org',
    requesterPhoto: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop',
    type: 'request',
    status: 'pending',
    requestedAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    message: 'Hello Fadi, I would love to review your spiritual mission and youth development initiatives to collaborate between Damascus and Aleppo.',
  },
  {
    id: 'pass-sample-2',
    targetProfileId: 'leap-002',
    targetLeaderName: 'Mariam Al-Khoury',
    requesterId: 'leap-001',
    requesterName: 'Fadi Haddad',
    requesterRole: 'leader',
    requesterEmail: 'fadi.haddad@leapsyria.org',
    requesterPhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=400&auto=format&fit=crop',
    type: 'invitation',
    status: 'approved',
    requestedAt: new Date(Date.now() - 86400000).toISOString(),
    approvedAt: new Date(Date.now() - 86400000).toISOString(),
    duration: '1_week',
    expiresAt: new Date(Date.now() + 86400000 * 6).toISOString(),
    message: 'Mariam invited you to explore her community initiative and leadership reflections.',
  },
];

export function getStoredVisitPasses(): ProfileVisitPass[] {
  try {
    const raw = localStorage.getItem(VISIT_PASSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load visit passes from storage', e);
  }
  return INITIAL_VISIT_PASSES;
}

export function saveStoredVisitPasses(passes: ProfileVisitPass[]): void {
  try {
    localStorage.setItem(VISIT_PASSES_STORAGE_KEY, JSON.stringify(passes));
  } catch (e) {
    console.error('Failed to save visit passes to storage', e);
  }
}

export const loadVisitPassesFromStorage = (fallback?: ProfileVisitPass[]) => {
  try {
    const raw = localStorage.getItem(VISIT_PASSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {
    console.error('Failed to load visit passes', e);
  }
  return fallback || INITIAL_VISIT_PASSES;
};

export const saveVisitPassesToStorage = (passes: ProfileVisitPass[]) => {
  saveStoredVisitPasses(passes);
};

/**
 * Calculates expiration ISO timestamp from duration.
 */
export function calculateExpirationDate(duration: VisitDuration): string | undefined {
  const now = Date.now();
  switch (duration) {
    case '1_day':
      return new Date(now + 24 * 60 * 60 * 1000).toISOString();
    case '3_days':
      return new Date(now + 3 * 24 * 60 * 60 * 1000).toISOString();
    case '1_week':
      return new Date(now + 7 * 24 * 60 * 60 * 1000).toISOString();
    case '1_month':
      return new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
    case 'permanent':
    default:
      return undefined;
  }
}

/**
 * Checks whether a given visit pass is currently active and not expired.
 */
export function isPassActive(pass: ProfileVisitPass): boolean {
  if (pass.status !== 'approved') return false;
  if (!pass.expiresAt) return true; // Permanent
  return new Date(pass.expiresAt).getTime() > Date.now();
}

/**
 * Determine if a user can visit a target profile.
 * - Master Admin & System Admin -> Always allowed.
 * - Trainer & Companion -> Always allowed without permission (like admins).
 * - Volunteer -> Always allowed.
 * - Owner (Self) -> Always allowed.
 * - Leaders & Guests -> Allowed ONLY if an active approved pass exists.
 */
export function canUserVisitProfile(
  userRole: UserRole | string | undefined,
  loggedInUserId: string | undefined,
  targetProfileId: string,
  passes: ProfileVisitPass[]
): boolean {
  // 1. Admins have direct access
  if (isAnyAdmin(userRole)) return true;

  // 2. Trainers and Companions have direct access (like admins)
  if (userRole === 'trainer') return true;

  // 3. Volunteers have direct access
  if (userRole === 'volunteer') return true;

  // 4. Profile Owner can always access own profile
  if (loggedInUserId && loggedInUserId === targetProfileId) return true;

  // 5. Check for active approved pass
  if (!loggedInUserId) return false;

  const activePass = passes.find(
    (p) =>
      p.targetProfileId === targetProfileId &&
      p.requesterId === loggedInUserId &&
      isPassActive(p)
  );

  return !!activePass;
}

/**
 * Get active or pending pass for a specific user to a target profile.
 */
export function getVisitPassForUser(
  loggedInUserId: string | undefined,
  targetProfileId: string,
  passes: ProfileVisitPass[]
): ProfileVisitPass | undefined {
  if (!loggedInUserId) return undefined;
  
  // Look for active approved pass first
  const activePass = passes.find(
    (p) =>
      p.targetProfileId === targetProfileId &&
      p.requesterId === loggedInUserId &&
      isPassActive(p)
  );
  if (activePass) return activePass;

  // Look for pending request
  return passes.find(
    (p) =>
      p.targetProfileId === targetProfileId &&
      p.requesterId === loggedInUserId &&
      p.status === 'pending'
  );
}

/**
 * Format remaining time nicely in Arabic or English
 */
export function formatRemainingTime(expiresAt?: string, isAr: boolean = false): string {
  if (!expiresAt) {
    return isAr ? 'تصريح دائم (غير محدود)' : 'Permanent Pass (No Expiry)';
  }

  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) {
    return isAr ? 'منتهي الصلاحية' : 'Expired';
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays >= 1) {
    return isAr
      ? `متبقي ${diffDays} ${diffDays === 1 ? 'يوم' : diffDays === 2 ? 'يومان' : 'أيام'}`
      : `${diffDays} day${diffDays > 1 ? 's' : ''} remaining`;
  }

  return isAr
    ? `متبقي ${diffHours} ${diffHours === 1 ? 'ساعة' : 'ساعات'}`
    : `${diffHours} hour${diffHours > 1 ? 's' : ''} remaining`;
}

/**
 * Creates a new visit pass with defaults
 */
export function createVisitPass(params: {
  type: 'request' | 'invitation';
  requesterId: string;
  requesterName?: string;
  requesterRole?: UserRole;
  requesterPhoto?: string;
  requesterEmail?: string;
  targetProfileId: string;
  targetLeaderName?: string;
  duration?: VisitDuration;
  message?: string;
  status?: 'pending' | 'approved' | 'rejected' | 'revoked';
}): ProfileVisitPass {
  const now = new Date().toISOString();
  const status = params.status || (params.type === 'invitation' ? 'approved' : 'pending');
  const duration = params.duration || '1_week';
  const approvedAt = status === 'approved' ? now : undefined;
  const expiresAt = status === 'approved' ? calculateExpirationDate(duration) : undefined;

  return {
    id: `pass-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    type: params.type,
    requesterId: params.requesterId,
    requesterName: params.requesterName || 'Community Member',
    requesterRole: params.requesterRole || 'leader',
    requesterPhoto: params.requesterPhoto,
    requesterEmail: params.requesterEmail,
    targetProfileId: params.targetProfileId,
    targetLeaderName: params.targetLeaderName,
    requestedAt: now,
    approvedAt,
    expiresAt,
    duration,
    status,
    message: params.message,
  };
}

/**
 * Updates an existing visit pass's status and expiration date.
 */
export function updateVisitPassStatus(
  pass: ProfileVisitPass,
  newStatus: 'pending' | 'approved' | 'rejected' | 'revoked',
  duration?: VisitDuration
): ProfileVisitPass {
  const now = new Date().toISOString();
  const effectiveDuration = duration || pass.duration || '1_week';

  if (newStatus === 'approved') {
    return {
      ...pass,
      status: 'approved',
      approvedAt: now,
      duration: effectiveDuration,
      expiresAt: calculateExpirationDate(effectiveDuration),
    };
  }

  if (newStatus === 'rejected') {
    return {
      ...pass,
      status: 'rejected',
      expiresAt: undefined,
    };
  }

  if (newStatus === 'revoked') {
    return {
      ...pass,
      status: 'revoked',
      expiresAt: now, // Expired immediately
    };
  }

  return {
    ...pass,
    status: newStatus,
  };
}

/**
 * Duration options metadata for UI pickers
 */
export const DURATION_OPTIONS: {
  id: VisitDuration;
  labelEn: string;
  labelAr: string;
  badge: string;
}[] = [
  { id: '1_day', labelEn: '1 Day (24 Hours)', labelAr: 'يوم واحد (٢٤ ساعة)', badge: '24h' },
  { id: '3_days', labelEn: '3 Days', labelAr: '٣ أيام', badge: '3d' },
  { id: '1_week', labelEn: '1 Week (7 Days)', labelAr: 'أسبوع كامل (٧ أيام)', badge: '7d' },
  { id: '1_month', labelEn: '1 Month (30 Days)', labelAr: 'شهر كامل (٣٠ يوماً)', badge: '30d' },
  { id: 'permanent', labelEn: 'Permanent / Unlimited', labelAr: 'دائم (غير مقيد بوقت)', badge: '∞' },
];
