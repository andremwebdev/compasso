# Controllo generale, parte 10 — Confronto con il TOL vero

Stato: finita

**In breve.** 9 difetti: **A 0, B 7, C 2**. La matematica delle cinque simulazioni è giusta (125 quesiti su 125) e il livello 4 non è più facile del vero: è uguale o un po' più duro. Il problema è la **prova intera**, che è più facile da indovinare e molto più ripetitiva di quella del Politecnico. Quindi il punteggio della simulazione, dopo le prime due o tre, è troppo ottimista. Difetti da guardare per primi: D10-04, D10-01, D10-02, D10-03, D10-06.

Per rivedere una prova: `npm run esporta -- --simulazione 3001`. «3001.6» vuol dire simulazione con seme 3001, quesito 6. I numeri sono del commit `1e9ae88`.

I quesiti ufficiali sono citati solo con il loro numero: un numero da solo è del Politest, `T1-` e `T2-` sono i due Test di autovalutazione. I 25 di matematica del Test 1 sono **tutti** anche nel Politest: i quesiti ufficiali diversi sono 155 (130 + 25).

## Che cosa è stato controllato

| Che cosa | Come | Esito |
| --- | --- | --- |
| Copertura | ognuno dei 155 quesiti ufficiali confrontato con le forme di domanda dei 133 generatori (circa 28.000 esercizi, tutti i livelli) | 93 coperti, 47 in parte, 15 scoperti |
| Matematica di cinque simulazioni (semi 3001-3005) | risolte a mano alla cieca, risposte scritte prima di vedere quelle dell'app | 125 concordi su 125 |
| Difficoltà | per ogni quesito, ufficiale e dell'app, contati passaggi, conti e idee con la stessa scala | sezione 2 |
| Trucchi | scelte fatte guardando **solo le opzioni**, prima di leggere le domande; poi lo stesso su 87 quesiti del Politest; poi un programma su tutti | sezione 4 |
| Varietà e composizione | 200 simulazioni di fila (semi 4001-4200) contro i due test ufficiali | D10-01, 02, 03 |
| Regole e date | Bando 2027/28, calendario e Guida al test a distanza sul sito del Politecnico (24 dicembre 2026) | sezione 5 |

## Che cosa NON è stato controllato

- **Quesiti recenti.** I tre documenti ufficiali sono del 2006-2008: il Politecnico li propone ancora, ma non pubblica le domande di oggi. La Demo TOL si apre solo a chi è iscritto, da 7 giorni prima del test: la può guardare soltanto Andrea.
- **Tempi veri.** I minuti sono stime fatte con una formula uguale per tutti, non misure su una persona.
- **Passaggi e idee** li ho contati io, sapendo da dove veniva ogni quesito: le differenze piccole tra app e ufficiali non vogliono dire niente.
- **Le scelte sulla forma negli ufficiali** sono 87 su 130: gli altri li conoscevo già. Di alcuni avevo visto la prima riga.
- **Le lezioni**: cercate solo le parole degli argomenti scoperti. Un argomento «scoperto» può essere spiegato in una lezione, ma nessun esercizio lo allena.
- Fisica, inglese e comprensione verbale: non sono nell'app.

## 1. Copertura

| Area (capitoli del Politest) | Quesiti | Coperti, tipo presente nella simulazione | Coperti solo ai livelli 1-3 | In parte | Scoperti |
| --- | --- | --- | --- | --- | --- |
| Aritmetica | 21 | 6 | 4 | 9 | 2 |
| Algebra | 24 | 15 | 0 | 7 | 2 |
| Funzioni | 23 | 10 | 2 | 8 | 3 |
| Geometria | 40 | 22 | 3 | 12 | 3 |
| Logica | 20 | 9 | 1 | 6 | 4 |
| Statistica | 12 | 11 | 0 | 1 | 0 |
| Trigonometria | 15 | 8 | 2 | 4 | 1 |
| **Totale** | **155** | **81** | **12** | **47** | **15** |

Dei 50 quesiti dei due test ufficiali: 27 coperti e presenti nella simulazione, 6 allenati solo ai livelli 1-3, 13 in parte, 4 scoperti. Le aree più deboli sono **Aritmetica** e **Logica**, la più solida Statistica.

**Argomenti scoperti o coperti in parte, in ordine di frequenza** (in grassetto i quesiti scoperti del tutto). La mappa quesito per quesito è in fondo.

