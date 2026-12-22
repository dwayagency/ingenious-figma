# Fase 4/5 · Carrello, spedizioni e prenotazioni

**Contesto**
- Data: 22/12/2026.
- Branch locale `mc-fase1-globali` (non pubblicato).
- Anteprima `201294348670`, verificata `UNPUBLISHED` prima di ogni caricamento.
- Store: piano **Development** (`partnerDevelopment: true`, non Plus).

**Legenda degli stati:** come in `03-catalogo.md`. Le letture dello store sono tutte in **sola lettura**. Nessuna
tariffa, nessuno sconto e nessun prodotto è stato modificato. CUCINA30 resta invariato (`DiscountCodeBasic`, ACTIVE).

## 1. D13–D19 · Configurazione prodotto + servizi

**Stato: SOLO TEST LOCALE (12/12).** Il codice è caricato sull'anteprima; la prova nel browser è **BLOCCATA** (§ 6).

### Modello

Il modello è in `hyper/assets/mc-cart-config.js`: funzioni pure, usate nel browser (`window.MCCart`) e nei test Node.

- **Chiave stabile.** Riga prodotto `_mc_key = mc-<variante>-<servizio:modalità>.<…>`, con i servizi ordinati per id.
  - La stessa configurazione dà la stessa chiave: Shopify somma le quantità sulla stessa riga.
  - L'ordine in cui si spuntano i servizi non conta.
  - Nessun id casuale: lo schema precedente, con chiave casuale per ogni aggiunta, è stato sostituito perché impediva
    l'accorpamento.
  - `_mc_services` contiene la stessa lista, così da poter ricostruire le righe servizio.
- **Modalità.** Si legge da `mc.modalita_quantita` del servizio. Finché il metafield non esiste:
  - Consegna al piano (`servizio-consegna-al-piano`) = **per ordine**;
  - gli altri servizi = **per unità**;
  - Garanzia+ = per unità.
- **Righe servizio.**
  - Per unità e per riga: `_mc_parent` contiene la chiave del prodotto e la riga mostra «Abbinato a: titolo».
  - Per ordine: proprietà «Servizio: per l'ordine», **una sola riga con quantità 1**, finché almeno un prodotto la
    richiede.

### Riconciliazione

Codice in `hyper/assets/mistercucina.js`.

- **Quando parte:**
  - dopo ogni aggiunta;
  - dopo ogni `cartUpdate` di Hyper (quantità e rimozioni nel mini-carrello e nella pagina carrello);
  - dopo ogni `shopify:cart:lines-update`;
  - a ogni apertura di `/cart`.
- **Come funziona:**
  - rilegge sempre `/cart.js`; mai il DOM, mai una copia in memoria;
  - pianifica le modifiche con `MCCart.plan`, le applica e rilegge, al massimo 3 giri;
  - le esecuzioni sono serializzate: una richiesta che arriva durante un giro ne accoda esattamente un altro.
- **Doppio clic.** Due aggiunte identiche finiscono sulla stessa riga perché la chiave è stabile; i servizi vengono
  riportati alla quantità giusta e non duplicati (test «double click»).
- **Errori.** Rete, 422 o timeout: compare un messaggio accanto al box servizi e il carrello reale non viene alterato.
  La riconciliazione successiva riparte dal carrello letto.
- **Carrelli vecchi.** I servizi collegati al prodotto tramite id variante vengono lasciati come sono.

### Test sintetici

`tests/contract/cart-config.test.mjs`, 12/12. Il carrello finto accorpa le righe come Shopify e calcola i prezzi
dalle righe.

| Test obbligatorio | Atteso | Esito |
|---|---|---|
| 2 frigoriferi da 599 €, uno con installazione + Garanzia+ | 1.238 € prima della spedizione | 1.238 € |
| Tre installazioni | 45 € | 45 € |
| Consegna al piano condivisa | 10 € una sola volta | 1 riga, quantità 1 |
| Rimozione dell'ultima riga | i servizi spariscono | carrello vuoto |
| Cambio garanzia (da Garanzia+ a installazione) | nessun doppio addebito | 599 + 15 € |
| Due configurazioni che diventano identiche | una riga, quantità sommate | 3 + servizi 3 |
| Ordine misto | prodotti senza servizi non toccati, servizi orfani rimossi | superato |
| Quantità del prodotto cambiata | per unità segue, per riga resta 1 | superato |

