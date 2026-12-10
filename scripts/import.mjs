// Imports the content pages from the snapshot. Products come from the Ecom King dashboard.
import fs from 'node:fs';import {importPages,pages} from '../lib/db.mjs';
const data=JSON.parse(fs.readFileSync(process.argv[2]||'data/snapshot.json','utf8'));
importPages(data);
console.log(JSON.stringify({pages:pages().length}));
