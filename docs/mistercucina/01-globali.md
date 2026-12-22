# MisterCucina · Fase 1/5 · Header, footer e componenti globali

| | |
|---|---|
| Data | 2026-12-22 |
| Branch | `mc-fase1-globali` (da `mc-release-candidate`); **solo locale**, nessun push, merge o deploy |
| Commit | vedi `git log mc-release-candidate..mc-fase1-globali` |
| Tema di prova | "MC · Anteprima sviluppo (Claude)" `201294348670`, non pubblicato (verificato via Admin API prima di ogni caricamento) |
| Tema MAIN | `200419869054`: **non toccato** |
| Store | `mistercucina-azh6x0ib.myshopify.com`, fuso Europe/Rome, email negozio `clienti@mistercucina.it` (Admin API, sola lettura) |
| Riferimento visivo | Figma `jvPNNsPKD8nbvPFUqfd2WH`, pagina MISTERCUCINA `1:2`, home `1:1443`, mobile M01 `115:2836` (header mobile `115:2843`) |

## 0. Verifiche preliminari

- **Decisioni D01–D53:** nel repository non esiste un registro con questi codici e non esiste `docs/mistercucina/`
  (cercato in tutti i branch). Sono state applicate le decisioni esplicite del prompt di fase (D01–D05, D07–D09).
  Nessuna altra decisione è stata ipotizzata.
- **Catena di deploy** `template-shopify-mistercucina` → `sync-hyper-installable` → `tema-mc-installabile`:
  - ultimo sync `335282c`, `hyper/` consegnato `68803f5`;
  - nessun commit del Theme Editor dopo l'ultimo sync;
  - `scripts/check-editor-drift.sh` sul commit di questa fase: exit 0 (merge a 3 vie pulito).
- **JSON del Theme Editor:**
  - `header-group`, `footer-group`, `overlay-group` e `settings_data` del tema di anteprima erano identici al repository prima delle modifiche: nessuna modifica dell'editor da preservare;
  - gli id dei blocchi esistenti sono stati mantenuti.
- **Dati condivisi dello store** (menu, pagine, sconti, impostazioni): **non modificati**. Per il menu condiviso c'è
  uno script con dry run (D02).
- **File di test temporanei** (`templates/index.mc-test.json`, `sections/mc-zz-schedule-test.liquid`):
  - caricati solo sul tema di anteprima;
  - eliminati a fine test (`themeFilesDelete`);
  - non sono nel repository.

## 1. Stato iniziale e finale (390 / 1920 px)

Schermate a pagina intera di home, collezione (`b2c-forni`), prodotto e carrello, catturate prima e dopo le modifiche
sul tema di anteprima. Sono in `docs/mistercucina/screenshots/01-globali/`:

| File | Contenuto |
|---|---|
| `<pagina>-<larghezza>-prima.jpg` / `-dopo.jpg` | pagina intera ridotta |
| `<pagina>-<larghezza>-header.jpg` | header prima (sinistra) e dopo (destra) |
| `<pagina>-<larghezza>-footer.jpg` | footer prima e dopo |

Le aree bianche di alcune sezioni sono immagini in lazy-load non ancora caricate durante la cattura, non differenze del tema.

**Stato iniziale rilevato**

| Elemento | Stato |
|---|---|
| Ricerca desktop | 700 px, testo "Cerca forni, frigoriferi, cappe…", selettore categoria: già conforme |
| Header mobile | logo **non centrato** (centro a 167 px su 390; nel Figma è centrato) |
| Topbar (menu `mc-topbar`) | Assistenza → `/pages/contact` · I nostri brand → `/pages/marche` · Contattaci → `/pages/contact` |
| Social | Facebook e Instagram configurati; link vuoti già nascosti; nessun controllo che l'URL sia valido; il footer desktop avrebbe mostrato anche YouTube, Snapchat, Tumblr e Vimeo se configurati |
| Feedaty | blocco "MC · Widget HTML" con HTML vuoto; nessun controllo su widget lento o in errore; un blocco `@app` e il widget HTML potevano comparire nella stessa posizione |
| Barra promo | 3 messaggi reali + 3 blocchi separatore "✦"; nessuna programmazione; nessun pulsante pausa. I testi demo (Bosch -50%, Black Week, estensione gratuita) erano già stati rimossi nella RC: restano solo sul MAIN, finché la RC non viene pubblicata |
| Offerte per te | 3 offerte: CUCINA30 (con date) + Garanzia+ + servizi; conteggio = numero di blocchi, anche non visibili |
| Footer contatti | colonne dinamiche già presenti (si nascondono senza dato); griglia fissa a 4 colonne con vuoti; indirizzo senza Maps; nessun WhatsApp; nello schema l'orario "Lun–Ven 9:00–18:00" come valore predefinito non verificato |
| Pagina Contatti | **`info@mistercucina.com`** e orari "Lun–Ven 9:00–18:00" non verificati |
| Home | banner coupon CUCINA30 |

