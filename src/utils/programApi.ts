import type {CalendarEvent, InitiativeItem, ProfileVisitPass, SiteSettings, VisitDuration} from '../types';
import {apiRequest} from './apiClient';

export type Published<T> = T & {publicationStatus?:'pending'|'published'|'rejected';revision?:number};
export const fetchProgramEntries=()=>apiRequest<{events:Published<CalendarEvent>[];initiatives:Published<InitiativeItem>[]}>('/program/entries');
export const createCalendarEvent=(entry:Omit<CalendarEvent,'id'|'organizerName'|'organizerProfileId'|'rsvps'>)=>
  apiRequest<{entry:Published<CalendarEvent>}>('/program/entries',{method:'POST',body:{kind:'event',entry}});
export const createInitiative=(entry:Omit<InitiativeItem,'id'|'leadName'|'leadProfileId'>)=>
  apiRequest<{entry:Published<InitiativeItem>}>('/program/entries',{method:'POST',body:{kind:'initiative',entry}});
export const toggleProgramRsvp=(id:string)=>apiRequest<{rsvps:string[]}>(`/program/events/${encodeURIComponent(id)}/rsvp`,{method:'POST',body:{}});
export const fetchSiteSettings=()=>apiRequest<{settings:SiteSettings|null;revision:number}>('/program/settings');
export const saveSiteSettings=(settings:SiteSettings,revision:number)=>apiRequest<{settings:SiteSettings;revision:number}>('/program/settings',{method:'PUT',body:{settings,revision}});
export const fetchVisitPasses=()=>apiRequest<{passes:ProfileVisitPass[]}>('/program/visits');
export const createVisitPassOnServer=(input:{type:'request'|'invitation';otherProfileId:string;duration?:VisitDuration;message?:string})=>apiRequest('/program/visits',{method:'POST',body:input});
export const updateVisitPassOnServer=(id:string,status:'approved'|'rejected'|'revoked',duration?:VisitDuration)=>apiRequest(`/program/visits/${encodeURIComponent(id)}`,{method:'PATCH',body:{status,duration}});
export const submitProgramForm=(body:Record<string,unknown>)=>apiRequest<{receiptId:string;status:'received'}>('/program/submissions',{method:'POST',body});
