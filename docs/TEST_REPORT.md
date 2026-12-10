# MisterCucina: rapporto dei test

Data: 2026-12-10. Ambiente: store di sviluppo protetto da password `mistercucina-azh6x0ib.myshopify.com`, tema
sincronizzato da `template-shopify-mistercucina`.

**Strumento**
- Playwright con **Chromium** (headless).
- Desktop: 1440 / 1920 px. Mobile: **emulazione** iPhone 13 (390 px, user agent iOS, touch).

**Browser non provati**
- Safari, Firefox, Edge e i dispositivi reali iOS e Android: non disponibili nell'ambiente.
- Stato: **NON ESEGUITO**. Vanno fatti prima del go-live ([GO_LIVE_CHECKLIST.md](GO_LIVE_CHECKLIST.md)).

**Rate limit dello store**
- Cloudflare ha risposto più volte 429 / "verifica della connessione" allo store di sviluppo.
- I test funzionali sono stati eseguiti a gruppi, con pause, e senza caricare immagini, font e analytics.
- Un test interrotto dal limite è indicato come tale, non come superato.

**Nessun dato dello store è stato modificato.** I test usano solo il carrello della sessione, svuotato alla fine.
L'Admin API è stata usata solo in lettura.

## 1. Controlli tecnici

| Controllo | Strumento | Risultato |
|---|---|---|
| Theme Check | `@shopify/theme-check-node` (tutte le regole) | **0 errori**. Avvisi preesistenti di Horizon: ValidSelectDefault ×8 (`hero`, `marquee`, `collection-list`, `_blog-post-title`, `_product-details`), LiquidComplexity ×1 (`product-media-gallery-content`), ExcessiveSettingsCount ×1 (`header`: 42 impostazioni), UnclosedHTMLElement ×6, UnusedDocParam ×43 |
| JSON dei template e dei gruppi | parser JSON + controllo dei riferimenti a sezioni e blocchi | Valido. 11 segnalazioni "block not allowed" sui blocchi privati `_*` di Horizon: falsi positivi del validatore, identici al commit dell'audit |
| Sintassi JS | `node --check assets/mistercucina.js` | Superato |
| Test unitari fattura | `node --test shopify/invoice-request/tests/*.test.*` | **18/18 superati** |
| Errori JS in pagina | Playwright `pageerror` su 11 pagine | 0 |
| Stringhe inglesi | ricerca di testi Horizon in inglese su 11 pagine | 0 |
| Overflow orizzontale | 11 pagine × 10 larghezze (320–1920) | 0 px ovunque |
| Accessibilità | axe-core 4 (WCAG 2.1 A/AA) su 11 pagine | Vedi § 2 |
| SEO | lang, title, canonical, H1, JSON-LD, og:image | Vedi § 3 |
| Link rotti | link interni di header e footer | 7 link a pagine non create (A3) |
| Lighthouse | — | **NON ESEGUITO** (password + rate limit). Vedi [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) |

Pagine controllate:
- home;
- PLP `b2c-forni`;
- L1 `b2c-cottura`;
- PDP `aeg-bss572260m-…`;
- ricerca "lavatrice";
- carrello;
- contatti;
- Chi siamo (`?view=chi-siamo`);
- Spedizioni (`?view=spedizioni`);
- Marche;
- 404.

## 2. Accessibilità (axe-core)

| Pagina | Violazioni | Origine |
|---|---|---|
| Home, PLP, L1, carrello, contatti, Chi siamo, Spedizioni, Marche | 0 | — |
| PDP | `aria-prohibited-attr` ×5 | `.product-recommendations__skeleton-item` di Horizon (core) |
| Ricerca | `scrollable-region-focusable` ×3 | galleria delle card prodotto di Horizon (core) |
| 404 | `scrollable-region-focusable` ×2 | `slideshow-component` di Horizon (core) |

Corrette durante il completamento:
- link immagine senza nome (bundle);
- contrasto dell'occhiello e area cliccabile delle lettere A–Z (Marche);
- doppio H1 in home;
- H1 mancante nella ricerca.

Le violazioni residue sono in componenti core di Horizon e restano invariate, per non divergere dagli aggiornamenti
del tema.

## 3. SEO

| Controllo | Risultato |
|---|---|
| `lang` | "it" su tutte le pagine |
| Canonical | presente su tutte le pagine |
| H1 | uno per pagina (home: nome del negozio, nascosto, stampato da Horizon; ricerca: "Risultati per "…"") |
| JSON-LD | Organization ovunque; BreadcrumbList + Product in PDP; FAQPage in Spedizioni |
| Meta description | solo in PDP (titoli SEO dal middleware). Home e collezioni: da compilare nell'admin |
| og:image | solo in PDP. Immagine social del negozio da impostare nell'admin |
| Titoli | "Contact – mistercucina" sulla pagina contatti e sulle sue anteprime (A12) |
| 404 | stato HTTP 404 |
| Immagini senza alt | 0 |

