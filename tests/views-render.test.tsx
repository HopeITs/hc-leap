import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';
import type { LeaderProfile } from '../src/types';

/**
 * A render pass over the views that had no coverage.
 *
 * The profile wizard shipped stuck on its first section — it typechecked, it rendered,
 * and the only reason nobody saw it was that nothing here could mount a component and
 * press a button. These are the remaining views, checked for the same class of fault:
 * does it mount, does every control have a name, does pressing something change what is
 * on screen.
 */
let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let act: typeof import('@testing-library/react')['act'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let Navbar: typeof import('../src/components/Navbar')['Navbar'];
let LeaderLobby: typeof import('../src/components/LeaderLobby')['LeaderLobby'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup, act } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ Navbar } = await import('../src/components/Navbar'));
  ({ LeaderLobby } = await import('../src/components/LeaderLobby'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

const person = (n: number, over: Partial<LeaderProfile> = {}) => ({
  id: `1111111${n}-1111-4111-8111-11111111111${n % 10}`,
  name: ['Rana', 'Yusuf', 'Maryam'][n % 3], surname: `Aziz${n}`,
  fullName: `${['Rana', 'Yusuf', 'Maryam'][n % 3]} Aziz${n}`,
  city: ['Aleppo', 'Homs', 'Damascus'][n % 3], role: 'leader', status: 'Approved',
  group: `G0${(n % 3) + 1}`, photo: '', gender: 'Female', email: `p${n}@example.invalid`,
  completionPercentage: n * 7 % 100, revision: 1, ...over,
} as unknown as LeaderProfile);

const people = Array.from({ length: 6 }, (_, i) => person(i));

const directoryPage = {
  profiles: people, nextOffset: 24, offset: 0, total: 46, limit: 24,
  summary: {
    statusCounts: { pending: 5, approved: 38, rejected: 3 },
    roleCounts: { master_admin: 1, system_admin: 1, leader: 40, trainer: 3, volunteer: 1, guest: 0 },
    cities: ['Aleppo', 'Homs', 'Damascus'], groups: ['G01', 'G02', 'G03'],
    groupCounts: { G01: { pending: 2, approved: 14, rejected: 1, total: 17 } },
  },
};

const inEnglish = () => { try { localStorage.setItem('leap_language', 'en'); } catch { /* none */ } };
const wrap = (node: React.ReactNode) => React.createElement(LanguageProvider, null, node);

/** Every control a person can reach must announce what it is. */
function assertAllControlsNamed(container: HTMLElement, where: string) {
  const unnamed: string[] = [];
  for (const control of container.querySelectorAll('input,textarea,select')) {
    const named = control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') ||
      control.closest('label') || (control.id && container.querySelector(`label[for="${control.id}"]`)) ||
      control.getAttribute('placeholder') ||
      ['file', 'hidden', 'checkbox', 'radio'].includes((control as HTMLInputElement).type);
    if (!named) unnamed.push(`${control.tagName}[${String((control as HTMLInputElement).value).slice(0, 20)}]`);
  }
  assert.deepEqual(unnamed, [], `${where}: unnamed controls ${unnamed.join(', ')}`);
}

// ------------------------------------------------------------------- navbar
test('the navigation bar renders and names its controls', () => {
  inEnglish();
  const { container } = render(wrap(React.createElement(Navbar, {
    activeTab: 'home', setActiveTab: () => {}, activeProfile: people[0], profiles: people,
    pendingProfilesCount: 5, isAdmin: true, onSelectProfile: () => {},
  } as never)));
  const text = container.textContent ?? '';
  assert.match(text, /Home/);
  assert.match(text, /Leaders/);
  assert.match(text, /5/, 'the pending count comes from the prop, not from counting the loaded page');
  assertAllControlsNamed(container, 'Navbar');
});

test('the navigation bar carries no h1 of its own', () => {
  inEnglish();
  const { container } = render(wrap(React.createElement(Navbar, {
    activeTab: 'home', setActiveTab: () => {}, activeProfile: null, profiles: [],
    isAdmin: false, onSelectProfile: () => {},
  } as never)));
  assert.equal(container.querySelectorAll('h1').length, 0,
    'the wordmark repeats on every page, so it must not be the page heading');
});

test('the mobile navigation strip separates its links', () => {
  // At 320 px this was `justify-around` with no gap, and the labels ran together as
  // "HomeLeadersLobby".
  inEnglish();
  const { container } = render(wrap(React.createElement(Navbar, {
    activeTab: 'home', setActiveTab: () => {}, activeProfile: null, profiles: [],
    isAdmin: false, onSelectProfile: () => {},
  } as never)));
  const strip = [...container.querySelectorAll('div')]
    .find(d => d.className.includes('lg:hidden') && d.className.includes('flex'));
  assert.ok(strip, 'the small-screen strip exists');
  assert.ok(/gap-x-\d/.test(strip!.className), `the strip must space its links: ${strip!.className}`);
  assert.ok(/flex-wrap/.test(strip!.className), 'and wrap rather than crush them');
});

// -------------------------------------------------------------- leader lobby
const lobby = (over: Record<string, unknown> = {}) => React.createElement(LeaderLobby, {
  profiles: people, directoryPage, directoryLoading: false, directoryError: null,
  onDirectoryQuery: async () => directoryPage as never,
  activeProfile: people[0], onSelectProfile: () => {},
  onNavigateRegister: () => {}, onNavigateWizard: () => {},
  isAdmin: false, currentUserId: people[0].id,
  ...over,
} as never);

test('the leaders roster renders its page and says how many of how many', () => {
  inEnglish();
  const { container } = render(wrap(lobby()));
  const text = container.textContent ?? '';
  assert.match(text, /Showing 6 of 46/i,
    'the roster states the page it holds against the programme total');
  assert.match(text, /Rana Aziz0/, 'the loaded profiles are listed');
  assertAllControlsNamed(container, 'LeaderLobby');
});

test('the roster asks the server when its filters change', async () => {
  inEnglish();
  const queries: unknown[] = [];
  const { container } = render(wrap(lobby({
    onDirectoryQuery: async (q: unknown) => { queries.push(q); return directoryPage as never; },
  })));
  const select = container.querySelector('select');
  assert.ok(select, 'a filter select exists');
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!;
    setter.call(select!, 'Homs');
    select!.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 500));
  });
  // Filtering must reach the server: the browser holds one page, so narrowing locally
  // would only ever search the rows already on screen.
  assert.ok(queries.length > 0, 'changing a filter issues a directory query');
});

