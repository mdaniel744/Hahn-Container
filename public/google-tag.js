// First-party consent manager, also used by the standalone POST confirmation.
(() => {
  if (window.hahnAdsInitialized) return;
  window.hahnAdsInitialized = true;
  const version = 'ads-2026-12-11';
  const key = 'hahn-ads-consent';
  const duration = 180 * 86400000;
  const production = location.hostname === 'hahncontainer.de';
  const privatePage = (path = location.pathname) => /^\/(?:mein-konto|vertrieb|bestaetigung)(?:\/|$)/.test(path);
  const denied = {ad_storage: 'denied', analytics_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'};
  window.dataLayer ||= [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', denied);

  let panel, opener, timeout, current, loaded = false, revision = 0;
  const googleKey = /^(?:_gcl(?:_|$)|_gac_|_ga(?:_|$)|_gid$|_gcl_ls$)/;
  function clearIdentifiers() {
    for (const item of document.cookie.split(';')) {
      const name = item.trim().split('=')[0];
      if (googleKey.test(name)) {
        const expired = name + '=; Max-Age=0; Path=/; SameSite=Lax';
        document.cookie = expired;
        document.cookie = expired + '; Domain=' + location.hostname;
      }
    }
    try {
      for (const store of [localStorage, sessionStorage]) {
        for (const name of Object.keys(store)) if (googleKey.test(name)) store.removeItem(name);
      }
    } catch { /* The browser can block web storage. */ }
  }
  function readChoice() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const record = JSON.parse(raw);
      if (record?.version === version && ['granted','denied'].includes(record.choice) &&
          Number.isFinite(record.time) && record.time <= Date.now() &&
          Date.now() < record.time + duration && (record.choice === 'denied' ||
          typeof record.id === 'string' && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(record.id))) return record;
    } catch { /* An old unversioned choice cannot authorize measurement. */ }
    try { localStorage.removeItem(key); } catch {}
    clearIdentifiers();
    return null;
  }
  function enableAds() {
    if (loaded || !production || privatePage()) return;
    loaded = true;
    gtag('consent', 'update', {...denied, ad_storage: 'granted'});
    gtag('set', 'ads_data_redaction', true);
    gtag('set', 'allow_ad_personalization_signals', false);
    gtag('js', new Date());
    // A private receipt or reset URL must never be sent as the previous page.
    const referrer = document.referrer ? new URL(document.referrer).origin : '';
    gtag('config', 'AW-16455826929', {allow_google_signals: false, page_referrer: referrer});
    const confirmation = document.getElementById('hahn-confirmation');
    if (confirmation) window.dataLayer.push(JSON.parse(confirmation.textContent));
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=AW-16455826929';
    document.head.append(script);
  }
  function stopAds() {
    clearIdentifiers();
    if (!loaded) return;
    // Stop further external beacons before discarding the loaded third-party runtime.
    const guard = document.createElement('meta');
    guard.httpEquiv = 'Content-Security-Policy';
    guard.content = "connect-src 'self'; img-src 'self' data:; frame-src 'none'; script-src 'self' 'unsafe-inline'";
    document.head.append(guard);
    gtag('consent', 'update', denied);
    // A reload of the thank-you document would replay a customer POST.
    const receipt = document.querySelector('a.receipt');
    if (receipt && location.pathname === '/vielen-dank-fur-ihre-anfrage/') location.replace(receipt.href);
    else location.reload();
  }
  function closePanel() {
    panel?.remove();
    panel = null;
    if (opener?.isConnected) opener.focus();
  }
  function remember(record) {
    localStorage.setItem(key, JSON.stringify(record));
    current = record;
  }
  function receipt(action, fields) {
    return fetch('/api/einwilligung/', {method:'POST', credentials:'same-origin', keepalive:true,
      headers:{'Content-Type':'application/json'}, body:JSON.stringify({action, ...fields})});
  }
  async function choose(choice) {
    const attempt = ++revision;
    if (choice === 'denied') {
      const previous = current;
      current = {version, choice, time: Date.now()};
      try { remember(current); } catch { /* Still honor refusal in this document. */ }
      if (previous?.id) receipt('withdraw', {id:previous.id}).catch(() => {});
      closePanel();
      if (previous?.choice === 'granted' || loaded) stopAds();
      scheduleExpiry();
      return;
    }
    if (current?.choice === 'granted') { closePanel(); return; }
    panel.querySelector('[data-choice="granted"]').disabled = true;
    try {
      const response = await receipt('grant', {version});
      if (!response.ok) throw Error();
      const record = await response.json();
      if (record.version !== version || !record.id || !Number.isFinite(record.time)) throw Error();
      if (attempt !== revision) { receipt('withdraw', {id:record.id}).catch(() => {}); return; }
      try { remember({...record, time: Math.min(Date.now(), record.time), choice}); }
      catch (error) { receipt('withdraw', {id:record.id}).catch(() => {}); throw error; }
      closePanel();
      scheduleExpiry();
      enableAds();
    } catch {
      if (attempt !== revision || !panel) return;
      panel.querySelector('[role="status"]').textContent = 'Die Auswahl konnte nicht gespeichert werden. Die Anzeigenmessung bleibt aus.';
      panel.querySelector('[data-choice="granted"]').disabled = false;
    }
  }
  function showSettings(trigger) {
    if (!panel) {
      opener = trigger;
      panel = document.createElement('section');
      panel.className = 'ads-choice';
      panel.setAttribute('aria-labelledby', 'hahn-consent-title');
      panel.innerHTML = '<strong id="hahn-consent-title">Datenschutz bei Hahn Container</strong><p>Der Shop funktioniert mit technisch notwendigen Speicherungen. Dürfen wir zusätzlich mit Google Ireland Limited messen, welche Anzeigen zu Anfragen und Bestellungen führen? Dazu verwendet Google Kennungen und erhält unter anderem die besuchte Seite, Ihre IP-Adresse und Abschlussdaten. Eine Verarbeitung in den USA ist möglich.</p><p>Ihre Wahl gilt 180 Tage. Sie können sie jederzeit über „Datenschutzeinstellungen“ ändern. <a href="/datenschutzrichtlinie/#anzeigenmessung">Datenschutzerklärung und Cookie-Details</a></p><p class="choice-state"></p><div><button type="button" data-choice="denied"></button><button type="button" data-choice="granted">Messung erlauben</button></div><p role="status"></p>';
      panel.addEventListener('click', event => {
        const value = event.target.closest('[data-choice]')?.dataset.choice;
        if (value) choose(value);
      });
      document.body.append(panel);
    }
    const active = current?.choice === 'granted';
    panel.querySelector('.choice-state').textContent = 'Anzeigenmessung ist ' + (active ? 'eingeschaltet.' : 'ausgeschaltet.');
    panel.querySelector('[data-choice="denied"]').textContent = active ? 'Einwilligung widerrufen' : 'Messung ablehnen';
    if (trigger) panel.querySelector('button').focus();
  }
  function scheduleExpiry() {
    clearTimeout(timeout);
    if (current) timeout = setTimeout(refresh, Math.min(2147483647, Math.max(1, current.time + duration - Date.now())));
  }
  function refresh() {
    const previous = current;
    current = readChoice();
    scheduleExpiry();
    if (current?.choice === 'granted') enableAds();
    else if (loaded || previous?.choice === 'granted') stopAds();
    if (current && panel) closePanel();
    if (!current && !privatePage()) showSettings();
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-hahn-privacy]');
    if (button) showSettings(button);
  });
  // Next's client navigation retains scripts. Cross the private/public boundary
  // as a full document navigation so an earlier Google runtime cannot follow.
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;
    const destination = new URL(link.href);
    if (destination.origin !== location.origin || privatePage(destination.pathname) === privatePage()) return;
    event.preventDefault();
    location.assign(destination.href);
  }, true);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) { revision++; refresh(); }
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !panel) refresh(); });
  refresh();
})();
