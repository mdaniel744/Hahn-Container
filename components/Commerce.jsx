'use client';
import {useEffect,useState,useRef} from 'react';import Link from 'next/link';import {useRouter} from 'next/navigation';import {Trash2} from 'lucide-react';
import {readEnquiry,saveEnquiry} from '../lib/enquiry';
import {readCart,saveCart} from '../lib/cart';import {amounts,euro,url} from '../lib/shared.mjs';
import QuoteWorkspace from './QuoteWorkspace';
const newAddress={first:'',last:'',company:'',email:'',phone:'',street:'',number:'',postcode:'',city:'',country:'DE',access:'standard',notes:''};
function Totals({lines}){const t=amounts(lines);return <dl className="totals"><div><dt>Warenwert netto</dt><dd>{euro(t.net)}</dd></div><div><dt>Lieferung & Entladung netto</dt><dd>{t.shipping?euro(t.shipping):'Kostenlos'}</dd></div><div><dt>19 % MwSt.</dt><dd>{euro(t.vat)}</dd></div><div className="total"><dt>Gesamt brutto</dt><dd>{euro(t.gross)}</dd></div></dl>}
function Address({a,set}){function field(key,title,auto,required=true,type='text'){return <label>{title}{required?' *':''}<input name={key} autoComplete={auto} type={type} required={required} maxLength="160" value={a[key]} onChange={e=>set({...a,[key]:e.target.value})} pattern={key==='postcode'&&a.country==='DE'?'[0-9]{5}':undefined}/></label>}
 return <><section className="address-block"><h2>Kontaktdaten</h2><div className="fields">{field('first','Vorname','given-name')}{field('last','Nachname','family-name')}{field('company','Firma (optional)','organization',false)}{field('phone','Telefon','tel',true,'tel')}{field('email','E-Mail','email',true,'email')}</div></section><section className="address-block"><h2>Lieferadresse</h2><div className="fields">{field('street','Straße','address-line1')}{field('number','Hausnummer','address-line2')}{field('postcode','Postleitzahl','postal-code')}{field('city','Ort','address-level2')}<label>Land *<select value={a.country} name="country" onChange={e=>set({...a,country:e.target.value})}><option value="DE">Deutschland</option><option value="AT">Österreich</option><option value="CH">Schweiz</option><option value="NL">Niederlande</option><option value="BE">Belgien</option><option value="FR">Frankreich</option><option value="LU">Luxemburg</option><option value="other">Anderes Land (bitte unten angeben)</option></select></label>{a.country==='other'&&field('otherCountry','Lieferland','country-name')}</div></section><section className="address-block"><h2>Zufahrt und Entladung</h2>
 <label>Lieferstelle *<select name="access" value={a.access} onChange={e=>set({...a,access:e.target.value})}><option value="standard">Festland, frei zugänglich und ebene Stellfläche</option><option value="special">Insel, schwierige Zufahrt oder Sonderentladung</option></select></label><label>Hinweise zur Anlieferung<textarea name="notes" rows="3" maxLength="1600" placeholder="Zufahrtsbreite, Stellfläche oder gewünschter Termin" value={a.notes} onChange={e=>set({...a,notes:e.target.value})}/></label></section></>}
