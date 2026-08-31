import { SiteSettings, HomePhoto } from '../types';
import { captureWarning } from './errorTracker';

export const SETTINGS_STORAGE_KEY = 'leap_site_settings_v1';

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

