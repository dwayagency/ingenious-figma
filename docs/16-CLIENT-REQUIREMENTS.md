# 16 · Requisiti del cliente e checklist

Ogni voce indica: priorità (P0 blocca la vendita, P1 grave, P2 qualità), chi la risolve e dove è descritta.

## A. Informazioni da ricevere dal cliente (checklist unica)

- [ ] **P0 · Piano e apertura:** piano Shopify a pagamento, dominio definitivo, data di rimozione della password (07).
- [ ] **P0 · Testi legali approvati:** Termini e condizioni di vendita, Recesso / Resi / Rimborsi, Spedizioni, Cookie policy, Note legali (ragione sociale, P. IVA, sede, PEC, REA). Oggi esiste solo la Privacy (07, 13).
- [ ] **P0 · Etichette energetiche UE e schede EPREL** per tutte le categorie soggette (08 §2). Sono dati del middleware ma la decisione è del cliente.
- [ ] **P1 · Recapiti:** telefono del servizio clienti, **orari** (rimossi dal sito perché non confermati), indirizzo completo della sede (oggi "Mosciano Sant'Angelo (TE)", città confermata dall'indirizzo dello store), email `clienti@mistercucina.it` (confermata).
- [ ] **P1 · Regole commerciali dei servizi** (10):
  - consegna al piano, installazione e ritiro sono per unità o per riga?
  - quali categorie sono compatibili (es. installazione gas, ritiro solo per grandi elettrodomestici)?
  - ci sono zone escluse?
- [ ] **P1 · Garanzia+:**
  - condizioni contrattuali approvate (benefit mostrati: "Riparazione o sostituzione", "Tecnico a domicilio", "Zero franchigia");
  - fornitore della garanzia;
  - prodotti esclusi;
  - prezzo unico (25 €) o per fascia di prezzo?
- [ ] **P1 · Spedizioni** (13):
  - soglia gratuita 55 € anche per elettrodomestici fino a 204 kg?
  - zone UE e internazionale da tenere?
  - i servizi contano per la soglia?
- [ ] **P1 · CUCINA30:** confermare che il 30% vale anche per servizi e Garanzia+ (11).
- [ ] **P1 · Tempi di consegna** mostrati ("3/5 giorni", "circa 30 giorni") (08 §3).
- [ ] **P2 · Recensioni:** account Feedaty, snippet widget, metodo per le recensioni prodotto (12).
- [ ] **P2 · Tracking:** ID GA4, Google Ads, Meta Pixel; scelta della CMP (15).
- [ ] **P2 · Promozioni reali** per la barra in alto, la newsletter e la voce "Offerte" (11).
- [ ] **P2 · Pagine:** contenuti di Chi siamo, FAQ, Assistenza, Garanzia, Accessibilità (template pronti: `page.chi-siamo`, `page.spedizioni`, `page`).
- [ ] **P2 · Testimonianze reali** per "Dicono di noi" / "I preferiti dai clienti", oppure conferma di lasciarle nascoste (12).
- [ ] **P2 · Social:** URL di X, TikTok, Pinterest, YouTube se esistono (oggi Facebook e Instagram).

## B. Configurazioni amministrative Shopify (checklist unica)

- [ ] Policy in Impostazioni › Policy (Termini, Rimborsi, Spedizioni, Note legali). I link nel tema compaiono da soli.
- [ ] Pagine Chi siamo, FAQ, Spedizioni, Resi, Garanzia, Accessibilità, Cookie, con i template indicati, e poi le voci di menu: `mc-topbar` (Spedizioni), `mc-footer-azienda` (Chi siamo, FAQ), `mc-footer-assistenza` (Diritto di recesso, Spedizioni, Garanzia), `mc-footer-legal` (Termini, Accessibilità, Cookie).
- [ ] Menu `mc-header`: decidere "Offerte" (collezione offerte reale) e "Accessori" (oggi nascosto perché vuoto).
- [ ] Definizioni metafield (script dry-run: `docs/rc/data/metafield-definitions.py`).
- [ ] **SKU** per i 4 servizi.
- [ ] Nascondere i servizi da ricerca e sitemap anche a livello di piattaforma: metafield `seo.hidden = 1` sui 4 prodotti servizio. Il tema li esclude già dai risultati.
- [ ] Spedizioni: zone, tariffe a peso o per collo se previste, location del profilo (oggi 2 su 5).
- [ ] Pagamenti: verificare gateway, Klarna (citato nella PDP: **confermarne l'attivazione**, altrimenti nascondere il blocco "MC · Rate Klarna"), Apple Pay / Google Pay, Shop Pay.
- [ ] 794 prodotti attivi non pubblicati: pubblicare o mettere in bozza.
- [ ] Inventory policy: "Continua a vendere" su tutti i 3.875 prodotti fisici: confermare (08).
- [ ] App: Feedaty / recensioni, Google & YouTube, Facebook & Instagram, banner cookie.
- [ ] Account cliente: branding dei nuovi account (logo, colori).
- [ ] Checkout: branding (logo, colori, font) in Impostazioni › Checkout.
- [ ] GitHub: approvare e fare il merge della release candidate (29); facoltativo, un environment `shopify-live` con revisori obbligatori (26).

## C. Attività del middleware (checklist unica)

Vedi 14 §3. In sintesi:
- [ ] leggere `_mc_key` / `_mc_parent` / `_mc_parent_variant`;
- [ ] mappare i servizi;
- [ ] aggiornare `filter_pronta_consegna` con lo stock;
- [ ] documenti UE;
- [ ] `altri_modelli`;
- [ ] compare-at + Omnibus;
- [ ] pesi mancanti (31);
- [ ] categorie mancanti (12);
- [ ] descrizioni duplicate (431 gruppi);
- [ ] immagini mancanti (70);
- [ ] test di contratto con un ordine di prova.
