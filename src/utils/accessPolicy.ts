import type {AuthSession} from '../types/auth';
import type {LeaderProfile,ViewTab} from '../types';

// UI policy complements server checks; it never grants access to private API data.
export function canAccessView(session: AuthSession|null, tab: ViewTab, profileId=''): boolean {
  if(['home','about','register'].includes(tab)) return true;
  if(!session || session.status==='Rejected') return false;
  if(tab==='wizard' || tab==='profile-view') {
    if(profileId===session.profileId) return true;
    return session.status==='Approved' && (tab==='profile-view' || session.isAdmin);
  }
  if(session.status!=='Approved') return false;
  return tab!=='admin' || session.isAdmin;
}

export function actingProfile(profiles: LeaderProfile[], id?: string): LeaderProfile|null {
  return id ? profiles.find(profile=>profile.id===id) ?? null : null;
}

export function toggleAttendance(ids: string[], actorId: string): string[] {
  if(!actorId) throw new Error('A signed-in participant is required.');
  return ids.includes(actorId) ? ids.filter(id=>id!==actorId) : [...new Set([...ids,actorId])];
}
