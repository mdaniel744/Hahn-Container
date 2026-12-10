import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
let connection;
export function db(){
 if(connection)return connection;
 const file=process.env.HAHN_DB || path.resolve('var/store.sqlite');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 connection=new DatabaseSync(file);
 connection.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=8000;
 CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,slug TEXT UNIQUE, public INTEGER NOT NULL, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS resources(id INTEGER PRIMARY KEY, slug TEXT UNIQUE, data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS submissions(ref TEXT PRIMARY KEY, token TEXT UNIQUE NOT NULL, request_key TEXT UNIQUE NOT NULL, fingerprint TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL, created TEXT NOT NULL, payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reservations(item INTEGER NOT NULL, quantity INTEGER NOT NULL, ref TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS invoice_approvals(hash TEXT PRIMARY KEY,email TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS inbox(ref TEXT PRIMARY KEY,recipient TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL);
 `);
 return connection;
}
export function importSnapshot(data){
 const sql=db();
 if(!data.products?.length || !Array.isArray(data.pages))throw Error('Unvollständiger Katalog');
 sql.exec('BEGIN IMMEDIATE');
 try{
 sql.exec('UPDATE products SET public=0; DELETE FROM resources');
 const item=sql.prepare('INSERT INTO products(id,slug,public,data) VALUES(?,?,1,?) ON CONFLICT(id) DO UPDATE SET slug=excluded.slug,public=1,data=excluded.data');
 for(const p of data.products)item.run(p.id,p.slug,JSON.stringify(p));
 const page=sql.prepare('INSERT INTO resources VALUES(?,?,?)');
 for(const p of data.pages)page.run(p.id,p.slug,JSON.stringify(p));
 sql.exec('COMMIT');
 }catch(error){sql.exec('ROLLBACK');throw error}
}
export function products(){return db().prepare('SELECT data FROM products WHERE public=1 ORDER BY id DESC').all().map(r=>JSON.parse(r.data))}
export function pages(){return db().prepare('SELECT data FROM resources ORDER BY id').all().map(r=>JSON.parse(r.data))}
export function findProduct(id){const r=db().prepare('SELECT data FROM products WHERE public=1 AND id=?').get(id);return r&&JSON.parse(r.data)}
export function findSlug(slug){const r=db().prepare('SELECT data FROM products WHERE public=1 AND slug=?').get(slug);return r&&JSON.parse(r.data)}
export function findPage(slug){const r=db().prepare('SELECT data FROM resources WHERE slug=?').get(slug);return r&&JSON.parse(r.data)}
