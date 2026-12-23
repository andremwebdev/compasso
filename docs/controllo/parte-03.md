# Controllo generale, parte 3 — Matematica alla cieca, V1.M06-M10

Stato: in corso, fatto fino a V1.M09

Semi citati: danno gli esercizi descritti al commit `3e1ff98`. Per rivedere un caso: `npm run esporta -- V1.M06.A01 --livelli 3 --semi 2001`.

## Come è stato controllato

1. Esportazione **alla cieca** (`--cieco --quanti 1,2,3,3,3 --dal 2001`), soluzione a mano dal solo testo, risposte scritte in un file **prima** di vedere quelle dell'app, poi confronto con la valutazione vera dell'app.
2. Lettura di soluzione, indizi e risposte sbagliate degli stessi esercizi: ogni sbagliata è stata rifatta commettendo l'errore dichiarato.
3. Seconda strada, su molti più semi (5000 in su): un lettore di formule scritto apposta, senza codice del repository, legge solo il testo mostrato, rifà il conto con 60 cifre e controlla la risposta giusta, le sbagliate e i passaggi.
4. Risposte scritte in altri modi giusti e quasi giusti, provate con la valutazione vera dell'app.

| Modulo | Alla cieca a mano | Concordi | Seconda strada | Risposte giuste sbagliate |
| --- | --- | --- | --- | --- |
| V1.M06 | 54 | 54 | 3000 esercizi (120 semi per livello), 3810 disequazioni e 5848 affermazioni dei passaggi, nessuna falsa | 0 |
| V1.M07 | 84 | 84 | 2520 esercizi (120 semi per livello): sistemi rifatti da capo, ogni frase delle opzioni provata su tutti i valori di k | 0 |
| V1.M08 | 188 | 188 | 3720 esercizi (120 semi per livello), più 800 di A06 livello 4 letti per forma | 0 |
| V1.M09 | 57 | 57 | 3120 esercizi (120 semi per livello): soluzioni, domini e intervalli rifatti dal testo, con basi tra 0 e 1 | 0 |

## Difetti di gravità A

### D03-05 — «12.000» è letto come 12 (A, solo dal PC)

- **Dove**: V1.M07.A06, livello 2 (tutti gli esercizi: le risposte sono euro in migliaia). Seme 2001, risposta 12000 e 11000. Vale per ogni risposta sopra il mille, in tutta l'app.
- **Che cosa si vede**: chi scrive `12.000` e `11.000`, come si scrive in italiano, riceve «sbagliato, non classificato», senza un messaggio.
- **Perché è sbagliato**: l'app usa la virgola per i decimali, quindi il punto non può essere un decimale: `12.000` è dodicimila. Il lettore lo prende per 12 con tre decimali. Lo stesso esercizio accetta `−6/2` per −3 ma non il numero giusto scritto con il punto.
- **Diffusione**: solo con la tastiera del computer; quella dell'app ha la virgola e non il punto.
- **Nella stessa famiglia**: «12000 euro» in una casella è letto come 12000·e·u·r·o e contato come errore. Per le risposte di tipo numero l'app avvisa («Qui serve un numero, senza lettere») e non conta il tentativo; nelle caselle no.
- **Stato**: aperto.

### D03-06 — «x ≠ ±6» è contato sbagliato, con l'accusa di aver dimenticato il denominatore (A)

- **Dove**: V1.M08.A02, livello 1 (domini con x² − 36 al denominatore), e V1.M08.A04, livello 3. Semi 5003 (A02), 5004 e 5010 (A04).
- **Che cosa si vede**: «Trova il dominio naturale di f(x) = (x + 5)/(x² − 36)». Risposta `x ≠ ±6`: sbagliata, «Denominatore nullo non escluso» (`COND.DENOMINATORE`).
- **Perché è sbagliato**: è il modo più comune di scrivere quel dominio, ed è giusto. L'app lo legge «x ≠ 6 oppure x ≠ −6», cioè ℝ, che è proprio la risposta sbagliata prevista: conta un errore e nel diario scrive il contrario di quello che Andrea ha fatto. `STATO.md` cita la lettura di «x ≠ ±3» solo per V1.M04.A09 e A10; qui i casi sono molti di più e l'errore registrato è falso.
- **Diffusione**: 39 esercizi su 120 in A02 livello 1, 17 su 120 in A04 livello 3. Sulla tastiera del telefono «≠» e «±» sono vicini, mentre «e» tra due condizioni non c'è.
- **Stato**: aperto.

