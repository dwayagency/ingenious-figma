# MisterCucina: audit visivo finale (Figma vs tema)

Data: 2026-12-10. Tema: `horizon/` sul branch `template-shopify-mistercucina`, sincronizzato sul tema dello store
protetto da password. Board BACKUP escluse.

**Metodo**
- Strumento: Playwright con Chromium.
- Viewport: desktop 1920 px; mobile iPhone 13 (390 px). Mobile a scala 1 per le pagine intere: oltre circa 5.400 px
  Chromium a scala 3 produce immagini bianche.
- Riferimento: export PNG delle board Figma della pagina `MISTERCUCINA` (`1:2`).
- «Prima»: catture dell'audit del 2026-12-09. «Dopo»: catture del 2026-12-10, dopo tutti i commit di completamento.

**Screenshot** in `docs/audit/screenshots/`:
- `figma/`, `before/`, `after/`;
- `comparison/`: le tre affiancate, nell'ordine **Figma | prima | dopo**.

Non si danno percentuali di conformità: le differenze sono elencate una per una.

Le differenze dovute a **dati dello store** (prodotti in bozza, prezzi, recensioni, prodotti servizio, pagine non
create) non sono difetti del tema. Si chiudono con le attività A1–A16 di
[SHOPIFY_ADMIN_CONFIGURATION.md](SHOPIFY_ADMIN_CONFIGURATION.md).

Differenze presenti in quasi tutte le board, che non si ripetono sotto:
- **Formato prezzo** "€909,90" invece di "909,90 €" (A1).
- **Prodotti mostrati:** il Figma mostra prodotti demo (Smeg, Foster, Elica…) con sconti e recensioni. Lo store mostra
  il catalogo reale, quasi tutto senza sconti e senza recensioni (A4, A7, A8).
- **Marquee:** testi promozionali del Figma, da confermare (A15).

---

## Desktop

### 00 · Dialog (popup newsletter)
- **Prima:** assente.
- **Interventi:**
  - nuova sezione `mc-newsletter-popup`: `<dialog>` modale dopo 12 s;
  - pausa di 14 giorni dopo la chiusura o l'iscrizione;
  - form `customer` con tag `newsletter`;
  - consenso;
  - social reali.
- **Stato finale:** layout a due colonne (foto | testo) come Figma; chiusura con ESC, con il backdrop e con il pulsante
  da 44 px.
- **Screenshot:** `comparison/d00-dialog-newsletter.jpg`.
- **Differenze residue:**
  - foto demo `mc-hero-cucina.jpg` da sostituire nell'editor;
  - icone social: solo quelle configurate (A11).
- **Dipendenze admin:** A11; testo del consenso da validare legalmente.

### 01 · Home
- **Prima:** 18 sezioni in ordine. Prezzi demo nelle sezioni senza prodotto, recensioni d'esempio pubbliche, reparti
  con numeri inventati.
- **Interventi:**
  - reparti con il conteggio reale dei prodotti;
  - nessun prezzo d'esempio nel sito pubblico;
  - recensioni d'esempio nascoste finché non sono confermate;
  - un solo H1;
  - icona carrello a cestino;
  - pre-header 15 px;
  - marquee con spaziatura singola;
  - tile hero con pulsante solo quando hanno un link.
- **Stato finale:** struttura, ordine e stile delle sezioni come Figma.
- **Screenshot:** `comparison/d01-home.jpg`.
- **Differenze residue:**
  - "I preferiti dai clienti" e "Dicono di noi" non compaiono nel sito pubblico (A7, A15);
  - Shop the look e Set incasso mostrano "Scopri i prodotti →" invece del prezzo, finché non si collegano prodotti
    pubblicati (A4).
- **Dipendenze admin:** A4, A7, A15.

### 02 · PLP (categoria foglia)
- **Prima:**
  - 3 colonne;
  - nessuna tile promo;
  - barra strumenti Horizon;
  - scroll infinito.
