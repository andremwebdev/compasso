# Controllo generale, parte 7 — Lezioni di V1.M11-M15

Stato: finita

**In breve.** 18 difetti: **A 1, B 11, C 6**. La matematica delle lezioni tiene: 120 esempi svolti, 60 domande scritte a mano e 27 dimostrazioni rifatti, nessun risultato sbagliato e nessuna domanda con due risposte difendibili. L'unico difetto grave è una risposta giusta rifiutata, in due dimostrazioni da riordinare. Il problema più diffuso è la copertura: il livello 4 chiede idee che nessuna lezione spiega (D07-03, D07-07, D07-12), o che si imparano nella lezione dopo (D07-14). Da guardare per primi: D07-01, D07-02, D07-03, D07-04, D07-11.

Righe citate: quelle dei file al commit `fb92be2`. Gli esercizi citati si rivedono con `npm run esporta -- V1.M11.A05 --livelli 4 --semi 10`.

## Come è stato controllato

1. **Lettura** per intero delle 39 lezioni, nell'ordine in cui le trova Andrea; 94 definizioni e 35 teoremi.
2. **Conti rifatti** a mano: tutti gli esempi, e tutte le opzioni delle domande scritte a mano. Seconda strada con programmi scritti apposta: 293 controlli per V1.M12-M15 (con sympy, con i dati, o contando i casi uno per uno) e 591 uguaglianze tra soli numeri. Nessun errore, oltre alle due uguaglianze di V1.M15.L06 scritte apposta come false.
3. **Dimostrazioni**: i 144 passaggi; le 78 versioni sbagliate (sono false lì dove stanno?); l'ordine per «Riordina» (è uno solo?). Gli ordini di D07-01 provati con il codice dell'esercizio.
4. **Disegni**: le 25 figure, i 5 grafici e le 2 visualizzazioni guardati nell'app e confrontati con il testo.
5. **Copertura**: 134.000 esercizi (semi 1-1000, per V1.M15 1-400; tutti i livelli dei 44 generatori) divisi per forma, con testo e soluzione confrontati con la lezione e con i suoi prerequisiti. Ogni percentuale contata due volte, con due criteri.
6. **Collegamenti**: i 226 rimandi, ognuno con la sua destinazione: nessuno porta nel posto sbagliato.
7. **Come si vedono nell'app**: le 39 lezioni aperte in Chrome, larghe come un telefono. Confrontato con il file, il testo c'è tutto tranne i blocchi `glossario` (D07-02); 6402 formule, nessuna in errore.

| Modulo | Lezioni | Esempi | Domande a mano | Dimostrazioni | Disegni | Esercizi per la copertura | Difetti |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1.M11 | 11 | 26 | 17 | 11 | 14 | 37.000 | A 1 (con V1.M13), B 4, C 1 |
| V1.M12 | 10 | 27 | 13 | 4 | 11 | 37.000 | B 1, C 2 |
| V1.M13 | 7 | 17 | 9 | 9 | 2 | 25.000 | B 3, C 1 |
| V1.M14 | 5 | 10 | 9 | 3 | 3 | 19.000 | B 1, C 1 |
| V1.M15 | 6 | 40 | 12 | 0 | 2 | 16.000 | B 2, C 1 |

## Che cosa non è stato controllato

- **Le visualizzazioni in movimento** (due, in V1.M12): guardate solo come si aprono.
- **L'aspetto sul telefono.** A occhio ho guardato i disegni e poche altre parti, a 414 px e con il tema chiaro. Niente tema scuro, schermi stretti, iPhone vero.
- **Le dimostrazioni nell'app.** «Trova lo sbagliato» e «Completa» giudicati leggendo il testo, non facendo gli esercizi con il dito.
- **Le risposte degli esercizi, gli indizi, la spiegazione degli errori**: sono delle parti 1 e 4. Qui gli esercizi servono solo per la copertura e per il confronto dei metodi.
- **Le forme rare.** Una domanda che esce meno di una volta su cento può essermi sfuggita.
- **Il tempo vero di lettura**: stimato dalla lunghezza, nessuno l'ha cronometrato.
- **Un manuale accanto.** Definizioni e dimostrazioni sono controllate per logica, non confrontate con un libro.

Sospetti non risolti: nessuno.

**Sospetto esaminato, non è un difetto**: V1.M11.T05, passaggio 2, versione sbagliata «AB ≅ AC, BH ≅ HC e il lato AH in comune». La frase è vera, ma in quel punto non è ancora dimostrata: è il ragionamento a non reggere, e il motivo lo dice.

## Difetti di altre parti che valgono anche qui

