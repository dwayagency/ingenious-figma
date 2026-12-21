# MisterCucina theme — implementation status (header, footer, global components)

Date: 2026-12-21. Companion of [THEME_AUDIT.md](THEME_AUDIT.md).

## Files changed

| File | Change |
|---|---|
| `hyper/config/settings_schema.json` | Group MisterCucina cleaned: removed 38 unused Horizon settings (fake review score, duplicate social URLs, old mega menu). Added Contatti (phone, email, hours, address), Ricerca (search text), Footer (copyright text) |
| `hyper/config/settings_data.json` | Cart style "solid" white/navy; search text; copyright; hours; address |
| `hyper/sections/header.liquid` | Settings "MC · Barra di ricerca" (estesa / compatta come il Figma), "MC · Larghezza barra estesa", "MC · Icona cerca su mobile"; mobile search icon |
| `hyper/snippets/predictive-search.liquid` | Placeholder from Theme settings > MisterCucina > Ricerca |
| `hyper/sections/topbar.liquid` | `@app` blocks (for an official Feedaty app block); "MC · Widget HTML" with "Mostra anche su mobile"; blocks without position go left |
| `hyper/sections/header-group.json` | Topbar: X/TikTok enabled (shown only with a URL), widget on mobile; header search settings |
| `hyper/sections/spotlight-picks.liquid` | Settings "MC · Posizione verticale della linguetta", "MC · Mostra la linguetta su mobile" |
| `hyper/sections/overlay-group.json` | Section "Offerte per te" (spotlight-picks) with 3 real offers |
| `hyper/sections/multicolumn-icon.liquid` | Column setting "MC · Contenuto dinamico" (orari, telefono `tel:`, email `mailto:`, sede); empty value hides the column |
| `hyper/sections/footer-group.json` | Contacts: Servizio clienti, Chiamaci, Scrivici, Sede (dynamic). Footer: newsletter block (mobile) |
| `hyper/sections/footer.liquid` | Copyright from settings, no "Powered by Shopify"; single-market label "Italia (EUR €)" |
| `hyper/templates/index.json` | Newsletter consent: removed the link to the missing terms page |
| `hyper/assets/mc-hyper.css` | Header (carets, cart, mobile header, tablet header), footer (brand link, market label, socials, mobile navy footer, newsletter box), slider topics on tablet |
| `hyper/assets/mistercucina.js` | Mobile search icon focuses the search bar |

Store data changed (navigation only, backups in the session scratchpad): menus `mc-footer-azienda`
(Contattaci, Blog, I nostri brand), `mc-footer-categorie` (+ Novità, Più venduti), `mc-footer-assistenza` (+ Garanzia+ 3 anni).
No prices, products, discounts, payments or policies were changed.

## Theme Editor — where to configure

| What | Where |
|---|---|
| Feedaty | Header group > Topbar > block "MC · Widget HTML" (paste the official code) or "Aggiungi blocco > App" |
| Topbar links | Navigation > menu `mc-topbar` (add "Spedizioni" once the page exists) |
| Social URLs (topbar + footer) | Theme settings > Social media (Facebook, X/Twitter, Instagram, TikTok, Pinterest) |
| Search text | Theme settings > MisterCucina > Ricerca |
| Search width / Figma variant | Header > "MC · Barra di ricerca", "MC · Larghezza barra estesa" |
| Cart button | Theme settings > Cart > icon style / colours |
| "Offerte per te" | Overlay group > Offerte per te (on/off, label, colours, close button, position, mobile, offers as blocks) |
| Phone, email, hours, address | Theme settings > MisterCucina > Contatti |
| Footer menus | Navigation > `mc-footer-azienda`, `mc-footer-categorie`, `mc-footer-assistenza`, `mc-footer-legal` |
| Copyright | Theme settings > MisterCucina > Footer |
| Mobile newsletter box | Footer > block "Promo e novità per la tua cucina" |

## External dependencies

- Feedaty: official widget code or app (not installed / not provided).
- Reviews on cards and PDP: a reviews app writing `reviews.rating` / `reviews.rating_count`.
- Shopify Markets: one market today; the native selector appears automatically with more than one.

## Data still missing (merchant)

| Missing | Effect |
|---|---|
| Phone number | "Chiamaci" hidden |
| Pages Spedizioni, Chi siamo, FAQ | Topbar "Spedizioni" and footer links not added |
| Policies: terms, refund/withdrawal, shipping; accessibility page | "Termini", "Diritto di recesso", "Accessibilità" not added |
| X, TikTok, Pinterest URLs | Icons hidden |
| Blog articles | `/blogs/news` is empty |

## Business choices preserved

Extended search bar (700 px, configurable); "I nostri brand" in the topbar; Klarna only; no delivery/returns box;
no "Completa la cucina"; no variants; B2B out of scope.

