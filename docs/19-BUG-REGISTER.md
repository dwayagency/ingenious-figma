# 19 · Registro dei difetti

Aggiornato al 2026-12-21, branch `mc-release-candidate`.

**Priorità**
- **P0** blocca la pubblicazione commerciale (obbligo di legge, perdita di dati, rottura del deploy).
- **P1** grave: impatto su vendite, SEO o accessibilità, oppure rischio operativo alto.
- **P2** medio.
- **P3** basso o di manutenzione.

**Stati** (come nel resto della documentazione)
- COMPLETATO E VERIFICATO
- IMPLEMENTATO DA VERIFICARE: corretto nel codice, non verificato dal vivo
- BLOCCATO DA ACCESSI / DATI CLIENTE / CONFIGURAZIONE SHOPIFY / INTEGRAZIONE ESTERNA
- APERTO: non corretto, con il motivo indicato

**Fonti**
- inventario e qualità del catalogo: 07 e 08;
- simulazione deploy: `docs/rc/deploy-simulation/REPORT.md`;
- audit di performance, accessibilità e SEO: 21, 22, 23;
- servizi e Garanzia+: 10;
- code review: 20.

## P0

| ID | Area | Difetto | Evidenza | Correzione / azione | Stato |
|---|---|---|---|---|---|
| BUG-001 | Conformità UE | Nessun prodotto ha l'etichetta energetica, la scheda EPREL o il manuale. Il metafield esiste solo come proposta (dry-run). | 08 §2; 09 riga 22; `docs/rc/data/catalogo-riepilogo.json` | Il tema mostra i link appena i metafield sono valorizzati. Prima va eseguito `metafield-definitions.py --apply`, poi caricati i dati prodotto per prodotto. | BLOCCATO DA DATI CLIENTE |
| BUG-002 | Deploy | Una modifica fatta nell'editor del tema sopravviveva a un solo sync, al secondo veniva sovrascritta. È successo in produzione: il commit dell'editor `6506fd9` (index.json) è stato annullato dal sync `43c03d9`. | deploy-simulation, scenari 7b e 8b | Sync a 3 vie con trailer `Source-Sha`; i conflitti e il drift del codice fermano il sync con exit 3 (`scripts/sync-hyper-installable.sh`, `scripts/theme_sync_merge.py`). Simulato in locale. | IMPLEMENTATO DA VERIFICARE (manca il primo run reale su GitHub) |
| BUG-003 | Legale | In Admin esiste solo l'Informativa privacy. Mancano Termini di vendita, Diritto di recesso / rimborsi, Spedizioni, Cookie policy e i dati societari obbligatori (ragione sociale, P.IVA, sede). | 07 §Policy; 16 | I testi legali devono essere approvati dal cliente o dal suo legale. Il tema non pubblica testi non approvati. | BLOCCATO DA DATI CLIENTE |
| BUG-004 | Checkout | Il pagamento di prova e la conferma d'ordine non sono stati eseguiti: nessun gateway di test autorizzato. | 13 §3 | Ordine di prova con Bogus Gateway o Shopify Payments in modalità test, previa autorizzazione. | BLOCCATO DA CONFIGURAZIONE SHOPIFY |

## P1

