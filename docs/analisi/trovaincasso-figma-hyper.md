# Trovaincasso: design Figma e tema Hyper a confronto

Data: 23/12/2026. L'analisi è stata fatta in sola lettura; gli interventi successivi sono in §11.

**Dati demo.** Prezzi, sconti, percentuali, date, voti, recensioni e testi promozionali nelle tavole sono dati di esempio: non sono
un riferimento e non contano come difetti. Nel tema ogni valore arriva dalla fonte reale (§8); se il dato manca, l'elemento
non si mostra.

- **Figma:** file `jvPNNsPKD8nbvPFUqfd2WH`, pagina `TROVINCASSO` (`1:3`), letta oggi.
- **Tema:** branch `template-shopify-trovaincasso`, commit `73ea07e`, cartella `hyper/`.
- **Confronto:** tema MisterCucina, branch `template-shopify-mistercucina`.
- **Metodo:** lettura delle tavole e del codice. Il tema non è stato avviato su uno store: il comportamento a schermo è da verificare.
- **Tavole guardate oggi in Figma:** 01, 02, 03, 04, 08, M01. Le tavole 06, 06b, 07 e 12 sono state guardate nei render del repo (precedenti alla testata a tre righe) e controllate in Figma solo nei testi. M03 e M10 sono state controllate solo nei testi, 09 e M11 anche per i caratteri.

## 1. Conclusioni

1. **Design e tema sono compatibili.** La home Figma nasce dal preset "Hyper", lo stesso caricato nel branch. Quasi tutte le sezioni della home hanno già la sezione corrispondente nel tema.
2. **Il tema è ancora quello di fabbrica.** Font, colori, testi e sezioni sono quelli della demo di arredamento. Non c'è niente di Trovaincasso e manca anche il blocco fattura.
3. **Il lavoro vero non è la home.** È in card prodotto, scheda prodotto, carrello, banner categoria e megamenu, e soprattutto nei dati di catalogo che li alimentano.
4. **MisterCucina è un'ottima base di logica, non un tema da copiare.** È su Hyper 1.5.0, Trovaincasso su 2.0.0.
5. **Prima dello sviluppo vanno corretti alcuni punti del design:** stili di pulsante, contrasto, residui della demo e del B2B.

## 2. Stato del template

| Voce | Stato |
|---|---|
| Versione | Hyper 2.0.0 (FoxEcom), preset attivo "Hyper" |
| Contenuto | 115 sezioni, 42 blocchi, 176 snippet, 31 template |
| Personalizzazioni Trovaincasso | Nessuna: né nome, né `#044D3C`, né Space Grotesk |
| Home | 19 sezioni con testi demo in inglese ("Spoke Sofa", "Flash Sale now on!") |
| Collezioni e prodotti collegati in home | Nessuno |
| Italiano | 514 chiavi su 514 presenti in `it.json`; i testi demo nei template restano in inglese |
| Theme Check | 2 errori (corretti, §11), entrambi `CdnPreconnect` (prestazioni, non bloccanti), e 26 avvisi |
| Sincronizzazione | `tema-trovaincasso-installabile` è identico a `hyper/` |
| Blocco fattura | Presente in `shopify/invoice-request/`, **non** inserito nel tema |

**Rischio nella sincronizzazione.** `scripts/sync-horizon-installable.sh` sostituisce tutto il branch installabile con `hyper/`. Se il branch è collegato allo store, le modifiche fatte nell'editor del tema vengono sovrascritte al push successivo. La versione di MisterCucina, che le conserva, è stata adattata a Trovaincasso: vedi §11.

## 3. Impostazioni globali

| Voce | Figma | Tema oggi | Da impostare |
|---|---|---|---|
| Font | Space Grotesk | Instrument Sans | Space Grotesk, disponibile nella libreria Shopify nei pesi 300–700 |
| Peso titoli | Bold in Figma, Semibold nel manuale | 700 | Decidere: Shopify offre anche il 600, quindi si può rispettare il manuale |
| Testo | 15 px | 15 px | Già corretto |
| Larghezza | 1650 px su tela da 1920 | `page_width` 1700 | Già corretta: a 1920 px il tema lascia 135 px per lato, quindi 1650 |
| Primario | `#044D3C` | nero | Pulsante principale |
| Accento | `#FCBE28`, testo `#044D3C` | rosso `#C4301C` | Badge sconto e marquee |
| Sfondo tenue | `#EEF6F1` | `#EDEDED` | Sfondi secondari |
| Verde chiaro | `#AED8C2` | giallo lime `#F4F691` | Fasce promo e recensioni |
| Bordi | `#DDE7E2` | `#E5E5E5` | Bordi |
| Raggio pulsanti | 6 px nelle tavole, pillola in home | pillola | "slightly" = 5 px, il più vicino a 6 |
| Raggio card | 6 px | 10 px | Il tema offre 0, 10 o 20 px: 6 px richiede una riga di CSS |
| Soglia spedizione gratuita | Mai gratuita | 500 | Togliere il blocco `free_shipping_goal` |