## 4. Test funzionali

Legenda della colonna Quando:
- **oggi**: test eseguito nella verifica finale del 2026-12-10, pomeriggio;
- **fase N**: test eseguito durante la fase di sviluppo N, sempre il 2026-12-10, e non ripetuto alla fine.

Alcune ripetizioni finali sono state bloccate dal challenge Cloudflare. In quei casi resta valido il test di fase,
indicato con il suo commit.

### Header, menu e footer

| Test | Esito | Quando | Note |
|---|---|---|---|
| Ricerca mobile (pillola) → ricerca predittiva | TEST SUPERATO | oggi | "forno": 14 risultati nel pannello |
| Ricerca predittiva desktop | TEST SUPERATO | fase 7 | Card collezione con un solo contorno (`7fccca2`) |
| Menu "Categorie" | TEST SUPERATO | fase 7 | Apre; si chiude con un clic fuori e con ESC (`[true, false, false]`) |
| Megamenu e menu Marche (desktop e mobile) | TEST SUPERATO | fase 7 | Screenshot d06, d06b, m06 |
| Accordion del footer mobile | TEST SUPERATO | oggi | 3 gruppi chiusi; il clic apre |
| Newsletter (popup) | TEST SUPERATO | fase 7 | Si apre dopo 12 s su desktop e mobile; assente in /cart; pausa dopo la chiusura |
| Invio della newsletter | NON ESEGUITO | — | Creerebbe un cliente nello store (dato reale) |
| Link | TEST FALLITO | fase 1 | 7 link a pagine non create: si risolve nell'admin (A3), non nel tema |
| Header sticky | TEST SUPERATO | oggi | Dopo 2.500 px di scroll l'header resta visibile (top −1 px) |
| Overlay: drawer con ESC | TEST SUPERATO | oggi | Il drawer si chiude con ESC |

### Scheda prodotto

| Test | Esito | Quando | Note |
|---|---|---|---|
| Prodotto disponibile | TEST SUPERATO | oggi | Semaforo verde "Pronta consegna", giallo "Su ordinazione" (da `icecat.filter_pronta_consegna`) |
| Prodotto esaurito | NON APPLICABILE | — | Tutti i prodotti pubblicati sono vendibili anche a stock 0 (`inventoryPolicy: CONTINUE`): nessun prodotto rosso da provare |
| Prodotto scontato | BLOCCATO | oggi | Nessun prodotto pubblicato con `compare_at_price` nella collezione Cottura (A8) |
| Prodotto senza metafield | TEST SUPERATO | fase 3 | I blocchi senza dati non compaiono; nessun riquadro vuoto |
| Prodotto con documentazione completa | BLOCCATO | — | I metafield dei documenti non esistono ancora |
| Prodotto senza etichetta energetica | TEST SUPERATO | fase 3 | Nessun link ai documenti |
| Prodotto con modelli correlati ("Altre misure") | BLOCCATO | — | `custom.altri_modelli` da creare; correlati Search & Discovery vuoti |
| Prodotto senza modelli correlati | TEST SUPERATO | fase 3 | Blocco nascosto |
| Prodotto con servizi | BLOCCATO | — | Prodotti servizio da creare (A16) |
| Prodotto senza servizi | TEST SUPERATO | fase 3 | Blocco nascosto |
| Garanzia+ | BLOCCATO | — | Prodotto da creare (A6) |
| Recensioni | BLOCCATO | — | App recensioni (A7) |
| Accordion mobile | TEST SUPERATO | fase 3 | Specifiche aperta, le altre chiuse (`c67eb31`). Ripetizione di oggi bloccata da Cloudflare |
| Aggiunta al carrello | TEST SUPERATO | oggi | Una riga nel carrello |
| Contatore del carrello | TEST SUPERATO | oggi | Il badge passa a 1 |
| Riga Klarna | IMPLEMENTATO | oggi | "Oppure 3 rate da €303,30 senza interessi con Klarna": da confermare (D11) |

### Carrello e drawer

