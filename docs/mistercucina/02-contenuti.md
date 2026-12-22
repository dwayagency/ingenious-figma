# MisterCucina · Fase 2/5 · Homepage, Feedaty, pagine e blog

| | |
|---|---|
| Data | 2026-12-22 |
| Branch | `mc-fase1-globali` (locale, non pushato), commit successivi alla fase 1 |
| Tema di prova | anteprima `201294348670` (non pubblicato); MAIN `200419869054` non toccato |
| Dati dello store | **nessuna scrittura**: pagine, menu, metafield e policy sono preparati con script in dry run |
| File temporanei di test | `templates/index.mc-test2.json`, `sections/mc-zz-p2.liquid`: solo sull'anteprima, eliminati a fine test |

**Legenda dello stato:** implementato e testato · solo test locale · già presente · bloccato · non verificato.

## 0. Risorse reali verificate (Admin API, sola lettura, 22/12)

| Risorsa | Stato |
|---|---|
| Pagine | `contact` ("Contact"), `marche`. Nessun'altra |
| Policy | solo Privacy policy. Termini, Rimborsi e Spedizioni assenti |
| Blog | `news`, 0 articoli |
| Menu `mc-footer-legal` | solo "Privacy policy" |
| App installate | **non leggibili**: `appInstallations` → `ACCESS_DENIED` (permessi del token) |
| App embed attivi nel tema | nessuno (`settings_data.blocks` vuoto) |
| Metafield recensioni | 0 prodotti con `reviews.rating` o `reviews.rating_count` |
| Codice Feedaty nel tema | solo i punti di montaggio vuoti (topbar, fascia categorie della home) |

**Confronto con il Figma** (home `1:1443`, mobile M01 `115:2836`). L'ordine delle sezioni corrisponde. Sono assenti per decisione:
- il coupon "Ultima occasione" CUCINA30 (D08);
- "I preferiti dai clienti" e "Dicono di noi", con le loro testimonianze (D04);
- la percentuale del box newsletter "fino al -10%" (D06).

La cattura a pagina intera con movimento ridotto non mostra le sezioni animate di Hyper: il confronto visivo completo è nella fase 5.

## D04 · Feedaty e recensioni

| | |
|---|---|
| Stato | Testimonianze demo rimosse: **implementato e testato**. Integrazione Feedaty: **bloccata** (manca il codice ufficiale e l'elenco app non è leggibile) |
| File | `hyper/templates/index.json`, `hyper/snippets/card-product.liquid`, `hyper/snippets/mc-pdp-info-block.liquid`, `hyper/config/settings_schema.json`, `hyper/sections/collection-list-slider.liquid` |
| Fatto | Le sei testimonianze (Giulia, Marco, Laura, Paolo, Anna, Luca) e il "4,8" della fascia sono stati tolti anche dai blocchi salvati: le due sezioni restano disattivate e senza testi. Nuova impostazione **"Mostra le recensioni dei prodotti"** (spenta): finché non è confermato che `reviews.rating` arriva da Feedaty e su quale scala, card e schede non mostrano stelle né conteggi. Il widget della fascia categorie usa lo slot `[data-mc-widget]` della fase 1 (nascosto se vuoto, lento o in errore). Nessuno script per card: le card leggono solo metafield |
| Distinzione | Valutazione del **negozio**: widget Feedaty in topbar e fascia categorie. Recensioni del **prodotto**: metafield della scheda, mostrati in card e PDP solo con l'impostazione attiva |
| Prove | Home: nessun nome demo, nessun "Acquisto verificato", nessun punteggio statico, nessun `aggregateRating` nel JSON-LD. Un controllo è risultato falso positivo: "4,8" trovato nel prezzo "844,80 €"; espressione corretta |
| Mancano | Codice widget o app Feedaty, merchant ID, conferma di come Feedaty scrive le recensioni prodotto (metafield `reviews.*`, scala 1–5) |
| JSON-LD | `{{ product \| structured_data }}` di Shopify. Oggi senza rating perché non ci sono metafield. Se arrivassero dati non confermati, Shopify potrebbe includerli: va verificato quando Feedaty è collegato (vedi fase 5) |
| Ripristino | `git revert`; i testi demo sono nella storia Git, da non ripristinare |

## D06–D07 · Newsletter

| | |
|---|---|
| Stato | **Implementato e testato** |
| File | `hyper/snippets/mc-newsletter-promo.liquid` (nuovo), `hyper/sections/newsletter.liquid`, `hyper/sections/footer.liquid`, `hyper/assets/mc-hyper.css` |
| Campi | Titolo e descrizione: nativi. Nuovi, in sezione home e blocco footer: "Promozione attiva" (spenta), "Testo promozionale" con il segnaposto `[percentuale]`, "Percentuale". La riga compare solo con la promozione attiva **e** la percentuale > 0. L'impostazione non crea sconti (scritto nell'editor) |
| Prove | Test promo attiva al 10% → "Iscriviti e ricevi il 10% di sconto". Attiva allo 0% e spenta → nessuna riga. Campo email `type=email` obbligatorio; un valore non valido è bloccato prima dell'invio. Link privacy `/policies/privacy-policy` valido. Termini collegati solo se la policy esiste (`mc-newsletter-consent`, già presente). Nessun "fino al -10%" e nessun CUCINA30 nell'HTML della home |
| Non eseguito | Iscrizione reale: creerebbe un contatto cliente nello store (vietato senza autorizzazione). Il modulo è quello nativo Shopify (`form 'customer'`): conferma ed errori server sono i messaggi nativi tradotti |
| Ripristino | `git revert` |

