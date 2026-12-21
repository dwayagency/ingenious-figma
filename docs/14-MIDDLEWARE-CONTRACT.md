# 14 · Contratto con il middleware Ingenious Holding

**Stato: BLOCCATO DA INTEGRAZIONE ESTERNA.**
- Nel repository e negli ambienti autorizzati **non c'è codice né accesso al middleware**: l'integrazione reale **non è stata verificata**.
- Questo documento ricostruisce il contratto atteso dai dati Shopify e dal tema.
- È accompagnato da fixture anonimizzate e test di contratto eseguibili: `tests/contract/`, lanciati con `node --test tests/contract/*.test.mjs`, 6 test superati.

## 1. Flussi

| Direzione | Oggetto | Campi Shopify | Note |
|---|---|---|---|
| ERP/Icecat → Shopify | Prodotti | `title`, `descriptionHtml`, `vendor`, `status`, media, `variant.sku`, `variant.barcode` (EAN, oggi valido al 100%), `variant.price`, `compareAtPrice` (solo per sconti reali), `inventoryItem.measurement.weight` (kg), `inventoryItem.tracked`, `inventoryPolicy` | Un prodotto per misura/colore, **nessuna variante** |
| ERP → Shopify | Metafield | `catalog.*`, `icecat.filter_*`, `custom.*` (vedi 09) | Rimuovere i valori vuoti invece di scrivere stringhe vuote |
| ERP → Shopify | Stock | quantità per location (5 location) **e** `icecat.filter_pronta_consegna` nella stessa operazione | Il semaforo legge il metafield (08 §3) |
| ERP → Shopify | Prezzi | `price`; `compareAtPrice` > `price` solo per sconti veri; metafield Omnibus (09) | Il tema mostra lo sconto solo se compare_at > price |
| Shopify → ERP | Ordini | webhook `orders/create` / `orders/updated`, o polling Admin API | Vedi §2 |
| Shopify → ERP | Annullamenti, rimborsi | `orders/cancelled`, `refunds/create` | Righe servizio rimborsabili a sé |
| ERP → Shopify | Evasione, tracking | `fulfillmentCreate` (FulfillmentOrder API) con numero di tracking | Le righe servizio non richiedono spedizione: restano fuori dall'evasione fisica |

## 2. Righe d'ordine: regole di interpretazione

| Tipo di riga | Come riconoscerla | Proprietà |
|---|---|---|
| Elettrodomestico (fisico) | nessuna proprietà `_mc_parent` | `_mc_key` (se acquistato con servizi): chiave univoca dell'acquisto |
| Servizio | `variant_id` in {Consegna al piano `58837167079806`, Installazione `58837167341950`, Ritiro usato `58837167407486`}; `product_type = Servizio`; `requires_shipping = false` | `_mc_parent` = `_mc_key` dell'elettrodomestico; `_mc_parent_variant` = sua variante; `Abbinato a` = titolo |
| Garanzia+ | `variant_id` `58837167669630` (prodotto `16276044382590`, handle `garanzia-plus-3-anni`) | come i servizi |
| Righe di carrelli precedenti | `_mc_parent` = **variant id** dell'elettrodomestico (prima della chiave univoca) | il parser di riferimento le gestisce |
| Righe scontate | `discount_allocations` per riga (CUCINA30 si applica anche ai servizi) | netto = prezzo × q.tà − allocazioni |
| Quantità multiple | `quantity` sulla riga dell'elettrodomestico; i servizi restano a q.tà 1 per aggiunta (regola commerciale da definire, 10) | — |
| Prodotti omaggio | nessuno configurato | — |

Il **parser di riferimento** in `tests/contract/mc-order-lines.mjs`:
- raggruppa gli add-on sotto il loro elettrodomestico;
- riconcilia i totali netti con il totale dell'ordine.

**Attenzione:**
- **i servizi non hanno SKU**: oggi vanno mappati per `variant_id`. Richiesta: assegnare SKU stabili ai 4 servizi (16);
- le proprietà con `_` sono nascoste al cliente nel checkout, ma **presenti** nell'ordine, nei webhook e nella Admin API.

## 3. Attività lato middleware (checklist)

- [ ] Leggere `_mc_key`, `_mc_parent` e `_mc_parent_variant` dalle `properties` delle righe.
- [ ] Mappare i 4 servizi (per variant id o, dopo l'assegnazione, per SKU) sui codici del gestionale.
- [ ] Non spedire le righe con `requires_shipping = false`; pianificare consegna al piano, installazione e ritiro sulla spedizione dell'elettrodomestico collegato.
- [ ] Attivare Garanzia+ sul numero di serie dell'elettrodomestico collegato.
- [ ] Aggiornare `filter_pronta_consegna` con lo stock (08 §3).
- [ ] Popolare `custom.etichetta_energetica`, `custom.scheda_eprel` e `custom.manuale` (obbligo etichetta UE, 08 §2).
- [ ] Popolare `custom.altri_modelli` e, per gli sconti, `compareAtPrice` + `custom.prezzo_minimo_30_giorni`.
- [ ] Gestire annullamenti e rimborsi parziali delle sole righe servizio.
- [ ] Non modificare gli altri store del gruppo con le stesse credenziali: un token per store.
- [ ] Eseguire i test di contratto con un ordine di prova reale, una volta autorizzato.
