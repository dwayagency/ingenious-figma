# Audit 1:1 Figma ↔ tema Shopify (MisterCucina)

Data: 23/12/2026.
- **Figma:** file `jvPNNsPKD8nbvPFUqfd2WH`, pagina `1:2`. Tavole esportate a grandezza reale: 12 desktop a 1920 px e
  4 mobile a 390 px.
- **Sito:** tema live `tema-mc-installabile`, fotografato alle stesse larghezze. Lo store è protetto da password.
- **Metodo:** confronto affiancato, pagina intera e fascia per fascia. Le immagini sono in
  `evidenze/06-audit-figma/` (`OV-*.jpg`: Figma a sinistra, sito a destra).

Legenda:
- **=** corrisponde;
- **≈** stessa struttura, piccole differenze;
- **✗** non corrisponde;
- **voluto** = differenza decisa nelle fasi 1–5 o su richiesta;
- **dati** = dipende da contenuti o dati del cliente non presenti.

## 1. Riepilogo per tavola

| Tavola Figma | Pagina del sito | Esito | Note principali |
|---|---|---|---|
| 01 Home `1:1443` / M01 `115:2836` | `/` | ≈ | Le sezioni ci sono tutte, nello stesso ordine. Mancano per scelta: biglietto CUCINA30, «Preferiti dai clienti», «Dicono di noi», Feedaty |
| 02 Collezione `41:1026` / M02 `116:3062` | `/collections/b2c-forni` | ≈ | Hero, pillole, barra strumenti, card promo, griglia 4 colonne e «Carica altri» uguali. Filtri diversi (vedi §2.2) |
| 03 Prodotto `43:1421` / M03 `116:3398` | scheda Hisense GM773XF (lo Smeg CX91GMBL non è in catalogo) | ≈ | Struttura uguale; diversi blocchi tolti per scelta (vedi §2.3) |
| 04 Mini-carrello `43:1932` | drawer | ≈ (fatto 23/12) | Checkbox dei servizi sotto ogni prodotto, Garanzia+ sotto i prodotti, checkout arancione. Manca la confezione regalo |
| 06 Menu `151:5211` | «Tutte le categorie» | = | Colonne, sottocategorie, «Vedi tutti» e card foto uguali; contenuti dal menu reale |
| 06b Marche `305:22816` | voce «Marche» | non verificato | Il passaggio del mouse non apre il pannello: la voce porta alla pagina Marche |
| 07 Categoria L1 `151:5431` | `/collections/b2c-cottura` | ≈ (fatto 23/12) | Pagina di presentazione: card sottocategoria con le tipologie, «I più venduti», marche, guida. «Vedi tutti» apre la griglia con i filtri |
| 08 Carrello `153:5685` / M10 `163:8061` | `/cart` | ≈ (corretto) | Card prodotti con intestazione, «Riepilogo ordine», pulsante arancione, Garanzia+ e fattura sotto |
| 09 Ricerca `153:6093` | `/search?q=induzione` | ≈ (fatto 23/12) | Riepilogo «N prodotti · N categorie», tab, chip «Cerchi una categoria?», «Pagine e guide» (se ci sono), filtri aperti, «Carica altri» |
| 10 Accedi `155:6346` | `/account/login` | ✗ (piattaforma) | Il sito usa la pagina di accesso di Shopify (nuovi account cliente), personalizzabile solo dal pannello |
| 11 Ordini `155:6676` | account | non verificato | Richiede un cliente con ordini |
| 12 Spedizioni `155:7027` | `/pages/spedizioni` | ≈ (corretto) | Tolte le immagini segnaposto. Tabella tariffe assente (tariffe non confermate) |
| 05 Chi siamo `47:1780` | — | dati | La pagina non esiste nello store (testi del cliente mancanti) |

## 2. Dettaglio

### 2.1 Header e footer (tutte le pagine)

