# MisterCucina theme audit — header, footer, global components

Date: 2026-12-21. Scope: the Hyper 1.5.0 theme in `hyper/` (synced to the store theme `tema-mc-installabile`),
compared with the Figma page MISTERCUCINA (`1:2`, home `1:1443`, mobile home M01 `115:2836`).
Figma is the visual reference; Shopify (catalogue, menus, pages, policies, markets, discounts) is the data source.

## 1. Architecture

| Layer | Where | Notes |
|---|---|---|
| Theme | `hyper/` (Hyper 1.5.0 by FoxEcom, Online Store 2.0) | JSON templates + section groups (`header-group`, `footer-group`, `overlay-group`) |
| Deploy | push to `template-shopify-mistercucina` → GitHub Action `sync-hyper-installable` → branch `tema-mc-installabile` → store theme (MAIN) | Editor changes to JSON files are preserved by `scripts/sync-hyper-installable.sh` |
| Preview for development | unpublished theme **"MC · Anteprima sviluppo (Claude)"** (`201294348670`) | Changes are tested there first (`?preview_theme_id=201294348670`); the MAIN theme is only changed through Git |
| MC styling | `assets/mc-hyper.css` (MisterCucina layer on top of `theme.css`), `snippets/mc-brand-styles.liquid` (Albert Sans + `--mc-*` tokens) | Legacy Horizon files `mistercucina.css` / `mc-components.css` are still loaded; new classes avoid their names |
| MC JS | `assets/mistercucina.js` | Add-on lines, hero slider, mobile search icon |
| Theme settings | `config/settings_schema.json` group **MisterCucina** | Contacts, search text, copyright, availability labels, mega menu, Garanzia+ |

Design tokens used everywhere (from the Figma variables, defined once in `mc-brand-styles.liquid`):
navy `#1b2140`, orange `#ca442e`, text-2 `#5f6275`, surface `#f3f3f5`, border `#e4e4e8`, soft `#f8e4e0`,
font Albert Sans 400/500/600/700, page width 1650 px at 1920 (side padding 135 px), radius 8/10/12 and pills 999 px.
No second design system was added: new rules use the `--mc-*` variables and Hyper's colour schemes.

## 2. Component classification

Legend: **N** native Hyper · **C** custom MC · **P** partly implemented · **M** missing · **D** present but no data ·
**A** depends on an external app · **B** differs from Figma by an approved business choice.

| Component | Class | Status after this phase |
|---|---|---|
| Promo marquee (scrolling-promotion) | N | Messages are still the Figma demo texts ("Promo Bosch -50%", "Black Week…", "Estensione garanzia 1 anno gratuita"): **to confirm with the client** (see §5) |
| Topbar links (menu `mc-topbar`) | N | Assistenza, I nostri brand, Contattaci. "Spedizioni" needs a real page (missing) |
| Topbar socials | N | Facebook, Instagram configured; X and TikTok enabled but hidden until a URL is set |
| Feedaty widget | C + A | Topbar block "MC · Widget HTML" + `@app` block slot; empty (no official code / no app in the theme) |
| Header search (predictive) | N + C | Native predictive search; MC settings for text and width |
| Category picker in the search | N | Desktop only; hidden on mobile as in M01 |
| Cart button | N | Native style "solid": white 48 px circle, navy icon, orange count |
| Nav carets | N | Hidden on first-level items (visual only) |
| Mega menus | C | `snippets/mc-mega-menu.liquid` generated from the B2C tree CSV (earlier phase) |
| "Offerte per te" side tab | N (`spotlight-picks`) | Restored with real content (CUCINA30, Garanzia+, services) |
| Footer contacts strip | N (`multicolumn-icon`) + C | Dynamic contents from theme settings; Chiamaci hidden while the phone is empty |
| Footer menus | N | Menus `mc-footer-*` completed with real links only |
| Localization "Italia (EUR €)" | N + C | One market → plain text label (no fake selector) |
| Footer socials | N | 5 platforms supported (FB, X, IG, TikTok, Pinterest); shown only when configured |
| Copyright | C | "© <year> MisterCucina · Lo specialista degli elettrodomestici", year automatic |
| Footer mobile (navy, newsletter box, accordions) | N + C | Implemented as in M01 |
| Reviews / stars | D + A | No reviews app; stars render only from `reviews.rating` |
| Delivery/returns box on PDP, Scalapay/PagoLight, "Completa la cucina" | B | Excluded by the client brief |

## 3. Differences from the Figma (header, footer, global) and decision

