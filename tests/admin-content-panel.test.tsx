import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installDom, preloadTranslations } from './helpers/dom';
import { DEFAULT_SITE_SETTINGS } from '../src/data/defaultSettings';

let teardown: () => void;
let React: typeof import('react');
let render: typeof import('@testing-library/react')['render'];
let cleanup: typeof import('@testing-library/react')['cleanup'];
let LanguageProvider: typeof import('../src/context/LanguageContext')['LanguageProvider'];
let AdminContentPanel: typeof import('../src/components/AdminContentPanel')['AdminContentPanel'];

before(async () => {
  await preloadTranslations();
  teardown = installDom();
  React = await import('react');
  ({ render, cleanup } = await import('@testing-library/react'));
  ({ LanguageProvider } = await import('../src/context/LanguageContext'));
  ({ AdminContentPanel } = await import('../src/components/AdminContentPanel'));
});
after(() => { teardown?.(); });
afterEach(() => { cleanup?.(); try { localStorage.clear(); } catch { /* no storage */ } });

/**
 * A stand-in for the quotes hook.
 *
 * The hook stays with the parent because the tab bar shows a live quote count, so the
 * panel receives it. Faking it here keeps this test about the panel's own markup.
 */
const quotes = () => ({
  quotesList: [{ id: 'q1', quote: 'Serve first.', author: 'Anon', category: 'Leadership', isBiblical: false }],
  newQuoteText: '', setNewQuoteText: () => {},
  newQuoteAuthor: '', setNewQuoteAuthor: () => {},
  newQuoteCategory: '', setNewQuoteCategory: () => {},
  newQuoteIsBiblical: false, setNewQuoteIsBiblical: () => {},
  editingQuote: null, setEditingQuote: () => {},
  quoteToDelete: null, setQuoteToDelete: () => {},
  showResetQuotesConfirm: false, setShowResetQuotesConfirm: () => {},
  quotesSavedNotice: false,
  quoteSearch: '', setQuoteSearch: () => {},
  handleAddQuote: () => {},
  handleUpdateQuote: () => {},
  confirmDeleteQuote: () => {},
  confirmResetQuotesToDefault: () => {},
}) as never;

const panel = (contentSubTab: string) => React.createElement(LanguageProvider, null,
  React.createElement(AdminContentPanel, {
    siteSettings: DEFAULT_SITE_SETTINGS,
    onUpdateSiteSettings: () => {},
    contentSubTab,
    quotes: quotes(),
  }));

// Every sub-tab the parent can select must render something, because the split moved
// markup wholesale and a typecheck cannot tell whether it still mounts.
for (const [tab, expected] of [
  ['home-content', /Welcom/i],
  ['video', /video/i],
  ['about-us', /about/i],
  ['contact-us', /contact/i],
  ['avatar-styles', /avatar/i],
  ['quotes', /quote/i],
] as const) {
  test(`the ${tab} sub-tab renders`, () => {
    // The panel's copy is translated now, and the app starts in Arabic — so pick the
    // language the expectation below is written in. A separate test covers Arabic.
    localStorage.setItem('leap_language', 'en');
    const { container } = render(panel(tab));
    const text = container.textContent ?? '';
    assert.ok(text.trim().length > 0, `${tab} rendered nothing`);
    assert.match(text, expected);
  });
}

test('only the selected sub-tab is rendered', () => {
  const { container } = render(panel('video'));
  const text = container.textContent ?? '';
  // The quote from the fake controller belongs to a different sub-tab.
  assert.ok(!text.includes('Serve first.'), 'the quotes sub-tab must not render alongside video');
});

test('the panel introduces no heading above level two', () => {
  for (const tab of ['home-content', 'about-us', 'contact-us', 'quotes']) {
    const { container } = render(panel(tab));
    const tooHigh = [...container.querySelectorAll('h1')];
    assert.equal(tooHigh.length, 0, `${tab} added an h1 beneath the page title`);
    cleanup();
  }
});

test('every control in the content forms has a name', () => {
  for (const tab of ['home-content', 'video', 'about-us', 'contact-us', 'quotes']) {
    const { container } = render(panel(tab));
    for (const control of container.querySelectorAll('input,select,textarea')) {
      const named = control.getAttribute('aria-label') || control.getAttribute('aria-labelledby') ||
        control.closest('label') || (control.id && container.querySelector(`label[for="${control.id}"]`)) ||
        control.getAttribute('placeholder');
      // Name the value too: a class list alone does not identify which field failed.
      const hint = (control as HTMLInputElement).value || control.getAttribute('name') || control.tagName;
      assert.ok(named, `${tab}: unnamed control (value: ${String(hint).slice(0, 40)}) ${control.outerHTML.slice(0, 70)}`);
    }
    cleanup();
  }
});

test('the panel renders in Arabic without losing its structure', () => {
  localStorage.setItem('leap_language', 'ar');
  const { container } = render(panel('about-us'));
  assert.equal(document.documentElement.getAttribute('dir'), 'rtl');
  assert.ok((container.textContent ?? '').trim().length > 0);
});
