# MisterCucina: decisioni aperte

Punti che il tema non può chiudere da solo: scelte commerciali, legali o di design. Per ognuno ci sono le opzioni,
la raccomandazione e il comportamento attuale del tema. Stato di tutte le voci: IN ATTESA DI DECISIONE.

| ID | Tema | Chi decide | Blocca la produzione |
|---|---|---|---|
| D1 | Ricerca desktop larga con lente arancione (L05) | Design | No |
| D2 | Claim promozionali in home e marquee | Commerciale / legale | **Sì** |
| D3 | "Confronta" e "Preferiti" nella vista lista | Prodotto | No |
| D4 | Punteggio Feedaty "4,8 / 1.250" | Marketing | **Sì** (dato da verificare) |
| D5 | Tariffe di spedizione per categoria | Logistica / commerciale | **Sì** (pagina Spedizioni) |
| D6 | Servizi "Consegna al piano +24 €" e "Ritiro dell'usato gratuito" | Commerciale / logistica | **Sì**, se pubblicati |
| D7 | Regole di quantità dei servizi | Commerciale | **Sì**, se i servizi sono attivi |
| D8 | Prezzo di Garanzia+ (fisso o in base al prodotto) | Commerciale / legale | **Sì**, se Garanzia+ è attiva |
| D9 | Card mobile: "+" rotondo o pulsante con testo | Design | No |
| D10 | "Mostra 12 · 24 · 36" | Design | No |
| D11 | Riga "N rate con Klarna" in PDP | Commerciale | **Sì** (claim) |
| D12 | Puntini dell'hero mobile | Design | No |
| D13 | Selettore paese nel footer | Design | No |
| D14 | Loghi delle marche mancanti | Marketing | No |
| D15 | Board account 10 / 11 / M12 / M13 | Design | No |
| D16 | Sezione "Forni multifunzione" su 2 file | Contenuti | No |

## D1. Ricerca desktop larga (L05)
- **Stato attuale:** la barra arriva fino a "Contattaci" con la lente arancione. È una scelta del 2026-12-02.
- **Opzioni:**
  - A. tenere la barra larga;
  - B. tornare alla larghezza del Figma.
- **Raccomandazione:** A. È più usabile in un catalogo di oltre 3.700 prodotti. Aggiornare la board 01.

