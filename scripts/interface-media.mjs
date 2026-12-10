import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export async function makeInterfaceMedia() {
  const design=JSON.parse(await fs.readFile('data/design.json','utf8'));
  const snapshot=JSON.parse(await fs.readFile('data/snapshot.json','utf8'));
  const editorial=new Set();
  function visit(item){
    if(!item||typeof item!=='object')return;
    if(typeof item.src==='string' && /^\/media\/\d+\./.test(item.src))editorial.add(item.src);
    for(const child of Object.values(item))visit(child);
  }
  visit(design);
  const gallery=snapshot.products.flatMap(p=>p.images.map(i=>i.src));
  const mediaRoot='public/media';
  async function resize(src,folder,width,quality){
    const name=path.parse(src).name+'.webp';
    await sharp(path.join('public',src)).rotate().resize({width,withoutEnlargement:true}).webp({quality,effort:5}).toFile(path.join(mediaRoot,folder,name));
  }
  await fs.mkdir(path.join(mediaRoot,'thumb'),{recursive:true});
  await fs.mkdir(path.join(mediaRoot,'display'),{recursive:true});
  for(const src of new Set([...gallery,...editorial]))await resize(src,'thumb',240,62);
  for(const src of editorial)await resize(src,'display',920,73);
  await sharp(path.join(mediaRoot,'9793.jpeg')).rotate().resize(1050,390,{fit:'cover',position:'centre'}).webp({quality:68}).toFile(path.join(mediaRoot,'catalog-banner.webp'));
  await sharp(path.join(mediaRoot,'10687.png')).trim({threshold:24}).resize({width:290,withoutEnlargement:true}).webp({quality:78,alphaQuality:70}).toFile(path.join(mediaRoot,'wordmark.webp'));
  await sharp(path.join(mediaRoot,'10686.png')).trim({threshold:24}).webp({lossless:true}).toFile(path.join(mediaRoot,'footer-mark.webp'));
}
