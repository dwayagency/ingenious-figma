# Fase 3/5 · Catalogo, disponibilità e scheda prodotto

Data: 22/12/2026 · Branch locale `mc-fase1-globali` (non pubblicato) · Tema di prova «MC · Anteprima sviluppo (Claude)»
`201294348670`. Prima di ogni caricamento ho controllato che il tema fosse `UNPUBLISHED`. Il MAIN `200419869054` non
è stato toccato.

Legenda stati:
- **IMPLEMENTATO E TESTATO**: codice caricato sull'anteprima e verificato nel browser.
- **SOLO TEST LOCALE**: verificato con test automatici sul repository o con dati sintetici.
- **GIÀ PRESENTE**: esisteva già e l'ho controllato.
- **BLOCCATO**: serve un accesso, un dato o una funzione che manca.
- **NON VERIFICATO**: nessuna prova disponibile.

## 0. Fonti dati e regole centralizzate

Lo stato di un prodotto è calcolato **in un solo punto**, `hyper/snippets/mc-product-state.liquid`. Lo usano:
- card prodotto,
- risultati di ricerca,
- scheda prodotto (anche al cambio variante),
- righe del carrello e del mini-carrello.

Le diciture sono impostazioni del tema (Theme Editor → Impostazioni del tema → MisterCucina · Disponibilità) e non
sono scritte nel codice.

| Campo | Tipo | Origine | Uso | Se manca |
|---|---|---|---|---|
| `variant.inventory_quantity` | intero | Shopify, scritto da Ingenious | > 0 → disponibile; ≤ 0 → su ordinazione | stock non tracciato → stato `unknown`, nessuna dicitura (non viene trattato come zero) |
| `variant.inventory_management` | stringa | Shopify | dice se lo stock è affidabile | vedi riga sopra |
| `variant.available` (policy CONTINUE) | booleano | Shopify | vendibile anche a stock zero | `false` → `unsellable`, nessuna dicitura e acquisto disattivato |
| `mc.fuori_produzione` | booleano, **da creare** | Ingenious oppure operatore | vince sullo stock | assente → non fuori produzione |
| tag `mc-addon` / tipo `Servizio` | tag / tipo | Shopify | servizi e garanzie: esclusi dagli elenchi | — |
| `icecat.filter_pronta_consegna` | testo | Icecat/Ingenious | **non più usato per la dicitura**; resta solo come controllo di coerenza per gli operatori | — |
| `mc.alternative`, `mc.successore` | riferimenti prodotto, **da creare** | operatore / fornitore | alternative D35 | passa al passo successivo |
| `mc.servizi_inclusi` / `mc.servizi_esclusi` / `mc.categorie_compatibili` / `mc.modalita_quantita` | riferimenti / testo, **da creare** | operatore | compatibilità e quantità dei servizi (D16, D19) | comportamento precedente: servizio mostrato; modalità "per unità" (la consegna al piano è "per ordine") |

Esempi sintetici:

| Stock | Policy | Fuori produzione | Stato | Dicitura |
|---|---|---|---|---|
| 5 | CONTINUE | — | `available` | «Disponibile - consegna in 3/5 giorni lavorativi» |
| 0 | CONTINUE | — | `backorder` | «Su ordinazione - circa 30 giorni» |
| -2 | CONTINUE | — | `backorder` | «Su ordinazione - circa 30 giorni» |
| 5 | CONTINUE | sì | `discontinued` | «Prodotto fuori produzione» |
| non tracciato | — | — | `unknown` | nessuna |

Script per i definitori dei metafield: `docs/mistercucina/scripts/metafield-definitions.py`.
- Di default è una prova a secco; `--apply` lo può usare solo un operatore autorizzato.
- La prova a secco del 22/12 (`evidenze/03-catalogo/metafield-definitions-dry-run.txt`) indica 13 definizioni da
  creare, nessuna già esistente, nessun conflitto.

## 1. Decisioni

