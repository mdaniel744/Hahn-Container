// The storefront catalog, read from the Ecom King dashboard (Supabase) and mapped to the
// product shape the components render. Prices are integer cents, EUR net, as before.
import { cache } from 'react';
import { readTable, previewNames } from './supabase.mjs';
import { compare } from './facets.mjs';
import {productPhoto, productTags} from './product-seo.mjs';
import { supplierCopy } from './product-copy.mjs';

const cents = value => value == null || value === '' ? null : Math.round(Number(value) * 100);
const split = value => String(value ?? '').split(',').map(s => s.trim()).filter(Boolean);
// Attributes that drive routing or facets and are not printed as specifications.
const hidden = new Set(['Kategorien', 'Containergröße']);
const withUnit = /^(.*) \((cm|kg)\)$/;
const dimensionKeys = { 'Außenlänge': 'Länge', 'Außenbreite': 'Breite', 'Außenhöhe': 'Höhe', 'Gewicht': 'Gewicht' };

function previewFor(src, previews) {
  const match = /\/products\/([^/]+)\.[a-z0-9]+$/i.exec(src || '');
  if (!match || !previews.has(match[1] + '.webp')) return undefined;
  return src.replace(/\/products\/[^/]+$/, '/products/preview/' + match[1] + '.webp');
}

function mapCategory(row, previews) {
  return {
    id: row.id, parentId: row.parent_id, name: row.name, slug: row.slug, description: row.description || '',
    image: row.image_url ? { src: row.image_url, alt: row.name, preview: previewFor(row.image_url, previews) } : null,
    metaTitle: row.meta_title || '', metaDescription: row.meta_description || '',
    featured: !!row.is_featured, order: row.display_order ?? 0
  };
}

function mapProduct(row, categories, previews) {
  const source = row.attributes || {};
  const onSale = row.sale_price != null && Number(row.sale_price) < Number(row.price);
  const attributes = {}, measures = {}, dimensions = {};
  for (const [key, raw] of Object.entries(source)) {
    if (hidden.has(key) || raw == null || raw === '') continue;
    const value = String(raw), unit = withUnit.exec(key);
    if (unit) {
      measures[unit[1]] = value + ' ' + unit[2];
      if (dimensionKeys[unit[1]]) dimensions[dimensionKeys[unit[1]]] = value;
    } else attributes[key] = value;
  }
  const memberships = split(source.Kategorien).map(slug => categories.find(c => c.slug === slug)).filter(Boolean);
  const primary = categories.find(c => c.id === row.category_id);
  return {
    id: row.id, ref: Number(row.reference_number) || null,
    name: row.name, slug: row.slug,
    sku: row.sku || '', mpn: row.mpn || '', gtin: row.gtin || '', brand: row.brand || '',
    googleCategory: row.google_product_category || '',
    price: cents(onSale ? row.sale_price : row.price), regular: onSale ? cents(row.price) : null,
    currency: row.currency || 'EUR', available: row.status === 'active',
    short: supplierCopy(row.short_description), description: supplierCopy(row.description),
    categories: memberships.length ? memberships : primary ? [primary] : [],
    attributes, specs: { ...attributes, ...measures }, dimensions,
    size: String(source['Containergröße'] || ''), type: attributes.Containertyp || '', condition: attributes.Zustand || '',
    conditionCode: row.condition || '', badge: row.badge || '', featured: !!row.is_featured,
    images: (row.images || []).map((src, i) => ({
      ...productPhoto(src, row.image_alts?.[i], row.name, i, {
        title: row.image_titles?.[i], description: row.image_descriptions?.[i]
      }),
      preview: previewFor(src, previews)
    })),
    tags: productTags(row.reference_number, row.slug),
    seo: { title: row.meta_title || '', description: row.meta_description || '' },
    familyId: row.family_id || null, family: null
  };
}

// Attribute keys whose values differ between family members: the axis the picker offers.
function familyAxis(members) {
  const keys = [...new Set(members.flatMap(m => Object.keys(m.attributes)))];
  return keys.filter(key => new Set(members.map(m => m.attributes[key] ?? '')).size > 1);
}

export const catalog = cache(async () => {
  const [rows, categoryRows, familyRows, previews] = await Promise.all([
    readTable('products', 'select=*&status=eq.active'),
    readTable('categories', 'select=*&order=display_order.asc'),
    readTable('product_families', 'select=id,slug,name'),
    previewNames()
  ]);
  const categories = categoryRows.map(row => mapCategory(row, previews));
  // Newest first, as the WordPress shop listed them; products created in the dashboard lead.
  const products = rows.map(row => mapProduct(row, categories, previews))
    .sort((a, b) => (b.ref ?? Infinity) - (a.ref ?? Infinity) || a.name.localeCompare(b.name, 'de'));
  for (const family of familyRows) {
    const members = products.filter(p => p.familyId === family.id);
    if (members.length < 2) continue;
    const axis = familyAxis(members);
    const options = members.map(m => ({
      id: m.id, slug: m.slug, price: m.price,
      label: axis.length ? axis.map(key => m.attributes[key]).filter(Boolean).join(' · ') : m.name
    })).sort((a, b) => compare(a.label, b.label));
    const original = members.find(member => member.slug === family.slug);
    for (const m of members) {
      m.family = { id: family.id, slug: family.slug, name: family.name, axis, options };
      const option = options.find(item => item.id === m.id);
      if (!original || m === original || !axis.length || !option.label) continue;
      if (m.seo.title && m.seo.title === original.seo.title) {
        m.seo.title = m.name.includes(option.label) ? m.name : m.name + ' – ' + option.label;
      }
      if (m.seo.description && m.seo.description === original.seo.description) {
        m.seo.description = 'Ausführung ' + option.label + '. ' + m.seo.description;
      }
    }
  }
  return { products, categories };
});

export const products = async () => (await catalog()).products;
export const categories = async () => (await catalog()).categories;
export const findSlug = async slug => (await products()).find(p => p.slug === slug) || null;
export const findProduct = async id => (await products()).find(p => p.id === id) || null;
export const findCategory = async slug => (await categories()).find(c => c.slug === slug) || null;
export const inCategory = (product, slug) => product.categories.some(c => c.slug === slug);

// One entry per family for listings: the member that keeps the family URL, at the cheapest
// member's price ("ab"), with the members' attribute values merged for the filters.
export function listings(list) {
  const seen = new Set(), result = [];
  for (const p of list) {
    if (!p.family) { result.push(p); continue; }
    if (seen.has(p.family.id)) continue;
    seen.add(p.family.id);
    const members = list.filter(m => m.family?.id === p.family.id);
    const lead = members.find(m => m.slug === p.family.slug) || members[0];
    const cheapest = members.reduce((a, b) => b.price < a.price ? b : a);
    const attributes = {};
    for (const m of members) for (const [key, value] of Object.entries(m.attributes)) {
      attributes[key] = [...new Set([...split(attributes[key]), ...split(value)])].join(', ');
    }
    result.push({
      ...lead, name: p.family.name || lead.name, attributes,
      price: cheapest.price, regular: members.every(m => m.price === cheapest.price) ? cheapest.regular : null,
      available: members.some(m => m.available), variable: true,
      memberSkus: members.map(m => m.sku).filter(Boolean)
    });
  }
  return result;
}