## Difetti di gravità B

### D03-01 — «0·x ≤ −5» letto come «x ≤ −5» non viene riconosciuto (B)

- **Dove**: V1.M06.A01, livello 3, quando ci sono i denominatori e la x sparisce. Semi 2001, 2003, 5010, 5016.
- **Che cosa si vede**: seme 2001: il passaggio 3 arriva a `0 · x ≤ −5`. Chi sbaglia come dice l'errore previsto (`ALG.ZERO_PER_X`, «0·x = b letto come x = b») scrive `x ≤ −5`, e l'app risponde «non classificato». L'app riconosce invece `x ≤ −5/4`, un numero che nella soluzione non compare mai. Seme 2003: il passaggio dice `0 · x < −11`, l'app aspetta `x < −11/6`.
- **Perché è sbagliato**: la risposta prevista è calcolata prima di togliere i denominatori, la soluzione dopo. L'errore tipico del livello non entra mai nel diario.
- **Diffusione**: 27 esercizi su 120 del livello 3 (tutti quelli con i denominatori in cui la x sparisce; senza denominatori è giusto).
- **Stato**: aperto.

### D03-02 — L'indizio sulle radici porta alla risposta sbagliata quando c'è «≤» (B)

- **Dove**: V1.M06.A06, secondo indizio, tutti i livelli. Semi 2002 (livello 2), 5015 (livello 2), 5000 (livello 3), 5023 (livello 4).
- **Che cosa si vede**: `√(−2x) ≤ x`. L'indizio dice: «Radice minore di B → un sistema (A ≥ 0, **B > 0**, A < B²)». Seguendolo alla lettera si trova ∅; la soluzione è `{0}`.
- **Perché è sbagliato**: con «≤» serve `B ≥ 0`. Dove radicando e secondo membro si annullano nello stesso punto, l'indizio fa perdere proprio quel punto, ed è la risposta sbagliata che l'esercizio prevede (`DISEQ.ESTREMI`). La soluzione passo passo e la lezione L06 lo scrivono giusto.
- **Diffusione**: 30 esercizi su 480 danno la risposta sbagliata (livello 3: 15 su 120); l'indizio è lo stesso per tutto il generatore.
- **Stato**: aperto.

### D03-03 — «x ≥ −1» al posto di «x ≤ −1» scambiato per una divisione rovesciata (B)

- **Dove**: V1.M06.A01, livelli 1-3, quando coefficiente e termine noto sono opposti. Semi 2002 (livello 2), 5015, 5093, 5107 (livello 1).
- **Che cosa si vede**: seme 2002: `8x ≤ −8`. A chi risponde `x ≥ −1` l'app dice «Divisione per il coefficiente rovesciata: 4x = 6 dà 3/2, non 2/3».
- **Perché è sbagliato**: −8/8 e 8/(−8) fanno lo stesso numero: l'unico errore visibile è il verso, girato senza motivo.
- **Diffusione**: 13 esercizi su 360.
- **Stato**: aperto.

### D03-07 — ℝ ∖ {4} non si può scrivere, e il messaggio dice una cosa falsa (B)

- **Dove**: V1.M08.A02 livello 1 e A04 livello 3 (e ogni risposta «insieme» con un punto tolto).
- **Che cosa si vede**: la lezione V1.M08.L02 insegna «il dominio si scrive come insieme (ℝ ∖ {2}) o come unione di intervalli», e l'app usa quella scrittura in V1.M08.A07. Chi risponde `ℝ ∖ {4}` legge: «“ℝ” si usa solo per scrivere un insieme di soluzioni, e qui la risposta non è un insieme».
- **Perché è sbagliato**: la risposta è proprio un insieme. Il tentativo non viene contato, ma il messaggio fa cercare l'errore nel posto sbagliato e non dice come scriverla.
- **Stato**: aperto.

### D03-08 — «In quale punto va P?» ha più di una risposta giusta (B)