### Limiti

- **BLOCCATO: autorità lato server.**
  - Il prezzo lo calcola sempre Shopify, riga per riga, e il tema non invia prezzi.
  - Il collegamento prodotto ↔ servizio però è applicato solo dal tema: chi usa l'Ajax API può aggiungere un servizio
    senza prodotto.
  - Per renderlo vincolante serve una Function di validazione carrello e checkout, oppure Cart Transform. Con un'app
    custom richiede Plus; un'app pubblica ha costo da verificare (`evidenze/04-carrello/fonti-shopify.md`, riga 6).
  - In alternativa, Ingenious deve validare l'ordine all'importazione: rifiuta o segnala i servizi senza `_mc_parent`
    valido.
- **NON VERIFICATO.** Sopravvivenza delle proprietà al checkout, nell'ordine e nell'import Ingenious.
  - Le proprietà con `_` sono nascoste ma vengono trasmesse all'ordine (comportamento Shopify documentato per le line
    item properties).
  - Non ho un ambiente isolato per ordini di prova: lo store di sviluppo è quello condiviso, e le regole vietano
    ordini e notifiche reali.
  - Test da eseguire su un negozio isolato: ordine con 2 configurazioni, poi controllo di `lineItems.customAttributes`
    via Admin API e del record importato da Ingenious.

## 2. D20–D22, D25–D28 · Matrice delle capacità di spedizione

Configurazione attuale, letta in sola lettura (`evidenze/04-carrello/spedizioni-sola-lettura.json`):
- un solo profilo, «General profile»;
- zona **Italia**: Standard 7,00 €; Standard 0,00 € con ordine ≥ 55 €;
- zona UE: 14,99 €;
- zona Internazionale: 19,99 €;
- la zona Italia include 110 province.

Le tariffe non sono state modificate.

| Capacità | Stato attuale | Supporto nativo verificato | Intervento possibile | Vincolo checkout | Prova | Alternativa / costo |
|---|---|---|---|---|---|---|
| Tariffa base | 7 € Italia | sì | nessuno | — | lettura API | — |
| Fasce di peso | no | sì, tariffe con condizione peso (peso prodotto + imballo predefinito) | configurazione dal pannello | il peso è quello delle varianti | fonti, riga 1 | — |
| Eccezioni per prodotto o categoria | no | sì, con profili di spedizione dedicati | configurazione dal pannello | profili diversi = tariffe sommate | fonti, riga 7 | — |
| Supplementi per unità / riga / categoria / ordine / solo maggiore | no | **no** nelle tariffe manuali | specifica eseguibile `shipping_rules.surcharge` | il calcolo per riga o categoria non è nativo | test 55/45/35 € | tariffe da corriere/app (CarrierService: Advanced/Plus, su Grow a pagamento, costo **da verificare**) |
| Regioni e province | zona Italia con 110 province | sì | sotto-zone per provincia (Sicilia, Sardegna) | — | lettura API | — |
| CAP (zeri iniziali), isole minori, Livigno, Campione d'Italia, località disagiate, ZTL | no | CAP nelle zone manuali: **non indicato** nella documentazione | non implementabile in modo verificato | — | fonti, riga 2 | CarrierService (come sopra) |
| Esclusioni territoriali | no | sì per provincia (zona senza tariffa) | configurazione dal pannello | — | — | — |
| Scambio CSV delle zone | — | non verificato | — | — | — | **NON VERIFICATO** |
| Gratuità (nuova, disattivata) | esiste già «0 € oltre 55 €» nella tariffa Italia | sconto spedizione gratuita con minimo; esclusioni per prodotto non indicate | **non creata**: è una regola commerciale e il prompt chiede di non cambiarle; la funzione resta da configurare dopo approvazione | soglia calcolata da Shopify | fonti, riga 8 | profilo dedicato per i prodotti esclusi |
| «Ti mancano X € …» | non presente | — | **non mostrata**: l'unica soglia reale è la condizione «≥ 55 €» della tariffa, non leggibile dal tema | — | — | si può mostrare solo dopo aver configurato e verificato una regola reale |
| Separare le spedizioni disponibile / su ordinazione | no | **no** con un solo profilo; i profili sono statici e non dipendono dallo stock | — | — | — | **BLOCCANTE** (§ 4) |

