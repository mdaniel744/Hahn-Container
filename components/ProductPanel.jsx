'use client';
import ProductGallery from './ProductGallery';
import Link from 'next/link';
import Form from 'next/form';
import {useState,useEffect} from 'react';import {useRouter} from 'next/navigation';import {ShoppingCart, Heart, Check} from 'lucide-react';import {addItem} from '../lib/cart';import {euro} from '../lib/shared.mjs';
export default function ProductPanel({p}){
 const router=useRouter();const [variant,choose]=useState(p.variants[0]?.id||0),[index,select]=useState(0),[qty,setQty]=useState(1),[error,setError]=useState(''),[saved,save]=useState(false);
 const unit=p.variants.find(v=>v.id===variant)||p;
 useEffect(()=>{try{save(JSON.parse(localStorage.getItem('hahn-wishes')||'[]').includes(p.id))}catch{}},[p.id]);
 function wish(){const list=JSON.parse(localStorage.getItem('hahn-wishes')||'[]');localStorage.setItem('hahn-wishes',JSON.stringify(saved?list.filter(n=>n!==p.id):[...list,p.id]));save(!saved)}
 function buy(){if(!Number.isInteger(qty)||qty<1||qty>99){setError('Bitte wählen Sie eine Menge zwischen 1 und 99.');return}
 try{addItem({id:p.id,variant,qty});router.push('/kasse/')}catch(e){setError(e.message)}}
 return <div className="detail"><ProductGallery images={p.images} name={p.name} index={index} select={select} discount={unit.regular>unit.price?Math.round(100*(1-unit.price/unit.regular)):0}/>
 <Form id="product-quote" action="/angebot/" className="buy"><input type="hidden" name="id" value={p.id}/><div className="eyebrow"><i/>{p.size?p.size+' Fuß · ':''}{p.type||'Seecontainer'}</div><h1>{p.name}</h1><p className="byline">{p.sku?'Art.-Nr. '+p.sku+' · ':''}<span>{p.available&&unit.available?'Auf Lager':'Derzeit nicht verfügbar'}</span></p>
 {p.variants.length>0&&<label>Ausführung<select name="variant" value={variant} onChange={e=>{const v=p.variants.find(v=>v.id===+e.target.value);choose(v.id);let ix=p.images.findIndex(im=>im.src===v.image);if(ix>=0)select(ix)}}>{p.variants.map(v=><option key={v.id} value={v.id}>{v.label}{!v.available?' – nicht verfügbar':''}</option>)}</select></label>}
 <div className="price"><strong>{euro(unit.price)}</strong> netto {unit.regular>unit.price&&<del>{euro(unit.regular)}</del>}<small>{euro(Math.round(unit.price*1.19))} inkl. 19 % MwSt., zzgl. Lieferung</small></div>
 <label className="qty">Menge<input name="qty" type="number" min="1" max="99" required value={qty} onChange={e=>setQty(e.target.value===''?'':Number(e.target.value))}/></label>
 <div className="actions"><button type="submit" className="btn red">Angebot anfordern </button><button type="button" className="btn white" disabled={!p.available||!unit.available} onClick={buy}>In den Warenkorb <ShoppingCart size={16}/></button></div>{error&&<p role="alert">{error}</p>}
 <p className="deliveryline"><Check size={16}/> Standardlieferung in Deutschland mit Entladung</p><Link href="/versandbedingungen/">Lieferbedingungen ansehen</Link><button type="button" className="wish" onClick={wish}><Heart size={16} fill={saved?'currentColor':'none'}/>{saved?'Auf der Wunschliste':'Auf die Wunschliste'}</button></Form></div>
}