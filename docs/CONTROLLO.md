# Controllo generale del Volume 1 e della preparazione al TOL

Stato: chat 1-12 **fatte** (27 dicembre 2026). Dei 239 difetti delle chat 1-10 e dei 5 di Andrea sono corretti tutti quelli di gravità A e tutti i B che non aspettano una risposta di Andrea (ne restano 5, più 78 righe C). L'elenco unico, con gravità rivista, stato e domande per Andrea, è in `docs/controllo/RIEPILOGO.md`. Serve a trovare falle, bug e parti deboli prima di considerare finiti il Volume 1 e la preparazione al TOL.

## 1. Perché serve

- Ogni generatore è stato controllato solo dalla chat che l'ha scritto: un testo capito male può essere stato ricalcolato male allo stesso modo. L'unica revisione separata (`docs/REVISIONE.md`) è di prima del Volume 1.
- Gli script che ricalcolavano le risposte non sono nel repository.
- L'app non risulta ancora provata su un iPhone vero.
- In alcune aree la simulazione pesca da poche abilità.

## 2. Regole del controllo

1. **Prima si cerca, poi si corregge.** Le chat 1-10 non cambiano generatori, lezioni né app: scrivono i difetti. Le correzioni sono delle chat 11-13. Unica eccezione: gli script e i test nuovi che servono a cercare.
2. **Ogni chat scrive nel suo file**, `docs/controllo/parte-NN.md` (NN = numero della chat), così più chat possono lavorare insieme senza pestarsi i piedi. In questo file ognuna cambia solo la propria riga della tabella.
3. **Un sospetto non è un difetto**: si scrive solo dopo averlo riprodotto e ricontrollato per un'altra strada. I sospetti non risolti vanno in fondo al file, a parte.
4. **I «Problemi noti» di `STATO.md` non si risegnalano**, salvo che siano più gravi di come sono descritti.
5. Trovare pochi difetti è un risultato valido: non si gonfiano le liste. Si dichiara sempre **che cosa non è stato controllato**.

Formato di un difetto:

| Campo | Contenuto |
| --- | --- |
| Codice del difetto | `D{NN}-{numero}`, per esempio `D02-07` (settimo difetto della chat 2) |
| Dove | generatore, livello e seme; oppure lezione e punto; oppure schermata e passi per rifarlo |
| Che cosa si vede | citazione breve |
| Perché è sbagliato | con il conto giusto, se è matematica |
| Gravità | **A** = matematica sbagliata, risposta giusta rifiutata, progressi persi; **B** = confonde, insegna male, opzione che si scarta senza sapere niente; **C** = estetica, lingua |
| Quanto è diffuso | un caso, un livello, tutto il generatore, più generatori |
| Stato | aperto, corretto (con il commit), non è un difetto (con il motivo) |

## 3. Piano

Tutte le chat con **Claude Opus 5.6**, ognuna in una chat nuova del Progetto Compasso.

| # | Chat | Impegno | Dopo | Stato |
| --- | --- | --- | --- | --- |
| 1 | Setaccio automatico dei generatori e script di esportazione | alto | — | fatta: 28 difetti (A 2, B 14, C 12) |
| 2 | Matematica alla cieca, V1.M01-M05 | max | 1 | fatta: 34 difetti (A 4, B 14, C 16) |
| 3 | Matematica alla cieca, V1.M06-M10 | max | 1 | fatta: 29 difetti (A 3, B 20, C 6) |
| 4 | Matematica alla cieca, V1.M11-M15 | max | 1 | fatta: 32 difetti (A 2, B 11, C 19) |
| 5 | Lezioni, V1.M01-M05 | max | — | fatta: 25 difetti (A 1, B 11, C 13) |
| 6 | Lezioni, V1.M06-M10 | max | — | fatta: 27 difetti (A 4, B 16, C 7) |
| 7 | Lezioni, V1.M11-M15 | max | — | fatta: 18 difetti (A 1, B 11, C 6) |
| 8 | App e dati: provare a romperla | max | — | fatta: 23 difetti (A 7, B 8, C 8) |
| 9 | Uno studente finto per 60 giorni: Oggi, padronanza, ripasso | alto | — | fatta: 14 difetti (B 10, C 4), 3 domande |
| 10 | Confronto con il TOL vero (allegare i 5 file del Politecnico) | alto | 1 | fatta: 9 difetti (B 7, C 2), 2 domande |
| 11 | Riordino dei difetti e correzioni di gravità A | max | 1-10 | fatta: A 46 corretti su 46, più 9 tra B e C; 8 domande |
| 12 | Correzioni di gravità B | alto | 11 | fatta: 88 righe B corrette su 93, le altre 5 aspettano le domande 4-8 |
| 13 | Correzioni di gravità C, ricontrollo a campione e chiusura | alto | 12 | da fare |

