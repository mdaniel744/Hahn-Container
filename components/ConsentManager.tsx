'use client';

import {useEffect, useState} from 'react';
import {applyConsent, renewConsent, watchConsent} from '../public/consent-runtime.mjs';
import {cookiebotId, gtmId} from '../lib/consent-config.mjs';

type Consent = { statistics: boolean; marketing: boolean };

export default function ConsentManager() {
  const [choice, setChoice] = useState<Consent>({statistics:false, marketing:false});
  useEffect(() => watchConsent(cookiebotId, setChoice), []);
  useEffect(() => { applyConsent(gtmId, choice); }, [choice]);
  return null;
}

export function CookieSettings({className = 'privacy-settings'}: {className?: string}) {
  const [unavailable, setUnavailable] = useState(false);
  return <>
    <button type="button" className={className} onClick={() => setUnavailable(!renewConsent())}>Cookie-Einstellungen</button>
    {unavailable && <span role="status"> Die Einstellungen sind derzeit nicht verfügbar. Optionale Messdienste bleiben ausgeschaltet.</span>}
  </>;
}
