# 07 · Inventario dello store

**Fonte:** Admin GraphQL API (versione 2025-10), sola lettura, paginazione completa (nessun campionamento), 2026-12-21.

**Script:** `docs/rc/data/inventory.py` (scarica i dati) e `docs/rc/data/catalog_quality.py` (analisi).

**Permessi:** app "Claude Mister Cucina". La lista delle altre app installate **non è accessibile** (`appInstallations`: *access denied*): questo non dimostra che non esistano app.

**Legenda stato:** Presente · Assente · Non configurata · Non accessibile · Configurata ma non usata · Non applicabile.

| Risorsa | Quantità | Stato | Anomalie / note | Impatto frontend | Impatto acquisto |
|---|---|---|---|---|---|
| Store | `mistercucina`, dominio `mistercucina-azh6x0ib.myshopify.com` | Presente | Piano **Development** (partner); nessun dominio proprio; storefront protetto da password | Indicizzazione impossibile finché c'è la password | Per vendere servono un piano a pagamento e la rimozione della password |
| Fuso orario / unità | Europe/Rome, kg | Presente | — | Date delle promo in ora di Roma | — |
| Imposte | Prezzi **IVA inclusa**; IVA non applicata alla spedizione | Presente | — | "IVA inclusa" corretto | — |
| Lingue | `it` (primaria, pubblicata) | Presente | Il tema ha anche de/es/fr/vi, inutilizzati | — | — |
| Mercati | 1: Italy (attivo), EUR | Presente | — | Etichetta "Italia (EUR €)" | Vendita solo in Italia **secondo il mercato**, ma le zone di spedizione includono UE e internazionale (vedi 13) |
| Prodotti | 3.879: 3.834 attivi, 45 bozze | Presente | Vedi 08: 794 attivi non pubblicati, 70 senza immagini, 45 bozze a prezzo 0 | Card e ricerca mostrano solo i pubblicati | — |
| Varianti | 3.879 (nessun prodotto con varianti) | Presente | Coerente con la regola "senza varianti" | Nessun selettore di varianti | — |
| Servizi accessori | 4 prodotti (tag `mc-addon`, `servizio`) | Presente | **Senza SKU**; non spediti, inventario non tracciato | Comparivano in ricerca: **corretto** (vedi 10) | Vedi 10 |
| Marchi (vendor) | 66 | Presente | Top: Bosch 374, Smeg 291, LG 234, Beko 229, Samsung 227 | Pagina Marche, filtri, loghi | — |
| SKU / EAN | 3.875 / 3.875 sui prodotti fisici | Presente | Nessun SKU o EAN duplicato o con checksum errato; mancano solo gli SKU dei 4 servizi | Codice in PDP e carrello | Mapping middleware (14) |
| Pesi | Tutti in kg; 31 prodotti fisici senza peso; 2.202 oltre 30 kg (max 204 kg) | Presente / incompleto | Vedi 08 e 13 | — | Le tariffe attuali non usano il peso (13) |
| Inventario | 5 location, tutte evadono ordini online (Elba–Delonghi, INGENIOUS APPLIANCE S.R.L., Modula, Nord Est Distribuzione, TECHNOHIT) | Presente | **Tutti i prodotti fisici in "Continua a vendere"**; 3.117 con quantità ≤ 0 | Il semaforo usa `icecat.filter_pronta_consegna`, non lo stock (vedi 08 §3) | Si può ordinare qualsiasi quantità |
| Collezioni | 106 smart `b2c-*` | Presente | **51 con 0 prodotti**; nessuna descrizione né immagine | Nascoste nei menu (fase 01) | — |
| Menu | 9: `main-menu`, `footer`, `customer-account-main-menu`, `mc-header`, `mc-topbar`, `mc-footer-azienda`, `mc-footer-categorie`, `mc-footer-assistenza`, `mc-footer-legal` | Presente | `main-menu` e `footer` sono configurati ma non usati dal tema; `mc-header` contiene "Accessori" (collezione vuota) e "Offerte" → `/collections/all` | Link vuoti nascosti dal tema | — |
| Pagine | 2: `contact`, `marche` | Presente | Chi siamo, FAQ, Spedizioni, Resi, Garanzia, Termini, Cookie, Accessibilità: **assenti** | Nessun link a pagine mancanti | Informazioni obbligatorie mancanti (16) |
| Blog | 1: `news`, 0 articoli | Configurato ma non usato | — | Link "Blog" nascosto | — |
| Policy | Solo Privacy | Presente / assenti | **Mancano Termini di servizio, Rimborsi / Recesso, Spedizioni, Note legali** | Link Termini nascosto | Obbligatorie per la vendita a consumatori (16) |
| Sconti | 1 codice: CUCINA30 (attivo) | Presente | Vedi 11 | Coupon in home e "Offerte per te" | Vedi 11 |
| Profili di spedizione | 1 ("General profile", 500 varianti nel conteggio API), zone Italia / UE / Internazionale | Presente | Vedi 13 | — | Tariffa fissa indipendente dal peso |
| Pagamenti | Wallet supportati: Shop Pay, Apple Pay, Google Pay | Parziale | Gateway e metodi attivi **non leggibili** con questi permessi | Bottoni dinamici nativi | Da verificare in Admin |
| Checkout | Shopify standard (non Plus) | Presente | Personalizzazione solo tramite branding | — | Non modificabile dal tema |
| Account cliente | Nuovi account (shop.app) | Presente | — | Pagine account fuori dal tema | — |
| Canali di vendita | Online Store, Shop, Point of Sale | Presente | 2.818 prodotti su 3 canali, 222 su 1, 839 su nessuno | — | — |
| App installate | — | **Non accessibile** | Da verificare in Admin (Feedaty, recensioni, tracking) | — | — |
| App embed del tema | `config/settings_data.json` › `blocks` | Assente | Nessun app embed attivo nel tema | — | — |
| Web pixel / script tag | `webPixel` dell'app: nessuno; `scriptTags`: 0 | Assente (per questa app) | I pixel di altre app e i custom pixel non sono leggibili via API | Vedi 15 | — |
| Metafield definiti | Prodotto 33 · Collezione 9 · Variante 0 · Shop 0 | Presente | Vedi 09 | — | — |
| Metaobject | 1 definizione (`shopify--knowledge-base-fact`, 3 voci) | Configurato ma non usato | Non usato dal tema | — | — |