- **Interventi:**
  - 3–4 colonne;
  - toolbar in box ("N prodotti", ordinamento, griglia / lista);
  - tile promo configurabile, non contata come prodotto;
  - "Stai visualizzando X di N" + "Carica altri";
  - filtri con conteggi e cursore del prezzo.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d02-plp.jpg`.
- **Differenze residue:**
  - "Mostra 12 · 24 · 36" sostituito da 24 per pagina + "Carica altri" (limite di piattaforma);
  - nomi e ordine dei filtri dall'app (A9).
- **Dipendenze admin:** A5, A9.
- **Limiti nativi:** paginazione fissa ([SHOPIFY_PLATFORM_LIMITATIONS.md § 5](SHOPIFY_PLATFORM_LIMITATIONS.md#5-altri-limiti)).

### 02b · PLP vista lista
- **Prima:** assente.
- **Interventi:**
  - card lista con specifiche Icecat, EAN, disponibilità e box acquisto;
  - scelta griglia / lista ricordata;
  - filtri, ordinamento e paginazione invariati.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d02b-plp-lista.jpg`. Cattura della sola finestra (1920×1080): nella cattura a pagina
  intera il ridimensionamento faceva tornare la vista griglia.
- **Differenze residue:** "Confronta" e "Preferiti" assenti (decisione aperta D3); chip servizi assenti (A16).
- **Dipendenze admin:** A16.

### 03 · PDP
- **Prima:**
  - mancavano breadcrumb, "In evidenza", "Altre misure", servizi e recensioni;
  - descrizione duplicata;
  - selettore varianti;
  - barra sticky stretta.
- **Interventi:**
  - breadcrumb con BreadcrumbList;
  - "In evidenza" da Icecat + documenti;
  - "Altre misure e colori" come link a prodotti distinti, senza varianti;
  - servizi e Garanzia+ come prodotti reali;
  - sezione `#recensioni` da dati reali;
  - barra sticky a tutta larghezza;
  - riga Klarna in riquadro grigio;
  - 5 prodotti correlati.
- **Stato finale:** struttura come Figma, senza box consegna/resi e con le schede prodotto al posto di "Completa la
  cucina", come richiesto.
- **Screenshot:** `comparison/d03-pdp.jpg`.
- **Differenze residue:**
  - servizi, Garanzia+, "Altre misure", recensioni e documenti non compaiono perché i dati non esistono (A6, A7,
    A16, metafield da creare);
  - pulsante "Acquista con Shop" invece di Apple Pay / Amazon Pay (pulsanti dinamici).
- **Dipendenze admin:** A6, A7, A8, A14, A16;
  [METAFIELDS_AND_DATA_MAPPING.md](METAFIELDS_AND_DATA_MAPPING.md).
- **Limiti nativi:** pulsanti di pagamento dinamici.

### 04 · Carrello laterale
- **Prima:**
  - "Totale stimato … EUR";
  - "Check-out";
  - nessun velo;
  - servizi e Garanzia+ assenti.
- **Interventi:**
  - "Carrello (N)";
  - righe compatte con Cod. / EAN / disponibilità;
  - "+ Aggiungi Garanzia+" per riga;
  - Subtotale / Spedizione / Totale;
  - "Vai alla cassa";
  - velo;
  - box fattura con i colori del brand;
  - margini di 16 px su mobile;
  - rimozione automatica dei servizi orfani.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d04-cart-drawer.jpg`.
- **Differenze residue:** il pulsante Garanzia+ non compare finché non esiste il prodotto (A6).
- **Dipendenze admin:** A6, A16.

### 05 · Chi siamo
- **Prima:** pagina inesistente (404).
- **Interventi:** template `page.chi-siamo` con hero navy, 4 valori, 4 passi, pill categorie e CTA, tutto
  modificabile.
- **Stato finale:** come Figma, visibile in anteprima (`/pages/contact?view=chi-siamo`).
- **Screenshot:** `comparison/d05-chi-siamo.jpg`.
- **Differenze residue:** nessuna di layout.
- **Dipendenze admin:** A3 (creare la pagina).

### 06 · Megamenu
- **Prima:** velo scuro; colonne strette; tipologie in ordine alfabetico.
- **Interventi:** velo navy al 35 %; colonne 280 / 1fr / 300 con spaziatura di 40 px.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d06-megamenu.jpg`.
- **Differenze residue:** l'ordine delle tipologie segue il menu dell'admin.
- **Dipendenze admin:** A2.

