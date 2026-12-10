import './style.css';
import './storefront.css';
import './interface.css';
import './interactions.css';
import './facets.css';
import './quote-builder.css';
import {thumbSrc} from '../lib/pictures.mjs';
import Nav from '../components/Nav';
import StoreFooter from '../components/StoreFooter';
import {products} from '../lib/db.mjs';
import {cheapest} from '../lib/shared.mjs';
import design from '../data/design.json';

export const metadata={metadataBase:new URL('https://hahncontainer.de'),title:{default:'Hahn Container | Seecontainer kaufen',template:'%s | Hahn Container'},description:'Neue und gebrauchte Seecontainer in Deutschland. Größen, Ausstattung und Preise vergleichen und passende Container anfragen.',robots:{index:false,follow:false},icons:{icon:'/media/brand.png'}};
export default function Layout({children}) {
  const list=products();
  const categories=[...design.home.categories];
  for(const p of list)for(const c of p.categories)if(!categories.some(row=>row.slug===c.slug))categories.push({...c,picture:p.images[0]});
  const catalogue=list.map(p=>({id:p.id,sku:p.sku,name:p.name,slug:p.slug,price:cheapest(p),variants:p.variants.map(({id,label,price})=>({id,label,price})),photo:thumbSrc(p.images[0])}));
  return <html lang="de"><body><a className="skip" href="#main">Zum Inhalt</a><Nav categories={categories.map(c=>({name:c.name,slug:c.slug,thumb:thumbSrc(c.picture)}))} catalogue={catalogue}/><main id="main">{children}</main><StoreFooter/></body></html>;
}
