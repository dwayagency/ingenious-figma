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

### Checkout (`checkout.test.mjs`) e storefront (`storefront.test.mjs`)

Vedi §3.

## 3. Checkout e storefront

_In esecuzione al momento della stesura: questa sezione viene aggiornata con l'esito reale._

## 4. Come rieseguire

```bash
MC_STORE_PASSWORD=<password> MC_MIN_GAP_MS=20000 node --test --test-concurrency=1 tests/e2e/*.test.mjs
```

```bash
MC_STORE_PASSWORD=<password> node --test --test-name-pattern="^12 ·" tests/e2e/services.test.mjs
```

- `MC_E2E_DEBUG=1` stampa lo stato HTTP di ogni navigazione.
- Non eseguire la suite insieme a Lighthouse o a crawler: il blocco Cloudflare dura 10–40 minuti.
