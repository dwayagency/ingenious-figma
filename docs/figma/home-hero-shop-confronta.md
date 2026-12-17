# Homepages: hero, shop the look and compare swapped between sites (2026-12-15)

Client request (homepages only, desktop + mobile M01):

- MisterCucina gets a **single slider/banner** hero instead of the block grid.
- The **block-grid hero** moves to Trovaincasso, replacing its slider.
- **Shop the look** (hotspots on a lifestyle photo) moves from MisterCucina to **TamTam Price**, which is the more premium site.
- TamTam's **"Confronta"** section moves to MisterCucina, in place of the shop the look, and is removed from TamTam.

The old frames are hidden and renamed `BACKUP 15/12 · …`. To revert, show the backup and delete or hide the new frame.
On the desktop homes, every frame is absolutely positioned.

## MisterCucina (`1:2`)

| | New | Hidden backup |
|---|---|---|
| Hero desktop | `758:26846` "Hero · Slider unico (15/12)", slide `758:26847` | `1:1446` (big banner + 3 tiles) |
| Hero mobile M01 | `758:26893` | `115:2916` |
| Confronta desktop | `762:26842` "Confronta · Forni (15/12)" | `1:2253` "La cucina completa" (lookbook with hotspots) |
| Confronta mobile M01 | `762:26971` | `115:3256` "Set incasso completo" |
| — | removed | `1:2422` "Componi la tua cucina / Set incasso completo" |

**Hero slider.** It has one visible slide and keeps the hero photo (`34a6b174…`) under a navy gradient. The slide holds:
- the "Collezione cucina 2026" copy and the "Scopri la collezione" CTA, linked to `41:1026` like the old banner;
- the counter "01 / 04" with arrows;
- an **"Argomenti" bar** with 4 progress segments: Collezione 2026, Novità · piani a induzione, Fino al -30% sui forni,
  Macchine caffè da incasso.

These four topics are the ones the old tiles covered. On mobile, the slide is 390×560 with segment indicators, plus a
row of topic chips below it.

**Confronta forni.** Intro on the left: eyebrow, "Quale forno fa per te?", category chips, "Confronta altri forni",
and a help box. Comparison table on the right, with 3 ovens shown with their real card prices:
- Electrolux FR53X Rustico, 311,50 € (was 349,00 €), badge "Miglior prezzo";
- Electrolux FR53R Rustico, 321,52 €, badge "Più venduto";
- Foster 7126047, 1.365,18 €, badge "Premium".

The table has these rows: tipo, capacità, funzioni, pulizia, classe energetica (green EU badge), finitura, larghezza.
**The technical values are indicative.** Check them against the real product sheets before going live. On mobile, the
3 products sit side by side and each spec has its label row above the values.

**Implementation (decided 2026-12-15): custom theme section.** The client keeps this design. The native Hyper
"Comparison table" section has a single table, rows typed by hand (max 10), and no live prices or add-to-cart. So the
section will be built in code, starting from the theme's section:
- one block group per category (Forni / Piani cottura / Cappe / Lavastoviglie), with tabs that switch the table (JS);
- `product` settings per column: price, compare-at price, badge and "Aggiungi al carrello" come live from the product;
- spec rows read from product metafields, including the energy class badge;
- "Confronta altri forni" links to the collection page, where the native Hyper "Product compare" is switched on.

**Page shift (desktop).** Hiding `1:2422` moved the sections below it up by 859 px: `1:2478`, `1:2486`, `1:2514`,
`1:2530`, the footers `41:1024` / `41:1025`. `Main` (`1:1445`), `Container` (`1:1444`) and `MIstercucina HOME`
(`1:1443`) are 859 px shorter (frame then 10794 px tall). To revert:
1. show `1:2422`;
2. move those nodes down by 859;
3. make the three frames 859 px taller.

**"Di tendenza" section, cooking only (2026-12-17, desktop).** The client found it confusing that the left banner stays
on "Forni multifunzione" while the right column switched to "Il meglio del freddo". The section (`1:2126`) now shows
only "Il meglio della cottura", with 6 cooking products in 2 rows:
- row 1, unchanged: Electrolux FR53R, Bosch CEG732XB1, Bosch CTL7181B0;
- row 2, new grid `771:26841` inside slider `1:2140`, with copies of the "I protagonisti della cucina" cards:
  Franke FSM 654 (`771:27002`), Elica Cruise IX 90 (`771:27048`), Neff T27CIQ8S0 (`771:27096`). Their availability
  text was shortened to "Disponibile · 3/5 gg" to fit the 247 px card.

