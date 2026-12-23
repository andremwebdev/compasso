# Controllo generale, parte 3 — Matematica alla cieca, V1.M06-M10

Stato: finita

**In breve.** 29 difetti: **A 3, B 20, C 6**. Le risposte dell'app sono giuste: nessuna sbagliata in 763 esercizi risolti a mano e in 18.000 ricalcolati dal testo. I difetti sono altrove: risposte giuste scritte in un modo che l'app conta come errore, spiegazioni che parlano di un altro esercizio, errori tipici non riconosciuti, indizi e passaggi che portano fuori strada. I peggiori: D03-06, D03-18, D03-15, D03-21, D03-19.

Semi citati: danno gli esercizi descritti al commit `3e1ff98`. Per rivedere un caso: `npm run esporta -- V1.M06.A01 --livelli 3 --semi 2001`.

## Come è stato controllato

1. Tutti i 42 generatori, tutti i livelli. Esportazione **alla cieca** (`--cieco --quanti 1,2,3,3,3 --dal 2001`), soluzione a mano dal solo testo, risposte scritte in un file **prima** di vedere quelle dell'app, poi confronto con la valutazione vera dell'app. Un secondo giro, sempre alla cieca, sui semi 5000-5119 per le forme di domanda non ancora viste.
2. Lettura di soluzione, indizi e risposte sbagliate degli stessi esercizi, più un esempio per **ogni frase diversa** dei passaggi e degli indizi e almeno un caso per **ogni errore previsto**, in ogni generatore e livello: la sbagliata è stata rifatta commettendo l'errore dichiarato.
3. Seconda strada, su molti più semi (5000 in su): un lettore di formule scritto apposta, senza codice del repository, legge solo il testo mostrato, rifà il conto (60 cifre; 16 dove prova griglie di punti) e controlla che la risposta sia giusta, che nessuna sbagliata lo sia, e le formule dei passaggi. Per prova gli ho dato 680 risposte sbagliate di V1.M10: le ha scoperte tutte.
4. Risposte scritte in altri modi, provate con la valutazione vera dell'app: circa 330 scelte a mano (giuste, quasi giuste, con gli errori tipici), più 17.798 riscritture **giuste** fatte da un programma (frazioni non ridotte, pezzi in altro ordine, intervalli o disuguaglianze, k spostato) e 12.596 **quasi giuste** (un estremo incluso al contrario, un pezzo in meno, un segno, un centesimo in più, il periodo raddoppiato). Nessuna quasi giusta è accettata. Delle riscritture, l'app rifiuta solo quelle in cui il testo chiede una forma precisa. Le risposte giuste rifiutate senza un buon motivo le ho trovate a mano: D03-05, D03-06, D03-07 e D03-18. In V1.M06, M08 e M09 il programma ha dato anche circa 29.000 risposte sbagliate «tipiche» (estremi scambiati, verso girato, un pezzo in meno), per vedere quale errore nomina l'app.

| Modulo | Alla cieca a mano | Concordi | Seconda strada | Risposte dell'app sbagliate |
| --- | --- | --- | --- | --- |
| V1.M06 | 54 | 54 | 3000 esercizi (120 semi per livello), 3810 disequazioni e 5848 affermazioni dei passaggi, nessuna falsa | 0 |
| V1.M07 | 84 | 84 | 2520 esercizi (120 semi per livello): sistemi rifatti da capo, ogni frase delle opzioni provata su tutti i valori di k; 17.831 formule dei passaggi | 0 |
| V1.M08 | 188 | 188 | 3720 esercizi (120 semi per livello), più 800 di A06 livello 4 letti per forma; 2.996 formule dei passaggi | 0 |
| V1.M09 | 57 | 57 | 3120 esercizi (120 semi per livello): soluzioni, domini e intervalli rifatti dal testo, con basi tra 0 e 1; 7.550 formule dei passaggi | 0 |
| V1.M10 | 380 | 380 | 5640 esercizi (120 semi per livello): soluzioni periodiche contate su quattro giri, estremi compresi; più 14.198 formule dei passaggi, 3.679 famiglie ed equazioni elementari, 360 elenchi di bordi e 180 controesempi | 0 |

## Che cosa non è stato controllato

