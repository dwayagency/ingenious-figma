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

## Product page round 2, header keyboard, footer mobile, policies (2026-12-21)

### "Altre misure e colori" (block `mc_alternatives`, `snippets/mc-pdp-alternatives-block.liquid`)
The block works. It is hidden because **the data does not exist**:
- the metafield `custom.altri_modelli` (list of products) has no definition and no values;
- the Search & Discovery fallback (`shopify--discovery--product_recommendation.related_products`) has 0 values.

To show the chips, create `custom.altri_modelli` (list.product_reference) and fill it from the middleware, grouped by base model. Optionally also create `custom.dimensione_colore` (single line text, e.g. "90 cm · Nero"); without it, the chip shows the product title. The chip check was done with a forced list, uploaded to the preview theme only and then removed.

### Services, Garanzia+, links under the cart
- Services: real prices from the service products ("+ 10,00 €", "+ 15,00 €", "+ 20,00 €"), shown on the right in bold navy, with a filled navy tick when chosen. Hyper forces every checkbox to `position: relative`, which left an empty gap: the real inputs are now kept out of the flow.
- Home "Vantaggi": the "Gratuito" text for "Ritiro dell'usato" is gone, because the service costs 20 €.
- Garanzia+: two cards side by side, "Garanzia di legge · 2 anni · inclusa" (texts in the block settings) and "Garanzia+ 3 anni · +25,00 € · 0,69 €/mese" (real price of the product). The logic is unchanged: tested, the warranty and a service go to the cart as lines with `_mc_parent`.
- New block "MC · Link sotto carrello": "Chiedi consiglio a un esperto" → `/pages/contact` (link editable; empty = hidden). There is **no "Aggiungi ai preferiti"**: the theme has no wishlist.
- Payments: only the native Shopify dynamic checkout buttons. They show Shop Pay, plus Apple Pay / Amazon Pay when they are active and the device supports them. No Scalapay, no PagoLight, no delivery/returns box.

### "In evidenza", tabs, sticky bar
- "In evidenza": up to 4 tiles including the energy class. The links "Etichetta energetica", "Scheda informativa EPREL" and "Manuale d'uso (PDF)" read `custom.etichetta_energetica`, `custom.scheda_eprel` and `custom.manuale` (names from `docs/METAFIELDS_AND_DATA_MAPPING.md`). **Missing data:** none of these metafields exists yet, so the links are hidden.
- Tabs: new setting "MC · Tab aperta all'inizio" in `tabs-content`. It is set to 2 on the product page, so "Specifiche tecniche" opens first; `theme.js` TabsComponent reads `data-default-index`. The spec table already has alternating rows.
- "Descrizione": new `snippets/mc-description.liquid`. It splits the Icecat text into paragraphs: `<br>` / `</p>` start a new segment, bold-only segments become small headings, and long plain text is cut every 3 sentences. The words are not changed.
- Sticky bar: native Hyper "minimalist" bar, now full width on desktop: photo, name on one line, price, button. It still submits the main form, so the chosen services and Garanzia+ are added too.

### Header keyboard (`assets/header.js`, `DetailsDropdown`)
- Enter / Space toggle the top-level panel instead of navigating.
- `aria-expanded` follows the state.
- Focus alone no longer opens a panel (before, Tab opened every menu it crossed).
- Tab enters the panel; Esc closes it and puts the focus back on the item.
- Mouse: hover opens as before, and a click still goes to the collection.

Tested on the preview theme: Cottura, "Tutte le categorie", hover, click → `/collections/b2c-cappe`, and the mobile drawer.

### Footer mobile (Figma 115:2836)
Three new settings in the footer section, all on by default:
- compact contacts after the accordions, from Theme settings > MisterCucina > Contatti. The "contatti" section above the footer is hidden on mobile. The phone is empty, so it is not shown;
- payment methods as text pills, built from `shop.enabled_payment_types`;
- socials as a text row with only the configured profiles (today Facebook · Instagram).

Desktop is unchanged.

### Pages, policies and menus
The merchant's prompt still contained the placeholder "[elenca le pagine/policy create…]". Checked in the Admin API on 2026-12-21:
- pages: only `contact` and `marche`;
- policies: only the Privacy policy;
- the `news` blog has no articles.

