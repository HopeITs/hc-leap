import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';
import type { LeaderProfile } from '../src/types';

let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let act: typeof import('@testing-library/react')['act'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let ProfileDisplay: typeof import('../src/components/ProfileDisplay')['ProfileDisplay'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup, act } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ ProfileDisplay } = await import('../src/components/ProfileDisplay'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

const profile = {
  id: '7b9b649d-c5c3-44b9-9fa3-2281e93972f6',
  name: 'Rana', surname: 'Aziz', fullName: 'Rana Aziz',
  fatherName: 'Sami', motherName: 'Hala', birthLocation: 'Aleppo', birthDate: '1995-04-02',
  gender: 'Female', address: 'Aleppo', city: 'Aleppo', email: 'rana@example.invalid',
  mobileWhatsapp: '+963000', nationalId: '', photo: '', role: 'leader', status: 'Approved',
  group: 'G01', leadershipQuote: 'Serve first.', executiveBiography: 'A summary.',
  completionPercentage: 20, createdAt: '2026-01-01', updatedAt: '2026-01-01', revision: 1,
} as unknown as LeaderProfile;

// Viewed by its own owner. Anyone else meets the visit-pass gate, which is correct
// behaviour and not what these tests are about.
const display = () => React.createElement(LanguageProvider, null,
  React.createElement(ProfileDisplay, {
    profile, allProfiles: [profile],
    onEditProfile: () => {}, onBackToLobby: () => {},
    loggedInUserId: profile.id, isOwner: true, userRole: 'leader',
  } as never));

const headings = (root: HTMLElement) =>
  [...root.querySelectorAll('h2,h3')].map(h => (h.textContent ?? '').replace(/^[a-z_]+/, '').trim());

test('choosing a section narrows the view to that section', () => {
  // The regression this guards against shipped: AnimatePresence mode="wait" held the
  // outgoing panel until an exit animation that never completed, so every section tab
  // was inert and the profile stayed on whatever it first rendered.
  localStorage.setItem('leap_language', 'en');
  const { container } = render(display());
  const before = headings(container);
  assert.ok(before.length > 10, `the overview shows every section, got ${before.length}`);

  const tab = [...container.querySelectorAll('button')]
    .find(b => /3\. Education/.test(b.textContent ?? ''));
  assert.ok(tab, 'the Education section tab exists');
  act(() => { tab!.click(); });

  const after = headings(container);
  assert.ok(after.length < before.length,
    `selecting one section must hide the others (${before.length} -> ${after.length})`);
  assert.ok(after.some(h => /Education/i.test(h)), 'the chosen section is shown');
  assert.ok(!after.some(h => /Leadership Philosophy/i.test(h)),
    'the sections that were not chosen are gone');
});

test('returning to the overview restores every section', () => {
  localStorage.setItem('leap_language', 'en');
  const { container } = render(display());
  const overview = headings(container).length;

  const one = [...container.querySelectorAll('button')].find(b => /3\. Education/.test(b.textContent ?? ''));
  act(() => { one!.click(); });
  const all = [...container.querySelectorAll('button')].find(b => /Full Overview/i.test(b.textContent ?? ''));
  assert.ok(all, 'the overview tab exists');
  act(() => { all!.click(); });

  assert.equal(headings(container).length, overview, 'the overview comes back intact');
});
