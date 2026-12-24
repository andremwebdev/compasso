# Controllo generale, parte 9 — Uno studente finto per 60 giorni

Stato: **finita** (24 dicembre 2026). Difetti: **0 di gravità A, 10 di gravità B, 4 di gravità C**, più **3 domande per Andrea** sulla specifica. L'app non è stata cambiata.

**In breve.** Oggi non si inceppa mai e rispetta le regole di base. Ma dalla terza settimana, con 40 minuti al giorno, non mantiene quello che promette:

- metà dei «Punti deboli» è su lezioni mai fatte (D09-01);
- una flashcard segnata «Non la sapevo» torna dopo tre settimane, come una segnata «Subito» (D09-02);
- un'abilità appena studiata, che dovrebbe tornare il giorno dopo, torna dopo dodici (domanda 2);
- finite le lezioni, gli esercizi sono ogni giorno gli stessi 13, nello stesso ordine (D09-03);
- seguendo solo Oggi, il programma finisce tra il 28 aprile e il 17 giugno, mentre la prima finestra del TOL va dal 10 marzo al 29 maggio (domanda 1).

Versione provata: l'app del commit `9157bab`. Per rifare le prove, dalla cartella del repository:

| Comando | Che cosa fa |
| --- | --- |
| `node scripts/controllo-09-studente.mjs --difetti` | dice, difetto per difetto, «C'È» o «non si vede più» (un minuto) |
| `node scripts/controllo-09-studente.mjs` | tutti gli studenti: la tabella delle misure (circa 7 minuti) |
| `node scripts/controllo-09-studente.mjs medio --diario --semi 1` | che cosa ha proposto Oggi a uno studente, giorno per giorno |
| `node scripts/controllo-09-studente.mjs medio bravo --varianti studiate,sbagliate` | le stesse misure con una **variante**, cioè una modifica di prova all'app fatta solo in memoria |

## Come funziona lo studente finto

Usa la **schermata Oggi vera**, montata in una pagina finta: sceglie la durata, gira le flashcard, legge la lezione a tratti, risponde scrivendo o scegliendo, preme i pulsanti. Nessun conto dell'app è ricopiato. Di finto ci sono l'orologio, il caso (ripetibile: dipende da un numero di partenza, il seme) e lo studente, che è una formula. Ogni abilità ha una forza che sale con la lezione e con gli esercizi e cala con i giorni; da forza e livello viene la probabilità di rispondere giusto, che qui si chiama **bravura vera**.

| Nome nello script | Com'è |
| --- | --- |
| `bravo` | costante, capisce subito, dimentica piano |
| `principiante` | parte da poco, è lento, usa indizi e «Non lo so» |
| `errore-fisso` | bravo, ma sbaglia nove volte su dieci il meno davanti alla parentesi |
| `assente` | medio, salta i giorni 21-30 |
| `lo-so-gia` | usa «Lo so già» su V1.M01-M07 il primo giorno, poi studia |
| `tol` | bravo, 28 giorni da 60 minuti, cinque simulazioni, ogni tre giorni dieci esercizi «4 · TOL» |
| `medio`, `medio-20`, `medio-60` | medio, con 40, 20 e 60 minuti |
| `medio-domani` | medio, si ferma appena l'app dice che il tempo della lezione è finito |
| `curioso` | medio, a volte tocca «Torna alla lezione» dopo uno sbaglio |

## Che cosa è stato controllato

