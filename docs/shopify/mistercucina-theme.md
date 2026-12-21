# MisterCucina · Horizon theme (branch `template-shopify-mistercucina`)

The Figma design of MisterCucina (file `jvPNNsPKD8nbvPFUqfd2WH`, page `MISTERCUCINA` `1:2`, homepage `1:1443`)
implemented on top of Shopify **Horizon 4.5** in `hyper/`. Pushing `hyper/**` to this branch syncs the theme to
`tema-mc-installabile` (see `.github/workflows/sync-hyper-installable.yml`).

Previews of the homepage with the demo content (rendered locally, Horizon header shown as a placeholder):
[desktop](../screenshots/theme/mistercucina-home-preview.jpg) · [mobile](../screenshots/theme/mistercucina-home-preview-mobile.jpg).
Regenerate them with `npm i --no-save liquidjs && node scripts/mc-theme-preview.js /tmp/mc-preview`.

## What changed in Horizon

All new files are prefixed `mc-` (or `mistercucina`). Edits to Horizon's own files are small and marked with a
"MisterCucina" comment.

| Area | Files |
|---|---|
| Brand layer | `snippets/mc-brand-styles.liquid` (tokens, Albert Sans `@font-face`, font overrides), `assets/mistercucina.css`, `assets/mistercucina.js`, `assets/mc-albert-sans-*.woff2`, `assets/mc-logo-{bianco,blu,arancio}.svg` |
| Wiring | `layout/theme.liquid` (renders `mc-brand-styles`), `snippets/stylesheets.liquid`, `snippets/scripts.liquid` |
| Theme settings | `config/settings_schema.json`: new group **MisterCucina** (contacts, Feedaty score, socials, availability texts, energy class / rating / 30-day price toggles). `config/settings_data.json`: navy/orange palette, pill buttons, orange sale badge, preset "MisterCucina" |
| Header | `sections/header-group.json`: `mc-promo-marquee` + `mc-pre-header` + Horizon header (navy, logo left, search, menu on the second row). `blocks/_header-logo.liquid`: white MisterCucina logo when no logo is uploaded. `snippets/search.liquid`: pill search bar with "Categorie" (main menu) on desktop. `snippets/header-actions.liquid`: "Contattaci" link and "Accedi / Registrati" label; the cart is a white circle (CSS) |
| Footer | `sections/footer-group.json`: `mc-newsletter`, `mc-footer-contacts`, `mc-footer`, `mc-offers-tab` |
| Homepage | `templates/index.json`: 17 `mc-*` sections in the Figma order, with the Figma copy |
| Product cards | `blocks/mc-product-info.liquid` (added to `_product-card`), used in `templates/collection.json`, `templates/search.json` and the PDP recommendations; homepage grids use `snippets/mc-product-card.liquid` |
| Product page | `templates/product.json`: `mc-pdp-summary`, variant picker, `mc-garanzia`, buy buttons, `mc-pdp-assurance`, description |

## Sections (homepage order)

| Section | Figma | Notes |
|---|---|---|
| `mc-hero-grid` | Hero `1:1446` | Tile 1 large, tile 2 tall, tiles 3–4 stacked |
| `mc-trust-bar` | `294:22582` | Feedaty box + category chips |
| `mc-countdown` | `268:31237` | End date/time in the settings; hides itself when the promo has ended |
| `mc-product-tabs` | `1:1596` | One collection per tab, 5 columns |
| `mc-category-slider` | `1:1748` | Italics in the title = pink highlight |
| `mc-usp-band` | `1:1842` | Navy band |
| `mc-testimonial-feature` | `1:1857` | Photo + floating product card + quotes |
| `mc-department-cards` | `1:1897` | Thumbnails and count from the collection when set |
| `mc-curated` | `1:2003` | Tabs switch the cards (card setting "Scheda" 1–3) |
| `mc-reviews` | `1:2057` | Placeholder customer names, replace with real reviews |
| `mc-promo-products` | `1:2127` / `1:2139` | Banner + product rows (one collection per row) |
| `mc-shop-the-look` | `1:2253` | Up to 3 hotspots per look (product + x/y %); "Acquista il look" adds all products |
| `mc-popular-searches` | `1:2374` | Pills link to the search page when no link is set |
| `mc-bundle` | `1:2422` | "Aggiungi tutto" adds the selected products. No variant selectors: the spec is text |
| `mc-brand-logos` | `1:2478` | SVG logos bundled for Bosch, Beko, Candy, Electrolux, Elica, Foster, Franke, Haier, Indesit, Neff, Samsung, Smeg, Whirlpool |
| `mc-usp-icons` | `1:2486` | |
| `mc-instagram` | `1:2530` | Static photos (no Instagram feed app) |

