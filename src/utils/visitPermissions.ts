import { ProfileVisitPass, UserRole, VisitDuration, LeaderProfile } from '../types';
import { isAnyAdmin } from './roles';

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
 *
 * This mirrors the branches in `present()` on the server, which is the authority. Where
 * the two disagreed the browser was wrong in a way that could not be seen: it admitted
 * volunteers unconditionally, and the server — which had no idea passes existed — sent
 * back the directory record, so a volunteer walked through an open gate onto a profile
 * with an empty biography, an empty history and no explanation (finding L-01). Both
 * halves are now covered by tests, `visit-policy.test.ts` here and
 * `visit-pass-contract.test.ts` against the real endpoint.
 *
 * - Master Admin & System Admin -> Always allowed; the server returns the full record.
 * - Trainer -> Always allowed; the server returns its redacted staff view.
 * - Owner (Self) -> Always allowed.
 * - Everyone else, volunteers included -> Only with an active approved pass.
 */
export function canUserVisitProfile(
  userRole: UserRole | string | undefined,
  loggedInUserId: string | undefined,
  targetProfileId: string,
  passes: ProfileVisitPass[]
): boolean {
  // 1. Admins have direct access
  if (isAnyAdmin(userRole)) return true;

  // 2. Trainers have direct access; the server has a matching redaction branch for them
  if (userRole === 'trainer') return true;

  // 3. Profile Owner can always access own profile
  if (loggedInUserId && loggedInUserId === targetProfileId) return true;

  // 4. Everyone else needs an active approved pass — volunteers included. They were
  //    admitted here unconditionally and the server never agreed; see the note above.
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