Chi siamo, FAQ, Spedizioni, Garanzia, Diritto di recesso, Termini and Accessibilità **do not exist**. So **no menu was changed** (mc-topbar, mc-footer-azienda, mc-footer-assistenza and mc-footer-legal are as before): a link to a missing page would be a 404.

What is ready for when the pages exist:
- newsletter consent (home and footer): `snippets/mc-newsletter-consent.liquid` adds "e i Termini e condizioni" with the link by itself, as soon as the store publishes Terms of service;
- Servizi "Diritto di recesso": already linked to `refund_policy`; the button appears by itself once the refund policy exists;
- menus: once the pages exist, add them with `menuUpdate` using the menu ids in `CLAUDE.md` / this file, after a backup, then check each link answers 200. The Figma order for Azienda is Chi siamo, Contattaci, FAQ, Blog, I nostri brand.

Tests on the preview theme at 1920 / 1440 / 1024 / 390 (home, collection, product, cart, search, Marche, contact, login): all 200, no horizontal scroll, no JS or Liquid errors; menu links 200 (`/account` answers 406 to the test bot, as before). theme-check: no new errors.

## Availability dot and "Confronta" popup (2026-12-21)

### Availability dot
The dot of "Disponibile" / "Su ordinazione" sat 2.5 px above the centre of the text. Cause: `assets/mistercucina.css` gave it `margin-top: 0.15em` (about 2 px), but the centre of the first text line is at (line height − dot) / 2 = 4.4 px.
- The fix computes the margin from the line height: `calc((1lh - 12px) / 2)`, with a 0.34em fallback. The dot stays on the first line when the label wraps.
- The product cards, which centre the row, no longer add the margin.
- Measured on the PDP at 1440 and 390: dot centre = text centre.

### "Confronta" popup
- The MisterCucina Figma has no popup board. The comparison design is the home block "Confronta · Forni" (`762:26842`), so it is the visual reference for Hyper's own popup (`CompareDrawer`, section `product-compare` in the overlay group).
- **What was wrong:** on the product page "Confronta" only saved the product in the list (localStorage). The compare bar exists only on collection pages, so nothing visible happened. The popup also showed generic Hyper rows (description, type, variants).
- **Product page now** (`mc_compare` block + `initMcPdpCompare` in `assets/mistercucina.js`):
  - first product: the box shows a hint ("Aggiungi almeno un altro prodotto…");
  - from the second product on, the popup opens by itself;
  - "Apri il confronto (N)" reopens it.
  - Texts are editable in the block.
- **Popup now:**
  - eyebrow "CONFRONTA" and title (section settings);
  - column "N prodotti selezionati · Prezzi IVA inclusa";
  - one column per product (`snippets/mc-compare-card.liquid`): grey photo with ×, brand, name on 2 lines, real price (sale and compare-at only when they exist), native "Aggiungi al carrello";
  - rows "MC · Specifiche" (one `namespace.chiave: Etichetta` per line, default Icecat width/depth/installation/colour/power/…) plus "MC · Classe energetica".
  - Rows empty for every product in the comparison are hidden (`compare.js`, `mcTidyRows`).
- Collection pages keep the native flow: the "Confronta" switch in the toolbar → ticks on the cards → bar → the same popup.
- Tested on the preview theme at 1440 and 390:
  - PDP 1 shows the hint;
  - PDP 2 opens the popup with 2 columns, PDP 3 with 3;
  - "Aggiungi al carrello" in the popup adds the product;
  - collection switch → 2 cards → bar → popup;
  - no JS errors, no horizontal scroll.

## Completion phase (2026-12-21, branch `mc-completamento-tema`)

Work for the full completion brief is on the isolated branch `mc-completamento-tema`. Only the preview theme was changed; the MAIN theme was not. Documents:
- `docs/01-ARCHITECTURE.md` … `docs/06-REMAINING-DEPENDENCIES.md`;
- evidence and test scripts in `docs/completamento/`.

Summary of the changes:
- menus and links hide empty collections and blogs;
- cart and drawer redone to Figma 08 / 04;
- unused demo templates removed;
- real `/collections` page;
- PDP mobile accordion;
- search header as in Figma 09;
- Horizon dead code removed (about 9,200 lines), verified with a pixel diff.

To go live, merge the branch into `template-shopify-mistercucina`.
