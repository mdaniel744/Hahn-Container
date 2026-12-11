import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import test from 'node:test';

function releasePolicy(site, flag) {
  const script = `
    import config from './next.config.mjs';
    Object.assign(process.env, config.env);
    const {default: robots} = await import('./app/robots.js');
    console.log(JSON.stringify({robots: robots(), headers: await config.headers()}));
  `;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: new URL('../', import.meta.url),
    env: {...process.env, SITE_URL: site, SITE_INDEXING: flag},
    encoding: 'utf8',
  }));
}

test('the public release permits product and image crawling and keeps customer and staff routes noindex', () => {
  const {robots, headers} = releasePolicy('https://hahncontainer.de', 'true');
  assert.deepEqual(robots.rules, [
    {userAgent: ['Googlebot', 'Googlebot-Image'], allow: '/'},
    {userAgent: '*', allow: '/'},
  ]);
  assert.equal(robots.sitemap, 'https://hahncontainer.de/sitemap.xml');
  const excluded = headers.filter(rule => rule.headers.some(h => h.key === 'X-Robots-Tag'));
  assert.deepEqual(excluded.map(rule => rule.source).sort(), [
    '/api/:path*', '/bestaetigung/:path*', '/kasse/:path*', '/mein-konto/:path*',
    '/vertrieb/:path*', '/warenkorb/:path*', '/wunschliste/:path*',
  ]);
});

test('previews and builds without the production opt-in block indexing', () => {
  for (const [site, flag] of [['http://localhost:4391', 'true'], ['https://hahncontainer.de', 'false']]) {
    const {robots, headers} = releasePolicy(site, flag);
    assert.deepEqual(robots.rules, {userAgent: '*', disallow: '/'});
    assert.ok(headers.find(rule => rule.source === '/:path*').headers
      .some(h => h.key === 'X-Robots-Tag' && h.value.includes('noindex')));
  }
});
