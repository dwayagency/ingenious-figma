# Fase 5/5 · Verifica finale e preparazione al rilascio

Data: 22/12/2026.

**Repository**
- Branch locale `mc-fase1-globali`, con commit locali **non pubblicati**:
  - `28a4d6a`, `2f3066e` (fase 1);
  - `4dd8bf0` (fase 2);
  - `9de9d2e` e successivi (fasi 3–5).
- Base: `mc-release-candidate` (bozza dwayagency/ingenious-figma#1), che contiene `template-shopify-mistercucina`.

**Tema e store**
- Tema di prova «MC · Anteprima sviluppo (Claude)» `201294348670`, verificato `UNPUBLISHED` prima di ogni
  caricamento.
- MAIN `200419869054` («ingenious-figma/tema-mc-installabile»): non toccato.
- Store `mistercucina-azh6x0ib`: piano **Development** (non Plus), valuta EUR, unità di peso kg.

**Catena di rilascio**
- `template-shopify-mistercucina` (`68803f5`) → workflow `sync-hyper-installable` → `tema-mc-installabile` (`335282c`,
  ultimo sync del 21/12 alle 16:23 UTC).
- Dopo l'ultimo sync **non ci sono commit del Theme Editor**, quindi nessun JSON dell'editor da preservare.

Ho riletto i quattro report e ho verificato direttamente repository e anteprima.

**Stati usati nel report:**
- **OK-T**: implementato e testato nel browser sull'anteprima.
- **OK-L**: solo test locale o sintetico.
- **PRES**: già presente, verificato.
- **BLOC**: bloccato da accesso, dato o funzione mancante.
- **NV**: non verificato.

## 0. Prove nel browser di questa fase

| Prova | Esito |
|---|---|
| Fase 3 (`tests/e2e/mc-p3check.cjs`, 1440 px) | **14/14 superati** (`evidenze/03-catalogo/p3check-browser.txt`) |
| Fase 4 (`tests/e2e/mc-p4check.cjs`) | **BLOCCATO**: Cloudflare applica una verifica anti-bot (`Cf-Mitigated: challenge`, HTTP 429) a tutte le richieste di questa macchina verso la vetrina (`/`, `/password`, `/products.json`). Prima del blocco, l'aggiunta con servizi era partita, ma `/cart.js` ha risposto sempre 429 |
| Confronto visivo a 360/390/768/1024/1440/1920 px, menu, ricerca, collezione, prodotto, blog, pagina informativa, carrello vuoto/pieno, mini-carrello, tastiera ed Escape, SEO nel DOM (`tests/e2e/mc-p5audit.cjs`) | **BLOCCATO** per la stessa causa: **nessuna schermata nuova prodotta**. Le ultime prove visive valide sono quelle delle fasi 1 e 2 (390/1920 px, `evidenze/01-globali/`, `evidenze/02-contenuti/`) e della RC (18 larghezze, `docs/audit/screenshots/`), precedenti alle modifiche delle fasi 3–5 |

I test non sono stati disattivati né considerati superati. Vanno rieseguiti da una rete non bloccata:

```bash
MC_STORE_PASSWORD=<password vetrina> MC_SHOTS_DIR=./shots node tests/e2e/mc-p4check.cjs p4.json
```

```bash
MC_STORE_PASSWORD=<password vetrina> node tests/e2e/mc-p5audit.cjs ./shots
```

## 1. Le 53 decisioni

Nel repository non esiste un registro D01–D53 separato. Requisiti e codici vengono dai prompt delle fasi 1–4.

Quando un prompt raggruppa più codici in un solo requisito (per esempio D20–D22, D25–D28), ogni riga riporta lo stesso
requisito di gruppo: non ho inventato una ripartizione tra codici.

| D | Requisito | Atteso | Osservato | Prova | File | Stato | Dipendenza |
|---|---|---|---|---|---|---|---|
| D01 | Ricerca predittiva e header mobile | logo centrato, ricerca nativa | logo a 195/390 px, ricerca predittiva Hyper | 01 § D01, screenshot | `mc-hyper.css` | OK-T | — |
| D02 | Menu topbar | link validi, niente pagine inesistenti | link vuoti nascosti; menu condiviso non modificato | 01 § D02 | `mc-link-empty.liquid`, `menus/mc-topbar.py` | OK-T (tema) · BLOC (menu condiviso, dopo il go-live) | operatore |
| D03 | Social | solo URL validi | 5 reti, URL controllati | 01 § D03 | `social-icons.liquid` | OK-T | URL del cliente |
| D04 | Feedaty e recensioni | nessuna recensione finta; feed reale solo se confermato | demo rimosse, stelle disattivate (`mc_reviews_confirmed`=false), punti di integrazione pronti | 02 § D04, § 2 qui | `card-product`, `mc-pdp-info-block`, `index.json` | OK-T (pulizia) · BLOC (codice Feedaty, elenco app ACCESS_DENIED) | Feedaty |
| D05 | Barra promo programmabile | data di inizio e fine, pausa | 20/20 server, transizioni live | 01 § D05 | `mc-schedule.liquid`, `scrolling-promotion` | OK-T | — |
| D06 | Newsletter configurabile | titolo, testo e percentuale da editor | `mc-newsletter-promo` | 02 § D06–D07 | `newsletter.liquid`, `footer.liquid` | OK-T | — |
| D07 | Promozione inizialmente disattivata; «Offerte per te» programmabili | nessun «-10%»; CUCINA30 non pubblicizzato | promozione off; blocco codice `disabled`; sezione `promo` disabilitata | 01, 02, § 2 qui | `overlay-group.json`, `index.json` | OK-T | — |
| D08 | «Offerte per te» | programmazione, scheda nascosta a zero offerte | `data-mc-empty` | 01 § D07–D08 | `spotlight-picks.liquid` | OK-T | — |
| D09 | Contatti nel footer | solo dati verificati, Maps/WhatsApp | email e città verificate; telefono, orari e WhatsApp vuoti | 01 § D09 | `multicolumn-icon.liquid` | OK-T · BLOC (dati del cliente) | cliente |
| D10 | Pagine in bozza | template modulari, nessuna pagina duplicata | template `page.info`, `page.faq` testati con `?view=`; pagine non create | 02 § D10 | `pagine/pagine-e-menu.py` | OK-T (template) · BLOC (creazione = dati condivisi; testi legali del cliente) | cliente/legale |
| D11 | Blog | archivio, correlati, nascosto a 0 articoli | richiami nascosti a 0 articoli; prodotti dell'articolo solo codice | 02 § D11 | `featured-blog`, `main-article` | OK-T (0 articoli) · NV (1+ articoli: nessun articolo esistente) | contenuti |
| D12 | «Da X €» = minimo reale | valore aggregato, nascosto se manca o è vecchio | calcolo reale 42/106 collezioni; dicitura nascosta senza metafield | 02 § D12 | `mc-collection-from-price`, `collection-min-price.py` | OK-T (assente) · NV (presente: serve scrivere il metafield) | operatore |
| D13 | Servizio ↔ variante, chiave stabile | stessa configurazione → stessa riga | 12/12 sintetici; browser § 0 | 04 § 1 | `mc-cart-config.js`, `mistercucina.js` | OK-L · NV (browser bloccato, § 0) | validazione server |
| D14 | Struttura della scheda | Figma, nessun box vecchio | invariata; rate Klarna disattivate (vedi § 3) | 03 § D13 | `product.json` | OK-T | — |
| D15 | Quantità per unità, riga o ordine | per unità di default | sintetici; browser § 0 | 04 § 1 | `mc-cart-config.js` | OK-L · NV (browser bloccato, § 0) | metafield `mc.modalita_quantita` |
| D16 | Consegna al piano una volta per ordine | una riga, quantità 1 | sintetici; browser § 0 | 04 § 1 | idem | OK-L · NV (browser bloccato, § 0) | — |
| D17 | Card servizi e dialog | icona, prezzo Shopify, checkbox vuota, dialog accessibile | prezzi 10/15/20/25 € = attesi | 03 § 3 | `mc-pdp-services-block` | OK-T | — |
| D18 | Riconciliazione, orfani, concorrenza | nessun doppio addebito | sintetici (doppio clic, cambio garanzia, accorpamento); browser § 0 | 04 § 1 | `mistercucina.js` | OK-L · NV (browser bloccato, § 0) | validazione server |
| D19 | Compatibilità per categoria + override | esclusione > inclusione > categoria | codice; metafield inesistenti → ramo di default testato | 03 § D13 | `mc-pdp-services-block` | OK-T (default) · NV (override) | definizioni metafield |
| D20 | Tariffe, pesi, eccezioni, supplementi (gruppo D20–D22, D25–D28) | tariffe Shopify invariate; matrice | profilo unico Italia 7 €, 0 € oltre 55 € | 04 § 2 | `spedizioni-sola-lettura.json` | PRES (tariffe) · OK-L (matrice) | — |
| D21 | idem (supplementi per unità/riga/categoria/solo maggiore) | 55/45/35 € negli esempi | specifica 4/4 | `test_shipping_and_preorder.py` | `shipping_rules.py` | OK-L · BLOC (non nativo) | CarrierService/app: costo da verificare |
| D22 | idem (territori: regioni, province, CAP, isole) | zone per provincia; CAP solo se supportato | 110 province nella zona Italia; CAP nelle zone manuali non documentato | `fonti-shopify.md` r. 2 | — | BLOC (CAP/isole minori) | idem |
| D23 | Pesi con precedenza | reale > sostitutivo > categoria > generale | 3.844 con peso, 31 a 0; specifica 7/7 | 04 § 3 | `shipping_rules.py` | OK-L · BLOC (scrittura da Ingenious) | Ingenious |
| D24 | Calcolatore CAP | carrello reale; scheda senza modificare il carrello | browser § 0 | 04 § 6 | `mc-cap-estimator` | NV (browser bloccato, § 0) | — |
| D25 | Gruppo D20–D22, D25–D28: località speciali (Livigno, Campione, ZTL) | solo se identificabili | non identificabili nelle zone manuali | `fonti-shopify.md` | — | BLOC | idem |
| D26 | idem: esclusioni e CSV delle zone | — | esclusione per provincia possibile; CSV non verificato | 04 § 2 | — | NV | operatore |
| D27 | idem: nuova gratuità disattivata | non creata senza approvazione | **non creata** (regola commerciale); gratuità esistente da 55 € segnalata | 04 § 2 | — | BLOC (decisione/configurazione) | cliente |
| D28 | idem: «Ti mancano X €» | solo con regola reale verificabile | non mostrato | 04 § 2 | — | PRES (assenza corretta) | D27 |
| D29 | Diciture di disponibilità | 3 diciture esatte, centralizzate | superate nel browser (scheda, card, carrello) | 03 § 3 | `mc-product-state`, `mc-availability` | OK-T | — |
| D30 | Prenotazione pagata per intero (gruppo D30–D33, D41–D43) | stesso pulsante, CONTINUE | 3.875/3.875 CONTINUE; pulsante uguale | 03 § 3 | — | PRES + OK-T | — |
| D31 | idem (esauriti prenotabili) | stock 0 ordinabile | «Su ordinazione», pulsante attivo | 03 § 3 | — | OK-T | — |
| D32 | idem (spedizioni separate disponibile + su ordinazione) | costi separati prima del pagamento | non garantibile con un solo profilo | 04 § 4 | — | **BLOC (bloccante per il flusso misto)** | cliente/piano |
| D33 | idem (quantità oltre lo stock sulla stessa riga) | una riga, nessun avviso | quantità 5 con stock 1, una riga | 03 § 3 | — | OK-T | evasione manuale |
| D34 | Fuori produzione pubblicato, non acquistabile | nessun acquisto anche nei percorsi rapidi | tema pronto; nessun prodotto marcato | 03 § D34 | vari | OK-L · BLOC (blocco piattaforma: DENY + stock 0 da Ingenious) | Ingenious |
| D35 | Alternative in ordine | 5 passi, stock prima | snippet | 03 § D34 | `mc-discontinued-alternatives` | NV (live: nessun prodotto marcato) | metafield |
| D36 | Contratto Ingenious (gruppo D36–D38) | dati minimi d'ordine | contratto scritto | 04 § 5 | — | BLOC (nessun accesso a Ingenious) | Ingenious |
| D37 | idem (notifica interna al giorno 10) | una sola, idempotente | specifica 3/3 | `preorder_followup.py` | — | OK-L · BLOC | Ingenious |
| D38 | idem (prodotto irreperibile) | caso per l'operatore, niente automatismi | descritto | 04 § 5 | — | BLOC | Ingenious |
| D39 | Stime affidabili (gruppo D29, D39, D40) | nessuna data inventata | solo diciture fisse; nessun dato di fornitore o transito | 03 § D29 | — | PRES (assenza) · BLOC (dati) | Ingenious |
| D40 | idem (incongruenze per gli operatori) | segnalate | 109 incongruenze tra flag Icecat e stock | `simulazione-*.json` | — | OK-L | Ingenious |
| D41 | = D30–D33 | — | — | — | — | come D30–D33 | — |
| D42 | = D30–D33 (nessuna divisione) | — | superata | 03 § 3 | — | OK-T | — |
| D43 | = D30–D33 (evasione manuale) | — | nessuna logica automatica | — | — | PRES | operatore |
| D44 | Requisiti di pubblicazione (gruppo D44–D49) | 10 requisiti | simulazione 63 bozze (senza modello) / 3.834 (con modello) | 03 § D44 | `catalog_rules.py` | OK-L · BLOC (campo «modello» assente) | Ingenious |
| D45 | idem (HTML vuoto, immagini mancanti o danneggiate) | testo vero, guasto transitorio ≠ confermato | test sintetici | `test_catalog_rules.py` | idem | OK-L | Ingenious |
| D46 | idem (catalogo già online) | stessa regola | simulazione su 3.879 | CSV | idem | OK-L | Ingenious |
| D47 | idem (motivi registrati) | sì | colonna «motivi» | CSV | idem | OK-L | — |
| D48 | idem (ripubblicazione solo per bozze automatiche) | tag `mc-auto-draft` / `mc-blocco-manuale` | test sintetici | idem | idem | OK-L | Ingenious |
| D49 | idem (varianti miste) | granularità documentata | lo store non ha varianti | 03 | — | PRES | — |
| D50 | GTIN (gruppo D50, D53) | stringa, 8/12/13/14, cifra di controllo | 0 duplicati / 0 conflitti sul reale | 03 § D50 | `catalog_rules.py` | OK-L · BLOC (middleware) | Ingenious |
| D51 | Servizi e garanzie | titolo, SKU, prezzo, descrizione (+ durata) | 4 servizi **senza SKU**, Garanzia+ senza durata | 03 § D51 | — | OK-L (regola) · BLOC (dati) | operatore |
| D52 | Fuori produzione incompleto → bozza | come gli altri | test sintetico | `test_catalog_rules.py` | — | OK-L | Ingenious |
| D53 | = D50 (unica scheda, nessuna fusione automatica) | contratto | scritto | 03 § D50 | — | BLOC | Ingenious |

## 2. Contenuti

- **Demo rimosse:** testimonianze (Giulia, Marco, Laura, Paolo, Anna, Luca), «Acquisto verificato», «fino al -10%»,
  «da 299 €», «da 1.499 €». Ricerca nei template, nelle sezioni, nelle traduzioni e nella configurazione: **0
  occorrenze**.
- **CUCINA30:**
  - compare solo in blocchi o sezioni **disattivati** (`overlay-group.json` `codice` disabled, `index.json` `promo`
    disabled);
  - lo sconto risulta ACTIVE e **non modificato** (lettura Admin API del 22/12);
  - tariffe invariate.
- **Dati che servono al cliente:**
  - telefono, orari, WhatsApp;
  - testi legali delle pagine;
  - codice Feedaty;
  - SKU dei servizi;
  - campo «modello».

## 3. Correzioni fatte in questa fase

1. **Rate «Klarna, N rate senza interessi»** (blocco `mc_instalments`): **disattivato** in `templates/product.json`.
   - Dall'API non risulta alcun metodo Klarna configurato (wallet: Shop Pay, Apple Pay, Google Pay).
   - L'elenco dei fornitori di pagamento non è leggibile con il token.
   - «Senza interessi» è una promessa commerciale non verificata.
   - Ripristino: riattivare il blocco dal Theme Editor dopo aver confermato Klarna.
2. **CSS ereditato da Horizon:** rimosse 81 regole i cui selettori non compaiono in nessun template, snippet, JSON o
   JS.
   - Esempi: `mc-compare__*`, `mc-btn`, `mc-searchbar`, `mc-hotspot`, `mc-card--in-horizon`.
   - `mistercucina.css` 17,3 → 14,3 kB; `mc-components.css` 16,1 → 7,9 kB.
   - Le classi costruite dinamicamente (`mc-availability--…`, `mc-brand-logo--…`) sono rimaste.
   - I due file restano caricati, perché il 70% delle classi è in uso.

## 4. Qualità e SEO

| Controllo | Comando | Esito |
|---|---|---|
| Theme Check | `node scripts/run-theme-check.cjs hyper --fail-level=error` | 0 errori, 379 avvisi (base 380) |
| Validatore JSON/Liquid | `val.py` | 0 |
| Preflight | `python3 scripts/theme_preflight.py hyper` | 0 errori, 0 avvisi |
| Unit test carrello | `node --test tests/contract/cart-config.test.mjs` | 12/12 |
| Browser fase 3 | `node tests/e2e/mc-p3check.cjs` | 14/14 |
| Browser fase 4 e audit visivo | `mc-p4check.cjs`, `mc-p5audit.cjs` | **bloccati** (Cloudflare) |
| Unit test catalogo | `python3 -m unittest tests/scripts/test_catalog_rules.py` | 13/13 |
| Spedizioni e follow-up | `python3 -m unittest tests/scripts/test_shipping_and_preorder.py` | 10/10 |
| Prezzo minimo | `python3 -m unittest tests/scripts/test_collection_min_price.py` | 5/5 |
| Fattura | `node --test shopify/invoice-request/tests/*.test.*` | 18/18 |

**Dati strutturati:**
- Product: una sola volta, in `main-product`.
- BlogPosting: da `article | structured_data` in `main-article`.
- Organization e WebSite (con SearchAction) in `header`.
- Nella homepage `featured-product` aggiungerebbe un Product, ma la sezione non è usata in `index.json`.
- Nessun aggregateRating: le recensioni non sono confermate.

**Indicizzazione:**
- `noindex` solo su carrello e 404;
- canonical da `canonical_url`;
- i fuori produzione restano indicizzabili.

**Bozze massive:** mettere in bozza 63 prodotti rende 404 i loro URL. Servono redirect mirati solo verso le
alternative scelte, non redirect generici. Con il requisito «modello» si arriverebbe a 3.834 bozze, e il sito
diventerebbe vuoto.

**Listener e ricaricamento delle sezioni:**
- `mistercucina.js` registra i listener una sola volta, sul `document`;
- gli elementi custom sono definiti con controllo `customElements.get`;
- la ricarica di una sezione nel Theme Editor non duplica i listener.

**Peso degli asset (rispetto a `273d8e1`):**
- JS: `mistercucina.js` 22,2 → 35,7 kB, più `mc-cart-config.js` 6,4 kB;
- CSS: complessivamente −4,6 kB.

## 5. Problemi

### Bloccanti

| # | Problema | Riproduzione | Natura |
|---|---|---|---|
| B1 | Il collegamento prodotto ↔ servizio è garantito solo dal tema | `POST /cart/add.js` con il solo servizio Installazione (variante pubblicata, `requiresShipping:false`): nessuna regola server lo impedisce. Esito previsto: accettato. **Da confermare**, controllo incluso in `mc-p4check.cjs`, non eseguito per il blocco | Function (app custom = Plus; app pubblica: costo da verificare) **oppure** validazione in Ingenious |
| B2 | Checkout, ordine e import Ingenious mai provati | nessun negozio isolato per gli ordini di prova | accesso mancante (ambiente isolato) |
| B3 | Fuori produzione acquistabile via API | marcare un prodotto e fare `POST /cart/add.js` | Ingenious (DENY + stock 0) |
| B4 | Spedizioni separate disponibile / su ordinazione | ordine misto: una sola tariffa | piano Shopify / decisione |
| B5 | Il requisito «modello» manderebbe in bozza tutto il catalogo | simulazione `--require-model` | Ingenious (campo dati) |

### Importanti

- I 4 servizi non hanno SKU.
- 31 varianti hanno peso 0.
- 109 incongruenze tra flag Icecat e stock.
- La gratuità da 55 € è da confermare.
- Testi legali delle pagine assenti.
- Feedaty non integrato.

### Minori

- Avvisi di Theme Check ereditati da Hyper (379).
- Le griglie collezione con prodotti fuori produzione mostrano qualche card in meno per pagina.

## 6. Sequenza di rilascio (per un operatore autorizzato, **da non eseguire ora**)

1. **Snapshot.**
   - Duplicare il tema MAIN dall'admin.
   - Esportare i JSON del tema (`settings_data`, `templates/*`, `sections/*-group.json`, `locales`).
   - Esportare con Admin API: prodotti, metafield `mc.*`, menu `mc-topbar`, sconti, profili di spedizione (gli script
     di sola lettura sono in `docs/mistercucina/scripts`).
2. **Branch e workflow.**
   - Revisione della PR da `mc-fase1-globali` (da pubblicare) verso `mc-release-candidate`, poi verso
     `template-shopify-mistercucina`.
   - CI `validate` verde.
   - Controllare che `tema-mc-installabile` non abbia commit dell'editor dopo `335282c`. Se li ha, lo script di sync
     fa un merge a 3 vie e si ferma in caso di conflitti.
3. **JSON dell'editor.** Confrontare `hyper/templates/*.json` con i JSON scaricati dal MAIN. Il sync conserva le
   modifiche dell'editor; i conflitti vanno risolti a mano.
4. **Scritture globali, separate e reversibili, ciascuna prima su un campione:**
   1. definizioni dei metafield (`metafield-definitions.py --apply`);
   2. `collection-min-price.py --apply`;
   3. pagine e menu (`pagine-e-menu.py`, dopo l'approvazione dei testi);
   4. `mc-topbar.py --apply`.
5. **Campione isolato.** Su un negozio di sviluppo separato: ordine di prova con 2 configurazioni, consegna al piano e
   prodotto su ordinazione. Leggere `customAttributes` dell'ordine e l'import Ingenious.
6. **Merge e sync.** Il workflow `sync-hyper-installable` aggiorna `tema-mc-installabile`, cioè il MAIN.
7. **Verifiche dopo il rilascio:**
   - `tests/e2e` con `MC_MIN_GAP_MS=20000`;
   - `p3check` e `p4check`;
   - Search Console: pagine 404 nuove.
8. **Ripristino.**
   - Codice: `git revert` più sync, oppure pubblicare il duplicato del tema fatto al punto 1.
   - Dati: le opzioni `--restore` degli script e la cancellazione delle definizioni create, con i valori conservati.

## 7. Giudizio

| Ambito | Giudizio | Motivo |
|---|---|---|
| Tema | **GO CONDIZIONATO per l'anteprima, NO GO per il MAIN finché non si ripetono le prove nel browser** | Theme Check 0 errori, test unitari verdi, fase 3 14/14 nel browser. Il carrello con servizi (codice nuovo in fase 4) e il confronto visivo a 6 larghezze **non sono verificati** nel browser (§ 0): non dichiaro pronto un flusso che non ho potuto provare |
| Catalogo | **NON PRONTO per regole automatiche**; pronto il solo rendering | transizioni, GTIN e blocco dei fuori produzione dipendono da Ingenious; campo «modello» assente; servizi senza SKU |
| Checkout | **NO GO** | checkout, ordine e import mai verificati (B2); collegamento servizi non vincolante lato server (B1); flusso misto bloccato (B4). Il percorso può perdere associazioni tra prodotti e servizi o accettare servizi orfani, quindi la raccomandazione di rilascio di questo percorso è bloccata |
