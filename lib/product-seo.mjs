import archive from '../data/product-seo.json' with {type:'json'};
import {textOf} from './shared.mjs';

const byReference = new Map();
const bySlug = new Map();
const media = new Map(Object.entries(archive.images).map(([id, image]) => [image.file, {...image, id}]));
const legacyPaths = new Map();
for (const image of media.values()) {
  const directory = image.path.slice(0, image.path.lastIndexOf('/') + 1);
  for (const path of [image.path, ...image.sizes.map(file => directory + file)]) {
    if (legacyPaths.has(path) && legacyPaths.get(path) !== image.file) throw Error('Ambiguous WordPress image: ' + path);
    legacyPaths.set(path, image.file);
  }
}
for (const [id, product] of Object.entries(archive.products)) {
  byReference.set(Number(id), product);
  bySlug.set(product.slug, product);
  for (const variation of product.variations) byReference.set(variation, product);
}

// Public links for listings with no WordPress terms. ECOM's editorial tags
// and focus phrases stay private. Reuse existing archive URLs only.
const additionalTags = new Map([
  ['20-fuss-container-garage-rolltor-anthrazitgrau', ['20fuss-container-garage','container-mit-rolltor','ral-7016-container']],
  ['40-fuss-high-cube-seecontainer-gebraucht-wwt', ['40-fus-high-cube-container','wwt-container','lagercontainer-40ft-high-cube']],
  ['20-fuss-hc-container-gruen-12m', ['industriecontainer-20-fus-high-cube','container-ral-6007','flaschengruner-container']],
  ['20ft-high-cube-container-rot', ['industriecontainer-20-fus-high-cube','ral-3020-container','container-fur-palettenlagerung']],
  ['20-fuss-hc-container-mit-offene-seite-anthrazitgrau', ['20-fus-high-cube-container-mit-offener-seite','ral-7016-container','container-fur-seitliche-beladung']],
  ['20ft-container-mit-offene-seite-anthrazitgrau', ['20-fus-container-mit-seitlicher-offnung','ral-7016-container','open-side-container-20-fus']],
  ['20-fuss-hc-seecontainer-mit-offene-seite-grau', ['20-fus-high-cube-container-mit-offener-seite','container-fur-palettenlagerung','high-cube-open-side-container']],
  ['40-fuss-hc-container-mit-offene-seite-anthrazitgrau', ['open-side-container-40-fus','40-fus-high-cube-container','ral-7016-container']],
  ['40-fuss-high-cube-container-fenstergrau', ['40-fus-container-seitlich-offnend','40-fus-high-cube-container','high-cube-open-side-container']],
  ['20-fuss-schiffscontainer-anthrazitgrau', ['seecontainer-20-fus','ral-7016-container','lagercontainer-20ft']],
  ['20-fuss-container-offene-seite-mit-rollladentuer', ['container-mit-rolltor','20-fus-container-mit-seitlicher-offnung','container-fur-seitliche-beladung']],
  ['20-fu-container-kobaltblau', ['seecontainer-20-fus','container-ral-5013','kobaltblauer-container']]
]);

export function productTags(ref, slug) {
  const source = byReference.get(Number(ref)) || bySlug.get(slug);
  const terms = source?.tags.length ? source.tags : additionalTags.get(slug) || [];
  return terms.map(slug => ({slug, name:archive.tags[slug]}));
}

export const tagPath = slug => '/product-tag/' + encodeURIComponent(slug) + '/';
export const legacyImageFile = path => legacyPaths.get(path);

// A media ID identifies the photograph independently of its gallery position or colour variant.
function originalPhoto(src) {
  const local = /^\/media\/(\d+\.[a-z0-9]+)$/i.exec(src);
  if (local) return media.get(local[1]);
  const origin = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
  const store = process.env.NEXT_PUBLIC_STORE_ID;
  const prefix = origin && store && origin + '/storage/v1/object/public/store-images/' + store + '/products/';
  return prefix && src.startsWith(prefix) ? media.get(src.slice(prefix.length)) : undefined;
}

function descriptive(value) {
  return Boolean(value?.trim()) && !/\.(?:jpe?g|png|webp|avif)$|^[\d\s._-]+$|^(?:img|dsc)[ _-]?\d|blue theme|^hahn container (?:jpeg|jpg)/i.test(value);
}

export function productPhoto(src, dashboardAlt, name, index, dashboard = {}) {
  const original = originalPhoto(src);
  const fallback = name + ' – Produktansicht ' + (index + 1);
  const alt = (dashboardAlt !== name && dashboardAlt !== fallback && descriptive(dashboardAlt) && dashboardAlt)
    || (descriptive(original?.alt) && original.alt)
    || (descriptive(original?.title) && original.title) || fallback;
  const title = (descriptive(dashboard.title) && dashboard.title.trim())
    || (descriptive(original?.title) ? original.title : alt);
  // Five legacy descriptions repeat old crane and pricing terms. Only their first
  // three descriptive paragraphs apply to the photograph. The export retains the original.
  const description = (descriptive(dashboard.description) && dashboard.description.trim())
    || original?.description.split(/\r?\n\s*\r?\nDer Preis gilt pro Stück!/)[0] || '';
  return {src, alt, title, caption:original?.caption || '', description,
    ...(original ? {attachmentFile:original.file, width:original.width, height:original.height} : {})};
}

export function productSummary(product) {
  if (product.seo.description.trim()) return product.seo.description.trim();
  const copy = textOf(product.short || product.description)
    .replace(/&(?:nbsp|amp|quot|lt|gt|#39);/g, entity => ({
      '&nbsp;':' ', '&amp;':'&', '&quot;':'"', '&lt;':'<', '&gt;':'>', '&#39;':"'",
    })[entity]).replace(/\s+/g,' ').trim();
  if (!copy) return product.name;
  if (copy.length <= 160) return copy;
  const excerpt = copy.slice(0,157).replace(/\s+\S*$/, '').trimEnd();
  const sentence = excerpt.match(/^(.{65,}[.!?])(?:\s|$)/);
  return sentence ? sentence[1] : excerpt.replace(/[,;:–-]+$/, '') + '…';
}
