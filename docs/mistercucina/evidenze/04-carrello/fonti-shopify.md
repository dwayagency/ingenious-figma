# Fonti Shopify verificate (lette il 22/12/2026)

Pagine ufficiali lette; dove la pagina non dice nulla è scritto "non indicato". I banner di help.shopify.com
avvisano che profili e tariffe stanno passando gradualmente alle "shipping options by market".

| # | Fatto | Esito | Fonte |
|---|---|---|---|
| 1 | Tariffe manuali per importo ordine o peso; il peso = peso prodotti + peso imballo predefinito del negozio | parziale (vero, con imballo) | https://help.shopify.com/en/manual/shipping/setting-up-and-managing-your-shipping/shipping-zones ; https://help.shopify.com/en/manual/fulfillment/setup/shipping-profiles/combined-shipping-rates |
| 2 | Zone per paese e regioni/province; restrizione per CAP nelle zone manuali | province sì; CAP: non indicato | https://help.shopify.com/en/manual/international/shipping/shipping-zones |
| 3 | Tariffe calcolate da corriere terzo (CarrierService): incluse in Advanced e Plus, a pagamento su Grow, non disponibili sugli altri piani | costo mensile non indicato → **da verificare** | https://help.shopify.com/en/manual/fulfillment/setup/shipping-rates/third-party-carrier-calculated-shipping |
| 4 | Function "Delivery Customization": nasconde, rinomina, riordina le opzioni | modificare il prezzo: non indicato | https://shopify.dev/docs/api/functions/reference/delivery-customization |
| 5 | Ajax Cart: `prepare_shipping_rates.json`, `async_shipping_rates.json`, `shipping_rates.json` (limitato), per il carrello corrente e una destinazione | preventivo del singolo prodotto: non indicato | https://shopify.dev/docs/api/ajax/reference/cart |
| 6 | App custom con Shopify Functions solo su Shopify Plus; app pubbliche su ogni piano | dettaglio per Cart Transform / Validation: non indicato | https://shopify.dev/docs/apps/build/functions |
| 7 | Profili diversi nello stesso carrello: tariffe sommate (con eccezioni sui nomi delle tariffe) | vero con eccezioni | https://help.shopify.com/en/manual/fulfillment/setup/shipping-profiles/combined-shipping-rates |
| 8 | Sconto spedizione gratuita automatico con minimo; paesi per inclusione; esclusione di prodotti: non indicata (si usa un profilo dedicato) | parziale | https://help.shopify.com/en/manual/discounts/discount-types/free-shipping |
