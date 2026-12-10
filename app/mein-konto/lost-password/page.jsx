import Link from 'next/link';
import TitleBand from '../../../components/TitleBand';
export const metadata={title:'Passwort zurücksetzen',alternates:{canonical:'/mein-konto/lost-password/'}};
export default async function Page({searchParams}){
  const q=await searchParams;
  return <><TitleBand title="Passwort zurücksetzen" href="/mein-konto/lost-password/"/><section className="wp-wrap wp-resource"><div className="wp-account">{q.gesendet?<p role="status">Wenn ein Kundenkonto zu diesen Angaben existiert, erhalten Sie einen Link zum Zurücksetzen.</p>:<><h2>Passwort vergessen?</h2>{q.fehler&&<p role="alert">Der Link ist abgelaufen oder ungültig. Fordern Sie einen neuen Link an.</p>}<form className="form" action="/api/kundenkonto/" method="post"><input type="hidden" name="action" value={q.key?'change':'reset'}/>{q.key?<><input type="hidden" name="key" value={q.key}/><label>Neues Passwort (mindestens 12 Zeichen)<input type="password" name="password" required minLength={12} maxLength={256} autoComplete="new-password"/></label></>:<label>Benutzername oder E-Mail-Adresse<input name="login" autoComplete="username" required/></label>}<button className="wp-button">{q.key?'Passwort speichern':'Passwort zurücksetzen'}</button></form></>}<p><Link href="/mein-konto/">Zur Anmeldung</Link></p></div></section></>;
}
