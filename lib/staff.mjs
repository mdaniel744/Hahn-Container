import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import fs from 'node:fs';import path from 'node:path';
export function secret(){const folder=path.dirname(process.env.HAHN_DB||path.resolve('var/store.sqlite'));fs.mkdirSync(folder,{recursive:true});const f=path.join(folder,'staff.key');try{fs.writeFileSync(f,randomBytes(24).toString('hex'),{flag:'wx',mode:0o600})}catch(e){if(e.code!=='EEXIST')throw e}return fs.readFileSync(f,'utf8').trim()}
export const digest=s=>createHash('sha256').update(s).digest('hex');
export function same(a,b){return typeof a==='string'&&timingSafeEqual(Buffer.from(digest(a)),Buffer.from(digest(b)))}
export function sessionValue(){return digest('hahn-local-staff-session:'+secret())}
