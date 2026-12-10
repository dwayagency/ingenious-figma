# MisterCucina: checklist di completamento del tema

Fonte: [audit del 2026-12-09](shopify/mistercucina-figma-audit.md). Tema: `horizon/` (Horizon 4.5). Ogni push sul branch
`template-shopify-mistercucina` viene sincronizzato su `tema-mc-installabile`, il tema dello store protetto da
password. Questo flusso è stato confermato dall'utente il 2026-12-10.

Stati ammessi: DA IMPLEMENTARE · IN LAVORAZIONE · IMPLEMENTATO · IN ATTESA DI CONFIGURAZIONE · IN ATTESA DI DECISIONE ·
BLOCCATO · TEST FALLITO · TEST SUPERATO · COMPLETATO E VALIDATO · NON APPLICABILE.

«Test superato» significa verificato con Playwright (Chromium, emulazione desktop 1920 e iPhone 13 390) sullo store
reale, salvo diversa indicazione. Tra parentesi ci sono i commit. Dettagli dei test: [TEST_REPORT.md](TEST_REPORT.md).
Aggiornata il 2026-12-10 a fine lavori.

**Stato complessivo:** CODE COMPLETE, **non** PRODUCTION READY. Mancano le configurazioni admin
([SHOPIFY_ADMIN_CONFIGURATION.md](SHOPIFY_ADMIN_CONFIGURATION.md)) e le decisioni aperte ([OPEN_DECISIONS.md](OPEN_DECISIONS.md)).

## Correzioni già fatte durante l'audit (da preservare)

| ID | Cosa | Stato |
|---|---|---|
| P1 | Overflow di 11 px nella barra delle schede della PDP mobile | TEST SUPERATO |
| P2 | Descrizione duplicata nella PDP | TEST SUPERATO |
| P3 | Prezzi vuoti nelle sezioni home con prodotto non scelto | TEST SUPERATO: nel sito pubblico nessun prezzo d'esempio ("Scopri i prodotti →"); i prezzi demo solo nell'editor (`d28ea28`, `d9a7b0a`) |

## Priorità alta

La colonna «File principali» è il piano iniziale dell'audit. I file effettivamente creati e modificati sono elencati in
[THEME_COMPLETION_REPORT.md](../THEME_COMPLETION_REPORT.md) (§ 4 e § 5).

