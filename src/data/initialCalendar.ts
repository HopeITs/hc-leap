import { CalendarEvent } from '../types';

export const CALENDAR_STORAGE_KEY = 'leap_calendar_events_v2';
export const INITIATIVES_STORAGE_KEY = 'leap_calendar_initiatives_v2';

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    title: 'Executive Leadership Summit & Program Launch',
    description: 'Executive summit gathering leadership at Christian Hope Center Aleppo to discuss community impact and servant leadership development.',
    date: '2026-08-12',
    time: '09:00 AM - 03:00 PM',
    category: 'Initiative Launch',
    city: 'Aleppo',
    location: 'Saint George Community Hall, Aleppo',
    organizerName: 'HCCT (Aleppo)',
    organizerProfileId: 'lead-owner-hcct',
    initiativeId: 'init-1',
    initiativeTitle: 'LEAP Strategic Community Leadership',
    status: 'Upcoming',
    targetAudience: 'Community leaders, trainers, and program coordinators.',
    rsvps: ['HCCT (Aleppo)'],
  },
  {
    id: 'evt-2',
    title: 'Strategic Governance & Capacity Building Workshop',
    description: 'Session exploring servant leadership, institutional excellence, and strategic program governance.',
    date: '2026-08-18',
    time: '05:00 PM - 08:00 PM',
    category: 'Training Session',
    city: 'Aleppo',
    location: 'Christian Hope Center, Aleppo',
    organizerName: 'HCCT (Aleppo)',
    organizerProfileId: 'lead-owner-hcct',
    initiativeId: 'init-1',
    initiativeTitle: 'LEAP Strategic Community Leadership',
    status: 'Upcoming',
    targetAudience: 'Leadership members and department heads.',
    rsvps: ['HCCT (Aleppo)'],
  },
];

export function getStoredCalendarEvents(): CalendarEvent[] {
  try {
    const saved = localStorage.getItem(CALENDAR_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Failed to parse saved calendar events', e);
  }
  return INITIAL_EVENTS;
}
