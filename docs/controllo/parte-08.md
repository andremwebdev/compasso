# Controllo generale, parte 8 — App e dati: provare a romperla

Stato: in corso, fatto fino a: tutti e sette i punti provati; restano il ricontrollo dei difetti, lo script delle prove e l'elenco per l'iPhone.

Versione provata: commit `56f4f8f` (23 dicembre 2026), compilata e aperta in Chrome 159 con misure e tocco da iPhone XR (414 × 896), fuso Europe/Rome; dove serve, anche in WebKitGTK 2.52 (stesso motore di Safari). I numeri dei codici sono provvisori finché lo stato non è «finita».

## Difetti

### D08-01 — Se il sistema chiude l'archivio mentre l'app è aperta, l'app si blocca e perde tutto senza dirlo (A)

- **Dove**: qualunque schermata che salva (`write` in `src/dati/store.ts`, `record…`/`save…` in `src/app/state.ts`). Passi: apri un esercizio; il collegamento a IndexedDB si chiude (su iPhone lo fa iOS quando l'app resta in secondo piano; qui: ucciso il processo dell'archivio in WebKitGTK, oppure in Chrome una seconda scheda apre la base di dati con una versione più alta); tocca «Conferma» o «Non lo so».
- **Che cosa si vede**: niente. L'esito non compare, l'esercizio resta lì, nessun avviso. Ogni tocco in più conta un altro tentativo in «Tu» (3 tocchi = 3 tentativi), dove c'è ancora scritto «Salvati nella memoria del browser». Dopo la ricarica quei tentativi non ci sono. Nella simulazione del TOL: «Sì, consegna» non fa niente, e a tempo scaduto la prova non si consegna; alla riapertura mancano le risposte date dopo la chiusura.
- **Perché è sbagliato**: `db.transaction` su un collegamento chiuso lancia subito un'eccezione (`InvalidStateError`), prima che esista la promessa su cui sta il `.catch(reportSaveProblem)`; l'eccezione interrompe anche il resto della funzione che stava rispondendo al tocco.
- **Diffusione**: tutta l'app. Riprodotto in due motori diversi.
- **Stato**: aperto.

### D08-02 — Memoria del telefono piena: i progressi non si salvano e l'app non lo dice (A)

- **Dove**: ogni salvataggio su IndexedDB (`done(request)` in `src/dati/store.ts`). Provato in WebKitGTK con il disco davvero pieno e in Chrome con lo spazio del sito ridotto.
- **Che cosa si vede**: tutto sembra normale. 40 risposte date a disco pieno: nessun avviso, «Tu» dice 41 tentativi «Salvati nella memoria del browser»; alla riapertura ne resta 1.
- **Perché è sbagliato**: la specifica vuole che Andrea non perda progressi in silenzio, e l'avviso esiste (`reportSaveProblem`) ma non scatta: il codice considera riuscita la scrittura quando risponde la *richiesta*, mentre lo spazio finito fa fallire dopo la *transazione* (verificato con IndexedDB da solo: «richiesta riuscita», poi «transazione annullata, QuotaExceededError»).
- **Diffusione**: tutta l'app.
- **Stato**: aperto.

### D08-03 — Se l'archivio non si apre una volta sola, i progressi «spariscono» e quelli nuovi vanno persi (A)

- **Dove**: apertura dell'app (`openStore` in `src/dati/store.ts`). Provato in WebKitGTK con il file dell'archivio illeggibile per una sola apertura, e in Chrome con un errore passeggero.
- **Che cosa si vede**: l'app si apre vuota (0 esercizi, 0 lezioni, serie a zero) senza nessun avviso; solo in fondo a «Tu» c'è scritto «localStorage» invece di «IndexedDB». Gli esercizi fatti in quella sessione finiscono in un secondo archivio; alla riapertura tornano i dati vecchi e quelli nuovi non si vedono più.
- **Perché è sbagliato**: il ripiego su localStorage è pensato per i browser senza IndexedDB, ma scatta anche per un errore passeggero, e i due archivi non si uniscono mai. Andrea può credere di aver perso tutto e importare un backup vecchio sopra i dati buoni.
- **Diffusione**: raro, ma tocca tutti i dati.
- **Stato**: aperto.