I 14 schemi colore demo si possono ridurre a circa 6: bianco, verde tenue, verde scuro, verde chiaro, giallo, foto scura.

## 4. Home, sezione per sezione

**Nativa** = basta configurarla. **Adattare** = sezione nativa più codice o CSS. **Nuova** = da sviluppare.

| # | Sezione Figma | Sezione Hyper | Esito |
|---|---|---|---|
| – | Marquee promo | `scrolling-promotion` nel gruppo header | Nativa |
| – | Pre-header con Feedaty | `topbar` | Adattare: manca lo spazio per il widget |
| – | Header con ricerca e menu | `header` | Adattare: megamenu (vedi §5) |
| 1 | Cerchi categoria | `collection-list-slider` | Nativa |
| 2 | Hero a blocchi `761:24909` | `grid-banner` | Quasi nativa: ha già `column_span` / `row_span`. Il tema demo usa `slideshow`, quindi va sostituita. Il grande "-25%" e la riga "Da 899 €" chiedono CSS |
| 3 | Feedaty + marchi `294:31549` | `brand-logos` | Adattare: il riquadro Feedaty non c'è |
| 4 | Novità / Più venduti | `featured-collection` | Nativa, più la card (§5) |
| 5 | Promo della settimana `748:37734` | `promotion-banner` | **Nuova**: 3 reparti, barra di scadenza e codice. Il nativo ha solo timer e codice |
| 6 | 4 card con prodotto | `custom-content` › `image_card_with_product` | Nativa |
| 7 | Acquista per categoria | `collection-list` | Nativa, sottotitoli da verificare |
| 8 | Collezioni in evidenza | `collection-tabs` | Nativa; le 4 miniature sono da aggiungere |
| 9 | I preferiti dai clienti | `favorite-products` | Nativa |
| 10 | Lasciati ispirare | `lookbook-slider` | Adattare: la sezione elenca i prodotti ma non ha coordinate per gli hotspot. `custom-content` › `lookbook_card_hotspot` le ha, fino a 4 |
| 11 | 2 banner promo | `custom-content` › `image_card` | Nativa, CSS per il numero grande |
| 12 | Pillole di ricerca | `buttons-with-icon` | Nativa |
| 13 | Le nostre offerte | `featured-collection` | Nativa |
| 14 | Chi siamo con badge | `image-with-text` | Nativa |
| 15 | Cosa dicono i clienti | `testimonials` | Nativa, ma solo con recensioni reali |
| 16 | Offerte top | `slider-with-multicolumn` | Nativa |
| 17 | Marquee categorie | `scrolling-promotion` | Nativa |
| 18 | Perché scegliere Trovaincasso | `buttons-with-icon` + `multicolumn` | Nativa |
| 19 | Instagram | `scrolling-gallery-image` | Nativa, foto statiche. Su mobile il Figma ha una griglia 2×2 |
| – | Linguetta "Offerte per te" e popup | `spotlight-picks`, `popup` | Native |
| – | Contatti e footer | `multicolumn-icon`, `footer` | Native; su mobile il Figma è verde scuro con newsletter gialla: CSS |

## 5. Le altre pagine

### Card prodotto: adattare molto
La card compare in home, categoria, ricerca e scheda prodotto: va fatta per prima. Hyper mostra immagine, badge, marca in testo, prezzo e una riga di specifiche. Mancano logo marca, codice, stelle, disponibilità, "Risparmi X €", prezzo dei 30 giorni e classe energetica.

### Categoria (02, 02b, 07)

| Elemento | Hyper | Esito |
|---|---|---|
| Banner verde "Scegli per" | `main-collection-banner` ha solo titolo, testo e immagine | **Nuovo**. Le scelte devono aprire filtri reali (larghezza, alimentazione) |
| Sottocategorie | `collection-list-slider` | Adattare |
| Filtri laterali, ordinamento | Nativi | Servono i metafield e l'app Search & Discovery |
| Griglia / lista | Nativa (`enable_layout_switching`) | Adattare la card lista |
| "Carica altri" con avanzamento | Paginazione nativa | Adattare |
| "Mostra 36 · 72 · 108" | Massimo **36** per pagina, valore fisso | Togliere dal Figma |
| Pacchetto nella barra laterale | I blocchi promo nativi stanno nella griglia | **Nuovo** |
| Pagina di primo livello (07) | Assente | Template dedicato con sezioni native, più marche e guida |

### Scheda prodotto (03)

| Elemento | Hyper 2.0 | Esito |
|---|---|---|
| Galleria, zoom, marca, codice, EAN, barra fissa | Nativi | Configurare |
| In evidenza | `grid-icon-box`, testi uguali per tutti i prodotti | Adattare ai metafield |
| Altre misure e finiture | Assente | **Nuovo**: link a prodotti distinti |
| Consegna, installazione, ritiro | `addon_service` | Adattare: **un solo servizio per prodotto**, il design ne chiede tre |
| Garanzia+ | Assente | **Nuovo**, sulla stessa logica di `addon_service` |
| Rate | Assente | Meglio i blocchi app dei fornitori, che conoscono importi e soglie |
| Apple Pay / Amazon Pay | Pulsanti dinamici Shopify | Ordine e aspetto non si scelgono |
| Pacchetto incasso | `products-bundle` | Adattare; lo sconto va creato in Shopify |
| Schede tecniche | `tabs-content` | Adattare ai metafield |
| Recensioni | Assente | Widget Feedaty |
| Selettore varianti | Attivo | Togliere: i prodotti non hanno varianti |

