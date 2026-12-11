import {claimConfirmation} from '../../lib/confirmation.mjs';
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

// Visiting a bookmark, crawling the URL or prefetching it never renders a conversion.
export function GET() { return redirectTo('/'); }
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
  // All interpolated values are server-generated references, paths, constants or numbers.
  const event = JSON.stringify(confirmation.event).replaceAll('<', '\\u003c');
  return new Response(`<!doctype html>
<html lang="de"><head><meta charset="utf-8"><script id="hahn-consent-default">${defaultConsent}</script>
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
<header><a href="/" aria-label="Hahn Container – Startseite"><img src="/media/wordmark.webp" width="145" height="55" alt="Hahn Container"></a></header>
<main><h1>${heading}</h1><p>${message}</p><p>Ihre Referenz <strong>${confirmation.reference}</strong></p>
<nav aria-label="Nächste Schritte"><a class="receipt" href="${confirmation.receiptPath}">${receiptLabel}</a><a href="/geschaft/">Weiter zum Sortiment</a></nav></main>
<footer><a href="/datenschutzrichtlinie/">Datenschutzerklärung</a> · <button class="privacy-settings" type="button" data-cookie-settings>Cookie-Einstellungen</button><span role="status" id="cmp-status"></span></footer>
</body></html>`, {headers: {...headers, 'Content-Type': 'text/html; charset=utf-8'}});
}
