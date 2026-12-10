'use client';
import {useId} from 'react';
import {Plus,Trash2} from 'lucide-react';
import {compare} from '../lib/facets.mjs';
import {ralColors} from './FacetChoices';
import {euro} from '../lib/shared.mjs';

const names={'RAL 3020':'Verkehrsrot','RAL 5010':'Enzianblau','RAL 5013':'Kobaltblau','RAL 6007':'Flaschengrün',
  'RAL 7016':'Anthrazitgrau','RAL 7040':'Fenstergrau','RAL 9010':'Reinweiß'};
const colorLabel=code=>names[code]?names[code]+' ('+code+')':code;
const distinct=(options,field)=>[...new Set(options.map(o=>o[field]))].sort(compare);

const stages=[
  ['size','Größe'], ['type','Containertyp'], ['height','Bauhöhe'], ['condition','Zustand'], ['color','Farbe']
];

function ContainerRow({row,index,options,update,remove}) {
  const group=useId();
  const selected=options.find(o=>o.key===row.choice);
  const filters=row.filters ?? selected ?? {};
  let matches=options;
  const fields=[];
  for(const [key,label] of stages){
    const values=distinct(matches,key);
    fields.push({key,label,values});
    if(!filters[key])break;
    matches=matches.filter(o=>o[key]===filters[key]);
  }
  function choose(key,value){
    const next={};
    for(const [field] of stages){
      next[field]=field===key?value:filters[field];
      if(field===key)break;
    }
    const models=key==='color'?options.filter(o=>stages.every(([field])=>o[field]===next[field])):[];
    update({filters:next,choice:models.length===1?models[0].key:''});
  }
  return <fieldset className="request-row"><legend>Container {index+1}</legend>
    <div className="request-stages">{fields.map(({key,label,values})=>key==='type'
      ? <label key={key} className="request-type">{label}
          <select aria-label={label} value={filters[key]||''} onChange={e=>choose(key,e.target.value)}>
            <option value="">Containertyp wählen</option>{values.map(v=><option key={v}>{v}</option>)}
          </select>
        </label>
      : <fieldset key={key} className="request-choices"><legend>{label}</legend>
          <div>{values.map((v,i)=><label key={v}>
            <input type="radio" name={group+'-'+key} value={v} checked={filters[key]===v}
              autoFocus={row.added && key==='size' && i===0} onChange={()=>choose(key,v)}/>
            <span>{key==='color' && ralColors[v] && <i aria-hidden="true" style={{backgroundColor:ralColors[v]}}/>}{key==='color'?colorLabel(v):v}</span>
          </label>)}</div>
        </fieldset>
    )}</div>
    {filters.color && matches.length>1 && <label className="request-model">Modell
      <select aria-label="Modell" value={row.choice} onChange={e=>update({choice:e.target.value,filters})}>
        <option value="">Modell wählen</option>
        {matches.map(o=><option key={o.key} value={o.key}>{o.name} · Art.-Nr. {o.sku} · {euro(o.price)} netto</option>)}
      </select></label>}
    {row.choice && <label className="request-quantity">Stückzahl<input type="number" min="1" max="99" step="1" inputMode="numeric" value={row.quantity} onChange={e=>update({quantity:e.target.value})}/></label>}
    {remove && <button type="button" className="request-remove" onClick={remove} aria-label={'Container '+(index+1)+' entfernen'}><Trash2 size={15}/> Entfernen</button>}
  </fieldset>;
}

export default function QuotePicker({options,draft,update,selection}) {
  return <section className="picker-area request-builder" aria-labelledby="picker-title">
    <h2 id="picker-title">Container zusammenstellen</h2>
    {draft.map((row,i)=><ContainerRow key={row.slot} row={row} index={i} options={options}
      update={patch=>update(draft.map(r=>r.slot===row.slot?{...r,...patch}:r))}
      remove={draft.length>1?()=>update(draft.filter(r=>r.slot!==row.slot)):null}/>)}
    {selection.error && <p role="alert" className="error">{selection.error}</p>}
    <button className="request-add" type="button" disabled={!selection.complete} onClick={()=>update([...draft,{slot:crypto.randomUUID(),choice:'',quantity:1,added:true}])}>
      <Plus size={17}/> Weiteren Container hinzufügen
    </button>
  </section>;
}