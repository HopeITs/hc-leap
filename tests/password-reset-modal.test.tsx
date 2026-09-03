import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';

/**
 * The administrator's half of account recovery (finding L-02).
 *
 * The endpoint is only half a feature: an API nobody can reach is exactly the mistake
 * that made the visit-pass subsystem inert. These tests cover the surface an
 * administrator actually operates — that the token is shown, that it is labelled as
 * single-use and time-limited, that a failure says so rather than showing a blank panel,
 * and that the token is not left on screen after the panel closes.
 */

let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let screen: typeof import('@testing-library/react')['screen'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let PasswordResetModal: typeof import('../src/components/PasswordResetModal')['PasswordResetModal'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, screen, cleanup } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ PasswordResetModal } = await import('../src/components/PasswordResetModal'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

const TOKEN = 'a'.repeat(64);

/**
 * Renders the panel in a chosen language.
 *
 * Arabic is this application's default, not a translation bolted on, so the copy that
 * carries the operational warnings is asserted in both languages rather than in whichever
 * one happens to render first.
 */
function show(props: Partial<Parameters<typeof PasswordResetModal>[0]> = {}, language: 'en' | 'ar' = 'en') {
  localStorage.setItem('leap_language', language);
  return render(
    React.createElement(LanguageProvider, null,
      React.createElement(PasswordResetModal, {
        open: true,
        participantName: 'Rania Haddad',
        state: { status: 'issued', token: TOKEN, expiresInMinutes: 30 },
        onClose: () => {},
        ...props,
      } as Parameters<typeof PasswordResetModal>[0])));
}

test('the issued token is shown so the administrator can hand it over', () => {
  show();
  assert(screen.getByText(TOKEN), 'the administrator cannot deliver a token they cannot see');
});

test('the panel names the participant the token belongs to', () => {
  show();
  assert(screen.getByText(/Rania Haddad/), 'issuing a reset for the wrong person must be hard to do by accident');
});

test('the panel says the token is single use and when it expires', () => {
  show();
  const body = document.body.textContent ?? '';
  assert.match(body, /once/i, 'an administrator who assumes it is reusable will hand out a dead token');
  assert.match(body, /30 minutes/i, 'the window has to be stated or it cannot be planned around');
});

test('the Arabic panel carries the same warnings, not a shorter version of them', () => {
  show({}, 'ar');
  const body = document.body.textContent ?? '';
  assert.match(body, /مرة واحدة/, 'the single-use warning must survive translation');
  assert.match(body, /30 دقيقة/, 'the expiry window must survive translation');
});

test('a pending request shows progress rather than an empty panel', () => {
  show({ state: { status: 'issuing' } });
  assert.equal(screen.queryByText(TOKEN), null);
  assert.match(document.body.textContent ?? '', /issuing/i);
});

test('a failure explains itself instead of showing a blank panel', () => {
  show({ state: { status: 'failed', message: 'You cannot issue a password reset for this account.' } });
  assert(screen.getByText(/You cannot issue a password reset for this account\./));
  assert.equal(screen.queryByText(TOKEN), null, 'no token may appear on a failed issue');
});

test('a closed panel renders nothing, so the token cannot linger behind a dialog', () => {
  show({ open: false });
  assert.equal(screen.queryByText(TOKEN), null);
});

test('every control in the panel has an accessible name', () => {
  show();
  const controls = Array.from(document.querySelectorAll('button'));
  assert(controls.length > 0, 'the panel must at least be closable');
  for (const control of controls) {
    const name = (control.textContent ?? '').trim() || control.getAttribute('aria-label') || '';
    assert(name.length > 0, `a control in the reset panel has no accessible name: ${control.outerHTML}`);
  }
});

test('the panel is announced as a dialog', () => {
  show();
  const dialog = document.querySelector('[role="dialog"]');
  assert(dialog, 'a panel carrying a credential must be a real dialog, not a floating div');
  assert(dialog.getAttribute('aria-modal') === 'true');
});