- **Dove**: V1.M08.A08, livello 3. Semi 2001, 5000.
- **Che cosa si vede**: seme 2001: «P(2; 1/2) sta sul grafico di 1/x. In quale punto va sul grafico di y = 1/(2x − 4) + 3?» Risposta dell'app: (3; 7/2).
- **Perché è sbagliato**: il testo non dice quale trasformazione. Si può leggere la formula come f(2(x − 2)) + 3, e P va in (3; 7/2), oppure come ½·f(x − 2) + 3, perché 1/(2(x − 2)) = ½ · 1/(x − 2), e P va in (4; 13/4): tutti e due i punti stanno sul grafico nuovo. Chi raccoglie il 2, come dice il primo passaggio, e poi lo porta fuori dalla frazione viene segnato sbagliato, senza spiegazione. Lo stesso con |2x + 8| = 2|x + 4| e con (3x − 9)² = 9(x − 3)². Con «y = f(2x − 4) + 3» nel testo la risposta sarebbe una sola.
- **Diffusione**: tutto il livello 3; il caso più naturale (1/x, |x|, x²) è il 79%.
- **Stato**: aperto.

### D03-09 — «meno 4 f prende tutti i valori maggiori o uguali a −4» (B)

- **Dove**: V1.M08.A03, passaggio sull'immagine. Semi 2001 (livelli 1 e 2), 2001 e 2003 (livello 3).
- **Che cosa si vede**: «x² prende tutti i valori maggiori o uguali a 0 […]; quindi meno 4 f prende tutti i valori maggiori o uguali a −4».
- **Perché è sbagliato**: si legge «−4f», e −4f ≥ −4 è falso. Voleva dire «togliendo 4, f prende…».
- **Diffusione**: 63 esercizi su 120 al livello 1, 65 al livello 2, 29 al livello 3.
- **Stato**: aperto.

### D03-10 — Funzione pari trattata da dispari: spiegato un altro errore (B)

- **Dove**: V1.M08.A06, livello 4, «Le funzioni f e g sono definite in tutto ℝ; f è pari…». Semi 2001, 6004.
- **Che cosa si vede**: seme 2001: f pari, f(4) = −7. Chi prende f(−4) = +7, cioè tratta f da dispari, sceglie «2» e legge «Conclusione generale tratta da un esempio», con la storia del numero divisibile per 4 e per 6.
- **Perché è sbagliato**: l'errore è aver scambiato pari e dispari; negli altri livelli dello stesso generatore quello scambio ha un altro codice (`CALC.MENO_POTENZA`). `LOG.DA_UN_ESEMPIO` è giusto solo per chi crede che f(0) valga sempre 0.
- **Diffusione**: 170 esercizi su 800 del livello 4 (21%).
- **Stato**: aperto.

### D03-12 — «log₂(x − 4)(x − 7)»: il logaritmo del prodotto scritto senza parentesi (B)

- **Dove**: V1.M09.A06, livello 2, passaggio 2 (semi 2001, 5000); V1.M09.A07, livello 3, passaggio 2 (seme 5001).
- **Che cosa si vede**: «La somma dei logaritmi è il logaritmo del **prodotto**: log₂(x − 4)(x − 7) = 2»; «log₂ x(x − 4) > log₂ 32».
- **Perché è sbagliato**: scritto così è log₂(x − 4) moltiplicato per (x − 7), cioè proprio quello che la regola non dice. Lo legge così anche l'app, se lo scrive chi risponde. La lezione L06 usa le parentesi: log₂(x(x − 2)).
- **Diffusione**: tutto il livello 2 di A06 (400 su 400) e un quarto del livello 3 di A07 (100 su 400).
- **Stato**: aperto.

### D03-13 — Chi dimentica di tornare da t alla x legge la spiegazione di un altro esercizio (B)

- **Dove**: V1.M09.A02 (livello 2: 61%, livello 3: 71%, livello 4: tutti), A06 (livello 3: 68%, livello 4: 22%), A07 (livello 3: 74%, livello 4: 54%). Semi 2002 (A02 livello 2), 5000 (A06 livello 3).
- **Che cosa si vede**: in un'equazione con t = 2ˣ chi risponde con i valori di t legge: «Con la sostituzione **t = x²** (o t = xⁿ) si trovano i valori di t: poi si torna alla x risolvendo **x² = t**», con l'esempio x⁴ − 5x² + 4 = 0.
- **Perché è sbagliato**: qui si torna alla x risolvendo 2ˣ = t (o ln x = t). Chi segue la spiegazione risolve x² = t e trova altri numeri sbagliati. È lo stesso difetto di D02-15: un solo testo per codice, scritto per il primo caso.
- **Nella stessa famiglia**: V1.M09.A03, base e argomento scambiati (log₂ 8 = 1/3): l'app spiega «Da ax = b si dividono i due membri per a». Nel 63% del livello 1 e nell'89% del 3 la soluzione finisce con c = 3 o −c = −3, e non c'è niente da dividere.
- **Stato**: aperto.