**Ordine.** La 1 per prima. Le chat 2-10 sono indipendenti tra loro. La 11 solo quando le prime dieci sono finite.

**Chat in contemporanea.**

| Quando | Quali insieme |
| --- | --- |
| Mentre la 1 è in corso | 5, 6, 7, 8, 9 (non hanno bisogno del suo script) |
| Dopo la 1 | qualunque combinazione tra 2 e 10 |
| Mai insieme ad altre | 11, 12, 13: correggono il codice, una alla volta |

Sotto il messaggio di ognuna delle chat 2-10 c'è una **parte in più**: se la chat gira insieme a un'altra, si incolla in fondo al messaggio, nello stesso invio. La chat 1 non ne ha bisogno. Nelle chat in contemporanea la colonna «Stato» qui sopra non si aggiorna subito: lo stato è in cima al loro file in `docs/controllo/`, e la tabella la sistema la chat 11.

**Se una chat finisce la capacità a metà**, si incolla lo stesso messaggio in una chat nuova: riprende dal suo file in `docs/controllo/`. Vale anche per la 12, se i difetti B sono tanti.

**Nel frattempo, Andrea**: la prova sull'iPhone (lista in `STATO.md`) e due o tre simulazioni vere. I difetti trovati si scrivono in fondo al messaggio della chat 11, anche con parole semplici; se c'è, conviene copiare il codice nell'angolo dell'esercizio.

## 4. Messaggi da incollare

### Chat 1 — Setaccio automatico dei generatori e script di esportazione

Impegno: **alto**.

```
Compasso, controllo generale 1: setaccio automatico dei generatori.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 4, 5, 7 e 8.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-01.md esiste già, riprendi da dove si ferma. Nessun generatore cambia, i semi congelati restano identici.

Compito:
1. Uno script nel repository (con il comando scritto in REGOLE.md) che esporta gli esercizi come li vede Andrea: testo, opzioni, risposta giusta, sbagliate con il loro errore, passaggi, indizi. Si scelgono per codice, livello e seme. Un'opzione nasconde tutto tranne il testo e le opzioni mescolate: serve alle chat 2, 3, 4 e 10 per risolverli alla cieca. Fallo per primo e salvalo subito.
2. Un setaccio su tutti i generatori del Volume 1, tutti i livelli, almeno 300 semi ciascuno. Cerca: opzioni uguali o equivalenti; risposta giusta riconoscibile senza fare i conti (posizione, lunghezza, forma diversa dalle altre); testi quasi identici troppo frequenti; numeri brutti o irreali nei problemi con testo; formule che non si disegnano; italiano sbagliato (articoli, singolari e plurali); livelli 4 e 5 non più difficili del 3.
3. Genera 200 simulazioni del TOL: abilità ed esercizi ripetuti nella stessa prova e tra prove diverse, distribuzione per aree, posizione della giusta, qualità delle opzioni.
4. Prova i test: introduci di nascosto, uno alla volta e senza salvarli, una ventina di errori realistici in generatori diversi (un segno, un estremo incluso, una formula) e guarda se i test esistenti li scoprono. Scrivi quali tipi di errore passano inosservati.
5. Ricontrolla a mano ogni sospetto prima di scriverlo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-01.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici. Test verdi su GitHub. Questa chat aggiorna anche STATO.md.
```

