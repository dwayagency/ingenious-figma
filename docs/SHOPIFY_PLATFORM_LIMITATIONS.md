# MisterCucina: limiti della piattaforma Shopify

Parti del Figma che il tema non può riprodurre perché la pagina, il dato o la regola sono gestiti da Shopify e non
dal tema. Il tema non usa workaround: niente login alternativo, niente pulsanti di pagamento finti, niente tariffe
scritte nel codice. Per ogni punto sono indicati:
- la differenza rispetto al Figma;
- il motivo tecnico;
- la soluzione nativa;
- l'app o l'estensione eventualmente necessaria;
- la board Figma da aggiornare.

## 1. Account cliente

Board 10 (Accedi / registrati), 11 (I miei ordini), M12, M13.

| Elemento del Figma | Riproducibile? | Motivo tecnico | Soluzione nativa / estensione |
|---|---|---|---|
| Header e footer del negozio nelle pagine account | No | I nuovi account cliente sono un'app ospitata da Shopify (`shopify.com/<id>/account`), fuori dal tema | Logo, colori, font e angoli in Impostazioni › Checkout e account › Personalizza (A13) |
| Foto laterale nel login | No | Il layout del login è fisso | Nessuna |
| Login con password, registrazione separata | No | I nuovi account usano email + codice monouso, senza password. Il brief vieta sistemi di autenticazione alternativi | Si conserva il flusso nativo |
| Menu laterale personalizzato, saluto "Ciao Giulia" | No | La navigazione degli account è di Shopify | Customer account menu (Contenuti › Menu), solo voci e link |
| Colori dei badge degli ordini | No | Stati e colori sono di Shopify | Nessuna |
| "Dati di fatturazione", "Consegna prevista", "Richiedi assistenza" | Con un'app | Servono dati e azioni che Shopify non ha | App con **Customer Account UI Extension** (target `customer-account.order-status.block.render`, `customer-account.profile.block.render`) |

Le pagine legacy `customers/*.liquid` di Horizon sono usate solo se lo store torna agli account classici: è
sconsigliato, perché Shopify li sta dismettendo.

**Board da aggiornare:** 10, 11, M12 e M13, ridisegnate sul flusso email + codice con il branding A13.

## 2. Pulsanti di pagamento dinamici

| Elemento del Figma | Riproducibile? | Motivo tecnico | Soluzione nativa |
|---|---|---|---|
| Apple Pay e Amazon Pay in PDP (board 03) | Parzialmente | I pulsanti accelerati sono generati da Shopify (`{{ form \| payment_button }}`): compaiono solo i metodi attivi e supportati dal dispositivo. Apple Pay solo su Safari/iOS. Amazon Pay solo tramite la sua app | Attivarli in Impostazioni › Pagamenti (A14) |
| "Acquista con Shop", Shop Pay, G Pay nel carrello | Solo attiva/disattiva | Stesso motivo. Ordine e stile non si scelgono | Pagamenti › Shop Pay. Il blocco del carrello si può togliere dall'editor |
| Chip dei metodi di pagamento (footer, PDP, carrello) | Sì | Vengono da `shop.enabled_payment_types` | Si aggiornano da soli quando cambiano i metodi attivi |
| Riga "Oppure N rate … con Klarna" in PDP | Con riserva | È un testo del tema: Shopify non espone l'idoneità Klarna per importo | Confermarla quando Klarna è attivo, oppure sostituirla con il blocco app **Klarna On-site Messaging**, che calcola le rate reali. Vedi [OPEN_DECISIONS.md](OPEN_DECISIONS.md) |

Il tema non riproduce né simula Shop Pay, Google Pay, Apple Pay o "Acquista con Shop".

**Board da aggiornare:** 03 e 08. Indicare che i pulsanti accelerati dipendono da store e dispositivo.

## 3. Tariffe di spedizione

| Elemento del Figma | Riproducibile? | Motivo tecnico | Soluzione nativa |
|---|---|---|---|
| Tabella tariffe per categoria (board 12 / M14) | Sì, come contenuto | Le tariffe reali sono calcolate al checkout dai profili di spedizione | La tabella della pagina Spedizioni è un contenuto modificabile dall'editor. Va riempita con le tariffe reali dei profili, che restano la fonte. Le righe senza importo non si vedono: oggi tutti gli importi sono vuoti, quindi resta solo il testo "calcolato al checkout" |
| "Spedizione: calcolata al checkout" in drawer e carrello | Sì | Prima dell'indirizzo il costo non è noto | Testo nativo. I costi reali si vedono al checkout |
| Spedizione per categoria (es. "Grande elettrodomestico 49 €") | Sì, nell'admin | Tariffe per prodotto = profili di spedizione | Impostazioni › Spedizione › Profili personalizzati per famiglia. Per regole più complesse: app di tariffe o **Delivery Customization Function** |
| "Consegna in 3/5 giorni" / "circa 30 giorni" | Sì, come testo | Shopify non conosce i tempi del fornitore | Testi nelle impostazioni tema (`mc_availability_*`), scelti dallo stato `icecat.filter_pronta_consegna` |

Gli importi d'esempio del Figma non sono usati come costi reali.

**Board da aggiornare:** 12 e M14 (tabella solo con tariffe reali), 04 e 08.

## 4. Servizi e Garanzia+ nel carrello

Questa parte riguarda l'architettura commerciale (brief § 8). Il tema fa tutto ciò che può fare un tema. Alcune
garanzie richiedono invece una logica lato server.

### Cosa fa il tema