| Argomento | Quesiti ufficiali | Nei due test (50) |
| --- | --- | --- |
| Definizioni e proprietà di geometria, nel piano e nello spazio (figura convessa, luogo dei punti equidistanti da due rette, sfera per quattro punti) | 6: **60**, **62**, 66, 73, **88**, 105 | 0 |
| Leggere un grafico o un diagramma | 5: **46**, **55**, 72, 83, 117 | 1 |
| Ragionare su più premesse insieme (chi è laureato, chi ha vinto di meno, «tutti… almeno uno…») | 4: **93**, **94**, **T2-31**, **T2-44** | 3 |
| Frasi equivalenti con «ogni», «nessuno», «qualche» (non la negazione: «equivale a dire che») | 3: 95, 96, T2-50 | 2 |
| Relazioni tra due numeri incogniti (quante coppie di interi, somma uguale al prodotto) | 3: 13, **25**, **26** | 0 |
| Figure costruite una sull'altra | 3: 67, 78, T2-53 | 1 |
| Confronto di numeri scritti in modi diversi (radici, potenze negative, frazioni) | 2: 9, T2-42 | 1 |
| Equazioni con coefficienti letterali, di cui si sa solo il segno o una proprietà | 2: 21, 22 | 0 |
| «Quante di queste sono vere» | 2: 41, 127 | 0 |
| Seno e coseno di numeri in radianti | 2: **56**, 57 | 0 |
| Figure variabili («al massimo», «con questo perimetro») | 2: 58, 59 | 1 |
| Punti: quali stanno su una circonferenza, quali formano un triangolo rettangolo | 2: 61, T2-46 | 1 |
| Conteggi in una tabella a due entrate | 2: 97, 100 | 0 |
| Una volta sola ciascuno: 24 argomenti, tra cui numeri primi, scomposizione di una potenza, conteggio di cifre, equazione esponenziale impossibile, equazione omogenea in seno e coseno, confronto con un logaritmo, somma di seni | 24 | 7 |

Il quesito 49 merita una nota: l'intervallo giusto **non c'è** tra le opzioni, e la risposta è l'unica opzione che ci sta dentro. L'app non propone mai questo caso.

## 2. Difficoltà

Scala uguale per tutti: **passaggi** della strada più corta; **conti pesanti** = almeno due o tre operazioni scritte, radici o numeri grandi; **idee** = quesiti in cui bisogna vedere qualcosa che il testo non suggerisce; **tempo** stimato per uno studente preparato, lettura compresa. Ufficiali 155, app 125.

| Area | Passaggi: vero / app | Conti pesanti | Idee | Tempo | Il livello 4 è… |
| --- | --- | --- | --- | --- | --- |
| Logica | 2,4 / 2,1 | 0% / 7% | 40% / 73% | 70 s / 62 s | uguale, ma con testi e opzioni più corti |
| Aritmetica | 2,6 / 2,7 | 19% / 20% | 48% / 60% | 64 s / 69 s | uguale |
| Algebra | 2,5 / 3,2 | 4% / 25% | 67% / 70% | 60 s / 78 s | **più difficile** (parametri e sistemi) |
| Funzioni | 2,9 / 3,5 | 4% / 0% | 70% / 75% | 62 s / 72 s | un po' più difficile (più passaggi, nessun conto) |
| Geometria | 2,4 / 2,9 | 8% / 27% | 47% / 57% | 63 s / 74 s | un po' più difficile (numeri più scomodi) |
| Trigonometria | 2,2 / 2,3 | 13% / 13% | 40% / 67% | 56 s / 62 s | uguale |
| Statistica | 2,3 / 2,8 | 8% / 20% | 17% / 40% | 62 s / 71 s | un po' più difficile |
| **Tutto** | **2,5 / 2,8** | **8% / 17%** | **50% / 64%** | **63 s / 71 s** | **uguale o un po' più difficile** |

- In nessuna area il livello 4 è più facile del vero. 25 quesiti chiedono circa 26 minuti di lavoro pieno nel vero e 29 nell'app: in tutti e due i casi i 65 minuti bastano.
- Mancano i **quesiti facili**: quelli da meno di 40 secondi sono il 14% nel vero e il 2% nell'app. Al TOL prenderli subito fa parte della strategia, e l'app non la allena.
- Con cinque passaggi ci sono 2 quesiti ufficiali su 155 e 8 dell'app su 125: quattro sono la disequazione fratta con il logaritmo (`V1.M15.A03`), che è in ogni prova.

## 3. Stile: che cosa fa riconoscere l'app

