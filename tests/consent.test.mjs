import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {db} from '../lib/db.mjs';
import {POST} from '../app/api/einwilligung/route.js';

const folder = mkdtempSync(join(tmpdir(), 'hahn-consent-'));
process.env.HAHN_DB = join(folder, 'test.sqlite');
after(() => { db().close(); rmSync(folder, {recursive:true, force:true}); });
const origin = 'https://hahncontainer.de';
const version = 'ads-2026-12-11';
function request(body, from = origin) {
  return POST(new Request(origin + '/api/einwilligung/', {
    method:'POST', headers:{Origin:from, 'Content-Type':'application/json'}, body:JSON.stringify(body),
  }));
}
test('only same-origin opt-ins to the current notice create a minimal, revocable receipt', async () => {
  const grant = {action:'grant', version};
  assert.equal((await request(grant, 'https://example.org')).status, 403);
  assert.equal((await request({...grant, version:'old'})).status, 400);
  assert.equal((await request({action:'denied'})).status, 400);
  assert.equal(db().prepare('SELECT count(*) AS n FROM consent_receipts').get().n, 0);
  const response = await request(grant);
  assert.equal(response.status, 201);
  assert.match(response.headers.get('cache-control'), /no-store/);
  const proof = await response.json();
  const find = () => db().prepare('SELECT * FROM consent_receipts WHERE id=?').get(proof.id);
  assert.deepEqual({...find()}, {id:proof.id, version, granted:proof.time, withdrawn:null});
  assert.equal((await request({action:'withdraw', id:proof.id})).status, 204);
  const time = find().withdrawn;
  assert.ok(time >= proof.time);
  assert.equal((await request({action:'withdraw', id:proof.id})).status, 204);
  assert.equal(find().withdrawn, time);
});
