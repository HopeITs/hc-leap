import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findExposedSecrets } from '../server/web';

const IN_ROOT = 'C:/xampp/htdocs/Leap Profile';
const OUTSIDE = 'C:/srv/leap';

test('a credential file inside a document root is reported', () => {
  assert.deepEqual(findExposedSecrets(IN_ROOT, ['.leap_app_password.txt', 'README.md']),
    ['.leap_app_password.txt']);
  assert.deepEqual(findExposedSecrets(IN_ROOT, ['db_credentials.json']), ['db_credentials.json']);
  assert.deepEqual(findExposedSecrets(IN_ROOT, ['api_token.txt']), ['api_token.txt']);
});

test('the same file outside a document root is not the server\'s business', () => {
  // Only a directory a web server actually serves is a problem. Elsewhere this is an
  // ordinary operational choice and refusing to start would be obstruction.
  assert.deepEqual(findExposedSecrets(OUTSIDE, ['.leap_app_password.txt']), []);
});

test('the committed example environment file is not a credential', () => {
  assert.deepEqual(findExposedSecrets(IN_ROOT, ['.env.example']), []);
});

test('ordinary project files are left alone', () => {
  assert.deepEqual(
    findExposedSecrets(IN_ROOT, ['package.json', 'server.ts', 'index.html', 'vite.config.ts', 'README.md']),
    []);
});

test('every web root name is recognised, not just htdocs', () => {
  for (const root of ['htdocs', 'www', 'public_html', 'wwwroot', 'httpdocs']) {
    assert.deepEqual(findExposedSecrets(`/var/${root}/leap`, ['secret.txt']), ['secret.txt'], root);
  }
});
