'use client';

import {useEffect, useState} from 'react';
import {contact} from '../lib/shared.mjs';

export default function DepotMap({address = contact.address}: {address?: string}) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const close = () => setVisible(false);
    window.addEventListener('CookiebotOnDecline', close);
    return () => window.removeEventListener('CookiebotOnDecline', close);
  }, []);
  return <section className="depot-map" aria-label="Standortkarte">
    <h2>Unser Standort in Goslar</h2><p>{address}, Deutschland</p>
    {visible ? <>
      <iframe title="Standort von Hahn Container in Google Maps" referrerPolicy="no-referrer"
        src={'https://maps.google.com/maps?output=embed&q=' + encodeURIComponent(address + ', Deutschland')}/>
      <button type="button" className="privacy-settings" onClick={() => setVisible(false)}>Karte schließen</button>
    </> : <>
      <p>Mit dem Laden der Karte willigen Sie ein, dass Google Maps Ihre IP-Adresse und Gerätedaten erhält und Cookies verwenden kann. Daten können in den USA verarbeitet werden. Die Freigabe gilt nur für diese Karte. <a href="/datenschutzrichtlinie/#standortkarte">Datenschutz zur Karte</a></p>
      <button className="wp-button" type="button" onClick={() => setVisible(true)}>Google Maps laden</button>
    </>}
  </section>;
}
