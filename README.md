# Hahn Container storefront

Local German-language storefront for Hahn Container GmbH. Prices are in EUR. The app uses the Next.js App Router and SQLite. The public catalog, original photographs, optimized previews and page content are included.

## Run locally

Use Node.js 24 with npm. Extract the archive into its own folder, open PowerShell there, and run:

```powershell
npm.cmd ci
.\Start-Hahn.cmd
```

Open http://127.0.0.1:4391/. The launcher imports the supplied snapshot and builds the app on first use. On subsequent launches it reuses the local database and build. Use Restart-Hahn.cmd to restart the desktop preview, or stop the running server with Ctrl+C before using Start-Hahn.cmd again. To rebuild after edits, run `npm.cmd run build` before launching again. On macOS or Linux use `npm ci`, `npm run import`, `npm run build`, then `npm start`.

## Try the two customer flows

* Search the shop for **IICL5**, select the blue 20-foot container, choose one unit and use **In den Warenkorb** to go to guest checkout. **Warenkorb bearbeiten** opens the editable cart. For standard German delivery enter a German address and select standard access. The test order shows €1,100.00 net goods, €370.00 net delivery including unloading, €279.30 VAT and €1,749.30 gross. Keep the confirmation URL to reopen it.
* In **Geschäft**, size, type, condition and RAL colour filters update the products immediately. Further specifications, net price, stock, offers and sorting are available in the same panel. Filter URLs can be shared or reopened.
* **Angebot anfordern** uses editable container rows. Choose size, container type, height, condition and colour in that order. Each choice reveals the compatible options for the next field. Where several models share these options, the model field selects the exact item. The live summary shows net prices. Complete selections survive refresh, and product quote buttons open delivery details with the chosen variant and quantity.
* The shop menu groups six categories by size and type. Hover or use the category button on desktop, or tap the disclosure in the mobile menu. Escape returns keyboard focus to the opener.
* Open **20 Fuß High Cube Container neu**, choose one of the two variants and set a quantity. **Angebot anfordern** carries both into the quote. Enter a delivery address, select the required unloading and add access details. The quote is saved with its own reference.
* Open http://127.0.0.1:4391/vertrieb/ and run `npm run staff` in a second terminal for the local access code. Orders, quote requests and contact messages appear in the test inbox. `npm run inbox` also lists saved staff notifications.

## Prices, payment and test data

Server-side checkout reloads the selected product and variant, checks availability and reserved stock, applies the confirmed €370.00 net standard German delivery fee once per order, and calculates 19% VAT on goods and freight. International destinations, islands and nonstandard unloading can be submitted for an individual quote. Repeating a submission with the same checkout key returns the original reference. The cart survives a reload in the same browser.

SEPA test orders use the order number as the payment reference and start in awaiting-payment status. The legacy site supplies bank coordinates with a pro forma invoice. This local build uses a sandbox payment workflow. Staff can record test receipt with `npm run staff -- payment-received HC-B-...`. To test the legacy approved-business invoice option, issue a one-use approval with `npm run staff -- approve-invoice buyer@example.test`, then use that email and code at checkout. The invoice term is seven days.

SQLite stores local records in `var/store.sqlite`. The local staff credential lives in `var/staff.key`. These files are generated per installation. Customers can use confirmation links without staff access. For production, Hahn must provide the bank/pro forma instructions and the sending mailbox or email provider. The existing local-only inbox captures all development notifications. Preview builds block search indexing. The VPS deployment enables indexing for the public storefront by building with SITE_URL=https://hahncontainer.de and SITE_INDEXING=true.

## Migration inventory

The source was the December 9, 2026 three-part WordPress backup, reconciled against the three live shop pages and the August 17 WooCommerce CSV. All 34 current product titles and selling prices matched the live shop. For source IDs 10743 and 11814, the December and live prices take precedence over the older CSV.

| Source material | Result |
| --- | --- |
| Published products | 34, including one product with two published variations |
| Populated categories | 6 |
| Published WordPress pages | 33, including utility pages and aliases |
| Public blog posts and downloadable products | 0 |
| Gallery entries | 242, representing 238 distinct original photographs |
| Original media files copied | 252 including brand and page imagery |
| Missing gallery files | 0 |
| Historical product slugs | 55 permanent redirects |
| Legacy navigation | 39 menu items across seven named menus reviewed |

