import Link from 'next/link';
import {MapPin, Phone, Mail} from 'lucide-react';
import {contact} from '../lib/shared.mjs';
import {CookieSettings} from './ConsentManager';
const quick=[['FAQs','faqs'],['Impressum','impressum'],['Über uns','uber-uns'],['Kontaktieren Sie uns','kontakt'],['Der Blog','der-blog']];
const guides=[['Containermaße vergleichen','container-masse'],['Bürocontainer','burocontainer'],['See- und Lagercontainer','see-und-lagercontainer'],['Modifizierte Container','modifizierte-container'],['Reparaturen und Wartung','reparaturen-und-wartung'],['Alle Informationen','informationen']];
const policies=[['Bedingungen für die Nutzung','bedingungen-fur-die-nutzung'],['Datenschutzrichtlinie','datenschutzrichtlinie'],['Richtlinien für Rückerstattungen und Rücksendungen','richtlinien-fur-ruckerstattungen-und-rucksendungen'],['Allgemeine Geschäftsbedingungen','allgemeine-geschaftsbedingungen'],['Garantiebedingungen','garantiebedingungen'],['Geistiges Eigentum und Urheberrechte','geistiges-eigentum-und-urheberrechte'],['Sicherheitspolitik','sicherheitspolitik'],['Mehrwertsteuer und Abgaben','mehrwertsteuer-und-abgaben'],['Versandbedingungen','versandbedingungen'],['Zahlungsbedingungen','zahlungsbedingungen']];
export default function StoreFooter() {
  return <footer className="wp-footer"><div className="wp-wrap wp-footer-grid"><div><Link href="/"><img className="wp-footer-logo" width="144" height="55" src="/media/footer-mark.webp" loading="lazy" decoding="async" alt="Hahn Container"/></Link><h2>Hahn Container</h2><p><MapPin/><span>Kontaktadresse<br/>{contact.address}<br/>Keine Abholung vor Ort</span></p><p><Phone/><a href="tel:+4915215260636">{contact.phone}</a></p><p><Mail/><a href={'mailto:'+contact.email}>{contact.email}</a></p><p>Amtsgericht Braunschweig<br/>Handelsregisternummer HRB206214<br/>USt-IdNr. DE 302416471</p></div>
    {[[quick,'Schnelle Links'],[guides,'Container & Service'],[policies,'Unternehmensrichtlinien']].map(([links,title])=><div key={title}><h3>{title}</h3><ul>{links.map(([label,s])=><li key={s}><Link href={'/'+s+'/'}>{label}</Link></li>)}</ul></div>)}</div>
    <div className="wp-copyright"><div className="wp-wrap"><span>© 2026 NWO Hahn Container GmbH | Alle Rechte vorbehalten</span><CookieSettings/><Link href="/zahlungsbedingungen/">SEPA-Überweisung · B2B-Rechnung nach Freigabe</Link></div></div></footer>;
}
