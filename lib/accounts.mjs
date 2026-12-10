import {createHash, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto';
import {db} from './db.mjs';

const digest=value=>createHash('sha256').update(value).digest('hex');
const random=()=>randomBytes(32).toString('hex');
function accountDb(){
  const sql=db();
  sql.exec(`CREATE TABLE IF NOT EXISTS test_customers(email TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password_hash TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_sessions(hash TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_resets(hash TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS customer_test_mail(email TEXT PRIMARY KEY,link TEXT NOT NULL);`);
  return sql;
}
function customer(login){return accountDb().prepare('SELECT * FROM test_customers WHERE email=? OR username=?').get(login,login)}
export function provision(email,password){
  const sql=accountDb(),salt=random(),name=email.split('@')[0];
  sql.prepare('INSERT INTO test_customers(email,username,salt,password_hash) VALUES(?,?,?,?)').run(email,name,salt,scryptSync(password,salt,64).toString('hex'));
}
export function signIn(login,password,remember){
  const sql=accountDb(),user=customer(login),computed=scryptSync(password,user?.salt||'hahn-local-dummy',64);
  if(!user||!timingSafeEqual(computed,Buffer.from(user.password_hash,'hex')))return null;
  const token=random(),seconds=remember?2592000:43200;
  sql.prepare('INSERT INTO customer_sessions VALUES(?,?,?)').run(digest(token),user.email,Date.now()+seconds*1000);
  return {token,seconds};
}
export function currentCustomer(token){if(!token)return null;return accountDb().prepare('SELECT email FROM customer_sessions WHERE hash=? AND expires>?').get(digest(token),Date.now())?.email}
export function signOut(token){if(token)accountDb().prepare('DELETE FROM customer_sessions WHERE hash=?').run(digest(token))}
export function requestReset(login){
  const user=customer(login);if(!user)return;
  const sql=accountDb(),token=random(),link='/mein-konto/lost-password/?key='+token;
  sql.exec('BEGIN IMMEDIATE');
  try{
    sql.prepare('DELETE FROM customer_resets WHERE email=?').run(user.email);
    sql.prepare('INSERT INTO customer_resets VALUES(?,?,?)').run(digest(token),user.email,Date.now()+1800000);
    sql.prepare('INSERT OR REPLACE INTO customer_test_mail VALUES(?,?)').run(user.email,link);sql.exec('COMMIT');
  }catch(e){sql.exec('ROLLBACK');throw e}
}
export function finishReset(key,password){
  const sql=accountDb();sql.exec('BEGIN IMMEDIATE');
  try{
    const row=sql.prepare('SELECT email FROM customer_resets WHERE hash=? AND expires>?').get(digest(key),Date.now());
    if(row){
      const salt=random();sql.prepare('UPDATE test_customers SET salt=?,password_hash=? WHERE email=?').run(salt,scryptSync(password,salt,64).toString('hex'),row.email);
      for(const table of ['customer_resets','customer_sessions','customer_test_mail'])sql.prepare('DELETE FROM '+table+' WHERE email=?').run(row.email);
    }
    sql.exec('COMMIT');return !!row;
  }catch(e){sql.exec('ROLLBACK');throw e}
}
export function testMailbox(){return accountDb().prepare('SELECT email,link FROM customer_test_mail').all()}
