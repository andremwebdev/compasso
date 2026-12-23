# Controllo generale, parte 8 — App e dati: provare a romperla

Stato: in corso, fatto fino a: punto 1 (dati), quasi tutto il punto 3 (risposte). Mancano 2, 4, 5, 6, 7.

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

## Controllato e a posto (finora)

- Chiusura a metà di un esercizio: nessun tentativo a metà nel registro. Chrome ucciso 300 ms dopo «Non lo so»: il tentativo c'è (ucciso nello stesso istante, no: inevitabile).
- Dati delle versioni 1, 2, 3 e 4, creati con l'app vera di allora (ricompilata dai commit `d8f0813`, `43b19fa`, `c9327f8`, `455af77`) e poi aggiornata: tentativi, lezioni, giorni, ripassi e tema identici. Backup delle versioni 2, 3 e 4 importati e poi uniti due volte: nessun doppione, niente perso.
- Backup vuoto, troncato, non JSON, di un'altra app, della versione 6: rifiutati con un messaggio, dati intatti.
- Ora legale (28 marzo e 31 ottobre 2027) e orologio avanti di un mese e poi rimesso giusto: serie e giorni corretti.
- Doppio tocco su «Conferma»/«Non lo so» in tutte le 145 abilità, su flashcard, dimostrazioni, domande lampo, «Consegna»: sempre un solo tentativo.
- 263 testi strani in ogni esercizio con risposta scritta (92.576 prove): nessun blocco, nessuna eccezione visibile. 30 tasti in meno di due secondi con il processore sei volte più lento: tutti e nell'ordine.
