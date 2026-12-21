# MisterCucina – preview theme 201294348670 – Performance / A11y / SEO audit (2026-12-21)

Raw files are under `audit-agent/raw/` (abs: `/tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/audit-agent/raw/`).
No repository file was edited and no Admin API was called. Theme file references point to the repo checkout `hyper/` and were only read.

## 0. Coverage and limits. Read this first

| Item | Status |
|---|---|
| Login and preview context | OK. `?preview_theme_id=201294348670` returns **302 to the same URL without the parameter**. The preview is then kept in the session cookie (`_shopify_essential`). Every page fetched with that cookie had `"id":201294348670` and `MC · Anteprima sviluppo (Claude)` in the source. Theme context was **never lost** on 200 responses (`raw/seo/pages.json` → `themeOk`, `raw/a11y/manual-*.json` → `theme`). |
| **Rate limiting** | The store (Cloudflare in front of Shopify) answered **HTTP 429 with a Turnstile challenge** from about 17:15 to 17:26. It did so again from about 17:28 until at least 17:43, which is longer than 15 minutes. The trigger was Lighthouse running at the same time as a 143-link crawl (300 ms apart). The block came back after only 2 full page loads once it had lifted. As instructed, measuring stopped. Everything not listed as measured below is **NOT MEASURED (rate limited)**. Lighthouse reports that hit the challenge page (HTTP 307→429) were discarded to `raw/lh/invalid/`. Axe results on 429 pages were discarded to `raw/a11y/invalid/`. |
| Performance | Measured: **home, mobile only, 3 runs**. NOT MEASURED (rate limited): home desktop, and collection, search, product, cart and contact on both mobile and desktop. |
| Accessibility (axe + runtime scripts) | Measured: **home 1440×900** and **404 1440×900**. NOT MEASURED (rate limited): all other pages at 1440, all pages at 390×844, the skip-link keyboard test, focus-visible on the first 15 Tab stops, the prefers-reduced-motion test and target-size on mobile. The scripts are ready to rerun: `a11y.js`, `a11y-home.js`. A static (server HTML) fallback ran on all 10 pages (`raw/a11y/static-html.json`). |
| SEO | Measured on all 10 pages (server HTML, before the block), plus robots.txt, sitemap.xml and the home internal-link check (134 of 143 links checked cleanly, 9 got 429). |

**Lab caveats:** all numbers are Lighthouse 13.9.1 lab data (simulated throttling, Moto G-class mobile emulation) on a **password-protected preview**:
- the Shopify preview bar iframe is injected (≈540 KiB of preview-bar JS/CSS with a 60 s cache);
- the pages are served over **HTTP/1.1** in this setup (the `modern-http-insight` audit);
- CDN caching may differ from the published theme;
- the host benchmarkIndex was ≈1500.

**INP cannot be measured in a lab run.** TBT is reported as TBT and is not a proxy for INP.

---

## 1. Performance (Lighthouse, mobile, home `/`, 3 runs, median)

Files: `raw/lh/home-mobile-{1,2,3}.report.json`, aggregate `raw/lh/summary.json`.

| Metric | Run 1 | Run 2 | Run 3 | **Median** |
|---|---|---|---|---|
| Perf score | 34 | 34 | 34 | **34** |
| LCP | 13.6 s | 12.0 s | 13.3 s | **13.3 s** |
| CLS | 0.0005 | 0.0004 | 0.0005 | **0.0005** |
| TBT | 21.3 s | 22.9 s | 26.5 s | **22.9 s** |
| FCP | 1.89 s | 1.75 s | 1.94 s | **1.89 s** |
| Speed Index | 14.2 s | 14.8 s | 14.8 s | **14.8 s** |
| TTFB (server-response-time) | 481 ms | 417 ms | 367 ms | **417 ms** |
| Total byte weight | | | | **3.69 MiB (3,869,862 B)** |
| Requests | | | | **493** (third-party: 168) |
| JS / CSS / Img / Font bytes (transfer) | | | | **1,032 KiB / 243 KiB / 641 KiB / 155 KiB** (40 stylesheets, 152 scripts) |
| DOM size | | | | **5,674 elements**, depth 30 (static server HTML: 7,215 elements, **1.33 MB uncompressed**, 199 KB transferred) |
| Main-thread work | | | | **~159 s**, of which **Style & Layout 107–120 s** and script evaluation 6–7 s. 28,541 tasks, 1,284 of them >10 ms |

