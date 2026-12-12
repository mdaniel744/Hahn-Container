import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const {chromium} = require(require.resolve('playwright', {
  paths: [process.cwd(), ...(process.env.NODE_REPL_NODE_MODULE_DIRS || '').split(path.delimiter).filter(Boolean)]
}));
const base = process.env.HAHN_TEST_URL || 'http://127.0.0.1:4391';
const browser = await chromium.launch({channel: 'chrome', headless: true});
try {
  for (const width of [390, 720, 721, 1366]) {
    const mobile = width <= 720;
    const page = await browser.newPage({viewport: {width, height: 844}, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.addLocatorHandler(page.locator('#CybotCookiebotDialogBodyButtonDecline'), button => button.click());
    const rail = page.locator('.wp-mosaic');
    const cards = rail.getByRole('link');
    const controls = page.getByRole('group', {name: 'Kategorien durchblättern'});
    const hero = page.locator('.port-actions');
    const count = await cards.count();
    assert.ok(count >= 2, 'The catalogue must contain multiple categories');
    assert.equal(await page.locator('.search-dock').isVisible(), !mobile);
    assert.equal(await hero.locator('[href="/geschaft/"]').isVisible(), !mobile);
    assert.equal(await hero.getByRole('link', {name: 'Angebot anfordern'}).getAttribute('href'), '/angebot/');
    if (mobile) {
      assert.equal(await hero.getByRole('link').count(), 1);
      await controls.waitFor();
      await rail.scrollIntoViewIfNeeded();
      const counter = controls.locator('span');
      const at = n => counter.getByText(n + ' / ' + count, {exact: true}).waitFor();
      await at(1);
      assert.ok(await rail.evaluate(el => Math.abs(el.clientWidth - el.querySelector('a:not([inert])').offsetWidth) < 2));
      const back = controls.getByRole('button', {name: 'Vorherige Kategorie'});
      const next = controls.getByRole('button', {name: 'Nächste Kategorie'});
      await back.click(); await at(count);
      await next.click(); await at(1);
      await next.click(); await at(2);
      if (width === 390) {
        const cdp = await page.context().newCDPSession(page);
        const box = await rail.boundingBox();
        const y = box.y + box.height / 2;
        const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: x == null ? [] : [{x, y}]});
        await touch('touchStart', box.x + box.width * 0.85);
        for (const fraction of [0.7, 0.5, 0.3, 0.15]) await touch('touchMove', box.x + box.width * fraction);
        await touch('touchEnd'); await at(2 % count + 1);
        await page.emulateMedia({reducedMotion: 'no-preference'});
        await controls.getByRole('button', {name: 'Kategorien automatisch abspielen'}).click();
        await at(3 % count + 1);
        await controls.getByRole('button', {name: 'Kategorien pausieren'}).click();
        const stopped = await counter.textContent();
        await page.waitForTimeout(2700);
        assert.equal(await counter.textContent(), stopped);
      }
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const active = Number((await counter.textContent()).split('/')[0]) - 1;
      const target = await cards.nth(active).getAttribute('href');
      await cards.nth(active).click(); await page.waitForURL(url => url.pathname === target);
      await page.goBack();
      await hero.getByRole('link', {name: 'Angebot anfordern'}).click();
      await page.waitForURL(url => url.pathname === '/angebot/');
    } else {
      assert.ok(await controls.isHidden());
      assert.ok(await rail.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
    }
    assert.deepEqual(errors, []);
    console.log('PASS homepage at ' + width + 'px (' + count + ' categories)');
    await page.close();
  }
} finally { await browser.close(); }
