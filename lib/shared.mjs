export const euro=c=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(c/100);
export const url=p=>'/product/'+p.slug+'/';
export const categoryUrl=slug=>'/product-category/'+slug+'/';
export const prices=p=>p.variants.length?p.variants.map(v=>v.price).filter(Number.isSafeInteger):[p.price];
export const cheapest=p=>Math.min(...prices(p));
export const contact={phone:'+49 152 152 60636',email:'contact@hahncontainer.de',address:'Tappenstr. 18, 38640 Goslar'};
export const normalize=v=>String(v??'').toLowerCase().replaceAll('ß','ss').normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
export const textOf=html=>String(html??'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
export const shippingNet=37000;
export function amounts(lines){const net=lines.reduce((s,l)=>s+l.price*l.qty,0),shipping=lines.length?shippingNet:0,vat=Math.round((net+shipping)*19/100);return {net,shipping,vat,gross:net+shipping+vat}}
