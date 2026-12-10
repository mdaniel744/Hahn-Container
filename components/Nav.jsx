'use client';
import ShopMenu from './ShopMenu';
import Form from 'next/form';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {ClipboardList, Heart, Menu, Phone, Search, ShoppingCart, Truck, X} from 'lucide-react';
import { readCart } from '../lib/cart';
import { readEnquiry } from '../lib/enquiry';
import { contact, euro, normalize } from '../lib/shared.mjs';

const links = [['Startseite','/'], ['Über uns','/uber-uns/'], ['Kontakt','/kontakt/'], ['FAQs','/faqs/']];

export default function Nav({categories, catalogue}) {
  const path = usePathname();
  const [panel, setPanel] = useState('');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [enquiry, setEnquiry] = useState([]);
  const header = useRef(null);
  const input = useRef(null);
  const opener = useRef(null);
  function toggle(name, event) {
    opener.current = event.currentTarget;
    setPanel(current => current === name ? '' : name);
  }
  function close() { setPanel(''); }
  useEffect(() => {
    const refresh = () => { setCart(readCart()); setEnquiry(readEnquiry()); };
    refresh();
    const events = ['storage', 'hahn-cart', 'hahn-enquiry'];
    events.forEach(name => window.addEventListener(name,refresh));
    return () => events.forEach(name => window.removeEventListener(name,refresh));
  }, []);
  useEffect(() => {setPanel('');setQuery('');}, [path]);
  useEffect(() => {
    if (!panel) return;
    if (panel === 'search') input.current?.focus();
    const onKey = e => {
      if (e.key !== 'Escape') return;
      const nested = panel === 'menu-categories';
      setPanel(nested ? 'menu' : '');
      const button = panel === 'menu' ? header.current?.querySelector('.phone-menu') : opener.current;
      requestAnimationFrame(() => button?.focus());
    };
    const onPointer = e => {if (!header.current?.contains(e.target)) setPanel('');};
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {window.removeEventListener('keydown',onKey);window.removeEventListener('pointerdown',onPointer);};
  }, [panel]);
  const words = normalize(query).trim().split(/\s+/).filter(Boolean);
  const matches = words.length ? catalogue.filter(p => words.every(w=>normalize(p.name+' '+(p.sku||'')).includes(w))).slice(0,4) : [];
  const productPage = catalogue.some(p=>path==='/product/'+p.slug+'/' || path==='/product/'+p.slug);
  function quoteControl(className, children, label) {
    return productPage
      ? <button type="submit" form="product-quote" className={className} aria-label={label} onClick={close}>{children}</button>
      : <Link href="/angebot/" className={className} aria-label={label} onClick={close}>{children}</Link>;
  }
  const quantity = cart.reduce((sum,line)=>sum+line.qty,0);
  const link = ([name,href]) => <Link key={href} href={href} aria-current={path===href?'page':undefined} onClick={close}>{name}</Link>;
  return <header className="site-head" ref={header}>
    <div className="utility"><div className="wp-wrap"><span>Suchen Sie nach Neu- oder Gebrauchtware? Wir haben das Richtige für Sie.</span><div>
      <Link href="/versandbedingungen/"><Truck size={14}/> Versand &amp; Lieferung</Link><a href="tel:+4915215260636"><Phone size={13}/>{contact.phone}</a></div></div></div>
    <div className="wp-wrap head-row">
      <Link className="brandmark" href="/" aria-label="Hahn Container Startseite" onClick={close}><img className="header-logo" src="/media/wordmark.webp" width="290" height="110" alt=""/></Link>
      <nav aria-label="Hauptnavigation" className={'main-links '+(panel.startsWith('menu')?'open':'')}>
        {link(links[0])}<ShopMenu categories={categories} panel={panel} setPanel={setPanel} path={path} opener={opener}/>
        {links.slice(1).map(link)}
        <div className="mobile-categories"><Link href="/wunschliste/" onClick={close}>Wunschliste</Link>{quoteControl('menu-quote','Angebot anfordern')}</div>
      </nav>
      <div className="head-actions">
        <button className="head-icon" aria-label="Suchen" aria-expanded={panel==='search'} onClick={e=>toggle('search',e)}>{panel==='search'?<X size={20}/>:<Search size={20}/>}</button>
        <button className="head-icon basket-icon" aria-label={'Warenkorb, '+quantity+' Stück'} aria-expanded={panel==='cart'} onClick={e=>toggle('cart',e)}><ShoppingCart size={20}/>{quantity>0&&<b>{quantity}</b>}</button>
        {quoteControl('wp-button nav-offer','Angebot anfordern')}
        <button className="head-icon phone-menu" aria-label="Menü" aria-expanded={panel.startsWith('menu')} onClick={e=>{if(panel.startsWith('menu'))close();else toggle('menu',e);}}>{panel.startsWith('menu')?<X/>:<Menu/>}</button>
      </div>
    </div>
    {panel==='search'&&<section className="head-pop search-pop" aria-label="Produktsuche"><div className="wp-wrap"><Form action="/geschaft/" className="instant-search" onSubmit={close}><Search size={22}/>
      <input ref={input} name="q" type="search" autoComplete="off" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Nach Produkten suchen" placeholder="Typ, Größe oder Artikelnummer suchen"/><button className="wp-button">Suchen </button></Form>
      {words.length>0&&<div className="search-hits" aria-live="polite">{matches.length?matches.map(p=><Link key={p.id} onClick={close} href={'/product/'+p.slug+'/'}><img src={p.photo} alt=""/><span>{p.name}<small>{p.variants.length?'ab ':''}{euro(p.price)} netto</small></span></Link>):<p>Keine passenden Produkte. Versuchen Sie eine andere Größe oder Bezeichnung.</p>}</div>}</div></section>}
    {panel==='cart'&&<aside className="wp-mini-cart" aria-label="Warenkorbübersicht"><div className="wp-drawer-heading"><h2>Warenkorb</h2><button className="head-icon" aria-label="Schließen" onClick={close}><X/></button></div>
      {cart.length?cart.map(line=>{const p=catalogue.find(x=>x.id===line.id);if(!p)return null;const v=p.variants.find(x=>x.id===line.variant);return <div className="wp-cart-row" key={line.id+'-'+line.variant}><img src={p.photo} alt=""/><div><Link onClick={close} href={'/product/'+p.slug+'/'}>{p.name}</Link>{v&&<small>{v.label}</small>}<small>{line.qty} × {euro(v?.price??p.price)} netto</small></div></div>}):<p>Es befinden sich keine Produkte im Warenkorb.</p>}
      <Link onClick={close} className="wp-button" href={cart.length?'/warenkorb/':'/geschaft/'}>{cart.length?'Warenkorb ansehen':'Zurück zum Shop'}</Link>{cart.length>0&&<Link onClick={close} href="/kasse/">Zur Kasse</Link>}<Link onClick={close} href="/wunschliste/"><Heart size={15}/> Wunschliste</Link><Link onClick={close} href="/mein-konto/">Mein Konto</Link></aside>}
    {!['/angebot/','/kasse/','/vertrieb/'].includes(path)&&quoteControl('wp-quote-float',<><ClipboardList size={20}/>{!productPage&&enquiry.length>0&&<b>{enquiry.reduce((n,l)=>n+l.qty,0)}</b>}</>,productPage?'Angebot für diesen Container anfordern':'Anfragekorb, '+enquiry.reduce((n,l)=>n+l.qty,0)+' Stück')}
  </header>;
}
