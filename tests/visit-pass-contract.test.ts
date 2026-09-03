import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import express from 'express';
import type { Server } from 'node:http';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import nodePath from 'node:path';
import { type Database } from '../server/database';
import { openTestDatabase, truncateAll } from './helpers/database';
import { createApi } from '../server/api';
import { createBlobStore } from '../server/blobStore';
import { createSession } from '../server/accounts';
import { hashPassword } from '../server/security';

/**
 * Contract tests for the visit-pass feature, across the client/server boundary.
 *
 * These exist because of finding L-01. The whole subsystem — a table, four endpoints,
 * three modals and a gate component — was built, shipped and covered by a green suite
 * while granting the requester exactly nothing: `present()` never consulted
 * `visit_passes`, so an approved pass produced a profile page of empty strings.
 *
 * Every test here drives the real HTTP API and asserts on what a real visitor actually
 * receives. Unit tests on either side of that boundary cannot catch this class of
 * defect, which is the same one that left the profile wizard stuck on section one.
 */

let db: Database;
let server: Server;
let base: string;
const origin = 'http://visits.local';
const password = 'A long synthetic password 2026!';
const people: Record<string, { id: string; cookie: string }> = {};

async function request(path: string, method = 'GET', body?: unknown, cookie = '') {
  const response = await fetch(base + path, {
    method,
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Leap-Request': '1', Cookie: cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, data: await response.json() as unknown };
}

/** A profile carrying a value in every field the pass policy has an opinion about. */
function seedProfile(id: string, key: string, city: string, role: string) {
  return {
    id, name: key, surname: 'Synthetic', fullName: `${key} Synthetic`, city, role, status: 'Approved',
    gender: 'Male', photo: '', group: 'Cohort A',

    // Contact and identity — must never reach a pass holder.
    email: `${key}@example.invalid`,
    mobileWhatsapp: 'PRIVATE_MOBILE',
    address: 'PRIVATE_ADDRESS',
    nationalId: 'PRIVATE_NATIONAL_ID',
    birthDate: '1990-01-01',
    birthLocation: 'PRIVATE_BIRTH_LOCATION',
    fatherName: 'PRIVATE_FATHER',
    motherName: 'PRIVATE_MOTHER',

    // Leadership content — must reach a pass holder.
    executiveBiography: 'SHARED_BIOGRAPHY',
    leadershipQuote: 'SHARED_QUOTE',
    leadershipRoleModel: 'SHARED_ROLE_MODEL',
    leadershipPhilosophy: { corePrinciples: 'SHARED_PHILOSOPHY' },
    education: { university: 'SHARED_UNIVERSITY' },
    trainingCourses: [{ courseName: 'SHARED_COURSE' }],
    workExperiences: [{ jobTitle: 'SHARED_JOB' }],
    leadershipExperiences: [{ title: 'SHARED_LEADERSHIP' }],
    personalIdentity: { strengths: 'SHARED_IDENTITY' },
    spiritualGrowth: { currentStage: 'SHARED_SPIRITUAL' },
    churchOrMinistry: 'SHARED_MINISTRY',

    // Confidential assessment material — must never reach a pass holder.
    closedPersonalReflection: { identity: 'PRIVATE_CLOSED_REFLECTION' },
    personalReflection: { personalReflectionNotes: 'PRIVATE_REFLECTION_NOTES' },
    personalLeadershipEvaluation: { score: 'PRIVATE_EVALUATION' },
    performanceMetrics: { attendance: 'PRIVATE_METRIC' },
    assessments: { disc: 'PRIVATE_ASSESSMENT' },
    privateAdminNotes: { adminNotesAndEvaluation: 'PRIVATE_ADMIN_NOTE', trainersNotes: 'PRIVATE_TRAINER_NOTE' },

    completionPercentage: 40, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

before(async () => {
  db = await openTestDatabase();
  await truncateAll(db);
  const hash = await hashPassword(password);
  for (const [key, role, city] of [
    ['visitor', 'leader', 'Aleppo'],
    ['host', 'leader', 'Aleppo'],
    ['stranger', 'leader', 'Aleppo'],
    ['helper', 'volunteer', 'Aleppo'],
  ] as const) {
    const id = randomUUID();
    await db.query(
      'INSERT INTO accounts(id,email,username,password_hash,name,surname,role,city,status,is_owner) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [id, `${key}@example.invalid`, key, hash, key, 'Synthetic', role, city, 'Approved', false]);
    await db.query('INSERT INTO profiles(id,data) VALUES (?,?)', [id, JSON.stringify(seedProfile(id, key, city, role))]);
    people[key] = { id, cookie: `leap_session_dev=${await createSession(db, id)}` };
  }
  const app = express();
  app.use('/api', createApi(db, {
    production: false, origin,
    storage: createBlobStore(await mkdtemp(nodePath.join(tmpdir(), 'leap-visit-'))),
  }));
  server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
  if (db) await db.close();
});

/**
 * Requests a pass from one participant to another and has the target approve it.
 *
 * Any earlier pass for the pair is cleared first: the API deliberately refuses to
 * replace a pass that has already been decided, so without this each test after the
 * first would be answered with a 409 rather than exercising what it means to assert.
 */
async function grantPass(fromKey: string, toKey: string) {
  await db.query('DELETE FROM visit_passes WHERE requester_id=? AND target_id=?', [people[fromKey].id, people[toKey].id]);
  const created = await request('/program/visits', 'POST',
    { type: 'request', otherProfileId: people[toKey].id, duration: '1_week', message: 'Please' },
    people[fromKey].cookie);
  assert.equal(created.status, 201, `pass creation failed: ${JSON.stringify(created.data)}`);
  // The create endpoint answers `{success:true}` without the new id, so the id comes
  // back through the listing the interface itself reads.
  const listed = await request('/program/visits', 'GET', undefined, people[toKey].cookie);
  const passes = (listed.data as { passes: Array<{ id: string; requesterId?: string; targetProfileId?: string }> }).passes;
  const passId = passes.find(pass => pass.requesterId === people[fromKey].id)?.id;
  assert(passId, `no pass found for ${fromKey} -> ${toKey}: ${JSON.stringify(passes)}`);
  const approved = await request(`/program/visits/${passId}`, 'PATCH', { status: 'approved' }, people[toKey].cookie);
  assert.equal(approved.status, 200, `approval failed: ${JSON.stringify(approved.data)}`);
  return passId;
}

test('without a pass, a leader sees only the directory record of another leader', async () => {
  const { status, data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.stranger.cookie);
  assert.equal(status, 200);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.fullName, 'host Synthetic', 'the name is public and must still be present');
  assert.equal(profile.executiveBiography, undefined, 'leadership content requires a pass');
  assert.equal(profile.email, '', 'contact data is never public');
});

test('an approved pass reveals the leadership content it exists to unlock', async () => {
  await grantPass('visitor', 'host');
  const { status, data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.visitor.cookie);
  assert.equal(status, 200);
  const profile = (data as { profile: Record<string, unknown> }).profile;

  assert.equal(profile.executiveBiography, 'SHARED_BIOGRAPHY');
  assert.equal(profile.leadershipQuote, 'SHARED_QUOTE');
  assert.equal(profile.leadershipRoleModel, 'SHARED_ROLE_MODEL');
  assert.equal(profile.churchOrMinistry, 'SHARED_MINISTRY');
  assert.deepEqual(profile.education, { university: 'SHARED_UNIVERSITY' });
  assert.deepEqual(profile.trainingCourses, [{ courseName: 'SHARED_COURSE' }]);
  assert.deepEqual(profile.workExperiences, [{ jobTitle: 'SHARED_JOB' }]);
  assert.deepEqual(profile.leadershipExperiences, [{ title: 'SHARED_LEADERSHIP' }]);
  assert.deepEqual(profile.leadershipPhilosophy, { corePrinciples: 'SHARED_PHILOSOPHY' });
  assert.deepEqual(profile.personalIdentity, { strengths: 'SHARED_IDENTITY' });
  assert.deepEqual(profile.spiritualGrowth, { currentStage: 'SHARED_SPIRITUAL' });
  assert.equal(profile.completionPercentage, 40, 'a pass holder sees real completion, not a zeroed placeholder');
});

test('an approved pass never carries contact details or confidential assessments', async () => {
  await grantPass('visitor', 'host');
  const { data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.visitor.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;

  for (const field of ['email', 'mobileWhatsapp', 'address', 'nationalId', 'birthDate', 'birthLocation', 'fatherName', 'motherName']) {
    assert.equal(profile[field], '', `${field} must not reach a pass holder`);
  }
  for (const field of ['closedPersonalReflection', 'personalLeadershipEvaluation', 'performanceMetrics', 'assessments', 'privateAdminNotes']) {
    assert.equal(profile[field], undefined, `${field} must not reach a pass holder`);
  }
  assert.equal(JSON.stringify(profile).includes('PRIVATE_'), false,
    'no field seeded as private may appear anywhere in the response');
});

test('a pass grants access to that profile only, not to the directory at large', async () => {
  await grantPass('visitor', 'host');
  const { data } = await request(`/profiles/${people.stranger.id}`, 'GET', undefined, people.visitor.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined,
    'holding a pass on one leader must not unlock another');
});

test('a revoked pass closes access again', async () => {
  const passId = await grantPass('visitor', 'host');
  await request(`/program/visits/${passId}`, 'PATCH', { status: 'revoked' }, people.host.cookie);
  const { data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.visitor.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined, 'revocation must take effect immediately');
});

test('an expired pass closes access even though it is still marked approved', async () => {
  const passId = await grantPass('visitor', 'host');
  await db.query('UPDATE visit_passes SET expires_at = UTC_TIMESTAMP(3) - INTERVAL 1 HOUR WHERE id = ?', [passId]);
  const { data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.visitor.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined, 'expiry must be enforced by the server, not the browser clock');
});

test('a pending pass grants nothing', async () => {
  await request('/program/visits', 'POST',
    { type: 'request', otherProfileId: people.host.id, duration: '1_week', message: 'Please' },
    people.stranger.cookie);
  const { data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.stranger.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined, 'asking is not the same as being granted');
});

test('the pass is directional: approving one does not open the approver', async () => {
  await grantPass('visitor', 'host');
  const { data } = await request(`/profiles/${people.visitor.id}`, 'GET', undefined, people.host.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined,
    'the host approved a request; that grants the visitor access, not the reverse');
});

test('the directory listing honours passes too, so the roster and the profile agree', async () => {
  await grantPass('visitor', 'host');
  const { data } = await request('/profiles?limit=500', 'GET', undefined, people.visitor.cookie);
  const list = (data as { profiles: Array<Record<string, unknown>> }).profiles;
  const host = list.find(entry => entry.id === people.host.id);
  const stranger = list.find(entry => entry.id === people.stranger.id);
  assert(host && stranger);
  assert.equal(host.executiveBiography, 'SHARED_BIOGRAPHY', 'a pass holder sees the unlocked record in the roster');
  assert.equal(stranger.executiveBiography, undefined, 'and still sees the directory record for everyone else');
});

test('a volunteer without a pass gets no more than any other peer', async () => {
  const { data } = await request(`/profiles/${people.host.id}`, 'GET', undefined, people.helper.cookie);
  const profile = (data as { profile: Record<string, unknown> }).profile;
  assert.equal(profile.executiveBiography, undefined,
    'the browser treated volunteers as direct visitors; the server never did, and the server is right');
});