### Chat 2 — Matematica alla cieca, V1.M01-M05

Impegno: **max**.

```
Compasso, controllo generale 2: matematica alla cieca, V1.M01-M05.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 4, 5 e 7.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-02.md esiste già, riprendi da dove si ferma.

Compito: controlla tutti i generatori di V1.M01-M05 come farebbe un professore che non ha mai visto l'app. Non aprire il codice di un generatore prima di aver risolto i suoi esercizi.
1. Con lo script della chat 1 esporta alla cieca, per ogni generatore, 1 esercizio di livello 1, 2 di livello 2 e 3 di ogni livello dal 3 in su. Usa semi sopra il 1000: quelli bassi sono già stati provati da chi ha scritto i generatori.
2. Risolvi ogni esercizio partendo solo dal testo mostrato e scrivi le tue risposte in un file PRIMA di vedere quelle giuste. Dove aiuta usa sympy, ma traducendo tu il testo, senza riusare codice del repository.
3. Confronta. Per ogni differenza stabilisci chi ha ragione con una seconda strada.
4. Poi leggi soluzione, indizi e spiegazione degli errori: passaggi falsi o saltati, indizi che svelano la risposta o portano fuori strada, errore dichiarato che non corrisponde davvero a quella risposta sbagliata.
5. Cerca i testi ambigui: due letture sensate con risposte diverse, dati mancanti, più di un'opzione vera, condizioni non dette.
6. Prova a scrivere la risposta giusta in altri modi corretti (frazione o decimale, ordine diverso, forma equivalente): non deve essere rifiutata senza motivo. Prova anche risposte quasi giuste: non devono essere accettate.
7. Dove trovi un difetto, cerca lo stesso difetto negli altri generatori del gruppo.
Attenzione particolare a: logica e insiemi con frasi in italiano, percentuali, condizioni di esistenza, valore assoluto.
Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-02.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-02.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-02.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Se lo script di esportazione della chat 1 ha un difetto, non correggerlo nel repository: usane una copia tua fuori dal repository e scrivi il difetto nel tuo file.
```

### Chat 3 — Matematica alla cieca, V1.M06-M10

Impegno: **max**.

```
Compasso, controllo generale 3: matematica alla cieca, V1.M06-M10.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 4, 5 e 7.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-03.md esiste già, riprendi da dove si ferma.

Compito: controlla tutti i generatori di V1.M06-M10 come farebbe un professore che non ha mai visto l'app. Non aprire il codice di un generatore prima di aver risolto i suoi esercizi.
1. Con lo script della chat 1 esporta alla cieca, per ogni generatore, 1 esercizio di livello 1, 2 di livello 2 e 3 di ogni livello dal 3 in su. Usa semi sopra il 1000: quelli bassi sono già stati provati da chi ha scritto i generatori.
2. Risolvi ogni esercizio partendo solo dal testo mostrato e scrivi le tue risposte in un file PRIMA di vedere quelle giuste. Dove aiuta usa sympy, ma traducendo tu il testo, senza riusare codice del repository.
3. Confronta. Per ogni differenza stabilisci chi ha ragione con una seconda strada.
4. Poi leggi soluzione, indizi e spiegazione degli errori: passaggi falsi o saltati, indizi che svelano la risposta o portano fuori strada, errore dichiarato che non corrisponde davvero a quella risposta sbagliata.
5. Cerca i testi ambigui: due letture sensate con risposte diverse, dati mancanti, più di un'opzione vera, condizioni non dette.
6. Prova a scrivere la risposta giusta in altri modi corretti (frazione o decimale, ordine diverso, forma equivalente): non deve essere rifiutata senza motivo. Prova anche risposte quasi giuste: non devono essere accettate.
7. Dove trovi un difetto, cerca lo stesso difetto negli altri generatori del gruppo.
Attenzione particolare a: estremi inclusi o esclusi, domini, basi tra 0 e 1, soluzioni periodiche contate due volte o perse, gradi e radianti.
Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-03.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-03.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-03.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Se lo script di esportazione della chat 1 ha un difetto, non correggerlo nel repository: usane una copia tua fuori dal repository e scrivi il difetto nel tuo file.
```