### D08-04 — Una sessione di Oggi a cavallo della mezzanotte si perde (A)

- **Dove**: Oggi (`src/app/schermate/Oggi.tsx`, confronto `session.date === today()`). Passi: comincia la sessione alle 23:50; dopo mezzanotte conferma un esercizio, oppure finisci la lezione e tocca «Vai agli esercizi».
- **Che cosa si vede**: al primo tocco dopo mezzanotte la sessione sparisce e torna «Quanto tempo hai oggi?»; l'esito dell'esercizio appena fatto non si vede. Il giorno non viene segnato, né per ieri né per oggi: la serie si può interrompere.
- **Perché è sbagliato**: la sessione è stata fatta; «un giorno conta se Andrea completa la sessione di Oggi» (specifica, sezione 9), ma dopo mezzanotte non si può più completare.
- **Diffusione**: ogni sessione che passa la mezzanotte. I tentativi restano nel registro.
- **Stato**: aperto.

### D08-05 — Un backup rovinato cancella i dati del telefono, e a volte l'app non si apre più (A)

- **Dove**: Tu → Backup → «Importa» e «Unisci» (`replaceAll` in `store.ts`, `readBackupFile` e `mergeData`). Dispositivo con 5 tentativi, 1 lezione finita, 1 giorno.
- **Che cosa si vede**:
  - file con un tentativo senza identificatore (o una lezione senza codice): «Sostituisci» non dice niente, ma nell'archivio resta 1 tentativo su 5; con «Unisci» ne restano 3 su 5 (due tentativi del telefono cancellati). Nessun messaggio.
  - file con una data illeggibile in un tentativo, o un controllo «Lo so già» senza abilità: «Dati importati» (o «Dati uniti»), poi ogni sezione resta bianca, anche dopo la riapertura: non si arriva più a «Tu» per rimediare.
  - file con un tentativo senza data: «Dati importati», e dalla riapertura «Non riesco ad aprire i dati salvati».
  - file di Compasso senza la parte `data` o senza versione: accettato come backup vuoto («contiene 0 tentativi e 0 lezioni completate»); se si conferma, cancella tutto.
- **Perché è sbagliato**: il codice promette «o si sostituisce tutto, o niente», ma l'errore a metà dell'elenco non annulla la transazione, che si chiude con la cancellazione già fatta. E nessuno controlla che le righe del file siano leggibili prima di scriverle.
- **Diffusione**: solo con un file rovinato in quel modo (un file troncato, vuoto o di un'altra app viene invece rifiutato bene).
- **Stato**: aperto.

### D08-06 — Due schede aperte: una lezione completata torna «da finire» (A)

- **Dove**: stessa lezione aperta in due schede (`save` in `LessonView.tsx`). Passi: scheda A al tratto 2; scheda B finisce la lezione; in A tocca «Continua».
- **Che cosa si vede**: salvato `reached: 3, completed: false`; alla riapertura «Lezioni completate: 0».
- **Perché è sbagliato**: A salva il punto della lezione come lo ricordava all'apertura, sopra quello più avanzato di B. L'unione dei backup invece tiene il punto più avanti.
- **Diffusione**: solo con due schede (nell'app installata sull'iPhone la finestra è una sola). I tentativi, che sono righe separate, non si perdono. Senza IndexedDB (ripiego su localStorage) si perdono anche i tentativi: 3 esercizi in una scheda e 1 nell'altra, salvato solo l'ultimo.
- **Stato**: aperto.

### D08-07 — App lasciata aperta fino al giorno dopo: «Inizia la sessione» non risponde (B)

- **Dove**: Oggi. Passi: la sera lascia l'app aperta su «Oggi»; la mattina riaprila (l'app installata su iPhone resta sospesa, non si chiude) e tocca «Inizia la sessione».
- **Che cosa si vede**: non succede niente, quante volte si voglia; anche toccare «Oggi» nella barra non cambia niente. Bisogna passare da un'altra sezione e tornare. Se la sera la sessione era finita, la mattina si vede ancora «Sessione completata» di ieri.
- **Perché è sbagliato**: la data si legge solo quando la schermata si ridisegna; il pulsante crea una sessione con la data di ieri, che viene subito scartata.
- **Diffusione**: ogni volta che l'app resta aperta oltre la mezzanotte su «Oggi».
- **Stato**: aperto.

