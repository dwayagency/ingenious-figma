# Trovaincasso: audit finale (23/12/2026)

**Esito: non è finito.** Il sito si naviga e il carrello funziona, ma oggi **un ordine non si può completare**: non c'è nessuna tariffa di spedizione.

Fonti: controllo dal vivo dello store (8 pagine, computer e telefono), lettura con l'Admin API, confronto tra tema e Figma.
Chi: **Tema** = lo sviluppa Claude · **Store** = Claude può farlo con il tuo via libera · **Voi** = serve un dato, una scelta o l'admin.

> **Aggiornamento, stessa sera:** risolti sul branch i punti 8–14, 16, 18, 19, 20; tolte dallo store le traduzioni sbagliate (4). Restano 15 e 17 e quanto dipende da voi.

## 1. Bloccanti: senza questi non si vende

| # | Cosa | Situazione | Chi |
|---|---|---|---|
| 1 | Tariffe di spedizione | Nessuna zona e nessuna tariffa; 5 sedi senza tariffe | Voi: tariffe per categoria. Poi Store |
| 2 | Pagamenti | Non leggibili da qui. Da attivare e provare: carte, PayPal, bonifico, Klarna, Scalapay, PagoLight | Voi |
| 3 | Testi legali | C'è solo la privacy, in inglese e con testo automatico. Mancano termini di vendita, resi e recesso, spedizioni, note legali. Il link "condizioni d'uso" della newsletter porta a un errore 404 | Voi: testi approvati |
| 4 | Traduzioni automatiche sbagliate | "Lavaggio" → "Washing", "Lavastoviglie" → "Dishwasher". Titolo alterato in 48 dei primi 250 prodotti letti | Store: toglierle |
| 5 | Lingua principale | È l'inglese, con i testi già in italiano: è l'origine del punto 4 | Voi: Impostazioni › Lingue |
| 6 | Ordine di prova | Mai fatto. Verifica servizi, Garanzia+, fattura, IVA, email | Insieme, dopo 1 e 2 |
| 7 | Dominio e password | Vetrina protetta, dominio `myshopify.com` | Voi, alla fine |

## 2. Pronto ma non ancora pubblicato

Barra superiore (Aiuto, Confronta, Contattaci) · wishlist · consegna e installazione per tipo di elettrodomestico · ricerca in testata ·
pulsante "Tutte le marche" · griglia 4 / 3 / 2 / 1.

## 3. Difetti del tema da correggere

| # | Gravità | Difetto | Dove |
|---|---|---|---|
| 8 | Alta | Con quantità 2 la riga mostra il prezzo di un pezzo solo (il totale è giusto) | Drawer; carrello da telefono |
| 9 | Alta | Le 3 colonne del footer mostrano solo "Search": servono 3 menu | Tutte le pagine |
| 10 | Alta | Classe energetica: "A+" ha un colore peggiore di "A". Scala vecchia (A+++–D, forni e cappe) e nuova (A–G) sono mescolate | Card e scheda |
| 11 | Media | Titoli neri su foto scure in "La differenza è nei dettagli" | Home |
| 12 | Media | "Confronta con prodotti simili" affianca a un forno uno scaldapiatti e rubinetti | Scheda |
| 13 | Media | Pulsante "Visualizza i dettagli" tagliato | Confronto |
| 14 | Media | Sottotitoli coperti dalla foto | Riquadri categoria su telefono |
| 15 | Bassa | Prezzo "€484,70" invece di "484,70 €" | Store: formato valuta |
| 16 | Bassa | Il carrello vuoto invita a scegliere una categoria, ma non ne mostra | Drawer |
| 17 | Bassa | Pagine pesanti (circa 700 KB di HTML) su home e categorie | Prestazioni |

## 4. Parti del Figma non ancora sviluppate