Every run carried the warning **"The page loaded too slowly to finish within the time limit. Results may be incomplete."** The page never reached quiet on the main thread.

**LCP element** (same in all 3 runs):
- `div.slideshow__slide-bg > motion-element.w-full > picture.media > img` – `mc-hero-caffe.jpg` ("Macchine caffè da incasso"). This is **not slide 1** (`mc-hero-cucina`).
- It has **`loading="lazy"`** and **`fetchpriority="auto"`**, and Lighthouse reports it as *not discoverable in the initial document*.
- LCP breakdown, run 1: TTFB 537 ms, load delay 1,263 ms, load 688 ms, **render delay 18,320 ms**.
- `height="597.9999999999999"` is written as a fractional attribute.

**Render-blocking CSS** (8 files, est. savings 850 ms): `theme.css`, `mc-hyper.css`, `mistercucina.css`, `mc-components.css`, `invoice-request.css`, `vendor.css`, `section-slideshow.css`, `accelerated-checkout.css`.

**Largest JS by CPU** (`bootup-time`, run 2):

| Script | CPU time | Script eval |
|---|---|---|
| document (style/layout attributed to it) | 143 s | |
| `vendor.js` | 2.8 s | |
| `/cdn/wpm/*.js` (web-pixels manager) | 1.4 s | |
| `invoice-request.js` | 1.2 s | 1.2 s |
| shop-js `chunk.register` | 0.67 s | |
| `theme.js` | 0.57 s | |

**Third parties:** Shopify CDN 234 KiB / 104 ms main thread, and shop.app (Shop login / Shop Pay iframes). The preview bar adds ≈540 KiB and appears **only in preview**.

**Top opportunities and diagnostics:**
- main-thread work 148 s;
- bootup-time 4.8 s;
- modern HTTP (HTTP/1.1) 680–900 ms, a preview artefact;
- render-blocking 850 ms;
- image delivery 176 KiB (e.g. `mc-preferiti-clienti` is served 1600 px wide for a 424 px slot);
- unused JS 96 KiB (`vendor.js` 63 % unused, wpm, webmcp);
- unused CSS 19 KiB (`theme.css` 76 % unused);
- forced reflow in `vendor.js` (≈540 ms);
- duplicated JS (`featured-collection.js` and `product-tabs.js` each loaded twice).

**NOT MEASURED (rate limited):** home desktop; `/collections/b2c-cottura`, `/search?q=forno`, product, `/cart`, `/pages/contact` on mobile and desktop.

---

## 2. Accessibility

### 2a. axe-core 4.x (wcag2a/aa, wcag21a/aa, wcag22a/aa), 1440×900

Files: `raw/a11y/axe-home-desktop.json`, `raw/a11y/axe-404-desktop.json`, `raw/a11y/manual-home-desktop.json`, `raw/a11y/manual-404-desktop.json`.

| Page | Rule | Impact | Nodes | Example selector / HTML |
|---|---|---|---|---|
| home | `image-alt` | critical | 3 | `.collection-tabs__image.mc-look-pair.is-active > .mc-look-card:nth-child(1) > .mc-look-card__img` `<img … width="1100" height="1375" loading="lazy" class="mc-look-card__img">` (no alt); `.mc-look-card:nth-child(2) > .mc-look-card__img`; footer `img[height="1241"]` (`mc-prod-cucina-smeg-concerto.jpg`, `sizes="140px"`) |
| home | `target-size` (2.5.8) | serious | 2 | `.collection-tab__button > a.btn--primary[href$="b2c-cottura"]` "Vedi tutti"; `button.mc-cmp-pill[data-mc-cmp-group="lavastoviglie"]` (comparison pills) |
| home, 404 | `label-content-name-mismatch` | serious | 1 | `<button class="account-button" part="signed-out-avatar" aria-label="Account">` (Shopify `shopify-account` web component, Italian UI) |
| home, 404 | `button-name` / `frame-title` | critical / serious | 1 / 1 | `#PBarNextFrame` – **Shopify preview bar only, not present in production** |
| 404 | `image-alt` | critical | 1 | footer image box `mc-prod-cucina-smeg-concerto.jpg` |

