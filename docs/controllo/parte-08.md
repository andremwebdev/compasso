# Controllo generale, parte 8 — App e dati: provare a romperla

Stato: **finita** (23 dicembre 2026). Difetti: **7 di gravità A, 8 di gravità B, 8 di gravità C**. L'app non è stata cambiata.

Versione provata: commit `56f4f8f`, compilata e usata con tocchi veri in Chrome 159 con misure da iPhone XR (414 × 896, fuso Europe/Rome). Dove serviva, anche in WebKitGTK 2.52, che ha lo stesso motore di Safari ma non è Safari: l'iPhone XR è fermo a iOS 18, che ha un motore più vecchio.

Per rifare le prove: `node scripts/controllo-08-prove.mjs` (circa un minuto) dice, difetto per difetto, «C'È» o «non si vede più». È una seconda strada, scritta a parte dalle prime prove. Provata anche su una copia corretta dell'app: lì i difetti corretti spariscono e gli altri restano.

## Che cosa è stato controllato

| Che cosa | Quanto | Esito |
| --- | --- | --- |
| Chiusura a metà | app chiusa durante un esercizio; Chrome ucciso subito dopo una risposta | nessun tentativo a metà; quello dato si perde solo se l'app muore nello stesso istante |
| Dati vecchi | versioni 1, 2, 3 e 4 create con l'app di allora, poi aggiornata; backup 2, 3 e 4 veri e 1 scritto a mano (quell'app non esportava), importati e poi uniti due volte | niente perso, niente doppio |
| Backup rifiutati | vuoto, troncato, non JSON, di un'altra app, con un tentativo nullo, di versione futura | rifiutati con un messaggio, dati intatti |
| Backup rovinati in altro modo | 12 casi, con «Importa» e con «Unisci» | D08-05 |
| Orologio | ora legale nei due versi, un mese avanti e poi indietro, mezzanotte | serie e giorni giusti; mezzanotte: D08-04, D08-07 |
| Memoria piena o negata, archivio chiuso o illeggibile | Chrome e motore di Safari, anche con il disco davvero pieno | D08-01, D08-02, D08-03 |
| Due schede insieme | lezione, esercizi, simulazione | D08-06, D08-09 |
| Simulazione, punteggio | dieci prove intere (tutte giuste, tutte sbagliate, tutte in bianco, 13 e 12, una giusta, una sbagliata, a caso con dubbi, tutte dubbio, risposta cambiata tre volte, saltando tra le domande), punti, aree e strategia ricalcolati a parte | sempre uguali |
| Simulazione, interruzioni | ripresa dopo 12 minuti; scaduta con l'app chiusa, mentre si risponde e mentre si è in un'altra sezione; app chiusa a metà della consegna, consegna doppia, orologio indietro, «Unisci» a metà prova; «Importa» e «Abbandona» | tutto giusto, sempre 25 righe nel registro; con «Importa» e «Abbandona» la prova si cancella, come dice l'avviso |
| Doppio tocco | «Conferma» e «Non lo so» in tutte le 145 abilità, flashcard, dimostrazioni, domande lampo, «Consegna» | sempre un solo tentativo; «Avanti»: D08-15 |
| Testi strani | 263 testi (vuoti, incompleti, lunghissimi, simboli) in ogni esercizio con risposta scritta: 92.576 prove | nessun blocco, nessuna schermata rotta |
| Tasti in fretta | 30 tasti in meno di due secondi con il processore sei volte più lento | tutti, nell'ordine |
| Senza rete | dopo una sola apertura: prima lezione di 15 moduli, primo esercizio di 25, simulazione | tutto si apre |
| Rete lenta | cambi rapidi di schermata mentre un modulo si carica | vince l'ultima scelta |
| Versione nuova | durante un esercizio, durante la simulazione, con due schede, scaricamento interrotto | risposte e cronometro restano; D08-13 |
| Aspetto | 45 schermate per tema guardate a 414 px, più orizzontale, 320 px e testo al 130%; tutte le figure delle lezioni in chiaro e in scuro; versione PC a 1280 px; dodici schermate nel motore di Safari | leggibili, salvo i difetti qui sotto |
| Larghezza | 124 lezioni intere e 932 esercizi a 414 px | niente fuori schermo, nessuna formula in rosso |
| Testo ingrandito | 150% e 200%, su 20 schermate | a 150% tutto dentro; a 200% escono le schede di Esercizi, la tabella dell'esito e il diario |
| Contrasto | 96 schermate nei due temi | nessuna coppia sotto il livello AA (la soglia consigliata per leggere bene) |
| Velocità, processore quattro volte più lento | prima apertura 0,6 s, riapertura 0,25 s; esercizio nuovo 0,03 s, al massimo 0,26; lezione intera al massimo 1 s; simulazione pronta in 0,8 s | bene |
| Registro con 20.000 tentativi (5,2 MB), stesso processore | apertura 1,3 s; esito di una risposta al massimo 0,23 s; «Tu» 0,1 s; diario 1,3-1,5 s; esportazione 1,5-1,9 s; unione 3,2-3,6 s | bene; tra le schermate il diario è la più lenta |
| Tocchi a caso | 12.300 passi, con testi a caso, ricariche, rete che va e viene, orologio che salta | nessuna eccezione, tentativi mostrati uguali a quelli salvati |