| Che cosa | Quanto | Esito |
| --- | --- | --- |
| Oggi, giorno per giorno | 11 studenti per 5 semi: 3.090 sessioni, 30.554 esercizi, 25.406 flashcard, 2.780 lezioni | tabella qui sotto |
| Giorni vuoti e blocchi | tutte le sessioni | nessuno: si arriva sempre alla chiusura |
| Livelli degli esercizi | tutti | sempre tra quelli che l'abilità ha |
| Composti prima della loro lezione | otto simulazioni lunghe (155-220 giorni), 3.964 composti | nessuno |
| Esercizi ripetuti | stesso testo e stesse opzioni | due in tutto nello stesso giorno; 0,7% in giorni diversi, un quarto dei quali da `V1.M13.A02`, livello 2 |
| Abilità mai riproposte | studiate da almeno due settimane e non più viste | dallo 0 al 7%; 16% dopo «Lo so già», 25% per `tol` |
| Durata | minuti veri contro minuti scelti | in media 19 con 20, tra 35 e 42 con 40, tra 47 e 50 con 60. Le più corte sono la prima sessione e quelle dopo una lezione lasciata a metà (minimo: il 38% del tempo scelto) |
| Dieci giorni di assenza | serie, giorni liberi, ritorno | serie giusta; al ritorno 29 abilità in scadenza (erano 22): nessuna valanga |
| Livello 4 | quando arriva e se riesce | dal giorno 8-10 con 40 o 60 minuti (22 per il principiante, 31 con 20 minuti); riesce tra il 65 e il 95% delle volte: non arriva troppo presto, ma è raro (domanda 1) |
| Padronanza | etichetta di Tu contro bravura vera | sezione più sotto |
| Fine del programma, «Lo so già» su tutti i moduli, altri binari | fino a 220 giorni | sezione più sotto, D09-03, D09-05 |
| Seconda strada | app compilata, in Chrome con misure da iPhone XR, con dati scritti a mano o importati da «Tu» | tutti i difetti rifatti lì, o ricontati generatore per generatore (D09-06) |

## Che cosa NON è stato controllato

- **Uno studente vero.** Che cosa propone l'app non dipende molto dalla formula; la bravura e i punti attesi sì. Servono a confrontare le scelte tra loro, non a prevedere un voto. Tra un seme e l'altro le percentuali ballano anche di venti punti.
- **I tempi veri**: un esercizio dura da 60 a 300 secondi secondo il livello, una flashcard 20, una lezione i minuti che dichiara.
- Etichetta «distrazione», dimostrazioni, schermata della simulazione (chat 8; qui le sue funzioni), esercizi scelti a mano.
- Sessioni interrotte a metà di una fase, mezzanotte, ora legale (chat 8).
- Lezioni dei Volumi 2 e 3 (non ci sono ancora) e un uso più lungo di 220 giorni.

## Che cosa propone Oggi in 60 giorni

Medie di cinque semi. **In scadenza** = da ripassare oggi o in ritardo. Le cose non ancora tornate contano fino all'ultimo giorno: le attese vere sono un po' più lunghe.

| | bravo | principiante | errore-fisso | assente | lo-so-gia | tol (28 giorni) | medio |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lezioni finite | 60 | 37 | 60 | 50 | 60 | 28 | 60 |
| Abilità in scadenza alla fine | 56 | 40 | 62 | 59 | 87 | 72 | 63 |
| Flashcard in scadenza alla fine | 230 | 154 | 228 | 192 | 453 | 108 | 231 |
| Giorni prima di rivedere un'abilità appena studiata (lezioni dal giorno 15) | 12 | 1,4 | 13 | 13 | 16 | — | 12 |
| Giorni prima di rivedere un'abilità sbagliata nel ripasso | 10 | 7 | 10 | 12 | 18 | — | 12 |
| Giorni prima di rivedere una flashcard «Non la sapevo» | 21 | 14 | 20 | 22 | 31 | — | 21 |
| … e una «Subito» | 21 | 13 | 21 | 24 | 32 | — | 21 |
| Punti deboli su lezioni mai fatte | 43% | 39% | 66% | 51% | 23% | 85% | 55% |
| Ripasso su lezioni mai fatte | 21% | 42% | 27% | 20% | 11% | 75% | 17% |
| Punti deboli su abilità riuscite le ultime tre volte | 47% | 28% | 27% | 28% | 35% | 12% | 30% |
| Esercizi di livello 4 in Oggi | 7,7% | 0,6% | 3,6% | 1,5% | 1,9% | 0% | 1,6% |

Il principiante rivede presto le abilità nuove perché le sue lezioni durano spesso due giorni, e nei giorni a metà Oggi gli ridà gli esercizi delle ultime lezioni.

## La padronanza dice la verità?

**In parte.** Riconosce bene chi non sa: «In apprendimento» riesce molto meno del resto. Ma tra «Consolidato» e «Padroneggiato» la bravura vera è quasi la stessa.