## D10 · Pagine e policy

| | |
|---|---|
| Stato | Template **implementati e testati** (con `?view=` su una pagina esistente, senza creare pagine). Pagine: **non create** (dati condivisi), script pronto |
| File | `hyper/templates/page.info.json`, `page.faq.json` (nuovi); `page.spedizioni.json`, `page.chi-siamo.json` (corretti); `hyper/snippets/mc-link-empty.liquid` (nasconde anche i link a policy non pubblicate); `docs/mistercucina/pagine/pagine-e-menu.py`; tracce `docs/mistercucina/pagine/*.md` |

**Corretto nei template esistenti** (contenevano affermazioni non verificate):
- `page.spedizioni`:
  - diciture di disponibilità D29;
  - costo di spedizione "calcolato nel carrello e al checkout" invece di "dipende dalla categoria";
  - Garanzia+ "dalla pagina del prodotto";
  - tolti "Resi entro 14 giorni" e la FAQ sul recesso (testo legale da fornire).
- `page.chi-siamo`: disattivate le sezioni "Perché" e "Come", che citavano marchi, "sempre originali" e Klarna non verificati.

| Risorsa | Handle | Template | Menu proposto | Stato |
|---|---|---|---|---|
| Chi siamo | `chi-siamo` (proposto, libero) | `page.chi-siamo` | `mc-footer-azienda` | da creare in bozza |
| FAQ | `faq` (proposto, libero) | `page.faq` (FAQ accessibile, disattivata finché vuota) | `mc-footer-assistenza` | da creare in bozza |
| Spedizioni e consegne | `spedizioni` (già nel menu topbar della fase 1) | `page.spedizioni` | topbar + `mc-footer-assistenza` | da creare in bozza |
| Diritto di recesso | `diritto-di-recesso` (proposto) | `page.info` | `mc-footer-assistenza` | da creare in bozza; testo dal legale |
| Resi e rimborsi | policy nativa `/policies/refund-policy` | nativo | `mc-footer-assistenza` | testo da preparare (la policy non ha stato bozza) |
| Termini e condizioni | policy nativa `/policies/terms-of-service` | nativo | `mc-footer-legal` | testo da preparare |
| Accessibilità | `accessibilita` (proposto) | `page.info` | `mc-footer-legal` | da creare in bozza |

- **Doppioni:** i testi legali stanno solo nelle policy native (URL canonico di Shopify). Le pagine linkano alla policy senza ripeterne il testo.
- **Prove:**
  - i 4 template hanno un solo H1 e il breadcrumb, senza le affermazioni rimosse;
  - `page.spedizioni` mostra le 3 diciture D29;
  - i link a `/pages/faq`, `/pages/chi-siamo` (pagine inesistenti) e a Termini, Rimborsi e Spedizioni (policy non pubblicate) sono nascosti; la Privacy resta.
- **Pagine in bozza:** non verificabili, perché nessuna esiste. Liquid tratta una pagina non pubblicata come assente: da confermare dopo la creazione delle bozze.
- **Attivazione dopo l'approvazione dei testi:**
  1. `python3 docs/mistercucina/pagine/pagine-e-menu.py --create-drafts`: crea le pagine non pubblicate, con template e titolo/descrizione SEO;
  2. inserire i testi approvati;
  3. pubblicare le pagine e le policy;
  4. dopo il go-live di questo tema, `--menus` (con backup; ripristino con `--restore-menus`).

  Topbar e footer mostrano le nuove voci da soli quando le pagine sono pubblicate.
