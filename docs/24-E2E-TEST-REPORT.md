# 24 · Report dei test end-to-end

Data: 2026-12-21. Tema sotto test: anteprima `201294348670`. La suite verifica `Shopify.theme.id` a ogni pagina.
Browser: Chromium (Playwright), l'unico disponibile nell'ambiente.
Log TAP in `docs/rc/e2e/`.

## 1. Condizioni di esecuzione

Lo store di sviluppo è dietro Cloudflare e ha risposto **HTTP 429 con challenge** per lunghi periodi:
- dalle 17:15, scatenato dall'audit Lighthouse in parallelo a un crawl;
- poi a ogni raffica di traffico, anche di poche pagine, perché una pagina del tema carica circa 400 risorse dallo stesso host.

Per renderla eseguibile, la suite ora:
- distanzia le navigazioni (`MC_MIN_GAP_MS`, 3–20 s);
- non scarica immagini, font e media (`MC_E2E_FULL=1` li riattiva);
- ritenta con backoff (login, pagine, JSON);
- **fallisce con un messaggio esplicito** se il 429 persiste, invece di proseguire su una pagina di blocco.

Un test interrotto dal 429 **non è contato come superato**. Viene rieseguito da solo con `--test-name-pattern` quando il
blocco finisce.

## 2. Risultati

### Unit e contratto (nessun accesso allo store)

| Suite | Esito |
|---|---|
| Richiesta fattura (`shopify/invoice-request/tests`) | **18/18** |
| Contratto middleware (`tests/contract`) | **6/6** |

### Servizi e Garanzia+ (`services.test.mjs`): **13/13 superati**, sommando le esecuzioni

| Test | Scenari (10) | Esito | Esecuzione |
|---|---|---|---|
| 1 · prodotto senza servizi | 1 | superato | run 4 (dopo due interruzioni per 429) |
| 2–3 · un servizio e Garanzia+, chiave unica | 2, 3 | superato | run 2 |
| 4 · due prodotti, stesso servizio | 4 | superato | run 2 |
| 5 · stesso prodotto due volte, servizi diversi | 5 | superato | run 2 |
| 8 · rimozione dell'elettrodomestico | 8 | superato | run 2 |
| 9 · rimozione di un solo servizio | 9 | superato | run 2 |
| 6–7 · quantità dell'elettrodomestico | 6, 7 | superato: documenta che oggi i servizi **non** seguono la quantità (regola aperta, BUG-030) | run 3 (in run 2: 429) |
| 12 · errore nell'aggiunta dei servizi | 12 | superato: l'elettrodomestico resta, messaggio visibile | run 3 |
| 18 · pagina di un servizio | 18 | superato | run 3 |
| 19 · servizio orfano | 19 | superato | run 2 |
| 13 / 20 · reload e nuova pagina | 13, 20 | superato | run 2 |
| 14 · doppio clic | 14 | superato | run 3 |
| nessun errore JS | — | superato | run 2 e run 3 |

**Difetti trovati nei test (non nel tema) e corretti durante la run 2**
- **Test 12:** intercettava `**/cart/add.js`, ma il tema aggiunge al carrello su `routes.cart_add_url` (`/cart/add`). L'errore
  quindi non veniva mai simulato. Ora intercetta entrambe le forme.
- **Test 14:** il selettore del pulsante trovava anche quello della barra di acquisto fissa (strict mode). Ora usa il primo
  pulsante, quello del box di acquisto.
- **Test 18:** contava 2 note perché anche il quick view nascosto renderizza lo stesso prodotto. Ora conta solo la nota visibile.
- **Helper `cart()`:** scartava `/cart.js` perché Shopify lo serve come `text/javascript`. Ora fa il parse del corpo.

### Storefront (`storefront.test.mjs`): **18/18 superati**

Run 2 (20:17–20:30, una navigazione ogni 20 s): 17/18. Il test A6 è stato corretto e rieseguito da solo (20:33): superato.

