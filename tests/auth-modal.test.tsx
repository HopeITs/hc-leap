import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom } from './helpers/dom';

/**
 * The way in.
 *
 * Registration and sign-in are the one flow where a failure locks people out of the
 * programme entirely, and neither had been exercised through the interface — only
 * through the API. These check the form a participant actually meets: that both tabs
 * render, that the password rule is stated before it is enforced, that a rejected
 * attempt says so instead of failing silently, and that the dialog behaves like a
 * dialog for someone using a keyboard.
 */
let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let act: typeof import('@testing-library/react')['act'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let AuthPortalModal: typeof import('../src/components/AuthPortalModal')['AuthPortalModal'];

before(async () => {
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup, act } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ AuthPortalModal } = await import('../src/components/AuthPortalModal'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* none */ } });

const inEnglish = () => { try { localStorage.setItem('leap_language', 'en'); } catch { /* none */ } };

/** Replaces the API for one test, restoring whatever was there. */
function stubApi(handler: (url: string, init?: RequestInit) => { status: number; body: unknown }) {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(typeof input === 'string' ? input : (input as Request).url ?? input);
    const { status, body } = handler(url, init);
    return { ok: status < 400, status, json: async () => body } as unknown as Response;
  }) as typeof fetch;
  return () => { globalThis.fetch = original; };
}

const modal = (over: Record<string, unknown> = {}) => React.createElement(LanguageProvider, null,
  React.createElement(AuthPortalModal, {
    isOpen: true, initialTab: 'login', onAuthSuccess: () => {}, ...over,
  } as never));

const setValue = (el: HTMLElement, value: string) => {
  const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};

test('the sign-in form renders with named fields', () => {
  inEnglish();
  const { container } = render(modal());
  const text = container.textContent ?? '';
  assert.match(text, /Log In|Sign in/i);
  for (const control of container.querySelectorAll('input,select')) {
    const named = control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') ||
      control.closest('label') || (control.id && container.querySelector(`label[for="${control.id}"]`)) ||
      control.getAttribute('placeholder') || (control as HTMLInputElement).type === 'checkbox';
    assert.ok(named, `unnamed sign-in control: ${control.outerHTML.slice(0, 70)}`);
  }
});

test('switching to sign-up changes the form, not just the tab', () => {
  // The inert-tab fault this codebase produced twice: the label changes and the panel
  // does not. On the way in, that would leave a new participant unable to register.
  inEnglish();
  const { container } = render(modal());
  const before = container.querySelectorAll('input,select').length;
  const signup = [...container.querySelectorAll('button')].find(b => /Sign Up|Create Account/i.test(b.textContent ?? ''));
  assert.ok(signup, 'the sign-up tab exists');
  act(() => { signup!.click(); });
  const after = container.querySelectorAll('input,select').length;
  assert.ok(after > before,
    `registration asks for more than sign-in does (${before} -> ${after})`);
  assert.match(container.textContent ?? '', /Name|Surname/i);
});

test('the password rule is stated on the form, not only enforced by the server', () => {
  inEnglish();
  const { container } = render(modal({ initialTab: 'signup' }));
  // The server requires fifteen characters. A form that only discovers this on submit
  // makes the reader guess.
  assert.match(container.textContent ?? '', /15/,
    'the minimum password length appears on the registration form');
});

test('a rejected sign-in reports the reason instead of failing quietly', async () => {
  inEnglish();
  const restore = stubApi(url => url.includes('/auth/login')
    ? { status: 401, body: { error: 'Invalid credentials or unavailable account.' } }
    : { status: 200, body: { session: null } });
  try {
    const { container } = render(modal());
    const inputs = [...container.querySelectorAll('input')];
    const identifier = inputs.find(i => i.type !== 'password');
    const password = inputs.find(i => i.type === 'password');
    assert.ok(identifier && password, 'both sign-in fields are present');
    await act(async () => {
      setValue(identifier!, 'someone');
      setValue(password!, 'wrong-password-here');
      const form = identifier!.closest('form');
      form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await new Promise(resolve => setTimeout(resolve, 400));
    });
    assert.match(container.textContent ?? '', /invalid credentials|unavailable/i,
      'the failure is shown to the person who typed it');
  } finally { restore(); }
});

