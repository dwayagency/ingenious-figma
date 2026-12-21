# 26 · Deployment

## 1. Catena

```
template-shopify-mistercucina (hyper/)  ──push──▶  GitHub Action "Sync installable theme"
        ──scripts/sync-hyper-installable.sh──▶  tema-mc-installabile (radice = tema)
        ──integrazione GitHub di Shopify──▶  tema MAIN 200419869054 (pubblicato)
```

Il Theme Editor scrive **all'indietro** su `tema-mc-installabile` (commit `shopify[bot]`: `config/settings_data.json`, template JSON, gruppi di sezioni, locales).

## 2. Difetti della pipeline originale (trovati e riprodotti)

La simulazione isolata (repository locali, nessun push) è in `docs/rc/deploy-simulation/`.

| # | Difetto | Priorità | Evidenza |
|---|---|---|---|
| D1 | Una modifica fatta nel Theme Editor viene mantenuta per **un solo** sync e **annullata al successivo**. Lo stesso vale per i template creati nell'editor | **P0** | scenari 7b e 8b. **Già accaduto in produzione:** il commit dell'editor `6506fd9` (9/12, link della home) è stato mantenuto dal sync `6100771` e annullato 4 minuti dopo dal sync `43c03d9` |
| D2 | `locales/*.json` modificati da "Modifica contenuti del tema" sono sovrascritti; il codice modificato fuori da Git è sovrascritto senza avviso | P1 | 7c |
| D3 | Modifica dell'editor e del repo sullo stesso JSON: vince il repo sull'**intero file**, con solo un warning | P1 | 9a, 9b, 11c |
| D4 | Nessuna validazione: JSON non valido e Liquid rotto vengono pubblicati con exit 0 | P1 | 10d |
| D5 | `workflow_dispatch` da qualunque branch pubblica quel branch sul tema live | P1 | 10e |
| D6 | Rollback con reset del branch di destinazione: dura fino al sync successivo | P1 | 11b |
| D7 | Corsa con un commit di Shopify tra fetch e push: il sync fallisce senza riprovare | P2 | 10c |

Comportamenti **corretti** già presenti:
- scenari 1–6: CSS, JS, Liquid, nuova sezione, nuova impostazione, template;
- cancellazioni propagate (8);
- errori con exit ≠ 0 e destinazione intatta (10a, 10b);
- nessun ciclo di sync;
- concorrenza serializzata;
- unico segreto `GITHUB_TOKEN`.

## 3. Pipeline corretta (in questa release candidate)

| File | Funzione |
|---|---|
| `scripts/sync-hyper-installable.sh` | merge a 3 vie: base = `hyper/` consegnato dal sync precedente (trailer `Source-Sha:`); rifiuta SHA che non stanno sul branch sorgente; validazione prima del commit; un retry se la destinazione si è mossa |
| `scripts/theme_sync_merge.py` | merge per file e, per i JSON gestiti dall'editor (settings_data, template, gruppi, locales), **per chiave**. Conflitti e codice cambiato fuori da Git → **exit 3, nulla applicato** |
| `scripts/theme_preflight.py` | cartelle, tipi di file, JSON, schema delle sezioni, `order` / `block_order`, tipi di sezione, snippet renderizzati esistenti |
| `scripts/run-theme-check.cjs` | `@shopify/theme-check-node` 4.2.0, fallisce sugli errori |
| `scripts/check-editor-drift.sh` | dry-run del merge per una revisione candidata (usato in CI) |
| `.github/workflows/sync-hyper-installable.yml` | condizione `if: github.ref == 'refs/heads/template-shopify-mistercucina'`; gate di validazione; environment `shopify-live` (facoltativo: revisori obbligatori in Settings › Environments) |
| `.github/workflows/theme-ci.yml` | stessi controlli su push e PR, **senza mai pubblicare** |

La simulazione degli scenari 7, 7b, 7c, 8, 8c, 9a, 9b, 10c, 10d, 10e e 11c con la nuova pipeline dà i risultati attesi (`results_proposed.txt`).

**Dry-run sulla release candidate:**
- `scripts/check-editor-drift.sh HEAD` → exit 0;
- nessun commit dell'editor dopo l'ultimo sync `335282c`;
- il merge si applicherebbe pulito.

**Stato: IMPLEMENTATO DA VERIFICARE.**

- **Verificato su GitHub:** il workflow di sola lettura `theme-ci.yml`. Il push del branch `mc-release-candidate`
  (2026-12-21, commit `6ea1597`) ha avviato solo "Theme CI (hyper)", run `50864297391`, esito **success**. Il sync verso il
  MAIN **non** è partito, come previsto.
- **Non ancora girato su GitHub:** il sync a 3 vie verso `tema-mc-installabile`, che parte solo da
  `template-shopify-mistercucina`. Le regole di GitHub su coda di concorrenza e push con `GITHUB_TOKEN` (che non avviano
  workflow) sono lette dalla documentazione, non eseguite.

## 4. Procedura di rilascio

1. Verifica che `theme-ci` sia verde sul branch della release candidate.
2. Esegui `scripts/check-editor-drift.sh <sha-rc>` sul branch.
   - Exit 3: le modifiche dell'editor o fuori da Git vanno **prima copiate in `hyper/`**.
3. Backup del tema MAIN: Admin › Temi › … › **Duplica**. Annota il nome della copia.
4. Merge `mc-release-candidate` → `template-shopify-mistercucina` (fast-forward o merge commit). Il push avvia il sync.
5. Segui l'Action:
   - exit 0: pubblicato;
   - exit 3 o 4: nulla è stato pubblicato; leggi il riepilogo.
6. Confronta i JSON live con il repo (`dl.py` del tema MAIN, o Admin › Temi › Modifica codice). Se manca un'impostazione nuova (comportamento noto dell'import Shopify), ripusha il JSON.
7. Smoke test (28 § Durante).
