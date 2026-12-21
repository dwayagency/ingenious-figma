# 09 · Modello dati: metafield e contratto

**Proprietario dei dati:**
- middleware Ingenious per catalogo, prezzi, stock e dati tecnici (sorgente Icecat / ERP);
- redazione MisterCucina per i contenuti delle collezioni.

**Il tema legge soltanto**: non scrive mai i metafield.

Definizioni nello store: **33 sui prodotti** (di cui 6 della tassonomia Shopify `shopify.*` e 4 di Search & Discovery, tutte vuote), **9 sulle collezioni**, nessuna su varianti, shop o metaobject.

## 1. Dati letti dal tema

| Informazione | Namespace.key | Tipo | Risorsa | Origine | Copertura | Uso nel frontend (file) | Fallback se assente / vuoto / non valido |
|---|---|---|---|---|---|---|---|
| Marca | `vendor` (campo nativo) | testo | Prodotto | Middleware | 3.879/3.879 | logo marca (`mc-brand-logo`), card, PDP, filtri | nome testuale |
| SKU / codice | `variant.sku` | testo | Variante | Middleware | 3.875 fisici | "Cod." in card, PDP, carrello, tabella specifiche | riga nascosta |
| GTIN / EAN | `variant.barcode` | testo | Variante | Middleware | 3.875, checksum valido | JSON-LD Product (`gtin`, se presente nel markup nativo: vedi 22) | — |
| Peso | `inventoryItem.measurement.weight` | kg | Variante | Middleware | 3.844/3.875 | non mostrato | — |
| Reparto / famiglia / categoria / sottocategoria | `catalog.reparto`, `.famiglia`, `.categoria`, `.sottocategoria` | single_line_text | Prodotto | Middleware | 3.863 / 3.206 | collezioni smart, card ("tipo"), PDP (categoria sopra il titolo) | `product.type` |
| Larghezza, profondità, colore, installazione, Wi-Fi, potenza, zone cottura, aspirazione, capacità netta, raffreddamento, posizione freezer, carico, centrifuga, coperti, tipo caffè, vasche, materiale lavello | `icecat.filter_*` | single_line_text | Prodotto | Icecat via middleware | da 98 a 3.648 (vedi 08) | "In evidenza" (`mc-pdp-highlights-block`), tabella specifiche (`mc-spec-table`), confronto (`product-compare`), filtri Search & Discovery | riga / riquadro nascosto. **Nota:** sono **fasce da filtro** ("> 60 cm", "251-350 L"), non valori esatti; "In evidenza" scarta le fasce |
| Classe energetica | `icecat.filter_energy_class` (e `custom.classe_energetica` se presente) | single_line_text | Prodotto | Icecat | 2.454 | badge UE (`mc-energy-class`) in card, PDP, confronto | badge nascosto |
| Etichetta energetica | `custom.etichetta_energetica` | file_reference o url | Prodotto | **Da creare** | 0 | link documento PDP | link nascosto — **obbligo di legge, vedi 08 §2** |
| Scheda EPREL | `custom.scheda_eprel` | url | Prodotto | **Da creare** | 0 | link documento PDP | nascosto |
| Manuale | `custom.manuale` | file_reference o url | Prodotto | **Da creare** | 0 | link documento PDP | nascosto |
| Disponibilità | `custom.disponibilita` → `icecat.filter_pronta_consegna` → stock | testo | Prodotto | Middleware | 0 / 3.875 | semaforo (`mc-availability`) | verde se vendibile |
| Altre misure / colori | `custom.altri_modelli` (+ `custom.dimensione_colore`) | list.product_reference | Prodotto | **Da creare** | 0 | `mc-pdp-alternatives-block` | blocco nascosto; fallback opzionale ai correlati di Search & Discovery (0) |
| Prodotti correlati | `shopify--discovery--product_recommendation.related_products` / raccomandazioni Shopify | list.product_reference | Prodotto | Search & Discovery | 0 | sezione "Potrebbe interessarti" (algoritmo Shopify) | raccomandazioni automatiche |
| Recensioni | `reviews.rating`, `reviews.rating_count` | rating / integer (standard Shopify) | Prodotto | App recensioni | 0 | stelle in card e PDP | nascoste |
| Prezzo più basso 30 gg | chiave configurabile nel blocco "MC · Risparmio" (proposta: `custom.prezzo_minimo_30_giorni`, money) | money o decimal | Prodotto | **Da creare** | 0 | riga Omnibus | nascosta |
| Collezioni: gerarchia | `custom.reparto`, `custom.famiglia`, `custom.e_un_*`, `plc.categoria` | riferimenti / boolean | Collezione | Middleware | 64–105 | pillole e breadcrumb (`mc-subcollection-pills`, `main-collection-banner`) | albero dal CSV |
| Collezioni: guida | `custom.guida_titolo`, `custom.guida_testo` | testo | Collezione | Redazione | 1 | link "guida" e sezione guida | nascosti |
| Servizi applicabili | tag prodotto `no-servizi`, `no-garanzia` | tag | Prodotto | Redazione / middleware | sui 4 servizi | i blocchi Servizi / Garanzia+ non compaiono sui prodotti con quei tag | servizi mostrati |
| Tempi di consegna | Impostazioni tema `mc_availability_*` | testo | Tema | Cliente | — | testo del semaforo | — |

**Metafield nativi di Hyper** (`foxtheme.*`): non usati dai dati MisterCucina. Sono vuoti e il tema li ignora.

## 2. Definizioni mancanti: script idempotente

`docs/rc/data/metafield-definitions.py`:
- di default è un **dry-run**: elenca cosa creerebbe;
- con `--apply` crea **solo** le definizioni assenti;
- non tocca mai i valori;
- token e store vengono letti dall'ambiente, mai salvati.

Le definizioni: `custom.etichetta_energetica`, `custom.scheda_eprel`, `custom.manuale`, `custom.altri_modelli`, `custom.dimensione_colore`, `custom.prezzo_minimo_30_giorni`, `custom.disponibilita`.

**Stato: preparato, NON applicato.** Crea strutture nello store condiviso e richiede l'approvazione del cliente: **BLOCCATO DA CONFIGURAZIONE SHOPIFY (approvazione)**.

Namespace: si riusa `custom` (già usato sulle collezioni), senza creare namespace nuovi.

## 3. Regole del contratto per il middleware

1. I valori Icecat restano nel namespace `icecat`. Il tema legge le chiavi elencate sopra: rinominarle rompe card, filtri e specifiche.
2. `filter_pronta_consegna` va aggiornato insieme allo stock (08 §3).
3. I documenti vanno caricati come file Shopify (`file_reference`) oppure come URL pubblici HTTPS.
4. Un valore vuoto va **rimosso**, non scritto come stringa vuota o come "N/D". Il tema tratta "N/D" come un valore e lo mostrerebbe.
5. Ogni prodotto resta senza varianti: misure e colori sono prodotti distinti collegati con `custom.altri_modelli`.