### 06b · Megamenu Marche
- **Prima:** colonne strette.
- **Interventi:** colonne più larghe; contrasto dell'occhiello e area cliccabile delle lettere A–Z a norma WCAG.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d06b-marche.jpg`.
- **Differenze residue:** loghi mancanti per 6+ marche, sostituiti dal nome (servono gli asset ufficiali).
- **Dipendenze admin:** nessuna.

### 07 · Categoria L1 (Cottura)
- **Prima:** "I più venduti" e "Tutti i prodotti" mostravano gli stessi prodotti.
- **Interventi:** prodotti non ripetuti tra le due sezioni.
- **Stato finale:** card famiglia, più venduti, marche, box guida come Figma.
- **Screenshot:** `comparison/d07-categoria-l1-cottura.jpg`.
- **Differenze residue:**
  - card senza foto lifestyle (A5);
  - "Macchine caffè" assente perché ha 0 prodotti pubblicati (A4).
- **Dipendenze admin:** A4, A5.

### 08 · Pagina carrello
- **Prima:**
  - "Cart";
  - "You may also like";
  - riepilogo a tutta altezza;
  - righe senza dettagli.
- **Interventi:**
  - "Il tuo carrello (N)" e breadcrumb;
  - righe in card con marca, Cod., EAN, disponibilità;
  - Garanzia+ per riga;
  - card "Riepilogo ordine" con codice sconto, totale IVA inclusa, nota consegna, metodi di pagamento e vantaggi;
  - form fattura sotto i prodotti;
  - "Potrebbero interessarti anche".
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d08-carrello-pagina.jpg`.
- **Differenze residue:**
  - box Garanzia+ grande assente (A6);
  - Shop Pay e G Pay nel riepilogo (pulsanti dinamici).
- **Dipendenze admin:** A6, A14.
- **Limiti nativi:** pulsanti dinamici.

### 09 · Ricerca
- **Prima:** pagina standard di Horizon.
- **Interventi:**
  - breadcrumb;
  - H1 "Risultati per "…"" con i conteggi;
  - tab Prodotti / Categorie / Pagine;
  - pill delle categorie;
  - sidebar dei filtri;
  - 4 colonne;
  - "Carica altri".
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/d09-ricerca.jpg`.
- **Differenze residue:** pertinenza dei risultati (A10).
- **Dipendenze admin:** A9, A10.

