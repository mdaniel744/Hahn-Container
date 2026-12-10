# Hahn Container storefront

- Source language: German only (`<html lang="de">`; `stores.enabled_locales = []`, `google_content_language = "de"`). No locale routes.
- Catalog: read only from the Ecom King dashboard (Supabase). `lib/catalog.mjs` is the only catalog source; `data/snapshot.json` products and the SQLite `products` table are no longer used at runtime.
- Supabase connection: `.env.local` (gitignored) holds `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_STORE_ID` and `SITE_URL`. The site does not start without them. Never use a service-role key.
- Deployment: still local (port 3208 in development); hosting on the Namecheap VPS comes next.
- Indexing stays OFF (app/robots.js, layout `robots`, X-Robots-Tag in next.config.mjs) until the owner says to go live.

## Data access
- `lib/supabase.mjs`: `readTable(table, query)` always adds `store_id=eq.<STORE_ID>` (the anon key is shared by every store); `insertInquiry(row)` posts with `Prefer: return=minimal` and never reads back.
- Tables read: `products` (status=active), `categories` (order display_order), `product_families`, plus the Storage listing of `store-images/<store>/products/preview/` to know which previews exist (missing preview → original image).
- Mapping (`lib/catalog.mjs`): prices become integer cents, EUR net; `sale_price` < `price` → charged `price` = sale, `regular` = price. Attributes keep their German keys; `Kategorien` (comma-separated slugs) = category membership; `Containergröße` = size; `Außenlänge (cm)` etc. = specs and the /container-masse/ table. `reference_number` = old WordPress id (`ref`), used for design.json extras and curated shelf order.
- Families: every member is its own product and URL. The product page picker lists the members by the attribute that differs between them (today `Farbe`) and navigates. Listings show a family once (`listings()`), at the cheapest member's price with "ab".
- ISR: product, category, shop, home and sitemap revalidate every 60 s; every catalog fetch uses `next: { revalidate: 60 }`.

## Forms → `inquiries`
`lib/commerce.mjs`: contact (`HC-K-`), quote (`HC-A-`) and order (`HC-B-`) are saved in SQLite as `syncing`, inserted into `inquiries`, then finalized. If the insert fails, the local records are removed and the customer gets an error. Idempotent on the client `key`. `details`: `source`, `ref`, `contact{company,street,postcode,city,country,access}`, `lines[{product_id,slug,name,quantity,unit_price,sale_price}]` (EUR net), orders add `totals{net,shipping,vat,gross,vat_rate,currency}` and `payment`, quotes add `quote_items[{size,type,height,condition,color,model,quantity}]`.

## Still in the repo (not in the dashboard)
design.json (home hero, banners, extra product tabs, reviews, delivery tab), content pages (imported into SQLite `resources` by `npm run import`), 19 % VAT, the €370 net delivery (`lib/shared.mjs`) and the contact block. Demo tooling (mein-konto CLI accounts, /vertrieb/ inbox, invoice approvals) is unchanged.

## Known gaps
- `tests/browser.mjs`, `tests/links.mjs`, `tests/presentation.mjs` still target the old snapshot catalog and would submit real inquiries; they need rewriting before use. `npm test` (tests/commerce.test.mjs) is offline with a stubbed Supabase.
- No RLS gaps found: products, categories, product_families, stores and the Storage preview listing all read with the anon key; inquiries insert works.