| Al giorno 60 (tol: 28), quanto riesce davvero il livello 3 | «Padroneggiato» | «Consolidato» | «In apprendimento» |
| --- | --- | --- | --- |
| bravo | 88% (31 abilità) | 85% (30) | 49% (15) |
| errore-fisso | 87% (22) | 85% (28) | 61% (30) |
| tol | 86% (13) | 76% (22) | 35% (66) |
| lo-so-gia | 78% (34) | 68% (51) | 46% (31) |
| assente | 71% (10) | 64% (28) | 36% (34) |
| medio | 68% (12) | 64% (32) | 40% (32) |
| principiante | 68% (3) | 60% (15) | 33% (38) |

- **«Padroneggiato» a chi sbaglia spesso** (almeno 3 volte su 10 al livello 3): quasi mai al bravo (1%), una volta su cinque dopo «Lo so già», **circa una su due** al medio (58%), al principiante (54%) e all'assente (51%).
- **Il contrario**: delle abilità che uno sa davvero (9 su 10 al livello 3), Tu non chiama «Padroneggiato» una quota tra il 41 e il 67%. Quasi tutte sono «Consolidato»: servono almeno sei risposte, e il ripasso ne chiede poche.
- **Il motivo è il tempo, non la formula.** Con una bravura ferma l'etichetta sarebbe onesta: a chi riesce 6 volte su 10 dice «Padroneggiato» 4 volte su 100, a chi riesce 9 su 10 lo dice 54. Sbaglia perché il ripasso arriva tardi e l'etichetta non cala per 60 giorni. Contando tutti i giorni, al medio sono false 34 etichette su 100; se dimenticasse la metà più piano sarebbero 16.
- Chiedere risposte giuste in almeno tre giorni diversi cambia poco (da 34 a 26 su 100). Far arrivare il ripasso in orario cambia molto (al giorno 60, da 55 a 11: domanda 2, scelta C). Per questo non c'è una domanda sulla formula.
- Si passa da «Nuovo» a «Padroneggiato» in una sera: bastano otto esercizi giusti di fila con «Automatica».

## Fine del programma

L'ultima lezione arriva dopo 125 sessioni (124 lezioni, una sola in due giorni). Da lì in poi:

- Oggi scrive «Nessuna lezione nuova da fare in questo binario: il suo tempo va agli esercizi» e propone ogni giorno lo stesso elenco (D09-03). Non suggerisce simulazioni né che cosa fare dopo.
- Il ripasso resta di 2 esercizi e 8 flashcard: dopo tre mesi sono ancora in scadenza tutte e 512 le flashcard e circa 90 abilità su 133.
- Il modulo V1.M15, che secondo `docs/COMPOSTI.md` (5.4) è l'indicatore «pronto per il TOL», dice «Consolidato» quando la geometria di V1.M11 riesce tra il 20 e il 37% delle volte al livello 4.
- Se si attiva «Analisi 1» o «Geometria e Algebra Lineare», che non hanno ancora lezioni, arrivano esercizi mai spiegati (D09-05).

## Difetti di gravità B

**Rispetto alla specifica.** Sei difetti sono contro quello che dice: D09-02, 04, 05, 07, 13 e 14. Negli altri otto la specifica non prevede il caso, ma la correzione non chiede una scelta ad Andrea. Dove la scelta c'è, è una delle tre domande in fondo.

### D09-01 — Un errore di segno, e Oggi propone limiti, logaritmi e rette mai spiegati (B)

