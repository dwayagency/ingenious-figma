# MisterCucina / Hyper — legacy & dead code report (read-only analysis, 2026-12-21)

Scope: `hyper/` working tree at analysis time. No repository file was edited.
Note: the working tree was being modified concurrently (`git status`: `M assets/mc-hyper.css`, `M snippets/mc-mega-menu.liquid`,
header/menu/cart files, staged deletion of `templates/collection.banner-*.json`). `mc-hyper.css` grew from 3,902 to 3,961 lines
during the analysis, so mc-hyper.css line numbers may drift by a few lines. mistercucina.css / mc-components.css / mistercucina.js were stable.

## Method (applies to every "dead" claim)

1. Corpus = every `hyper/**/*.liquid`, `hyper/**/*.json` (JSON-escaped quotes unescaped, so classes inside `custom_liquid` / richtext strings count), `hyper/assets/*.js` (Hyper JS **and** mistercucina.js). The three MC CSS files are excluded from the corpus.
2. Corpus tokenised into the set of all `[A-Za-z_][\w-]*` tokens. A class / id / element name is "referenced" if it is an exact token.
3. Dynamic class building: every token ending in `-`, `--`, `_` or `__` followed by `{{`, `{%`, `${` or `' +` was collected as a dynamic prefix (≈400 prefixes, e.g. `mc-availability--`, `color-`, `block-`, `card-badge--`, `collection-card--style-`). A selector name starting with any such prefix (≥4 chars) is treated as **used** (deliberately conservative: short prefixes such as `color-`, `block-`, `desktop-` keep many names alive → false negatives, never false positives).
4. A rule is dead only if **every** comma-separated selector contains at least one unreferenced name (names inside `:not()` ignored; rules using `:is()/:where()/:has()` whose dead name sits only inside the pseudo were put in "uncertain").
5. Custom elements: a tag selector `foo-bar` is live only if `<foo-bar` occurs in Liquid or `customElements.define('foo-bar'` in JS.
6. Second pass ("strict"): names that occur **only** inside a `querySelector/closest/getElementById` string in `mistercucina.js` (never in markup, never generated) are also dead, because the JS looks for markup that does not exist (`#header-component`, `#search-modal`, `.search-modal__content`, `.mc-search`, `.mc-searchbar`, `.mc-searchbar__cats`, `.mc-mega__row`, `.mc-mega__az-group`, `.mc-hotspot__dot`, `.mc-warranty__add`, `.is-accordion`, `.main-collection-grid`, `.mc-site-header__count`, `.mc-btn__label`).

Scripts (scratchpad): `sel.py`, `rules.py`, `ranges.py`, `strict.py`, `tier.py`, `js.py`, `dup.py`, `elems.py`.
Full list of dead names with rule lines + dead line ranges: `/tmp/claude-0/-home-user-ingenious-figma/65c02283-8bed-5e3e-ba58-85e9ff1d860c/scratchpad/legacy-dead-selectors.txt`.

Spot-check greps (run from `hyper/`, `grep -rlP --include=*.liquid --include=*.json --include=*.js PATTERN .` excluding the 3 MC CSS) — **all returned nothing**:
`mc-card\b`, `mc-grid`, `mc-marquee`, `mc-preheader`, `mc-ptabs`, `mc-nlpop`, `mc-cline`, `mc-summary`, `mc-cat\b`, `mc-pcard-status`, `cart-page`, `mc-card--in-horizon`, `mc-socials`, `mc-icards`, `mc-ship`, `mc-faq`, `header-menu`, `slideshow-slides`, `slideshow-controls`, `slideshow-container`, `slideshow-arrows`, `cart-drawer-component`, `sticky-add-to-cart`, `product-card__content`, `card-gallery`, `predictive-search-results__card`, `section--page-width`, `cart-summary--extend`, `media-gallery--carousel`, `product-information__grid`, `header__column`, `header__columns`, `menu-list__link`, `header-actions__action`, `dialog-closing`, `product-grid__item`, `collection-wrapper`, `facets-toggle`, `theme-drawer__badge`, `column-options`, `product-grid--grid`, `mc-btn` (markup), `mc-container` (only as the CSS var `--mc-container`).
`grep -rn "<product-card\b" snippets sections` → nothing (Hyper uses `class="product-card"`, not a `<product-card>` element, so every `product-card:has(...)` element selector is dead).
`header-component`, `search-modal`, `cart-items-component`, `slideshow-slide` occur **only** in `assets/mistercucina.js` selector strings.