| # | Parte | Nota |
|---|---|---|
| 18 | Pagina "Spedizioni, disponibilità e garanzia" (tavola 12, M14) | Dipende dalle tariffe (1) |
| 19 | Risultati di ricerca (09, M11) | Oggi c'è quella standard di Hyper: funziona, ma senza categorie e guide suggerite |
| 20 | Footer: versione verde per telefono, newsletter gialla, icone di pagamento | Con il punto 9 |
| 21 | Riga principale della testata: "Contattaci" con icona, campo di ricerca grigio e arrotondato | Il resto c'è |
| 22 | Popup newsletter e linguetta "Offerte per te" | Configurati ma spenti: servono promozioni vere |
| 23 | Pacchetto incasso (forno + piano + cappa) | Serve l'app Shopify Bundles e la scelta dei prodotti. Shopify non collega servizi ai pacchetti |
| 24 | Instagram a griglia su telefono; miniature in "Collezioni in evidenza" | Minori |
| – | Accesso e ordini (10, 11) | Pagine gestite da Shopify: si personalizzano colori e logo, non la struttura |
| – | B2B, ordine rapido | Fuori dall'MVP |

## 5. Catalogo e contenuti

| # | Cosa | Situazione | Chi |
|---|---|---|---|
| 25 | Filtri | Ci sono solo Disponibilità e Prezzo. Mancano Marca, Larghezza, Alimentazione, Materiale. Senza, "Scegli per" non compare | Voi: app Search & Discovery |
| 26 | Sconti | Nessun prezzo barrato né prezzo minimo a 30 giorni: promo, banner, "Le nostre offerte" e "Promo" restano nascosti | Voi: dati |
| 27 | Classe energetica | Manca su 72 forni e 14 cappe attivi. È presente su 29 piani cottura, che non hanno etichetta UE: da togliere. Mancano tutte le schede EPREL | Voi: dati |
| 28 | Schede tecniche | Nessun manuale, dima d'incasso o scheda completa | Voi: dati (Icecat) |
| 29 | Prodotti senza categoria | 10: climatizzatori Beko, detergenti e pochi altri | Voi: decidere |
| 30 | Tipologia mancante | 34 cappe, 15 cantine vino, 10 altri attivi | Store, dove si ricava |
| 31 | Descrizioni brevi | 294 prodotti attivi con meno di 80 caratteri | Voi |
| 32 | 137 prodotti in bozza | Tutti a prezzo zero | Voi |
| 33 | Recensioni | Prodotto: serve l'app Feedaty. Negozio: 4,9 e 2.087 sono scritti a mano | Voi |
| 34 | Collezioni | Descrizioni quasi tutte vuote; guide da scrivere (testo Cappe già proposto) | Voi / Store |
| 35 | "Lasciati ispirare" | Senza punti: i prodotti delle foto non sono in catalogo | Voi: scegliere |
| 36 | Foto AI della home | Da controllare loghi e dettagli | Voi |
| 37 | Loghi delle marche | Mancano CM, Airforce, Hotpoint, Nobili, Hisense e altre: compare il nome | Voi: file |
| 38 | Blog | Vuoto | Voi, facoltativo |

## 6. Prima di andare online

| # | Cosa | Chi |
|---|---|---|
| 39 | Reindirizzamenti dal sito attuale: oggi 0. Senza, si perde il posizionamento su Google | Voi: elenco indirizzi. Poi Store |
| 40 | Cookie e consenso, Google Analytics, Meta | Voi |
| 41 | Legale: testo di Garanzia+, prezzi, recesso, foto AI, voto recensioni | Voi |
| 42 | Servizi: valgono i prezzi di MisterCucina? Il servizio si moltiplica con la quantità? Zone coperte? | Voi |
| 43 | Coupon, checkout, accesso cliente, email: mai provati | Insieme |
| 44 | Email del negozio: ora è quella dell'agenzia | Voi |
| 45 | Sicurezza: il token può leggere e modificare tutto, clienti compresi. Va ridotto. Cambiare la password della vetrina | Voi, a lavoro finito |

## 7. Cosa funziona già

Home, megamenu, menu telefono, Marche, categorie principali e di prodotto, ordinamento, vista lista, ricerca predittiva, confronto, scheda prodotto,
carrello, richiesta di fattura per privati e aziende (errori, blocco del checkout, dati conservati). Nessun errore JavaScript, nessuna pagina che sborda.
Contenuto principale visibile in 0,6–1,2 secondi.

## Ordine consigliato

1. Pubblicare quanto pronto (§2) e togliere le traduzioni (4).
2. Correggere i difetti 8–16 e completare il footer (9, 20).
3. Voi: lingua, filtri, tariffe, pagamenti, testi legali.
4. Ordine di prova completo.
5. Pagina spedizioni, ricerca, dati di catalogo.
6. Reindirizzamenti, tracciamento, dominio.