Già contati altrove; qui solo i punti di V1.M11-M15, per chi corregge.

- **D05-25**, riquadri «Attenzione» che hanno per titolo la formula falsa: 4 su 88. V1.M12.L01 (riga 80) e L10 (61) con «√(a+b) = √a+√b», V1.M12.L04 (42) con «(a+b)² = a²+b²», V1.M15.L02 (149) con «√(x²) = x anche per x negativo».
- **D05-23**, durata troppo bassa: V1.M12.L02, V1.M12.L03 e V1.M15.L02 dichiarano 20 minuti e, al ritmo delle altre lezioni, sono di circa 27. Le tre più lontane sono in D07-17.
- **D06-24**: insiemi di numeri con la virgola, {2, 4, 6}, in V1.M13.L04-L07; la parola «(punto)» sotto i grafici di V1.M12.L02, L03 e L09.
- **D04-09**, la circonferenza che per V1.M12.L07 è un'ellisse e per la tabella di L09 no: nelle lezioni la contraddizione è lì.

## Copertura: che cosa manca

Cose chieste dagli esercizi e non spiegate nella loro lezione né in un prerequisito. Percentuali sui semi 1-1000 (per V1.M15, 1-400).

| Esercizio | Quanti | Che cosa manca | Difetto |
| --- | --- | --- | --- |
| V1.M11.A06 livelli 1, 3 | 32%, 34% | «inscritto»: è spiegato nella lezione dopo, e in un blocco che non si vede | D07-02 |
| V1.M11.A05 livello 4 | 51% | come cambia un volume se base e altezza cambiano in modo diverso (le formule sono in L10 e L11) | D07-03 |
| V1.M11.A05 livello 4 | 24% | il taglio parallelo alla base: la parte sopra è simile al tutto | D07-03 |
| V1.M11.A07 livello 4 | tutti | la corona circolare | D07-03 |
| V1.M11.A11 livello 4 | 21% | rettangolo o triangolo che gira: quale lato è l'altezza e quale il raggio | D07-02, D07-03 |
| V1.M11.A11 livello 4 | 41% | sfera fusa o immersa: il volume resta uguale | D07-03 |
| V1.M12.A06 livello 4 | 48% | come stanno due circonferenze tra loro, e quante tangenti hanno in comune | D07-07 |
| V1.M12.A03 livello 4 | 41% | i valori di k a parte: non c'è più una retta (16%), o una retta diventa verticale (26%) | D07-07 |
| V1.M12.A10 livello 4 | 26% | la retta inclinata che si sposta con k, e la mezza circonferenza | D07-07 |
| V1.M13.A03 livello 4 | 49% | «mai due vicini» (20%) e «due che non vanno insieme» (29%) | D07-12 |
| V1.M13.A02 livello 4 | 11% | due gruppi alternati | D07-12 |
| V1.M13.A05 livello 4 | 30% | il più piccolo, il più grande, il prodotto; ed eventi indipendenti, spiegati una lezione dopo | D07-12 |
| V1.M13.A05 livello 4, A07 livelli 2-4 | 28%; 26%, 20%, 10% | probabilità date dal testo: la definizione vale solo per esiti ugualmente probabili | D07-10 |
| V1.M13.A06 livelli 2, 3 | 51%, 44% | il teorema del prodotto con tre estrazioni | D07-12 |
| V1.M13.A07 livello 4 | 49% | percentuali contate su un «numero comodo» di casi; il metodo è in V1.M15.L04 | D07-12 |
| V1.M14.A04 livello 4 | 78% | tutti i dati moltiplicati per lo stesso numero: è il teorema della lezione dopo | D07-14 |
| V1.M14.A01 livello 4 | tutti | tabella delle cumulate letta all'indietro, per differenza | D07-15 |
| V1.M14.A03 livello 4 | 27% | mediana di quattro dati di cui uno è x | D07-15 |
| V1.M15.A01 livello 4 | tutti | disuguaglianze, valori assoluti e radici tra numeri reali: nella lezione c'è solo un capoverso | D07-16 |
| V1.M15.A01 livello 5 | 66% | per quali k una deduzione vale per ogni x, cioè un intervallo dentro un altro | D07-16 |
| V1.M15.A09 livello 5 | tutti | problemi con il teorema dei seni o del coseno: una frase, nessun esempio | D07-18 |

Spiegate per intero, o ricavabili in un passo da quello che la lezione dice: V1.M11.A01-A04, A08-A10; V1.M12.A01, A02, A04, A05, A07-A09, A11; V1.M13.A01, A04; V1.M14.A02, A05; V1.M15.A02-A08, A10.