---

## 1. Dead CSS selectors

### Totals

| File | Lines | Rules (leaf) | Dead rules | Lines inside dead rules* | Live rules |
|---|---|---|---|---|---|
| `assets/mistercucina.css` | 6,741 | 1,003 | **900** | **≈4,870** (+ comments/blank lines between them → ≈5,900 of 6,741 removable, ~88 %) | 103 |
| `assets/mc-components.css` | 3,315 | 500 | **385** | **≈1,980** + ≈350 lines legacy-compare-only (see note) → ≈2,600 incl. comments (~75 %) | 50 (+ legacy compare) |
| `assets/mc-hyper.css` | ~3,961 | 614 | **2** | 7 (`.mc-pcard-status`, L62–69) | 612 |

\* sum of `{…}` spans of dead rules; comment headers and blank lines in the dead runs add ≈20 %.
Distinct dead names: 569/… names in mistercucina.css (449 distinct "first dead" roots), 359 in mc-components.css (209 roots), 1 in mc-hyper.css.

### 1a. `assets/mistercucina.css` (written for Horizon) — dead runs

Consecutive dead rules with no live rule in between (line ranges; component roots):

| Lines | Rules | Components (all zero references) |
|---|---|---|
| 18–20 | 1 | `.mc-section` |
| 27–85 | 9 | `.mc-eyebrow`, `.mc-h2`, `.mc-h3`, `.mc-heading-row`, `.mc-center-heading`, `.mc-link-underline` |
| 107–109 | 1 | `.mc-scroll-row--fade` |
| 138–150, 170–177 | 5 | `.mc-btn--light/--block/--wide/--caps` |
| 197–454 | 39 | `.mc-arrow(s)`, `.mc-plain-arrow`, `.mc-carousel__*`, `.mc-marquee*`, `.mc-preheader*`, `.mc-reviews-widget*`, `.mc-socials*`, Horizon `#header-component` overrides (457–471) |
| 462–485, 521–523, 532–603, 610–679 | 24 | Horizon header: `.header__row--top/bottom`, `.mc-header-logo`, `.menu-list__link`, `.header-actions__*`, `.mc-header-contact`, `.mc-searchbar*`, `.mc-account-label` |
| 693–1226 | 78 | `.mc-trust*`, `.mc-chip*`, `.mc-countdown*`, `.mc-hero__tile*/img/content/title…`, `.mc-tabs*`, `.mc-grid*`, `.mc-card*` (whole old MC card), `.mc-badge*`, `.mc-card--in-horizon` (1208–1224) |
| 1228–1236 | 3 | `product-card:has(.mc-card--in-horizon) …` (Horizon element) |
| 1273–1300 | 4 | `.mc-stars*`, `.mc-preheader` |
| 1357–2116 | 99 | `.mc-slider-cards`, `.mc-slide-card*`, `.mc-usp-band*`, `.mc-feature*`, `.mc-departments/.mc-dept*`, `.mc-curated*`, `.mc-reviews/.mc-review*`, `.mc-products-row`, `.mc-promo-products*`, `.mc-looks/.mc-look*`, `.mc-hotspot*` |
| 2147–2882 | 102 | `.mc-pill*`, `.mc-bundle*`, `.mc-brands*`, `.mc-usps*`, `.mc-newsletter*`, `.mc-instagram*`, `.mc-contacts*`, `.mc-footer*` (old footer), `.mc-flag-it`, `.mc-offers-tab*`, `.mc-countdown` |
| 2890–3002, 3008–3047, 3054–3056, 3062–3270 | 69 | responsive variants of the same dead components + `.mc-pdp*` |
| 3296–3326 | 5 | `.mc-pdp__*` (old PDP info) |
| 3476–3601, 3610–3617 | 22 | `.mc-assurance*`, `.mc-breadcrumb`, `.mc-plp-head`, `.mc-plp-banner*`, `.header` Horizon fixes |
| 3648–3707 | 9 | `product-card:has(.mc-card--in-horizon)…`, `.mc-card--in-horizon` (Horizon cards) |
| 3710–3717 | 2 | `.mc-header-contact` |
| 3738–3833, 3847–3868, 3879–3937, 3943–4149 | 62 | mobile overrides of the dead components |
| 4151–4166 | 3 | `product-card … slideshow-component`, `.product-media__image` (Horizon gallery) |
| 4174–4600 | 52 | old megamenu `.mc-mega*` (incl. `#header-component:has(.mc-mega) header-menu.header-menu` L4214) |
| 4620–5524 | **137** | old megamenu + mobile menu `.mc-mega*`, `.mc-mm*`, `.mc-cat*`, `.mc-card*` |
| 5532–5576 | 5 | `#header-component … .mc-search`, `.header`, `.mc-searchbar` |
| 5579–6042 | ~65 | Horizon predictive search: `#search-modal`, `.search-modal__content`, `.predictive-search*`, `.predictive-search-results__*`, `.search-input`, `.dialog-closing`, `slideshow-controls/slides/slide` (5851–5865), `.mc-breadcrumb`, `.mc-badge` |
| 6044 | 1 | `product-card:has(.mc-card--in-horizon) .product-badges` |
| 6057–6105, 6151–6189, 6276–6323, 6331–6333, 6347–6369, 6383–6411 | 33 | `.mc-bp__*` parts no longer in `snippets/mc-brands-az.liquid` (`.mc-bp__head`, `__intro`, `__layout`, `__tile*`, `__tiles`, `__title`, `__top-head`, `__aside`, `__featured`) — the rest of `.mc-bp` is live |
| 6468–6546 | 15 | `.cart-page*` / `.cart-summary--extend` (Horizon cart page), `.media-gallery--carousel`, `.product-information__grid` |
| 6549–6740 | 28 | `slideshow-component:has(slideshow-…)`, `slideshow-container/slides/arrows`, `.mc-gallery-badge`, `.mc-gallery-zoom`, `.mc-ptabs*` (old PDP tabs) |

