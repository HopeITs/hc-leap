import { LeaderProfile } from '../types';

export function getProfileSlug(profile: LeaderProfile): string {
  if (!profile) return 'profile';

  const name = (profile.name || profile.fullName?.split(' ')[0] || '').trim();
  const surname = (profile.surname || profile.fullName?.split(' ').slice(1).join(' ') || '').trim();

  let slug = '';
  if (name && surname) {
    slug = `${name}.${surname}`.toLowerCase();
  } else if (profile.fullName) {
    slug = profile.fullName.trim().toLowerCase().replace(/\s+/g, '.');
  } else {
    slug = profile.id.toLowerCase();
  }

  // Sanitize: keep letters, numbers, and dots
  const sanitized = slug.replace(/[^a-z0-9.]/g, '').replace(/\.+/g, '.');
  return sanitized || profile.id.toLowerCase();
}

export function getProfileUrl(profile: LeaderProfile): string {
  const slug = getProfileSlug(profile);
  return `${window.location.origin}/leaders/${slug}`;
}