### D29, D39, D40 · Diciture di disponibilità

**Stato: IMPLEMENTATO E TESTATO** (esito browser nel § 3).

File:
- `snippets/mc-product-state.liquid` (nuovo);
- `snippets/mc-availability.liquid` (riscritto);
- `config/settings_schema.json`, `config/settings_data.json`: diciture esatte, più `mc_availability_discontinued`;
- `snippets/product-information-blocks.liquid`: wrapper `#McAvailability-<section>`;
- `snippets/mc-cart-line-meta.liquid`: variante della riga;
- `assets/mistercucina.js`: aggiornamento al cambio variante tramite `variantChange` di Hyper.

Cosa è cambiato:
- non c'è più la precedenza di `icecat.filter_pronta_consegna` e di `custom.disponibilita` sulla dicitura;
- non vengono più esposte giacenze: il blocco «Solo N pezzi rimasti» (`mc_low_stock`) è disattivato in
  `templates/product.json`.

Stime con fornitore, transito e festività (D39, D40): **BLOCCATO**. Non esistono dati affidabili né in Shopify né
nel dump (nessun campo per fornitore, preparazione o festività). Mostro solo le diciture fisse decise, senza date.

Incongruenze per gli operatori, dal dump del 21/12:
- 62 prodotti con flag «Pronta consegna» ma stock ≤ 0;
- 47 prodotti con flag «Su ordinazione» ma stock > 0;
- totale 109. Il conteggio è in `evidenze/03-catalogo/simulazione-senza-modello.json`.

Ora fa fede lo stock; il flag Icecat va riallineato in Ingenious.

Ripristino: `git revert` del commit di fase 3. In alternativa, riattivare `mc_low_stock` e ripristinare le diciture
precedenti dal Theme Editor.

### D30, D31, D33, D41–D43 · Stesso pulsante, prenotabile, quantità oltre lo stock

**Stato: GIÀ PRESENTE lato Shopify, verificato; percorso tema IMPLEMENTATO E TESTATO.**

- Tutte le 3.875 varianti fisiche hanno `inventoryPolicy: CONTINUE`. Shopify accetta quindi stock 0 e quantità
  superiori allo stock su una sola riga.
- Il pulsante resta «Aggiungi al carrello» in tutti i casi; non ci sono avvisi o ripartizioni nel tema.
- Se Shopify rifiuta un'aggiunta (422), l'errore viene mostrato da Hyper e non simulo un successo.
- Collegamento alla fase 4: prenotazioni e spedizioni separate sono in `04-carrello.md`.

### D34, D35, D52 · Fuori produzione

**Stato: IMPLEMENTATO (tema); verifica live BLOCCATA.**

Il caso live non si può provare: nessun prodotto ha `mc.fuori_produzione` e non scrivo dati dello store. Ho provato
solo la logica: rendering delle alternative e test sintetici.

Comportamento:

- **Scheda**
  - Resta pubblicata e indicizzabile: nessun `noindex`, nessun redirect.
  - Al posto di «Aggiungi al carrello» mostra la nota «Prodotto fuori produzione» e le alternative.
  - Niente servizi, niente Garanzia+, niente barra fissa d'acquisto.
- **Percorsi rapidi**: niente acquisto rapido sulle card (`card-product.liquid`).
- **Esclusa da**:
  - griglie collezione,
  - ricerca,
  - ricerca predittiva,
  - prodotti correlati,
  - collezione in evidenza,
  - slider collezione.

  Limite della griglia collezione: il prodotto viene saltato dopo la paginazione di Shopify, quindi una pagina può
  mostrare qualche card in meno. Per escluderlo davvero dall'elenco nativo serve una collezione automatica con la
  condizione sul metafield, oppure il tag. Configurazione da pannello, da fare dopo la creazione del metafield.
