# 29 · Release candidate

| | |
|---|---|
| Nome | MisterCucina · Hyper 1.5.0 · RC del 2026-12-21 |
| Branch | `mc-release-candidate` (pushato, isolato: **non** avvia il deploy) |
| Commit del tema (ultimo che tocca `hyper/`) | `47daf8b` |
| Base in produzione | `68803f5` (ultimo `hyper/` consegnato al MAIN dal sync `335282c`), antenato della RC |
| ZIP installabile | `dist/mistercucina-hyper-1.5.0-rc-47daf8b.zip`. Non è nel repository (`dist/` è in `.gitignore`): si rigenera con `scripts/build-release-zip.sh` |
| SHA-256 | `fcfd07951eb55a43168defbe52e1219d9299c7d05c122bcf1fb63205b236aa5e` |
| Contenuto | 556 file nelle 7 cartelle del tema (assets, config, layout, locales, sections, snippets, templates). Nessun documento, test o script |
| Riproducibilità | due build consecutive danno lo stesso SHA-256; il contenuto estratto è identico a `hyper/` (`diff -r`) |
| Validazione | theme-check 0 errori; preflight 0 errori / 0 avvisi; Theme CI su GitHub verde (run `50864297391`) |
| Pubblicata? | **No.** Caricata solo sul tema di anteprima `201294348670` |

## 1. Changelog rispetto alla produzione (`68803f5` → `47daf8b`)

Il diff su `hyper/` tocca 67 file: 49 modificati, 3 aggiunti, 15 rimossi.

**Fase 01 (completamento tema, branch `mc-completamento-tema`)**
- Menu, footer, topbar e pillole non mostrano link a collezioni vuote o blog senza articoli (`mc-link-empty`).
  Il mega menu è generato con controllo dei prodotti.
- Carrello e drawer come Figma 08 / 04: servizi raggruppati sotto l'elettrodomestico, prezzi "x,xx €".
- Rimossi 15 template demo Hyper; pagina `/collections` reale.
- Rimosso il codice morto dell'era Horizon (JS da 1.516 a ~490 righe, CSS da ~10.000 a ~1.900 righe; confronto pixel
  identico).
- PDP mobile: tab in accordion. Ricerca come Figma 09. Prezzo delle card proporzionato alla card.
- Traduzioni: chiavi nuove in tutte le lingue del tema.

**Fase RC (questo branch)**
- `7af35a1` deploy:
  - sync a 3 vie con trailer `Source-Sha`;
  - validazione;
  - guardia sul branch;
  - CI di sola lettura;
  - rimosso un `preconnect` duplicato (unico errore di theme-check).
- `ca64651` servizi e Garanzia+:
  - chiave unica per aggiunta;
  - nessuna vendita del servizio da solo;
  - esclusi dalla ricerca;
  - messaggio d'errore accessibile;
  - pulizia degli orfani più sicura.
- `6c21b63` contenuti:
  - via promozioni non verificabili, recensioni demo e orari non confermati;
  - finestra di validità sul codice in "Offerte per te".
- `15bc353` correzioni dall'audit:
  - alt delle immagini;
  - un solo h1;
  - niente id SVG duplicati;
  - bersagli da 24 px;
  - `og:image` https;
  - `sameAs` pulito;
  - noindex su carrello e 404;
  - animazione dell'hero e observer della richiesta fattura più leggeri.
- `5abdc85` commenti obsoleti (Horizon) nelle intestazioni dello strato MC; nessun cambio di comportamento.
- `47daf8b` home, "Acquista per reparto" come Figma `1:1897`: card bianche con bordo #cccccc, nessun padding sotto, 60 px prima di "La cucina su misura".

## 2. Installazione e prova

**Prova senza rischi (consigliata).** Negozio online → Temi → Aggiungi tema → Carica file ZIP. Il tema caricato
**non viene pubblicato**. Si apre in anteprima e si verifica con la checklist di 28 §2.

**Pubblicazione** (solo con l'autorizzazione del cliente, vedi 28): **non** caricare lo ZIP sul tema MAIN. Seguire la
pipeline Git:
1. merge di `mc-release-candidate` in `template-shopify-mistercucina`;
2. il sync a 3 vie aggiorna `tema-mc-installabile`;
3. Shopify aggiorna il MAIN.

Così le modifiche dell'editor fatte nel frattempo vengono preservate, oppure il sync si ferma su un conflitto.

**Rigenerare e verificare lo ZIP**

```bash
scripts/build-release-zip.sh
```

```bash
sha256sum -c dist/mistercucina-hyper-1.5.0-rc-47daf8b.zip.sha256
```

## 3. Che cosa questa RC non risolve

Sono dati, testi o decisioni del cliente e una configurazione Shopify (19, 30):
- etichetta energetica / EPREL;
- testi legali;
- pagamento di prova;
- regole di spedizione e disponibilità;
- tracciamento;
- Feedaty;
- meta description.