## Difetti di gravità A

### D07-01 — «Riordina» dà per sbagliato un ordine giusto: V1.M11.T15 e V1.M13.T09 (A)

- **V1.M11.L07, T15 (area del triangolo)**: i passaggi 2 («ABDC è un parallelogramma») e 3 (gli angoli alterni interni) vengono tutti e due dalla costruzione del passaggio 1, e non dipendono l'uno dall'altro. Il 2 serve soltanto al 6 («base per altezza»). Sono giuste anche 1-3-2-4-5-6-7, 1-3-4-2-5-6-7 e 1-3-4-5-2-6-7: prima si dimostra che i due triangoli sono congruenti, poi si dice che la figura è un parallelogramma.
- **V1.M13.L07, T09 (k successi in n prove)**: i passaggi 3 («queste sequenze […] sono n su k») e 4 («l'evento è l'unione di queste sequenze […], quindi la sua probabilità è la somma») non dipendono l'uno dall'altro. 1-2-4-3-5 è una dimostrazione giusta, e forse la più naturale: prima si somma, poi si conta quanti sono gli addendi.
- **Che cosa si vede**: l'app accetta solo l'ordine scritto nella lezione. I quattro ordini qui sopra, provati con il codice dell'esercizio, sono respinti.
- **Diffusione**: due dimostrazioni su 27; nelle altre 25 l'ordine è davvero uno. È la famiglia di D05-01 e D06-25. Il tentativo non pesa sulla padronanza.
- **Stato**: aperto.

## Difetti di gravità B

### D07-02 — Definizioni scritte nella lezione, ma che l'app non mostra (B)

- **Dove**: blocchi `glossario` di V1.M11.L03, L06, L07, L09, L10, L11 e di V1.M13.L04.
- **Che cosa si vede**: niente. È la stessa causa di D05-02 e D06-12: l'app non mostra quei blocchi, e qui il testo accanto non ripete la definizione.

| Lezione | Che cosa non si vede | Che cosa resta a chi legge |
| --- | --- | --- |
| V1.M11.L06 | corda, diametro, arco, angolo al centro | «Due punti A e B della circonferenza la dividono in due parti, e **la uniscono con un segmento**» (frase che non torna: il segmento unisce i due punti), poi subito «il centro dista r dai due estremi di ogni corda». L'angolo al centro entra direttamente nel teorema |
| V1.M11.L11 | cilindro e cono: da quale figura che gira nascono, che cosa sono h e g | la tabella con 2πrh e πrg |
| V1.M11.L07 | poligono inscritto, circoscritto, apotema | «Ogni triangolo è inscritto in una circonferenza […] e circoscritto a un'altra» |
| V1.M11.L03 | triangolo equilatero, mediana, bisettrice | «Classificare i triangoli» parla di isoscele e di scaleno e mai dell'equilatero, che però è nel riepilogo; «mediana» si usa (riga 101) prima della figura che la mostra |
| V1.M11.L10 | parallelepipedo, parallelepipedo rettangolo, cubo | il titolo «Prismi e parallelepipedi» e l'esempio |
| V1.M11.L09 | piani paralleli | «stanno su piani paralleli» |
| V1.M13.L04 | esperimento aleatorio, evento certo, evento impossibile | la prima sezione comincia con «I risultati possibili si chiamano esiti»: risultati di che cosa? Più sotto «L'evento certo ha probabilità P(Ω) = 1, l'evento impossibile…», nominati lì per la prima volta e senza rimando |

  Altre tre sono nascoste ma non fanno danno, perché il testo accanto basta: fuoco e direttrice (V1.M12.L06), frequenza percentuale (V1.M14.L01), diagramma a barre (V1.M14.L02).

- **Perché è sbagliato**: chi studia da solo non sa che la definizione c'è. Due di queste servono agli esercizi: «inscritto» è già nel 32% del livello 1 di V1.M11.A06, cioè una lezione prima; e il 21% del livello 4 di `A11` chiede proprio quale lato diventa l'altezza quando un rettangolo gira.
- **Stato**: aperto.

### D07-03 — Geometria, livello 4: idee che le lezioni non fanno vedere (B)

