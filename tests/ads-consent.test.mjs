import test from 'node:test';
import assert from 'node:assert/strict';
import {confirmationPath} from '../lib/confirmation-path.mjs';

// Simulate only the browser surface the shared consent module uses. No tags
// are downloaded and no measurements leave this test.
async function visit({origin = 'https://hahncontainer.de', path = confirmationPath, gtm = 'GTM-K5RJ8NVC',
  statistics = false, marketing = false, explicit = true, confirmed = false} = {}) {
  const {applyConsent} = await import('../public/consent-runtime.mjs?case=' + crypto.randomUUID());
  const commands = [], nodes = new Map(), dataLayer = [];
  globalThis.location = {origin, pathname:path};
  globalThis.window = {
    dataLayer, gtag:(...args) => commands.push(args),
    Cookiebot:{hasResponse:explicit, consent:{statistics, marketing, method:'explicit'}},
  };
  globalThis.document = {
    createElement:() => ({dataset:{}}),
    getElementById:id => nodes.get(id),
    head:{append:el => nodes.set(el.id, el)},
  };
  if (confirmed) nodes.set('hahn-confirmation', {
    textContent:JSON.stringify({event:'generate_lead',lead_source:'contact',event_id:'test'}),
    remove:() => nodes.delete('hahn-confirmation'),
  });
  try {
    for (let i = 0; i < 2; i++) applyConsent(gtm, {statistics, marketing});
    return {commands, dataLayer};
  } finally {
    delete globalThis.location;
    delete globalThis.window;
    delete globalThis.document;
  }
}

test('Hahn Ads gets one routed page view on a marketing opt-in, with or without statistics', async () => {
  for (const statistics of [false, true]) {
    for (const path of ['/kontakt/',confirmationPath]) {
      const {commands, dataLayer} = await visit({statistics, marketing:true, path, confirmed:path===confirmationPath});
      assert.deepEqual(commands, [['event','page_view',{
        send_to:'AW-16455826929',allow_enhanced_conversions:false,
        allow_google_signals:false,allow_ad_personalization_signals:false,
      }]]);
      assert.equal(dataLayer.filter(x=>x.event==='generate_lead').length, Number(path===confirmationPath));
    }
  }
});

test('no Ads page view without a current marketing choice, a verified confirmation or the right site', async () => {
  for (const override of [{marketing:false},{statistics:true,marketing:false},{explicit:false},
    {confirmed:false},{gtm:'GTM-OTHER'},{origin:'https://example.test'},
    {path:'/bestaetigung/private/'},{path:'/mein-konto/'},{path:'/vertrieb/'},{path:confirmationPath+'extra/'}]) {
    const {commands} = await visit({marketing:true,confirmed:true,...override});
    assert.deepEqual(commands, []);
  }
});
