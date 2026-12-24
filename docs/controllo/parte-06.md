# Controllo generale, parte 6 — Lezioni di V1.M06-M10

Stato: in corso, fatto fino a V1.M06 (seguono M07, M08, M09, M10)

Righe citate: quelle dei file al commit `2679324`. Gli esercizi citati si rivedono con `npm run esporta -- V1.M06.A03 --livelli 3 --semi 19`.

## Difetti di gravità A

### D06-01 — Il riquadro sullo zero doppio dice che il prodotto è negativo dove è positivo (A)

- **Dove**: V1.M06.L03, riquadro «Zero doppio» (riga 137), sull'esempio (x − 3)²(x + 1) > 0.
- **Che cosa si vede**: «Se nella riga di (x − 3)² si scrive "− 0 +" […] il prodotto risulta negativo per x > 3 e la soluzione diventa −1 < x < 3: si perde, per esempio, x = 4».
- **Perché è sbagliato**: con la riga «− 0 +», per x > 3 si ha (+)(+) = **positivo**, e tra −1 e 3 si ha (−)(+) = negativo. La soluzione sbagliata che esce è x < −1 oppure x > 3: non si perde x = 4, si perde x = 0 (dove 9 · 1 = 9 > 0) e si aggiunge x = −2 (dove 25 · (−1) < 0). Il catalogo degli errori, sullo stesso identico esempio, lo dice giusto.
- **Diffusione**: un caso. Ma è il riquadro che spiega l'errore tipico del livello 3 di `A03`: chi rifà il conto della lezione non lo ritrova, e chi sbaglia un esercizio legge due spiegazioni opposte.
- **Nella stessa famiglia**: V1.M06.L02, riga 172: «chi risolve x² − 6x + 9 > 0 come se ci fossero due zeri distinti finisce per scartare dei numeri che vanno bene». Con due zeri uguali a 3 viene x < 3 oppure x > 3, che è la risposta giusta: l'errore descritto non succede.
- **Stato**: aperto.

### D06-02 — «Un fattore che non si annulla mai ha una riga di soli +, e si può togliere»: falso (A)

- **Dove**: V1.M06.L03, «Fattori che non cambiano segno» (riga 119).
- **Che cosa si vede**: «Un fattore che non si annulla mai, come x² + 1 (Δ < 0), ha una riga di soli "+": non cambia il segno del prodotto e si può togliere».
- **Perché è sbagliato**: manca l'ipotesi. Con Δ < 0 il segno è quello di a (lo dimostra la lezione prima, V1.M06.T02): −x² − 1 non si annulla mai e ha una riga di soli «−». Togliendolo si ottiene la risposta rovesciata.
- **Diffusione**: è proprio il caso che si incontra subito dopo: 86 esercizi su 1000 del livello 3 di V1.M06.A03 hanno un fattore così. Seme 31: (−x² − 3)(x − 6)(x − 2) ≥ 0. Togliendo il primo fattore, come dice la lezione, viene x ≤ 2 oppure x ≥ 6; la soluzione è 2 ≤ x ≤ 6.
- **Stato**: aperto.

## Difetti di gravità B

### D06-03 — La prima domanda sulle disequazioni irrazionali arriva prima della spiegazione (B)

- **Dove**: V1.M06.L06, «Prima il caso con un numero» (riga 29) e la domanda del generatore `A06` livello 1 subito sotto (riga 33). Semi 55 e 4.
- **Che cosa si vede**: il testo spiega √A < k e √A > k «con k < 0». La domanda chiede anche:
  - √A > k con k positivo, come √(x + 1) − 1 > 2 (seme 55): 10% delle domande (102 su 1000). Il testo non dice niente;
  - √A ≤ 0, come √(x − 5) ≤ 0 (seme 4): 5%. La frase più vicina è «√A < k non ha soluzioni se k ≤ 0»: seguendola si risponde ∅, e invece la soluzione è {5}.
- **Perché è sbagliato**: chi legge non ha ancora gli strumenti. In più la soluzione mostrata, in **tutte** le domande, parla di «B(x)» e di «due sistemi, il primo con B < 0 e il secondo con B ≥ 0»: sono gli schemi del teorema, che la lezione dà due righe dopo.
- **Stato**: aperto.

