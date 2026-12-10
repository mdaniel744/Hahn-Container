import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {makeInterfaceMedia} from './interface-media.mjs';
const data=JSON.parse(await fs.readFile('data/snapshot.json','utf8'));
await fs.mkdir('public/media/preview',{recursive:true});
const images=new Set(data.products.flatMap(p=>p.images.map(i=>i.src)));
for(const src of images){
 const out='public/media/preview/'+path.parse(src).name+'.webp';
 await sharp(path.join('public',src)).rotate().resize({width:620,withoutEnlargement:true}).webp({quality:80}).toFile(out);
}
for(const p of data.products)for(const i of p.images)i.preview='/media/preview/'+path.parse(i.src).name+'.webp';
await sharp('public/media/9793.jpeg').resize({width:1800,withoutEnlargement:true}).webp({quality:85}).toFile('public/media/hero.webp');
await sharp('public/media/10686.png').trim({background:'#ffffff',threshold:24}).png().toFile('public/media/brand.png');
await fs.writeFile('data/snapshot.json',JSON.stringify(data,null,2));

await makeInterfaceMedia();
