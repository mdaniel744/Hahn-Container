// Run against an isolated production build configured with the test IDs below.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {delimiter} from 'node:path';

const base = new URL(process.argv[2]);
assert.equal(base.hostname, '127.0.0.1');
const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright', {paths:[
  process.cwd(), ...(process.env.NODE_REPL_NODE_MODULE_DIRS || '').split(delimiter).filter(Boolean),
]}));
const cbid = '00000000-0000-4000-8000-000000000001';
const consent = (stats, ads) => ({analytics_storage:stats, ad_storage:ads, ad_personalization:ads, ad_user_data:ads});
const mockCmp = `
const saved = JSON.parse(localStorage.getItem('test-consent') || 'null');
window.Cookiebot = {hasResponse: !!saved, consent: saved || {}, renew(){window.renewed = true}};
window.setTestConsent = (statistics, marketing) => {
  const choice = {statistics, marketing, method:'explicit'};
  localStorage.setItem('test-consent',JSON.stringify(choice));
  Object.assign(window.Cookiebot,{hasResponse:true,consent:choice});
  dispatchEvent(new Event(statistics || marketing ? 'CookiebotOnAccept' : 'CookiebotOnDecline'));
};
dispatchEvent(new Event('CookiebotOnConsentReady'));`;
const browser = await chromium.launch({channel:'chrome',headless:true});
try {
  for (const width of [390, 1280]) {
    const ctx = await browser.newContext({locale:'de-DE', serviceWorkers:'block', viewport:{width,height:860}});
    const external = [], errors = [];
    await ctx.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === base.origin) return route.continue();
      external.push(url.href);
      if (url.href === 'https://consent.cookiebot.com/uc.js') {
        return route.fulfill({contentType:'application/javascript',body:mockCmp});
      }
      if (url.href === 'https://www.googletagmanager.com/gtm.js?id=GTM-TEST123') {
        return route.fulfill({contentType:'application/javascript',body:'window.testGtmLoaded = true;'});
      }
      if (url.hostname === 'maps.google.com') return route.fulfill({contentType:'text/html',body:'<title>Testkarte</title>'});
      errors.push('Unexpected external request ' + url.href);
      return route.abort();
    });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (/hydrat|Minified React error/i.test(m.text())) errors.push(m.text()); });
    const ready = () => page.waitForFunction(() => !!window.setTestConsent);
    const choose = (statistics, marketing) => page.evaluate(([s,m]) => window.setTestConsent(s,m), [statistics,marketing]);
    const updates = () => page.evaluate(() => window.dataLayer.filter(x => x[0] === 'consent' && x[1] === 'update').at(-1)[2]);
    const loads = () => external.filter(url => url.includes('googletagmanager.com')).length;
    const contact = new URL('/kontakt/', base).href;
    const response = await page.goto(contact);
    assert.equal(response.status(), 200);
    assert.doesNotMatch(await response.text(), /<iframe\b/i);
    await ready();
    assert.deepEqual(await page.evaluate(() => Array.from(window.dataLayer[0])),
      ['consent','default',{...consent('denied','denied'),wait_for_update:500}]);
    const attrs = await page.locator('script#Cookiebot').evaluate(el => ({...el.dataset}));
    assert.equal(attrs.cbid,cbid);
    assert.equal(attrs.culture,'DE');
    assert.equal(attrs.blockingmode,undefined);
    await page.getByRole('button',{name:'Cookie-Einstellungen',exact:true}).last().click();
    await page.waitForFunction(() => window.renewed === true);
    await choose(false,false);
    assert.ok(external.every(url => url === 'https://consent.cookiebot.com/uc.js'));
    await page.getByRole('button',{name:'Google Maps laden'}).click();
    await page.frameLocator('iframe').locator('title').waitFor({state:'attached'});
    await page.getByRole('button',{name:'Karte schließen'}).click();
    assert.equal(await page.locator('iframe').count(),0);
    assert.equal(loads(),0);
    await choose(true,false);
    await page.waitForFunction(() => window.testGtmLoaded);
    assert.deepEqual(await updates(),consent('granted','denied'));
    const blocked = await page.evaluate(async () => {
      const endpoint = 'https://pagead2.googlesyndication.com/measurement/conversion';
      const violation = new Promise(resolve => document.addEventListener('securitypolicyviolation',
        event => resolve([event.effectiveDirective, event.blockedURI]), {once:true}));
      await fetch(endpoint, {mode:'no-cors'}).catch(() => {});
      return violation;
    });
    assert.equal(blocked[0], 'connect-src');
    assert.equal(new URL(blocked[1]).hostname, 'pagead2.googlesyndication.com');
    assert.ok(external.every(url => !url.includes('googlesyndication.com')));
    await choose(true,true);
    await choose(true,true);
    assert.deepEqual(await updates(),consent('granted','granted'));
    assert.equal(loads(),1);
    await page.evaluate(() => {document.cookie='_gcl_au=test; Path=/';document.cookie='_ga=test; Path=/';});
    await Promise.all([page.waitForEvent('load'),choose(false,false)]);
    await ready();
    assert.deepEqual(await updates(),consent('denied','denied'));
    assert.doesNotMatch(await page.evaluate(() => document.cookie),/_gcl_au=|_ga=/);
    assert.equal(loads(),1);
    // Only send to the dedicated offline test build; the fixture server asserts the received inquiry.
    await page.getByLabel('Ihr Name').fill('Test im lokalen Browser');
    await page.getByLabel('Ihre E-Mail').fill('isoliert@example.test');
    await page.getByLabel('Ihre Nachricht').fill('Lokaler Test der Einwilligung.');
    await page.getByRole('button',{name:'Nachricht senden'}).click();
    await page.waitForURL('**/vielen-dank-fur-ihre-anfrage/');
    await ready();
    assert.equal(loads(),1);
    const leads = () => page.evaluate(() => window.dataLayer.filter(x => x.event === 'generate_lead').length);
    assert.equal(await leads(),0);
    await choose(false,true);
    await page.waitForFunction(() => window.testGtmLoaded);
    assert.deepEqual(await updates(),consent('denied','granted'));
    await choose(false,true);
    assert.equal(await leads(),1);
    await page.locator('a.receipt').click();
    await ready();
    assert.equal(loads(),2);
    assert.equal(await page.locator('#hahn-gtm').count(),0);
    assert.deepEqual(errors,[]);
    await ctx.close();
    console.log('PASS',width,'px: denied defaults, individual grants, withdrawal, map, form, conversion and private receipt.');
  }
} finally { await browser.close(); }
