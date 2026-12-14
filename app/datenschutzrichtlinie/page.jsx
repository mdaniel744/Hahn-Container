import TitleBand from '../../components/TitleBand';
import {CookieSettings} from '../../components/ConsentManager';
import {cookiebotId, gtmId} from '../../lib/consent-config.mjs';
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
      <p>Stand: 14. Dezember 2026</p>
      <p>Sie können unseren Katalog durchsuchen, ein Angebot anfordern, Kontakt aufnehmen und bestellen, auch wenn Sie die Anzeigenmessung ablehnen. Ihre Wahl können Sie hier und am Ende jeder Seite ändern.</p>
      <CookieSettings className="wp-button"/>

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
        <li><strong>Formulare.</strong> Lieferangaben, der Bearbeitungsschritt, ein Schutz gegen doppelte Übermittlung und der Verweis auf Ihre Bestätigung werden je nach Vorgang im Tab gespeichert. Entwürfe zu Adresse und Übermittlung werden nach erfolgreichem Abschluss entfernt. Der Sitzungsspeicher endet mit der Browsersitzung des Tabs. Damit Sie beim Neuladen der Dankeseite Ihre letzte Bestätigung aufrufen können, speichern wir dort für 15 Minuten das Cookie <code>hahn_receipt</code>.</li>
        <li><strong>Anmeldung.</strong> Das Cookie <code>hahn_customer</code> hält die von Ihnen gestartete Kundensitzung aufrecht. Regulär läuft die Berechtigung spätestens nach zwölf Stunden ab, bei „Angemeldet bleiben“ nach 30 Tagen. Beim Abmelden endet die Sitzung. Das separate Cookie <code>hahn_staff</code> dient nur dem internen Vertriebszugang und gilt eine Stunde.</li>
        <li><strong>Cookie-Einstellungen.</strong> Bei aktivem Cookiebot speichert das notwendige Cookie <code>CookieConsent</code> die gewählten Kategorien. Im Dialog finden Sie die aktuelle Cookie-Liste mit Anbieter, Zweck und Laufzeit.</li>
      </ul>

      <h2 id="anzeigenmessung">Einwilligung, Statistik und Marketing</h2>
      {cookiebotId ? <p>Wir verwenden Cookiebot von Usercentrics, um Ihre Entscheidung einzuholen und nachzuweisen. Der Dienst erhält dafür Verbindungsdaten. Für den Nachweis protokolliert er nach eigenen Angaben eine gekürzte IP-Adresse, Browserkennung, Domain, Zeitpunkt und eine Kennung der Einwilligung. Nach zwölf Monaten löscht der Anbieter den individuellen Protokolleintrag. Rechtsgrundlagen sind § 25 Abs. 2 Nr. 2 TDDDG und Art. 6 Abs. 1 Buchst. c in Verbindung mit Art. 7 Abs. 1 DSGVO. <a href="https://www.cookiebot.com/en/terms-of-service/">Angaben von Cookiebot zum Einwilligungsnachweis</a></p>
        : <p>Die optionale Statistik und das Werbetracking sind derzeit ausgeschaltet. Sie können alle Shopfunktionen nutzen.</p>}
      {cookiebotId && gtmId && <>
        <p>Nur wenn Sie Statistik oder Marketing erlauben, laden wir den Google Tag Manager von Google Ireland Limited (Dublin, Irland). Er steuert die für Ihre Auswahl vorgesehenen Messdienste. Die Speicherung und das Auslesen optionaler Kennungen erfolgen mit Ihrer Einwilligung nach § 25 Abs. 1 TDDDG, die Verarbeitung personenbezogener Daten nach Art. 6 Abs. 1 Buchst. a DSGVO.</p>
        <ul>
          <li><strong>Statistik.</strong> Google Analytics 4 kann Seitenaufrufe, technische Browserdaten und Ereignisse wie abgeschlossene Anfragen auswerten. Dabei können pseudonyme Kennungen wie <code>_ga</code> gespeichert werden. Damit sehen wir, wie Besucher den Shop nutzen. <a href="https://policies.google.com/privacy?hl=de">Datenschutz bei Google</a></li>
          <li><strong>Marketing.</strong> Wenn Sie Marketing erlauben, messen wir mit Google Ads, ob ein Anzeigenklick zu einer erfolgreichen Kontaktaufnahme, Angebotsanfrage oder Bestellung führt. Dazu erfassen wir den Aufruf der Dankeseite. Google kann Klickkennungen, IP-Adresse, Geräteinformationen und die aufgerufene Seite verarbeiten und Kennungen in Cookies wie <code>_gcl_au</code> speichern. Wenn Sie zusätzlich Statistik erlauben, übermitteln wir über Google Analytics auch die Art der Anfrage oder bei Bestellungen die Vorgangsreferenz, den Betrag und die Währung. Die Anzeigenpersonalisierung über die Verknüpfung mit Google Analytics ist ausgeschaltet. <a href="https://business.safety.google/privacy/">Datennutzung durch Google</a></li>
        </ul>
        <p>Google kann Daten auch in den USA verarbeiten. Informationen zu den Grundlagen für internationale Datenübermittlungen und den eingesetzten Garantien finden Sie bei Google. Sie können sich für Auskünfte auch an uns wenden. <a href="https://policies.google.com/privacy/frameworks?hl=de">Googles Übermittlungsgrundlagen</a></p>
      </>}
      <p>Über „Cookie-Einstellungen“ können Sie Ihre Entscheidung jederzeit mit Wirkung für die Zukunft ändern. Eine Ablehnung oder ein Widerruf beeinträchtigt weder Angebotsanfragen noch Bestellungen. Bereits rechtmäßig erfolgte Verarbeitungen bleiben rechtmäßig.</p>
      <CookieSettings/>
      <noscript><p>JavaScript ist deaktiviert. Die optionalen Dienste bleiben ausgeschaltet.</p></noscript>
      <h2 id="standortkarte">Google Maps auf der Kontaktseite</h2>
      <p>Die Adresse können Sie unmittelbar lesen. Erst wenn Sie „Google Maps laden“ wählen, wird eine Verbindung zu Google Ireland Limited hergestellt. Google erhält unter anderem die IP-Adresse und Gerätedaten, kann Cookies nutzen und Daten in den USA verarbeiten. Diese Einwilligung für die Kartenansicht ist unabhängig von Statistik und Marketing. Rechtsgrundlagen sind § 25 Abs. 1 TDDDG und Art. 6 Abs. 1 Buchst. a DSGVO. Mit „Karte schließen“ beenden Sie die Einbindung. <a href="https://policies.google.com/privacy?hl=de">Datenschutz bei Google</a></p>

      <h2>Ihre Rechte und Kontakt zur Aufsicht</h2>
      <p>Sie können nach Maßgabe der Art. 15 bis 20 DSGVO Auskunft, Berichtigung, Löschung, Einschränkung und Datenübertragbarkeit verlangen. Bei einer Verarbeitung auf Grundlage berechtigter Interessen können Sie aus Gründen Ihrer besonderen Situation widersprechen (Art. 21 DSGVO). Schreiben Sie uns dafür an <a href={'mailto:' + contact.email}>{contact.email}</a>.</p>
      <p>Sie haben das Recht auf Beschwerde bei einer Datenschutzaufsichtsbehörde, etwa an Ihrem Wohnort, Ihrem Arbeitsplatz oder beim Landesbeauftragten für den Datenschutz Niedersachsen. <a href="https://www.lfd.niedersachsen.de/beschwerde">Beschwerde bei der niedersächsischen Datenschutzaufsicht einreichen</a></p>
    </article></div>
  </div>;
}
