import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountEmailSchema, accountNameSchema, accountPasswordSchema, usernameSchema } from '../src/utils/authValidation';

test('account passwords must contain more than eight characters', () => {
  assert.equal(accountPasswordSchema.safeParse('12345678').success, false);
  assert.equal(accountPasswordSchema.safeParse('123456789').success, true);
});

test('registration identity fields reject malformed values', () => {
  assert.equal(accountNameSchema.safeParse('1234').success, false);
  assert.equal(usernameSchema.safeParse('Bad User').success, false);
  assert.equal(accountEmailSchema.safeParse('not-an-email').success, false);
});
