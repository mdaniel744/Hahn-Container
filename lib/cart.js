// Cart lines are {id: product uuid, qty}. Lines from the old numeric catalog are dropped.
const valid=l=>typeof l?.id==='string'&&Number.isInteger(l.qty)&&l.qty>0;
export function readCart(){try{const v=JSON.parse(localStorage.getItem('hahn-cart')||'[]');return Array.isArray(v)?v.filter(valid).map(({id,qty})=>({id,qty})):[]}catch{return []}}
export function saveCart(lines){localStorage.setItem('hahn-cart',JSON.stringify(lines.map(({id,qty})=>({id,qty}))));window.dispatchEvent(new Event('hahn-cart'))}
export function addItem(line){let cart=readCart();let i=cart.findIndex(l=>l.id===line.id);if(i<0)cart.push({id:line.id,qty:line.qty});else{const qty=cart[i].qty+line.qty;if(qty>99)throw Error('Maximal 99 Stück je Position.');cart[i]={id:line.id,qty}}saveCart(cart)}
