import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {randomUUID} from 'node:crypto';

// Offline: Supabase is stubbed, so the tests never write to the real dashboard.
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'hahn-test-'));
Object.assign(process.env,{HAHN_DB:path.join(folder,'test.sqlite'),NEXT_PUBLIC_SUPABASE_URL:'https://supabase.test',
  NEXT_PUBLIC_SUPABASE_ANON_KEY:'test-key',NEXT_PUBLIC_STORE_ID:'00000000-0000-4000-8000-000000000001'});
const ids={sale:'40abe49d-3106-45af-8f2f-5f00850daf14',blue:'fecbbbe0-308a-4f74-b116-7a10a39e3020',grey:'956a8523-32a3-48db-8ac2-b0a61c834857'};
const family='081e99d3-962d-4bca-a530-30e412cb0099';
const row=(id,slug,extra)=>({id,slug,name:slug,status:'active',currency:'EUR',sale_price:null,images:[],image_alts:[],condition:'new',category_id:null,...extra});
const catalog={
  products:[
    row(ids.sale,'gebrauchter-20-fuss-standard-seecontainer-blau-iicl5',{price:1440,sale_price:1100,reference_number:'11156',condition:'used',
      attributes:{Farbe:'RAL 5010',Zustand:'Gebrauchte',Containertyp:'Standard Container',Containergröße:'20',Kategorien:'20ft-container'}}),
    row(ids.blue,'20-fuss-high-cube-container-neu-ral-5010',{price:1800,reference_number:'11022',family_id:family,
      attributes:{Farbe:'RAL 5010',Zustand:'Neuer (One Trip)',Containertyp:'Standard Container',Containergröße:'20',Kategorien:'20ft-container'}}),
    row(ids.grey,'20-fuss-high-cube-container-neu',{price:1840,reference_number:'11023',family_id:family,
      attributes:{Farbe:'RAL 7040',Zustand:'Neuer (One Trip)',Containertyp:'Standard Container',Containergröße:'20',Kategorien:'20ft-container'}})
  ],
  categories:[{id:'c1',slug:'20ft-container',name:'20Fuß CONTAINER',display_order:1}],
  product_families:[{id:family,slug:'20-fuss-high-cube-container-neu',name:'20fuss High Cube Container neu'}]
};
const inquiries=[];let failInquiries=false;
globalThis.fetch=async(url,init={})=>{
  const u=new URL(url);
  if(u.pathname.startsWith('/storage/'))return Response.json([]);
  const table=u.pathname.split('/').pop();
  assert.equal(u.searchParams.get('store_id')??JSON.parse(init.body||'{}').store_id?.replace(/^/,'eq.'),'eq.'+process.env.NEXT_PUBLIC_STORE_ID);
  if(table==='inquiries'){
    assert.equal(init.headers.Prefer,'return=minimal');
    if(failInquiries)return new Response('{"message":"down"}',{status:503});
    inquiries.push(JSON.parse(init.body));return new Response(null,{status:201});
  }
  return Response.json(catalog[table]||[]);
};
const {db}=await import('../lib/db.mjs');
const {submit,submitContact,resolveLines,receipt}=await import('../lib/commerce.mjs');
const {digest}=await import('../lib/staff.mjs');const {amounts}=await import('../lib/shared.mjs');
const {listings,products}=await import('../lib/catalog.mjs');

const customer={first:'Max',last:'Mustermann',company:'Mustermann Bau GmbH',email:'max.mustermann@example.com',phone:'+49 30 1234567',street:'Königstraße',number:'12',city:'Goslar',postcode:'38640',country:'DE',access:'standard'};
function order(extra={}){return {kind:'order',key:randomUUID(),customer,payment:'sepa',lines:[{id:ids.sale,qty:1}],...extra}}
const count=table=>db().prepare('SELECT count(*) AS n FROM '+table).get().n;

