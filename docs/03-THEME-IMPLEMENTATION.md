# 03 · Implementazione: fase di completamento (2026-12-21)

- **Branch:** `mc-completamento-tema`.
- **Tema di prova:** anteprima `201294348670`.
- **Tema MAIN:** non toccato.

Questo documento elenca cosa è stato analizzato, cosa è cambiato e con quale esito. Le fasi precedenti sono in `docs/THEME_IMPLEMENTATION_STATUS.md`.

## 1. Baseline

| Controllo | Esito |
|---|---|
| Stato Git | pulito, `template-shopify-mistercucina` = origin, nessuna modifica non committata |
| AGENTS.md | assente; istruzioni in `CLAUDE.md` |
| Deploy | ogni push su `template-shopify-mistercucina` aggiorna il MAIN (vedi 01 §1) → lavoro su branch isolato |
| JSON dello store più recenti del repo | 41 JSON confrontati tra repo, anteprima e MAIN: il MAIN coincide col repo. All'anteprima mancava solo `show_mobile` del widget Feedaty (riallineato). Nessuna modifica editoriale da preservare |
| Traduzioni | `it.json` completo: 423 chiavi su 423. Lingua primaria dello store: `it` |
| theme-check | 2 errori `CdnPreconnect` nei layout nativi di Hyper (preesistenti); nessun errore introdotto |

## 2. Interventi, per area

