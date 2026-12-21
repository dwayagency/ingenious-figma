# MisterCucina · Documentazione master

Punto di ingresso unico per chi deve mantenere, pubblicare o verificare il negozio online MisterCucina.
Aggiornato al 2026-12-21 (release candidate sul branch `mc-release-candidate`).
Per il personale non tecnico c'è `MISTERCUCINA-MANUALE-CLIENTE.md`.

## 1. Sistema in una pagina

| Elemento | Valore |
|---|---|
| Store | `mistercucina-azh6x0ib.myshopify.com` (piano Development, protetto da password, solo italiano, mercato Italia, EUR, prezzi IVA inclusa) |
| Tema | Hyper 1.5.0 con personalizzazioni MisterCucina, cartella `hyper/` |
| Tema in produzione (MAIN) | `200419869054`, collegato al branch Git `tema-mc-installabile` |
| Tema di anteprima per i test | "MC · Anteprima sviluppo (Claude)" `201294348670` |
| Branch di sviluppo | `template-shopify-mistercucina`: **ogni push che tocca `hyper/` pubblica sul MAIN** tramite GitHub Action |
| Branch di questa release | `mc-release-candidate` (isolato, non pubblica nulla) |
| Design | Figma `jvPNNsPKD8nbvPFUqfd2WH`, pagina MISTERCUCINA (`1:2`) |
| Catalogo | 3.879 prodotti (3.834 attivi), nessuna variante, 106 collezioni smart (07) |
| Integrazioni esterne | middleware Ingenious Holding (ordini, disponibilità), Feedaty, analytics: **nessuna attiva** |

## 2. Architettura e codice

| Documento | Contenuto |
|---|---|
| [01-ARCHITECTURE](docs/01-ARCHITECTURE.md) | strati del tema (Hyper + MC), flusso di deploy, generatore del mega menu |
| [02-FIGMA-COVERAGE](docs/02-FIGMA-COVERAGE.md) | copertura delle tavole Figma |
| [03-THEME-IMPLEMENTATION](docs/03-THEME-IMPLEMENTATION.md) | che cosa è stato implementato e come |
| [04-RESPONSIVE-TESTS](docs/04-RESPONSIVE-TESTS.md) | sweep a 18 larghezze, regressione visiva |
| [05-THEME-EDITOR-GUIDE](docs/05-THEME-EDITOR-GUIDE.md) | dove si cambia cosa dall'editor |
| [20-CODE-REVIEW](docs/20-CODE-REVIEW.md) | revisione di Liquid, JS, CSS e script |
| `docs/shopify/mistercucina-theme.md` | mappa delle sezioni (migrazione Hyper) |

Le personalizzazioni MC stanno in:
- `assets/mistercucina.js`;
- `assets/mc-hyper.css`, `assets/mistercucina.css`, `assets/mc-components.css`;
- gli snippet `mc-*`;
- le impostazioni `mc_*` aggiunte alle sezioni Hyper.

Il codice originale di Hyper è stato toccato solo dove serviva, per mantenere possibili gli aggiornamenti del tema.

## 3. Dati, catalogo e integrazioni

| Documento | Contenuto |
|---|---|
| [07-STORE-INVENTORY](docs/07-STORE-INVENTORY.md) | inventario completo dello store (Admin API, sola lettura) |
| [08-CATALOG-DATA-QUALITY](docs/08-CATALOG-DATA-QUALITY.md) | anomalie del catalogo, file CSV in `docs/rc/data/` |
| [09-METAFIELDS-DATA-CONTRACT](docs/09-METAFIELDS-DATA-CONTRACT.md) | metafield usati dal tema e definizioni da creare (script dry-run) |
| [10-SERVICES-AND-WARRANTY](docs/10-SERVICES-AND-WARRANTY.md) | servizi e Garanzia+: collegamento, scenari, limiti |
| [11-PROMOTIONS](docs/11-PROMOTIONS.md) | sconti configurati e contenuti promozionali |
| [12-FEEDATY-INTEGRATION](docs/12-FEEDATY-INTEGRATION.md) | recensioni |
| [13-CHECKOUT-AND-SHIPPING](docs/13-CHECKOUT-AND-SHIPPING.md) | spedizioni, imposte, checkout |
| [14-MIDDLEWARE-CONTRACT](docs/14-MIDDLEWARE-CONTRACT.md) | contratto ordine e righe servizio (test in `tests/contract/`) |
| [15-TRACKING](docs/15-TRACKING.md) | analytics e consenso |
| [16-CLIENT-REQUIREMENTS](docs/16-CLIENT-REQUIREMENTS.md) | **le tre checklist**: informazioni dal cliente, configurazioni Admin, attività del middleware |
| `docs/SHOPIFY_ADMIN_CONFIGURATION.md` | istruzioni passo passo A1–A16 |

## 4. Qualità e audit

| Documento | Contenuto |
|---|---|
| [17-FUNCTIONAL-TESTS](docs/17-FUNCTIONAL-TESTS.md) | matrice dei test funzionali |
| [18-INDEPENDENT-AUDIT](docs/18-INDEPENDENT-AUDIT.md) | metodo e risultati dell'audit indipendente |
| [19-BUG-REGISTER](docs/19-BUG-REGISTER.md) | registro dei difetti P0–P3 |
| [21-PERFORMANCE](docs/21-PERFORMANCE.md), [22-SEO](docs/22-SEO.md), [23-ACCESSIBILITY](docs/23-ACCESSIBILITY.md) | misure e correzioni |
| [24-E2E-TEST-REPORT](docs/24-E2E-TEST-REPORT.md) | suite E2E e risultati |
| [25-VISUAL-REGRESSION](docs/25-VISUAL-REGRESSION.md) | confronto visivo |

**Come eseguire i test**

```bash
node --test shopify/invoice-request/tests/*.test.*
```

```bash
node --test tests/contract/*.test.mjs
```

```bash
MC_STORE_PASSWORD=<password dello store di sviluppo> node --test --test-concurrency=1 tests/e2e/*.test.mjs
```

La password non è nel repository. Lo store applica un rate limit (Cloudflare): non eseguire la suite in parallelo ad
altri strumenti.

## 5. Pubblicazione

| Documento | Contenuto |
|---|---|
| [26-DEPLOYMENT](docs/26-DEPLOYMENT.md) | pipeline di sync a 3 vie, validazione, environment GitHub `shopify-live` |
| [27-ROLLBACK](docs/27-ROLLBACK.md) | come tornare indietro senza che il sync annulli il rollback |
| [28-GO-LIVE-CHECKLIST](docs/28-GO-LIVE-CHECKLIST.md) | runbook passo per passo |
| [29-RELEASE-CANDIDATE](docs/29-RELEASE-CANDIDATE.md) | contenuto della RC, ZIP, checksum, installazione |
| [30-FINAL-PROJECT-STATUS](docs/30-FINAL-PROJECT-STATUS.md) | matrice di accettazione e verdetti |

**Regola d'oro:**
- nessun push su `template-shopify-mistercucina` che tocchi `hyper/` senza aver prima provato sul tema di anteprima e
  ottenuto la validazione verde;
- nessuna modifica diretta su `tema-mc-installabile`.

## 6. Stato

Vedi 30. In sintesi:
- **sviluppo:** completo con riserve di verifica dal vivo;
- **pubblicazione commerciale:** bloccata da dati di conformità, testi legali, pagamento di prova e decisioni commerciali
  che spettano al cliente (19, P0).