| Segno | App, per prova | Ufficiali |
| --- | --- | --- |
| Opzioni scritte come intervalli, $(-\infty; -3] \cup (1; +\infty)$ | 4,1 | mai: scrivono «$x < 2$ oppure $x > 5$», «nessuna soluzione» (D10-06) |
| «Non si può dire…» tra le opzioni | 3,5 | 0,2 (una volta su 155) |
| Sbagliate quasi uguali alla giusta (cambia meno di un terzo dei simboli) | 2,3 per quesito | 1,7 per quesito |
| Un parametro $k$ da trovare o da discutere | 2,5 | 0,6 (nei due test: mai) |
| Le stesse frasi in ogni prova | «L'insieme delle soluzioni di … è:», «La disequazione … è verificata per:», «Il dominio di $f(x) = $ … è:», «Quale deduzione è corretta?» | le aperture cambiano: «Fissato nel piano…», «Sia… Allora», «Posto… si ha», «ammette», «se ne deduce che» |
| Figure | nessuna (solo tabelle) | 5 quesiti su 155 con un grafico |
| Opzioni che parlano d'altro (un'altra proprietà, un motivo assurdo) | quasi solo «è notte», una prova su due | circa un quesito su otto |

Le frasi minori sono in D10-09. I contenuti invece sono molto vicini: ombra e angolo del sole (125), trapezio nella semicirconferenza (79), palo visto da 15° e 30° (82), tre giornali (102), rapporto tra uomini e donne dalle medie (110) hanno il loro gemello nell'app.

## 4. Trucchi: scegliere senza leggere la domanda

| Chi sceglie | App | Ufficiali |
| --- | --- | --- |
| A caso | 20%, 0 punti | 20%, 0 punti |
| Un programma: sempre l'opzione più simile alle altre (quello di D01-03) | 38%, **5,7 punti su 25** (200 prove) | 25%, 1,6 punti (152 quesiti) |
| Io, a occhio, solo le opzioni | 83 su 125 = 66%, **14,5 punti** | 41 su 87 = 47%, 8,5 punti |
| Io, sapendo anche le abitudini di D01-04, 05, 06 e 08 | 88 su 125 = 70%, 15,8 punti | — |

La stessa persona, con le stesse regole, prende 6 punti in più nell'app: la differenza non è fortuna (capiterebbe per caso meno di una volta su cento). In 17 quesiti dell'app ho usato anche un po' di matematica sulle opzioni: tolti quelli resta il 65%. Le prove una per una: 12,5, 16,25, 17,5, 11,25 e 15 punti. Per tipo di opzione:

| Opzioni | App | Ufficiali |
| --- | --- | --- |
| Insiemi e intervalli | 23 su 28 = **82%** | non esistono |
| Frasi | 13 su 19 = 68% | 16 su 28 = 57% |
| Numeri ed espressioni | 37 su 60 = 62% | 13 su 34 = 38% |
| Relazioni e formule | 10 su 18 = 56% | 12 su 24 = 50% |

Un quesito ufficiale degli 87 (il 117, sbagliato) ha per opzioni delle righe di tabella e non è nell'elenco.

Gli indizi sono in D10-04.

## 5. La prova vera, oggi