- **Dove**: Oggi, «Punti deboli» e poi «Ripasso»; Tu → diario → «Allenati su questo». Causa: `eligibleGenerators` (`src/app/programma.ts`) trattiene solo i composti con la lezione non fatta; la usano `weakExercises` e `reviewContent` (`Oggi.tsx`) e `DiaryCard` (`Tu.tsx`).
- **Che cosa si vede**: nel registro c'è un solo errore, `CALC.MENO_PARENTESI` in `V1.M02.A01`. Aprendo 25 volte la fase «Punti deboli» escono 24 volte altre abilità mai fatte (funzioni, logaritmi, circonferenza) e una volta `V2.M03.A01`, «Limiti di successioni». «Allenati su questo», dodici volte: dodici abilità mai fatte, una è `V2.M09.A01` (integrali).
- **Perché è sbagliato**: la specifica (sezione 3) vuole «esercizi mirati sugli errori più frequenti», ma un logaritmo mai spiegato si sbaglia perché non si sa. E il giro si avvita: lo sbaglio mette nel diario altri errori (il 35% del diario nasce da lezioni mai fatte) e mette l'abilità nel ripasso, dove toglie il posto a quelle studiate. Lo stesso fa una simulazione del TOL fatta presto: per `tol` tre ripassi su quattro sono su cose mai viste.
- **Quanto è diffuso**: il 51% dei punti deboli e il 23% del ripasso, quasi un esercizio su cinque di tutto Oggi. Nelle 55 simulazioni i punti deboli vanno dal 7 al 99%. A `errore-fisso` arrivano in media 51 esercizi dai Volumi 2 e 3 in due mesi.
- **Prova di correzione** (variante `studiate`: la regola dei composti vale per tutti): zero esercizi mai spiegati. Al giorno 60 le abilità in scadenza scendono da 56 a 51 per il medio, da 53 a 35 per il bravo e da 43 a 21 per il principiante. A lui gli esercizi troppo difficili, quelli che gli riescono meno di quattro volte su dieci, passano dal 44 all'1%.
- **Rispetto alla specifica**: la regola è scritta solo per i composti (sezione 4). Correggendo, va allargata anche lì.
- **Stato**: aperto.

### D09-02 — Il voto dato a una flashcard non cambia quando torna (B)

- **Dove**: Oggi, «Ripasso». Causa: `dueCards` (`src/dati/flashcards.ts`) mette prima tutte le mai viste, poi le scadute dalla più vecchia: una sbagliata ieri va in fondo.
- **Che cosa si vede**: quattro lezioni fatte, ieri «Non la sapevo» su `V1.M01.D01`. Oggi passano prima le 15 mai viste; quella sbagliata è l'ultima, e con due esercizi in scadenza non esce.
- **Perché è sbagliato**: specifica, sezione 9: «Risposta sbagliata: l'intervallo riparte da capo».
- **Quanto è diffuso**: una lezione porta quattro flashcard nuove e la sessione da 40 minuti ne tiene otto. Dal decimo giorno la coda non si svuota più, e «Non la sapevo» e «Subito» tornano in media dopo **21 giorni tutte e due**.
- **Prova di correzione** (variante `sbagliate`: prima le «Non la sapevo», poi le nuove, poi le altre): le sbagliate tornano il giorno dopo e le nuove passano tutte. Mettere semplicemente prima le scadute (variante `carte`) non va: dopo 60 giorni due flashcard su tre non sono mai comparse. In ogni caso otto al giorno sono poche: domanda 2.
- **Stato**: aperto.

### D09-03 — Finite le lezioni, ogni giorno gli stessi 13 esercizi nello stesso ordine (B)

- **Dove**: Oggi, «Esercizi sulla lezione», quando il binario non ha più lezioni. Causa: `lessonExercises` (`Oggi.tsx`) prende sempre i primi dell'elenco, dalla lezione finita per ultima.
- **Che cosa si vede** (in Chrome, 13, 14 e 15 giugno): `V1.M15.A10`, `A08`, `A09`, `A07`, `A04`, `A05`, `A06`, `A02`, `A03`, `A01`, `V1.M14.A05`, `A04`, `A03`. Cambiano i numeri, mai le abilità. Con «Lo so già» su tutti i moduli succede lo stesso dall'inizio: ogni giorno `V1.M01.A01`-`A09` e `V1.M02.A01`-`A04`.
- **Perché è sbagliato**: le abilità vecchie si perdono. Dopo tre mesi il medio riesce i quesiti di livello 4 di geometria nel 41% dei casi, quelli di statistica nel 32%.
- **Quanto è diffuso**: in 95 giorni un elenco solo. Quasi tre esercizi su quattro sono su 13 abilità; le altre 120 escono circa quattro volte in tre mesi.
- **Prova di correzione** (variante `trascurate`: prima le abilità ferme da più tempo): 95 elenchi diversi, ogni abilità circa 12 volte, geometria al 78% e statistica al 72%.
- **Rispetto alla specifica**: dice solo che «il tempo della lezione passa agli esercizi», non a quali. È la decisione 79 di `STATO.md`.
- **Stato**: aperto.