| Requisito | Come | Stato |
|---|---|---|
| Servizi e Garanzia+ come prodotti Shopify reali | Ogni servizio è un prodotto scelto nei blocchi "MC · Servizi" / "MC · Garanzia+" e aggiunto con `/cart/add.js` | IMPLEMENTATO, in attesa dei prodotti (A6, A16) |
| Prezzi uguali a quelli Shopify | Il prezzo mostrato è `variant.price` del prodotto servizio; i totali sono quelli di Shopify | TEST SUPERATO (prezzo dal prodotto) |
| Collegamento identificabile | Proprietà di riga `Abbinato a` (titolo, visibile in carrello, checkout e ordine) e `_mc_parent` (id variante; nascosta al checkout, salvata nell'ordine e nei webhook) | IMPLEMENTATO |
| Più prodotti nello stesso carrello | Ogni servizio punta alla variante del suo elettrodomestico | IMPLEMENTATO |
| Nessun servizio applicato in automatico | Nessuna casella pre-spuntata. La garanzia legale è la scelta di default | TEST SUPERATO |
| Nessun servizio orfano | Dopo ogni modifica del carrello (evento `shopify:cart:lines-update`) e al caricamento della pagina carrello, il tema rimuove le righe con `_mc_parent` il cui elettrodomestico non è più nel carrello. Usa la stessa API del pulsante "Rimuovi", quindi drawer e pagina si aggiornano | IMPLEMENTATO (`assets/mistercucina.js`, `removeOrphanAddons`) |
| Totali uguali tra drawer e pagina | Entrambi leggono lo stesso `cart` di Shopify | TEST SUPERATO |
| Persistenza dopo il refresh | Le righe sono nel carrello Shopify, non nel browser | TEST SUPERATO |
| Dati al checkout e nell'ordine | Le proprietà di riga arrivano al checkout e all'ordine | IMPLEMENTATO, da verificare con un ordine di prova (A16) |
| Sconti | Sconti normali di Shopify: un codice può includere o escludere i prodotti servizio (condizioni dello sconto) | Configurazione admin |

### Cosa il tema non può garantire

Il carrello si può modificare senza passare dal tema, per esempio chiamando `/cart/add.js` o `/cart/change.js` dalla
console del browser, da un'app o dal checkout. Quindi:

1. **Una riga servizio o Garanzia+ può arrivare al checkout senza l'elettrodomestico.** Esempi: aggiunta diretta del
   prodotto servizio, oppure rimozione dell'elettrodomestico con JavaScript disattivato.
2. **La quantità del servizio non segue quella dell'elettrodomestico.** Il servizio è aggiunto con quantità 1 e il
   cliente può cambiarla.
3. **Due unità identiche con servizi diversi.** Shopify unisce le righe con stessa variante e stesse proprietà. Due
   forni uguali, uno con installazione e uno senza, diventano 1 riga forno (qty 2) + 1 riga installazione.
   L'associazione è a livello di variante, non di singola unità.
4. **Prezzo di Garanzia+ legato al prezzo dell'elettrodomestico.** Un prodotto ha un prezzo fisso. Servono fasce o una
   Function.

Per questo **la logica non è commercialmente sicura** finché manca una delle soluzioni seguenti:

| Esigenza | Soluzione Shopify | Tipo |
|---|---|---|
| Bloccare il checkout con servizi orfani o quantità sbagliate | **Cart and Checkout Validation Function**: legge le righe e le proprietà `_mc_parent` e restituisce un errore | Function in un'app. Le app **custom** con Function richiedono Shopify Plus; sugli altri piani serve un'app pubblica dell'App Store che offra la Function |
| Legare servizio e prodotto come un'unica unità, con prezzo dinamico (es. Garanzia+ = 10% del prezzo) | **Cart Transform Function** (`expand` / `merge`): servizio come componente di un bundle | Function in un'app (stessa regola sul piano Plus) |
| Regole di quantità (1 servizio per unità) | Validation Function (blocca) o Cart Transform (allinea) | App custom |
| Visualizzare servizi e garanzie negli account cliente | Customer Account UI Extension | App |

Riferimenti: `horizon/assets/mistercucina.js` (sezioni "PDP add-ons" e "Orphan add-ons"),
`horizon/snippets/mc-cart-line-meta.liquid`, `horizon/blocks/mc-pdp-services.liquid`, `horizon/blocks/mc-garanzia.liquid`.

**Board da aggiornare:** nessuna. È un requisito di backend. Le regole di quantità sono una decisione aperta.

## 5. Altri limiti

| Elemento del Figma | Motivo | Soluzione |
|---|---|---|
| "Mostra 12 · 24 · 36" per pagina (board 02) | `paginate` accetta solo un numero fisso nel Liquid. Un selettore richiederebbe tre template di collezione o parametri non supportati | 24 prodotti per pagina + "Carica altri" (M06), con "Stai visualizzando X di N" |
| "Confronta" e "Preferiti" nella vista lista (02b) | Nessuna funzione nativa | App (wishlist / compare). Decisione aperta |
| Recensioni con stelle | Shopify non ha recensioni native | App che scriva `reviews.rating` (A7) |
| Riquadro "Scheda energetica" cliccabile | Serve il file dell'etichetta | Metafield file `custom.etichetta_energetica` (vedi [METAFIELDS_AND_DATA_MAPPING.md](METAFIELDS_AND_DATA_MAPPING.md)) |
| Pagine Chi siamo / Spedizioni | Una pagina va creata nell'admin; il tema fornisce solo il modello | A3 |
| Elementi Horizon segnalati da axe: `aria-prohibited-attr` sugli skeleton dei correlati, `scrollable-region-focusable` nelle gallerie delle card | Codice core di Horizon | Lasciati invariati per non divergere dagli aggiornamenti del tema. Segnalati in [TEST_REPORT.md](TEST_REPORT.md) |
