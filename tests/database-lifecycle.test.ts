import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDatabase, migrateDatabase } from '../server/database';
import { registerAccount } from '../server/accounts';

test('embedded database rejects a second writer and releases its lock on close', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'leap-db-test-'));
  try {
    const first = await openDatabase({ directory });
    try { await assert.rejects(() => openDatabase({ directory }), /database is locked/); }
    finally { await first.close(); }
    const reopened = await openDatabase({ directory });
    await reopened.close();
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('owner provisioning is atomic, unique and does not mint a browser session', async () => {
  const db = await openDatabase({ directory: 'memory://' });
  try {
    await migrateDatabase(db);
    const input = { name: 'Test', surname: 'Owner', username: 'bootstrapowner', email: 'owner@example.invalid',
      password: 'Synthetic owner test password!', city: 'Aleppo', role: 'leader' } as const;
    await registerAccount(db, input, undefined, true);
    const account = (await db.query<{role:string;status:string;is_owner:boolean}>('SELECT role,status,is_owner FROM accounts')).rows[0];
    assert.deepEqual(account, {role:'master_admin',status:'Approved',is_owner:true});
    assert.equal(Number((await db.query<{count:number}>('SELECT COUNT(*) AS count FROM sessions')).rows[0].count),0);
    await assert.rejects(() => registerAccount(db, {...input,username:'secondowner',email:'second@example.invalid'},undefined,true));
    assert.equal(Number((await db.query<{count:number}>('SELECT COUNT(*) AS count FROM accounts')).rows[0].count),1);
    assert.equal(Number((await db.query<{count:number}>('SELECT COUNT(*) AS count FROM profiles')).rows[0].count),1);
  } finally { await db.close(); }
});
