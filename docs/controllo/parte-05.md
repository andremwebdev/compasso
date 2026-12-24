# Controllo generale, parte 5 — Lezioni di V1.M01-M05

Stato: finita

**In breve**: 25 difetti, 1 di gravità A, 11 di gravità B, 13 di gravità C. **I conti delle lezioni sono tutti giusti**: rifatti i 109 esempi svolti, le 80 domande lampo scritte a mano, le 23 dimostrazioni e le 4 figure, nessun numero sbagliato e nessuna risposta segnata al contrario. I difetti stanno soprattutto in quello che manca: definizioni scritte nel file ma che l'app non mostra, parole mai spiegate, livelli 4 che chiedono cose non viste, regole date senza il perché.

Le righe citate sono quelle dei file al commit `9bfd644`. I semi si rivedono con `npm run esporta -- V1.M01.A05 --livelli 3 --semi 3000`.

## Che cosa è stato controllato

| Che cosa | Quanto | Come | Esito |
| --- | --- | --- | --- |
| Lezioni | tutte e 43, dalla prima all'ultima riga | lette come matematico e come chi studia da solo | sotto |
| Esempi svolti | 109 | ogni conto rifatto a mano; poi, con un programma, 943 uguaglianze scritte nelle lezioni (691 di numeri, 252 con le lettere) e le 44 equazioni di V1.M05 | 0 sbagliati |
| Domande lampo scritte a mano | 80 | rifatte; ogni opzione sbagliata letta chiedendosi se si può difendere | 0 risposte segnate male, 2 con più di una risposta difendibile (D05-09) |
| Dimostrazioni | 23 (145 passaggi, 67 versioni sbagliate) | ogni passaggio; l'ordine è uno solo?; la versione sbagliata è falsa lì dove sta? | D05-01, D05-08 |
| Figure | 4 (nei moduli M02-M05 non ce ne sono) | confrontate con il testo e guardate nell'app | numeri giusti |
| Rimandi `[[…]]` | 160 | destinazione confrontata con la frase | tutti nel posto giusto |
| Copertura | 47 generatori, tutti i livelli, 23.700 esercizi (semi 3000-3149) raggruppati per forma | ogni forma, parola e simbolo cercati nella lezione e nei prerequisiti | D05-04, D05-05 |
| Come si leggono nell'app | tutte e 43, in Chrome a 414 px | testo che si vede confrontato con il file | D05-02, D05-25; nessuna pagina più larga dello schermo, nessuna formula in rosso |

## Difetti di gravità A

### D05-01 — «Riordina» dà per sbagliato un ordine giusto (A)

- **Dove**: modalità «Riordina» di tre dimostrazioni: V1.M05.T04 (L04), V1.M02.T03 (L03), V1.M04.T02 (L05).
- **Che cosa si vede**: l'app accetta un ordine solo, ma qui ci sono passaggi che non dipendono l'uno dall'altro.
  - **V1.M05.T04**, legge di annullamento del prodotto. I passaggi 3, 4 e 5 sono tre uguaglianze separate: b = (1/a · a) · b; (1/a · a) · b = 1/a · (a · b); 1/a · (a · b) = 1/a · 0 = 0. Partire dall'ipotesi a · b = 0, cioè 5-4-3, è una dimostrazione giusta, e forse la più spontanea.
  - **V1.M02.T03**, MCD · mcm = a · b. Il passaggio 4, min(α, β) + max(α, β) = α + β, vale per due numeri qualsiasi: va bene anche prima del 3, o prima del 2.
  - **V1.M04.T02**, teorema del resto. Il passaggio 4, Q(a)(a − a) = 0, va bene anche prima del 3, o prima del 2.
- **Perché è sbagliato**: chi dimostra bene si vede dire che ha sbagliato. È il caso previsto da `REGOLE.md`: «Riordina funziona solo se l'ordine giusto è uno. […] Altrimenti Andrea riordina bene e risulta sbagliato». Provato con il codice dell'esercizio: 1-2-4-3-5 (T03 e T02) e 1-2-5-4-3-6 (T04) sono respinti, e capita che l'ordine mescolato da cui si parte sia già uno di questi.
- **Diffusione**: 3 dimostrazioni su 23; nelle altre 20 l'ordine è davvero uno. Il tentativo non pesa sulla padronanza.
- **Stato**: aperto.

## Difetti di gravità B

