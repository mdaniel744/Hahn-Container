import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {confirmationPath} from './confirmation-path.mjs';
let connection;
export function db(){
 if(connection)return connection;
 const file=process.env.HAHN_DB || path.resolve('var/store.sqlite');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 connection=new DatabaseSync(file);
 connection.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=8000;
 CREATE TABLE IF NOT EXISTS resources(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS submissions(ref TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, request_key TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reservations(item INTEGER NOT NULL, quantity INTEGER NOT NULL, ref TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS invoice_approvals(hash TEXT PRIMARY KEY,email TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS inbox(ref TEXT PRIMARY KEY,recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS confirmation_views(ref TEXT PRIMARY KEY NOT NULL);
 `);
 return connection;
}
// Content pages only. The product catalog lives in the Ecom King dashboard (lib/catalog.mjs).
export function importPages(data){
 const sql=db();
 if(!Array.isArray(data.pages)||!data.pages.length)throw Error('Unvollständige Seiten');
 sql.exec('BEGIN IMMEDIATE');
 try{
 sql.exec('DELETE FROM resources');
 const page=sql.prepare('INSERT INTO resources VALUES(?,?,?)');
 for(const p of data.pages)page.run(p.id,p.slug,JSON.stringify(p));
 sql.exec('COMMIT');
 }catch(error){sql.exec('ROLLBACK');throw error}
}
export function pages(){return db().prepare('SELECT data FROM resources WHERE slug <> ? ORDER BY id').all(confirmationPath.slice(1,-1)).map(r=>JSON.parse(r.data))}
export function findPage(slug){const r=db().prepare('SELECT data FROM resources WHERE slug=?').get(slug);return r&&JSON.parse(r.data)}