## Tests (preview theme `201294348670`, 2026-12-21)

| Test | Result |
|---|---|
| Home, collection, product, cart, search, Marche, Contact, login at 1440 / 1024 / 390 px | 200, no JS errors, no Liquid errors, no horizontal scroll |
| Topbar/footer/offer links (16) | All 200 (`/account` redirects to Shopify customer login) |
| Search: placeholder, predictive results, mobile icon focus | OK |
| Cart count: add → 1, drawer opens, remove → hidden | OK |
| Mega menu fits 1920×1080, 1440×900, 1280×720 | OK |
| Side tab: opens drawer, Esc closes, cart drawer above it (z 32 > 29), hidden on mobile | OK |
| Footer accordions on mobile | OK |
| theme-check | No new offences in the changed files |
| Console | Only platform requests (ShopifySans font 404, shop.app 403), also on the published theme |

## Open points

1. Promo marquee and newsletter "-10%" texts to confirm (see audit §5).
2. Hyper's first-level menu opens on hover/focus; pressing Enter follows the link and `aria-expanded` is not set.
   Same behaviour as before this phase (native Hyper), to review in an accessibility pass.
3. Mobile footer: the contacts strip sits above the newsletter box (separate section), Figma shows it below the accordions.
4. Mobile footer payment marks use the native icons instead of the Figma text pills.

## Deploy note (sync order)

The first sync of this phase imported the section-group JSON files before the updated section schemas, so Shopify
dropped the new `mc_*` settings on the store theme (for a few minutes "Chiamaci" showed empty). A second commit touching
only those JSON files re-imported them; the store theme now matches the repo (settings_data, header/footer/overlay
groups and index verified identical). **When a commit adds a setting to a section schema and also sets it in a JSON
file, check the store theme after the sync and, if the value is missing, push the JSON file again.**

Verified on the published theme after the sync: header (search text and width, white cart, no carets), footer
(contacts with store email, "Italia (EUR €)", copyright), side tab (opens, Esc closes, below the cart drawer).

## Home round 3 (2026-12-21): category band, CUCINA30 ticket, "Cucinare con stile", vantaggi

| Item | Implementation | Theme Editor |
|---|---|---|
| Category band | Full-width band behind the chips (16 px top/bottom, Figma 102 px band), 24 px white gap under the hero. Colour `#f6f6f8`: the Figma band is `#fdfdfd` on a white page, but the store page is already `#fdfdfd`, so a slightly darker tone keeps the band visible | Home > Categorie > "MC · Fascia a tutta larghezza", "MC · Spazio bianco sopra la fascia" |
| CUCINA30 ticket | Navy frame (radius 16, 16/40 px inset), white coupon, dashed separator with two navy notches, code box with 1.5 px dashed orange border and 7 % orange fill, sizes from the Figma | Home > Promo blocks |
| Expiry | New block "MC · Scadenza offerta" (`sections/promotion-banner.liquid` + `assets/mistercucina.js`): "Scade tra N giorni e H ore · una volta per cliente" from the real end date of the discount (CUCINA30 ends 2027-01-14 23:59 Italian time). Without JS it shows "Valido fino al 14 gennaio 2027 · una volta per cliente". After the end date the banner is not rendered (server) and is hidden (client); in the editor it stays visible with "Offerta scaduta". No "fino a esaurimento scorte" (not a real condition) | Block settings: end date, prefix, suffix, fallback text, hide when expired |
| "Cucinare con stile" | Eyebrow 14 / Bold / +10 % orange; title 40 / 48 px on two lines; highlighted words upright on `#f8e4e0` (they were italic). Card tags as in the Figma: **white** outlined pills, 16 / SemiBold uppercase (the request said orange, but in the Figma only the eyebrow is orange) | Section heading / blocks |
| Vantaggi | Title breaks after "assistenza" at ≥ 1280 px (Figma column 277 px) | — |
| Promo on mobile/tablet (< 1024 px) | Was broken before this round (two-column grid squeezed the text into one letter per line, also on the published theme): now one column, code under a dashed line | — |

Tests (preview theme): home at 1920 / 1440 / 1024 / 390 px without JS errors or horizontal scroll; expiry hidden
with a past date and shown again with the real date.

Content flagged, not changed: vantaggi column "Ritiro dell'usato — Gratuito…" while the service product
"Ritiro dell'usato" costs 20 € (to confirm with the client).

## Home round 4 (2026-12-21)