## 2. Decisioni

**Legenda dello stato**
- **Implementato e testato:** verificato dal vivo sul tema di anteprima.
- **Solo test locale:** verificato solo in locale.
- **Già presente:** nessuna modifica necessaria.
- **Bloccato.**
- **Non verificato.**

### D01 · Ricerca predittiva e header mobile

| | |
|---|---|
| Stato | Desktop: **già presente**, verificato. Mobile: logo **implementato e testato** |
| File | `hyper/assets/mc-hyper.css` (regola "D01 · mobile header") |
| Prove | Desktop 1920: campo 700 px, testo esatto, selettore categoria presente; risultati predittivi per "forno" (30 link); freccia giù porta il focus nei risultati; Esc chiude; "zzqxwvt" → "Nessun risultato trovato per «zzqxwvt»…"; passaggio da 1920 a 390 senza scroll orizzontale. Mobile: centro del logo a 195/390, 384/768, 512/1023; menu e lente a sinistra; pillola senza selettore |
| Configurazione | nessuna |
| Ripristino | eliminare la regola "D01 · mobile header" in `mc-hyper.css` |
| Aperto | nel Figma la lente del campo mobile è a sinistra, nel tema a destra (icona nativa Hyper): differenza minima, non modificata |

### D02 · Menu topbar

| | |
|---|---|
| Stato | Tema: **implementato e testato**. Menu condiviso: **non modificato**, diff pronto |
| File | `hyper/snippets/mc-link-empty.liquid` (nasconde anche i link a pagine `/pages/…` inesistenti o nascoste); `hyper/assets/mc-hyper.css` ("I nostri brand" arancio nel footer); `docs/mistercucina/menus/mc-topbar.py` |
| Prove | Rendering server: `/pages/spedizioni` → nascosto; `/pages/contact`, `/pages/marche`, collezione piena → mostrati; blog vuoto → nascosto. Footer: "I nostri brand" `rgb(202, 68, 46)` |
| Destinazioni reali | Assistenza → `/pages/contact` (stessa pagina di Contattaci: non esiste una pagina "assistenza"); Spedizioni → `/pages/spedizioni`, **non ancora pubblicata** (fase 2); Contattaci → `/pages/contact` |
| Configurazione | `python3 docs/mistercucina/menus/mc-topbar.py` (dry run) mostra il diff: tolto "I nostri brand", aggiunto "Spedizioni", ordine Assistenza · Spedizioni · Contattaci. `--apply` scrive il menu con conferma e backup; `--restore <backup>` lo ripristina |
| Dipendenze | **Applicare il menu solo dopo che questo tema è sul MAIN.** Il menu è condiviso e il MAIN attuale non nasconde i link a pagine inesistenti: mostrerebbe "Spedizioni" verso una 404 |
| Azioni residue | eseguire lo script dopo il go-live del tema; pubblicare la pagina `spedizioni` (fase 2): la voce compare da sola |
| Ripristino | `git revert` del commit; menu: `--restore` |

**Aggiornamento 22/12/2026, dopo il go-live del tema (su richiesta):**
- pagina `spedizioni` creata e pubblicata («Spedizioni e consegne», template `page.spedizioni`);
- menu `mc-topbar` applicato con `mc-topbar.py --apply`: Assistenza · Spedizioni · Contattaci;
- verificato dal vivo;
- backup del menu: `menus/mc-topbar-backup-2026-12-22.json`;
- ripristino: `--restore` con quel file.

