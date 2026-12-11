'use client';
import {useRef, useState} from 'react';
import {showConfirmation} from '../lib/confirmation-path.mjs';

export default function ContactForm({title = 'Nachricht an den Vertrieb'}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const key = useRef(null);
  const sending = useRef(false);

  async function send(event) {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError('');
    try {
      const payload = Object.fromEntries(new FormData(event.currentTarget));
      key.current ??= crypto.randomUUID();
      const response = await fetch('/api/kontakt/', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...payload, key: key.current}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      showConfirmation(result.ref, key.current);
    } catch (error) {
      setError(error.message || 'Bitte versuchen Sie es erneut.');
      sending.current = false;
      setBusy(false);
    }
  }

  return <section className="contact-form">
    {title && <h2>{title}</h2>}
    <form className="form" onSubmit={send}>
      <div className="fields">
        <label>Ihr Name *<input name="name" autoComplete="name" required maxLength="160"/></label>
        <label>Ihre E-Mail *<input name="email" autoComplete="email" type="email" required maxLength="160"/></label>
        <label>Telefonnummer<input type="tel" name="phone" autoComplete="tel" maxLength="40"/></label>
        <label>Firma<input name="company" autoComplete="organization" maxLength="160"/></label>
      </div>
      <label>Ihre Nachricht *<textarea name="message" required maxLength="1600" rows="4"/></label>
      {error && <p role="alert">{error}</p>}
      <button className="btn navy" disabled={busy}>{busy ? 'Wird gesendet …' : 'Nachricht senden'}</button>
    </form>
  </section>;
}
