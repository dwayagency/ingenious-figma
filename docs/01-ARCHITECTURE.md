# 01 · Architettura del tema MisterCucina

Stato al 2026-12-21, branch di lavoro `mc-completamento-tema`.

## 1. Repository, branch, temi e deploy

| Voce | Valore |
|---|---|
| Tema | Hyper 1.5.0 (FoxEcom), Online Store 2.0, cartella `hyper/` |
| Branch di sviluppo | `template-shopify-mistercucina` |
| Branch installabile | `tema-mc-installabile`. Contiene `hyper/` nella radice ed è il tema collegato allo store |
| Sincronizzazione | La GitHub Action `.github/workflows/sync-hyper-installable.yml` esegue `scripts/sync-hyper-installable.sh` **a ogni push su `template-shopify-mistercucina` che tocca `hyper/**`**. Lo script copia `hyper/` su `tema-mc-installabile` e l'integrazione GitHub di Shopify aggiorna il tema |
| Tema MAIN (pubblicato) | `200419869054`, collegato a `tema-mc-installabile` |
| Tema di anteprima | "MC · Anteprima sviluppo (Claude)", `201294348670`, non pubblicato. I file si caricano con la Admin API (`themeFilesUpsert`), mai via Git |
| Questa fase | branch **`mc-completamento-tema`**. Il push di questo branch **non** avvia l'Action, quindi il MAIN non cambia. La messa online è il merge in `template-shopify-mistercucina`: è il merge stesso a fare il deploy |

**Regola:** ogni modifica si prova prima sul tema di anteprima. Il MAIN cambia solo con un merge o un push su `template-shopify-mistercucina`.

**Comportamento noto dell'import Shopify:** se nello stesso commit si aggiunge un'impostazione allo schema e la si valorizza nel JSON, Shopify può scartarne il valore. Dopo ogni deploy confronta i JSON live con il repo; se manca un valore, ripusha il JSON con una modifica di spaziatura.

## 2. Come è stratificata la personalizzazione

La base sono le sezioni e gli snippet nativi di Hyper. MisterCucina aggiunge dati e stile in quattro modi.

1. **Impostazioni aggiunte alle sezioni native.** Hanno il prefisso `mc_` e l'etichetta "MC · …" nel Theme Editor. Esempi: `header` (variante ricerca, `mc_tree`), `slideshow`, `collection-tabs`, `featured-collection`, `comparison-table`, `multicolumn-icon`, `promotion-banner`, `main-collection-*`, `main-product`, `tabs-content`, `main-search`, `footer`, `product-compare`.
2. **Blocchi MC dentro le sezioni native:**
   - `main-product`: `mc_brand`, `mc_rating_sku`, `mc_savings`, `mc_low_stock`, `mc_instalments`, `mc_availability`, `mc_alternatives`, `mc_services`, `mc_garanzia`, `mc_help_links`, `mc_compare`, `mc_highlights`;
   - `product-compare`: `mc_head`, `mc_specs`, `mc_energy`.
3. **Snippet MC** (`snippets/mc-*.liquid`), ciascuno con un solo compito:

| Snippet | Scopo |
|---|---|
| `mc-brand-styles` | token di design `--mc-*` (colori, raggi, contenitore, font) |
| `mc-brand-logo`, `mc-icon`, `mc-warranty-logo` | loghi marchi, set di icone, logo Garanzia+ |
| `mc-availability` | semaforo disponibilità: metafield `custom.disponibilita`, poi Icecat `filter_pronta_consegna`, poi inventario |
| `mc-energy-class` | badge classe energetica UE (`icecat.filter_energy_class`) |
| `mc-metafield-text` | stampa un qualsiasi metafield come testo (anche liste e metaobject) |
| `mc-spec-table`, `mc-description` | tabella tecnica della PDP e descrizione Icecat divisa in paragrafi |
| `mc-pdp-*` | blocchi PDP: in evidenza + documenti, alternative, servizi, righe info (recensioni/SKU, risparmio, scorte basse, link sotto il carrello), chip di sconto |
| `mc-garanzia-block` | card Garanzia+ (prodotto garanzia scelto nel blocco) |
| `mc-compare-card` | colonna prodotto del popup di confronto |
| `mc-cart-order`, `mc-cart-line-meta` | carrello: prodotto seguito dai suoi servizi / garanzia; marca, codice e disponibilità sulle righe |
| `mc-mega-menu` | mega menu **generato** (vedi §4) |
| `mc-menu-tree`, `mc-hierarchy-map`, `mc-subcollection-pills` | albero categorie per pillole e breadcrumb delle collezioni |
| `mc-mini-product-card`, `mc-look-card`, `mc-promo-tag` | card della home, card "su misura", badge con lo sconto massimo reale |
| `mc-newsletter-consent` | consenso newsletter; aggiunge il link ai Termini solo se la policy esiste |
| `mc-brands-az` | elenco A–Z della pagina Marche |

4. **Fogli di stile e script del brand**, caricati in `layout/theme.liquid` dopo il CSS di Hyper:

| File | Righe | Ruolo |
|---|---|---|
| `assets/mc-hyper.css` | ~4.000 | livello principale del brand, scritto per il markup di Hyper. Molte regole puntano agli id di sezione (`[id$='__reparti']`…): **quando modifichi i template JSON nel codice, mantieni le chiavi delle sezioni** |
| `assets/mistercucina.css` | 1.069 | componenti MC condivisi rimasti (logo marca, disponibilità, classe energetica, Garanzia+, pillole PLP, hero). In questa fase sono state tolte 5.670 righe dell'era Horizon |
| `assets/mc-components.css` | 841 | blocchi MC della PDP (in evidenza, alternative, servizi), richiesta fattura, interruttore confronto. Tolte 2.470 righe morte |
| `assets/mistercucina.js` | ~420 | add-on (servizi / Garanzia+ con `_mc_parent`), rimozione degli orfani, pagina Marche, hero, focus ricerca, scadenza offerte, tabella di confronto, "Confronta" della PDP. Tolte circa 1.100 righe dell'era Horizon |

## 3. Fonti dati (Shopify è la fonte di verità)

- **Prodotti:** 3.879, **senza varianti** (ogni misura o colore è un prodotto a sé).
  - metafield Icecat `icecat.filter_*`: larghezza, profondità, installazione, colore, classe energetica, potenza, capacità…
  - albero `catalog.reparto/famiglia/categoria/sottocategoria`.
- **Collezioni:** 106 collezioni smart `b2c-*` basate su `catalog.categoria`. **Oggi 51 hanno 0 prodotti** (vedi §4).
- **Servizi e Garanzia+:** prodotti reali — Consegna al piano 10 €, Installazione 15 €, Ritiro usato 20 €, Garanzia+ 3 anni 25 €. Entrano nel carrello come righe proprie, collegate al prodotto dalla proprietà `_mc_parent` (l'id della variante del prodotto).
- **Pagine e policy:**
  - pagine: solo `contact` e `marche`; policy: solo la Privacy;
  - il blog `news` ha 0 articoli;
  - un mercato (Italia, EUR) e una lingua (it).
- Mappa completa dei metafield: `docs/METAFIELDS_AND_DATA_MAPPING.md`.

## 4. Mega menu: un'unica fonte di verità

- **Fonte:** `docs/shopify/mistercucina-collezioni-gerarchia.csv`, con i livelli Reparto › Famiglia › Categoria › Sottocategoria.
- **Generatore:** `python3 scripts/build-mc-megamenu.py` scrive `hyper/snippets/mc-mega-menu.liquid`. Non modificare lo snippet a mano.
- **Collegamento all'header:** una voce del menu dell'header diventa mega menu generato se il suo blocco ha "MC · Albero B2C" (`mc_tree`) attivo. Il link della voce sceglie il pannello: `/collections/all` mostra l'albero completo, una collezione Reparto o Famiglia mostra quel ramo.
- **Collezioni vuote (novità di questa fase):**
  - ogni pannello, colonna e link controlla dal vivo `collections[handle].products_count > 0`, quindi una collezione che si svuota sparisce dal menu senza rigenerare lo snippet;
  - anche menu dell'header, drawer mobile, topbar, menu del footer e pillole delle collezioni saltano i link a collezioni vuote e ai blog senza articoli.
- **Per cambiare l'albero:** modifica il CSV, esegui lo script, committa lo snippet generato.

## 5. Classificazione dei componenti (sintesi)

| Classe | Componenti |
|---|---|
| Nativo Hyper (invariato) | ricerca predittiva, motore del cart drawer, filtri, paginazione, sticky add-to-cart, zoom PhotoSwipe, motore del drawer di confronto, accordion, template account |
| Personalizzazione MisterCucina (necessaria) | tutto ciò che è in §2. Il design system viene dal file Figma e dalla guida in `docs/DESIGN` |
| Differenze approvate dal cliente | barra di ricerca da 700 px centrata (la compatta da 481 px resta come opzione); niente frecce sulle voci di primo livello; niente box consegna/resi nella PDP; niente Scalapay né PagoLight; niente "Completa la cucina"; solo Klarna |
| Contenuti mancanti (merchant) | pagine/policy Chi siamo, FAQ, Spedizioni, Resi, Garanzia, Termini, Accessibilità; articoli del blog; app recensioni; metafield EPREL / etichetta / manuale; `custom.altri_modelli`; metafield Omnibus; telefono |
| Dipendenze esterne | widget Feedaty (blocco HTML), Klarna, nuovi account cliente Shopify (non modificabili dal tema), checkout (non modificabile con il piano attuale) |
| Obsoleti rimossi in questa fase | 15 template demo di Hyper non usati; CSS/JS morti dell'era Horizon; blocchi demo in `product.json`, `blog.json`, `article.json`; "visti di recente" nel carrello; variabili font di Horizon |

## 6. Debito tecnico noto

- `snippets/product-information-blocks.liquid` e `sections/main-cart.liquid` superano l'avviso di complessità Liquid di theme-check (123 su 120). Erano già sopra il limite (121).
- `mc-hyper.css` contiene circa 150 `!important` e alcuni selettori definiti due volte. Si possono unire in un passaggio successivo, verificando con il confronto pixel prima/dopo (`vreg.js`, vedi 04).
- I 350 avvisi `HardcodedRoutes` vengono da Hyper stesso e dai link `/collections/...` del mega menu generato.