| Elemento | Figma | Sito | Esito |
|---|---|---|---|
| Barra promo | testi demo | testi reali, programmabili | = (voluto) |
| Pre-header | Feedaty, Assistenza · Spedizioni · Contattaci, social | link uguali; Feedaty assente; solo Facebook e Instagram | ≈ (Feedaty: codice mancante; social: solo quelli configurati) |
| Header | «Accedi / Registrati» | icona profilo, cuore preferiti, carrello | voluto (richiesta 22/12) |
| Menu | voce «Accessori» | assente | dati: collezioni accessori vuote |
| Footer: contatti | Servizio clienti, Chiamaci, Scrivici, Sede | Scrivici, Sede | dati: telefono e orari mancanti |
| Footer: menu | Chi siamo, FAQ, Blog, Chat, Diritto di recesso, Spedizioni, Garanzia; Accessibilità e Termini in basso | solo voci con pagina esistente | dati: pagine non create; «Spedizioni» ora esiste e si può aggiungere al menu del footer |
| Mobile | nessuna barra in basso | barra Home · Prodotti · Contattaci · Carrello (Hyper) | ✗ da decidere |

### 2.2 Home e collezione

| Elemento | Figma | Sito | Esito |
|---|---|---|---|
| Card prodotto | stelle e recensioni | assenti | voluto (D04: nessuna recensione senza feed reale) |
| Card prodotto | «Prezzo più basso degli ultimi 30 giorni» | compare solo con sconto | ≈ |
| Card prodotto | badge NOVITÀ / −8% | dipendono dai dati | ≈ |
| «Acquista per reparto» | «24 prodotti · da 223 €» | «569 prodotti» | dati: prezzo minimo da calcolare (D12) |
| «Il meglio della cottura» | 6 prodotti su 2 righe | 6 su 2 righe | = (**corretto**, era 3) |
| Confronto | «Quale forno fa per te?», «Confronta altri forni» | uguale | = (**corretto**, prima «Quale elettrodomestico…») |
| Newsletter | «fino al −10%» | promo disattivata | voluto (D06–D07) |
| Collezione: hero | descrizione e link guida | solo titolo | dati: descrizione della collezione vuota |
| Collezione: filtri | Tipologia, Marca, Alimentazione, Prezzo, Colore (pallini) | Brand, Disponibilità, Prezzo, Classe energetica, Tipologia | ≈ (filtri da configurare in Search & Discovery: Alimentazione e Colore) |
| Collezione: barra strumenti | «Mostra 12 · 24 · 36» | assente; c'è «Confronta» | ≈ |

### 2.3 Scheda prodotto

| Elemento | Figma | Sito | Esito |
|---|---|---|---|
| Galleria | foto in un box | box quadrato, foto centrata | = |
| Marca, titolo, codice, prezzo, disponibilità | — | — | = |
| Stelle, «Solo 3 pezzi rimasti» | presenti | assenti | voluto (D04, D29) |
| Rate Klarna / Scalapay / PagoLight | presenti | assenti | voluto (D14, promessa non verificata) |
| «Altre misure e colori» | presente | assente | dati: alternative non collegate |
| Servizi | 3 checkbox (10/15/20 €) | «Consegna e installazione» con prezzi per gruppo + RAEE | voluto (tabella cliente 22/12) |
| Garanzia+ | — | — | = |
| Pulsanti | «Acquista ora», Apple Pay, Amazon Pay | Shop Pay e «Altre opzioni di pagamento» (pagamento rapido nativo di Shopify) | ≈ |
| Riga sotto i pulsanti | Preferiti · Consiglio | Preferiti · Consiglio · Confronta | = (+ richiesta) |
| Box «Consegna stimata… Reso entro 14 giorni» | presente | assente | voluto (D14) |
| «In evidenza» | 4 riquadri + 3 PDF | 3 riquadri + PDF Icecat | voluto (richiesta 22/12) |
| «Completa la cucina» | presente | assente | voluto (D14) |
| Tab e specifiche | tab con specifiche | tab con specifiche, 10 righe + «Scopri di più» | = |
| Recensioni dei clienti | presenti | assenti | voluto (D04) |
| Correlati e barra fissa | — | — | = |