### Chat 4 — Matematica alla cieca, V1.M11-M15

Impegno: **max**.

```
Compasso, controllo generale 4: matematica alla cieca, V1.M11-M15.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 4, 5 e 7.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-04.md esiste già, riprendi da dove si ferma.

Compito: controlla tutti i generatori di V1.M11-M15 come farebbe un professore che non ha mai visto l'app. Non aprire il codice di un generatore prima di aver risolto i suoi esercizi.
1. Con lo script della chat 1 esporta alla cieca, per ogni generatore, 1 esercizio di livello 1, 2 di livello 2 e 3 di ogni livello dal 3 in su. Usa semi sopra il 1000: quelli bassi sono già stati provati da chi ha scritto i generatori.
2. Risolvi ogni esercizio partendo solo dal testo mostrato e scrivi le tue risposte in un file PRIMA di vedere quelle giuste. Dove aiuta usa sympy, ma traducendo tu il testo, senza riusare codice del repository.
3. Confronta. Per ogni differenza stabilisci chi ha ragione con una seconda strada.
4. Poi leggi soluzione, indizi e spiegazione degli errori: passaggi falsi o saltati, indizi che svelano la risposta o portano fuori strada, errore dichiarato che non corrisponde davvero a quella risposta sbagliata.
5. Cerca i testi ambigui: due letture sensate con risposte diverse, dati mancanti, più di un'opzione vera, condizioni non dette.
6. Prova a scrivere la risposta giusta in altri modi corretti (frazione o decimale, ordine diverso, forma equivalente): non deve essere rifiutata senza motivo. Prova anche risposte quasi giuste: non devono essere accettate.
7. Dove trovi un difetto, cerca lo stesso difetto negli altri generatori del gruppo.
Attenzione particolare a: figure impossibili o ambigue, casi contati due volte nel calcolo combinatorio, probabilità con testi interpretabili in due modi, e i dieci composti di V1.M15, che sono i più complessi: per quelli usa 6 esercizi di livello 4 e 6 di livello 5, e controlla che il passaggio indicato come punto dell'errore sia quello vero.
Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-04.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-04.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-04.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Se lo script di esportazione della chat 1 ha un difetto, non correggerlo nel repository: usane una copia tua fuori dal repository e scrivi il difetto nel tuo file.
```

### Chat 5 — Lezioni, V1.M01-M05

Impegno: **max**.

```
Compasso, controllo generale 5: lezioni di V1.M01-M05.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Da REGOLE.md soprattutto «Come scrivere una lezione»; da docs/SCALETTE.md le scalette di V1.M01-M05.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-05.md esiste già, riprendi da dove si ferma.

Compito: leggi per intero tutte le lezioni di V1.M01-M05, da due punti di vista.
1. Come matematico: definizioni ed enunciati falsi o senza un'ipotesi, dimostrazioni con un buco, esempi con il conto sbagliato (rifalli tutti), figure e grafici che non corrispondono al testo, domande lampo con la risposta sbagliata o con due risposte difendibili.
2. Come Andrea, che studia da solo: termini usati prima di essere spiegati, passaggi saltati, spiegazioni che dicono la regola ma non il perché, lezioni troppo dense o troppo povere, metodo della lezione diverso da quello delle soluzioni degli esercizi.
3. Copertura: ogni cosa chiesta dai generatori del modulo, compreso il livello 4, deve essere spiegata nella sua lezione o in un prerequisito. Elenca quello che manca.
4. Collegamenti: rimandi [[...]] che portano nel posto sbagliato, notazioni diverse per la stessa cosa tra una lezione e l'altra.
Le proposte di stile senza un problema vero non sono difetti: lasciale fuori. Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-05.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-05.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-05.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
```

