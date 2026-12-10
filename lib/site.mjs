// Public origin of the storefront, used for canonical, Open Graph, JSON-LD and sitemap URLs.
export const siteUrl = (process.env.SITE_URL || 'https://hahncontainer.de').replace(/\/+$/, '');
export const absolute = src => /^https?:\/\//.test(src || '') ? src : siteUrl + (src || '');