## Che cosa NON è stato controllato

- **Un iPhone vero**, e Safari vero: vedi l'elenco in fondo.
- Firefox; la versione PC solo in Chrome e, per il salvataggio, nel motore di Safari.
- Un lettore di schermo in uso (guardati solo i nomi che riceve).
- La matematica di esercizi e lezioni, Oggi e la padronanza giorno per giorno: sono delle altre chat.
- Lezioni con il testo al 150% e 200% (vista una sola). Nel motore di Safari le 124 lezioni sono state misurate, non guardate, salvo tre.

## Difetti di gravità A

### D08-01 — Se il telefono chiude l'archivio mentre l'app è aperta, l'app si blocca e perde le risposte senza dirlo (A)

- **Dove**: ogni schermata che salva. Passi: apri un esercizio; il collegamento all'archivio si chiude (in WebKitGTK: ucciso il suo processo; in Chrome: un'altra scheda chiede una versione più alta dei dati); tocca «Conferma» o «Non lo so».
- **Che cosa si vede**: niente. Nessun esito, nessun avviso, l'esercizio resta lì. Tre tocchi contano tre tentativi in «Tu», dove c'è ancora scritto «Salvati nella memoria del browser»; alla riapertura non ce n'è nessuno. Nella simulazione «Sì, consegna» non fa niente, e nemmeno la consegna a tempo scaduto; le risposte date dopo la chiusura si perdono.
- **Perché è sbagliato**: l'avviso esiste (`reportSaveProblem`), ma `db.transaction` su un collegamento chiuso lancia l'errore prima che ci sia la promessa a cui l'avviso è attaccato, e l'errore ferma anche il resto del tocco. Causa: `write` in `src/dati/store.ts`.
- **Diffusione**: tutta l'app. Sugli iPhone la chiusura è un difetto noto di Safari: i rapporti [277615](https://bugs.webkit.org/show_bug.cgi?id=277615) e [197050](https://bugs.webkit.org/show_bug.cgi?id=197050) la descrivono per app riprese dopo ore in secondo piano, anche con iOS 18. Da confermare sul telefono di Andrea.
- **Stato**: aperto.

### D08-02 — Memoria piena: i progressi non si salvano e l'app non lo dice (A)

