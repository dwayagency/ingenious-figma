# 17 · Test funzionali

Matrice dei flussi commerciali e di come sono verificati. I risultati delle esecuzioni sono in **24-E2E-TEST-REPORT**.
Gli scenari dei servizi sono dettagliati in **10**.

## 1. Suite

| Suite | File | Cosa tocca | Dati |
|---|---|---|---|
| Richiesta fattura (unit) | `shopify/invoice-request/tests/*.test.*` | validazione di CF e P.IVA, stato del form, chiamata VIES (simulata) | nessun accesso allo store |
| Contratto middleware | `tests/contract/order-lines.test.mjs` | parser di riferimento delle righe ordine, servizi, sconti, totali | fixture anonimizzata `fixtures/order-create-mc.json` |
| E2E storefront | `tests/e2e/storefront.test.mjs` (A–C, E, G) | home, header, footer, collezioni, PDP, ricerca, 404, navigazione | tema di anteprima, sola lettura |
| E2E servizi | `tests/e2e/services.test.mjs` | collegamento servizi / Garanzia+ nel carrello | carrello della sessione di test, svuotato a fine test |
| E2E checkout | `tests/e2e/checkout.test.mjs` (F1) | carrello → pagina di checkout Shopify | si ferma prima di indirizzo, email e pagamento |

**Regole della suite E2E**
- Nessun ordine, nessuna email, nessun invio di newsletter o del modulo contatti.
- Nessuna modifica a prodotti o sconti.
- Lavora sempre sul tema indicato in `MC_THEME_ID` (default: anteprima `201294348670`) e verifica `Shopify.theme.id`.
- Distanzia le richieste (`MC_MIN_GAP_MS`, default 2,5 s) e attende in caso di 429.

## 2. Matrice

| Flusso | Verifica automatica | Verifica manuale richiesta prima del go-live |
|---|---|---|
| Home: rendering, nessun errore Liquid, nessuno scroll orizzontale | A1 | — |
| Navigazione dal menu senza perdere il tema | A2 | — |
| Header: ricerca, carrello, voci senza collezioni vuote | A3 | — |
| Footer: email reale, social solo con URL, copyright IT | A4 | — |
| Nessuna promozione o recensione demo | A5 | — |
| "Offerte per te" rispetta la validità di CUCINA30 | A6 | dopo il 14/01/2027 il codice deve sparire |
| Header mobile, drawer con Esc | A7 | iOS Safari (BUG-043) |
| Collezione: filtri, ordinamento, "mostra altri" | B1 | — |
| Collezione vuota | B2 | — |
| PDP: prezzo "x,xx €", SKU, galleria, specifiche, carrello | C1 | — |
| PDP senza documenti / recensioni | C2 | con i metafield caricati: link etichetta / EPREL visibili (BUG-001) |
| PDP mobile con accordion | C3 | — |
| Ricerca: risultati, nessun risultato, servizi esclusi | E1 | — |
| Ricerca per SKU e per marca | E2 | — |
| Ricerca predittiva da tastiera | E3 | — |
| 404 in italiano con stato 404 | G1 | — |
| Navigazione indietro | G2 | — |
| Nessun errore JS | G3 + test finale dei servizi | — |
| Servizi e Garanzia+ (scenari 1–20) | `services.test.mjs`, contratto | regole di quantità e sconto (10 §5) |
| Carrello → checkout | F1 | — |
| Indirizzo, tariffe, codice sconto al checkout | — | **ordine di prova autorizzato** (BUG-004) |
| Pagamento e conferma | — | **ordine di prova autorizzato** |
| Ordine → middleware | contratto (fixture) | ordine di prova ricevuto dal middleware (14) |
| Richiesta fattura nel carrello | unit (18 test) | una prova sul checkout reale |
| Newsletter e contatti | — | invio di prova con un indirizzo aziendale autorizzato |
| Account cliente | — | piattaforma Shopify (nuovi account clienti) |