- **I testi di tutti gli esercizi.** A occhio ho letto i campioni e un esempio per ogni frase diversa. Negli altri semi le formule sono ricalcolate, le parole no.
- **Tutte le risposte sbagliate previste.** L'errore dichiarato è stato rifatto a mano su almeno un caso per errore, generatore e livello, non in ogni seme.
- **Tutti gli errori tipici che l'app non prevede.** Cercati uno per uno in V1.M10 e nelle risposte con insiemi e intervalli degli altri moduli; altrove (V1.M07, formule di V1.M08, logaritmi) ho annotato solo quelli incontrati.
- **Lo schermo.** Le risposte sono state date alla funzione che le valuta, non digitate nell'app: tastiera, formule sul telefono e grafici non sono provati.
- **Le lezioni** di V1.M06-M10 (chat 6): lette solo dove serviva un confronto con un esercizio.
- **Posto della giusta, forme rare, somiglianza con il TOL**: sono delle chat 1 e 10. D03-25 e l'ultima parte di D03-26 li ho trovati di passaggio.
- **Semi sopra il 5119**, salvo le conte citate nei difetti.

Sospetti non risolti: nessuno.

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

### D03-18 — «Quanto misura β in gradi?» «30»: sbagliato (A)

- **Dove**: V1.M10.A12 livello 1 (29%, seme 5006), A13 livello 3 (tutti, seme 2001), A05 livelli 1 e 2 con «scrivi il risultato in gradi» (13% e 26%, seme 5000).
- **Che cosa si vede**: «Sai che a = 6 e b = 3. Quanto misura β in gradi?». Chi scrive `30` è **sbagliato**, con «Gradi e radianti confusi: 180° corrispondono a π radianti…».
- **Perché è sbagliato**: l'unità è già nella domanda, e 30 gradi è la risposta giusta. Il testo non chiede il simbolo; quello di V1.M10.A01 invece sì («Scrivi il simbolo del grado»). La spiegazione parla di conversioni e non dice che manca il «°»: chi legge cerca un errore di conto che non c'è. Per la risposta `π/6` l'app ha già un messaggio chiaro («va scritta in gradi, con il simbolo °»), qui no.
- **Diffusione**: 202 esercizi su 202 provati, in tre generatori.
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
- **Nella stessa famiglia**: V1.M06.A03, livello 4, primo indizio: «viene voglia di dividere. Il divisore ha sempre lo stesso segno?». Quando il divisore è una potenza pari (41 esercizi su 120) la risposta è sì, e l'indizio sembra dare il via libera. In (x + 2)⁴ ≥ 4(x + 2)² (seme 5011) chi divide perde x = −2, che è la sbagliata prevista: succede in 7 esercizi. La domanda giusta è se il divisore può valere zero.
- **Stato**: aperto.

### D03-03 — «x ≥ −1» al posto di «x ≤ −1» scambiato per una divisione rovesciata (B)

- **Dove**: V1.M06.A01, livelli 1-3, quando coefficiente e termine noto sono opposti. Semi 2002 (livello 2), 5015, 5093, 5107 (livello 1).
- **Che cosa si vede**: seme 2002: `8x ≤ −8`. A chi risponde `x ≥ −1` l'app dice «Divisione per il coefficiente rovesciata: 4x = 6 dà 3/2, non 2/3».
- **Perché è sbagliato**: −8/8 e 8/(−8) fanno lo stesso numero: l'unico errore visibile è il verso, girato senza motivo.
- **Diffusione**: 13 esercizi su 360.
- **E l'errore vero non viene riconosciuto**: con 6x < −18 (seme 5004, livello 1) chi rovescia la frazione scrive x < −1/3, ma l'app aspetta x > −1/3. Quando coefficiente e termine noto hanno segni diversi non lo riconosce 84 volte su 86; con segni uguali lo riconosce 102 volte su 103.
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
- **Nella stessa famiglia**: «guarda i grafici di y = 3ˣ e y = 3/2ˣ», con la frazione senza parentesi: la base è tutto 3/2. V1.M09.A01, 8% del livello 3 e 3% del 4 (seme 5031).
- **Stato**: aperto.

### D03-13 — Chi dimentica di tornare da t alla x legge la spiegazione di un altro esercizio (B)