**Live parts to keep (103 rules):** `body` (L12), `.mc-scroll-row` (87–102, used by `mc-subcollection-pills`), `.mc-hero` (685, 2884), `.mc-brand-logo*` (1241–1268), `.mc-availability*` (1303–1323, 3058, 3721–3725, 3939), `.mc-energy*` (1328–1347, 3049, 3870, 4169), `.mc-pdp__instalments` + `.mc-pay-mark*` (3272–3291), `.mc-warranty*` / `.mc-warranty-logo*` (3329–3469), `.mc-plp-pills/.mc-plp-pill` (3603–3641), `.mc-bp*` brand-page parts used by `mc-brands-az.liquid` (6052–6458 minus the dead runs above).
Also effectively dead although flagged "live" by the loose pass: `.mc-container` (L22, L3004 — no `class="mc-container"` anywhere; only the variable `--mc-container`), `.mc-btn*` (L113–191, 3836–3842 — only used by the dead legacy compare dialog in mistercucina.js, never in Liquid).

**Recommendation:** the 103 live rules (~550 lines) could be moved into `mc-hyper.css` / `mc-components.css` and `mistercucina.css` dropped from `layout/theme.liquid` L63 entirely (saves ~6,200 lines of render-blocking CSS).

### 1b. `assets/mc-components.css` — dead runs