- **Dove**: ogni salvataggio. Provato nel motore di Safari con il disco davvero pieno e in Chrome con lo spazio del sito ridotto.
- **Che cosa si vede**: tutto sembra normale. Con il disco pieno, 40 risposte e nessun avviso; «Tu» dice 41 tentativi, alla riapertura ne resta 1. Anche «Importa» → «Sostituisci» non fa niente e non dice niente. Se il browser nega del tutto l'archivio, l'unico segno è una riga in fondo a «Tu».
- **Perché è sbagliato**: il codice crede riuscita la scrittura quando la *richiesta* risponde sì, ma con lo spazio finito fallisce subito dopo la *transazione* (il blocco di scritture di cui fa parte), e nessuno la ascolta. Causa: `done(request)` in `src/dati/store.ts`.
- **Diffusione**: tutta l'app, quando lo spazio finisce.
- **Stato**: aperto.

### D08-03 — Se l'archivio non si apre una volta, i progressi «spariscono» e quelli nuovi si perdono (A)

- **Dove**: apertura dell'app. Provato nel motore di Safari con il file dell'archivio illeggibile per una sola apertura, e in Chrome con un errore passeggero.
- **Che cosa si vede**: app vuota (0 esercizi, 0 lezioni, serie a zero) senza avvisi; solo in fondo a «Tu» si legge «localStorage» al posto di «IndexedDB». Gli esercizi di quella volta finiscono in un secondo archivio, che alla riapertura non si vede più.
- **Perché è sbagliato**: Andrea può credere di aver perso tutto e importare un backup vecchio sopra i dati buoni. Il ripiego serve ai browser senza IndexedDB, ma scatta per qualunque errore (`openStore`), e i due archivi non si uniscono mai.
- **Diffusione**: raro, ma tocca tutti i dati.
- **Stato**: aperto. Il test «se IndexedDB c'è ma non si apre, ripiega su localStorage» fissa proprio questo comportamento: va cambiato insieme.

### D08-04 — La sessione di Oggi che passa la mezzanotte si perde (A)

- **Dove**: Oggi. Passi: comincia alle 23:50; dopo mezzanotte conferma un esercizio, oppure finisci la lezione e tocca «Vai agli esercizi».
- **Che cosa si vede**: torna «Quanto tempo hai oggi?», senza l'esito della risposta appena data. Il giorno non si segna, né ieri né oggi, e la serie si può interrompere.
- **Perché è sbagliato**: un giorno conta se si completa la sessione (specifica, sezione 9), ma dopo mezzanotte non si può più completare. Causa: `session.date === t` in `Oggi.tsx`.
- **Diffusione**: ogni sessione che passa la mezzanotte. Tentativi e lezione restano salvati.
- **Stato**: aperto.

### D08-05 — Un backup rovinato cancella i dati del telefono, e a volte l'app non si usa più (A)

- **Dove**: Tu → Backup, su un telefono con 5 tentativi, 1 lezione, 1 giorno.
- **Che cosa si vede**:
  - un tentativo senza identificatore: nessun messaggio, ma restano 1 tentativo su 5 («Importa») o 3 su 5 («Unisci»). Con una lezione senza codice sparisce la lezione, sempre senza messaggio;
  - una data illeggibile, o un controllo «Lo so già» senza abilità: «Dati importati»; poi Oggi si apre, ma toccando un'altra sezione lo schermo resta bianco, anche dopo la riapertura. Non si arriva più a «Tu» per rimediare;
  - un tentativo senza data: «Dati importati», e dalla riapertura «Non riesco ad aprire i dati salvati»;
  - manca la parte `data`, l'elenco dei tentativi o il numero di versione: accettato come backup vuoto («contiene 0 tentativi»); se si conferma, cancella tutto.
- **Perché è sbagliato**: il codice promette «o si sostituisce tutto, o niente», ma un errore a metà non annulla la cancellazione già fatta (`replaceAll`). E nessuno controlla le righe del file prima di scriverle (`readBackupFile`).
- **Diffusione**: solo con un file rovinato in quel modo; quelli esportati dall'app sono buoni.
- **Stato**: aperto.

