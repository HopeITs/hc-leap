import { test } from 'node:test';
import assert from 'node:assert/strict';
import { navigationUrl, readNavigation } from '../src/utils/navigation';

test('profile paths take priority over stale directory query parameters', () => {
  assert.deepEqual(readNavigation(new URL('https://example.invalid/leaders/record-1?tab=leaders')), {tab:'profile-view',profile:'record-1'});
  assert.deepEqual(readNavigation(new URL('https://example.invalid/leaders/record-1?tab=wizard')), {tab:'wizard',profile:'record-1'});
});
test('canonical profile links retain identity independently of names', () => {
  assert.equal(navigationUrl('profile-view','id-1'),'/leaders/id-1');
  assert.equal(navigationUrl('profile-view','id-2'),'/leaders/id-2');
  const arabic = navigationUrl('profile-view','يوسف');
  assert.deepEqual(readNavigation(new URL(arabic,'https://example.invalid')), {tab:'profile-view',profile:'يوسف'});
});
test('all supported navigation states round-trip and invalid tabs fail safely', () => {
  for (const tab of ['home','leaders','admin','calendar','about','resources','leaders-lobby','register','wizard','profile-view'] as const) {
    const route = readNavigation(new URL(navigationUrl(tab,'record-1'),'https://example.invalid'));
    assert.equal(route.tab,tab);
  }
  assert.equal(readNavigation(new URL('https://example.invalid/?tab=not-a-view')).tab,'home');
  assert.equal(readNavigation(new URL('https://example.invalid/leaders/%ZZ')).profile,'');
});