### 10 · Accedi / registrati e 11 · I miei ordini
- **Prima / dopo:** pagine dei nuovi account cliente di Shopify, fuori dal tema.
- **Interventi:** nessuno nel tema; non catturate.
- **Differenze residue:** vedi [SHOPIFY_PLATFORM_LIMITATIONS.md § 1](SHOPIFY_PLATFORM_LIMITATIONS.md#1-account-cliente).
- **Dipendenze admin:** A13.
- **Board da aggiornare:** sì.

### 12 · Spedizioni, disponibilità e garanzia
- **Prima:** pagina inesistente.
- **Interventi:** template `page.spedizioni` con legenda disponibilità, tabella tariffe, card garanzia / resi /
  fattura, FAQ ad accordion (FAQPage JSON-LD) e CTA contatti.
- **Stato finale:** come Figma, in anteprima (`?view=spedizioni`).
- **Screenshot:** `comparison/d12-spedizioni.jpg`.
- **Differenze residue:** tabella tariffe nascosta finché non si inseriscono importi reali.
- **Dipendenze admin:** A3; tariffe reali.

### Extra: Contatti e 404 (senza board dedicata)
- **Prima:**
  - "Submit" e nessuna introduzione nella pagina contatti;
  - 404 in inglese.
- **Interventi:**
  - contatti: breadcrumb, "Contattaci", introduzione, "Invia messaggio";
  - 404 in italiano con card MisterCucina.
- **Screenshot:** `comparison/d-contatti.jpg`, `comparison/d-404.jpg`.
- **Dipendenze admin:** A12.

---

## Mobile (390 px)

### M01 · Home
- **Prima:**
  - pagina di 13.735 px con il layout desktop impilato;
  - nessuna ricerca a pillola;
  - footer con colonne aperte;
  - scroll orizzontale di 1.041 px.
- **Interventi:**
  - pillola di ricerca sotto il logo;
  - file di prodotti a scorrimento (2,15 card per schermata);
  - curated a carosello;
  - USP a elenco con icona;
  - reparti 2×2;
  - set incasso a lista;
  - marche 3×2;
  - Instagram a carosello;
  - hero arrotondato;
  - footer ad accordion con newsletter arancione;
  - linguetta "Offerte per te" nascosta.
- **Stato finale:**
  - contenuto principale di 8.724 px (board Figma: 8.349 px);
  - nessuno scroll orizzontale.
- **Screenshot:** `comparison/m01-home.jpg`.
- **Differenze residue:**
  - card con il pulsante "Aggiungi al carrello" compatto e l'etichetta di disponibilità breve, come nella PLP, invece
    del "+" rotondo del Figma: un pulsante con testo è più chiaro e accessibile (decisione aperta D9);
  - "Forni multifunzione" ha 2 file invece di 1 (scelta di contenuto in `index.json`);
  - recensioni nascoste (A7);
  - puntini dell'hero non aggiunti: non ci sono slide, sarebbero controlli senza funzione.
- **Dipendenze admin:** A7, A15.

### M02 / M02b · Categoria griglia e lista
- **Prima:** barra Horizon; card con CTA pieno; nessuna vista lista.
- **Interventi:**
  - pillole "Filtri (N)" e ordinamento;
  - selettore griglia / lista su una riga;
  - card compatte con etichette brevi;
  - card lista;
  - "Carica altri".
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/m02-categoria.jpg`, `comparison/m02b-categoria-lista.jpg`.
- **Dipendenze admin:** A9.

### M03 · Prodotto
- **Prima:** barra delle schede tagliata (11 px di overflow); nessun accordion; puntini nella galleria.
- **Interventi:** schede ad accordion (Specifiche aperta); contatore "1/N" nella galleria; blocchi PDP come in desktop.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/m03-prodotto.jpg`.
- **Differenze residue:**
  - servizi, Garanzia+ e recensioni nascosti per mancanza di dati (A6, A7, A16);
  - i correlati risultano vuoti nella cattura per il caricamento lazy, non nella pagina reale.
- **Dipendenze admin:** A6, A7, A16.

### M04 · Carrello overlay
- **Interventi:** margini di 16 px, CTA raggiungibile, velo.
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/m04-carrello-overlay.jpg`.
- **Dipendenze admin:** A6.

### M05 · Chi siamo
- **Stato finale:** come Figma, in anteprima.
- **Screenshot:** `comparison/m05-chi-siamo.jpg`.
- **Dipendenze admin:** A3.

### M06 · Menu e M06b · Menu Marche
- **Prima:** la schermata Marche non aveva le tile né la lista A–Z.
- **Interventi:** 9 tile "Le più cercate" + lista A–Z raggruppata, dalla stessa fonte dati del megamenu desktop.
- **Screenshot:** `comparison/m06-menu.jpg`. M06b non catturata: si apre dentro il menu.
- **Dipendenze admin:** A2.

### M07 · Filtri
- **Prima:** drawer laterale "Filtro".
- **Interventi:** bottom sheet "Filtri" con "Cancella", conteggi e "Mostra N prodotti".
- **Screenshot:** `comparison/m07-filtri.jpg`.
- **Dipendenze admin:** A9.

### M08 · Megamenu mobile
- **Stato finale:** livelli del menu dal `main-menu`. Non catturata.
- **Dipendenze admin:** A2.

### M09 · Categoria L1
- **Prima:** card su 2 colonne; pill su 5 righe.
- **Interventi:** card a tutta larghezza; pill su una riga a scorrimento.
- **Screenshot:** `comparison/m09-categoria-l1.jpg`.
- **Dipendenze admin:** A4, A5.

### M10 · Carrello pagina
- **Interventi:** come 08, con il form fattura sotto i prodotti.
- **Screenshot:** `comparison/m10-carrello-pagina.jpg`.
- **Dipendenze admin:** A6.

### M11 · Ricerca
- **Interventi:** come 09, adattato al mobile.
- **Screenshot:** `comparison/m11-ricerca.jpg`.
- **Dipendenze admin:** A10.

### M12 · Accedi e M13 · Ordini
Pagine Shopify: vedi 10 / 11. Non catturate.

### M14 · Spedizioni
- **Stato finale:** come Figma.
- **Screenshot:** `comparison/m14-spedizioni.jpg`.
- **Dipendenze admin:** A3; tariffe reali.
