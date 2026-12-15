'use client';
import ProductGallery from './ProductGallery';
import Link from 'next/link';
import Form from 'next/form';
import {useState,useEffect} from 'react';import {useRouter} from 'next/navigation';import {ClipboardList, ShoppingCart, Heart, Check} from 'lucide-react';import {addItem} from '../lib/cart';import {euro,url} from '../lib/shared.mjs';
export default function ProductPanel({p}){
 const router=useRouter();const [index,select]=useState(0),[qty,setQty]=useState(1),[error,setError]=useState(''),[saved,save]=useState(false);
 useEffect(()=>{try{save(JSON.parse(localStorage.getItem('hahn-wishes')||'[]').includes(p.id))}catch{}},[p.id]);
 function wish(){const list=JSON.parse(localStorage.getItem('hahn-wishes')||'[]');localStorage.setItem('hahn-wishes',JSON.stringify(saved?list.filter(n=>n!==p.id):[...list,p.id]));save(!saved)}
 function buy(){if(!Number.isInteger(qty)||qty<1||qty>99){setError('Bitte wählen Sie eine Menge zwischen 1 und 99.');return}
 try{addItem({id:p.id,qty});router.push('/kasse/')}catch(e){setError(e.message)}}
 // A family member is its own product page; choosing another one navigates there.
 const family=p.family;
 return <div className="detail"><ProductGallery images={p.images} name={p.name} index={index} select={select} discount={p.regular>p.price?Math.round(100*(1-p.price/p.regular)):0}/>
 <Form id="product-quote" action="/angebot/" className="buy"><input type="hidden" name="id" value={p.id}/><div className="eyebrow"><i/>{p.size?p.size+' Fuß · ':''}{p.type||'Seecontainer'}</div><h1>{p.name}</h1><p className="byline">{p.sku?'Art.-Nr. '+p.sku+' · ':''}<span>{p.available?'Online bestellbar':'Derzeit nicht verfügbar'}</span></p>
 {family&&<label>{family.axis.length===1?family.axis[0]:'Ausführung'}<select value={p.slug} onChange={e=>router.push(url({slug:e.target.value}))}>{family.options.map(o=><option key={o.slug} value={o.slug}>{o.label}</option>)}</select></label>}
 <div className="price"><strong>{euro(p.price)}</strong> netto {p.regular>p.price&&<del>{euro(p.regular)}</del>}<small>{euro(Math.round(p.price*1.19))} inkl. 19 % MwSt., zzgl. Lieferung</small></div>
 <label className="qty">Menge<input name="qty" type="number" min="1" max="99" required value={qty} onChange={e=>setQty(e.target.value===''?'':Number(e.target.value))}/></label>
 <div className="product-actions">
   <button type="submit" className="btn accent"><ClipboardList size={20} aria-hidden="true"/>Angebot anfordern</button>
   <button type="button" className="btn navy" disabled={!p.available} onClick={buy}><ShoppingCart size={20} aria-hidden="true"/>In den Warenkorb</button>
 </div>{error&&<p role="alert">{error}</p>}
 <p>Nach Ihrer Bestellung beschaffen wir den Container über einen Lieferpartner.</p><p className="deliveryline"><Check size={16}/> Standardlieferung in Deutschland mit Entladung</p><Link href="/versandbedingungen/">Lieferbedingungen ansehen</Link><button type="button" className="wish" onClick={wish}><Heart size={16} fill={saved?'currentColor':'none'}/>{saved?'Auf der Wunschliste':'Auf die Wunschliste'}</button></Form></div>
}
