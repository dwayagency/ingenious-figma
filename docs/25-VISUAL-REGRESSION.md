# 25 · Regressione visiva

## 1. Metodo

- **Cattura:** script `vreg.js` (fase 01) e `vreg-lite` (questa fase, stesse regole con pause lunghe per il rate limit).
  - Screenshot a pagina intera a 1440 e 390 px sul tema di anteprima.
  - Animazioni e transizioni congelate, `prefers-reduced-motion`.
  - Nascosti: barra di anteprima, banner cookie, marquee e iframe.
- **Confronto:** `docs/completamento/test-scripts/vdiff.py`. Differenza pixel con soglia 24/255, percentuale di pixel
  diversi, fasce verticali in cui cadono, immagine con le differenze in rosso.

**Limite del metodo.** Con le animazioni congelate gli elementi `motion-element` di Hyper che compaiono allo scroll restano
invisibili. Nella home il confronto è quindi affidabile per header, hero, banda categorie, promo, griglia e footer, non per
le sezioni intermedie, che risultano bianche in entrambe le catture. Per quelle valgono lo sweep a 18 larghezze (04) e i
test E2E (24).

## 2. Confronti eseguiti

### Fase 01 (potatura del codice legacy)

10 pagine × 2 larghezze: **19 schermate identiche al pixel**. L'unica differenza era dovuta al catalogo (un prodotto in
meno). Dettaglio in 04.

### Questa fase: baseline `vreg-final` (17:01, prima delle correzioni dall'audit) → tema RC (21:50)

Copertura ridotta a home e /collections per il rate limit dello store: 4 pagine caricate a 90 s di distanza.

| Schermata | Pixel diversi | Spiegazione | Esito |
|---|---|---|---|
| Home 1440 | 0,88%, altezza 9.113 → 7.969 px | testi dell'hero cambiati (commit contenuti `6c21b63`); sezioni demo "Preferiti" e "Dicono di noi" nascoste (−1.144 px); barra di avanzamento della slide attiva piena con movimento ridotto (prima vuota) | atteso |
| Home 390 | 15,1%, 11.106 → 9.592 px | stesse cause. La percentuale è alta perché tutto ciò che sta sotto le sezioni rimosse risale | atteso |
| /collections 1440 | 0,40% | nessuna differenza visibile nell'intestazione "Tutte le categorie" (ora h1, stessa dimensione); differenze minime nelle immagini lazy della seconda riga | atteso |
| /collections 390 | 2,2%, 4.228 → 4.199 px | fascia in fondo (ricerche popolari / footer) | atteso |

**Header:** identico al pixel a 1440 e 390 px. Il logo passato da `h1` a `div` non ha alcun effetto visivo.

Immagini affiancate (prima a sinistra, dopo a destra) in `docs/rc/visual/`:
- `cmp-home-top.jpg`;
- `cmp-home-top-390.jpg`;
- `cmp-coll.jpg`;
- `cmp-home-overview.jpg`.

## 3. Difetti visivi trovati

| ID | Descrizione | Stato |
|---|---|---|
| BUG-061 (P3) | Hero mobile (390 px): con descrizioni lunghe il secondo pulsante si sovrappone al contatore "01 / 04". Succedeva nella baseline ("Vedi le offerte"); col testo attuale i due elementi si sfiorano senza sovrapporsi | APERTO: dare al contatore uno spazio riservato sotto i pulsanti su mobile |

## 4. Non eseguito

- Le altre 8 pagine del set `vreg.js` (collezioni, PDP, carrello, ricerca, marche, contatti, 404) non sono state rifatte
  per il rate limit. Le modifiche di questa fase che le toccano sono:
  - alt delle immagini, id SVG e altezza minima di pillole e "Vedi tutti": invisibili o di pochi pixel;
  - banda dell'hero: solo home.
- Firefox e WebKit: non disponibili nell'ambiente (BUG-043).

**Stato: IMPLEMENTATO DA VERIFICARE** per le pagine non ricatturate. **COMPLETATO E VERIFICATO** per header, hero, home e
/collections.
