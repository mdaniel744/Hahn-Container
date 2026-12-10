// Production browser tests run against a separate database and loopback port.
import {createRequire} from 'node:module';import {spawn} from 'node:child_process';import path from 'node:path';import fs from 'node:fs';import os from 'node:os';import assert from 'node:assert/strict';
import {db,importSnapshot} from '../lib/db.mjs';import {secret} from '../lib/staff.mjs';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),...(process.env.NODE_REPL_NODE_MODULE_DIRS||'').split(path.delimiter).filter(Boolean)]}));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hahn-browser-'));process.env.HAHN_DB=path.join(dir,'store.sqlite');
const data=JSON.parse(fs.readFileSync('data/snapshot.json','utf8'));
importSnapshot(data);
const port=Number(process.env.HAHN_TEST_PORT||4392),base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','-p',String(port),'-H','127.0.0.1'],{env:process.env,windowsHide:true,stdio:'pipe'});
let logs='';server.stderr.on('data',b=>logs+=b);server.stdout.on('data',b=>logs+=b);
let browser;
try{
 for(let i=0;i<100;i++){if(server.exitCode!=null)throw Error(logs);try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 browser=await chromium.launch({channel:process.env.HAHN_BROWSER_CHANNEL||'chrome',headless:true});
 for(const width of [1366,390]){
 const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390});
 const page=await ctx.newPage();page.setDefaultTimeout(10000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);await page.getByRole('heading',{level:1,name:/NEUE UND GEBRAUCHTE VERSANDCONTAINER/i}).waitFor();
 assert.equal(await page.locator('html').evaluate(el=>el.scrollWidth<=innerWidth),true);
 if(width===390){await page.getByRole('button',{name:'Menü',exact:true}).click();await page.getByRole('navigation',{name:'Hauptnavigation'}).getByRole('link',{name:'Geschäft',exact:true}).click()}else await page.getByRole('link',{name:'Unsere Container zum Verkauf'}).click();
 await page.getByLabel('Suchbegriff').fill('IICL5');if(width===390)await page.getByRole('button',{name:/Filter & Sortierung/}).click();await page.locator('#suche').getByRole('radio',{name:'20 Fuß',exact:true}).check();await page.waitForURL(/q=IICL5/);assert.equal(await page.locator('.wp-catalog .wp-tile-picture').count(),1);
 await page.locator('.wp-catalog .wp-tile-picture').click();await page.locator('#product-quote').getByRole('button',{name:'Angebot anfordern',exact:true}).waitFor();await page.goBack();await page.locator('.wp-catalog .wp-tile-picture').waitFor();assert.equal(await page.getByLabel('Suchbegriff').inputValue(),'IICL5');await page.locator('.wp-catalog .wp-tile-picture').click();
 await page.getByRole('button',{name:'In den Warenkorb'}).click();await page.waitForURL('**/kasse/');
 const sepa=page.getByRole('radio',{name:/SEPA-Banküberweisung/});
 assert.ok(await sepa.isChecked());
 const mark=page.locator('.payment-choices img');
 await mark.evaluate(img=>img.decode());
 assert.ok(await mark.evaluate(img=>img.naturalWidth>0 && img.getBoundingClientRect().width>=64));
 await page.getByRole('radio',{name:/B2B-Rechnung/}).check();
 assert.ok(await page.getByLabel(/Einmaliger Freigabecode/).isVisible());
 await sepa.check();
 assert.equal(await page.getByLabel(/Einmaliger Freigabecode/).count(),0);
 await page.getByRole('link',{name:'Warenkorb bearbeiten'}).click();await page.waitForURL('**/warenkorb/');await page.getByLabel('Menge',{exact:true}).fill('2');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hahn-cart'))[0].qty===2);await page.reload();assert.equal(await page.getByLabel('Menge',{exact:true}).inputValue(),'2');
 await page.getByLabel('Menge',{exact:true}).fill('1');await page.getByRole('link',{name:'Zur Kasse'}).click();
 async function address(){for(const [key,v] of Object.entries({first:'Lena',last:'Test',email:'checkout@example.test',phone:'+49 555 010101',street:'Testweg',number:'2a',postcode:'38640',city:'Goslar'}))await page.locator('input[name="'+key+'"]').fill(v)}
 await address();assert.match(await page.locator('.total').innerText(),/1\.749,30/);
 const posted=page.waitForRequest(r=>r.url().includes('/api/vorgang/')&&r.method()==='POST');
 await page.getByRole('button',{name:'Testbestellung aufgeben'}).click();
 const original=(await posted).postDataJSON();await page.getByRole('heading',{name:'Testbestellung eingegangen'}).waitFor();const confirmation=page.url();
 await page.reload();await page.getByText('279,30',{exact:false}).first().waitFor();
 const again=await ctx.request.post(base+'/api/vorgang/',{data:original});assert.equal(again.status(),201);const record=await again.json();assert.ok(confirmation.includes(record.token));const order=db().prepare('SELECT * FROM submissions WHERE request_key=?').all(original.key);assert.equal(order.length,1);assert.equal(JSON.parse(order[0].payload).totals.gross,174930);
 await page.goto(base+'/product/20-fuss-high-cube-container-neu/');await page.getByLabel('Ausführung').selectOption('11023');await page.getByLabel('Menge',{exact:true}).fill('2');await page.locator('#product-quote').getByRole('button',{name:'Angebot anfordern',exact:true}).click();await page.waitForURL(/angebot\//);assert.equal(await page.getByLabel('Variante').inputValue(),'11023');assert.equal(await page.getByLabel('Menge',{exact:true}).inputValue(),'2');await address();await page.locator('select[name=access]').selectOption('special');await page.locator('textarea').fill('Zufahrt und seitliche Entladung prüfen.');await page.getByRole('button',{name:'Anfrage absenden'}).click();await page.getByRole('heading',{name:'Anfrage eingegangen'}).waitFor();
 const quote=db().prepare("SELECT * FROM submissions WHERE kind='quote' ORDER BY rowid DESC LIMIT 1").get(),q=JSON.parse(quote.payload);assert.equal(q.lines[0].variant,11023);assert.equal(q.lines[0].qty,2);assert.equal(q.customer.access,'special');
 await page.goto(base+'/vertrieb/');await page.getByLabel('Zugangscode').fill(secret());await page.getByRole('button',{name:'Postfach öffnen'}).click();await page.getByRole('heading',{name:'Lokales Testpostfach'}).waitFor().catch(async e=>{console.log(page.url(),(await page.locator('main').innerText()).slice(0,240));throw e});await page.getByText('Angebotsanfrage '+quote.ref,{exact:false}).click();await page.getByText('Sonderentladung · Zufahrt und seitliche Entladung prüfen.').first().waitFor();
 await page.goto(base+'/angebot/');
 const first=page.getByRole('group',{name:'Container 1',exact:true});
 await first.getByRole('radio',{name:'20 Fuß',exact:true}).check();
 await first.getByLabel('Containertyp',{exact:true}).selectOption('Werkstattcontainer');
 await first.getByRole('radio',{name:'Standardhöhe',exact:true}).check();
 await first.getByRole('radio',{name:'Gebraucht',exact:true}).check();
 await first.getByRole('radio',{name:'Enzianblau (RAL 5010)',exact:true}).check();
 await first.getByLabel('Stückzahl').fill('2');
 await page.getByRole('button',{name:'Weiteren Container hinzufügen'}).click();
 const second=page.getByRole('group',{name:'Container 2',exact:true});
 await second.getByRole('radio',{name:'20 Fuß',exact:true}).check();
 await second.getByLabel('Containertyp',{exact:true}).selectOption('Standardcontainer');
 await second.getByRole('radio',{name:'High Cube',exact:true}).check();
 await second.getByRole('radio',{name:'Neu',exact:true}).check();
 await second.getByRole('radio',{name:'Fenstergrau (RAL 7040)',exact:true}).check();
 await second.getByLabel('Stückzahl').fill('3');
 await page.getByRole('button',{name:'Weiter zur Lieferadresse'}).click();
 await address();await page.getByRole('button',{name:'Anfrage absenden'}).click();
 await page.getByRole('heading',{name:'Anfrage eingegangen'}).waitFor();
 const rowQuote=db().prepare("SELECT payload FROM submissions WHERE kind='quote' ORDER BY rowid DESC LIMIT 1").get();
 assert.deepEqual(JSON.parse(rowQuote.payload).lines.map(l=>[l.id,l.variant,l.qty]),[[10418,0,2],[10405,11023,3]]);
 await page.goto(base+'/kontakt/');await page.getByLabel('Ihr Name').fill('Kontakt Test');await page.getByLabel('Ihre E-Mail').fill('kontakt@example.test');await page.getByLabel('Ihre Nachricht').fill('Bitte um Rückruf zum Liefertermin.');await page.getByRole('button',{name:'Nachricht senden'}).click();await page.getByRole('status').waitFor();assert.ok(db().prepare("SELECT ref FROM submissions WHERE kind='contact' ORDER BY rowid DESC LIMIT 1").get());assert.deepEqual(errors,[]);await ctx.close();console.log('PASS '+width+'px: browse, filter, back, cart, refresh, quantity, checkout, order replay, confirmation, variant quote, staff inbox and SQLite');
 }
 const p=data.products.find(p=>p.id===10405);p.variants[0].available=false;importSnapshot(data);
 const page=await browser.newPage();await page.goto(base+'/product/'+p.slug+'/');await page.getByLabel('Ausführung').selectOption('11022');assert.ok(await page.getByRole('button',{name:'In den Warenkorb'}).isDisabled());
 const response=await page.request.post(base+'/api/vorgang/',{data:{kind:'preview',lines:[{id:p.id,variant:11022,qty:1}]}});assert.equal(response.status(),422);console.log('PASS unavailable variant in browser and on server');
} catch(e){console.error(logs.slice(-2200));throw e} finally{if(browser)await browser.close();server.kill()}