| # | Figma | Before | Decision |
|---|---|---|---|
| 1 | Topbar "Assistenza · Spedizioni · Contattaci" | "Assistenza · I nostri brand · Contattaci" | Kept "I nostri brand" (real page). "Spedizioni" waits for a real shipping page |
| 2 | Feedaty stars "4,8/5 · 1.250 recensioni" | Static text with the same numbers | Removed earlier; replaced by an HTML/app widget slot. No score is simulated |
| 3 | Socials FB, X, IG, TikTok | FB, IG | X and TikTok switched on; they appear when their URL is set in Theme settings > Social media |
| 4 | Search 481 px after the logo, "Cerca forni, frigoriferi, cappe…" | 700 px centred (approved), "Cosa stai cercando?" | Width kept (approved choice) but now a setting with a "Compatta come il Figma" option; text set to the Figma copy |
| 5 | White cart circle with navy icon | Navy circle | Fixed with the native "solid" cart style |
| 6 | No carets on nav items | Carets | Hidden (CSS only) |
| 7 | Orange "Offerte per te" side tab with count and close | Missing | Native `spotlight-picks` restored; real offers only |
| 8 | Contacts: Servizio clienti, Chiamaci, Scrivici, Sede | No Chiamaci; email `info@mistercucina.com` | Chiamaci added (hidden until a phone is set). Email now the store email `clienti@mistercucina.it` unless set in settings — the old address was not verified |
| 9 | Footer menus with Chi siamo, FAQ, Novità, Più venduti, Diritto di recesso, Spedizioni, Garanzia, I NOSTRI BRAND (orange) | Shorter menus | Added Novità, Più venduti, Garanzia+ 3 anni, "I nostri brand" in orange. Chi siamo, FAQ, Diritto di recesso, Spedizioni, Accessibilità, Termini **not added: no page/policy exists** |
| 10 | "Italia (EUR €)" selector | Nothing (one market) | Plain text label from the real market |
| 11 | 5 social circles | FB, IG | All 5 supported, only configured ones shown |
| 12 | "© 2026 MisterCucina · Lo specialista degli elettrodomestici" | "© 2026 mistercucina. Powered by Shopify" | Fixed, year automatic, text in settings |
| 13 | Mobile: logo centred, menu + search icon left, search pill without picker | Logo left, contact icon, truncated picker "Ca" | Fixed |
| 14 | Mobile footer navy with orange newsletter box, compact contacts | Light footer, contacts as cards | Fixed |
| 15 | Home newsletter consent links Termini d'uso + Privacy | `/policies/terms-of-service` returned 404 | Link to the missing terms removed; privacy link kept |

## 4. Data found in the store (2026-12-21)

- Pages: `contact`, `marche` only. Blog `news` exists with **0 articles** (linked from the footer, as in the Figma).
- Policies: privacy only (no terms, refund/withdrawal, shipping).
- Markets: one (Italy, EUR).
- Store email: `clienti@mistercucina.it`. No phone configured anywhere.
- Discount `CUCINA30`: 30 % on all products, 21/12/2026–14/01/2027, once per customer.
- Service products: Consegna al piano 10 €, Installazione 15 €, Ritiro usato 20 €, Garanzia+ 3 anni 25 €.
- No Feedaty app embed in the theme; the app list can't be read with the current API token.

## 5. Content still to confirm with the client (not changed, flagged)

- Promo marquee messages (demo texts from the Figma, no matching discounts in the store).
- Newsletter heading "Promo e offerte, fino al -10%" on the homepage: no newsletter discount exists.
- Hours "Lun–Ven 9:00–18:00" and the address shown in the contacts strip.
- Hero / category texts with prices "da 299 €", "da 1.499 €" (home), outside this phase.

## 6. Homepage testimonials are example content (flagged 2026-12-21)

The quotes in "I preferiti dai clienti" (Giulia R. / Teramo, Marco D. / Pescara) and "Dicono di noi" (Laura M.,
Paolo S., Anna B., Luca F., all "Acquisto verificato") come from the Figma copy, **not from real customers**. They are
Theme Editor blocks, so the merchant must replace them with real reviews (ideally from Feedaty or a reviews app) or
remove them before go-live. "Acquisto verificato" must not be shown for unverified quotes.
Product links in "Dicono di noi": only products that exist and are published are linked (Elica Cruise IX/A/60,
Bosch KBN96VSE0); the Electrolux FR53X is not in the catalogue and the Candy dishwasher is a draft, so those two cards
have no product row.
