import {claimConfirmation} from '../../lib/confirmation.mjs';
import {confirmationPath} from '../../lib/confirmation-path.mjs';
import {siteUrl} from '../../lib/site.mjs';
import {cookiebotId, gtmId, defaultConsent} from '../../lib/consent-config.mjs';

export const dynamic = 'force-dynamic';

const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
};
const copy = {
  quote: ['Vielen Dank für Ihre Angebotsanfrage.', 'Unser Vertrieb hat Ihre Anfrage erhalten und meldet sich mit Ihrem Angebot.', 'Anfrage ansehen'],
  contact: ['Vielen Dank für Ihre Nachricht.', 'Ihre Nachricht ist bei Hahn Container eingegangen. Unser Team meldet sich bei Ihnen.', 'Bestätigung ansehen'],
  order: ['Vielen Dank für Ihre Bestellung.', 'Ihre Bestellung ist bei uns eingegangen. Ihre Bestellübersicht enthält die Lieferadresse, den Gesamtbetrag und die Hinweise zur Zahlung.', 'Bestellübersicht ansehen'],
};

function redirectTo(location) {
  return new Response(null, {status: 303, headers: {...headers, Location: location}});
}

// A refresh can reopen the private receipt, never the measured confirmation.
// The original POST still works when the customer blocks all cookie storage.
export function GET(request) {
  const token = request?.headers.get('cookie')?.match(/(?:^|;\s*)hahn_receipt=([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})(?:;|$)/i)?.[1];
  if (!token || request.headers.get('sec-fetch-site') === 'cross-site') return redirectTo('/');
  return redirectTo('/bestaetigung/' + token + '/');
}
export function HEAD() { return redirectTo('/'); }

export async function POST(request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  // Behind the reverse proxy the internal request URL can have a different host.
  if (fetchSite ? fetchSite !== 'same-origin' : origin !== new URL(request.url).origin && origin !== siteUrl) return redirectTo('/');
  if (!request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')) return redirectTo('/');
  const form = await request.formData();
  const confirmation = claimConfirmation(form.get('reference'), form.get('requestKey'));
  if (!confirmation) return redirectTo('/');
  if (!confirmation.event) return redirectTo(confirmation.receiptPath);

  const [heading, message, receiptLabel] = copy[confirmation.kind];
  const secure = siteUrl.startsWith('https:') ? '; Secure' : '';
  const cookie = 'hahn_receipt=' + confirmation.receiptPath.split('/')[2] +
    '; Path=' + confirmationPath + '; Max-Age=900; HttpOnly; SameSite=Strict' + secure;
  // All interpolated values are server-generated references, paths, constants or numbers.
  const event = JSON.stringify(confirmation.event).replaceAll('<', '\\u003c');
  return new Response(`<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<script>history.replaceState(null, '', ${JSON.stringify(confirmationPath)});</script>
<script id="hahn-consent-default">${defaultConsent}</script>
<script type="module" id="hahn-cmp" data-cbid="${cookiebotId}" data-gtm="${gtmId}" src="/confirmation-consent.mjs"></script><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${heading} | Hahn Container</title>
<link rel="icon" href="/media/brand.png"><link rel="stylesheet" href="/confirmation.css"><link rel="stylesheet" href="/cookiebot-mobile.css">
<script type="application/json" id="hahn-confirmation">${event}</script>
<script>
window.addEventListener('pageshow', function (page) {
  if (page.persisted) location.replace(${JSON.stringify(confirmation.receiptPath)});
});
</script>
</head><body>
<header><a href="/" aria-label="Hahn Container – Startseite"><img src="/media/wordmark.webp" width="145" height="55" alt="Hahn Container"></a><a href="/kontakt/">Kontakt</a></header>
<main><div class="status"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>Erfolgreich übermittelt</div>
<h1>${heading}</h1><p>${message}</p><p class="reference">Ihre Referenz <strong>${confirmation.reference}</strong></p>
<nav aria-label="Nächste Schritte"><a class="receipt" href="${confirmation.receiptPath}">${receiptLabel}</a><a href="/geschaft/">Weiter zum Sortiment</a></nav></main>
<footer><a href="/datenschutzrichtlinie/">Datenschutzerklärung</a> · <button class="privacy-settings" type="button" data-cookie-settings>Cookie-Einstellungen</button><span role="status" id="cmp-status"></span></footer>
</body></html>`, {headers: {...headers, 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': cookie}});
}