### Chat 6 — Lezioni, V1.M06-M10

Impegno: **max**.

```
Compasso, controllo generale 6: lezioni di V1.M06-M10.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Da REGOLE.md soprattutto «Come scrivere una lezione»; da docs/SCALETTE.md le scalette di V1.M06-M10.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-06.md esiste già, riprendi da dove si ferma.

Compito: leggi per intero tutte le lezioni di V1.M06-M10, da due punti di vista.
1. Come matematico: definizioni ed enunciati falsi o senza un'ipotesi, dimostrazioni con un buco, esempi con il conto sbagliato (rifalli tutti), figure e grafici che non corrispondono al testo, domande lampo con la risposta sbagliata o con due risposte difendibili.
2. Come Andrea, che studia da solo: termini usati prima di essere spiegati, passaggi saltati, spiegazioni che dicono la regola ma non il perché, lezioni troppo dense o troppo povere, metodo della lezione diverso da quello delle soluzioni degli esercizi.
3. Copertura: ogni cosa chiesta dai generatori del modulo, compreso il livello 4, deve essere spiegata nella sua lezione o in un prerequisito. Elenca quello che manca.
4. Collegamenti: rimandi [[...]] che portano nel posto sbagliato, notazioni diverse per la stessa cosa tra una lezione e l'altra.
Le proposte di stile senza un problema vero non sono difetti: lasciale fuori. Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-06.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-06.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-06.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
```

### Chat 7 — Lezioni, V1.M11-M15

Impegno: **max**.

```
Compasso, controllo generale 7: lezioni di V1.M11-M15.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Da REGOLE.md soprattutto «Come scrivere una lezione»; da docs/SCALETTE.md le scalette di V1.M11-M15.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-07.md esiste già, riprendi da dove si ferma.

Compito: leggi per intero tutte le lezioni di V1.M11-M15, da due punti di vista.
1. Come matematico: definizioni ed enunciati falsi o senza un'ipotesi, dimostrazioni con un buco, esempi con il conto sbagliato (rifalli tutti), figure e grafici che non corrispondono al testo, domande lampo con la risposta sbagliata o con due risposte difendibili.
2. Come Andrea, che studia da solo: termini usati prima di essere spiegati, passaggi saltati, spiegazioni che dicono la regola ma non il perché, lezioni troppo dense o troppo povere, metodo della lezione diverso da quello delle soluzioni degli esercizi.
3. Copertura: ogni cosa chiesta dai generatori del modulo, compreso il livello 4, deve essere spiegata nella sua lezione o in un prerequisito. Elenca quello che manca.
4. Collegamenti: rimandi [[...]] che portano nel posto sbagliato, notazioni diverse per la stessa cosa tra una lezione e l'altra.
Le proposte di stile senza un problema vero non sono difetti: lasciale fuori. Salva dopo ogni modulo.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-07.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-07.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-07.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
```

### Chat 8 — App e dati: provare a romperla

Impegno: **max**.