### D08-06 — Due schede: una lezione completata torna «da finire» (A)

- **Dove**: stessa lezione in due schede. Passi: scheda A al tratto 2; in B finisci la lezione; in A tocca «Continua».
- **Che cosa si vede**: alla riapertura «Lezioni completate: 0» (salvato: tratto 3, non completata).
- **Perché è sbagliato**: A scrive il punto che ricordava, sopra quello più avanti di B. L'unione dei backup invece tiene il più avanti.
- **Diffusione**: solo con due schede, quindi sul PC o in Safari; l'app installata sull'iPhone ha una finestra sola. I tentativi non si perdono, tranne nel ripiego su localStorage.
- **Stato**: aperto.

### D08-09 — Due schede: una simulazione già consegnata viene riscritta con zero punti (A)

- **Dove**: simulazione aperta in due schede. È il problema noto «vale l'ultima che salva», ma più grave di come è descritto.
- **Che cosa si vede**: A consegna, 25 punti. B, dimenticata senza risposte, a tempo scaduto consegna da sola: il risultato diventa 0 punti, anche riaprendo A. Rifatto con 6 risposte: diventano 0.
- **Perché è sbagliato**: dopo la consegna non deve cambiare più niente. B guarda i tentativi che ricordava all'apertura, non quelli salvati, e riscrive le stesse 25 righe (`handIn` in `Simulazione.tsx`).
- **Diffusione**: come D08-06.
- **Stato**: aperto.

## Difetti di gravità B

### D08-07 — App lasciata aperta fino al giorno dopo: «Inizia la sessione» non risponde (B)

- **Dove**: Oggi. Passi: la sera lascia l'app aperta su «Oggi»; la mattina tocca «Inizia la sessione».
- **Che cosa si vede**: non succede niente, quante volte si voglia; nemmeno toccando «Oggi» nella barra. Bisogna passare da un'altra sezione e tornare. Se la sera la sessione era finita, la mattina c'è ancora «Sessione completata».
- **Perché è sbagliato**: la data si legge quando la schermata si disegna, non al tocco: nasce una sessione di ieri, scartata subito.
- **Diffusione**: ogni mattina dopo una sera così. L'app installata su iPhone di solito resta sospesa, non si chiude.
- **Stato**: aperto.

### D08-08 — «Lo so già» si supera sbagliando quanto si vuole (B)

- **Dove**: Esercizi → «Lo so già», V1.M01. Passi: a ogni risposta tocca «Esercizio simile» invece di «Avanti».
- **Che cosa si vede**: «Controllo superato. Giuste 4 su 10», tutte sul primo esercizio (vero o falso, risposto sempre «Vero»), con gli altri quattro in bianco. Nove abilità diventano «consolidato» e Oggi salta nove lezioni.
- **Perché è sbagliato**: servono 4 giuste su 5 esercizi; quelli simili si aggiungono al conto (`ExerciseSeries.tsx`).
- **Diffusione**: tutti i moduli.
- **Stato**: aperto.

### D08-10 — Tabelle delle lezioni senza righe né spazi: due colonne si leggono come una formula sola (B)

- **Dove**: tutte le 31 tabelle, in 28 lezioni.
- **Che cosa si vede**: in 23 tabelle due colonne stanno a meno di 8 px, in 17 a 4 px (uno spazio tra due parole). `V1.M09.L01`: «2 ≈ 2,5937 ≈ 2,7048 ≈ 2,7169» sembra una catena di uguaglianze: sono i valori per n = 1, 10, 100, 1000. `V1.M06.L02`, riassunto delle disequazioni di secondo grado: «Δ > 0 x < x₁ ∨ x > x₂ x₁ < x < x₂». `V1.M14.L01`: «0,35 35%».
- **Perché è sbagliato**: si leggono formule che non esistono. Manca lo stile delle tabelle dentro `.rich` in `styles.css`.
- **Diffusione**: tutte, una correzione sola.
- **Stato**: aperto.