### D03 · Social

| | |
|---|---|
| Stato | **Implementato e testato** |
| File | `hyper/snippets/social-icons.liquid` (un profilo compare solo se l'URL inizia con `http://` o `https://`); `hyper/sections/footer.liquid` (desktop: solo Facebook, X, Instagram, TikTok, Pinterest; mobile: stesso controllo) |
| Prove | Header: Facebook e Instagram con URL https; footer: solo URL validi, nessun `href` vuoto. Ordine nel codice: Facebook, X, Instagram, TikTok (+ Pinterest nel footer) |
| Configurazione | Impostazioni tema › Social media: URL di X, TikTok e Pinterest **da fornire** (oggi vuoti, quindi nascosti). Topbar: le reti oltre a F/X/IG/TT sono disattivate nel blocco |
| Ripristino | `git revert` |

### D04 · Slot Feedaty

| | |
|---|---|
| Stato | **Implementato e testato** (con widget simulati); integrazione reale **bloccata** (manca il codice Feedaty) |
| File | `hyper/sections/topbar.liquid`, `hyper/assets/mistercucina.js` (slot `[data-mc-widget]`), `hyper/assets/mc-hyper.css` |
| Comportamento | Un solo punto di montaggio per posizione: con un blocco `@app` (es. l'app Feedaty) a sinistra, il widget HTML non compare; nell'editor c'è un avviso. Lo slot resta fuori dal layout finché il widget non disegna qualcosa (immagine, iframe, svg o testo); dopo 8 s senza contenuto viene rimosso. Su mobile la riga compare solo con il widget pronto |
| Prove | Widget vuoto: nessuno slot e nessun segnaposto. Widget simulato che compare dopo 2 s: diventa visibile. Script inesistente: rimosso dopo 8 s. Altezza della topbar invariata (44 px) |
| Integrazione fase 2 | Incollare lo snippet Feedaty nel blocco "MC · Widget HTML", oppure installare l'app Feedaty (blocco `@app`). In entrambi i casi passa dallo slot `[data-mc-widget]`, riutilizzabile in altre posizioni con lo stesso attributo. Nessun punteggio statico: lo slot non mostra nulla di suo |
| Dipendenze | codice widget e merchant ID Feedaty (12-FEEDATY-INTEGRATION) |
| Ripristino | `git revert` |

### D05 · Barra promo programmabile

| | |
|---|---|
| Stato | **Implementato e testato** |
| File | `hyper/snippets/mc-schedule.liquid` (nuovo), `hyper/sections/scrolling-promotion.liquid`, `hyper/assets/mistercucina.js`, `hyper/assets/mc-hyper.css`, `hyper/locales/*.json` (`sections.mc_promo`), `hyper/sections/header-group.json` |
| Funzioni | Per ogni blocco (testo o immagine): "Attivo", "Visibile dal", "Visibile fino al"; il link facoltativo esisteva già. Ordine dei blocchi nativo. Separatore come impostazione della sezione ("✦"), mostrato solo tra messaggi visibili. Pulsante pausa/riprendi (WCAG 2.2.2), raggiungibile da tastiera, nascosto con "riduci movimento" (in quel caso Hyper non anima la barra) |
| Date | `AAAA-MM-GG` o `AAAA-MM-GG HH:MM` in ora del negozio; accettato anche il formato ISO con offset della versione precedente. Ora legale UE calcolata per la data indicata. Inizio incluso, fine esclusa. Data impossibile o fine ≤ inizio → il blocco non viene mostrato e l'editor lo segnala in rosso. Se il fuso del negozio smette di seguire l'ora di Roma, l'editor avvisa |
| A pagina aperta | Al confine successivo il JS mostra o nasconde i messaggi; ricontrolla quando la scheda torna visibile |
| Barra vuota | Nessun messaggio attivo né programmato → la sezione non viene renderizzata. Solo programmati → renderizzata nascosta, compare all'inizio |
| Migrazione | Tolti i 3 blocchi separatore, sostituiti da `mc_separator: "✦"`. Gli id dei 3 messaggi restano invariati |
| Prove | **Snippet, 20 casi lato server** confrontati con Python `zoneinfo` (Europe/Rome): 20/20. Comprendono:<ul><li>il giorno del cambio d'ora di marzo e di ottobre;</li><li>29/02 bisestile e non bisestile;</li><li>ora 25, testo non valido, fine prima dell'inizio;</li><li>formato `Z` e formato precedente.</li></ul>Risultati in `docs/mistercucina/evidenze/01-globali/mc-schedule-server.html`; si ripete con `tests/liquid/mc-schedule.py`.<br>**Dal vivo, template di test:**<ul><li>all'apertura: attivo e in scadenza visibili; programmato nascosto; scaduto, non valido, disattivato e intervallo invertito assenti;</li><li>sezione con zero messaggi validi: assente;</li><li>sezione con soli programmati: nascosta;</li><li>un solo messaggio: visibile;</li><li>**alle 09:20:00, senza ricaricare**, il programmato è comparso e la barra nascosta si è mostrata e animata;</li><li>**alle 09:22:00** il messaggio in scadenza è sparito;</li><li>pausa da tastiera: `aria-pressed` e etichetta cambiano, animazione in pausa;</li><li>nessun errore JS (`programmazione-barra-live.log`).</li></ul>**Home reale:** 3 messaggi con separatore, pulsante pausa, nessun testo demo |
| Configurazione | Editor › Header › Barra promo: impostazioni "MC · Messaggi" e, in ogni blocco, "MC · Programmazione" |
| Ripristino | `git revert`; i separatori tornano come blocchi |

### D07–D08 · "Offerte per te"

| | |
|---|---|
| Stato | **Implementato e testato** |
| File | `hyper/sections/spotlight-picks.liquid`, `hyper/sections/overlay-group.json`, `hyper/templates/index.json`, `hyper/assets/mistercucina.js`, `hyper/assets/mc-hyper.css`, `tests/e2e/storefront.test.mjs` (A6) |
| Funzioni | Ogni offerta (blocchi "item" e "discount"): "Attiva", immagine facoltativa al posto dell'icona, "Visibile dal / fino al" con le stesse regole di D05; ordine dei blocchi, titolo, descrizione, pulsante e URL nativi. Un'offerta senza titolo non compare. Il conteggio (titolo e linguetta) conta solo le offerte visibili ora. A zero la linguetta sparisce (`data-mc-empty`) e il drawer aperto si chiude. Nessuno sconto viene letto o importato |
| Testi demo | I testi di esempio di Hyper ("New Arrivals", "Highlight Deals…", "Button label", "Copy") non sono più predefiniti: un blocco nuovo resta senza titolo, quindi invisibile, finché non viene compilato. Le offerte attuali (Garanzia+ 25 €, servizi da 10 €) sono state inserite a mano dai prezzi dei prodotti dello store |
| D08 | Blocco CUCINA30 della linguetta e banner coupon CUCINA30 della home **disattivati** (`"disabled": true`). Il codice sconto CUCINA30 nello store **non è stato modificato** |
| Prove | Home: 2 offerte, badge e titolo "2", linguetta visibile, nessun "CUCINA30" nell'HTML. Il drawer si apre con Invio e si chiude con Esc; il pulsante di chiusura ha l'etichetta "Chiudi". Con entrambe le offerte portate oltre la fine (simulazione del confine nella pagina): badge "0" e linguetta nascosta. Test E2E A6 aggiornato e superato |
| Configurazione | Editor › Overlay › Offerte per te › blocco › "MC · Programmazione" |
| Ripristino | Editor: riattivare i blocchi nascosti (icona occhio), oppure `git revert` |

### D09 · Footer contatti

| | |
|---|---|
| Stato | **Implementato e testato** per i dati verificati; telefono, orari e WhatsApp **bloccati** (dati del cliente) |
| File | `hyper/sections/multicolumn-icon.liquid`, `hyper/config/settings_schema.json`, `hyper/sections/footer-group.json`, `hyper/templates/page.contact.json` |
| Funzioni | Colonne a blocchi (ordine, icona e visibilità nell'editor), ciascuna con un tipo:<ul><li>telefono → link `tel:`;</li><li>email → link `mailto:`; se vuota usa l'email del negozio;</li><li>sede → link a Google Maps; se vuota usa la città dell'indirizzo del negozio;</li><li>orari;</li><li>**WhatsApp** (nuovo, facoltativo) → link `wa.me`.</li></ul>Un dato vuoto nasconde la colonna e la griglia usa tante colonne quante sono quelle visibili. Testi in output con escape |
| Dati | Email `clienti@mistercucina.it` (verificata: email e contatto del negozio). Sede "Mosciano Sant'Angelo (TE)" (coincide con l'indirizzo dello store). Telefono: nello store c'è un numero nell'indirizzo di fatturazione, non confermato come servizio clienti: **non mostrato**. Orari: nessuno verificato, **non mostrati**; tolto dallo schema il valore predefinito "Lun–Ven 9:00–18:00". WhatsApp: nessuno |
| Pagina Contatti | Corretti `info@mistercucina.com` → `clienti@mistercucina.it`; rimossa la riga orari non verificata |
| Prove | Footer: 2 colonne (Scrivici con `mailto:clienti@mistercucina.it`, Sede con link Maps), `--f-columns-xl: 2`. Nessun `info@` e nessun orario demo in home e Contatti |
| Configurazione | Impostazioni tema › MisterCucina › Contatti: Telefono, Email, **WhatsApp**, Orari, Sede |
| Da confermare | telefono del servizio clienti, orari, numero WhatsApp |
| Ripristino | `git revert` |

### Elementi da conservare (verificati, nessuna modifica)

| Elemento | Prova |
|---|---|
| Carrello cerchio bianco 48 px, icona navy, contatore arancio | 48×48, sfondo `rgb(255,255,255)` |
| Mega menu B2C senza frecce al primo livello, accessibile | CSS esistente; navigazione da tastiera verificata in fase 01 (`kbmenu.js`), non ripetuta |
| Footer mobile navy con accordion e box newsletter arancio | sfondo `rgb(27,33,64)`, 3 accordion, newsletter `rgb(202,68,46)` |
| Mercato singolo "Italia (EUR €)" | presente nel footer |
| Copyright con anno automatico | "© 2026 MisterCucina · …" |
| Contenitore 1650 px a 1920 | card della home da 135 a 1785 px |
| Token `--mc-*`, Albert Sans, navy #1b2140, arancio #ca442e | `mc-brand-styles.liquid` invariato; il CSS nuovo usa `var(--mc-orange)` e gli stessi valori |

## 3. Test eseguiti

| Test | Esito |
|---|---|
| Theme Check (motore 4.2.0) | 0 errori; nessun nuovo avviso sui file toccati (380 segnalazioni, come prima) |
| Preflight del tema / validatore JSON | 0 errori |
| Sintassi JS | OK |
| Snippet di programmazione, server Shopify | 20/20 |
| Barra promo dal vivo, confini a pagina aperta | superato (09:20 e 09:22) |
| `mc-link-empty`, server Shopify | 6/6 |
| Slot widget (vuoto, lento, in errore) | superato |
| Controlli funzionali home 1920/390, Contatti, offerte, ricerca, footer | **28/28** (`controlli-funzionali.json`) |
| E2E A6 aggiornato | superato |
| Dry run della catena di deploy (`check-editor-drift.sh`) | exit 0 |

## 4. Non verificato o aperto

- **Ricarica delle sezioni nel Theme Editor reale:** non disponibile in questo ambiente (serve l'accesso all'admin da browser). La reinizializzazione è stata simulata con l'evento `shopify:section:load`, quello che l'editor emette: offerte e widget si aggiornano.
- **Safari/Firefox:** non testati (solo Chromium).
- **Integrazione Feedaty reale:** manca il codice.
- **Menu `mc-topbar`:** non scritto (condiviso); va applicato dopo il go-live del tema.
- **Lente del campo ricerca mobile a sinistra come nel Figma:** non modificata.

## 5. Ripristino generale

- **Tema:** il branch non è pushato. Per annullare basta non unirlo, oppure `git revert` del commit della fase.
- **Tema di anteprima:** si riallinea caricando i file del branch `mc-release-candidate`.
- **Store:** nessun dato modificato.