```
Compasso, controllo generale 8: app e dati, provare a romperla.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 3, 7, 8, 9 e 12.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-08.md esiste già, riprendi da dove si ferma.

Compito: usa l'app in Chrome con misure e tocco da iPhone XR e prova a romperla. Non limitarti a leggere il codice: riproduci ogni difetto.
1. Dati: progressi persi o doppi. Chiusura a metà di un esercizio, due schede aperte insieme, memoria piena o negata, orologio spostato avanti e indietro, cambio di giorno e di ora legale, backup importato due volte, rovinato, vecchio (versioni 1, 2 e 3 dei dati) o di una versione futura.
2. Simulazione del TOL: interrotta e ripresa, tempo scaduto con l'app chiusa, risposta cambiata, consegna doppia, punteggio ricalcolato a mano su dieci prove diverse, comprese tutte giuste, tutte sbagliate e tutte in bianco.
3. Risposte: testi vuoti, lunghissimi, incompleti, simboli strani, tasti premuti in fretta, doppio tocco su «Controlla». L'app non deve mai bloccarsi, né contare due tentativi.
4. Offline e aggiornamento: prima apertura, modulo mai aperto, versione nuova arrivata durante un esercizio o una simulazione.
5. Aspetto: tutte le schermate in chiaro e in scuro, schermo stretto, testo ingrandito, formule e tabelle lunghe, telefono in orizzontale. Guarda davvero le immagini delle schermate.
6. Accessibilità di base: contrasto, etichette dei pulsanti, uso con la sola tastiera nella versione PC.
7. Prestazioni: tempo di apertura e di creazione di un esercizio con il processore rallentato; registro con 20.000 tentativi.
Alla fine scrivi quali prove si possono fare solo su un iPhone vero, come elenco breve per Andrea.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-08.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-08.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-08.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Le prove e gli script che vuoi tenere vanno in file nuovi tuoi (nome che comincia con controllo-08). I difetti si provano su copie: non salvare modifiche all'app.
```

### Chat 9 — Uno studente finto per 60 giorni: Oggi, padronanza, ripasso

Impegno: **alto**.

```
Compasso, controllo generale 9: uno studente finto per 60 giorni.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 3 e 9.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-09.md esiste già, riprendi da dove si ferma.

Compito: uno script nel repository che simula studenti finti usando le funzioni vere dell'app (non copie), giorno per giorno per 60 giorni: sessioni di Oggi, tentativi, padronanza, ripasso, difficoltà automatica.
1. Almeno sei studenti: bravo e costante; principiante; uno che sbaglia sempre lo stesso tipo di errore; uno che salta dieci giorni; uno che usa «Lo so già» su metà dei moduli; uno che si prepara al TOL in quattro settimane.
2. Guarda che cosa propone Oggi ogni giorno: esercizi ripetuti, abilità mai riproposte o riproposte sempre, ripasso che si accumula senza fine, durata diversa da quella scelta, difficoltà che resta bloccata in alto o in basso, livello 4 mai raggiunto o raggiunto troppo presto, composti proposti prima della loro lezione, giorni vuoti.
3. La padronanza dice la verità? Confronta il livello mostrato in Tu con la bravura vera dello studente finto: quante volte dice «padroneggiato» a chi sbaglia spesso, e viceversa.
4. Fine del programma: che cosa succede quando le lezioni disponibili sono finite.
5. Distingui i difetti rispetto alla specifica dalle debolezze della specifica stessa: le seconde diventano domande per Andrea, con opzioni e conseguenze.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-09.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-09.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-09.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Lo script dello studente finto va in un file nuovo tuo (nome che comincia con controllo-09). Il comando per lanciarlo scrivilo nel tuo file dei difetti, non in REGOLE.md né in package.json.
```

### Chat 10 — Confronto con il TOL vero (allegare i 5 file del Politecnico)

Impegno: **alto**.