- **Dove**: V1.M09.A02 (livello 2: 61%, livello 3: 71%, livello 4: tutti), A06 (livello 3: 68%, livello 4: 22%), A07 (livello 3: 74%, livello 4: 54%). Semi 2002 (A02 livello 2), 5000 (A06 livello 3).
- **Che cosa si vede**: in un'equazione con t = 2ˣ chi risponde con i valori di t legge: «Con la sostituzione **t = x²** (o t = xⁿ) si trovano i valori di t: poi si torna alla x risolvendo **x² = t**», con l'esempio x⁴ − 5x² + 4 = 0.
- **Perché è sbagliato**: qui si torna alla x risolvendo 2ˣ = t (o ln x = t). Chi segue la spiegazione risolve x² = t e trova altri numeri sbagliati. È lo stesso difetto di D02-15: un solo testo per codice, scritto per il primo caso.
- **Anche in V1.M10.A10**, dove t = sin x (livello 1: 60%, livello 4: 66%).
- **Coppie ordinate** (`LOG.COPPIA_ORDINATA`): la spiegazione parla del prodotto cartesiano A × B, con l'esempio A = {1; 2}, B = {5}. La legge chi scambia x e y in un sistema (V1.M07.A01, A05, A06 in tutti i livelli, A03 livello 1, A04 livelli 1-3) o le coordinate di un punto (V1.M08.A08), dove almeno «l'ordine conta» c'entra. Ma la legge anche chi scambia m e q in una retta (V1.M08.A07, 35%, 41% e 43% dei livelli 1-3, seme 5001) e chi usa l'ascissa del vertice al posto dell'ordinata (V1.M08.A09, 58% del livello 2 e 50% del 3, seme 5000), dove non c'entra.
- **Nella stessa famiglia**: V1.M09.A03, base e argomento scambiati (log₂ 8 = 1/3): l'app spiega «Da ax = b si dividono i due membri per a». Nel 63% del livello 1 e nell'89% del 3 la soluzione finisce con c = 3 o −c = −3, e non c'è niente da dividere.
- **Stato**: aperto.

### D03-14 — «Il verso si inverte di nuovo», ma prima non si era invertito (B)

- **Dove**: V1.M09.A07, livello 1 (29 su 400) e livello 2 (10 su 400). Semi 2001 e 5043 (livello 1), 5023 (livello 2).
- **Che cosa si vede**: 5^(−x − 3) ≤ 25. Passaggio 2: «la base 5 è maggiore di 1: il verso **resta**». Passaggio 3: «dividendo per −1, negativo, il verso si inverte **di nuovo**».
- **Perché è sbagliato**: è la prima volta che si inverte. L'esercizio serve a contare le inversioni (base tra 0 e 1, numero negativo), e la frase giusta solo per le basi tra 0 e 1 fa credere che anche la base 5 l'abbia già girato. La risposta finale è giusta.
- **Stato**: aperto.

### D03-15 — Basta ricopiare la domanda, anche in goniometria e nei logaritmi (B)

- **Dove**: V1.M09.A03 e A04; V1.M10.A05, A06, A07 e le domande «Calcola…» di A02 e A03. Livelli 1-3.
- **Che cosa si vede**: «Calcola tan 240° riconducendoti al primo quadrante»: `tan(240°)` è **giusta**. «Calcola arcsin(sin 11π/6)»: `arcsin(sin(11π/6))` è **giusta**. «Calcola log₉(1/3)»: `log_9(1/3)` è **giusta**.
- **Perché è sbagliato**: è il difetto D02-09 della parte 2, ma qui l'esercizio è tutto lì: si completano le abilità senza fare un conto, e la padronanza sale. Valgono anche i conti lasciati a metà: `14cos(45°)` in A12, `17sin(60°)/sin(45°)` in A13, `3*(-4)^2-4*(-4)+4` in V1.M08.A01.
- **Diffusione**: ho ricopiato la domanda in tutti gli esercizi di un campione: accettata 715 volte su 720 in V1.M09 e 876 su 923 in V1.M10. Fanno eccezione solo le risposte in gradi e quelle con i decimali.
- **Nella stessa famiglia**: «Calcola … **in radianti**» (V1.M10.A05) accetta anche i gradi: `90°` per π/2 (seme 2001, livello 1). In V1.M10.A01 invece i gradi sono rifiutati con un messaggio.
- **Stato**: aperto.

