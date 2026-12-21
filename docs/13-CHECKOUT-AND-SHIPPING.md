# 13 · Checkout e spedizioni

## 1. Configurazione letta (Admin API, 2026-12-21, sola lettura)

**Profilo di spedizione:** "General profile" (default), che copre tutte le varianti. API: `productVariantsCount` = 500, valore che l'API limita.

**Gruppo di location del profilo:** INGENIOUS APPLIANCE S.R.L. (Roma), TECHNOHIT. Lo store ha **5 location** che evadono ordini online (07).

| Zona | Paesi | Metodo | Tariffa | Condizione |
|---|---|---|---|---|
| Italia | IT | Standard | **7,00 €** | nessuna |
| Italia | IT | Standard | **0,00 €** | totale ordine **≥ 55,00 €** |
| UE (Unione Europea) | 26 paesi UE (AT, BE, BG, CY, CZ, DE, …) | Standard Internazionale | 14,99 € | nessuna |
| Internazionale | AE, AU, CA, CH, GB, HK, IL, JP, KR, MY, NO, NZ, SG, US | Standard | 19,99 € | nessuna |

Il dump completo è in `docs/rc/data/delivery-profiles.json` (rigenerabile con `inventory.py`).

## 2. Matrice dei casi

| Caso | Comportamento atteso dalla configurazione | Rischio | Stato |
|---|---|---|---|
| Un elettrodomestico ≥ 55 € in Italia | spedizione 0 € | Frigoriferi fino a 204 kg spediti gratis senza distinzione | **Da confermare** (decisione commerciale) |
| Più elettrodomestici voluminosi | 0 € (la tariffa non dipende da peso o numero colli) | Costo reale non coperto | Da confermare |
| Solo servizi o Garanzia+ | Non richiedono spedizione (`requiresShipping: false`): nessuna tariffa | Corretto | VERIFICATO (dati prodotto) |
| Servizi nel carrello | **Peso 0**: non pesano sul peso fisico. **Ma** il loro prezzo conta nella soglia dei 55 € | Un piccolo elettrodomestico da 40 € + un servizio da 20 € supera la soglia | Da confermare |
| Prodotti senza peso (31) | Nessun effetto sulle tariffe attuali (non a peso); peso mancante verso corrieri e middleware | Medio | 08 |
| Spedizione UE / internazionale | Le zone esistono, ma il mercato attivo è **solo Italia** e i testi del sito parlano di consegna in Italia | Incoerenza | **Da confermare**: disattivare le zone o i mercati non serviti |
| Consegna al piano | Servizio a pagamento (10 €) aggiunto come riga a sé, non come tariffa di spedizione | Il prezzo per ordine o per articolo non è definito (10) | Da confermare |
| Coupon CUCINA30 + spedizione | Combinabile con sconti spedizione; il 30% non riduce la tariffa | — | Da verificare al checkout |
| Ordine minimo | Nessuno configurato | — | — |

## 3. Checkout: fin dove si è arrivati

| Passo | Stato | Note |
|---|---|---|
| Carrello → "Procedi al checkout" | **IMPLEMENTATO DA VERIFICARE**: test automatico F1 pronto (`tests/e2e/checkout.test.mjs`) ma non completato per il rate limit dello store (24 §3); da verificare con l'ordine di prova | Atteso: apre il checkout Shopify con righe, quantità e prezzi uguali al carrello |
| Righe servizio nel checkout | IMPLEMENTATO DA VERIFICARE (F1, vedi 24) | Proprietà "Abbinato a" visibile; `_mc_*` nascoste, come da regola Shopify per le proprietà con `_` |
| Inserimento indirizzo, tariffe | **Non eseguito** | Creerebbe checkout abbandonati con dati in uno store condiviso: le tariffe sono state verificate dalla configurazione (sopra) |
| Codice sconto al checkout | **Non eseguito** | Richiede un'email per l'uso "una volta per cliente"; da fare con un ordine di prova autorizzato |
| Pagamento di test, conferma ordine | **BLOCCATO**: nessun gateway di test autorizzato; i gateway attivi non sono leggibili con questi permessi | Serve il Bogus Gateway (store di sviluppo) o Shopify Payments in modalità test, con autorizzazione |
| Trasmissione al middleware | **BLOCCATO DA INTEGRAZIONE ESTERNA** (14) | Contratto e fixture pronti |

**Imposte:** prezzi IVA inclusa; IVA non applicata alla spedizione (`taxShipping: false`). La correttezza fiscale della spedizione va confermata dal commercialista.

**Piano:** Development. Per ricevere ordini reali servono un piano a pagamento e la rimozione della password.
