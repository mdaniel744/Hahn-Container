import { thumbSrc } from './pictures.mjs';
import { cheapest } from './shared.mjs';

export function tileData(product, details) {
  const image = product.images[0];
  // Some WooCommerce titles and condition attributes disagree. Keep both originals
  // in product details and only repeat a condition on cards when they agree.
  const title = product.name.toLocaleLowerCase('de');
  const condition = product.condition || '';
  const conflicts = (title.includes('gebraucht') && /^neuer/i.test(condition))
    || (/\bneu\b|one[ -]trip/.test(title) && /^gebraucht/i.test(condition));
  return {
    id: product.id, ref: product.ref, slug: product.slug, name: product.name, badge: product.badge,
    thumb: thumbSrc(image), photo: image?.preview || image?.src, alt: image?.alt || product.name,
    price: cheapest(product), regular: product.regular, available: product.available,
    variable: !!product.variable, rating: details?.reviews?.[0]?.rating,
    size: product.size, condition: conflicts ? null : condition
  };
}
