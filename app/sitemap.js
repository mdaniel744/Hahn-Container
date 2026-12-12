import {pages} from '../lib/db.mjs';
import {catalog} from '../lib/catalog.mjs';
import {aliases} from '../lib/paths.mjs';
import {tagPath} from '../lib/product-seo.mjs';
import {absolute} from '../lib/site.mjs';

export const revalidate=60;
export default async function sitemap() {
  const {products, categories} = await catalog();
  const excluded = new Set(['/warenkorb/','/kasse/','/mein-konto/','/wunschliste/','/der-blog/']);
  const paths = new Set(['/', '/geschaft/','/kontakt/','/container-masse/','/informationen/',
    ...categories.map(c => '/product-category/' + c.slug + '/'),
    ...products.flatMap(product => product.tags.map(tag => tagPath(tag.slug))),
    ...pages().map(p => '/' + p.slug + '/').filter(path => !aliases[path] && !excluded.has(path))]);
  return [...Array.from(paths, path => ({url:absolute(path)})), ...products.map(product => ({
    url:absolute('/product/' + product.slug + '/'),
    images:[...new Set(product.images.map(photo => absolute(photo.src)))],
  }))];
}
