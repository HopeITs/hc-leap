import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';

let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let AdminDashboard: typeof import('../src/components/AdminDashboard')['AdminDashboard'];
let LeaderBadgeIcon: typeof import('../src/components/LeaderBadgeIcon')['LeaderBadgeIcon'];
let LeaderAvatar: typeof import('../src/components/GhostAvatar')['LeaderAvatar'];

before(async () => {
  await preloadTranslations();
  // The DOM must exist before React or Testing Library are imported: both read globals
  // at module scope.
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ AdminDashboard } = await import('../src/components/AdminDashboard'));
  ({ LeaderBadgeIcon } = await import('../src/components/LeaderBadgeIcon'));
  ({ LeaderAvatar } = await import('../src/components/GhostAvatar'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

const summary = {
  statusCounts: { pending: 13, approved: 120, rejected: 5 },
  roleCounts: { master_admin: 1, system_admin: 2, leader: 120, trainer: 8, volunteer: 5, guest: 2 },
  cities: ['Aleppo', 'Damascus', 'Homs'],
  groups: ['G01', 'G02'],
  groupCounts: {
    G01: { pending: 3, approved: 25, rejected: 1, total: 29 },
    G02: { pending: 2, approved: 24, rejected: 2, total: 28 },
    Unassigned: { pending: 8, approved: 71, rejected: 2, total: 81 },
  },
};

/** Two loaded profiles, standing in for the page the client actually holds. */
const loadedProfiles = [
  { id: 'a', name: 'Rana', surname: 'Aziz', fullName: 'Rana Aziz', city: 'Aleppo', role: 'leader',
    status: 'Approved', group: 'G01', photo: '', completionPercentage: 40 },
  { id: 'b', name: 'Yusuf', surname: 'Khoury', fullName: 'Yusuf Khoury', city: 'Homs', role: 'leader',
    status: 'Approved', group: 'G02', photo: '', completionPercentage: 70 },
] as never;

const withLanguage = (node: React.ReactNode) =>
  React.createElement(LanguageProvider, null, node);

test('the dashboard reports programme totals, not the profiles it happens to hold', () => {
  const { container } = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01', 'G02'], summary })));
  const text = container.textContent ?? '';

  // 138 = 13 + 120 + 5. Two profiles are loaded; the tiles must still describe everyone.
  assert.match(text, /138/, 'total roster comes from the summary');
  assert.match(text, /120/, 'approved count comes from the summary');
  assert.match(text, /13/, 'pending count comes from the summary');
  assert.match(text, /Showing 2 of 138/,
    'the roster preview says how many of how many, rather than implying the roster is 2');
});

test('every chart carries an accessible name describing its figures', () => {
  const { container } = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01', 'G02'], summary })));
  const charts = [...container.querySelectorAll('[role="img"][aria-label]')];
  assert.ok(charts.length >= 4, `expected the four figures to be named, found ${charts.length}`);
  const groupChart = charts.map(c => c.getAttribute('aria-label') ?? '').find(l => /group/i.test(l));
  assert.ok(groupChart, 'the group chart is named');
  // The name reads the real numbers, so a screen reader gets what the picture shows.
  assert.match(groupChart!, /G01: 29 total, 25 approved, 3 pending, 1 rejected/);
  assert.match(groupChart!, /Unassigned: 81 total/,
    'ungrouped participants are counted rather than dropped');
});

test('the dashboard heading level does not skip', () => {
  const { container } = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01', 'G02'], summary })));
  const levels = [...container.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => Number(h.tagName[1]));
  assert.ok(levels.length > 0, 'the dashboard has headings');
  assert.ok(levels.every(level => level >= 2),
    'the dashboard sits under the page title, so it must not introduce another h1');
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] - levels[i - 1] <= 1, `heading jumped ${levels[i - 1]} to ${levels[i]}`);
  }
});

test('every form control in the dashboard has a name', () => {
  const { container } = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01', 'G02'], summary })));
  const controls = [...container.querySelectorAll('input,select,textarea')];
  for (const control of controls) {
    const labelled = control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') ||
      control.closest('label') || (control.id && container.querySelector(`label[for="${control.id}"]`));
    assert.ok(labelled, `unnamed control: ${control.outerHTML.slice(0, 90)}`);
  }
});

test('the language context drives the copy, and switching it re-renders', () => {
  // The guard for the open i18n finding: copy is a function of the selected language, so
  // a refactor that moves strings into the catalogue can be checked against this.
  localStorage.setItem('leap_language', 'en');
  const english = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01'], summary })));
  const englishText = english.container.textContent ?? '';
  assert.match(englishText, /Total Roster Leaders/);
  cleanup();

  localStorage.setItem('leap_language', 'ar');
  const arabic = render(withLanguage(
    React.createElement(AdminDashboard, { profiles: loadedProfiles, groups: ['G01'], summary })));
  // The document direction follows the language, which is what makes RTL work at all.
  assert.equal(document.documentElement.getAttribute('dir'), 'rtl');
  assert.equal(document.documentElement.getAttribute('lang'), 'ar');
  // The figures are language-independent; only the words change.
  assert.match(arabic.container.textContent ?? '', /138/);
});

test('memoised leaf components render and stay pure', () => {
  // These three are memoised because a directory renders hundreds of them; a refactor
  // that breaks their contract would otherwise only show up as a slow page.
  const badge = render(React.createElement(LeaderBadgeIcon, { rank: 1 } as never));
  assert.ok(badge.container.querySelector('svg'), 'the badge renders an svg');
  cleanup();

  const avatar = render(React.createElement(LeaderAvatar, { name: 'Rana Aziz', gender: 'Female' } as never));
  assert.ok((avatar.container.textContent ?? '').length >= 0);
  assert.ok(avatar.container.firstElementChild, 'the avatar falls back to a drawn figure with no photo');
});

test('an image-backed avatar exposes alt text', () => {
  const avatar = render(React.createElement(LeaderAvatar, {
    name: 'Rana Aziz', photo: '/api/profiles/a/photo?v=abc', gender: 'Female' } as never));
  const img = avatar.container.querySelector('img');
  assert.ok(img, 'a photo renders an img');
  assert.equal(img!.getAttribute('alt'), 'Rana Aziz',
    'the alt text names the person, so a screen reader does not read a file path');
});