The migration retains WooCommerce IDs, SKUs where supplied, current and regular prices, availability, options, category membership, attributes, gallery order and source slugs. The snapshot and gallery map are in `data/snapshot.json` and `data/migration.json`. Historical product paths are in `data/redirects.json`. Product descriptions and specifications come from the source. Where a separate SEO title or description was missing, the app derives product metadata from published content.

The homepage, shop, product, category, cart, guest checkout, quote, contact, dimensions, delivery and FAQ templates are implemented separately. Terms and other information pages reuse cleaned source content. Legacy utility aliases redirect to their German routes. The brand's Goslar address is used for contact. Three decorative homepage icon references (2328, 2326 and 2324) had no attachment record and were replaced in the layout. A malformed telephone link was removed during extraction.

## Repeat the migration

To import the supplied snapshot again, use `npm run import`. A repeat import updates records by WordPress ID and removes unpublished products from the public catalog. Orders and enquiries live separately.

To rebuild the snapshot from an updated backup, put the three matching WPvivid archive parts together in a folder. Use Python 3 and the installed Node dependencies:

```powershell
python scripts/extract.py "C:\path\to\hahn-backup"
node scripts/media.mjs
npm.cmd run import
npm.cmd run build
```

The extractor depends on the SQL table layout of this backup format. Review the counts, missing assets and redirects in `data/migration.json` before using a new snapshot. Credentials, historical customers, orders, private content and the source backup are excluded from the deliverable.

## Verification

The December 9 WordPress backup contains 34 published parent products, 198 assigned product tags and 238 distinct gallery photographs. The storefront matches tags by product or variation ID and image text by attachment identity. Dashboard products and variant prices continue to come from ECOM. Historical upload paths, including registered thumbnail sizes, redirect to the corresponding photograph. The sitemap lists full-size photos and tag archives with active products.

To regenerate just the WordPress product and media metadata, run `python scripts/product_seo.py "C:\path\to\hahn-backup"`. The source text is preserved in `data/product-seo.json`. The gallery substitutes descriptive labels for filename-only titles and omits obsolete delivery and pricing boilerplate from five media descriptions.

After deployment, run `python scripts/check-product-seo.py https://hahncontainer.de --check-image-files` to verify published products, canonical URLs, tag archives, structured image data, photo responses and historical redirects.

```powershell
npm.cmd test
node tests/links.mjs
node tests/browser.mjs
node tests/presentation.mjs
```

The link and browser checks use a production build. For browser testing on a new machine, install Google Chrome and the optional Playwright test dependency with `npm.cmd install --no-save --package-lock=false playwright`. Browser tests use an isolated temporary SQLite database and loopback port 4392. They cover desktop and mobile search, filters and browser back, exact variant and quantity, cart persistence, address entry, staff receipt, the VAT/delivery example, confirmation reopening, duplicate submission, the contact form and an unavailable variant. The link check covers internal routes, permanent redirects, catalog image responses, canonical metadata, product structured data and preview indexing controls.

## WordPress design and local accounts

The extractor reads WPBakery rows and widgets, Woodmart slides and product tabs, category images and published review text. It writes the storefront presentation to `data/design.json`. The homepage retains the original crane photograph, category images, finder copy, promotional sections, offers, carousel and sustainability content. A compact search form in the hero filters the real catalog by size, condition and text. The interface uses a responsive navigation bar with product suggestions, persistent shop filter URLs, removable filters, a mobile filter panel and a swipeable product gallery. Shoppers can swipe, drag, select thumbnails or use the keyboard in the gallery. The enlarged viewer keeps the selected photo when it closes. The content, product gallery order, resource sections, product specifications and tabs are derived from the original site. Nunito, Open Sans, Lato and Poppins are served locally. The applicable licenses are in `public/fonts`.

The migration report lists 47 attachment IDs and five background filenames referenced by legacy page-builder content but absent from the supplied media. These include office-container gallery images. Recovering those exact images requires the originals. All 242 product gallery entries resolve.

