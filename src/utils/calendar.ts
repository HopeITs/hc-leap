import type { CalendarEvent } from '../types';

export const PROGRAM_TIME_ZONE = 'Asia/Damascus';

export function localDateValue(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

export function progressValue(value: unknown): number {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number < 0 || number > 100) throw new Error('Progress must be between 0 and 100.');
  return number;
}

function dateValue(value: string): Date {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== value) {
    throw new Error('Enter a valid event date.');
  }
  return date;
}

function clockMinutes(value: string): number {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value.trim());
  if (!match) throw new Error('Use a time range such as 10:00 AM - 12:00 PM or 14:00 - 16:00.');
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (minute > 59 || hour > (match[3] ? 12 : 23) || (match[3] && hour < 1)) throw new Error('Invalid event time.');
  if (match[3]) hour = hour % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hour * 60 + minute;
}

// Convert the program's wall clock to UTC independently of the viewer's time zone.
function zonedTime(date: Date, minutes: number, timeZone: string): Date {
  const wallTime = date.getTime() + minutes * 60000;
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone, year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23' });
  let instant = wallTime;
  for (let i=0; i<3; i++) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
    const observed = Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute),Number(parts.second));
    if (observed === wallTime) return new Date(instant);
    instant += wallTime - observed;
  }
  throw new Error('This time does not exist in the event time zone. Choose another time.');
}

export function eventDateLines(event: Pick<CalendarEvent,'date'|'time'|'timeZone'>): string[] {
  const date = dateValue(event.date);
  if (!event.time?.trim() || /^all day$/i.test(event.time.trim())) {
    const end = new Date(date.getTime()+86400000);
    return [`DTSTART;VALUE=DATE:${event.date.replaceAll('-','')}`,`DTEND;VALUE=DATE:${end.toISOString().slice(0,10).replaceAll('-','')}`];
  }
  const range = event.time.split(/\s*[-–—]\s*/);
  if (range.length !== 2) throw new Error('Enter both a start and end time.');
  const start = clockMinutes(range[0]);
  let end = clockMinutes(range[1]);
  if (start === end) throw new Error('Start and end times must differ.');
  if (end < start) end += 1440; // Explicit overnight range.
  const zone = event.timeZone || PROGRAM_TIME_ZONE;
  const stamp = (value: Date) => value.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
  return [`DTSTART:${stamp(zonedTime(date,start,zone))}`,`DTEND:${stamp(zonedTime(date,end,zone))}`];
}

function icsText(value: string): string {
  return value.replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
}

// RFC 5545 lines are limited by UTF-8 octets, not JavaScript character count.
function foldLine(value: string): string {
  const encoder = new TextEncoder();
  let line = '', bytes = 0, result = '';
  for (const character of value) {
    const length = encoder.encode(character).length;
    if (bytes + length > 75) { result += line + '\r\n'; line = ' '; bytes = 1; }
    line += character; bytes += length;
  }
  return result + line;
}

export function createCalendarFile(event: CalendarEvent, now = new Date()): string {
  return [ 'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LEAP//Program Calendar//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',
    `UID:${encodeURIComponent(event.id)}@leap-calendar`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z')}`,
    ...eventDateLines(event), `SUMMARY:${icsText(event.title)}`,`DESCRIPTION:${icsText(event.description)}`,
    `LOCATION:${icsText(event.location)}`,`STATUS:${event.status === 'Cancelled' ? 'CANCELLED' : 'CONFIRMED'}`,
    'END:VEVENT','END:VCALENDAR','' ].map(foldLine).join('\r\n');
}
