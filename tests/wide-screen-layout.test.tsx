import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * Layout above 1536 px (finding L-09).
 *
 * Breakpoint usage across `src/` ran 267 `sm:`, 200 `md:`, 57 `lg:`, 12 `xl:` and 9
 * `2xl:` — thorough up to about 1280 px and then a cliff. The nine `2xl:` rules were all
 * the same rule, a wider page shell, added to close an earlier finding; nothing inside
 * those shells ever used the extra width, so on a 27-inch monitor a roster of two-column
 * cards sat in a wide grey field.
 *
 * Asserted against the source rather than a rendered page because these are Tailwind
 * class names: jsdom has no layout engine and computes no widths, so a render test would
 * assert nothing. This checks the rules exist and are applied consistently — a real
 * display is still the only way to judge whether they look right.
 */

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/** Every full-page view. Each is a shell that has to widen on a large display. */
const PAGE_SHELLS = [
  'src/components/AboutUsView.tsx',
  'src/components/AdminApprovalView.tsx',
  'src/components/LandingHomePage.tsx',
  'src/components/LeaderLobby.tsx',
  'src/components/MonthlyCalendarView.tsx',
  'src/components/ProfileDisplay.tsx',
  'src/components/ProfileWizard.tsx',
  'src/components/Navbar.tsx',
  'src/components/Footer.tsx',
];

for (const file of PAGE_SHELLS) {
  test(`${file.split('/').pop()} widens its shell on a large display`, () => {
    assert.match(read(file), /2xl:max-w-\[1600px\]/,
      'this view pins its content to 1280 px however wide the display is');
  });
}

test('no page shell is left on a bare max-w-[1440px] with no large-display rule', () => {
  for (const file of PAGE_SHELLS) {
    const source = read(file);
    const orphan = /max-w-\[1440px\](?![^"'`]*2xl:)/.test(source);
    assert.equal(orphan, false,
      `${file} has a 1440 px container with no 2xl rule beside it, so it ignores the widened shell`);
  }
});

/**
 * Grids that hold the repeated cards a reader scans. A wider shell only helps if the
 * content inside it uses the room; otherwise the cards simply get wider, which is worse
 * to read, not better.
 */
const CARD_GRIDS: Array<[string, string]> = [
  ['src/components/ResourceLibraryView.tsx', 'the resource library'],
  ['src/components/LeadersLobbyView.tsx', 'the leaders roster'],
  ['src/components/LeaderLobby.tsx', 'the leader lobby'],
];

for (const [file, description] of CARD_GRIDS) {
  test(`${description} gains a column on a large display`, () => {
    assert.match(read(file), /2xl:grid-cols-\d/,
      'the shell widens and this grid keeps its column count, so the cards just stretch');
  });
}

test('the large-display rules are a real pass, not a token one', () => {
  const files = [...PAGE_SHELLS, ...CARD_GRIDS.map(([file]) => file)];
  const total = files.reduce((count, file) => count + (read(file).match(/2xl:/g) ?? []).length, 0);
  assert(total >= 14,
    `only ${total} large-display rules across every view; the previous pass closed the finding with nine identical ones`);
});