### D03-14 — «Il verso si inverte di nuovo», ma prima non si era invertito (B)

- **Dove**: V1.M09.A07, livello 1 (29 su 400) e livello 2 (10 su 400). Semi 2001 e 5043 (livello 1), 5023 (livello 2).
- **Che cosa si vede**: 5^(−x − 3) ≤ 25. Passaggio 2: «la base 5 è maggiore di 1: il verso **resta**». Passaggio 3: «dividendo per −1, negativo, il verso si inverte **di nuovo**».
- **Perché è sbagliato**: è la prima volta che si inverte. L'esercizio serve a contare le inversioni (base tra 0 e 1, numero negativo), e la frase giusta solo per le basi tra 0 e 1 fa credere che anche la base 5 l'abbia già girato. La risposta finale è giusta.
- **Stato**: aperto.

### D03-15 — V1.M09.A03 e A04: basta ricopiare la domanda (B)

- **Dove**: V1.M09.A03 e A04, livelli 1-3. Semi 2001.
- **Che cosa si vede**: «Calcola log₉(1/3)»: la risposta `log_9(1/3)` è **giusta**. «Calcola 2 log₃ 6 + log₃(1/4)»: `2log_3(6)+log_3(1/4)` è **giusta**. Lo stesso per i valori di funzione: V1.M08.A01 e A04, `3*(-4)^2-4*(-4)+4` al posto di 68.
- **Perché è sbagliato**: è il difetto D02-09 della parte 2, qui su altri quattro generatori: il testo chiede di calcolare e l'app non controlla che il conto sia stato fatto.
- **Stato**: aperto.

## Difetti di gravità C

### D03-04 — «x ≤ 0, cioè x ≤ 0» (C)

- **Dove**: V1.M06.A05, passaggio 1, quando la disequazione è già risolta. Semi 2001 (livello 1), 2003 (livello 3). Anche V1.M06.A06, passaggio 3: «x² − 5x + 4 ≤ 0, cioè x² − 5x + 4 ≤ 0» (livello 3, seme 2003).
- **Diffusione**: in A05 il 24% del livello 1, il 28% del 2, il 6% del 3.
- **Stato**: aperto.

### D03-11 — Uguaglianze che non dicono niente nei passaggi di V1.M08 (C)

- «−3/2 = −3/2» tra le moltiplicazioni, quando il coefficiente della x è 1: V1.M08.A01, 18% dei livelli 1 e 2, 9% del 3 (seme 2003, livello 3); lo stesso in A08 livello 3 (19%).
- «Sugli x del dominio |x − (−1)|» quando il testo scrive |x + 1|: V1.M08.A03, 18% del livello 2, 33% del 3 (seme 2001).
- «x(y) = −y − 7»: V1.M08.A05 livello 3, 14% (seme 2001). «(5)² = 25»: V1.M08.A09 livello 1, 72%.
- **Stato**: aperto.

### D03-16 — «∅» spiegato con un errore che non porta a ∅ (C)

- **Dove**: V1.M09.A02, livello 4, equazioni come 3ˣ − 3^(4 − x) = 24. Semi 6070, 5005.
- **Che cosa si vede**: chi sceglie «∅» legge che ha scritto a^(x + y) come aˣ + aʸ. Ma con quell'errore 3^(4 − x) diventa 81 − 3ˣ, si trova 3ˣ = 52,5 e una soluzione c'è (log₃ 52,5). Il programma scrive ∅ quando il numero gli viene troppo complicato.
- **Diffusione**: 25 esercizi su 800 del livello 4.
- **Stato**: aperto.

### D03-17 — Piccole cose di scrittura in V1.M09 (C)

- «**Verso.** la base 2 è maggiore di 1…»: minuscola dopo il punto. A07 livello 3, 25% (seme 5001).
- «lì **log**(x + 3) non esiste» in un'equazione con ln. A06 livello 4, 8% (seme 5003).
- «2 = ln e² = ln e²». A07 livello 2, 3% (semi 2001, 5087).
- **Stato**: aperto.
