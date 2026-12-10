# MisterCucina: checklist di completamento del tema

Fonte: [audit del 2026-12-09](shopify/mistercucina-figma-audit.md). Tema: `horizon/` (Horizon 4.5). Ogni push sul branch
`template-shopify-mistercucina` viene sincronizzato su `tema-mc-installabile`, il tema dello store protetto da
password. Questo flusso è stato confermato dall'utente il 2026-12-10.

Stati ammessi: DA IMPLEMENTARE · IN LAVORAZIONE · IMPLEMENTATO · IN ATTESA DI CONFIGURAZIONE · IN ATTESA DI DECISIONE ·
BLOCCATO · TEST FALLITO · TEST SUPERATO · COMPLETATO E VALIDATO · NON APPLICABILE.

«Test superato» significa verificato con Playwright (Chromium, emulazione desktop 1920 e iPhone 13 390) sullo store
reale, salvo diversa indicazione.

## Correzioni già fatte durante l'audit (da preservare)

| ID | Cosa | Stato |
|---|---|---|
| P1 | Overflow di 11 px nella barra delle schede della PDP mobile | TEST SUPERATO |
| P2 | Descrizione duplicata nella PDP | TEST SUPERATO |
| P3 | Prezzi vuoti nelle sezioni home con prodotto non scelto | DA RIVEDERE: va sostituito il prezzo demo con un comportamento sicuro (H14) |

## Priorità alta

| ID | Attività | Board | File principali | Criteri di accettazione | Stato |
|---|---|---|---|---|---|
| H01 | Barra di ricerca a pillola nell'header mobile | M01, M02, M03, M11 | `blocks/_header-*`, `snippets/search.liquid`, `assets/mc-mobile.css` | Pillola sotto il logo su tutte le pagine sotto i 990 px; apre la ricerca predittiva; nessun overflow; desktop invariato | DA IMPLEMENTARE |
| H02 | Footer mobile: accordion, newsletter arancione, contatti, pagamenti a pillole | M01 | `sections/mc-footer.liquid`, `mc-footer-contacts`, `mc-newsletter` | Azienda / Categorie / Assistenza chiusi con +; form newsletter funzionante; desktop invariato | DA IMPLEMENTARE |
| H03.1 | Breadcrumb PDP + BreadcrumbList | 03, M03 | `blocks/mc-pdp-breadcrumb.liquid` | Gerarchia da `catalog.*` / collezione; un solo JSON-LD | DA IMPLEMENTARE |
| H03.2 | "In evidenza" (4 riquadri) + documenti | 03, M03 | `blocks/mc-pdp-highlights.liquid` | Solo metafield reali; documenti mostrati solo se presenti | DA IMPLEMENTARE |
| H03.3 | "Altre misure e colori" + rimozione del selettore varianti | 03, M03 | `blocks/mc-pdp-alternatives.liquid`, `templates/product.json` | Link a prodotti distinti pubblicati; nascosto se vuoto; aggiunta al carrello funzionante | DA IMPLEMENTARE |
| H03.4 | Servizi MisterCucina | 03, M03, 04, 08 | `blocks/mc-pdp-services.liquid`, `assets/mc-cart-services.js` | Servizi = prodotti Shopify reali aggiunti al carrello e collegati alla riga principale | DA IMPLEMENTARE (servono i prodotti servizio: A16) |
| H03.5 | Sezione recensioni `#recensioni` | 03, M03 | `sections/mc-product-reviews.liquid` | Usa `reviews.rating`/`rating_count` o un blocco app; nessun dato finto | DA IMPLEMENTARE |
| H04 | Schede PDP ad accordion su mobile | M03 | `sections/mc-product-info-tabs.liquid` | Specifiche aperta, le altre chiuse; nessun duplicato nel DOM; nessun overflow | DA IMPLEMENTARE |
| H05 | Pagina carrello come Figma | 08, M10 | `templates/cart.json`, `snippets/cart-*`, `sections/main-cart.liquid` | Titolo "Il tuo carrello (N)", breadcrumb, card righe, Garanzia+, riepilogo, `extend_summary: false`, testi in italiano | DA IMPLEMENTARE |
| H06 | Carrello laterale come Figma | 04, M04 | `snippets/cart-drawer.liquid`, `cart-summary.liquid` | Servizi, Garanzia+ compatto, totali, "Vai alla cassa", velo, ESC/backdrop, mobile 16 px | DA IMPLEMENTARE |
| H07 | PLP: 4 colonne, tile promo, toolbar in box, 12/24/36, griglia/lista | 02 | `templates/collection.json`, `sections/main-collection.liquid`, `blocks/filters.liquid` | Selettore per pagina funzionante; tile configurabile e non contata come prodotto | DA IMPLEMENTARE |
| H08 | Vista lista (card lista) | 02b, M02b | `snippets/mc-product-card-list.liquid` | Toggle persistente; filtri, ordinamento e paginazione preservati | DA IMPLEMENTARE |
| H09 | Pagina ricerca come Figma | 09, M11 | `templates/search.json`, `sections/mc-search-*` | H1 con query e conteggi, tab, pill categorie, sidebar, 4 colonne, guide, "Carica altri", nessun risultato | DA IMPLEMENTARE |
| H10 | L1 mobile: card a tutta larghezza, pill su una riga | M09 | `assets/mistercucina.css` (`.mc-cat__*`) | Nessun overflow di pagina | DA IMPLEMENTARE |
| H11 | Menu Marche mobile: 9 tile + A–Z raggruppato | M06b | `snippets/mc-mobile-menu*.liquid` | Stessa fonte dati del megamenu desktop | DA IMPLEMENTARE |
| H12 | Pagina "Chi siamo" | 05, M05 | `templates/page.chi-siamo.json`, `sections/mc-about-*` | Tutto configurabile; testi dal Figma | DA IMPLEMENTARE (la pagina va creata in admin: A3) |
| H13 | Pagina "Spedizioni, disponibilità e garanzia" | 12, M14 | `templates/page.spedizioni.json`, sezioni MC | Tariffe configurabili con avviso "da validare"; FAQ accordion | DA IMPLEMENTARE (A3) |
| H14 | Home mobile con varianti dedicate | M01 | `assets/mc-home-mobile.css`, sezioni home | Altezza misurata e documentata; nessun contenuto nascosto arbitrariamente | DA IMPLEMENTARE |