### D09-04 — Basta aprire una lezione per guardarla, e Oggi la mette davanti alle altre (B)

- **Dove**: Oggi, «Lezione nuova». Causa: aprire una lezione la segna come cominciata (`LessonContent`, `LessonView.tsx`), e `nextLessonOfTrack` (`programma.ts`) sceglie la prima cominciata del volume, ovunque sia.
- **Che cosa si vede**: Oggi propone «Equazioni di grado superiore». Teoria → `V1.M12.L05` → indietro. Oggi propone «La circonferenza (da riprendere)».
- **Perché è sbagliato**: la specifica (sezione 3) vuole «la prossima lezione del binario». Si riprende una lezione interrotta, non una sbirciata.
- **Quanto è diffuso**: ci si arriva anche da «Torna alla lezione», cioè proprio dagli esercizi di D09-01. Allo studente `curioso` capitano fuori ordine da 1 a 26 lezioni su 60: 13 in media, di cui 9 senza i prerequisiti. In un caso `V1.M13.L03`, «Combinazioni», il quarto giorno.
- **Stato**: aperto. Idea: riprendere solo quella lasciata a metà dentro Oggi, oppure segnarla cominciata al primo «Continua».

### D09-05 — «Esercizi sulla lezione» su cose mai spiegate, dal primo giorno (B)

- **Dove**: Oggi, terza fase. Causa: in `lessonExercises`, se nel volume non c'è nessuna lezione completata, si pesca da tutto il volume.
- **Che cosa si vede**: app nuova, 40 minuti, lezione lasciata a metà. Arrivano `V1.M01.A01`-`A05`: operazioni tra insiemi, proposizioni, implicazioni. Con 20 minuti capita sempre, perché la prima lezione dura 17 minuti e il tempo previsto è 9.
- **Perché è sbagliato**: specifica, sezione 3: «sulle abilità appena viste».
- **Quanto è diffuso**: il primo giorno, e poi gli errori fatti entrano nei punti deboli e nel ripasso. Attivando i binari dei Volumi 2 e 3, due giorni su tre: nessuna lezione e 13 esercizi di limiti, integrali e determinanti.
- **Prova di correzione**: con la variante `studiate` la fase resta vuota e si salta.
- **Stato**: aperto.

### D09-06 — Nei «Punti deboli» l'errore da allenare spesso non si può fare (B)

- **Dove**: Oggi, «Punti deboli», e «Allenati su questo» nel diario. Causa: si sceglie un'abilità che dichiara quell'errore, poi un esercizio qualunque; ma molti errori sono possibili solo a certi livelli o in certi esercizi.
- **Che cosa si vede**: chi ha nel diario «meno davanti alla parentesi» riceve esercizi dove quella parentesi non c'è.
- **Perché è sbagliato**: li fa giusti senza essersi allenato sul suo errore, e l'errore resta.
- **Quanto è diffuso**: l'errore per cui l'esercizio è stato scelto si può fare solo nel 58% dei punti deboli. Ricontato a parte su tutti i generatori: al livello 1 un errore dichiarato è possibile in un esercizio su tre, e in 397 coppie abilità-errore su 723 non lo è mai (per il meno davanti alla parentesi, in 15 abilità su 22).
- **Rispetto alla specifica**: chiede solo «generatori che dichiarano quel codice di errore» (sezione 5). Va aggiunto che l'errore sia possibile in quell'esercizio.
- **Stato**: aperto. Idea: provare più semi e livelli finché l'errore è tra le risposte sbagliate previste, come fa già `pickSeed` nella simulazione.

### D09-07 — Nel ripasso la difficoltà non scende mai, neanche dopo cinque errori di fila (B)

- **Dove**: Oggi, «Ripasso» e «Punti deboli» con la difficoltà automatica. Causa: `Series` (`ExerciseSeries.tsx`) conta gli errori solo dentro la serie aperta, e nel ripasso ogni abilità ha un esercizio solo.
- **Che cosa si vede**: `V1.M01.A01` sbagliata al livello 2 per cinque giorni. Il sesto giorno il ripasso la propone al livello 2.
- **Perché è sbagliato**: specifica, sezione 3: «Dopo due errori di fila il livello scende di uno; dopo tre risposte giuste di fila sale di uno».
- **Quanto è diffuso**: 1.087 volte due errori di fila allo stesso livello; l'esercizio dopo è più facile 77 volte (7%), e solo perché nel frattempo è scesa la padronanza. Corretto D09-01 i casi si riducono a un terzo, ma due volte su tre il livello resta fermo lo stesso.
- **Stato**: aperto. Idea: guardare le ultime risposte nel registro, non quelle della serie.