| ID | Area | Difetto | Correzione / azione | Stato |
|---|---|---|---|---|
| BUG-010 | Deploy | `locales/*.json` sovrascritti dal sync | locales inclusi nel merge a 3 vie | IMPLEMENTATO DA VERIFICARE |
| BUG-011 | Deploy | JSON sovrascritti come file interi (in caso di conflitto vinceva `hyper/`) | merge per chiave; il conflitto ferma il sync | IMPLEMENTATO DA VERIFICARE |
| BUG-012 | Deploy | Nessuna validazione prima della pubblicazione sul tema MAIN | preflight + theme-check (`theme-ci.yml`, step di validazione nel workflow di sync) | IMPLEMENTATO DA VERIFICARE |
| BUG-013 | Deploy | `workflow_dispatch` poteva pubblicare da qualunque branch | `if: github.ref == 'refs/heads/template-shopify-mistercucina'` + environment `shopify-live` | IMPLEMENTATO DA VERIFICARE (l'environment va creato su GitHub, vedi 26) |
| BUG-014 | Deploy | Un rollback fatto resettando `tema-mc-installabile` veniva annullato dal sync successivo | procedura di rollback via revert sul branch sorgente (27) | IMPLEMENTATO DA VERIFICARE |
| BUG-015 | Performance | Home mobile (Lighthouse lab, 3 run): punteggio 34, LCP 13,3 s, TBT 22,9 s, ~110 s di stile e layout | barra di avanzamento dell'hero animata con `transform` invece di `width`; observer della richiesta fattura raggruppato (21). Da rimisurare | IMPLEMENTATO DA VERIFICARE |
| BUG-016 | Performance | HTML della home 1,33 MB non compresso, 7.215 elementi: il mega menu "Tutte le categorie" duplica l'albero di ogni voce | Il generatore del mega menu va semplificato (un solo albero, pannelli caricati al bisogno). Non fatto in questa fase per non cambiare il comportamento verificato | APERTO |
| BUG-017 | Accessibilità | Immagini senza alt: card "Su misura" (`mc-look-card`, il filtro dentro gli argomenti di `image_tag` veniva scartato) e immagine del footer | alt assegnato a una variabile; fallback sul titolo del blocco o sul nome del negozio | IMPLEMENTATO DA VERIFICARE |
| BUG-018 | SEO | Meta description assente su home, collezioni, carrello, contatti e marche; `og:description` = "mistercucina" | Descrizione del negozio e descrizioni SEO in Admin (testi del cliente) | BLOCCATO DA DATI CLIENTE |
| BUG-019 | Catalogo | 794 prodotti attivi non pubblicati sul canale Online Store | Decisione del cliente: pubblicarli o archiviarli | BLOCCATO DA DATI CLIENTE |
| BUG-020 | Catalogo | Tutti i prodotti fisici hanno la policy "continua a vendere"; 3.117 hanno quantità ≤ 0 | Regola di disponibilità da confermare: gestita dal middleware o dalla policy di inventario | BLOCCATO DA DATI CLIENTE |
| BUG-021 | Spedizioni | Spedizione gratuita sopra i 55 € anche per prodotti fino a 204 kg (2.202 prodotti oltre i 30 kg) | Tariffe a peso o profili dedicati: decisione commerciale | BLOCCATO DA DATI CLIENTE |
| BUG-022 | Contenuti | Le promozioni demo promettevano offerte non verificabili ("da 299 €", -30%, macchine da caffè da incasso inesistenti) e mostravano recensioni demo | Testi neutri; recensioni demo nascoste (`6c21b63`) | COMPLETATO E VERIFICATO (A5) |
| BUG-023 | Servizi | I servizi (consegna, installazione, ritiro, Garanzia+) comparivano nella ricerca e si potevano comprare da soli | Esclusi dalla ricerca; la pagina prodotto del servizio non ha il pulsante di acquisto (`ca64651`) | COMPLETATO E VERIFICATO (E2E E1, E3, servizi 18) |
| BUG-024 | Tracciamento | Nessun GA4, GTM o Meta Pixel; nessun web pixel; elenco app non leggibile | Proprietà, ID e consenso dal cliente (15). Nessun ID inventato | BLOCCATO DA ACCESSI |

## P2

| ID | Area | Difetto | Correzione / azione | Stato |
|---|---|---|---|---|
| BUG-030 | Servizi | Cambiare la quantità dell'elettrodomestico non aggiorna le righe dei servizi collegati | Regola da decidere (per pezzo o per ordine, 10 §5). Sincronizzazione in JS o Cart Transform | BLOCCATO DA DATI CLIENTE |
| BUG-031 | Promozioni | CUCINA30 (30% su tutti gli articoli) sconta anche servizi e Garanzia+ | Escludere i prodotti `mc-addon` dallo sconto in Admin, se il cliente lo vuole | BLOCCATO DA CONFIGURAZIONE SHOPIFY |
| BUG-032 | Promozioni | Il codice nella linguetta "Offerte per te" poteva restare visibile dopo la scadenza dello sconto | finestra `mc_starts_at` / `mc_expires_at` sul blocco (`6c21b63`) | COMPLETATO E VERIFICATO nella finestra (E2E A6); comportamento dopo la scadenza IMPLEMENTATO DA VERIFICARE |
| BUG-033 | Accessibilità | Due h1 sulla home (logo + hero) | il logo non è più un h1 | IMPLEMENTATO DA VERIFICARE |
| BUG-034 | Accessibilità | id duplicati: `clipPath` dei loghi brand ripetuti per ogni card | `clipPath` rimossi (il rettangolo coincideva con il viewBox) | IMPLEMENTATO DA VERIFICARE |
| BUG-035 | Accessibilità | Bersagli sotto i 24 px: "Vedi tutti" (collection tabs), pillole del confronto | `min-height: 32px` | IMPLEMENTATO DA VERIFICARE |
| BUG-036 | SEO | `og:image` scritto con `http:` sulla pagina prodotto | `https:` | IMPLEMENTATO DA VERIFICARE |
| BUG-037 | SEO | `og:image` assente fuori dalla pagina prodotto | Immagine di condivisione in Admin → Preferenze (Shopify la usa come `page_image` di riserva) | BLOCCATO DA CONFIGURAZIONE SHOPIFY |
| BUG-038 | SEO | `/collections` senza h1 | intestazione "Tutte le categorie" come h1 | IMPLEMENTATO DA VERIFICARE |
| BUG-039 | SEO | Pagina Contatti con titolo inglese "Contact" | rinominare la pagina in Admin | BLOCCATO DA CONFIGURAZIONE SHOPIFY |
| BUG-040 | Integrazioni | Il widget Feedaty della topbar ha HTML vuoto | snippet e merchant ID da Feedaty (12) | BLOCCATO DA INTEGRAZIONE ESTERNA |
| BUG-041 | Catalogo | 70 prodotti senza immagini, 31 fisici senza peso, 51 collezioni vuote | dati del cliente; menu e link verso collezioni vuote già nascosti (`mc-link-empty`) | BLOCCATO DA DATI CLIENTE |
| BUG-042 | Performance | 8 fogli di stile bloccanti, `invoice-request.css` caricato su tutte le pagine | caricare i CSS MC per template | APERTO |
| BUG-043 | Cross-browser | Firefox e WebKit non testati: nell'ambiente c'è solo Chromium e l'installazione di altri browser non è permessa | test manuale su Safari iOS e Firefox prima del go-live (28) | BLOCCATO DA ACCESSI |
| BUG-044 | Spedizioni | Zone UE e Internazionale attive, ma mercato e testi riguardano solo l'Italia | disattivare le zone non servite | BLOCCATO DA DATI CLIENTE |

## P3

| ID | Area | Difetto | Stato |
|---|---|---|---|
| BUG-050 | SEO | Nessun BreadcrumbList; il JSON-LD Product non ha `shippingDetails`, `hasMerchantReturnPolicy`, `priceValidUntil` | APERTO: richiede dati di reso e spedizione approvati |
| BUG-051 | SEO | Organization `sameAs` con 7 stringhe vuote | IMPLEMENTATO DA VERIFICARE (vengono emessi solo i link valorizzati) |
| BUG-052 | SEO | Carrello e 404 indicizzabili | IMPLEMENTATO DA VERIFICARE (`noindex, follow`) |
| BUG-053 | SEO | 431 gruppi di descrizioni duplicate, 12 prodotti senza categoria, titoli prodotto che ripetono il brand | BLOCCATO DA DATI CLIENTE |
| BUG-054 | Codice | `mc-hyper.css` contiene 152 `!important`, necessari per vincere sugli stili Hyper | APERTO (manutenzione) |
| BUG-055 | Codice | Theme-check: `LiquidComplexity` su `mc-mega-menu` (300), `main-cart`, `product-information-blocks`; `ExcessiveSettingsCount` su una sezione Hyper | APERTO (avvisi, nessun errore) |
| BUG-056 | Codice | `console.log` nei file JS originali di Hyper (`theme.js`, `cart.js` ecc.) | APERTO: codice del fornitore, non modificato per non complicare gli aggiornamenti |
| BUG-057 | Accessibilità | Il pulsante account Shopify (`aria-label="Account"`) fallisce `label-content-name-mismatch` | APERTO: componente della piattaforma |
| BUG-058 | Accessibilità | id duplicati nei template quick-add di Hyper | APERTO (codice Hyper) |
| BUG-059 | Contenuti | Blog `news` senza articoli | link nascosti finché il blog è vuoto: COMPLETATO E VERIFICATO (sweep, fase 01) |
| BUG-060 | Catalogo | 45 bozze con prezzo 0 | BLOCCATO DA DATI CLIENTE (non visibili al pubblico) |
| BUG-061 | Visivo | Hero mobile: con descrizioni lunghe il secondo pulsante si sovrappone al contatore delle slide (visto nella baseline, 25) | APERTO |