### D03-19 — Dimenticare «+ 2kπ» non è riconosciuto (B)

- **Dove**: V1.M10.A09 e A10, livelli 1-3, tutte le domande «Scrivi tutte le soluzioni, con k ∈ ℤ». Semi 5000 (A09), 2001 (A09 livello 2).
- **Che cosa si vede**: 2 sin x − √3 = 0. Chi scrive `x = π/3 ∨ x = 2π/3` legge «sbagliato, non classificato», senza spiegazione.
- **Perché è sbagliato**: è l'errore più comune delle equazioni goniometriche, e il catalogo ha la voce giusta: `TRIG.PERIODICITA`, «scrivere solo x = π/3 perde tutte le altre». I due generatori la usano solo per il periodo sbagliato (kπ al posto di 2kπ, o non diviso). Le disequazioni (A11) il periodo dimenticato lo riconoscono.
- **Diffusione**: 635 esercizi su 635.
- **Stato**: aperto.

### D03-20 — Altri errori tipici non riconosciuti, o chiamati con il nome sbagliato (B)

- **Area senza il ½** (V1.M10.A12 livello 3, A13 livello 1). Seme 5001 di A12: b = 9, β = 60°, area 27√3/2. Chi dimentica il ½ e scrive 27√3 legge «Seno e coseno scambiati»: succede nel 32% del livello, negli altri casi «non classificato». Il livello 4 dello stesso generatore quell'errore lo riconosce, con la voce giusta.
- **sin(α/2) preso come metà di sin α** (A07 livello 3, 33%). Seme 5000: cos α = 1/9. La voce «sin(a + b) = sin a + sin b» scatta con 1/18, che è metà del **coseno**, un numero che nessuno scrive; con metà del seno, 2√5/9, «non classificato».
- **Lunghezze e aree negative** (A13). Le sbagliate previste per «calcola l'area» sono sempre due numeri negativi (68 su 68; seme 5001: −6√3 e −6, area giusta 6); una lunghezza negativa c'è nel 60% del livello 2 e nel 54% dei lati del livello 1. Chi usa il coseno e scrive 6√3 non è riconosciuto.
- **arccos fuori da [0; π]** (A05 livelli 1 e 2). arccos(−√3/2) preso 7π/6 invece di 5π/6: non riconosciuto 96 volte su 100. È previsto solo −5π/6, lo stesso angolo scritto in modo meno naturale.
- **1 preso per a¹** (V1.M09.A02 livello 1, 12%). 5^(x + 3) = 1 risolta con x + 3 = 1 (seme 5000): non classificato.
- **Punto isolato dimenticato** (V1.M06.A03 e A04, livello 3). (x − 6)²(x + 6)(x − 5) ≤ 0 (seme 5004 di A03): chi scrive −6 ≤ x ≤ 5 e perde x = 6, cioè fa l'errore per cui esiste l'esercizio, non è classificato 10 volte su 13. Nelle altre 3, e in 3 su 5 di A04 (x²/(x − 4) ≥ 0, seme 5040), legge «Unione e intersezione scambiate».
- **Segno letto al contrario nella tabella** (V1.M06.A04 livello 1). (x − 3)/(x − 5) < 0 (seme 5000): x < 3 ∨ x > 5 non è classificato, 120 volte su 120. In V1.M06.A03 lo stesso errore è riconosciuto.
- **Perché è sbagliato**: il diario degli errori serve proprio a questi casi; così resta vuoto o registra un altro errore.
- **Stato**: aperto.

### D03-21 — «Seconda soluzione persa»: per il coseno la spiegazione è falsa (B)

- **Dove**: V1.M10.A09 (equazioni con il coseno: 33%, 23%, 27% e 36% dei livelli 1-4) e A10 (29%, 20% e 19% dei livelli 1, 2 e 4). Semi 5005 (A09 livello 1), 2001 (A09 livello 3).
- **Che cosa si vede**: 2 cos x + √2 = 0; chi trova solo 3π/4 legge: «se x₁ è una soluzione, lo è anche **π − x₁**».
- **Perché è sbagliato**: vale per il seno. Con il coseno l'altra soluzione è −x₁, cioè 2π − x₁. Applicando la spiegazione si trova π/4, che non risolve l'equazione. La soluzione passo passo e gli indizi lo dicono giusto.
- **Nella stessa famiglia**: V1.M10.A01 livello 3 (70%): chi non toglie il giro (−2π/3 al posto di 4π/3) legge «un'equazione goniometrica ha infinite soluzioni: si aggiunge 2kπ», ma lì non c'è nessuna equazione. Causa comune: un solo testo per codice (D02-15, D03-13).
- **Stato**: aperto.