| Lines | Rules | Components |
|---|---|---|
| 8–75 | 10 | `.mc-msearch*` (mobile header search), `.mc-socials--text`, `.mc-footer*` |
| 79 (uncertain, list mixes live+dead) | 1 | `.mc-section--contacts, .mc-footer__help, …` — `.mc-footer__help` etc. dead |
| 88–407 | 49 | old footer `.mc-footer__acc*`, `__news*`, `__mcontacts`, `__paypills`, `__copy`, `__legal`; old mobile menu `.mc-mm__tile(s)`, `__az-letter`, `__empty`, `__eyebrow`, `__brands`; `.mc-hl-slot`, `.mc-section` |
| 411–436 | 5 | `.product-information__grid…:has(> .mc-hl-slot)` (Horizon PDP grid) |
| 664–996 | 51 | `.mc-ptabs*`, `.mc-reviews*` (old PDP), `.cart-page*`, `.mc-cline*`, `.mc-summary*` (Horizon cart page), `.theme-drawer__*` |
| 1011–1129 | 14 | `.cart-drawer__inner`, `.cart__invoice--page`, `.collection-wrapper …facets--horizontal…`, `.column-options`, `.product-grid--grid`, `.product-grid__item`, `cart-drawer-component` (L956) |
| 1131–1240 | 18 | `[product-grid-view='list'] product-card:has(.mc-card--in-horizon)…`, `.mc-card*` list layout (old MC card) |
| 1242–1368 | 18 | `.mc-loadmore*`, `.mc-plp-promo*` |
| 1383–1495 | 17 | `.mc-search-bc`, `.mc-search-chip(s)`, `.mc-search-guides`, `.mc-search-summary` |
| 1523–1673 | 23 | `.facets-toggle`, `.mc-msort*`, `.mc-cat*`, `.mc-card*`, `.mc-facet-count` |
| 1680–2003 | 47 | `#filters-drawer`, `.mc-editor-note`, `.mc-phero*`, `.mc-phead*`, `.mc-icards*`, `.mc-ship*` (old page templates) |
| 2009–2130 | 19 | `.mc-cta*`, `.mc-faq*`, `.mc-lpills*`, `.mc-ship` |
| 2136–2278 | 20 | `.mc-tabs__panel`, `.mc-curated*`, `.mc-usp-band*`, `.mc-usps*`, `.mc-card`, `.mc-section…:not(:has(*))` |
| 2287–2752 | 73 | `.mc-offers-tab`, `.mc-hero__tile`, `.mc-bundle*`, `.mc-brands*`, `.mc-instagram*`, `.mc-hotspot*`, `.mc-nlpop*` (newsletter popup), `.mc-preheader__links`, `.mc-marquee*`, `.predictive-search-results__card`, `sticky-add-to-cart` (2734–2752, Horizon element), `.mc-footer` |
| 2764–2818 | 9 | `.mc-mega__backdrop/cats/cols`, `.mc-bp__featured`, `.mc-grid` |
| 2888–2895, 2916 | 3 | `.mc-card__compare`, `body:has(sticky-add-to-cart…) .mc-compare-pill` |
| ~2898–3310 | ~45 rules, ≈350 lines | **legacy compare UI** `.mc-compare`, `.mc-compare__*`, `.mc-compare-pill*`, `.mc-compare-notice`, `.is-diff*`, `.is-slider` — classes exist only in the HTML that the dead legacy compare code in mistercucina.js (L979–1338) builds. Dead once that JS is removed. |

**Live (keep, 50 rules):** `.mc-hl__*` (439–518), `.mc-alt*` (524–567), `.mc-services*` (573–656), `#cart-drawer .invoice-request--prompt` (998–1005), `.product-grid[product-grid-view='list']` (1121), `[product-grid-view='list'] :is(.mc-card__…)` (1371–1375, harmless but targets dead `.mc-card__*` names → effectively dead), `.mc-availability__label--short/--long` (1503–1518), `.mc-pdp__instalments` (2757), `.mc-bp__letters a` (2784), `.mc-compare-toggle*` + `.mc-pdp-compare` (2825–2883), `html.mc-compare-open` (2940 — only toggled by legacy JS → effectively dead).

### 1c. `assets/mc-hyper.css`
- Dead: `.mc-pcard-status` and `.mc-pcard-status:empty` (L62–69). Grep `pcard-status` in liquid/json/js → nothing.
- Everything else references Hyper markup. Not dead, but fragile: ~70 rules are keyed to **section-ID suffixes** (`[id$='__promo']`, `[id$='__cucinare_con_stile']`, `[id$='__su_misura']`, `[id$='__confronto']`, `[id$='__contatti']`, `[id$='__instagram']`) — they break if a merchant re-adds/renames a section in the editor.