Incomplete items that need manual review:
- `color-contrast`: 211 nodes on home and 34 on 404 (mostly text over images or gradients);
- `aria-valid-attr-value`: 1 node.

Cookie banner: the Shopify consent banner `#shopify-pc__banner` (section, 236 px tall) was visible. It was **not** closed, and axe ran with it present (it adds the `H2 "Consenso ai cookie"` to the outline).

### 2b. Runtime and static checks

| Check | Home (runtime, 1440) | Other pages (static server HTML) |
|---|---|---|
| `lang` | `it` ✔ | `it` on all pages ✔ |
| h1 count | **2 distinct** (header logo `<h1 class="header__logo">` wraps the logo image, plus the hero `"La cucina dei tuoi sogni"`). Runtime count was 3, because the Swiper loop clones the hero slide. | 1 on 404, cart, contact, cottura, forni, marche, product, search. **0 on `/collections`**. |
| Outline | The home has 18 h2 and 127 h3. The hidden "Scegli la tua opzione" h3 is repeated for every quick-add card. Hidden drawer headings (cart, compare, offers) are inside the DOM. See `raw/a11y/manual-home-desktop.json` → `outline`. | Outlines start with the visible h1 on collection, search and PDP. |
| Duplicate ids | `mc-smeg-clip0_1_2` ×5–10, `mc-bosch-clip0_1_2` ×2–4, `mc-electrolux-clip0_1_2` ×5 (search). These are inline SVG `clipPath` ids from `snippets/mc-brand-logo.liquid`, repeated on every card. The home also has quick-add template ids twice (`quick-add-template--…__protagonisti16255361024382` and `-submit`). | Duplicates on cottura (2 ids), forni (2), search (2) and home (52 in static HTML). 0 on the other pages. |
| Images without `alt` | 6 at runtime: `mc-misura-cottura`, `mc-misura-freddo` ×2, `mc-reparto-freddo`, `mc-reparto-lavaggio`, footer `mc-prod-cucina-smeg-concerto`. | 1 per page on every page (footer image box). |
| Links/buttons without name (heuristic) | 12 flagged by the custom script (collection-card image links `/collections/b2c-*`, brand-logo links `/collections/vendors?q=…`). **axe did not flag `link-name`**, so they likely get their name from an `img alt`. This is a low-confidence heuristic and needs a manual check. | n/a |
| Skip link | Present: `a.skip-to-content-link` → `#MainContent` ("Vai al contenuto"). `main#MainContent` has `tabindex="-1"`. **The keyboard behaviour test is NOT MEASURED (rate limited).** | Present on all pages. |
| Focus-visible on first 15 Tab stops, prefers-reduced-motion (marquee/slider), target size <24 px on 390 px | **NOT MEASURED (rate limited)**. Script ready: `a11y-home.js` and `a11y.js` (mobile pass). | |

---

## 3. SEO (server HTML with session cookie, all 10 pages)

Files: `raw/seo/pages.json` (full data, including JSON-LD), `raw/html/*.html`.

