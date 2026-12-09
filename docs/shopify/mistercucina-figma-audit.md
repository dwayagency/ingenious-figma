# MisterCucina: Figma vs tema live (audit del 2026-12-09)

Confronto board per board della pagina Figma `MISTERCUCINA` (`1:2`) con il negozio live
(https://mistercucina-azh6x0ib.myshopify.com/), a 1920 px e a 390 px. Board controllate: 01–12, 02b, 06b,
il popup newsletter (`Dialog`) e le schermate mobile M01–M14, M02b, M06b. Le BACKUP sono escluse.

Non contano come differenze (scelte richieste):
- PDP senza box consegna/resi;
- schede prodotto al posto di "Completa la cucina";
- rate solo Klarna;
- nessuna variante;
- B2B fuori ambito.

Legenda: **[tema]** = da sviluppare o correggere nel tema · **[admin]** = contenuto o impostazione nell'admin
Shopify · **[Shopify]** = non personalizzabile (pagine ospitate da Shopify, pulsanti di pagamento dinamici).

## 0. Già corretto durante l'audit

- PDP mobile: la barra delle schede faceva scorrere la pagina di lato di 11 px. Corretto.
- PDP: la descrizione compariva due volte, nella colonna d'acquisto e nella scheda "Descrizione". Ora c'è solo nella scheda.
- Home: in "I preferiti dai clienti", "La cucina su misura", "Shop the look" e "Set incasso" il prezzo era vuoto
  (le impostazioni prodotto vuote valgono `""` in `index.json`). Ora compare il prezzo di riserva. **Da fare [admin]:**
  scegliere i prodotti reali in queste sezioni dell'editor, altrimenti restano i prezzi demo del Figma.

## 1. Da fare nell'admin (nessun codice)

| # | Cosa | Dove | Impatto |
|---|---|---|---|
| A1 | Formato prezzo: oggi "€264,40" / "€788,40 EUR", in Figma "264,40 €" | Impostazioni › Generali › Valuta › Formattazione: `{{amount_with_comma_separator}} €` | tutto il sito |
| A2 | Refuso "Piccoli elettrodomestrici" e "Accessori per elettrodomestrici"; gruppi "Grandi/Piccoli elettrodomestici" (Figma: "Grande/Piccolo elettrodomestico") | Contenuti › Menu › main-menu | header, megamenu, menu mobile |
| A3 | Pagine mancanti (404): Chi siamo, Spedizioni, FAQ, Garanzia, Accessibilità; policy Spedizione, Rimborsi, Termini non compilate. 7 link dell'header e del footer sono rotti | Contenuti › Pagine; Impostazioni › Policy | header, footer |
| A4 | Prodotti non pubblicati: circa 4 su 5 non sono sul canale Online Store (Cottura 530 visibili su 2186). "Macchine caffè e cassetti da incasso" ha 0 prodotti visibili, quindi mancano la sua colonna nel megamenu, la card in L1 e la pill | Prodotti › canali di vendita | menu, L1, PLP |
| A5 | Immagini e descrizioni delle collezioni (L1 Cottura: foto lifestyle a tutta card, descrizione sotto l'H1 e nel banner) | Prodotti › Collezioni | 02, 07, M02, M09 |
| A6 | Prodotto "Garanzia+ 3 anni" da creare e collegare nel blocco "MC · Garanzia+" (`warranty_product`): oggi la scelta non aggiunge nulla al carrello | Prodotti + editor tema › PDP | PDP, carrello |
| A7 | Recensioni: stelle e "N recensioni" vuote ovunque. Serve un'app che scriva `reviews.rating` / `reviews.rating_count` | app recensioni | card, PDP |
| A8 | Prezzo minimo 30 giorni (`custom.prezzo_minimo_30_giorni`), prezzi barrati (`compare_at_price`) e badge (tag `novita`, `custom.etichetta`). Oggi c'è un solo prodotto in saldo | prodotti / import | card, PDP |
| A9 | Filtri: rinominare "Brand" in "Marca" e "Tipologia" in "Categoria" dove serve; aggiungere Alimentazione e Colore (con swatch); riordinare | app Search & Discovery | 02, 09, M07 |
| A10 | Pertinenza della ricerca: con "induzione" escono lavatrici, moka e grattugie | Search & Discovery (sinonimi, boost) | 09, M11 |
| A11 | Social: solo Facebook e Instagram (Figma: anche X, TikTok, Pinterest) | Editor tema › MisterCucina › Social, oppure Impostazioni › Brand | header, footer |
| A12 | Titolo pagina "Contact", in inglese | Pagine › contact | contatti |
| A13 | Logo e colori nelle pagine account Shopify (oggi "mistercucina" in testo e pulsante viola); menu account "Orders/Profile" da tradurre | Impostazioni › Checkout e account › Personalizza; Navigazione › Customer account menu | 10, 11 |
| A14 | Metodi di pagamento in footer, PDP e carrello (Figma: Visa, Mastercard, PayPal, Amex, Rate; Apple Pay e Amazon Pay in PDP) | Impostazioni › Pagamenti | footer, PDP |
| A15 | Hero home, tile 4: "Macchine caffè" → "Macchine caffè da incasso"; 3ª citazione in "I preferiti dai clienti" | editor tema › Home | home |

## 2. Non personalizzabile (da allineare nel Figma)

- **10 Accedi / registrati e 11 I miei ordini** sono pagine dei nuovi account cliente ospitate da Shopify (login con
  codice via email, senza password). Non si possono riprodurre:
  - header e footer del sito, foto laterale;
  - campi password, form di registrazione separato;
  - menu laterale, "Ciao Giulia";
  - colori dei badge degli ordini.

  Si possono personalizzare logo, colori, font e angoli (A13). "Dati di fatturazione", "Consegna prevista" e
  "Richiedi assistenza" richiedono un'app con estensione degli account cliente. **Consiglio:** aggiornare le board 10/11/M12/M13 al flusso email + codice.
- **Pulsanti di pagamento dinamici:**
  - "Acquista con Shop", G Pay e Shop Pay nel carrello: si possono solo attivare o disattivare;
  - Apple Pay compare solo su Safari.
- **Tariffe di spedizione reali:** sono calcolate al checkout. Gli importi per categoria nelle board sono di esempio.

## 3. Lavoro sul tema, per priorità

### Alta
1. **Header mobile: barra di ricerca a pillola** sotto il logo ("Cerca forni, frigoriferi, cappe…"). Manca in tutte le
   pagine (M01, M02, M03, M11). `snippets/search.liquid`, `sections/header.liquid`, CSS.
2. **Footer mobile come Figma:**
   - accordion Azienda / Categorie / Assistenza;
   - box newsletter arancione con campo e pulsante nella stessa pillola;
   - contatti come righe di testo, pagamenti come pillole.

   Oggi le colonne sono tutte aperte e la newsletter è una sezione separata. `mc-footer.liquid`, `mc-footer-contacts.liquid`, `mc-newsletter`.
3. **PDP: blocchi mancanti:**
   - breadcrumb;
   - "In evidenza" (4 riquadri da metafield + Etichetta energetica / EPREL / Manuale PDF) sotto la galleria, dove oggi la colonna è vuota;
   - "Altre misure e colori" (chip-link a modelli simili; togliere il variant picker inutilizzato);
   - "Servizi MisterCucina" (consegna al piano +24 €, installazione +79 €, ritiro dell'usato);
   - sezione recensioni con àncora `#recensioni`.
4. **PDP mobile:** le schede vanno ad accordion (in Figma: Descrizione +, Specifiche aperta, …); oggi la barra è tagliata a destra.
5. **Pagina carrello (08 / M10):**
   - titolo "Cart" → "Il tuo carrello (N)" + breadcrumb;
   - togliere o tradurre "You may also like" (card Horizon base);
   - righe prodotto in card con intestazione, marca, Cod./EAN, disponibilità, "Rimuovi";
   - box Garanzia+;
   - card "Riepilogo ordine": Subtotale, Spedizione, Sconti, codice sconto + "Applica", Totale IVA inclusa, "Procedi al checkout", nota consegna, chip pagamenti, checklist;
   - riepilogo non a tutta altezza (`extend_summary: false`).
6. **Carrello laterale (04 / M04):**
   - "Servizi aggiuntivi" con checkbox;
   - upsell Garanzia+ compatto;
   - Subtotale / Spedizione / Totale invece di "Totale stimato … EUR";
   - CTA "Vai alla cassa" invece di "Check-out";
   - velo scuro dietro al drawer.
7. **PLP (02):**
   - 4 colonne invece di 3;
   - tile promo "Offerta del mese" nella griglia;
   - barra strumenti in box ("N prodotti · filtri attivi", "Ordina per", "Mostra 12·24·36", vista Griglia/Lista).
8. **Vista lista (02b / M02b):** non esiste. Servono il toggle e la card lista: specifiche, EAN, chip servizi,
   box acquisto con consegna stimata e spedizione. Da decidere se "Confronta" e "Preferiti" (assenti nel tema) rientrano nell'MVP.
9. **Ricerca (09 / M11):** oggi è la pagina standard di Horizon. Mancano:
   - breadcrumb;
   - H1 "Risultati per "…"" con i conteggi;
   - tab Prodotti / Categorie / Pagine;
   - pill "Cerchi una categoria?";
   - sidebar filtri verticale + griglia a 4 colonne;
   - box "Pagine e guide";
   - "Carica altri risultati".
10. **L1 mobile (M09):** card sottocategoria a tutta larghezza con una riga di pill che scorre (oggi 2 colonne con pill su 5 righe).
11. **Menu Marche mobile (M06b):** mancano le 9 tile "Le più cercate" e la lista A–Z con lettere di gruppo.
12. **Chi siamo (05 / M05):** nuovo template `page.chi-siamo` con:
    - hero navy;
    - 4 valori numerati;
    - "Come lavoriamo" in 4 passi;
    - pill delle categorie;
    - CTA arancione.
13. **Spedizioni, disponibilità e garanzia (12 / M14):** nuovo template `page.spedizioni` con:
    - legenda disponibilità;
    - tabella tariffe per categoria;
    - card Garanzia / Resi / Fattura;
    - FAQ ad accordion;
    - box contatti.

    Una policy Shopify non può avere questo layout.
14. **Home mobile (M01):** il tema impila il layout desktop (pagina lunga 14.600 px contro 8.350 in Figma).
    - "I protagonisti" deve essere una fila che scorre, non 10 card in griglia.
    - Le altre sezioni hanno una variante mobile propria in Figma: countdown rosa, USP a elenco, reparti 2×2, su misura a carosello, set incasso a lista, brand 3×2, Instagram 2×2.

### Media
- **Popup newsletter (Dialog):** non esiste. Serve una nuova sezione con ritardo, cookie di chiusura e form `customer`.
- **Card prodotto mobile (PLP, ricerca, correlati):**
  - pulsante "+" tondo sull'immagine invece del CTA pieno;
  - SKU visibile;
  - testi brevi ("Disponibile · 3/5 gg", "Miglior prezzo 30 gg");
  - "Scheda energetica" accanto al badge.
- **Filtri:**
  - conteggio "(124)" accanto alle opzioni;
  - slider prezzo;
  - titoli dei gruppi più grandi, senza divisori.
- **Filtri mobile (M07):**
  - bottom sheet;
  - "Filtri" invece di "Filtro";
  - pulsante "Cancella";
  - "Mostra N prodotti".
- **Barra PLP mobile:** pillole "Filtri (1)" e "In evidenza ▾" e chip dei filtri attivi con "Cancella tutto".
- **Paginazione:** "Stai visualizzando X di N" + barra + "Carica altri" al posto dello scroll infinito (PLP, ricerca).
- **L1 (07):** "I più venduti" e "Tutti i prodotti" mostrano gli stessi prodotti. Serve un offset o un altro ordinamento in `mc-category-landing`.
- **Garanzia+ in PDP:**
  - opzioni affiancate;
  - scelta e spunte rosse;
  - "+89,99 € · 2,50 €/mese";
  - versione compatta su mobile.
- **Fattura:**
  - nel drawer, blocco rosato con bordo rosso, icona e interruttore;
  - nella pagina carrello, form nella colonna sinistra a 2 colonne;
  - "Codice SDI o PEC" unico, "Email per la fattura", checkbox "indirizzo uguale";
  - segmento navy.
- **Drawer mobile:** margini di 16 px; CTA visibile senza scorrere.
- **Linguetta "Offerte per te":** copre i contenuti su mobile (PLP, PDP, totale del carrello). Va nascosta su mobile e nel carrello.
- **Header desktop:** bug della tendina "Categorie" (etichetta che sparisce, angolo squadrato); contorno ellittico dentro le card collezione nella ricerca predittiva.
- **Tooltip dello Shop the look su mobile:** tagliato ("Smeg Conce…").
- **Home desktop:** hero mobile con angoli arrotondati e puntini; loghi mancanti per Hotpoint, De'Longhi, AEG, Ariete, Daewoo, LG (`mc-brand-logo.liquid`).
- **404:**
  - testi in inglese ("Page not found", "Continue shopping") in `templates/404.json`;
  - card senza `mc-product-info`.
- **Contatti:** pulsante "Submit" in inglese, nessuna introduzione o recapito.

### Bassa
- **Megamenu:**
  - tipologie in ordine alfabetico (Figma: ordine per importanza);
  - velo più chiaro;
  - colonne più larghe.
- **06b:** colonne leggermente più larghe; card "in evidenza" spostata.
- **Pre-header:** link a 13 px (Figma 15). Marquee: spazio tra i messaggi doppio.
- **Carrello:** icona a borsa (Figma: cestino).
- **Ricerca desktop:** larga fino a "Contattaci" con lente arancione. È una scelta del 2026-12-02, da confermare.
- **PDP:**
  - barra sticky a tutta larghezza;
  - riga rate in riquadro grigio;
  - correlati a 5 colonne;
  - galleria mobile con cuore, contatore "1/4" e miniature.
- **Card:** doppio badge "-25%" + "OFFERTA" (Figma uno solo).
- **Footer desktop:** colonne più a sinistra e più larghe; freccia nel selettore paese.
- **Pill delle tipologie in L1:** bordo grigio regular (oggi arancione semibold, scelta voluta).

## 4. Cosa corrisponde già

- **Header e sticky:** header a 3 righe (marquee, pre-header Feedaty, header navy con ricerca, Contattaci, Accedi, carrello con badge) e sticky.
- **Home desktop:** le 18 sezioni nello stesso ordine e con lo stesso testo.
- **Menu:** megamenu 06 (struttura, riga attiva, promo), 06b e `/pages/marche`, menu mobile M06 e M08.
- **Collezioni:** banner navy, breadcrumb, pill sottocategorie, sidebar filtri.
- **Card griglia:** logo, Cod., semaforo, prezzo, IVA, 30 gg, classe energetica, CTA, sconto con "Risparmi".
- **L1 desktop:** card, più venduti, marche, box guida.
- **PDP:** galleria, titolo, prezzo, Klarna, disponibilità, Garanzia+ (struttura), quantità + carrello, schede con specifiche.
- **Carrello:** blocco "Ti serve la fattura?" nel drawer; form fattura funzionante nella pagina carrello.
- **Stile:** font Albert Sans, colori navy/arancio, pulsanti a pillola.

Screenshot del confronto (temporanei, nella sessione): `scratchpad/audit/figma/*.png` (Figma) e
`scratchpad/audit/<gruppo>/live-*.png` (live).
