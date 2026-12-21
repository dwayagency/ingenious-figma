# 28 · Runbook di go-live

**Ruoli suggeriti:**
- **R** Responsabile rilascio (sviluppo);
- **C** Cliente / e-commerce manager;
- **M** Middleware / ERP;
- **A** Amministratore Shopify.

**Non eseguire senza l'autorizzazione scritta di C.**

## PRE go-live (giorni prima)

| # | Attività | Ruolo | Dipende da | Fatto |
|---|---|---|---|---|
| 1 | Piano Shopify a pagamento, dominio collegato, certificato SSL attivo | A | — | ☐ |
| 2 | Policy legali (Termini, Recesso, Spedizioni, Note legali) e pagine informative pubblicate | C/A | testi approvati | ☐ |
| 3 | Menu aggiornati con le pagine nuove (16 §B) | A | 2 | ☐ |
| 4 | Etichette energetiche ed EPREL popolate per le categorie soggette | M | metafield (09) | ☐ |
| 5 | Pagamenti: gateway reale, Klarna confermato (o blocco rate nascosto), Apple/Google Pay | A | — | ☐ |
| 6 | Spedizioni: tariffe e zone confermate (13) | C/A | — | ☐ |
| 7 | Sconti: date e applicabilità di CUCINA30 confermate; "Offerte per te" con le date giuste | C | — | ☐ |
| 8 | Recensioni: app attiva o sezioni lasciate nascoste (12) | C | — | ☐ |
| 9 | Tracking: GA4 / Ads / Meta via app ufficiali, CMP | A | ID (15) | ☐ |
| 10 | Middleware: lettura di `_mc_*`, mapping servizi, test di contratto con un ordine di prova | M | 5 | ☐ |
| 11 | Ordine di prova completo con gateway di test (13 §3) | R/A | 5, 6, 10 | ☐ |
| 12 | Catalogo: 794 attivi non pubblicati decisi, immagini mancanti, pesi (08) | M | — | ☐ |
| 13 | Inventory policy confermata | C | — | ☐ |
| 14 | Recapiti: telefono, orari (16 §A) | C | — | ☐ |
| 15 | Redirect dal sito precedente (22 §redirect) | A | elenco URL | ☐ |
| 16 | Backup del tema MAIN (duplica) e di menu, pagine e sconti (export) | R/A | — | ☐ |
| 17 | `theme-ci` verde e `check-editor-drift.sh` con exit 0 sulla RC | R | — | ☐ |
| 18 | Approvazione scritta di C sulla RC (29) e sul verdetto (30) | C | tutto | ☐ |

## DURANTE (finestra di rilascio, consigliata in un orario di basso traffico)

1. **R:** identifica la RC (SHA in 29); controlla che il branch di destinazione sia `template-shopify-mistercucina`.
2. **R:** merge → sync → Action con exit 0.
3. **A:** tema MAIN = tema collegato; rimozione della password solo se tutte le voci PRE sono ✅.
4. **R:** smoke test, con `node --test tests/e2e/` su `MC_THEME_ID` del MAIN dopo la pubblicazione, oppure manuale:
   - home;
   - collezione con filtro;
   - PDP con servizi;
   - carrello;
   - checkout fino al pagamento.
5. **A:** un ordine reale di basso importo, poi rimborso.
6. **M:** l'ordine arriva con le righe servizio collegate.
7. **R:** pixel attivi (Tag Assistant / Meta Pixel Helper); robots e sitemap senza password; canonical sul dominio.

**Condizioni di interruzione → rollback (27):**
- checkout non raggiungibile;
- totale diverso tra carrello e checkout;
- errori JS nel carrello;
- ordine non ricevuto dal middleware entro 30 minuti.

## POST go-live (prime 72 ore)

- **Ogni ora (primo giorno):** ordini e pagamenti, errori 404 (Admin › Analisi / app SEO), console su 5 pagine, sync middleware di stock e prezzi.
- **Giornaliero:**
  - Core Web Vitals (CrUX, dopo 28 giorni di dati);
  - conversioni nel tracking;
  - prodotti con dati mancanti nuovi;
  - commit dell'editor su `tema-mc-installabile` riportati in `hyper/` prima del sync successivo (`check-editor-drift.sh`).
- **Dopo un rollback:** verifiche di 27.