| Area | Problema | Intervento | File | Stato |
|---|---|---|---|---|
| Mega menu | 50 link su 104 verso collezioni oggi vuote | Controllo live `products_count` nel generatore, snippet rigenerato | `scripts/build-mc-megamenu.py`, `snippets/mc-mega-menu.liquid` | FIXED AND VERIFIED |
| Menu principale, drawer, topbar, footer, pillole, ricerche popolari | Voce "Accessori" (0 prodotti), link "Blog" (0 articoli), pillola "Accessori" | Nuovo `snippets/mc-link-empty.liquid`: decide dall'URL, per qualunque tipo di link | `desktop-menu`, `menu-drawer*`, `topbar`, `footer`, `mc-subcollection-pills`, `buttons-with-icon` | FIXED AND VERIFIED |
| Carrello pagina + drawer | Servizi sopra il prodotto, formato "€493,80 EUR", "(3)" arancione, etichetta spezzata, sezione "visti di recente" | Ordine di visualizzazione prodotto → servizi (`mc-cart-order`, indici di riga invariati); marca, codice, disponibilità (`mc-cart-line-meta`); formato "493,80 €"; titolo neutro; sezione tolta | `main-cart`, `cart-drawer`, `templates/cart.json`, `mc-hyper.css` | FIXED AND VERIFIED (aggiunta al carrello, quantità e rimozione provate) |
| /collections | Demo Hyper di un negozio d'arredamento ("About Garage", badge "Save 40%" inventato) | Reparti, banda categorie, ricerche popolari | `templates/list-collections.json` | FIXED AND VERIFIED |
| Template demo | 15 template alternativi non assegnati a nessuna risorsa, con contenuti inglesi | Rimossi dal repo e dall'anteprima (3.879 prodotti, 106 collezioni e 2 pagine controllati) | `templates/*` | FIXED AND VERIFIED |
| Blocchi demo | `product.json`: 11 blocchi inglesi fuori da `block_order`; blog / articolo: barra "Welcome to our store" | Rimossi | `product.json`, `blog.json`, `article.json` | FIXED AND VERIFIED |
| PDP mobile | Tab invece di accordion (Figma M03) | Impostazione `mc_mobile_accordion` in `tabs-content` | `sections/tabs-content.liquid` | FIXED AND VERIFIED |
| Ricerca | Titolo generico centrato, doppio campo di ricerca, niente breadcrumb | 'Risultati per "…"' a sinistra, conteggio, breadcrumb "Home › Cerca" | `main-search`, `breadcrumbs`, `search.json`, `locales/*` | FIXED AND VERIFIED |
| Card prodotto | "IVA inclusa" a capo in modo diverso tra card nelle griglie strette | Prezzo con container query; su mobile "IVA inclusa" sempre a capo | `mc-hyper.css` | FIXED AND VERIFIED |
| Codice legacy | `mistercucina.js` con circa 1.100 righe morte (vecchio confronto con MutationObserver su tutto il body, mega menu, carousel…), CSS Horizon | JS ridotto a ~420 righe; potate 873 + 383 + 2 regole CSS morte; variabili Horizon tolte | `mistercucina.js`, `mistercucina.css`, `mc-components.css`, `mc-hyper.css`, `mc-brand-styles` | FIXED AND VERIFIED (confronto pixel identico su 19 schermate su 20; l'unica differenza è un dato del catalogo cambiato) |
| JS nel Theme Editor | "Confronta" della PDP perdeva gli eventi dopo il ricaricamento della sezione; retry illimitato dell'hero | `AbortController` + reinizializzazione su `shopify:section:load`; massimo 50 tentativi | `mistercucina.js` | FIXED AND VERIFIED (sintassi; flusso del confronto provato) |
| Stringhe inglesi | Introduzione del login classico, `aria-label` di breadcrumb e menu | Nuove chiavi in tutte le lingue | `main-login`, `breadcrumbs`, `desktop-menu`, `locales/*` | FIXED AND VERIFIED |

## 3. Codice legacy

**Individuato** (report completo in `docs/completamento/legacy-report.md`):
- `mistercucina.css`: 900 regole morte su 1.003;
- `mc-components.css`: 385 morte su 500;
- `mistercucina.js`: circa 1.000 righe morte;
- 43 selettori definiti in più file;
- doppio gestore del bottone "Apri il confronto".

**Rimosso:**
- tutto il JS morto;
- le regole CSS il cui *ogni* selettore contiene un nome senza riferimenti in Liquid, JSON e JS (controllato di nuovo sull'albero attuale).

Le 41 regole "incerte" con `:has()` / `:is()` sono rimaste.

**Non rimosso, con motivo:**
- i duplicati con `!important` in `mc-hyper.css`: unirli va fatto regola per regola, con il confronto pixel;
- gli snippet icona nativi di Hyper non usati (`icon-heart`, `icon-share`…): fanno parte del tema base.

## 4. Verifiche eseguite

| Verifica | Risultato |
|---|---|
| theme-check | Nessun errore nuovo. Restano 2 `CdnPreconnect` nativi. Avvisi di complessità su `product-information-blocks` (123), `main-cart` (126) e sullo snippet generato `mc-mega-menu` |
| Validità JSON (template, gruppi, config, locales) | OK |
| Validatore schema / template (`val.py`) | 0 errori |
| Sintassi JS (`node --check` su tutti gli asset) | OK |
| Test del repo (`node --test shopify/invoice-request/tests/*.test.*`) | 18 su 18 superati |
| Controllo runtime A: 17 pagine × 6 larghezze | 102 caricamenti, nessun errore. Unico 404: la pagina inesistente voluta |
| Controllo runtime B: 9 pagine × 18 larghezze (320–2560) | 162 caricamenti, nessun problema (vedi 04) |
| Link interni (menu, footer, mega menu) | Nessun link verso pagine inesistenti, collezioni vuote o blog vuoti |
| Interazioni | menu tastiera; drawer mobile (apertura, sottomenu, Esc, overlay, blocco scroll); filtri mobile (apertura, filtro → URL, Esc); ricerca predittiva; confronto; carrello (aggiunta con servizi e garanzia, ordine, rimozione) |
| Regressione visiva | Confronto pixel prima/dopo la potatura legacy: 10 pagine × 390 e 1440 px |

## 5. Problemi ancora presenti

- Contenuti e dati del cliente: vedi `06-REMAINING-DEPENDENCIES.md` (pagine, policy, recensioni, documenti, Omnibus, sconti, telefono).
- Account cliente e checkout: superfici Shopify fuori dal tema.
- In orizzontale su telefono (844×390) l'header sticky occupa circa metà dell'altezza: comportamento nativo di Hyper, il menu resta scorrevole. Possibile affinamento futuro.
- Dopo un filtro AJAX, il tasto Indietro del browser torna alla pagina precedente e non alla collezione non filtrata: comportamento nativo di Hyper (`replaceState`).