### 1d. Uncertain (not counted as dead)
mistercucina.css: L605 `.account-button:has(.mc-account-label)`; `product-card:has(.mc-card--in-horizon)` rules at 1228, 1232, 1236, 3648, 3652, 3662, 3666, 3671, 3704, 4153, 4157, 6044 (they are in fact dead: no `<product-card>` element and no `mc-card--in-horizon` anywhere); 4214, 5532, 5537 (`#header-component …`); 5765, 5780 (`#search-modal …`); 6468, 6479 (`.cart-page:has(.cart-summary--extend)`); 6549 (`slideshow-component:has(slideshow-…)`).
mc-components.css: 79, 411–420, 1057–1094 (`.collection-wrapper …:has()`), 1131–1236 (`product-card:has(.mc-card--in-horizon)`), 1371/1375, 1673 (`li:has(> .mc-facet-count)`), 2132, 2271, 2747/2752/2916 (`body:has(sticky-add-to-cart…)`).
All of these contain at least one name with zero references; they are listed separately only because `:has()/:is()` was involved.

---

## 2. Duplicate / overriding rules across files

43 selectors (same selector, same @media context) are defined in more than one of the three files:
- mistercucina.css ↔ mc-components.css: 23 (most are **both dead**: `.mc-marquee__item/__sep`, `.mc-reviews`, `.mc-usp-band__items`, `.mc-usps`, `.mc-curated__cards`, `.mc-bundle__items/__spec`, `.mc-footer__columns/__middle`, `.mc-offers-tab`, `.mc-mega__backdrop`, `.mc-mm__eyebrow`, `.mc-mm__brands a`, `.mc-cat__grid/__card/__name/__pill`). Live pair: `.mc-bp__letters a` (mistercucina 6210 ↔ mc-components 2784), `.mc-pdp__instalments` (3272 ↔ 2757 ↔ mc-hyper 1817).
- mistercucina.css ↔ mc-hyper.css: 13; **mc-hyper.css overrides with `!important`** (mc-hyper.css has 151 `!important`; the other two have 0):

| Selector | mistercucina.css | mc-hyper.css (`!important`) | Overridden props |
|---|---|---|---|
| `.mc-brand-logo__text` | 1261 | 1682 | font-weight |
| `.mc-energy__badge` | 1335 | 1754 | font-size, font-weight |
| `.mc-energy__link` | 1347, 4169 | 1750 | (see rule) |
| `.mc-warranty__tag` | 3368 | 1812 | font-weight |
| `.mc-warranty__title` | 3379 | 1807 | font-size, font-weight |
| `.mc-warranty__option input` | 3426 | 3577 | opacity, position |

  Non-`!important` redefinitions (mc-hyper wins by load order): `.mc-hero` (685 → 153/157), `.mc-warranty__options` (3405 → 3414), `__option` (3410 → 3419), `__option:has(input:checked)` (3422 → 3426), `__radio` (3432 → 3434), `__option input:checked + __radio` (3440 → 3430), `__option-text` (3449 → 3438). → the whole Garanzia+ block is styled twice; consolidate into mc-hyper.css.
- mc-components.css ↔ mc-hyper.css: 6 — `.mc-hl__title` (439 → 1801 !imp), `.mc-hl__value` (464 → 1801, 3390 !imp), `.mc-services__item` (594 → 3402), `.mc-services__check` (612 → 3577 !imp), `.mc-services__price` (651 → 3407), `.mc-pdp-compare` (2876 → 3659).
- Same-file repeats: mistercucina.css 127 selectors, mc-components.css 15, mc-hyper.css 64 (same selector + same @media defined 2–3×, e.g. `:root` 10/1677; `.mc-hero__nav` 265/1147; `.mc-hero__count` 279/1136; `.mc-hero__topic-head/-text` 371/1690, 387/1686; `[id$='__promo'] .promotion-banner__inner .rich-text__heading` 574/1730/2268; `.product-card-style-card .product-card__main-actions` 674/793/1427; `.product-card-style-card .product-card__image-wrapper > a` 650/1395/1636; `.mc-tm*` megamenu block 1161–1355 redefined at 1828–1880; `.mc-cmpd-card` 3770/3872; `[id$='__contatti'] .multicolumn-card(__text)` 2064/2070, 2087/2109). Candidates for merge.

---

## 3. `assets/mistercucina.js` — dead JS and double initialisation

