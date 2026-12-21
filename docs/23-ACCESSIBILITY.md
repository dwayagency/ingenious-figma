# 23 · Accessibilità (WCAG 2.2 AA)

Verifica del 2026-12-21 sul tema di anteprima `201294348670`:
- axe-core 4.x (regole wcag2a/aa, wcag21a/aa, wcag22a/aa) a 1440×900 su home e 404;
- controlli a runtime;
- controllo statico dell'HTML di 10 pagine.

Evidenze in `docs/rc/audit/`: `axe-home-desktop.json` e `axe-404-desktop.json` (solo violazioni e conteggi), oltre al report.

Le verifiche precedenti di questa fase (sweep a 18 larghezze, navigazione da tastiera nel mega menu, focus nei drawer,
accordion PDP mobile) sono in 04 e in `docs/completamento/`.

## 1. Violazioni axe e correzioni

| Regola | Impatto | Dove | Correzione | Stato |
|---|---|---|---|---|
| `image-alt` | critico | card "Su misura" (2) e immagine del footer (su ogni pagina) | alt valorizzato (`mc-look-card`, `footer-image-text-left`) | IMPLEMENTATO DA VERIFICARE |
| `target-size` (2.5.8) | serio | "Vedi tutti" nelle collection tabs, pillole del confronto | altezza minima 32 px | IMPLEMENTATO DA VERIFICARE |
| `label-content-name-mismatch` | serio | pulsante account Shopify (`aria-label="Account"`) | componente della piattaforma, non modificabile dal tema | APERTO (BUG-057) |
| `button-name`, `frame-title` | critico / serio | `#PBarNextFrame` | è la barra di anteprima Shopify, assente in produzione | NON APPLICABILE |

## 2. Altri controlli

| Controllo | Esito | Stato |
|---|---|---|
| `lang="it"` | su tutte le pagine | COMPLETATO E VERIFICATO |
| Un solo h1 | la home ne aveva 2 (logo + hero): ora il logo è un `div`. `/collections` ne aveva 0: ora c'è "Tutte le categorie" | IMPLEMENTATO DA VERIFICARE |
| id duplicati | `clipPath` dei loghi brand ripetuti: rimossi. Restano gli id dei template quick-add di Hyper | parziale (BUG-058) |
| Skip link | `a.skip-to-content-link` → `#MainContent` presente su tutte le pagine; `main` ha `tabindex="-1"` | presenza verificata; comportamento da tastiera non rimisurato (rate limit) |
| Immagini del mega menu con `alt=""` | decorative dentro un link che ha già il testo: corretto | COMPLETATO E VERIFICATO |
| Contrasto | 211 nodi (home) e 34 (404) che axe non riesce a decidere: testo su immagini o gradienti | da verificare a mano |
| Movimento | la barra dell'hero ora si ferma con `prefers-reduced-motion`. Carosello e marquee di Hyper hanno la loro gestione | da verificare a mano |
| Mobile 390 px (axe, target size) | **non misurato** per il rate limit | da fare |

## 3. Stato

**IMPLEMENTATO DA VERIFICARE.**
- Le violazioni critiche del codice MC sono corrette.
- Il pulsante account dipende dalla piattaforma.
- Restano da fare a mano: contrasto su immagini, mobile e tastiera.

La conformità WCAG 2.2 AA non può essere dichiarata senza un test manuale con screen reader (VoiceOver iOS, NVDA).
