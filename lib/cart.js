export function readCart(){try{const v=JSON.parse(localStorage.getItem('hahn-cart')||'[]');return Array.isArray(v)?v:[]}catch{return []}}
export function saveCart(lines){localStorage.setItem('hahn-cart',JSON.stringify(lines));window.dispatchEvent(new Event('hahn-cart'))}
export function addItem(line){let cart=readCart();let i=cart.findIndex(l=>l.id===line.id&&l.variant===line.variant);if(i<0)cart.push(line);else{const qty=cart[i].qty+line.qty;if(qty>99)throw Error('Maximal 99 Stück je Position.');cart[i]={...line,qty}}saveCart(cart)}
