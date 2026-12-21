# 10 · Servizi e Garanzia+

## 1. Prodotti

Dati letti dall'Admin API il 2026-12-21, in sola lettura.

| Servizio | Prodotto | Variante | Prezzo | Handle |
|---|---|---|---|---|
| Consegna al piano | 16276043956606 | 58837167079806 | 10,00 € | `servizio-consegna-al-piano` |
| Installazione e allacciamento | 16276044153214 | 58837167341950 | 15,00 € | `servizio-installazione` |
| Ritiro dell'usato | 16276044218750 | 58837167407486 | 20,00 € | `servizio-ritiro-usato` |
| Garanzia+ 3 anni | 16276044382590 | 58837167669630 | 25,00 € | `garanzia-plus-3-anni` |

Caratteristiche comuni:
- tipo `Servizio`;
- tag `mc-addon`, `servizio`, `no-garanzia`, `no-servizi`;
- nessuno SKU; inventario non tracciato;
- `requiresShipping: false`, peso 0.

**I prezzi non sono stati verificati con il cliente.** Sono quelli presenti nello store e il tema li legge da lì, senza
valori fissi nel codice. Il tag `no-servizi` / `no-garanzia` su un prodotto nasconde i rispettivi blocchi in pagina prodotto.

## 2. Come funziona il collegamento

1. Nella pagina prodotto il cliente seleziona servizi e/o Garanzia+ (`mc-pdp-services-block`, `mc-garanzia-block`).
2. Il form dell'elettrodomestico riceve un campo nascosto `properties[_mc_key]` con una chiave unica per quell'aggiunta.
3. Dopo l'aggiunta (`product-ajax:added`) `mistercucina.js` aggiunge i servizi con tre proprietà:
   - `Abbinato a` = titolo dell'elettrodomestico, visibile al cliente e nell'ordine;
   - `_mc_parent` = la chiave;
   - `_mc_parent_variant` = la variante dell'elettrodomestico.
   Le proprietà che iniziano con `_` sono nascoste al cliente da Shopify, ma arrivano nell'ordine e al middleware (14).
4. La chiave viene rigenerata: la stessa lavatrice aggiunta due volte con servizi diversi dà due righe distinte, ognuna con i
   propri servizi.
5. Nel carrello (`mc-cart-order`) i servizi sono mostrati sotto il loro elettrodomestico.
6. All'apertura del carrello le righe con `_mc_parent` senza un elettrodomestico corrispondente vengono rimosse.
7. Un prodotto servizio non è in vendita da solo:
   - è escluso dalla ricerca e dai suggerimenti;
   - la sua pagina mostra una nota invece del pulsante di acquisto;
   - la barra di acquisto fissa è disattivata.

## 3. Scenari

**Legenda**
- "E2E" = test automatico in `tests/e2e/services.test.mjs`.
- "Contratto" = `tests/contract/order-lines.test.mjs`.
- I risultati della corsa finale sono in 24.

| # | Scenario | Atteso | Verifica | Esito |
|---|---|---|---|---|
| 1 | Prodotto senza servizi | una riga, senza `_mc_key` | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 2 | Prodotto + un servizio | 2 righe; il servizio ha `_mc_parent` = `_mc_key` dell'elettrodomestico | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 3 | Prodotto + Garanzia+ | come 2 | E2E (stesso test) | COMPLETATO E VERIFICATO (E2E, 24) |
| 4 | Due prodotti diversi con lo stesso servizio | due righe servizio separate | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 5 | Stesso prodotto due volte con servizi diversi | due righe elettrodomestico, ognuna con i suoi servizi | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 6 | Aumento della quantità dell'elettrodomestico | **regola da decidere** (vedi §5). Oggi la quantità del servizio non cambia | E2E (documenta il comportamento attuale) | COMPLETATO E VERIFICATO (E2E, 24) |
| 7 | Diminuzione della quantità | come 6 | E2E (stesso test) | COMPLETATO E VERIFICATO (E2E, 24) |
| 8 | Rimozione dell'elettrodomestico | i suoi servizi vengono rimossi all'apertura o al refresh del carrello | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 9 | Rimozione di un solo servizio | l'elettrodomestico e gli altri servizi restano | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 10 | Quantità del servizio cambiata a mano nel carrello | permesso. Il servizio può superare il numero di elettrodomestici: da limitare con la regola di §5 | revisione del codice | APERTO (BUG-030) |
| 11 | Codice CUCINA30 | il 30% si applica anche a servizi e Garanzia+ (lo sconto vale per "tutti gli articoli") | configurazione (11) | BLOCCATO DA CONFIGURAZIONE SHOPIFY (BUG-031) |
| 12 | Errore nell'aggiunta dei servizi | l'elettrodomestico resta; messaggio visibile con `role="alert"` | E2E (errore simulato) | COMPLETATO E VERIFICATO (E2E, 24) |
| 13 | Ricarica del carrello | righe e collegamenti invariati | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 14 | Doppio clic su "Aggiungi al carrello" | mai più servizi che elettrodomestici per chiave | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 15 | Carrello → checkout | righe, quantità e "Abbinato a" uguali | E2E `checkout.test.mjs` (F1) | IMPLEMENTATO DA VERIFICARE (F1 bloccato dal rate limit, 24 §3) |
| 16 | Aggiunta da mobile | stesso codice e stesso form del desktop | sweep mobile (04) | IMPLEMENTATO DA VERIFICARE |
| 17 | Ordine verso il middleware | le righe servizio si ricollegano all'elettrodomestico tramite `_mc_parent` | Contratto (fixture anonimizzata) | COMPLETATO E VERIFICATO (6/6, solo fixture) |
| 18 | Pagina di un servizio | nessun pulsante di acquisto, nota visibile | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 19 | Servizio orfano nel carrello | rimosso all'apertura del carrello | E2E | COMPLETATO E VERIFICATO (E2E, 24) |
| 20 | Nuova pagina nella stessa sessione | stesso carrello | E2E (con 13) | COMPLETATO E VERIFICATO (E2E, 24) |

## 4. Limiti della piattaforma

- **Aggiunta non atomica.** L'elettrodomestico e i servizi sono due richieste `/cart/add.js`. Se la seconda fallisce
  l'elettrodomestico resta da solo (scenario 12, con messaggio).
- **Pulizia lato browser.** La rimozione degli orfani avviene nel tema: un carrello modificato via API o da un'app esterna
  può contenere orfani fino all'apertura della pagina carrello. Il middleware deve comunque validare (14).

Per un legame garantito lato server serve una **Cart Transform Function** (app custom): servizi come componenti di un bundle,
oppure validazione del carrello. È fuori dallo scopo del tema (vedi SHOPIFY_PLATFORM_LIMITATIONS).

## 5. Decisioni aperte per il cliente

1. **Quantità.** Il servizio deve seguire la quantità dell'elettrodomestico (2 lavatrici → 2 installazioni), oppure vale
   una volta per riga o per ordine? La consegna al piano, in particolare, ha senso per ordine o per collo?
2. **Sconti.** CUCINA30 e le promozioni future si applicano anche a servizi e Garanzia+?
3. **Garanzia+.** Testo contrattuale, durata (3 anni come da brief) e prodotti esclusi. Le condizioni non sono pubblicate:
   il tema non pubblica testi legali non approvati.
4. **Disponibilità geografica** dei servizi (installazione e ritiro solo in alcune zone?).

Finché la regola 1 non è decisa il tema non modifica le quantità: è il comportamento più prudente, verificato dallo
scenario 6–7.