Fonti: [Bando di Ingegneria 2027/28](https://www.polimi.it/fileadmin/user_upload/futuri_studenti/Ingegneria_LT/BandoLaureaIngegneria27-28.pdf), [calendario del TOL anticipato](https://www.polimi.it/futuri-studenti/test-e-ammissione/laurea/ingegneria/tol-test-on-line/calendario-tol-anticipato), [Guida al test a distanza 2026/27](https://www.polimi.it/fileadmin/user_upload/futuri_studenti/Ingegneria_LT/Guida_test-a-distanza-20262027.pdf).

| Voce | Specifica | Politecnico | Esito |
| --- | --- | --- | --- |
| Quesiti e tempo | 25 in 65 minuti | uguale | giusto |
| Punteggio | +1, −0,25, 0; peso 2,6 | uguale | giusto |
| Opzioni | 5, «da verificare» | cinque, una sola esatta (Bando, 2.4) | **confermato** |
| Avanti e indietro | «da verificare» | sì, dentro la sezione; c'è «Da rivedere», come il nostro «Dubbio», e allo scadere la risposta vale lo stesso | **confermato** |
| Soglia dei 75 | almeno 75/100 | il punteggio si arrotonda all'intero più vicino: basta 74,5 | da precisare |
| Tentativi | due, uno per finestra | uguale; un'assenza conta come tentativo, e ci si iscrive di nuovo solo dopo l'esito | da precisare |
| Finestre | quelle del 2026 | **10 marzo - 29 maggio 2027** (iscrizioni dal 15 febbraio) e **30 maggio - 15 luglio 2027** (prima data il 4 giugno, iscrizioni dal 12 maggio) | da aggiornare (D10-08) |

## Difetti di gravità B

### D10-01 — Da una prova all'altra, 15 quesiti su 25 sono dello stesso tipo (B)

- **Dove**: simulazione, 200 prove di fila (semi 4001-4200).
- **Che cosa si vede**: in media 14,9 generatori su 25 sono gli stessi della prova prima. Nelle cinque prove risolte: il trapezio nella semicirconferenza tre volte con le stesse parole (3001.6, 3002.23, 3004.17), la sfera e il cono con lo stesso raggio tre volte (3002.15, 3003.8, 3005.18), una disequazione fratta con il logaritmo in tutte.
- **Perché è sbagliato**: i due test del Politecnico hanno in comune 6 tipi su 25. Dopo cinque prove Andrea ha già visto 49 dei 67 tipi che possono uscire, e dall'ottava ne trova al più due nuovi. Il punteggio sale perché riconosce l'esercizio.
- **Diffusione**: tutte le prove. Allarga D01-13, che contava solo le sei abilità fisse: le altre ripetizioni vengono da Geometria (6 posti, 9 abilità), da Logica (3 posti, 4 abilità) e da D10-02.
- **Stato**: aperto.

### D10-02 — Metà dei generatori non entra mai nella simulazione (B)

- **Dove**: `src/app/simulazione/compose.ts`; 5000 quesiti di 200 prove, tutti di livello 4.
- **Che cosa si vede**: escono 67 generatori su 133, cioè solo quelli che hanno il livello 4.
- **Perché è sbagliato**: la specifica (sezione 8) fa entrare anche gli altri, al livello 3, quando hanno quattro risposte sbagliate. 35 dei 66 esclusi le hanno, ma dentro ogni modulo passano prima i livelli 4 e nessun modulo li finisce. La prova quindi non chiede mai cose che l'app sa già chiedere e che sono nel programma ufficiale: scomposizione in primi, radicali con esponenti frazionari, equazione di una retta, formule di addizione, prismi e piramidi, probabilità classica, istogrammi.
- **I 35**: M01.A02; M02.A01, A03, A06; M03.A01, A03, A05, A07; M04.A01-A04, A07, A10; M05.A01-A03, A06; M06.A01, A02, A05; M07.A01, A03; M08.A04, A08; M09.A03; M10.A05, A07; M11.A02, A06, A10; M12.A02; M13.A01, A04; M14.A02. I meno adatti (M04.A07, M05.A06) hanno cinque opzioni in un seme su sette; il codice ne prova già 40.
- **Lo stesso succede dentro un generatore**: `V1.M15.A01` fa deduzioni sugli **interi** ai livelli 2, 3 e 5, ma al livello 4 solo sui reali (200 prove su 200), anche se ai livelli 2 e 3 ha sempre cinque opzioni. Nel Politest gli interi ci sono (4 e 12).
- **Quanto pesa**: 6 dei 50 quesiti dei due test ufficiali sono allenati solo fuori dalla simulazione (T1-34, T1-39, T2-41, T2-45, T2-49, T2-55).
- **Stato**: aperto.

### D10-03 — La prova non chiede le stesse cose, nella stessa quantità (B)

- **Dove**: tabella delle aree della specifica (sezione 8) e scelta dei composti.
- **Che cosa si vede** (quesiti su 25; «frase» = scegliere l'affermazione vera, falsa o che si deduce):

| | App | Test 1 | Test 2 | Tutti gli ufficiali |
| --- | --- | --- | --- | --- |
| Logica | 3 | 6 | 4 | 3,2 |
| Aritmetica | 3 | 1 | 5 | 3,4 |
| Algebra | 4 | 4 | 3 | 3,9 |
| Funzioni | 4 | 3 | 3 | 3,7 |
| Geometria | 6 | 6 | 6 | 6,5 |
| Trigonometria | 3 | 2 | 2 | 2,4 |
| Statistica | 2 | 3 | 2 | 1,9 |
| Tipo: parametro $k$ | 2,5 | 0 | 0 | 0,6 |
| Tipo: dominio di una funzione | 1,3 | 0 | 0 | 0,2 |
| Tipo: «quante soluzioni» | 1,0 | 3 | 2 | 2,6 |
| Tipo: frase | 4,9 | 9 | 5 | 6,3 |

- **Perché è sbagliato**: la tabella segue i capitoli del Politest, che è un eserciziario; i due test veri hanno in media **5 quesiti di logica** e 2 di trigonometria. In più il primo quesito di «Logica» dell'app è sempre `V1.M15.A01`, disuguaglianze e valori assoluti, che nel Politest stanno in Algebra (27, 32, 33): di logica vera ne restano due. Parametri e domini, che nei due test non ci sono mai, occupano quasi 4 posti.
- **Diffusione**: tutte le prove. È una debolezza della specifica più che del codice: vedi la domanda 1. Due soli test sono pochi, ma sono le uniche prove intere che il Politecnico propone sul sito.
- **Stato**: aperto.

### D10-04 — Scegliendo solo dalla forma delle opzioni si prendono 14,5 punti su 25 (B)

- **Dove**: simulazione, tutte le aree (geometria 25 su 30, logica 13 su 15, funzioni 16 su 20; la più difficile da indovinare è statistica, 3 su 10). È D01-03, più grave di come era descritto: 14,5 punti valgono quasi 38 punti TOL, sopra la soglia dei 30, senza leggere una domanda.
- **Che cosa si vede, dal più utile al meno**:
  1. **Gli estremi degli intervalli**: ogni sbagliata cambia un estremo solo, quindi la giusta è quella con gli estremi che si ripetono di più. 3001.16, 3001.19, 3002.5, 3003.24, 3004.23, 3005.24.
  2. **Gli insiemi con due valori**: se ci sono $\{-7; \frac12\}$, il suo opposto $\{-\frac12; 7\}$ e un suo pezzo $\{-7\}$, la giusta è la prima. 3001.1, 3001.12, 3004.1, 3004.20, 3005.2.
  3. **I numeri con i «parenti»**: la giusta ha tra le altre il suo doppio, la sua metà o quello che manca a 100. 3001.6 (675 e 1350), 3002.4 (19 e 81), 3001.14 (24 e 76).
  4. **Le frasi cambiate una parola alla volta**: 3002.6, 3003.6, 3005.1.
  5. **«Non si può dire»**: c'è nel 14% dei quesiti ed è giusta nel 9% di questi (D01-05). Negli ufficiali c'è una volta su 155.
- **Perché gli ufficiali resistono di più**: le loro sbagliate nascono da errori diversi tra loro, spesso con due errori insieme, e alcune parlano d'altro. La giusta non è «il centro» delle opzioni.
- **Diffusione**: per generatore vedi D01-03. Le due aree dove l'app regala di più, con il programma, sono funzioni (59% contro 19% degli ufficiali) e geometria (46% contro 22%).
- **Obiettivo per le correzioni**: con il programma, dal 38% al 25%.
- **Stato**: aperto.

### D10-05 — Due opzioni che dicono la stessa cosa nelle deduzioni sui reali (B)

- **Dove**: V1.M15.A01, livello 4, 312 semi su 1000 (7001, 7002, 7004). Il generatore è in ogni simulazione; nelle cinque risolte il difetto c'è in tre: 3003.21, 3004.10, 3005.14.
- **Che cosa si vede**: «Siano $a$ e $b$ numeri reali con $a > 8$ e $b \le 0$. Quale deduzione è corretta?», con $|b| = b$ e $\sqrt{b^2} = b$ tra le opzioni.
- **Perché è sbagliato**: sono la stessa affermazione, perché $\sqrt{b^2} = |b|$. Dato che la giusta è una sola, si scartano tutte e due senza guardare le ipotesi (giuste 0 volte su 312), e restano tre opzioni. `REGOLE.md` lo vieta («Due affermazioni che dicono la stessa cosa … non stanno insieme»). Negli ufficiali capita 2 volte su 152 (1 e 68).
- **Diffusione**: 31% del livello.
- **Stato**: aperto.

### D10-06 — Le soluzioni scritte come intervalli, che al TOL non si usano (B)

- **Dove**: circa 4 quesiti per prova: domini, disequazioni, parametri. In più 1,4 quesiti per prova hanno le soluzioni tra graffe, altro formato che negli ufficiali non c'è.
- **Che cosa si vede**: 3002.5: $\left(0; \frac{1}{e^3}\right] \cup (e; +\infty)$.
- **Perché è sbagliato**: in 155 quesiti ufficiali le parentesi degli intervalli e i simboli $\cup$, $\varnothing$, $\mathbb{R}$ non compaiono mai. Le soluzioni si scrivono «$x < 2$ oppure $x > 5$», «per ogni $x$ reale», «nessuna soluzione». Andrea si allena a leggere un formato diverso da quello della prova, ed è anche il formato che si indovina meglio (82%).
- **Per chi corregge**: l'app sa già scrivere le soluzioni come disuguaglianze (`setToInequalityLatex`, usata dopo la risposta). Basta usarla nelle opzioni del livello 4; negli esercizi scritti gli intervalli vanno bene.
- **Stato**: aperto.

### D10-07 — «A meno che» in un regolamento: due letture, tutte e due tra le opzioni (B)

- **Dove**: V1.M01.A09, livello 4, 244 semi su 1000 (7013, 7026, 7035); 3001.18.
- **Che cosa si vede**: 3001.18: «Un socio vota in assemblea, a meno che abbia al più 12 mesi di iscrizione. Andrea vota in assemblea. Allora di sicuro Andrea:». Per l'app è giusta «può avere qualunque numero di mesi»; tra le altre c'è «ha più di 12 mesi».
- **Perché è sbagliato**: in un regolamento «vota, a meno che…» dice anche chi **non** vota, e allora è giusta «ha più di 12 mesi». La lezione L09 insegna la lettura più debole («se non B, allora A»), e chi l'ha studiata risponde come l'app; ma il testo da solo ammette le due letture. In tutti i 123 esercizi «quale frase dice la stessa cosa» c'è l'opzione «…, e nessun altro», cioè l'altra lettura, sempre sbagliata; in 41 deduzioni su 121 la giusta è «qualunque». Nei quesiti ufficiali «a meno che» non c'è mai.
- **Diffusione**: un quarto del livello, circa una simulazione su cinque.
- **Stato**: aperto. Vedi anche D01-12 e D02-07, stesse frasi, altri problemi.

## Difetti di gravità C

| Codice | Dove | Che cosa si vede | Quanto |
| --- | --- | --- | --- |
| D10-08 | `docs/SPECIFICA.md`, sezioni 1, 7, 8 e 14 (e la copia nel Progetto) | finestre del 2026; tre «da verificare» ora verificati (numero di opzioni, avanti e indietro, date). Mancano: 75 si arrotonda; un'assenza conta come tentativo; prima di matematica ci sono 15 minuti di inglese; si fa al computer, con due fogli bianchi e una biro, senza calcolatrice | — |
| D10-09 | testi del livello 4 | frasi che nessun quesito ufficiale usa: «Senza calcolatrice:» (0,5 per prova: al TOL non c'è mai), «Un regolamento dice: «…»» (0,7), «Con $k$ intero qualsiasi, quali sono **tutti** gli $x$ reali per cui vale…», «Le misure senza il simbolo del grado sono in radianti», parole in grassetto (2 per prova) | quasi ogni prova |

## Domande per Andrea

1. **Quanti quesiti per area nella simulazione?**
   - a) Come adesso: logica 3, aritmetica 3, algebra 4, funzioni 4, geometria 6, trigonometria 3, statistica 2. Non cambia niente.
   - b) Vicino ai due test ufficiali (consigliata): 5, 3, 4, 3, 6, 2, 2, contando `V1.M15.A01` in Algebra. I punteggi vecchi e nuovi non si confrontano più bene area per area.
2. **Solo quesiti di livello 4?**
   - a) Sì, come adesso: la prova resta un po' più dura del vero.
   - b) 20-21 di livello 4 e 4-5 più facili (consigliata): tempi e punteggio più vicini al vero, si allena a prendere subito quelli facili, e gran parte di D10-01 e D10-02 si risolve da sola.

