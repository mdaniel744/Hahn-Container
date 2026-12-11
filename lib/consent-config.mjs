// This public configuration is compiled into the client and the POST confirmation.
const cbid = process.env.NEXT_PUBLIC_COOKIEBOT_ID?.trim() || '';
const gtm = process.env.NEXT_PUBLIC_GTM_ID?.trim() || '';
export const cookiebotId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(cbid) ? cbid : '';
export const gtmId = /^GTM-[A-Z0-9]+$/.test(gtm) ? gtm : '';
export const defaultConsent = `window.dataLayer=window.dataLayer||[];
window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
window.gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`;