### D09-08 — Sei risposte giuste in sei giorni, e l'abilità sparisce per tre mesi (B)

- **Dove**: ripasso delle abilità. Causa: `schedule` (`src/dati/mastery.ts`) allunga l'intervallo a ogni giorno con una risposta giusta, anche se il ripasso non era ancora dovuto.
- **Che cosa si vede**: `V1.M01.A01` giusta ogni giorno dal 4 al 9 gennaio. Tu dice «ripasso dal 09/04/2027».
- **Perché è sbagliato**: un intervallo lungo si guadagna ricordando dopo un intervallo lungo. Negli algoritmi della famiglia SM-2, quella indicata dalla specifica, l'intervallo si allunga quando il ripasso era dovuto.
- **Quanto è diffuso**: il 65% delle risposte giuste arriva prima della scadenza, perché punti deboli ed esercizi dopo la lezione ripetono le stesse abilità. Su 484 abilità con un intervallo di almeno 35 giorni, 138 non erano mai rimaste ferme più di dieci giorni. Un principiante che ha fatto giusta `V1.M01.A02` nei giorni 3-7 e 9 non la rivede fino al giorno 99.
- **Rispetto alla specifica**: dice solo che dopo una risposta giusta l'intervallo «si allunga», non quando. La formula è in `REGOLE.md`.
- **Stato**: aperto. Idea: salire di un gradino (gli intervalli sono 1, 3, 7, 16, 35 e 90 giorni) solo se la risposta arriva alla scadenza o dopo.

### D09-09 — Una lezione finita senza fare gli esercizi non torna mai (B)

- **Dove**: ripasso. Causa: un'abilità senza tentativi non ha una data di ripasso, e il giorno dopo Oggi passa alla lezione successiva.
- **Che cosa si vede**: finisci la lezione e chiudi l'app. La sera stessa Oggi dice «Sessione in pausa»; il giorno dopo propone la lezione nuova, e gli esercizi di quella di ieri non arrivano più. In Tu l'abilità resta «Nuovo».
- **Perché è sbagliato**: il ripasso serve a non perdere quello che si è studiato; qui un'abilità ne resta fuori per sempre, e niente lo dice.
- **Quanto è diffuso**: in 30 giorni zero volte. Vale anche per «Salta questa fase» e per le lezioni fatte da Teoria senza toccare «Fai gli esercizi della lezione».
- **Stato**: aperto. Idea: una lezione completata mette le sue abilità in scadenza dal giorno dopo.

### D09-10 — «Lo so già» su più moduli riempie il ripasso in un giorno solo (B)

- **Dove**: Oggi, «Ripasso», dopo il controllo su più moduli.
- **Che cosa si vede** (sette moduli): da subito circa 200 flashcard, e il giorno 8 scadono insieme circa 60 abilità. In Chrome, il giorno 9: «222 da ripassare oggi».
- **Perché è sbagliato**: chi sa già le basi, cioè chi ha più fretta, è quello che ripassa peggio le cose nuove.
- **Quanto è diffuso**: le abilità in scadenza salgono fino a 83-97. **Per 45 giorni nessuna flashcard torna una seconda volta**, e quelle della prima lezione nuova escono di solito dopo il giorno 20.
- **Rispetto alla specifica**: dice che le abilità «entrano nel ripasso normale», ma non prevede più moduli insieme. È un altro problema rispetto a quello noto (il controllo prova solo `A01`-`A05`).
- **Stato**: aperto. Idea: sparpagliare le scadenze su qualche settimana e mettere le flashcard dei moduli saltati dopo quelle delle lezioni fatte.

## Difetti di gravità C

### D09-11 — Oggi dice una durata, la lezione un'altra (C)

