import {randomUUID} from 'node:crypto';
import {db} from '../../../lib/db.mjs';
import {digest} from '../../../lib/staff.mjs';
export async function POST(req){
 let input;try{input=await req.json()}catch{return Response.json({error:'Ungültige Nachricht.'},{status:400})}
 const fields=Object.fromEntries(['name','email','company','phone','message'].map(k=>[k,typeof input[k]==='string'?input[k].trim().slice(0,k==='message'?1600:160):'']));
 if(!fields.name||!fields.message||!/^\S+@[^\s@]+\.[^\s@]+$/.test(fields.email)||typeof input.key!=='string'||!/^[a-zA-Z0-9-]{24,80}$/.test(input.key))return Response.json({error:'Bitte geben Sie Name, E-Mail und Nachricht ein.'},{status:422});
 const sql=db(),hash=digest(JSON.stringify(fields));sql.exec('BEGIN IMMEDIATE');
 try{const existing=sql.prepare('SELECT fingerprint,ref FROM submissions WHERE request_key=?').get(input.key);if(existing){sql.exec('ROLLBACK');return existing.fingerprint===hash?Response.json({ref:existing.ref}):Response.json({error:'Die Referenz wurde bereits verwendet.'},{status:409})}
 const ref='HC-K-'+randomUUID().slice(0,8).toUpperCase();
 const payload=JSON.stringify({customer:{first:fields.name,last:'',email:fields.email,company:fields.company,phone:fields.phone,notes:fields.message},lines:[],totals:null});
 sql.prepare('INSERT INTO submissions VALUES(?,?,?,?,?,?,?,?)').run(ref,randomUUID(),input.key,hash,'contact','received',new Date().toISOString(),payload);
 sql.prepare('INSERT INTO inbox VALUES(?,?,?,?)').run(ref,'vertrieb@example.test','Kontaktnachricht '+ref,payload);
 sql.exec('COMMIT');return Response.json({ref},{status:201})
 }catch{sql.exec('ROLLBACK');return Response.json({error:'Die Nachricht konnte nicht gespeichert werden.'},{status:500})}
}