import './style.css';
import './storefront.css';
import './interface.css';
import './interactions.css';
import './facets.css';
import './quote-builder.css';
import {thumbSrc} from '../lib/pictures.mjs';
import Nav from '../components/Nav';
import StoreFooter from '../components/StoreFooter';
import ConsentManager from '../components/ConsentManager';
import {defaultConsent} from '../lib/consent-config.mjs';
import {catalog,listings} from '../lib/catalog.mjs';
import {publicIndexing, siteUrl} from '../lib/site.mjs';

export const metadata={metadataBase:new URL(siteUrl),title:{default:'Hahn Container | Seecontainer kaufen',template:'%s | Hahn Container'},description:'Neue und gebrauchte Seecontainer online vergleichen und bestellen. Hahn Container beschafft Ihr Modell über Lieferpartner und koordiniert die Lieferung in Deutschland.',robots:publicIndexing ? undefined : {index:false,follow:false},icons:{icon:'/media/brand.png'}};
export default async function Layout({children}) {
  const {products,categories}=await catalog();
  // Search hits list each family once; the mini cart needs every product a line can point to.
  const listed=new Map(listings(products).map(p=>[p.id,p]));
  const catalogue=products.map(p=>{const l=listed.get(p.id);return {id:p.id,sku:p.sku,name:l?.name||p.name,slug:p.slug,price:p.price,photo:thumbSrc(p.images[0]),search:!!l,from:l?.variable?l.price:null}});
  return <html lang="de">
    <head><script id="hahn-consent-default" dangerouslySetInnerHTML={{__html:defaultConsent}}/>
      <link rel="stylesheet" href="/cookiebot-mobile.css"/></head>
    <body><ConsentManager/><a className="skip" href="#main">Zum Inhalt</a>
      <Nav categories={categories.map(c=>({name:c.name,slug:c.slug,thumb:thumbSrc(c.image)}))} catalogue={catalogue}/>
      <main id="main">{children}</main><StoreFooter/>
    </body></html>;
}
