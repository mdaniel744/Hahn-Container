import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {randomUUID} from 'node:crypto';
import {db, importPages, pages} from '../lib/db.mjs';
import {confirmationPath} from '../lib/confirmation-path.mjs';
import {GET, HEAD, POST} from '../app/vielen-dank-fur-ihre-anfrage/route.js';

const folder = mkdtempSync(join(tmpdir(), 'hahn-confirmation-'));
process.env.HAHN_DB = join(folder, 'store.sqlite');
after(() => { db().close(); rmSync(folder, {recursive: true, force: true}); });
const origin = 'https://hahncontainer.de';

function saved(kind, status = 'received', created = new Date()) {
  const reference = 'HC-' + randomUUID(), requestKey = randomUUID(), token = randomUUID();
  const payload = JSON.stringify({customer: {email: 'private@example.test'}, totals: {gross: 174930}});
  db().prepare('INSERT INTO submissions VALUES(?,?,?,?,?,?,?,?)')
    .run(reference, token, requestKey, 'fingerprint', kind, status, created.toISOString(), payload);
  return {reference, requestKey, token};
}

function visit({reference, requestKey}, from = origin) {
  return POST(new Request(origin + confirmationPath, {
    method: 'POST', headers: {Origin: from}, body: new URLSearchParams({reference, requestKey}),
  }));
}

test('a verified order, quote or contact opens the clean destination once per saved submission', async () => {
  for (const kind of ['contact', 'order', 'quote']) {
    const record = saved(kind);
    const responses = await Promise.all([visit(record), visit(record)]);
    assert.deepEqual(responses.map(r => r.status).sort(), [200, 303]);
    const success = responses.find(r => r.ok);
    assert.match(success.headers.get('cache-control'), /no-store/);
    assert.match(success.headers.get('x-robots-tag'), /noindex/);
    const html = await success.text();
    const cookie = success.headers.get('set-cookie');
    assert.match(cookie, /Path=\/vielen-dank-fur-ihre-anfrage\/; Max-Age=900; HttpOnly; SameSite=Strict; Secure/);
    assert.match(html, /history\.replaceState\(null, '', "\/vielen-dank-fur-ihre-anfrage\/"\)/);
    const refreshed = GET(new Request(origin + confirmationPath, {headers:{cookie:cookie.split(';')[0]}}));
    assert.equal(refreshed.status, 303);
    assert.equal(refreshed.headers.get('location'), '/bestaetigung/' + record.token + '/');
    assert.equal(await refreshed.text(), '');
    const event = JSON.parse(html.match(/id="hahn-confirmation">([^<]+)<\/script>/)[1]);
    assert.ok(html.indexOf('hahn-consent-default') < html.indexOf('confirmation-consent.mjs'));
    assert.ok(!html.includes('dataLayer.push({"event"'));
    if (kind === 'order') {
      assert.deepEqual(event, {event: 'purchase', ecommerce: {transaction_id: record.reference, value: 1749.3, currency: 'EUR'}});
    } else {
      assert.deepEqual(event, {event: 'generate_lead', lead_source: kind, event_id: record.reference});
    }
    assert.ok(!html.includes('private@example.test'));
    assert.ok(!html.includes(record.requestKey));
    assert.equal(responses.find(r => r.status === 303).headers.get('location'), '/bestaetigung/' + record.token + '/');
  }
});

test('direct visits, preflight lookups, forged, expired and unconfirmed submissions cannot count', async () => {
  const valid = saved('quote');
  const rejected = [GET(), HEAD(),
    GET(new Request(origin + confirmationPath, {headers:{cookie:'hahn_receipt=../../'}})),
    GET(new Request(origin + confirmationPath, {headers:{cookie:'hahn_receipt='+valid.token,'sec-fetch-site':'cross-site'}})),
    await visit({...valid, requestKey: randomUUID()}),
    await visit(valid, 'https://elsewhere.example'), await visit(saved('order', 'syncing')),
    await visit(saved('contact', 'received', new Date(Date.now() - 16 * 60 * 1000)))];
  for (const response of rejected) {
    assert.equal(response.status, 303);
    assert.equal(await response.text(), '');
  }
  assert.equal((await visit(valid)).status, 200);
});

test('the legacy imported thank-you page is excluded from the sitemap and service directory', () => {
  importPages({pages: [{id: 1, slug: confirmationPath.slice(1, -1)}, {id: 2, slug: 'kontakt'}]});
  assert.deepEqual(pages().map(p => p.slug), ['kontakt']);
});
