import { test } from 'node:test';
import assert from 'node:assert/strict';
import { poolOptions, resolveDatabaseCa } from '../server/database';

/**
 * TLS configuration for a remote database.
 *
 * Local development connects to MySQL over loopback and needs no TLS at all. Every
 * hosted deployment connects across a network to a managed provider whose certificate
 * is signed by that provider's own CA, and the failure mode there is a connection that
 * is refused with a certificate error — or, far worse, one that someone "fixes" by
 * setting `rejectUnauthorized: false` and quietly ships an unverified TLS session to
 * production. These tests pin the behaviour that makes the supported fix the easy one.
 */

const PEM = ['-----BEGIN CERTIFICATE-----', 'MIIBkTCB+w==', '-----END CERTIFICATE-----'].join('\n');

test('a loopback URL gets no TLS options at all', () => {
  const options = poolOptions('mysql://user:pw@127.0.0.1:3306/leap', {} as NodeJS.ProcessEnv);
  assert.equal('ssl' in options, false, 'local development must not be forced through TLS');
});

test('a remote URL verifies the certificate by default', () => {
  const options = poolOptions('mysql://user:pw@db.example.net:3306/leap', {} as NodeJS.ProcessEnv);
  const ssl = (options as { ssl?: Record<string, unknown> }).ssl;
  assert.ok(ssl, 'a remote database must use TLS');
  assert.equal(ssl.rejectUnauthorized, true, 'certificate verification must stay on');
  assert.equal(ssl.minVersion, 'TLSv1.2');
  assert.equal('ca' in ssl, false, 'no CA is configured unless one is supplied');
});

test('a supplied PEM is passed through as the certificate authority', () => {
  const options = poolOptions('mysql://user:pw@db.example.net:3306/leap',
    { DATABASE_CA_CERT: PEM } as NodeJS.ProcessEnv);
  const ssl = (options as { ssl?: Record<string, unknown> }).ssl;
  assert.equal(ssl?.ca, PEM);
  assert.equal(ssl?.rejectUnauthorized, true, 'supplying a CA must not relax verification');
});

test('a base64-encoded PEM is decoded', () => {
  // Dashboard editors mangle newlines in a pasted certificate, so base64 is the form
  // that survives the trip. It has to arrive as a real PEM regardless.
  const encoded = Buffer.from(PEM, 'utf8').toString('base64');
  assert.equal(resolveDatabaseCa(encoded), PEM);
});

test('an unset CA is simply absent rather than an error', () => {
  assert.equal(resolveDatabaseCa(undefined), undefined);
  assert.equal(resolveDatabaseCa('   '), undefined);
});

test('a value that is neither PEM nor base64 PEM is rejected loudly', () => {
  // Failing here names the problem. Passing it through would surface much later as an
  // unexplained TLS handshake failure against the database.
  assert.throws(() => resolveDatabaseCa('not-a-certificate'), /PEM certificate/);
});

test('the pool size is bounded, because a managed host caps connections', () => {
  // Aiven's free MySQL allows 76 connections in total. A serverless deployment runs many
  // instances, each with its own pool, so the per-instance ceiling is what keeps the sum
  // under that limit.
  const small = poolOptions('mysql://u:p@db.example.net/leap', { DATABASE_POOL_SIZE: '2' } as NodeJS.ProcessEnv);
  assert.equal(small.connectionLimit, 4, 'the floor of 4 still applies');
  const large = poolOptions('mysql://u:p@db.example.net/leap', { DATABASE_POOL_SIZE: '500' } as NodeJS.ProcessEnv);
  assert.equal(large.connectionLimit, 64, 'the ceiling of 64 still applies');
  const chosen = poolOptions('mysql://u:p@db.example.net/leap', { DATABASE_POOL_SIZE: '6' } as NodeJS.ProcessEnv);
  assert.equal(chosen.connectionLimit, 6);
});
