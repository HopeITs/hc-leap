import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canUserVisitProfile, isPassActive } from '../src/utils/visitPermissions';
import type { ProfileVisitPass } from '../src/types';

/**
 * The browser's copy of the visit policy must agree with the server's.
 *
 * Finding L-01 had two halves. The server never enforced passes at all, which is fixed
 * in `server/profiles.ts` and covered by `visit-pass-contract.test.ts`. The other half
 * is here: the browser granted `volunteer` unconditional access to every profile, which
 * the server has never done. The gate opened, and the volunteer landed on a page of
 * blank fields with nothing to explain why.
 *
 * A rule that lives in two places has to be tested in both, and the server is the one
 * that decides. These tests pin the browser to it.
 */

const HOST = 'host-profile-id';
const VIEWER = 'viewer-profile-id';

function pass(overrides: Partial<ProfileVisitPass> = {}): ProfileVisitPass {
  return {
    id: 'pass-1', requesterId: VIEWER, targetProfileId: HOST,
    type: 'request', status: 'approved', duration: '1_week',
    requestedAt: '2026-01-01T00:00:00.000Z',
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    ...overrides,
  } as ProfileVisitPass;
}

test('a master administrator reaches any profile without a pass', () => {
  assert.equal(canUserVisitProfile('master_admin', VIEWER, HOST, []), true);
});

test('a system administrator reaches any profile without a pass', () => {
  assert.equal(canUserVisitProfile('system_admin', VIEWER, HOST, []), true);
});

test('a trainer reaches any profile without a pass, matching the server redaction branch', () => {
  assert.equal(canUserVisitProfile('trainer', VIEWER, HOST, []), true);
});

test('a participant always reaches their own profile', () => {
  assert.equal(canUserVisitProfile('leader', HOST, HOST, []), true);
});

test('a volunteer must hold a pass, because the server grants them nothing extra', () => {
  assert.equal(canUserVisitProfile('volunteer', VIEWER, HOST, []), false,
    'the browser used to wave volunteers through onto a profile the server had emptied');
});

test('a volunteer holding an approved pass is admitted like any other peer', () => {
  assert.equal(canUserVisitProfile('volunteer', VIEWER, HOST, [pass()]), true);
});

test('a leader with an approved unexpired pass is admitted', () => {
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [pass()]), true);
});

test('a leader with a pending pass is not admitted', () => {
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [pass({ status: 'pending' })]), false);
});

test('a leader with an expired pass is not admitted', () => {
  const expired = pass({ expiresAt: new Date(Date.now() - 1000).toISOString() });
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [expired]), false);
});

test('a leader with a revoked pass is not admitted', () => {
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [pass({ status: 'revoked' })]), false);
});

test('a pass issued to somebody else does not admit this viewer', () => {
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [pass({ requesterId: 'a-third-party' })]), false);
});

test('a pass on a different profile does not admit this viewer here', () => {
  assert.equal(canUserVisitProfile('leader', VIEWER, HOST, [pass({ targetProfileId: 'other-profile' })]), false);
});

test('a signed-out visitor is never admitted', () => {
  assert.equal(canUserVisitProfile('leader', undefined, HOST, [pass()]), false);
});

test('a guest must hold a pass', () => {
  assert.equal(canUserVisitProfile('guest', VIEWER, HOST, []), false);
});

test('a permanent pass stays active with no expiry set', () => {
  assert.equal(isPassActive(pass({ expiresAt: undefined })), true);
});
