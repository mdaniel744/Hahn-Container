import {db} from '../lib/db.mjs';
const messages=db().prepare('SELECT * FROM inbox ORDER BY rowid DESC').all();
for(const m of messages)console.log(m.ref,m.subject,'\n',m.body,'\n');
if(!messages.length)console.log('Keine Nachrichten im lokalen Testpostfach.');