## 6. Aggiunte proposte

In ordine di utilità per il punteggio. «Test» = quanti dei 50 quesiti dei due test ufficiali toccano, tra quelli che oggi la simulazione non ha; ogni quesito vale 2,6 punti TOL. Non sono correzioni: le decide Andrea.

| # | Aggiunta | Quesiti ufficiali | Test | Costo |
| --- | --- | --- | --- | --- |
| 1 | **Simulazione nuova**: entrano i generatori senza livello 4, niente tipi della prova precedente se c'è un'alternativa, aree e quesiti facili secondo le due domande qui sopra | subito T2-45 e T2-49 | 2, e un punteggio credibile | 1 chat, alto |
| 2 | **Numeri** (livello 4): riconoscere i primi, scomporre una potenza, contare cifre, confrontare radici, frazioni e logaritmi, spezzare un logaritmo (`M02.A03`, `A08`, `A09`, `M03.A09`, `M09.A04`) | 2, 3, 9, 10, 14, 38, 39, T2-32, T2-40, T2-41, T2-42 | 5 | 1 chat, alto |
| 3 | **Ragionare su più premesse**: composto nuovo, con persone e condizioni, ordini, «tutti… almeno uno…»; la risposta si verifica provando tutti i casi | 93, 94, T2-31, T2-44 | 3 | 1 chat, max |
| 4 | **«Equivale a dire che»** (livello 4): frasi con due quantificatori («ogni», «nessuno», «almeno uno») e condizioni necessarie o sufficienti su fatti di matematica (`M01.A05`, `A07`) | 95, 96, 107, T2-50 | 3 | 1 chat, alto |
| 5 | **Rette e punti senza parametri** (livello 4): parallela o perpendicolare per un punto, asse di un segmento, quale punto forma un triangolo rettangolo (`M12.A01`, `A02`, `A05`) | 61, 71, 86, T2-46, T2-55 | 3 | 1 chat, alto |
| 6 | **Quante soluzioni ha, casi speciali**: esponenziale impossibile o sempre vera, equazioni omogenee in seno e coseno, coefficienti letterali (`M09.A02`, `M10.A10`, `M05.A04`) | 21-24, 42, 47 | 2 | 1 chat, alto |
| 7 | **Geometria a parole**: definizioni, luoghi, figure variabili, figure una sull'altra | 58-60, 62, 66, 67, 73, 78, 88, 105, T2-53 | 2 | 1 chat, max |
| 8 | **Formule goniometriche** (livello 4 di `M10.A07`): duplicazione e addizione, somma di seni, periodo di $\cos^2 x$, lunghezza di una corda | 48, 123, 128-130, T2-35 | 1 | 1 chat, alto |
| 9 | **Leggere un grafico**: prima l'app deve poter mostrare un grafico in un esercizio (il disegno c'è già nelle lezioni), poi rette, funzioni elementari, diagrammi. Il Bando chiede l'andamento grafico delle funzioni e gli istogrammi | 46, 55, 72, 83, 117 | 1 | 2 chat (⚙ max, alto) |
| 10 | **Due numeri incogniti**: deduzioni sugli interi al livello 4 di `M15.A01` (ci sono già agli altri livelli), quante coppie di interi, somma uguale al prodotto | 4, 12, 13, 25, 26 | 0 | 1 chat, alto |

