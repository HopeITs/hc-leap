import type { ViewTab } from '../types';

const tabs = new Set<ViewTab>(['home','leaders','lobby','register','wizard','profile-view','admin','about','leaders-lobby','resources','calendar']);
export function readNavigation(url: URL): { tab: ViewTab; profile: string } {
  const value = url.searchParams.get('tab');
  let profile = url.searchParams.get('profile') || url.searchParams.get('id') || '';
  const match = /^\/leaders\/([^/]+)\/?$/.exec(url.pathname);
  if (match) { try { profile = decodeURIComponent(match[1]); } catch { profile = ''; } }
  if (profile) return { tab: value === 'wizard' ? 'wizard' : 'profile-view', profile };
  return { tab: value && tabs.has(value as ViewTab) ? value as ViewTab : 'home', profile: '' };
}
export function navigationUrl(tab: ViewTab, profileId: string): string {
  if ((tab === 'profile-view' || tab === 'wizard') && profileId) return `/leaders/${encodeURIComponent(profileId)}${tab === 'wizard' ? '?tab=wizard' : ''}`;
  return tab === 'home' ? '/' : `/?tab=${tab}`;
}
