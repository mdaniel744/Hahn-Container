import Commerce from './Commerce';
import TitleBand from './TitleBand';
import {thumbSrc} from '../lib/pictures.mjs';
import {products} from '../lib/db.mjs';

import {quoteAttributes} from '../lib/quote-options.mjs';

export default function CommercePage({mode,initial}) {
  const [title,path]={cart:['Warenkorb','/warenkorb/'],order:['Kasse','/kasse/'],quote:['Angebotsanfrage','/angebot/']}[mode];
  const catalog=products().map(p=>({
    id:p.id, name:p.name, sku:p.sku, size:p.size, slug:p.slug, available:p.available,
    price:p.price, variants:p.variants, images:p.images.slice(0,1), thumb:thumbSrc(p.images[0]),
    ...(mode==='quote' ? {attributes:quoteAttributes(p)} : {})
  }));
  if(mode==='quote')return <div className="quote-page"><div className="wp-wrap"><Commerce mode={mode} initial={initial} catalog={catalog}/></div></div>;
  return <><TitleBand title={title} href={path} commerce={mode}/><div className="wp-wrap wp-commercial"><Commerce mode={mode} initial={initial} catalog={catalog}/></div></>;
}
