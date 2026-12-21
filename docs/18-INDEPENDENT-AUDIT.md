# 18 · Audit indipendente

Data: 2026-12-21. Oggetto: tema Hyper 1.5.0 personalizzato MisterCucina (`hyper/`), store di sviluppo
`mistercucina-azh6x0ib`, pipeline di deploy, documentazione.

## 1. Metodo

L'audit non si è fidato delle dichiarazioni delle fasi precedenti. Ogni area è stata riletta dalla fonte primaria:

| Area | Fonte primaria | Strumento |
|---|---|---|
| Catalogo, collezioni, sconti, spedizioni, menu, pagine, policy | Admin GraphQL 2025-10, sola lettura, paginazione completa | `docs/rc/data/inventory.py`, `catalog_quality.py` |
| Tema | file in `hyper/` e tema di anteprima `201294348670` | theme-check, preflight, validatore, lettura del codice (20) |
| Comportamento | storefront del tema di anteprima | Playwright (E2E, 24), Lighthouse, axe (21–23) |
| Deploy | workflow e script, storia di `tema-mc-installabile` | simulazione locale su repository bare (`docs/rc/deploy-simulation/`) |

Due verifiche sono state condotte in modo indipendente, da un agente separato che non ha visto le conclusioni delle fasi
precedenti:
- la simulazione del deploy;
- l'audit di performance, accessibilità e SEO.

**Vincoli rispettati**
- Nessuna scrittura sul tema MAIN né sui dati dello store (prodotti, prezzi, sconti, ordini, spedizioni, pagamenti).
- Nessuna email a clienti; nessun contatto registrato.
- Nessun test di carico; nessun ID inventato.
- Le uniche scritture sono sul tema di anteprima.

## 2. Che cosa è stato trovato

Le dichiarazioni precedenti smentite o corrette dall'audit:

| Dichiarazione precedente | Esito dell'audit |
|---|---|
| "Le modifiche dall'editor sono preservate dal sync" | **Falso dopo un ciclo**: perse al secondo sync. È già successo in produzione (`6506fd9` → `43c03d9`). Corretto con il sync a 3 vie (BUG-002) |
| "Hero e promozioni con contenuti MisterCucina" | Contenevano promesse non verificabili ("da 299 €", -30%, macchine da caffè da incasso che non esistono nel catalogo) e recensioni demo. Rimosse (BUG-022) |
| "Servizi collegati all'elettrodomestico" | Il collegamento usava l'id variante: due elettrodomestici uguali condividevano i servizi. Ora c'è una chiave unica per aggiunta. I servizi erano inoltre acquistabili da soli e trovabili in ricerca (BUG-023) |
| "Orari del negozio" | Non verificati: rimossi dal footer finché il cliente non li conferma |
| "Accessibilità verificata" | axe ha trovato immagini senza alt (critico), due h1 e id duplicati, tutti nel codice MC. Corretti (23) |
| "Performance in linea" | Home mobile: punteggio lab 34, TBT 22,9 s. Due cause nel codice MC corrette, il resto è aperto (21) |
| "Checkout verificato" | Si arriva al checkout Shopify, ma pagamento e conferma d'ordine **non** sono mai stati eseguiti: nessun gateway di test autorizzato (BUG-004) |

**Problemi di dati e configurazione che il tema non può risolvere** (dettagli in 07, 08, 19):
- conformità UE: etichetta energetica, EPREL e manuali assenti su tutti i prodotti (P0);
- policy legali mancanti (P0);
- 794 prodotti attivi non pubblicati;
- vendita sempre attiva anche a scorta zero;
- spedizione gratuita per articoli fino a 204 kg;
- tracciamento assente;
- Feedaty non configurato.

## 3. Limiti dell'audit

- **Rate limit Cloudflare.** Lo store ha risposto HTTP 429 per lunghi periodi. Ne è risentita la copertura di:
  - Lighthouse: solo la home mobile;
  - axe: home e 404 desktop;
  - la suite E2E: vedi 24 per ciò che è stato effettivamente eseguito.
- **Un solo browser.** Nell'ambiente c'è solo Chromium: Firefox e WebKit non sono testati (BUG-043).
- **Permessi API.** Gateway di pagamento ed elenco delle app non sono leggibili con i permessi attuali.
- **Nessun ordine reale o di prova.** Il flusso fino al middleware è verificato solo sul contratto, con una fixture (14).

## 4. Conclusione

Il codice del tema non ha errori bloccanti noti. I difetti trovati nel codice MC sono corretti e quelli non ancora
verificati dal vivo sono marcati come tali.

Le condizioni che impediscono la pubblicazione commerciale sono **di dati, legali e di configurazione**, non di codice.
Il verdetto è in 30.