- **Ripristino:** pagine → eliminarle dall'admin; menu → `--restore-menus`; tema → `git revert`.

## D11 · Blog

| | |
|---|---|
| Stato | **Già presente** (Hyper): archivio paginato, filtri per tag, articoli correlati senza quello corrente, condivisione, breadcrumb, JSON-LD di Shopify. **Implementato e testato:** sezione "Dal blog" in home e link nel footer nascosti a zero articoli. **Solo codice, non verificato dal vivo:** prodotti dell'articolo |
| File | `hyper/sections/featured-blog.liquid`, `hyper/sections/main-article.liquid`, `hyper/templates/index.json` (sezione `blog`, "Dal blog"), `hyper/locales/*.json` |
| Prodotti nell'articolo | Metafield articolo `custom.prodotti` (lista di riferimenti prodotto, da creare: script delle definizioni, fase 4). Mostrati solo prodotti disponibili con prezzo > 0; nulla senza dati |
| Prove | Blog con 0 articoli: sezione home non renderizzata (nell'editor restano i segnaposto per configurarla); link "Blog" del footer assente |
| Non verificato | Passaggio a 1 e più articoli, articoli programmati e tipo del JSON-LD dell'articolo: creare articoli scriverebbe dati condivisi. Da provare nel collaudo dei contenuti |
| Ripristino | `git revert` |

## D12 · Prezzo minimo "da X €"

| | |
|---|---|
| Stato | **Implementato**. Calcolo verificato sui dati reali (sola lettura); visualizzazione testata nel caso "valore assente". Visualizzazione con valore presente **non verificata** (richiede di scrivere metafield) |
| File | `docs/mistercucina/scripts/collection-min-price.py`, `hyper/snippets/mc-collection-from-price.liquid`, `hyper/snippets/collection-cards-item.liquid` (card reparti e categorie), `hyper/sections/slideshow.liquid` (hero, campo "«da X €» dalla collezione"), `hyper/config/settings_schema.json` ("Validità del prezzo minimo", 48 h), `tests/scripts/test_collection_min_price.py` |
| Regola | Variante di un prodotto attivo pubblicato sull'Online Store, fisica, non servizio, non fuori produzione, prezzo > 0, **stock tracciato > 0**. Le prenotazioni a stock zero sono escluse: vendibile non significa disponibile. Formato `money` di Shopify; nessun prezzo manuale |
| Aggregato | Calcolato fuori dal browser nei metafield di collezione `mc.prezzo_min_disponibile` e `mc.prezzo_min_aggiornato`. Aggiornamento dopo ogni sincronizzazione catalogo e almeno una volta al giorno. Senza valore, o con valore più vecchio della validità impostata, la dicitura **non compare**: un minimo vecchio potrebbe non esistere più |
| Prove | Calcolo reale: 106 collezioni, **42 con un minimo**, 64 senza prodotti fisici in stock (nessuna dicitura), **36 con il minimo oltre la prima pagina** (motivo del calcolo lato server). Test unitari sintetici 5/5: variante non prima più economica, stock 0, stock non tracciato, servizi, prezzo 0, bozza, non pubblicato, fuori produzione. Anteprima: nessun "da X €" senza metafield |
| Anomalia dati | "Macchine da caffè": minimo 3,40 € (capsule incluse dalla regola della collezione); "Piccoli elettrodomestici": idem. Da correggere nelle regole delle collezioni o con una categoria esclusa |
| Ripristino | non eseguire più lo script ed eliminare i metafield (lo script li rimuove quando non c'è un minimo) |

## Test della fase

| Test | Esito |
|---|---|
| Theme Check | 0 errori, 380 avvisi (come prima) |
| Preflight / validatore JSON | 0 errori |
| Controlli dal vivo (`evidenze/02-contenuti/controlli-fase2.json`) | 24 controlli: 23 superati, 1 falso positivo spiegato sopra |
| Test unitari del prezzo minimo | 5/5 |

## Configurazioni mancanti (dal cliente o dall'admin)

- Codice e app Feedaty; conferma di scala e provenienza delle recensioni prodotto.
- Testi delle pagine e delle policy (tracce in `docs/mistercucina/pagine/`).
- Esecuzione autorizzata di: creazione delle bozze; menu dopo il go-live; definizioni dei metafield (`custom.prodotti`, `mc.prezzo_min_*`) e pianificazione di `collection-min-price.py`.
- Regole delle collezioni "Macchine da caffè" e "Piccoli elettrodomestici" (capsule).