For a local test customer run `npm run customer -- create kunde@example.test` and use the generated password at `/mein-konto/`. Password reset links are delivered to the local test mailbox, available through `npm run customer -- inbox`. The production build, commerce checks and presentation checks can be run independently. Presentation checks use a separate database and port 4394 and exercise the homepage, page templates, fonts, controls and customer-account flow at desktop and mobile sizes. To save browser screenshots, set `HAHN_SCREEN_DIR` to a local directory.

## Cookiebot, Google Tag Manager and conversions

Copy the two public variable names from `.env.example` into the existing `.env.local`. Set `NEXT_PUBLIC_COOKIEBOT_ID` to Hahn’s domain group UUID and `NEXT_PUBLIC_GTM_ID` to its web container `GTM-K5RJ8NVC`. Next.js embeds these values during the build. Rebuild and restart after changing either value. An empty Cookiebot ID keeps optional tracking off. An empty GTM ID keeps the measurement container off.

Use the Hahn-owned Analytics web stream for `hahncontainer.de`. The shared Google tag has another shop's Analytics destination. Never add its loader or a general `config` command to this storefront. Check destination routing again before changing the GTM container.

Register the production domain in Cookiebot. Configure explicit opt-in, an accessible German first layer with equally prominent accept and reject choices, and unchecked optional categories. Publish the banner, scan the public site, and review the cookie descriptions and vendors. The app loads Cookiebot manually after hydration. It initializes all four Google Consent Mode v2 signals as denied before React starts. The footer opens the same settings for withdrawal.

In GTM, configure **Additional Consent Checks** on each tag, including any custom HTML or Meta template. Google tags can otherwise send cookieless requests. The app emits the following data-layer events after the relevant choice becomes active:

| Service | Trigger for initialization | Required consent on every tag |
| --- | --- | --- |
| GA4 | `hahn_statistics_granted` | `analytics_storage` |
| Google Ads, Conversion Linker and Meta Pixel | `hahn_marketing_granted` | `ad_storage`, `ad_user_data`, `ad_personalization` |

Use the same checks on conversion and SPA page-view triggers. Keep Google Ads and Meta off analytics-only triggers. Keep GA4 off marketing-only triggers. Disable advertising features for analytics-only visits. Avoid unrestricted initialization, all-pages pixels, and duplicate Google or Meta snippets. Use GTM Preview and the browser network panel on a new profile to verify rejection, each category on its own, both categories, and withdrawal. The contact-page map has its own one-view opt-in.

The production stream is `G-7CTPZ1P2NH` in Hahn Container property `569379687`. Its linked Ads customer is `907-604-8672`. GTM sends `generate_lead` and `purchase` to GA4 with statistics consent. Only the additional events `hahn_ads_lead` and `hahn_ads_purchase` are intended for Ads import. They require statistics and marketing consent together. A browser policy on statistics-only documents restricts measurement requests to Analytics and blocks direct advertising beacons. Keep the two-click map, Cookiebot and product media endpoints in the allowlist if their providers change. Google Ads uses Contact for both inquiry forms and Purchase for orders. Both actions are secondary.

With marketing consent on the production origin, the app sends one `page_view` per public document through Hahn GTM using `send_to: AW-16455826929`. This preserves landing click attribution. The Ads destination applies its URL rules on the verified thank-you document. Keep the exact-match action `7468123083` primary (One) and the overlapping prefix rule `7940539620` secondary. A secondary rule can still appear in All conversions. Avoid another page-view or conversion tag for the same goal.

Contact, quote and order forms post to `/vielen-dank-fur-ihre-anfrage/` after the dashboard accepts the submission. The server verifies the reference and original request key for 15 minutes. A unique SQLite record permits one measured confirmation per submission. A repeated valid handoff redirects to the private receipt. A path-scoped HttpOnly cookie lets a refresh open the latest private receipt for 15 minutes. Without it, GET redirects home. HEAD always redirects home. Both documents are excluded from indexing. The confirmation queues `generate_lead` for contacts and quotes or `purchase` for orders.

Run `npm test` for the server handoff and consent routing checks. During browser QA, intercept measurement requests before loading the site. Check for exactly one primary Ads page-view match on confirmation with marketing consent, zero with statistics alone, zero on reload, and no traffic to any unrelated Analytics stream. Never submit test orders or click production ads to test attribution.