| Test | Esito |
|---|---|
| A1 home: tema corretto, nessun errore Liquid, nessuno scroll orizzontale | superato |
| A2 navigazione dal menu mantiene il tema | superato |
| A3 header: segnaposto ricerca, carrello, nessuna voce verso collezioni vuote | superato |
| A4 footer: email reale, social solo con URL, copyright italiano, nessun link al blog vuoto | superato |
| A5 nessuna promozione o recensione demo | superato |
| A6 "Offerte per te" mostra CUCINA30 solo nella finestra di validità | superato (rerun) |
| A7 header mobile: ricerca, drawer che si chiude con Esc | superato |
| B1 collezione: prodotti, filtri, ordinamento, "mostra altri" | superato |
| B2 collezione vuota: stato vuoto in italiano, HTTP 200 | superato |
| C1 PDP: titolo, prezzo "x,xx €", SKU, galleria, tab specifiche, pulsante attivo | superato |
| C2 PDP senza documenti / recensioni: link e stelle nascosti | superato |
| C3 PDP mobile: accordion, nessuno scroll orizzontale | superato |
| E1 ricerca: risultati, nessun risultato, servizi esclusi | superato |
| E2 ricerca per SKU e per marca | superato |
| E3 ricerca predittiva da tastiera, senza servizi | superato |
| G1 404 in italiano con stato 404 | superato |
| G2 navigazione indietro | superato |
| G3 nessun errore JS | superato |

**Difetto del test A6 (non del tema):** cercava "CUCINA30" nel testo della linguetta, ma il blocco sconto di Hyper mostra
titolo e pulsante "Copia" e tiene il codice nell'attributo `data-copy-value`. Ora il test verifica l'attributo. Nella
finestra di validità il blocco c'è. Il comportamento fuori finestra è implementato in `spotlight-picks.liquid`, ma dal vivo
si potrà osservare solo dopo il 14/01/2027 (IMPLEMENTATO DA VERIFICARE).

### Checkout (`checkout.test.mjs`)

Vedi §3.

## 3. Checkout (F1): **non verificato, bloccato dal rate limit**

Sei tentativi tra le 19:35 e le 21:35, con 3–20 s tra le navigazioni e pause di 15–20 minuti fra un tentativo e l'altro.

| Tentativo | Dove si è fermato |
|---|---|
| 1, 2, 3 (19:35, 20:01, 20:34) | `products.json` → 429 subito dopo il login |
| 4 (20:47) | prodotto aperto (200), servizio selezionato, aggiunta eseguita: nel carrello **1 riga invece di 2**. Sospetto: la seconda richiesta (servizio), partita dalla pagina e non distanziata dal test, ha ricevuto 429; con quella versione del test non è dimostrabile |
| 5 (20:53) | pagina collezione → 429 |
| 6 (21:26) | prodotto aperto (200), aggiunta eseguita, poi `/cart.js` → 429 fino alla fine dei tentativi |

**Dopo il tentativo 4 il test è stato reso diagnostico:** se le righe sono meno di 2 riporta il messaggio d'errore mostrato
dal tema. Nel tentativo 6 non si è arrivati a quel punto.

**Perché non è considerato un difetto del tema.** La stessa aggiunta elettrodomestico + servizio (stesso prodotto, stesso
servizio) è superata nei test dei servizi 2–3, 4, 5 e 14, con il collegamento verificato sul carrello.

**Stato: BLOCCATO** (rate limit dello store di sviluppo). Il passaggio al checkout Shopify e la visibilità di
"Abbinato a" nel checkout restano **IMPLEMENTATO DA VERIFICARE**: vanno verificati durante l'ordine di prova autorizzato (28).

## 4. Come rieseguire

```bash
MC_STORE_PASSWORD=<password> MC_MIN_GAP_MS=20000 node --test --test-concurrency=1 tests/e2e/*.test.mjs
```

```bash
MC_STORE_PASSWORD=<password> node --test --test-name-pattern="^12 ·" tests/e2e/services.test.mjs
```

- `MC_E2E_DEBUG=1` stampa lo stato HTTP di ogni navigazione.
- Non eseguire la suite insieme a Lighthouse o a crawler: il blocco Cloudflare dura 10–40 minuti.