Every image setting has a fallback "Immagine di esempio (file del tema)": the AI photos and product photos from the
Figma file ship in `assets/mc-*.jpg|png` so the homepage looks like the design before anything is uploaded. Product
grids without a collection show the demo products of the design (`snippets/mc-demo-products.liquid`); their buttons
link to `/collections/all`.

## Data the theme reads

| Shown | Source |
|---|---|
| Brand logo | `product.vendor` (logo from `snippets/mc-brand-logo.liquid`, otherwise the name in bold) |
| Code | `variant.sku` → "Cod. …" |
| Stars | standard metafields `reviews.rating` and `reviews.rating_count` (filled by review apps) |
| Availability light | `custom.disponibilita` (`disponibile` / `ordinazione` / `non_disponibile`), otherwise inventory: not available → red, available with stock ≤ 0 → yellow, else green. Texts in Theme settings › MisterCucina |
| Discount | `compare_at_price` > `price`: "-X%" badge, struck price, "Risparmi …" |
| Label | `custom.etichetta` (e.g. "Più scelto!"); tag `novita` → "Novità" |
| Energy class | `custom.classe_energetica` (A+++…G) + `custom.scheda_energetica` (file or URL) |
| PDP series line | `custom.serie`, otherwise the product type |
| 30-day lowest price | `custom.prezzo_minimo_30_giorni` (money) |
| Bundle spec | `custom.dimensione_colore` (e.g. "Inox / 60 cm") |
| Garanzia+ | a separate product (e.g. "Garanzia+ 3 anni", no shipping) chosen in the block; hidden on products tagged `no-garanzia` |

Create these metafield definitions in Settings › Custom data › Products so they can be edited in the admin.

## Set-up checklist

1. Upload the theme from `tema-mc-installabile` (or `hyper/`) and publish a preview.
2. Menus: `main-menu` with the B2C tree (Tutte le categorie, Cottura, Cappe, Freddo, Lavaggio, Lavelli e
   miscelatori, Piccoli elettrodomestici, Accessori, Marche, Offerte). A link whose URL contains `offerte` is orange.
3. Collections used by the homepage links: `forni`, `piani-cottura`, `cappe`, `frigoriferi`, `lavastoviglie`,
   `microonde`, `macchine-caffe`, `cottura`, `freddo`, `lavaggio`, `offerte`. Pick them in the sections (tabs, rows,
   departments) to replace the demo products.
4. Theme settings › MisterCucina: phone, contact page, Feedaty score/count/link, social URLs.
5. Product page: choose the Garanzia+ product in the "MC · Garanzia+" block.
6. Replace the placeholder content listed in [../figma/prototype.md](../figma/prototype.md) (phone, review names,
   ratings, service prices, countdown date).

## Notes from the live store (2026-12-02, `mistercucina-azh6x0ib.myshopify.com`)

- **Shopify rejects `<br>` in `inline_richtext`** (and documents only bold, italic and link). A rejected section file
  also drops every JSON template that uses it, silently. Titles therefore use **`|` as the line-break marker**
  (replaced with `<br>` in Liquid) and italics are `<i>`.
