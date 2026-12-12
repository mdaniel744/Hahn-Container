import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import archive from '../data/product-seo.json' with {type:'json'};
import snapshot from '../data/snapshot.json' with {type:'json'};
import {productPhoto, productTags, legacyImageFile, productSummary} from '../lib/product-seo.mjs';

test('each WordPress gallery original and registered size resolves by its exact path', () => {
  for (const product of snapshot.products) {
    assert.equal(archive.products[product.id].slug, product.slug);
    for (const photo of product.images) {
      const source = archive.images[photo.id];
      assert.ok(existsSync(new URL('../public'+photo.src, import.meta.url)));
      assert.equal(legacyImageFile(source.path), source.file);
      const directory = source.path.slice(0,source.path.lastIndexOf('/')+1);
      for (const size of source.sizes) assert.equal(legacyImageFile(directory+size), source.file);
      assert.equal(productPhoto(photo.src, '', product.name, 0).title.length > 0, true);
    }
  }
  assert.equal(legacyImageFile('2025/06/unknown-10x10.jpg'), undefined);
});

test('the exact published tag relationships extend to the correct variations only', () => {
  for (const [id, source] of Object.entries(archive.products)) {
    const expected = source.tags.map(slug => ({slug, name:archive.tags[slug]}));
    assert.deepEqual(productTags(id, source.slug), expected);
    for (const variant of source.variations) assert.deepEqual(productTags(variant,'new-variant-slug'),expected);
  }
  assert.deepEqual(productTags(null,'unrelated-new-product'),[]);
});

test('media metadata follows the image identity and excludes outdated delivery terms', () => {
  const original = archive.images['10806'];
  const photo = productPhoto('/media/'+original.file,'','Werkstattcontainer', 7);
  assert.equal(photo.caption, original.caption);
  assert.equal(photo.alt, original.alt);
  assert.ok(photo.description.includes('RAL 5010'));
  assert.doesNotMatch(photo.description, /Der Preis|Kran/);
  assert.equal(productPhoto('/media/'+original.file,'Neu redigierter Alternativtext','Produkt',1).alt,'Neu redigierter Alternativtext');
  assert.equal(productPhoto('https://example.org/products/'+original.file,'Anderes Bild','Produkt',0).attachmentFile, undefined);
});

test('authored snippets take priority and fallbacks end at a word or sentence boundary', () => {
  assert.equal(productSummary({seo:{description:'Eigenständiger Text'},short:'Anderer Text'}),'Eigenständiger Text');
  const description=productSummary({seo:{description:''},short:'<p>Container &amp; Zubehör. '+ 'Eine lange Beschreibung. '.repeat(10)+'</p>'});
  assert.ok(description.length<=160);
  assert.match(description,/Container & Zubehör/);
  assert.match(description,/Beschreibung\.$/);
});
