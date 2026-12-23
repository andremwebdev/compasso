# Controllo generale, parte 3 — Matematica alla cieca, V1.M06-M10

Stato: in corso, fatto fino a V1.M07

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

## Difetti di gravità A

### D03-05 — «12.000» è letto come 12 (A, solo dal PC)

- **Dove**: V1.M07.A06, livello 2 (tutti gli esercizi: le risposte sono euro in migliaia). Seme 2001, risposta 12000 e 11000. Vale per ogni risposta sopra il mille, in tutta l'app.
- **Che cosa si vede**: chi scrive `12.000` e `11.000`, come si scrive in italiano, riceve «sbagliato, non classificato», senza un messaggio.
- **Perché è sbagliato**: l'app usa la virgola per i decimali, quindi il punto non può essere un decimale: `12.000` è dodicimila. Il lettore lo prende per 12 con tre decimali. Lo stesso esercizio accetta `−6/2` per −3 ma non il numero giusto scritto con il punto.
- **Diffusione**: solo con la tastiera del computer; quella dell'app ha la virgola e non il punto.
- **Nella stessa famiglia**: «12000 euro» in una casella è letto come 12000·e·u·r·o e contato come errore. Per le risposte di tipo numero l'app avvisa («Qui serve un numero, senza lettere») e non conta il tentativo; nelle caselle no.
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

## Difetti di gravità C

### D03-04 — «x ≤ 0, cioè x ≤ 0» (C)

- **Dove**: V1.M06.A05, passaggio 1, quando la disequazione è già risolta. Semi 2001 (livello 1), 2003 (livello 3). Anche V1.M06.A06, passaggio 3: «x² − 5x + 4 ≤ 0, cioè x² − 5x + 4 ≤ 0» (livello 3, seme 2003).
- **Diffusione**: in A05 il 24% del livello 1, il 28% del 2, il 6% del 3.
- **Stato**: aperto.