Evidence: `grep -rhoP "data-mc[\w-]*" --include=*.liquid --include=*.json hyper/` lists the only data-mc attributes in markup: `data-mc-addon(s)`, `-brand`, `-brands-*`, `-cmp-count`, `-cmp-group`, `-compare-count/-hint/-open`, `-empty`, `-expires(-prefix/-suffix)`, `-group(-name)`, `-hero(-current/-nav/-next/-prev/-topic)`, `-hide-empty`, `-row`, `-search-focus`, `-warranty`. Everything else the JS queries is absent.

### Dead (target markup does not exist in Hyper)

| Lines | Function / block | Target (grep in liquid/json → nothing) |
|---|---|---|
| 1–14 | header comment describes `mc-*` sections (Horizon era) | — |
| 21–56 | `initCarousel` | `[data-mc-carousel]`, `[data-mc-track]`, `[data-mc-prev/next/progress]` |
| 62–127 | `initTabs` | `[data-mc-tabs]`, `[data-mc-tab]`, `[data-mc-acc]` |
| 129–143 | `initCurated` | `[data-mc-curated]` |
| 149–164 | `initQuotes` | `[data-mc-quotes]` |
| 170–204 | `initCountdown` | `[data-mc-countdown]` |
| 210–224 | `initLook` | `[data-mc-look]`, `.mc-hotspot__dot` |
| 226–244 | `initOffersTab` | `[data-mc-offers-tab]` |
| 261–381 | `initMegamenu` | `[data-mc-mega]`, `[data-mc-mega-open/-panel/-backdrop/-pane]`, `#header-component`, `.mc-mega__row`, `.mc-mega__az-group` (the live menu is `snippets/mc-mega-menu.liquid`, classes `mc-tm*`, no data-mc) |
| 387–443 | `initMobileMenu` | `[data-mc-mobile-menu]`, `[data-mc-mm-*]`, `#header-component .header__icon--menu` |
| 451–454 + 971–973 | `syncHeaderCount` + its `FoxTheme.pubsub` cartUpdate subscription | `.mc-site-header__count` |
| 496–514, 517–538 | `handleAdd` + delegated click for `[data-mc-add-to-cart]` / `[data-mc-add-many]` | not in markup (`.mc-btn__label` neither). `addToCart()` (461–494) is still **live** (used by the add-ons handler). |
| 541–548 | mobile sort pill | `select[data-mc-sort]` |
| 556–602 | PLP "Carica altri" | `[data-mc-load-more]`, `[data-mc-load-more-root]`, `results-list`, `.main-collection-grid` |
| 655–660 (branch) | `removeOrphanAddons` → `cart-items-component.updateQuantity` | Horizon element; falls back to the live `/cart/update.js` path |
| 692 (part) | `document.querySelector('cart-items-component')` | Horizon element (the `/cart` pathname test is live) |
| 696–715 | `shopify:cart:error` handler | event is live (Hyper `storefront-events.js`), but `closest('product-form-component')` (Horizon) is never found → no-op |
| 721–751 | `placeSearchPanel` + capture-phase click on every click + resize listener | `#header-component`, `.mc-searchbar`, `#search-modal`, `.mc-search`, `.search-action` |
| 758–772 | `initBestSellers` | `[data-mc-best]` |
| 825–831 | `initGalleryZoom` | `[data-mc-gallery-zoom]`, `slideshow-slide` |
| 836–851 | `initFooterAccordion` (+ `mcMobileQuery`) | `[data-mc-footer-acc]` |
| 857–911 | `initNewsletterPopup` | `[data-mc-nl-popup]` |
| 917–930 | "Categorie" close on outside click / Escape (2 global listeners) | `details.mc-searchbar__cats` |
| 979–1338 | **legacy product comparison** (`compareList`, `renderCompare`, `ensureCompareDialog`, `openCompare`, change/click listeners, `storage`/`pageshow` listeners, **body-wide `MutationObserver` with `subtree:true`**, `syncCompareUi()` call) | `input[data-mc-compare]` does not exist (only `data-mc-compare-open/-count/-hint` on the new Hyper-based block); fetches `?view=mc-compare` but there is no `templates/product.mc-compare.json` |

