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

test('existing WordPress tag relationships are preserved and missing links use real archives', () => {
  for (const [id, source] of Object.entries(archive.products)) {
    const expected = source.tags.map(slug => ({slug, name:archive.tags[slug]}));
    const actual = productTags(id, source.slug);
    if (expected.length) assert.deepEqual(actual, expected);
    assert.ok(actual.length);
    for (const tag of actual) assert.ok(tag.name && tag.name === archive.tags[tag.slug]);
    for (const variant of source.variations) assert.deepEqual(productTags(variant,'new-variant-slug'),expected);
  }
  assert.deepEqual(productTags(null,'20-fu-container-kobaltblau').map(t=>t.slug),
    ['seecontainer-20-fus','container-ral-5013','kobaltblauer-container']);
  assert.deepEqual(productTags(null,'unrelated-new-product'),[]);
});

test('ECOM image fields override legacy copy independently and retain photo details', () => {
  const original = archive.images['10806'];
  const src = '/media/'+original.file;
  const fields = {title:'Blaue Containergarage', description:'Das weiße Tor sitzt im blauen Rahmen.'};
  const image = productPhoto(src,'Weißes Tor','Garage',0,fields);
  assert.deepEqual([image.title,image.alt,image.description],[fields.title,'Weißes Tor',fields.description]);
  assert.deepEqual([image.width,image.caption],[original.width,original.caption]);
  assert.deepEqual(productPhoto(src,'','Garage',0,{title:'img_1.jpg',description:'  '}),
    productPhoto(src,'','Garage',0));
  assert.equal(productPhoto('/new.jpg','','Garage',2,fields).description,fields.description);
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
