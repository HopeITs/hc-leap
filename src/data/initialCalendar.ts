import { CalendarEvent } from '../types';

export const CALENDAR_STORAGE_KEY = 'leap_calendar_events_v2';
export const INITIATIVES_STORAGE_KEY = 'leap_calendar_initiatives_v2';

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'evt-1',
    title: 'Youth Hope Leadership Summit & Launch',
    description: 'A 2-day regional summit gathering youth leaders from Aleppo to discuss community impact and ethical servant leadership.',
    date: '2026-08-12',
    time: '09:00 AM - 03:00 PM',
    category: 'Initiative Launch',
    city: 'Aleppo',
    location: 'Saint George Community Hall, Aleppo',
    organizerName: 'Joseph Krikorian',
    organizerProfileId: 'leap-001',
    initiativeId: 'init-1',
    initiativeTitle: 'Aleppo Youth Hope Leadership Initiative',
    status: 'Upcoming',
    targetAudience: 'Youth leaders aged 18-35 across Aleppo parish communities.',
    rsvps: ['Joseph Krikorian', 'Maria Haddad', 'George Shammas'],
  },
  {
    id: 'evt-2',
    title: 'DISC Personality & Team Dynamics Workshop',
    description: 'Interactive session exploring DISC personality profiles, conflict resolution in ministry teams, and communication synergy.',
    date: '2026-08-18',
    time: '05:00 PM - 08:00 PM',
    category: 'Training Session',
    city: 'Online',
    location: 'Interactive Zoom Webinar',
    organizerName: 'Dr. Antoine Boutros',
    organizerProfileId: 'leap-002',
    initiativeId: 'init-2',
    initiativeTitle: 'Syria Leadership Capacity Building Series',
    status: 'Upcoming',
    targetAudience: 'All LEAP cohort members, trainers, and local youth ministry coordinators.',
    rsvps: ['Joseph Krikorian', 'Rita Al-Salim', 'Samer Sarkis', 'Grace Khoury'],
  },
  {
    id: 'evt-3',
    title: 'Spiritual Formation & SHAPE Growth Retreat',
    description: 'A quiet day of spiritual renewal, SHAPE spiritual gifts evaluation, and personal prayer reflection.',
    date: '2026-08-22',
    time: '08:30 AM - 04:00 PM',
    category: 'Spiritual Retreat',
    city: 'Damascus',
    location: 'Saydnaya Retreat Center, Damascus Rural',
    organizerName: 'Father Boutros Sarkis',
    initiativeId: 'init-3',
    initiativeTitle: 'Damascus Spiritual Growth & SHAPE Journey',
    status: 'Upcoming',
    targetAudience: 'LEAP Leaders in Damascus and Homs cohorts.',
    rsvps: ['Rita Al-Salim', 'Joseph Krikorian', 'Michael Tarabay'],
  },
  {
    id: 'evt-4',
    title: 'Community Hope Bread & Medical Support Distribution',
    description: 'Field outreach initiative distributing essential aid, food baskets, and medical support vouchers to vulnerable families.',
    date: '2026-08-28',
    time: '10:00 AM - 02:00 PM',
    category: 'Community Outreach',
    city: 'Homs',
    location: 'Hope Relief Center, Al-Hamidiyah, Homs',
    organizerName: 'Rita Al-Salim',
    organizerProfileId: 'leap-003',
    initiativeId: 'init-4',
    initiativeTitle: 'Homs Relief & Dignity Outreach',
    status: 'Upcoming',
    targetAudience: 'Local community members in need & volunteer relief teams.',
    rsvps: ['Rita Al-Salim', 'George Shammas'],
  },
  {
    id: 'evt-5',
    title: 'Christian Leaders Heritage & History Seminar',
    description: 'In-depth historical study of prominent Christian leaders in Middle Eastern history and their enduring legacy.',
    date: '2026-09-05',
    time: '06:00 PM - 08:30 PM',
    category: 'Youth Seminar',
    city: 'Lattakia',
    location: 'Saint Michael Cultural Center, Lattakia',
    organizerName: 'George Shammas',
    status: 'Upcoming',
    targetAudience: 'Church history enthusiasts and young community leaders.',
    rsvps: ['George Shammas', 'Joseph Krikorian'],
  },
  {
    id: 'evt-6',
    title: 'Strategic SMART Goals & Impact Evaluation Forum',
    description: 'Mid-term evaluation forum where leaders present their SMART goal progress, metrics, and receive peer coaching.',
    date: '2026-09-15',
    time: '11:00 AM - 03:00 PM',
    category: 'Evaluation',
    city: 'Tartous',
    location: 'Tartous Hope Center Conference Room',
    organizerName: 'LEAP Executive Board',
    status: 'Upcoming',
    targetAudience: 'LEAP program evaluation committee and registered leaders.',
    rsvps: ['Joseph Krikorian', 'Rita Al-Salim', 'Maria Haddad'],
  },
  {
    id: 'evt-7',
    title: 'Annual Leadership Cohort Graduation & Honors Night',
    description: 'Grand celebration honoring the graduating leaders, awarding Leader of the Month badges, and showcasing completed initiatives.',
    date: '2026-10-10',
    time: '06:00 PM - 09:30 PM',
    category: 'Leadership Forum',
    city: 'Damascus',
    location: 'Damascus Christian Hope Auditorium',
    organizerName: 'Dr. Antoine Boutros',
    status: 'Upcoming',
    targetAudience: 'Graduates, families, parish leaders, and community partners.',
    rsvps: ['Joseph Krikorian', 'Rita Al-Salim', 'George Shammas', 'Grace Khoury', 'Samer Sarkis'],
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