Still **live**: `initWarranty` (246–255, `[data-mc-warranty]` in `snippets/mc-garanzia-block.liquid`), `initBrandsPage` (778–818, `snippets/mc-brands-az.liquid`), `addToCart` (461–494), `product-ajax:added` add-ons (613–634; event fired in `assets/theme.js:2879`), `removeOrphanAddons` fetch path + `shopify:cart:lines-update` listener (645–690), `initMcHero` (1346–1387), `[data-mc-search-focus]` (1390–1398), `initMcExpiry` (1402–1434), `initMcComparison` (1438–1472), `initMcPdpCompare` (1477–1516).

Estimated dead JS: ≈1,000 of 1,516 lines.

### Conflicts / double behaviour
- **`[data-mc-compare-open]` is handled twice.** The new button in `snippets/product-information-blocks.liquid:141–150` (`data-mc-compare-open`, `aria-controls="CompareDrawer"`) is opened by Hyper's drawer (theme.js `controls` = `[aria-controls=id]`), **and** the legacy document click listener at L1322–1326 calls `openCompare()`. Today it returns early because the legacy list (`localStorage['mc-compare']`) is normally empty (Hyper uses `hypertheme:compare-products`), but a browser that still holds ≥2 handles from the Horizon period would open a second (broken) legacy dialog. Remove L979–1338.
- Body-wide `MutationObserver` (L1333–1337) runs on every DOM insertion for a dead feature (perf cost).
- Capture-phase document click listener (L741–748) runs on every click for a dead feature.

### Double-initialisation check
- `init()` (L955–963) is guarded by the `initialised` WeakSet → no double listeners on `DOMContentLoaded` + `shopify:section:load`. OK.
- `initMcHero`: guarded by `data-mc-hero-ready`; OK. Risk: if `host.sliderInstance` never appears (Swiper fails), it re-polls every 200 ms forever (L1349–1352) — add a retry cap.
- `initMcExpiry`: clears the previous interval per element; OK.
- `initMcComparison`: no guard, but on `shopify:section:load` it is scoped to the new section (`event.target`) → no duplicates in practice. Low risk.
- `initMcPdpCompare` (L1477–1516): runs **only** on load, **not** on `shopify:section:load` → in the Theme Editor, after the product section re-renders, the "Confronta" box loses its behaviour. It cannot just be added to `shopify:section:load` as-is, because it adds unguarded global listeners (`document` `mc:compare-change`, `window` `storage`, two `pubsub.subscribe`) — re-running it would stack them. Needs a guard / AbortController.
- `initNewsletterPopup` (dead) would add `shopify:section:select/deselect` document listeners per call.

---

## 4. Missing files and unreferenced `mc-` snippets/sections

- Every `'x' | asset_url`, `render`/`include 'x'`, `section(s) 'x'` and every section `type` in `templates/*.json` and `sections/*-group.json` resolves to an existing file. The only "misses" were false positives: `sections 'header-group'/'footer-group'/'overlay-group'` (exist as `.json`) and `render 'card-img-with-product'` inside a `{% comment %}` usage example in `snippets/card-image-with-product.liquid:7`.
- No `url(...)` (non-data) references in the three MC CSS files.
- All `mc-*` snippets/sections are referenced: `mc-availability`, `mc-brand-logo`, `mc-brand-styles` (layout/theme.liquid), `mc-brands-az` (templates/page.marche.json custom_liquid), section `mc-collection-guide` (templates/collection.json), `mc-compare-card`, `mc-description` (templates/product.json), `mc-energy-class`, `mc-garanzia-block`, `mc-hierarchy-map` (via `mc-subcollection-pills`), `mc-icon`, `mc-look-card` (sections/collection-tabs.liquid), `mc-mega-menu` (snippets/mega-menu.liquid), `mc-menu-tree`, `mc-metafield-text`, `mc-mini-product-card` (sections/favorite-products.liquid), `mc-newsletter-consent`, `mc-pdp-alternatives-block`, `mc-pdp-highlights-block`, `mc-pdp-info-block`, `mc-pdp-off`, `mc-pdp-services-block`, `mc-promo-tag`, `mc-spec-table` (templates/product.json), `mc-subcollection-pills`, `mc-warranty-logo`. **No orphan mc- file.**
- Related dead dependency: legacy compare JS fetches `?view=mc-compare` → `templates/product.mc-compare.json` does not exist (dead code, not a live 404 because the code never runs).

---

