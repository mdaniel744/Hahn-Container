import {products} from '../../../../lib/catalog.mjs';
import {legacyImageFile} from '../../../../lib/product-seo.mjs';
import {absolute} from '../../../../lib/site.mjs';

export const revalidate = 60;

export async function GET(_request, {params}) {
  const {path} = await params;
  const file = legacyImageFile(path.join('/'));
  if (!file) return new Response(null, {status:404});
  const catalogue = await products();
  const photo = catalogue.flatMap(product => product.images).find(image => image.attachmentFile === file);
  // The committed migration also includes the full original for retired catalogue images.
  return Response.redirect(absolute(photo?.src || '/media/' + file), 308);
}

export const HEAD = GET;