### D05-02 — Definizioni scritte nella lezione, ma che l'app non mostra (B)

- **Dove**: blocchi `glossario` di V1.M03.L05 e L07, V1.M04.L01, L02, L03 e L06, V1.M05.L01 e L08.
- **Che cosa si vede**: niente, ed è il problema. L'app non mostra i blocchi `glossario` dentro la lezione. È una scelta (`STATO.md`, decisione 127), e per questo in V1.M01 ogni termine «è anche spiegato a parole nel paragrafo accanto». In M03-M05 quel paragrafo manca, e il testo va avanti come se la definizione si fosse letta:

| Lezione | Che cosa non si vede | Che cosa resta a chi legge |
| --- | --- | --- |
| V1.M04.L03 | come si costruisce il triangolo di Tartaglia («ogni altro numero è la somma dei due che stanno sopra») | il triangolo già fatto, fino alla riga 4: per (A + B)⁵ non si sa come andare avanti |
| V1.M04.L06 | che cos'è un raccoglimento: AB + AC = A(B + C), la proprietà distributiva al contrario | la ricetta, senza l'idea che la regge |
| V1.M03.L05 | indice, radicando, radicale | «con l'indice dispari il radicando può essere negativo»: due parole mai dette prima |
| V1.M03.L07 | che cosa sono le cifre significative | due conseguenze (gli zeri iniziali non contano; in notazione scientifica sono le cifre di a), poi subito la domanda |
| V1.M05.L01 | S è l'insieme delle soluzioni, e «risolvere» vuol dire trovarlo | S = {4} e S = ∅ da lì in poi, in tutto il modulo, senza che S sia presentata |
| V1.M04.L01 | espressione letterale; coefficiente e parte letterale (con «in −x²y il coefficiente è −1») | le ultime due solo nel riepilogo, dopo averle usate per mezza lezione |
| V1.M04.L02, V1.M05.L08 | termine noto; parametro | solo nel riepilogo |

- **Perché è sbagliato**: chi studia da solo incontra parole tecniche senza spiegazione. Chi rilegge il file non se ne accorge, perché lì la definizione c'è. Si trova nella pagina del glossario, ma dentro la lezione la parola non è nemmeno toccabile (tranne «radicali» e «parte letterale»).
- **Diffusione**: 12 termini in 8 lezioni. Per gli altri 15 blocchi di M01-M05 la spiegazione c'è anche nel testo, della stessa lezione o di una prima. Stessa causa di D06-12 («dominio» e «codominio»), trovato dalla chat 6 in M06-M10; le lezioni di M11-M15 restano da guardare.
- **Stato**: aperto.

### D05-25 — Riquadri «Attenzione» che hanno per titolo la formula falsa (B)

- **Dove**: 8 riquadri in 7 lezioni: V1.M03.L05 (due) e L06, V1.M04.L03, V1.M05.L02, L04, L06 e L07.
- **Che cosa si vede**: «ATTENZIONE · √(a+b) = √a+√b», «ATTENZIONE · (a+b)² = a²+b²», «ATTENZIONE · √(x²) = x anche per x negativo». È la riga in rosso e in grassetto, la prima che si legge. Nel file della lezione non c'è: l'app mette come titolo il nome dell'errore nel catalogo.
- **Perché è sbagliato**: il titolo afferma proprio la formula che il riquadro vuole far evitare, e niente dice che è l'errore. Chi ripassa scorrendo i riquadri legge «Attenzione: (a+b)² = a²+b²». Gli altri titoli si capiscono perché hanno una parola che lo dice («Regola dei segni sbagliata», «a⁻ⁿ preso come −aⁿ»). In V1.M05.L02 e L04, poi, il titolo parla di √(x²) e il testo di x² = 9 e delle sue due soluzioni.
- **Diffusione**: 8 riquadri su 104 in M01-M05. Nel catalogo ci sono altri sei nomi così (log(a+b) = log a + log b, sin(a+b) = sin a + sin b, det(A+B) = det A + det B…), che escono nei moduli dopo.
- **Stato**: aperto.

### D05-03 — «A meno che non piova»: la lezione non avverte, e la sua regola dà il contrario (B)