| Page | HTTP | Title | Meta description | Canonical (preview param?) | robots meta / X-Robots-Tag | h1 | og:image | JSON-LD @type |
|---|---|---|---|---|---|---|---|---|
| `/` | 200 | `mistercucina` | **missing** | `/` (no param ✔) | – / – | 2 (logo + hero) | **missing** | Organization, WebSite (SearchAction) |
| `/collections/b2c-cottura` | 200 | `Cottura – mistercucina` | **missing** | ✔ clean | – | "Collezione: Cottura" | **missing** | Organization |
| `/collections/b2c-forni` | 200 | `Forni – mistercucina` | **missing** | ✔ | – | "Collezione: Forni" | **missing** | Organization |
| `/search?q=forno` | 200 | `Ricerca: 461 risultati trovati per "forno" – mistercucina` | missing | `/search?q=forno` | **X-Robots-Tag: noindex, nofollow** ✔ (platform) | 1 | missing | Organization |
| product (Haier HW90) | 200 | `Haier 31019071 - Lavatrici a carica frontale \| Mister Cucina – mistercucina` (brand twice) | ✔ (SEO metafield) | ✔ | – | 1 (product title) | ✔ but `http://` | Organization, **Product** |
| `/cart` | 200 | `Il tuo carrello – mistercucina` | missing | `/cart` | **none** | "Il tuo carrello (0)" | missing | Organization |
| `/pages/contact` | 200 | **`Contact`** – mistercucina (English) | missing | ✔ | – | "Contact" (English) | missing | Organization |
| `/pages/marche` | 200 | `Marche – mistercucina` | missing | ✔ | – | "Marche" | missing | Organization |
| `/collections` | 200 | `Collezioni – mistercucina` | missing | ✔ | – | **0** | missing | Organization |
| `/pagina-inesistente-404` | **404 ✔** | `Errore 404 Not Found – mistercucina` | missing | `/404` | no noindex (a 404 status is sufficient) | 1 | missing | Organization |

Fields that are the same on every page:
- `og:description` falls back to **"mistercucina"** everywhere except the PDP, because `shop.description` is empty.
- `og:type` is `website`, and `product` on the PDP.
- `twitter:card` is `summary_large_image` everywhere.
- **No hreflang** anywhere. That is fine for a single-language IT store.
- The `html lang` is `it`.
- Canonicals never contain `preview_theme_id` ✔.

**Product JSON-LD** (from `{{ product | structured_data }}` in `sections/main-product.liquid:143`). Valid JSON, one Product block (no duplicates):

| Field | Value | Status |
|---|---|---|
| name | present | ✔ |
| sku | `P69504` | ✔ |
| gtin | `6921081595930` | ✔ |
| brand | `Brand` "Haier" | ✔ |
| image | 1920 px | ✔ |
| offers.price | `458.80` | ✔ |
| offers.priceCurrency | `EUR` | ✔ |
| offers.availability | `InStock` | ✔ |
| offers.url / url | present | ✔ |
| category | "Lavatrici" | ✔ |
| `@id` | relative path (`/products/…#product`) | minor |
| `aggregateRating` | **absent**, consistent with the PDP, which shows no stars (only "Cod. P69504") | ✔, no fake rating |

Recommended Offer fields that are missing: `shippingDetails`, `hasMerchantReturnPolicy`, `priceValidUntil`.

**Missing on all pages:** `BreadcrumbList` (none found on collection or product).

**Organization JSON-LD** (`sections/header.liquid:289–308`):
- `sameAs` holds **7 empty strings** out of 9, because every social setting is printed even when it is blank;
- `logo` is the **white** SVG (`mc-logo-bianco.svg`), which is invisible on a white background in Google surfaces.

**robots.txt** (`raw/seo/robots.txt`): 200 with and without the cookie. It is the Shopify default:
- it disallows `/cart/` (with trailing slash), `/checkout`, `/account`, sort/filter combinations and `*preview_theme_id=*`;
- **it has no `Sitemap:` line**, because the store is password-protected.

**sitemap.xml** (`raw/seo/sitemap.xml`): **404 without the cookie** and 200 with it (password page). The index holds agentic_discovery, products 1–4, pages, collections and blogs.

**Out-of-stock and empty collections:** NOT MEASURED. No empty collection was identified within budget, and the theme has no noindex logic for them (static check: no `robots` meta on any page).

**Home internal links** (`raw/seo/home-links.json`, `.log`):
- 143 unique internal links were found and all 143 were requested;
- 133 → 200;
- 1 → 302 (`/account` → `shopify.com/<id>/account`, expected for new customer accounts);
- 9 → **429 (rate limited, real status unknown)**:
  - 6 product URLs: bosch-pvs645hb1e, franke-inca-smart, elica-stripe, smeg-victoria-kt90pe, lg-df365fps, whirlpool-wio-3o41;
  - `/collections/vendors?q=Foster`;
  - `/collections/all?sort_by=created-descending`;
  - `/collections/all?sort_by=best-selling`.
