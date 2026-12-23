# Trovaincasso: controllo dello store (2026-12-23)

Store di sviluppo `trovaincasso-4v2pimfm.myshopify.com`, letto con l'Admin API in sola lettura.

## Tema

- Il tema collegato al branch `tema-trovaincasso-installabile` è quello **attivo**: ogni pubblicazione va subito in linea (store protetto da password).
- 654 file su 656 aggiornati. **Rifiutati da Shopify** `sections/main-product.liquid` e `templates/product.json`: il blocco "TI · Disponibilità ed
  energia" superava i 25 caratteri. Il sync su GitHub risultava riuscito. Nome accorciato; `scripts/theme_preflight.py` ora controlla la lunghezza.
- Un file rifiutato non viene rinviato da solo quando si corregge la causa altrove: GitHub invia solo i file cambiati. Va modificato anche quello
  (`product.json` è stato riformattato per questo).
- Dopo ogni pubblicazione confrontare i file dello store con il branch (`theme.files.checksumMd5`). `templates/index.json` risulta diverso solo per
  l'ordine delle chiavi.

## Catalogo

| | |
|---|---|
| Prodotti | 1.962: 1.825 attivi, 137 bozze (tutte a prezzo 0) |
| Collezioni | 130, handle `b2c-*`; 43 con prodotti; nessuna con foto, descrizione, modello o campi |
| Campi prodotto | `icecat.filter_*` e `catalog.*`, con i nomi che il tema si aspetta |
| Varianti, foto, codici | Una variante ciascuno; foto, SKU ed EAN sempre presenti |
| Disponibilità | Scorte > 0: 616; su ordinazione: 1.346 (vendita consentita a scorte finite) |
| Classe energetica | 660 prodotti |

## Da decidere o completare

1. **Menu:** ha 3 voci (Grandi elettrodomestici, Piccoli elettrodomestici, Accessori) e 3 livelli. Il Figma ha le categorie al primo livello e un quarto
   livello con le tipologie.
2. **247 prodotti senza categoria** (238 attivi): soprattutto Franke, CM e Nobili, cioè miscelatori e accessori. Miscelatori e Accessori risultano vuoti.
3. **713 lavelli senza tipologia:** il materiale c'è (`icecat.filter_sink_material`), le collezioni per materiale sono vuote.
4. **Nessuno sconto:** nessun prezzo barrato né prezzo minimo a 30 giorni. Promo della settimana, banner e "-X%" restano nascosti.
5. **Assenti:** recensioni, `icecat.scheda`, `custom.scheda_eprel` e gli altri documenti, prodotti per servizi e Garanzia+, foto della home, pagina Marche.
6. **Disponibilità:** 23 prodotti hanno scorte che non coincidono con `icecat.filter_pronta_consegna`.
7. **Marche senza logo nel tema:** CM, Airforce, Hotpoint, Nobili, Hisense, TASCA, Elleci, JURA, Gorenje, Pando (compare il nome).

## Modifiche fatte nello store (2026-12-23)

Script con la richiesta del cliente "correggi tutto questo". Copie e dati in [docs/shopify/trovaincasso-store](../shopify/trovaincasso-store).

| Cosa | Dettaglio | Come tornare indietro |
|---|---|---|
| Classificazione | `catalog.*` scritto su 239 prodotti senza categoria e 711 lavelli senza tipologia, dove era vuoto (`classificazione-prodotti.csv`, con il criterio) | Svuotare i campi dei prodotti elencati |
| Menu `main-menu` | Struttura del Figma, 3 livelli | `menu-backup-2026-12-23.json` |
| Collezioni | Campi `custom.sottocategorie`, `famiglia`, `reparto`, `foto_ambiente`, `guida_*`, `plc.categoria`; modello `categoria-principale` su 7; 7 foto ambientate | Togliere modello e campi |
| Nuove collezioni | `novita`, `piu-venduti`, `promo` (si riempie da sola con i prezzi barrati) | Eliminarle |
| Foto | 22 file `ti-home-*` | Eliminarle da Contenuti › File |
| Pagina | `marche`, modello `page.marche` | Eliminarla |
| Servizi | 4 prodotti in **bozza, senza prezzo**: consegna, installazione, ritiro usato, Garanzia+ | Eliminarli |