In tutto 11 chat, oppure 8 se le aggiunte che sono solo livelli 4 (2, 4, 5, 6, 8, 10) si fanno a due a due. Con le prime cinque i quesiti dei due test che hanno il loro tipo nella simulazione passano da 27 a 43 su 50. Se c'è tempo per una sola, la 1.

## Numeri di partenza per la chat 13

`node scripts/controllo-10-prova.mjs` (dieci secondi) rimisura l'app e scrive accanto i numeri ufficiali. Oggi:

| Misura | App | Ufficiali |
| --- | --- | --- |
| Tipi di quesito uguali tra una prova e la successiva, su 25 | 14,9 | 6 |
| Generatori che escono almeno una volta, su 133 | 67 | — |
| Punti su 25 scegliendo l'opzione più simile alle altre | 5,7 | 1,6 |
| Quesiti per prova con «non si può dire» | 3,5 | 0,2 |
| Quesiti per prova con le opzioni a intervalli | 4,1 | 0 |
| Quesiti per prova con un parametro $k$ | 2,5 | 0,6 |
| Quesiti per prova sul dominio di una funzione | 1,3 | 0,2 |
| Quesiti per prova «quante soluzioni» | 1,0 | 2,6 |
| `V1.M15.A01` livello 4: esercizi su 1000 con due opzioni equivalenti | 312 | circa 1 su 100 |

