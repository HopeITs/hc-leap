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

// Fonts and other static assets were outside every budget, which is exactly how a
// 1.13 MB icon font — seven times the whole application, preloaded and render-blocking —
// passed the quality gate unnoticed. Weigh the bytes the browser actually fetches, not
// only the ones a bundler happens to emit. woff2 is already Brotli-compressed inside, so
// these are raw ceilings and gzip does not apply.
const fontsDir = path.join(root, 'dist/fonts');
const fonts = fs.existsSync(fontsDir)
  ? fs.readdirSync(fontsDir).filter(name => /\.(woff2?|ttf|otf|eot)$/i.test(name))
  : [];
let fontBytes = 0, largestFont = { file: '', bytes: 0 };
for (const name of fonts) {
  const bytes = fs.statSync(path.join(fontsDir, name)).size;
  fontBytes += bytes;
  if (bytes > largestFont.bytes) largestFont = { file: name, bytes };
}
console.log(JSON.stringify({fonts:fonts.length,fontBytes,largestFont},null,2));
// One face on the critical path. The subset icon font is ~54 kB; the text families are
// split by unicode-range so a browser fetches two or three of them, never all 39.
if (largestFont.bytes > 150000) {
  throw new Error(`${largestFont.file} is ${largestFont.bytes} bytes and exceeds the 150 kB single font budget. Did the icon-font subset in scripts/build-fonts.py stop running?`);
}
// The whole directory ships to disk; the ceiling catches a raw download sneaking back in
// beside the subset it was meant to replace.
if (fontBytes > 1200000) throw new Error(`Fonts total ${fontBytes} bytes and exceed the 1.2 MB budget.`);

// Nothing under public/ should be a build input. A file whose name marks it as raw or
// intermediate has no business being served.
for (const name of fonts) {
  if (name.startsWith('_')) throw new Error(`dist/fonts/${name} looks like a build input, not a web asset. Keep raw downloads in .font-cache/.`);
}