| Test | Esito | Quando | Note |
|---|---|---|---|
| Aggiunta prodotto | TEST SUPERATO | oggi | — |
| Operazioni rapide consecutive | TEST SUPERATO | oggi | 3 clic veloci → quantità 3, nessun errore |
| Errore di rete in aggiunta | TEST SUPERATO (carrello) | oggi | Carrello invariato. Horizon registrava solo un errore in console: ora il tema mostra "Connessione non disponibile: il prodotto non è stato aggiunto. Riprova." nel box errori del pulsante. Il messaggio è da verificare sullo store, perché il commit è successivo al test |
| Rimozione prodotto principale → servizi orfani | TEST SUPERATO | oggi | Pagina carrello: elettrodomestico + riga collegata + altro prodotto. Dopo la rimozione resta solo l'altro prodotto, 1 riga a schermo, nessun errore JS |
| Servizio orfano già nel carrello all'apertura di /cart | IMPLEMENTATO | — | Codice presente (controllo dopo 800 ms). Test bloccato da Cloudflare |
| Rimozione dal drawer su un'altra pagina | IMPLEMENTATO | — | Stesso evento della pagina carrello. Test bloccato da Cloudflare |
| Modifica quantità, totali drawer = pagina | IMPLEMENTATO | — | Drawer e pagina leggono lo stesso `cart` di Shopify (`255e848`). Test automatico bloccato da Cloudflare: da ripetere |
| Refresh della pagina e persistenza | IMPLEMENTATO | — | Le righe sono nel carrello Shopify, non nel browser. Test automatico bloccato da Cloudflare |
| Fatturazione | TEST SUPERATO | fase 4 | Test unitari 18/18 + form nel drawer e nella pagina |
| Carrello vuoto | IMPLEMENTATO | — | Template Horizon con traduzioni italiane. Test automatico bloccato da Cloudflare |
| Codici sconto | BLOCCATO | — | C'è il campo "Codice sconto". Nessun codice di prova nello store e crearne uno cambierebbe i dati |
| Sconti automatici | BLOCCATO | — | Nessuno sconto automatico attivo |
| Stesso prodotto con servizi diversi | TEST FALLITO (limite) | — | Shopify unisce le righe con stessa variante e stesse proprietà: associazione per variante, non per unità. Serve una Function (D7) |
| Aggiunta / rimozione servizio e garanzia | BLOCCATO | — | Prodotti servizio e Garanzia+ da creare (A6, A16) |
| Checkout | NON ESEGUITO | — | Richiede un ordine di prova: vedi GO_LIVE_CHECKLIST |

### Categoria e ricerca

| Test | Esito | Quando | Note |
|---|---|---|---|
| Griglia, vista lista, scelta ricordata | TEST SUPERATO | oggi + fase 5 | d02b catturata in vista lista (`product-grid-view="list"`) |
| Filtri, conteggi, ordinamento | TEST SUPERATO | fase 5 | Conteggi accanto ai valori, cursore del prezzo, bottom sheet mobile |
| Selettore 12 / 24 / 36 | NON APPLICABILE | — | Limite di piattaforma: 24 per pagina + "Carica altri" (D10) |
| Tile promo | TEST SUPERATO | fase 5 | Non contata come prodotto; nascosta in vista lista |
| "Carica altri" e paginazione | TEST SUPERATO | fase 5 | Funziona anche senza JavaScript (link alla pagina successiva) |
| Risultati di ricerca, tab, pill categorie | TEST SUPERATO | fase 5 | "Risultati per "lavatrice"": 585 risultati |
| Nessun risultato | IMPLEMENTATO | — | Test automatico bloccato da Cloudflare: da ripetere |
| Indietro preserva query e filtri | IMPLEMENTATO | — | Filtri e ordinamento sono parametri dell'URL. Test automatico bloccato da Cloudflare: da ripetere |

### Homepage

| Test | Esito | Note |
|---|---|---|
| Sezioni desktop e mobile | TEST SUPERATO | Screenshot d01 e m01 |
| Carousel / file a scorrimento | TEST SUPERATO | Scroll-snap, 2,15 card per schermata su mobile |
| Countdown | TEST SUPERATO | Testo del claim da confermare (D2) |
| Shop the look | TEST SUPERATO | Tooltip dentro la foto su mobile; il punto aperto sta sopra gli altri |
| Nessun prezzo d'esempio ingannevole | TEST SUPERATO | Sezioni senza prodotto: "Scopri i prodotti →", nessun prezzo |
| Altezza a 390 px | TEST SUPERATO | 8.724 px di contenuto principale (Figma 8.349 px) |

### Pagine istituzionali

| Test | Esito | Note |
|---|---|---|
| Chi siamo, Spedizioni (template, FAQ, configurabilità) | TEST SUPERATO (anteprima) | Visibili con `?view=`. Le pagine vanno create (A3) |
| Contatti | TEST SUPERATO | "Contattaci", introduzione, "Invia messaggio". Titolo "Contact" da cambiare nell'admin (A12) |
| 404 | TEST SUPERATO | Italiano, stato HTTP 404, card MisterCucina |

## 5. Browser

| Browser | Tipo | Esito |
|---|---|---|
| Chromium desktop (1440, 1920) | reale (headless) | Provato |
| iPhone 13 (WebKit UA su motore Chromium) | emulazione | Provato |
| Safari macOS, Safari iOS reale, Chrome Android reale, Firefox, Edge | — | NON ESEGUITO |
