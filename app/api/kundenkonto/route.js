import { cookies } from 'next/headers';
import { signIn, signOut, requestReset, finishReset } from '../../../lib/accounts.mjs';

const redirect = path => new Response(null, { status: 303, headers: { Location: path } });

export async function POST(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('host');
  if (origin !== new URL(request.url).protocol + '//' + host) {
    return new Response('Ungültige Herkunft.', { status: 403 });
  }
  const data = await request.formData();
  const action = data.get('action');
  const jar = await cookies();
  const login = String(data.get('login') || '').trim().toLowerCase().slice(0, 200);
  const password = String(data.get('password') || '');
  if (password.length > 256) return new Response('Passwort zu lang.', { status: 400 });

  if (action === 'logout') {
    signOut(jar.get('hahn_customer')?.value);
    jar.delete('hahn_customer');
    return redirect('/mein-konto/');
  }
  if (action === 'reset') {
    requestReset(login);
    return redirect('/mein-konto/lost-password/?gesendet=1');
  }
  if (action === 'change') {
    const key = String(data.get('key') || '');
    if (password.length < 12 || !finishReset(key, password)) {
      return redirect('/mein-konto/lost-password/?fehler=1');
    }
    return redirect('/mein-konto/?geandert=1');
  }
  if (action !== 'login') return new Response('Unbekannte Aktion.', { status: 400 });
  const remember = data.get('remember') === 'yes';
  const result = signIn(login, password, remember);
  if (!result) return redirect('/mein-konto/?fehler=1');

  jar.set('hahn_customer', result.token, {
    path: '/', httpOnly: true, sameSite: 'strict', secure: origin.startsWith('https:'),
    ...(remember ? { maxAge: result.seconds } : {})
  });
  return redirect('/mein-konto/');
}
