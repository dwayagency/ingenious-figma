# 06 · Dipendenze e informazioni ancora necessarie

Dati verificati con la Admin API il 2026-12-21. Il tema è pronto a mostrare ogni elemento qui sotto **appena il dato esiste**, senza modificare il codice, salvo dove indicato.

## A. Contenuti e dati che deve fornire il cliente

| # | Cosa manca | Effetto oggi | Cosa serve |
|---|---|---|---|
| D1 | Pagine **Chi siamo, FAQ, Spedizioni, Resi, Garanzia, Accessibilità** | Nessun link a queste pagine (eviteremmo 404) | Creare le pagine (Chi siamo e Spedizioni hanno già i template `page.chi-siamo` / `page.spedizioni`), poi aggiungere le voci ai menu `mc-topbar`, `mc-footer-azienda`, `mc-footer-assistenza`, `mc-footer-legal` (ordine Figma per Azienda: Chi siamo, Contattaci, FAQ, Blog, I nostri brand) |
| D2 | Policy **Termini, Recesso, Spedizioni** | Niente link ai Termini nel consenso newsletter; niente "Diritto di recesso" nei Servizi | Impostazioni › Policy. I link compaiono da soli |
| D3 | **Telefono** | Colonna "Chiamaci" nascosta | Impostazioni tema › MisterCucina › Contatti |
| D4 | **Articoli del blog** `news` | Link "Blog" nascosto | Pubblicare almeno un articolo |
| D5 | **51 collezioni B2C senza prodotti** (tra cui Accessori, Miscelatori, Asciugatrici, Cantine, Ricambi…) | Voci nascoste dal menu e dalle pillole | Sincronizzare i prodotti dal middleware, oppure decidere di eliminarle |
| D6 | **App recensioni** (metafield `reviews.rating`, `reviews.rating_count`) | Nessuna stella; "Dicono di noi" usa testi d'esempio da sostituire | Installare un'app che compili i metafield standard |
| D7 | **Documenti** `custom.etichetta_energetica`, `custom.scheda_eprel`, `custom.manuale` | Link documenti nascosti (obbligo di legge per l'etichetta UE) | Definire i metafield e popolarli dal middleware (EPREL / Icecat) |
| D8 | **Altre misure e colori** `custom.altri_modelli` (+ `custom.dimensione_colore`) | Blocco nascosto | Definire i metafield e popolarli (raggruppamento per modello base) |
| D9 | **Prezzo più basso 30 giorni** (Omnibus) | Riga nascosta anche in caso di sconto | Metafield money/decimale con lo storico prezzi; inserire la chiave nel blocco "MC · Risparmio" |
| D10 | **Prezzi di confronto** | Nessun prodotto in sconto: chip, barrato, badge e "Risparmi" non si vedono (verificati con dati forzati solo sull'anteprima) | Valorizzare "Prezzo di confronto" sui prodotti in promozione |
| D11 | **Inventario** con politica "Continua a vendere" su tutti i prodotti | "Solo N pezzi rimasti" non compare mai | Decidere la politica per i prodotti a stock limitato |
| D12 | **Testi promozionali** della barra in alto e "-10%" della newsletter | Testi d'esempio del Figma ("Black Week…", "Promo Bosch -50%") | Confermare o sostituire con promozioni reali (Header › Scrolling promotion) |
| D13 | Voce di menu **"Offerte"** → `/collections/all` | Porta a tutti i prodotti, non a una selezione di offerte | Creare una collezione "Offerte" reale e cambiare il link del menu `mc-header` |
| D14 | **Formato valuta dello store** "€{{amount}}" | Il tema forza "493,80 €" in prezzi, carrello e drawer; email e checkout restano col formato dello store | Facoltativo: Impostazioni › Generali › Formattazione valuta → `{{amount_with_comma_separator}} €` |

## B. Superfici non modificabili dal tema

| Superficie | Situazione | Nota |
|---|---|---|
| Login, registrazione, ordini, indirizzi (Figma 10, 11, M12, M13) | Lo store usa i **nuovi account cliente** (shop.app). Le pagine non sono template del tema | Branding da Impostazioni › Account cliente › Personalizza (logo, colori). I template `customers/*` del tema valgono solo con gli account classici |
| Checkout | Non personalizzabile con il piano attuale (Checkout Extensibility richiede Shopify Plus per i blocchi) | Branding da Impostazioni › Checkout |
| Riepilogo del carrello con "Spedizione per categoria" e "Sconti" (Figma 08) | Shopify calcola spedizioni e codici al checkout; il carrello mostra il "Totale stimato" | Vedi `SHOPIFY_PLATFORM_LIMITATIONS.md` |
| Rimozione automatica di servizi / garanzia orfani | Fatta dal tema nel browser; chi modifica il carrello via API la aggira | Per un vincolo forte serve una Cart Transform / Function (app) |

## C. Decisioni da confermare

1. "Offerte" nel menu principale: tenerlo finché non esiste una collezione offerte?
2. Testimonianze d'esempio in "Dicono di noi": sostituire con recensioni reali o nascondere la sezione fino all'app recensioni?
3. Collezioni B2C vuote: verranno popolate o vanno eliminate dall'albero CSV?
4. Formato valuta dello store (D14): passare a "x,xx €" anche per email e checkout?

## D. Messa online

Tutto il lavoro di questa fase è sul branch `mc-completamento-tema` e caricato **solo** sul tema di anteprima `201294348670`. Per pubblicarlo, fai il merge del branch in `template-shopify-mistercucina`: la GitHub Action aggiorna `tema-mc-installabile`, cioè il tema MAIN. Dopo il deploy, confronta i JSON live con il repo (vedi 01 §1).