| Section | Implementation | Theme Editor |
|---|---|---|
| I preferiti dai clienti | New setting "MC · Layout del Figma" on `favorite-products`: photo half + grey text half (the extra photo on the right is hidden), orange eyebrow, quote 32 / 42 px max 590 px, author 18 / SemiBold. Mini card (`snippets/mc-mini-product-card.liquid`): photo, category = product type, name, real price, link to the product (no "Scegli opzioni" and colour swatches: products have no variants). Counter = number of testimonial blocks (2) | Section setting + product/quote blocks |
| Dicono di noi | Native `testimonials`: grey section (scheme-info), white cards, no stars (icon "none"), 3 columns with arrows, quote 15 / Medium, product row (thumbnail + name) from the native block "product" | Blocks: text, author, bio, image, product |
| Acquista per reparto | Two more real departments (Lavelli e miscelatori, Piccoli elettrodomestici) so the native arrows have something to scroll (with 4 cards they would be buttons that do nothing). Under the name: real product count. **"da X €" not shown**: Liquid has no reliable minimum price for a collection (the price filter only exposes the maximum, and looping over products is capped at 50 of hundreds) | Blocks |
| La cucina su misura | `collection-tabs` + settings "MC · Occhiello" (EDIZIONE SPECIALE), "MC · Descrizione sopra le schede"; per tab up to two photo cards (`snippets/mc-look-card.liquid`): photo, title, frosted bar with a real product (thumbnail, name, price) and "scopri". Columns 35 / 65 % as in the Figma. Cottura: Selezione cottura (Foster Veronika 5F) + Selezione freddo (Haier HSW79F18ANMM); Freddo: Haier + Bosch KBN96VSE0; Lavaggio: Bosch SPS2HKW59E | Block settings "MC · Card foto" |

Tests (preview theme): home at 1920 / 1440 / 1024 / 390 px without JS errors or horizontal scroll; tab switch shows
the right pair of cards.

## Home round 5 (2026-12-21)

| Section | Implementation | Theme Editor |
|---|---|---|
| Il meglio della cottura | `featured-collection` setting "MC · Banner accanto al carosello": banner of the first collection fixed on the left (600 / 1010 columns), title + arrows on the right above a 3-card carousel (9 products of Forni multifunzione). Old fixed 2 × 3 grid CSS removed | Section settings |
| Quale … fa per te? (`comparison-table`) | Pills from the block setting "MC · Gruppo": Forni, Piani cottura, Cappe, Lavastoviglie (3 real published products each). Values read from the product metafields set per row ("MC · Dato prodotto riga N", e.g. `icecat.filter_width`) when the column text is empty; rows without data for the visible products are hidden. Columns: brand, real price, native "Aggiungi al carrello" (opens the cart drawer). Counter "3 forni a confronto · Prezzi IVA inclusa". Badge **"Prezzo più basso"**, computed on the cheapest product of the group. "Più venduto" and "Premium" are **not shown**: no sales data and no objective rule. Help box "Dubbi? Scrivici…" linked to the contact page (no chat or phone claimed). Title changed to "Quale elettrodomestico fa per te?" because the pills also show hobs, hoods and dishwashers. Heading no longer sticky (it slid over the pills) | Section "MisterCucina" settings, heading block rows, content block groups |
| I nostri brand | Orange eyebrow | — |
| Servizi | Column setting "MC · Collega a una policy del negozio": "Diritto di recesso" links to the refund policy and stays **hidden until the policy exists** in Shopify. Title "Consegna al piano +24 €" changed to "Consegna al piano": the service product costs 10 € | Column block setting |
| Newsletter (desktop) | Centred composition (max 1140 px), title on two lines, "-10%" upright orange, light pink button. On mobile the footer newsletter box is used | Section |
| Instagram | Full-width row, photo first then "mistercucina" + Instagram icon, title aligned to the page margin | Section / feed blocks |

Tests (preview theme): home at 1920 / 1440 / 1024 / 390 px without JS errors or horizontal scroll; comparison pills
switch groups and rows; "Aggiungi al carrello" in the comparison adds the product and opens the drawer.

## Collection page (2026-12-21, Figma 41:1026)

