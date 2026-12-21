# 21 · Performance

Misure del 2026-12-21 sul tema di anteprima `201294348670`.
Evidenze in `docs/rc/audit/`:
- `AUDIT-REPORT-2026-12-21.md` (report completo);
- `lighthouse-home-mobile-summary.json`.

## 1. Limiti della misura

- **Solo dati di laboratorio:** Lighthouse 13.9.1, mobile emulato, throttling simulato. Nessun dato reale (CrUX): lo store è
  protetto da password e non ha traffico.
- **Anteprima, non produzione.** La barra di anteprima Shopify (~540 KiB) e il protocollo HTTP/1.1 peggiorano i numeri
  rispetto al tema pubblicato.
- **Copertura parziale.** Misurata solo la **home mobile** (3 run). Cloudflare ha risposto HTTP 429 con challenge per oltre
  15 minuti, quindi non sono misurati:
  - home desktop;
  - collezione, ricerca, prodotto, carrello e contatti.
- **INP non misurabile in laboratorio.** Il TBT non lo sostituisce.

## 2. Risultati: home, mobile (mediana di 3 run, prima delle correzioni)

| Metrica | Valore |
|---|---|
| Punteggio Lighthouse | 34 |
| FCP | 1,89 s |
| LCP | 13,3 s |
| TBT | 22,9 s |
| CLS | 0,0005 |
| Speed Index | 14,8 s |
| TTFB | 417 ms |
| Richieste / peso trasferito | 493 / 3,7 MiB |
| Elementi DOM (runtime) / HTML server | 5.674 / 7.215 elementi, 1,33 MB non compresso |
| Lavoro del main thread | ~159 s, di cui 107–120 s di stile e layout |

Ogni run ha segnalato "page loaded too slowly": la pagina non arrivava mai a riposo. Il CLS è ottimo. Il problema è il calcolo
continuo di stile e layout su un DOM molto grande.

## 3. Cause individuate e correzioni

| Causa | Correzione | Stato |
|---|---|---|
| La barra di avanzamento dell'hero animava `width`: layout dell'intera pagina a ogni frame, all'infinito (autoplay) | animazione con `transform: scaleX()` (solo compositing) e stop con `prefers-reduced-motion` (`mc-hyper.css`) | IMPLEMENTATO DA VERIFICARE |
| `invoice-request.js`: un observer su tutto il documento rilanciava l'inizializzazione a ogni mutazione (1,2 s di CPU) | reagisce solo all'inserimento di elementi, una volta ogni 150 ms | IMPLEMENTATO DA VERIFICARE |
| Loghi brand SVG inline in ogni card, con `clipPath` | `clipPath` rimossi (meno nodi, nessun id duplicato) | IMPLEMENTATO DA VERIFICARE |
| Mega menu: l'albero "Tutte le categorie" duplica i pannelli di ogni voce (gran parte dell'HTML da 1,33 MB) | da semplificare in `scripts/build-mc-megamenu.py` / `mc-mega-menu.liquid` (BUG-016) | APERTO |
| 8 CSS bloccanti, tra cui `invoice-request.css` e `mc-*.css` su tutte le pagine | caricamento per template (BUG-042) | APERTO |
| Swiper (`vendor.js`): ~540 ms di reflow forzato | codice Hyper, non modificato | APERTO |
| JS duplicato: `featured-collection.js` e `product-tabs.js` caricati due volte (una per sezione) | Hyper, non modificato | APERTO |
| Immagini più grandi del necessario (176 KiB), es. `mc-preferiti-clienti` 1600 px in uno spazio da 424 px | `sizes` da rivedere nella sezione | APERTO |

**LCP.** Lighthouse misura come LCP la slide "caffè" (`mc-hero-caffe.jpg`), non la prima. L'autoplay del carosello cambia
l'immagine più grande mentre la pagina non è ancora a riposo, e quella slide è caricata in lazy. La prima slide è già
`loading="eager"` e `fetchpriority="high"`. Con il main thread libero (correzioni sopra) l'LCP dovrebbe tornare alla
prima slide. Va rimisurato.

## 4. Come rimisurare

Script in `docs/rc/audit/` (`lh2.sh`, `lhagg.js`). Eseguirli uno alla volta, con almeno 40 s tra due run Lighthouse e senza
crawling in parallelo: è il carico parallelo che ha fatto scattare il blocco Cloudflare.

Obiettivi indicativi per il go-live, sul tema pubblicato senza barra di anteprima:
- LCP mobile < 4 s;
- TBT < 600 ms;
- CLS < 0,1.

Il dato che conta è quello reale (CrUX / Web Vitals) delle prime settimane dopo il go-live.

## 5. Stato

**IMPLEMENTATO DA VERIFICARE.** Le cause principali trovate nel codice MC sono corrette. L'effetto non è stato rimisurato per il
rate limit. Mega menu e CSS bloccante restano aperti (P1/P2).