### D03-22 — L'indizio fa buttare via le soluzioni di tan² x = 3 (B)

- **Dove**: V1.M10.A10, livello 1, equazioni con la tangente. Semi 5013 (tan² x = 3), 5010 (tan² 2x = 1).
- **Che cosa si vede**: indizio 2: «Risolvi in t, **scarta i valori fuori da [−1; 1]**, poi torna a x».
- **Perché è sbagliato**: vale per seno e coseno. Con tan² x = 3 si trova t = ±√3, circa ±1,73: seguendo l'indizio si scartano tutti e due e si risponde ∅. Le soluzioni sono ±π/3 + kπ.
- **Diffusione**: l'indizio c'è in tutte le equazioni con la tangente (17 su 120 del livello 1); porta a ∅ nelle 5 in cui il secondo membro è 3.
- **Stato**: aperto.

### D03-23 — I passaggi scrivono sin x dove l'equazione ha sin 3x (B)

- **Dove**: V1.M10.A10, passaggio 1 (e indizio 2): livello 1 (12%), livello 2 (48%, cioè tutte quelle con 2x o 3x). Semi 5010 (livello 1), 5001 e 5003 (livello 2).
- **Che cosa si vede**: tan² 2x = 1: «Da tan² x = 1: tan x = 1 oppure tan x = −1». 3 sin 3x − √3 cos 3x = 0: «Dividi per cos x: si può, perché dove cos x = 0 il seno vale ±1».
- **Perché è sbagliato**: da tan x = 1 segue x = π/4 + kπ, che qui non è una soluzione. Il passaggio 2 torna di colpo a tan 2x = 1. L'argomento multiplo è la difficoltà dell'esercizio (lì si dividono angolo e periodo), e proprio lì il testo è scritto per un altro caso.
- **Stato**: aperto.

### D03-24 — Equazioni e disequazioni: i passaggi si fermano prima del punto difficile (B)

- **Dove**: V1.M10.A10 e A11, livelli 1-3 (tutti). Semi 2001, 5000 (A10 livello 3), 5000 (A11 livello 1).
- **Che cosa si vede**:
  - A10: «Le equazioni elementari: sin(x − π/3) = −√2/2. Risolvi ciascuna e metti insieme le famiglie: x = π/12 + 2kπ ∨ x = −5π/12 + 2kπ». Mancano x − π/3 = −π/4 e x − π/3 = 5π/4, cioè i due conti in cui nascono gli errori previsti. Al livello 3 manca anche come si trova l'angolo aggiunto: «il primo membro è 2 sin(x − π/3)», e basta.
  - A11: 2 sin x + √3 < 0. «I bordi sono 4π/3; 5π/3. […] basta un punto di prova per arco. […] −2π/3 + 2kπ < x < −π/3 + 2kπ». Non dice come si trovano i bordi, non prova nessun punto, non dice quali archi vanno bene; e nel risultato compaiono due numeri che non sono tra i bordi.
- **Perché è sbagliato**: chi ha sbagliato non ritrova il suo errore. In A11 gli estremi non sono tra i bordi elencati nel 62% degli esercizi, e in uno su quattro di questi lo spostamento non serviva (qui bastava 4π/3 + 2kπ < x < 5π/3 + 2kπ). A09, sullo stesso argomento, scrive tutti i passaggi; la lezione L11 anche.
- **Più leggero**: V1.M10.A06 livelli 2 e 3, «Il conto. Sostituisci i valori: 2 cos(5π/3) − 2 sin(−19π/6) = 0», senza i valori sostituiti.
- **Stato**: aperto.

### D03-25 — «La somma delle soluzioni è»: le opzioni senza π non sono mai giuste (B)

