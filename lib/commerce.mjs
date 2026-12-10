import {randomUUID,createHash} from 'node:crypto';
import {db} from './db.mjs';
import {digest} from './staff.mjs';
import {amounts} from './shared.mjs';
import {findProduct} from './catalog.mjs';
import {insertInquiry} from './supabase.mjs';
import {quoteAttributes,quoteOptions} from './quote-options.mjs';
function fail(message){throw new Error(message)}
const clean=(v,max=180)=>typeof v==='string'?v.trim().slice(0,max):'';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SENDING='syncing';
function address(input,order){
 const a={};
 for(const field of ['first','last','company','email','phone','street','number','postcode','city','country','access','notes'])a[field]=clean(input?.[field],field==='notes'?1600:160);
 for(const key of ['first','last','email','phone','street','number','postcode','city','country','access'])if(!a[key])fail('Bitte füllen Sie die Lieferadresse und die Kontaktdaten vollständig aus.');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email)||!/^\+?[\d ()/.-]{6,30}$/.test(a.phone))fail('Bitte prüfen Sie E-Mail und Telefonnummer.');
 if(a.country==='DE'&&!/^\d{5}$/.test(a.postcode))fail('Eine deutsche PLZ hat fünf Ziffern.');
 if(!['standard','special'].includes(a.access))fail('Bitte wählen Sie die Zufahrt.');
 if(order&&(a.country!=='DE'||a.access!=='standard'))fail('Für dieses Lieferziel oder die gewünschte Entladung erstellen wir ein individuelles Angebot.');
 return a;
}
// Reprices every line from the dashboard catalog; submitted prices are never trusted.
// Stock is not enforced: every Hahn product is sold without a quantity limit.
export async function resolveLines(input,order=true){
 if(!Array.isArray(input)||!input.length||input.length>100)fail('Bitte wählen Sie mindestens einen Artikel.');
 const merged=new Map();
 for(const row of input){
 const id=row?.id, qty=row?.qty;
 if(typeof id!=='string'||!uuid.test(id)||!Number.isInteger(qty)||qty<1||qty>99)fail('Ungültiger Artikel oder ungültige Menge.');
 const total=qty+(merged.get(id)?.qty||0);
 if(total>99)fail('Die maximale Menge je Position ist 99.');
 merged.set(id,{id,qty:total});
 }
 const lines=[];
 for(const row of merged.values()){
 const p=await findProduct(row.id);
 if(!p)fail('Dieser Artikel ist nicht mehr verfügbar.');
 if(order&&(!p.available||!Number.isSafeInteger(p.price)||p.price<=0))fail('Dieser Artikel ist nicht bestellbar.');
 lines.push({id:p.id,qty:row.qty,name:p.name,sku:p.sku,price:p.price,regular:p.regular,slug:p.slug,image:p.images[0]?.src||null});
 }
 return lines;
}

const eur=c=>c==null?null:Math.round(c)/100;
// The row the dashboard turns into a dashboard entry and a branded email to the owner.
export function inquiryRow({source,ref,customer,lines=[],totals=null,payment=null,quoteItems=null}){
 const details={source,ref,
  contact:{company:customer.company||null,street:[customer.street,customer.number].filter(Boolean).join(' ')||null,
   postcode:customer.postcode||null,city:customer.city||null,country:customer.country||null,access:customer.access||null},
  lines:lines.map(l=>({product_id:l.id,slug:l.slug,name:l.name,quantity:l.qty,unit_price:eur(l.regular??l.price),
   sale_price:l.regular!=null&&l.regular>l.price?eur(l.price):null}))};
 if(totals){details.totals={net:eur(totals.net),shipping:eur(totals.shipping),vat:eur(totals.vat),gross:eur(totals.gross),vat_rate:19,currency:'EUR'};details.payment=payment}
 if(quoteItems)details.quote_items=quoteItems;
 return {customer_name:[customer.first,customer.last].filter(Boolean).join(' '),customer_email:customer.email,
  customer_phone:customer.phone||null,message:customer.notes||null,product_id:lines.length===1?lines[0].id:null,details};
}
async function quoteItems(lines){
 const items=[];
 for(const l of lines){
  const p=await findProduct(l.id),[o]=quoteOptions([{...p,attributes:quoteAttributes(p)}]);
  items.push({size:o.size,type:o.type,height:o.height,condition:o.condition,color:o.color,model:p.name,quantity:l.qty});
 }
 return items;
}

