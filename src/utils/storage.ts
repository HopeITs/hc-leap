import { LeaderProfile } from '../types';
import { calculateProfileCompleteness } from './completeness';
import { captureError, captureWarning } from './errorTracker';
import { normalizeGroupName } from './groupUtils';

/**
 * Validate and sanitize individual profile structure to prevent silent crashes
 */
function sanitizeProfile(raw: any, fallbackId: string): LeaderProfile {
  const normalizedGroup = normalizeGroupName(raw.group) || 'G01';
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : fallbackId,
    name: raw.name || raw.fullName?.split(' ')[0] || 'Leader',
    surname: raw.surname || raw.fullName?.split(' ').slice(1).join(' ') || '',
    fullName: raw.fullName || `${raw.name || 'Leader'} ${raw.surname || ''}`.trim(),
    fatherName: raw.fatherName || '',
    motherName: raw.motherName || '',
    birthLocation: raw.birthLocation || '',
    birthDate: raw.birthDate || '1998-01-01',
    gender: raw.gender === 'Female' ? 'Female' : 'Male',
    address: raw.address || '',
    city: raw.city || 'Aleppo',
    email: raw.email || '',
    mobileWhatsapp: raw.mobileWhatsapp || '',
    nationalId: raw.nationalId || '',
    photo: typeof raw.photo === 'string' ? raw.photo : '',
    group: normalizedGroup,
    role: raw.role || 'leader',
    status: raw.status || 'Approved',
    completionPercentage: typeof raw.completionPercentage === 'number' ? raw.completionPercentage : 0,
    education: raw.education || { academicQualification: "Bachelor's Degree", fieldOfStudy: '', academicYear: '' },
    trainingCourses: Array.isArray(raw.trainingCourses) ? raw.trainingCourses : [],
    workExperiences: Array.isArray(raw.workExperiences) ? raw.workExperiences : [],
    leadershipExperiences: Array.isArray(raw.leadershipExperiences) ? raw.leadershipExperiences : [],
    leadershipQuote: raw.leadershipQuote || '',
    leadershipRoleModel: raw.leadershipRoleModel || '',
    personalIdentity: raw.personalIdentity || {},
    personalReflection: raw.personalReflection || {},
    spiritualGrowth: raw.spiritualGrowth || {},
    strategicAspect: raw.strategicAspect || {},
    acquiredExperiences: raw.acquiredExperiences || {},
    teamPerformance: raw.teamPerformance || {},
    personalLeadershipEvaluation: raw.personalLeadershipEvaluation || {},
    privateAdminNotes: raw.privateAdminNotes || {},
    performanceMetrics: raw.performanceMetrics || {},
    createdAt: raw.createdAt || new Date().toISOString().split('T')[0],
    updatedAt: raw.updatedAt || new Date().toISOString().split('T')[0],
  };
}

export function saveProfilesToStorage(key: string, profiles: LeaderProfile[]): void {
  try {
    const updatedProfiles = profiles.map((p) => ({
      ...p,
      completionPercentage: calculateProfileCompleteness(p),
    }));
    const serialized = JSON.stringify(updatedProfiles);
    localStorage.setItem(key, serialized);
  } catch (e) {
    captureWarning('LocalStorage Quota exceeded while saving profiles, initiating image compaction', 'storage', {
      error: String(e),
      profilesCount: profiles.length,
    });

    try {
      // Emergency cleanup: Strip massive data URIs if quota exceeded
      const cleanedProfiles = profiles.map((p) => {
        let photo = p.photo;
        if (photo && photo.startsWith('data:image/') && photo.length > 150000) {
          photo = '';
        }
        return {
          ...p,
          photo,
          completionPercentage: calculateProfileCompleteness(p),
        };
      });
      localStorage.setItem(key, JSON.stringify(cleanedProfiles));
    } catch (fallbackErr) {
      captureError(fallbackErr, 'storage', {
        operation: 'emergency_save_fallback',
        profilesCount: profiles.length,
      }, 'fatal');
    }
  }
}

export function loadProfilesFromStorage(key: string, fallbackProfiles: LeaderProfile[]): LeaderProfile[] {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        // Filter out legacy sample profiles (lead-001..lead-008) if they are not in fallbackProfiles
        const allowedIds = new Set(fallbackProfiles.map((f) => f.id));
        const legacyMockIds = new Set(['lead-001', 'lead-002', 'lead-003', 'lead-004', 'lead-005', 'lead-006', 'lead-007', 'lead-008']);
        
        const cleanedParsed = parsed.filter((p: any) => {
          if (p && p.id && legacyMockIds.has(p.id)) return false;
          return true;
        });

        if (cleanedParsed.length > 0) {
          const sanitizedList = cleanedParsed.map((p, idx) => sanitizeProfile(p, `leader-recovered-${idx}`));
          const existingIds = new Set(sanitizedList.map((p) => p.id));
          const missing = fallbackProfiles.filter((f) => !existingIds.has(f.id));
          const combined = missing.length > 0 ? [...sanitizedList, ...missing] : sanitizedList;
          return combined.map((p) => ({
            ...p,
            completionPercentage: calculateProfileCompleteness(p),
          }));
        }
      }
    }
  } catch (e) {
    captureError(e, 'storage', {
      key,
      fallbackCount: fallbackProfiles.length,
    }, 'error');
  }

  return fallbackProfiles.map((p) => ({
    ...p,
    completionPercentage: calculateProfileCompleteness(p),
  }));
}

