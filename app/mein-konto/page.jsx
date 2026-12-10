import {cookies} from 'next/headers';
import Link from 'next/link';
import TitleBand from '../../components/TitleBand';
import {currentCustomer} from '../../lib/accounts.mjs';
import {db} from '../../lib/db.mjs';
export const dynamic='force-dynamic';
export const metadata={title:'Mein Konto',alternates:{canonical:'/mein-konto/'}};
export default async function Page({searchParams}){
  const q=await searchParams,email=currentCustomer((await cookies()).get('hahn_customer')?.value);
  const orders=email?db().prepare("SELECT ref,token FROM submissions WHERE kind='order' AND lower(json_extract(payload,'$.customer.email'))=? ORDER BY created DESC").all(email):[];
  return <><TitleBand title="Mein Konto" href="/mein-konto/"/><section className="wp-wrap wp-resource"><div className="wp-account">
    {email?<><h2>Mein Kundenkonto</h2><p>Angemeldet als {email}.</p><h3>Bestellungen</h3>{orders.length?<ul>{orders.map(o=><li key={o.ref}><Link href={'/bestaetigung/'+o.token+'/'}>{o.ref}</Link></li>)}</ul>:<p>Sie haben noch keine Bestellungen aufgegeben.</p>}<form action="/api/kundenkonto/" method="post"><input type="hidden" name="action" value="logout"/><button className="wp-button">Abmelden</button></form></>:<>
    <h2>Anmelden</h2>{q.fehler&&<p role="alert">Benutzername oder Passwort ist ungültig.</p>}{q.geandert&&<p role="status">Ihr Passwort wurde geändert.</p>}
    <form className="form" action="/api/kundenkonto/" method="post"><input type="hidden" name="action" value="login"/><label>Benutzername oder E-Mail-Adresse *<input name="login" required autoComplete="username"/></label><label>Passwort *<input required name="password" type="password" autoComplete="current-password" maxLength={256}/></label><label><input type="checkbox" name="remember" value="yes"/> Angemeldet bleiben</label><button className="wp-button">Anmelden</button></form><p><Link href="/mein-konto/lost-password/">Passwort vergessen?</Link></p></>}
    <Link href="/kasse/">Als Gast zur Kasse</Link></div></section></>;
}