### Carrello e drawer (04, 08)
- **Vantaggio della 2.0:** il servizio entra nel carrello come riga figlia del prodotto (`parent_id`), con quantità allineata. Shopify documenta che la riga figlia viene rimossa insieme alla principale. È più solido della soluzione costruita per MisterCucina.
- **Codice sconto e nota:** nativi. **Fattura:** da inserire il blocco esistente.
- **"Acquista ora"** e i pagamenti rapidi in scheda prodotto saltano il carrello, quindi anche la richiesta di fattura. Raccomandazione: spegnerli.
- **"Spedizione 50,00 €"** nel riepilogo non è realizzabile così: il costo si conosce al checkout, o con il calcolatore nativo dopo l'indirizzo. Usare "Calcolata al checkout", come già nel drawer.

### Menu, ricerca, pagine informative
- **Tutte le categorie (06):** il pannello a tre colonne non è nativo; `sidebar` è il punto di partenza più vicino.
- **Marche (06b):** loghi, ricerca e A–Z sono da sviluppare. La logica esiste in MisterCucina.
- **Ricerca (09):** nativa, da adattare.
- **Spedizioni (12):** componibile con sezioni native; tabella tariffe e legenda disponibilità da adattare.
- **Account (10, 11):** le tavole sono già state tolte dal documento di approvazione. Con i nuovi account cliente la pagina è di Shopify.

## 6. Problemi nel design da correggere

### Regole per i dati reali

I valori nelle tavole sono demo. Queste regole valgono per il tema, qualunque sia il dato:

1. **Sconti:** percentuale e risparmio si calcolano dai prezzi del prodotto in Shopify, mai da testi scritti a mano. Il
   prezzo di riferimento è il più basso dei 30 giorni (Corte UE, C-330/23), e va mostrato sui prodotti **in sconto**: nelle
   card del Figma compare solo su quelli non scontati.
2. **Garanzia+:** parte da "Garanzia di legge"; la garanzia a pagamento la sceglie il cliente. **Corretto in Figma** (§11).
   Il testo dell'offerta va confermato dal legale.
3. **Totali:** sono quelli del carrello Shopify; un servizio entra nel totale solo dopo che il cliente lo ha aggiunto.
4. **Promozioni:** percentuali, codici e scadenze si inseriscono una volta sola e solo se la promozione esiste. Una promozione
   scaduta si nasconde da sola.
5. **Recensioni:** solo da Feedaty. Senza dati la sezione resta nascosta.
6. **Prezzi "Da …":** calcolati dalla collezione.

### Incoerenze

7. **Tre stili di pulsante:** neri a pillola in home e footer desktop, verdi con angolo da 6 px nelle altre tavole, gialli a pillola nell'hero. Su mobile gli stessi pulsanti sono già verdi. Proposta: primario verde 6 px ovunque, giallo solo nell'hero.
8. **Colori della disponibilità:** nel carrello e nella pagina Spedizioni "Su ordinazione" è grigio; nelle card è giallo.
9. **Residui del B2B:** "per privati e professionisti" e "Richiedi preventivo". Il B2B è fuori dall'MVP.
10. **"Libera installazione" e "Bagno"** sono nel footer ma non nel menu. "Garanzia GR3V" è un nome superato: ora è Garanzia+.
11. **Tre messaggi di garanzia:** "1 anno gratuita" nel marquee, "3 anni" nell'hero senza dire che si paga, Garanzia+ 3 anni a 129,99 €.
12. **Due tempi di consegna:** "2/5 giorni lavorativi" in scheda prodotto e pagina Spedizioni, "3/5 giorni" nelle regole di progetto.
13. **Metodi di pagamento diversi** tra footer (Diners, Discover), scheda prodotto (Klarna, Amazon Pay) e carrello (Bonifico).

### Rifiniture

14. Logo attaccato alla barra di ricerca, icona attaccata ad "Accedi / Registrati".
15. L'etichetta sopra "Lavastoviglie" dice "Cottura": deve essere "Lavaggio".
16. "Le nostre offerte" ha il sottotitolo di "Novità" e un prodotto non scontato (Plados ON3322).
17. La prima testimonianza è tagliata ("due giorn").
18. In categoria tre conteggi diversi: "1 a 36", "9 di 431" e 8 card visibili.
19. Mobile: le pillole di "Perché scegliere" hanno due dimensioni diverse e il testo sopra la foto di Offerte top si legge male.
20. Scheda prodotto: grande vuoto sotto "In evidenza". Si risolve con la colonna fissa durante lo scorrimento.
21. "Accessori" e "Promo" usano foto di altre categorie (microonde o lavello, piano cottura).

### Accessibilità

