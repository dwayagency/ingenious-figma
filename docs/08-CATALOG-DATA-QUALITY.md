# 08 · Qualità e completezza del catalogo

**Base:** tutti i **3.879 prodotti**, analisi del 2026-12-21. Nessun valore è stato inventato o corretto: questo report serve a correggere i dati **a monte** (middleware / ERP / Icecat).

**Elenco completo con gli handle**, una riga per anomalia: `docs/rc/data/catalogo-anomalie.csv` (8.386 righe). Riepilogo numerico: `docs/rc/data/catalogo-riepilogo.json`.

**Classificazione dei prodotti:**
- **3.875 fisici**;
- **4 servizi** (`servizio-consegna-al-piano`, `servizio-installazione`, `servizio-ritiro-usato`, `garanzia-plus-3-anni`);
- nessun prodotto digitale.

## 1. Anomalie quantitative

| Anomalia | Prodotti | Gravità | Effetto | Correzione a monte |
|---|---|---|---|---|
| Vendita oltre la disponibilità (`inventoryPolicy = CONTINUE`) | 3.875 (tutti i fisici) | Alta, da decidere | Si possono ordinare quantità senza stock; "Solo N pezzi rimasti" non compare mai | Decisione commerciale: tenerla solo per i prodotti "su ordinazione" (11 §, 16 D11) |
| Quantità disponibile ≤ 0 | 3.117 | Media | Con CONTINUE restano acquistabili. Il semaforo dice "Su ordinazione" solo se `icecat.filter_pronta_consegna` lo indica | Allineare `filter_pronta_consegna` con lo stock reale (§3) |
| Attivi ma non pubblicati su alcun canale | 794 | Media | Invisibili sul sito pur essendo attivi | Pubblicare sul canale Online Store o portarli in bozza |
| Descrizioni duplicate (gruppi di prodotti con lo stesso testo) | 431 gruppi | Media (SEO) | Contenuti duplicati | Testi distinti da Icecat / redazione |
| Senza immagini | 70 (39 attivi, 31 bozze; 6 pubblicati) | Alta per i pubblicati | Card con placeholder | Caricare le immagini o togliere la pubblicazione |
| Prezzo zero | 45 (tutti **bozze**) | Bassa (non visibili) | — | Valorizzare prima di pubblicarli |
| Peso mancante o zero (fisici) | 31 | Media | Il peso non pesa oggi sulle tariffe (13), ma serve ai corrieri e al middleware | Peso dal fornitore |
| Categoria mancante (`catalog.categoria`) | 12 (cuffie, radio, sveglie Philips) | Media | Fuori dall'albero B2C: non stanno in nessuna collezione di menu | Classificarli o toglierli dall'assortimento |
| Titolo corto (< 15 caratteri) | 7 (lavelli Franke, es. "Franke AMX 621") | Bassa | Titoli poco descrittivi | Aggiungere categoria e misure al titolo |
| SKU mancante | 4 (i servizi) | Alta per il middleware | Righe d'ordine dei servizi senza codice | Assegnare uno SKU ai servizi (14) |
| SKU duplicati / EAN duplicati / EAN con checksum errato | 0 / 0 / 0 | — | — | — |
| Varianti multiple | 0 | — | Conforme alla regola "nessuna variante" | — |
| Compare-at price ≤ prezzo | 0 | — | Nessun prodotto in sconto (11) | — |

## 2. Dati tecnici per categoria

Prodotti fisici **senza** il metafield indicato, per `catalog.categoria`.

| Categoria | Prodotti | Classe energ. | Largh. | Prof. | Colore | Installaz. | Etichetta UE | EPREL | Manuale |
|---|---|---|---|---|---|---|---|---|---|
| Frigoriferi | 761 | 0 | 0 | 8 | 5 | 0 | 761 | 761 | 761 |
| Lavatrici | 500 | 1 | 2 | 0 | 0 | 0 | 500 | 500 | 500 |
| Macchine da caffè | 415 | (n/a) | — | — | — | — | 415 | 415 | 415 |
| Forni | 379 | 136 | 3 | 3 | 2 | 11 | 379 | 379 | 379 |
| Piani cottura | 362 | 352 (non soggetti a etichetta UE) | 0 | 1 | 0 | 3 | 362 | 362 | 362 |
| Lavastoviglie | 285 | 0 | 0 | 0 | 285 | 0 | 285 | 285 | 285 |
| Asciugatrici | 214 | 2 | 2 | 1 | 1 | 1 | 214 | 214 | 214 |
| Cappe | 169 | — | — | — | — | — | 169 | 169 | 169 |
| Congelatori | 154 | 0 | 0 | 0 | 0 | 0 | 154 | 154 | 154 |
| Lavasciuga | 97 | 0 | 0 | 0 | 0 | 0 | 97 | 97 | 97 |
| Altre (lavelli, cottura da banco, frullatori, colazione, cantine, ice maker, senza categoria) | 543 | vedi JSON | | | | | tutte | tutte | tutte |

I valori esatti per ogni categoria sono in `catalogo-riepilogo.json` › `dati_tecnici_mancanti_per_categoria`.

**Critico (conformità):** nessun prodotto ha `custom.etichetta_energetica` né `custom.scheda_eprel`. Per frigoriferi, congelatori, lavatrici, lavasciuga, asciugatrici, lavastoviglie, forni, cappe e cantine:
- il Regolamento (UE) 2017/1369 e i regolamenti delegati di prodotto chiedono, nella vendita a distanza, di mostrare la classe energetica **con l'etichetta e la scheda informativa** (EPREL) accessibili;
- il tema mostra la classe (badge) e i link ai documenti appena i metafield esistono.

**È un blocco P0 per la vendita: BLOCCATO DA DATI CLIENTE / MIDDLEWARE.**

## 3. Disponibilità: logica effettiva

- **Fonte del semaforo** (`snippets/mc-availability.liquid`):
  1. `custom.disponibilita`: non esiste nello store;
  2. prodotto non vendibile (`available = false`) → rosso;
  3. `icecat.filter_pronta_consegna`: "Pronta consegna" → verde, "Su ordinazione" → giallo;
  4. altrimenti lo stock.
- Tutti i 3.875 prodotti hanno `filter_pronta_consegna`, quindi **decide sempre il metafield, non lo stock**.
- **Rischio:** se il middleware non aggiorna il metafield quando lo stock cambia, un prodotto a quantità 0 può risultare "Disponibile · consegna in 3/5 giorni".
- **Requisito per il middleware (14):** aggiornare `filter_pronta_consegna` nella stessa transazione dello stock.
- **Tempi di consegna:** i testi "3/5 giorni" e "circa 30 giorni" sono impostazioni del tema (Impostazioni tema › MisterCucina) e **vanno confermati dal cliente** (16).

## 4. Collezioni

- **106 collezioni smart** basate su `catalog.categoria` / `sottocategoria`.
- **51 sono vuote**: nessun prodotto ha quella categoria, ad esempio Accessori, Miscelatori, Cantine sottotop, Ricambi.
- **Nessuna** ha descrizione o immagine.
- Il tema nasconde i link vuoti (fase 01). La guida della collezione Cottura viene dai metafield `custom.guida_*`; è l'unica popolata.
