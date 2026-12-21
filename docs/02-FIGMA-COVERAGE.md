# 02 · Copertura Figma

File `jvPNNsPKD8nbvPFUqfd2WH`, pagina `MISTERCUCINA` (`1:2`). I riferimenti dati sono ancora validi al 2026-12-21: home `1:1443`, collezione `41:1026`, PDP `43:1421`, mobile M01 `115:2836`.

I frame sono stati elencati con `use_figma` (figli di primo livello della pagina 1:2), escludendo quelli "BACKUP …".

**Legenda stati:** PASS · FIXED AND VERIFIED (corretto e verificato in questa fase) · APPROVED DIFFERENCE · BLOCKED (manca un dato o una superficie non modificabile) · NOT APPLICABLE.

**Evidenze:**
- export Figma in `docs/completamento/evidenze/figma/`;
- screenshot del tema in `docs/completamento/evidenze/shopify/`;
- confronti completi delle fasi precedenti in `docs/audit/screenshots/` (vedi `docs/FINAL_VISUAL_AUDIT.md`).

## Matrice

| Frame Figma | URL Shopify | Componente | Differenza trovata | Pri. | File | Stato | Evidenza |
|---|---|---|---|---|---|---|---|
| 01 Home `1:1443` | `/` | Hero, banda categorie, coupon CUCINA30, protagonisti, cucinare con stile, vantaggi, preferiti, reparti, su misura, dicono di noi, forni, confronto, ricerche, brand, servizi, newsletter, Instagram | Nessuna nuova; "Gratuito" sul ritiro usato tolto nella fase precedente (il servizio costa 20 €) | — | `templates/index.json`, `mc-hyper.css` | PASS | `evidenze/shopify/home-1440.jpg`, `home-390.jpg` |
| Header (istanza `Header / Barra annunci`) | tutte | Marquee, topbar con Feedaty, logo, ricerca 700 px, Contattaci, account, carrello 48 px | Voce "Accessori" verso una collezione con 0 prodotti | Alta | `desktop-menu.liquid`, `menu-drawer*.liquid` | FIXED AND VERIFIED | `menuchk.js`: la voce è nascosta |
| 06 Menu "Tutte le categorie" `151:5211` | mega menu | Albero B2C | 50 link su 104 portavano a collezioni vuote | Alta | `scripts/build-mc-megamenu.py`, `mc-mega-menu.liquid` | FIXED AND VERIFIED | controllo link: 53 link unici, nessuno verso una collezione vuota |
| 06b Menu Marche `305:22816` | `/pages/marche` | A–Z dei marchi | — | — | `page.marche.json` | PASS | controllo runtime |
| M06 / M06b / M08 menu mobile | drawer | Navigazione multilivello | Stesso filtro sulle collezioni vuote | Alta | `menu-drawer*.liquid` | FIXED AND VERIFIED | `kbmenu.js`: il drawer si apre |
| Navigazione da tastiera | header | Invio / Spazio / Esc / Tab, `aria-expanded` | (fase precedente) | — | `assets/header.js` | PASS | `kbmenu.js` |
| 02 PLP Cottura `41:1026`, 02b lista `219:15226`, 07 L1 `151:5431` | `/collections/b2c-cottura`, `/collections/b2c-forni` | Hero, pillole, toolbar, filtri, card, paginazione | Pillole verso sottocollezioni vuote | Media | `mc-subcollection-pills.liquid` | FIXED AND VERIFIED | `sweep-b` |
| Card prodotto `213:12401` | griglie | Card | In griglie strette "IVA inclusa" andava a capo in modo diverso da card a card | Media | `mc-hyper.css` (container query) | FIXED AND VERIFIED | misura: 8 card su 8 "inline" a 1440 e 1920 |
| 03 PDP `43:1421` | `/products/…` | Galleria, prezzo, servizi, Garanzia+, confronto, tab | (fasi precedenti) | — | vari | PASS | `evidenze/shopify/pdp-1440.jpg`, `pdp-390.jpg` |
| M03 PDP mobile `116:3398` | `/products/…` a 390 px | Schede informative ad accordion | Su mobile c'erano le tab | Media | `sections/tabs-content.liquid` (`mc_mobile_accordion`) | FIXED AND VERIFIED | `acc.js`: accordion a 390, tab a 1024 |
| M03 "Completa la cucina", "Recensioni dei clienti" | PDP | Bundle, recensioni | Bundle escluso dal cliente; recensioni senza dati (nessuna app) | — | — | APPROVED DIFFERENCE / BLOCKED | `06-REMAINING-DEPENDENCIES.md` |
| Confronta (home `762:26842`, usato come riferimento per il popup) | popup su PDP e PLP | Drawer di confronto | (fase precedente) | — | `product-compare.liquid`, `mc-compare-card.liquid` | PASS | `cmpflow2.js` |
| 04 Carrello drawer `43:1932` | drawer | Righe, servizi, totale, fattura | "(3)" su sfondo arancione; formato prezzi "€…"; servizi sopra il prodotto; etichetta "Abbinato a" spezzata | Alta | `cart-drawer.liquid`, `mc-cart-order.liquid`, `mc-cart-line-meta.liquid`, `mc-hyper.css` | FIXED AND VERIFIED | `evidenze/shopify/cart-drawer-1440.jpg` |
| 08 Carrello pagina `153:5685` | `/cart` | Righe con marca / codice / disponibilità, riepilogo | Come il drawer, più "visti di recente" non previsto e formato "€493,80 EUR" | Alta | `main-cart.liquid`, `templates/cart.json` | FIXED AND VERIFIED | `evidenze/shopify/cart-page-1440.jpg`, `cart-page-390.jpg` |
| 08 Riepilogo "Spedizione in base alla categoria", "Sconti" | `/cart` | Totali | Shopify calcola spedizioni e sconti al checkout; il tema mostra "Totale stimato" | — | — | APPROVED DIFFERENCE (limite di piattaforma) | `SHOPIFY_PLATFORM_LIMITATIONS.md` |
| 09 Ricerca `153:6093` | `/search?q=…` | Intestazione risultati | Titolo centrato e generico, secondo campo di ricerca, nessun breadcrumb | Media | `main-search.liquid`, `breadcrumbs.liquid`, `templates/search.json` | FIXED AND VERIFIED | `evidenze/shopify/search-1440.jpg` |
| M11 Ricerca mobile `165:8034` | `/search` a 390 px | idem | idem | Media | idem | FIXED AND VERIFIED | `sweep-b` |
| 10 Account accedi `155:6346`, M12 | `/account/login` | Login | Lo store usa i **nuovi account cliente** (shop.app): la pagina non è un template del tema | — | — | BLOCKED (superficie non modificabile dal tema) | `06` |
| 11 I miei ordini `155:6676`, M13 | `/account` | Ordini | Come sopra | — | — | BLOCKED | `06` |
| 12 Spedizioni `155:7027`, M14 | `/pages/spedizioni` | Pagina | Template `page.spedizioni` pronto; la pagina non esiste nello store | — | `templates/page.spedizioni.json` | BLOCKED (contenuto) | `06` |
| 05 Chi siamo `47:1780`, M05 | `/pages/chi-siamo` | Pagina | Template `page.chi-siamo` pronto; la pagina non esiste | — | `templates/page.chi-siamo.json` | BLOCKED (contenuto) | `06` |
| Footer desktop | tutte | Contatti, menu, pagamenti, social, copyright | Link "Blog" verso un blog senza articoli | Media | `sections/footer.liquid` | FIXED AND VERIFIED | il link è nascosto finché il blog è vuoto |
| M01 Footer mobile `115:3346` | tutte a 390 px | Contatti compatti, pillole pagamento, riga social | (fase precedente) | — | `sections/footer.liquid` | PASS | `footm.js` |
| "Offerte per te" (linguetta) | tutte | Spotlight | — | — | `overlay-group.json` | PASS | — |
| Dialog newsletter `1:2829` | popup | Popup nativo Hyper | — | — | `overlay-group.json` (`popup`) | PASS | — |
| Elenco collezioni (nessun frame) | `/collections` | — | Mostrava il demo di Hyper per arredamento ("About Garage", "Save 40%" inventato) | Alta | `templates/list-collections.json` | FIXED AND VERIFIED | `evidenze/shopify/collections-1440.jpg` |
| 404, ricerca vuota, collezione vuota (nessun frame) | — | Stati vuoti | Testi italiani, link "Continua gli acquisti" | — | nativi | PASS | `sweep-a` |
| Blog / articolo (nessun frame) | `/blogs/news` | — | Barra demo inglese "Welcome to our store" | Media | `templates/blog.json`, `templates/article.json` | FIXED AND VERIFIED | `sweep-b` |

## Differenze approvate mantenute

- Barra di ricerca desktop da 700 px centrata; la versione da 481 px del Figma resta come impostazione.
- Voci di primo livello senza freccia; restano raggiungibili e accessibili da tastiera.
- Niente box consegna/resi, Scalapay, PagoLight né "Completa la cucina" nella PDP.
- Pagamenti: solo i bottoni dinamici nativi di Shopify e Klarna.
- Prezzi "da X €", recensioni, sconti, Omnibus, badge "Più venduto": si mostrano solo con dati reali. Oggi non ci sono: vedi 06.
