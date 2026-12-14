# Archive pages: different banner and promo tile per site (2026-12-14)

The client reviewed the three prototypes and asked us to avoid elements that are "too similar or repetitive" across the
sites, because users could confuse them. They gave two examples:

- **Category banner.** All three archive pages used the same layout: photo, dark gradient, eyebrow
  "CATEGORIA/REPARTO · N PRODOTTI", big title and description.
- **Promo tile in the product grid.** All three used the same large coloured block, two cards wide, with eyebrow,
  "Fino al -X%" and a button: TamTam red, MisterCucina orange, Trovaincasso yellow.

Each site now has its own format for both elements, on desktop and mobile. Each format follows the brand's role:

| | TamTam Price · **price** | MisterCucina · **editorial / kitchen** | Trovaincasso · **technical built-in specialist** |
|---|---|---|---|
| Category banner | "Flyer" style. Light grey block, huge black title with a red full stop ("Lavatrici."), black pill "77 PRODOTTI" and "Prezzi aggiornati ogni giorno", red price chip "Fino al -30% questa settimana" with a lightning icon, "Da 229 €" and "Consegna in 3/5 giorni" chips. On the right, 3 discounted products from the grid with red discount stickers and their prices. **No photo.** | Full kitchen photo with **no dark gradient over the whole image**. A white "magazine" card overlaps the photo on the left: orange rule + eyebrow, navy title, description, link "Come scegliere il forno giusto →" + "Guida dell'esperto · 4 min". A photo caption pill sits bottom right ("In foto: …"). | Solid dark green block, breadcrumb "Incasso › Cottura ›", title, yellow "431 prodotti" pill, "Misure di incasso verificate". On the right, a **"Scegli per"** panel with shortcut chips: **Larghezza** (30/60/70/80/90 cm) and **Alimentazione** (Induzione, Gas, Elettrico, Gas + induzione, Con cappa integrata), plus the link "Guida alle misure d'incasso →". |
| Promo tile in the grid | **"Offerta lampo" with a countdown.** Black block, red "OFFERTA LAMPO" pill, huge red "-30%" + "sul lavaggio", countdown boxes (giorni / ore / min / sec), a featured product (photo, sticker, price, strikethrough price) and the white button "Vedi le offerte lampo". | **Lifestyle photo** (chef with oven) with a navy gradient only at the bottom. Eyebrow "IDEE IN CUCINA", title "Il forno giusto per ogni ricetta", editorial copy, orange pill "Fino al -30% sui forni" + "Offerta del mese", button "Scopri i forni". | **Bundle configurator.** White block with a border: "PACCHETTO INCASSO" + "3 in 1" pill, title "Forno + piano + cappa, misure già verificate", **Forno + Piano + Cappa** thumbnails joined by "+", "fino al -25%" on the total ("Calcolato nel carrello"), button "Componi il tuo pacchetto" and "Consegna al piano +24 €". |
| Mobile | Same flyer: title + product with sticker, 3 chips. Promo: -30%, countdown, button. | Photo with the white card overlapping it (358 px wide, about 290 px tall). Promo: photo + text at the bottom. | Green block with "Scegli per" chips (60/70/80/90 cm; Induzione, Gas, Con cappa integrata). Promo: 3 thumbnails + "fino al -25%". |

## Node ids

Old frames are kept, **hidden**, next to the new ones, renamed `BACKUP 14/12 · <old name>`. To revert, show the backup
and delete the new frame.

### TamTam Price (`0:1`)

| Board | New banner | New promo tile |
|---|---|---|
| 02 PLP · Lavatrici `36:38` | `743:14301` | `743:14419` |
| 02b list `208:6453` | `743:14340` | none (the list view has no tile) |
| 02c Marca · Samsung `283:10983` | (own logo header, unchanged) | `743:14458` (featured Samsung product) |
| M02 `112:1186` | `743:14379` | `743:14496` |
| M02b `208:7776` | `743:14399` | none |
| M02c `284:11508` | (unchanged) | `743:14523` |

### MisterCucina (`1:2`)

| Board | New banner | New promo tile |
|---|---|---|
| 02 PLP · Cottura `41:1026` | `744:26916` (frame without auto-layout, 1650×320) | `744:26960` |
| 02b `219:15226` | `744:26929` | none |
| M02 `116:3062` | `744:26942` (photo + overlapping card) | `744:26972` |
| M02b `219:16903` | `744:26951` | none |

### Trovaincasso (`1:3`)

| Board | New banner | New promo tile |
|---|---|---|
| 02 PLP · Piani cottura `42:989` | `744:37648` | sidebar box `751:37579` (the grid tile `744:37786` was removed) |
| 02b `223:13580` | `744:37687` | none |
| M02 `119:2729` | `744:37726` | `744:37807` |
| M02b `223:15023` | `744:37756` | none |

## Notes

- Colours are bound to the `Brand · <brand>` variables (primary, accent, surface, text, border). The TamTam red and
  the MisterCucina orange come from the variable already used by the old tile. The Trovaincasso light green
  `#AED8C2` and the white transparencies are fixed values.