### D08-11 — Formule lunghe tagliate senza nessun segno: la parte che si vede sembra finita (B)

- **Dove**: formule a centro pagina a 414 px. Lezioni: 108 scorrono di lato, e in 30 il taglio cade tra un simbolo e l'altro (113 e 38 nel motore di Safari). Soluzioni: 110 in 932 esercizi (39 generatori), 34 sembrano finite.
- **Che cosa si vede**: `V1.M04.L03`: «(3a + 2b)(3a − 2b) = (3a)² − (2b)² = 9a²», manca «− 4b²». `V1.M04.L10`: condizione «x ≠ 0», mancano «x ≠ 1, x ≠ −1». `V1.M10.L10`: «cos x = ½» senza le soluzioni. `V1.M11.L10`: manca «V = B · h». `V1.M12.A05`, livello 3, seme 1001: una sola delle due tangenti.
- **Perché è sbagliato**: far scorrere è previsto, ma niente dice che c'è altro (nessuna sfumatura, nessuna barra), e la parte visibile a volte è falsa. `REGOLE.md` chiede «Una riga, uno schermo». Il problema noto parla solo delle disequazioni fratte.
- **Diffusione**: una decina di casi davvero ingannevoli nelle lezioni, a mio giudizio; gli altri sono solo scomodi.
- **Stato**: aperto.

### D08-12 — Teoremi e termini sottolineati che, toccati, non aprono niente (B)

- **Dove**: rimandi `[[…]]`. Lezioni: 149 su 630 non aprono niente, in 62 lezioni su 124 (126 teoremi e 23 definizioni; contati anche nei file: 150 su 637, uno è nascosto). Non risponde nessun rimando nella scheda del glossario, nelle flashcard, nelle dimostrazioni e nelle soluzioni di 13 generatori (V1.M11 `A01`-`A06`, V1.M12 `A01` e `A03`-`A06`, V1.M14 `A04`-`A05`).
- **Che cosa si vede**: «una regola che conosci già (V1.M06.T01, terzo principio)»: il codice è sottolineato come un termine, ma non dice quale teorema è e non apre niente.
- **Perché è sbagliato**: un tocco deve aprire la definizione (specifica). `loadGlossaryItem` conosce i termini, non i codici; fuori dalle lezioni nessuno ascolta il tocco.
- **Diffusione**: metà delle lezioni.
- **Stato**: aperto.

### D08-13 — L'avviso «Versione nuova disponibile» sposta la pagina sotto il dito (B)

- **Dove**: ogni schermata, anche esercizi e simulazione, da uno a pochi secondi dopo aver aperto l'app o esserci tornati.
- **Che cosa si vede**: tutto scende di 139 px (112 nel motore di Safari, anche a pagina già scorsa). Un tocco dato dov'era la terza opzione sceglie la prima, dov'era la quarta la seconda; dov'era «Conferma» cambia l'opzione già scelta. Succede anche nella simulazione.
- **Perché è sbagliato**: può cambiare una risposta in una prova a tempo.
- **Diffusione**: a ogni pubblicazione, che in questo periodo sono molte al giorno.
- **Stato**: aperto.

### D08-14 — Nel motore di Safari «Riprova» non funziona mai (B)

