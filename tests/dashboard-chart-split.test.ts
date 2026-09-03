import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

/**
 * Charting must not be welded into the dashboard shell (finding L-07).
 *
 * `AdminDashboard` compiled to 415,405 bytes — the largest asset in the build, bigger
 * than the application entry and three times React — because Recharts was imported
 * directly into it. It sat at 83% of its own 500 kB budget with no headroom for the next
 * chart, and administrators, who use this view all day, re-downloaded the whole library
 * whenever their own dashboard code changed.
 *
 * The obvious fix is the wrong one and was measured as such: a `manualChunks` vendor
 * chunk in vite.config.ts is hoisted by Rollup into a static import of the entry, so
 * every visitor to the home page downloads the charting library. The home graph went from
 * 115,770 to 233,069 gzip bytes and broke its own budget. The split has to happen inside
 * the component instead, behind React.lazy, which is what these tests pin.
 */

test('the dashboard shell does not import the charting library directly', () => {
  const source = readFileSync(new URL('../src/components/AdminDashboard.tsx', import.meta.url), 'utf8');
  const staticImport = /^\s*(?:import\s[^;]*from\s*'recharts'|}\s*from\s*'recharts')/m.test(source);
  assert.equal(staticImport, false,
    'a static recharts import puts the whole library in the dashboard chunk');
});

test('the charts live in their own module, loaded lazily', () => {
  const source = readFileSync(new URL('../src/components/AdminDashboard.tsx', import.meta.url), 'utf8');
  assert.match(source, /React\.lazy\(\s*\(\)\s*=>\s*import\('\.\/AdminDashboardCharts'\)/,
    'the chart module must be reached through a dynamic import or it lands in the same chunk');
});

test('every chart is wrapped so the dashboard renders before the library arrives', () => {
  const source = readFileSync(new URL('../src/components/AdminDashboard.tsx', import.meta.url), 'utf8');
  const suspense = (source.match(/<React\.Suspense/g) ?? []).length;
  assert(suspense >= 4,
    `only ${suspense} Suspense boundaries for four charts; an unwrapped lazy component throws on first render`);
});

test('the dashboard chunk is no longer the largest asset in the build', () => {
  const dist = new URL('../dist/assets/', import.meta.url);
  let files: string[];
  try { files = readdirSync(dist).filter(name => name.endsWith('.js')); }
  catch { return; } // No build present; the bundle budget covers this in CI.

  const sized = files.map(name => ({ name, bytes: statSync(new URL(name, dist)).size }));
  const dashboard = sized.find(file => file.name.startsWith('AdminDashboard-'));
  if (!dashboard) return;
  assert(dashboard.bytes < 100_000,
    `AdminDashboard is ${dashboard.bytes} bytes; the charting library is still inside it`);
});
