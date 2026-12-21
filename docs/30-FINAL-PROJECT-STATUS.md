# 30 · Stato finale del progetto e accettazione

Data: 2026-12-21. Release candidate: tema `15bc353` sul branch `mc-release-candidate` (29).

**Legenda**
- **CV** = COMPLETATO E VERIFICATO
- **IDV** = IMPLEMENTATO DA VERIFICARE
- **B-ACC** = BLOCCATO DA ACCESSI
- **B-DATI** = BLOCCATO DA DATI CLIENTE
- **B-CONF** = BLOCCATO DA CONFIGURAZIONE SHOPIFY
- **B-EXT** = BLOCCATO DA INTEGRAZIONE ESTERNA
- **NA** = NON APPLICABILE

Nessuna percentuale di avanzamento: lo stato di ogni area dice che cosa è stato verificato e come.

## 1. Matrice di accettazione (37 aree)

| # | Area | Stato | Evidenza / motivo | Doc |
|---|---|---|---|---|
| 1 | Architettura del tema (Hyper + strato MC) | CV | theme-check 0 errori, preflight 0, CI GitHub verde | 01, 20 |
| 2 | Conformità Figma desktop | CV | confronti con le tavole, fase 01 | 02 |
| 3 | Conformità Figma mobile | CV | sweep a 18 larghezze, fase 01 | 02, 04 |
| 4 | Header e mega menu | CV, con riserva | tastiera e link vuoti verificati in fase 01. Il peso dell'HTML del mega menu resta aperto (BUG-016) | 04, 19 |
| 5 | Footer | CV | fase 01: email reale, social solo con URL. Gli orari tornano quando il cliente li conferma | 05 |
| 6 | Home | IDV | contenuti demo rimossi (A5 verificato), poi correzioni dall'audit (h1, alt) non rimisurate | 11, 23 |
| 7 | Collezione, filtri, ordinamento | CV (fase 01) / IDV (E2E B1) | | 17, 24 |
| 8 | Pagina prodotto | CV (fase 01) / IDV (E2E C1–C3) | | 17, 24 |
| 9 | Carrello e drawer | CV (fase 01) | | 03 |
| 10 | Richiesta fattura | CV (unit 18/18) / IDV (checkout reale) | | 17 |
| 11 | Ricerca | IDV | i servizi esclusi; E2E E1–E3 | 24 |
| 12 | Pagine e policy | B-DATI | solo Informativa privacy (BUG-003) | 16 |
| 13 | Navigazione e menu | CV | link vuoti nascosti, menu per id | 05 |
| 14 | Servizi | IDV | chiave unica, scenari automatici in 10 / 24; regola sulle quantità aperta (BUG-030) | 10 |
| 15 | Garanzia+ | IDV / B-DATI | collegamento come i servizi; condizioni contrattuali non fornite | 10 |
| 16 | Promozioni e sconti | IDV | finestra di validità di CUCINA30 nel tema; sconto sui servizi da decidere (BUG-031) | 11 |
| 17 | Newsletter | IDV | testi neutri; invio reale non eseguito (nessun contatto registrato) | 11, 17 |
| 18 | Recensioni / Feedaty | B-EXT | widget vuoto, recensioni demo nascoste | 12 |
| 19 | Contatti | B-DATI | orari e telefono non confermati | 16 |
| 20 | Qualità del catalogo | B-DATI | 794 non pubblicati, 70 senza immagini, 31 senza peso, 431 descrizioni duplicate | 08 |
| 21 | Metafield e contratto dati | IDV | definizioni pronte in dry-run, non applicate | 09 |
| 22 | Conformità UE (etichetta energetica, EPREL) | **B-DATI, P0** | 0 prodotti con i dati | 08, 19 |
| 23 | Disponibilità e inventario | B-DATI | policy "continua a vendere" ovunque; regola da confermare | 08, 19 |
| 24 | Spedizioni | B-DATI | gratuita sopra i 55 € anche per articoli fino a 204 kg; zone extra-Italia attive | 13 |
| 25 | Checkout e pagamenti | **B-CONF, P0** | carrello → checkout (F1, vedi 24); pagamento e ordine di prova non eseguiti | 13 |
| 26 | Middleware ordini | B-EXT | contratto e fixture verificati (6/6), nessun ordine reale | 14 |
| 27 | Tracciamento e consenso | B-ACC | nessuna proprietà analytics fornita | 15 |
| 28 | Localizzazione | CV | solo italiano, mercato Italia, EUR; chiavi in tutte le lingue del tema | 07 |
| 29 | Accessibilità | IDV | violazioni critiche MC corrette; mobile, contrasto e screen reader da fare | 23 |
| 30 | Performance | IDV | cause principali corrette, da rimisurare; mega menu e CSS aperti | 21 |
| 31 | SEO tecnica | IDV / B-DATI | correzioni nel tema; meta description e immagine social dal cliente | 22 |
| 32 | Sicurezza | CV | nessun segreto, nessun `eval`/`innerHTML` nel JS MC, VIES via `textContent`, CI senza segreti, push live limitato a un branch | 20 |
| 33 | Cross-browser | B-ACC | solo Chromium disponibile; Firefox/WebKit/Safari iOS da testare a mano | 19 |
| 34 | Responsive | CV | 18 larghezze, fase 01 | 04 |
| 35 | Test automatici | IDV | unit 18/18, contratto 6/6; E2E: vedi 24 per l'esecuzione effettiva | 17, 24 |
| 36 | Deploy, sync e CI | IDV | simulazione locale; CI di sola lettura verde su GitHub; sync a 3 vie mai eseguito su GitHub | 26 |
| 37 | Rollback, go-live, documentazione | CV (documenti) / IDV (procedura) | 27, 28, master, manuale cliente | 27, 28 |