### 2.4 Carrello, mini-carrello, pagine di servizio

| Elemento | Figma | Sito | Esito |
|---|---|---|---|
| Carrello: tabella | card con intestazione Prodotto · Quantità · Totale | uguale | = (**corretto**) |
| Carrello: riepilogo | «Riepilogo ordine» grigio: Subtotale, Spedizione, Sconti, Codice sconto, Totale (IVA inclusa), pulsante arancione | Coupon, Subtotale, Spedizione, Totale (IVA inclusa), pulsante arancione | ≈ (**corretto**; riga «Sconti», marchi di pagamento ed elenco ✓ non aggiunti) |
| Carrello: servizi | — | checkbox per prodotto | voluto (richiesta 22/12) |
| Mini-carrello | servizi, Garanzia+ in evidenza, «Ti serve la fattura?», «Vai alla cassa» arancione | prodotti, Nota/Coupon, «Ti serve la fattura?», «Visualizza carrello» + checkout (ora arancione) | ✗ da completare |
| Spedizioni: disponibilità | 3 riquadri con pallino | 3 riquadri, senza immagini | ≈ (**corretto**: prima c'erano 3 immagini segnaposto grigie) |
| Spedizioni: tariffe | tabella per categoria («importi di esempio») | testo «calcolato al checkout» | voluto: le tariffe esempio non sono reali |
| Categoria L1 | intro, 4 card sottocategoria con link, «I più venduti in Cottura», «Le marche di Cottura», guida | banner, pillole, filtri, griglia, guida | ✗ |
| Ricerca | tab, chip categorie, filtri aperti, «Pagine e guide», «Carica altri» | filtri chiusi, numeri di pagina | ✗ |

## 3. Correzioni fatte in questo audit (anteprima e store, commit sotto)

1. **Spedizioni (e Chi siamo):** le sezioni a colonne senza immagini non mostrano più i segnaposto grigi; i riquadri
   hanno lo stile a card grigia.
2. **Home:** «Il meglio della cottura» ha 6 prodotti su 2 righe. Il confronto ha titolo, testo e pulsante del Figma.
3. **Carrello:**
   - card prodotti con intestazione;
   - colonna «Riepilogo ordine» (Subtotale, Spedizione, Totale IVA inclusa);
   - campo coupon;
   - «Nota sull'ordine» tolta, come nel Figma;
   - checkout arancione.
4. **Mini-carrello:** pulsante di checkout arancione.

## 4. Differenze ancora aperte (in ordine di impatto)

| # | Cosa | Lavoro | Serve |
|---|---|---|---|
| A1 | ~~Categoria L1 (07)~~ | fatto: sezione `mc-collection-l1` (le L1 sono le voci di 2° livello del menu `main-menu` con figli; con ordinamento, filtri o pagina 2 torna la griglia) | — |
| A2 | ~~Ricerca (09)~~ | fatto: categorie e pagine dalla ricerca predittiva di Shopify; la tab «Pagine» compare solo se ci sono pagine | — |
| A3 | ~~Mini-carrello (04)~~ | fatto: stesse checkbox del carrello; le righe servizio non sono ripetute nel drawer | — |
| A4 | Barra in basso su mobile (non presente nel Figma) | si spegne dal tema | decisione |
| A5 | Filtri «Alimentazione» e «Colore» | configurazione in Search & Discovery (pannello) | operatore |
| A6 | Footer: contatti completi e pagine legali | dati e testi del cliente | cliente |
| A7 | «da X €» nelle categorie (D12) | eseguire lo script del prezzo minimo | operatore |
| A8 | Accesso (10) | personalizzazione dei nuovi account cliente dal pannello Shopify | pannello |
| A9 | Pannello «Marche» (06b) e Ordini (11) | verifica | — |
