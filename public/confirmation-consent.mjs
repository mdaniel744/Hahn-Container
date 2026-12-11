import {watchConsent, applyConsent, renewConsent} from './consent-runtime.mjs';
const config = document.getElementById('hahn-cmp');
watchConsent(config.dataset.cbid, choice => applyConsent(config.dataset.gtm, choice));
document.querySelector('[data-cookie-settings]').addEventListener('click', () => {
  if (!renewConsent()) document.getElementById('cmp-status').textContent =
    'Die Cookie-Einstellungen sind derzeit nicht verfügbar. Optionale Messdienste bleiben ausgeschaltet.';
});