- **Dove**: «Non riesco a caricare questa parte dell'app» → «Riprova». Passi: togli la rete prima che la copia per l'uso senza rete sia completa, apri un modulo, rimetti la rete.
- **Che cosa si vede**: sempre lo stesso messaggio, anche uscendo e rientrando; gli altri moduli si aprono. In Chrome «Riprova» funziona.
- **Perché è sbagliato**: quel motore ricorda che il caricamento è fallito e non richiede più il file ([rapporto 319492](https://bugs.webkit.org/show_bug.cgi?id=319492)). Bisogna chiudere e riaprire l'app, ma l'app non lo dice.
- **Diffusione**: prima apertura con rete debole. Da confermare sull'iPhone.
- **Stato**: aperto.

### D08-15 — Riordino: un doppio tocco su «Avanti» registra come sbagliato un esercizio mai guardato (B)

- **Dove**: `V1.M11.A08`, l'unico riordino.
- **Che cosa si vede**: il secondo tocco cade su «Conferma» dell'esercizio nuovo e l'ordine di partenza vale come risposta: «sbagliata» in 133 ms. Con «Avanti» in fondo allo schermo, dove si trova dopo aver letto la soluzione, 27 volte su 60; a metà schermo mai.
- **Perché è sbagliato**: finisce nel diario e abbassa la padronanza.
- **Diffusione**: un generatore; negli altri 144 il secondo tocco non registra niente.
- **Stato**: aperto.

## Difetti di gravità C

Tutti aperti.

| Codice | Dove | Che cosa si vede | Quanto |
| --- | --- | --- | --- |
| D08-16 | apertura con dati di una versione futura | «I dati salvati sono della versione NaN» (al posto del numero). I dati restano intatti; con un backup il numero c'è | sempre |
| D08-17 | Oggi e Teoria | la durata è quella della scaletta, non quella scritta nella lezione: `V1.M06.L03` «15 min», poi «circa 19 minuti» | 84 lezioni su 124, in media 3 minuti, al più 5 |
| D08-18 | Tu → «Per modulo, lezione e abilità», e l'esito di «Lo so già» | segni di formattazione non trasformati e note di lavoro: «\*\*Esiste\*\*: \`V1.M06.A04.g1\`», «prova della lettura degli insiemi, \`STATO.md\`»; il livello incollato al titolo («Segno di un prodotto▬▭▭») | 15 abilità, tre nel Volume 1: `V1.M04.A07`, `V1.M06.A04`, `V1.M09.A07` |
| D08-19 | scheda del glossario | Esc non la chiude; «indietro» del telefono lascia la lezione; trascinando sul velo scorre la pagina dietro; con la tastiera ci si arriva solo dopo tutti i pulsanti che la precedono | ogni termine |
| D08-20 | etichette, e versione PC con la tastiera | le opzioni fatte di una sola formula non hanno nome per il lettore di schermo; le frecce non cambiano opzione; in «Tu» il Tab si ferma su due campi invisibili; da «Esercizi» la barra delle sezioni arriva dopo 197 Tab | opzioni senza nome: 50 in 10 schermate provate |
| D08-21 | risposta scritta, telefono in orizzontale | campo e tastiera occupano da 547 a 608 px, ce ne sono 358: toccando le ultime file di tasti non si vede che cosa si scrive | tutti i 320 esercizi con la tastiera |
| D08-22 | schermi più stretti dell'XR | la pagina scorre di lato e «Tu» esce dallo schermo. 375 px: `V1.M04.L05` (23 px), nel motore di Safari anche `V1.M13.L02` e `L07`. 320 px: nove lezioni (`V1.M04.L05`, `V1.M06.L02`, `L05`, `V1.M12.L01`, `V1.M13.L03`, `L07`, `V1.M14.L01`, `L02`, `L05`) e `V1.M03.A01` livello 3 seme 1001 | a 414 px mai, salvo sei lezioni con il testo al 130% |
| D08-23 | ritocchi | vedi sotto | |

Ritocchi (D08-23):

- Una virgola o un punto da soli a inizio riga dopo una formula non breve (`V1.M08.L08`: «y = (x + 1)² − 3 / , con il vertice»): 43 volte in 37 lezioni, e in 36 esercizi su 932 con la soluzione aperta. Un apostrofo o una parentesi a fine riga, staccati dal termine sottolineato («un' / incognita»): 70 volte in 47 lezioni.
- Grafici: i punti sul bordo destro sono tagliati, con la lettera coperta (`V1.M08.L07`, `V1.M08.L09`, `V1.M10.L04`, `V1.M12.L03`). In `V1.M10.L05` le coordinate si leggono «−arcsin 1» e «arccos(−1)» invece di −π/2 e π.
- Dopo «Avanti» l'inizio del testo nuovo resta sopra lo schermo in 9 abilità su 133 (`V1.M14.A02`: 171 px; `V1.M11.A08`: tutto fuori vista).
- Oggi: se si chiude l'app dopo l'ultimo esercizio di una fase, alla ripresa c'è di nuovo «Esercizio 2 di 2», da fare. «Serie in corso…» è attaccata alla scheda sopra. L'avviso della versione nuova ha il bordo in basso coperto dalla barra della simulazione.

## Sospetti non risolti

- «Esporta» segna il backup come fatto appena parte lo scaricamento: se sull'iPhone il file non si salva, «Ultimo backup» dice lo stesso oggi. Letto nel codice, da guardare sul telefono.
- «Condividi il backup» legge i dati prima di aprire il foglio di condivisione: Safari può rifiutare un foglio che non nasce subito dal tocco. Se compare «Condivisione annullata» senza che si sia aperto niente, è questo.
- L'app non chiede mai al browser di tenere i dati al sicuro dalle pulizie automatiche (`navigator.storage.persist()`). Non è un difetto: è una protezione in più che si potrebbe avere.

## Per la chat 11

Provato su una copia, non salvata, solo per capire se la causa è quella giusta. Non sono correzioni finite.

- D08-01 e D08-02: basta che `write` aspetti la fine della transazione dentro una promessa, e l'avviso che c'è già compare. La risposta però resta solo in memoria: serve anche riaprire l'archivio e riscriverla.
- D08-03: senza ripiego per gli errori passeggeri compare «Non riesco ad aprire i dati salvati».
- D08-05: annullare la transazione al primo errore, e rifiutare un file con righe senza identificatore o con date illeggibili.
- D08-04 e D08-07: tenere valida la sessione cominciata poche ore prima; leggere la data al tocco.
- D08-10: due righe di CSS. D08-13: avviso fisso in basso, sopra la barra.

## Prove che si possono fare solo su un iPhone vero (per Andrea)

In più rispetto alla lista di `STATO.md`, in ordine di importanza:

1. **App in secondo piano per ore** (D08-01): lascia aperto un esercizio, usa altre app per mezza giornata, torna e rispondi. L'esito compare? Chiudi l'app del tutto e riaprila: in «Tu» i tentativi sono gli stessi di prima?
2. **La mattina dopo** (D08-07): la sera lascia l'app su «Oggi»; la mattina tocca «Inizia la sessione».
3. **Backup dall'app installata**: dopo «Esporta», trova davvero il file. Con «Condividi il backup» annulla una volta, poi salvalo su File e prova a importarlo.
4. **Versione nuova** (D08-13): quando compare l'avviso, la pagina salta mentre stai per toccare?
5. **Rete debole** (D08-14): la prima volta apri l'app e metti subito la modalità aereo; apri un modulo, rimetti la rete e tocca «Riprova».
6. **Tocchi veloci**: due tocchi rapidi su «Conferma», su «Avanti» e sui tasti dell'app. Lo schermo non deve ingrandirsi e la tastiera dell'iPhone non deve comparire.
7. **Gesti**: trascina i punti delle visualizzazioni senza che la pagina scorra; scorri dal bordo sinistro (indietro) dentro un esercizio, nella simulazione e con la scheda del glossario aperta.
8. **Orizzontale**: la tacca non copre testo o pulsanti? La barra in basso si tocca bene?
9. **Formule lunghe** (D08-11): si capisce che continuano oltre il bordo?
10. **Memoria quasi piena** (D08-02), solo se ti capita: dopo qualche esercizio chiudi, riapri e controlla il numero dei tentativi in «Tu».