## 2. Verdetti

### Sviluppo del tema: **CONDITIONAL GO**

Il tema è completo rispetto al Figma e senza errori noti nel codice MisterCucina.

Condizioni per passare a GO:
1. una corsa completa della suite E2E (24) verde sul tema di anteprima, da un IP non limitato da Cloudflare;
2. una nuova misura Lighthouse della home dopo le correzioni (21);
3. una prova manuale su Safari iOS e Firefox.

### Pubblicazione commerciale: **NO GO**

Motivi bloccanti (P0, nessuno dipende dal codice del tema):
1. **BUG-001** etichetta energetica e scheda EPREL mancanti su tutti i prodotti (obbligo UE);
2. **BUG-003** testi legali mancanti: condizioni di vendita, recesso, spedizioni, cookie, dati societari;
3. **BUG-004** nessun pagamento di prova né conferma d'ordine; piano Development con password;
4. **BUG-002** il sync a 3 vie è pronto ma non è mai stato eseguito su GitHub: il primo rilascio va presidiato con
   la procedura di 28.

Diventa **CONDITIONAL GO** quando i punti 1–3 sono risolti dal cliente. Restano da decidere (P1, possono seguire il lancio
solo se il cliente accetta il rischio):
- regole di spedizione;
- disponibilità;
- tracciamento;
- prodotti non pubblicati;
- meta description.

## 3. Che cosa resta, in ordine

1. Cliente: dati di conformità, testi legali, decisioni commerciali (16 A).
2. Admin Shopify: policy, preferenze SEO, immagine social, pagina Contatti, sconto sui servizi, zone di spedizione,
   gateway di test (16 B, `SHOPIFY_ADMIN_CONFIGURATION.md`).
3. Middleware: ricezione dell'ordine di prova (16 C, 14).
4. Tema:
   - E2E completa e misure;
   - mega menu più leggero (BUG-016);
   - CSS caricato per template (BUG-042).
5. Go-live con il runbook (28) e rollback pronto (27).