## Per Andrea: il Politest che hai

Nelle **soluzioni** del PDF ci sono due sviste: nella 94 l'ultima frase scambia Aldo e Carlo, e nella 112 la differenza 100 − 73 è scritta 17 invece di 27. Le risposte giuste non cambiano. Sul [sito del Politecnico](https://dynamicpoli.polimi.it/futuri-studenti/test-e-ammissione/laurea/ingegneria/tol-test-on-line/come-prepararsi-al-tol) ci sono le pagine corrette di 94, 112 e 127.

## Mappa quesito per quesito

I codici sono senza «V1.». Tra parentesi il numero nel Test 1.

| Area | Coperti, e il tipo c'è nella simulazione (livello 4) | Coperti solo ai livelli 1-3 |
| --- | --- | --- |
| Aritmetica | **M02.A07** 6; **M03.A04** 1, 8 (T1-40); **M03.A09** 16; **M03.A10** T2-48; **M03.A11** 15 | 3: M02.A09, livello 2-3; 4: M15.A01, livello 3; 12: M15.A01, livello 3; T2-45: M03.A07, livello 2-3 |
| Algebra | **M04.A05** 20; **M04.A08** 19, 28; **M05.A04** T2-33; **M05.A05** 29 (T1-43); **M05.A07** 31, T2-39, T2-54; **M06.A03** 36, 37 (T1-54); **M06.A04** 34; **M15.A01** 27, 32, 33 (T1-31); **M15.A10** 30 | — |
| Funzioni | **M09.A04** 40, 44; **M09.A06** 45; **M09.A07** 50, T2-47; **M10.A09** 43; **M10.A10** 52; **M10.A11** 53, T2-52; **M15.A02** 54 | 51: M15.A03, livello 3; T2-41: M09.A04, livello 1-2 |
| Geometria | **M07.A04** 70; **M11.A05** 81; **M11.A07** 65 (T1-53), 80; **M11.A11** 77, 84, 85 (T1-52), T2-51; **M12.A04** 64; **M12.A06** 76, 87, T2-34; **M12.A10** 74, 89, 91 (T1-45); **M15.A08** 63, 68, 69, 75, 79, T2-43; **M15.A09** 82 | 71: M12.A03, livello 1-2; 86 (T1-34): M12.A03, livello 1-2; T2-55: M12.A05, livello 1 |
| Logica | **M01.A03** 102 (T1-55); **M01.A07** 101 (T1-35), T2-37; **M01.A09** 103, 104, 106; **M15.A04** 98; **M15.A06** 99; **M15.A07** 92 (T1-46) | 107 (T1-39): M01.A05, livello 1-3 |
| Statistica | **M13.A02** 108, 109 (T1-48), T2-36; **M13.A03** 114; **M13.A07** 115; **M14.A01** 112 (T1-41); **M14.A04** 113; **M14.A05** T2-38; **M15.A05** 110 (T1-37), 116; **M15.A07** 111 | — |
| Trigonometria | **M10.A01** 118, 120, 126; **M10.A06** 119 (T1-36); **M10.A08** 121, 122; **M10.A13** 124; **M15.A09** 125 (T1-50) | 123: M10.A07, livello 2-3; T2-49: M10.A07, livello 2-3 |