- **La corona circolare** (`A07`, tutto il livello 4; semi 1, 2): la zona tra due circonferenze con lo stesso centro, la sua area, un suo pezzo. V1.M11.L07 non la nomina; la prima volta è dentro una dimostrazione di L11.
- **Base e altezza che cambiano in modo diverso** (`A05`, 51%; semi 2, 4): «Il raggio di base di un cilindro si dimezza e l'altezza triplica. Il volume:». Le formule dei volumi arrivano cinque e sei lezioni dopo, e nessuna lezione dice che qui la regola del cubo non vale.
- **Il taglio parallelo alla base** (`A05`, 24%; semi 10, 11): un cono, una piramide o un triangolo tagliati a una frazione dell'altezza. Che la parte sopra è simile al tutto, e quella sotto si trova per differenza, si legge solo in V1.M15.L05.
- **Che cosa resta uguale** (`A11`, 41%; semi 4, 30): sfera fusa in un cilindro, sfera immersa nell'acqua. L'idea, il volume non cambia, non è in nessuna lezione.
- **Più leggero**: due rapporti che si ricavano in un passo da quello che la lezione dice. `A04`, 26%: le proiezioni stanno nel rapporto dei quadrati dei cateti. `A11`, 38%: due solidi con lo stesso raggio.
- **Perché è un problema**: il livello 4 si apre appena l'abilità è padroneggiata; l'idea arriva dalla soluzione, cioè dopo aver sbagliato.
- **Stato**: aperto.

### D07-04 — «Non ci sono altri criteri»: ce n'è uno, e la lezione L06 lo usa (B)

- **Dove**: V1.M11.L03, riquadro `GEO.CRITERIO_CONGRUENZA` (riga 54) e flashcard F03; V1.M11.L06, riga 80.
- **Che cosa si vede**: L03: «Non ci sono altri criteri. […] **Due lati e un angolo non compreso** non bastano». L06, tre lezioni dopo, per dire che le due tangenti da un punto sono congruenti: «i triangoli che formano con i raggi sono rettangoli, con l'ipotenusa OP in comune e i cateti r congruenti».
- **Perché è sbagliato**: in L06 si usano proprio due lati e un angolo **non** compreso (quello retto). Lì bastano, perché è il criterio dei triangoli rettangoli: ipotenusa e un cateto (per Pitagora anche il terzo lato è uguale). Chi ha imparato il riquadro di L03 deve concludere che il ragionamento di L06 è sbagliato.
- **Nella stessa lezione** (riga 51): se il lato sta «in una posizione diversa […] nessun criterio si applica». Non è vero quando i due angoli davanti ai lati sono uguali: è il caso di D04-01, che nell'esercizio dà una risposta sbagliata.
- **Stato**: aperto.

### D07-05 — Area del cerchio, superficie del cono e della sfera: solo la formula (B)

- **Dove**: V1.M11.L07, riga 146 (πr²); V1.M11.L11, tabella (πrg, 4πr²).
- **Che cosa si vede**: L07 promette le formule «ognuna ricavata dalla precedente», e lo fa bene fino ai poligoni regolari. L'area del cerchio è data in una riga, senza un motivo né un «lo vedrai in Analisi». In L11 lo stesso per la superficie laterale del cono e per quella della sfera; il volume della sfera invece è dimostrato.
- **Perché è un problema**: sono le formule che si confondono tra loro (`GEO.FORMULA_SOLIDO` nasce qui), e il perché è vicino: il cono aperto è un settore di raggio g e arco 2πr, e la formula del settore è in L07; il cerchio è il caso limite di «perimetro per apotema diviso due».
- **Stato**: aperto.

### D07-07 — Geometria analitica, livello 4: idee che le lezioni non fanno vedere (B)