- **Alternative** (`snippets/mc-discontinued-alternatives.liquid`, `mc-alt-eligible.liquid`), in questo ordine:
  1. selezioni manuali (`mc.alternative`);
  2. successore indicato dal fornitore (`mc.successore`);
  3. stessa categoria più profonda `b2c-*` con larghezza e tipo di installazione Icecat uguali;
  4. stessa marca e prezzo ±30%;
  5. altri prodotti della categoria.

  Regole:
  - a parità di passo vengono prima i prodotti con stock immediato;
  - esclusi l'articolo corrente, i duplicati, i fuori produzione, i non vendibili, quelli con prezzo ≤ 0 e i servizi;
  - al massimo 4 card; se nessuno è idoneo il blocco non compare.
- **Blocco lato piattaforma: BLOCCATO / residuo.**
  - Il tema nasconde i pulsanti, ma `/cart/add.js` accetta ancora la variante: la policy è CONTINUE.
  - Il blocco reale richiede che Ingenious, quando imposta il fuori produzione, porti la variante a `inventoryPolicy:
    DENY` con stock 0. È nativo e senza costi.
  - In alternativa: una Function di validazione carrello e checkout. Con un'app custom richiede Shopify Plus (fonte
    in `evidenze/04-carrello/fonti-shopify.md`, riga 6). Per un'app pubblica il costo è **da verificare**.
- Scheda fuori produzione incompleta: va in bozza come le altre (D44–D49). Lo copre la simulazione.

### D44–D49 · Requisiti di pubblicazione

**Stato: SOLO TEST LOCALE.** Nessuna scrittura; la logica di transizione appartiene a Ingenious.

File:
- `docs/mistercucina/scripts/catalog_rules.py`: regole come funzioni pure, specifica eseguibile per Ingenious;
- `catalog-publication-sim.py`: simulazione sul dump Admin API;
- `tests/scripts/test_catalog_rules.py`: 13/13.