The freddo slider `1:2193` is hidden and renamed "BACKUP 17/12 · Il meglio del freddo". The section is 91 px shorter
(1414 px), so everything below it moved up 91 px (`1:2252`, `1:2253`, `762:26842`, `1:2374`, `1:2422`, `1:2478`,
`1:2486`, `1:2514`, `1:2530`, footers `41:1024` / `41:1025`). `Main` is now 9898 px tall and the home frame 10703 px.
The "Scopri la collezione" button in the banner (`1:2136`) was widened, because its label was cut off.
Mobile M01 was not changed: it already showed only "Il meglio della cottura" (`115:3179`).

## Trovaincasso (`1:3`)

| | New | Hidden backup |
|---|---|---|
| Hero desktop | `761:24909` "Hero · Griglia a blocchi (15/12)" (1650×690, same place as the slider) | `1:2939` slider "La cappa ora è nel piano." |
| Hero mobile M01 | `761:24948` | `118:2661` |

The block grid (bento) has 4 blocks with 16 px gaps and 16 px corners.

| Block | Content |
|---|---|
| Big block, left (1010×690) | "La cappa ora è nel piano." (piani aspiranti, photo `796f437c…`), yellow CTA linked to `42:989` |
| Top right (624×337) | "Forni da incasso fino al -40%", photo `9963bffd…` (the earlier photo `1764e59f…` has text burned into the image, so it is not used) |
| Bottom right 1 (304×337) | Solid green "Kit incasso 3 in 1 · Forno + Piano + Cappa · fino al -25%" |
| Bottom right 2 (304×337) | "Novità · Lavastoviglie da incasso" (photo `aa276c43…`) |

On mobile, the big block is 358×320, with a row of 2 blocks below it ("Forni fino al -40%" and "Kit 3 in 1 -25%").

## TamTam Price (`0:1`)

| | New | Hidden backup |
|---|---|---|
| Shop the look desktop | `760:14300` "Shop the look · Cucina total black (15/12)" (1920×746, in place of Confronta) | `1:5134` "Confronta – Trova la lavatrice perfetta" |
| Shop the look mobile M01 | `760:14374`, after "Kit cucina" `110:1421` | — (M01 had no Confronta) |

**New AI photo.** Higgsfield `gpt_image_2_6`, 2k, from the product photos of the Smeg Concerto CX91GMBL and the Elica
Cruise IX 90. The scene is a dark premium kitchen with the Smeg range cooker, the Elica hood and a stainless steel combi
fridge. Figma `imageHash` `dc6cc1041465eaf81a6d4129c20dbea3fc58d344`.

**Layout.**
- Header: eyebrow "SHOP THE LOOK", "Acquista il look, pezzo per pezzo", and room tabs (Cucina total black · Lavanderia
  · Cucina luminosa).
- Photo 1100×520 with 3 **numbered black hotspots**: 1 hood, 2 cooker, 3 fridge. The fridge hotspot has an open tooltip.
  This format is deliberately different from the red dots MisterCucina used and the green rings on Trovaincasso.
- Product panel with the 3 numbered products:
  - Elica Cruise IX 90 cm, 288,25 € (was 310,00 €);
  - Smeg Concerto CX91GMBL, 778,36 €;
  - Bosch Serie 4 KBN96VFE0, 1.189,17 €.
- The panel ends with "Totale look 2.255,78 €", the red "Aggiungi tutto al carrello" button, and the delivery note
  (al piano +24 €, ritiro usato su richiesta).

The prototype board **05 Confronta** on the TamTam page has not been changed. The client only asked for the homepage.

## Open point

Trovaincasso still has its own shop the look, **"Lasciati ispirare: cucine complete"** (`1:3384`, mobile `118:2848`). It
is a carousel with green hotspots, and the client did not mention it. If the feature should be exclusive to TamTam, it
needs to be replaced as well.

Renders:
- `docs/screenshots/after/<brand>-01-home.png`
- `docs/screenshots/mobile/<brand>-m01-home.png`
