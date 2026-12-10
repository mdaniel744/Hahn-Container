import {compare,productAttributes,tokens} from './facets.mjs';

// Complete missing quote facets from explicit specifications in the imported product copy.
export function quoteAttributes(product) {
  const fields=productAttributes(product);
  const text=(product.description||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  if(!fields.Höhe){
    if(/\bHC\b/i.test(product.name))fields.Höhe='High Cube';
    else {
      const dimensions=text.match(/Außenmaße\s*(?:\(L\s*[×x]\s*B\s*[×x]\s*H\)|Länge\s*×\s*Breite\s*×\s*Höhe)\s*:?\s*(?:ca\.\s*)?[\d.]+(?:\s*mm)?\s*[×x]\s*[\d.]+(?:\s*mm)?\s*[×x]\s*(2\.?591|2\.?896)\s*mm/i);
      if(dimensions)fields.Höhe=dimensions[1].replace('.','')==='2591'?'Standardhöhe':'High Cube';
    }
  }
  if(!fields.Farbe) {
    const code=text.match(/\bFarbe\s+[\p{L} -]{1,35}\s*\((RAL\s*\d{4})\)/iu);
    if(code)fields.Farbe=code[1].replace(/RAL\s*/i,'RAL ');
  }
  // A used title and used category agree on the white 20-foot container despite its One Trip tag.
  if(/\bgebraucht/i.test(product.name) && product.categories?.some(c=>/gebraucht/i.test(c.name)))fields.Zustand='Gebraucht';
  return fields;
}

export const itemKey=(id,variant=0)=>id+'-'+variant;
export function quoteOptions(products) {
  return products.flatMap(p=>{
    const a=p.attributes;
    const size=a.Größe||'Weitere Größen';
    let type=tokens(a.Containertyp).join(' / ').replace('Standard Container','Standardcontainer');
    if(/werkstattcontainer/i.test(p.name))type='Werkstattcontainer';
    if(/open[ -]top|abnehmbarem dach/i.test(p.name))type='Open-Top-Container';
    if(!type)type=p.name;
    return (p.variants.length?p.variants:[null]).map(v=>{
      const variantParts=tokens(v?.label);
      function attribute(name) {
        const all=tokens(a[name]);
        const subset=all.filter(v=>variantParts.includes(v));
        return subset.length?subset:all;
      }
      const height=attribute('Höhe').join(', ') || 'Bauhöhe auf Anfrage';
      const tags=attribute('Zustand');
      let condition='Zustand auf Anfrage';
      if(tags.some(v=>/^(?:neu|one[ -]?trip)/i.test(v)))condition='Neu';
      else if(tags.some(v=>/^gebraucht/i.test(v)))condition='Gebraucht';
      const color=attribute('Farbe').join(', ') || 'Farbe auf Anfrage';
      return {key:itemKey(p.id,v?.id),id:p.id,variant:v?.id||0,name:p.name,detail:v?.label,sku:v?.sku||p.sku||String(p.id),
        available:!!(p.available && (!v || v.available)),size,type,height,condition,color,price:v?.price??p.price};
    });
  }).sort((a,b)=>compare(a.size,b.size)||compare(a.type,b.type)||compare(a.height,b.height)||compare(a.condition,b.condition)||compare(a.name,b.name)||compare(a.sku,b.sku));
}

export function quoteSelection(draft,options) {
  const combined=new Map();
  let error='';
  for(const row of draft){
    if(!row.choice)continue;
    const item=options.get(row.choice);
    const qty=Number(row.quantity);
    if(!item){error='Diese Ausführung ist nicht mehr verfügbar. Bitte ändern Sie die Auswahl.';continue;}
    if(!Number.isInteger(qty)||qty<1||qty>99){error='Bitte geben Sie eine Stückzahl zwischen 1 und 99 ein.';continue;}
    const total=(combined.get(item.key)?.qty||0)+qty;
    if(total>99)error='Je Ausführung können Sie insgesamt bis zu 99 Stück anfragen.';
    combined.set(item.key,{id:item.id,variant:item.variant,qty:total});
  }
  return {lines:[...combined.values()],error,complete:!error && draft.length>0 && draft.every(row=>row.choice)};
}