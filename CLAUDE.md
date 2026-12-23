# Ingenious Holding – Shopify storefront designs (Figma context)

This repo holds the **design context** for the Figma file that contains the Shopify
storefront homepages of the Ingenious Holding brands. The code is the theme snippet in `shopify/invoice-request/` and the Trovaincasso theme in `hyper/`.
Edits are made **directly in Figma** through the Figma MCP connector (`use_figma`).

## Figma file

| | |
|---|---|
| File | Ingenious Holding Shopify |
| URL | https://www.figma.com/design/jvPNNsPKD8nbvPFUqfd2WH/Ingenious-Holding-Shopify |
| fileKey | `jvPNNsPKD8nbvPFUqfd2WH` |

## Pages → brand → base theme preset

Each page holds one brand's desktop homepage. Every page was built by capturing a demo preset of the
Shopify **"Hyper"** theme as HTML and importing it into Figma. The copy, logos, product names, emails and
copyright lines are therefore still the **demo placeholder content**, not the brand's own.

| Figma page (id) | Brand | Demo preset captured | Demo vertical | Font family | Doc |
|---|---|---|---|---|---|
| `TAMTAM PRICE` (`0:1`) | TamTam Price | Hyper **Nexvo** | Consumer electronics | Archivo | [docs/figma/tamtam-price.md](docs/figma/tamtam-price.md) |
| `MISTERCUCINA` (`1:2`) | MisterCucina | Hyper **Pillar** | Men's apparel | Bricolage Grotesque | [docs/figma/mistercucina.md](docs/figma/mistercucina.md) |
| `TROVINCASSO` (`1:3`) | **Trovaincasso** (trovaincasso.it) | Hyper **Hyper** (default preset; demo store "Garace", logo reads "HYPER") | Furniture / home | Instrument Sans | [docs/figma/trovincasso.md](docs/figma/trovincasso.md) |