```
Compasso, controllo generale 10: confronto con il TOL vero.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Dalla specifica: sezioni 7 e 8. In allegato: i due Test di autovalutazione del Politecnico con le soluzioni e il Politest di matematica.
Se gli allegati non ci sono, fermati e chiedili.

Regola: cerca i difetti, NON correggerli. Se docs/controllo/parte-10.md esiste già, riprendi da dove si ferma. Non copiare i quesiti degli allegati nel repository: citali con il loro numero.

Compito:
1. Copertura: per ogni quesito di matematica, logica e statistica degli allegati, quale generatore e livello allena la stessa cosa? Classificalo: coperto, coperto in parte, scoperto. Elenca gli argomenti scoperti in ordine di frequenza.
2. Difficoltà: con lo script della chat 1 esporta alla cieca cinque simulazioni dell'app, risolvile e confrontale con i quesiti ufficiali per numero di passaggi, tempo, conti richiesti e idee da avere. Il livello 4 è più facile, uguale o più difficile del vero? Per quali aree?
3. Stile: che cosa farebbe riconoscere subito un quesito dell'app in mezzo a quelli ufficiali (testi rigidi, frasi ripetute, opzioni troppo regolari)?
4. Trucchi: risolvi le cinque simulazioni una seconda volta scegliendo solo in base alla forma delle opzioni, senza matematica. Se il punteggio supera nettamente il caso, spiega quali indizi lo permettono.
5. Composizione della simulazione: controlla sul sito del Politecnico numero di quesiti, tempo, punteggio e date delle prossime finestre; confronta con la specifica.
6. Proponi al massimo dieci aggiunte, in ordine di utilità per il punteggio, ognuna con il costo in chat.

Prima di ogni push fai git pull --rebase: altre chat possono lavorare insieme a te. Non toccare STATO.md: aggiorna solo la tua riga in docs/CONTROLLO.md.

Finito quando: docs/controllo/parte-10.md è su GitHub, con in cima che cosa hai controllato e che cosa no. In chat: quanti difetti per gravità e i cinque peggiori, spiegati in parole semplici.
```

**Parte in più, solo se gira insieme ad altre chat** (da incollare in fondo al messaggio):

```
Questa chat lavora in contemporanea con altre sullo stesso repository. Queste regole valgono più di quelle scritte sopra e delle istruzioni del Progetto, dove dicono altro:
- Scrivi solo in docs/controllo/parte-10.md e in file nuovi tuoi. Non modificare nessun altro file, nemmeno STATO.md, REGOLE.md e docs/CONTROLLO.md: la tua riga della tabella la aggiorna la chat 11.
- In cima a docs/controllo/parte-10.md tieni una riga «Stato: in corso, fatto fino a …» oppure «Stato: finita».
- Lavora sul ramo principale. Prima di ogni push fai git pull --rebase; se il push viene rifiutato, ripeti pull e push. Mai push forzati, mai annullare o cambiare commit di altre chat.
- Se il controllo su GitHub del tuo commit risulta «annullato», è perché un'altra chat ha salvato dopo di te: guarda l'ultimo controllo del ramo. Se è rosso per un file non tuo, scrivilo nella risposta e non correggerlo.
- Se lo script di esportazione della chat 1 ha un difetto, non correggerlo nel repository: usane una copia tua fuori dal repository e scrivi il difetto nel tuo file.
```

### Chat 11 — Riordino dei difetti e correzioni di gravità A

Impegno: **max**.

```
Compasso, controllo generale 11: riordino dei difetti e correzioni di gravità A.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), REGOLE.md e STATO.md («Problemi noti»). Poi tutti i file di docs/controllo/. Dalla specifica: le sezioni che servono ai difetti da correggere.
Se manca il file di una delle chat 1-10, o in cima dice «in corso», dillo in cima alla risposta e vai avanti con gli altri.
Le chat fatte in contemporanea non hanno aggiornato la tabella di docs/CONTROLLO.md: sistema tu le righe 1-10 guardando lo stato in cima ai loro file.

Compito:
1. Crea docs/controllo/RIEPILOGO.md: tutti i difetti in un elenco unico, senza doppioni, con gravità rivista, causa comune se c'è, e stato. Aggiungi quelli scritti da Andrea in fondo a questo messaggio. Salvalo prima di correggere.
2. Correggi tutti i difetti di gravità A, uno alla volta: prima riproduci, poi un test che fallisce, poi la correzione, poi il test verde. Se la causa è comune, correggi la causa.
3. Un difetto che non riesci a riprodurre non si corregge: segnalo «non riprodotto».
4. Se una correzione cambia dei semi congelati, aggiorna solo quelli coinvolti e scrivi quali e perché. I progressi già salvati non si perdono mai.
5. Le correzioni che cambiano la specifica o il modo di studiare diventano domande per Andrea, con opzioni e conseguenze.
Fai commit e push dopo ogni correzione.

Finito quando: nessun difetto A aperto (oppure motivo scritto), test verdi in locale e su GitHub, RIEPILOGO.md, STATO.md e la riga 11 di docs/CONTROLLO.md aggiornati. In chat: che cosa era sbagliato in parole semplici, le domande per me e quanti difetti B e C restano.

Difetti trovati da Andrea (vuoto se non ce ne sono):
```