export default function Commerce({mode,catalog,initial={}}){
 const quote=mode==='quote',cart=mode==='cart',router=useRouter();
 const sourceId=Number(initial.id)||0,sourceVariant=Number(initial.variant)||0;
 const sourceQty=Math.max(1,Math.min(99,Math.trunc(Number(initial.qty)||1)));
 const fromCart=initial.cart==='1';
 const sourceItem=quote && sourceId ? catalog.find(p=>p.id===sourceId) : null;
 const selectedVariant=sourceItem?.variants.find(v=>v.id===sourceVariant)?.id || sourceItem?.variants[0]?.id || 0;
 const [rows,setRows]=useState(()=>sourceItem?[{id:sourceId,variant:selectedVariant,qty:sourceQty}]:[]),[ready,setReady]=useState(false),[a,setAddress]=useState({...newAddress,otherCountry:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[payment,setPayment]=useState('sepa'),[approval,setApproval]=useState('');const lock=useRef(false);
 useEffect(()=>{
   let data=readCart();
   if(quote && !fromCart){
     data=readEnquiry();
     if(sourceItem){
       const seed={id:sourceId,variant:selectedVariant,qty:sourceQty};
       data=[seed,...data.filter(r=>r.id!==seed.id || r.variant!==seed.variant)];
     }
   }
   if(quote){
     saveEnquiry(data);
     // Consume the deep link once. Refreshes now restore the shopper's edited draft.
     if(sourceId||fromCart)window.history.replaceState(window.history.state,'','/angebot/');
   }
   setRows(data);setReady(true);
   try{const old=JSON.parse(sessionStorage.getItem('hahn-address')||'null');if(old)setAddress({...newAddress,otherCountry:'',...old})}catch{}
 },[mode,sourceId,sourceVariant,sourceQty,fromCart]);
 function address(next){setAddress(next);sessionStorage.setItem('hahn-address',JSON.stringify(next))}
 function change(next){setError('');setRows(next);if(quote)saveEnquiry(next);else saveCart(next)}
 const decorated=rows.map((r,i)=>{const p=catalog.find(p=>p.id===r.id),v=p?.variants.find(v=>v.id===r.variant),unit=p?.variants.length?v:p;return {...r,i,p,v,price:unit?.price||0,valid:!!(p?.available&&unit?.available)}});
 const special=a.country!=='DE'||a.access!=='standard';
 function updateLine(i,patch){change(rows.map((r,j)=>i===j?{...r,...patch}:r))}
 async function send(e){e.preventDefault();if(lock.current)return;setError('');
 if(a.country==='other'&&!a.otherCountry.trim()){setError('Bitte geben Sie das Lieferland an.');return}
 lock.current=true;setBusy(true);
 try{const form={kind:mode,lines:rows,customer:{...a,country:a.country==='other'?a.otherCountry:a.country},payment:quote?null:payment};
 const intent=JSON.stringify(form),scope='hahn-intent-'+mode;let previous=JSON.parse(sessionStorage.getItem(scope)||'null');
 if(previous?.intent!==intent){previous={intent,key:crypto.randomUUID()};sessionStorage.setItem(scope,JSON.stringify(previous))}
 const response=await fetch('/api/vorgang/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...form,approval:payment==='invoice'?approval:undefined,key:previous.key})});const result=await response.json();if(!response.ok)throw Error(result.error);
 sessionStorage.setItem('hahn-last','/bestaetigung/'+result.token+'/');
 if(quote){saveEnquiry([]);sessionStorage.removeItem('hahn-quote-step')}else saveCart([]);sessionStorage.removeItem('hahn-address');sessionStorage.removeItem(scope);router.replace('/bestaetigung/'+result.token+'/');
 }catch(e){setError(e.message||'Bitte versuchen Sie es erneut.');setBusy(false);lock.current=false}}
 if(quote)return <QuoteWorkspace catalog={catalog} rows={rows} lines={decorated} change={change} initialDetails={Boolean(sourceId||fromCart)} busy={busy} error={error} onSubmit={send}><Address a={a} set={address}/></QuoteWorkspace>;
 if(!ready)return <p>Wird geladen …</p>;
 if(!quote&&!rows.length)return <div className="empty"><h2>Ihr Warenkorb ist gegenwärtig leer.</h2><p>Bevor Sie zur Kasse gehen, müssen Sie einige Produkte in Ihren Warenkorb legen. Auf unserer Seite „Produkte“ finden Sie viele interessante Produkte.</p><Link href="/geschaft/" className="btn red">Container ansehen </Link></div>;
 const list=<div className="order-list">{decorated.map(({i,id,variant,qty,p,v,price,valid})=><div className="order-line" key={i}>{p?.images[0]&&<img alt="" src={p.thumb||p.images[0].preview||p.images[0].src}/>}<div>{p?<Link href={url(p)}>{p.name}</Link>:'Artikel nicht mehr im Sortiment'}{p?.variants.length>0&&<select aria-label="Variante" value={variant} onChange={e=>updateLine(i,{variant:+e.target.value})}>{p.variants.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>}<small>{euro(price)} netto / Stück</small>{!valid&&<b>Derzeit nicht bestellbar</b>}<div className="row"><label>Menge <input aria-label="Menge" type="number" min="1" max="99" required value={qty} onChange={e=>{const n=+e.target.value;if(n>=1&&n<=99)updateLine(i,{qty:n})}}/></label><button type="button" className="icon" aria-label="Artikel entfernen" onClick={()=>change(rows.filter((_,j)=>j!==i))}><Trash2 size={17}/></button></div></div></div>)}</div>;
 if(cart)return <div className="checkout-layout"><section>{list}</section><aside className="summary"><h2>Zusammenfassung</h2><p>Standardlieferung innerhalb Deutschlands</p><Totals lines={decorated}/><Link className="btn red full" href="/kasse/">Zur Kasse </Link><Link href="/angebot/?cart=1">Angebot für Warenkorb anfordern</Link></aside></div>;
 return <form onSubmit={send} className="checkout-layout"><section className="form"><Address a={a} set={address}/>{!quote&&<><h2>Zahlungsart</h2><div className="payment"><fieldset className="payment-choices" aria-label="Zahlung auswählen">
    <label><input type="radio" name="payment" value="sepa" checked={payment==='sepa'} onChange={()=>setPayment('sepa')}/>
      <span>SEPA-Banküberweisung · Vorkasse</span><img src="/media/sepa-en-de.webp" width="288" height="121" alt=""/></label>
    <label><input type="radio" name="payment" value="invoice" checked={payment==='invoice'} onChange={()=>setPayment('invoice')}/>
      <span>B2B-Rechnung mit Vertriebsfreigabe</span></label>
  </fieldset>{payment==='invoice'?<label>Einmaliger Freigabecode<input required value={approval} onChange={e=>setApproval(e.target.value)}/><small>Zahlungsziel: 7 Tage netto ab Rechnungsdatum.</small></label>:<p>Die Bankverbindung wird mit der Proforma-Rechnung mitgeteilt. Diese lokale Testbestellung löst keine Zahlung aus.</p>}</div></>}</section>
 <aside className="summary"><h2>Ihre Bestellung</h2>{list}{!special?<Totals lines={decorated}/>:<p>Für dieses Lieferziel ist ein individuelles Angebot erforderlich. Ihre Adressdaten werden übernommen.</p>}
 {error&&<p role="alert" className="error">{error}</p>}{!quote&&special?<Link className="btn red full" href="/angebot/?cart=1">Lieferangebot anfordern</Link>:<button className="btn red full" disabled={busy||!rows.length||(!quote&&decorated.some(r=>!r.valid))}>{busy?'Wird gespeichert …':'Testbestellung aufgeben'} </button>}
 {!quote&&<Link href="/warenkorb/">Warenkorb bearbeiten</Link>}</aside></form>
}