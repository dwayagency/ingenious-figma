# 22 · SEO tecnica

Verifica del 2026-12-21 sull'HTML servito dal tema di anteprima `201294348670`: 10 pagine, robots.txt, sitemap e 143 link
interni della home.
Dati completi in `docs/rc/audit/seo-pages.json` e `AUDIT-REPORT-2026-12-21.md` §3.

## 1. Cosa funziona

- Ogni pagina ha `html lang="it"` e una canonical pulita (mai con `preview_theme_id`).
- La 404 risponde con lo stato HTTP 404.
- `/search` ha `X-Robots-Tag: noindex, nofollow` (piattaforma).
- robots.txt è quello standard Shopify: esclude checkout, account, combinazioni di filtri e anteprime.
- JSON-LD Product valido, un solo blocco: name, sku, gtin, brand, image, prezzo in EUR, disponibilità, url, categoria.
  Nessun rating inventato.
- Link interni della home: 133 rispondono 200; 1 redirect atteso (`/account`); 9 non verificati per il rate limit; nessun 404.
- Nessun hreflang: corretto per un sito solo in italiano.

## 2. Correzioni fatte nel tema (IMPLEMENTATO DA VERIFICARE)

| Problema | Correzione |
|---|---|
| Due h1 sulla home (logo + hero) | il logo non è più un h1 |
| `/collections` senza h1 | "Tutte le categorie" come h1 |
| `og:image` con `http:` sulla pagina prodotto | `https:` |
| Organization `sameAs` con 7 stringhe vuote | solo i social compilati |
| Carrello e 404 senza noindex | `noindex, follow` |

## 3. Da fare in Admin (BLOCCATO DA DATI CLIENTE / CONFIGURAZIONE SHOPIFY)

| Problema | Dove si corregge |
|---|---|
| Meta description assente su home, collezioni, contatti, marche, carrello; `og:description` = "mistercucina" | Negozio online → Preferenze (titolo e descrizione home). Campi SEO di collezioni e pagine. Testi del cliente |
| `og:image` assente fuori dal prodotto | Negozio online → Preferenze → immagine di condivisione social |
| Pagina "Contact" con titolo e h1 in inglese | rinominare la pagina in "Contatti" (lasciare invariato l'handle `contact`) |
| Titolo prodotto con il brand ripetuto ("… \| Mister Cucina – mistercucina") | titoli SEO dei prodotti (metafield SEO) o nome del negozio |
| Logo Organization bianco (invisibile su fondo bianco nei risultati Google) | caricare un logo scuro nelle impostazioni del tema |
| 431 gruppi di descrizioni duplicate, 12 prodotti senza categoria | catalogo (08) |
| 51 collezioni vuote | sono già nascoste nei menu. Valutare se eliminarle o riempirle |
| Sitemap 404 senza password e robots.txt senza `Sitemap:` | succede finché lo store è protetto da password. Ricontrollare dopo il go-live e inviare la sitemap a Search Console |

## 4. Aperti (P3)

- `BreadcrumbList` assente.
- Offer senza `shippingDetails`, `hasMerchantReturnPolicy` e `priceValidUntil`.

Per aggiungerli servono le regole di reso e spedizione approvate (BUG-050). Inserire valori non confermati darebbe dati
strutturati falsi.

## 5. Stato complessivo

- **Tema:** IMPLEMENTATO DA VERIFICARE.
- **Contenuti SEO:** BLOCCATO DA DATI CLIENTE.