| Area | Coperti in parte: il generatore più vicino e che cosa manca | Scoperti |
| --- | --- | --- |
| Aritmetica | 2: M02.A03, riconoscere i numeri primi; 7: M03.A04, potenze con esponente letterale; 9: M02.A08, confronto di numeri scritti in modi diversi; 10: M03.A11, radici una dentro l'altra; 11: M03.A10, percentuale stimata tra due valori; 13: M04.A10, relazioni tra due numeri incogniti; 14: M03.A09, stima di una radice; T2-32: M02.A03, scomposizione di una potenza; T2-42: M02.A07, confronto di numeri scritti in modi diversi | 5: insieme chiuso rispetto a un'operazione; T2-40: conteggi di cifre |
| Algebra | 17 (T1-32): M04.A05, divisori e radici di un polinomio; 18: M05.A07, radice di un quadrato con una condizione; 21: M05.A04, equazioni con coefficienti letterali; 22: M05.A08, equazioni con coefficienti letterali; 23: M05.A04, soluzioni solo tra i razionali; 24: M07.A05, sistemi di terzo grado; 35: M03.A05, radici cubiche di frazioni | 25: relazioni tra due numeri incogniti; 26: relazioni tra due numeri incogniti |
| Funzioni | 38 (T1-47): M09.A01, confronto con un logaritmo; 39: M09.A04, logaritmo da scomporre; 41: M09.A04, «quante di queste sono vere»; 42 (T1-33): M10.A10, equazioni omogenee in seno e coseno; 47 (T1-51): M09.A02, equazione esponenziale impossibile o sempre vera; 48: M10.A04, periodo di un quadrato; 49: M09.A07, condizione sufficiente al posto della soluzione intera; 57: M10.A11, seno e coseno di numeri in radianti | 46: leggere un grafico; 55: leggere un grafico; 56: seno e coseno di numeri in radianti |
| Geometria | 58: M11.A04, geometria di figure variabili (al massimo, quando); 59 (T1-38): M11.A04, geometria di figure variabili (al massimo, quando); 61: M12.A01, punti su una circonferenza o vertici di una figura; 66: M12.A05, definizioni e proprietà di geometria (piano e spazio); 67: M15.A08, figure costruite una sull'altra; 72 (T1-42): M12.A02, leggere un grafico; 73: M12.A10, definizioni e proprietà di geometria (piano e spazio); 78: M11.A06, figure costruite una sull'altra; 83: M12.A02, leggere un grafico; 90: M12.A10, disequazioni nel piano; T2-46: M12.A03, punti su una circonferenza o vertici di una figura; T2-53: M11.A07, figure costruite una sull'altra | 60: definizioni e proprietà di geometria (piano e spazio); 62: definizioni e proprietà di geometria (piano e spazio); 88: definizioni e proprietà di geometria (piano e spazio) |
| Logica | 95 (T1-49): M01.A07, frasi equivalenti con «ogni», «nessuno», «qualche»; 96: M01.A07, frasi equivalenti con «ogni», «nessuno», «qualche»; 97: M01.A03, conteggi in una tabella a due entrate; 100: M01.A03, conteggi in una tabella a due entrate; 105: M11.A09, definizioni e proprietà di geometria (piano e spazio); T2-50: M01.A07, frasi equivalenti con «ogni», «nessuno», «qualche» | 93: ragionare su più premesse; 94 (T1-44): ragionare su più premesse; T2-31: ragionare su più premesse; T2-44: ragionare su più premesse |
| Statistica | 117: M14.A02, leggere un grafico | — |
| Trigonometria | 127: M10.A08, «quante di queste sono vere»; 128: M10.A03, cotangente e radici una dentro l'altra; 130: M15.A09, lunghezza di una corda; T2-35: M10.A07, espressioni goniometriche con angoli non notevoli | 129: somma di seni (prostaferesi) |
