import assert from 'node:assert/strict';
import test from 'node:test';
import design from '../data/design.json' with {type:'json'};
import snapshot from '../data/snapshot.json' with {type:'json'};
import seo from '../data/product-seo.json' with {type:'json'};
import { supplierCopy } from '../lib/product-copy.mjs';

test('the shop and information pages explain sourcing and collection', () => {
  for (const content of [design.home, ...['uber-uns', 'faqs', 'kontaktieren-sie-uns',
    'product-shipping', 'versandbedingungen', 'modifizierte-container'].map(key => design.pages[key])]) {
    assert.match(JSON.stringify(content), /Lieferpartner/);
  }
  assert.match(JSON.stringify(design.pages['uber-uns']), /kein eigenes Lager/);
  assert.match(JSON.stringify(design.pages.versandbedingungen), /keine Abholung/);
  for (const source of [design, snapshot.pages, snapshot.products, seo.tags, seo.images]) {
    const copy = JSON.stringify(source).replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(copy, /in unseren Lagern|unser Lager verlassen|Oudalle|ab Lager in|aktuellen Lagerbestand|je nach Lagerbestand|sofort verfügbar|unser Technikerteam|Besuchen Sie das Depot|Beladung des Containers am Depot/i);
  }
});

test('legacy tag links retain their slugs and show online ordering', () => {
  for (const slug of ['20-fus-container-sofort-verfugbar', '20-fus-high-cube-container-sofort-verfugbar']) {
    assert.match(seo.tags[slug], /online bestellen/);
  }
});

test('legacy descriptions distinguish supplier availability from storage use', () => {
  const input = '<p>Farbvarianten können je nach Lagerbestand variieren.</p>' +
    '<p>Details richten sich nach dem aktuellen Lagerbestand.</p>' +
    '<li><strong>Lagerort:</strong>\u00a0Container können auf Anfrage persönlich besichtigt und abtransportiert werden.</li>';
  const updated = supplierCopy(input);
  assert.match(updated, /Lieferpartner/);
  assert.match(updated, /keine Abholung möglich/);
  assert.doesNotMatch(updated, /Lagerort|Lagerbestand/);
  assert.equal(supplierCopy(updated), updated);
  assert.equal(supplierCopy(input.replace('\u00a0', '&nbsp;')), updated);
  assert.equal(supplierCopy(null), '');
  const use = 'Lagercontainer für Werkzeuge und mobile Lagerflächen';
  assert.equal(supplierCopy(use), use);
});
