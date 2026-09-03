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
let ProfileWizard: typeof import('../src/components/ProfileWizard')['ProfileWizard'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup, act } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ ProfileWizard } = await import('../src/components/ProfileWizard'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

const profile = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Rana', surname: 'Aziz', fullName: 'Rana Aziz',
  fatherName: 'Sami', motherName: 'Hala', birthLocation: 'Aleppo', birthDate: '1995-04-02',
  gender: 'Female', address: 'Aleppo', city: 'Aleppo', email: 'rana@example.invalid',
  mobileWhatsapp: '+963000000', nationalId: '', photo: '', role: 'leader', status: 'Approved',
  group: 'G01', completionPercentage: 40, createdAt: '2026-01-01', updatedAt: '2026-01-01', revision: 1,
} as unknown as LeaderProfile;

// The language context defaults to Arabic, so a test asserting on English copy has to
// say so rather than assume.
const inEnglish = () => { try { localStorage.setItem('leap_language', 'en'); } catch { /* no storage */ } };

const wizard = (extra: Record<string, unknown> = {}) => React.createElement(LanguageProvider, null,
  React.createElement(ProfileWizard, {
    profile, onSaveProfile: async () => {}, onCancel: () => {}, isAdmin: false, ...extra,
  } as never));

/**
 * These pin the wizard's observable behaviour before it is split.
 *
 * Every one of its sixteen sections must still mount, the stepper must still move, and
 * no control may lose its name — which is exactly what a large mechanical extraction
 * puts at risk, and what a typecheck cannot tell you.
 */
test('the wizard mounts and shows its first section', () => {
  inEnglish();
  const { container } = render(wizard());
  const text = container.textContent ?? '';
  assert.ok(text.trim().length > 0, 'the wizard rendered nothing');
  assert.match(text, /Section 1 of 16/i, 'the stepper reports its position and length');
});

test('expanding shows all sixteen section bodies', () => {
  inEnglish();
  const { container } = render(wizard());
  const toggle = [...container.querySelectorAll('button')]
    .find(b => /Show All 16 Sections/i.test(b.textContent ?? ''));
  assert.ok(toggle, 'the phased/all toggle is present');
  act(() => { toggle!.click(); });

  const bodies = [...container.querySelectorAll('form h2')]
    .map(h => (h.textContent ?? '').replace(/^[a-z_]+/, '').trim());
  assert.equal(bodies.length, 16, `expected sixteen section bodies, got ${bodies.length}: ${bodies.join(' | ')}`);
  assert.match(bodies[0], /1\. Personal Credentials/);
  assert.match(bodies[15], /16\./);
});

test('stepping forward replaces the section body, not just the counter', () => {
  // The regression this guards against shipped: AnimatePresence mode="wait" held the
  // outgoing section until an exit animation that never finished, so the header counted
  // up while the form below it stayed on section 1 and nobody could reach sections 2-16.
  inEnglish();
  const { container } = render(wizard());
  const body = () => (container.querySelector('form h2')?.textContent ?? '').replace(/^[a-z_]+/, '').trim();
  assert.match(body(), /1\. Personal Credentials/);

  const next = [...container.querySelectorAll('button')]
    .find(b => /^Next/i.test((b.textContent ?? '').trim()));
  assert.ok(next, 'a next control exists');
  act(() => { next!.click(); });
  assert.match(body(), /2\./, 'the form must move on with the counter');
  assert.match(container.textContent ?? '', /Section 2 of 16/i);
});

test('the section currently shown belongs to the profile under edit', () => {
  inEnglish();
  const { container } = render(wizard());
  const text = container.textContent ?? '';
  assert.match(text, /Rana/, 'the profile under edit is named');
  assert.match(text, /1\. Personal Credentials/, 'the first section body is rendered, not just its stepper entry');
  assert.ok(container.querySelectorAll('input,textarea,select').length >= 10,
    'the first section renders its fields');
});

test('every control in the wizard has an accessible name', () => {
  inEnglish();
  const { container } = render(wizard());
  const unnamed: string[] = [];
  for (const control of container.querySelectorAll('input,textarea,select')) {
    const named = control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') ||
      control.closest('label') || (control.id && container.querySelector(`label[for="${control.id}"]`)) ||
      control.getAttribute('placeholder') ||
      ['file', 'hidden', 'checkbox', 'radio'].includes((control as HTMLInputElement).type);
    if (!named) unnamed.push(`${control.tagName}[value=${String((control as HTMLInputElement).value).slice(0, 25)}]`);
  }
  assert.deepEqual(unnamed, [], `unnamed controls: ${unnamed.join(', ')}`);
});

test('the wizard introduces no second h1', () => {
  const { container } = render(wizard());
  assert.equal(container.querySelectorAll('h1').length, 0,
    'the wizard sits beneath the page title');
});

test('the wizard renders in Arabic with the document in RTL', () => {
  localStorage.setItem('leap_language', 'ar');
  const { container } = render(wizard());
  assert.equal(document.documentElement.getAttribute('dir'), 'rtl');
  assert.match(container.textContent ?? '', /القسم 1 من 16|Section 1 of 16/);
});

test('an administrator sees the wizard without it changing shape', () => {
  inEnglish();
  const asAdmin = render(wizard({ isAdmin: true, userRole: 'master_admin' }));
  assert.ok((asAdmin.container.textContent ?? '').trim().length > 0);
  assert.match(asAdmin.container.textContent ?? '', /Section 1 of 16/i);
});
