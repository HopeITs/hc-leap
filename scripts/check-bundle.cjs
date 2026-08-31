const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');
const root = path.resolve(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'dist/.vite/manifest.json'), 'utf8'));
const visited = new Set();
function include(key) {
  if (visited.has(key)) return;
  const entry = manifest[key];
  if (!entry) throw new Error(`Missing bundle entry: ${key}`);
  visited.add(key);
  for (const dependency of entry.imports || []) include(dependency);
}
for (const [key,entry] of Object.entries(manifest)) if (entry.isEntry) include(key);
// Include home even though it is loaded dynamically: visitors need it to finish rendering.
include('src/components/LandingHomePage.tsx');
let rawBytes = 0, gzipBytes = 0;
for (const key of visited) {
  const buffer = fs.readFileSync(path.join(root, 'dist', manifest[key].file));
  rawBytes += buffer.length;
  gzipBytes += gzipSync(buffer).length;
}
console.log(JSON.stringify({scope:'entry + home + static dependencies',chunks:visited.size,rawBytes,gzipBytes},null,2));
// This is a regression ceiling, not a claim of good real-world loading speed.
if (gzipBytes > 200000) throw new Error('Initial home JavaScript exceeds the 200 kB gzip budget.');
// Heavy features must stay independently loadable instead of returning to one giant chunk.
let largest = { file: '', rawBytes: 0 };
for (const entry of Object.values(manifest)) {
  if (!entry.file.endsWith('.js')) continue;
  const bytes = fs.statSync(path.join(root, 'dist', entry.file)).size;
  if (bytes > largest.rawBytes) largest = { file: entry.file, rawBytes: bytes };
  if (bytes > 500000) throw new Error(`${entry.file} exceeds the 500 kB individual JavaScript chunk budget.`);
}
console.log(JSON.stringify({largestChunk:largest},null,2));
