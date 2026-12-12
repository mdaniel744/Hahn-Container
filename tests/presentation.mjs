import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {quoteOptions,quoteAttributes} from '../lib/quote-options.mjs';
import {importSnapshot} from '../lib/db.mjs';
import {provision,testMailbox} from '../lib/accounts.mjs';

const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),...(process.env.NODE_REPL_NODE_MODULE_DIRS||'').split(path.delimiter).filter(Boolean)]}));
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hahn-design-'));
process.env.HAHN_DB=path.join(tmp,'site.sqlite');
const source=JSON.parse(fs.readFileSync('data/snapshot.json','utf8'));
const design=JSON.parse(fs.readFileSync('data/design.json','utf8'));
importSnapshot(source);
provision('kunde@example.test','Original-Design-Test-29');
const port=Number(process.env.HAHN_DESIGN_PORT||4394),base='http://127.0.0.1:'+port;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','-H','127.0.0.1','-p',String(port)],{env:process.env,stdio:'pipe',windowsHide:true});
let logs='';server.stderr.on('data',s=>logs+=s);server.stdout.on('data',s=>logs+=s);
let browser;
try{
  for(let i=0;i<120;i++){
    if(server.exitCode!==null)throw Error(logs);
    try{if((await fetch(base)).ok)break}catch{}
    await new Promise(r=>setTimeout(r,180));
  }
  browser=await chromium.launch({channel:'chrome',headless:true});
  for(const width of [1366,390]){
    const ctx=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,isMobile:width===390,reducedMotion:'reduce'});
    const page=await ctx.newPage();page.setDefaultTimeout(6500);
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.evaluate(()=>document.fonts.ready);
    const fontResults=await page.evaluate(async()=>{
      const specs=['800 22px Nunito','400 14px "Open Sans"','700 13px Lato','600 16px Poppins'];
      return Promise.all(specs.map(async spec=>(await document.fonts.load(spec)).length>0&&document.fonts.check(spec)));
    });
    const homeLogo=page.getByRole('link',{name:'Hahn Container Startseite'}),footer=page.locator('.wp-footer');
    assert.equal((await homeLogo.textContent()).trim(),'');
    assert.ok(await homeLogo.locator('img').evaluate(el=>el.getBoundingClientRect().width>=110));
    assert.equal(await page.locator('.port-copy .port-name').count(),0);
    assert.equal(await footer.locator('.wp-footer-logo').evaluate(el=>getComputedStyle(el).backgroundColor),'rgba(0, 0, 0, 0)');
    assert.ok(await footer.getByRole('heading',{name:'Hahn Container',exact:true}).isVisible());
    assert.ok(await footer.locator('.wp-footer-logo').evaluate(el=>el.getBoundingClientRect().width>=140));
    assert.deepEqual(fontResults,[true,true,true,true]);assert.equal(await page.locator('.wp-mosaic').getByRole('link').count(),5);
    await page.locator('.port-photo img').evaluate(img=>img.decode());
    assert.ok(await page.locator('.port-photo img').evaluate(img=>img.naturalWidth>0));
    const logoWidth=await homeLogo.locator('img').evaluate(img=>img.offsetWidth);
    const hero=page.locator('.port-photo img');
    assert.equal(await hero.evaluate(img=>getComputedStyle(img).transform),'none');
    await page.emulateMedia({reducedMotion:'no-preference'});
    const beforeScroll=await hero.evaluate(img=>getComputedStyle(img).transform);
    await page.evaluate(()=>scrollTo(0,175));
    await page.waitForFunction(start=>scrollY>=170 && getComputedStyle(document.querySelector('.port-photo img')).transform!==start,beforeScroll);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await hero.evaluate(img=>getComputedStyle(img).transform),'none');
    await page.evaluate(()=>scrollTo(0,0));
    await page.getByRole('button',{name:'Suchen',exact:true}).click();
    await page.getByRole('searchbox',{name:'Nach Produkten suchen'}).fill('IICL5');
    await page.locator('.search-hits a').first().waitFor();
    assert.match(await page.locator('.search-hits a').first().innerText(),/1\.100,00/);
    await page.keyboard.press('Escape');
    const shot = async name => {
      if(!process.env.HAHN_SCREEN_DIR)return;
      fs.mkdirSync(process.env.HAHN_SCREEN_DIR,{recursive:true});
      await page.screenshot({path:path.join(process.env.HAHN_SCREEN_DIR,name+'-'+width+'.png')});
    };
    await footer.locator('.wp-footer-logo').scrollIntoViewIfNeeded();await shot('footer-logo');
    await page.evaluate(()=>scrollTo(0,0));
    const menu = page.getByRole('button',{name:'Container-Kategorien'});
    const menuPanel=page.locator('#shop-choices');
    if(width===390) {
      await page.getByRole('button',{name:'Menü',exact:true}).tap();await menu.tap();
    } else {
      await page.locator('.shop-link > a').hover();
      await menuPanel.getByText('Alle Container ansehen').waitFor();
      await menuPanel.locator('section a').last().hover();
      assert.equal(await menu.getAttribute('aria-expanded'),'true');
      await menu.click();
      await page.locator('.brandmark').hover();
    }
    await page.waitForFunction(()=>document.querySelector('#shop-choices').getAttribute('aria-hidden')==='false');
    assert.equal(await menuPanel.locator('section a').count(),6);
    await shot('shop-menu');await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement===document.querySelector('.shop-toggle'));
    if(width===390){
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>document.activeElement===document.querySelector('.phone-menu'));
    } else {
      await menu.press('ArrowDown');
      await page.waitForFunction(()=>document.activeElement===document.querySelector('#shop-choices a'));
      await page.keyboard.press('Escape');
    }
    await page.goto(base+'/angebot/');
    const picker=page.locator('.picker-area'), summary=page.getByRole('complementary',{name:'Ihre Auswahl'});
    const row=n=>picker.getByRole('group',{name:'Container '+n,exact:true});
    const proceed=summary.getByRole('button',{name:'Weiter zur Lieferadresse'});
    const add=picker.getByRole('button',{name:'Weiteren Container hinzufügen'});
    const options=quoteOptions(source.products.map(p=>({...p,attributes:quoteAttributes(p)})));
    const expected=source.products.flatMap(p=>(p.variants.length?p.variants:[{id:0}]).map(v=>p.id+'-'+v.id));
    assert.deepEqual(options.map(o=>o.key).sort(),expected.sort());
    assert.equal(await proceed.isDisabled(),true);
    const firstRow=row(1);
    const group=(field,name)=>field.getByRole('group',{name,exact:true});
    assert.deepEqual(await group(firstRow,'Größe').getByRole('radio').evaluateAll(nodes=>nodes.map(n=>n.value)),['10 Fuß','20 Fuß','40 Fuß']);
    for(const stage of ['Containertyp','Bauhöhe','Zustand','Farbe'])assert.equal(await firstRow.getByLabel(stage,{exact:true}).count(),0);
    await group(firstRow,'Größe').getByLabel('10 Fuß').check();
    const type=firstRow.getByLabel('Containertyp',{exact:true});
    assert.deepEqual(await type.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value)),['','Open-Top-Container','Standardcontainer']);
    assert.equal(await group(firstRow,'Bauhöhe').count(),0);
    await type.selectOption('Standardcontainer');
    assert.equal(await group(firstRow,'Zustand').count(),0);
    await group(firstRow,'Bauhöhe').getByLabel('High Cube').check();
    assert.equal(await group(firstRow,'Farbe').count(),0);
    await group(firstRow,'Zustand').getByLabel('Neu',{exact:true}).check();
    const colours=group(firstRow,'Farbe');
    assert.deepEqual(await colours.locator('input').evaluateAll(nodes=>nodes.map(n=>n.value).sort()),['RAL 3020','RAL 5013','RAL 7016','RAL 9010']);
    assert.ok(await proceed.isDisabled(),'No colour has been selected yet');
    await colours.locator('input[value="RAL 7016"]').check();
    assert.equal(await firstRow.getByLabel('Stückzahl').inputValue(),'1');
    assert.ok(await proceed.isEnabled());
    await group(firstRow,'Größe').getByLabel('40 Fuß').check();
    assert.equal(await type.inputValue(),'');
    assert.equal(await colours.count(),0);
    assert.equal(await summary.locator('li').count(),0);
    assert.ok(await proceed.isDisabled());
    async function choose(n,option){
      const field=row(n);
      await group(field,'Größe').getByLabel(option.size,{exact:true}).check();
      const typeSelect=field.getByLabel('Containertyp',{exact:true});
      if(await typeSelect.inputValue()!==option.type)await typeSelect.selectOption(option.type);
      await group(field,'Bauhöhe').getByLabel(option.height,{exact:true}).check();
      await group(field,'Zustand').getByLabel(option.condition,{exact:true}).check();
      await group(field,'Farbe').locator('input[value="'+option.color+'"]').check();
      const model=field.getByLabel('Modell',{exact:true});
      if(await model.count())await model.selectOption(option.key);
    }
    for(const option of options){
      await choose(1,option);
      await page.waitForFunction(({id,variant})=>{const [r]=JSON.parse(localStorage.getItem('hahn-enquiry'));return r?.id===id && r?.variant===variant},option);
      assert.match(await summary.locator('li').innerText(),new RegExp('1 ×'));
    }
    const blue=options.find(o=>o.variant===11022),grey=options.find(o=>o.variant===11023);
    await choose(1,blue);
    await row(1).getByLabel('Stückzahl').fill('2');
    await add.click();
    assert.equal(await proceed.isDisabled(),true);
    await choose(2,grey);
    assert.equal(await summary.locator('li').count(),2);
    await row(2).getByLabel('Stückzahl').fill('3');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await shot('quote-facets');
    await choose(2,blue);
    assert.match(await summary.locator('li').innerText(),/5 ×/);
    await row(2).getByLabel('Stückzahl').fill('99');await picker.getByRole('alert').waitFor();
    assert.ok(await proceed.isDisabled());
    await picker.getByRole('button',{name:'Container 2 entfernen'}).click();
    await page.reload();await summary.locator('li').waitFor();
    assert.equal(await row(1).getByLabel('Stückzahl').inputValue(),'2');
    assert.ok(await row(1).locator('input[value="RAL 5010"]').isChecked());
    await shot('quote-selection');
    await proceed.click();await page.getByLabel('Vorname').fill('Test');await shot('quote-details');
    await page.getByRole('button',{name:'Containerauswahl bearbeiten',exact:true}).click();
    assert.equal(await row(1).getByLabel('Containertyp').inputValue(),blue.type);
    await page.goto(base+'/angebot/?id=11156&qty=3');
    await page.waitForURL(base+'/angebot/');
    assert.equal(await summary.locator('li').count(),2);
    await summary.locator('li').first().getByRole('button',{name:'Menge erhöhen'}).click();
    await page.reload();
    await page.waitForFunction(()=>document.querySelectorAll('.quote-lines li').length===2);
    assert.equal(await summary.getByLabel('Menge',{exact:true}).first().inputValue(),'4');
    await page.getByLabel('Vorname').waitFor();
    const darkSlug='/product/10-fuss-seecontainer-high-cube-dunkelgrau-ral-7016/';
    await page.goto(base+darkSlug);
    await page.getByLabel('Menge',{exact:true}).fill('3');
    if(width===390){
      await page.getByRole('button',{name:'Menü',exact:true}).click();
      await page.locator('.menu-quote').click();
    }else await page.locator('.nav-offer').click();
    await page.waitForURL(base+'/angebot/');
    await page.getByLabel('Vorname').waitFor();
    assert.match(await summary.locator('li').first().innerText(),/10Fuß Seecontainer High Cube Dunkelgrau RAL 7016/);
    assert.equal(await summary.getByLabel('Menge',{exact:true}).first().inputValue(),'3');
    assert.equal(await summary.locator('li').count(),3);
    await page.goto(base+'/product/20-fuss-high-cube-container-neu/');
    await page.getByLabel('Menge',{exact:true}).fill('5');
    await page.getByLabel('Ausführung').selectOption('11023');
    await page.locator('.wp-quote-float').click();await page.waitForURL(base+'/angebot/');
    assert.equal(await summary.locator('li').first().getByLabel('Variante').inputValue(),'11023');
    assert.equal(await summary.getByLabel('Menge',{exact:true}).first().inputValue(),'5');
    await page.evaluate(()=>{localStorage.removeItem('hahn-enquiry');sessionStorage.removeItem('hahn-address')});
    await page.goto(base);
    if (width === 390) {
      assert.ok(await page.locator('.search-dock').isHidden());
      await page.locator('.port-actions').getByRole('link', {name:'Angebot anfordern'}).click();
      await page.waitForURL(base+'/angebot/');
      await page.goto(base+'/geschaft/?q=IICL5&size=20+Fu%C3%9F');
    } else {
      await page.getByLabel('Containergröße').selectOption('20 Fuß');
      await page.getByLabel('Container suchen',{exact:true}).fill('IICL5');
      const firstLoad=await page.evaluate(()=>performance.timeOrigin);
      await page.getByRole('button',{name:'Container finden'}).click();
      await page.waitForURL(u=>u.pathname==='/geschaft/');
      assert.equal(await page.evaluate(()=>performance.timeOrigin),firstLoad,'finder should keep the current document');
    }
    await page.locator('.catalog-results .wp-tile').first().waitFor();
    assert.equal(await page.locator('.catalog-results .wp-tile').count(),1);
    await page.getByRole('link',{name:'Suche entfernen'}).click();
    await page.waitForURL(u=>!u.searchParams.get('q')&&u.searchParams.get('size')==='20 Fuß');
    assert.ok(await page.locator('.catalog-results .wp-tile').count()>1);
    if(width===390) { const toggle=page.getByRole('button',{name:/Filter & Sortierung/}); assert.ok(await toggle.isVisible()); assert.equal(await toggle.getAttribute('aria-expanded'),'false'); }
    const shop=page.locator('#suche');
    if(width===390)await page.getByRole('button',{name:/Filter & Sortierung/}).click();
    const swatches=shop.getByRole('group',{name:'Farbe'});
    const origin=await page.evaluate(()=>performance.timeOrigin);
    const expectedCount=ral=>source.products.filter(p=>p.size==='20' && (p.attributes.Color||'').split(',').map(v=>v.trim()).includes(ral)).length;
    for(const ral of ['RAL 5010','RAL 7040']){
      await swatches.getByRole('radio',{name:ral,exact:true}).check();
      await page.waitForURL(u=>u.searchParams.get('color')===ral);
      assert.equal(await page.locator('.catalog-results .wp-tile').count(),expectedCount(ral));
      assert.ok(await swatches.getByRole('radio',{name:ral,exact:true}).isChecked());
    }
    assert.equal(await page.evaluate(()=>performance.timeOrigin),origin);
    if(width===390)assert.equal(await page.getByRole('button',{name:/Filter & Sortierung/}).getAttribute('aria-expanded'),'true');
    await page.goBack();await page.waitForURL(u=>u.searchParams.get('color')==='RAL 5010');
    assert.ok(await swatches.getByRole('radio',{name:'RAL 5010'}).isChecked());
    await page.goForward();await page.reload();await page.locator('.catalog-results .wp-tile').first().waitFor();
    assert.equal(await page.locator('.catalog-results .wp-tile').count(),expectedCount('RAL 7040'));
    if(width===390)await page.getByRole('button',{name:/Filter & Sortierung/}).click();
    await swatches.scrollIntoViewIfNeeded();await shot('shop-colours');
    await page.getByRole('link',{name:'Farbe entfernen'}).click();
    await page.waitForURL(u=>!u.searchParams.has('color')&&u.searchParams.get('size')==='20 Fuß');
    await page.goto(base+'/product-category/10ft-container/');
    if(width===390)await page.getByRole('button',{name:/Filter & Sortierung/}).click();
    assert.equal(await swatches.getByRole('radio',{name:'RAL 7040'}).count(),0);
    await swatches.getByRole('radio',{name:'RAL 7016'}).check();
    assert.match(page.url(),/product-category\/10ft-container/);
    await page.goto(base+'/geschaft/?page=2');
    if(width===390)await page.getByRole('button',{name:/Filter & Sortierung/}).click();
    await shop.getByRole('radio',{name:'10 Fuß',exact:true}).check();
    await page.waitForURL(u=>!u.searchParams.has('page') && u.searchParams.has('size'));
    await page.goto(base);
    const offers=page.getByRole('tabpanel',{name:'New'});
    assert.equal(await offers.locator('article').count(),8);
    assert.equal(await offers.locator('.wp-tile-info').first().evaluate(el=>getComputedStyle(el).opacity),'1');
    const first=await offers.locator('.wp-tile-name').first().textContent();
    await page.getByRole('tab',{name:'Featured',exact:true}).click();
    assert.notEqual(await page.locator('#offer-results .wp-tile-name').first().textContent(),first);
    await page.getByRole('tab',{name:'Top Sellers',exact:true}).click();
    await page.getByRole('button',{name:'Weitere Angebote'}).click();
    await page.getByRole('button',{name:'Vorherige Angebote'}).click();
    const feature = page.getByRole('region', {name: 'Container zum Verkaufen'});
    const rail = feature.locator('.wp-slide-row');
    await rail.scrollIntoViewIfNeeded();
    const left = i => rail.locator('.wp-slide').nth(i).evaluate(el => el.getBoundingClientRect().left - el.parentElement.getBoundingClientRect().left);
    const closeToStart = async i => assert.ok(Math.abs(await left(i)) < 1, 'Card begins at leading edge');
    await closeToStart(0);
    assert.equal(await rail.locator('.wp-slide').count(), 5);
    await feature.getByRole('button', {name: 'Nächste Folie'}).click();
    await closeToStart(1);
    await feature.getByRole('button', {name: 'Vorherige Folie'}).click();
    await closeToStart(0);
    assert.ok(await feature.getByRole('button', {name:'Diashow starten'}).isVisible());
    // Straddle the end of the loop with the clock paused. Visible cards must keep their positions.
    const seam = await rail.evaluate(el => {
      const cards = [...el.children];
      const animations = cards.map(card => card.getAnimations()[0]);
      const cycle = animations[0].effect.getTiming().duration;
      const viewport = el.getBoundingClientRect();
      const positions = t => {
        for (const a of animations) a.currentTime = t;
        return cards.map(card => card.getBoundingClientRect().left - viewport.left);
      };
      const before = positions(cycle - 1), after = positions(cycle + 1);
      positions(0);
      return before.every((x,i) => x >= viewport.width || x + cards[i].offsetWidth <= 0 || Math.abs(after[i]-x) < 1);
    });
    assert.ok(seam, 'No visible jump where the rail wraps');
    await page.emulateMedia({reducedMotion:'no-preference'});
    await feature.getByRole('button', {name:'Diashow pausieren'}).waitFor();
    const moved = await rail.evaluate(async el => {
      const card = el.firstElementChild;
      const sample = () => card.getBoundingClientRect().left;
      const x0 = sample();
      await new Promise(resolve => setTimeout(resolve, 250));
      const x1 = sample();
      await new Promise(resolve => setTimeout(resolve, 250));
      return [x0 - x1, x1 - sample()];
    });
    assert.ok(moved.every(distance => distance > 1 && distance < 45), 'Cards travel steadily left');
    await feature.getByRole('button', {name:'Diashow pausieren'}).click();
    await feature.getByRole('button', {name:'Diashow starten'}).waitFor();
    const paused = await left(1);
    await page.waitForTimeout(160);
    assert.ok(Math.abs(await left(1) - paused) < 1, 'Pause holds the product still');
    await feature.getByRole('button', {name:'Diashow starten'}).click();
    await page.emulateMedia({reducedMotion:'reduce'});
    await feature.getByRole('button', {name:'Diashow starten'}).waitFor();
    if(process.env.HAHN_SCREEN_DIR){fs.mkdirSync(process.env.HAHN_SCREEN_DIR,{recursive:true});await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(process.env.HAHN_SCREEN_DIR,'home-'+width+'.png')})}
    await page.locator('.wp-mosaic').getByRole('link').first().click();await page.waitForURL('**/container-mit-offener-seite/');
    await page.goto(base+darkSlug);
    const surface=page.getByRole('button',{name:'Produktbild vergrößern'});
    const full=page.getByRole('dialog',{name:'Produktgalerie'});
    const selected=n=>page.getByRole('button',{name:'Bild '+n+' anzeigen',exact:true});
    const thumbCount=await page.locator('.thumbs button').count();
    assert.ok(thumbCount>=4);
    const cdp=width===390 ? await ctx.newCDPSession(page) : null;
    async function drag(area,dx,dy=0) {
      await area.scrollIntoViewIfNeeded();
      const box=await area.boundingBox();
      const x=box.x+box.width/2,y=box.y+box.height/2;
      if(cdp){
        const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
        await touch('touchStart',[{x,y}]);
        for(let i=1;i<=5;i++)await touch('touchMove',[{x:x+dx*i/5,y:y+dy*i/5}]);
        await touch('touchEnd',[]);
      }else {
        await page.mouse.move(x,y);await page.mouse.down();
        await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up();
      }
    }
    const nextPhoto=page.getByRole('button',{name:'Nächstes Produktbild',exact:true});
    const prevPhoto=page.getByRole('button',{name:'Vorheriges Produktbild',exact:true});
    const opacity=button=>button.evaluate(el=>Number(getComputedStyle(el).opacity));
    await surface.scrollIntoViewIfNeeded();
    const area=await surface.boundingBox();
    const middleY=area.y+area.height/2;
    if(!cdp) {
      await page.mouse.move(area.x+area.width/2,middleY);
      assert.equal(await opacity(nextPhoto),0);
      await page.mouse.move(area.x+area.width-12,middleY);
      assert.equal(await opacity(nextPhoto),1);
      assert.equal(await opacity(prevPhoto),0);
      await nextPhoto.click();
      assert.equal(await selected(2).getAttribute('aria-pressed'),'true');
      await page.mouse.move(area.x+12,middleY);
      assert.equal(await opacity(prevPhoto),1);
      assert.equal(await opacity(nextPhoto),0);
      await prevPhoto.click();
      await page.mouse.move(area.x+area.width/2,middleY);
      await page.mouse.wheel(120,4);
      await page.waitForSelector('.thumbs button:nth-child(2)[aria-pressed=true]');
      await page.mouse.wheel(35,1);
      await page.mouse.wheel(12,0);
      assert.equal(await selected(2).getAttribute('aria-pressed'),'true','momentum moves one photo');
      await page.mouse.wheel(-100,0);
      await page.waitForSelector('.thumbs button:first-child[aria-pressed=true]');
      const scrollBefore=await page.evaluate(()=>scrollY);
      await page.mouse.wheel(0,85);
      await page.waitForFunction(y=>scrollY>y,scrollBefore);
      assert.equal(await selected(1).getAttribute('aria-pressed'),'true');
    } else {
      await page.setViewportSize({width:820,height:950});
      await drag(surface,-96);
      assert.equal(await selected(2).getAttribute('aria-pressed'),'true','tablet swipe');
      await drag(surface,96);
      assert.equal(await opacity(nextPhoto),0);
      await page.setViewportSize({width:390,height:844});
    }
    assert.equal(await page.locator('.gallery-layout').getByText(/^Bild \d+ von \d+$/).count(),0);
    await drag(surface,-95,3);
    assert.equal(await selected(2).getAttribute('aria-pressed'),'true');
    assert.equal(await full.isVisible(),false,'a swipe must not open the enlarged viewer');
    await drag(surface,92);
    assert.equal(await selected(1).getAttribute('aria-pressed'),'true');
    await drag(surface,85);
    assert.equal(await selected(thumbCount).getAttribute('aria-pressed'),'true','wrap backwards');
    await surface.press('ArrowRight');
    assert.equal(await selected(1).getAttribute('aria-pressed'),'true');
    for(let i=1;i<=thumbCount;i++){
      await drag(surface,-90);
      assert.equal(await selected(i%thumbCount+1).getAttribute('aria-pressed'),'true');
      await surface.locator('img:not([aria-hidden])').evaluate(img=>img.decode());
    }
    await drag(surface,3,-84);
    assert.equal(await selected(1).getAttribute('aria-pressed'),'true','vertical gesture must not change photos');
    assert.equal(await full.isVisible(),false);
    await selected(4).click();
    if(cdp)await surface.tap();else await surface.click();
    await full.waitFor();await drag(full.locator('.gallery-full'),-100);
    assert.equal(await page.locator('.thumbs button[aria-pressed=true]').getAttribute('aria-label'),'Bild 5 anzeigen');
    await drag(full.locator('.gallery-full'),100);
    assert.equal(await page.locator('.thumbs button[aria-pressed=true]').getAttribute('aria-label'),'Bild 4 anzeigen');
    assert.equal(await full.locator('footer').count(),0);
    await full.getByRole('button',{name:'Galerie schließen'}).click();
    assert.equal(await selected(4).getAttribute('aria-pressed'),'true');
    await surface.scrollIntoViewIfNeeded();await shot('swipe-gallery');
    if(cdp)await cdp.detach();
    await page.goto(base+'/product/gebrauchter-20-fuss-standard-seecontainer-blau-iicl5/');
    await surface.press('ArrowRight');assert.ok(await page.getByRole('button',{name:'Bild 2 anzeigen',exact:true}).getAttribute('aria-pressed')==='true');
    await page.getByRole('button',{name:'Produktbild vergrößern'}).click();
    await page.getByRole('dialog',{name:'Produktgalerie'}).waitFor();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.getByRole('button',{name:'Bild 3 anzeigen',exact:true}).getAttribute('aria-pressed'),'true');
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog',{name:'Produktgalerie'}).isVisible(),false);
    if(process.env.HAHN_SCREEN_DIR)await page.screenshot({path:path.join(process.env.HAHN_SCREEN_DIR,'produkt-'+width+'.png')});
    await page.getByRole('tab',{name:'20ft',exact:true}).click();await page.getByRole('tabpanel',{name:'20ft'}).getByRole('heading',{name:/IICL5-klassifiziert/}).waitFor();
    await page.getByRole('tab',{name:'Versand & Lieferung'}).click();assert.match(await page.getByRole('tabpanel',{name:'Versand & Lieferung'}).innerText(),/2–4 Werktagen/);
    const pages=[...new Set([...Object.keys(design.pages).filter(s=>s!=='product-shipping').map(s=>s==='kontaktieren-sie-uns'?'kontakt':s),'geschaft','warenkorb','kasse','angebot','mein-konto','wunschliste','der-blog'])];
    for(const slug of pages){
      const res=await page.goto(base+'/'+slug+'/');assert.equal(res.status(),200,slug);
      const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,h1:document.querySelector('main h1')?.textContent,raw:/\[(?:vc_|woodmart_|request_a_quote|contact-form-7)/.test(document.querySelector('main').textContent)}));
      assert.ok(layout.width<=width+1,slug+' overflow '+layout.width+' at '+width);assert.ok(layout.h1,slug);assert.equal(layout.raw,false,slug);
      assert.equal(await homeLogo.locator('img').getAttribute('src'),'/media/wordmark.webp',slug+' header logo');
      assert.equal(await homeLogo.locator('img').evaluate(img=>img.offsetWidth),logoWidth,slug+' header width');
      assert.equal((await homeLogo.textContent()).trim(),'');
      if(slug==='geschaft'){
        const deepCard=page.locator('.catalog-results .wp-tile-picture').nth(9);
        await deepCard.scrollIntoViewIfNeeded();
        const depth=await page.evaluate(()=>scrollY);
        const productHref=await deepCard.getAttribute('href');
        await deepCard.click();
        await page.waitForURL('**'+productHref);
        await page.goBack();
        await page.waitForURL('**/geschaft/');
        await page.waitForFunction(y=>Math.abs(scrollY-y)<110,depth,{timeout:4500});
        await page.evaluate(()=>scrollTo(0,0));
      }
      if(slug==='faqs'){assert.equal(await page.locator('main details').count(),9);await page.locator('main details summary').first().click();assert.match(await page.locator('main details[open]').innerText(),/Lager/)}
      if(slug==='burocontainer'){await page.getByRole('tab',{name:'Fassaden',exact:true}).click();assert.match(await page.getByRole('tabpanel',{name:'Fassaden',exact:true}).innerText(),/Fassadengestaltung/)}
      if(slug==='mehrwertsteuer-und-abgaben')assert.match(await page.locator('main').innerText(),/1\.749,30/);
      if(slug==='versandbedingungen')assert.match(await page.locator('main').innerText(),/Bearbeitungszeit/);
      if(slug==='uber-uns'){
        const main=page.locator('main'),copy=await main.innerText();
        for(const text of ['freundlichen, lokalen Service','Containerumzug','Onsite- und Offsite-Änderungen','3-jährige Reparatur- oder Ersatzgarantie','Öffnungszeiten'])assert.ok(copy.includes(text),text);
        assert.equal(await main.locator('.about-page figure img').count(),4);
        assert.equal(await main.locator('a[href^="tel:"]').count(),1);
      }
      assert.equal(await page.locator('main .lucide-arrow-right,main .lucide-arrow-up-right,main .lucide-chevron-right,main .lucide-chevron-left').count(),0);
      if(['angebot','uber-uns'].includes(slug))assert.ok(await page.locator('main script[type="application/ld+json"]').count());
      if(process.env.HAHN_SCREEN_DIR&&['geschaft','angebot','versandbedingungen','uber-uns'].includes(slug))await page.screenshot({path:path.join(process.env.HAHN_SCREEN_DIR,slug+'-'+width+'.png')});
    }
    if(width===390)for(const product of source.products){
      await page.goto(base+'/product/'+product.slug+'/');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),product.slug+' overflows the mobile viewport');
    }
    if(width===390){
      for(const testWidth of [320,768]){
        await page.setViewportSize({width:testWidth,height:844});
        for(const route of ['/', '/uber-uns/', '/angebot/', '/angebot/?id=11156&qty=1']){
          await page.goto(base+route);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflow at '+testWidth);
        }
      }
    }
    assert.deepEqual(errors,[]);console.log('PASS '+width+'px: shop disclosure and focus, attribute filtering and matching variants, product and navigation quote buttons, variant merging, reload and product handoff, original About content, 4 local font families, 5 category tiles, quick search, finder navigation, removable filters, offer tabs, carousel, zoom, product tabs, '+pages.length+' information and shop routes without overflow or exposed shortcodes.');
    await ctx.close();
  }
  const page=await browser.newPage();page.setDefaultTimeout(8000);
  await page.goto(base+'/mein-konto/lost-password/');await page.getByLabel('Benutzername oder E-Mail-Adresse').fill('kunde@example.test');await page.getByRole('button',{name:'Passwort zurücksetzen'}).click();await page.getByRole('status').waitFor();
  const reset=testMailbox()[0].link;
  await page.goto(base+reset);await page.getByLabel('Neues Passwort',{exact:false}).fill('Kundenkonto-Neues-Passwort');await page.getByRole('button',{name:'Passwort speichern'}).click();
  await page.getByLabel('Benutzername oder E-Mail-Adresse').fill('kunde');await page.locator('input[name=password]').fill('Kundenkonto-Neues-Passwort');await page.getByRole('button',{name:'Anmelden'}).click();await page.getByRole('heading',{name:'Mein Kundenkonto'}).waitFor();
  await page.getByRole('button',{name:'Abmelden'}).click();await page.getByRole('button',{name:'Anmelden'}).waitFor();assert.equal(testMailbox().length,0);
  console.log('PASS local account sign-in, sign-out and one-time password reset.');
} finally {if(browser)await browser.close();server.kill();}