- **Verde `#32AF80` su bianco:** contrasto **2,77:1**, sotto il minimo di 4,5:1. È usato per "Promo", "Disponibile" e "verificata". Usare `#044D3C` (9,85:1) o un verde più scuro.
- **Verde scuro su giallo:** 5,88:1, corretto. Giallo su bianco (1,68:1): mai per il testo.
- **Testi troppo piccoli:** nella home mobile 113 testi su 277 sono sotto i 12 px, spesso in peso Light. Portare il minimo a 12–13 px Regular.
- **Stili non applicati:** 147 testi su 490 della home desktop usano uno stile Figma. Nel tema fanno fede i 12 stili `Trovaincasso/*`, non i singoli testi.

## 7. Cosa riusare da MisterCucina

| Riusare la logica | Rifare |
|---|---|
| Disponibilità, classe energetica, loghi marca | `mc-hyper.css` (5.774 righe, colori e misure MisterCucina) |
| Garanzia+, altre misure, specifiche | Hero, confronto, coupon: su Trovaincasso sono diversi |
| Megamenu, Marche A–Z, sottocategorie | Collegamento servizi–prodotto: usare le righe figlie della 2.0 |
| Promo con scadenza automatica, blocco fattura | |
| Script di sync, Theme Check, test | |

Perché non copiare il tema: tra le due versioni sono cambiati 187 file di codice su 391. Una prova di unione a 3 vie delle modifiche di MisterCucina ai file originali dà **37 file puliti e 12 in conflitto**, tra cui card, scheda prodotto, carrello, drawer, griglia e footer. La stima è ottimistica: la base usata conteneva già alcune personalizzazioni.

**Regola consigliata:** file nuovi con prefisso `ti-`, modifiche minime e segnalate ai file Hyper, colori solo tramite variabili.

## 8. Dati necessari

Senza questi dati il tema può essere pronto, ma le parti restano nascoste.

| Dato | Serve a |
|---|---|
| Larghezza, alimentazione, tipologia | Filtri, "Scegli per", specifiche |
| Classe energetica, etichetta UE, scheda EPREL | Card e scheda prodotto (obbligo informativo) |
| Prezzo più basso dei 30 giorni | Ogni prodotto in sconto |
| Stato di disponibilità e tempi | Semaforo |
| Modelli collegati | Altre misure e finiture |
| Schede PDF, manuali, dime di incasso | Scheda prodotto |
| Prodotti servizio e Garanzia+ con i prezzi | Scheda prodotto e carrello |
| Collezioni secondo l'albero B2C | Menu e home |
| Tariffe per categoria | Checkout e pagina Spedizioni |
| Accesso al widget Feedaty | Testata, card, scheda prodotto |

Conviene usare gli stessi metafield di MisterCucina, se il middleware che carica il catalogo è lo stesso.

## 9. Ordine di lavoro proposto

1. **Correzioni al Figma:** incoerenze e rifiniture (§6).
2. **Fondamenta:** font, colori, raggi, loghi, pulizia dei testi e dei template demo.
3. **Card prodotto e dati:** metafield, disponibilità, prezzi, energia.
4. **Testata, megamenu, Marche, footer.**
5. **Home:** prima le sezioni native, poi hero e Promo della settimana.
6. **Categoria e ricerca.**
7. **Scheda prodotto, carrello, fattura, servizi, Garanzia+.**
8. **Pagine informative, accessibilità, prestazioni, prove d'ordine.**

## 10. Decisioni aperte

1. Da dove arriva il prezzo più basso dei 30 giorni: middleware o app?
2. Quali promozioni reali vanno caricate al lancio?
3. Pulsanti verdi con angolo da 6 px ovunque?
4. "Lasciati ispirare" resta, o lo "shop the look" è esclusivo di TamTam?
5. "Acquista ora" e pagamenti rapidi in scheda prodotto: spenti, per non perdere la richiesta di fattura?
6. Il pacchetto Forno + Piano + Cappa entra nell'MVP? Con quale sconto? Hyper ha una sezione adatta (`products-bundle-selection`), ma lo sconto va configurato in Shopify.
7. "Misure verificate dai nostri tecnici": è un servizio reale?

## 11. Interventi fatti dopo l'analisi (23/12/2026)

### Garanzia+ in Figma
- Componente `Garanzia+ · box` (`494:24438`): ora è selezionata "Garanzia di legge · 2 anni · inclusa". La modifica è arrivata
  da sola a scheda prodotto (03) e pagina carrello (08).
- `Garanzia+ · compatto` (M03, 04, M04, M10) era già corretto: si aggiunge con "+ Aggiungi".
- Drawer 04 e M04: subtotale e totale non includono più la garanzia non ancora aggiunta.
- Riguarda solo Trovaincasso. Le altre due pagine usano lo stesso modello e non sono state modificate.

### Sincronizzazione del tema
Il nuovo flusso sostituisce `scripts/sync-horizon-installable.sh`:

| Situazione | Risultato |
|---|---|
| Modifica nell'editor di Shopify | Conservata a ogni sync |
| Editor e repo cambiano impostazioni diverse dello stesso file | Unite |
| Editor e repo cambiano la stessa impostazione | Il sync si ferma e indica la chiave; il branch installabile resta intatto |
| Codice cambiato in Shopify fuori da Git | Il sync si ferma e chiede di riportarlo in `hyper/` |
| JSON, schema o snippet non validi, errori di Theme Check | Il sync si ferma prima di pubblicare |

- Tutti i casi, tranne l'ultimo, sono stati simulati su una copia locale dei branch. Per l'ultimo i controlli sono stati eseguiti sul tema e passano.
- Per superare Theme Check è stata tolta da `layout/theme.liquid` e `layout/password.liquid` la riga `preconnect` verso
  `cdn.shopify.com`, segnalata come non necessaria.
- Prima di modificare un JSON già toccato dall'editor: `./scripts/check-editor-drift.sh`.
- **Stato:** attivo dal 23/12/2026 su `template-shopify-trovaincasso` (commit `f2ab163`). Primo sync riuscito:
  `tema-trovaincasso-installabile` è a `1f80926`, identico a `hyper/`.

### Configurazione di base del tema

| Area | Impostato |
|---|---|
| Font | Space Grotesk: titoli 600 (Semibold, come da manuale; in Figma sono Bold), testo 400, pulsanti e menu 500 |
| Colori | 8 schemi al posto di 14: 1 bianco · 2 verde scuro con pulsante giallo · 3 verde chiaro · 4 / 10 / info verde tenue · 5 giallo · inverse per i testi su foto. Contrasto minimo 5,9:1 |
| Angoli | 6 px per pulsanti, campi e card: `snippets/ti-brand-styles.liquid` |
| Logo | `assets/ti-logo-verde.svg`, usato in testata e pagina password finché non se ne carica uno in Impostazioni tema › Logo; `ti-logo-bianco.svg` è pronto per i fondi scuri |
| Testata | Barra gialla scorrevole, barra verde con link e social, testata |
| Home | 18 sezioni in ordine Figma; hero a blocchi con `grid-banner`. Due sezioni con recensioni demo tolte |
| Prodotto, categoria, carrello | Tolti i contenuti demo, il selettore varianti e la spedizione gratuita; 24 prodotti per pagina; pagamento rapido spento |
| FAQ, contatti, password | Testi in italiano con i contatti reali |
| Template | 16 template demo eliminati (recuperabili da Git) |

**Spente finché manca il dato reale:** promo della settimana, linguetta "Offerte per te", popup newsletter, fascia marchi.

**Da collegare nello store:** collezioni, menu (testata, barra verde, footer), immagini, loghi marchi, favicon, pagine Contatti e FAQ.

**Testi che anticipano funzioni non ancora sviluppate:** Garanzia+, ritiro dell'usato e fattura nel carrello (FAQ e home).

**Verifiche:** Theme Check 0 errori, struttura valida, 205 blocchi conformi agli schemi. Resa a schermo **non** verificata: serve uno store.

### Card prodotto (Figma `220:11410`, `220:11464`, `220:11522`, `220:11620`)

Anteprima (codice e CSS del tema, dati di prova): [trovaincasso-card-prodotto.png](../screenshots/theme/trovaincasso-card-prodotto.png).

| Elemento | Fonte | Se manca |
|---|---|---|
| Logo marca | `product.vendor` → `assets/ti-brand-<marca>.svg` (14 marche) | Nome in maiuscolo |
| Codice | SKU | Nascosto |
| Stelle e recensioni | `reviews.rating`, `reviews.rating_count` | Nascoste |
| Disponibilità | Scorte Shopify, `mc.fuori_produzione` | Nascosta se le scorte non sono tracciate |
| Sconto e risparmio | Prezzo di confronto + `custom.prezzo_minimo_30_giorni` | Nessuno sconto |
| Classe energetica | `icecat.filter_energy_class`, poi `custom.classe_energetica` | Nascosta |
| Link alla scheda | `custom.etichetta_energetica`, poi `custom.scheda_eprel` | Solo la freccia |
| Caratteristiche (vista lista) | `icecat.filter_*`, elenco in Impostazioni tema › Trovaincasso | Nascoste |

**Regola degli sconti** (`snippets/ti-sale.liquid`), unica per card, badge e scheda prodotto: lo sconto si annuncia solo se
esiste un prezzo di confronto **e** il prezzo più basso dei 30 giorni è superiore a quello attuale. Percentuale e risparmio si
calcolano su quest'ultimo, arrotondati per difetto. L'interruttore "Sconti solo con il prezzo dei 30 giorni" è acceso.

**Differenze volute dal Figma:** la nota sul prezzo dei 30 giorni è sui prodotti in sconto; testi di almeno 12 px; pulsante "+"
da 38 px sul telefono. Non presenti: chip dei servizi, consegna stimata, costo di spedizione, Confronta e Preferiti nella vista
lista (mancano i dati o la funzione).

