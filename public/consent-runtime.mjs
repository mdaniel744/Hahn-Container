// Used by the React layout and by the separate, one-time POST confirmation document.
const privatePath = path => /^\/(?:bestaetigung|mein-konto|vertrieb)(?:\/|$)/.test(path);
const categories = ['statistics', 'marketing'];
let previous;
let restarting = false;

function currentChoice() {
  const cmp = window.Cookiebot;
  const explicit = cmp?.hasResponse === true && !!cmp.consent && cmp.consent.method !== 'implied';
  return {
    statistics: explicit && cmp.consent.statistics === true,
    marketing: explicit && cmp.consent.marketing === true,
  };
}

function clearCookies(statistics, marketing) {
  const matches = name => (statistics && /^(?:_ga(?:_|$)|_gid$|_gat)/.test(name)) ||
    (marketing && /^(?:_gcl(?:_|$)|_gac_|_fbp$|_fbc$)/.test(name));
  for (const entry of document.cookie.split(';')) {
    const name = entry.trim().split('=')[0];
    if (matches(name)) {
      const expired = name + '=; Max-Age=0; Path=/';
      document.cookie = expired;
      document.cookie = expired + '; Domain=' + location.hostname;
    }
  }
  try {
    for (const store of [localStorage, sessionStorage]) {
      for (const name of Object.keys(store)) if (matches(name)) store.removeItem(name);
    }
  } catch { /* Storage may be unavailable in a private browser. */ }
}

function resetDocument() {
  const receipt = document.querySelector('a.receipt');
  if (receipt && location.pathname === '/vielen-dank-fur-ihre-anfrage/') location.replace(receipt.href);
  else location.reload();
}

export function watchConsent(cbid, onChoice) {
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('hahn-consent') : null;
  function synchronize(event, otherTab) {
    if (restarting) return;
    const choice = otherTab || (!cbid || event?.type === 'CookiebotOnDecline' ? {statistics:false, marketing:false} : currentChoice());
    const revokedStats = previous?.statistics && !choice.statistics;
    const revokedMarketing = previous?.marketing && !choice.marketing;
    const changed = !previous || categories.some(k => previous[k] !== choice[k]);
    const loaded = !!document.getElementById('hahn-gtm');
    if (revokedStats || revokedMarketing) {
      clearCookies(revokedStats, revokedMarketing);
      if (!otherTab) channel?.postMessage({revokedStats, revokedMarketing});
      if (loaded) {
        // Stop already-running pixels, including beacons during document unload.
        const guard = document.createElement('meta');
        guard.httpEquiv = 'Content-Security-Policy';
        guard.content = "connect-src 'self'; img-src 'self' data:; frame-src 'none'; script-src 'self' 'unsafe-inline'";
        document.head.append(guard);
        restarting = true;
      }
    }
    previous = choice;
    if (changed) {
      const ads = choice.marketing ? 'granted' : 'denied';
      window.gtag('consent', 'update', {ad_storage:ads, ad_user_data:ads, ad_personalization:ads,
        analytics_storage:choice.statistics ? 'granted' : 'denied'});
    }
    onChoice(choice);
    if (restarting) resetDocument();
  }
  function restrictOtherTab({data}) {
    if ((data?.revokedStats && previous?.statistics) || (data?.revokedMarketing && previous?.marketing)) {
      // Re-read Cookiebot's persisted choice on a fresh document. Never grant via broadcast.
      synchronize(null, {statistics:previous.statistics && !data.revokedStats, marketing:previous.marketing && !data.revokedMarketing});
      if (!restarting) resetDocument();
    }
  }
  // A private account or receipt must never inherit a public page's tag through SPA navigation.
  function navigate(event) {
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || link.target && link.target !== '_self' || link.hasAttribute('download')) return;
    const url = new URL(link.href);
    if (url.origin === location.origin && privatePath(url.pathname) !== privatePath(location.pathname)) {
      event.preventDefault();
      location.assign(url.href);
    }
  }
  const events = ['CookiebotOnConsentReady', 'CookiebotOnAccept', 'CookiebotOnDecline'];
  events.forEach(name => window.addEventListener(name, synchronize));
  const restored = event => { if (event.persisted) resetDocument(); };
  window.addEventListener('pageshow', restored);
  document.addEventListener('click', navigate, true);
  channel?.addEventListener('message', restrictOtherTab);
  // Never turn a grant from the previous, advertising-only banner into a Cookiebot grant.
  try {
    if (localStorage.getItem('hahn-ads-consent') !== null) {
      localStorage.removeItem('hahn-ads-consent');
      if (!window.Cookiebot?.hasResponse) clearCookies(false, true);
    }
  } catch {}
  synchronize();
  if (cbid && !document.getElementById('Cookiebot')) {
    const script = document.createElement('script');
    script.id = 'Cookiebot';
    script.async = true;
    script.src = 'https://consent.cookiebot.com/uc.js';
    script.dataset.cbid = cbid;
    script.dataset.culture = 'DE';
    script.dataset.consentmode = 'disabled'; // The storefront owns the v2 consent updates.
    document.head.append(script);
  }
  return () => {
    events.forEach(name => window.removeEventListener(name, synchronize));
    window.removeEventListener('pageshow', restored);
    document.removeEventListener('click', navigate, true);
    channel?.close();
  };
}