// Idempotent on the client key: a repeat returns the first reference, a different payload is refused.
function existing(sql,key,fingerprint){
 const old=sql.prepare('SELECT token,ref,fingerprint,status FROM submissions WHERE request_key=?').get(key);
 if(!old)return null;
 if(old.fingerprint!==fingerprint)fail('Diese Vorgangsnummer gehört bereits zu einer anderen Anfrage.');
 if(old.status===SENDING)fail('Ihre Anfrage wird gerade übermittelt. Bitte versuchen Sie es in einem Moment erneut.');
 return {ref:old.ref,token:old.token};
}
// Saves the submission locally, sends it to the dashboard, and only then confirms it.
// If the dashboard insert fails, the local records are removed again and the customer sees an error.
async function record({kind,key,fingerprint,ref,status,payload,subject,inquiry,approval}){
 const sql=db(),token=randomUUID();
 sql.exec('BEGIN IMMEDIATE');
 try{
 const old=existing(sql,key,fingerprint);
 if(old){sql.exec('COMMIT');return old}
 if(approval&&!sql.prepare('DELETE FROM invoice_approvals WHERE hash=? AND email=?').run(approval.hash,approval.email).changes)
  fail('Für den Rechnungskauf ist eine gültige Freigabe des Vertriebs für diese Firmen-E-Mail erforderlich.');
 sql.prepare('INSERT INTO submissions VALUES(?,?,?,?,?,?,?,?)').run(ref,token,key,fingerprint,kind,SENDING,new Date().toISOString(),JSON.stringify(payload));
 if(kind==='order'){const hold=sql.prepare('INSERT INTO reservations VALUES(?,?,?)');for(const l of payload.lines)hold.run(l.id,l.qty,ref)}
 sql.prepare('INSERT INTO inbox VALUES(?,?,?,?)').run(ref,'vertrieb@example.test',subject,JSON.stringify(payload,null,2));
 sql.exec('COMMIT');
 }catch(e){sql.exec('ROLLBACK');throw e}
 try{await insertInquiry(inquiry)}
 catch(e){
 console.error('Inquiry '+ref+':',e.message);
 sql.exec('BEGIN IMMEDIATE');
 for(const table of ['submissions','reservations','inbox'])sql.prepare('DELETE FROM '+table+' WHERE ref=?').run(ref);
 if(approval)sql.prepare('INSERT OR IGNORE INTO invoice_approvals VALUES(?,?)').run(approval.hash,approval.email);
 sql.exec('COMMIT');
 fail('Ihre Anfrage konnte gerade nicht übermittelt werden. Bitte versuchen Sie es erneut oder rufen Sie uns an.');
 }
 sql.prepare('UPDATE submissions SET status=? WHERE ref=?').run(status,ref);
 return {ref,token};
}

export async function submit(request){
 const {kind,key}=request;
 if(!['quote','order'].includes(kind)||typeof key!=='string'||!/^[a-zA-Z0-9-]{24,80}$/.test(key))fail('Ungültige Anfrage.');
 const order=kind==='order',customer=address(request.customer,order);
 if(order&&!['sepa','invoice'].includes(request.payment))fail('Bitte wählen Sie SEPA-Vorkasse.');
 const raw=Array.isArray(request.lines)?request.lines:[];
 const fingerprint=createHash('sha256').update(JSON.stringify([kind,customer,raw.map(l=>[l?.id,l?.qty]),order?request.payment:null])).digest('hex');
 const old=existing(db(),key,fingerprint);
 if(old)return old;
 let approval=null;
 if(order&&request.payment==='invoice'){
 if(!customer.company||typeof request.approval!=='string')fail('Für den Rechnungskauf ist eine gültige Freigabe des Vertriebs für diese Firmen-E-Mail erforderlich.');
 approval={hash:digest(request.approval.trim()),email:customer.email.toLowerCase()};
 }
 const lines=await resolveLines(raw,order),totals=order?amounts(lines):null;
 const ref=(order?'HC-B-':'HC-A-')+randomUUID().slice(0,12).replace('-','').toUpperCase();
 const payment=order?request.payment:null,payload={lines,customer,totals,payment};
 return record({kind,key,fingerprint,ref,payload,approval,
  status:order?(payment==='invoice'?'invoice_due':'awaiting_payment'):'received',
  subject:(order?'Bestellung ':'Angebotsanfrage ')+ref,
  inquiry:inquiryRow({source:kind,ref,customer,lines,totals,payment,quoteItems:order?null:await quoteItems(lines)})});
}

export async function submitContact(input){
 const fields=Object.fromEntries(['name','email','company','phone','message'].map(k=>[k,typeof input?.[k]==='string'?input[k].trim().slice(0,k==='message'?1600:160):'']));
 if(!fields.name||!fields.message||!/^\S+@[^\s@]+\.[^\s@]+$/.test(fields.email)||typeof input.key!=='string'||!/^[a-zA-Z0-9-]{24,80}$/.test(input.key))fail('Bitte geben Sie Name, E-Mail und Nachricht ein.');
 const fingerprint=digest(JSON.stringify(fields));
 const old=existing(db(),input.key,fingerprint);
 if(old)return old;
 const ref='HC-K-'+randomUUID().slice(0,8).toUpperCase();
 const customer={first:fields.name,last:'',email:fields.email,company:fields.company,phone:fields.phone,notes:fields.message};
 return record({kind:'contact',key:input.key,fingerprint,ref,status:'received',payload:{customer,lines:[],totals:null},
  subject:'Kontaktnachricht '+ref,inquiry:inquiryRow({source:'contact',ref,customer})});
}

export function receipt(token){const r=db().prepare('SELECT ref,kind,status,created,payload FROM submissions WHERE token=?').get(token);return r?{...r,...JSON.parse(r.payload)}:null}