Requisiti per i beni fisici:
- titolo;
- prezzo > 0;
- immagine;
- descrizione con testo vero (l'HTML vuoto non conta);
- caratteristiche tecniche (almeno un filtro Icecat);
- marca;
- modello;
- SKU;
- EAN valido;
- categoria.

Regole di transizione:
- Bozza automatica: tag `mc-auto-draft`, con i motivi registrati.
- Ripubblicazione solo se:
  - la bozza era automatica;
  - i requisiti sono tutti soddisfatti;
  - non c'è il tag `mc-blocco-manuale`.
- Le bozze manuali non vengono toccate.
- Errore immagine transitorio → nessuna transizione e nuovo controllo.
- Errore immagine confermato → bozza.

**Simulazione sul catalogo reale (dump del 21/12, 3.879 prodotti, nessuna scrittura):**

| Scenario | ACTIVE→ACTIVE | ACTIVE→DRAFT | DRAFT→DRAFT | Motivi principali |
|---|---|---|---|---|
| Senza «modello» obbligatorio | 3.771 | **63** | 45 | immagine 66, prezzo 45, categoria 12, caratteristiche 12, SKU 4 |
| Con «modello» obbligatorio | 0 | **3.834** | 45 | modello 3.875 (+ gli stessi motivi) |

CSV per prodotto (id, handle, tipo, stato iniziale, motivi, stato proposto, nota):
`evidenze/03-catalogo/simulazione-*.csv`.

**Impatto:** il campo «modello» **non esiste** nei dati dello store (né metafield né campo nativo). Applicare D44 alla
lettera metterebbe in bozza tutto il catalogo. Serve che Ingenious indichi da quale campo legge il modello. Finché non
c'è quel campo, la regola va applicata **senza** il requisito «modello». Questo non è una scelta commerciale: è un
dato mancante.

Varianti miste: lo store non ha varianti (tutti i prodotti hanno `Default Title`), quindi la granularità è il
prodotto.

### D50, D53 · GTIN

**Stato: SOLO TEST LOCALE.** La verifica nel middleware è **BLOCCATA**: non ho accesso a Ingenious.

`catalog_rules.gtin_normalize`:
- il codice resta una stringa e gli zeri iniziali vengono conservati;
- lunghezze ammesse 8, 12, 13 e 14;
- solo cifre;
- controlla la cifra di controllo GS1;
- confronta i codici normalizzati a GTIN-14 e conserva l'originale.

Test: EAN-8, UPC-A, EAN-13, GTIN-14, cifra errata, lunghezza errata, caratteri non numerici, codice assente, stessa
referenza scritta in 12 o 13 cifre.

Sul catalogo reale:
- 0 gruppi di EAN duplicati;
- 0 conflitti tra marche.

Contratto per Ingenious:
- Prima di creare o aggiornare un prodotto, normalizza il GTIN e cerca altri prodotti con lo stesso GTIN.
  - stessa marca + stesso modello → stessa referenza da più fornitori: **una sola scheda**. Ingenious associa il
    fornitore con le priorità commerciali che ha già; non somma stock e non sceglie prezzi con algoritmi nuovi.
  - marca o modello diversi → **conflitto**: il prodotto resta bloccato, va nell'elenco anomalie e non viene
    fuso né cancellato.
- Test da eseguire: i casi di `tests/scripts/test_catalog_rules.py`, classe `Gtin`.

### D51 · Servizi e garanzie

**Stato: SOLO TEST LOCALE (regola) + GIÀ PRESENTE (esclusioni).**

- Classificazione basata su tipo prodotto o tag, mai sul titolo.
- Requisiti dei servizi: titolo, SKU, prezzo, descrizione. Le garanzie richiedono anche la durata (`mc.durata_mesi`).
- EAN non richiesto.
- **Esito sul reale:** i 4 servizi **non hanno SKU**, quindi risultano incompleti.
  - Non li ho messi in bozza: serve una decisione dell'operatore sugli SKU. Li ho solo segnalati.
  - Va assegnato uno SKU ai 4 servizi.
  - Garanzia+ non ha `mc.durata_mesi` (il metafield non esiste).
- Esclusioni da catalogo, ricerca, correlati e spedizione: già presenti (tag `mc-addon`, `requiresShipping:false`,
  peso 0). Ho aggiunto l'esclusione anche nella griglia collezione e nei correlati.

### D13, D14, D17, D19 · Scheda prodotto e servizi

**Stato: IMPLEMENTATO E TESTATO** (§ 3).

La struttura Figma resta invariata e non ho ripristinato il vecchio box consegna/resi, Scalapay/PagoLight né
«Completa la cucina».

Spazio per il CAP:
- `mc-cap-slot` sotto i pulsanti d'acquisto, solo per i prodotti che richiedono spedizione;
- in fase 4 viene riempito con il calcolatore.

Card dei servizi (`snippets/mc-pdp-services-block.liquid`):
- icona, titolo, descrizione breve, prezzo letto da Shopify, checkbox vuota;
- «Scopri di più» apre un `<dialog>` nativo, che gestisce focus, Escape e chiusura sullo sfondo.

Compatibilità, prima regola che si applica:
1. esclusione sul prodotto;
2. inclusione sul prodotto;
3. categorie compatibili del servizio;
4. comportamento attuale.

Le ambiguità vengono risolte così e non serve una «categoria primaria» nuova. Se un prodotto appartiene a più
categorie, il servizio compare se una qualsiasi è compatibile. È la regola più permissiva ed è documentata;
l'esclusione esplicita prevale sempre.

Garanzia: il blocco Garanzia+ usa radio button (legale oppure Garanzia+), quindi al massimo una garanzia per
configurazione. La chiave di configurazione della fase 4 contiene la variante: cambiando variante si ricalcola e non
si duplica.

**Prezzi dei servizi, letti in sola lettura il 22/12:**

| Servizio | Atteso | In Shopify | Esito |
|---|---|---|---|
| Consegna al piano | 10 € | 10,00 € | uguale |
| Installazione e allacciamento | 15 € | 15,00 € | uguale |
| Ritiro dell'usato | 20 € | 20,00 € | uguale |
| Garanzia+ 3 anni | 25 € | 25,00 € | uguale |

Nessuna differenza da segnalare; nel codice non ci sono prezzi fissi.

Rate: la dicitura «Klarna, N rate senza interessi» del blocco rate è **NON VERIFICATA**. Non esiste una
configurazione Klarna verificabile dalle API lette. La segnalo per la fase 5 e non l'ho modificata.

## 2. Casi richiesti

| Caso | Dove | Esito |
|---|---|---|
| Stock 0 | browser, prodotto reale | § 3 |
| Stock 2, quantità 5 | browser: prodotto reale pubblicato con stock 1 e quantità 5 (nessun prodotto pubblicato con stock 2 trovato tramite API); sintetico in `test_catalog_rules` | § 3 |
| Fuori produzione completo | sintetico: resta ACTIVE | superato |
| Fuori produzione incompleto | sintetico: va DRAFT | superato |
| Blocco manuale | sintetico: resta DRAFT anche con requisiti a posto | superato |
| Errore immagine | sintetico: transitorio → nessuna transizione; confermato → DRAFT | superato |
| Prezzo ripristinato | sintetico: ripubblica solo se la bozza era automatica | superato |
| EAN in conflitto | sintetico: cifra di controllo errata → bloccato | superato |
| Servizio senza EAN | sintetico: accettato, richiede SKU | superato |

## 3. Prove nel browser (anteprima)

Script `p3check` (Playwright, anteprima `201294348670`, 1440 px, con pause di 20–25 s per il limite di frequenza
dello store). Esito: **14/14 superati**, `evidenze/03-catalogo/p3check-browser.txt`.

| Verifica | Esito |
|---|---|
| Scheda con stock 1: dicitura esatta «Disponibile - consegna in 3/5 giorni lavorativi» | superata |
| Nessuna giacenza mostrata, nessuna stellina (D04) | superata |
| Card servizi: prodotti reali, prezzi 10/15/20 € letti da Shopify, checkbox vuote, icona | superata |
| «Scopri di più»: dialog aperto da tastiera, focus dentro, chiusura con Escape | superata |
| Quantità 5 con stock 1: una sola riga con quantità 5, accettata da Shopify | superata |
| La dicitura non cambia con la quantità | superata |
| Scheda con stock 0: «Su ordinazione - circa 30 giorni», stesso pulsante attivo | superata |
| Riga del carrello con la dicitura basata sullo stock | superata |
| Card della collezione `b2c-freddo`: solo le due diciture D29 | superata |
| Nessun errore JavaScript | superata |

Nota: non ho trovato via API un prodotto **pubblicato** con stock esattamente 2. Il caso «stock 2, quantità 5» è
stato provato su un prodotto pubblicato con stock 1 e quantità 5: il comportamento (quantità oltre lo stock) è lo
stesso. Il caso con stock 2 esatto è coperto dai test sintetici.

## 4. Test e controlli

- Theme Check: 0 errori (379 avvisi; erano 380).
- Validatore JSON/Liquid interno: 0 errori. Preflight: 0 errori.
- `python3 -m unittest tests/scripts/test_catalog_rules.py`: 13/13.

## 5. Azioni residue

1. Creare le definizioni dei metafield (script, operatore autorizzato).
2. Ingenious:
   - indicare il campo «modello»;
   - portare i fuori produzione a DENY con stock 0;
   - applicare le regole di `catalog_rules.py`;
   - normalizzare il GTIN;
   - riallineare il flag Icecat (109 incongruenze).
3. Assegnare SKU ai 4 servizi e la durata a Garanzia+.
4. Creare una collezione automatica oppure aggiungere la condizione sulle collezioni per escludere i fuori produzione
   dall'elenco nativo.