**Incoerenza da segnalare.** La tariffa Italia rende gratuita la spedizione da 55 €. Per elettrodomestici grandi è
una regola commerciale reale o un residuo demo? Non la cambio: la segnalo al cliente.

## 3. D23 · Pesi

**Stato: SOLO TEST LOCALE (regola) + dati letti.**

Precedenza (`shipping_rules.effective_weight`, 7 test):
1. peso reale della variante;
2. valore sostitutivo per SKU;
3. valore di categoria;
4. valore generale.

Le unità vengono normalizzate in kg, i servizi sono esclusi e un peso mancante resta un'**anomalia**: mai 0, mai
gratuito.

**Dati reali:**
- 3.844 varianti fisiche con peso, 31 con peso 0 (29 grandi elettrodomestici, 2 piccoli);
- unità: tutte in kg;
- servizi: peso 0 e `requiresShipping:false`, quindi già esclusi.

**Limite.** Shopify oggi usa solo il peso della variante. Il sostitutivo o di categoria va scritto da Ingenious nel
peso della variante, segnato come stimato, e sovrascritto quando arriva il dato reale. Adeguamento minimo per
Ingenious: inviare il peso reale; in mancanza, segnalare la variante. Oggi le tariffe non dipendono dal peso.

## 4. D30–D33, D41–D43 · Prenotazioni

- **Pagamento integrale:** **GIÀ PRESENTE.** La policy CONTINUE fa sì che il checkout incassi tutto.
- **Stessa riga con quantità oltre lo stock:** **IMPLEMENTATO E TESTATO** (`03-catalogo.md` § 3: quantità 5 con stock 1,
  una sola riga). Nessun avviso, evasione manuale.
- **Articoli distinti, disponibili + su ordinazione, con spedizioni separate e costi esposti:** **BLOCCANTE per quel
  flusso.**
  - Il checkout dello store ha un solo profilo e calcola una spedizione per ordine.
  - I profili non possono dipendere dallo stock.
  - Non ho simulato costi separati con prodotti fittizi o calcoli grafici.
  - Opzioni:
    - checkout diviso in due ordini;
    - tariffe da CarrierService (piano Advanced o superiore, oppure Grow a pagamento; costo da verificare);
    - decisione commerciale di una spedizione unica.
- **Conferma di prenotazione dedicata e riconoscimento nell'ordine:** **NON VERIFICATO.**
  - Senza ordini di prova non posso verificarlo.
  - Proposta per Ingenious: all'import, una riga è prenotazione se la quantità supera lo stock disponibile in quel
    momento.
  - La notifica d'ordine di Shopify non si modifica senza approvazione; nessuna email di prova inviata.

## 5. D36–D38 · Contratto con Ingenious e notifica al giorno 10

**Stato: BLOCCATO** (nessun accesso a Ingenious) + **SOLO TEST LOCALE** (specifica eseguibile).