test('Dashboard prices: sale price charged, regular kept, family listed once',async()=>{
  const all=await products(),sale=all.find(p=>p.id===ids.sale);
  assert.equal(sale.price,110000);assert.equal(sale.regular,144000);
  const list=listings(all);assert.equal(list.length,2);
  const tile=list.find(p=>p.variable);assert.equal(tile.slug,'20-fuss-high-cube-container-neu');assert.equal(tile.price,180000);
  assert.deepEqual(all.find(p=>p.id===ids.grey).family.options.map(o=>o.label),['RAL 5010','RAL 7040']);
});
test('Server reprices a German cart and ignores submitted amounts',async()=>{
  const lines=await resolveLines([{id:ids.sale,qty:1,price:1}]);
  assert.deepEqual(amounts(lines),{net:110000,shipping:37000,vat:27930,gross:174930});
  assert.equal(amounts(await resolveLines([{id:ids.sale,qty:2}])).shipping,37000);
});
test('Retry yields one order, one confirmation, one staff message and one inquiry',async()=>{
  const r=order(),before=inquiries.length;const a=await submit(r),b=await submit(r);
  assert.deepEqual(a,b);assert.equal(receipt(a.token).status,'awaiting_payment');assert.equal(inquiries.length,before+1);
  assert.equal(db().prepare('SELECT count(*) n FROM inbox WHERE ref=?').get(a.ref).n,1);
  await assert.rejects(submit({...r,lines:[{id:ids.sale,qty:2}]}));
  const sent=inquiries.at(-1);
  assert.equal(sent.customer_name,'Max Mustermann');assert.equal(sent.product_id,ids.sale);
  assert.deepEqual(sent.details.totals,{net:1100,shipping:370,vat:279.3,gross:1749.3,vat_rate:19,currency:'EUR'});
  assert.deepEqual(sent.details.lines,[{product_id:ids.sale,slug:'gebrauchter-20-fuss-standard-seecontainer-blau-iicl5',name:'gebrauchter-20-fuss-standard-seecontainer-blau-iicl5',quantity:1,unit_price:1440,sale_price:1100}]);
  assert.equal(sent.details.contact.street,'Königstraße 12');assert.equal(sent.details.payment,'sepa');
});
test('A failed dashboard insert shows an error and leaves nothing behind',async()=>{
  failInquiries=true;const before=[count('submissions'),count('inbox'),count('reservations')],r=order();
  await assert.rejects(submit(r),/nicht übermittelt/);
  assert.deepEqual([count('submissions'),count('inbox'),count('reservations')],before);
  failInquiries=false;const ok=await submit(r);assert.match(ok.ref,/^HC-B-/);
});
test('Quotes carry the picker rows; foreign delivery and special unloading only as quotes',async()=>{
  const input=order({customer:{...customer,country:'CH',access:'special',notes:'Seitenentladung prüfen'},lines:[{id:ids.blue,qty:2}]});
  await assert.rejects(submit(input));
  const result=await submit({...input,kind:'quote'});
  assert.equal(receipt(result.token).customer.notes,'Seitenentladung prüfen');assert.equal(receipt(result.token).totals,null);
  const {details,message}=inquiries.at(-1);
  assert.equal(details.source,'quote');assert.equal(message,'Seitenentladung prüfen');assert.equal(details.totals,undefined);
  assert.deepEqual(details.quote_items,[{size:'20 Fuß',type:'Standardcontainer',height:'High Cube',condition:'Neu',color:'RAL 5010',model:'20-fuss-high-cube-container-neu-ral-5010',quantity:2}]);
});
test('Contact messages become contact inquiries',async()=>{
  const {ref}=await submitContact({name:'Max Mustermann',email:'max.mustermann@example.com',message:'Grüße',key:randomUUID()});
  const sent=inquiries.at(-1);assert.equal(sent.details.source,'contact');assert.equal(sent.details.ref,ref);assert.deepEqual(sent.details.lines,[]);
});
test('Incomplete contact details, unknown products and invalid quantities are rejected',async()=>{
  await assert.rejects(submit(order({customer:{...customer,number:''}})));
  await assert.rejects(resolveLines([{id:randomUUID(),qty:1}]),/nicht mehr verfügbar/);
  await assert.rejects(resolveLines([{id:11156,qty:1}]));
  for(const qty of [-1,0,1.2,100])await assert.rejects(resolveLines([{id:ids.sale,qty}]));
});
test('B2B invoice requires one staff approval bound to the company email',async()=>{
  const code=randomUUID(),input=order({payment:'invoice',approval:code});
  await assert.rejects(submit(input));
  db().prepare('INSERT INTO invoice_approvals VALUES(?,?)').run(digest(code),customer.email);
  await assert.rejects(submit({...input,customer:{...customer,email:'other@example.test'}}));
  const r=await submit(input);assert.equal(receipt(r.token).status,'invoice_due');assert.deepEqual(await submit(input),r);
  await assert.rejects(submit({...input,key:randomUUID()}));
});
