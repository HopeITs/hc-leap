import type {CalendarEvent, InitiativeItem, ProfileVisitPass, SiteSettings, VisitDuration} from '../types';
import {apiRequest} from './apiClient';

export type Published<T> = T & {publicationStatus?:'pending'|'published'|'rejected';revision?:number};
export interface ProgramEntriesPage {
  events: Published<CalendarEvent>[];
  initiatives: Published<InitiativeItem>[];
  /**
   * Attendee display names by profile id.
   *
   * An RSVP is stored as an id, and the client holds one page of the directory rather
   * than the whole roster, so it cannot be relied on to translate an arbitrary id. The
   * server sends the names alongside the ids that need them.
   */
  rsvpNames: Record<string, string>;
  nextOffset: number | null;
  total: number;
}

/**
 * Loads calendar entries, following the server's continuation rather than stopping at
 * whatever the first page happened to hold. The endpoint used to cap at 500 with no way
 * to know it had, so entry 501 was simply missing from the calendar.
 */
export async function fetchProgramEntries(): Promise<ProgramEntriesPage> {
  const events: Published<CalendarEvent>[] = [];
  const initiatives: Published<InitiativeItem>[] = [];
  const rsvpNames: Record<string, string> = {};
  let offset: number | null = 0;
  let total = 0;
  // Ten pages of 500 is far beyond any real programme; the bound exists so a server
  // that kept reporting a continuation could never spin this loop forever.
  for (let page = 0; page < 10 && offset !== null; page++) {
    const body: ProgramEntriesPage = await apiRequest(`/program/entries?offset=${offset}`);
    events.push(...body.events);
    initiatives.push(...body.initiatives);
    Object.assign(rsvpNames, body.rsvpNames ?? {});
    total = body.total;
    offset = body.nextOffset;
  }
  return { events, initiatives, rsvpNames, nextOffset: offset, total };
}
export const createCalendarEvent=(entry:Omit<CalendarEvent,'id'|'organizerName'|'organizerProfileId'|'rsvps'>)=>
  apiRequest<{entry:Published<CalendarEvent>}>('/program/entries',{method:'POST',body:{kind:'event',entry}});
export const createInitiative=(entry:Omit<InitiativeItem,'id'|'leadName'|'leadProfileId'>)=>
  apiRequest<{entry:Published<InitiativeItem>}>('/program/entries',{method:'POST',body:{kind:'initiative',entry}});
export const toggleProgramRsvp=(id:string)=>apiRequest<{rsvps:string[];rsvpNames:Record<string,string>}>(`/program/events/${encodeURIComponent(id)}/rsvp`,{method:'POST',body:{}});
export const fetchSiteSettings=()=>apiRequest<{settings:SiteSettings|null;revision:number}>('/program/settings');
export const saveSiteSettings=(settings:SiteSettings,revision:number)=>apiRequest<{settings:SiteSettings;revision:number}>('/program/settings',{method:'PUT',body:{settings,revision}});
export const fetchVisitPasses=()=>apiRequest<{passes:ProfileVisitPass[]}>('/program/visits');
export const createVisitPassOnServer=(input:{type:'request'|'invitation';otherProfileId:string;duration?:VisitDuration;message?:string})=>apiRequest('/program/visits',{method:'POST',body:input});
export const updateVisitPassOnServer=(id:string,status:'approved'|'rejected'|'revoked',duration?:VisitDuration)=>apiRequest(`/program/visits/${encodeURIComponent(id)}`,{method:'PATCH',body:{status,duration}});
export const submitProgramForm=(body:Record<string,unknown>)=>apiRequest<{receiptId:string;status:'received'}>('/program/submissions',{method:'POST',body});
