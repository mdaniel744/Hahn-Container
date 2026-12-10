import assert from 'node:assert/strict';
import fs from 'node:fs';import http from 'node:http';import next from 'next';import {products,pages} from '../lib/db.mjs';import {aliases} from '../lib/paths.mjs';
const app=next({dev:false,dir:process.cwd(),hostname:'127.0.0.1'});await app.prepare();
const server=http.createServer(app.getRequestHandler());await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port;const seen=new Set(),assets=new Set(),ps=products(),cat=new Set(ps.flatMap(p=>p.categories.map(c=>c.slug)));
const redirects={...JSON.parse(fs.readFileSync('data/redirects.json')),...aliases,'/shop/':'/geschaft/','/cart/':'/warenkorb/','/checkout/':'/kasse/'};
let todo=new Set(['/',...pages().map(p=>'/'+p.slug+'/'),...ps.map(p=>'/product/'+p.slug+'/'),...[...cat].map(s=>'/product-category/'+s+'/'),'/robots.txt','/sitemap.xml','/informationen/','/container-masse/','/angebot/','/kontakt/','/vertrieb/']);
try{
 for(const [old,target] of Object.entries(redirects)){let r=await fetch(base+old,{redirect:'manual'});assert.ok([301,308].includes(r.status),old+' -> '+r.status);const dest=new URL(r.headers.get('location'),base);assert.equal(dest.pathname+dest.search,target);await r.arrayBuffer()}
 for(const route of todo){if(seen.has(route))continue;seen.add(route);const res=await fetch(base+route);assert.equal(res.status,200,route);const content=await res.text();assert.ok(res.headers.get('x-robots-tag')?.includes('noindex'),route);
 if(route.startsWith('/product/')&&!redirects[route]){assert.ok(content.includes('application/ld+json'));assert.ok(content.includes('rel="canonical"'))}
 for(const [,value] of content.matchAll(/<(?:a|img)\b[^>]*?\s(?:href|src)="([^"]+)"/g)){
 if(!value.startsWith('/')||value.startsWith('//'))continue;const u=new URL(value.replaceAll('&amp;','&'),base);if(u.pathname.startsWith('/media/'))assets.add(u.pathname);else if(!u.pathname.startsWith('/_next/'))todo.add(u.pathname)
 }}
 for(const src of Object.values(JSON.parse(fs.readFileSync('data/migration.json','utf8')).sourceMedia))assets.add(src);
 for(const font of fs.readdirSync('public/fonts').filter(s=>/\.(woff2?|ttf)$/.test(s)))assets.add('/fonts/'+font);
 for(const dir of ['display','thumb'])for(const name of fs.readdirSync('public/media/'+dir))assets.add('/media/'+dir+'/'+name);
 for(const p of ps)for(const img of p.images){assets.add(img.src);assets.add(img.preview)}
 for(const asset of assets){assert.ok(fs.existsSync('public'+decodeURIComponent(asset)),asset);const r=await fetch(base+asset,{method:'HEAD'});assert.equal(r.status,200,asset);assert.ok(Number(r.headers.get('content-length'))>0,asset)}
 console.log(JSON.stringify({routes:seen.size,redirects:Object.keys(redirects).length,localAssetUrls:assets.size,broken:0}))
}finally{await new Promise(resolve=>server.close(resolve));await app.close()}
