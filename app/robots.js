import {publicIndexing, siteUrl} from '../lib/site.mjs';

export default function robots() {
  if (!publicIndexing) return {rules: {userAgent: '*', disallow: '/'}};
  return {
    rules: [
      {userAgent: ['Googlebot', 'Googlebot-Image'], allow: '/'},
      {userAgent: '*', allow: '/'},
    ],
    sitemap: siteUrl + '/sitemap.xml',
  };
}
