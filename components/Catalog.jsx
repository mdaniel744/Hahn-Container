import { catalog, listings, inCategory } from '../lib/catalog.mjs';
import { normalize, contact } from '../lib/shared.mjs';
import { tileData } from '../lib/tile.mjs';
import TitleBand from './TitleBand';
import CatalogBrowser from './CatalogBrowser';
import {productAttributes,tokens} from '../lib/facets.mjs';
import ContactForm from './ContactForm';
import Link from 'next/link';
import design from '../data/design.json';

export default async function Catalog({query,category}) {
  const {products:all,categories} = await catalog();
  const base = listings(category ? all.filter(p=>inCategory(p,category.slug)) : all);
  const path = category ? '/product-category/'+category.slug+'/' : '/geschaft/';
  const entries = base.map(p=>{
    const attrs = productAttributes(p);
    return {...tileData(p,design.products[p.ref]), offer:p.regular>p.price,
      attributes:Object.fromEntries(Object.entries(attrs).map(([key,v])=>[key,tokens(v)])),
      search:normalize([p.name,p.sku,...(p.memberSkus||[]),...Object.values(attrs),...p.categories.map(c=>c.name)].join(' '))};
  });
  const name = category?.name || 'Geschäft';
  const top = listings(all).filter(p=>design.products[p.ref]?.reviews?.length);
  return <><TitleBand catalog title={name} displayTitle={category?name:'Versandcontainer online kaufen'} href={path} shop={!!category}/>
    <div className="wp-catalog"><div className="wp-wrap">
      {category?.description&&<p className="catalog-description">{category.description}</p>}
      <CatalogBrowser entries={entries} path={path} query={query} category={category?.slug}
        sizes={categories.filter(c=>/^\d+ft-container$/.test(c.slug)).map(c=>c.slug).sort((a,b)=>parseInt(a)-parseInt(b))}>
          {top.length>0&&<div className="wp-top-rated"><h3>Bestbewertete Produkte</h3>{top.map(p=><Link key={p.id} href={'/product/'+p.slug+'/'}>{p.name} · ★ 5/5</Link>)}</div>}
      </CatalogBrowser><div className="wp-shop-contact"><ContactForm title="Senden Sie uns eine E-Mail"/><section><h2>Hahn Container</h2><p>Wir beschaffen Container auf Bestellung über unsere Lieferpartner. Teilen Sie uns das gewünschte Modell und die Lieferadresse mit, damit wir Verfügbarkeit und Liefertermin für Sie prüfen können.</p><h3>Kontaktieren Sie uns</h3><p><a href="tel:+4915215260636">{contact.phone}</a><br/><a href={'mailto:'+contact.email}>{contact.email}</a><br/>Kontaktadresse · {contact.address}</p><Link href="/kontakt/">Haben Sie Fragen dazu, wie wir Ihrem Unternehmen helfen können?</Link></section></div>
    </div></div></>;
}