test('a directory error is shown rather than swallowed', () => {
  inEnglish();
  const { container } = render(wrap(lobby({ directoryError: 'The directory could not be loaded.' })));
  assert.match(container.textContent ?? '', /could not be loaded/i);
});

test('the roster renders in Arabic', () => {
  localStorage.setItem('leap_language', 'ar');
  const { container } = render(wrap(lobby()));
  assert.equal(document.documentElement.getAttribute('dir'), 'rtl');
  assert.ok((container.textContent ?? '').trim().length > 0);
});

// ---------------------------------------------------------------- calendar
/**
 * A stand-in API.
 *
 * The calendar loads the programme's entries on mount. Serving them from a stub keeps
 * this a test of the view rather than of the network, and lets the payload include an
 * attendee who is deliberately not in the loaded directory — the case that used to
 * render a raw UUID at the reader.
 */
function stubApi(entries: Record<string, unknown>) {
  const original = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(typeof input === 'string' ? input : (input as Request).url ?? input);
    const body = url.includes('/program/entries') ? entries
      : url.includes('/program/settings') ? { settings: null, revision: 0 }
      : url.includes('/program/visits') ? { passes: [] }
      : url.includes('/chess/results') ? { results: [], total: 0, nextOffset: null }
      : {};
    return { ok: true, status: 200, json: async () => body } as unknown as Response;
  }) as typeof fetch;
  return () => { globalThis.fetch = original; };
}

test('the calendar names attendees the browser has never loaded', async () => {
  inEnglish();
  const stranger = '99999999-9999-4999-8999-999999999999';
  const restore = stubApi({
    events: [{
      id: 'e1', title: 'Regional Forum', description: 'd', date: '2026-09-02',
      category: 'Leadership Forum', city: 'Aleppo', location: 'Center', status: 'Upcoming',
      organizerProfileId: people[0].id, organizerName: 'Rana Aziz0',
      rsvps: [people[0].id, stranger], publicationStatus: 'published', revision: 1,
    }],
    initiatives: [],
    // The server sends the names alongside the ids that need them.
    rsvpNames: { [people[0].id]: 'Rana Aziz0', [stranger]: 'Someone Offpage' },
    nextOffset: null, total: 1,
  });
  try {
    const { MonthlyCalendarView } = await import('../src/components/MonthlyCalendarView');
    let container!: HTMLElement;
    await act(async () => {
      ({ container } = render(wrap(React.createElement(MonthlyCalendarView, {
        profiles: people, currentUserId: people[0].id, isAdmin: false,
      } as never))));
      await new Promise(resolve => setTimeout(resolve, 400));
    });
    assert.match(container.textContent ?? '', /Regional Forum/);
    // The whole point: an id off the loaded page must never reach the screen.
    assert.ok(!(container.textContent ?? '').includes(stranger),
      'a raw profile id must never be rendered as a name');
    assertAllControlsNamed(container, 'MonthlyCalendarView');
  } finally { restore(); }
});