## D2. Claim promozionali
- **Testi:**
  - marquee (`sections/header-group.json`) "Promo Bosch -50%" e "Black Week: fino al -30% sul lavaggio";
  - hero "Fino al -30% sui forni · Da 299 €" e "Macchine caffè · Da 1.499 €";
  - countdown "Promo lampo in corso!" (data di fine nell'editor);
  - "Estensione garanzia 1 anno gratuita".
- **Rischio:** sono testi del Figma. Senza una promozione reale sono pratiche commerciali scorrette (Codice del
  Consumo, art. 20–23). Un codice sconto citato deve esistere davvero.
- **Opzioni:**
  - A. sostituirli con promozioni reali prima del lancio;
  - B. toglierli.
- **Stato attuale:** testi del Figma nell'editor (A15). Il tema non li genera.

## D3. "Confronta" e "Preferiti"
- **Opzioni:**
  - A. fuori MVP;
  - B. app wishlist / compare.
- **Raccomandazione:** A. Nessun pulsante finto nel frattempo: oggi non compaiono.

## D4. Punteggio Feedaty
- **Stato attuale:** "4,8 / 1.250 recensioni verificate" nel pre-header e nella home. Sono valori delle impostazioni
  tema copiati dal Figma.
- **Opzioni:**
  - A. inserire il punteggio reale e aggiornarlo con il widget o l'API Feedaty;
  - B. togliere il blocco.
- **Raccomandazione:** A con il widget ufficiale. Fino ad allora B.

## D5. Tariffe di spedizione
- **Stato attuale:** la tabella della pagina Spedizioni è nascosta, perché gli importi sono vuoti.
- **Serve:** le tariffe reali dei profili di spedizione.

## D6. Servizi citati in home
- **Testi:** "Consegna al piano +24 €" e "Ritiro dell'usato gratuito" (sezioni USP e servizi). Vanno confermati con il
  prezzo dei prodotti servizio (A16), oppure tolti.

## D7. Quantità dei servizi
- **Domande:**
  - un servizio per ogni unità o uno per riga?
  - cosa succede se il cliente cambia la quantità dell'elettrodomestico?
  - due elettrodomestici identici possono avere servizi diversi?
- **Stato attuale:**
  - il servizio è aggiunto con quantità 1;
  - quando l'elettrodomestico viene tolto, i servizi collegati spariscono;
  - le quantità non vengono allineate.
- **Opzioni:**
  - A. un servizio per riga (lo stato attuale);
  - B. allineare la quantità del servizio a quella dell'elettrodomestico, nel tema e con una Validation Function;
  - C. Cart Transform (bundle), che lega servizio e unità.
- **Raccomandazione:** B o C, con la Function. Vedi
  [SHOPIFY_PLATFORM_LIMITATIONS.md § 4](SHOPIFY_PLATFORM_LIMITATIONS.md#4-servizi-e-garanzia-nel-carrello).

## D8. Prezzo di Garanzia+
- **Figma:** "+89,99 € · 2,50 €/mese".
- **Opzioni:**
  - A. un prezzo fisso, cioè un solo prodotto;
  - B. fasce di prezzo, cioè più prodotti scelti per tag;
  - C. percentuale del prezzo, con una Cart Transform Function.
- Le condizioni contrattuali vanno approvate da un legale.

## D9. Pulsante delle card mobile
- **Figma:** "+" rotondo sull'immagine.
- **Stato attuale:** pulsante "Aggiungi al carrello" compatto (40 px) sotto il prezzo, nella PLP e nelle file della
  home.
- **Raccomandazione:** tenere il testo. Più chiaro, e l'area cliccabile è ampia.

## D10. Prodotti per pagina
- **Stato attuale:** 24 per pagina con "Carica altri" e "Stai visualizzando X di N", perché Liquid ha una paginazione
  fissa.
- **Raccomandazione:** aggiornare la board 02.

## D11. Riga Klarna in PDP
- **Stato attuale:** "Oppure N rate da X € senza interessi con Klarna", calcolata dal tema (prezzo diviso il numero di
  rate scelto nell'editor). Si attiva o disattiva dall'editor (`show_instalments`).
- **Rischio:** Klarna ha limiti di importo e di idoneità. Se Klarna non è attivo o il prezzo è fuori soglia, la riga è
  un claim non vero.
- **Opzioni:**
  - A. sostituirla con il blocco app **Klarna On-site Messaging**, che usa le soglie reali;
  - B. tenerla solo con Klarna attivo, con il numero di rate verificato.
- **Raccomandazione:** A.

## D12. Puntini dell'hero mobile
- **Stato attuale:** l'hero è una griglia di tile, non uno slider.
- **Decisione:** l'hero diventa uno slider? Se no, i puntini restano fuori: sarebbero controlli senza funzione.

## D13. Selettore paese nel footer
- **Stato attuale:** il mercato è uno solo (Italia), quindi la freccia non c'è: sarebbe un controllo senza funzione.
- Si aggiunge quando ci saranno più mercati.

## D14. Loghi delle marche
- Hotpoint, De'Longhi, AEG, Ariete, Daewoo, LG e altre marche minori mostrano il nome in testo.
- **Serve:** gli SVG ufficiali, con il permesso d'uso del marchio.

## D15. Board account
- Le board 10, 11, M12 e M13 vanno ridisegnate sul flusso Shopify email + codice. Vedi
  [SHOPIFY_PLATFORM_LIMITATIONS.md § 1](SHOPIFY_PLATFORM_LIMITATIONS.md#1-account-cliente).

## D16. "Forni multifunzione" su 2 file
- **Stato attuale:** due file di prodotti (cottura e freddo) in `index.json`. Figma ne mostra una.
- **Opzioni:**
  - A. tenerle;
  - B. togliere la seconda dall'editor.
