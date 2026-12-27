# Esercizi composti e livelli superiori

Stato: **approvato** (21 dicembre 2026). Fatte le chat 1-5 e 7 (livelli 4 e 5, campi dei composti, modulo `V1.M15` con le lezioni L01-L03, generatore di riferimento `V1.M15.A02.g1`, livello 4 di V1.M09 e V1.M06, `V1.M15.A04` e `A05`); il resto è da fare: vedi la sezione 7. Andrea ha risposto alle domande D1-D3 (sezione 8.1): modulo nuovo `V1.M15`, livello 4 a scelta multipla e livello 5 a risposta scritta, tutto prima dei Volumi 2 e 3. I codici della sezione 4.2 sono fissi.

Fonti: specifica (sezioni 0, 3, 4, 5, 7, 8, 9), `REGOLE.md`, `STATO.md`, `docs/SCALETTE.md` (Volume 1), i commenti in testa ai generatori del Volume 1. Per lo stile del TOL: il Politest (M. Verri, M. Bramanti, *POLItest, Matematica*, Polipress 2008: circa 130 quesiti veri di logica, matematica e statistica, svolti e classificati per argomento) e i due Test di autovalutazione del Politecnico con le loro soluzioni. Il sito del Politecnico conferma la sezione: **25 quesiti in 65 minuti**, cioè 2′36″ a quesito; nei materiali ufficiali ogni quesito ha **5 opzioni** (A-E).

Tutti gli esempi di questo documento sono stati ricalcolati con sympy e Python (script fuori dal repository, come per i generatori): la risposta giusta dal testo, ogni risposta sbagliata rifacendo il conto con l'errore indicato, e il controllo che le opzioni siano tutte diverse.

## 0. In breve

- **Il problema.** Il livello 3 di oggi è «più tecniche della stessa abilità». Al TOL molti quesiti combinano abilità di moduli diversi, partono da un testo da tradurre, chiedono di giudicare cinque affermazioni o di accorgersi di una condizione nascosta, e vanno risolti in due minuti e mezzo tra cinque opzioni.
- **La proposta, in tre parti.**
  1. **Due livelli nuovi**: 4 = «TOL», 5 = «sfida». I livelli 1-3 restano identici: nessun esercizio già fatto cambia. La difficoltà automatica porta al livello 4 le abilità padroneggiate.
  2. **Il livello 4 nei generatori esistenti** dove il TOL fa domande su un'abilità sola (trappole, stime, «quante soluzioni ha»): una cinquantina di generatori, elencati nella sezione 3.5.
  3. **Dieci abilità composte** in un modulo nuovo, `V1.M15` «Verso il TOL», con sei lezioni brevi di strategia: ogni esercizio combina due o più abilità oppure parte da un testo. Sono le famiglie della sezione 3.
- **Prima** serve un'impalcatura (sezione 6, due chat sul motore e sull'app), **poi** una chat per famiglia o per gruppo di moduli. Piano e messaggi pronti da incollare nella sezione 7: 18 chat, in ordine di utilità per il TOL.

## 1. Che cosa manca oggi

Il livello 3 contiene già catene *dentro* un'abilità: `V1.M09.A02` arriva alla sostituzione $t = a^x$ con un valore di $t$ negativo, `V1.M09.A07` a $e^{2x} - s\,e^x + p \gtrless 0$, `V1.M10.A10` alle equazioni di secondo grado in $\sin x$. Mancano tre cose:

- **Incroci tra moduli**: un dominio con una radice e un logaritmo al denominatore, una disequazione fratta con un logaritmo, un problema di geometria che si chiude con la trigonometria.
- **Il testo**: percentuali di percentuali, medie da combinare, età, probabilità date in percentuale. La difficoltà è scrivere l'equazione, non risolverla.
- **La forma del TOL**: cinque opzioni costruite sugli errori, «quale delle seguenti è vera», «quante soluzioni ha», stime tra potenze di 10, l'opzione «non è possibile rispondere con i dati assegnati», l'opzione assurda che un controllo di plausibilità scarta.

Nel Politest i capitoli più lunghi sono geometria (piana, analitica e dello spazio: circa un quarto dei quesiti), algebra e funzioni (esponenziali, logaritmi, goniometria); diversi quesiti sono classificati con due argomenti («Funzioni; disequazioni logaritmiche, disequazioni con termini in valore assoluto», «Logica e algebra; problemi esprimibili con sistemi di equazioni», «Logica e statistica; percentuali»).

## 2. Scala di difficoltà

### 2.1 Proposta: livelli 4 «TOL» e 5 «sfida»

| Livello | Che cosa vuol dire | Come si risponde |
| --- | --- | --- |
| 1, 2, 3 | Come oggi (specifica, sezione 4). Cambia solo la frase del livello 2: «livello tipico di verifica» (non più «e di TOL») | come oggi |
| **4 · TOL** | Un quesito del TOL: si risolve senza calcolatrice in circa 2-3 minuti e ha almeno una di queste difficoltà: due abilità da combinare, una condizione nascosta (trappola), una stima, un testo da tradurre, cinque affermazioni da giudicare. Numeri puliti: la difficoltà è vedere la strada, non fare i conti | **scelta multipla a 5 opzioni** (decisione D2) |
| **5 · sfida** | Oltre il TOL: tre o più passaggi, oppure un parametro, oppure casi da distinguere; come i quesiti più difficili del Politest, ma senza opzioni a cui appoggiarsi | **risposta scritta**, sempre (decisione D2): la scelta multipla al livello 5 è rifiutata |

Regole nuove per i generatori:

- I livelli 1-3 li hanno tutti i generatori del Volume 1; **4 e 5 sono facoltativi**. Gli esercizi composti hanno i livelli **2, 3, 4, 5** (un composto non è mai «applicazione diretta»).
- **Dal livello 4, almeno quattro risposte sbagliate previste per ogni seme** (cinque opzioni, come al TOL), ognuna con il suo codice di errore.
- Un generatore che riceve il livello 4 **non cambia** gli esercizi dei livelli 1-3: il generatore casuale di un esercizio dipende già dal livello (`Rng.forExercise(codice, livello, seme)`), quindi il ramo nuovo di `buildModel` non sposta nessuna estrazione. Nei semi congelati si aggiungono solo le righe del livello 4.
- Le opzioni come «Non è possibile rispondere con i dati assegnati» o «È notte» sono tipiche del TOL. Per tenere la regola «ogni opzione sbagliata ha il suo codice» si aggiungono due voci al catalogo (sezione 3.0): chi sceglie quelle opzioni fa un errore vero, e il diario lo vede.

### 2.2 Difficoltà automatica