### D08-08 — «Lo so già» si supera sbagliando quanto si vuole (B)

- **Dove**: Esercizi → «Lo so già» (`Practice.tsx`, `ExerciseSeries.tsx`). Passi: nel controllo di V1.M01, dopo ogni risposta tocca «Esercizio simile» invece di «Avanti».
- **Che cosa si vede**: «Controllo superato. Giuste 4 su 10», tutte e quattro sul primo esercizio (vero o falso, risposto sempre «Vero»); gli altri quattro lasciati in bianco. Le nove abilità diventano «consolidato» e Oggi salta le nove lezioni del modulo.
- **Perché è sbagliato**: il controllo è di 5 esercizi con 4 giuste; gli esercizi simili si aggiungono al conto invece di restarne fuori.
- **Diffusione**: tutti i moduli.
- **Stato**: aperto.

### D08-09 — Una simulazione già consegnata si riscrive da sola se la prova è aperta anche in un'altra scheda (A)

- **Dove**: Test, simulazione del TOL aperta in due schede (`handIn` e `save` in `Simulazione.tsx`). È il problema noto «vale l'ultima che salva», ma più grave di come è descritto.
- **Che cosa si vede**: scheda A consegna, 25 punti. La scheda B, dimenticata aperta sulla stessa prova senza risposte, dopo pochi secondi rimette la prova «in corso» nell'archivio e a tempo scaduto la consegna da sola: il risultato diventa 0 punti, anche riaprendo la scheda A.
- **Perché è sbagliato**: «Dopo la consegna non si cambia più niente» (testo dell'app). B guarda i tentativi che ricordava all'apertura, non quelli salvati, e riscrive le 25 righe con lo stesso codice.
- **Diffusione**: solo con due schede (versione PC, o Safari con due pannelli).
- **Stato**: aperto.

### D08-10 — Le tabelle delle lezioni non hanno righe né spazi: i numeri di due colonne si leggono attaccati (B)

- **Dove**: tutte le 31 tabelle delle lezioni; manca lo stile delle tabelle dentro `.rich` in `styles.css` (resta quello del browser: 1 px di margine, nessuna linea).
- **Che cosa si vede**: a 414 px in 20 tabelle su 31 due colonne stanno a circa 4 px l'una dall'altra. `V1.M09.L01`: «2 ≈ 2,5937 ≈ 2,7048 ≈ 2,7169» sembra una catena di uguaglianze approssimate (sono i valori per n = 1, 10, 100, 1000); «1 ½ ¼» si legge «1½». `V1.M14.L01`: «0,35 35%». `V1.M06.L02`: «Δ > 0 x < x₁ ∨ x > x₂ x₁ < x < x₂», la tabella che riassume le disequazioni di secondo grado. Le intestazioni sono centrate e i valori a sinistra.
- **Perché è sbagliato**: si leggono numeri e formule che non esistono.
- **Diffusione**: 31 tabelle, 25 lezioni circa; una sola correzione nel CSS.
- **Stato**: aperto.

### D08-11 — Formule lunghe tagliate senza nessun segno: la parte che si vede sembra finita, a volte è falsa (B)

- **Dove**: formule a centro pagina (`.formula-display`) su iPhone XR. Lezioni: 108 scorrono di lato, in 30 nessun simbolo è tagliato al bordo. Soluzioni degli esercizi: 110 formule in 932 esercizi (39 generatori), 34 sembrano finite.
- **Che cosa si vede**: `V1.M04.L03`: «(3a + 2b)(3a − 2b) = (3a)² − (2b)² = 9a²» (manca «− 4b²»). `V1.M04.L10`: condizione «x ≠ 0» (mancano «x ≠ 1, x ≠ −1»). `V1.M10.L10`: «cos x = ½» senza le soluzioni. `V1.M11.L10`: manca «V = B · h». `V1.M10.L06`: manca la tangente. `V1.M12.A05.g1` livello 3, seme 1001: una sola delle due tangenti.
- **Perché è sbagliato**: far scorrere è una scelta della specifica, ma niente dice che c'è altro (nessuna sfumatura, nessuna barra). Il problema noto cita solo le disequazioni fratte.
- **Diffusione**: 108 formule nelle lezioni, 39 generatori.
- **Stato**: aperto.

### D08-12 — Termini e teoremi sottolineati che, toccati, non aprono niente (B)

- **Dove**: rimandi `[[…]]`. Toccati tutti i 630 delle 124 lezioni: 149 non aprono niente (126 teoremi e 23 definizioni citati per codice), in 62 lezioni. In più non risponde nessun termine dentro la scheda del glossario, nelle flashcard (34 delle 124 provate ne hanno), nelle dimostrazioni e nelle soluzioni di 13 generatori di V1.M11, V1.M12 e V1.M14.
- **Che cosa si vede**: «Il motivo è una regola che conosci già (V1.M06.T01, terzo principio)»: il codice è sottolineato come un termine toccabile, ma toccandolo non succede niente e non si sa quale teorema sia.
- **Perché è sbagliato**: `loadGlossaryItem` conosce solo i termini del glossario, non i codici di teoremi e definizioni; fuori dalle lezioni nessuno ascolta il tocco. La specifica promette che un tocco apre la definizione.
- **Diffusione**: metà delle lezioni.
- **Stato**: aperto.

### D08-13 — L'avviso «Versione nuova disponibile» sposta la pagina sotto il dito (B)

- **Dove**: ogni schermata, anche durante un esercizio o la simulazione. L'avviso compare in cima da uno a pochi secondi dopo l'apertura o il ritorno all'app.
- **Che cosa si vede**: tutto scende di 139 px in Chrome e 112 px nel motore di Safari, che lo fa anche a pagina già scorsa. Le opzioni sono alte 56 px: chi sta toccando la terza ne prende un'altra, chi tocca «Conferma» sceglie un'opzione diversa. Nella simulazione l'avviso resta anche coperto in basso dalla barra del cronometro.
- **Perché è sbagliato**: può cambiare una risposta a una prova a tempo.
- **Diffusione**: a ogni pubblicazione, che in questo periodo sono molte al giorno.
- **Stato**: aperto.

### D08-14 — Su Safari «Riprova» non funziona mai (B)

- **Dove**: «Non riesco a caricare questa parte dell'app» → «Riprova» (`caricamento.tsx`, `ensureModules`). Succede se la rete manca prima che la copia per l'uso offline sia completa.
- **Che cosa si vede**: in WebKitGTK, tornata la rete, «Riprova» ridà lo stesso messaggio all'infinito, anche uscendo e rientrando; gli altri moduli si aprono. In Chrome invece funziona.
- **Perché è sbagliato**: il motore di Safari ricorda che quell'`import()` è fallito e non richiede più il file; bisogna chiudere e riaprire l'app, ma l'app non lo dice.
- **Diffusione**: prima apertura con rete debole. Da confermare sull'iPhone.
- **Stato**: aperto.

### D08-15 — Riordino: un doppio tocco su «Avanti» registra sbagliato un esercizio mai guardato (B)

- **Dove**: `V1.M11.A08.g1`, l'unico riordino. Passi: doppio tocco (150 ms) su «Avanti».
- **Che cosa si vede**: il secondo tocco cade su «Conferma» dell'esercizio nuovo, e l'ordine di partenza vale come risposta: tentativo «sbagliata» in 133 ms. È successo 11 volte su 48.
- **Perché è sbagliato**: finisce nel diario e abbassa la padronanza. Negli altri 144 generatori il secondo tocco non registra niente.
- **Diffusione**: un generatore.
- **Stato**: aperto.

### D08-16 — «Versione NaN» quando i dati sono di una versione più nuova (C)

- **Dove**: apertura con l'archivio di una versione futura (`openIndexedDbStore`).
- **Che cosa si vede**: «I dati salvati sono della versione NaN, ma questa app conosce solo fino alla versione 5». Il resto è giusto: i dati non si toccano. Con un backup della versione 6 il numero invece c'è.
- **Stato**: aperto.

### D08-17 — Durata delle lezioni diversa tra elenco e lezione (C)

- **Dove**: Oggi e Teoria mostrano la durata della scaletta, la lezione quella vera: diverse in 84 lezioni su 124, in media 3 minuti, al più 5 (`V1.M06.L03`: «15 min» e «circa 19 minuti»).
- **Stato**: aperto.

### D08-18 — Padronanza: segni di Markdown a vista e livello attaccato al titolo (C)

- **Dove**: Tu → «Per modulo, lezione e abilità», e l'esito di «Lo so già».
- **Che cosa si vede**: «disequazioni fratte con la tabella dei segni. \*\*Esiste\*\*: \`V1.M06.A04.g1\`.»; lo stesso in `V1.M04.A07`, e apici inversi in `V1.M09.A07`. Il livello della lezione è incollato al titolo («Segno di un prodotto▬▭▭ In apprendimento»).
- **Stato**: aperto.

### D08-19 — Scheda del glossario: non si chiude con Esc né con «indietro» (C)

- **Dove**: lezione, termine toccato (`GlossarySheet`).
- **Che cosa si vede**: Esc non fa niente; «indietro» del telefono lascia la lezione invece di chiudere la scheda; trascinando sul velo scorre la pagina dietro; con la tastiera il fuoco resta nella lezione e si arriva alla scheda solo dopo tutti i pulsanti che la precedono.
- **Stato**: aperto.

### D08-20 — Etichette e tastiera nella versione PC (C)

- **Che cosa si vede**: le opzioni fatte di una sola formula hanno il nome vuoto per il lettore di schermo (l'albero di accessibilità di Chrome dà «radio: »; lo segnala anche axe); le frecce non cambiano l'opzione scelta; in «Tu» il giro dei Tab passa da due campi invisibili (i file di «Importa» e «Unisci»); da «Esercizi» la barra delle sezioni arriva dopo 197 Tab, perché sta in fondo.
- **Stato**: aperto.

### D08-21 — In orizzontale si scrive senza vedere il campo (C)

- **Dove**: esercizi con risposta scritta, telefono ruotato (896 × 414). Dal campo alla fine della tastiera ci sono 561 px, lo spazio utile è 358.
- **Che cosa si vede**: toccando le ultime file di tasti, campo e anteprima sono fuori dallo schermo.
- **Stato**: aperto.

### D08-22 — Sotto i 400 px alcune formule e tabelle allargano tutta la pagina (C)

- **Dove**: a 375 px una lezione (`V1.M04.L05`, 23 px); a 320 px nove lezioni (`V1.M04.L05`, `V1.M06.L02`, `L05`, `V1.M12.L01`, `V1.M13.L03`, `L07`, `V1.M14.L01`, `L02`, `L05`) e `V1.M03.A01.g1` livello 3 seme 1001; a 414 px con il testo ingrandito del 30% sei lezioni.
- **Che cosa si vede**: la pagina scorre di lato e la barra in basso esce dallo schermo («Tu» tagliato).
- **Stato**: aperto. Su iPhone XR alla misura normale non succede mai.

### D08-23 — Ritocchi (C)

- Grafici: i punti sul bordo destro sono tagliati a metà con la lettera coperta (`V1.M08.L07`, `V1.M08.L09`, `V1.M10.L04`, `V1.M12.L03`); in `V1.M10.L05` le coordinate si leggono «−arcsin 1» e «arccos(−1)» invece di −π/2 e π.
- Lezioni: 70 volte, in 47 lezioni, un apostrofo o una parentesi resta a fine riga staccato dalla parola sottolineata («un' / incognita»).
- Suggerimento per gli insiemi, dentro Oggi: il punto finale va a capo da solo.
- Oggi: «Serie in corso…» è attaccata alla scheda sopra.
- **Stato**: aperto.

## Controllato e a posto (finora)

- Chiusura a metà di un esercizio: nessun tentativo a metà nel registro. Chrome ucciso 300 ms dopo «Non lo so»: il tentativo c'è (ucciso nello stesso istante, no: inevitabile).
- Dati delle versioni 1, 2, 3 e 4, creati con l'app vera di allora (ricompilata dai commit `d8f0813`, `43b19fa`, `c9327f8`, `455af77`) e poi aggiornata: tentativi, lezioni, giorni, ripassi e tema identici. Backup delle versioni 2, 3 e 4 importati e poi uniti due volte: nessun doppione, niente perso.
- Backup vuoto, troncato, non JSON, di un'altra app, della versione 6: rifiutati con un messaggio, dati intatti.
- Ora legale (28 marzo e 31 ottobre 2027) e orologio avanti di un mese e poi rimesso giusto: serie e giorni corretti.
- Doppio tocco su «Conferma»/«Non lo so» in tutte le 145 abilità, su flashcard, dimostrazioni, domande lampo, «Consegna»: sempre un solo tentativo.
- 263 testi strani in ogni esercizio con risposta scritta (92.576 prove): nessun blocco, nessuna eccezione visibile. 30 tasti in meno di due secondi con il processore sei volte più lento: tutti e nell'ordine.
- Simulazione: dieci prove intere fatte toccando lo schermo (tutte giuste, tutte sbagliate, tutte in bianco, 13 e 12, una giusta, una sbagliata, a caso con dubbi, tutte dubbio, risposta cambiata tre volte, saltando tra le domande): punteggio, contributo al TOL, tabella delle aree e strategia della penalità ricalcolati a parte, sempre uguali.
- Simulazione interrotta e ripresa (stessa domanda, stesse opzioni, cronometro andato avanti); tempo scaduto con l'app chiusa per tre giorni; tempo che finisce mentre si risponde; app chiusa a metà della consegna; orologio indietro di due ore; «Unisci» a metà prova: tutto corretto, sempre 25 righe.
- Senza rete, dopo una sola apertura: prima lezione di 15 moduli su 15, primo esercizio di 25 su 25, simulazione.
- Versione nuova durante una simulazione: risposte e cronometro restano; scaricamento interrotto: resta la versione vecchia intera; scheda rimasta alla versione vecchia: continua a funzionare.
- Aspetto a 414 px, chiaro e scuro: 45 schermate per tema guardate; 124 lezioni intere e 932 esercizi senza niente fuori schermo e senza formule in rosso. Guardate anche in orizzontale, a 320 px e con il testo al 130%, e dodici schermate nel motore di Safari.
- Contrasto misurato su 96 schermate nei due temi: nessuna coppia sotto il livello AA.
- Prestazioni con il processore quattro volte più lento: riapertura 0,25 s, esercizio nuovo 32 ms (massimo 139), lezione intera circa 1 s, simulazione pronta in 0,8 s. Con 20.000 tentativi (5,2 MB): apertura 1,3 s, esito di una risposta 0,06-0,18 s, «Tu» 0,13 s, esportazione 1,5 s, unione 3,2 s; il più lento è il diario, 1,5 s.
- Tocchi a caso per migliaia di passi, con testi a caso, ricariche, rete che va e viene, orologio che salta: nessuna schermata vuota, nessuna eccezione, tentativi mostrati uguali a quelli salvati.
