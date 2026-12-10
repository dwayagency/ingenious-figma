# MisterCucina: rapporto performance

Misure del 2026-12-10 sullo store di sviluppo protetto da password (`mistercucina-azh6x0ib.myshopify.com`).

**Come sono state prese**
- Chromium headless (Playwright), viewport 1440 px.
- Navigation Timing e Resource Timing dal browser.
- Cache calda (non a freddo), rete del container: valori **indicativi**, non dati da utenti reali.
- Script: `qa/qa.js` nella scratchpad della sessione. Risultati: `qa-final.json`.

**Lighthouse non è stato eseguito.**
- Lo store è protetto da password e Cloudflare ha risposto 429 (troppe richieste) durante la sessione.
- Un punteggio preso così non sarebbe rappresentativo.
- Va eseguito sul tema pubblicato, prima del go-live: [GO_LIVE_CHECKLIST.md](GO_LIVE_CHECKLIST.md).

## 1. Tempi di caricamento (1440 px)

| Pagina | TTFB ms | DOMContentLoaded ms | load ms | Richieste | Nodi DOM |
|---|---|---|---|---|---|
| Home | 505 | 823 | 1.542 | 274 | 5.167 |
| PLP `b2c-forni` | 984 | 1.272 | 1.389 | 242 | 3.563 |
| L1 `b2c-cottura` | 792 | 1.084 | 1.189 | 318 | 3.668 |
| PDP | 580 | 885 | 1.568 | 350 | 3.354 |
| Ricerca "lavatrice" | 1.110 | 1.691 | 2.362 | 346 | 5.835 |
| Carrello | 683 | 957 | 1.724 | 343 | 3.163 |
| Contatti | 575 | 787 | 853 | 328 | 3.043 |
| Chi siamo (anteprima) | 780 | 972 | 1.031 | 320 | 3.084 |
| Spedizioni (anteprima) | 713 | 920 | 975 | 327 | 3.081 |
| Marche | 667 | 871 | 930 | 283 | 3.428 |
| 404 | 763 | 1.033 | 1.118 | 326 | 3.220 |

Nelle misure precedenti della stessa sessione il TTFB andava da 434 a 1.771 ms. È il tempo di risposta dei server
Shopify sullo store di sviluppo (rendering Liquid + rete) e varia molto tra una misura e l'altra.

**Numero di richieste.** Quasi tutte le 240–350 richieste sono moduli ES di Horizon (un file per componente,
caricati su richiesta) e script della piattaforma Shopify (analytics, barra di anteprima, password). Il livello
MisterCucina aggiunge 1 JS e 2 CSS.

**LCP.** Non misurato in modo affidabile (`largest-contentful-paint` nullo in headless con la pagina caricata da
cache). Va misurato con Lighthouse o CrUX dopo la pubblicazione.

## 2. Peso degli asset MisterCucina

| File | Byte | gzip | Caricamento |
|---|---|---|---|
| `assets/mistercucina.css` | 124.320 | 21.033 | `stylesheet_tag` in `snippets/stylesheets.liquid`, bloccante |
| `assets/mc-components.css` | 54.211 | 10.814 | `stylesheet_tag`, bloccante |
| `assets/mistercucina.js` | 40.092 | 9.900 | modulo, non bloccante |

In totale sono circa 42 KB compressi. Il JS registra i componenti solo se il loro selettore è presente nella pagina
(carousel, popup newsletter, add-on, menu mobile…).

## 3. Immagini

- **Prodotti e collezioni:** servite dal CDN Shopify con `image_url` + `srcset` / `sizes` (snippet `mc-image`), lazy
  sotto la piega, `fetchpriority="high"` sulla prima tile dell'hero.
- **Immagini demo della home** (hero, set incasso, shop the look, preferiti…): 4,4 MB in tutto. Sono file del tema
  usati quando nell'editor non è scelta un'immagine. Gli asset del tema non hanno varianti ridimensionate, quindi la
  foto viene servita intera anche su mobile (es. `mc-hero-cucina.jpg`, 1800×1195 px, 268 KB).
  **Raccomandazione:** caricare le foto definitive nell'editor. Avranno `srcset` e WebP/AVIF dal CDN (A15).

## 4. Interventi che riducono il peso della pagina

- Home mobile: da 13.735 a 8.724 px di contenuto principale. Le file di prodotti diventano caroselli invece di 10 card
  impilate.
- Ricerca e PLP: "Carica altri" scarica solo la griglia della pagina successiva (`section_id`), non la pagina intera.
- Popup newsletter: rimane nel DOM come `<dialog>` chiuso e non carica nulla finché non si apre, tranne l'immagine
  (lazy).
- Nessuna libreria esterna aggiunta (niente jQuery, slider o framework).

## 5. Rischi e azioni

| Rischio | Azione | Chi |
|---|---|---|
| CSS bloccante di 32 KB compressi | Accettabile. In futuro si può separare il CSS sotto la piega per sezione | Sviluppo |
| Immagini demo non responsive | Caricare le immagini definitive nell'editor | Contenuti |
| Ricerca con TTFB più alto (1,1–1,8 s) | Dipende dal numero di risultati e filtri. Ridurre i filtri attivi e i prodotti per pagina se il CrUX lo conferma | E-commerce |
| App future (recensioni, Klarna messaging, Feedaty) | Misurarne l'impatto dopo l'installazione | Sviluppo |
| Nessun punteggio Lighthouse | Eseguire Lighthouse mobile e desktop sul tema pubblicato (home, PLP, PDP, carrello) | Sviluppo |