| Padronanza dell'abilità | Livello di partenza oggi | Proposto |
| --- | --- | --- |
| nuovo | 1 | 1 |
| in apprendimento | 2 | 2 |
| consolidato | 3 | 3 |
| padroneggiato | 3 | **4** (3 se l'abilità non ha il livello 4) |

Il livello si tiene sempre tra il più basso e il più alto che l'abilità ha (un composto nuovo parte da 2). In una serie resta la regola di oggi: scende di uno dopo due errori di fila, sale di uno dopo tre giuste di fila; si arriva al 5 solo dove esiste.

### 2.3 Padronanza, ripasso, «Lo so già»

- **Merito di una risposta giusta**: livello 4 e 5 valgono 1, come il 3 (oggi 1 = 0,7, 2 = 0,9, 3 = 1). Così il punteggio resta tra 0 e 1 e le soglie non cambiano; «padroneggiato» chiede due giuste di livello 3 *o superiore* (il codice di oggi conta già `livello ≥ 3`).
- **Ripasso a intervalli**: invariato. L'effetto nuovo è nella partenza: un'abilità padroneggiata, quando torna nel ripasso, si ripassa al livello 4.
- **«Lo so già»**: invariato (livelli 2, 2, 2, 3, 3).

### 2.4 Alternative

| | Che cosa si fa | Pro | Contro | Costo |
| --- | --- | --- | --- | --- |
| **A. Livelli 4 e 5 (proposta)** | livelli nuovi, facoltativi; i composti come abilità nuove | nessun esercizio già fatto cambia; si aggiunge dove serve, in ordine di utilità; la difficoltà automatica alza da sola le abilità padroneggiate | un tipo di dato cambia (versione dei dati 4, con conversione); i test durano di più | 2 chat ⚙ di impalcatura, 1 per il modulo nuovo, 7 per i composti, 7 per il livello 4 nei moduli (sezione 7) |
| B. Ricalibrare 1-3 | riscrivere i generatori perché il 3 diventi difficile | nessuna struttura nuova | circa 123 generatori da riscrivere (almeno 14 chat, più probabilmente 20-25); cambiano **tutti** i semi congelati e il registro di Andrea perde significato (un «livello 3 giusto» di ieri non è più lo stesso esercizio); cambiano le domande lampo delle lezioni; non risolve i composti | il più alto, e senza valore finché non è finito |
| C. Solo composti, con livelli 1-3 propri | abilità nuove, nessun livello nuovo | nessuna impalcatura dei livelli | la difficoltà automatica non può alzare le abilità padroneggiate; «livello 3» vorrebbe dire cose molto diverse da un'abilità all'altra; il TOL su un'abilità sola resta scoperto | il più basso |
| D. Solo una «modalità TOL» | il livello 3 mostrato con 5 opzioni e il cronometro | una sola chat | la difficoltà non sale: cambia solo la forma (è quello che farà comunque la simulazione) | 1 chat |

### 2.5 Che cosa cambiare nella specifica

Le modifiche le fa la prima chat dell'impalcatura (sezione 7, chat 1), anche nella copia «Compasso — Specifica» del Progetto, se può scriverci.

| Sezione | Cambio |
| --- | --- |
| 0, «Termini» | nuove righe: **Esercizio composto** = un'abilità che combina altre abilità (dichiarate dal generatore) o parte da un testo; **Quesito TOL** = esercizio di livello 4 |
| 2, Programma | Volume 1: `V1.M15` «Verso il TOL: esercizi composti» (decisione D1; la riga la scrive la chat 3) |
| 3, «Esercizi» | «difficoltà (automatica oppure 1, 2, 3)» → «automatica oppure uno dei livelli che l'abilità ha, da 1 a 5»; «Difficoltà automatica»: tabella della sezione 2.2 |
| 4, «Codici fissi» | una riga: le abilità composte hanno codici di abilità normali (`V1.M15.A02`) |
| 4, «Generatori» | «Dichiara»: anche, per un composto, le abilità che combina. «Restituisce»: le risposte sbagliate previste possono dire in quale passaggio nasce l'errore e a quale abilità appartiene. «Livelli di difficoltà»: il testo della sezione 2.1 (1-3 per tutti, 4 e 5 facoltativi, composti 2-5, dal 4 almeno quattro sbagliate) |
| 5, «Come si riconosce un errore» | «In un esercizio composto l'app dice anche in quale passaggio è nato l'errore e porta alla lezione di quel passaggio» |
| 7, «Tipi di risposta» | scelta multipla: «5 opzioni al livello 4 e nella simulazione»; una riga nuova: «al livello 4 l'esercizio si mostra sempre come scelta multipla a 5 opzioni; al livello 5 si risponde scrivendo» (decisione D2) |
| 8, «Simulazione TOL» | «Quesiti presi dai generatori del Volume 1 al livello 4 (al 3 mostrato come scelta multipla, se il generatore non ha il 4), compresi gli esercizi composti»; «prevalenza di livello 2» → «livello 4»; la distribuzione per aree della sezione 5.3 come proposta da tarare sulla Demo TOL |
| 9, «Livelli di padronanza» | «la difficoltà dell'esercizio (livello 1, 2, 3)» → «(livelli da 1 a 5; il 4 e il 5 valgono come il 3)» |
| 13, Ordine di costruzione | tra la 5 e la 6: «5b. Esercizi composti e livelli 4-5 (`docs/COMPOSTI.md`), tutta prima della fase 6» (decisione D3) |

## 3. Famiglie di esercizi composti

### 3.0 Regole comuni

**Composto o livello 4?** Se tutti i passaggi stanno nella lezione di un'abilità che esiste già, l'esercizio è il **livello 4 (o 5) di quel generatore**, con lo stesso codice. Se i passaggi vengono da due o più abilità (anche dello stesso modulo, se hanno lezioni diverse), oppure da un testo che nessuna abilità allena, è un'**abilità composta** nuova.

**Costruzione all'indietro a catena.** Un composto è una catena di *pezzi* (in codice `Part`): ogni pezzo è un passaggio che appartiene a un'abilità di base (dominio di un logaritmo, segno di una frazione, sostituzione $t = a^x$). Si sceglie la soluzione finale con numeri puliti, poi si risale pezzo per pezzo: ogni pezzo riceve l'oggetto che deve produrre e costruisce quello da cui parte. Il testo, i passaggi (raggruppati per pezzo, con il nome dell'abilità) e le risposte nascono dal modello, come in ogni generatore (`buildModel` è l'unico punto che usa il generatore casuale, `draftOf` ricava il resto).

**Errori su più passaggi.** Ogni risposta sbagliata prevista è **un errore in un solo pezzo**, poi la catena prosegue giusta: l'errore si propaga fino alla risposta finale. Esempio: in $\dfrac{\ln x - 1}{\ln x + 1} \ge 0$ chi dimentica il dominio $x > 0$ (pezzo «dominio») arriva a $x < \frac1e \lor x \ge e$, anche se la tabella dei segni dopo è giusta. Regole:

- la risposta sbagliata porta il codice dell'errore, **l'abilità del pezzo** (`part`) e **il passaggio** in cui nasce (`step`), così l'app può dire «l'errore è nel passaggio 2, il dominio» e portare alla lezione di quel passaggio (impalcatura I2);
- se un errore rende impossibile il pezzo dopo (un argomento negativo, un valore di $t$ irrazionale dove servirebbe una potenza), il candidato vale `null` e si scarta, come oggi; se capita spesso, si scelgono numeri per cui i cinque errori principali danno risultati puliti e diversi (estrazione ripetuta, come nel generatore dei determinanti);
- **due errori insieme** si modellano solo al livello 4, per le opzioni (chat 12 del controllo generale, D01-03: se ogni opzione ha un errore solo, la giusta è quella che somiglia a tutte e si indovina); in una risposta scritta danno `NON_CLASSIFICATO`. Per l'ordine delle opzioni contano gli errori più frequenti al TOL: la condizione dimenticata viene prima del segno sbagliato.

**Forme del TOL** (si applicano ai composti e al livello 4 dei generatori esistenti):

| Forma | Esempio | Come si costruisce |
| --- | --- | --- |
| Risultato tra 5 | «La disequazione … è verificata per» | risposta di tipo insieme o numero, mostrata con 5 opzioni |
| Quale è vera / falsa | «Siano $a$, $b$ interi positivi con $3a = 2b$. Quale deduzione è corretta?» | `choice` scritta a mano: un'affermazione vera, quattro false che nascono da errori; verità decisa provando i numeri (sezione 3.4) |
| Quante soluzioni / verdetto | «L'equazione … in $[0; 2\pi)$ ha» | `choice` sul conteggio, oppure sulla somma delle soluzioni quando i conteggi sbagliati coincidono (esempio T2) |
| Stima | «$20^{11}$ è compreso tra» | intervalli tra potenze di 10; le sbagliate sbagliano la potenza |
| Trappola | «Sia $x < 2$. Allora $\sqrt{4(x-2)^2}$ è uguale a» | la condizione nascosta è il pezzo da cui nasce la sbagliata principale |
| Dati insufficienti / opzione assurda | «Non è possibile rispondere con i dati assegnati», «È notte» | al più **una** per esercizio, con le voci nuove `LOG.DATI_INSUFFICIENTI` e `LOG.RISPOSTA_IMPLAUSIBILE` |

**Riuso dei generatori esistenti.** Non si chiama mai il `generate()` di un altro generatore (il suo testo e le sue sbagliate sono per il suo esercizio, e le sue estrazioni sono sue). Si riusano:

- gli strumenti di `src/generatori/comuni/` (per esempio `polySet` e `agreesEverywhere` in `inequalities.ts`, `solutionsFromCandidates` e `cleanSurds` in `equations.ts`, `domainOf` in `fractions.ts`, `exactTrig` in `trig.ts`, `binomial` in `counting.ts`, `meanOf` in `statistics.ts`, `distinctWrongSets` in `wrong.ts`);
- le funzioni di un generatore che servono a un composto, **spostate in `comuni/`** senza cambiare l'ordine delle estrazioni del generatore da cui vengono (i semi congelati lo controllano: se cambia una riga, lo spostamento è sbagliato);
- i passaggi già scritti dal motore (`signStudySteps`, `solveQuadratic`, `factorPolynomial`).

**Voci nuove del catalogo** (proposte; la chat che le usa per prima controlla che non esistano già con un altro nome, le aggiunge con la riga nella specifica e il controllo in `scripts/verifica-esempi-errori.py`):

| Codice proposto | Nome | Esempio |
| --- | --- | --- |
| `LOG.DA_UN_ESEMPIO` | Conclusione generale tratta da un esempio | da $3a = 2b$ e dal solo caso $a = 2$, $b = 3$: «$a + b$ è dispari» |
| `LOG.DATI_INSUFFICIENTI` | Dati creduti insufficienti | sceglie «non si può rispondere» quando i dati bastano |
| `LOG.RISPOSTA_IMPLAUSIBILE` | Risposta che un controllo di plausibilità scarta | una probabilità maggiore di 1, una lunghezza negativa, «è notte» |
| `LOG.ALTRA_DOMANDA` | Risposto a una domanda diversa da quella del testo | dà l'età di Marco invece di quella di Luca, o l'età tra due anni invece di oggi |
| `CALC.RAPPORTO_PARTE_TUTTO` | Rapporto tra le parti confuso con la frazione del totale | uomini e donne in rapporto $3:5$, quindi «gli uomini sono $\frac35$ del totale» (sono $\frac38$) |
| `GEO.RAGGIO_DIAMETRO` | Raggio e diametro confusi | il diametro di una semicirconferenza di raggio 5 preso lungo 5 |
| `COND.AUSILIARIA_IMPOSSIBILE` | Valore impossibile dell'incognita ausiliaria non scartato | in $\sin^2 x + \sin x - 2 = 0$ il valore $\sin x = -2$ contato come soluzione. **Aggiunta** con il livello 4 di `V1.M10.A10`; per gli esponenziali `V1.M09.A02` usa già `CALC.ESPONENTE_NEGATIVO` |

### 3.1 Catene tra moduli

#### `V1.M15.A02` Domini composti (radici, logaritmi, frazioni)

- **Abilità coinvolte**: `V1.M08.A02` (domini con frazioni e radici), `V1.M09.A05` (domini con i logaritmi), `V1.M06.A02` e `A04` (segno di un trinomio, fratte), `V1.M09.A07` (disequazioni logaritmiche, per $\log \ge 0$).
- **Livelli**. 2: due condizioni di moduli diversi, estremi interi ($\sqrt{x-1} + \ln(5-x)$). 3: tre condizioni, una delle quali «≠» (logaritmo al denominatore). 4: forma TOL, con una trappola (base tra 0 e 1, logaritmo sotto radice). 5: estremi irrazionali e punti esclusi dentro gli intervalli.
- **Errori su più passaggi**: `COND.LOGARITMO` (argomento $> 0$ dimenticato, o $\ge 0$), `COND.RADICE_PARI`, `COND.DENOMINATORE` (il logaritmo al denominatore che si annulla), `DISEQ.BASE_MINORE_DI_UNO`, `DISEQ.ESTREMI`, `DISEQ.SECONDO_GRADO`, `ALG.RADICE_DEL_QUADRATO` ($x^2 > 3$ letto $x > \sqrt3$), `DISEQ.UNIONE_INTERSEZIONE` (le condizioni unite invece che intersecate).
- **Costruzione**: si scelgono gli estremi (interi; al 5 anche $\pm\sqrt k$) e i punti da escludere, poi i pezzi: il radicando lineare dal suo estremo, l'argomento del logaritmo come trinomio con zeri scelti (`polySet`), il denominatore $\log_a g(x)$ con $g(x) = 1$ in punti puliti. Si riusano i pezzi di `V1.M09.A05` e `V1.M08.A02` spostati in `comuni/`. **Verifica**: per punti con conti esatti, come `V1.M09.A05` (radicandi $\ge 0$, argomenti $> 0$, denominatori $\ne 0$ se e solo se il punto sta nella risposta). È il **generatore di riferimento dei composti** (chat 4).

Esempio C1, livello 3. *Trova il dominio di* $f(x) = \dfrac{\sqrt{4 - x}}{\log_5 x}$. Risposta $(0; 1) \cup (1; 4]$. Sbagliate: $(0; 4]$ `COND.DENOMINATORE`; $(-\infty; 1) \cup (1; 4]$ `COND.LOGARITMO`; $(0; 1) \cup (1; +\infty)$ `COND.RADICE_PARI`; $(0; 1) \cup (1; 4)$ `DISEQ.ESTREMI`.

Esempio C2, livello 4. *Il dominio di* $f(x) = \sqrt{\log_{1/2}(x - 1)}$ *è*:

- A. $1 < x \le 2$ — giusta: $x - 1 > 0$ e $\log_{1/2}(x-1) \ge 0 \iff x - 1 \le 1$
- B. $x \ge 2$ — `DISEQ.BASE_MINORE_DI_UNO` (verso non invertito)
- C. $x > 1$ — `COND.RADICE_PARI` (manca $\log \ge 0$)
- D. $1 < x < 2$ — `DISEQ.ESTREMI` ($\log > 0$ invece di $\ge 0$)
- E. $1 \le x \le 2$ — `COND.LOGARITMO` (argomento $\ge 0$)

Esempio C3, livello 5. *Trova il dominio di* $f(x) = \dfrac{\sqrt{3 - x}}{\ln(x^2 - 3)}$. Risposta $(-\infty; -2) \cup (-2; -\sqrt3) \cup (\sqrt3; 2) \cup (2; 3]$. Sbagliate: $(-\infty; -\sqrt3) \cup (\sqrt3; 3]$ `COND.DENOMINATORE` ($\ln = 0$ per $x = \pm2$ dimenticato); $(-\sqrt3; \sqrt3)$ `DISEQ.SECONDO_GRADO`; $(\sqrt3; 2) \cup (2; 3]$ `ALG.RADICE_DEL_QUADRATO`; $(-\infty; -2) \cup (-2; -\sqrt3) \cup (\sqrt3; 2) \cup (2; +\infty)$ `COND.RADICE_PARI`.

#### `V1.M15.A03` Disequazioni composte con esponenziali e logaritmi

- **Abilità coinvolte**: `V1.M06.A03` e `A04` (prodotto e fratte con la tabella dei segni), `V1.M06.A07` (valore assoluto), `V1.M09.A07` (disequazioni esponenziali e logaritmiche), `V1.M09.A05` (dominio).
- **Livelli**. 2: prodotto di un fattore esponenziale e uno di primo grado, $(2^x - 8)(x - 1) \le 0$. 3: valore assoluto di un logaritmo, $2 - |\log_3 x| > 0$; fratta con un solo logaritmo. 4: fratta in $\ln x$ con la sostituzione, forma TOL. 5: fratta con un esponenziale al numeratore e un logaritmo al denominatore (dominio, zero del denominatore, due segni da studiare).
- **Errori su più passaggi**: `COND.LOGARITMO` (dominio), `DISEQ.SEGNO_DENOMINATORE` (moltiplica per il denominatore), `COND.DENOMINATORE` (zero del denominatore incluso), `ALG.INCOGNITA_AUSILIARIA` (estremi di $t = \ln x$ presi per estremi di $x$), `DISEQ.BASE_MINORE_DI_UNO`, `ALG.VALORE_ASSOLUTO_CASO`, `DISEQ.VALORE_ASSOLUTO`, `DISEQ.ESTREMI`.
- **Costruzione**: si sceglie la soluzione (estremi come $e$, $\frac1e$, $\ln 2$, potenze intere), poi i fattori con i loro zeri; la tabella dei segni con fattori non polinomiali si fa già dando gli zeri (`signTable` con `zeros`), e si restringe al dominio $x > 0$ con l'opzione `domain` (impalcatura I3, fatta). In alternativa, dove si può, si studia il segno nella variabile $t = \ln x$ e si torna alla $x$ (è il metodo della lezione). Si riusano i pezzi di `V1.M09.A07` (estremi con $e$ e $\ln$) e di `V1.M06.A04`. **Verifica**: per punti, come `V1.M09.A07` (la disequazione del testo, falsa dove un logaritmo non esiste).

Esempio C4, livello 4. *La disequazione* $\dfrac{\ln x - 1}{\ln x + 1} \ge 0$ *è verificata per*:

- A. $0 < x < \dfrac1e$ oppure $x \ge e$ — giusta
- B. $x < \dfrac1e$ oppure $x \ge e$ — `COND.LOGARITMO`
- C. $x < -1$ oppure $x \ge 1$ — `ALG.INCOGNITA_AUSILIARIA`
- D. $0 < x \le \dfrac1e$ oppure $x \ge e$ — `COND.DENOMINATORE`
- E. $x \ge e$ — `DISEQ.SEGNO_DENOMINATORE`

Esempio C5, livello 3 (lo stesso testo di un quesito del Politest). *Risolvi* $2 - |\log_3 x| > 0$. Risposta $\left(\frac19; 9\right)$. Sbagliate: $(0; 9)$ `ALG.VALORE_ASSOLUTO_CASO`; $\left(0; \frac19\right) \cup (9; +\infty)$ `DISEQ.VALORE_ASSOLUTO`; $(-2; 2)$ `ALG.INCOGNITA_AUSILIARIA`; $\left[\frac19; 9\right]$ `DISEQ.ESTREMI`.

Esempio C6, livello 5. *Risolvi* $\dfrac{4 - 2^x}{\log_3 x} \ge 0$. Risposta $(1; 2]$. Sbagliate: $[1; 2]$ `COND.DENOMINATORE`; $(0; 2]$ `DISEQ.SEGNO_DENOMINATORE`; $(1; 2)$ `DISEQ.ESTREMI`.

#### Catene di sostituzione dentro un'abilità: livello 4 di generatori esistenti

Esponenziali, logaritmiche, goniometriche e con il valore assoluto che diventano di secondo grado **non sono composti**: la sostituzione sta già nella lezione di quelle abilità (e il livello 3 la usa). Il livello 4 le porta nella forma del TOL: opzioni costruite sui valori impossibili dell'incognita ausiliaria, conteggio o somma delle soluzioni in un intervallo, basi miste ($4^x$ e $2^{x+1}$), $a^x + k\,a^{-x}$. Generatori: `V1.M09.A02`, `A06`, `A07`; `V1.M10.A10`, `A11`; `V1.M05.A04`, `A07`.

Esempio T1, livello 4 di `V1.M09.A02`. *L'insieme delle soluzioni di* $4^x - 2^{x+1} - 8 = 0$ *è*:

- A. $\{2\}$ — giusta: con $t = 2^x$, $t^2 - 2t - 8 = 0$, $t = 4$ oppure $t = -2$ (impossibile)
- B. $\{-1;\ 2\}$ — `CALC.ESPONENTE_NEGATIVO` ($2^x = -2$ letta $2^x = 2^{-1}$)
- C. $\{-2;\ 4\}$ — `ALG.INCOGNITA_AUSILIARIA`
- D. $\{1\}$ — `ALG.FORMULA_RISOLUTIVA` ($t = -4$ oppure $t = 2$)
- E. $\left\{\log_2 \dfrac{1 + \sqrt{41}}{2}\right\}$ — `ALG.ESPONENZIALE_SOMMA` ($2^{x+1}$ letto $2^x + 2$)

Esempio T2, livello 4 di `V1.M10.A10`. *La somma delle soluzioni di* $2\sin^2 x - 3\sin x + 1 = 0$ *in* $[0; 2\pi)$ *è*:

- A. $\dfrac{3\pi}{2}$ — giusta: $\sin x = 1$ dà $\frac\pi2$, $\sin x = \frac12$ dà $\frac\pi6$ e $\frac{5\pi}6$
- B. $\dfrac{2\pi}{3}$ — `TRIG.SOLUZIONI_PERSE`
- C. $\dfrac{9\pi}{2}$ — `ALG.FORMULA_RISOLUTIVA` ($\sin x = -1$, $\sin x = -\frac12$)
- D. $2\pi$ — `TRIG.SENO_COSENO` (risolta con il coseno)
- E. $\dfrac32$ — `ALG.INCOGNITA_AUSILIARIA`

Qui si chiede la somma e non il numero di soluzioni perché tre errori diversi darebbero lo stesso conteggio (due soluzioni): con la somma le cinque opzioni sono tutte diverse.

### 3.2 Problemi con testo

Regole comuni: il testo è breve (tre righe al più sul telefono), con nomi e contesti che cambiano dal seme; i numeri si scelgono all'indietro perché la risposta e le sbagliate siano pulite; i passaggi cominciano sempre con **la traduzione** («chiamo $u$ il numero degli uomini…»), perché è lì che nasce l'errore più frequente. Il ricalcolo dal testo (sympy, fuori dal repository) legge i numeri con espressioni regolari forma per forma, come per i problemi di `V1.M13`.

#### `V1.M15.A04` Percentuali e proporzioni nei problemi

- **Abilità coinvolte**: `V1.M03.A10` (percentuali), `V1.M05.A01` (equazioni di primo grado), proporzioni (`V1.M03.A03`).
- **Livelli**. 2: dal totale alla parte e viceversa con due dati («il 40% sono esperti, gli altri 45 principianti»). 3: variazioni successive e ritorno al valore iniziale. 4: forma TOL (percentuali di percentuali, prezzi in due valute, «aumentato più del 10%?»). 5: tre variazioni con un dato incognito in mezzo.
- **Errori**: `CALC.PERCENTUALI_SUCCESSIVE`, `CALC.PERCENTUALE` (base sbagliata, fattore preso come variazione, solo l'ultima variazione annullata), `CALC.RAPPORTO_PARTE_TUTTO` (voce nuova), `LOG.DATI_INSUFFICIENTI` (voce nuova).
- **Costruzione**: si sceglie il risultato (un numero intero di persone, una percentuale con al più una cifra decimale o un periodico semplice come $33{,}\overline3\%$), poi i fattori in razionali esatti; riuso dei conti di `V1.M03.A10.g1` spostati in `comuni/`. **Verifica**: il risultato, applicato al contrario, ridà i dati del testo.

Esempio C7, livello 4. *Il prezzo di un articolo aumenta del 25% e poi diminuisce del 40%. Di quanto per cento deve aumentare per tornare al prezzo iniziale?*

- A. di $\dfrac{100}{3}\%$, cioè circa il $33{,}3\%$ — giusta: $1{,}25 \cdot 0{,}6 = 0{,}75$ e $\frac{1}{0{,}75} = \frac43$
- B. del 15% — `CALC.PERCENTUALI_SUCCESSIVE` ($+25 - 40 = -15$)
- C. del 25% — `CALC.PERCENTUALI_SUCCESSIVE` (per tornare indietro la stessa percentuale: il totale è sceso del 25%)
- D. del 40% — `CALC.PERCENTUALE` (annullata solo l'ultima variazione)
- E. del 75% — `CALC.PERCENTUALE` (il fattore $0{,}75$ preso come variazione)

#### `V1.M15.A05` Medie nei problemi

- **Abilità coinvolte**: `V1.M14.A03` (media ponderata), `V1.M14.A05` (come cambia la media), `V1.M05.A01`, `V1.M07.A06` (dal testo al sistema).
- **Livelli**. 2: media di due gruppi. 3: un dato mancante (il voto minimo per arrivare a una media). 4: dalle medie al rapporto tra i gruppi (quesito 37 del Test di autovalutazione 1). 5: due gruppi che cambiano (uno entra, uno esce) con la media finale data.
- **Errori**: `STAT.MEDIA_PONDERATA`, `STAT.MEDIA_AGGIORNATA`, `ALG.COEFFICIENTE_INVERTITO`, `CALC.RAPPORTO_PARTE_TUTTO` (nuova), `LOG.DATI_INSUFFICIENTI` (nuova).
- **Costruzione**: si sceglie il rapporto (o il dato mancante) piccolo e pulito, poi le medie dei gruppi a distanze intere dalla media totale; riuso di `meanOf` (`comuni/statistics.ts`). **Verifica**: con gruppi veri di persone (per esempio 3 e 5, 6 e 10) la media totale torna.

Esempio C8, livello 4. *In un gruppo l'età media è 25 anni; quella degli uomini è 30 e quella delle donne 22. Il rapporto tra il numero degli uomini e quello delle donne è*:

- A. $\dfrac35$ — giusta: $30u + 22d = 25(u + d)$, quindi $5u = 3d$
- B. $\dfrac53$ — `ALG.COEFFICIENTE_INVERTITO`
- C. $\dfrac38$ — `CALC.RAPPORTO_PARTE_TUTTO` (la frazione degli uomini sul totale)
- D. $\dfrac58$ — `CALC.RAPPORTO_PARTE_TUTTO` (la frazione delle donne sul totale)
- E. non si può dire senza sapere quante persone ci sono — `LOG.DATI_INSUFFICIENTI`

#### `V1.M15.A06` Problemi che diventano equazioni o sistemi

- **Abilità coinvolte**: `V1.M07.A06` (problemi con i sistemi), `V1.M05.A01` e `A02`, `V1.M01.A09` (tradurre le frasi).
- **Livelli**. 2: un'equazione di primo grado da un testo di due frasi. 3: sistema di due equazioni (età, numeri, monete). 4: forma TOL con il verdetto («si possono dedurre le età», «Sara è più vecchia», «servono altri dati», come il quesito 99 del Politest). 5: secondo grado (somma e prodotto, aree) con una soluzione da scartare perché il testo la vieta.
- **Errori**: `CALC.SEGNO_TRASPORTO`, `LOG.ALTRA_DOMANDA` (nuova), `COND.SOLUZIONI_ESTRANEE` (la soluzione negativa tenuta), `LOG.DATI_INSUFFICIENTI` (nuova). Una voce per la frase tradotta al contrario («il triplo» scritto dalla parte sbagliata) serve solo se dà numeri credibili: negli esempi provati dà età negative o frazionarie, quindi per ora non si propone.
- **Costruzione**: si scelgono le incognite (età, numeri) e i coefficienti del testo; si accettano solo i numeri per cui le risposte sbagliate sono tutte diverse e positive (estrazione ripetuta). **Verifica**: la soluzione rende vere le frasi del testo, riscritte a parte come relazioni.

Esempio C13, livello 3 (numeri trovati con la ricerca descritta qui sopra). *Oggi Marco ha il quadruplo degli anni di Luca; tra 2 anni ne avrà il triplo. Quanti anni ha Luca oggi?* Risposta 4 ($4L + 2 = 3(L + 2)$). Sbagliate: 8 `CALC.SEGNO_TRASPORTO` ($4L - 3L = 6 + 2$); 16, 6 e 18 `LOG.ALTRA_DOMANDA` (Marco oggi, Luca tra 2 anni, Marco tra 2 anni).

*Deciso nella chat 13*: «non si può dire» c'è in ogni esercizio del livello 4 ed è giusta circa tre volte su dieci; al suo posto, tra le sbagliate, valori possibili con `LOG.DA_UN_ESEMPIO`. `V1.M01.A09` non è tra le abilità combinate.

#### `V1.M15.A07` Probabilità e conteggi da un testo

- **Abilità coinvolte**: `V1.M13.A01`-`A07`, `V1.M01.A03` (diagrammi di Venn), `V1.M03.A10` (percentuali).
- **Livelli**. 2: conteggio con un vincolo («due amici ai due estremi della fila»). 3: probabilità con un'unione o un'intersezione date in percentuale. 4: forma TOL (difetti di due tipi, rigori segnati in casa e fuori, bandierine uguali). 5: probabilità totale e Bayes da un testo con tre percentuali.
- **Errori**: `STAT.EVENTI_NON_DISGIUNTI`, `LOG.INCLUSIONE_ESCLUSIONE`, `STAT.INDIPENDENZA`, `STAT.PERCORSO_SOLO`, `STAT.ELEMENTI_UGUALI`, `STAT.SCELTE_SOMMATE`, `STAT.ORDINE_CONTA`, `LOG.DATI_INSUFFICIENTI`.
- **Costruzione**: si scelgono le probabilità (percentuali intere) in modo che le regioni del diagramma siano tutte non negative; riuso di `comuni/counting.ts`. **Verifica**: con una popolazione di 100 (o 1000) elementi costruita regione per regione, contando.

Esempio C9, livello 4. *Un bullone è difettoso se ha il peso o le dimensioni sbagliate. Il 7% dei bulloni ha il peso sbagliato, il 4% le dimensioni sbagliate, il 3% entrambi. Che percentuale dei bulloni è difettosa?*

- A. 8% — giusta: $7 + 4 - 3$
- B. 11% — `STAT.EVENTI_NON_DISGIUNTI`
- C. 5% — `LOG.INCLUSIONE_ESCLUSIONE` (contati quelli con un difetto solo)
- D. 10,72% — `STAT.INDIPENDENZA` ($7\% + 4\% - 7\% \cdot 4\%$: indipendenza supposta, mentre il 3% è un dato)
- E. Non è possibile rispondere con i dati assegnati — `LOG.DATI_INSUFFICIENTI`

#### `V1.M15.A08` Geometria con più figure

- **Abilità coinvolte**: `V1.M11.A04` (Pitagora, Euclide), `A05` (similitudine), `A06` (circonferenza), `A07` (aree), `A10`-`A11` (solidi).
- **Livelli**. 2: una figura dentro un'altra con un solo legame (quadrato inscritto in un cerchio). 3: due legami (trapezio in una semicirconferenza, triangolo equilatero con i cerchi inscritto e circoscritto). 4: forma TOL, anche «quale è vera» sui rapporti di aree e perimetri (quadrato ed esagono regolare nello stesso cerchio, sfere inscritta e circoscritta a un cubo). 5: solidi con una sezione (cono tagliato, sfera in un cilindro) e una similitudine.
- **Errori**: `GEO.PITAGORA_IPOTENUSA`, `GEO.LATO_ALTEZZA`, `GEO.FORMULA_SOLIDO` (formula di area o volume confusa), `GEO.SIMILITUDINE`, `GEO.RAGGIO_DIAMETRO` (nuova), `GEO.SETTORE_ARCO`.
- **Costruzione**: si sceglie una terna pitagorica (o radicali semplici) per i lati che servono, poi la figura; i numeri delle risposte come `Surd`. **Verifica**: con le coordinate (vertici calcolati in virgola mobile, area con la formula di Gauss), una strada diversa dai `Surd` del modello, come in `V1.M11`.

Esempio C10, livello 4. *Un trapezio isoscele è inscritto in una semicirconferenza di raggio 5 cm, con la base maggiore sul diametro; l'altezza è 4 cm. L'area del trapezio è*:

- A. $32\ \text{cm}^2$ — giusta: metà della base minore $= \sqrt{5^2 - 4^2} = 3$, area $\frac{(10 + 6) \cdot 4}{2}$
- B. $64\ \text{cm}^2$ — `GEO.FORMULA_SOLIDO` (senza il diviso 2)
- C. $16\sqrt5\ \text{cm}^2$ — `GEO.LATO_ALTEZZA` (il lato obliquo $2\sqrt5$ come altezza)
- D. $(20 + 4\sqrt{41})\ \text{cm}^2$ — `GEO.PITAGORA_IPOTENUSA` ($\sqrt{5^2 + 4^2}$)
- E. $22\ \text{cm}^2$ — `GEO.RAGGIO_DIAMETRO` (base maggiore lunga 5)

#### `V1.M15.A09` Trigonometria nei problemi

- **Abilità coinvolte**: `V1.M10.A12`, `A13` (triangoli), `V1.M10.A02`-`A03` (valori notevoli), `V1.M11.A04`, `V1.M03.A11` (confronti senza calcolatrice).
- **Livelli**. 2: un triangolo rettangolo da un testo (scala appoggiata, ombra). 3: due angoli da due punti (il palo visto sotto 15° e poi 30°). 4: forma TOL con gli intervalli di angoli o le stime. 5: teorema dei seni o del coseno in un problema con due triangoli.
- **Errori**: `TRIG.SENO_COSENO` (anche il reciproco per la tangente, come in `V1.M10.A10`), `GEO.PITAGORA_IPOTENUSA`, `GEO.LATO_ALTEZZA`, `CALC.CONFRONTO_NUMERI` ($\sqrt3$ confrontato male con 2), `TRIG.GRADI_RADIANTI`, `LOG.RISPOSTA_IMPLAUSIBILE` (nuova).
- **Costruzione**: angoli notevoli (multipli di 15°, `exactTrig`), lunghezze scelte perché le risposte siano intere o radicali semplici. **Verifica**: coordinate dei punti e angoli ricalcolati con `atan2`.

Esempio C11, livello 4 (quesito 50 del Test di autovalutazione 1, con le opzioni rifatte sugli errori). *L'ombra di un campanile è lunga la metà della sua altezza. Detto $\alpha$ l'angolo del sole sull'orizzonte*:

- A. $\alpha \ge 60^\circ$ — giusta: $\tan\alpha = 2 > \sqrt3 = \tan 60^\circ$
- B. $\alpha < 30^\circ$ — `TRIG.SENO_COSENO` (cateti scambiati: $\tan\alpha = \frac12$)
- C. $30^\circ \le \alpha < 45^\circ$ — `GEO.PITAGORA_IPOTENUSA` ($\sin\alpha = \frac12$: l'altezza presa come ipotenusa)
- D. $45^\circ \le \alpha < 60^\circ$ — `CALC.CONFRONTO_NUMERI` («$\sqrt3 > 2$»)
- E. è notte — `LOG.RISPOSTA_IMPLAUSIBILE`

### 3.3 Quesiti in stile TOL

#### `V1.M15.A01` Deduzioni sui numeri («quale deduzione è corretta»)

- **Abilità coinvolte**: `V1.M01.A05` (necessaria e sufficiente), `V1.M01.A08` (deduzioni), `V1.M02.A02` (divisibilità), `V1.M06.A01` e `V1.M02.A08` (disuguaglianze e segni), `V1.M03.A04` (potenze).
- **Livelli**. 2: una condizione su un intero (pari, multiplo di), cinque affermazioni. 3: due interi legati da un'equazione ($3a = 2b$, $ab$ multiplo di 10). 4: reali con segni e valori assoluti («se $x < 0$ allora $x - |x| < 0$»; «$a < 3$ e $b \le 0$, allora $ab \ge 3b$»). 5: tre condizioni insieme, oppure affermazioni con «per ogni» ed «esiste». *Deciso nella chat 9*: al livello 5 si risponde sempre scrivendo (D2), quindi la deduzione è nel testo e si chiede un numero o un insieme: quanti controesempi ha «se $n$ è multiplo di 4 e di 6, allora è multiplo di 8» tra 1 e 100; per quali $k$ «se $k < x < k + 2$, allora $x^2 < 9$» vale per ogni $x$, oppure ha almeno un controesempio.
- **Errori**: `LOG.DA_UN_ESEMPIO` (nuova: l'affermazione vera per l'esempio più semplice), `LOG.INVERSA`, `LOG.NECESSARIA_SUFFICIENTE`, `DISEQ.VERSO_NON_INVERTITO` (moltiplicare per un negativo), `ALG.COEFFICIENTE_INVERTITO`, `ALG.RADICE_DEL_QUADRATO`.
- **Costruzione**: per ogni forma, un elenco di modelli di affermazione (`statement`, come in `V1.M07`) con la loro verità **decisa provando i numeri** (tutte le coppie che rispettano l'ipotesi fino a una soglia, più i casi limite) e, per le false, l'esempio per cui sembrano vere. Prima si sceglie quale opzione è vera, poi le quattro false. È il generatore più delicato da verificare: la verità di «per ogni» si prova su una famiglia parametrica (qui $a = 2k$, $b = 3k$) e non su un campione.

Esempio C12, livello 3. *Siano $a$ e $b$ interi positivi con $3a = 2b$. Quale deduzione è corretta?* (quesito 12 del Politest, opzioni rifatte):

- A. $a + b$ è multiplo di 5 — giusta: $a = 2k$, $b = 3k$, $a + b = 5k$
- B. $a + b$ è dispari — `LOG.DA_UN_ESEMPIO` (vero per $a = 2$, $b = 3$; falso per $k = 2$)
- C. $ab$ è pari ma non multiplo di 4 — `LOG.DA_UN_ESEMPIO`
- D. $a$ oppure $b$ è dispari — `LOG.DA_UN_ESEMPIO`
- E. $a$ è multiplo di 3 — `ALG.COEFFICIENTE_INVERTITO` (da $3a = 2b$ letto $a = 3k$, $b = 2k$)

#### `V1.M15.A10` Polinomi ed equazioni con un parametro

- **Abilità coinvolte**: `V1.M04.A05` (Ruffini e teorema del resto), `V1.M05.A08` (risolubilità con un parametro), `V1.M07.A02` (sistemi con un parametro), `V1.M12.A03` (rette con un parametro).
- **Livelli**. 2: resto della divisione per $x - a$ dato, trova $k$. 3: per quali $k$ un'equazione di secondo grado ha soluzioni reali. 4: forma TOL («per infiniti valori di $K$», «per nessun valore»; rette $2x + 3y + k = 0$ e $6x + ky + 9 = 0$). 5: due condizioni insieme (radici reali e positive; divisibile per $x^2 - 4$).
- **Errori**: `ALG.RUFFINI_SEGNO`, `CALC.REGOLA_SEGNI`, `CALC.MENO_POTENZA`, `ALG.PARAMETRO_COEFFICIENTE`, `ALG.SISTEMA_TERMINI_NOTI`, `DISEQ.SECONDO_GRADO`.
- **Costruzione**: si sceglie il valore del parametro, poi il polinomio o l'equazione; i polinomi si scelgono in modo che gli errori di segno diano valori diversi (attenzione ai polinomi in cui $P(1)$ e $P(-1)$ coincidono). **Verifica**: con la divisione del motore (`dividePolynomials`) e il discriminante.

Al livello 4 il resto si chiede in due mosse (chat 12, D01-11: trovare solo $k$ è l'esercizio del livello 2): *Il polinomio* $P(x) = x^3 + 4x^2 + kx - 6$ *è divisibile per* $x - 2$. *Il resto della divisione di* $P(x)$ *per* $x + 1$ *è*: $6$, perché $P(2) = 0$ dà $k = -9$ e $P(-1) = 6$.

Esempio C14, livello 2. *Il resto della divisione di* $2x^3 + kx^2 - x + 3$ *per* $x + 1$ *è 7. Allora $k$ vale*:

- A. $5$ — giusta: $P(-1) = -2 + k + 1 + 3 = k + 2 = 7$
- B. $3$ — `ALG.RUFFINI_SEGNO` ($P(1) = 7$)
- C. $1$ — `CALC.REGOLA_SEGNI` ($(-1)^3 = 1$)
- D. $7$ — `CALC.REGOLA_SEGNI` ($-(-1) = -1$)
- E. $-5$ — `CALC.MENO_POTENZA` ($(-1)^2 = -1$)

### 3.4 Come si verifica la verità di un'affermazione

Per le forme «quale è vera» (A01, A08, i livelli 4 con affermazioni) la verità **non si scrive a mano**: si ricalcola. Affermazioni su interi: si provano tutti i casi fino a una soglia e la famiglia parametrica che descrive l'ipotesi. Su reali: punti di prova esatti in ogni intervallo e sugli estremi (`probePoints`, `agreesEverywhere`). Su figure: coordinate. Il test controlla anche che vere e false siano bilanciate tra le posizioni (la giusta non deve essere sempre la stessa forma di frase).

### 3.5 Il livello 4 nei generatori esistenti

Da fare modulo per modulo (sezione 7), cominciando dai generatori segnati ★ (più frequenti nei materiali del Politecnico).

| Modulo | Generatori e forma del livello 4 |
| --- | --- |
| V1.M01 | ★`A03` Venn con tre insiemi in percentuale; `A07` negazioni di frasi del TOL; `A09` frasi con «solo se», «a meno che» in contesto numerico |
| V1.M02 | `A02` «quale deduzione» sulla divisibilità; `A07` «quale è vera» su razionali e irrazionali; `A08` ordinamento di cinque numeri |
| V1.M03 | ★`A04` somme di potenze uguali ($2^{15} + 2^{15}$), metà di $\left(\frac12\right)^{50}$; ★`A09` stime tra potenze di 10; `A10` percentuali in forma TOL; ★`A11` confronti con esponenti grandi |
| V1.M04 | `A05` resto con il parametro; `A08` MCD di polinomi tra 5 opzioni; `A09` semplificazioni con la condizione nascosta |
| V1.M05 | ★`A04` «due soluzioni positive e due negative»; ★`A05` la soluzione che annulla il denominatore; `A07` $\lvert x - 1\rvert = 1 - \lvert x\rvert$ (infinite soluzioni); `A08` per quanti valori del parametro |
| V1.M06 | ★`A03` $x^3 \le x^4$; ★`A04`; `A06`; `A07` |
| V1.M07 | `A02` e `A04` il parametro che rende le rette parallele o coincidenti; `A05` quante soluzioni ha il sistema |
| V1.M08 | `A02` domini tra 5 opzioni; `A06` e `A07` «quale è vera» sulle proprietà; `A09` contare le soluzioni dai grafici |
| V1.M09 | ★`A01` confronti tra potenze; ★`A02` (esempio T1); `A04` espressioni come $7^{2 + \log_7 x}$; ★`A06`; ★`A07` |
| V1.M10 | `A01` stime in radianti; ★`A06` «quale è vera» con $\beta = \pi - \alpha$; `A08` identità «per quali $x$»; ★`A09`-`A11` quante soluzioni o somma in $[0; 2\pi)$ (esempio T2); `A12`-`A13` |
| V1.M11 | ★`A04`; `A05` (raggio raddoppiato, altezza dimezzata); ★`A07` corone circolari e settori; `A11` |
| V1.M12 | `A03` rette con il parametro; `A04`; `A06` tangenti comuni a due circonferenze; ★`A10` luoghi da equazioni e sistemi |
| V1.M13 | ★`A02`-`A03` bandierine e posti con vincoli; `A05`; `A07` |
| V1.M14 | ★`A01` tabelle cumulate «se ne deduce che»; `A03`; `A04` varianza dopo una moltiplicazione; ★`A05` |

Due esempi verificati di livello 4 su un'abilità sola:

Esempio T3, livello 4 di `V1.M01.A03`. *In una città il 45% legge il giornale A, il 30% il B, il 15% il C; il 12% legge A e B, l'8% A e C, il 6% B e C, il 3% tutti e tre. Che percentuale non legge nessun giornale?* A. 33% (giusta); B. 36% `LOG.INCLUSIONE_ESCLUSIONE` (dimenticato chi li legge tutti e tre); C. 39% `LOG.INCLUSIONE_ESCLUSIONE` (tolto invece che aggiunto); D. 10% `STAT.EVENTI_NON_DISGIUNTI`; E. 67% `LOG.COMPLEMENTARE` (chi ne legge almeno uno).

Esempio T4, livello 4 di `V1.M14.A05`. *12 persone hanno età media 25 anni. Ne arrivano altre 3 e l'età media diventa 27. L'età media delle 3 nuove è*: A. 35 (giusta: $15 \cdot 27 - 12 \cdot 25 = 105$, diviso 3); B. 29 `STAT.MEDIA_PONDERATA` ($\frac{25 + m}{2} = 27$); C. 8 `STAT.MEDIA_AGGIORNATA` (i 2 anni in più per 12 persone invece di 15, divisi per 3: di quanto i nuovi superano la media, non la loro età); D. 33 e E. 19 `STAT.MEDIA_AGGIORNATA` (gli stessi 8 anni aggiunti alla vecchia media, o tolti dalla nuova). Il totale al posto della media, qui 105 o 135 anni, si vede solo quando può essere un'età (chat 12, D04-22).

## 4. Codici

### 4.1 Regole

- **I livelli non sono codici.** Aggiungere il livello 4 o 5 a un generatore esistente non cambia il suo codice né gli esercizi dei livelli 1-3 (sezione 2.1); nei semi congelati si aggiungono righe, non se ne cambiano.
- **Un'abilità composta è un'abilità come le altre**: codice `V{v}.M{nn}.A{nn}`, generatore `…g1`, padronanza propria, posto nel diario e nel ripasso. Così non cambia niente in `src/codici.ts`, nel registro dei tentativi né nel calcolo della padronanza.
- **Non si inventano forme nuove di codice** (per esempio `TOL.01` o `V1.C01`): servirebbero tipi, controlli e una padronanza a parte, e un codice di forma nuova non si potrebbe più togliere.
- **Niente varianti `.g2` per alzare la difficoltà**: una variante allena la stessa abilità con la stessa padronanza; per un'abilità sola basta il livello 4, per più abilità serve un'abilità composta.

### 4.2 Scelta di Andrea (D1 = a): modulo `V1.M15` «Verso il TOL: esercizi composti»

Quindicesimo modulo del Volume 1, ultimo del binario. Sei lezioni brevi di strategia, dieci abilità composte. Andrea l'ha approvata il 21 dicembre 2026 (decisione D1): i codici sono fissi. La chat 3 la copia in `docs/SCALETTE.md` con lo stato `approvata`.

| Lezione | Titolo · durata | Prerequisiti | Abilità |
| --- | --- | --- | --- |
| `V1.M15.L01` | Strategie per i quesiti a risposta multipla · 15 min (punteggio +1, −0,25, 0 e quando conviene rispondere; eliminare le opzioni; controesempi; sostituire un'opzione; controllo di plausibilità) | `V1.M01.L08`, `V1.M02.L02` | `A01` Deduzioni sui numeri |
| `V1.M15.L02` | Condizioni nascoste: domini e disequazioni composte · 20 min | `V1.M08.L02`, `V1.M06.L06`, `V1.M06.L07`, `V1.M09.L07` | `A02` Domini composti; `A03` Disequazioni composte con esponenziali e logaritmi |
| `V1.M15.L03` | Dal testo alle equazioni: percentuali, medie, età · 32 min (l'unica oltre i 20, decisione di Andrea) | `V1.M03.L08`, `V1.M14.L05`, `V1.M07.L06` | `A04` Percentuali e proporzioni nei problemi; `A05` Medie nei problemi; `A06` Problemi che diventano equazioni o sistemi |
| `V1.M15.L04` | Probabilità e conteggi nei problemi · 15 min | `V1.M13.L07`, `V1.M01.L03` | `A07` Probabilità e conteggi da un testo |
| `V1.M15.L05` | Figure combinate e trigonometria · 20 min | `V1.M11.L05`, `V1.M11.L07`, `V1.M11.L11`, `V1.M10.L13` | `A08` Geometria con più figure; `A09` Trigonometria nei problemi |
| `V1.M15.L06` | Parametri · 18 min | `V1.M05.L08`, `V1.M04.L05`, `V1.M07.L02`, `V1.M12.L03` | `A10` Polinomi ed equazioni con un parametro |

- Termini nuovi del glossario: nessuno (le lezioni usano i rimandi `[[…]]` ai termini dei moduli 1-14). Teoremi: nessuno.
- Ogni generatore: `V1.M15.Ann.g1`, `lesson` = la lezione della tabella, `parts` = le abilità di base che combina (sezione 3), livelli 2-5.
- Area di ogni abilità nella simulazione (sezione 5.3): `A01` logica; `A02`, `A03` funzioni; `A04` aritmetica; `A05`, `A07` statistica e probabilità; `A06`, `A10` algebra; `A08` geometria; `A09` trigonometria.
- «Lo so già» di V1.M15: come gli altri moduli, `A01`-`A05` ai livelli 2, 2, 2, 3, 3.

Perché un modulo nuovo: le famiglie attraversano più moduli e non hanno un posto naturale in uno solo; le lezioni di strategia hanno un posto; la padronanza dei moduli 1-14 non scende (un'abilità nuova «nuovo» abbasserebbe la media del modulo che la ospita); la padronanza del modulo V1.M15 diventa da sola l'indicatore «pronto per il TOL»; il mini-test del modulo (fase 7) è un piccolo TOL. Costo: il registro dei moduli, oggi fisso a 35 righe, passa a 36, e la specifica (sezione 2) cambia il programma del Volume 1.

### 4.3 Alternativa scartata (D1 = b): abilità in coda ai moduli esistenti

| Famiglia | Codice | Ospitata da |
| --- | --- | --- |
| Deduzioni sui numeri | `V1.M01.A10` | lezione nuova `V1.M01.L09` |
| Domini composti | `V1.M09.A08` | lezione nuova `V1.M09.L08` |
| Disequazioni composte | `V1.M09.A09` | `V1.M09.L08` |
| Percentuali e proporzioni | `V1.M03.A12` | lezione nuova `V1.M03.L10` |
| Medie nei problemi | `V1.M14.A06` | lezione nuova `V1.M14.L06` |
| Problemi → equazioni | `V1.M07.A07` | lezione nuova `V1.M07.L07` |
| Probabilità da un testo | `V1.M13.A08` | lezione nuova `V1.M13.L08` |
| Geometria con più figure | `V1.M11.A12` | lezione nuova `V1.M11.L12` |
| Trigonometria nei problemi | `V1.M10.A14` | lezione nuova `V1.M10.L14` |
| Parametri | `V1.M05.A09` | lezione nuova `V1.M05.L09` |

Pro: il registro dei moduli non cambia, Teoria resta con 14 moduli. Contro: dieci scalette già approvate da modificare e dieci lezioni sparse; la padronanza di quei dieci moduli scende finché i composti sono «nuovo» (la media del modulo conta anche loro); prerequisiti incrociati scomodi (una lezione di V1.M09 che richiede V1.M06 e V1.M08); nessun indicatore unico «pronto per il TOL».

## 5. Dove compaiono nell'app

### 5.1 Teoria ed Esercizi

- **Teoria**: V1.M15 è l'ultimo modulo del Volume 1, con le sue sei lezioni. Le lezioni avvisano dei prerequisiti mancanti come le altre.
- **Esercizi**: si scelgono V1.M15 o le sue abilità come ogni altro argomento. La difficoltà mostra solo i livelli che l'abilità ha («automatica, 2, 3, 4 · TOL, 5 · sfida» per un composto; «automatica, 1, 2, 3, 4 · TOL» per un generatore con il livello 4).
- **Ripasso misto con il livello 4**: scegliendo più moduli e il livello «4 · TOL» si ottiene un allenamento TOL senza cronometro; le abilità che non hanno il livello 4 restano fuori (se non ne resta nessuna, lo dice).
- **Dopo una risposta sbagliata in un composto**: oltre al nome dell'errore, «l'errore è nel passaggio 2, il dominio» e un rimando alla lezione di quel passaggio; nella soluzione il passaggio è evidenziato.

### 5.2 Oggi

Nessuna fase nuova: cambia che cosa entra nelle fasi di oggi.

- **Ripasso**: le abilità padroneggiate in scadenza si ripassano al livello 4 (dove c'è). È l'effetto più grande e immediato del piano.
- **Lezione nuova**: le lezioni di V1.M15 entrano nel binario del Volume 1 dopo V1.M14, quindi Oggi le propone come le altre.
- **Esercizi sulla lezione**: la rampa di difficoltà resta crescente ma dentro i livelli dell'abilità (per un composto 2 → 3 → 4).
- **Punti deboli**: per un errore frequente, prima i generatori di base che lo dichiarano, poi i composti; dalla chat 12 tutti e due solo se la loro lezione è completata (REGOLE, «Che cosa può proporre l'app»).

### 5.3 Simulazione TOL (fase 7)

- 25 quesiti in 65 minuti, 5 opzioni, punteggio +1, −0,25, 0 (specifica, sezione 8).
- Ogni quesito è al livello 4 del suo generatore; un generatore senza livello 4 può entrare al livello 3 solo se ha almeno quattro risposte sbagliate previste per quel seme (sennò resta fuori).
- Una prova non ripete i tipi di quesito della prova prima, se nell'area ce ne sono altri: al posto di una ripetizione può entrare un quesito di livello 3 (chat 12 del controllo generale: da 15 a 4 tipi in comune tra due prove di fila; nei due test ufficiali sono 6).
- **Distribuzione proposta**, in proporzione ai capitoli del Politest (122 quesiti letti), da confrontare con la Demo TOL:

| Area | Quesiti | Da dove |
| --- | --- | --- |
| Logica | 3 | V1.M01, V1.M15.A01 |
| Aritmetica | 3 | V1.M02, V1.M03, V1.M15.A04 |
| Algebra | 4 | V1.M04-M07, V1.M15.A06, A10 |
| Funzioni | 4 | V1.M08, V1.M09, V1.M15.A02, A03 |
| Geometria | 6 | V1.M11, V1.M12, V1.M15.A08 |
| Trigonometria | 3 | V1.M10, V1.M15.A09 |
| Statistica e probabilità | 2 | V1.M13, V1.M14, V1.M15.A05, A07 |

- In ogni area, quando c'è, almeno un composto (circa un terzo dei quesiti in tutto). Due quesiti della stessa abilità non escono nella stessa prova.
- Gli errori della simulazione entrano nel diario come gli altri; quelli dei composti con il passaggio in cui sono nati.

### 5.4 Padronanza, diario, ripasso

- **Padronanza** (Tu): i composti hanno la loro, nel modulo V1.M15; il livello del modulo V1.M15 è l'indicatore «pronto per il TOL» (sempre in parole, mai in percentuale). I tentativi di livello 4 sulle abilità di base contano per quelle abilità, con merito pieno.
- **Diario**: un errore in un composto si conta sotto il suo codice, come oggi; la riga può dire anche in quale abilità è nato (ricavato dall'esercizio, sezione 6, I2). «Allenati su questo» segue la regola di idoneità.
- **Fase 8** (strato adattivo): con l'abilità del passaggio sbagliato si potrà far ripassare subito l'abilità di base. Non serve ora: i dati per farlo ci sono già (generatore, livello e seme ridanno l'esercizio).

## 6. Impalcatura: che cosa serve prima

| | Che cosa | Dove | Chat |
| --- | --- | --- | --- |
| **I1** ⚙ | **Livelli 4 e 5.** Livelli da 1 a 5 (`schema.ts`, il controllo «i livelli ammessi sono 1, 2 e 3» di `generate.ts`, `verify.ts` con il controllo nuovo «dal livello 4 almeno quattro sbagliate per ogni seme»). Dati: `level` da 1 a 5 in `types.ts`, `DATA_VERSION` da 3 a 4 con il passo in `store.ts` e `migrate.ts` (nessun dato da trasformare) e il test che parte da dati della versione 3; validazione del backup. Padronanza: merito dei livelli 4 e 5, `startingLevel`, `nextAutoLevel`. App: scelta del livello in Esercizi e Practice, rampa di Oggi (`rampLevels` tenuta tra i livelli del generatore), ripasso misto, `ExerciseView` (livello 4 come scelta a 5 opzioni, D2), etichette. Un generatore di prova con i livelli 1-5. Specifica (2.5) e `REGOLE.md` | esercizi, dati, app | 1 |
| **I2** ⚙ | **Campi dei composti.** `GeneratorDefinition.parts` (abilità combinate, anche nell'indice leggero); `ExpectedWrong.part` e `step` facoltativi; `verify.ts` controlla che `part` stia tra le `parts` e `step` tra i passaggi; `ExerciseView` dice il passaggio e rimanda alla lezione dell'abilità; regola di idoneità per le scelte automatiche. Il registro dei tentativi **non cambia**: `part` si ricava rigenerando l'esercizio | esercizi, moduli, app | 2 |
| **I3** ⚙ | **Tabella dei segni su un dominio** (per esempio $x > 0$): opzione nuova di `signTable`, rispettata da `solutionFromSigns` e `signStudySteps`, con i test. Serve a `V1.M15.A03` (fratte con un logaritmo) | motore | 2 |
| **I4** | **Modulo V1.M15**: scaletta in `docs/SCALETTE.md`, `src/moduli/index.ts` da 35 a 36 righe, `src/moduli/v1/m15.ts`, programma rigenerato, `test/contenuti/volume1.test.ts` (M01-M14 come oggi; M15 controllato a parte finché non è completo), specifica sezione 2 | moduli, contenuti, test | 3 |
| **I5** | **Strumenti comuni dei composti**: `src/generatori/comuni/composti.ts` (pezzi, passaggi raggruppati per pezzo, errore iniettato in un pezzo e propagato, `part` e `step` riempiti) e le funzioni spostate dai generatori di V1.M08 e V1.M09 senza cambiarne le estrazioni; `REGOLE.md`, sezione nuova «Come scrivere un composto» e riga nella tabella dei generatori di riferimento | generatori | 4 |
| **I6** | **Voci nuove del catalogo** (tabella 3.0): ognuna nella chat che la usa per prima, con la riga nella specifica, il controllo in `scripts/verifica-esempi-errori.py` e il numero di voci aggiornato | errori | 7, 8, 9, 13, 15 |
| I7 | *Facoltativa, dopo*: figure e grafici nel testo e nelle opzioni degli esercizi (quesiti «quale di questi grafici», geometria con la figura). Si aggancia alla fase 6, punto 3 (grafici statici nelle soluzioni) | motore, app | — |

Rischio da tenere d'occhio: ogni livello in più aggiunge 2.000 semi di verifica per generatore, e il controllo su GitHub dura già 10-16 minuti. Misurato nella chat 5: i nove livelli 4 di V1.M09 e V1.M06 aggiungono circa il 4%, meno della differenza tra due giri uguali su macchine diverse; con tutti quelli del piano ci si aspetta +20-25%. Se cresce troppo, una chat ⚙ divide i test in gruppi paralleli (senza ridurre i semi).

## 7. Piano delle chat

In ordine di utilità per il TOL: prima l'impalcatura, poi la famiglia più frequente (funzioni) come riferimento, poi le altre famiglie e i livelli 4 alternati, la simulazione appena ogni area ha i suoi quesiti di livello 4. Ogni chat aggiorna `STATO.md` e la colonna «Stato» qui sotto. Una chat che finisce la capacità a metà lascia scritto in `STATO.md` dove è arrivata: la chat dopo riprende con lo stesso messaggio.

| # | Chat | Modello | Impegno | Dopo | Stato |
| --- | --- | --- | --- | --- | --- |
| 1 | ⚙ Impalcatura dei livelli 4 e 5 (I1) | Claude Opus 5.6 | alto | — | **fatta** (21 dicembre 2026) |
| 2 | ⚙ Campi dei composti e tabella dei segni su un dominio (I2, I3) | Claude Opus 5.6 | alto | 1 | **fatta** (22 dicembre 2026) |
| 3 | Modulo V1.M15: scaletta, struttura, lezione L01 (I4) | Claude Sonnet 5.6 | alto | 2 | **fatta** (22 dicembre 2026) |
| 4 | Generatore di riferimento dei composti: `V1.M15.A02` Domini composti, strumenti comuni, lezione L02 (I5) | Claude Fable 5.2 | alto | 3 | **fatta** (22 dicembre 2026) |
| 5 | Livello 4 di V1.M09 e V1.M06 (riferimento per il livello 4) | Claude Opus 5.6 | alto | 1 | **fatta** (22 dicembre 2026): tutti e nove i generatori |
| 6 | `V1.M15.A03` Disequazioni composte con esponenziali e logaritmi | Claude Sonnet 5.6 | alto | 4 | **fatta** (22 dicembre 2026) |
| 7 | `V1.M15.A04` Percentuali e `A05` Medie, lezione L03 | Claude Sonnet 5.6 | alto | 4 | **fatta** (22 dicembre 2026) |
| 8 | `V1.M15.A08` Geometria con più figure e `A09` Trigonometria nei problemi, lezione L05 | Claude Opus 5.6 | alto | 4 | **fatta** (22 dicembre 2026) |
| 9 | `V1.M15.A01` Deduzioni sui numeri, lezione L01 con l'abilità | Claude Opus 5.6 | alto | 4 | **fatta** (22 dicembre 2026) |
| 10 | Livello 4 di V1.M03 e V1.M02 | Claude Sonnet 5.6 | alto | 5 | **fatta** (22 dicembre 2026): tutti e sette i generatori |
| 11 | Fase 7, parte 1: simulazione TOL | Claude Opus 5.6 | alto | 1-10 | **fatta** (22 dicembre 2026) |
| 12 | `V1.M15.A07` Probabilità e conteggi da un testo, lezione L04 | Claude Sonnet 5.6 | alto | 4 | **fatta** (22 dicembre 2026) |
| 13 | `V1.M15.A06` Problemi → equazioni e `A10` Parametri, lezione L06; chiusura di V1.M15 | Claude Sonnet 5.6 | alto | 7 | **fatta** (22 dicembre 2026) |
| 14 | Livello 4 di V1.M05 e V1.M04 | Claude Sonnet 5.6 | alto | 5 | **fatta** (22 dicembre 2026): tutti e sette i generatori |
| 15 | Livello 4 di V1.M10 | Claude Sonnet 5.6 | alto | 5 | **fatta** (23 dicembre 2026): tutti e otto i generatori |
| 16 | Livello 4 di V1.M11 e V1.M12 | Claude Opus 5.5 | alto | 5 | **fatta** (23 dicembre 2026): tutti e otto i generatori |
| 17 | Livello 4 di V1.M13, V1.M14 e V1.M01 | Claude Opus 5.6 | alto | 5 | **fatta** (23 dicembre 2026): tutti e undici i generatori |
| 18 | Livello 4 di V1.M07 e V1.M08 | Claude Opus 5.6 | alto | 5 | **fatta** (23 dicembre 2026): tutti e sette i generatori |

Se la prima finestra del TOL si avvicina prima della chat 11, la simulazione si può anticipare subito dopo la chat 5: userà al livello 3 i generatori che hanno già almeno quattro sbagliate e diventerà più completa da sola, man mano che arrivano i livelli 4 e i composti.

Perché questi modelli: le chat ⚙ toccano schema, dati e app insieme (Opus 5.6); il generatore di riferimento dei composti fissa lo schema che tutti gli altri copieranno, come i riferimenti della sessione 3 (Fable 5.2); geometria e deduzioni hanno le verifiche più delicate (Opus); le altre seguono un riferimento già scritto (Sonnet 5.6, come i generatori del Volume 1).

### Messaggi da incollare

Ogni messaggio va in una chat nuova del Progetto Compasso. Le istruzioni del Progetto fanno già collegare il repository, leggere `REGOLE.md` e `STATO.md`, salvare dopo ogni parte e rispondere in italiano.

**Chat 1**
```
Compasso, impalcatura dei livelli 4 e 5 (⚙).
Repository: andremwebdev/compasso. Leggi REGOLE.md, STATO.md e docs/COMPOSTI.md (sezioni 2, 5, 6 punto I1 e 8). Dalla specifica: sezioni 0, 3, 4, 7 e 9.

Compito: aggiungi i livelli 4 «TOL» e 5 «sfida» come descritti in COMPOSTI.md, sezione 2, con le decisioni di Andrea della sezione 8.1: il livello 4 si mostra sempre come scelta multipla a 5 opzioni, il livello 5 si risponde scrivendo (è un po' più difficile proprio perché non ci sono opzioni). Nessun generatore vero riceve ancora i livelli nuovi: prova tutto con un generatore di prova con i livelli 1-5.
- Schema, creazione e verifica: livelli da 1 a 5; dal livello 4 almeno quattro risposte sbagliate previste per ogni seme.
- Dati: livello da 1 a 5 nel registro, versione dei dati 4 con il passo di conversione e il suo test, backup.
- Padronanza e difficoltà automatica: merito 1 per i livelli 4 e 5; abilità padroneggiate al livello 4 dove esiste; livello sempre tra quelli che l'abilità ha (Esercizi, Practice, Oggi, ripasso misto).
- Interfaccia: solo i livelli dell'abilità, con i nomi «4 · TOL» e «5 · sfida»; livello 4 sempre a scelta multipla con 5 opzioni (in Esercizi, Practice e Oggi), livello 5 sempre a risposta scritta.
- Specifica: le righe della tabella 2.5 di COMPOSTI.md, tranne il modulo V1.M15 e la simulazione; anche nella copia del Progetto, se puoi. REGOLE.md aggiornato.
I livelli 1-3 di tutti i generatori non cambiano: i semi congelati restano identici.

Finito quando: typecheck, build e test verdi in locale e su GitHub; un dato della versione 3 si apre con la 4; STATO.md e la riga 1 del piano in COMPOSTI.md aggiornati.
```

**Chat 2**
```
Compasso, campi dei composti e tabella dei segni su un dominio (⚙).
Repository: andremwebdev/compasso. Leggi REGOLE.md, STATO.md e docs/COMPOSTI.md (sezioni 3.0, 5 e 6, punti I2 e I3). Dalla specifica: sezioni 4, 5 e 7; docs/ARCHITETTURA.md solo per la tabella dei segni.

Compito:
- I2: `parts` nel generatore e nell'indice leggero; `part` e `step` facoltativi nelle risposte sbagliate previste, controllati da verify; dopo una risposta sbagliata riconosciuta in un composto, l'app dice il passaggio e rimanda alla lezione dell'abilità; regola di idoneità per Oggi, ripasso misto automatico e «Allenati su questo». Il registro dei tentativi non cambia. Prova con un generatore composto di prova.
- I3: tabella dei segni ristretta a un dominio (per esempio x > 0), rispettata dalla soluzione e dai passaggi, con i test del motore.
- Specifica (righe della tabella 2.5 su generatori ed errori) e REGOLE.md.

Finito quando: typecheck, build e test verdi in locale e su GitHub; STATO.md e la riga 2 del piano in COMPOSTI.md aggiornati.
```

**Chat 3**
```
Compasso, modulo V1.M15 «Verso il TOL»: scaletta, struttura e lezione L01.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere una lezione»), STATO.md, docs/COMPOSTI.md (sezioni 4, 5 e 6, punto I4) e docs/SCALETTE.md (Volume 1). Dalla specifica: sezioni 2, 3 e 4.

Compito:
- Copia in docs/SCALETTE.md la scaletta di V1.M15 di COMPOSTI.md, sezione 4.2, con lo stato `approvata` (Andrea l'ha approvata il 21 dicembre 2026).
- Registra il modulo (registro da 35 a 36 righe, file del modulo, programma rigenerato), aggiorna la specifica (sezione 2) e i test del Volume 1: M01-M14 controllati come oggi, M15 a parte finché non è completo.
- Scrivi la lezione V1.M15.L01 «Strategie per i quesiti a risposta multipla», con `abilita: []` e domande lampo scritte a mano (l'abilità A01 arriva con il suo generatore). Esempi solo con numeri tuoi, verificati.

Finito quando: typecheck, build e test verdi in locale e su GitHub; la lezione si apre dall'app; STATO.md e la riga 3 del piano aggiornati.
```

**Chat 4**
```
Compasso, generatore di riferimento dei composti: V1.M15.A02 «Domini composti».
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come aggiungere un generatore», «Come replicare un generatore»), STATO.md e docs/COMPOSTI.md (sezioni 3.0, 3.1 e 6, punto I5). Dalla specifica: sezioni 4, 5 e 7. Tieni aperti src/generatori/v1/m09/a05-g1.ts e src/generatori/v1/m08/a02-g1.ts.

Compito:
- Strumenti comuni dei composti in src/generatori/comuni/composti.ts; sposta in comuni le funzioni di V1.M08.A02 e V1.M09.A05 che servono, senza cambiare le loro estrazioni (i semi congelati devono restare identici).
- Il generatore V1.M15.A02.g1, livelli 2-5, come in COMPOSTI.md 3.1: errori su più passaggi con `part` e `step`, almeno quattro sbagliate dal livello 4; gli esempi C1, C2 e C3 devono uscire (con questi o altri numeri). Ricalcolo con sympy dal testo mostrato (300 semi per livello, script fuori dal repository).
- La lezione V1.M15.L02, che dichiara A02 (A03 arriva dopo), con le domande lampo del generatore ai due livelli più bassi.
- REGOLE.md: «Come scrivere un composto» e la riga del riferimento nella tabella.

Finito quando: verifica automatica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 4 del piano aggiornati.
```

**Chat 5**
```
Compasso, livello 4 dei generatori di V1.M09 e V1.M06.
Repository: andremwebdev/compasso. Leggi REGOLE.md, STATO.md e docs/COMPOSTI.md (sezioni 2, 3.0, 3.1 «Catene di sostituzione» e 3.5). Dalla specifica: sezioni 4, 7 e 8.

Compito: aggiungi il livello 4 ai generatori di V1.M09 e V1.M06 della tabella 3.5, in ordine di stella (★ prima). Ogni livello 4 è un ramo nuovo: i livelli 1-3 e i loro semi congelati non cambiano. Almeno quattro sbagliate per ogni seme; l'esempio T1 deve poter uscire da V1.M09.A02. Ricalcolo con sympy dal testo mostrato. Scrivi in REGOLE.md «Come aggiungere il livello 4 a un generatore» (sei il riferimento per le chat dopo) e misura quanto dura il controllo su GitHub prima e dopo.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 5 del piano aggiornati (con i generatori fatti, se non sono tutti).
```

**Chat 6**
```
Compasso, V1.M15.A03 «Disequazioni composte con esponenziali e logaritmi».
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere un composto»), STATO.md e docs/COMPOSTI.md (sezione 3.1). Dalla specifica: sezioni 4, 5 e 7. Tieni aperti src/generatori/v1/m15/a02-g1.ts e src/generatori/v1/m09/a07-g1.ts.

Compito: il generatore V1.M15.A03.g1, livelli 2-5, come in COMPOSTI.md (esempi C4, C5, C6), con la tabella dei segni su un dominio; aggiungi A03 alla lezione V1.M15.L02 con le sue domande lampo. Ricalcolo con sympy dal testo mostrato.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 6 del piano aggiornati.
```

**Chat 7**
```
Compasso, V1.M15.A04 «Percentuali e proporzioni» e V1.M15.A05 «Medie» nei problemi, lezione L03.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere un composto», «Catalogo degli errori»), STATO.md e docs/COMPOSTI.md (sezioni 3.0 e 3.2). Dalla specifica: sezioni 4, 5 e 7.

Compito: le voci nuove CALC.RAPPORTO_PARTE_TUTTO e LOG.DATI_INSUFFICIENTI (prima controlla che non esistano con un altro nome); i generatori V1.M15.A04.g1 e A05.g1, livelli 2-5 (esempi C7 e C8); la lezione V1.M15.L03 «Dal testo alle equazioni», che dichiara A04 e A05 (A06 arriva dopo). Ricalcolo dal testo mostrato. Se la capacità non basta, A05 passa alla chat dopo: scrivilo in STATO.md.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 7 del piano aggiornati.
```

**Chat 8**
```
Compasso, V1.M15.A08 «Geometria con più figure» e V1.M15.A09 «Trigonometria nei problemi», lezione L05.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere un composto», trappole di V1.M11), STATO.md e docs/COMPOSTI.md (sezioni 3.0 e 3.2). Dalla specifica: sezioni 4, 5 e 7.

Compito: le voci nuove GEO.RAGGIO_DIAMETRO e LOG.RISPOSTA_IMPLAUSIBILE (prima controlla i doppioni); i generatori V1.M15.A08.g1 e A09.g1, livelli 2-5 (esempi C10 e C11), con verifica per coordinate; la lezione V1.M15.L05. Ricalcolo dal testo mostrato.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 8 del piano aggiornati.
```

**Chat 9**
```
Compasso, V1.M15.A01 «Deduzioni sui numeri».
Repository: andremwebdev/compasso. Leggi REGOLE.md (scelta multipla scritta a mano, «Come scrivere un composto»), STATO.md e docs/COMPOSTI.md (sezioni 3.0, 3.3 e 3.4). Dalla specifica: sezioni 4, 5, 7 e 8. Tieni aperti src/generatori/v1/m01/a08-g1.ts e src/generatori/comuni/conditions.ts.

Compito: la voce nuova LOG.DA_UN_ESEMPIO (prima controlla i doppioni); il generatore V1.M15.A01.g1, livelli 2-5 (esempio C12), con la verità di ogni affermazione ricalcolata provando i numeri (famiglie parametriche e casi limite, mai scritta a mano); A01 nella lezione V1.M15.L01 con le sue domande lampo. Controlla che la risposta giusta non sia sempre la stessa forma di frase.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 9 del piano aggiornati.
```

**Chat 10**
```
Compasso, livello 4 dei generatori di V1.M03 e V1.M02.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come aggiungere il livello 4 a un generatore»), STATO.md e docs/COMPOSTI.md (sezioni 2, 3.0 e 3.5). Dalla specifica: sezioni 4 e 7.

Compito: il livello 4 ai generatori di V1.M03 e V1.M02 della tabella 3.5, ★ prima; livelli 1-3 e semi congelati identici; almeno quattro sbagliate per ogni seme; ricalcolo dal testo mostrato.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 10 del piano aggiornati.
```

**Chat 11**
```
Compasso, fase 7 parte 1: simulazione TOL.
Repository: andremwebdev/compasso. Leggi REGOLE.md, STATO.md e docs/COMPOSTI.md (sezione 5.3). Dalla specifica: sezioni 3 («Test»), 7 e 8.

Compito: la simulazione nella sezione Test: 25 quesiti in 65 minuti con il cronometro, composizione per aree come in COMPOSTI.md 5.3 (livello 4, oppure 3 con almeno quattro sbagliate), 5 opzioni, segnalino «dubbio», navigazione avanti e indietro, punteggio +1, −0,25, 0 con il totale × 2,6, analisi a fine prova (aree, tempi, strategia della penalità), tentativi nel registro con il contesto «simulazione». Aggiorna la sezione 8 della specifica con la composizione. Mini-test e storico restano alla parte 2.

Finito quando: una simulazione completa si fa dal telefono simulato in Chrome, punteggio e analisi controllati dai test, tutto verde su GitHub, STATO.md e la riga 11 del piano aggiornati.
```

**Chat 12**
```
Compasso, V1.M15.A07 «Probabilità e conteggi da un testo», lezione L04.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere un composto», trappole di V1.M13), STATO.md e docs/COMPOSTI.md (sezione 3.2). Dalla specifica: sezioni 4, 5 e 7.

Compito: il generatore V1.M15.A07.g1, livelli 2-5 (esempio C9), con verifica contando su una popolazione costruita regione per regione; la lezione V1.M15.L04. Ricalcolo dal testo mostrato.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 12 del piano aggiornati.
```

**Chat 13**
```
Compasso, V1.M15.A06 «Problemi che diventano equazioni o sistemi» e V1.M15.A10 «Parametri»; chiusura di V1.M15.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come scrivere un composto», trappole di V1.M07), STATO.md e docs/COMPOSTI.md (sezioni 3.2 e 3.3). Dalla specifica: sezioni 3, 4, 5 e 7.

Compito: la voce nuova LOG.ALTRA_DOMANDA (prima controlla i doppioni); i generatori V1.M15.A06.g1 e A10.g1, livelli 2-5 (esempi C13 e C14); al livello 4 di A06 «non si può dire» è a volte la risposta giusta; A06 nella lezione L03, che può superare i 20 minuti (STATO.md, «Decisioni di Andrea», punti 10 e 11); la lezione V1.M15.L06. Poi chiudi il modulo: V1.M15 controllato come gli altri in test/contenuti/volume1.test.ts e «Lo so già» di V1.M15 nel test di test/app/ripasso.test.ts. Se la capacità non basta, A10 e la chiusura passano alla chat dopo: scrivilo in STATO.md.

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga 13 del piano aggiornati.
```

**Chat 14, 15, 16, 17, 18** (stesso messaggio, cambiano i moduli e il numero della riga)
```
Compasso, livello 4 dei generatori di <MODULI>.
Repository: andremwebdev/compasso. Leggi REGOLE.md («Come aggiungere il livello 4 a un generatore» e le trappole dei moduli), STATO.md e docs/COMPOSTI.md (sezioni 2, 3.0 e 3.5). Dalla specifica: sezioni 4 e 7.

Compito: il livello 4 ai generatori di <MODULI> della tabella 3.5, ★ prima; livelli 1-3 e semi congelati identici; almeno quattro sbagliate per ogni seme; ricalcolo dal testo mostrato. <NOTA>

Finito quando: verifica senza problemi né avvisi, test verdi in locale e su GitHub, STATO.md e la riga <N> del piano aggiornati.
```

| Chat | `<MODULI>` | `<NOTA>` |
| --- | --- | --- |
| 14 | V1.M05 e V1.M04 | — |
| 15 | V1.M10 | Decidi se serve la voce COND.AUSILIARIA_IMPOSSIBILE (COMPOSTI.md 3.0) e, se serve, aggiungila; l'esempio T2 deve poter uscire da V1.M10.A10. |
| 16 | V1.M11 e V1.M12 | Le verifiche di geometria con le coordinate, come in V1.M11. |
| 17 | V1.M13, V1.M14 e V1.M01 | Gli esempi T3 e T4 devono poter uscire da V1.M01.A03 e V1.M14.A05. |
| 18 | V1.M07 e V1.M08 | — |

## 8. Decisioni

### 8.1 Domande per Andrea e risposte (21 dicembre 2026)

**Risposte di Andrea**: D1 = a (modulo nuovo `V1.M15`, scaletta della sezione 4.2 approvata); D2 = a (livello 4 «TOL» sempre a scelta multipla con 5 opzioni, livello 5 «sfida» sempre a risposta scritta, quindi un po' più difficile); D3 = a (tutto il piano prima dei Volumi 2 e 3). Andrea proverà il TOL sia nella prima sia nella seconda finestra, anche se la prima andasse male: conviene che la simulazione (chat 11) arrivi presto.

Le domande, come erano state poste:

**D1 · Dove vivono i composti (codici fissi, cambia il programma).**
- **a) Modulo nuovo `V1.M15` «Verso il TOL» (consigliata).** Conseguenze: il registro dei moduli passa da 35 a 36 e la specifica aggiunge un modulo al Volume 1; sei lezioni di strategia nel binario; la padronanza dei moduli 1-14 non cambia; V1.M15 diventa l'indicatore «pronto per il TOL». Approvi anche la scaletta della sezione 4.2 (o la correggi).
- b) Abilità in coda ai moduli esistenti (sezione 4.3). Conseguenze: nessun modulo nuovo, ma dieci scalette approvate da cambiare, la padronanza di dieci moduli scende finché i composti sono nuovi, nessun indicatore unico.

**D2 · Come si risponde al livello 4 in Esercizi e in Oggi.**
- **a) Sempre scelta multipla a 5 opzioni, come al TOL (consigliata).** Allena anche a eliminare le opzioni e a controllarle; il livello 5 resta a risposta scritta, per non appoggiarsi alle opzioni.
- b) Risposta scritta come gli altri livelli; le opzioni solo nella simulazione. Più rigoroso, ma il livello 4 diventa solo «un livello 3 più difficile» e non allena la forma del TOL.
- c) Un interruttore nelle impostazioni («livello 4 a scelta multipla»), con a) come valore iniziale. Un'impostazione in più da costruire e provare.

**D3 · Quando farlo rispetto alla fase 6 (Volumi 2 e 3).**
- **a) Prima questo piano, poi la fase 6 (consigliata se il TOL è entro qualche mese).** Le chat 1-11 portano livelli 4, composti principali e simulazione.
- b) Alternare una chat di questo piano e una della fase 6.
- c) Prima la fase 6. Il TOL aspetta.
- Per scegliere conta la data del TOL: in quale sessione pensi di farlo?

### 8.2 Scelte prese seguendo la sezione 0 della specifica (da rivedere)

1. Livello 4 = TOL, livello 5 = sfida, facoltativi; composti con i livelli 2-5; dal livello 4 almeno quattro sbagliate per ogni seme (sezione 2.1).
2. Merito dei livelli 4 e 5 uguale al 3 (1); soglie della padronanza invariate; abilità padroneggiate che partono dal livello 4 (sezioni 2.2 e 2.3).
3. Le opzioni tipiche del TOL «non è possibile rispondere» e «è notte» diventano errori del catalogo (`LOG.DATI_INSUFFICIENTI`, `LOG.RISPOSTA_IMPLAUSIBILE`), al più una per esercizio, invece di opzioni senza codice: resta valida la regola «ogni opzione sbagliata ha il suo codice».
4. Un errore per risposta sbagliata, anche nei composti; due errori insieme danno `NON_CLASSIFICATO` (sezione 3.0).
5. Il passaggio e l'abilità in cui nasce l'errore non si salvano nel registro: si ricavano rigenerando l'esercizio (sezione 6, I2). Nessun cambio dei dati oltre al livello.
6. Oggi non ha fasi nuove; i composti entrano nelle scelte automatiche solo dopo la loro lezione (sezione 5.2).
7. Distribuzione della simulazione per aree in proporzione al Politest, da confrontare con la Demo TOL (sezione 5.3).
8. Livello 5 dei generatori esistenti: non previsto per ora; si aggiunge solo dove il livello 4 lascia spazio, in una chat apposta.
