import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';

/**
 * The way in.
 *
 * Registration and sign-in are the one flow where a failure locks people out of the
 * programme entirely, and neither had been exercised through the interface — only
 * through the API. These check the dedicated page a participant actually meets: that both tabs
 * render, that the password rule is stated before it is enforced, that a rejected
 * attempt says so instead of failing silently, and that the page is not a dismissible overlay.
 */
let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let act: typeof import('@testing-library/react')['act'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let AuthPortalPage: typeof import('../src/components/AuthPortalPage')['AuthPortalPage'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup, act } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ AuthPortalPage } = await import('../src/components/AuthPortalPage'));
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

const page = (over: Record<string, unknown> = {}) => React.createElement(LanguageProvider, null,
  React.createElement(AuthPortalPage, {
    initialTab: 'login', onAuthSuccess: () => {}, ...over,
  } as never));

const setValue = (el: HTMLElement, value: string) => {
  const proto = el.tagName === 'SELECT' ? window.HTMLSelectElement.prototype : window.HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
};

test('the sign-in form renders with named fields', () => {
  inEnglish();
  const { container } = render(page());
  const text = container.textContent ?? '';
  assert.match(text, /Login/i);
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
  const { container } = render(page());
  const before = container.querySelectorAll('input,select').length;
  const signup = [...container.querySelectorAll('button')].find(b => /sign ?up|create account/i.test(b.textContent ?? ''));
  assert.ok(signup, 'the sign-up tab exists');
  act(() => { signup!.click(); });
  const after = container.querySelectorAll('input,select').length;
  assert.ok(after > before,
    `registration asks for more than sign-in does (${before} -> ${after})`);
  assert.match(container.textContent ?? '', /Name|Surname/i);
});

test('the password rule is stated on the form, not only enforced by the server', () => {
  inEnglish();
  const { container } = render(page({ initialTab: 'signup' }));
  const values: Record<string, string> = {
    '#signup-name': 'Maya', '#signup-surname': 'Haddad',
    '#signup-username': 'maya_haddad', '#signup-email': 'maya@example.invalid',
  };
  act(() => {
    for (const [selector, value] of Object.entries(values)) setValue(container.querySelector(selector) as HTMLElement, value);
    (container.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  assert.match(container.textContent ?? '', /9/,
    'the minimum password length appears on the registration form');
  assert.match(container.textContent ?? '', /password strength/i,
    'password strength feedback appears beside the password fields');
});

test('a rejected sign-in reports the reason instead of failing quietly', async () => {
  inEnglish();
  const restore = stubApi(url => url.includes('/auth/login')
    ? { status: 401, body: { error: 'Invalid credentials or unavailable account.' } }
    : { status: 200, body: { session: null } });
  try {
    const { container } = render(page());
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

test('authentication renders as a page rather than a modal dialog', () => {
  inEnglish();
  const { container } = render(page());
  assert.ok(container.querySelector('main#main-content'), 'authentication owns a standalone main page');
  assert.equal(container.querySelector('[role="dialog"]'), null, 'authentication is not a dialog overlay');
  assert.equal(container.querySelector('[aria-modal="true"]'), null, 'authentication has no modal semantics');
});

test('the authentication page renders in Arabic with the document in RTL', () => {
  localStorage.setItem('leap_language', 'ar');
  const { container } = render(page());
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
  const { container } = render(page());
  const trigger = Array.from(container.querySelectorAll('button'))
    .find(button => /forgot|recover/i.test(button.textContent ?? ''));
  assert(trigger, 'a participant who has forgotten their password must be offered something');
});

test('the recovery form asks for the token and a new password, both labelled', async () => {
  inEnglish();
  const { container } = render(page());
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
  const { container } = render(page());
  const trigger = Array.from(container.querySelectorAll('button'))
    .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
  await act(async () => { trigger.click(); });

  assert.match(container.textContent ?? '', /9/,
    'the password minimum must be visible before the recovery form is submitted');
  const password = container.querySelector('#reset-password') as HTMLInputElement;
  assert.equal(password.getAttribute('minLength'), '9');
});

test('the login form offers one call to action, and switching to signup happens in the tabs', () => {
  inEnglish();
  const { container } = render(page());
  const login = [...container.querySelectorAll('button')]
    .find(button => button.type === 'submit');
  assert.equal(login?.textContent?.trim(), 'Login');
  assert.equal(login?.querySelector('.material-symbols-outlined'), null);

  // Recovery is a quiet link beside the password label, not a second button competing
  // with the one thing this form exists to do.
  const forgot = [...container.querySelectorAll('button')]
    .find(button => /forgot/i.test(button.textContent ?? ''));
  assert.ok(forgot, 'a participant who has forgotten their password needs a way through');
  assert.doesNotMatch(forgot!.className, /border/, 'the recovery link must not read as a button');

  // Only the tab strip changes between login and signup: a second entry point below the
  // form is what made the two disagree about which one is showing.
  const signupEntries = [...container.querySelectorAll('button')]
    .filter(button => /sign ?up|create account/i.test(button.textContent ?? ''));
  assert.equal(signupEntries.length, 1, 'signup is reachable from the tabs and nowhere else');
  assert.equal(signupEntries[0].getAttribute('aria-current'), null, 'that one entry is the inactive tab');
});

test('a rejected token is reported rather than failing silently', async () => {
  inEnglish();
  const restore = stubApi(() => ({ status: 400, body: { error: 'This reset link is not valid. Ask an administrator for a new one.' } }));
  try {
    const { container } = render(page());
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
    const { container } = render(page());
    const trigger = Array.from(container.querySelectorAll('button'))
      .find(button => /forgot|recover/i.test(button.textContent ?? ''))!;
    await act(async () => { trigger.click(); });

    setValue(container.querySelector('#reset-token') as HTMLElement, 'a'.repeat(64));
    setValue(container.querySelector('#reset-password') as HTMLElement, 'A brand new long password 2026!');
    const form = container.querySelector('form')!;
    await act(async () => { form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })); });

    assert.match(container.textContent ?? '', /login/i,
      'the reset issues no session, so the next step has to be stated');
  } finally { restore(); }
});
