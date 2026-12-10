# MisterCucina: metafield e mappatura dei dati

Per ogni dato mostrato dal tema: da dove viene, chi lo aggiorna e cosa succede quando manca. Le definizioni e i
conteggi sono stati letti il 2026-12-10 con l'Admin API, in sola lettura:
`metafieldDefinitions(ownerType: PRODUCT | COLLECTION)`. «10.001» significa «tutti i prodotti»: l'API ferma il
conteggio lì.

Regola seguita dal tema: **nessun dato inventato**. Se un campo manca, il blocco o la riga non compare, oppure compare
un fallback neutro indicato nella colonna "Se manca". Il tema riusa i campi già sincronizzati dal middleware di
catalogo (namespace `icecat` e `catalog`) e non crea un'architettura parallela.

Legenda della colonna Stato:
- **Esiste**: la definizione c'è ed è popolata;
- **Da creare**: definizione assente, il tema è già pronto a leggerla;
- **Sync**: richiede un aggiornamento della sincronizzazione esterna (middleware / Icecat);
- **App**: la scrive un'app.

## 1. Dati prodotto

| Dato | Fonte | Namespace.key | Tipo | Risorsa | Sistema responsabile | Frequenza | Obbligatorio | Se manca | Stato |
|---|---|---|---|---|---|---|---|---|---|
| Marca | Campo nativo | `product.vendor` | testo | Prodotto | Middleware catalogo | A ogni sync | Sì | Nessun logo né link marca | Esiste |
| Logo marca | Tema | `snippets/mc-brand-logo.liquid` (SVG per 13 marche) | SVG inline | Tema | Sviluppo tema | Su richiesta | No | Nome della marca in maiuscolo grassetto | Esiste, 13 marche. Mancano Hotpoint, De'Longhi, AEG, Ariete, Daewoo, LG e altre: servono gli asset ufficiali |
| SKU | Campo nativo | `variant.sku` | testo | Variante | Middleware | A ogni sync | Sì | "Cod." non compare | Esiste |
| EAN | Campo nativo | `variant.barcode` | testo | Variante | Middleware | A ogni sync | Sì | "EAN" non compare | Esiste |
| Classe energetica | Icecat | `icecat.filter_energy_class` | single_line_text | Prodotto | Middleware (Icecat) | A ogni sync | Per i grandi elettrodomestici | Fallback `custom.classe_energetica`, poi nessun badge | Esiste (7.426 prodotti) |
| Etichetta energetica (file) | Da definire | `custom.etichetta_energetica` | file_reference o url | Prodotto | Middleware (EPREL / Icecat) | A ogni sync | Per legge, sui prodotti con etichetta UE | Il link "Etichetta energetica" non compare | **Da creare + Sync** |
| Scheda EPREL | Da definire | `custom.scheda_eprel` | url | Prodotto | Middleware (API EPREL) | A ogni sync | Per legge, sui prodotti con etichetta UE | Il link non compare | **Da creare + Sync** |
| Manuale PDF | Da definire | `custom.manuale` | file_reference o url | Prodotto | Middleware (Icecat) | A ogni sync | No | Il link non compare | **Da creare + Sync** |
| Specifiche tecniche | Icecat | `icecat.filter_*` (width, depth, placement, color, wifi, power, cooking_zones, extraction_type, net_capacity, cooling_system, freezer_position, load_capacity, spin_speed, place_settings, coffee_type, sink_bowls, sink_material); `shopify.*` (stove-top-type, top-surface-material, control-type, mounting-type, power-source) | single_line_text; list.metaobject_reference | Prodotto | Middleware (Icecat); tassonomia Shopify | A ogni sync | No | La riga della tabella non compare. L'elenco si cambia dall'editor (`spec_fields`) | Esiste (`icecat`). I campi `shopify.*` sono popolati su 1 prodotto |
| 4 caratteristiche in evidenza | Icecat | primi 4 campi con valore tra quelli della lista `fields` del blocco "MC · In evidenza" | come sopra | Prodotto | Middleware (Icecat) | A ogni sync | No | Si mostrano solo i riquadri con valore; senza valori il blocco non compare | Esiste |
| Disponibilità | Middleware | 1) `custom.disponibilita` (disponibile · ordinazione · non_disponibile); 2) `product.available`; 3) `icecat.filter_pronta_consegna` ("Pronta consegna" · "Su ordinazione"); 4) inventario | testo | Prodotto | Middleware | A ogni sync di stock | Sì | Si usa la fonte successiva; senza nessuna fonte: verde se acquistabile | `icecat.filter_pronta_consegna` esiste su tutti i prodotti. `custom.disponibilita` non esiste: opzionale, serve solo per forzare uno stato |
| Tempi di consegna | Tema | impostazioni `mc_availability_ready`, `_backorder`, `_unavailable` (+ versioni brevi) | testo | Impostazioni tema | Marketing / logistica | Su richiesta | Sì | Testi di default del Figma ("3/5 giorni", "circa 30 giorni") | Esiste. Da confermare con la logistica |
| Gerarchia (reparto, famiglia, categoria, sottocategoria) | Middleware | `catalog.reparto`, `catalog.famiglia`, `catalog.categoria`, `catalog.sottocategoria` | single_line_text | Prodotto | Middleware | A ogni sync | Sì (breadcrumb PDP) | Breadcrumb dalla collezione da cui arriva il cliente, oppure dal tipo prodotto | Esiste (tutti i prodotti) |
| Famiglia / serie commerciale | Da definire | `custom.serie` | single_line_text | Prodotto | Middleware | A ogni sync | No | Si mostra `product.type` | **Da creare** (opzionale) |
| Altre misure / altri colori | Da definire | `custom.altri_modelli` (lista di prodotti); etichetta del chip da `custom.dimensione_colore` | list.product_reference; single_line_text | Prodotto | Middleware (raggruppamento per modello base) | A ogni sync | No | Fallback opzionale: prodotti correlati di Search & Discovery (`shopify--discovery--product_recommendation.related_products`, oggi 0). Senza dati il blocco non compare | **Da creare + Sync** |
| Servizi compatibili | Tema | blocco "MC · Servizi" (`service_1` … `service_4`, prodotti) + tag di esclusione | product | Template PDP | Responsabile commerciale | Su richiesta | No | Il blocco non compare | Prodotti servizio **da creare** (A16). Per servizi diversi per categoria: metafield `custom.servizi` (list.product_reference), da creare |
| Garanzie compatibili | Tema | `settings.mc_warranty_product` o blocco `warranty_product` + tag di esclusione `mc_warranty_hide_tag` | product | Impostazioni tema | Responsabile commerciale | Su richiesta | No | Il box Garanzia+ non compare | Prodotto **da creare** (A6) |
| Prezzo minimo 30 giorni | Middleware | `custom.prezzo_minimo_30_giorni` | money o number_decimal | Prodotto | Middleware (storico prezzi) | Giornaliera | **Sì per ogni prodotto scontato** (Omnibus) | La riga non compare | **Da creare + Sync** |
| Prezzo barrato | Campo nativo | `variant.compare_at_price` | money | Variante | Middleware | A ogni sync | No | Nessuno sconto | Esiste (1 prodotto scontato) |
| Recensioni | App | `reviews.rating` (rating), `reviews.rating_count` (number_integer) | standard Shopify | Prodotto | App recensioni | Continua | No | Stelle e sezione `#recensioni` non compaiono | **App** (A7) |
| Badge "Novità" | Tag | tag `novita` (anche `nuovo`, `new`) | tag | Prodotto | Middleware o admin | Su richiesta | No | Nessun badge | Esiste (nessun prodotto con il tag) |
| Badge personalizzato | Da definire | `custom.etichetta` | single_line_text | Prodotto | Marketing | Su richiesta | No | Nessun badge | **Da creare** |
| Badge sconto | Calcolato | da `compare_at_price` e `price` | — | Variante | — | — | — | Nessun badge | Esiste |
| Titolo e descrizione SEO | Middleware | `global.title_tag`, `global.description_tag` | testo | Prodotto | Middleware | A ogni sync | Sì | Titolo e descrizione del prodotto | Esiste |

