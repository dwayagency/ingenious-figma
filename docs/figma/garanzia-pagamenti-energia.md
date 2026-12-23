# Extended warranty, payments and energy class (2026-11-24, all three sites)

Feedback from the internal presentation: give the warranty extension more weight (PDP, minicart, cart page) with its
own small logo, show the payment options on the product page, and add the energy class to every product card.

## New components (frame `Componenti · Garanzia+ e pagamenti`, above the card components frame on each page)

| Component | What it is |
|---|---|
| `Logo garanzia estesa` (Taglia M / S) | Shield with a check mark + "Garanzia+" and "3 ANNI IN PIÙ" (M) or "3 anni" (S). TamTam red shield, MisterCucina orange-red, Trovaincasso dark green with a yellow check |
| `Garanzia+ · box` (696 px) | Product page and desktop cart page: brand-tint card with brand border, logo, "CONSIGLIATO" tag, title (override `Titolo`), three benefits with checks (riparazione o sostituzione, tecnico a domicilio, zero franchigia) and two selectable options: "Garanzia di legge · 2 anni · inclusa" / "Garanzia+ 3 anni · +price · price per month". Trovaincasso: "Garanzia di legge" is selected by default (2026-12-23), the paid warranty is the customer's choice; TamTam and MisterCucina still show Garanzia+ selected |
| `Garanzia+ · compatto` | Minicart and mobile: logo S, tag, one-line offer, price and "+ Aggiungi" button |
| `Pagamento a rate` | "Oppure 3 rate da X senza interessi con [Klarna.] [scalapay] [PagoLight]" (wraps on mobile) |
| `Pagamento rapido` | Apple Pay (black) and Amazon Pay (yellow) express buttons |
| `Classe energetica` (Classe = A…G, A+, A++, A+++) | EU-style arrow, official colours (in the card components frame) |

Warranty prices come from each PDP's service row: TamTam 59,99 €, MisterCucina 89,99 €, Trovaincasso 129,99 €.
Apple Pay / Amazon Pay / Klarna marks are Simple Icons; **Scalapay and PagoLight are text placeholders** until the
official logos are supplied. Instalment amounts are the product price / 3.

## Where they are

| | TamTam | MisterCucina | Trovaincasso |
|---|---|---|---|
| PDP 03 / M03 | `37:356` / `112:1476` | `43:1421` / `116:3398` | `46:1331` / `119:3037` |
| Minicart 04 / M04 | `37:838` / `114:1453` | `43:1932` / `117:3398` | `46:1805` / `122:3009` |
| Cart page 08 / M10 | `149:1904` / `161:3515` | `153:5685` / `163:8061` | `154:5110` / `164:7117` |

- **Product page:** the instalments row sits right under the price (the old "Paga anche a rate…" line now reads "IVA
  inclusa"); the warranty box replaces the plain "Estensione di garanzia 3 anni" service row (hidden) and sits right
  above quantity + "Aggiungi al carrello"; Apple Pay / Amazon Pay sit under "Acquista ora", followed by a line listing
  all payment methods (desktop). On mobile the Amazon button shows only the logo.
- **Minicart:** the "Completa l'acquisto" upsell became the compact Garanzia+ block (old content hidden). Trovaincasso:
  the installation upsell moved into the service checkboxes ("Installazione a domicilio · 89,00 €") and the
  "✓ Estensione di garanzia" line was hidden. Mobile minicarts still fit in 844 px.
- **Cart page:** the former "Estensione garanzia" box (hidden) is replaced by the full box (desktop) / compact box
  (mobile).

## Energy class on product cards

All four card sets (grid, list, mobile grid, mobile list) have a row **`Classe energetica · riga`** right above
"Aggiungi al carrello" (mobile grid/list: at the end of the info column): the EU arrow `Classe energetica` (exposed,
variant `Classe`) + an underlined link "Scheda classe energetica" (mobile: "Scheda energetica"). The boolean property
**`Mostra classe energetica`** shows or hides the whole row. To keep grid cards the same height, the photo area was
made shorter by the height of the row (2026-11-24, second pass; first version had the arrow on the photo). Classes set by product type
(placeholders to check against the data sheets): washing machines A (Beko, Candy, Indesit, Hoover, Haier B), dryers
B, washer-dryers D, dishwashers D (Bosch C), fridges/freezers E, ovens A+, cookers A, hoods A (Turbo Air B).
Hidden on products without an EU energy label: hobs, sinks, microwaves, coffee machines.
Trovaincasso's sample archive page (02 / 02b / M02) is "Piani cottura": hobs have no EU energy label, so only the
Samsung NZ84 (induction hob with integrated hood) shows a class there.
Note: when the property is off, the badge disappears from the instance's layer list too, so turn it on before
changing the class.

## Fix 2026-12-17: energy badge width (A+, A++, A+++)

The A+ / A++ / A+++ badges were 52 px wide, but inside the cards they kept the 38 px width of the "A" variant.
On narrow cards, mostly the MisterCucina list view (02b / M02b), the arrow then overlapped "Scheda energetica".
The fix is in each site's `Classe energetica` component set (TamTam `487:14032`, MisterCucina `491:26057`, Trovaincasso
`491:36840`):
- every variant is now a horizontal auto-layout that hugs its label, with the `Freccia` vector absolute and stretched;
- the badge instances in the card components are set to HUG.
Each badge now takes the width of its own class, and the "Scheda energetica" link moves along.
