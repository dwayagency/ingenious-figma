# MisterCucina: rapporto di completamento del tema Shopify

Data: 2026-12-10.

**Tema e branch**
- Tema: `horizon/` (Shopify Horizon 4.5 restyled MisterCucina).
- Branch di lavoro: `template-shopify-mistercucina`. Ogni push viene sincronizzato da GitHub Actions
  (`.github/workflows/sync-horizon-installable.yml`) sul branch `tema-mc-installabile`. Quel branch è il tema
  dello store di sviluppo **protetto da password** `mistercucina-azh6x0ib.myshopify.com`.
- Flusso confermato dall'utente il 2026-12-10. Nessun merge, nessuna pubblicazione sul tema di produzione.

Documenti collegati:
- [docs/THEME_COMPLETION_CHECKLIST.md](docs/THEME_COMPLETION_CHECKLIST.md)
- [docs/SHOPIFY_ADMIN_CONFIGURATION.md](docs/SHOPIFY_ADMIN_CONFIGURATION.md)
- [docs/SHOPIFY_PLATFORM_LIMITATIONS.md](docs/SHOPIFY_PLATFORM_LIMITATIONS.md)
- [docs/METAFIELDS_AND_DATA_MAPPING.md](docs/METAFIELDS_AND_DATA_MAPPING.md)
- [docs/FINAL_VISUAL_AUDIT.md](docs/FINAL_VISUAL_AUDIT.md)
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md)
- [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md)
- [docs/OPEN_DECISIONS.md](docs/OPEN_DECISIONS.md)
- [docs/GO_LIVE_CHECKLIST.md](docs/GO_LIVE_CHECKLIST.md)

## 1. Executive summary

**Verdetto: CODE COMPLETE, NON PRODUCTION READY.**

- **Codice:** tutte le attività del brief (H01–H14, M01–M16, L01–L08) sono implementate e verificate sullo store,
  con due eccezioni:
  - L05 è in attesa di decisione;
  - L09 è non applicabile, per scelta voluta.
- **Dati:** cinque attività hanno il codice pronto ma restano IN ATTESA DI CONFIGURAZIONE, perché mancano dati che
  il tema non deve inventare:
  - servizi e Garanzia+: i prodotti non esistono (H03.4, M08);
  - recensioni: manca l'app (H03.5);
  - pagine Chi siamo e Spedizioni: vanno create nell'admin (H12, H13).
- **Cosa blocca la produzione:**
  - configurazioni admin: formato prezzo, menu, pagine e policy, catalogo pubblicato, prezzo minimo 30 giorni,
    pagamenti;
  - decisioni commerciali e legali: claim promozionali, punteggio Feedaty, riga Klarna, regole dei servizi;
  - una Shopify Function se i servizi a pagamento vanno nel lancio. Il tema rimuove i servizi orfani, ma un cliente
    può aggirarlo modificando il carrello: la regola **non è commercialmente sicura** senza una validazione lato
    server.

## 2. Situazione iniziale

Situazione all'audit del 2026-12-09 ([docs/shopify/mistercucina-figma-audit.md](docs/shopify/mistercucina-figma-audit.md)):
- **Desktop:** header, home, menu, PLP e card erano già vicini al Figma.
- **PDP:** mancavano breadcrumb, "In evidenza", "Altre misure", servizi e recensioni. Il selettore varianti era
  inutile e la descrizione compariva due volte.