**Dati minimi che Ingenious deve ricevere** (webhook `orders/create` o lettura dell'ordine):
- id e nome dell'ordine;
- `created_at`;
- per ogni riga: id variante, SKU, quantità, prezzo, `_mc_key`, `_mc_parent`, `_mc_mode`;
- stock al momento dell'ordine, per distinguere vendita normale e prenotazione;
- stato di evasione, annullamento e rimborso.

**Notifica interna** (`preorder_followup.due`, 3 test):
- una sola notifica per (ordine, riga), dal 10° giorno, al servizio clienti;
- mai al cliente;
- nessun promemoria periodico;
- righe evase, rimborsate o ordini annullati vengono ignorati;
- idempotenza: Ingenious salva le chiavi già notificate.

**Prodotto diventato irreperibile:**
- caso aperto per l'operatore con alternative (stesso ordine di D35), differenza di prezzo, cronologia e rimborso
  totale o parziale;
- tutto manuale: nessuna sostituzione né rimborso automatico.

## 6. D24 · Calcolatore CAP e prove nel browser

> **Aggiornamento 22/12/2026:** su richiesta il calcolatore CAP è stato **rimosso completamente**, prima dalla scheda
> prodotto e poi dal carrello: snippet, JS, CSS e testi eliminati. Sono stati disattivati anche i calcolatori nativi
> di Hyper (blocco `cart_shipping_rate` nella pagina carrello, `show_shipping_rates_calculator` nel mini-carrello).
> Il costo di spedizione si vede solo al checkout. Il testo sotto descrive la versione rimossa.

**Calcolatore** (`snippets/mc-cap-estimator.liquid` + elemento `mc-cap-estimator`):
- **Carrello:**
  - usa `POST /cart/shipping_rates.json`, l'endpoint del calcolatore di Hyper, con le tariffe reali dell'intero
    carrello;
  - si ricalcola dopo ogni modifica del carrello;
  - ignora le risposte arrivate in ritardo;
  - chiede la provincia solo se Shopify la richiede;
  - gestisce CAP non valido, zona non servita ed errore di rete con messaggi chiari.
- **Scheda prodotto:**
  - non modifica il carrello;
  - salva il CAP per la sessione e spiega che il costo si calcola nel carrello e al checkout. Un preventivo per il
    singolo prodotto non è disponibile tramite API (fonti, riga 5).
- **CAP:** stringa di 5 cifre in `sessionStorage`; gli zeri iniziali restano.
- Tempi e supplementi non vengono mostrati: nessun dato attendibile.

**Prove nel browser:** `evidenze/03-catalogo/p3check.json`, esito sotto.

**Esito: BLOCCATO, nessun risultato funzionale.**

| Giro | Esito |
|---|---|
| 1° (insieme alla fase 3) | i 14 controlli di fase 3 superati; al primo `/cart.js` dopo l'aggiunta con servizi, 6 risposte 429 consecutive in 2 minuti → interrotto |
| 2° (solo fase 4, dopo 25 min di pausa e con pause di 30–60 s) | la prima pagina risponde 429 per 4 tentativi in 5 minuti |
| Controllo con `curl` | `/`, `/password` e `/products.json` → 429 con intestazione `Cf-Mitigated: challenge` |

Cloudflare applica una **verifica anti-bot** a tutte le richieste di questa macchina verso la vetrina, non solo un
limite temporaneo. L'Admin API funziona.

Ho interrotto i test per non aggravare il blocco. Lo script è nel repository e va rieseguito da una rete non bloccata:

```bash
MC_STORE_PASSWORD=<password vetrina> MC_SHOTS_DIR=./shots node tests/e2e/mc-p4check.cjs out.json
```

Controlli previsti dallo script (nessuno ha un esito; tutti **NON VERIFICATI** nel browser):
- chiave stabile sulla riga prodotto;
- installazione + Garanzia+ collegate per unità;
- stessa configurazione sommata su una riga;
- stessa variante con servizi diversi su righe separate;
- consegna al piano una volta;
- totale = somma dei prezzi Shopify;
- rimozione di una configurazione con orfani eliminati e servizi delle altre righe conservati;
- calcolatore CAP: CAP non valido, stima, CAP salvato nella sessione;
- servizio orfano aggiunto via `/cart/add.js`: accettato da Shopify? rimosso dal tema?
- schermate di carrello pieno e mini-carrello.

## 7. Test e controlli

| Comando | Esito |
|---|---|
| `node --test tests/contract/cart-config.test.mjs` | 12/12 |
| `tests/e2e/mc-p4check.cjs` (browser) | **bloccato** da Cloudflare (§ 6) |
| `python3 -m unittest tests/scripts/test_shipping_and_preorder.py` | 10/10 |
| `node --test shopify/invoice-request/tests/*.test.*` | 18/18 |
| Theme Check | 0 errori |
| validatore / preflight | 0 |

## 8. Ripristino

- `git revert` dei commit di fase 4.
- Il precedente schema con chiave casuale non va ripristinato: impediva l'accorpamento richiesto.
- I carrelli già aperti con lo schema vecchio restano compatibili: le righe collegate tramite variante vengono lasciate
  come sono.

## 9. Azioni residue

1. Negozio di prova isolato: ordine completo e lettura delle proprietà, prima di dichiarare pronto il checkout.
2. Validazione lato server del collegamento prodotto ↔ servizio (Function o Ingenious).
3. Decisione sul flusso misto disponibile + su ordinazione (oggi bloccante).
4. Configurare dal pannello, se approvati, supplementi, isole e gratuità; nulla è stato attivato.
5. Ingenious: contratto § 5 e pesi mancanti (31 varianti).
