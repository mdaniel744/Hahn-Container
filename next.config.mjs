import fs from 'node:fs';
import {aliases} from './lib/paths.mjs';
import path from 'node:path';

const publicIndexing = process.env.SITE_INDEXING === 'true'
  && process.env.SITE_URL?.replace(/\/+$/, '') === 'https://hahncontainer.de';
const noIndexHeader = {key: 'X-Robots-Tag', value: 'noindex, nofollow'};
const privateSections = ['api', 'bestaetigung', 'mein-konto', 'vertrieb', 'kasse', 'warenkorb', 'wunschliste'];

export default {
 // Freeze the decision so static robots.txt and runtime metadata use the same release setting.
 env: {HAHN_PUBLIC_INDEXING: publicIndexing ? 'true' : 'false'},
 trailingSlash:true, poweredByHeader:false, devIndicators:false,
 images:{remotePatterns:[{protocol:'https',hostname:'wizrktgdocaemfkzlkxp.supabase.co',pathname:'/storage/v1/object/public/**'}]},
 outputFileTracingRoot:path.resolve('..'), experimental:{cpus:2},
 async headers() {
   const headers = [{key: 'Referrer-Policy', value: 'same-origin'}];
   if (!publicIndexing) headers.push(noIndexHeader);
   return [
     {source: '/:path*', headers},
     ...(publicIndexing ? privateSections.map(section => ({
       source: `/${section}/:path*`, headers: [noIndexHeader],
     })) : []),
   ];
 },
 async redirects(){const migrated={...JSON.parse(fs.readFileSync(new URL('./data/redirects.json',import.meta.url),'utf8')),...aliases};return [...Object.entries(migrated).map(([source,destination])=>({source,destination,permanent:true})),
 {source:'/shop',destination:'/geschaft/',permanent:true},
 {source:'/cart',destination:'/warenkorb/',permanent:true},
 {source:'/checkout',destination:'/kasse/',permanent:true}
 ]}
};
