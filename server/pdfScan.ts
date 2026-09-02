import { inflateSync } from 'node:zlib';

/**
 * PDF names that indicate active or embedded content.
 *
 * None of these belong in a SMART-goals sheet or a personality assessment, which is all
 * this application accepts. `/Launch` runs a program, `/JavaScript` and `/JS` run script
 * in the viewer, `/EmbeddedFile` and `/RichMedia` carry a payload, `/XFA` is a whole
 * second form engine, and `/OpenAction` and `/AA` are how any of them get triggered on
 * open rather than on a click.
 */
const DANGEROUS = /\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|XFA|OpenAction|AA)\b/;

/** Total inflated bytes examined, so a zip bomb cannot turn a 5 MB upload into gigabytes. */
const MAX_INFLATED_BYTES = 24 * 1024 * 1024;
/** Streams examined. A PDF with more than this is not a two-page form. */
const MAX_STREAMS = 500;

const STREAM = Buffer.from('stream');
const ENDSTREAM = Buffer.from('endstream');

/**
 * Looks for active content in a PDF, including inside compressed object streams.
 *
 * The previous check ran the same regex over `body.toString('latin1')`. That reads only
 * what happens to be stored uncompressed, and the parts of a PDF most likely to carry
 * script — the object streams — are Flate-compressed by every producer that exists. So
 * the common case was not evasion by an attacker, it was a normal PDF writer defeating
 * the check by doing its job. It also allocated a 5 MB string per upload.
 *
 * This is defence in depth and is documented as such: a determined author can still hide
 * content behind a filter chain this does not implement, or an encrypted document. The
 * controls that actually contain a hostile PDF are the ones on the way out — an
 * attachment disposition, `Content-Security-Policy: sandbox`, and `nosniff` — which keep
 * the file out of the application's origin however it was produced.
 */
export function findActiveContent(body: Buffer): string | null {
  const direct = scan(body);
  if (direct) return direct;

  let inflated = 0;
  let streams = 0;
  let cursor = 0;
  while (cursor < body.length && streams < MAX_STREAMS && inflated < MAX_INFLATED_BYTES) {
    const start = body.indexOf(STREAM, cursor);
    if (start === -1) break;
    const end = body.indexOf(ENDSTREAM, start);
    if (end === -1) break;
    cursor = end + ENDSTREAM.length;
    streams++;

    // Skip the EOL that must follow the `stream` keyword before the data begins.
    let from = start + STREAM.length;
    if (body[from] === 0x0d) from++;
    if (body[from] === 0x0a) from++;
    const chunk = body.subarray(from, end);
    if (chunk.length === 0) continue;

    let expanded: Buffer;
    try {
      expanded = inflateSync(chunk, { maxOutputLength: MAX_INFLATED_BYTES - inflated });
    } catch {
      // Not Flate, or not decompressible with what we have. The raw scan above already
      // covered it as stored bytes; anything else is out of scope by design.
      continue;
    }
    inflated += expanded.length;
    const found = scan(expanded);
    if (found) return found;
  }
  return null;
}

/** Matches on the buffer's latin1 view without materialising a copy of the whole file. */
function scan(buffer: Buffer): string | null {
  const CHUNK = 512 * 1024;
  // Overlap so a name split across a chunk boundary is still matched whole.
  const OVERLAP = 32;
  for (let offset = 0; offset < buffer.length; offset += CHUNK - OVERLAP) {
    const slice = buffer.toString('latin1', offset, Math.min(buffer.length, offset + CHUNK));
    const match = DANGEROUS.exec(slice);
    if (match) return match[1];
  }
  return null;
}