| ID | Attività | Board | File principali | Criteri di accettazione | Stato |
|---|---|---|---|---|---|
| H01 | Barra di ricerca a pillola nell'header mobile | M01, M02, M03, M11 | `blocks/_header-*`, `snippets/search.liquid`, `assets/mc-mobile.css` | Pillola sotto il logo su tutte le pagine sotto i 990 px; apre la ricerca predittiva; nessun overflow; desktop invariato | TEST SUPERATO (`9b80929`) |
| H02 | Footer mobile: accordion, newsletter arancione, contatti, pagamenti a pillole | M01 | `sections/mc-footer.liquid`, `mc-footer-contacts`, `mc-newsletter` | Azienda / Categorie / Assistenza chiusi con +; form newsletter funzionante; desktop invariato | TEST SUPERATO (`9b80929`) |
| H03.1 | Breadcrumb PDP + BreadcrumbList | 03, M03 | `blocks/mc-pdp-breadcrumb.liquid` | Gerarchia da `catalog.*` / collezione; un solo JSON-LD | TEST SUPERATO (`c67eb31`; un solo BreadcrumbList nel JSON-LD) |
| H03.2 | "In evidenza" (4 riquadri) + documenti | 03, M03 | `blocks/mc-pdp-highlights.liquid` | Solo metafield reali; documenti mostrati solo se presenti | TEST SUPERATO (`c67eb31`; documenti nascosti finché i metafield non esistono) |
| H03.3 | "Altre misure e colori" + rimozione del selettore varianti | 03, M03 | `blocks/mc-pdp-alternatives.liquid`, `templates/product.json` | Link a prodotti distinti pubblicati; nascosto se vuoto; aggiunta al carrello funzionante | TEST SUPERATO (`c67eb31`; selettore varianti rimosso; blocco nascosto: `custom.altri_modelli` da creare) |
| H03.4 | Servizi MisterCucina | 03, M03, 04, 08 | `blocks/mc-pdp-services.liquid`, `assets/mc-cart-services.js` | Servizi = prodotti Shopify reali aggiunti al carrello e collegati alla riga principale | IN ATTESA DI CONFIGURAZIONE (codice pronto, `c67eb31` + `174d42d` servizi orfani; mancano i prodotti servizio: A16) |
| H03.5 | Sezione recensioni `#recensioni` | 03, M03 | `sections/mc-product-reviews.liquid` | Usa `reviews.rating`/`rating_count` o un blocco app; nessun dato finto | IN ATTESA DI CONFIGURAZIONE (codice pronto, `4440f69`; serve l'app recensioni: A7) |
| H04 | Schede PDP ad accordion su mobile | M03 | `sections/mc-product-info-tabs.liquid` | Specifiche aperta, le altre chiuse; nessun duplicato nel DOM; nessun overflow | TEST SUPERATO (`c67eb31`) |
| H05 | Pagina carrello come Figma | 08, M10 | `templates/cart.json`, `snippets/cart-*`, `sections/main-cart.liquid` | Titolo "Il tuo carrello (N)", breadcrumb, card righe, Garanzia+, riepilogo, `extend_summary: false`, testi in italiano | TEST SUPERATO (`255e848`, `67465e1`, `2f797c7`) |
| H06 | Carrello laterale come Figma | 04, M04 | `snippets/cart-drawer.liquid`, `cart-summary.liquid` | Servizi, Garanzia+ compatto, totali, "Vai alla cassa", velo, ESC/backdrop, mobile 16 px | TEST SUPERATO (`255e848`, `67465e1`) |
| H07 | PLP: 4 colonne, tile promo, toolbar in box, 12/24/36, griglia/lista | 02 | `templates/collection.json`, `sections/main-collection.liquid`, `blocks/filters.liquid` | Selettore per pagina funzionante; tile configurabile e non contata come prodotto | TEST SUPERATO (`920be6d`); "12/24/36" sostituito da 24 + "Carica altri" (limite di piattaforma, D10) |
| H08 | Vista lista (card lista) | 02b, M02b | `snippets/mc-product-card-list.liquid` | Toggle persistente; filtri, ordinamento e paginazione preservati | TEST SUPERATO (`920be6d`, `4dc6a25`) |
| H09 | Pagina ricerca come Figma | 09, M11 | `templates/search.json`, `sections/mc-search-*` | H1 con query e conteggi, tab, pill categorie, sidebar, 4 colonne, guide, "Carica altri", nessun risultato | TEST SUPERATO (`1a5f400`, `fd9601e`) |
| H10 | L1 mobile: card a tutta larghezza, pill su una riga | M09 | `assets/mistercucina.css` (`.mc-cat__*`) | Nessun overflow di pagina | TEST SUPERATO (`68349ca`) |
| H11 | Menu Marche mobile: 9 tile + A–Z raggruppato | M06b | `snippets/mc-mobile-menu*.liquid` | Stessa fonte dati del megamenu desktop | TEST SUPERATO (`8319585`) |
| H12 | Pagina "Chi siamo" | 05, M05 | `templates/page.chi-siamo.json`, `sections/mc-about-*` | Tutto configurabile; testi dal Figma | IN ATTESA DI CONFIGURAZIONE (template pronto, `8bd86da`; la pagina va creata in admin: A3) |
| H13 | Pagina "Spedizioni, disponibilità e garanzia" | 12, M14 | `templates/page.spedizioni.json`, sezioni MC | Tariffe configurabili con avviso "da validare"; FAQ accordion | IN ATTESA DI CONFIGURAZIONE (template pronto, `8bd86da`; pagina e tariffe reali: A3, D5) |
| H14 | Home mobile con varianti dedicate | M01 | `assets/mc-home-mobile.css`, sezioni home | Altezza misurata e documentata; nessun contenuto nascosto arbitrariamente | TEST SUPERATO (`4c92db0`…`d28ea28`; contenuto 8.724 px contro 8.349 del Figma, nessun overflow) |

## Priorità media

| ID | Attività | Stato |
|---|---|---|
| M01 | Popup newsletter (Dialog) | TEST SUPERATO (`d82ca38`) |
| M02 | Card prodotto mobile compatte con "+" | TEST SUPERATO (`d158141`; pulsante con testo invece del "+": D9) |
| M03 | Filtri desktop: conteggi, slider prezzo, stile | TEST SUPERATO (`ed018c0`) |
| M04 | Filtri mobile a bottom sheet | TEST SUPERATO (`ed018c0`) |
| M05 | Toolbar PLP mobile (Filtri (N), ordinamento, chip) | TEST SUPERATO (`fb753c0`, `f1d6988`) |
| M06 | "Stai visualizzando X di N" + "Carica altri" | TEST SUPERATO (`920be6d`, `1a5f400`) |
| M07 | L1: "I più venduti" e "Tutti i prodotti" diversi | TEST SUPERATO (`68349ca`) |
| M08 | Garanzia+ PDP: opzioni affiancate, versione compatta mobile | IN ATTESA DI CONFIGURAZIONE (box pronto; manca il prodotto Garanzia+: A6) |
| M09 | Fattura: stile drawer, form a 2 colonne, SDI/PEC unico, email, indirizzo uguale | TEST SUPERATO (`67465e1`; test 18/18) |
| M10 | Drawer mobile: margini 16 px, CTA raggiungibile | TEST SUPERATO (`67465e1`) |
| M11 | Linguetta "Offerte per te" nascosta su mobile e nel carrello | TEST SUPERATO (`528c439`) |
| M12 | Header desktop: tendina "Categorie", contorno nella ricerca predittiva | TEST SUPERATO (`7fccca2`) |
| M13 | Tooltip dello Shop the look su mobile | TEST SUPERATO (`d28ea28`, `5437cc6`) |
| M14 | Hero mobile (angoli, puntini) e loghi marca mancanti | TEST SUPERATO (`528c439`; puntini non aggiunti: D12; loghi mancanti: D14) |
| M15 | Pagina 404 in italiano con card MC | TEST SUPERATO (`8bd86da`, `d9a7b0a`) |
| M16 | Pagina contatti: "Invia", introduzione, recapiti | TEST SUPERATO (`9b993dc`; titolo "Contact" da cambiare in admin: A12) |

## Priorità bassa

| ID | Attività | Stato |
|---|---|---|
| L01 | Megamenu: velo, larghezza colonne, ordine tipologie configurabile | TEST SUPERATO (`fe423f1`; ordine delle tipologie dal menu admin: A2) |
| L02 | Megamenu Marche: colonne e card in evidenza | TEST SUPERATO (`fe423f1`, `a2f0aa3`) |
| L03 | Pre-header 15 px, spazio nel marquee | TEST SUPERATO (`f66a0c0`) |
| L04 | Icona carrello a cestino | TEST SUPERATO (`d8c5d99`) |
| L05 | Ricerca desktop larga con lente arancione | IN ATTESA DI DECISIONE (D1) |
| L06 | PDP: sticky a tutta larghezza, Klarna in riquadro, correlati a 5, contatore galleria mobile | TEST SUPERATO (`cfbc275`, `d967404`) |
| L07 | Badge duplicati "-25%" + "OFFERTA" | TEST SUPERATO (`f66a0c0`) |
| L08 | Footer desktop: colonne, freccia paese | TEST SUPERATO (`f66a0c0`; freccia paese non aggiunta: un solo mercato, D13) |
| L09 | Pill tipologie L1 arancioni | NON APPLICABILE (scelta voluta, preservata) |

## Aggiunte durante il completamento

| ID | Attività | Stato |
|---|---|---|
| X1 | Rimozione automatica di servizi e Garanzia+ orfani (drawer e pagina carrello) | TEST SUPERATO (`174d42d`; la garanzia vera serve una Function: vedi SHOPIFY_PLATFORM_LIMITATIONS § 4) |
| X2 | Disponibilità da `icecat.filter_pronta_consegna` (verde / giallo) prima dello stock | IMPLEMENTATO (vedi TEST_REPORT) |
| X3 | SEO / accessibilità: un solo H1 in home, H1 nella ricerca, link immagine con nome, contrasto e area cliccabile A–Z | TEST SUPERATO (`a2f0aa3`) |
| X4 | Recensioni d'esempio della home nascoste nel sito pubblico finché non confermate | TEST SUPERATO (`c2fd123`) |
| X5 | Reparti con conteggi reali dei prodotti | TEST SUPERATO (`aa3ff3b`) |
| X6 | Tile hero: pulsante solo con link | IMPLEMENTATO |
| X7 | Messaggio in italiano se l'aggiunta al carrello fallisce per la rete | IMPLEMENTATO |
| X8 | File della home mobile: etichette brevi e pulsante compatto come nella PLP | IMPLEMENTATO |