- **Dove**: V1.M01.L08, tabella (riga 21), «A meno che» (righe 45-49), flashcard F09, riepilogo.
- **Che cosa si vede**: «A a meno che B» si traduce ¬B ⇒ A, con l'esempio «Esco, a meno che piova».
- **Perché è sbagliato**: in italiano si dice quasi sempre «a meno che **non** piova», e quel «non» non nega niente: le due frasi vogliono dire la stessa cosa. La lezione non lo dice mai. Chi applica la regola alla lettera a «Esco, a meno che non piova» prende B = «non piove» e ottiene «se piove, esco»: il contrario.
- **Diffusione**: un punto solo, ma è la forma normale della frase, anche nei test. Gli esercizi di V1.M01.A09 usano solo quella senza «non», quindi nemmeno lì Andrea la incontra.
- **Stato**: aperto.

### D05-04 — Quello che gli esercizi chiedono e le lezioni non mostrano (B)

Ai livelli 1 e 2 è tutto spiegato, salvo le parole di D05-05. Manca una cosa al livello 3, e quasi ogni livello 4 chiede almeno un'idea che la sua lezione non fa vedere:

| Esercizi (seme) | Che cosa chiedono | Quanti | Che cosa manca |
| --- | --- | --- | --- |
| V1.M01.A05, A06, A08, **livello 3** (3000, 3002, 3000) | x² > 36 e x > 6, x² < 81 e x < 9: quale implica quale | 49%, 29%, 23% | la lezione L05 ha solo x = 3 e x² = 9, e la soluzione dice «è vero» senza il perché. Come si comportano i quadrati con < e con i negativi arriva in V1.M03.L09 |
| V1.M01.A03, livello 4 (3000) | insiemi con tutti i dati in percentuale | tutti | le percentuali sono in V1.M03.L08 |
| V1.M01.A07, livello 4 (3007, 3000) | negare due quantificatori insieme («C'è almeno una biblioteca in cui tutti i computer funzionano»); negare «più di», «meno di», «al più» | 27%, 29% | la lezione L06 nega un quantificatore alla volta; che «al più k» vuol dire ≤ k, e che il suo contrario è «più di k», non è spiegato in nessuna lezione di M01-M05 |
| V1.M01.A09, livello 4 (3012, 3015) | «solo se fa al più 2 assenze», «a meno che abbia al più 12 mesi di iscrizione» | tutti | «al più», «almeno», «più di», «meno di» e le loro negazioni, come sopra |
| V1.M02.A02, livello 4 (3001, 3000) | «n diviso per 15 dà resto 3, quindi è divisibile per 3»; «divisibile per 15 e per 20, quindi per 30» | 54%, 29% | il ragionamento con n = 15q + 3; «divisibile per due numeri ⇒ per il loro mcm» (il mcm è nella lezione dopo) |
| V1.M02.A07, livello 4 (3001, 3000) | √32/√2, √3 + √27; «x e y irrazionali: quale può essere razionale, x/y, x + 4, 4x?» | 51%, 49% | la lezione L06 ha solo radici di frazioni e «razionale più irrazionale». Le regole sulle radici, e due irrazionali che danno un intero, sono in V1.M03.L05 |
| V1.M03.A04, livello 4 (3004, 3014) | 2¹⁵ + 2¹⁵ + 2¹⁵ + 2¹⁵; la metà di (1/4)³⁶ | tutti | la lezione L04 dice solo «per la somma non c'è nessuna proprietà»: che 2¹⁵ + 2¹⁵ = 2 · 2¹⁵ = 2¹⁶ non si vede mai |
| V1.M03.A09, livello 4 (3003, 3008) | tra quali potenze di 10 stanno 2²⁰ · 5²⁵ e 7000⁴ | tutti | nessun esempio così; per il primo tipo (25%) bisogna accorgersi che 2 · 5 = 10 |
| V1.M03.A10, livello 4 (3003, 3001) | «il 40% del 50% di 550 è il 25% di…»; «A è inferiore del 10% a B: di quanto B supera A?» | 25%, 23% | la percentuale di una percentuale e il cambio del valore di riferimento |
| V1.M04.A05, livello 4 (3000) | k che dà lo stesso resto con due divisori: k + 4 = 9k − 20 | 33% | l'equazione con l'incognita nei due membri è in V1.M05.L01, e la soluzione passa da lì a k = 3 senza passaggi |
| V1.M05.A04, livello 4 (3000) | quante soluzioni e di che segno, da somma e prodotto | 65% | leggere i segni da somma e prodotto si impara in V1.M05.L08, quattro lezioni dopo |
| V1.M05.A05, livello 4 (3017) | (x + 8)/(x − 3) = 1 + 11/(x − 3), vera per ogni x ≠ 3 | 15% | la lezione L05 non ha il caso 0 · x = 0; quello di L01 dice S = ℝ, che qui è una delle risposte sbagliate |
| V1.M05.A07, livello 4 (3000, 3004, 3005, 3008) | \|x − 4\| + \|x\| = 4; x² + \|x\| − 12 = 0; \|x − 9\| = x − 9; \|3x − 24\| = 3\|8 − x\| | tutti: 51%, 18%, 17%, 13% | la lezione L07 ha \|A\| = k, \|A\| = \|B\|, \|A\| = B, sempre con un numero finito di soluzioni. Dividere la retta in tre parti non è spiegato in nessuna lezione del Volume 1 |
| V1.M05.A08, livello 4 (3021, 3024) | segni delle soluzioni con k davanti a x²: −4/(k − 6) < 0 | 39% | la lezione L08 legge i segni solo con k nel termine noto |

- **Perché è un problema**: l'idea arriva solo dalla soluzione, cioè dopo aver sbagliato. `REGOLE.md` chiede che ogni caso usato al livello 3 sia nella lezione; il livello 4 è stato aggiunto quando le lezioni erano già scritte.
- **Non è un errore degli esercizi**: sono giusti e utili. Manca un esempio nella lezione, o una riga che dica «questo lo vedrai in…».
- **Stato**: aperto.

### D05-05 — Parole e simboli usati negli esercizi e mai spiegati prima (B)

| Parola o simbolo | Dove si incontra | Dove è spiegato |
| --- | --- | --- |
| «quadrato perfetto» | V1.M01.A04, livelli 1 e 2 (41% e 45%; seme 3001: «12 è un quadrato perfetto») | in nessuna lezione del Volume 1 |
| «mantissa» | V1.M03.A08, livello 3, soluzioni (57%; seme 3001: «Le mantisse si moltiplicano») | in nessuna lezione: L07 lo chiama solo a |
| Δ/4 | V1.M05.A08, livello 4, soluzioni (61%; seme 3000: «Δ/4 = (−6)² + 6(k + 3)») | in V1.M15.L06, dieci moduli dopo. La lezione L02 definisce solo Δ = b² − 4ac: chi lo calcola trova 144 + 24(k + 3) e nella soluzione legge un altro conto. Per V1.M07.A05 e V1.M08.L09 vedi D06-11 |
| ℤ | V1.M01.A07, livelli 1-3 (55%, 73%, 10%; seme 3000: «∀x ∈ ℤ, x > −3») | in V1.M02.L01, il modulo dopo |
| «numero primo» | V1.M01.A04, livelli 1 e 2 (40% e 53%), ed esempi in V1.M01.L04, L06, L08 | in V1.M02.L02 |
| proprietà distributiva, commutativa, associativa | citate come motivo in V1.M03.L04, L05, L09, V1.M04.L01, L02, L03, V1.M05.L04 | mai enunciate. L'unica formula, AB + AC = A(B + C), è in uno dei blocchi che non si vedono (D05-02) |
| ∄ | risposta delle equazioni impossibili, da V1.M05.A01 livello 3: «∄ x ∈ ℝ, cioè S = ∅» | in V1.M06.L04 |

- **Perché è sbagliato**: `REGOLE.md`, «Ogni simbolo si spiega alla prima comparsa». Per Δ/4 non è solo una parola: chi ha studiato L02 non ritrova il suo conto nella soluzione.
- **Stato**: aperto.

### D05-06 — «Una somma di quadrati non si scompone», «il falso quadrato non si scompone»: non sempre (B)

- **Dove**: V1.M04.L06, riepilogo (riga 147); V1.M04.L07, righe 65 e 179, flashcard F07 (riga 206), riepilogo (riga 212).
- **Che cosa si vede**: due regole generali: «una somma di quadrati A² + B² non si scompone»; «Il secondo fattore (falso quadrato) non si scompone».
- **Perché è sbagliato**: valgono quando A e B sono come negli esempi (x e un numero), non sempre. x⁴ + 4 = (x²)² + 2² è una somma di quadrati, ed è (x² + 2x + 2)(x² − 2x + 2). Con A = x² e B = 1 il falso quadrato è x⁴ + x² + 1 = (x² + x + 1)(x² − x + 1). L'effetto si vede su un esercizio classico, x⁶ − 1: preso come differenza di cubi dà (x² − 1)(x⁴ + x² + 1), e chi ricorda la flashcard si ferma lì, con una scomposizione che non è completa.
- **Diffusione**: cinque punti, tra cui una flashcard che torna nel ripasso. Nessun esercizio di V1.M04 ci cade.
- **Stato**: aperto.

### D05-07 — Il metodo di stima della lezione a volte dà l'ordine di grandezza sbagliato (B)

- **Dove**: V1.M03.L07, «Per stimare un risultato» (righe 91-95) e flashcard F11, contro V1.M03.A08, livello 3. Semi 3042, 3120.
- **Che cosa si vede**: «Arrotonda ogni numero a una cifra significativa […]. Leggi il risultato come ordine di grandezza».
- **Perché è sbagliato**: vicino a 5 l'arrotondamento può cambiare la risposta. Seme 3042, 1370 · 0,0042: con il metodo della lezione 10³ · 4 · 10⁻³ = 4, ordine 10⁰; il prodotto vero è 5,754, ordine **10¹**, ed è l'unica risposta che l'app accetta. La lezione non avverte, e le soluzioni degli esercizi seguono un'altra strada (il prodotto esatto) senza dire perché.
- **Diffusione**: 27 esercizi su 1.134 di questo tipo (2,4%), che sono più di metà del livello 3.
- **Stato**: aperto.

### D05-08 — Versioni «sbagliate» che in quel punto della dimostrazione sono vere (B)

- **Dove**: V1.M01.T04 (L07), passaggi 2 e 5; V1.M02.T01 (L02), passaggio 5. Modalità «Trova lo sbagliato» e «Completa».
- **Che cosa si vede**:
  - V1.M01.T04, «non esiste un naturale più grande di tutti». Versione sbagliata del passaggio 2: «Il numero M − 1 è un numero naturale», perché «se M = 0, allora M − 1 = −1 non è naturale». Ma lì M è maggiore o uguale a **tutti** i naturali, quindi anche a 1: M non può essere 0, e M − 1 è naturale. La frase è vera e il motivo no: il passaggio è inutile, non falso.
  - V1.M01.T04, passaggio 5: «1 ≤ 0 è falsa: quindi M non è un numero naturale». È un altro modo di dire la tesi: un M così, tra i naturali, non c'è.
  - V1.M02.T01, i numeri primi sono infiniti. «Diviso per p, il numero N dà resto 0, perché p divide il prodotto»: il motivo è sbagliato, ma il resto è davvero 0, perché p è stato scelto tra i divisori di N, e il passaggio dopo lo dice.
- **Perché è sbagliato**: `REGOLE.md`, la versione sbagliata «deve essere **falsa nel contesto**»: altrimenti in «Trova lo sbagliato» non c'è niente da trovare.
- **Diffusione**: 3 versioni su 67. Le altre sono false dove stanno.
- **Stato**: aperto.

### D05-09 — Due domande lampo con più di una risposta difendibile (B)

- **Dove**: V1.M04.L05, riga 204; V1.M04.L04, riga 28.
- **Che cosa si vede**:
  - «Quale di questi numeri **non** può essere uno zero di 3x³ − x + 2?», giusta 3/2. Ma non lo sono nemmeno 2/3 (il polinomio vale 20/9) e 1/3 (vale 16/9): chi fa la cosa più naturale, sostituire, trova tre risposte su quattro. La domanda voleva dire «quale non è tra i candidati», e la spiegazione lo ammette: «di questi, solo −1 è davvero uno zero».
  - «Dividi un polinomio di grado 5 per uno di grado 2. Che cosa puoi dire del resto?». Giusta «È nullo oppure ha grado 0 o 1». Tra le sbagliate c'è «Ha grado minore di 5», che è vera anche lei ogni volta che il resto non è nullo. È solo meno precisa, e la spiegazione non ne parla.
- **Diffusione**: 2 domande su 80.
- **Stato**: aperto.

### D05-10 — «Le cifre sono infinite e non si ripetono mai» (B)

- **Dove**: V1.M02.L06, «Un numero che manca» (riga 17).
- **Che cosa si vede**: di √2 ≈ 1,41421356 si dice: «nessuna calcolatrice mostra tutte le cifre: sono infinite e non si ripetono mai».
- **Perché è sbagliato**: le cifre sono dieci, quindi si ripetono per forza, e già in 1,41421356 ci sono due 4 e tre 1. Quello che non c'è è un **gruppo** che si ripete sempre uguale. La definizione di numero irrazionale, più sotto, lo dice bene; ma la frase che si legge per prima è quella falsa, ed è la stessa dell'indizio di D02-10. Chi la prende alla lettera scarta 0,1010010001…, che la lezione stessa porta come esempio di irrazionale.
- **Stato**: aperto.

### D05-11 — Regole di base date senza il perché (B)

- **Dove e che cosa manca**:
  - V1.M02.L01, righe 82-91: la regola dei segni è una tabella (perché meno per meno fa più?), e «per 0 non si divide mai» è una frase sola. Il motivo non è in nessuna lezione di M01-M05;
  - V1.M02.L02, righe 51-59: i sette criteri di divisibilità sono una tabella;
  - V1.M02.L03, righe 35-36: «MCD: i primi comuni con l'esponente minore; mcm: tutti, con il maggiore». Il teorema subito dopo (T03, MCD · mcm = a · b) si appoggia proprio qui: il suo passaggio 2 è giustificato con «È la regola»;
  - V1.M03.L03, righe 51-53 e 71-75: il prodotto di due frazioni, e «dividere vuol dire moltiplicare per il reciproco».
- **Perché è un problema**: sono le regole che si imparano a memoria e si confondono, e chi ricomincia dalle basi vuole sapere da dove vengono. Altrove le stesse lezioni il perché lo danno, e bene: a⁰ = 1, la formula risolutiva, il teorema del resto.
- **Diffusione**: quattro lezioni, tra le prime che si studiano.
- **Stato**: aperto.

## Difetti di gravità C

| Codice | Dove | Che cosa si vede | Perché |
| --- | --- | --- | --- |
| D05-12 | V1.M02.L03, righe 153 e 203 | Euclide: «il MCD è l'ultimo resto diverso da 0» | se il primo resto è già 0 non c'è nessun resto diverso da 0: 48 e 12, MCD 12. Due righe sopra c'è MCD(b, 0) = b, ma il metodo e il riepilogo non lo richiamano |
| D05-13 | V1.M03.L07, definizione di arrotondamento (riga 63) | «togliere tutte le cifre che la seguono» | prima della virgola non si tolgono, si mettono a 0: 3647 alle centinaia è 3600, non 36. La lezione stessa più sotto scrive 365 ≈ 4 · 10². Gli esercizi arrotondano solo cifre dopo la virgola |
| D05-14 | V1.M01.L03, metodo (righe 88-91) | passo 2, «Le zone "solo". Per ogni insieme, togli dal suo totale quello che hai già scritto» | con tre insiemi manca un passo, le zone comuni a due soli: alla lettera viene 25 − 3 = 22 invece di 12. L'esempio lo fa, ma dentro il passo 2, dopo aver detto «il metodo è lo stesso» |
| D05-15 | V1.M01.L08, riga 36 | «A se B» «vuol dire il contrario, B ⇒ A» | tre lezioni prima B ⇒ A si chiama **inversa**, e «contraria» è un'altra (¬A ⇒ ¬B) |
| D05-16 | V1.M04.L07 e V1.M05.L03 | la lettera s, somma | in L07 il trinomio è x² + sx + p, in L03 è x² − sx + p. Per x² − 5x + 6 s vale −5 nella prima e 5 nella seconda, e nessuna delle due lo dice |
| D05-17 | V1.M04.L06, definizioni D09 e D10; V1.M05.L03, riga 131 | scomporre = scrivere come prodotto di un numero e di polinomi «di grado più basso»; «È la stessa scomposizione di V1.M04.L07» | 3x − 6 = 3(x − 2), che L08 chiama scomposizione, ha lo stesso grado. E con soluzioni irrazionali non è la stessa: x² − 2x − 2 (soluzioni 1 ± √3, dieci righe sopra) per D10 è irriducibile |
| D05-18 | V1.M02.L05, teorema T05 | «Sia x un numero periodico […]. Allora x = (N − A)/D» | manca x > 0: con −0,333… la regola dà 3/9. Nessun esercizio ha un periodico negativo |
| D05-19 | V1.M03.L05, riga 109 e dimostrazione T02 | si porta fuori cⁿ «con c ≥ 0»; (xy)ⁿ = xⁿyⁿ per V1.M03.T01 | dieci righe dopo, in ∛(−250), si porta fuori anche −1 = (−1)³: con l'indice dispari la condizione non serve. E T01 vale per basi diverse da 0, mentre qui x o y può essere 0 |
| D05-20 | V1.M04.L02, riga 88 | il termine di grado più alto del prodotto «viene solo dal prodotto dei due termini di grado più alto […] e non si può cancellare» | vale con una lettera. La riga sopra ne ha appena usate due, e in (x + y)(x − y) i termini −xy e +xy, di grado massimo, si cancellano. Che i gradi si sommino resta vero |
| D05-21 | V1.M02.L06, riga 80; V1.M02.L01, definizione D02; V1.M04.L05, riga 141; V1.M01.L01, esempio 3 | cose usate prima di essere dette | 3 · √(7/9) = √7 usa le regole di V1.M03.L05; «i loro opposti» viene prima della definizione di opposto; «un parametro» è definito in V1.M05.L08; {n² \| n ∈ ℕ e …}, con un'espressione a sinistra della barra, non è spiegato |
| D05-22 | V1.M01.A05, V1.M03.A07, V1.M05.A04 e A07, soluzioni | passi diversi da quelli della lezione | A05: la lezione prova prima «prima ⇒ seconda», le soluzioni partono sempre da quella vera. A07 (M03): la lezione fa prima la radice, 8^(2/3) = (∛8)², le soluzioni scrivono sempre tutto come potenza, (2³)^(2/3), anche √121. M05: quattro passi nelle lezioni L04 e L07, due o tre nelle soluzioni, con altri numeri |
| D05-23 | V1.M02.L02 (20 minuti) e V1.M05.L01 (17 minuti) | durata troppo bassa | al ritmo delle altre lezioni (parole e formule al minuto) sono circa 31 e 24. La prima ha due abilità: criteri, numeri primi, dimostrazione di Euclide e scomposizione. La seconda dichiara meno minuti di V1.M05.L02 (17 contro 20) ed è più lunga; ha anche il tratto più lungo senza domande dei cinque moduli |
| D05-24 | V1.M01.L01, figura | la lettera B tocca la linea dell'insieme B | si legge, ma sembra appoggiata sul bordo |

Stato di tutti: aperto.

## Che cosa NON è stato controllato

- **Le lezioni di V1.M06-M15**: aperte solo per cercare dove una parola è spiegata.
- **Forme rare**: 150 esercizi per livello. Una richiesta che esce meno di una volta su 150 può mancare dalla tabella D05-04.
- **Gli indizi** e la spiegazione degli errori: guardati solo per trovare le parole non spiegate. Li ha letti la chat 2.
- **Le dimostrazioni nell'app**: «Riordina» rifatto con il suo codice, non con il dito; «Trova lo sbagliato» e «Completa» giudicate leggendo il testo.
- **Lo schermo**: le 43 lezioni aperte a 414 px, tema chiaro, e misurate; guardate a occhio solo le figure, il triangolo di Tartaglia e i riquadri di D05-25. Non provati tema scuro, 320 px e versione PC.
- **Il tempo vero di lettura**: stimato dalla lunghezza, nessuno l'ha cronometrato.
- **Nessun confronto con un libro di testo**: definizioni ed enunciati sono controllati ragionando e con i casi limite.

## Sospetti esaminati

Guardati e **non** contati come difetti:

- V1.M01.L06 usa ≡ anche per frasi con «per ogni» ed «esiste», mentre L05 lo definisce con le tavole di verità: si capisce lo stesso.
- V1.M02.L02, teorema fondamentale: un numero primo è un «prodotto» con un fattore solo. È la convenzione di tutti i libri.
- V1.M03.L02 rimanda a V1.M02.L07, che non è tra i suoi prerequisiti: nel programma viene prima, quindi è già stata fatta.
- V1.M03.L09, riepilogo, «Con i negativi non vale»: con l'esponente dispari vale, ma la frase vuol dire «non è garantito», e il testo sopra lo spiega.
- V1.M04.L08, MCD «a meno di un numero»: è già D02-25.
- V1.M05.L06 verifica sostituendo, gli esercizi guardano il segno del secondo membro: è già D02-27.
- V1.M04.A07 con la formula risolutiva: è nei «Problemi noti», e la lezione avverte.
- Quello che le lezioni dicono dell'app è vero: `]1; 3[` è accettato come `(1; 3)`, e il tasto «periodo» c'è.