test('the calendar view tabs each change what is shown', async () => {
  inEnglish();
  const restore = stubApi({ events: [], initiatives: [], rsvpNames: {}, nextOffset: null, total: 0 });
  try {
    const { MonthlyCalendarView } = await import('../src/components/MonthlyCalendarView');
    let container!: HTMLElement;
    await act(async () => {
      ({ container } = render(wrap(React.createElement(MonthlyCalendarView, {
        profiles: people, currentUserId: people[0].id, isAdmin: true,
      } as never))));
      await new Promise(resolve => setTimeout(resolve, 400));
    });
    const view = () => (container.textContent ?? '').replace(/\s+/g, ' ');
    const press = (pattern: RegExp) => {
      const button = [...container.querySelectorAll('button')].find(b => pattern.test(b.textContent ?? ''));
      assert.ok(button, `no control matching ${pattern}`);
      const before = view();
      act(() => { button!.click(); });
      return view() !== before;
    };
    // Three tabs that all render into the same panel — the shape that was inert
    // elsewhere in this application.
    assert.ok(press(/Initiatives Board/), 'the initiatives tab changes the panel');
    assert.ok(press(/Events List/), 'the events list tab changes the panel');
    assert.ok(press(/Calendar View/), 'returning to the calendar changes the panel');
  } finally { restore(); }
});

// ------------------------------------------------------------ admin approvals
test('the administration suite renders each of its main tabs', async () => {
  inEnglish();
  const { AdminApprovalView } = await import('../src/components/AdminApprovalView');
  const { DEFAULT_SITE_SETTINGS } = await import('../src/data/defaultSettings');
  const noop = () => {};
  let container!: HTMLElement;
  await act(async () => {
    ({ container } = render(wrap(React.createElement(AdminApprovalView, {
      currentUserId: people[0].id, profiles: people, directoryPage,
      directoryLoading: false, directoryError: null,
      onDirectoryQuery: async () => directoryPage as never,
      siteSettings: DEFAULT_SITE_SETTINGS,
      onApproveProfile: noop, onRejectProfile: noop, onSelectProfile: noop,
      onUpdateProfileGroup: noop, onUpdateSiteSettings: noop, onBackToLobby: noop,
      userRole: 'master_admin',
    } as never))));
    await new Promise(resolve => setTimeout(resolve, 400));
  });

  const view = () => (container.textContent ?? '').replace(/\s+/g, ' ');
  const press = async (pattern: RegExp) => {
    const button = [...container.querySelectorAll('button')].find(b => pattern.test(b.textContent ?? ''));
    assert.ok(button, `no control matching ${pattern}`);
    const before = view();
    await act(async () => { button!.click(); await new Promise(r => setTimeout(r, 400)); });
    return view() !== before;
  };

  // Four panels sharing one container: the shape that was inert in the wizard and the
  // profile view, so it is worth asserting rather than assuming here.
  assert.ok(await press(/Approvals & Roles/i), 'the approvals tab changes the panel');
  assert.ok(await press(/Pages Content/i), 'the content tab changes the panel');
  assert.ok(await press(/Statistics & Insights/i), 'the statistics tab changes the panel');
  assertAllControlsNamed(container, 'AdminApprovalView');
});

test('the administration suite reports programme totals, not the loaded page', async () => {
  inEnglish();
  const { AdminApprovalView } = await import('../src/components/AdminApprovalView');
  const { DEFAULT_SITE_SETTINGS } = await import('../src/data/defaultSettings');
  const noop = () => {};
  let container!: HTMLElement;
  await act(async () => {
    ({ container } = render(wrap(React.createElement(AdminApprovalView, {
      currentUserId: people[0].id, profiles: people, directoryPage,
      directoryLoading: false, directoryError: null,
      onDirectoryQuery: async () => directoryPage as never,
      siteSettings: DEFAULT_SITE_SETTINGS,
      onApproveProfile: noop, onRejectProfile: noop, onSelectProfile: noop,
      onUpdateProfileGroup: noop, onUpdateSiteSettings: noop, onBackToLobby: noop,
      userRole: 'master_admin',
    } as never))));
    await new Promise(resolve => setTimeout(resolve, 400));
  });
  // Six profiles are loaded; the pending badge must still say five, from the summary.
  assert.match(container.textContent ?? '', /5/,
    'the pending count comes from the server summary, not from counting six loaded rows');
});