**Verifiche:** 5 prodotti di prova in griglia e lista, larghezze 390, 980, 1280, 1340 e 1590 px, nessuno sbordo; 8 casi sulla
regola degli sconti; Theme Check 0 errori. Da provare su uno store: aggiunta al carrello e formato valuta
(Impostazioni › Generali: `{{amount_with_comma_separator}} €`).

### Pagina categoria (Figma `42:989`, `119:2729`)

Anteprima (codice, CSS e JavaScript del tema, dati di prova): [trovaincasso-categoria.png](../screenshots/theme/trovaincasso-categoria.png).

| Parte | File | Condizione |
|---|---|---|
| Banner verde | `sections/ti-collection-banner.liquid` | Titolo, numero prodotti e descrizione della collezione |
| "Scegli per" | `snippets/ti-filter-shortcuts.liquid`, `assets/ti-category.js` | Filtri di Search & Discovery con i nomi in Impostazioni tema › Trovaincasso (predefiniti Larghezza, Alimentazione) |
| Guida alle misure | Impostazione del banner | Solo con un link |
| Livelli superiori (percorso e banner) | `snippets/ti-collection-parents.liquid` | `plc.categoria`, `custom.famiglia`, `custom.reparto` |
| Sottocategorie | `snippets/ti-subcollections.liquid` | `custom.sottocategorie`, altrimenti il menu; escluse le collezioni vuote |
| Pacchetto incasso | Blocco `ti_bundle` della griglia, `snippets/ti-bundle-box.liquid` | Solo con un link sul pulsante; lo sconto si scrive solo se esiste |
| Carica altri, avanzamento | `snippets/pagination.liquid` | 24 prodotti alla volta |

File Hyper modificati: `main-collection-product-grid`, `breadcrumbs`, `pagination`.

**Diverso dal Figma:** ordinamento e vista nella barra di Hyper; niente "Mostra 36 · 72 · 108" (Shopify non lo consente così).
La pagina di primo livello (07) ha un modello suo: vedi "Categoria principale".

**Verifiche** (browser, server locale con filtri e pagine simulati): scorciatoia ↔ barra laterale nei due sensi, rimozione,
senza ricaricare la pagina, focus da tastiera conservato, funzionamento senza JavaScript, 24 → 48 → 61 prodotti, vista lista,
elementi nascosti senza dati, nessuno sbordo a 390, 820, 1280 e 1920 px. Da provare con i filtri veri di uno store.

**Correzione alla card:** le foto con fondo bianco mostravano un riquadro bianco quando le animazioni di Hyper erano attive.

### Scheda prodotto (Figma `46:1331`, `119:3037`)

Anteprima (codice, CSS e JavaScript del tema, dati di prova): [trovaincasso-scheda-prodotto.png](../screenshots/theme/trovaincasso-scheda-prodotto.png).

| Blocco | Fonte | Se manca |
|---|---|---|
| Marca, tipologia, EAN | `vendor`, `catalog.sottocategoria` o tipo, codice a barre | Nascosto |
| Prezzo, sconto, disponibilità, energia | Stesse regole della card | — |
| Altre misure e finiture | `custom.altri_modelli`, `custom.dimensione_colore` | Nascosto |
| Servizi (fino a 3) | Prodotti scelti in Impostazioni tema › Trovaincasso | Nascosti |
| Garanzia+ | Prodotto e vantaggi in Impostazioni tema › Trovaincasso | Nascosta |
| In evidenza | `icecat.filter_*`; le fasce ("251-350 L", "> 60 cm") sono escluse | Nascosto |
| Documenti | `custom.scheda_tecnica`, `custom.manuale`, `custom.dima_incasso`, `custom.scheda_eprel` | Nascosti |
| Specifiche | `icecat.scheda` (JSON) oppure l'elenco in Impostazioni tema | Solo marca, codice, EAN |

**Garanzia+:** la scelta iniziale è sempre "Garanzia di legge".

**Servizi nel carrello.** Ogni servizio è un prodotto Shopify con il tag `mc-addon`. Entra come riga figlia dell'elettrodomestico
(`parent_id`), con la stessa quantità. Hyper ne gestiva uno solo: `assets/theme.js` è stato esteso in 4 punti, segnalati con
"Trovaincasso", e la logica è in `assets/ti-product.js`. Da ricontrollare a ogni aggiornamento di Hyper. Tag per escluderli:
`no-servizi`, `no-garanzia`.

**Non inclusi:** rate (servono i blocchi app di Klarna, Scalapay, PagoLight), recensioni (widget Feedaty), pacchetto incasso,
Wishlist, Preventivo (B2B), "3,61 €/mese" della garanzia (non è una rata reale).

**Verifiche** (browser, server locale, `/cart/add` simulato): scelta iniziale, prodotto da solo, 3 servizi con quantità 2,
allineamento delle quantità, ritorno alla garanzia di legge, schede e fisarmonica, senza JavaScript, senza dati, nessuno sbordo a
390, 1280, 1440 e 1920 px. **Da provare su uno store:** aggiunta reale delle righe figlie, ordine ed email di conferma.

### Carrello (Figma `154:5110`, `46:1805`, `122:3009`, `164:7117`)

