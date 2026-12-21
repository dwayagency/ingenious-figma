# 15 · Tracking e analytics

## 1. Stato rilevato (2026-12-21)

| Integrazione | Stato | Evidenza |
|---|---|---|
| GA4 / Google Tag Manager / Google Ads / Meta Pixel nel tema | **Assenti**: nessun `gtag`, `GTM-`, `fbq`, `dataLayer` in `hyper/` | grep sul repo |
| Shopify Customer Events (pixel di app e custom pixel) | **Non accessibile**: l'API restituisce solo il pixel della propria app (nessuno). Pixel di Google & YouTube, Facebook & Instagram o custom si vedono solo in Admin › Impostazioni › Eventi cliente | 07 |
| Eventi standard Shopify | Il tema li emette tramite Hyper `assets/storefront-events.js` / `snippets/storefront-events.liquid` (`window.StandardEvents`): carrello (aggiunta, modifica), visualizzazioni. `content_for_header` carica i pixel configurati in Admin | codice |
| Consenso | Banner cookie di Shopify attivo sul sito (visto nelle catture). I pixel di Customer Events rispettano la Customer Privacy API | catture |
| Server-side tracking | Non rilevato | — |

## 2. Raccomandazione (nessun ID inventato, nessuna integrazione duplicata)

- Collegare **GA4 e Google Ads** con l'app ufficiale **Google & YouTube**, e **Meta** con l'app **Facebook & Instagram**. Entrambe usano i Customer Events, rispettano il consenso e coprono:
  - `page_view`, `view_item`, `view_item_list`, `search`, `add_to_cart`, `remove_from_cart`, `view_cart`;
  - `begin_checkout`, `add_shipping_info`, `add_payment_info`, `purchase`.
- **Non** aggiungere gtag o GTM nel tema: duplicherebbe gli eventi.
- Eventi solo-tema (`select_item`, `generate_lead` da newsletter o contatti): eventualmente con un **custom pixel** sugli eventi standard, dopo aver scelto lo strumento.
- **Servizi accessori:** nell'e-commerce sono articoli normali. In GA4 si distinguono con `item_category = "Servizio"` (product_type) oppure filtrando i 4 `item_id`.
- **Dati necessari:** ID di misurazione GA4, ID conversione Ads, ID Pixel Meta, scelta della CMP. Vedi 16.

**Stato:** BLOCCATO DA DATI CLIENTE (ID e account). Nessun evento simulato inviato a proprietà di produzione.