## Priorità media

| ID | Attività | Stato |
|---|---|---|
| M01 | Popup newsletter (Dialog) | DA IMPLEMENTARE |
| M02 | Card prodotto mobile compatte con "+" | DA IMPLEMENTARE |
| M03 | Filtri desktop: conteggi, slider prezzo, stile | DA IMPLEMENTARE |
| M04 | Filtri mobile a bottom sheet | DA IMPLEMENTARE |
| M05 | Toolbar PLP mobile (Filtri (N), ordinamento, chip) | DA IMPLEMENTARE |
| M06 | "Stai visualizzando X di N" + "Carica altri" | DA IMPLEMENTARE |
| M07 | L1: "I più venduti" e "Tutti i prodotti" diversi | DA IMPLEMENTARE |
| M08 | Garanzia+ PDP: opzioni affiancate, versione compatta mobile | DA IMPLEMENTARE |
| M09 | Fattura: stile drawer, form a 2 colonne, SDI/PEC unico, email, indirizzo uguale | DA IMPLEMENTARE |
| M10 | Drawer mobile: margini 16 px, CTA raggiungibile | DA IMPLEMENTARE |
| M11 | Linguetta "Offerte per te" nascosta su mobile e nel carrello | DA IMPLEMENTARE |
| M12 | Header desktop: tendina "Categorie", contorno nella ricerca predittiva | DA IMPLEMENTARE |
| M13 | Tooltip dello Shop the look su mobile | DA IMPLEMENTARE |
| M14 | Hero mobile (angoli, puntini) e loghi marca mancanti | DA IMPLEMENTARE |
| M15 | Pagina 404 in italiano con card MC | DA IMPLEMENTARE |
| M16 | Pagina contatti: "Invia", introduzione, recapiti | DA IMPLEMENTARE |

## Priorità bassa

| ID | Attività | Stato |
|---|---|---|
| L01 | Megamenu: velo, larghezza colonne, ordine tipologie configurabile | DA IMPLEMENTARE |
| L02 | Megamenu Marche: colonne e card in evidenza | DA IMPLEMENTARE |
| L03 | Pre-header 15 px, spazio nel marquee | DA IMPLEMENTARE |
| L04 | Icona carrello a cestino | DA IMPLEMENTARE |
| L05 | Ricerca desktop larga con lente arancione | IN ATTESA DI DECISIONE (vedi OPEN_DECISIONS) |
| L06 | PDP: sticky a tutta larghezza, Klarna in riquadro, correlati a 5, contatore galleria mobile | DA IMPLEMENTARE |
| L07 | Badge duplicati "-25%" + "OFFERTA" | DA IMPLEMENTARE |
| L08 | Footer desktop: colonne, freccia paese | DA IMPLEMENTARE |
| L09 | Pill tipologie L1 arancioni | NON APPLICABILE (scelta voluta, preservata) |