Anteprima (codice, CSS e JavaScript del tema, dati di prova): [trovaincasso-carrello.png](../screenshots/theme/trovaincasso-carrello.png).

- **Righe:** codice e disponibilità sotto ogni prodotto (`ti-cart-line-meta`). Servizi e Garanzia+ già scelti sono righe figlie di
  Hyper, con "Rimuovi".
- **Servizi e Garanzia+ da aggiungere** (`ti-cart-addons`, `assets/ti-cart.js`): per ogni elettrodomestico, solo quelli non ancora
  scelti. Si aggiungono con `parent_line_key`, con la quantità del prodotto. Stesse impostazioni e tag della scheda prodotto.
- **Totali** (`ti-cart-totals`): subtotale, sconti, spedizione "Calcolata al checkout", totale. Nessun importo di spedizione è
  scritto nel tema.
- **Fattura:** blocco `shopify/invoice-request` nella versione aggiornata di MisterCucina. Modulo nella pagina carrello, invito nel
  drawer. I dati finiscono negli attributi dell'ordine; con dati errati il checkout si ferma; con la fattura richiesta i
  pagamenti rapidi spariscono. `assets/cart.js` è modificato in un punto, per non perdere i dati quando il carrello si aggiorna.

**Diverso dal Figma:** Garanzia+ si aggiunge per prodotto, non una volta per tutto il carrello (Shopify la collega a una riga);
niente costi di spedizione per categoria, vantaggi, valutazione Feedaty, "3,61 €/mese" (dati demo); il calcolo spedizione di Hyper è
tolto dal modello. La casella "Indirizzo di fatturazione uguale" non c'è: l'indirizzo si sceglie al checkout.

**Limiti:** Shopify non collega servizi ai pacchetti (bundle). Se il cliente attiva la fattura, non la completa e va al checkout dal
drawer di un'altra pagina, l'ordine parte senza fattura. Hyper registra in console un errore innocuo cambiando la quantità con
Invio (c'è anche nell'originale).

**Verifiche** (browser, carrello simulato): aggiunta e rimozione dei servizi in pagina e drawer, quantità 2, prodotto tolto con i
suoi servizi, servizio non disponibile, fattura incompleta, conservata e inviata, carrello vuoto, nessun servizio configurato,
nessuno sbordo da 390 a 1920 px; 18 test del modulo fattura. **Da provare su uno store:** righe figlie, attributi nell'ordine,
coupon, pagamenti rapidi.

### Megamenu e Marche (Figma `152:4747`, `306:21050`, `118:3111`, `164:6872`, `306:21455`)

Anteprima (codice, CSS e JavaScript del tema, dati di prova): [trovaincasso-menu.png](../screenshots/theme/trovaincasso-menu.png).

**Un solo menu.** Le categorie vengono dal menu principale dello store (`main-menu`), non dal tema. Voci, nell'ordine:
Tutte le categorie · Cottura · Cappe · Freddo · Lavaggio · Lavelli e miscelatori · Piccoli elettrodomestici · Accessori · Marche · Promo.

- Sotto ogni categoria: sottocategorie e tipologie (3 livelli, il massimo di Shopify). "Tutte le categorie", "Marche" e "Promo" non hanno
  sottovoci.
- "Piccoli elettrodomestici" e "Accessori" hanno un livello in più: le loro tipologie vengono da `custom.sottocategorie` della
  collezione (solo su computer; su telefono si arriva alla sottocategoria).
- Le collezioni senza prodotti non compaiono.

**Impostazioni.** Testata: blocchi "TI · Tutte le categorie", "TI · Marche" (con marca in evidenza), "TI · Foto nel menu" (una per
categoria), link di servizio per il telefono. Impostazioni tema › Trovaincasso: marche con logo in alto, marche da escludere.
Il titolo della voce nel menu deve essere uguale a quello scritto nel blocco.

**Marche.** Elenco da `shop.vendors`, senza il nome del negozio. Il link va alla collezione con lo stesso handle, se ha prodotti,
altrimenti alla pagina del fornitore. Pagina: modello `page.marche`, da assegnare a una pagina "Marche".

**File di Hyper modificati:** `sections/header.liquid`, `snippets/desktop-menu.liquid`, `snippets/menu-drawer.liquid`. Senza i blocchi TI
torna il menu di Hyper.

**Diverso dal Figma:** ogni categoria della testata apre anche il proprio pannello; "Settimana Neff" e "Piani aspiranti" non sono nel
tema (dati demo); su telefono resta la testata di Hyper, senza la fascia verde.

**Verifiche** (browser, albero B2C del cliente, 41 marche): mouse, tastiera, Esc, tocco su tablet e telefono, ricerca marca senza accenti,
rami vuoti, nessun blocco, nessuno sbordo da 1024 a 1920 px. **Da provare su uno store:** `shop.vendors` reale, tempi con il catalogo
completo.

### Home (Figma `1:2867`, `118:2580`)

Anteprima (codice, CSS e JavaScript del tema, collezioni e sconti di prova): [trovaincasso-home.jpg](../screenshots/theme/trovaincasso-home.jpg).

