# MisterCucina: configurazioni nell'admin Shopify

Attività da fare nell'admin dello store `mistercucina-azh6x0ib.myshopify.com`, separate dal codice del tema
(`horizon/`). Nessuna è stata eseguita: il brief vieta di cambiare dati commerciali, prodotti, prezzi, stock o
impostazioni sensibili senza autorizzazione. Il tema non le aggira con valori scritti nel codice: dove manca il dato,
mostra un fallback neutro o nasconde il blocco. Ogni fallback è descritto sotto.

Fonte: [audit del 2026-12-09](shopify/mistercucina-figma-audit.md), § 1. A16 è stata aggiunta durante il
completamento (prodotti servizio).

Stati: vedi [THEME_COMPLETION_CHECKLIST.md](THEME_COMPLETION_CHECKLIST.md). «Autorizzazione» indica chi deve
approvare prima di procedere.

## Riepilogo

| ID | Attività | Blocca la produzione | Stato |
|---|---|---|---|
| A1 | Formato prezzo "264,40 €" | Sì (si vede in ogni prezzo) | IN ATTESA DI CONFIGURAZIONE |
| A2 | Refusi e gruppi del menu principale | Sì (refuso visibile nel menu) | IN ATTESA DI CONFIGURAZIONE |
| A3 | Pagine e policy mancanti | Sì (7 link rotti, policy obbligatorie) | IN ATTESA DI CONFIGURAZIONE |
| A4 | Pubblicazione dei prodotti sul canale Online Store | Sì (catalogo incompleto) | IN ATTESA DI CONFIGURAZIONE |
| A5 | Immagini e descrizioni delle collezioni | No | IN ATTESA DI CONFIGURAZIONE |
| A6 | Prodotto "Garanzia+ 3 anni" | Sì, se Garanzia+ è nel perimetro del lancio | IN ATTESA DI CONFIGURAZIONE |
| A7 | App recensioni | No (le stelle restano nascoste) | IN ATTESA DI CONFIGURAZIONE |
| A8 | Prezzo minimo 30 giorni, prezzi barrati, badge | Sì, se si pubblicano sconti (Omnibus) | IN ATTESA DI CONFIGURAZIONE |
| A9 | Filtri Search & Discovery | No | IN ATTESA DI CONFIGURAZIONE |
| A10 | Pertinenza della ricerca | No | IN ATTESA DI CONFIGURAZIONE |
| A11 | Link social | No | IN ATTESA DI CONFIGURAZIONE |
| A12 | Titolo della pagina contatti | No | IN ATTESA DI CONFIGURAZIONE |
| A13 | Branding degli account cliente | No | IN ATTESA DI CONFIGURAZIONE |
| A14 | Metodi di pagamento | Sì | IN ATTESA DI CONFIGURAZIONE |
| A15 | Contenuti della homepage | Sì (claim promozionali da confermare) | IN ATTESA DI DECISIONE |
| A16 | Prodotti servizio (consegna al piano, installazione, ritiro dell'usato) | Sì, se i servizi sono nel perimetro del lancio | IN ATTESA DI CONFIGURAZIONE |

---

## A1. Formattazione della valuta

- **Percorso:** Impostazioni › Generali › Valuta predefinita › Modifica formattazione.
- **Configurazione:**
  - "HTML con valuta" e "HTML senza valuta": `{{amount_with_comma_separator}} €`;
  - lo stesso valore per le email.
- **Motivazione:** oggi i prezzi appaiono come "€264,40" e "€788,40 EUR". Figma e l'uso italiano vogliono "264,40 €".
- **Impatto:** ogni prezzo del sito (card, PDP, carrello, drawer, ricerca predittiva) e le email.
- **Prerequisiti:** nessuno.
- **Stato:** IN ATTESA DI CONFIGURAZIONE. Il tema usa il filtro `money` e si adegua da solo.
- **Verifica:** una PDP e il carrello mostrano "264,40 €", senza "EUR" e senza il simbolo davanti.
- **Autorizzazione:** proprietario dello store (impostazione globale).

## A2. Correzioni del menu principale

- **Percorso:** Contenuti › Menu › `main-menu`.
- **Configurazione:**
  - correggere "Piccoli elettrodomestrici";
  - correggere "Accessori per elettrodomestici", se il refuso è presente;
  - rinominare i gruppi in "Grande elettrodomestico" e "Piccolo elettrodomestico", come in Figma;
  - ordinare le tipologie per importanza (Figma: Forni, Piani cottura, Cappe… invece dell'ordine alfabetico).
- **Motivazione:** il megamenu, il menu mobile e le pill seguono il menu dell'admin. Il tema non riscrive i titoli.
- **Impatto:** header desktop (06), megamenu, menu mobile (M06, M08).
- **Prerequisiti:** nessuno.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** aprire il megamenu "Tutte le categorie" e il menu mobile: nessun refuso, ordine come nella board 06.
- **Autorizzazione:** responsabile contenuti.

## A3. Pagine e policy mancanti

- **Percorso:**
  - Contenuti › Pagine › Aggiungi pagina;
  - Impostazioni › Policy.
- **Configurazione:**
  1. Creare la pagina "Chi siamo" (handle `chi-siamo`) con modello `page.chi-siamo`.
  2. Creare la pagina "Spedizioni, disponibilità e garanzia" (handle `spedizioni`) con modello `page.spedizioni`.
  3. Creare le pagine FAQ, Garanzia e Accessibilità (modello `page`), oppure togliere i link dal footer.
  4. Compilare le policy Spedizione, Rimborsi e Termini di servizio. Privacy e Recesso vanno verificate da un legale.
  5. Ricontrollare i link del menu footer e del pre-header.
- **Motivazione:** 7 link dell'header e del footer portano a pagine 404. I modelli `page.chi-siamo` e
  `page.spedizioni` esistono nel tema, ma la pagina va creata nell'admin. Il token dell'Admin API in uso non ha lo
  scope delle pagine e la creazione di contenuti non è autorizzata.
- **Impatto:** header, footer, board 05 / M05 e 12 / M14, conformità legale (policy).
- **Prerequisiti:**
  - testi approvati;
  - per la pagina Spedizioni: le tariffe reali (vedi
    [SHOPIFY_PLATFORM_LIMITATIONS.md](SHOPIFY_PLATFORM_LIMITATIONS.md#3-tariffe-di-spedizione)).
- **Stato:** IN ATTESA DI CONFIGURAZIONE. Oggi i modelli si vedono solo in anteprima:
  - `/pages/contact?view=chi-siamo`;
  - `/pages/contact?view=spedizioni`.
- **Verifica:**
  - `/pages/chi-siamo` e `/pages/spedizioni` rispondono 200 con il layout delle board;
  - un crawl dei link di header e footer non trova 404.
- **Autorizzazione:**
  - proprietario dello store;
  - legale, per le policy;
  - responsabile commerciale, per le tariffe.

## A4. Pubblicazione dei prodotti

- **Percorso:** Prodotti › seleziona › Disponibilità › canale **Online Store**. In alternativa, dal middleware di
  catalogo.
- **Configurazione:** pubblicare sul canale Online Store i prodotti vendibili. Oggi i prodotti pubblicati sono 3.763,
  su più di 10.000: l'Admin API limita il conteggio a 10.000.
- **Motivazione:**
  - circa 4 prodotti su 5 non sono visibili;
  - "Macchine caffè e cassetti da incasso" ha 0 prodotti visibili, quindi la sua colonna manca nel megamenu, nella
    landing L1 e nelle pill.
  - I prodotti demo della home (Smeg CX91GMBL, Electrolux FR53X, Franke FSM 654 / 804, ESL5315LO, Haier SBS) sono
    in **bozza con prezzo 0** e non si possono collegare a Shop the look e Set incasso.
- **Impatto:** megamenu, L1, PLP, ricerca, sezioni home che scelgono prodotti.
- **Prerequisiti:** prezzi e disponibilità corretti dal middleware.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:**
  - `productsCount(query: "published_status:published")` torna il numero atteso;
  - la landing L1 Cottura mostra la card Macchine caffè.
- **Autorizzazione:** responsabile catalogo (dato commerciale).

## A5. Contenuti delle collezioni

- **Percorso:** Prodotti › Collezioni › seleziona.
- **Configurazione:**
  - immagine della collezione (foto lifestyle), usata dal banner e dalle card L1;
  - descrizione;
  - metafield `custom.guida_titolo` e `custom.guida_testo` per il box guida. Oggi sono compilati su 1 collezione.
- **Motivazione:** senza immagine il banner mostra il fondo navy e le card L1 usano la foto di un prodotto.
- **Impatto:** 02, 07, M02, M09.
- **Prerequisiti:** foto approvate.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** `/collections/b2c-cottura` mostra la foto nel banner e nelle card delle famiglie.
- **Autorizzazione:** responsabile contenuti.

## A6. Prodotto Garanzia+

- **Percorso:**
  - Prodotti › Aggiungi prodotto;
  - poi Negozio online › Temi › Personalizza › Impostazioni tema › MisterCucina › **Garanzia+ e servizi** ›
    "Prodotto Garanzia+" (`mc_warranty_product`);
  - in alternativa, il blocco "MC · Garanzia+" della PDP (`warranty_product`).
- **Configurazione:**
  - prodotto "Garanzia+ 3 anni" con prezzo reale;
  - **non** è un prodotto fisico: togliere "Questo è un prodotto fisico", così non entra nel calcolo della spedizione;
  - escluso dalla ricerca (tag + filtro, oppure canale);
  - pubblicato su Online Store;
  - inventario non tracciato.
  - Se il prezzo dipende dal prezzo dell'elettrodomestico, servono più prodotti (fasce) o una Function: vedi
    [SHOPIFY_PLATFORM_LIMITATIONS.md](SHOPIFY_PLATFORM_LIMITATIONS.md#4-servizi-e-garanzia-nel-carrello).
- **Motivazione:** il tema aggiunge Garanzia+ solo come prodotto Shopify reale, così il prezzo è quello di Shopify e
  arriva al checkout e all'ordine. Senza prodotto il box non si vede: nessun prezzo inventato.
- **Impatto:**
  - PDP (box Garanzia+, M08);
  - drawer e pagina carrello ("+ Aggiungi Garanzia+" sotto ogni elettrodomestico).
- **Prerequisiti:** condizioni contrattuali della garanzia approvate da un legale; prezzo o fasce di prezzo.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:**
  1. La PDP mostra il box con il prezzo del prodotto.
  2. Scegliere Garanzia+ e premere "Aggiungi al carrello": nel carrello compaiono 2 righe, la seconda con "Abbinato a".
  3. Togliere l'elettrodomestico: la riga Garanzia+ sparisce da sola.
- **Autorizzazione:** responsabile commerciale e legale.

## A7. Recensioni

- **Percorso:** App › Shopify App Store (Judge.me, Okendo, Shopify Product Reviews o simili). Con Feedaty serve il
  suo connettore.
- **Configurazione:** un'app che scriva i metafield standard `reviews.rating` e `reviews.rating_count` sui prodotti,
  oppure che fornisca un blocco app per la PDP.
- **Motivazione:**
  - Card, PDP e sezione `#recensioni` leggono solo dati reali: senza metafield le stelle non compaiono.
  - Le sezioni home "I preferiti dai clienti" e "Dicono di noi" contengono le citazioni del Figma e restano nascoste
    finché non si spunta "Recensioni reali e verificate" (`reviews_confirmed`).
- **Impatto:** card, PDP (H03.5), home.
- **Prerequisiti:** scelta del fornitore (Feedaty è già citato nel pre-header).
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** una PDP con recensioni mostra stelle e "N recensioni", e l'àncora `#recensioni` porta alla sezione.
- **Autorizzazione:** responsabile marketing.

## A8. Prezzi, prezzo minimo 30 giorni e badge

- **Percorso:** prodotti, oppure il middleware di catalogo (preferibile).
- **Configurazione:**
  1. `compare_at_price` solo per sconti reali.
  2. Metafield prodotto `custom.prezzo_minimo_30_giorni`, di tipo money o numero decimale. La definizione **non
     esiste**: va creata e popolata dal middleware.
  3. Badge:
     - tag `novita`;
     - metafield `custom.etichetta`: testo, definizione da creare.
- **Motivazione:** la direttiva Omnibus (art. 17-bis del Codice del Consumo) chiede di indicare il prezzo più basso
  dei 30 giorni precedenti in ogni annuncio di riduzione. Il tema mostra la riga solo se il metafield ha un valore.
- **Impatto:** card, PDP, carrello.
- **Prerequisiti:** storico prezzi nel middleware.
- **Stato:** IN ATTESA DI CONFIGURAZIONE. Oggi c'è un solo prodotto con prezzo barrato.
- **Verifica:** un prodotto in sconto mostra "-N%", "Risparmi" e "Prezzo più basso negli ultimi 30 giorni: X €".
- **Autorizzazione:** responsabile commerciale (dato commerciale).

## A9. Filtri Search & Discovery

- **Percorso:** App › Search & Discovery › Filtri.
- **Configurazione:**
  - rinominare "Brand" in "Marca" e "Tipologia" in "Categoria" dove serve;
  - aggiungere Alimentazione (`shopify.power-source`) e Colore (`icecat.filter_color`, con campioni colore);
  - ordinare: Disponibilità, Prezzo, Marca, Categoria, Classe energetica, misure.
- **Motivazione:** il tema mostra i filtri configurati nell'app, con il conteggio e il cursore del prezzo. Non li
  rinomina nel codice.
- **Impatto:** 02, 09, M07.
- **Prerequisiti:** nessuno.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** `/collections/b2c-forni` mostra i gruppi nell'ordine scelto, in italiano.
- **Autorizzazione:** responsabile e-commerce.

## A10. Pertinenza della ricerca

- **Percorso:** App › Search & Discovery › Sinonimi e Boost prodotto.
- **Configurazione:**
  - sinonimi: induzione ↔ piano a induzione, frigo ↔ frigorifero, lavastoviglie ↔ lavapiatti, …;
  - boost per categoria (`shopify--discovery--product_search_boost.queries`).
- **Motivazione:** con "induzione" escono anche lavatrici, moka e grattugie.
- **Impatto:** 09, M11, ricerca predittiva.
- **Prerequisiti:** A4 (catalogo pubblicato).
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** `/search?q=induzione` mostra prima piani e cucine a induzione.
- **Autorizzazione:** responsabile e-commerce.

## A11. Social

- **Percorso:** Negozio online › Temi › Personalizza › Impostazioni tema › MisterCucina › Social
  (`mc_social_facebook`, `_instagram`, `_x`, `_tiktok`, `_pinterest`, `_youtube`, `_linkedin`).
- **Configurazione:** inserire solo i profili ufficiali esistenti.
- **Motivazione:** il tema mostra solo i social con un URL, mai icone senza link. Figma mostra anche X, TikTok e
  Pinterest, ma i profili non sono stati forniti.
- **Impatto:** pre-header, footer, popup newsletter.
- **Prerequisiti:** URL ufficiali.
- **Stato:** IN ATTESA DI CONFIGURAZIONE. Oggi sono configurati Facebook e Instagram.
- **Verifica:** ogni icona apre il profilo corretto in una nuova scheda.
- **Autorizzazione:** responsabile marketing.

## A12. Titolo della pagina contatti

- **Percorso:** Contenuti › Pagine › "Contact".
- **Configurazione:**
  - titolo "Contattaci";
  - titolo SEO e meta description in italiano.
- **Motivazione:** il `<title>` della pagina è "Contact – mistercucina". L'H1 del tema dice già "Contattaci".
- **Impatto:** SEO, scheda del browser.
- **Prerequisiti:** nessuno.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** il `<title>` di `/pages/contact` è "Contattaci – MisterCucina".
- **Autorizzazione:** responsabile contenuti.

## A13. Account cliente Shopify

- **Percorso:**
  - Impostazioni › Checkout e account cliente › Personalizza (logo, colori, font, angoli);
  - Contenuti › Menu › Customer account menu.
- **Configurazione:**
  - logo MisterCucina;
  - colori navy e arancio;
  - Albert Sans o il font di sistema più vicino;
  - voci del menu in italiano: "Ordini", "Profilo".
- **Motivazione:** le pagine account sono ospitate da Shopify: il tema non le controlla. Vedi
  [SHOPIFY_PLATFORM_LIMITATIONS.md](SHOPIFY_PLATFORM_LIMITATIONS.md#1-account-cliente).
- **Impatto:** 10, 11, M12, M13.
- **Prerequisiti:** logo in SVG o PNG.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** `/account` mostra il logo e i colori MisterCucina; il menu è in italiano.
- **Autorizzazione:** proprietario dello store.

## A14. Metodi di pagamento

- **Percorso:** Impostazioni › Pagamenti.
- **Configurazione:**
  - attivare i metodi previsti: carte (Visa, Mastercard, Amex), PayPal, Klarna (unico pagamento a rate), Apple Pay e
    Google Pay se voluti;
  - **disattivare Scalapay e PagoLight**, se attivi, per il vincolo "rate solo Klarna".
- **Motivazione:**
  - Le icone in footer, PDP e carrello vengono da `shop.enabled_payment_types`, quindi mostrano solo i metodi
    realmente attivi.
  - La riga "Klarna" in PDP è un testo del tema: va confermata quando Klarna è attivo.
- **Impatto:** footer, PDP, carrello, checkout.
- **Prerequisiti:** contratti con i fornitori di pagamento.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:** il footer mostra le icone attese; il checkout propone Klarna e nessun altro pagamento a rate.
- **Autorizzazione:** proprietario dello store e amministrazione.

## A15. Contenuti della homepage

- **Percorso:** Negozio online › Temi › Personalizza › Home.
- **Configurazione:**
  1. Hero, tile 4: "Macchine caffè" → "Macchine caffè da incasso", come in Figma, se la collezione collegata è
     quella giusta.
  2. **Claim promozionali** presi dal Figma e da confermare o sostituire:
     - marquee "Promo Bosch -50%" e "Black Week -30%";
     - hero "Fino al -30% sui forni · Da 299 €" e "Macchine caffè · Da 1.499 €";
     - countdown "Promo lampo".
  3. Feedaty "4,8 / 1.250 recensioni" (impostazioni tema): sostituire con i dati reali o togliere.
  4. Servizi "Consegna al piano +24 €" e "Ritiro dell'usato gratuito" nelle sezioni USP: confermare.
  5. Shop the look, Set incasso, La cucina su misura:
     - scegliere prodotti reali pubblicati;
     - senza prodotto il sito pubblico mostra "Scopri i prodotti →" e nessun prezzo.
  6. "I preferiti dai clienti" e "Dicono di noi": spuntare "Recensioni reali e verificate" solo con recensioni reali.
- **Motivazione:** sono testi del Figma, non dati verificati. Una promozione o un prezzo "da" non veri sono una
  pratica commerciale scorretta (Codice del Consumo, art. 20–23).
- **Impatto:** homepage desktop e mobile.
- **Prerequisiti:** A4 (prodotti pubblicati), A7 (recensioni).
- **Stato:** IN ATTESA DI DECISIONE. Vedi [OPEN_DECISIONS.md](OPEN_DECISIONS.md).
- **Verifica:** ogni claim della home ha una promozione attiva corrispondente nell'admin (sconti) o è stato rimosso.
- **Autorizzazione:** responsabile commerciale e marketing.

## A16. Prodotti servizio

- **Percorso:**
  - Prodotti › Aggiungi prodotto;
  - poi Personalizza › Prodotto › blocco "MC · Servizi" (`service_1` … `service_4`).
- **Configurazione:** un prodotto per servizio, per esempio "Consegna al piano", "Installazione",
  "Ritiro dell'usato". Ogni prodotto:
  - ha il prezzo reale;
  - **non** è un prodotto fisico;
  - ha l'inventario non tracciato;
  - è pubblicato su Online Store ed escluso da ricerca e collezioni (tag e condizioni delle collezioni automatiche).

  Il tag in "Nascondi sui prodotti con il tag" esclude i servizi da prodotti incompatibili, per esempio i piccoli
  elettrodomestici.
- **Motivazione:**
  - il tema aggiunge i servizi spuntati come righe separate collegate all'elettrodomestico (`Abbinato a`, `_mc_parent`);
  - nessun servizio è pre-selezionato;
  - senza prodotti il blocco non appare.
- **Impatto:** PDP (H03.4), drawer, pagina carrello, ordine e middleware ordini.
- **Prerequisiti:**
  - regole commerciali (quantità, compatibilità, zone servite);
  - verifica che il middleware ordini riconosca le righe servizio dalla proprietà `_mc_parent`.
- **Stato:** IN ATTESA DI CONFIGURAZIONE.
- **Verifica:**
  1. Spuntare 2 servizi e aggiungere al carrello: 3 righe, i servizi con "Abbinato a".
  2. Rimuovere l'elettrodomestico: anche i servizi spariscono.
  3. Ordine di prova: le righe hanno la proprietà `_mc_parent` nell'ordine e nel webhook `orders/create`.
- **Autorizzazione:** responsabile commerciale, responsabile logistica e chi gestisce il middleware.
