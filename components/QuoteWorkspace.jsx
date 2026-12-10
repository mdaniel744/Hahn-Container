'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Plus, Trash2 } from 'lucide-react';
import { euro } from '../lib/shared.mjs';
import Crumbs from './Crumbs';
import {readEnquiry} from '../lib/enquiry';
import QuotePicker from './QuotePicker';
import {itemKey,quoteOptions,quoteSelection} from '../lib/quote-options.mjs';
import {thumbSrc} from '../lib/pictures.mjs';

export default function QuoteWorkspace({ catalog, rows, lines, change, initialDetails, children, onSubmit, busy, error }) {
  const [step, setStep] = useState(initialDetails ? 2 : 1);
  const options=useMemo(()=>quoteOptions(catalog),[catalog]);
  const optionMap=useMemo(()=>new Map(options.map(o=>[o.key,o])),[options]);
  const [draftEdits,setDraftEdits]=useState(null);
  const draft=draftEdits ?? (rows.length ? rows.map((r,i)=>({slot:'line-'+i,choice:itemKey(r.id,r.variant),quantity:r.qty})) : [{slot:'first',choice:'',quantity:1}]);
  const selection=quoteSelection(draft,optionMap);
  function updateDraft(next) {
    setDraftEdits(next);
    const result=quoteSelection(next,optionMap);
    if(!result.error)change(result.lines);
  }
  const focusTarget = useRef(null);
  const current = rows.length ? step : 1;
  const total = rows.reduce((n,r)=>n+r.qty,0);
  const net = lines.reduce((n,l)=>n+l.qty*l.price,0);
  useEffect(()=>{
    if(initialDetails) {
      setStep(2);
      sessionStorage.setItem('hahn-quote-step','2');
    } else if(readEnquiry().length && sessionStorage.getItem('hahn-quote-step')==='2')setStep(2);
  },[initialDetails]);
  function go(to) {
    sessionStorage.setItem('hahn-quote-step',String(to));
    if(to===2)setDraftEdits(null);
    setStep(to);
    requestAnimationFrame(() => {
      focusTarget.current?.focus({preventScroll:true});
      focusTarget.current?.scrollIntoView({block:'start'});
    });
  }
  function edit(i,patch) {
    const next=rows.map((r,j)=>j===i?{...r,...patch}:r);
    if(patch.variant!==undefined) {
      const other=next.findIndex((r,j)=>j!==i&&r.id===next[i].id&&r.variant===patch.variant);
      if(other>=0) {
        const combined=next[i].qty+next[other].qty;
        if(combined>99)return;
        next[other]={...next[other],qty:combined};next.splice(i,1);
      }
    }
    change(next);
  }
  function remove(i){
    if(rows.length===1){setStep(1);sessionStorage.removeItem('hahn-quote-step');}
    change(rows.filter((_,j)=>j!==i));
  }
  return <div className={'quote-workspace'+(current===1?' quote-selecting':'')}>
    <div className="quote-heading"><Crumbs items={[['Angebotsanfrage','/angebot/']]}/><h1>Angebot anfordern</h1><p>Stellen Sie Ihre Container zusammen. Wir erstellen Ihr Angebot für Lieferung und Entladung am gewünschten Standort.</p></div>
    <nav className="quote-stepper" aria-label="Anfrageschritte"><button type="button" aria-current={current===1?'step':undefined} onClick={()=>go(1)}><span>{current===2?<Check size={14}/>:1}</span>Container auswählen</button><i aria-hidden="true"/><button type="button" disabled={!selection.complete} aria-current={current===2?'step':undefined} onClick={()=>go(2)}><span>2</span>Lieferung und Kontakt</button></nav>
    <div className="quote-columns">
      <div className="quote-main" ref={focusTarget} tabIndex={-1}>
        {current===2 && <button type="button" className="mobile-edit-selection" onClick={()=>go(1)}>{lines[0]?.p?.name} · {lines[0]?.qty} Stück{lines.length>1?' und weitere':''}<small>Auswahl bearbeiten</small></button>}
        {current===1?<QuotePicker options={options} draft={draft} selection={selection} update={updateDraft}/>:<form className="form quote-details" id="angebot-details" onSubmit={onSubmit}>{children}</form>}
      </div>
      {(current===1 || total>0) && <aside className="quote-summary quote-surface" aria-label="Ihre Auswahl">
        <div className="quote-section-head"><h2>Ihre Auswahl</h2>{!selection.error && total>0 && <span>{total} Stück</span>}</div>
        {current===1 && !selection.error ? <>
          {!lines.length && <p className="request-empty">Wählen Sie einen Container für Ihr Angebot.</p>}
          <ul className="quote-lines request-preview" aria-live="polite">{lines.map(({id,variant,qty,p,v,price})=>{
            const item=optionMap.get(itemKey(id,variant));
            return <li key={itemKey(id,variant)}><div className="quote-line-info">
              {p?.thumb && <img width="56" height="46" src={v?.image?thumbSrc({src:v.image}):p.thumb} alt=""/>}
              <div><strong>{qty} × {p?.name}</strong><small>{item?.color} · {euro(price)} netto / Stück</small>{item && !item.available && <small>Verfügbarkeit auf Anfrage</small>}</div>
            </div></li>;
          })}</ul>
        </> : current===1 ? <p className="request-empty">Bitte prüfen Sie Ihre Containerauswahl.</p> :
          <ul className="quote-lines">{lines.map(({i,id,p,qty,variant,price})=><li key={id+'-'+variant+'-'+i}>
            <div className="quote-line-info">{p?.thumb&&<img src={p.thumb} width="56" height="46" alt=""/>}<div><strong>{p?.name||'Artikel nicht mehr im Sortiment'}</strong><small>{euro(price)} netto / Stück</small></div></div>
            {p?.variants.length>0&&<label className="quote-variant">Ausführung<select aria-label="Variante" value={variant} onChange={e=>edit(i,{variant:Number(e.target.value)})}>{p.variants.map(u=><option key={u.id} value={u.id} disabled={rows.some((r,j)=>j!==i&&r.id===id&&r.variant===u.id&&qty+r.qty>99)}>{u.label}</option>)}</select></label>}
            <div className="quantity-row"><div className="quantity-step"><button type="button" disabled={qty<=1} onClick={()=>edit(i,{qty:qty-1})} aria-label="Menge verringern"><Minus size={14}/></button><input type="number" aria-label="Menge" min={1} max={99} value={qty} onChange={e=>{const q=Number(e.target.value);if(Number.isInteger(q)&&q>=1&&q<=99)edit(i,{qty:q});}}/><button type="button" disabled={qty>=99} aria-label="Menge erhöhen" onClick={()=>edit(i,{qty:qty+1})}><Plus size={14}/></button></div><button type="button" className="remove-line" aria-label={'Artikel entfernen: '+(p?.name||'Container')} onClick={()=>remove(i)}><Trash2 size={15}/></button></div>
          </li>)}</ul>}
          {total>0 && !selection.error && <><div className="quote-estimate"><span>Warenwert netto</span><strong>{euro(net)}</strong></div><p className="quote-freight">Lieferung, Entladung und MwSt. werden im Angebot ausgewiesen.</p></>}
        {current===2 && selection.error && <p role="alert" className="error">{selection.error}</p>}
        {error&&<p role="alert" className="error">{error}</p>}
        {current===1?<button type="button" className="btn red full" disabled={!selection.complete} onClick={()=>go(2)}>Weiter zur Lieferadresse</button>:<><button type="submit" form="angebot-details" className="btn red full" disabled={busy||!selection.complete}>{busy?'Anfrage wird gespeichert …':'Anfrage absenden'}</button><button className="edit-selection" type="button" onClick={()=>go(1)}>Containerauswahl bearbeiten</button></>}
      </aside>}
    </div>

  </div>;
}
