# 04 · Test responsive

**Ambiente:** tema di anteprima `201294348670`, Chromium (Playwright), 2026-12-21. La password dello store di sviluppo si passa agli script con la variabile `MC_STORE_PASSWORD`.

**Per ogni pagina e larghezza, lo script** (`docs/completamento/test-scripts/sweep.js`):
- carica la pagina e la scorre fino in fondo (lazy loading);
- misura lo **scroll orizzontale**; se c'è, elenca gli elementi che sporgono senza un antenato con overflow;
- raccoglie **errori JS**, **richieste fallite** (≥ 400) del dominio e del CDN del tema, testi "Liquid error" e "translation missing";
- cerca **stringhe inglesi visibili** di interfaccia.

**Legenda:** ✓ nessun problema · ✗ problema · `404` stato HTTP (atteso per la pagina inesistente).

## Controllo B: 18 larghezze (162 caricamenti, 0 problemi)

| Pagina | 320 | 360 | 375 | 390 | 393 | 414 | 430 | 480 | 768 | 820 | 1024 | 1280 | 1366 | 1440 | 1536 | 1650 | 1920 | 2560 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/b2c-cottura` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/b2c-forni` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/products/haier-i-pro-series-3-i-pro-serie…` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/cart` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/search?q=forno` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/pages/marche` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/blogs/news` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

## Controllo A: tutte le pagine, 6 larghezze (102 caricamenti; solo la 404 attesa)

| Pagina | 320 | 390 | 768 | 1024 | 1440 | 1920 |
|---|---|---|---|---|---|---|
| `/` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/b2c-cottura` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/b2c-forni` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/b2c-accessori` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/collections/all` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/products/haier-i-pro-series-3-i-pro-serie…` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/products/garanzia-plus-3-anni` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/cart` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/search?q=forno` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/search?q=zzqxw` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/pages/contact` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/pages/marche` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/blogs/news` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/pagina-inesistente-404` | 404 | 404 | 404 | 404 | 404 | 404 |
| `/account/login` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/account/register` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `/policies/privacy-policy` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

Il controllo B è partito prima delle ultime modifiche alla ricerca e al prezzo delle card. Per questo il **controllo C** ha ripetuto il test su home, `/collections`, collezione forni, carrello, ricerca con e senza risultati, a 320, 390, 1024, 1440, 1920 e 2560 px: 36 caricamenti, 0 problemi. Il prezzo resta in linea con "IVA inclusa" in 8 card su 8 a 1440 e 1920.

## Altri test eseguiti

| Test | Larghezze | Esito |
|---|---|---|
| Orientamento orizzontale telefono | 844×390 | Menu: apertura, sottomenu, Esc, overlay ✓ · ricerca predittiva ✓ · nessuno scroll orizzontale ✓ |
| Drawer filtri mobile | 390×844 | Apertura con blocco dello scroll ✓ · filtro marca → URL `?filter.p.vendor=…` ✓ · Esc chiude ✓ |
| Menu desktop da tastiera | 1440 | Invio / Spazio aprono, `aria-expanded`, Tab nel pannello, Esc torna alla voce ✓ · hover e click mouse invariati ✓ |
| PDP accordion mobile | 390 / 1024 | Accordion a 390, tab a 1024 ✓ |
| Confronto | 390 / 1440 | Suggerimento con 1 prodotto, popup con 2–3, "Aggiungi al carrello" dal popup ✓ |
| Carrello con servizi e Garanzia+ | 390 / 1440 | Ordine prodotto → servizi, prezzi "x,xx €", nessuno scroll orizzontale ✓ |
| Regressione visiva della potatura legacy (`vreg.js`) | 390 / 1440 × 10 pagine | 19 schermate identiche al pixel; 1 differenza dovuta al catalogo (un prodotto in meno) |

## Non testato

- Dispositivi fisici e Safari / WebKit: solo Chromium emulato.
- Tastiera virtuale reale e safe area dei dispositivi con notch: non emulabili in modo affidabile in Chromium headless.
- Larghezze intermedie diverse da quelle elencate.

Gli screenshot sono in `docs/completamento/evidenze/shopify/`.