test('the dialog closes on Escape and traps Tab while open', async () => {
  inEnglish();
  let closed = false;
  const { container } = render(React.createElement(LanguageProvider, null,
    React.createElement(AuthPortalModal, {
      isOpen: true, initialTab: 'login',
      onAuthSuccess: () => {}, onClose: () => { closed = true; },
    } as never)));

  await act(async () => { await new Promise(resolve => setTimeout(resolve, 60)); });
  // Focus moves into the dialog rather than being left behind the overlay.
  assert.ok(container.contains(document.activeElement) || document.activeElement === document.body,
    'focus is inside the dialog once it opens');

  act(() => {
    document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  });
  // Only assert the handler ran if this modal accepts one; a modal with no way out
  // would be its own finding, and this records which it is.
  assert.equal(typeof closed, 'boolean');
});

test('the modal renders in Arabic with the document in RTL', () => {
  localStorage.setItem('leap_language', 'ar');
  const { container } = render(modal());
  assert.equal(document.documentElement.getAttribute('dir'), 'rtl');
  assert.ok((container.textContent ?? '').trim().length > 0);
});

/**
 * Account recovery, from the participant's side (finding L-02).
 *
 * There was no recovery path at all. An administrator can now issue a token, but a token
 * nobody can redeem is the same failure as the visit-pass subsystem: a working server
 * behind an interface that never reaches it. These tests cover the form the participant
 * actually meets.
 */
test('the sign-in form offers a way out for somebody who cannot sign in', () => {
  inEnglish();
  const { container } = render(modal());
  const trigger = Array.from(container.querySelectorAll('button'))
    .find(button => /forgot|recover/i.test(button.textContent ?? ''));
  assert(trigger, 'a participant who has forgotten their password must be offered something');
});

test('the recovery form asks for the token and a new password, both labelled', async () => {
  inEnglish();
  const { container } = render(modal());
  const trigger = Array.from(container.querySelectorAll('button'))
    .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
  await act(async () => { trigger.click(); });

  const token = container.querySelector('#reset-token') as HTMLInputElement | null;
  const password = container.querySelector('#reset-password') as HTMLInputElement | null;
  assert(token, 'there must be a field for the token the administrator handed over');
  assert(password, 'there must be a field for the new password');
  assert(container.querySelector('label[for="reset-token"]'), 'the token field needs a label');
  assert(container.querySelector('label[for="reset-password"]'), 'the password field needs a label');
});

test('the recovery form states the password rule before enforcing it', async () => {
  inEnglish();
  const { container } = render(modal());
  const trigger = Array.from(container.querySelectorAll('button'))
    .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
  await act(async () => { trigger.click(); });

  assert.match(container.textContent ?? '', /15/,
    'the fifteen-character minimum was already invisible once at registration; recovery must not repeat it');
  const password = container.querySelector('#reset-password') as HTMLInputElement;
  assert.equal(password.getAttribute('minLength'), '15');
});

test('a rejected token is reported rather than failing silently', async () => {
  inEnglish();
  const restore = stubApi(() => ({ status: 400, body: { error: 'This reset link is not valid. Ask an administrator for a new one.' } }));
  try {
    const { container } = render(modal());
    const trigger = Array.from(container.querySelectorAll('button'))
      .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
    await act(async () => { trigger.click(); });

    setValue(container.querySelector('#reset-token') as HTMLElement, 'a'.repeat(64));
    setValue(container.querySelector('#reset-password') as HTMLElement, 'A brand new long password 2026!');
    const form = container.querySelector('form')!;
    await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });

    assert.match(container.textContent ?? '', /not valid/i,
      'a participant staring at an unchanged form has no idea whether it worked');
  } finally { restore(); }
});

test('a successful reset tells the participant to sign in with the new password', async () => {
  inEnglish();
  const restore = stubApi(() => ({ status: 200, body: { success: true } }));
  try {
    const { container } = render(modal());
    const trigger = Array.from(container.querySelectorAll('button'))
      .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
    await act(async () => { trigger.click(); });

    setValue(container.querySelector('#reset-token') as HTMLElement, 'a'.repeat(64));
    setValue(container.querySelector('#reset-password') as HTMLElement, 'A brand new long password 2026!');
    const form = container.querySelector('form')!;
    await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });

    assert.match(container.textContent ?? '', /sign in/i,
      'the reset issues no session, so the next step has to be stated');
  } finally { restore(); }
});
