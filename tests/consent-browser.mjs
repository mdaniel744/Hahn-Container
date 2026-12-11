// Exercise the production hostname in an isolated browser. All traffic is intercepted.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {delimiter} from 'node:path';
import {randomUUID} from 'node:crypto';
const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright', {
  paths:[process.cwd(), ...(process.env.NODE_REPL_NODE_MODULE_DIRS || '').split(delimiter).filter(Boolean)],
}));
const script = readFileSync(new URL('../public/google-tag.js', import.meta.url), 'utf8');
const base = 'https://hahncontainer.de';
const css = readFileSync(new URL('../public/google-tag.css', import.meta.url), 'utf8');
const browser = await chromium.launch({channel:'chrome', headless:true});
try {
  const ctx = await browser.newContext({locale:'de-DE', serviceWorkers:'block', viewport:{width:390,height:844}});
  const loads = [], actions = [];
  let failGrant = false;
  await ctx.route('**/*', async route => {
    const r = route.request(), u = new URL(r.url());
    if (u.hostname === 'www.googletagmanager.com') {
      loads.push(u.href);
      return route.fulfill({contentType:'application/javascript', body:'document.cookie="_gcl_au=test; Path=/";'});
    }
    if (u.origin !== base) throw Error('Unexpected off-site request ' + u.origin);
    if (u.pathname === '/google-tag.js') return route.fulfill({contentType:'application/javascript', body:script});
    if (u.pathname === '/google-tag.css') return route.fulfill({contentType:'text/css', body:css});
    if (u.pathname === '/api/einwilligung/') {
      const data = r.postDataJSON();
      actions.push(data.action);
      if (failGrant) return route.fulfill({status:503, body:''});
      return route.fulfill({status:data.action === 'grant' ? 201 : 204,
        json: data.action === 'grant' ? {id:randomUUID(),version:data.version,time:Date.now()} : undefined});
    }
    return route.fulfill({contentType:'text/html; charset=utf-8',
      body:'<!doctype html><html><head><script defer src="/google-tag.js"></script><link rel="stylesheet" href="/google-tag.css"></head><body><button data-hahn-privacy>Einstellungen</button><a href="/mein-konto/">Konto</a><a class="receipt" href="/bestaetigung/test/">Beleg</a>'+
        (u.pathname === '/vielen-dank-fur-ihre-anfrage/' ? '<script type="application/json" id="hahn-confirmation">{"event":"generate_lead"}</script>' : '')+'</body></html>'});
  });
  const page = await ctx.newPage();
  const settings = pg => pg.getByRole('button',{name:'Einstellungen',exact:true});
  const accept = pg => pg.getByRole('button',{name:'Messung erlauben'});
  const reject = pg => pg.getByRole('button',{name:'Messung ablehnen'});
  await page.goto(base);
  await reject(page).waitFor();
  assert.equal(loads.length,0);
  await reject(page).click();
  await page.reload();
  assert.equal(await accept(page).count(),0);
  assert.deepEqual(actions,[]);
  await settings(page).click();
  failGrant = true;
  await accept(page).click();
  await page.getByRole('status').getByText(/nicht gespeichert/).waitFor();
  assert.equal(loads.length,0);
  failGrant = false;
  await accept(page).click();
  await page.waitForFunction(() => document.cookie.includes('_gcl_au='));
  assert.equal(loads.length,1);
  assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(window.dataLayer.find(x=>x[0]==='consent' && x[1]==='update')[2]))),
    {ad_storage:'granted',analytics_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  await page.getByRole('link',{name:'Konto'}).click();
  await page.waitForURL('**/mein-konto/');
  assert.equal(loads.length,1);
  await page.goto(base+'/vielen-dank-fur-ihre-anfrage/');
  await page.waitForFunction(()=>window.dataLayer?.filter(x=>x.event==='generate_lead').length===1);
  const other = await ctx.newPage();
  await other.goto(base);
  await settings(other).click();
  await other.getByRole('button',{name:'Einwilligung widerrufen'}).click();
  await page.waitForURL('**/bestaetigung/test/');
  assert.ok(actions.includes('withdraw'));
  assert.equal((await ctx.cookies()).some(c=>c.name==='_gcl_au'),false);
  const afterWithdraw = loads.length;
  await other.goto(base+'/vielen-dank-fur-ihre-anfrage/');
  assert.equal(await other.evaluate(()=>window.dataLayer.some(x=>x.event==='generate_lead')),false);
  assert.equal(loads.length,afterWithdraw);
  for (const value of ['granted', JSON.stringify({version:'old',choice:'granted',id:'x',time:Date.now()}),
      JSON.stringify({version:'ads-2026-12-11',choice:'granted',id:'x',time:Date.now()-181*86400000})]) {
    await other.evaluate(v=>localStorage.setItem('hahn-ads-consent',v),value);
    await other.reload();
    await reject(other).waitFor();
    assert.equal(loads.length,afterWithdraw);
  }
  console.log('PASS default blocking, refusal, grant failure, opt-in, consent signals, private pages, confirmation, cross-tab withdrawal, cookie cleanup, legacy and expired decisions');
} finally { await browser.close(); }
