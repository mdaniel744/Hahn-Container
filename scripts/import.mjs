import fs from 'node:fs';import {importSnapshot,products,pages} from '../lib/db.mjs';
const data=JSON.parse(fs.readFileSync(process.argv[2]||'data/snapshot.json','utf8'));
importSnapshot(data);
console.log(JSON.stringify({products:products().length,variants:products().reduce((a,p)=>a+p.variants.length,0),pages:pages().length}));