### Chat 12 — Correzioni di gravità B

Impegno: **alto**.

```
Compasso, controllo generale 12: correzioni di gravità B.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), docs/controllo/RIEPILOGO.md, REGOLE.md e STATO.md. Dalla specifica: le sezioni che servono ai difetti da correggere.

Compito: correggi i difetti B ancora aperti, cominciando da quelli che toccano più esercizi e da quelli della simulazione del TOL.
- Prima riproduci, poi un test dove si può (per i testi e le lezioni basta la verifica automatica), poi la correzione.
- Raggruppa per causa: meglio correggere uno strumento comune che dieci generatori.
- Se cambiano dei semi congelati, aggiorna solo quelli coinvolti e scrivi perché.
- Applica le risposte di Andrea alle domande della chat 11, se ci sono in STATO.md; quelle senza risposta restano ferme.
- Gli argomenti nuovi proposti dalla chat 10 non sono difetti: non aggiungerli qui.
Fai commit e push dopo ogni gruppo di correzioni. Se la capacità non basta, scrivi in RIEPILOGO.md dove sei arrivato: la chat dopo riprende con questo stesso messaggio.

Finito quando: nessun difetto B aperto (oppure motivo scritto), test verdi in locale e su GitHub, RIEPILOGO.md, STATO.md e la riga 12 di docs/CONTROLLO.md aggiornati. In chat: che cosa è cambiato per me e se devo rilanciare questo messaggio.
```

### Chat 13 — Correzioni di gravità C, ricontrollo a campione e chiusura

Impegno: **alto**.

```
Compasso, controllo generale 13: correzioni di gravità C, ricontrollo e chiusura.
Repository: andremwebdev/compasso. Leggi docs/CONTROLLO.md (sezioni 2 e 3), docs/controllo/RIEPILOGO.md, REGOLE.md e STATO.md. Dalla specifica: le sezioni che servono ai difetti da correggere.
Se RIEPILOGO.md ha ancora difetti A o B aperti senza motivo, fermati e dillo.

Compito:
1. Correggi i difetti C ancora aperti che costano poco; gli altri passano ai «Problemi noti» di STATO.md.
2. Ricontrolla le correzioni delle chat 11 e 12 senza fidarti: rifai i passi di ogni difetto A e di un terzo dei B, e risolvi alla cieca, con semi mai usati, 3 esercizi per livello di ogni generatore modificato.
3. Rilancia il setaccio della chat 1 e lo studente finto della chat 9, e confronta con i risultati di allora.
4. Una prova completa da studente in Chrome: una lezione, un esercizio per tipo di risposta, una sessione di Oggi, una simulazione, backup esportato e importato.
5. Porta in REGOLE.md le lezioni imparate: solo i controlli che avrebbero evitato i difetti trovati.
6. Giudizio finale in docs/controllo/RIEPILOGO.md: che cosa è solido, che cosa resta debole, che cosa non è mai stato controllato. Niente ottimismo di cortesia.

Finito quando: test verdi in locale e su GitHub; RIEPILOGO.md, STATO.md e la riga 13 di docs/CONTROLLO.md aggiornati. In chat: il giudizio finale in poche righe e se il Volume 1 e la preparazione al TOL si possono considerare finiti.
```
