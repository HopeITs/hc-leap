import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portConflictMessage } from '../server/web';

/**
 * The message shown when the port is already taken.
 *
 * Refusing to start on a busy port is deliberate and correct — a stale process left
 * bound to it would keep answering, and anyone testing the site would be testing the
 * ghost. But the message only said "Stop the other process before starting LEAP", which
 * names neither the process nor how to find it.
 *
 * That is not hypothetical. Five orphaned `tsx server.ts` processes accumulated on the
 * development machine over two days — a terminal closed without Ctrl+C leaves the child
 * running — and one of them had held port 3000 since the previous morning. The developer
 * could not start the application and the message did not tell them why or what to do,
 * so an ordinary bit of housekeeping turned into a debugging session.
 *
 * The remedy is platform-specific and genuinely hard to remember on Windows, which is
 * where this project is developed. So the message carries it.
 */

test('the message names the port that is taken', () => {
  assert.match(portConflictMessage(3000, 'win32'), /3000/);
});

test('the Windows message gives a command that finds the process holding the port', () => {
  const message = portConflictMessage(3000, 'win32');
  assert.match(message, /netstat/, 'finding the owning process is the step nobody remembers');
  assert.match(message, /3000/);
});

test('the Windows message gives the command that stops it', () => {
  assert.match(portConflictMessage(3000, 'win32'), /taskkill/);
});

test('the POSIX message uses lsof and kill rather than the Windows tools', () => {
  const message = portConflictMessage(3000, 'linux');
  assert.match(message, /lsof/);
  assert.match(message, /kill/);
  assert.equal(/taskkill|netstat/.test(message), false,
    'a Linux host given a Windows command is worse than no command at all');
});

test('macOS is treated as POSIX', () => {
  assert.match(portConflictMessage(3000, 'darwin'), /lsof/);
});

test('an unknown platform still gets a usable message rather than nothing', () => {
  const message = portConflictMessage(3000, 'freebsd');
  assert.match(message, /3000/);
  assert(message.trim().length > 0);
});

test('the message mentions PORT, so a second instance is an option too', () => {
  assert.match(portConflictMessage(3000, 'win32'), /PORT/,
    'sometimes the other process is wanted and the right answer is a different port');
});

test('the port is interpolated, not hard-coded', () => {
  const message = portConflictMessage(4173, 'win32');
  assert.match(message, /4173/);
  assert.equal(message.includes('3000'), false);
});