**Esclusi dalla classificazione (10):** climatizzatori Beko (nessuna categoria nell'albero), detergente, panno, alzata per torte, Smeg CPS615NR, due lavelli
senza materiale indicato.

**Servono dal cliente:** prezzi di servizi e Garanzia+, prezzi precedenti e prezzo minimo a 30 giorni, testi delle guide, prodotti da collegare a "Lasciati
ispirare" (quelli delle foto non sono nel catalogo).

## Barra verde sopra la testata (Figma `42:985`, `118:2483`)

- **Causa:** il blocco link non aveva un menu, quindi mostrava tutto `main-menu`. Ora usa il menu `barra-superiore` (creato nello store): Aiuto, Confronta, Contattaci.
- **Recensioni:** blocco "TI · Recensioni negozio", 4,9/5 e 2.087, letti il 2026-12-23 nel footer di trovaincasso.it. Si aggiornano a mano dall'editor.
- **Diverso dal Figma:** niente X e TikTok (il negozio non ha questi profili).
- **Telefono:** solo le recensioni, centrate; link e social sono nel menu.
- Nello store: pagina `aiuto` (modello `page.faq`), pagina `contact` rinominata "Contattaci".
- **Confronta:** con prodotti già scelti apre la finestra di confronto di Hyper, altrimenti la pagina `confronta` che spiega come fare.

## Wishlist (come MisterCucina)

Cuore in testata con contatore, finestra, pulsante "Aggiungi ai preferiti" nella scheda, pagina `preferiti` con le card aggiornate. Lista nel browser
(`localStorage` `ti-wishlist`), non legata all'account. A differenza di MisterCucina la finestra non mostra il prezzo, che sarebbe quello del giorno del
salvataggio.

## Servizi (tabella cliente del 22/12/2026, scelta il 2026-12-23)

6 prodotti `servizio-consegna-*`, 4 opzioni ciascuno, più Garanzia+ 3 anni a 25 €. Tag `mc-addon`, inventario non tracciato, `seo.hidden`. Il gruppo viene dai
campi `catalog.*` (`snippets/ti-delivery-group.liquid`); eccezioni con `mc.gruppo_consegna`. Nessun servizio per cappe, lavelli, congelatori, microonde a libera
installazione. Il servizio segue la quantità dell'elettrodomestico. Le 3 bozze generiche senza prezzo sono state eliminate.

## Traduzioni automatiche (23/12/2026)

Tra le 14:59 e le 15:30 UTC sono comparse traduzioni `it` di testi già italiani: menu, collezioni, prodotti e campi `catalog.*` ("Lavastoviglie" → "Dishwasher").
Con il campo tradotto il tema non riconosce il gruppo e non propone consegna e installazione. Tolte con `rimuovi-traduzioni.py`; copia in
`traduzioni-it-backup-2026-12-23.tar.gz`. **Non** toccate, perché giuste: email, privacy, filtri, testi del tema e del checkout, voci dell'account.
Finché la lingua principale resta l'inglese, un'app o l'auto-traduzione può ricrearle: va messo l'italiano come principale (Impostazioni › Lingue).

## Footer, ricerca, spedizioni (23/12/2026)

- **Menu** `footer-info`, `footer-spedizioni`, `footer-catalogo`, `footer-bottom`; pagina `spedizioni` (template `page.spedizioni`).
- **Footer:** verde con newsletter gialla sotto i 1024 px. Ragione sociale e partita IVA dal footer di trovaincasso.it.
- **Tariffe di spedizione:** blocchi "Tariffa di spedizione" della sezione `ti-shipping`; senza blocchi la tabella non compare. I prezzi di consegna e
  installazione vengono dai prodotti-servizio.
- **Prodotti simili** (`ti-similar-products`): stessa sottocategoria, prezzo più vicino. Usati nel confronto e in "Potrebbe interessarti anche".
- **Classe energetica:** forni e cappe sulla scala A+++–D (A è gialla), gli altri A–G. Sui piani cottura compare solo con cappa integrata.
- **Wishlist:** cuore anche sulle card e sotto il titolo della scheda.

## Scheda prodotto come MisterCucina (23/12/2026, sera)

- **Consegna e installazione:** tre caselle (consegna / consegna e installazione, una esclude l'altra / ritiro dell'usato). Prezzi e varianti della tabella del
  22/12: il ritiro è compreso, quindi si sceglie solo con una consegna. Su MisterCucina il ritiro da solo è un servizio a parte: qui non è stato creato.
- **Specifiche tecniche:** 10 righe e "Scopri di più" per tutte le altre. Dal campo `icecat.scheda`, altrimenti dai campi filtro e dalla descrizione.
- **PDF sotto "In evidenza":** campo `custom.documenti` (Icecat, script in `docs/shopify/trovaincasso-store/icecat/`). 564 prodotti su 1.825: le altre
  marche non sono in Open Icecat e chiedono un account Full Icecat; elenco in `icecat/senza-pdf.csv`. Per annullare: `metafieldsDelete` dei due campi.
- **In evidenza:** 3 riquadri. **Confronto:** 4 prodotti in tutto, titoli su 2 righe.
- **Barra verde:** blocco "TI · Widget HTML" per il codice Feedaty; vuoto non mostra nulla. Tolti voto e numero scritti a mano, anche dal footer.

## Promo della settimana e linguetta "Offerte per te" (23/12/2026)

- **Codice INCASSO30:** -30% (percentuale dedotta dal nome e dal Figma) su `b2c-forni`, `b2c-piani-cottura`, `b2c-lavastoviglie`, dal 23/12 al 31/12/2026
  ore 23:59, non cumulabile, senza limite di utilizzi. Servizi esclusi. Script: `promo.py`.
- **Elenco delle promo:** metaobject `ti_promo` (codice, sconto, inizio, fine). Nell'editor la sezione e la linguetta hanno la scelta "Promo e codice sconto".
  Un codice nuovo va creato in Sconti **e** aggiunto qui, con le stesse date. Alla scadenza sezione e linguetta spariscono.
- Nei testi della linguetta `[codice]`, `[sconto]` e `[fine]` prendono i valori della promo.
- **Notebook (1024-1599 px):** "Novità" banner + 3 prodotti; "Acquista per categoria" 4 per riga, 2 righe.
- **Ricerca:** a pillola, centrata, larga fino a 900 px.

## Lookbook "Lasciati ispirare" (23/12/2026)

- Sezione `ti-lookbook` al posto dei tre riquadri `custom-content`: slider con foto larghe/strette, punti con nome e prezzo, "Acquista il look".
- Foto `ti-home-lookbook-1..3.jpg` (originali larghi del Figma) in File. Prodotti nell'editor, fino a 4 per foto, con la posizione in %.
- Uguali alla foto: Franke FMY 45 (caffè) e Franke FSM 804 (piano). Simili: Whirlpool GOWL 958 e Smeg SFP6401TB (la cucina Smeg non è a catalogo),
  Whirlpool GWD1ABF (cassetto), Airforce B-OX TSE 90 (cappa Elica). Lo dice la nota nell'elenco dei prodotti.
- Testata: profilo con la sola icona (`customer_account_style: icon-only`).

## Bottoni come nel Figma (23/12/2026)

- Home e footer da computer: pillole nere (bianche sulle foto), alte 48 px; verdi con angolo da 6 px su telefono, nelle card e nelle altre pagine.
  Misure da `1:2867` e `118:2580`. Tutto in fondo a `assets/ti-theme.css`. Superata la proposta "verde 6 px ovunque" di `trovaincasso-figma-hyper.md`.
- Riquadri accanto allo slider: prodotto su verde chiaro (`ti-home-riquadro-*.jpg`), senza i testi demo del Figma ("Fino a 100 €", "Da 199 €").
- **Pubblicazione:** un'impostazione nuova in un file `*-group.json` va persa se arriva a Shopify prima della sua sezione. Serve un secondo invio del JSON:
  lo mostra `cmp.py`.

## Home: offerte, sottocategorie, recensioni (23/12/2026)

- **Banner e "Le nostre offerte":** nessun prodotto ha un prezzo barrato, quindi usano la promo INCASSO30 (setting "Promo e codice sconto"). Il -40% del Figma
  non è stato messo: nessuno sconto reale lo raggiunge. Per averlo: codice in Sconti, voce in Metaobject › Promo, scelta nel banner.
- **Raccolte a mano:** `offerte-in-corso` (15: forni, piani, lavastoviglie con più scorta) e `novita-in-evidenza` (10 con foto). `novita` è automatica e il
  23/12 mostrava i prodotti appena importati, senza foto. Script `raccolte.py`.
- **Sottocategorie:** sezione `ti-chips`, 17 collezioni di quarto livello scelte nell'editor.
- **Recensioni:** sezione `ti-reviews`, 5 recensioni vere copiate alla lettera da feedaty.com/it/recensioni/trovaincasso, con data. Accetta anche il codice del widget.
- **CI:** `scripts/install-theme-check.sh` riprova quando npm non risponde (errore `EAI_AGAIN` del 23/12, run 51371832190), con cache.