- **Dove**: V1.M10.A10 livello 4 e A09 livello 4, domande sulla somma. Semi 5003 (A10), 5003 (A09).
- **Che cosa si vede**: «La somma delle soluzioni di cos² x − 3 cos x = 0 in [0; 2π) è: 2π, 4π, π, 3, 2».
- **Perché è sbagliato**: una somma di angoli notevoli ha sempre π (o è 0): 3 e 2 si scartano guardando le opzioni, senza risolvere. È la stessa cosa di D01-06, che non cita questi due generatori.
- **Diffusione**: in A10 almeno un'opzione così nell'85% delle somme, due nel 29%; in A09 una nel 49%.
- **Nella stessa famiglia** (1000 semi, da 6000): in V1.M09.A02 livello 4 l'82% degli esercizi ha un'opzione con un logaritmo, come {log₂ ((3 + √97)/2)}, che non è mai giusta; in V1.M09.A06 livello 4 il 28% ne ha una con la radice, mai giusta.
- **Stato**: aperto.

### D03-27 — «Porta l'altro termine a destra con il segno cambiato», ma il segno non cambia (B)

- **Dove**: V1.M07.A05, livelli 1-3, passaggio 2, quando l'incognita da isolare ha il meno davanti. Semi 5000 (livelli 1 e 2), 5002 (livello 3).
- **Che cosa si vede**: 5x − y = 6: «Isola y […], portando l'altro termine a destra **con il segno cambiato**: y = −6 + 5x».
- **Perché è sbagliato**: 5x era +5x ed è rimasto +5x; a cambiare è il 6. Manca il passaggio di mezzo: −y = 6 − 5x, poi si cambia segno a tutto. Chi segue la frase alla lettera scrive y = 6 − 5x e trova (−6; 36) e (1; 1), sbagliate. Nello stesso caso V1.M07.A04 lo scrive bene: «−y = 11 + 2x, cioè y = −2x − 11».
- **Diffusione**: 49% del livello 1, 46% del 2, 18% del 3.
- **Stato**: aperto.

### D03-28 — «Il grafico della radice non va mai sotto l'asse x», ma l'equazione ha −√x (B)

- **Dove**: V1.M08.A09, livello 4, primo indizio. Semi 5001 (−√x = x − 30), 5004 (−2√x = x − 15).
- **Che cosa si vede**: «Il grafico della radice esiste solo per x ≥ 0 e non va mai sotto l'asse x. Dove lo taglia la retta?»
- **Perché è sbagliato**: il grafico da disegnare è y = −√x (lo dice il passaggio 1), che non va mai **sopra** l'asse x. Chi segue l'indizio disegna √x e trova x = 36, che è una delle opzioni sbagliate; la soluzione è x = 25.
- **Diffusione**: 56 esercizi su 920 del livello 4 (6%), un terzo di quelli con la radice.
- **Stato**: aperto.

## Difetti di gravità C

### D03-04 — «x ≤ 0, cioè x ≤ 0» e altre piccole cose in V1.M06 (C)

- **Dove**: V1.M06.A05, passaggio 1, quando la disequazione è già risolta. Semi 2001 (livello 1), 2003 (livello 3). Anche V1.M06.A06, passaggio 3: «x² − 5x + 4 ≤ 0, cioè x² − 5x + 4 ≤ 0» (livello 3, seme 2003).
- **Diffusione**: in A05 il 24% del livello 1, il 28% del 2, il 6% del 3.
- **Anche**: «x > 0 per x > 0» nello studio dei fattori, V1.M06.A03, passaggio 2: 24% del livello 1, 7% del 2, 21% del 3, 16% del 4 (seme 5000).
- **Anche**: in V1.M06.A07 livello 3 (39%) l'indizio parla di «numero a destra» e di «a > 0», ma a destra c'è un'espressione con la x: |x − 6| ≤ −2x − 5 (seme 5000).
- **Stato**: aperto.

### D03-11 — Piccole cose di scrittura in V1.M08 (C)

