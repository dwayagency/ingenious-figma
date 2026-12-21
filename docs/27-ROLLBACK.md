# 27 · Rollback

## Quando

- Checkout impossibile.
- Errori Liquid o JS che bloccano il carrello.
- Prezzi o totali incoerenti.
- Calo improvviso di ordini.
- Pagine principali non renderizzate.
- Richiesta del cliente.

## Opzione A: rollback immediato (minuti, senza Git)

1. Admin › Negozio online › Temi.
2. Pubblica la **copia di backup** creata prima del go-live (26 §4.3).

Effetto immediato. Il branch `tema-mc-installabile` resta collegato al tema non più pubblicato: nessun sync tocca la copia di backup.

**Dopo:** correggi su `template-shopify-mistercucina` (opzione B), verifica sull'anteprima, poi ripubblica il tema collegato.

## Opzione B: rollback del codice (consigliato per correggere)

1. Su `template-shopify-mistercucina`: `git revert <merge-della-release>` (oppure revert dei singoli commit), poi push.
2. Il sync applica il revert con il merge a 3 vie: le modifiche dell'editor fatte nel frattempo **restano**.
3. Ricontrolla i JSON live (26 §4.6).

## Da non fare

- **Non** fare reset o force-push di `tema-mc-installabile`: il sync successivo ripubblicherebbe la release (scenario 11b).
- **Non** modificare il codice nell'editor del codice di Shopify per "aggiustare al volo": il nuovo sync si ferma (exit 3) finché quella modifica non viene copiata in `hyper/`.

## Verifiche dopo il rollback

- [ ] Home, collezione, PDP, carrello, checkout si aprono.
- [ ] Aggiunta al carrello con un servizio.
- [ ] Nessun errore in console sulle 5 pagine.
- [ ] JSON live = versione attesa.
- [ ] Ordini in arrivo nel middleware.
- [ ] Annotare causa e ora nel registro (30).
