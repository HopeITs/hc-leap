import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { findActiveContent } from '../server/pdfScan';

/** Wraps a payload the way a PDF producer stores a Flate-compressed object stream. */
function pdfWithCompressedStream(payload: string): Buffer {
  const compressed = deflateSync(Buffer.from(payload, 'latin1'));
  return Buffer.concat([
    Buffer.from('%PDF-1.7\n1 0 obj\n<< /Length ' + compressed.length + ' /Filter /FlateDecode >>\nstream\n', 'latin1'),
    compressed,
    Buffer.from('\nendstream\nendobj\n%%EOF\n', 'latin1'),
  ]);
}

test('plain active content is still caught', () => {
  const body = Buffer.from('%PDF-1.4\n<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\n%%EOF', 'latin1');
  assert.ok(findActiveContent(body));
});

test('active content hidden in a compressed stream is caught', () => {
  // This is the case the old raw-text regex missed entirely, and it is not an exotic
  // evasion — every mainstream PDF producer Flate-compresses its object streams.
  const body = pdfWithCompressedStream('<< /S /JavaScript /JS (app.alert(1)) >>');
  assert.equal(findActiveContent(body), 'JavaScript');
});

test('an embedded file inside a compressed stream is caught', () => {
  assert.equal(findActiveContent(pdfWithCompressedStream('<< /Type /EmbeddedFile >>')), 'EmbeddedFile');
});

test('an ordinary document passes', () => {
  const body = pdfWithCompressedStream('BT /F1 12 Tf 72 720 Td (SMART goals for this quarter) Tj ET');
  assert.equal(findActiveContent(body), null);
});

test('a name split across the internal scan boundary is still found', () => {
  // The scanner walks the buffer in chunks; an overlap keeps a name that straddles two
  // of them from falling through the gap.
  const padding = 'A'.repeat(512 * 1024 - 8);
  const body = Buffer.from(`%PDF-1.4\n${padding}/Launch\n%%EOF`, 'latin1');
  assert.equal(findActiveContent(body), 'Launch');
});

test('an undecompressible stream does not throw', () => {
  const body = Buffer.concat([
    Buffer.from('%PDF-1.7\nstream\n', 'latin1'),
    Buffer.from([0xff, 0xff, 0xff, 0xff, 0x00, 0x13]),
    Buffer.from('\nendstream\n%%EOF', 'latin1'),
  ]);
  assert.equal(findActiveContent(body), null);
});

test('a decompression bomb is bounded rather than expanded', () => {
  // 40 MB of zeroes compresses to a few kilobytes. The scan must refuse to materialise
  // it rather than turning a small upload into a memory spike.
  const bomb = deflateSync(Buffer.alloc(40 * 1024 * 1024, 0));
  const body = Buffer.concat([
    Buffer.from('%PDF-1.7\nstream\n', 'latin1'), bomb, Buffer.from('\nendstream\n%%EOF', 'latin1'),
  ]);
  const before = process.memoryUsage().heapUsed;
  assert.equal(findActiveContent(body), null);
  assert.ok(process.memoryUsage().heapUsed - before < 40 * 1024 * 1024,
    'the inflated cap must stop the bomb from being fully expanded');
});