## 2. Dati collezione

| Dato | Namespace.key | Tipo | Sistema responsabile | Se manca | Stato |
|---|---|---|---|---|---|
| È un reparto / famiglia / categoria / sottocategoria | `custom.e_un_reparto`, `custom.e_una_famiglia`, `custom.e_una_categoria`, `custom.e_una_sottocategoria` | boolean | Middleware | La landing L1 non compare; si vede la PLP normale | Esiste (105 collezioni) |
| Padre | `custom.reparto` (famiglia → reparto), `custom.famiglia` (categoria → famiglia), `plc.categoria` (sottocategoria → categorie) | collection_reference; list.collection_reference | Middleware | Breadcrumb e occhiello usano il testo di default | Esiste (102 / 91 / 64) |
| Pill sottocategorie | `custom.sottocategorie` | list.collection_reference | Admin | Figli calcolati dalla gerarchia, poi il menu con lo stesso handle | Non necessario: la gerarchia basta |
| Box guida | `custom.guida_titolo`, `custom.guida_testo` | single_line_text; multi_line_text | Contenuti | Il box non compare | Esiste (1 collezione popolata) |
| Immagine e descrizione | campi nativi | image; html | Contenuti | Fondo navy; foto del primo prodotto nelle card L1 | Da completare (A5) |

## 3. Cosa fare

**Già disponibile (nessuna azione):**
- marca, SKU, EAN;
- classe energetica;
- specifiche Icecat;
- gerarchia `catalog.*` e collezioni;
- stato di disponibilità (`icecat.filter_pronta_consegna`);
- titoli SEO.

**Da creare nell'admin (definizioni):**
- `custom.prezzo_minimo_30_giorni`;
- `custom.etichetta_energetica`;
- `custom.scheda_eprel`;
- `custom.manuale`;
- `custom.altri_modelli`;
- `custom.dimensione_colore`;
- `custom.etichetta`;
- opzionali: `custom.serie`, `custom.disponibilita`, `custom.servizi`.

Le definizioni vanno create con «Accesso storefront: lettura» attivo.

**Da aggiungere alla sincronizzazione del middleware:**
- prezzo minimo 30 giorni (storico prezzi);
- documenti EPREL, etichetta e manuale (Icecat / EPREL);
- raggruppamento dei modelli in altre misure e colori;
- se servono, serie e stato di disponibilità forzato.

**Da app:** recensioni (`reviews.*`).

**Da asset ufficiali:** loghi delle marche mancanti in SVG, da aggiungere a `snippets/mc-brand-logo.liquid`.
