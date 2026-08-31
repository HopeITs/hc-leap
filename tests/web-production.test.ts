import {before,after,test} from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import type {Server} from 'node:http';
import {productionWeb,securityHeaders} from '../server/web';

let directory: string, server: Server, base: string;
before(async () => {
  directory = await mkdtemp(path.join(tmpdir(),'leap-web-test-'));
  await mkdir(path.join(directory,'assets'));
  await mkdir(path.join(directory,'.vite'));
  await writeFile(path.join(directory,'index.html'),'<!doctype html><title>LEAP</title>');
  await writeFile(path.join(directory,'assets','test-hash.js'),'/* public asset */\n'.repeat(500));
  await writeFile(path.join(directory,'.vite','manifest.json'),'{}');
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeaders(true));
  app.get('/api/private',(_req,res)=>res.set('Cache-Control','no-store').json({private:'synthetic '.repeat(500)}));
  app.use(productionWeb(directory));
  server = app.listen(0,'127.0.0.1');
  await new Promise<void>(resolve=>server.once('listening',resolve));
  const address = server.address();
  assert(address && typeof address !== 'string');
  base = `http://127.0.0.1:${address.port}`;
});
after(async()=>{
  if(server) {server.closeAllConnections(); await new Promise<void>(resolve=>server.close(()=>resolve()));}
  if(directory) await rm(directory,{recursive:true,force:true});
});
test('public JS negotiates gzip and immutable caching',async()=>{
  const response = await fetch(base+'/assets/test-hash.js',{headers:{'Accept-Encoding':'gzip'}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('content-encoding'),'gzip');
  assert.match(response.headers.get('vary') || '',/Accept-Encoding/i);
  assert.equal(response.headers.get('cache-control'),'public, max-age=31536000, immutable');
  assert.equal(await response.text(),'/* public asset */\n'.repeat(500));
});
test('HTML and profile deep links get security headers without long-lived caching',async()=>{
  for(const page of ['/','/leaders/synthetic-id']) {
    const response = await fetch(base+page);
    assert.equal(response.status,200);
    assert.equal(response.headers.get('cache-control'),'no-cache');
    assert.match(response.headers.get('content-security-policy') || '',/script-src 'self'/);
    assert.match(response.headers.get('content-security-policy') || '',/frame-ancestors 'none'/);
    assert.match(response.headers.get('strict-transport-security') || '',/max-age=/);
    assert.equal(response.headers.get('x-content-type-options'),'nosniff');
    assert.equal(response.headers.get('x-powered-by'),null);
  }
});
test('server artifacts, dotfiles and unknown paths do not receive SPA success pages',async()=>{
  for(const page of ['/server.cjs','/build/server.cjs','/.env','/.vite/manifest.json','/missing']) {
    assert.equal((await fetch(base+page)).status,404,page);
  }
});
test('static compression does not affect private API responses',async()=>{
  const response = await fetch(base+'/api/private',{headers:{'Accept-Encoding':'gzip'}});
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('content-encoding'),null);
});
