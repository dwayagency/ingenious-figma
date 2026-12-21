# 12 · Feedaty e recensioni

## 1. Stato rilevato (2026-12-21)

| Elemento | Stato | Evidenza |
|---|---|---|
| App installate (Feedaty, app recensioni) | **NON ACCESSIBILE**: la lista app è negata a questi permessi (`appInstallations: access denied`). Questo non prova che le app manchino | 07 |
| App embed nel tema | Nessuno in `config/settings_data.json` | repo |
| Script tag | 0 | API |
| Widget topbar | Blocco "MC · Widget HTML" (`sections/header-group.json` › `topbar` › `feedaty_widget`) con **HTML vuoto**: non mostra nulla. Nessun punteggio statico | repo |
| Metafield `reviews.rating` / `reviews.rating_count` | Nessuna definizione, 0 valori | API |
| Stelle nelle card e nella PDP | Il codice le mostra **solo** se esiste `reviews.rating` (`snippets/card-product.liquid`, `mc-pdp-info-block.liquid`). Oggi nascoste | codice |
| AggregateRating nei dati strutturati | Non emesso dal tema senza dati (vedi 22) | — |
| Testimonianze d'esempio | "Dicono di noi" (Laura M., Paolo S., Anna B., Luca F. con "Acquisto verificato") e "I preferiti dai clienti" (Giulia R., Marco D.) erano contenuti **del Figma**, non recensioni reali | `templates/index.json` |

## 2. Interventi

- **Sezioni "Dicono di noi" e "I preferiti dai clienti" disattivate** (`disabled: true` in `templates/index.json`). Restano configurate nel Theme Editor per quando ci saranno recensioni reali. Prodotti collegati alle testimonianze: tutti attivi e pubblicati, ma la sezione non è più visibile. **COMPLETATO** (anteprima).
- Nessuna dicitura "Acquisto verificato" visibile.
- Widget topbar: resta vuoto e invisibile finché non si incolla il codice ufficiale.

## 3. Cosa serve per attivare Feedaty (BLOCCATO DA INTEGRAZIONE ESTERNA)

1. **Account Feedaty** di MisterCucina e codice merchant.
2. **Widget aziendale** (topbar): Theme Editor › Header › Topbar › "MC · Widget HTML". Incolla lo snippet fornito dal pannello Feedaty; attiva "Mostra anche su mobile" se previsto.
3. **Recensioni prodotto:** se si usa l'app Shopify di Feedaty, attivarne l'app embed o i blocchi app (la PDP accetta blocchi `@app`). L'app deve scrivere `reviews.rating` e `reviews.rating_count`, gli standard Shopify che il tema già legge. In alternativa, un'altra app recensioni che usi gli stessi metafield.
4. **Dati strutturati:** se l'app inietta il proprio JSON-LD `AggregateRating`, il tema non ne aggiunge un secondo. Verificare con il test dei risultati multimediali dopo l'installazione.
5. **Consenso:** se il widget imposta cookie di profilazione, deve caricarsi dopo il consenso (Customer Privacy API / banner cookie di Shopify). Da verificare con lo snippet reale.

**Parametri da ricevere:** codice merchant Feedaty, snippet widget, metodo d'integrazione delle recensioni prodotto (app Shopify o API), conferma della gestione cookie del widget.