All three brands sell **home appliances** (elettrodomestici). They belong to the same group (Mosciano Sant'Angelo, TE).

Shared structure, tokens and editing rules: [docs/figma/overview.md](docs/figma/overview.md).
**Brand styles (restyling, authoritative):** [docs/brand/brand-tokens.md](docs/brand/brand-tokens.md), with the source files in `docs/DESIGN/`.
**Content from the live sites (structure, copy, products only):** [docs/content/content-research.md](docs/content/content-research.md).
Full node trees (ids, names, positions, sizes): `docs/figma/raw/*.metadata.xml`.
Full-page renders: `docs/screenshots/after/*.png` (current) and `docs/screenshots/before/*.png` (template originals).

## Things to know before editing

- **Use the styles in `docs/DESIGN`, not the live sites.** The brands have been restyled. Use the live sites only for
  structure, copy, photomontages and product images.
- **Current state (2026-11-06):** all 3 homepages are rebranded and each page has 4 prototype boards, a brand kit
  and components. See [docs/figma/prototype.md](docs/figma/prototype.md) for node ids, flows and placeholders.
- **Homepage photos (2026-11-10):** the homepage image slots hold AI lifestyle photos made with Higgsfield from the
  real product photos (`gpt_image_2_6`). The slot → image map, and the slots that keep product montages, are in
  [docs/figma/ai-photos.md](docs/figma/ai-photos.md). To change a photo, set a new `IMAGE` fill on the slot frame.
  Hidden carousel slides reuse the same `imageHash`.
- **Mobile (2026-11-10):** each page has a 390 px mobile row below the desktop boards. It has 7 screens (home,
  category, product, cart, brand screen, menu, filters), `Mobile / *` components and its own flow
  "`<brand> · Prototipo mobile`". Node ids and flows are in [docs/figma/mobile.md](docs/figma/mobile.md).
- **B2C tree and requirements (2026-11-12):**
  - The menus follow the client's B2C category tree.
  - Products have **no variants**: every size or colour is a separate product, so never draw variant selectors.
  - Availability has 3 states, and the warranty extension is 3 years. **On the boards show only green (3/5 giorni)
    and yellow (circa 30 giorni)**; red "Non disponibile" appears only on the shipping pages (12, M14).
  - **B2B is out of scope** for the MVP.
  - Each page has new boards 06–12: megamenu, L1 category, cart page with invoice request, search, sign in, orders, shipping.
  - Details, node ids and open points are in [docs/figma/pages-b2c.md](docs/figma/pages-b2c.md).
  - Mobile screens M08–M14 (2026-11-13) mirror boards 06–12; ids in [docs/figma/mobile.md](docs/figma/mobile.md).
  - **"Marche" menu (2026-11-17):** first-level header item + megamenu 06b and mobile M06b (top logos + A–Z list of
    41 brands); ids in [docs/figma/pages-b2c.md](docs/figma/pages-b2c.md).
  - **Invoice request in the cart drawer (2026-11-18):** prominent "Ti serve la fattura?" block above "Vai alla cassa"
    in 04 and M04, linked to the cart pages 08 / M10.
- **Product cards (2026-11-16, all three pages):** new card sets `Card prodotto · griglia` / `· lista` and
  `Mobile / Card prodotto · griglia` / `· lista` (brand logo, SKU, stars, availability traffic light, stronger discount
  with savings, "IVA inclusa"), plus grid/list boards 02b and M02b. The old `Card prodotto` components were deleted.
  Details in [docs/figma/product-cards.md](docs/figma/product-cards.md).
- **Home + PDP refresh (2026-11-16, all three pages; TamTam first, then MisterCucina and Trovaincasso):** bolder
  category grids, uppercase bold eyebrows, stronger USP / "Perché" titles, real brand logos, richer PDP (highlights,
  savings, reviews), desktop and mobile (M01, M03). Backups and how to revert: [docs/figma/tamtam-home-pdp-refresh.md](docs/figma/tamtam-home-pdp-refresh.md).
- **Homepages round 2 (2026-11-16, desktop + mobile M01):** compact category chip bars (TamTam, MisterCucina), "I più venduti"
  right after the hero on TamTam, new Trovaincasso hero ("La cappa ora è nel piano."), shop-the-look hotspots,
  fixed reviews / newsletter / pills sections, stronger promos, full category ticker. TamTam (2026-11-17): Feedaty +
  brand-logo band under the hero and brand archive boards 02c / M02c (Samsung); the same band on Trovaincasso, Feedaty +
  category chips on MisterCucina; photo category banner on the archive pages (02, 02b, M02, M02b) of all three sites. Backups (copies named "BACKUP …
  17/11") and how to revert: [docs/figma/home-hero-round-2.md](docs/figma/home-hero-round-2.md).
- **Header in three rows (2026-11-17, all sites):** promo marquee + pre-header (Feedaty widget, links, socials) +
  header, built in the `Header / Barra annunci` and `Mobile / Barra annunci` components. See [docs/figma/header.md](docs/figma/header.md).
- **Warranty, payments, energy class (2026-11-24, all sites):** `Garanzia+` logo and boxes in PDP / minicart / cart
  page, instalments (Klarna, Scalapay, PagoLight) and Apple Pay / Amazon Pay on the PDP, EU energy-class badge on every
  product card. See [docs/figma/garanzia-pagamenti-energia.md](docs/figma/garanzia-pagamenti-energia.md).
- **Archive pages, one format per site (2026-12-14):** the client found the category banner and the in-grid promo tile too
  similar across the three sites, so each site now has its own format:
  - TamTam: flyer-style banner with price chips and discounted products; "Offerta lampo" tile with a countdown.
  - MisterCucina: photo with an overlapping magazine card; lifestyle photo tile.
  - Trovaincasso: green banner with "Scegli per" shortcuts (width / fuel type); Forno + Piano + Cappa bundle tile.
  The promo also changes size and position:
  - TamTam: 2 columns, right side of row 2;
  - MisterCucina: 1 column, 2nd slot;
  - Trovaincasso: outside the grid, in the filter sidebar (on mobile, below the products).
  The homepage "Promo lampo" section was changed the same way, desktop and mobile M01:
  - TamTam: "Offerta lampo" with products and "venduti" bars;
  - MisterCucina: "Ultima occasione" coupon ticket CUCINA30;
  - Trovaincasso: "Promo della settimana" by department, with an end-date bar.
  The old frames are hidden and renamed "BACKUP 14/12 · …". Ids and details: [docs/figma/archive-differentiation.md](docs/figma/archive-differentiation.md).
- **Homepages, hero / shop the look / compare swapped (2026-12-15, desktop + M01):**
  - MisterCucina: single slider hero (topic bar with 4 subjects) instead of the block grid; "Confronta forni" in place of
    the lookbook; the "Set incasso completo" section was removed and the page shifted up by 859 px.
  - Trovaincasso: block-grid (bento) hero in place of the slider.
  - TamTam: "Shop the look" with a new AI photo and numbered hotspots, in place of "Confronta" (the 05 board is unchanged).
  - MisterCucina "Di tendenza" (2026-12-17): only "Il meglio della cottura" (6 cooking products, 2 rows); the freddo row is
    hidden ("BACKUP 17/12 · …") and the page moved up 91 px.
  - Backups "BACKUP 15/12 · …"; Trovaincasso's "Lasciati ispirare" with hotspots is still to be decided. Ids and details:
    [docs/figma/home-hero-shop-confronta.md](docs/figma/home-hero-shop-confronta.md).
- **Trovaincasso, Figma vs Hyper theme (2026-12-23):** gap analysis of the design against the stock Hyper 2.0.0 theme in
  branch `template-shopify-trovaincasso` (section map, design defects to fix first, data needed, open decisions):
  [docs/analisi/trovaincasso-figma-hyper.md](docs/analisi/trovaincasso-figma-hyper.md).
  The theme source is in `hyper/` (brand layer: `snippets/ti-brand-styles.liquid`, `assets/ti-logo-*.svg`; Trovaincasso files use the `ti-` prefix).
  Pushing `hyper/**` to `template-shopify-trovaincasso` publishes it to `tema-trovaincasso-installabile` (3-way sync).
- **Trovaincasso store (2026-12-23):** `trovaincasso-4v2pimfm.myshopify.com`. The theme on `tema-trovaincasso-installabile` is the **live** one, so every
  publish goes online. State, changes made and open data: [docs/analisi/trovaincasso-store.md](docs/analisi/trovaincasso-store.md). After a publish,
  compare the store's files with the branch: Shopify refuses files silently. **Next step:** live check with
  `docs/shopify/trovaincasso-store/controllo-dal-vivo.cjs` (storefront password in `TI_STORE_PASSWORD`).
- **Theme code (2026-11-13):** `shopify/invoice-request/` holds the cart "Richiedi fattura" block (Liquid snippet + JS +
  tests, `node --test shopify/invoice-request/tests/*.test.*`).
- **Access and limits:** the file lives in the *Alessandro Molinari DWAY* team (Education plan). The connector is
  limited to 200 calls/day and 10/minute, and a collection can have only **1 variable mode**. Variables are therefore
  split into 3 collections `Brand · <brand>`.
- **Prefer reuse:** for new boards, use the `Card prodotto` / `Bottone` components, the `Brand · <brand>` variables
  and the `<brand>/*` text styles. Use the `Header / *` and `Footer*` components, which live on the homepage. Product
  photos are on the `ASSETS · Foto prodotto` page; reuse their `imageHash`.

- **Homepages (imported):** no auto-layout. Every frame (~750–800 per page) is absolutely positioned. If you change a text
  length or a section height, you have to move its siblings and the sections below it yourself, or
  convert that area to auto-layout first.
- **Layer names come from HTML.** Expect names like `Background`, `Section`, `Mask Group`,
  `motion-element → Picture → …`, `Heading 3 → Link → …`. A layer's name often holds its alt text or label,
  so search by name substring (`[name*=…]`).
- **Each page has 3 top-level frames:** `1920w light` (the homepage at 1920 px wide), `Dialog` (the
  newsletter popup at 1920×1200) and, inside `1920w light`, a `Button dialog` side tab ("Special offers").
- **Fonts:** load the node's current font before you edit any text. After the rebrand, the fonts in use are
  **Poppins** (TamTam), **Albert Sans** (MisterCucina, standing in for Atyp Display) and **Space Grotesk**
  (Trovaincasso: Light/Regular/Medium/Bold only).
- Switch pages with `await figma.setCurrentPageAsync(...)`, once per `use_figma` call. To work on
  several pages, run one call per page in parallel.
