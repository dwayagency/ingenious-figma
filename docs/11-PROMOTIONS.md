# 11 · Promozioni e sconti

Verifica del 2026-12-21: configurazione letta dall'Admin API (`discountNodes`), contenuti letti da `templates/index.json`, `sections/header-group.json` e `sections/overlay-group.json`. **Nessuno sconto è stato modificato.**

## 1. Sconti configurati nello store

**CUCINA30** · `gid://shopify/DiscountCodeNode/2499461251454`

| Campo | Valore |
|---|---|
| Titolo | "CUCINA30 · -30% (Ultima occasione)" |
| Stato | ACTIVE |
| Inizio | 2026-12-20T23:00:00Z = **21/12/2026 00:00** ora di Roma (fuso dello store: Europe/Rome) |
| Fine | 2027-01-14T22:59:59Z = **14/01/2027 23:59:59** ora di Roma |
| Valore | 30% |
| Applicabilità | **Tutti gli articoli** (`AllDiscountItems`), quindi anche **servizi e Garanzia+** |
| Limiti | una volta per cliente; nessun limite totale; nessun requisito minimo |
| Combinabilità | no con sconti prodotto o ordine; **sì con sconti spedizione** |
| Utilizzi | 0 |

Sconti automatici: **nessuno**. Altri codici: **nessuno**.

**Da confermare con il cliente:** lo sconto del 30% si applica anche ai servizi e a Garanzia+. È coerente con "tutti i prodotti", ma è una scelta economica da confermare (16).

## 2. Contenuti promozionali del tema

| Contenuto (dove) | Prima | Offerta reale? | Intervento | Stato |
|---|---|---|---|---|
| Barra promo in alto (header-group › `promo`) | "Promo Bosch -50%", "Black Week: fino al -30% sul lavaggio", "Estensione garanzia 1 anno gratuita" | **No**: nessuno sconto Bosch, nessuna Black Week, nessuna estensione gratuita | Sostituiti con fatti verificabili: "Consegna al piano, installazione e ritiro dell'usato su richiesta", "Garanzia+: 3 anni di protezione in più", "Oltre 3.000 elettrodomestici delle migliori marche" (3.040 prodotti pubblicati) | COMPLETATO (anteprima) |
| Hero slide 1 | "Cucine a libera installazione…" | La collezione ha 0 prodotti | "Forni, piani cottura, cappe e frigoriferi…" | COMPLETATO |
| Hero slide 2 | "NOVITÀ · Piani a induzione" | "Novità" non verificabile | "COTTURA · Piani a induzione" | COMPLETATO |
| Hero slide 3 | "Fino al -30% sui forni · da 299 €" | Il forno pubblicato più economico costa **58 €**; il -30% dipende dal codice e scade | "Forni da incasso · Multifunzione, a vapore e combinati microonde" | COMPLETATO |
| Hero slide 4 | "Macchine caffè da incasso · da 1.499 €" | **Nessuna macchina da caffè da incasso pubblicata** | "Macchine da caffè · Espresso, automatiche, a capsule e cialde" | COMPLETATO |
| Secondo bottone di tutte le slide | "Vedi le offerte" → `/collections/all` | Nessuna collezione offerte | "Tutti i prodotti" | COMPLETATO |
| Coupon home (`promo`) | "Fino al -30% sui più venduti…", CUCINA30, "Scade tra…" | Sì (CUCINA30) | Invariato: il banner sparisce da solo alla data di fine (`mc_expiry`, fase precedente) | VERIFICATO |
| Linguetta "Offerte per te" | CUCINA30, Garanzia+ 3 anni a 25 €, servizi da 10 € | Sì (codice e prezzi reali) | **Nuovo:** ogni offerta ha "Valida dal / fino al"; CUCINA30 impostata con le date reali, sparisce alla scadenza | IMPLEMENTATO, verifica live in 17 |
| Newsletter home | "Promo e offerte, fino al -10%" | **No**: nessuno sconto di benvenuto | "Promo e novità per la tua cucina" | COMPLETATO |
| Popup newsletter | "Iscriviti e ricevi le offerte riservate" | Testo generico, nessuno sconto promesso | Invariato | OK |
| Voce menu "Offerte" | → `/collections/all` | Nessuna collezione offerte | Non cambiata (dato menu condiviso): **decisione cliente** (16) | BLOCCATO DA DATI CLIENTE |

**Gestione della scadenza:**
- coupon della home e "Offerte per te" spariscono alla data di fine;
- il conto alla rovescia si aggiorna lato client;
- **limite di piattaforma:** Shopify può servire una pagina in cache per qualche minuto dopo la scadenza. Lo sconto vero lo applica comunque solo il checkout.

## 3. Verifiche al checkout

L'applicazione di CUCINA30 a prodotti, servizi e Garanzia+ e gli arrotondamenti si vedono solo al checkout.

Il test arriva fino all'apertura del checkout senza completare l'ordine (13 e 17). Il calcolo finale dello sconto è di Shopify: il tema **non** modifica i prezzi lato frontend.