- **Dove**: Oggi e l'elenco delle lezioni in Teoria, che leggono i minuti della scaletta invece di quelli della lezione.
- **Che cosa si vede**: prima lezione, Oggi «15 min», dentro «circa 17 minuti»; `V1.M01.L03`, 15 e 20.
- **Perché è sbagliato**: la durata serve a scegliere tra 20, 40 e 60 minuti.
- **Quanto è diffuso**: 84 lezioni su 124; in tutto 2.059 minuti contro 2.330.
- **Stato**: aperto.

### D09-12 — Finita la sessione non se ne può fare un'altra (C)

- **Dove**: Oggi, dopo la chiusura.
- **Che cosa si vede**: nel codice c'è «Se vuoi, puoi farne un'altra», ma in una schermata che dopo la chiusura non si apre più fino al giorno dopo (si vede solo dopo «Importa»).
- **Perché è sbagliato**: chi ha più tempo, per esempio prima del TOL, deve andare in Teoria e in Esercizi, e lì cade in D09-04 e D09-09.
- **Quanto è diffuso**: sempre.
- **Stato**: aperto. Se aggiungere la seconda sessione o togliere la frase dipende dalla domanda 1.

### D09-13 — Dopo 60 giorni il livello scende, ma il ripasso resta fissato a 90 (C)

- **Dove**: `mastery.ts`: il decadimento scatta a 60 giorni, l'ultimo intervallo è di 90.
- **Che cosa si vede**: con i dati di D09-08, il giorno 67 Tu passa da «Padroneggiato» a «Consolidato», ma dice ancora «ripasso dal 09/04/2027», cioè il giorno 96.
- **Perché è sbagliato**: specifica, sezione 9: «scende di livello **e torna nel ripasso**».
- **Quanto è diffuso**: solo le abilità all'ultimo intervallo.
- **Stato**: aperto.

### D09-14 — Nelle lezioni con più abilità, qualcuna comincia da un livello troppo alto o non esce (C)

- **Dove**: Oggi, «Esercizi sulla lezione». La salita di difficoltà è una sola per tutta la fase, non una per abilità.
- **Che cosa si vede**: dopo `V1.M15.L03`, con 40 minuti, il primo esercizio di `A06` è già al livello 3. Con 20 minuti escono solo `A04` al 2 e `A05` al 3: `A06` non esce, e quindi non entra nel ripasso (D09-09).
- **Perché è sbagliato**: la specifica (sezione 3) vuole esercizi «a difficoltà crescente» sulle abilità appena viste.
- **Quanto è diffuso**: 8 lezioni con due o tre abilità; `A06` è l'unica che sparisce.
- **Stato**: aperto.

## Domande per Andrea

Sono debolezze della specifica, non errori del codice. I numeri vengono dagli studenti finti (tre semi): servono a confrontare le scelte.

### Domanda 1 — Oggi deve portarti al TOL, o alla fine del Volume 1?

La specifica (sezione 3) vuole **una lezione al giorno, in ordine**, anche con 60 minuti. Le finestre sono 10 marzo - 29 maggio e, dal 4 giugno, la seconda (parte 10).

- Cominciando il 25 dicembre e senza saltare mai, il Volume 1 finisce il **28 aprile**. Con i due giorni liberi a settimana che l'app concede, verso il **17 giugno**.
- Il 10 marzo saresti alla lezione 76, la quarta di goniometria: senza geometria, probabilità e statistica, che insieme alla goniometria danno 11 quesiti su 25.
- Lo studente `tol`, in quattro settimane da 60 minuti, arriva a V1.M04.L03 e nella simulazione passa da 7 a 8 punti su 25. In cinque prove con semi diversi Oggi gli ha dato 2.070 esercizi: uno solo di livello 4.

| Scelta | Punti attesi su 25: 9 marzo | 28 aprile | 28 maggio | Conseguenze |
| --- | --- | --- | --- | --- |
| **A.** Come oggi, in ordine | medio 6,5; bravo 12 | 12; 19 | 14; 19 | niente da costruire |
| **B.** «Percorso TOL»: prima le 62 lezioni le cui abilità escono nella simulazione, poi allenamento ogni giorno sulle più trascurate; le altre 62 dopo il test | 15; 21 | 20; 23 | 21; 23 | circa una chat; 43 di quelle 62 lezioni avviseranno che manca un prerequisito (se ne tiene già conto nei punti) |
| **C.** Due lezioni al giorno | non provata | | | 63 giorni, ma sessioni da più di un'ora e il doppio da ripassare |