| Item | Implementation | Theme Editor / data |
|---|---|---|
| Hero card | Eyebrow + title as before. **Description**: `collection.description`, shown when filled — Cottura has none in Shopify today (data missing). **Guide link** "Forno e piano cottura: come sceglierli → Guida dell'esperto · N min" from the real collection metafields `custom.guida_titolo` / `custom.guida_testo` (reading time from the word count); it jumps to the new section "MC · Guida collezione" (`sections/mc-collection-guide.liquid`, `#mc-guida`) that shows the guide text. No metafields → no link, no section | Banner block "MC · Link alla guida", section "MC · Guida collezione" |
| Photo caption | Setting "MC · Didascalia della foto" on the banner, empty by default (the stock photo shows no identified product, so no caption is invented) | Banner section setting |
| Sub-category pills | Cottura shows Forni and Piani cottura only. **Data, not theme**: "Cucine a libera installazione" and "Macchine caffè e cassetti da incasso" are smart collections on the metafield `catalog.categoria`, and no product in the store has those values (0 products; the client CSV lists 164 and 14). They appear automatically once products carry those values | Catalogue import |
| Toolbar | Moved into the products column (CSS grid: 300 px filters + products), bordered box 70 px / radius 10. Count + "· filtri attivi: …" (active filter values). Sort, compare switch and grid/list switch stay native. The "Filtra" toggle is hidden at ≥ 1280 px (sidebar always visible) and kept on smaller screens. **"Mostra 12 · 24 · 36" not implemented**: Liquid cannot read a page-size parameter from the URL; the page size is the section setting (24) | Section settings |
| Filters | Counts in brackets next to the label; price filter shows the slider only (inputs kept for the form, visually hidden). **Order and missing filters are store configuration** (Search & Discovery app, not the theme): order Tipologia, Marca, Alimentazione, Prezzo, Colore; add "Colore" from the product metafield `icecat.filter_color` (exists) and set swatches; "Alimentazione" needs a metafield (gas / elettrico / induzione) that the Icecat import does not provide today | Search & Discovery |
| Promo card tag | Block settings "MC · Etichetta sconto": "Fino al -X% sui forni" with X = the highest real discount (compare-at vs price) among the first 50 products of the chosen collection; hidden when nothing is discounted (today) | Grid block settings |
| Pagination | "Stai visualizzando X di Y prodotti" + progress bar + white "Carica altri prodotti" button; native load-more kept (the status updates at each load) | Section settings "MC · …" |

Tests (preview theme): Cottura at 1920 / 1440 / 1024 / 390 px without JS errors, Liquid errors or horizontal scroll;
load more 23 → 46 products with the status updated; vendor filter shows "71 di 569 prodotti · filtri attivi: Smeg".

## Product page (2026-12-21, Figma 43:1421)

Files: `sections/main-product.liquid` (schema), `snippets/product-information-blocks.liquid`,
`snippets/mc-pdp-info-block.liquid` (new), `snippets/mc-pdp-off.liquid` (new), `snippets/product-media-gallery.liquid`,
`snippets/product-thumbnail.liquid`, `templates/product.json`, `assets/mc-hyper.css`.

- **Gallery:** native Hyper `vertical-carousel` (thumbnails on the left when there are 2+ images). Main image and
  thumbnails on `#f3f3f5` with `mix-blend-mode: multiply`. The grey sits on the animated media wrapper: on the outer
  viewer it was lost because the wrapper's transform isolates the blend. Active thumbnail has a navy border.
- **Zoom:** the native Hyper zoom (PhotoSwipe). Its icon is now an always-visible "Zoom" pill. Label in
  *Pagina prodotto > MC · Etichetta tasto zoom*; empty = native icon on hover only.
- **"-X%" on the photo:** only when `compare_at_price > price` (section setting *MC · Badge -X% sulla foto*). The
  native sale badge of the "Badge" block is turned off to avoid showing it twice (sold-out badge kept).
- **Block "MC · Recensioni e codice"** under the title: stars, score and "N recensioni" only from
  `reviews.rating` / `reviews.rating_count` (none are filled today, so only "Cod. SKU" shows). "MC · Marca e
  categoria" no longer repeats the code (setting `show_sku`, off).
- **Sale price:** orange price, struck-through compare price 15 px, "-X%" chip; block "MC · Risparmio" shows
  "Risparmi X €". All of it only when `compare_at_price > price`.
- **Omnibus "Prezzo più basso degli ultimi 30 giorni":** shown only when the metafield named in "MC · Risparmio"
  (`namespace.chiave`, money or decimal in EUR) has a value. **Missing data:** no such metafield exists in the store,
  so the field is empty and the line never shows. Create it (e.g. `custom.prezzo_minimo_30_giorni`) and fill it from
  the price history, then enter the key in the block.
- **Block "MC · Scorte basse":** "Solo N pezzi rimasti" + bar, only when Shopify tracks the inventory and
  0 < quantity ≤ threshold (default 5). With *Solo se la vendita senza scorte è disattivata* on (default), also
  only when the policy is "deny". **Today it never shows:** every product uses "Continua a vendere quando esaurito".
- **"In evidenza":** values shrink (14–24 px) instead of breaking mid-word ("Libera installazione").

Tests on the preview theme, Haier HW90-B14939-IT (6 images), at 1920 / 1440 / 1024 / 390: no JS errors, no Liquid
errors, no horizontal scroll. No product is on sale and none has low stock. To check the sale and low-stock look, a
forced compare price (+15 %) and quantity (3) were uploaded **to the preview theme only**. The screenshots were
correct (badge -13 %, orange price, chip, "Risparmi 68,82 €", red bar). The real files were then uploaded again,
and the preview theme was checked to hold no forced code. No store data was changed.