let activated = {statistics:false, marketing:false};
// The Ads account also has a Google tag linked to another shop. Route only
// this page view to Ads through Hahn's GTM, never initialize the shared tag.
function sendAdsPageView(gtm, confirmation) {
  if (gtm !== 'GTM-K5RJ8NVC' || location.origin !== 'https://hahncontainer.de') return;
  const thanks = '/vielen-dank-fur-ihre-anfrage/';
  if (location.pathname.startsWith(thanks) && (location.pathname !== thanks || !confirmation)) return;
  window.gtag('event', 'page_view', {
    send_to:'AW-16455826929',
    allow_enhanced_conversions:false,
    allow_google_signals:false,
    allow_ad_personalization_signals:false,
  });
}

function restrictToStatistics() {
  if (document.getElementById('hahn-statistics-policy')) return;
  // A linked GA4 property can attempt advertising beacons even when ad_storage is denied.
  // Keep first-party forms, product photos, the CMP and the separately approved map usable.
  const policy = document.createElement('meta');
  policy.id = 'hahn-statistics-policy';
  policy.httpEquiv = 'Content-Security-Policy';
  const cmp = 'https://*.cookiebot.com https://*.cookiebot.eu';
  const analytics = 'https://*.google-analytics.com https://*.analytics.google.com';
  policy.content = [
    `connect-src 'self' ${cmp} ${analytics}`,
    `img-src 'self' data: blob: https://wizrktgdocaemfkzlkxp.supabase.co ${cmp} ${analytics}`,
    `frame-src 'self' ${cmp} https://maps.google.com/maps https://www.google.com/maps/`,
  ].join('; ');
  document.head.append(policy);
}

export function applyConsent(gtm, choice) {
  if (restarting || !gtm || privatePath(location.pathname)) return;
  const now = currentChoice();
  if (!(choice.statistics || choice.marketing) || categories.some(k => choice[k] !== now[k])) return;
  if (choice.statistics && !choice.marketing) restrictToStatistics();
  if (!document.getElementById('hahn-gtm')) {
    window.dataLayer.push({'gtm.start':Date.now(), event:'gtm.js'});
    const script = document.createElement('script');
    script.id = 'hahn-gtm';
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(gtm);
    document.head.append(script);
  }
  for (const category of categories) {
    if (choice[category] && !activated[category]) window.dataLayer.push({event:'hahn_' + category + '_granted'});
  }
  const confirmation = document.getElementById('hahn-confirmation');
  if (choice.marketing && !activated.marketing) sendAdsPageView(gtm, confirmation);
  activated = choice;
  if (confirmation) {
    window.dataLayer.push(JSON.parse(confirmation.textContent));
    confirmation.remove();
  }
}

export function renewConsent() {
  if (!window.Cookiebot?.renew) return false;
  window.Cookiebot.renew();
  return true;
}
