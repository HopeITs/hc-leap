import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../server/security';

const password = 'A long synthetic password 2026!';

test('thirty concurrent hashes all succeed instead of returning 429', async () => {
  // A cohort of leaders signing in together is normal traffic, not an attack. The
  // previous gate rejected the third concurrent request outright.
  const results = await Promise.allSettled(
    Array.from({ length: 30 }, () => hashPassword(password)),
  );
  const rejected = results.filter(result => result.status === 'rejected');
  assert.equal(rejected.length, 0, `${rejected.length} of 30 concurrent hashes were rejected`);
});

test('a hash still verifies and a wrong password still fails', async () => {
  const stored = await hashPassword(password);
  assert.equal(await verifyPassword(password, stored), true);
  assert.equal(await verifyPassword('the wrong password entirely', stored), false);
});

test('verification of an unknown account still burns a full derivation', async () => {
  // Returning early for an unknown account would leak which identifiers exist.
  const started = Date.now();
  assert.equal(await verifyPassword('anything at all', undefined), false);
  assert.ok(Date.now() - started >= 50, 'unknown accounts must not return early and leak timing');
});

test('a malformed stored hash is rejected without throwing', async () => {
  for (const stored of ['', 'garbage', 'scrypt-v1$short$short', 'scrypt-v2$' + 'a'.repeat(48) + '$' + 'b'.repeat(128)]) {
    assert.equal(await verifyPassword(password, stored), false, `stored value ${stored} must be refused`);
  }
});

test('concurrent hashing stays bounded rather than running all at once', async () => {
  // Memory is the reason the cap exists: each derivation costs ~128 MB, so an
  // unbounded burst would exhaust the host. Twelve hashes at a cap of four take
  // at least three sequential rounds.
  const started = Date.now();
  await Promise.all(Array.from({ length: 12 }, () => hashPassword(password)));
  const elapsed = Date.now() - started;
  assert.ok(elapsed >= 200, `12 hashes finished in ${elapsed}ms, which suggests the concurrency cap is not applied`);
});