## 5. Horizon leftovers and hard-coded English UI strings

### "Horizon" mentions (grep `-iP "horizon(?!tal)"`, locales excluded — none there)
- `assets/mistercucina.js:350, 397, 696` (comments in dead code paths).
- `assets/mistercucina.css:2, 5, 284, 456, 1207, 3507, 3647, 3709, 3733, 3735, 4151, 5579, 5784, 6022` (comments) + class `.mc-card--in-horizon` (21 occurrences, all dead).
- `assets/mc-components.css`: `.mc-card--in-horizon` (8 occurrences, L1131–1523, dead).
- `snippets/mc-brand-styles.liquid:2` (doc: "after the Horizon variables") and **L66–77: Horizon-only CSS variables** `--normal-page-width`, `--font-body--family`, `--font-subheading--family`, `--font-heading--family`, `--font-accent--family`, `--font-body--weight`, `--font-subheading--weight`, `--font-heading--weight`, `--font-accent--weight` — `grep -rl "var(--<name>"` in assets/snippets/sections/layout → nothing. Hyper uses `--font-body-family` / `--font-heading-family` (single hyphen), which `mc-hyper.css:11–12` sets. These 9 declarations are dead.

### Hard-coded English shown to shoppers (Liquid markup, outside `{% schema %}`, comments, `t` filters)
| File:line | String | Note |
|---|---|---|
| `sections/main-login.liquid:65` | `If you have an account with us, please log in.` | visible paragraph on /account/login — should be Italian / a translation key |
| `sections/breadcrumbs.liquid:14` | `title="Home"` | tooltip (visible text uses `general.breadcrumbs.home` \| t) |
| `sections/breadcrumbs.liquid:12` | `aria-label="breadcrumbs"` | screen-reader |
| `snippets/desktop-menu.liquid:1` | `aria-label="Primary"` | screen-reader |
| `sections/image-comparison.liquid:133` | `aria-label="image-comparison"` | screen-reader |
| `sections/main-password.liquid:25` | `title="Create your own online store with Shopify"` | password page only |
| `snippets/card-article-placeholder.liquid:11, 30` | `Tag`, `Author` | placeholder card (onboarding/editor only) |

None of "Cart", "Checkout", "Continue shopping", "Remove", "Subtotal", "You may also like", "Add to cart", "Sold out", "View all" is hard-coded in Liquid markup (searched text nodes, `aria-label/title/placeholder/alt/value` attributes and `default:/append:/prepend:/assign` literals). Shopper-visible strings in mistercucina.js are Italian.
Related non-English-but-hard-coded content worth knowing: `snippets/mc-mega-menu.liquid` is a **generated static menu** (header says "GENERATED by scripts/build-mc-megamenu.py from docs/shopify/mistercucina-collezioni-gerarchia.csv") with Italian labels and `/collections/b2c-*` URLs baked in — it does not read Shopify navigation, so admin menu edits are not reflected.

---

## Suggested removal order (lowest risk first)
1. `mistercucina.js` L979–1338 (legacy compare) + the matching `.mc-compare*`, `.mc-compare-pill*`, `.mc-compare-notice`, `.is-diff*`, `.is-slider`, `html.mc-compare-open` in mc-components.css (~2898–3310, 2940).
2. Other dead JS blocks in the table of §3 and their `initialisers` entries (L936–952).
3. mc-components.css dead runs (§1b) — keep `.mc-hl*`, `.mc-alt*`, `.mc-services*`, invoice prompt, availability labels, `.mc-compare-toggle*`, `.mc-pdp-compare`, `.mc-pdp__instalments`, `.mc-bp__letters a`.
4. mistercucina.css: move the ~103 live rules (brand-logo, availability, energy, warranty, pay-mark, plp-pills, scroll-row, mc-hero, mc-bp) into mc-hyper.css, merge the duplicated Garanzia+/energy rules (§2) and drop the file from `layout/theme.liquid:63`.
5. `mc-hyper.css` L62–69 `.mc-pcard-status`; `mc-brand-styles.liquid` L66–77 Horizon variables.
6. Verify visually on the preview theme (home, PLP, PDP, cart, /pages/marche) before/after, since `:has()` and section-ID rules can hide dependencies static analysis cannot see.
