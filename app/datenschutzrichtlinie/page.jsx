import TitleBand from '../../components/TitleBand';
import {contact} from '../../lib/shared.mjs';

export const metadata = {
  title: 'Datenschutzerklärung und Cookie-Einstellungen',
  description: 'Wie Hahn Container Ihre Daten bei Anfragen und Bestellungen verarbeitet und wie Sie über die Google-Anzeigenmessung entscheiden.',
  alternates: {canonical: '/datenschutzrichtlinie/'},
};

export default function PrivacyPage() {
  return <div className="wp-page-surface">
    <TitleBand title="Datenschutzerklärung" href="/datenschutzrichtlinie/"/>
    <div className="wp-wrap wp-page-columns is-full"><article className="wp-resource">
      <p>Stand: 11. Dezember 2026</p>
      <p>Sie können unseren Katalog durchsuchen, ein Angebot anfordern, Kontakt aufnehmen und bestellen, auch wenn Sie die Anzeigenmessung ablehnen. Ihre Wahl können Sie hier und am Ende jeder Seite ändern.</p>
      <button type="button" className="wp-button" data-hahn-privacy="">Datenschutzeinstellungen öffnen</button>

      <h2>Wer Ihre Daten verarbeitet</h2>
      <p>Verantwortlich ist die NWO Hahn Container GmbH, {contact.address}, Deutschland. Für Datenschutzanfragen erreichen Sie uns unter <a href={'mailto:' + contact.email}>{contact.email}</a> oder telefonisch unter {contact.phone}.</p>

      <h2>Besuch, Anfragen und Bestellungen</h2>
      <p>Beim Seitenaufruf verarbeiten unser Hostingdienst und, beim Abruf von Produktbildern, unser Speicheranbieter Supabase technisch erforderliche Verbindungsdaten. Dazu gehören IP-Adresse, Zeitpunkt, angeforderte Datei und Browserinformationen. Das dient der Auslieferung und dem sicheren Betrieb des Shops nach Art. 6 Abs. 1 Buchst. f DSGVO. Betriebsprotokolle werden nur so lange benötigt, wie dies zur Fehleranalyse und zur Aufklärung von Sicherheitsvorfällen erforderlich ist.</p>
      <p>Bei einer Anfrage verarbeiten wir die von Ihnen eingegebenen Kontaktdaten und den Inhalt Ihrer Nachricht. Für Angebote und Bestellungen kommen die ausgewählten Container, Mengen, Lieferanschrift und gegebenenfalls Angaben zur Zufahrt, Firma, Abrechnung und Zahlungsart hinzu. Pflichtangaben sind im jeweiligen Formular gekennzeichnet. Ohne die für den Vorgang erforderlichen Angaben können wir ihn nicht bearbeiten.</p>
      <p>Wir verwenden diese Daten für Ihr Angebot, den Vertrag und die Lieferung nach Art. 6 Abs. 1 Buchst. b DSGVO. Allgemeine Nachrichten und die Kommunikation mit Ansprechpersonen eines Geschäftskunden bearbeiten wir nach Art. 6 Abs. 1 Buchst. f DSGVO. Unser Interesse besteht darin, das Anliegen zu beantworten und die Geschäftsbeziehung zu betreuen. Für Buchhaltung und gesetzliche Aufbewahrungspflichten gilt Art. 6 Abs. 1 Buchst. c DSGVO.</p>
      <p>Unser Vertrieb erhält Anfragen und Bestellungen im Bestellsystem. Dafür nutzen wir einen Hostingdienst, Supabase als Datenbank- und Speicheranbieter sowie Dienstleister für die geschäftliche E-Mail. Soweit für die Ausführung erforderlich, erhalten auch Zahlungs- und Transportdienstleister die für ihre Aufgabe benötigten Daten. Anfragen benötigen wir bis zum Abschluss der Bearbeitung. Vertragsunterlagen bewahren wir anschließend im Rahmen gesetzlicher Aufbewahrungs- und Verjährungsfristen auf.</p>

      <h2 id="speicher">Welche Informationen Ihr Browser speichert</h2>
      <p>Für ausdrücklich gewünschte Shopfunktionen gilt § 25 Abs. 2 Nr. 2 TDDDG. Je nach Funktion nutzen wir Cookies, den dauerhaften Browserspeicher (Local Storage) und den Speicher des geöffneten Tabs (Session Storage).</p>
      <ul>
        <li><strong>Warenkorb, Angebotsliste und Wunschliste.</strong> Wenn Sie Artikel hinzufügen, speichert Ihr Browser Artikelnummern und gegebenenfalls Mengen unter <code>hahn-cart</code>, <code>hahn-enquiry</code> und <code>hahn-wishes</code>. Die Listen bleiben bis zum Entfernen der Einträge oder Löschen der Websitedaten erhalten. Abgeschlossene Warenkörbe und Angebotslisten werden geleert.</li>
        <li><strong>Formulare.</strong> Lieferangaben, der Bearbeitungsschritt, ein Schutz gegen doppelte Übermittlung und der Verweis auf Ihre Bestätigung werden je nach Vorgang im Tab gespeichert. Entwürfe zu Adresse und Übermittlung werden nach erfolgreichem Abschluss entfernt. Der Sitzungsspeicher endet mit der Browsersitzung des Tabs.</li>
        <li><strong>Anmeldung.</strong> Das Cookie <code>hahn_customer</code> hält die von Ihnen gestartete Kundensitzung aufrecht. Regulär läuft die Berechtigung spätestens nach zwölf Stunden ab, bei „Angemeldet bleiben“ nach 30 Tagen. Beim Abmelden endet die Sitzung. Das separate Cookie <code>hahn_staff</code> dient nur dem internen Vertriebszugang und gilt eine Stunde.</li>
        <li><strong>Datenschutzauswahl.</strong> Unter <code>hahn-ads-consent</code> merkt sich dieser Browser Ihre Entscheidung, die Fassung des Hinweises und den Zeitpunkt für 180 Tage. Bei Zustimmung kommt eine zufällige Nachweisnummer hinzu. Nach Ablauf oder einer wesentlichen Änderung fragen wir erneut. Sie können die Wahl auch vorher ändern.</li>
      </ul>

      <h2 id="anzeigenmessung">Freiwillige Erfolgsmessung mit Google Ads</h2>
      <p>Wenn Sie „Messung erlauben“ wählen, laden wir das Google-Tag von Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland. Wir möchten wissen, ob Anzeigen zu Angebotsanfragen, Kontaktnachrichten oder Bestellungen führen. Das Speichern und Auslesen von Anzeigenkennungen beruht auf § 25 Abs. 1 TDDDG. Die personenbezogene Verarbeitung beruht auf Ihrer Einwilligung nach Art. 6 Abs. 1 Buchst. a DSGVO.</p>
      <p>Google erhält bei der Messung technische Daten wie IP-Adresse, Browserdaten, Seitenaufrufe und gegebenenfalls die Kennung eines Anzeigenklicks. Eine erfolgreiche Übermittlung kann zusätzlich die Art des Vorgangs und eine Vorgangsreferenz liefern, bei einer Bestellung auch den Betrag und die Währung. Google kann Messsignale in mit dem Tag verknüpften Messdiensten verarbeiten. Die Freigabe im Shop umfasst die Speicherung zur Anzeigenmessung. Analyse-Cookies, personalisierte Werbung und die Freigabe von Kundendaten für erweiterte Conversions bleiben in den Einwilligungssignalen deaktiviert.</p>
      <p>Für die Zuordnung eines Anzeigenklicks kann Google eigene Kennungen wie <code>_gcl_aw</code> oder <code>_gcl_au</code> auf unserer Domain verwenden. Die typische Laufzeit beträgt 90 Tage. Sie hängt von der Kennung und Ihren Browsereinstellungen ab. <a href="https://policies.google.com/technologies/cookies?hl=de">Google erklärt die einzelnen Cookie-Laufzeiten.</a></p>
      <p>Google kann Daten auch in den USA verarbeiten. Google LLC ist nach Angaben von Google unter dem EU-US Data Privacy Framework zertifiziert. Für davon erfasste Übermittlungen gilt der Angemessenheitsbeschluss nach Art. 45 DSGVO. Google beschreibt außerdem den Einsatz von Standardvertragsklauseln für andere Übermittlungen. Auskunft über die für Ihre Daten geltenden Garantien erhalten Sie auch bei uns. <a href="https://policies.google.com/privacy/frameworks?hl=de">Googles Übermittlungsgrundlagen</a> · <a href="https://business.safety.google/privacy/?hl=de">Datennutzung durch Google bei Partnern</a></p>

      <h2>Einwilligung nachweisen und widerrufen</h2>
      <p>Zum Nachweis einer Zustimmung speichern wir nach Art. 6 Abs. 1 Buchst. c in Verbindung mit Art. 7 Abs. 1 DSGVO die zufällige Nachweisnummer, die Fassung des Hinweises und den Zeitpunkt. Bei einem mitgeteilten Widerruf vermerken wir auch dessen Zeitpunkt. Der Nachweis enthält weder Ihre Kontaktdaten noch Ihre Bestellung oder IP-Adresse. Abgelaufene Nachweise werden nach 180 Tagen beim täglichen Bereinigungslauf gelöscht.</p>
      <p>Über „Datenschutzeinstellungen“ können Sie „Einwilligung widerrufen“ wählen. Die Messung endet für diesen Browser. Wir entfernen erreichbare Google-Messkennungen unserer Domain. Auf Speicher anderer Anbieter haben wir keinen Löschzugriff. Der Widerruf wirkt für die Zukunft. Bis dahin rechtmäßig erfolgte Verarbeitungen bleiben rechtmäßig. Wenn Sie die Websitedaten löschen oder einen anderen Browser verwenden, treffen Sie dort eine neue Wahl.</p>
      <button type="button" className="privacy-settings" data-hahn-privacy="">Einwilligung verwalten</button>
      <noscript><p>JavaScript ist deaktiviert. Die optionale Anzeigenmessung ist ausgeschaltet.</p></noscript>

      <h2>Ihre Rechte und Kontakt zur Aufsicht</h2>
      <p>Sie können nach Maßgabe der Art. 15 bis 20 DSGVO Auskunft, Berichtigung, Löschung, Einschränkung und Datenübertragbarkeit verlangen. Bei einer Verarbeitung auf Grundlage berechtigter Interessen können Sie aus Gründen Ihrer besonderen Situation widersprechen (Art. 21 DSGVO). Schreiben Sie uns dafür an <a href={'mailto:' + contact.email}>{contact.email}</a>.</p>
      <p>Sie haben das Recht auf Beschwerde bei einer Datenschutzaufsichtsbehörde, etwa an Ihrem Wohnort, Ihrem Arbeitsplatz oder beim Landesbeauftragten für den Datenschutz Niedersachsen. <a href="https://www.lfd.niedersachsen.de/beschwerde">Beschwerde bei der niedersächsischen Datenschutzaufsicht einreichen</a></p>
    </article></div>
  </div>;
}
