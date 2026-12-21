# 20 · Code review (Liquid, JS, CSS, script di deploy)

**Ambito:** il codice MisterCucina aggiunto sopra Hyper 1.5.0, più gli script di deploy. Data: 2026-12-21.
Branch `mc-release-candidate`. Differenza rispetto all'ultima consegna in produzione (`68803f5`): 67 file, +1.542 / −20.276 righe.
Le righe rimosse sono soprattutto codice Horizon morto e template demo.

Il codice originale di Hyper non è stato rivisto riga per riga. È codice del fornitore e viene toccato solo dove serve, così
gli aggiornamenti restano possibili (vedi 01-ARCHITECTURE).

## 1. Strumenti eseguiti

| Controllo | Risultato |
|---|---|
| `theme-check` (motore 4.2.0, stesso di `shopify theme check`) via `scripts/run-theme-check.cjs` | **0 errori**. Avvisi: `LiquidComplexity` (mc-mega-menu 300, main-cart 126, product-information-blocks 124), `ExcessiveSettingsCount` (products-bundle-selection, Hyper) |
| `scripts/theme_preflight.py` (JSON validi, schema, riferimenti a sezioni, blocchi, snippet e asset esistenti, nessun template demo) | 0 errori, 0 avvisi |
| Validatore interno (`val.py`: JSON con commento iniziale, `{% render %}` verso snippet esistenti) | 0 problemi |
| Test unitari richiesta fattura (`shopify/invoice-request/tests`) | 18/18 |
| Test di contratto middleware (`tests/contract`) | 6/6 |
| Ricerca di segreti (`shpat_`, `shpss_`, `ghp_`, `AKIA`, `sk_live`, chiavi API) nel tema e negli script | nessuno. L'unico risultato è un font base64 in `vendor.css` |
| `eval`, `new Function`, `innerHTML` nel JS MisterCucina | nessuno: il JS MC crea i nodi con `createElement`/`textContent` |
| `console.log`, `debugger`, `TODO` nel codice MC | nessuno. Restano `console.log` nei file Hyper originali (BUG-056) e un TODO di Hyper in `footer.liquid` |

## 2. Liquid

**Corretti in questa fase**
- `mc-look-card.liquid`: `alt: image.alt | default: title` dentro gli argomenti di `image_tag` non applica il filtro e
  l'attributo alt veniva perso. Ora l'alt viene assegnato prima a una variabile (BUG-017).
- `mc-brand-logo.liquid`: ogni logo SVG dichiarava un `clipPath` con id fisso, ripetuto in ogni card (id duplicati).
  Il clip coincideva con il viewBox ed è stato rimosso (BUG-034).
- `header.liquid`:
  - il logo non è più un `h1` sulla home;
  - il JSON-LD Organization emette `sameAs` solo con i social valorizzati e usa `https://schema.org`.
- `meta-tags.liquid`: `og:image` con `https:`.
- `theme.liquid`: `noindex, follow` su carrello e 404.
- `cart.items[n]` con indice variabile non si risolveva: sostituito da un ciclo interno (fase 01).

**Escape dell'output.** Testi di impostazioni e metafield passano da `escape`, `json` o `metafield_tag`. Il rich text delle
impostazioni (`richtext`, `inline_richtext`) viene stampato così com'è, come previsto da Shopify.

**Complessità.** `mc-mega-menu.liquid` (complessità 300) genera il menu da `scripts/build-mc-megamenu.py`. È anche la
causa principale del peso dell'HTML della home (BUG-016). Prossimo passo consigliato: un solo albero, con i pannelli renderizzati
una volta sola.

## 3. JavaScript

`assets/mistercucina.js` (493 righe, contro le 1.516 dell'era Horizon):
- delegazione degli eventi, nessuna libreria aggiuntiva;
- gli add-on (servizi, Garanzia+) sono legati all'elettrodomestico tramite una chiave unica `_mc_key`;
- le righe orfane vengono rimosse controllando `response.ok`;
- gli errori sono mostrati con `role="alert"`.

**Rischi residui**
- L'aggiunta di elettrodomestico e servizi non è atomica: sono due chiamate `/cart/add.js`. Se la seconda fallisce
  l'elettrodomestico resta nel carrello e compare il messaggio (scenario 12, doc 10). Per un'aggiunta atomica serve una
  Cart Transform Function (app).
- La quantità dei servizi non segue quella dell'elettrodomestico (BUG-030, regola da decidere).

`assets/invoice-request.js`:
- l'observer DOM rilanciava `boot()` a ogni mutazione di tutta la pagina (1,2 s di CPU sulla home). Ora considera solo
  l'inserimento di elementi e raggruppa le chiamate (una ogni 150 ms). Stessa correzione nella copia sorgente
  `shopify/invoice-request/assets/`;
- la risposta VIES viene scritta con `textContent` (nessuna iniezione HTML);
- un timeout VIES non blocca il cliente.

**Animazione dell'hero:** la barra di avanzamento animava `width`, cioè il layout della pagina a ogni frame. Ora anima
`transform: scaleX()` e si ferma con `prefers-reduced-motion`.

## 4. CSS

| File | Righe | Note |
|---|---|---|
| `mc-hyper.css` | 4.052 | stile MisterCucina sopra Hyper. 152 `!important` per vincere su stili Hyper ad alta specificità (BUG-054) |
| `mistercucina.css` | 1.064 | da 6.741 righe dopo la potatura del CSS Horizon morto (fase 01, pixel diff identico). Rimossi anche i keyframes `mc-marquee` inutilizzati |
| `mc-components.css` | 841 | da 3.315 |

Tutti e quattro i file sono caricati su ogni pagina come CSS bloccante (BUG-042).

## 5. Script di deploy

`scripts/sync-hyper-installable.sh`, `scripts/theme_sync_merge.py`, `scripts/theme_preflight.py`, `scripts/check-editor-drift.sh`,
`.github/workflows/*.yml`:
- `set -euo pipefail`;
- nessun push prima di merge e validazione riusciti;
- conflitti → exit 3; commit sorgente non antenato del branch → exit 4;
- un solo retry sul push;
- tracciabilità tramite il trailer `Source-Sha:`;
- il workflow di CI (`theme-ci.yml`) è in sola lettura e non pubblica nulla.

Simulazione locale: `docs/rc/deploy-simulation/` (scenari 1–11, script attuale e script proposto).

## 6. Esito

Nessun errore bloccante nel codice MisterCucina.

Restano da fare:
- verificare dal vivo le correzioni di questa fase (le esecuzioni E2E sono state interrotte dal rate limit dello store, vedi 24);
- ridurre il mega menu (BUG-016) e il CSS bloccante (BUG-042).
