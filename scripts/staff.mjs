import {randomBytes} from 'node:crypto';import {db} from '../lib/db.mjs';import {secret,digest} from '../lib/staff.mjs';
const [cmd,value]=process.argv.slice(2);
if(cmd==='approve-invoice'&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)){const code=randomBytes(12).toString('hex');db().prepare('INSERT INTO invoice_approvals(hash,email) VALUES(?,?)').run(digest(code),value.toLowerCase());console.log('Einmalige B2B-Testfreigabe:',code)}
else if(cmd==='payment-received'&&value){const r=db().prepare("UPDATE submissions SET status='paid' WHERE ref=? AND kind='order' AND status IN ('awaiting_payment','invoice_due')").run(value);console.log(r.changes?'Zahlungseingang bestätigt.':'Kein offener Auftrag mit dieser Referenz.')}
else console.log('Lokales Testpostfach: http://127.0.0.1:4391/vertrieb/\nZugangscode:',secret());
