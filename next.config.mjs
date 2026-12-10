import fs from 'node:fs';
import {aliases} from './lib/paths.mjs';
import path from 'node:path';
export default {
 trailingSlash:true, poweredByHeader:false, devIndicators:false,
 images:{remotePatterns:[{protocol:'https',hostname:'wizrktgdocaemfkzlkxp.supabase.co',pathname:'/storage/v1/object/public/**'}]},
 outputFileTracingRoot:path.resolve('..'), experimental:{cpus:2},
 async headers(){return [{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Referrer-Policy',value:'same-origin'}]}]},
 async redirects(){const migrated={...JSON.parse(fs.readFileSync(new URL('./data/redirects.json',import.meta.url),'utf8')),...aliases};return [...Object.entries(migrated).map(([source,destination])=>({source,destination,permanent:true})),
 {source:'/shop',destination:'/geschaft/',permanent:true},
 {source:'/cart',destination:'/warenkorb/',permanent:true},
 {source:'/checkout',destination:'/kasse/',permanent:true}
 ]}
};