- **Due circonferenze** (`A06`, 48%; semi 1, 12, 32): «La circonferenza di equazione […] e la circonferenza con centro nell'origine e raggio r hanno esattamente due rette tangenti in comune. L'insieme dei valori possibili di r è:». Bisogna sapere che i casi sono cinque (esterne, tangenti da fuori, che si tagliano, tangenti da dentro, una dentro l'altra), che si riconoscono confrontando la distanza dei centri con la somma e la differenza dei raggi, e quante tangenti comuni ha ognuno. Non c'è in nessuna lezione: né in V1.M11.L06 né in V1.M12.L05 si parla mai di due circonferenze insieme. Arriva tutto insieme nel passaggio 4 della soluzione.
- **Una mezza circonferenza e la retta y = x + k** (`A10`, 26%; semi 4, 9): V1.M12.L09 fa muovere solo la retta orizzontale y = k. Con quella inclinata servono tre posizioni (due per gli estremi, una tangente), e la tangente «di sotto» da scartare.
- **Un valore di k da trattare a parte** (`A03`, 41%): nel 16% dei casi kx + (k² − 6k)y + 2 = 0 per k = 0 non è più una retta (semi 3, 25); nel 26% per k = 0 una delle due rette diventa verticale, la regola m · m′ = −1 non vale e si guarda a occhio (semi 4, 5). V1.M12.L02 dice che a e b non sono entrambi nulli, e L03 che il teorema esclude le verticali; ma nessun esempio mostra un parametro che ci finisce dentro.
- **Più leggero**: `A10`, 22% (semi 1, 7): x²y + y³ = 2y è y = 0 oppure una circonferenza, cioè due figure insieme; in L09 l'idea c'è solo per x² − y² = 0. `A03`, 19%: il fascio da raccogliere rispetto a k; la lezione lo scrive sempre già separato.
- **Stato**: aperto.

### D07-10 — La probabilità è definita solo per esiti ugualmente probabili, ma poi si usa anche dove non lo sono (B)

- **Dove**: V1.M13.L04, definizione D12; L05, riga 11; L06, riga 11; L07 dalla riga 138.
- **Che cosa si vede**: P(E) è «casi favorevoli su casi possibili», con esiti ugualmente probabili. L05 dice che le regole «valgono nella probabilità classica», L06 che «si lavora con la probabilità classica». L07 non dice più niente, e subito arrivano «Una squadra vince ogni partita con probabilità 3/5» (`A07`: 26% del livello 2, semi 3 e 4; 20% del 3; 10% del 4) e «Di due eventi A e B si sa che P(A) = 0,2 e P(B) = 0,85» (`A05`, 28% del livello 4; semi 4, 8).
- **Perché è un problema**: per una partita non ci sono casi ugualmente probabili da contare. Con la definizione della lezione quella probabilità non esiste, e i teoremi T04-T09, che si appoggiano a quel conto, lì non sono dimostrati. Le regole valgono lo stesso, ma nessuna lezione lo dice: un'ipotesi scritta due volte sparisce proprio quando manca. L'idea che servirebbe (una popolazione con i casi nelle stesse proporzioni) c'è solo in V1.M15.L04.
- **Stato**: aperto.

### D07-11 — «Si comincia dalla tappa con più vincoli»: la regola del riepilogo non basta sempre (B)

- **Dove**: V1.M13.L01, riepilogo, riga 155.
- **Che cosa si vede**: «Si comincia dalla tappa con più vincoli, **così** il numero di possibilità delle altre non dipende dalle scelte fatte».
- **Perché è sbagliato**: la lezione conta i numeri dispari di tre cifre tutte diverse. Con quelli **pari**, la prima variazione che viene in mente, la regola dà un risultato sbagliato: unità 0, 2, 4, 6 o 8, cioè 5 possibilità; poi le centinaia sono 9 se l'unità è 0 e 8 se non lo è. Dipende dalla scelta fatta. Copiando l'esempio viene 5 · 8 · 8 = 320, ma quei numeri sono 328 (contati uno per uno). Bisogna dividere in due casi e sommare, 9 · 8 + 4 · 8 · 8, e questo la lezione non lo mostra.
- **Diffusione**: gli esercizi di `A01` e `A02` evitano il caso (cifre da 1 in su, 0 esercizi su 7000), quindi nessuna risposta giusta è rifiutata. Resta la regola falsa.
- **Stato**: aperto.

### D07-12 — Calcolo combinatorio e probabilità: idee chieste e non spiegate (B)

- **Mai due vicini** (`A03` livello 4, 20%; semi 1, 4): «Le file in cui non ci sono mai due rosse vicine». Si mettono in fila gli altri e si scelgono gli spazi tra loro: non è in nessuna lezione.
- **Due che non vanno insieme** (`A03` livello 4, 29%; semi 2, 3): tutti i gruppi meno quelli con tutti e due. In L03 non c'è; V1.M15.L04 fa un caso vicino («Ada dentro e Ugo fuori»).
- **Due gruppi alternati** (`A02` livello 4, 11%; semi 10, 14): da chi può cominciare la fila, e quando si raddoppia. In nessuna lezione.
- **Il più piccolo, il più grande, il prodotto** (`A05` livello 4, 30%; semi 5, 6): «il più piccolo è al più 4» vuol dire «almeno uno è al più 4». La traduzione è tutta la difficoltà, e L05 non ne fa nessuna. Inoltre la soluzione usa «i dadi sono indipendenti»: gli eventi indipendenti si spiegano in L06, una lezione **dopo**.
- **Tre estrazioni** (`A06`, 51% del livello 2 e 44% del 3; semi 1, 5 e 1, 2): il teorema del prodotto di L06 è per due eventi, e gli esempi fermi a due estrazioni. Che con tre si aggiunge un fattore, calcolato sapendo **tutte** le precedenti, e che «una bianca e due gialle» ha 3 ordini, lo dice solo la soluzione.
- **Percentuali** (`A07` livello 4, 49%; semi 1, 7): le soluzioni cominciano tutte con «Scegli un numero comodo» e contano su 1000 o 10 000 casi. L07 usa l'albero con le frazioni; il metodo delle soluzioni è in V1.M15.L04. In un esercizio su cinque (semi 7, 9) si va anche all'indietro: si sa il totale e si cerca un ramo.
- **Stato**: aperto.

### D07-14 — Il livello 4 della varianza chiede la lezione dopo (B)

- **Dove**: V1.M14.A04, livello 4 (lezione L04); il teorema è in L05.
- **Che cosa si vede**: «I dati 9, 5, 4, 10, 7 vengono tutti moltiplicati per 4. La varianza dei nuovi dati è:», «I dati di un insieme quadruplicano tutti […]. Dopo, la loro varianza è 1296. Prima, la loro varianza era:». Semi 5, 2.
- **Perché è un problema**: che la varianza si moltiplica per il quadrato del fattore, e la deviazione standard per il fattore, è il teorema V1.M14.T03 di **L05**. In L04 non c'è niente sui dati che si trasformano. Il livello si apre appena si padroneggia `A04`, cioè di solito prima di leggere L05.
- **Diffusione**: 782 esercizi su 1000 del livello 4. I livelli 1-3 non lo chiedono mai.
- **Stato**: aperto.

### D07-16 — Deduzioni: la lezione parla di numeri naturali, il livello 4 solo di numeri reali (B)

- **Dove**: V1.M15.L01 e il suo generatore `A01`, livelli 4 e 5.
- **Che cosa si vede**: per le deduzioni, il metodo, gli esempi e le domande della lezione sono sui numeri interi (multipli, resti, pari e dispari). Dei numeri reali parlano solo mezza riga alla 85 e un capoverso di tre frasi alla 152. Il livello 4 è fatto **tutto** così: «Sia x un numero reale con x < 1. Quale deduzione è corretta?», con opzioni come √((x − 1)²) = x − 1 e −4x < −4 (400 esercizi su 400; il valore assoluto è in 330, la radice in 310). Al livello 5, due volte su tre: «Per quali valori reali di k esiste almeno un controesempio reale x alla deduzione «se |x − k| ≤ 2, allora |x − 2| < 7»?» (semi 2, 4): bisogna guardare quando un intervallo sta dentro un altro, e non c'è un esempio.
- **Perché è un problema**: le trappole sono altre. Non «prova 10 al posto di 4», ma √(a²) = |a|, il quadrato di due numeri negativi, il verso che si inverte. Stanno in V1.M03.L09 e V1.M05.L07, che non sono prerequisiti di questa lezione: dichiara solo V1.M01.L08 e V1.M02.L02, quindi l'app non avvisa chi non le ha fatte.
- **Quanto pesa**: `A01` livello 4 è in tutte le simulazioni del TOL (D01-13). Che manchino gli interi l'ha già scritto D10-02.
- **Stato**: aperto.

### D07-17 — Tre lezioni di V1.M15 lunghe quasi il doppio di quello che dichiarano (B)

| Lezione | Dichiara | Parole e formule | Al ritmo delle altre |
| --- | --- | --- | --- |
| V1.M15.L01 | 20 minuti | circa 2250 | circa 45 minuti |
| V1.M15.L04 | 20 minuti | circa 1850 | circa 37 minuti |
| V1.M15.L05 | 20 minuti | circa 1700 | circa 34 minuti |

- **Ritmo delle altre**: nelle lezioni di V1.M01-M14 ci sono in media 49 tra parole e formule per ogni minuto dichiarato; in L01 sono 113.
- **Perché è un problema**: `REGOLE.md` dice che la durata va da 10 a 20 minuti e «se si sfora, la lezione va divisa in due»; l'unica eccezione decisa è V1.M15.L03, che dichiara 32. L01 mette insieme il punteggio, il metodo, i controesempi, le dimostrazioni con una lettera, la condizione sufficiente, le deduzioni su due numeri, la sostituzione, la plausibilità e il tempo: sono almeno due lezioni. Chi si tiene 20 minuti si ferma a metà.
- **Stessa famiglia** di D05-23, che ha V1.M02.L02 e V1.M05.L01.
- **Stato**: aperto.

## Difetti di gravità C

### D07-06 — Piccole cose in V1.M11 (C)

- **Ipotesi che mancano.**
  - L01, definizione D06: «opposti al vertice se i lati dell'uno sono le semirette opposte ai lati dell'altro». Manca «convessi»: per V1.M10.L01 un angolo è ciascuna delle due parti di piano, quindi anche un angolo di 40° e quello di 320° dall'altra parte soddisfano la definizione, e il teorema T01 li direbbe congruenti.
  - L06, riga 31: il centro si ritrova incrociando «gli assi di due corde». Se le corde sono parallele, i due assi coincidono.
  - L06, dimostrazione di T14: se la retta passa per il centro, H è O e i triangoli del passaggio 4 non esistono. Basta dire che una retta per il centro taglia la circonferenza in due punti.
  - L06: la definizione D20 ammette un lato tangente; la dimostrazione di T13 non copre quel caso e non lo dice.
  - L07, riga 58: il triangolo tagliato e spostato funziona se il piede dell'altezza cade dentro la base. Nel 22% dei parallelogrammi del livello 1 di `A07` cade fuori (seme 1: base 5, lato 14, 60°).
  - L08, definizione D24: il compasso prende solo «la distanza tra due punti già costruiti», ma i primi passi delle costruzioni usano un raggio a piacere («maggiore di metà», l'arco di centro V).
- **Frasi non vere.**
  - L10, riga 32: 8 facce e 6 vertici, «È l'ottaedro regolare: otto triangoli equilateri, a due a due su sei vertici». È un esempio, non l'unico; e in ogni vertice i triangoli sono quattro.
  - L06, riga 164: il vertice sulla circonferenza «vede l'arco da più lontano, quindi con un angolo più piccolo». Il vertice può stare anche vicinissimo all'arco, e l'angolo non cambia.
  - L03, riga 130: «Con 3, 4, 6 sì». Il teorema dice che cosa succede **in** un triangolo; che tre lunghezze così ne formino sempre uno è il viceversa, e non è enunciato.
- **Parole e simboli.**
  - «Coniugati esterni»: 19% del livello 1 e 32% del 2 di `A02`. La tabella di L02 ha solo gli interni.
  - «LAL, ALA, LLL» compaiono solo nel riepilogo di L03. Â e BÂH (tutti gli esercizi di `A03`) non sono spiegati.
  - L05: «fascio di rette parallele» nel teorema di Talete; il fascio si definisce in V1.M12.L03. La definizione di figure simili è per i poligoni, ma il 36% del livello 1 di `A05` parla di coni, cilindri e cubi simili.
  - Le lunghezze: L01 le scrive con la lineetta sopra; L03 (riga 54) scrive «AB = 6» e L04 (riga 120) «BH = p», senza.
  - Il perimetro è p in L07 (p · a / 2) e 2p in L10 (2p · a / 2): è la stessa formula, e le due flashcard tornano insieme nel ripasso.
  - L11, domanda sulle due sfere (riga 116): «Quante volte il volume della prima è il volume della seconda?» si legge in due modi, 8 oppure 1/8. La salva solo il fatto che 1/8 non è tra le opzioni.
- L02, D09: l'assioma delle parallele sta in un riquadro «Definizione», quindi nel ripasso torna come «Definisci…» (come in D06-24).
- **Stato**: aperto.

### D07-08 — V1.M12.L02 comincia con il tratto più lungo di tutto il Volume 1 (C)

- **Dove**: V1.M12.L02, dall'inizio alla prima domanda (riga 105).
- **Che cosa si vede**: teorema, dimostrazione di otto passaggi, tre definizioni e una tabella, senza un esempio con i numeri. Sono circa 800 tra parole e formule, un quarto d'ora di lettura; nella lezione di mezzo del Volume il tratto più lungo è di circa 340.
- **Perché è un problema**: `REGOLE.md` vuole una domanda «ogni due o tre blocchi». Qui la prima cosa concreta (il coefficiente angolare di 2x + 3y − 6 = 0) arriva dopo la parte più difficile. Gli esempi non hanno bisogno della dimostrazione per essere capiti.
- **La seconda** è V1.M13.L07: 730 tra parole e formule prima della prima domanda (riga 135), con dentro due dimostrazioni.
- **Stato**: aperto.

### D07-09 — Piccole cose in V1.M12 (C)

- L01, flashcard F02 (riga 186): «Baricentro: le medie delle coordinate dei tre vertici, **divise per 3**». La media è già divisa per 3: o le somme divise per 3, o le medie.
- L09, grafico (riga 100): «La mezza circonferenza» è schiacciata, perché le unità sui due assi sono diverse (quella orizzontale è più lunga di quasi un quinto). In L03 il grafico delle perpendicolari ha le unità uguali, e lo dice. Sotto il grafico l'ordinata del punto D è scritta √(9 − (−1 + √17)²/4): è (1 + √17)/2, cioè la x + 1 ≈ 2,56 del riquadro subito dopo, ma così non si riconosce.
- L07, figura: la lettera b, il semiasse, cade sulla linea arancione PF₁.
- L08, riga 91: ruotando l'iperbole equilatera «l'equazione diventa xy = k», senza il perché (x² − y² = (x − y)(x + y): il prodotto delle distanze dai due asintoti è costante).
- L02, dimostrazione di T02: usa i triangoli simili di V1.M11.L05, che non è tra i prerequisiti (nemmeno indiretti) e non ha un rimando.
- **Stato**: aperto.

### D07-13 — Piccole cose in V1.M13 (C)

- L07, riepilogo (riga 225): P(A) = ∑ P(E_i) · P(A | E_i). Il simbolo ∑ compare qui per la prima e unica volta nel Volume 1, senza spiegazione; la scaletta lo mette in V2.M01.L04. Nel teorema la stessa somma è scritta per esteso.
- L02 e L03 scrivono le sequenze con la virgola, (a, b) e (b, a); L01, L04, V1.M01.L02 e tutte le coordinate con il punto e virgola, (1; 2).
- L03, tabella «Disposizioni o combinazioni?»: incrociando le due domande viene fuori anche «combinazioni con ripetizione». Non sono spiegate da nessuna parte, e non c'è scritto che restano fuori.
- L01: il principio fondamentale del calcolo combinatorio sta in un riquadro «Definizione» (`D01`). È una regola che si usa come un teorema, e nel ripasso torna come «Definisci…» (come in D06-24).
- L01, riga 66: «quale cifra manca dipende dalla prima scelta, ma **ne mancano** sempre e solo una»: ne manca.
- **Stato**: aperto.

### D07-15 — Piccole cose in V1.M14 (C)

- L04, riga 130: «σ ≈ 1,17: **in media** i voti si allontanano da 6,2 di poco più di un voto». La distanza media dei venti voti da 6,2 è 0,94, cioè poco **meno** di un voto. La deviazione standard non è la media delle distanze (qui sono 0,94 e 1,17), e la frase fa credere che lo sia.
- L05, righe 59 e 186: un dato uguale alla media «fa diminuire la varianza». Non se i dati sono tutti uguali: la varianza è 0 e resta 0.
- L02, riga 76: se le classi hanno la stessa ampiezza «l'altezza si può prendere uguale alla frequenza». Ma per la definizione di tre righe prima l'**area** è la frequenza, e per quella di tre righe dopo l'altezza è la densità: con classi larghe 10 le due cose non vanno d'accordo. Manca «area proporzionale alla frequenza».
- L02, figura dell'istogramma: sopra i rettangoli c'è scritto 10, 20, 12, 8, e sull'asse la densità va da 0 a 2. Sono le frequenze, ma né la didascalia né il disegno lo dicono, proprio dove si impara che altezza e frequenza sono due cose diverse.
- L03, riga 112: «La moda è l'unico dei tre indici che ha senso anche per un carattere qualitativo». La flashcard F03 dice che la mediana ha senso «quando le modalità si possono ordinare»: anche con parole, per esempio insufficiente, buono, ottimo.
- **Esercizi di livello 4 senza un esempio vicino**: `A01`, tutti: dalle cumulate alle frequenze si torna con una differenza (semi 1, 2); L01 fa solo la strada in avanti. `A03`, 27%: la mediana di quattro dati di cui uno è x (semi 3, 5).
- **Stato**: aperto.

### D07-18 — Piccole cose in V1.M15 (C)

- L05, tabella dei legami (riga 27): «triangolo con un lato che è un diametro | l'angolo opposto è retto». Manca «inscritto»: se il terzo vertice non sta sulla circonferenza l'angolo non è retto.
- L05, riga 82: si parla prima del quadrato e poi dell'esagono, e «il rapporto tra le due aree è 3√3/4». È quello dell'esagono diviso il quadrato, cioè nell'ordine opposto.
- L05, riga 161: tutto il livello 5 di `A09` (400 esercizi su 400; semi 1, 2) chiede il teorema dei seni o del coseno e poi un triangolo rettangolo. La lezione lo dice in una frase, senza un esempio.
- L02, riga 16: per trovare **tutte** le condizioni nascoste si guardano radici, logaritmi e denominatori. Manca la tangente, che non esiste a 90° (V1.M10.L03).
- L06: il discriminante che diventa una disequazione di secondo grado in k è in 190 esercizi su 400 del livello 3 e in 266 del livello 5. V1.M06.L02, che la spiega, ha un rimando ma non è tra i prerequisiti, nemmeno indiretti.
- **Stato**: aperto.
