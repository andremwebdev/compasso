# Esercizi composti e livelli superiori

Stato: **proposta** (21 dicembre 2026), solo progetto: nessun codice è stato scritto. Le scelte che spettano ad Andrea sono nella sezione 8; finché non sono prese, i codici della sezione 4 non sono fissi.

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
| **5 · sfida** | Oltre il TOL: tre o più passaggi, oppure un parametro, oppure casi da distinguere; come i quesiti più difficili del Politest, ma senza opzioni a cui appoggiarsi | risposta scritta (se il tipo di risposta lo permette) |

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
| 2, Programma | Volume 1: `V1.M15` «Verso il TOL: esercizi composti» (se Andrea sceglie D1 = a) |
| 3, «Esercizi» | «difficoltà (automatica oppure 1, 2, 3)» → «automatica oppure uno dei livelli che l'abilità ha, da 1 a 5»; «Difficoltà automatica»: tabella della sezione 2.2 |
| 4, «Codici fissi» | una riga: le abilità composte hanno codici di abilità normali (`V1.M15.A02`) |
| 4, «Generatori» | «Dichiara»: anche, per un composto, le abilità che combina. «Restituisce»: le risposte sbagliate previste possono dire in quale passaggio nasce l'errore e a quale abilità appartiene. «Livelli di difficoltà»: il testo della sezione 2.1 (1-3 per tutti, 4 e 5 facoltativi, composti 2-5, dal 4 almeno quattro sbagliate) |
| 5, «Come si riconosce un errore» | «In un esercizio composto l'app dice anche in quale passaggio è nato l'errore e porta alla lezione di quel passaggio» |
| 7, «Tipi di risposta» | scelta multipla: «5 opzioni al livello 4 e nella simulazione»; una riga sulla forma di livello 4 e 5 (decisione D2) |
| 8, «Simulazione TOL» | «Quesiti presi dai generatori del Volume 1 al livello 4 (al 3 mostrato come scelta multipla, se il generatore non ha il 4), compresi gli esercizi composti»; «prevalenza di livello 2» → «livello 4»; la distribuzione per aree della sezione 5.3 come proposta da tarare sulla Demo TOL |
| 9, «Livelli di padronanza» | «la difficoltà dell'esercizio (livello 1, 2, 3)» → «(livelli da 1 a 5; il 4 e il 5 valgono come il 3)» |
| 13, Ordine di costruzione | tra la 5 e la 6: «5b. Esercizi composti e livelli 4-5 (`docs/COMPOSTI.md`)», con l'ordine scelto da Andrea (D3) |

## 3. Famiglie di esercizi composti

### 3.0 Regole comuni

**Composto o livello 4?** Se tutti i passaggi stanno nella lezione di un'abilità che esiste già, l'esercizio è il **livello 4 (o 5) di quel generatore**, con lo stesso codice. Se i passaggi vengono da due o più abilità (anche dello stesso modulo, se hanno lezioni diverse), oppure da un testo che nessuna abilità allena, è un'**abilità composta** nuova.

**Costruzione all'indietro a catena.** Un composto è una catena di *pezzi* (in codice `Part`): ogni pezzo è un passaggio che appartiene a un'abilità di base (dominio di un logaritmo, segno di una frazione, sostituzione $t = a^x$). Si sceglie la soluzione finale con numeri puliti, poi si risale pezzo per pezzo: ogni pezzo riceve l'oggetto che deve produrre e costruisce quello da cui parte. Il testo, i passaggi (raggruppati per pezzo, con il nome dell'abilità) e le risposte nascono dal modello, come in ogni generatore (`buildModel` è l'unico punto che usa il generatore casuale, `draftOf` ricava il resto).

**Errori su più passaggi.** Ogni risposta sbagliata prevista è **un errore in un solo pezzo**, poi la catena prosegue giusta: l'errore si propaga fino alla risposta finale. Esempio: in $\dfrac{\ln x - 1}{\ln x + 1} \ge 0$ chi dimentica il dominio $x > 0$ (pezzo «dominio») arriva a $x < \frac1e \lor x \ge e$, anche se la tabella dei segni dopo è giusta. Regole:

- la risposta sbagliata porta il codice dell'errore, **l'abilità del pezzo** (`part`) e **il passaggio** in cui nasce (`step`), così l'app può dire «l'errore è nel passaggio 2, il dominio» e portare alla lezione di quel passaggio (impalcatura I2);
- se un errore rende impossibile il pezzo dopo (un argomento negativo, un valore di $t$ irrazionale dove servirebbe una potenza), il candidato vale `null` e si scarta, come oggi; se capita spesso, si scelgono numeri per cui i cinque errori principali danno risultati puliti e diversi (estrazione ripetuta, come nel generatore dei determinanti);
- **due errori insieme non si modellano**: danno `NON_CLASSIFICATO`. Per l'ordine delle opzioni contano gli errori più frequenti al TOL: la condizione dimenticata viene prima del segno sbagliato.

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
| `COND.AUSILIARIA_IMPOSSIBILE` | Valore impossibile dell'incognita ausiliaria non scartato | in $\sin^2 x + \sin x - 2 = 0$ il valore $\sin x = -2$ contato come soluzione. Solo se serve: per gli esponenziali `V1.M09.A02` usa già `CALC.ESPONENTE_NEGATIVO`; si decide al livello 4 di `V1.M10.A10` |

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
- **Costruzione**: si sceglie la soluzione (estremi come $e$, $\frac1e$, $\ln 2$, potenze intere), poi i fattori con i loro zeri; la tabella dei segni con fattori non polinomiali si fa già dando gli zeri (`signTable` con `zeros`), ma **manca la tabella ristretta a un dominio** ($x > 0$): impalcatura I3. In alternativa, dove si può, si studia il segno nella variabile $t = \ln x$ e si torna alla $x$ (è il metodo della lezione). Si riusano i pezzi di `V1.M09.A07` (estremi con $e$ e $\ln$) e di `V1.M06.A04`. **Verifica**: per punti, come `V1.M09.A07` (la disequazione del testo, falsa dove un logaritmo non esiste).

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
- **Livelli**. 2: una condizione su un intero (pari, multiplo di), cinque affermazioni. 3: due interi legati da un'equazione ($3a = 2b$, $ab$ multiplo di 10). 4: reali con segni e valori assoluti («se $x < 0$ allora $x - |x| < 0$»; «$a < 3$ e $b \le 0$, allora $ab \ge 3b$»). 5: tre condizioni insieme, oppure affermazioni con «per ogni» ed «esiste».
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

Esempio C14, livello 4. *Il resto della divisione di* $2x^3 + kx^2 - x + 3$ *per* $x + 1$ *è 7. Allora $k$ vale*:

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

Esempio T4, livello 4 di `V1.M14.A05`. *12 persone hanno età media 25 anni. Ne arrivano altre 3 e l'età media diventa 27. L'età media delle 3 nuove è*: A. 35 (giusta: $15 \cdot 27 - 12 \cdot 25 = 105$, diviso 3); B. 29 `STAT.MEDIA_PONDERATA` ($\frac{25 + m}{2} = 27$); C. 8 `STAT.MEDIA_AGGIORNATA` (il vecchio numero di persone); D. 105 `STAT.MEDIA_AGGIORNATA` (il totale al posto della media); E. 135 `STAT.MEDIA_AGGIORNATA` (tutto il nuovo totale diviso per i nuovi).
