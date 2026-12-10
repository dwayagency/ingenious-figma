# MisterCucina: rapporto dei test

Data: 2026-12-10. Ambiente: store di sviluppo protetto da password `mistercucina-azh6x0ib.myshopify.com`, tema
sincronizzato da `template-shopify-mistercucina`.

**Strumento**
- Playwright con **Chromium** (headless).
- Desktop: 1440 / 1920 px. Mobile: **emulazione** iPhone 13 (390 px, user agent iOS, touch).

**Browser non provati**
- Safari, Firefox, Edge e i dispositivi reali iOS e Android: non disponibili nell'ambiente.
- Stato: **NON ESEGUITO**. Vanno fatti prima del go-live ([GO_LIVE_CHECKLIST.md](GO_LIVE_CHECKLIST.md)).

**Rate limit dello store**
- Cloudflare ha risposto più volte 429 / "verifica della connessione" allo store di sviluppo.
- I test funzionali sono stati eseguiti a gruppi, con pause, e senza caricare immagini, font e analytics.
- Un test interrotto dal limite è indicato come tale, non come superato.

**Nessun dato dello store è stato modificato.** I test usano solo il carrello della sessione, svuotato alla fine.
L'Admin API è stata usata solo in lettura.

## 1. Controlli tecnici

| Controllo | Strumento | Risultato |
|---|---|---|
| Theme Check | `@shopify/theme-check-node` (tutte le regole) | **0 errori**. Avvisi preesistenti di Horizon: ValidSelectDefault ×8 (`hero`, `marquee`, `collection-list`, `_blog-post-title`, `_product-details`), LiquidComplexity ×1 (`product-media-gallery-content`), ExcessiveSettingsCount ×1 (`header`: 42 impostazioni), UnclosedHTMLElement ×6, UnusedDocParam ×43 |
| JSON dei template e dei gruppi | parser JSON + controllo dei riferimenti a sezioni e blocchi | Valido. 11 segnalazioni "block not allowed" sui blocchi privati `_*` di Horizon: falsi positivi del validatore, identici al commit dell'audit |
| Sintassi JS | `node --check assets/mistercucina.js` | Superato |
| Test unitari fattura | `node --test shopify/invoice-request/tests/*.test.*` | **18/18 superati** |
| Errori JS in pagina | Playwright `pageerror` su 11 pagine | 0 |
| Stringhe inglesi | ricerca di testi Horizon in inglese su 11 pagine | 0 |
| Overflow orizzontale | 11 pagine × 10 larghezze (320–1920) | 0 px ovunque |
| Accessibilità | axe-core 4 (WCAG 2.1 A/AA) su 11 pagine | Vedi § 2 |
| SEO | lang, title, canonical, H1, JSON-LD, og:image | Vedi § 3 |
| Link rotti | link interni di header e footer | 7 link a pagine non create (A3) |
| Lighthouse | — | **NON ESEGUITO** (password + rate limit). Vedi [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) |

Pagine controllate:
- home;
- PLP `b2c-forni`;
- L1 `b2c-cottura`;
- PDP `aeg-bss572260m-…`;
- ricerca "lavatrice";
- carrello;
- contatti;
- Chi siamo (`?view=chi-siamo`);
- Spedizioni (`?view=spedizioni`);
- Marche;
- 404.

## 2. Accessibilità (axe-core)

| Pagina | Violazioni | Origine |
|---|---|---|
| Home, PLP, L1, carrello, contatti, Chi siamo, Spedizioni, Marche | 0 | — |
| PDP | `aria-prohibited-attr` ×5 | `.product-recommendations__skeleton-item` di Horizon (core) |
| Ricerca | `scrollable-region-focusable` ×3 | galleria delle card prodotto di Horizon (core) |
| 404 | `scrollable-region-focusable` ×2 | `slideshow-component` di Horizon (core) |

Corrette durante il completamento:
- link immagine senza nome (bundle);
- contrasto dell'occhiello e area cliccabile delle lettere A–Z (Marche);
- doppio H1 in home;
- H1 mancante nella ricerca.

Le violazioni residue sono in componenti core di Horizon e restano invariate, per non divergere dagli aggiornamenti
del tema.

## 3. SEO

| Controllo | Risultato |
|---|---|
| `lang` | "it" su tutte le pagine |
| Canonical | presente su tutte le pagine |
| H1 | uno per pagina (home: nome del negozio, nascosto, stampato da Horizon; ricerca: "Risultati per "…"") |
| JSON-LD | Organization ovunque; BreadcrumbList + Product in PDP; FAQPage in Spedizioni |
| Meta description | solo in PDP (titoli SEO dal middleware). Home e collezioni: da compilare nell'admin |
| og:image | solo in PDP. Immagine social del negozio da impostare nell'admin |
| Titoli | "Contact – mistercucina" sulla pagina contatti e sulle sue anteprime (A12) |
| 404 | stato HTTP 404 |
| Immagini senza alt | 0 |

## 4. Test funzionali

In corso: i test funzionali sullo store vengono eseguiti a gruppi per il rate limit di Cloudflare. Questa sezione viene completata con i risultati.
