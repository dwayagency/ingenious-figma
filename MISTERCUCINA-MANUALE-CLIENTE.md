# MisterCucina · Manuale per il cliente

Questo manuale spiega, senza termini tecnici, come è fatto il negozio online MisterCucina, che cosa potete cambiare da soli,
che cosa ci serve da voi prima dell'apertura e che cosa fare se qualcosa non va.
Aggiornato al 21 dicembre 2026.

---

## 1. In breve: a che punto siamo

- **Il sito è pronto dal punto di vista grafico e tecnico.** Pagine, menu, schede prodotto, carrello, servizi e Garanzia+
  funzionano sul tema di prova.
- **Il negozio non può ancora vendere al pubblico.** Mancano informazioni che può dare solo MisterCucina:
  - documenti obbligatori sui prodotti (etichetta energetica);
  - testi legali;
  - alcune decisioni commerciali.
  L'elenco completo è al capitolo 5.
- **Il negozio è ancora protetto da password** ed è su un piano Shopify di sviluppo. Per vendere servono un piano a
  pagamento e la rimozione della password.

## 2. Come è fatto il sito

| Pagina | Che cosa trova il cliente |
|---|---|
| Home | Immagini principali, reparti, categorie, "La cucina su misura", confronto, marche, servizi, newsletter |
| Menu "Tutte le categorie" | L'albero completo delle categorie. Le categorie senza prodotti si nascondono da sole |
| Marche | Loghi in evidenza ed elenco dalla A alla Z |
| Categoria | Prodotti con filtri, ordinamento e "Mostra altri" |
| Scheda prodotto | Foto, prezzo con IVA, eventuale sconto, disponibilità (verde: 3–5 giorni; giallo: circa 30 giorni), servizi, Garanzia+, specifiche, documenti, confronto |
| Carrello | Prodotti con i loro servizi raggruppati sotto, richiesta fattura, totale, pulsante per il pagamento |
| Ricerca | Risultati per parola. I servizi non compaiono da soli |
| Contatti | Email e moduli. Gli orari compariranno solo quando li confermerete |

## 3. Servizi e Garanzia+

Nella scheda di un elettrodomestico il cliente può aggiungere:
- Consegna al piano (oggi 10 €);
- Installazione e allacciamento (15 €);
- Ritiro dell'usato (20 €);
- Garanzia+ 3 anni (25 €).

I prezzi sono quelli inseriti oggi nel negozio: **confermateli o correggeteli** in *Prodotti*.

Nel carrello e nell'ordine ogni servizio riporta la scritta "Abbinato a …" con il nome dell'elettrodomestico. Se il cliente
toglie l'elettrodomestico, i suoi servizi vengono tolti. Un servizio non si può comprare da solo.

**Da decidere voi:**
- se acquistando 2 lavatrici l'installazione debba diventare automaticamente 2;
- se lo sconto CUCINA30 debba valere anche sui servizi (oggi vale su tutto).

## 4. Cosa potete cambiare da soli

Tutto da **Shopify › Negozio online › Temi › Personalizza**. Prima di modifiche importanti duplicate il tema e provate sulla copia.

| Volete cambiare… | Dove |
|---|---|
| La frase che scorre in alto | Header › "Scrolling promotion" |
| Le immagini e i testi principali della home | Home › Slideshow |
| Il codice sconto nella linguetta "Offerte per te" e le sue date | Overlay › "Offerte per te": il codice sparisce da solo dopo la data di fine |
| Telefono, email, indirizzo, orari | Impostazioni tema › MisterCucina › Contatti. Se un campo è vuoto non compare |
| Profili social | Impostazioni tema › Social media |
| Voci dei menu | Shopify › Contenuti › Menu |
| Prezzi, foto, descrizioni dei prodotti | Shopify › Prodotti |

**Cosa NON cambiare dall'editor senza avvisare chi gestisce il tema:** il codice del tema e l'albero del mega menu
(si rigenera da un file). Le modifiche fatte nell'editor vengono mantenute quando si pubblica una nuova versione del tema, ma
se l'editor e lo sviluppatore cambiano la stessa impostazione il sistema si ferma e chiede di scegliere.
È voluto, per non perdere lavoro.

## 5. Cosa ci serve da voi prima di aprire

**Obbligatorio per legge o per vendere**
1. **Etichetta energetica, scheda EPREL e manuale** per ogni elettrodomestico che ne ha l'obbligo. Oggi nessun prodotto li ha.
   Il sito li mostra appena vengono caricati.
2. **Testi legali approvati:**
   - condizioni di vendita;
   - diritto di recesso e resi;
   - spedizioni;
   - cookie policy;
   - note legali con ragione sociale, partita IVA e sede.
   Oggi c'è solo l'informativa privacy.
3. **Metodo di pagamento** attivo e un **ordine di prova** autorizzato da voi.
4. **Piano Shopify a pagamento** e rimozione della password.

**Decisioni commerciali**
5. Spedizione: oggi è gratuita sopra i 55 € anche per un frigorifero da 200 kg. Va bene così?
6. Spedizioni fuori dall'Italia: oggi sono attive UE (14,99 €) e resto del mondo (19,99 €), mentre il sito parla solo di
   Italia. Le teniamo?
7. Prodotti a scorta zero: oggi restano tutti acquistabili. Volete bloccarli o mostrarli come "su ordinazione"?
8. 794 prodotti attivi ma non visibili sul sito: pubblicarli o archiviarli?
9. Le regole sui servizi del capitolo 3.

**Contenuti**
10. Descrizione del negozio e descrizioni per Google di home e categorie.
11. Orari di apertura e numero di telefono veri (non mostriamo numeri inventati).
12. Codice del widget **Feedaty** e ID del vostro account.
13. Account **Google Analytics 4 / Tag Manager / Meta** e banner cookie. Senza questi il sito non misura le visite.
14. Le foto mancanti (70 prodotti) e i pesi mancanti (31 prodotti).

## 6. Se qualcosa non va dopo l'apertura

1. Annotate pagina, ora e, se possibile, uno screenshot.
2. Se il problema è grave (non si può comprare, prezzi sbagliati), chi gestisce il tema può **tornare alla versione
   precedente in pochi minuti**. La procedura è nel documento tecnico 27.
3. Le modifiche ai prezzi e agli sconti si fanno in Shopify, non nel tema: controllate prima lì.

## 7. Documenti tecnici

Per il vostro reparto tecnico o fornitore: `MISTERCUCINA-MASTER-DOCUMENTATION.md`, che rimanda a tutti gli altri documenti
della cartella `docs/`.