- **Carrello e drawer:** erano quelli standard di Horizon, in parte in inglese ("Cart", "Check-out", "You may also
  like").
- **Ricerca:** era la pagina standard di Horizon.
- **Mobile:** layout desktop impilato. La home era lunga 13.735 px, contro 8.349 nel Figma, con 1.041 px di scroll
  orizzontale. Mancavano la ricerca a pillola, il footer ad accordion e il menu Marche.
- **Pagine:** non esistevano Chi siamo, Spedizioni, popup newsletter, vista lista. La 404 e i contatti erano in
  inglese.
- **Dati d'esempio pubblici:** recensioni d'esempio e numeri inventati nei reparti. Prezzi demo nelle sezioni senza
  prodotto.
- 15 attività admin (A1–A15).

## 3. Interventi effettuati

Circa 45 commit dal 2026-12-09 al 2026-12-10, in fasi:

| Fase | Contenuto | Commit principali |
|---|---|---|
| Audit | Correzioni immediate: overflow delle schede PDP, descrizione duplicata, prezzi vuoti | `41bbdf5`, `92cec32`, `220897b` |
| 2. Header e footer mobile | Pillola di ricerca, footer ad accordion con newsletter arancione, menu Marche mobile | `9b80929`, `8319585` |
| 3. PDP | Breadcrumb + BreadcrumbList, In evidenza + documenti, Altre misure (link a prodotti distinti), Servizi e Garanzia+ come prodotti reali, recensioni da dati reali, accordion mobile, prezzo minimo 30 giorni solo con valore | `c67eb31`, `4440f69` |
| 4. Carrello | Pagina e drawer come Figma, Garanzia+ per riga, riepilogo, fattura sotto i prodotti, velo, margini mobile | `255e848`, `67465e1`, `2f797c7` |
| 5. PLP e ricerca | 3–4 colonne, toolbar, tile promo, vista lista, "Carica altri", filtri con conteggi e bottom sheet, ricerca con tab, pill e sidebar, L1 senza duplicati | `920be6d` … `ed018c0` |
| 6. Pagine | Chi siamo, Spedizioni, 404 e contatti in italiano, card d'esempio senza prezzi | `8bd86da`, `9b993dc`, `d9a7b0a` |
| 7. Home mobile e rifiniture | Home mobile con file a scorrimento, reparti 2×2, marche, Instagram. Recensioni d'esempio nascoste, conteggi reali, popup newsletter, tooltip Shop the look, badge unico, pre-header, marquee, footer, cestino, sticky PDP, megamenu, contatore galleria | `4c92db0` … `d967404` |
| 8. Qualità e architettura | SEO e accessibilità; rimozione dei servizi orfani; disponibilità dalla sync catalogo; card compatte nelle file home; pulsanti hero solo con link; messaggio di errore di rete; documentazione | `a2f0aa3`, `174d42d` e successivi |

## 4. File creati

21 file del tema, più la documentazione.
- **Blocchi:**
  - `blocks/mc-pdp-alternatives.liquid`;
  - `blocks/mc-pdp-highlights.liquid`;
  - `blocks/mc-pdp-services.liquid`.
- **Sezioni:**
  - `mc-cta-band`, `mc-faq`, `mc-info-cards`, `mc-link-pills`;
  - `mc-newsletter-popup`;
  - `mc-page-header`, `mc-page-hero`;
  - `mc-product-breadcrumb`, `mc-product-reviews`;
  - `mc-shipping-table`.
- **Snippet:**
  - `mc-cart-line-meta`, `mc-payment-pills`;
  - `mc-load-more`, `mc-plp-promo`;
  - `mc-metafield-text`.
- **Template:** `page.chi-siamo.json`, `page.spedizioni.json`.
- **Asset:** `mc-components.css`.
- **Documentazione:**
  - `docs/SHOPIFY_ADMIN_CONFIGURATION.md`, `docs/SHOPIFY_PLATFORM_LIMITATIONS.md`;
  - `docs/METAFIELDS_AND_DATA_MAPPING.md`;
  - `docs/FINAL_VISUAL_AUDIT.md` (con `docs/audit/screenshots/`);
  - `docs/TEST_REPORT.md`, `docs/PERFORMANCE_REPORT.md`;
  - `docs/OPEN_DECISIONS.md`, `docs/GO_LIVE_CHECKLIST.md`;
  - questo file.

## 5. File modificati

50 file del tema.

**File MisterCucina (29):**
- asset: `assets/mistercucina.js`;
- blocchi: `mc-garanzia`, `mc-pdp-summary`, `mc-product-info`;
- sezioni:
  - `mc-bundle`, `mc-category-landing`, `mc-curated`, `mc-department-cards`;
  - `mc-footer`, `mc-hero-grid`, `mc-offers-tab`;
  - `mc-product-info-tabs`, `mc-reviews`, `mc-shop-the-look`, `mc-testimonial-feature`;
- snippet:
  - `mc-availability`, `mc-energy-class`, `mc-icon`;
  - `mc-mobile-menu`, `mc-product-card`, `mc-product-card-info`, `mc-social-links`;
- template: `404`, `cart`, `collection`, `index`, `page.contact`, `product`, `search` (`.json`).

**File core di Horizon (21).** Vanno ricontrollati a ogni aggiornamento del tema Horizon:
- `assets/icon-cart.svg`;
- blocchi: `_cart-summary`, `_cart-title`, `filters`;
- `config/settings_schema.json` (impostazioni MisterCucina);
- `layout/theme.liquid` (popup newsletter);
- `locales/it.json`;
- sezioni:
  - `header`, `main-cart`, `main-collection`;
  - `product-information`, `search-header`, `search-results`;
- snippet:
  - `cart-products`, `cart-summary`;
  - `grid-density-controls`, `list-filter`, `product-grid`;
  - `product-information-content`, `search`, `stylesheets`.

`config/settings_data.json` non è stato toccato: è gestito dall'editor.

## 6. Funzionalità completate

Dettaglio per attività: [docs/THEME_COMPLETION_CHECKLIST.md](docs/THEME_COMPLETION_CHECKLIST.md).

- **Header:**
  - ricerca a pillola mobile;
  - ricerca predittiva;
  - tendina "Categorie" che si chiude con un clic fuori o con ESC;
  - megamenu e menu Marche desktop e mobile;
  - icona a cestino.
- **Footer:** accordion mobile, newsletter, pagamenti dai metodi attivi, social reali.
- **PDP:**
  - breadcrumb + BreadcrumbList;
  - In evidenza dai dati Icecat, documenti;
  - altre misure come link a prodotti distinti, nessuna variante;
  - servizi e Garanzia+ come prodotti reali, senza pre-selezioni;
  - recensioni reali;
  - accordion mobile;
  - barra sticky a tutta larghezza;
  - riga Klarna (unico pagamento a rate);
  - 5 correlati;
  - nessun box consegna/resi;
  - schede prodotto al posto di "Completa la cucina".
- **Carrello:**
  - pagina e drawer come Figma;
  - Garanzia+ per riga;
  - riepilogo;
  - fattura (test 18/18);
  - velo e chiusura con ESC;
  - rimozione dei servizi orfani.
- **Catalogo:**
  - PLP a griglia e lista con toolbar, tile promo, "Carica altri";
  - filtri con conteggi;
  - bottom sheet mobile;
  - L1 senza duplicati;
  - ricerca come Figma.
- **Home:**
  - desktop come Figma;
  - mobile con varianti dedicate;
  - nessun prezzo o recensione d'esempio nel sito pubblico;
  - popup newsletter.
- **Pagine:** Chi siamo, Spedizioni (FAQPage), contatti, 404.

## 7. Bug corretti

- Overflow di 11 px della barra schede nella PDP mobile.
- Descrizione duplicata nella PDP.
- Scroll orizzontale di 1.041 px nella home mobile: la regola `.mc-reviews` della PDP colpiva anche "Dicono di noi".
- Due H1 in home (l'header di Horizon stampa già l'H1 nascosto); H3 invece di H1 nella ricerca.
- Tendina "Categorie": non si chiudeva cliccando fuori; l'etichetta spariva.
- Contorno ellittico dentro le card collezione della ricerca predittiva.
- Tooltip dello Shop the look tagliato su mobile; il tooltip aperto finiva sotto gli altri punti.
- Doppio badge "-25%" + "OFFERTA".
- Linguetta "Offerte per te" sopra i contenuti su mobile e nel carrello.
- Link immagine senza nome nel bundle; contrasto e area cliccabile insufficienti nell'A–Z delle marche.
- Testi in inglese: "Cart", "Check-out", "You may also like", "Submit", "Page not found".
- Card L1 "I più venduti" uguali a "Tutti i prodotti".
- Tile hero con un pulsante senza link (preventivo).
- Nessun messaggio quando l'aggiunta al carrello fallisce per un errore di rete: Horizon lo registrava solo in console.

## 8. Risultati dei test

Dettaglio: [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
- **Controlli tecnici:**
  - Theme Check: 0 errori. Gli avvisi sono preesistenti di Horizon o documentati.
  - JSON e Liquid validi.
  - `node --check` superato.
  - Test fattura 18/18.
- **Controlli sulle pagine** (11 pagine × 10 larghezze):
  - nessun overflow orizzontale;
  - nessun errore JS;
  - nessuna stringa inglese;
  - axe: solo 3 regole, su componenti core di Horizon.
- **Test funzionali:** carrello, drawer, servizi orfani, ricerca, filtri, mobile.
- **Test non ripetuti:** alcune ripetizioni finali (totali drawer = pagina, refresh, nessun risultato, indietro) sono
  state bloccate dal challenge Cloudflare dello store di sviluppo. Restano IMPLEMENTATO, da ripetere.
- **Test bloccati:** quelli che richiedono prodotti servizio, Garanzia+, app recensioni, codici sconto o un ordine
  reale. Restano BLOCCATO, non superati.
- **Browser:** solo Chromium ed emulazione iPhone 13. Safari, Firefox, Edge e i dispositivi reali non sono stati
  provati.

## 9. Risultati responsive

| Pagina | 320 | 375 | 390 | 414 | 430 | 768 | 1024 | 1280 | 1440 | 1920 |
|---|---|---|---|---|---|---|---|---|---|---|
| Home, PLP, L1, PDP, ricerca, carrello, contatti, Chi siamo, Spedizioni, Marche, 404 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Valori: pixel di scroll orizzontale (`scrollWidth − clientWidth` del contenitore di scorrimento).

Home mobile: 8.724 px di contenuto principale, contro 8.349 nel Figma. Prima erano circa 13.000.

## 10. Risultati confronto Figma

Audit board per board con screenshot Figma | prima | dopo: [docs/FINAL_VISUAL_AUDIT.md](docs/FINAL_VISUAL_AUDIT.md).
Non si danno percentuali.

Differenze residue:
- **Dovute ai dati** (A1, A4–A8, A16):
  - formato prezzo;
  - prodotti reali invece delle demo;
  - assenza di sconti, recensioni, servizi e Garanzia+.
- **Scelte documentate:**
  - 24 prodotti per pagina + "Carica altri" invece di 12/24/36;
  - pulsante con testo invece del "+";
  - niente puntini nell'hero, niente freccia paese;
  - ricerca larga (L05).
- **Limiti di piattaforma:** account cliente, pulsanti di pagamento dinamici.

## 11. Risultati performance

Dettaglio: [docs/PERFORMANCE_REPORT.md](docs/PERFORMANCE_REPORT.md).
- TTFB 505–1.110 ms e load 853–2.362 ms (store di sviluppo, cache calda).
- Il livello MisterCucina pesa circa 42 KB compressi (1 JS + 2 CSS).
- Lighthouse non eseguito: password e rate limit di Cloudflare. Va fatto prima del go-live.

## 12. Configurazioni amministrative

A1–A16: [docs/SHOPIFY_ADMIN_CONFIGURATION.md](docs/SHOPIFY_ADMIN_CONFIGURATION.md). Nessuna è stata eseguita,
perché servono autorizzazioni.
- **Bloccanti:** A1, A2, A3, A4, A8, A14, A15.
- **Bloccanti se nel perimetro:** A6, A16.

## 13. Dipendenze middleware

- **Già sincronizzati e usati dal tema:**
  - `icecat.filter_*` (specifiche, classe energetica, disponibilità `filter_pronta_consegna`);
  - `catalog.reparto/famiglia/categoria/sottocategoria`;
  - gerarchia delle collezioni;
  - SKU, EAN, vendor;
  - titoli SEO.
- **Da aggiungere alla sincronizzazione:**
  - prezzo minimo 30 giorni;
  - etichetta energetica, scheda EPREL e manuale;
  - raggruppamento dei modelli per altre misure e colori.
- **Ordini:** il middleware deve riconoscere le righe servizio e Garanzia+ dalla proprietà `_mc_parent` (id della
  variante dell'elettrodomestico) e leggere i dati fattura del carrello.
- Pubblicazione dei prodotti sul canale Online Store (A4).

## 14. Metafield necessari

[docs/METAFIELDS_AND_DATA_MAPPING.md](docs/METAFIELDS_AND_DATA_MAPPING.md).
- **Da creare:**
  - `custom.prezzo_minimo_30_giorni`;
  - `custom.etichetta_energetica`, `custom.scheda_eprel`, `custom.manuale`;
  - `custom.altri_modelli`, `custom.dimensione_colore`;
  - `custom.etichetta`.
- **Opzionali:** `custom.serie`, `custom.disponibilita`, `custom.servizi`.
- **Da app:** `reviews.rating`, `reviews.rating_count`.

## 15. App o estensioni

| Esigenza | Soluzione | Obbligatoria per il lancio |
|---|---|---|
| Recensioni | App recensioni o connettore Feedaty | No (le stelle restano nascoste) |
| Servizi e Garanzia+ sicuri | Cart and Checkout Validation Function, ed eventualmente Cart Transform. Le app custom con Function richiedono Shopify Plus | Sì, se i servizi sono nel lancio |
| Rate Klarna in PDP | Klarna On-site Messaging | Consigliata (D11) |
| Dati fattura, consegna prevista, assistenza negli account | Customer Account UI Extension | No |
| Confronta e preferiti | App wishlist / compare | No (fuori MVP) |
| Tariffe di spedizione complesse | App tariffe o Delivery Customization Function | Dipende da D5 |

## 16. Limitazioni tecniche

[docs/SHOPIFY_PLATFORM_LIMITATIONS.md](docs/SHOPIFY_PLATFORM_LIMITATIONS.md):
- account cliente ospitati da Shopify;
- pulsanti di pagamento dinamici;
- tariffe calcolate al checkout;
- regole dei servizi non garantibili dal solo tema;
- paginazione fissa;
- avvisi axe su componenti core di Horizon (skeleton dei correlati, gallerie delle card).

## 17. Decisioni aperte

D1–D16: [docs/OPEN_DECISIONS.md](docs/OPEN_DECISIONS.md).
- **Bloccanti:**
  - D2: claim promozionali;
  - D4: Feedaty;
  - D5: tariffe;
  - D6–D8: servizi e Garanzia+;
  - D11: riga Klarna.

## 18. Blocchi alla produzione

1. Formato prezzo (A1) e refusi del menu (A2).
2. Pagine e policy mancanti, 7 link rotti (A3).
3. Catalogo non pubblicato e prodotti demo in bozza a prezzo 0 (A4).
4. Prezzo minimo 30 giorni assente per gli sconti (A8, Omnibus).
5. Metodi di pagamento e riga Klarna da confermare (A14, D11).
6. Claim promozionali e punteggio Feedaty non verificati (A15, D2, D4).
7. Etichetta energetica e scheda EPREL: obbligatorie per legge, ancora senza metafield.
8. Se servizi e Garanzia+ sono nel lancio:
   - prodotti (A6, A16);
   - regole (D7, D8);
   - Validation Function.
9. Ordine di prova end-to-end e Lighthouse sul tema pubblicato.

## 19. Rischi residui

- **Carrello modificabile:** senza una Function, servizi e garanzie si possono comprare senza l'elettrodomestico o
  con quantità diverse.
- **File core di Horizon modificati (21):** un aggiornamento di Horizon richiede un merge manuale.
- **Test solo in Chromium:** Safari e iOS reali non sono stati provati (sticky, `<dialog>`, `:has()`). I browser
  moderni li supportano, ma vanno verificati.
- **Contenuti dell'editor presi dal Figma:** claim, servizi a prezzo fisso, Feedaty. Possono finire online se si
  pubblica senza revisione.
- **Rate limit di Cloudflare sullo store di sviluppo:** ha impedito alcune verifiche finali, segnalate in
  TEST_REPORT.
- **Immagini demo nel tema (4,4 MB):** non ottimizzate finché non vengono sostituite dall'editor.

## 20. Checklist finale di pubblicazione

[docs/GO_LIVE_CHECKLIST.md](docs/GO_LIVE_CHECKLIST.md), in sintesi:
1. Chiudere A1–A4, A8, A14, A15 e le decisioni D2, D4, D5, D11.
2. Se i servizi sono nel lancio: A6, A16, D7, D8 e la Validation Function.
3. Popolare i metafield dei documenti energetici.
4. Duplicare il tema live come backup.
5. Ordine di prova completo e verifica nel middleware.
6. Lighthouse e prova sui browser reali.
7. Pubblicare il tema, con l'autorizzazione del proprietario.
8. Togliere la password.
9. Monitorare per 48 ore.
