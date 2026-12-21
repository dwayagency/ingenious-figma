# 05 · Guida al Theme Editor (personale MisterCucina)

Questa guida copre le attività editoriali normali, che non richiedono di toccare il codice.

Prima di modificare il tema pubblicato, prova le modifiche su una copia: **Negozio online › Temi › … › Duplica**.

## Dove si cambiano le cose

| Cosa | Dove |
|---|---|
| Testi della barra promozionale (marquee) | Header › sezione "Scrolling promotion" › blocchi testo |
| Widget Feedaty in alto | Header › Topbar › blocco "MC · Widget HTML" (incolla il codice del widget; "Mostra anche su mobile") |
| Link della topbar (Assistenza, Spedizioni…) | Navigazione › menu `mc-topbar` |
| Segnaposto della ricerca, larghezza 700 / 481 px | Header › impostazioni "MC · Ricerca" |
| Menu principale | Navigazione › menu `mc-header`. La voce "Tutte le categorie" (link `/collections/all`) apre il mega menu generato dall'albero B2C |
| Albero del mega menu | **Non** si modifica dal Theme Editor: sta nel CSV `docs/shopify/mistercucina-collezioni-gerarchia.csv` e si rigenera con `scripts/build-mc-megamenu.py` (vedi 01 §4). Le collezioni senza prodotti spariscono da sole |
| Contatti (orari, telefono, email, sede) | Impostazioni tema › MisterCucina › Contatti. Un campo vuoto non viene mostrato: in footer, contatti mobile e pagina contatti |
| Social | Impostazioni tema › Social media. Compaiono solo i profili con un URL |
| Copyright | Impostazioni tema › MisterCucina › Footer (l'anno è automatico) |
| Menu del footer | Navigazione › `mc-footer-azienda`, `mc-footer-categorie`, `mc-footer-assistenza`, `mc-footer-legal`. Un link verso una collezione vuota o un blog senza articoli non compare |
| Footer mobile (contatti compatti, pillole pagamenti, riga social) | Footer › sezione Footer › "MC · Footer mobile" |
| Newsletter (testi e consenso) | Home › sezione Newsletter; Footer › blocco newsletter. Il link ai Termini si aggiunge da solo quando la policy esiste |
| Linguetta "Offerte per te" | Overlay › "Offerte per te" (posizione, visibilità su mobile, offerte) |
| Hero della home | Home › Slideshow (immagine desktop e mobile separate, testi, link, "Layout MisterCucina") |
| Coupon CUCINA30 con scadenza | Home › Promotion banner › blocco "MC · Scadenza". Dopo la data il banner sparisce da solo |
| Reparti, categorie, su misura, preferiti, confronto, brand, servizi | Home › sezione omonima. Ogni card ha collezione / prodotto / immagine / testo modificabili |
| Pagina /collections | Template "Elenco collezioni": reparti, banda categorie, ricerche popolari |
| Collezione: banner, guida, promo, paginazione | Template collezione › Banner (guida da `custom.guida_titolo` / `custom.guida_testo`), griglia (card promo con "MC · Collezione per il tag sconto", "Mostra X di Y") |
| PDP: ordine e testi dei blocchi | Template prodotto › Main product (blocchi MC: Marca e categoria, Recensioni e codice, Risparmio, Scorte basse, Rate Klarna, Disponibilità, Altre misure e colori, Servizi, Garanzia+, Link sotto carrello, Confronta, In evidenza) |
| PDP: zoom, badge -X% sulla foto | Main product › "MC · Etichetta tasto zoom", "MC · Badge -X% sulla foto" |
| PDP: servizi e prezzi | Blocco "MC · Servizi": scegli i prodotti servizio. Il prezzo è quello del prodotto, si cambia in Prodotti |
| PDP: Garanzia+ | Blocco "MC · Garanzia+": prodotto garanzia, testi delle due card, benefit |
| PDP: tab e accordion | Sezione "Tabs content": "MC · Tab aperta all'inizio" (2 = Specifiche tecniche), "MC · Accordion su mobile" |
| Popup di confronto | Overlay › "Product compare": occhiello, titolo, righe specifiche (un metafield per riga), classe energetica |
| Ricerca | Template ricerca › "MC · Intestazione come nel Figma" |
| Traduzioni dei testi di sistema (carrello, account…) | Negozio online › Temi › … › Modifica contenuti del tema (italiano) |

## Comportamenti automatici da conoscere

- Il **prezzo barrato, il chip -X%, "Risparmi X €" e il badge sulla foto** compaiono solo se il prodotto ha un "Prezzo di confronto" maggiore del prezzo.
- **"Solo N pezzi rimasti"** compare solo se l'inventario è tracciato, la vendita a scorte esaurite è disattivata e la quantità è sotto la soglia del blocco.
- **Stelle e recensioni** compaiono solo quando un'app recensioni compila `reviews.rating` / `reviews.rating_count`.
- **Documenti della PDP** (etichetta, EPREL, manuale) compaiono solo se i metafield hanno un file o un URL.
- Nel **carrello**, servizi e Garanzia+ stanno sotto il loro prodotto. Se il prodotto viene tolto, se ne vanno anche loro.

## Theme Editor: aggiunta, duplicazione, riordino

- Le sezioni MC si comportano come le native: si aggiungono, duplicano, riordinano e nascondono.
- Gli script si reinizializzano al ricaricamento della sezione (`shopify:section:load`) senza duplicare i listener.
- **Attenzione:** alcune personalizzazioni grafiche della home sono legate al **nome interno della sezione** (es. `reparti`, `su_misura`). Una sezione *nuova* dello stesso tipo nasce con lo stile base di Hyper. Per una copia identica, duplica la sezione esistente.