- No 404 was found among the links that answered.

---

## Top issues (by severity)

1. **[Blocker – perf, measured]** On mobile the home has TBT 22.9 s, LCP 13.3 s, ~159 s of main-thread work with Style & Layout at 107–120 s, and the page never goes idle.
   - Evidence: `raw/lh/home-mobile-*.report.json` (`mainthread-work-breakdown`, `bootup-time`, `forced-reflow-insight`, `runWarnings`).
   - Cause: not isolated, because the motion test was rate limited.
   - Candidates found in code:
     - (a) `hyper/assets/invoice-request.js:225`: `new MutationObserver(boot).observe(document.documentElement,{childList:true,subtree:true})`. On every DOM mutation anywhere on the page it re-runs `init()` (querySelectorAll plus `document.contains` filters) and `syncExpress()`. On the home it measured 1.2 s of script time even though the page has no invoice block except the drawer.
     - (b) Infinite marquee, slider and progress-bar animations that force layout. `mistercucina.js` restarts the hero progress bar with `void bar.offsetWidth`, and `vendor.js` (Swiper) has ≈540 ms of forced reflow.
   - Fix (a): observe only the cart drawer or cart form container, debounce `boot` with `requestAnimationFrame`, and load `invoice-request.js` and `.css` only when the cart drawer or cart template renders.
   - Fix (b): animate only `transform`/`opacity`, pause off-screen marquees with an IntersectionObserver, and respect `prefers-reduced-motion`.
   - Then re-measure with a Performance trace.
2. **[High – perf/LCP]** The hero LCP image (`mc-hero-caffe.jpg`, not slide 1) is `loading="lazy"` with `fetchpriority="auto"` and is not discoverable in the HTML.
   - Evidence: `lcp-discovery-insight`.
   - `sections/slideshow.liquid:72-78` only makes the first block eager/high when `section.index < 2`, but on mobile the image painted as LCP is another slide (Swiper loop or MC hero JS).
   - Fix: make every hero slide image `loading: 'eager'` (only the first slide `fetchpriority: 'high'`), and add `{{ img | image_url: width: 900 | preload_tag: as: 'image' }}` for slide 1. Make sure the mobile slide shown first is slide 1, i.e. do not start the loop on a clone.
3. **[High – perf]** The pages are heavy. The home makes 493 requests, transfers 3.7 MiB and has 5.7 k DOM elements; its server HTML is 1.33 MB uncompressed.
   - Contributors:
     - every product card inlines full brand SVGs;
     - quick-add templates are duplicated;
     - 8 render-blocking stylesheets, including `invoice-request.css` and `mc-*.css` on every page.
   - Fix:
     - render the brand logos as `<img src="brand.svg">` or an SVG `<use href="#sprite-id">` sprite, not inline per card;
     - load the `mc-*` and invoice CSS with `media="print" onload` or only in the sections that use them;
     - lazy-render quick-add templates.
4. **[High – a11y, critical]** Images have no alt (axe `image-alt`, 3 nodes on the home, 1 on every page in the footer).
   - Root cause 1: `snippets/mc-look-card.liquid:21` uses `alt: image.alt | default: title` inside the `image_tag` arguments. Liquid does not allow filters inside filter arguments, so `alt` resolves to the empty `image.alt`.
     - Fix: `{%- assign look_alt = image.alt | default: title -%}` … `alt: look_alt`.
   - Root cause 2: `snippets/footer-image-text-left.liquid:34`: `alt_image = block_image.alt` with no fallback.
     - Fix: `| default: block.settings.heading | default: shop.name`.
   - Also set alt text on the files `mc-misura-*` and `mc-reparto-*` in Files.
5. **[High – SEO]** The meta description is missing on the home, all collections, cart, contact, marche, /collections and 404. `og:description` therefore falls back to "mistercucina".
   - Fix (admin): fill Online Store › Preferences (home title and description), collection descriptions or SEO fields, and page SEO fields.
   - Fix (theme): fall back to `collection.description | strip_html | truncate: 155` in `snippets/meta-tags.liquid`.