### D06-04 — «Con ≤ e ≥ cambia solo un simbolo per sistema»: ne cambiano due, ed è quello che conta (B)

- **Dove**: V1.M06.L06, riga 94.
- **Che cosa si vede**: «Con ≤ e ≥ le dimostrazioni sono le stesse, e cambia solo un simbolo per sistema: √A ≤ B equivale a A ≥ 0, B ≥ 0, A ≤ B²».
- **Perché è sbagliato**: rispetto a {A ≥ 0, **B > 0**, A **<** B²} i simboli cambiati sono due. Chi ricorda la frase cambia solo l'ultimo, tiene B > 0 e perde i punti in cui A e B valgono zero insieme: √(6x + 12) ≤ x + 2 ha soluzione x = −2 oppure x ≥ 4, e −2 sparisce. La formula scritta accanto è giusta, ma nessuno dei due esempi svolti ha ≤ o ≥, mentre li ha il 48% del livello 2 di `A06`. È lo stesso errore dell'indizio segnalato in D03-02.
- **Stato**: aperto.

### D06-05 — Il punto isolato e la divisione per un quadrato non sono spiegati (B)

- **Dove**: V1.M06.L03 (e L04); esercizi di V1.M06.A03 livelli 3 e 4, `A04` livelli 3 e 4.
- **Che cosa manca**:
  - una soluzione con un **punto isolato**, come {−1} ∪ [3; 6] per (x − 3)(x − 6)(x + 1)² ≤ 0. La lezione dice che un quadrato «annulla il prodotto nel suo zero», ma in tutti gli esempi quello zero o si toglie o sta già dentro un intervallo. Non si vede mai che, con ≤ o ≥, resta da solo. In `A03` succede 71 volte su 1000 al livello 3 e **179 al livello 4**; in `A04` 47 e 40;
  - perché **non si divide per un quadrato**. Il riquadro (riga 107) dice «non dividere per x: il suo segno dipende da x». Con x² il segno non è un problema, quindi sembra permesso: 2x⁴ > x⁵ (livello 4, seme 9) diviso per x⁴ dà x < 2 e si tiene x = 0, che non va bene. È il caso del 37% del livello 4.
- **Perché è un problema**: sono gli errori per cui esistono quegli esercizi (e il punto isolato dimenticato non viene nemmeno riconosciuto: D03-20).
- **Stato**: aperto.

### D06-06 — Funzione, grafico e retta y = k usati prima di essere spiegati (B)

- **Dove**: V1.M06.L04, «La stessa cosa, vista sul grafico» (righe 170-177), con la visualizzazione.
- **Che cosa si vede**: «Il grafico di una funzione f è l'insieme dei punti (x; f(x)) del piano. […] chiede allora per quali x il grafico sta sopra la retta orizzontale y = k».
- **Perché è un problema**: il piano cartesiano, il grafico e una retta come y = k si spiegano in V1.M07.L04; che cosa è una funzione e che cosa vuol dire f(x), in V1.M08.L01. Nei moduli M01-M05 non ci sono (c'è solo una frase di passaggio in V1.M01.L02: «le coordinate di un punto del piano sono una coppia ordinata»). Chi studia in ordine incontra qui quattro idee nuove tutte insieme, senza un rimando e senza un «lo vedrai più avanti».
- **Diffusione**: una sezione, ma contiene l'unica visualizzazione del modulo.
- **Stato**: aperto.

## Difetti di gravità C

### D06-07 — Piccole cose in V1.M06 (C)

- L07, «Quando il numero non è positivo» (riga 135): nell'elenco manca |A| ≥ a con a ≤ 0, che vale per ogni x. C'è solo «>». Esce nel 5% del livello 2 e nel 4% del 3 di `A07` (|3x − 2| ≥ −1, |2x − 1| ≥ 0).
- L06: tutti gli esempi hanno sotto la radice un'espressione di primo grado. Nel 75% del livello 3 e nell'83% del 4 di `A06` c'è un trinomio, e la condizione A ≥ 0 dà due pezzi. Il metodo non cambia, ma la lezione non lo dice.
- **Stato**: aperto.
