// Older catalogue entries describe a warehouse or collection point. Apply the
// same corrections to visible product copy and its structured data.
export function supplierCopy(value = '') {
  return (value || '')
    .replaceAll('nach dem aktuellen Lagerbestand', 'nach der Verfügbarkeit beim Lieferpartner')
    .replaceAll('Farbvarianten können je nach Lagerbestand variieren.', 'Die Farbauswahl hängt vom Angebot des Lieferpartners ab.')
    .replaceAll('Dieser robuste Container steht ab Lager in Karlshagen für Sie bereit!', 'Wir beschaffen diesen Container nach Ihrer Bestellung über einen Lieferpartner.')
    .replace(/<strong>Lagerort:<\/strong>(?:\s|&nbsp;)*Container können auf Anfrage persönlich besichtigt und abtransportiert werden\./g,
      '<strong>Besichtigung und Abholung:</strong> Fragen Sie uns vorab, ob der Lieferpartner einen Termin anbieten kann. An unserer Kontaktadresse ist keine Abholung möglich.');
}