6. **[High – SEO]** There is no `og:image` on any page except the PDP.
   - Fix: set a social sharing image in Theme settings › Social media (`settings.share_image`) or in Online Store › Preferences.
   - In `snippets/meta-tags.liquid:23`, also use `https:` for `og:image` (the theme currently prints `http:` plus `og:image:secure_url`).
7. **[Medium – SEO/structured data]** The site has no `BreadcrumbList`. The Organization `sameAs` holds 7 empty strings, and its `logo` is the white SVG.
   - Fix in `sections/header.liquid:298`: build `sameAs` only from non-blank settings (collect into an array, then `| join` with `json` per item).
   - Use a dark logo or a 512 px PNG for `logo`.
   - Add a BreadcrumbList JSON-LD in `main-collection` and `main-product`.
8. **[Medium – SEO]** The page `/pages/contact` has the English title and h1 "Contact".
   - `/collections` has **no h1**. Fix: add a visually-hidden `<h1>{{ 'collections.general.title' | t }}</h1>` in the list-collections template.
   - The product `<title>` repeats the brand ("| Mister Cucina – mistercucina"). Remove "| Mister Cucina" from the SEO title metafield, or rename the shop to "MisterCucina" and keep the `unless page_title contains shop.name` logic in `layout/theme.liquid:48`.
9. **[Medium – a11y]** Duplicate ids come from inline SVG `clipPath` ids in `snippets/mc-brand-logo.liquid` (e.g. `mc-smeg-clip0_1_2` ×10 on the home).
   - Fix: suffix the ids with a unique value per render (`…-{{ section.id }}-{{ forloop.index }}`), or drop the clipPath/`<defs>` (unneeded for these rectangular clips), or use an `<img>` or `<use>` sprite.
10. **[Medium – a11y]** The home has 2 distinct h1 (logo h1 + hero h1), and the Swiper loop clone adds a third copy at runtime.
    - Fix: the theme's `header.liquid:109` wraps the logo in `<h1>` on the index template. Change it to `<div>`/`<p>` and keep the hero title as the only h1. Mark cloned slides `aria-hidden`/`inert`.
11. **[Medium – a11y, WCAG 2.5.8]** Two targets are under 24 px: "Vedi tutti" (`.collection-tab__button .btn--primary`) and the `.mc-cmp-pill` buttons.
    - Fix: `min-height: 24px` (preferably 44 px) and padding in `mc-components.css`.
12. **[Medium – a11y]** The Shopify account button reads `aria-label="Account"` while showing other text (`label-content-name-mismatch`). This is in the platform web component and can only be mitigated: check the locale and the "Accedi" label. The 211 `color-contrast` nodes are unresolved by axe (text over imagery) and need a manual check.
13. **[Low – SEO]** The cart has no `noindex`. robots.txt disallows `/cart/` with a trailing slash only, and the cart page is 200 with a canonical.
    - Fix: in `layout/theme.liquid` head add `{% if template.name == 'cart' %}<meta name="robots" content="noindex, follow">{% endif %}`.
    - The 404 page's canonical points to `/404`. Consider omitting the canonical when `template.name == '404'`.
14. **[Low – SEO, expected while password-protected]** `/sitemap.xml` is 404 without the cookie, and robots.txt has no `Sitemap:` line.
    - Re-check after removing the password. Shopify adds the line automatically.
15. **[Info]** `preview_theme_id` always 302-redirects. The preview bar (≈540 KiB with a 60 s cache) and HTTP/1.1 make the preview's lab numbers worse than production will be. Re-run Lighthouse on the published theme, or with `?_fd=0&pb=0`, before you draw final conclusions.

## How to finish the NOT MEASURED parts

Wait until `/password` returns 200. Then run one tool at a time with ≥40 s between Lighthouse runs and ≥4 s between page loads:
- `node a11y.js <page>` (per page);
- `node a11y-home.js`;
- `./lh2.sh` (2 runs per page with a built-in 60/120/240 s backoff);
- `node lhagg.js` (aggregate).

Never run the link checker (`links.js`) together with Lighthouse.