- «−3/2 = −3/2» tra le moltiplicazioni, quando il coefficiente della x è 1: V1.M08.A01, 18% dei livelli 1 e 2, 9% del 3 (seme 2003, livello 3); lo stesso in A08 livello 3 (19%).
- «Sugli x del dominio |x − (−1)|» quando il testo scrive |x + 1|: V1.M08.A03, 18% del livello 2, 33% del 3 (seme 2001).
- «x(y) = −y − 7»: V1.M08.A05 livello 3, 14% (seme 2001). «(5)² = 25»: V1.M08.A09 livello 1, 72%.
- «−−3 = 3» e «(x₂ + x₁ − −2)», due segni di fila senza parentesi: A01, passaggio 3, 8% del livello 1 e 11% del 2 (seme 5001); A06, 13% del livello 2 e 8% del 3 (seme 5001).
- «1x = 6y + 4. Dividi per 1»: A05, 12% del livello 2 e 6% del 3 (seme 5009). «Moltiplicando per 1 […] 1x₁ < 1x₂»: A06 livello 1, 8% (seme 5006). «f(x) = −1|x| − 3x²» nel testo della domanda: A06 livello 3, 3% (seme 5002).
- «Per quali valori di k l'equazione … **ha nessuna** soluzione?»: A09 livello 3, 15% (seme 5002).
- «f(x) = −x³ − x: il dominio non è simmetrico», senza ricordare che quell'opzione aveva un dominio suo, [−1; 3]: A06 livello 4, 19% (seme 5009).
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
- «log» del testo diventa «log₁₀» nei passaggi. A06 livello 2, 42% (seme 5002).
- «3² = (3¹)² = 3²»: A01 livello 2, 29% (seme 5000). «x² − 1x − 30 > 0»: A07 livello 3, 10% (seme 5002).
- Uno spazio prima della virgola o della parentesi, «il loro prodotto 4 , come chiedono…»: A02, 61% del livello 2 e 71% del 3 (seme 5000).
- **Stato**: aperto.

### D03-26 — Piccole cose in V1.M10 (C)

- A10, livelli 1 (7%) e 2 (32%): «x = 2kπ ∨ x = π + 2kπ» al posto di «x = kπ» (semi 2001 e 5003). Chi scrive kπ è accettato, ma nella soluzione vede una riga in più e deve capire da solo che è la stessa cosa.
- A08 livello 4 (4%): «Il **primo** membro è 1 − sin 2α» quando l'equazione è scritta al contrario, 1 = (sin 2x − cos 2x)² (seme 5018).
- A07 livello 3 (23%): «Sai che cos α = −5/7 e che 0 < α < 2π **e α è** nel II quadrante» (seme 2002). A07 livello 1 (54%): «Il seno di una somma non è la somma dei seni» come indizio per un coseno (seme 5002).
- A06 livello 4 (7%): «con quale simmetria si passa da un punto all'altro?» quando β = α + π/2, che è una rotazione, non una simmetria (seme 2003).
- A12 livello 4: il triangolo isoscele ha sempre gli angoli alla base di 30° (24 su 24), quindi la base è sempre il lato per √3.
- A01 livello 4 (29%), «Quale angolo è il maggiore?»: chi sceglie 90° quando tra le opzioni c'è 100° legge «Gradi e radianti confusi» (seme 5004).
- Messaggi: per `(−π/2+2kπ≤x≤π/2+2kπ) ∨ (…)` l'app dice «C'è una parentesi chiusa in più», e non è vero; per `x = π/3 + 2hπ` dice «Gli estremi devono essere numeri», senza dire che la lettera deve essere k. Il tentativo non viene contato.
- **Stato**: aperto.

### D03-29 — Piccole cose di scrittura in V1.M07 (C)

- «Il secondo **il 1%**» e «si paga **il 80%** del prezzo»: servono «l'1%» e «l'80%». A06, 28% del livello 2 (seme 5000) e 26% del 3 (seme 5010).
- «Elimini la y **e sottraendo** la seconda equazione dalla prima»: A03 livelli 2 e 3, 16% (semi 5001 e 5000), quando non c'è niente da moltiplicare.
- «Il primo membro della seconda è **1 volte** quello della prima»: A02 livelli 1-3, 19% (seme 5002).
- «2x + **1**(79 − x) = 119, cioè 2x + 79 − **1x** = 119»: A06, 42% del livello 1 (seme 5001) e 28% del 2.
- Prezzi poco credibili: «20 euro per una bicicletta e 140 euro per un casco» (A06 livello 3, seme 5002); la bicicletta costa meno del casco 17 volte su 32, il tablet meno della custodia 18 su 45.
- **Stato**: aperto.
