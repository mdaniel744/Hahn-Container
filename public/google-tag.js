// Google Ads measurement for Hahn Container. The external tag loads after consent.
(() => {
  const tagId = 'AW-16455826929';
  const preference = 'hahn-ads-consent';
  const privatePath = /^\/(?:bestaetigung|mein-konto|vertrieb)(?:\/|$)/;
  const production = location.hostname === 'hahncontainer.de';
  if (window.hahnAdsInitialized) return;
  window.hahnAdsInitialized = true;

  const layer = window.dataLayer = window.dataLayer || [];
  function gtag() { layer.push(arguments); }
  window.gtag = gtag;
  const denied = {ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'};
  gtag('consent', 'default', denied);
  let loaded = false;
  function enable() {
    if (!production || privatePath.test(location.pathname)) return;
    gtag('consent', 'update', {...denied, ad_storage: 'granted', ad_user_data: 'granted'});
    if (loaded) return;
    loaded = true;
    gtag('js', new Date());
    gtag('config', tagId, {allow_ad_personalization_signals: false});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + tagId;
    document.head.append(script);
  }

  let panel;
  function showSettings() {
    if (panel?.isConnected) { panel.querySelector('button').focus(); return; }
    panel = document.createElement('section');
    panel.className = 'ads-choice';
    panel.setAttribute('aria-label', 'Datenschutzeinstellungen');
    panel.innerHTML = '<strong>Erfolgsmessung mit Google Ads</strong><p>Mit Ihrer Einwilligung verwendet Google Ads Cookies, um zu messen, ob Anzeigen zu Anfragen oder Bestellungen führen. Sie können Ihre Wahl jederzeit ändern. <a href="/datenschutzrichtlinie/">Datenschutz</a></p><div><button type="button" data-choice="denied">Ablehnen</button><button type="button" data-choice="granted">Zustimmen</button></div>';
    panel.addEventListener('click', event => {
      const choice = event.target.closest('button')?.dataset.choice;
      if (!choice) return;
      try { localStorage.setItem(preference, choice); } catch {}
      if (choice === 'granted') enable();
      else if (loaded) gtag('consent', 'update', denied);
      panel.remove();
    });
    document.body.append(panel);
  }

  document.addEventListener('click', event => {
    if (event.target.closest('[data-hahn-privacy]')) showSettings();
  });
  let choice;
  try { choice = localStorage.getItem(preference); } catch {}
  if (choice === 'granted') enable();
  else if (!choice && production && !privatePath.test(location.pathname)) showSettings();
})();
