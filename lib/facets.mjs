const sourceNames = {
  'Länge':'Größe', 'Container nach Typ':'Containertyp', Condition:'Zustand',
  Color:'Farbe', 'Floor Type':'Bodenart', Certification:'Zertifizierung'
};
export const facets = [
  ['size','Größe'], ['type','Containertyp'], ['condition','Zustand'], ['color','Farbe'],
  ['height','Höhe'], ['floor','Bodenart'], ['cert','Zertifizierung']
];
export function productAttributes(product) {
  const attrs = Object.fromEntries(Object.entries(product.attributes || {}).map(([k,v])=>[sourceNames[k] || k,v]));
  if(product.size) attrs.Größe = product.size+' Fuß';
  if(product.type) attrs.Containertyp = product.type;
  if(product.condition) attrs.Zustand = product.condition;
  if(!attrs.Höhe && /high[ -]?cube/i.test(product.name)) attrs.Höhe = 'High Cube';
  return attrs;
}
export const tokens = value=>String(value || '').split(',').map(v=>v.trim()).filter(Boolean);
export const compare = (a,b)=>a.localeCompare(b,'de',{numeric:true});
export const friendly = value=>({'Gebrauchte':'Gebraucht','Neuer (One Trip)':'Neu (One Trip)'}[value] || value);
export function valuesFor(choices,key) {
  return [...new Set(choices.flatMap(c=>c.attributes[key] || []))].sort(compare);
}
export function matchesFilters(choice, filters, except) {
  return Object.entries(filters).every(([key,v])=>!v || key===except || choice.attributes[key]?.includes(v));
}