- Homepage and footer links point to the store's collections (`/collections/b2c-*`).
- The collection page has a new header section `mc-collection-banner` (breadcrumb, photo banner, sub-category pills
  from the metafield `custom.sottocategorie` or the menu with the collection's handle), side filters and bordered cards.
- Cart drawer opens after "Aggiungi al carrello" (`auto_open_cart_drawer`); Horizon's quick-add icon is off.
- Store settings still to change in the admin: currency format `{{amount_with_comma_separator}} €` (the store shows
  `€311,50`), main menu with the B2C tree, social URLs, payment providers (footer icons), the pages and policies linked
  from the footer (Chi siamo, FAQ, Garanzia, Marche, Accessibilità, Pagamenti, shipping / refund / terms policies).

## Header, megamenu (2026-12-02)

- Only the main header is sticky (`enable_sticky_header: always`); the promo marquee and the pre-header scroll away.
  Horizon 4.5 scrolls `.page-wrapper`, not the window.
- `snippets/mc-megamenu.liquid` (rendered by `blocks/_header-menu.liquid` on desktop; tablets and mobile keep
  Horizon's menu and drawer) reproduces Figma boards 06 and 06b:
  - nav row: "Tutte le categorie", the categories of the first menu group, the other groups, "Marche", "Offerte";
  - "Tutte le categorie": groups and categories on the left, the open category with its sub-categories (3rd menu
    level) and their types (metafield `custom.sottocategorie` of the sub-category's collection) in the centre, a
    promo photo on the right;
  - "Marche": top brand tiles (bundled logos), brand search, A–Z list from the store's vendors, featured brand.
  - Settings: Theme settings › MisterCucina › Megamenu.
- Mobile menu (`snippets/mc-mobile-menu.liquid` + `mc-mobile-menu-view.liquid`, Figma M06 / M08), opened by the
  hamburger below 990 px. Header › Menu block: **"Menu"** is the desktop megamenu, **"Menu mobile (MisterCucina)"** is
  an optional separate menu for phones and tablets (1st level = rows, 2nd = accordions, 3rd = types). Empty = the
  desktop menu (categories of the first group, then the other groups).
- 4th menu level (Figma tree Grandi elettrodomestici › Cottura › Forni › Forni multifunzione): Shopify menus have 3
  levels, so `snippets/mc-menu-types.liquid` takes the types from the sub-category's own children, then from the
  **"Menu tipologie (4° livello)"** (Theme settings › MisterCucina › Megamenu: 1st-level items = sub-categories, matched
  by collection URL or name; children = types), then from the metafield `custom.sottocategorie`, then from the
  **collection hierarchy metafields** (below), then from the **built-in B2C tree** `snippets/mc-menu-tree.liquid` (client document "Albero B2C – solo struttura": 24
  sub-categories → 79 types, all mapped to the store's `b2c-*` collections). Types whose collection has no products
  are hidden unless Theme settings › MisterCucina › Megamenu › "Mostra tipologie senza prodotti" is on. Desktop and
  mobile. To change the tree, edit the `when` lines of `mc-menu-tree` (sub-category handle → type handles) or
  override it with the "Menu tipologie" menu.
- **Collection hierarchy metafields (2026-12-02)**, set on all 129 `b2c-*` collections through the Admin API
  (classification: [mistercucina-collezioni-gerarchia.csv](mistercucina-collezioni-gerarchia.csv)):
  `custom.e_un_reparto` / `e_una_famiglia` / `e_una_categoria` / `e_una_sottocategoria` (boolean, one true),
  `custom.reparto` and `custom.famiglia` (collection), `plc.categoria` (list of collections, on sub-categories).
  `snippets/mc-hierarchy-map.liquid` reads them once per page and turns them into parent › child pairs
  (sub-category → its `plc.categoria`, category → `famiglia`, family → `reparto`); empty collections are skipped.
  Children follow the order of the store's collection list (alphabetical), not the order of the client document.
- Empty collections (no product visible on the Online Store) are hidden at every level of the megamenu and the mobile
  menu, in the landing cards and in the pills, unless Theme settings › MisterCucina › "Mostra nel menu le collezioni
  senza prodotti" is on.
- Collection page pills (`mc-collection-banner`): metafield `custom.sottocategorie`, the hierarchy metafields
  (Reparto → families, Famiglia → categories, Categoria → sub-categories), menu with the collection's
  handle, the section's fallback menu, then the children of the collection's item in the header menu (Cottura →
  Forni, Piani cottura…), then the built-in tree (Forni → Forni multifunzione…).
- The newsletter is a homepage section placed before Instagram (no longer in the footer group).
- Energy class: `icecat.filter_energy_class` (then `custom.classe_energetica`); "Scheda classe energetica" is plain
  text.
- Product page photos are shown at most at their uploaded size: the Icecat photos are about 570–700 px wide, so on
  large and retina screens they still look soft. Upload larger originals (≥ 1600 px) for sharp images.

## Collection templates (2026-12-02)

One collection template (`templates/collection.json`) switches between the two Figma boards by itself,
from the hierarchy metafields (snippet `mc-collection-mode`):

| Collection | Figma board | Sections shown |
|---|---|---|
| Reparto, Famiglia, Categoria with sub-collections that have products | **07 · Categoria · Cottura (livello 1)** (`151:5431`) + 12 products | `mc-category-landing` (part "sopra" and part "sotto") |
| Sottocategoria, a Categoria without sub-collections (e.g. Lavasciuga), any collection with sort, filters or page > 1 | **02 · PLP** | `mc-collection-banner` + `main-collection` |

- `mc-category-landing`: hierarchical breadcrumb (`mc-collection-breadcrumb`: Home / reparto / famiglia / categoria),
  title and description, one card per child collection (the child collection's image, otherwise its first product's
  photo) with its own children as pills, "I più venduti in …" (the collection's products sorted by sales: when the
  collection's own sort is different, `assets/mistercucina.js` loads them from the alternate template
  `templates/collection.mc-best.liquid`, `?view=mc-best&sort_by=best-selling`), "Le marche di …" (vendors in the order
  they appear among the collection's products, then the others; links filter the PLP by brand)
  and the guide box from the collection metafields `custom.guida_titolo` / `custom.guida_testo` (definitions created
  in the admin; filled for Cottura with the Figma copy; hidden when empty).
- After "I più venduti" the landing shows "Tutti i prodotti in …": 12 products of the collection (setting), no
  filters, and the button "Scopri tutta la collezione", which opens the same collection with `?sort_by=<its default
  sort>`: the PLP layout (02) with filters. Brands and guide follow. Filters, a sort or page > 1 always show the PLP.
- Search (2026-12-02): the header bar spans from the logo to "Contattaci"; clicking it opens Horizon's predictive
  search as a panel placed over the bar (`placeSearchPanel` in `assets/mistercucina.js`), restyled in
  `assets/mistercucina.css` (pills for suggestions and collections first, products 4 per row, orange "Visualizza tutto").
- PLP of a sub-category: breadcrumb from the metafields, eyebrow = parent collection (e.g. "FORNI · 523 PRODOTTI"),
  pills = the siblings (current one active, "Tutti" goes to the parent).
- Switch off in Theme settings › MisterCucina › "Pagina categoria livello 1 (Figma 07)".
- Every value comes from the collection and its metafields; nothing is fixed in the theme. Upload collection images in
  the admin for lifestyle card photos (as in Figma): no store collection has one yet, so the cards show a product photo.

## Pagina Marche (2026-12-03)

`/pages/marche` (the "I nostri brand" footer link) uses section `sections/mc-brands-page.liquid` ("MC · Pagina marche"),
styled from the Figma megamenu panel **06b · Menu · Marche** (desktop) and **M06b** (mobile), since the Figma file has no
separate brands page:

- Breadcrumb Home / Marche, h1 = page title, intro = page content (or the section's intro text, `[count]` = number of brands).
- "Le marche più cercate": 11 logo tiles + "Tutte le marche →" (from `settings.mc_mega_top_brands`, or the section's own
  list), and "Cerca una marca…" (filters the A–Z list live; Enter opens the first match).
- "Tutte le marche A–Z": letter index + list in 5 columns (1 column on mobile, letters as a sticky scrollable bar).
  The list is `shop.vendors`. Each brand links to the collection with the same handle if it exists and has products,
  otherwise to `/collections/vendors?q=<brand>`.
- "Marca in evidenza" card on the right (sticky), from the megamenu settings unless overridden in the section.

Templates: `templates/page.marche.json` (only this section; assign it to the page in the admin for a clean set-up) and the
default `templates/page.json`, which now starts with the same section limited to the handles in its "Pagine (handle)"
setting (`marche`). On those pages a small CSS rule hides the standard page section, so the page works without changing
its template in the admin.

## Social links and theme-editor changes (2026-12-03)

- **Social icons** (pre-header and footer, snippet `mc-social-links`): each network uses Theme settings › MisterCucina ›
  Social; when that field is empty it uses the store's **Settings › Brand › Social links**
  (`shop.brand.metafields.social_links`, `twitter` for X). Networks: Facebook, X, Instagram, TikTok, YouTube, LinkedIn,
  Pinterest. Icons without a link are not shown.
- **Sync and the theme editor:** Shopify commits editor changes to `tema-mc-installabile` (settings_data.json,
  templates/*.json, section groups). `scripts/sync-hyper-installable.sh` now keeps those files when they changed on
  the target since the last sync and `hyper/` did not change them. If both changed, `hyper/` wins and the job logs a
  warning, so copy editor changes into `hyper/` before editing the same JSON here.

## Product page gallery (2026-12-03, Figma 03 · PDP)

- `templates/product.json`, block `media-gallery`: carousel, thumbnails on the left (dots on mobile), square ratio,
  `contain`, radius 12, zoom on. The section `gap` stays 48 (its maximum: a higher value makes Shopify reject the whole
  template); the 64 px between gallery and buy box comes from CSS.
- CSS (`mistercucina.css`, "Product page gallery"): columns 890 / 696, main photo 760 × 720 on `#f3f3f5`, thumbnails
  110 px with a 14 px gap and a navy border on the active one, 20 px between thumbnails and photo, no arrows on desktop.
  The slides scroll, so the grey is on `slideshow-container` and `slideshow-slides` blends with `multiply`.
- `snippets/mc-gallery-overlay.liquid` (rendered in `product-media-gallery-content`): "-X%" badge top left when on
  sale, "⤢ Zoom" button bottom right that opens Horizon's zoom dialog on the current photo (`initGalleryZoom`).

## Product page tabs (2026-12-03, Figma 43:1669 "Schede prodotto")

- `sections/mc-product-info-tabs.liquid` ("MC · Schede prodotto"), in `templates/product.json` right after `main`
  (replaces the "Completa la tua cucina" idea; the delivery/returns box under the buy buttons was removed).
- Tabs: **Descrizione** (`product.description`), **Specifiche tecniche** (open by default), **Spedizione e resi**
  and **Garanzia** (rich-text settings). A tab with no content is not shown.
- The specs table lists Marca, Codice prodotto (SKU), Categoria (`catalog.sottocategoria`) and then the metafields
  in the setting "Metafield", one `namespace.chiave: Etichetta` per line (icecat `filter_*` fields and the
  `shopify.*` taxonomy lists). A row appears only when the product has a value. `icecat.filter_pronta_consegna` is
  left out (availability is already shown next to the price).
- Tabs use `initTabs` in `assets/mistercucina.js` (`[data-mc-tabs]`); the tab with `aria-selected="true"` gets focus.
- Styles: `.mc-ptabs*` at the end of `assets/mistercucina.css` (striped rows, label column 444 px; 45 % on mobile,
  tab bar scrolls sideways).

## Figma audit (2026-12-09)

Board-by-board comparison of the Figma page with the live store, with the admin to-dos, what Shopify does not allow
and the theme work by priority: [mistercucina-figma-audit.md](mistercucina-figma-audit.md).

## Product page fixes and comparison (2026-12-11)

- **Sticky add-to-cart bar** (`assets/sticky-add-to-cart.js`, Horizon core, edited): the bar is shown whenever the
  buy buttons are above the viewport, also over the footer. Horizon hid it as soon as the footer was within 200 px,
  so on short PDPs it flashed or never appeared. The footer gets extra bottom space on product pages
  (`mc-components.css`) so the bar never covers the legal links.
- **Gallery and "In evidenza"**: `media-gallery--carousel` is `position: relative` with `top: auto` (`mistercucina.css`).
  It kept `top: var(--sticky-header-offset)`, so it moved down by the header height and covered the tiles.
- **"In evidenza" tiles** (`blocks/mc-pdp-highlights.liquid`): Icecat filter buckets ("251-350 L", "< 800 W", "6+",
  "Multicolore") are skipped. The default order is width, the category's specs, then the energy class, without colour.
- **Collection page spacing**: 32 px banner → chips → filters / sort row on desktop (Figma 02), 16 px on mobile.
- **Confronta** (compare):
  - What: snippet `mc-compare-toggle` (the checkbox of the Figma list card). It is in the PDP as block
    `mc-compare-toggle` after the buy buttons (`templates/product.json`, block `mc_compare`) and in the list view of the
    product cards (board 02b).
  - Behaviour: up to 4 products, kept in `localStorage` (`mc-compare`). From the 2nd product the comparison popup opens.
    A "Confronta prodotti (n)" pill reopens it; "×" empties the list.
  - Popup layout: the table of the "Confronta prodotti" board (TamTam page, `39:687`; the MisterCucina page has no
    compare board), restyled with the MisterCucina tokens. It shows the products with price, "Aggiungi al carrello" and
    "Rimuovi dal confronto", then the spec rows, availability and price, with the "Evidenzia le differenze" toggle. With more than 3 products, 3 columns are shown at a time and the others
    scroll in a slider (arrows, swipe, snap per product, "Prodotti 1–3 di 4" counter). On mobile the arrows appear
    whenever the table is wider than the screen.
  - Data: alternate template `templates/product.mc-compare.liquid`, fetched as `/products/<handle>?view=mc-compare`.
    It reads the same metafields and labels as the "Specifiche tecniche" tab, so if you change that list in the tab
    settings, update the template too.
  - Code: `assets/mistercucina.js` (end of file), CSS at the end of `assets/mc-components.css`.

## Hyper migration (2026-12-21)

`hyper/` now holds the **Hyper 1.5.0** theme (FoxEcom), synced to `tema-mc-installabile` like before. Every page
uses native Hyper sections; the 38 `mc-*` sections written for Horizon and the theme blocks were removed.

| Area | Hyper sections | MisterCucina additions |
|---|---|---|
| Brand | Theme settings: colour schemes (`scheme-1` page, `scheme-inverse` navy, `scheme-2` navy + orange button, `scheme-8` orange, `scheme-info` grey, `scheme-4` soft pink), buttons, corners, cards | Albert Sans through `assets/mc-hyper.css` (not in the Shopify font library) |
| Header group | scrolling-promotion, topbar, header (mega menu) | Menus `mc-header` (Tutte le categorie, reparti, Marche, Offerte) and `mc-topbar`, created from `main-menu`, which is unchanged |
| Homepage | grid-banner, collection-list-slider, countdown-timer, featured-collection, image-cards, multicolumn-icon, favorite-products, collection-cards, image-with-text, testimonials, lookbook-slider, promotion-banner, buttons-with-icon, products-bundle, brand-logos, newsletter, shop-the-feed | — |
| Footer group | multicolumn-icon, footer, mobile-sticky-bar | Menus `mc-footer-azienda`, `mc-footer-categorie`, `mc-footer-assistenza`, `mc-footer-legal` |
| Collection | breadcrumbs, main-collection-banner, main-collection-product-grid | Breadcrumb from the hierarchy metafields; banner eyebrow (parent · N prodotti); block "MC · Sottocategorie" (`snippets/mc-subcollection-pills`) |
| Product card | `snippets/card-product` | Brand logo + SKU, "IVA inclusa", availability (3 states), energy class |
| Product page | breadcrumbs, main-product, tabs-content, related-products | Blocks MC · Rate Klarna, MC · Disponibilità, MC · Altre misure, MC · Servizi, MC · Garanzia+, MC · Confronta (Hyper comparison), MC · In evidenza (`snippets/*-block.liquid`); spec table `snippets/mc-spec-table` |
| Pages | main-page, brand-logos, custom-liquid (A–Z list, `snippets/mc-brands-az`), image-with-text, multicolumn, rich-text, collapsible-tabs, promotion-banner, contact-form | — |
| Overlay group | cart-drawer (invoice request), product-compare, quick-view, popup (newsletter) | — |

- **Images** (photos, icons, logos, brand logos) are in Shopify Files with the same names as the old theme assets
  (`mc-*.jpg/png/svg`, `mc-logo-<brand>.svg`). Image pickers point to `shopify://shop_images/<name>`.
- **Services and Garanzia+** are added after the product on Hyper's `product-ajax:added` event, with the line
  properties `Abbinato a` and `_mc_parent`. Orphan add-ons are removed and the cart is re-rendered through
  `FoxTheme.storefrontActions.refreshCart` (`assets/mistercucina.js`). The service products and the Garanzia+
  product still have to be chosen in the theme editor (blocks MC · Servizi / theme setting `mc_warranty_product`).
- **Links that would 404 were removed:** the store has only the privacy policy, with no shipping, refund or terms
  policy and no "Spedizioni" or "Chi siamo" page yet. The `page.spedizioni` / `page.chi-siamo` templates are ready
  for when the pages exist.
- **Not shown until confirmed:** free-shipping goal and shipping message in the cart, the free-shipping threshold
  in the shipping tab.
- **Licence:** Hyper is a paid Theme Store theme. Publishing it on the live store needs the licence for that store.

## Mega menu from the category tree (2026-12-21)

- The header mega menus follow Figma board 06 "Menu · Tutte le categorie" (`151:5211`).
- Data source: `docs/shopify/mistercucina-collezioni-gerarchia.csv` (Reparto › Famiglia › Categoria › Sottocategoria).
  `scripts/build-mc-megamenu.py` turns it into `hyper/snippets/mc-mega-menu.liquid`. Do not edit the snippet by hand:
  change the CSV and run `python3 scripts/build-mc-megamenu.py`. Nodes with 0 products are left out (no collection in
  the store, so no dead links).
- Header blocks: every category item is a `sidebar` block with the new setting **MC · Albero categorie** (`mc_tree`).
  The item's link decides the panel: `/collections/all` = full tree with the Reparto-grouped sidebar (hover switches the
  Famiglia, Hyper's `menu-sidebar`), a Reparto or Famiglia collection = that panel only (columns + sub-levels, "Vedi tutti",
  promo photo from Shopify Files).
- The `mc-header` menu (`gid://shopify/Menu/372003406206`) was rebuilt from the same tree, so the mobile drawer has
  the same levels (Famiglia › Categoria › Sottocategoria). Marche and Offerte unchanged.
- CSS classes use the `mc-tm__*` prefix because the legacy Horizon stylesheets still define `.mc-mega*`.

## Limits and open points

- **Font:** Atyp Display is not in the Shopify library; Albert Sans (OFL) is bundled as the stand-in used in Figma.
  To use Atyp Display, upload its WOFF2 files and add `@font-face` rules for "Atyp Display" in
  `snippets/mc-brand-styles.liquid` (it is already first in the font stack).
- Instalments on the PDP (`mc-pdp-summary`): only Klarna. Scalapay and PagoLight were removed on 2026-12-03 at the client's request (they are still drawn in Figma).
- The megamenu, cart drawer, cart page (with the invoice request), search, account and policy pages use Horizon's
  components with the brand colours and fonts; the Figma boards 06–12 were not rebuilt one by one.
- Not verified on a live store: the preview is a LiquidJS approximation. Run `shopify theme dev` on the store to check
  the Horizon header, cart drawer and real products.
