import { LeaderProfile, SiteSettings, HomePhoto } from '../types';
import { calculateProfileCompleteness } from './completeness';
import { captureError, captureWarning } from './errorTracker';
import { normalizeGroupName } from './groupUtils';

export const SETTINGS_STORAGE_KEY = 'leap_site_settings_v1';
export const PROFILES_STORAGE_KEY = 'leap_leaders_profiles_v1';

/**
 * Clean and compact oversized base64 data URLs to prevent LocalStorage QuotaExceededError
 */
export function sanitizeHomePhotos(photos?: HomePhoto[]): HomePhoto[] {
  if (!photos || !Array.isArray(photos)) return [];
  return photos.map((p, idx) => {
    let url = p.url || '';
    // If photo is a massive data URI (>100KB), truncate or downscale
    if (url.startsWith('data:image/') && url.length > 120000) {
      // Keep only compact photos or fallback
      url = `https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=1200`;
    }
    return {
      ...p,
      id: p.id || `hp-${idx + 1}`,
      url,
      title: p.title || 'LEAP Highlight',
      caption: p.caption || '',
    };
  });
}

/**
 * Prune non-essential localStorage items when quota is tight
 */
export function pruneStorageQuotaIfNeeded(): void {
  try {
    // 1. Remove or trim error logs
    const errorLogsKey = 'leap_error_logs_v1';
    localStorage.removeItem(errorLogsKey);

    // 2. Remove obsolete draft keys
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('leap_wizard_draft_temp') || key.startsWith('draft_backup_'))) {
        localStorage.removeItem(key);
      }
    }
  } catch (err) {
    console.warn('[Storage] Non-critical error while pruning quota:', err);
  }
}

/**
 * Save Site Settings safely to LocalStorage with quota protection & auto-compression
 */
export function saveSiteSettingsToStorage(settings: SiteSettings, key: string = SETTINGS_STORAGE_KEY): void {
  try {
    const cleanedSettings: SiteSettings = {
      ...settings,
      homePhotos: sanitizeHomePhotos(settings.homePhotos),
    };
    localStorage.setItem(key, JSON.stringify(cleanedSettings));
  } catch (e) {
    captureWarning('LocalStorage Quota exceeded while saving site settings, initiating emergency compaction', 'storage', {
      error: String(e),
      key,
    });

    try {
      // Step 1: Prune non-essential storage keys
      pruneStorageQuotaIfNeeded();

      // Step 2: Strip any large base64 data URIs completely from homePhotos
      const emergencySettings: SiteSettings = {
        ...settings,
        homePhotos: (settings.homePhotos || []).map((p) => ({
          ...p,
          url: p.url && p.url.startsWith('data:image/')
            ? 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=1200'
            : p.url,
        })),
      };

      localStorage.setItem(key, JSON.stringify(emergencySettings));
    } catch (fallbackErr) {
      console.warn('[Storage] Emergency fallback save for site settings failed quietly to prevent crash:', fallbackErr);
    }
  }
}

/**
 * Load Site Settings safely from LocalStorage
 */
export function loadSiteSettingsFromStorage(fallbackSettings: SiteSettings, key: string = SETTINGS_STORAGE_KEY): SiteSettings {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object') {
        // Sanitize any legacy 'Syria' keys from currentLeadersOfTheMonth and history
        if (parsed.currentLeadersOfTheMonth) {
          delete parsed.currentLeadersOfTheMonth['Syria'];
          delete parsed.currentLeadersOfTheMonth['syria'];
        }
        if (Array.isArray(parsed.leaderOfTheMonthHistory)) {
          parsed.leaderOfTheMonthHistory = parsed.leaderOfTheMonthHistory.filter(
            (h: any) => h.city !== 'Syria' && h.city !== 'syria'
          );
        }
        if (!parsed.contactUs) {
          parsed.contactUs = fallbackSettings.contactUs;
        }
        if (!parsed.homePhotos || !Array.isArray(parsed.homePhotos) || parsed.homePhotos.length === 0) {
          parsed.homePhotos = fallbackSettings.homePhotos;
        }
        return {
          ...fallbackSettings,
          ...parsed,
          homePhotos: sanitizeHomePhotos(parsed.homePhotos || fallbackSettings.homePhotos),
        };
      }
    }
  } catch (e) {
    console.warn('[Storage] Failed to load site settings from storage, using default:', e);
  }
  return fallbackSettings;
}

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
      pruneStorageQuotaIfNeeded();
      // Emergency cleanup: Strip massive data URIs if quota exceeded
      const cleanedProfiles = profiles.map((p) => {
        let photo = p.photo;
        if (photo && photo.startsWith('data:image/') && photo.length > 80000) {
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

