import Link from 'next/link';
import {notFound} from 'next/navigation';
import {findSlug,products,listings} from '../../../lib/catalog.mjs';
import {url,textOf} from '../../../lib/shared.mjs';
import {absolute} from '../../../lib/site.mjs';
import Crumbs,{Structured} from '../../../components/Crumbs';
import ProductPanel from '../../../components/ProductPanel';
import ProductTabs from '../../../components/ProductTabs';
import BuilderContent from '../../../components/BuilderContent';
import Card from '../../../components/Card';
import design from '../../../data/design.json';

export const revalidate=60;
export async function generateStaticParams(){return (await products()).map(p=>({slug:p.slug}))}

const summary=p=>p.seo.description||textOf(p.short||p.description).slice(0,160);
export async function generateMetadata({params}){
  const p=await findSlug((await params).slug);
  if(!p)return {};
  const description=summary(p);
  return {title:p.seo.title||p.name,description,alternates:{canonical:url(p)},
    openGraph:{title:p.name,description,url:absolute(url(p)),images:p.images.slice(0,1).map(i=>absolute(i.src))}};
}
// JSON-LD never carries empty values: drop them instead.
const compact=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)));
const itemCondition={new:'NewCondition',used:'UsedCondition',refurbished:'RefurbishedCondition'};

export default async function Page({params}){
  const p=await findSlug((await params).slug);if(!p)notFound();
  const details=design.products[p.ref]||{},reviews=details.reviews||[];
  const related=listings((await products()).filter(r=>r.id!==p.id&&(!p.family||r.family?.id!==p.family.id)&&r.categories.some(c=>p.categories.some(d=>d.slug===c.slug)))).slice(0,4);
  const specs={...p.specs,...(p.brand?{Marke:p.brand}:{}),...(p.mpn?{MPN:p.mpn}:{})};
  const sections=[
    {title:'Beschreibung',content:<>{p.short&&<div dangerouslySetInnerHTML={{__html:p.short}}/>}{p.description&&<div dangerouslySetInnerHTML={{__html:p.description}}/>}<Link href="/container-masse/">Außenmaße mit anderen Modellen vergleichen</Link></>},
    {title:'Zusätzliche Informationen',content:<><dl className="facts">{Object.entries(specs).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{p.categories.map(c=><Link className="chip" href={'/product-category/'+c.slug+'/'} key={c.slug}>{c.name}</Link>)}</>},
    {title:'Rezensionen ('+reviews.length+')',content:reviews.length?reviews.map((r,i)=><blockquote key={i}><strong>{r.name}</strong> · {r.rating}/5 · <time dateTime={r.date}>{new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date))}</time><p>{r.text}</p></blockquote>):<p>Es gibt noch keine Rezensionen.</p>},
    {title:'Versand & Lieferung',content:<><BuilderContent blocks={design.pages['product-shipping']}/><Link href="/versandbedingungen/">Versandbedingungen und Lieferkosten</Link></>},
    ...(details.tabs||[]).map(t=>({title:t.title,content:<div dangerouslySetInnerHTML={{__html:t.html}}/>}))
  ];
  const category=p.categories[0];
  const product=compact({'@context':'https://schema.org','@type':'Product',name:p.name,description:textOf(p.description||p.short).slice(0,5000),
    image:p.images.map(i=>absolute(i.src)),sku:p.sku,mpn:p.mpn,gtin:p.gtin,category:p.googleCategory,
    brand:p.brand?{'@type':'Brand',name:p.brand}:null,
    offers:compact({'@type':'Offer',url:absolute(url(p)),priceCurrency:p.currency,price:(Math.round(p.price*1.19)/100).toFixed(2),
      availability:'https://schema.org/'+(p.available?'InStock':'OutOfStock'),
      itemCondition:itemCondition[p.conditionCode]?'https://schema.org/'+itemCondition[p.conditionCode]:null})});
  const trail=[['Geschäft','/geschaft/'],...(category?[[category.name,'/product-category/'+category.slug+'/']]:[]),[p.name,url(p)]];
  return <div className="wp-product-page"><div className="wp-wrap"><Crumbs items={trail}/><ProductPanel p={p} key={p.id}/><ProductTabs sections={sections}/><h2>Ähnliche Produkte</h2><div className="grid">{related.map(r=><Card p={r} key={r.id}/>)}</div></div><Structured data={product}/></div>;
}
