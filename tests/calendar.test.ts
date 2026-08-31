import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCalendarFile, eventDateLines, localDateValue, progressValue } from '../src/utils/calendar';
import type { CalendarEvent } from '../src/types';

test('program events export actual morning/evening times in UTC', () => {
  assert.deepEqual(eventDateLines({date:'2026-08-18',time:'05:00 PM - 08:00 PM'}),['DTSTART:20260818T140000Z','DTEND:20260818T170000Z']);
  assert.deepEqual(eventDateLines({date:'2026-08-12',time:'09:00 AM - 03:00 PM'}),['DTSTART:20260812T060000Z','DTEND:20260812T120000Z']);
});
test('calendar export handles overnight ranges and exclusive all-day end dates', () => {
  assert.deepEqual(eventDateLines({date:'2026-12-31',time:'23:00 - 01:00'}),['DTSTART:20261231T200000Z','DTEND:20261231T220000Z']);
  assert.deepEqual(eventDateLines({date:'2026-12-31'}),['DTSTART;VALUE=DATE:20261231','DTEND;VALUE=DATE:20270101']);
});
test('invalid dates and times fail visibly instead of generating invented appointments', () => {
  for (const event of [{date:'2026-02-30'},{date:'2026-08-18',time:'25:00 - 26:00'},{date:'2026-08-18',time:'evening'},{date:'2026-08-18',time:'10:00 - 10:00'}]) {
    assert.throws(()=>eventDateLines(event));
  }
});
test('ICS escapes content injection, folds UTF-8 safely and preserves cancelled status', () => {
  const event = {id:'event-1',date:'2026-08-18',title:'مرحبا '.repeat(30)+'\r\nBEGIN:VEVENT',description:'a,b;c\\d',location:'Hall',status:'Cancelled'} as CalendarEvent;
  const output = createCalendarFile(event,new Date('2026-08-01T00:00:00Z'));
  assert.equal(output.split('\r\nBEGIN:VEVENT').length,2);
  assert.match(output,/DTSTAMP:20260801T000000Z/);
  assert.match(output,/UID:event-1@leap-calendar/);
  assert.match(output,/STATUS:CANCELLED/);
  assert.match(output,/DESCRIPTION:a\\,b\\;c\\\\d/);
  for (const line of output.split('\r\n')) assert(Buffer.byteLength(line,'utf8')<=75);
  assert(output.replace(/\r\n /g,'').includes('SUMMARY:'+'مرحبا '.repeat(30)+'\\nBEGIN:VEVENT'));
});
test('local form dates retain the selected day and initiative progress preserves zero', () => {
  assert.equal(localDateValue(new Date(2027,0,1,0,15)),'2027-01-01');
  assert.equal(progressValue(0),0);
  assert.equal(progressValue(undefined),0);
  assert.equal(progressValue('100'),100);
  for (const value of [-1,101,NaN,'invalid']) assert.throws(()=>progressValue(value));
});
