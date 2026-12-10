import {randomBytes} from 'node:crypto';
import {provision,testMailbox} from '../lib/accounts.mjs';
const [action,value]=process.argv.slice(2);
if(action==='inbox'){for(const mail of testMailbox())console.log(mail.email,'http://127.0.0.1:4391'+mail.link)}
else if(action==='create'&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.test$/i.test(value||'')){const password=randomBytes(18).toString('base64url');provision(value.toLowerCase(),password);console.log('Lokales Testkonto:',value,'\nPasswort:',password)}
else console.log('npm run customer -- create kunde@example.test\nnpm run customer -- inbox');