| Sezione nuova | Cosa fa |
|---|---|
| `ti-hero` | Hero a blocchi; su telefono i primi tre |
| `ti-trust` | Loghi delle marche in catalogo; riquadro Feedaty solo con il codice o il blocco app di Feedaty |
| `ti-week-promo` | Fino a 3 reparti, scadenza, giorni mancanti, codice con "Copia". Sparisce alla scadenza |
| `ti-categories` | Riquadri "Acquista per categoria" |
| `ti-discounts` | Due banner con il numero grande |

**Sconti veri.** "Fino al -X%" non si scrive: `ti-max-discount` lo calcola sui prodotti disponibili della collezione (i primi 50), con la
regola dei 30 giorni delle card. Senza sconti il numero, il reparto o il banner non compaiono. Con più di 50 prodotti conviene una
collezione dedicata alle offerte.

**"Lasciati ispirare".** Resta, con la sezione di Hyper e i punti sulle foto collegati a prodotti veri. TamTam ha punti numerati, quindi i
due siti restano diversi. Tre foto uguali invece di una larga e due strette, così i punti sono giusti anche su telefono.

**Foto.** Sono in [docs/shopify/trovaincasso-foto-home](../shopify/trovaincasso-foto-home) (22 file, 4 MB). Caricarle in Shopify › Contenuti › File
senza cambiare nome: il modello della home le cerca per nome. Sono immagini AI: controllare loghi e dettagli dei prodotti prima della
pubblicazione.

**Da collegare nell'editor:** le collezioni di hero, categorie, promo, banner e griglie; i prodotti di "Lasciati ispirare" e delle 4 foto; date e
codice della promo (il codice deve esistere in Shopify).

**Non incluso:** "I preferiti dai clienti" e "Cosa dicono i clienti" (servono recensioni reali), "Da 899 €" e "sotto i 300 €", popup e linguetta
offerte, griglia 2×2 di Instagram su telefono (resta lo scorrimento di Hyper).

**Verifiche** (browser, dati simulati): 390, 1280 e 1920 px, promo scaduta, ultimo giorno, reparto senza sconti, nessuna collezione, copia
del codice. **Da provare su uno store:** foto caricate, tempi con collezioni grandi.

### Categoria principale, es. Cappe (Figma `152:4900`, `164:6912`)

Anteprima (codice, CSS e JavaScript del tema, dati di prova): [trovaincasso-categoria-principale.png](../screenshots/theme/trovaincasso-categoria-principale.png).

Modello `collection.categoria-principale`, unico per Cappe, Cottura, Freddo, Lavaggio ecc. Si assegna alla collezione da Shopify.

| Parte | Fonte |
|---|---|
| Sottocategorie e tipologie | `custom.sottocategorie`, altrimenti il menu principale; le collezioni vuote non compaiono |
| Riquadri | Con più sottocategorie mostrano quelle, con una sola le sue tipologie. Conteggio reale. Foto a tutto riquadro da `custom.foto_ambiente` (file), altrimenti foto della collezione o del primo prodotto |
| I più venduti | Ordine "Più venduti" di Shopify, caricato quando ci si avvicina alla sezione |
| Marche | Filtro Marca di Search & Discovery, dalla più presente; il logo apre la categoria già filtrata |
| Guida | `custom.guida_titolo` e `custom.guida_testo` della collezione; vuoti: riquadro nascosto |

**In più rispetto al Figma:** la griglia completa con i filtri, in fondo. Senza, "Vedi tutti" e i loghi delle marche non avrebbero dove portare.
Per toglierla: nascondere la sezione nell'editor.

**Testo proposto per Cappe (da approvare).** Titolo: "Come scegliere la cappa". Testo: "La cappa va scelta in base al piano cottura: deve essere larga
almeno quanto il piano. Contano anche la posizione (parete, isola o soffitto) e la modalità: aspirante, con uscita all’esterno, o filtrante,
con filtri a carbone. Controlla portata d’aria e rumorosità in dB."

**Verifiche** (browser, albero B2C del cliente): Cappe, Cottura, Lavaggio, collezione senza sottocategorie, marca filtrata, filtri della griglia,
errore di rete, 390–1920 px. **Da provare su uno store:** ordine dei più venduti, filtro Marca attivo.

## Fonti esterne

- [Font disponibili in Shopify](https://shopify.dev/docs/storefronts/themes/architecture/settings/fonts)
- [Righe carrello annidate](https://shopify.dev/docs/apps/build/product-merchandising/nested-cart-lines)
- [Personalizzazione del checkout per piano](https://help.shopify.com/en/manual/checkout-settings/customize-checkout-configurations)
- [Comunicato stampa CGUE, C-330/23 Aldi Süd](https://curia.europa.eu/jcms/upload/docs/application/pdf/2024-09/cp240152en.pdf) (letto tramite i risultati di ricerca)
- [Art. 65 Codice del consumo](https://brocardi.it/codice-del-consumo/parte-iii/titolo-iii/capo-i/sezione-iv/art65.html) (letto tramite i risultati di ricerca)
