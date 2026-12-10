# MisterCucina: checklist di pubblicazione

Da seguire in ordine prima di rendere il tema MisterCucina il tema live e di togliere la password dello store. Oggi
il tema è **CODE COMPLETE ma non PRODUCTION READY**: i punti marcati **[blocco]** sono aperti.

Nessuno di questi passi è stato eseguito: pubblicare il tema e cambiare lo store richiedono l'autorizzazione del
proprietario.

## 1. Contenuti e dati (admin)

- [ ] **[blocco]** A1: formato prezzo "264,40 €".
- [ ] **[blocco]** A2: menu principale senza refusi.
- [ ] **[blocco]** A3: pagine Chi siamo, Spedizioni, FAQ, Garanzia, Accessibilità create e assegnate ai modelli giusti.
  Policy Spedizione, Rimborsi, Termini, Privacy e Recesso compilate e validate da un legale.
- [ ] **[blocco]** A4: catalogo pubblicato sul canale Online Store; nessun prodotto a prezzo 0.
- [ ] **[blocco]** A8: `custom.prezzo_minimo_30_giorni` creato e popolato per ogni prodotto scontato (Omnibus).
- [ ] **[blocco]** A14: metodi di pagamento attivi; Klarna unico pagamento a rate.
- [ ] **[blocco]** A15 e D2: claim promozionali sostituiti con promozioni reali o tolti.
- [ ] **[blocco]** D4: punteggio Feedaty reale o blocco tolto.
- [ ] **[blocco]** D11: riga Klarna in PDP confermata o sostituita con Klarna On-site Messaging.
- [ ] **[blocco, se nel perimetro]** A6 e A16: prodotti Garanzia+ e servizi creati, con prezzi e condizioni approvati.
  Regole di quantità (D7) decise.
- [ ] **[blocco, se nel perimetro]** Validation Function contro servizi orfani e quantità errate
  ([SHOPIFY_PLATFORM_LIMITATIONS.md § 4](SHOPIFY_PLATFORM_LIMITATIONS.md#4-servizi-e-garanzia-nel-carrello)).
- [ ] A5: immagini e descrizioni delle collezioni.
- [ ] A7: app recensioni. Dopo l'installazione, spuntare "Recensioni reali e verificate" nelle sezioni home solo con
  recensioni vere.
- [ ] A9, A10: filtri e ricerca.
- [ ] A11: social ufficiali.
- [ ] A12: titolo "Contattaci".
- [ ] A13: branding degli account cliente.
- [ ] Metafield documenti (`custom.etichetta_energetica`, `custom.scheda_eprel`) popolati: l'etichetta energetica
  e la scheda informativa sono **obbligatorie per legge** nelle vendite online
  ([METAFIELDS_AND_DATA_MAPPING.md](METAFIELDS_AND_DATA_MAPPING.md)).
- [ ] Foto definitive caricate nell'editor al posto delle immagini demo (home, popup newsletter).
- [ ] Testo del consenso newsletter e informativa privacy validati.

## 2. Tema

- [ ] Duplicare il tema live attuale come backup.
- [ ] Controllare che il tema di destinazione contenga l'ultimo commit di `template-shopify-mistercucina`. Il tema di
  anteprima viene dal branch `tema-mc-installabile`.
- [ ] Rivedere nell'editor le sezioni con contenuti del Figma (home, header-group, footer-group).
- [ ] Eseguire Theme Check: nessun errore nuovo ([TEST_REPORT.md](TEST_REPORT.md)).

## 3. Verifiche prima della pubblicazione (tema in anteprima)

- [ ] Ordine di prova completo con: un elettrodomestico, un servizio, Garanzia+, un codice sconto e la richiesta di
  fattura.
  - Le proprietà `Abbinato a`, `_mc_parent` e i dati fattura devono arrivare nell'ordine.
  - Il middleware ordini deve leggerli.
- [ ] Rimborso o annullamento dell'ordine di prova.
- [ ] Lighthouse mobile e desktop su home, PLP, PDP e carrello ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).
- [ ] Prova su browser reali: Safari macOS, Safari iOS, Chrome Android, Firefox, Edge. Sono stati provati solo
  Chromium ed emulazione.
- [ ] Crawl dei link interni: nessun 404.
- [ ] Google Rich Results Test su PDP (Product, BreadcrumbList) e Spedizioni (FAQPage).
- [ ] Meta description e immagine social: Preferenze del negozio, oltre ai titoli SEO dei prodotti già sincronizzati.

## 4. Pubblicazione

- [ ] Pubblicare il tema (Negozio online › Temi › Pubblica). Richiede l'autorizzazione del proprietario.
- [ ] Togliere la password dello store (Preferenze › Accesso).
- [ ] Inviare la sitemap a Search Console.
- [ ] Monitorare per 48 ore:
  - errori JS (console / RUM);
  - tasso di aggiunta al carrello;
  - ordini con righe servizio.

## 5. Ritorno indietro

- Ripubblicare il tema di backup del passo 2.
- Le modifiche del tema non toccano prodotti, prezzi o ordini: il ritorno indietro non richiede altro.
