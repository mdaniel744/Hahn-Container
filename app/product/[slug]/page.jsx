import Link from 'next/link';
import {notFound} from 'next/navigation';
import {findSlug,products} from '../../../lib/db.mjs';
import {url,textOf} from '../../../lib/shared.mjs';
import Crumbs,{Structured} from '../../../components/Crumbs';
import ProductPanel from '../../../components/ProductPanel';
import ProductTabs from '../../../components/ProductTabs';
import BuilderContent from '../../../components/BuilderContent';
import Card from '../../../components/Card';
import design from '../../../data/design.json';

export async function generateMetadata({params}){
  const p=findSlug((await params).slug);
  return p?{title:p.seo.title||p.name,description:p.seo.description||textOf(p.short||p.description).slice(0,165),alternates:{canonical:url(p)},openGraph:{images:p.images.slice(0,1).map(i=>'https://hahncontainer.de'+i.src)}}:{};
}
export default async function Page({params}){
  const p=findSlug((await params).slug);if(!p)notFound();
  const details=design.products[p.id]||{},reviews=details.reviews||[];
  const items=p.variants.length?p.variants:[p],offers=items.map(v=>({'@type':'Offer',priceCurrency:'EUR',price:(Math.round(v.price*1.19)/100).toFixed(2),availability:'https://schema.org/'+(v.available&&p.available?'InStock':'OutOfStock'),url:'https://hahncontainer.de'+url(p)}));
  const related=products().filter(r=>r.id!==p.id&&r.categories.some(c=>p.categories.some(d=>d.slug===c.slug))).slice(0,4);
  const specs={...p.attributes,...Object.fromEntries(Object.entries(p.dimensions).map(([k,v])=>[(k==='Gewicht'?'Gewicht':'Außen'+k.toLowerCase()),v+(k==='Gewicht'?' kg':' cm')]))};
  const sections=[
    {title:'Beschreibung',content:<>{p.short&&<div dangerouslySetInnerHTML={{__html:p.short}}/>}{p.description&&<div dangerouslySetInnerHTML={{__html:p.description}}/>}<Link href="/container-masse/">Außenmaße mit anderen Modellen vergleichen</Link></>},
    {title:'Zusätzliche Informationen',content:<><dl className="facts">{Object.entries(specs).map(([k,v])=><div key={k}><dt>{{Color:'Farbe',Condition:'Zustand',Certification:'Zertifizierung','Floor Type':'Bodenart'}[k]||k}</dt><dd>{v}</dd></div>)}</dl>{p.categories.map(c=><Link className="chip" href={'/product-category/'+c.slug+'/'} key={c.slug}>{c.name}</Link>)}</>},
    {title:'Rezensionen ('+reviews.length+')',content:reviews.length?reviews.map((r,i)=><blockquote key={i}><strong>{r.name}</strong> · {r.rating}/5 · <time dateTime={r.date}>{new Intl.DateTimeFormat('de-DE',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date))}</time><p>{r.text}</p></blockquote>):<p>Es gibt noch keine Rezensionen.</p>},
    {title:'Versand & Lieferung',content:<><BuilderContent blocks={design.pages['product-shipping']}/><Link href="/versandbedingungen/">Versandbedingungen und Lieferkosten</Link></>},
    ...(details.tabs||[]).map(t=>({title:t.title,content:<div dangerouslySetInnerHTML={{__html:t.html}}/>}))
  ];
  return <div className="wp-product-page"><div className="wp-wrap"><Crumbs items={[[ 'Geschäft','/geschaft/'],[p.name,url(p)]]}/><ProductPanel p={p} key={p.id}/><ProductTabs sections={sections}/><h2>Ähnliche Produkte</h2><div className="grid">{related.map(r=><Card p={r} key={r.id}/>)}</div></div><Structured data={{'@context':'https://schema.org','@type':'Product',name:p.name,sku:p.sku||undefined,image:p.images.map(i=>'https://hahncontainer.de'+i.src),description:textOf(p.short||p.description).slice(0,500),offers}}/></div>;
}