Il vantaggio di B nel TOL vero è più piccolo: la nostra simulazione chiede solo quelle abilità (D10-02). **Consiglio: B.** Per arrivare a 75 su 100, con 25 punti su 35 nelle altre sezioni, in matematica ne servono circa 19 su 25.

### Domanda 2 — Quanto tempo al ripasso?

Ogni lezione porta un'abilità e quattro flashcard, e ognuna deve tornare cinque volte in due mesi: circa **20 minuti al giorno**. La specifica ne dà 8 su 40, cioè 2 esercizi e 8 flashcard; la chiama «taratura iniziale», da rivedere con dati veri. Con 60 minuti gli esercizi restano 2; con 20 è uno. Quindi, finché ci sono lezioni nuove, la coda cresce sempre.

| Scelta (medio; bravo), con D09-01 e D09-02 già corretti | Lezioni in 60 giorni | Abilità in scadenza al giorno 60 | Giorni prima di rivedere un'abilità nuova | … e una flashcard «Subito» | Medio: livello 3 riuscito | Medio: «Padroneggiato» falsi |
| --- | --- | --- | --- | --- | --- | --- |
| Oggi, senza correzioni | 60; 60 | 56; 53 | 12; 12 | 21; 21 | 63% | 55% |
| **A.** Restano 8 minuti | 60; 60 | 49; 29 | 8; 5 | 29; 28 | 66% | 36% |
| **B.** 16 minuti, tolti agli altri esercizi (dopo la lezione 2 invece di 5, punti deboli 1 invece di 3) | 60; 60 | 31; 15 | 3; 2 | 14; 12 | 68% | 30% |
| **C.** Giornate di ripasso: con più di 15 abilità in scadenza niente lezione nuova | 48; 55 | 14; 12 | 3; 4 | 20; 24 | 80% | 11% |

C fa imparare meglio ma allunga il programma. Provate insieme al «percorso TOL» della domanda 1, A e B danno gli stessi punti attesi, C fino a due o tre in meno; e finite le 62 lezioni l'arretrato cala da solo (al giorno 155 restano 20 abilità in scadenza al medio, 5 al bravo). Se invece si resta in ordine cresce fino all'ultima lezione: circa 100.

**Consiglio: con il percorso TOL, A fino al test e C dopo. Restando in ordine, B.**

### Domanda 3 — Quando un errore è corretto?

I «Punti deboli» seguono gli errori più frequenti, con il peso che si dimezza ogni 30 giorni: le risposte giuste non contano. Chi sbaglia poco resta sullo stesso errore per settimane: il bravo, in media, fino a 46 sessioni di fila sulla stessa abilità. Corretto D09-01 si vede ancora di più: tra il 49 e il 76% di quegli esercizi è su abilità riuscite le ultime tre volte.

| Scelta | Conseguenze |
| --- | --- |
| **A.** Come oggi | vedi sopra |
| **B.** Un errore esce dopo tre risposte giuste di fila sulle abilità che lo prevedono; se non ne restano, il tempo va al ripasso | gli esercizi inutili scendono al 24-49% e le sessioni di fila sulla stessa abilità a 2-8; se l'errore torna, rientra |

**Consiglio: B, insieme alla correzione di D09-06.** Da sola non basta: restano attivi gli errori più rari, che in quattro esercizi su cinque non si possono fare.

## Per le chat delle correzioni

- Conviene cominciare da D09-01: spegne anche D09-05, toglie la strada più comune verso D09-04 e due terzi dei casi di D09-07. Poi D09-02 e D09-08, che cambiano le scadenze: i progressi salvati non si toccano, perché tutto si ricalcola dal registro.
- Dopo ogni correzione, `--difetti` dice che cosa resta. Provato anche con le varianti `studiate,sbagliate,trascurate`: D09-01, 02, 03 e 05 spariscono, gli altri no.
- Le varianti sostituiscono pezzi di codice precisi: quando il codice cambia, lo script dice che il pezzo non c'è più e la variante si toglie.
- Nessun sospetto è rimasto aperto.
