'use client';
import {useRef,useSyncExternalStore} from 'react';
import Link from 'next/link';
import {Search, X} from 'lucide-react';
import {normalize} from '../lib/shared.mjs';
import {facets,matchesFilters,valuesFor,friendly} from '../lib/facets.mjs';
import {FacetChoices,FacetSelect} from './FacetChoices';
import {ShopTile} from './ProductShelves';
import FilterPanel from './FilterPanel';

const popular = [10420,11156,10743,10724,10711,11819,11814,11810,11804,11794,11789,11779];
const priority = new Map(popular.map((id,i)=>[id,i]));
const labels = {q:'Suche',min:'Netto ab',max:'Netto bis',stock:'Auf Lager',offer:'Nur Angebote',...Object.fromEntries(facets)};

function subscribe(listener) {
  window.addEventListener('popstate',listener);
  window.addEventListener('hahn-catalog-change',listener);
  return ()=>{
    window.removeEventListener('popstate',listener);
    window.removeEventListener('hahn-catalog-change',listener);
  };
}
const currentSearch=()=>window.location.search;

export default function CatalogBrowser({entries,path,query,category,sizes,children}) {
  const searchString=useSyncExternalStore(subscribe,currentSearch,()=>new URLSearchParams(query).toString());
  const q=Object.fromEntries(new URLSearchParams(searchString));
  const search=useRef(null);
  const resultHeading=useRef(null);
  const words=normalize(q.q).trim().split(/\s+/).filter(Boolean);
  const primary=entries.filter(p=>words.every(w=>p.search.includes(w)) && (!q.offer || p.offer)
    && (!q.stock || p.available) && (!q.min || p.price>=Number(q.min)*100) && (!q.max || p.price<=Number(q.max)*100));
  const filters=Object.fromEntries(facets.map(([key,label])=>[label,q[key]]));
  const rows=primary.filter(p=>matchesFilters(p,filters));
  if(q.sort==='asc' || q.sort==='desc') rows.sort((a,b)=>(a.price-b.price)*(q.sort==='desc'?-1:1));
  else if(q.sort==='name') rows.sort((a,b)=>a.name.localeCompare(b.name,'de'));
  else if(!q.sort) rows.sort((a,b)=>(priority.get(a.id)??999)-(priority.get(b.id)??999));
  const limit=[9,12,18,24].includes(Number(q.limit)) ? Number(q.limit) : 12;
  const pages=Math.max(1,Math.ceil(rows.length/limit));
  const page=Math.min(pages,Math.max(1,parseInt(q.page)||1));
  const active=Object.keys(labels).filter(k=>q[k]);
  function href(changes,source=q) {
    const url=new URLSearchParams(source);
    if(!('page' in changes))url.delete('page');
    for(const [key,value] of Object.entries(changes)) value ? url.set(key,value) : url.delete(key);
    return path+(url.size?'?'+url:'');
  }
  function navigate(url) {
    if(url===location.pathname+location.search)return;
    window.history.pushState(null,'',url);
    window.dispatchEvent(new Event('hahn-catalog-change'));
  }
  function change(key,value) {
    navigate(href({q:search.current?.value.trim(),[key]:value},window.location.search));
  }
  function submit(e) {
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    navigate(href({q:form.get('q')?.trim(),min:form.get('min'),max:form.get('max')},window.location.search));
  }
  function follow(e,results=false) {
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button!==0)return;
    e.preventDefault();navigate(e.currentTarget.getAttribute('href'));
    if(results)resultHeading.current?.focus();
  }
  function facet(key,label) {
    const values=valuesFor(primary.filter(p=>matchesFilters(p,filters,label)),label);
    if(q[key] && !values.includes(q[key]))values.push(q[key]);
    if(!values.length)return null;
    const props={name:key,label,values,value:q[key]||'',onChange:v=>change(key,v)};
    return key==='size'||key==='color'
      ? <FacetChoices key={key} {...props} color={key==='color'}/>
      : <FacetSelect key={key} {...props}/>;
  }
  const otherFacets=facets.slice(4).map(([k,l])=>facet(k,l)).filter(Boolean);
  return <><div className="catalog-toolbar">
    <label className="catalog-query"><Search size={19}/><input key={q.q||''} ref={search} form="suche" type="search" name="q" defaultValue={q.q||''} aria-label="Suchbegriff" placeholder="Typ, Größe oder Artikelnummer suchen"/><button form="suche" type="submit" aria-label="Katalog durchsuchen"><Search size={17}/></button></label>
    <nav className="size-links" aria-label="Containergrößen">{sizes.map(slug=><Link key={slug} aria-current={category===slug?'page':undefined} href={'/product-category/'+slug+'/'}>{parseInt(slug)} Fuß</Link>)}</nav>
  </div>
  <div className="wp-shop-columns"><FilterPanel count={active.length}>
    <form id="suche" action={path} method="get" className="facet-form" onSubmit={submit}>
      {facets.slice(0,4).map(([k,l])=>facet(k,l))}
      {otherFacets.length>0 && <details className="facet-more" open={q.height||q.floor||q.cert?true:undefined}><summary>Weitere Merkmale</summary><div>{otherFacets}</div></details>}
      <details className="facet-more" open={q.min||q.max?true:undefined}><summary>Nettopreis</summary><div className="facet-prices">{[['min','Von (€)'],['max','Bis (€)']].map(([k,l])=><label key={k}>{l}<input key={q[k]||''} type="number" step=".01" min="0" name={k} defaultValue={q[k]}/></label>)}<button type="submit">Preis anwenden</button></div></details>
      <div className="facet-flags">{[['stock','Auf Lager'],['offer','Nur Angebote']].map(([k,l])=><label key={k}><input type="checkbox" name={k} value="1" checked={!!q[k]} onChange={e=>change(k,e.target.checked?'1':'')}/>{l}</label>)}</div>
      <label className="facet-select">Sortieren<select name="sort" value={q.sort||''} onChange={e=>change('sort',e.target.value)}><option value="">Nach Beliebtheit</option><option value="new">Neueste zuerst</option><option value="asc">Preis aufsteigend</option><option value="desc">Preis absteigend</option><option value="name">Name A–Z</option></select></label>
      <label className="facet-select">Anzeigen<select name="limit" value={limit} onChange={e=>change('limit',e.target.value)}>{[9,12,18,24].map(n=><option key={n}>{n}</option>)}</select></label>
      <noscript><button type="submit">Filter anwenden</button></noscript>
      {(active.length>0||q.sort||q.limit)&&<a href={path} onClick={follow} className="facet-reset">Filter zurücksetzen</a>}
      <button type="button" className="facet-see" onClick={()=>resultHeading.current?.focus()}>{rows.length} {rows.length===1?'Ergebnis':'Ergebnisse'} ansehen</button>
    </form>{children}
  </FilterPanel>
  <section className="catalog-results" aria-label="Suchergebnisse">
    <div ref={resultHeading} tabIndex={-1} className="results" role="status">{rows.length?'Ergebnisse '+((page-1)*limit+1)+'–'+Math.min(page*limit,rows.length)+' von '+rows.length:'Keine passenden Container gefunden.'}</div>
    {active.length>0&&<div className="active-filters">{active.map(k=><a href={href({[k]:''})} onClick={follow} key={k} aria-label={labels[k]+' entfernen'}>{labels[k]}{!['stock','offer'].includes(k)&&' · '+friendly(q[k])} <X size={13}/></a>)}</div>}
    <div className="grid">{rows.slice((page-1)*limit,page*limit).map(p=><ShopTile key={p.id} p={p}/>)}</div>
    {!rows.length&&<div className="no-matches"><Search size={29}/><p>Versuchen Sie einen anderen Suchbegriff oder entfernen Sie einen Filter.</p><a className="wp-button" href={path} onClick={follow}>Alle Container anzeigen</a></div>}
    {pages>1&&<nav className="pagination" aria-label="Ergebnisseiten">{Array.from({length:pages},(_,i)=><a key={i} aria-current={page===i+1?'page':undefined} href={href({page:String(i+1)})} onClick={e=>follow(e,true)}>{i+1}</a>)}</nav>}
  </section></div></>;
}