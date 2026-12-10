import {randomUUID,createHash} from 'node:crypto';
import {db,findProduct} from './db.mjs';
import {digest} from './staff.mjs';
import {amounts} from './shared.mjs';
function fail(message){throw new Error(message)}
const clean=(v,max=180)=>typeof v==='string'?v.trim().slice(0,max):'';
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
export function resolveLines(input,order=true){
 if(!Array.isArray(input)||!input.length||input.length>100)fail('Bitte wählen Sie mindestens einen Artikel.');
 const merged=new Map();
 for(const row of input){
 const id=row?.id, variant=row?.variant??0, qty=row?.qty;
 if(!Number.isSafeInteger(id)||!Number.isSafeInteger(variant)||!Number.isInteger(qty)||qty<1||qty>99)fail('Ungültiger Artikel oder ungültige Menge.');
 const key=id+'/'+variant, old=merged.get(key);
 merged.set(key,{id,variant,qty:qty+(old?.qty||0)});
 }
 const lines=[];
 for(const row of merged.values()){
 const p=findProduct(row.id);
 if(!p)fail('Dieser Artikel ist nicht mehr verfügbar.');
 let unit=p;
 if(p.variants.length){unit=p.variants.find(v=>v.id===row.variant);if(!unit)fail('Bitte wählen Sie eine gültige Variante.')}
 else if(row.variant)fail('Diese Variante ist nicht verfügbar.');
 if(row.qty>99)fail('Die maximale Menge je Position ist 99.');
 if(order){
 if(!p.available||!unit.available||!Number.isSafeInteger(unit.price)||unit.price<=0)fail('Dieser Artikel ist nicht bestellbar.');
 for(const record of new Map([[p.id,p],[unit.id,unit]]).values()){
 if(record.stock!=null){const held=Number(db().prepare('SELECT COALESCE(SUM(quantity),0) AS n FROM reservations WHERE item=?').get(record.id).n);
 const other=lines.filter(l=>l.id===record.id||l.variant===record.id).reduce((s,l)=>s+l.qty,0);
 if(row.qty+other+held>record.stock)fail('Die gewählte Menge ist nicht mehr verfügbar.')}
 }}
 lines.push({...row,name:p.name,label:unit===p?'':unit.label,sku:unit.sku||p.sku,price:unit.price,slug:p.slug,image:unit.image||p.images[0]?.src||null});
 }
 return lines;
}
export function submit(request){
 const {kind,key}=request;
 if(!['quote','order'].includes(kind)||typeof key!=='string'||!/^[a-zA-Z0-9-]{24,80}$/.test(key))fail('Ungültige Anfrage.');
 const order=kind==='order',customer=address(request.customer,order);
 if(order&&!['sepa','invoice'].includes(request.payment))fail('Bitte wählen Sie SEPA-Vorkasse.');
 const fingerprint=createHash('sha256').update(JSON.stringify([kind,customer,request.lines.map(l=>[l.id,l.variant||0,l.qty]),order?request.payment:null])).digest('hex');
 const sql=db();sql.exec('BEGIN IMMEDIATE');
 try{
 const old=sql.prepare('SELECT token,ref,fingerprint FROM submissions WHERE request_key=?').get(key);
 if(old){if(old.fingerprint!==fingerprint)fail('Diese Vorgangsnummer gehört bereits zu einer anderen Anfrage.');sql.exec('COMMIT');return {ref:old.ref,token:old.token}}
 if(order&&request.payment==='invoice'){
 const accepted=customer.company&&typeof request.approval==='string'&&sql.prepare('DELETE FROM invoice_approvals WHERE hash=? AND email=?').run(digest(request.approval.trim()),customer.email.toLowerCase()).changes;
 if(!accepted)fail('Für den Rechnungskauf ist eine gültige Freigabe des Vertriebs für diese Firmen-E-Mail erforderlich.');
 }
 const lines=resolveLines(request.lines,order),totals=order?amounts(lines):null;
 const ref=(order?'HC-B-':'HC-A-')+randomUUID().slice(0,12).replace('-','').toUpperCase();
 const token=randomUUID(),status=order?(request.payment==='invoice'?'invoice_due':'awaiting_payment'):'received',payload={lines,customer,totals,payment:order?request.payment:null};
 sql.prepare('INSERT INTO submissions VALUES(?,?,?,?,?,?,?,?)').run(ref,token,key,fingerprint,kind,status,new Date().toISOString(),JSON.stringify(payload));
 if(order){const hold=sql.prepare('INSERT INTO reservations VALUES(?,?,?)');for(const l of lines){hold.run(l.id,l.qty,ref);if(l.variant)hold.run(l.variant,l.qty,ref)}}
 sql.prepare('INSERT INTO inbox VALUES(?,?,?,?)').run(ref,'vertrieb@example.test',(order?'Testbestellung ':'Angebotsanfrage ')+ref,JSON.stringify(payload,null,2));
 sql.exec('COMMIT');return {ref,token};
 }catch(e){sql.exec('ROLLBACK');throw e}
}
export function receipt(token){const r=db().prepare('SELECT ref,kind,status,created,payload FROM submissions WHERE token=?').get(token);return r?{...r,...JSON.parse(r.payload)}:null}