- The buttons are clones of the old `Bottone / Secondario` / `Bottone / Primario` instances, with the label changed.
- TamTam banner and tile: photos, prices and discounts come from the grid cards on the same board (Bosch, Beko, Candy;
  on 02c, Samsung WW90T534DAW).
- Trovaincasso bundle: the photos reuse the oven and hob from the M03 "Pacchetto incasso" block and the Elica Cruise
  hood from board 09. No fixed total price is shown; there is only "fino al -25%", calculated in the cart, so it never
  contradicts the real product prices.
- Copy follows the delivery rules: delivery is never free; floor delivery is "+24 €".
- Renders:
  - desktop `docs/screenshots/after/<brand>-02-plp.png`, `-02b-plp-lista.png`, `tamtam-price-02c-plp-marca.png`;
  - mobile `docs/screenshots/mobile/<brand>-m02-plp.png`, `-m02b-plp-lista.png`, `tamtam-price-m02c-plp-marca.png`;
  - mobile side-by-side comparison `docs/screenshots/mobile/confronto-banner-archivio-m02b.png`.

## Promo position and size in the grid (2026-12-14, second pass)

Even after the restyle, the client felt the archive promo was still too similar, because on all three sites it was
**2 columns wide at the start of row 2**. The format now changes from site to site:

| | Desktop 02 | Mobile M02 |
|---|---|---|
| **TamTam** | Stays **2 columns wide**, moved to the **right end of row 2**, after 2 cards. Same on 02c (Samsung). | Full width, **right after the first row** (2nd position), on M02 and M02c. |
| **MisterCucina** | **1 column only**, same size as a card (300×572), in the **2nd slot of row 1**: a vertical photo card "Idee in cucina". The grid is 11 cards + promo = 3 full rows. | One **2-column grid cell** (171×383), in the 2nd slot; the button becomes a "Scopri i forni →" link. To keep rows even, the Smeg Concerto card is hidden ("NASCOSTA 14/12 …"). |
| **Trovaincasso** | **Out of the grid.** The bundle is now a **box in the filter sidebar** (`Box laterale · Pacchetto incasso` `751:37579`, under "Prezzo"). The grid shows products only; the Samsung NZ84 card is hidden so the 8 cards fill 2 rows. | Out of the grid: a full-width block **below the products**, before "Carica altri" (`Pacchetto incasso (fuori griglia)` `751:37607`, containing `744:37807`). |

The 2-column Trovaincasso grid tile of the first pass (`744:37786`) was deleted. The original yellow tile remains as a
backup `42:1285`.

Renders:
- `docs/screenshots/after/confronto-griglia-promo-archivio.png` (desktop, side by side);
- `docs/screenshots/mobile/confronto-griglia-promo-m02.png` (mobile).

## Homepage: flash promo section (2026-12-14)

The "Promo lampo in corso!" strip (desktop 1650×149) and its mobile M01 version were also identical on all three
sites. Each site now has its own format:

- **Desktop:** split countdown + "SCOPRI LE OFFERTE".
- **Mobile:** white digit boxes + coupon code.

| | TamTam Price | MisterCucina | Trovaincasso |
|---|---|---|---|
| Format | **Offerta lampo with products.** Black strip: "OFFERTA LAMPO" pill, "Fino al -30% oggi", countdown boxes, then 3 discounted products from the home cards, each with a sticker, price, strikethrough price and a "Venduti NN%" bar. No coupon. | **Coupon ticket.** Navy band holding a white ticket with notches and a dashed perforation. Left: "ULTIMA OCCASIONE", "Fino al -30% sui più venduti per la tua cucina", expiry written as text (no digit boxes). Right: dashed code box **CUCINA30** + "Copia codice" button. | **Promo della settimana, by department.** Light green band: Forni da incasso (fino al -30%), Piani cottura (-25%), Lavastoviglie da incasso (-20%) as cards with photo and yellow tag. On the right, an end-date bar ("Termina domenica 20/12, ore 23:59", "mancano 6 giorni") and the code **INCASSO30** with "Copia". |
| Desktop | `748:14301` in `Main` `1:4349` (same x/y as the old strip) | `748:27025` in `Main` `1:1445` | `748:37734` in `Main` `1:2869` |
| Mobile M01 | `748:14359` (replaces "Offerte lampo") | `748:27047` (replaces "Ultima occasione") | `748:37773` (replaces "Promo lampo") |
| Backup (hidden) | `281:34490`, `110:1241` | `268:31237`, `115:2972` | `1:3098`, `118:2753` |

The desktop strips keep the old 1650×149 size, so the absolutely positioned homepage sections did not have to move. The
mobile sections are auto-layout and the M01 screens grew to fit. Backups are renamed `BACKUP 14/12 · …`.

Renders:
- `docs/screenshots/after/<brand>-01-home.png`;
- `docs/screenshots/mobile/<brand>-m01-home.png`;
- mobile comparison `docs/screenshots/mobile/confronto-promo-lampo-m01.png`.
