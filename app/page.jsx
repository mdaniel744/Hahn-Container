import Link from 'next/link';
import Form from 'next/form';
import HeroPhoto from '../components/HeroPhoto';
import Image from 'next/image';
import {Search, PackageCheck, ShieldCheck, Award, Ruler, Layers3} from 'lucide-react';
import { catalog, listings, inCategory } from '../lib/catalog.mjs';
import { tileData } from '../lib/tile.mjs';
import { Offers, Highlights } from '../components/ProductShelves';
import {displaySrc} from '../lib/pictures.mjs';
import design from '../data/design.json';

export const revalidate = 60;
export const metadata = { alternates: { canonical: '/' } };

const categoryNames = {
  'OFFENER SEITEN CONTAINER': 'Offene Seitencontainer',
  '20Fuß CONTAINER': '20-Fuß-Container',
  '10Fuß Container': '10-Fuß-Container',
  '40Fuß CONTAINER': '40-Fuß-Container',
  'Gebraucht SEECONTAINER': 'Gebrauchte Seecontainer'
};
const principles = [PackageCheck, ShieldCheck, Award];

function SectionTitle({ data }) {
  return <div className="wp-section-title">
    {data.subtitle && <p>{data.subtitle}</p>}
    <h2>{data.title}</h2>
    {data.after_title && <div>{data.after_title}</div>}
  </div>;
}

export default async function Home() {
  const h = design.home;
  const {products: list, categories} = await catalog();
  const tiles = listings(list).map(p => tileData(p, design.products[p.ref]));
  // Featured categories lead the grid; with none featured, all categories show, in dashboard order.
  const featured = categories.filter(c => c.featured);
  const grid = (featured.length ? featured : categories).map(c => ({...c,
    picture: c.image || h.categories.find(d => d.slug === c.slug)?.picture}));
  const sizes = [...new Set(list.map(p => p.size).filter(Boolean))].sort((a,b) => Number(a)-Number(b));
  const conditions = [...new Set(list.flatMap(p => (p.condition || '').split(', ')).filter(Boolean))];
  const heroLines = h.hero.title === 'NEUE UND GEBRAUCHTE VERSANDCONTAINER IN DEUTSCHLAND KAUFEN'
    ? ['Neue und gebrauchte', 'Versandcontainer', 'in Deutschland kaufen'] : [h.hero.title];
  const title = h.titles[0];
  return <div className="home-page">
    <section className="port-hero">
      <HeroPhoto><Image src="/media/hero.webp" alt="Portalkran und Seecontainer auf dem Containerterminal" fill sizes="(max-width: 700px) 100vw, 64vw" preload/></HeroPhoto>
      <div className="wp-wrap port-inner">
        <div className="port-copy">
          <h1>{heroLines.map((line,i) => <span key={line}>{i > 0 && ' '}{line}</span>)}</h1>
          <div className="port-actions"><Link className="wp-button hero-primary" href="/geschaft/">{h.hero.button}</Link>
            <Link className="hero-secondary" href="/angebot/">Angebot anfordern </Link></div>
        </div>
      </div>
    </section>
    <div className="wp-wrap dock-wrap"><Form className="search-dock" action="/geschaft/" aria-label={h.finder.label}>
      <label className="dock-field dock-query"><span><Search/>{h.finder.label}</span><input name="q" type="search" placeholder="Typ, Farbe oder Artikelnummer" aria-label="Container suchen"/></label>
      <label className="dock-field"><span><Ruler/>Größe</span><select name="size" aria-label="Containergröße"><option value="">Alle Größen</option>{sizes.map(s=><option key={s} value={s+' Fuß'}>{s} Fuß</option>)}</select></label>
      <label className="dock-field"><span><Layers3/>Zustand</span><select name="condition"><option value="">Alle Zustände</option>{conditions.map(c=><option value={c} key={c}>{c}</option>)}</select></label>
      <button className="wp-button">Container finden </button>
    </Form></div>
    <section className="wp-wrap wp-categories">
      <div className="category-head"><div className="wp-section-title"><h2>{title.title === 'VERSANDKONTAINER-KATEGORIEN' ? 'Versandcontainer-Kategorien' : title.title}</h2><div>{title.after_title}</div></div>
        <Link className="inline-route" href="/geschaft/">Alle Container </Link></div>
      <div className="wp-mosaic">{grid.map(c=><Link key={c.slug} href={'/product-category/'+c.slug+'/'}>
        <div className="category-photo">{c.picture&&<Image src={c.picture.src} alt={c.picture.alt||c.name} fill sizes="(max-width: 700px) 62vw, (max-width: 950px) 29vw, 225px"/>}</div>
        <div className="category-label"><span>{listings(list.filter(p=>inCategory(p,c.slug))).length} Produkte</span><h3>{categoryNames[c.name] || c.name}</h3></div>
      </Link>)}</div>
    </section>
    <section className="wp-wrap field-guide"><div><h2>{h.finder.title}</h2></div><div><p>{h.finder.body.replace('in der Suchleiste unten', 'in der Containersuche')}</p><Link href="/container-masse/" className="inline-route">Containermaße vergleichen </Link></div></section>
    <section className="home-consult"><div className="wp-wrap"><SectionTitle data={h.titles[1]}/><Link href="/angebot/" className="wp-button">Angebot anfordern </Link></div></section>
    <div className="wp-wrap wp-promo-layout"><aside className="wp-banners">{h.banners.map(b=><Link href={b.href} key={b.href}><img src={displaySrc(b.picture)} decoding="async" alt="" loading="lazy"/><div><h3>{b.title}</h3><p>{b.body}</p><span>{b.button} </span></div></Link>)}</aside><Offers catalog={tiles}/></div>
    <section id="container-zum-verkaufen" className="wp-sales"><div className="wp-wrap"><SectionTitle data={h.titles[2]}/><Highlights catalog={tiles}/></div></section>
    <section className="wp-home-band wp-sustainable"><div className="wp-wrap"><div><SectionTitle data={h.titles[3]}/><div className="wp-principles">{h.principles.map((p,i)=>{const Icon=principles[i] || PackageCheck;return <div key={p.title}><Icon aria-hidden="true"/><h3>{p.title}</h3><p>{p.body}</p></div>})}</div><Link href="/geschaft/" className="wp-button">Besuchen Sie das Depot </Link></div><img src={displaySrc(h.sustainabilityPhoto)} decoding="async" alt="Seecontainer aus dem Sortiment von Hahn Container" loading="lazy"/></div></section>
  </div>;
}
