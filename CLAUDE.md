# Ingenious Holding – Shopify storefront designs (Figma context)

This repo holds the **design context** for the Figma file that contains the Shopify
storefront homepages of the Ingenious Holding brands. The only code is the theme snippet in `shopify/invoice-request/`.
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
- **MisterCucina theme (this branch):** since 2026-12-21 the theme is the **Hyper 1.5.0** theme in `hyper/` (it was `horizon/` until 2026-12-21). Every page uses native
  Hyper sections styled as the MisterCucina Figma page, with MC data added as Hyper blocks and snippets. It is synced to `tema-mc-installabile`, the theme connected to the store. Images are in
  Shopify Files. Section map, menus and limits: [docs/shopify/mistercucina-theme.md](docs/shopify/mistercucina-theme.md)
  ("Hyper migration").
- **MisterCucina theme completion (2026-12-10):**
  - status: CODE COMPLETE, not production ready;
  - report: `THEME_COMPLETION_REPORT.md`; the docs it links are in `docs/` (admin checklist A1–A16, platform limits,
    metafield map, visual audit with screenshots in `docs/audit/screenshots/`, tests, performance, open decisions
    D1–D16, go-live checklist);
  - services and Garanzia+ are real products linked by the `_mc_parent` line property; orphan lines are removed by
    `hyper/assets/mistercucina.js`.
- **Header, footer and global components (2026-12-21):** audit and status in [docs/THEME_AUDIT.md](docs/THEME_AUDIT.md)
  and [docs/THEME_IMPLEMENTATION_STATUS.md](docs/THEME_IMPLEMENTATION_STATUS.md). Test changes on the unpublished preview
  theme "MC · Anteprima sviluppo (Claude)" (`201294348670`) before pushing; the store theme changes only through Git.
- **Completion phase (2026-12-21):** branch `mc-completamento-tema`, not yet merged; only the preview theme was changed.
  Read `docs/01-ARCHITECTURE.md` first (deploy flow, MC layers, mega menu generator), then `docs/02`–`06`.
- **Release candidate (2026-12-21):** branch `mc-release-candidate`, pushed but not merged. It is isolated: only the
  read-only Theme CI runs on it, no deploy to MAIN.
  - Start from `MISTERCUCINA-MASTER-DOCUMENTATION.md`. Docs 07–30 are in `docs/`; the client manual is
    `MISTERCUCINA-MANUALE-CLIENTE.md`.
  - The sync to `tema-mc-installabile` is a 3-way merge that keeps Theme Editor changes (`scripts/sync-hyper-installable.sh`).
  - E2E: `tests/e2e/`. The dev store rate-limits bursts (HTTP 429), so use `MC_MIN_GAP_MS=20000`.
  - Verdicts (doc 30): theme development CONDITIONAL GO; commercial publication NO GO (client data and legal blockers).
- **Phase 1/5 · globals (2026-12-22):** local branch `mc-fase1-globali` (not pushed). Report `docs/mistercucina/01-globali.md`.
  - New: scheduled blocks via `snippets/mc-schedule.liquid` + `mistercucina.js` (promo bar, "Offerte per te");
    widget slots `[data-mc-widget]`; footer contacts with Maps/WhatsApp.
  - The shared menu `mc-topbar` is changed only with `docs/mistercucina/menus/mc-topbar.py`, after this theme is live.
- **Phases 2–5 (2026-12-22):** same local branch, reports `docs/mistercucina/02-contenuti.md` … `05-verifica-finale.md`.
  - Availability state in one place (`snippets/mc-product-state.liquid`); cart configuration rules in
    `hyper/assets/mc-cart-config.js` (tests `tests/contract/cart-config.test.mjs`).
  - Catalogue rules and specs for Ingenious in `docs/mistercucina/scripts/` (read-only by default).
  - Browser checks `tests/e2e/mc-p3check.cjs`, `mc-p4check.cjs`, `mc-p5audit.cjs`: the store's Cloudflare blocked
    this container (challenge, HTTP 429), so phase 4 and the visual audit still have to be run.
- **Theme code (2026-11-13):** `shopify/invoice-request/` holds the cart "Richiedi fattura" block (Liquid snippet + JS +
  tests, `node --test shopify/invoice-request/tests/*.test.*`). It is the only code in the repo.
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
