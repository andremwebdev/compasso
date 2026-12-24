# Controllo generale, parte 6 — Lezioni di V1.M06-M10

Stato: in corso, fatto fino a V1.M09 (segue M10)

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

### D06-10 — «Radice al denominatore: radicando > 0» è falso se la radice non è da sola (A)

- **Dove**: V1.M08.L02, riepilogo (riga 150); la stessa regola nel riquadro `COND.DENOMINATORE` (riga 103: «con una radice al denominatore la condizione è > 0, non ≥ 0») e nella flashcard F03. Esercizi: V1.M08.A02 livello 4, semi 3, 8, 11.
- **Che cosa si vede**: «Radice al denominatore: radicando > 0», senza altre condizioni.
- **Perché è sbagliato**: vale solo se il denominatore è la radice da sola e di indice pari, 1/√A (la flashcard F04 lo dice bene). In (x − 2)/(√(x + 8) + 1) con x = −8 il denominatore vale 1: il dominio è x ≥ −8, estremo compreso. In 1/(√(x + 4) − 1) la condizione giusta è un'altra ancora: x ≥ −4 e x ≠ −3. In 1/∛(x − 1) basta x ≠ 1.
- **Diffusione**: 26% del livello 4 di `A02` (260 esercizi su 1000) ha al denominatore una radice più o meno un numero. La regola del riepilogo porta sempre a una risposta sbagliata, e nel primo tipo è proprio una delle opzioni: (−8; +∞). Il caso con √A ± k al denominatore non è spiegato in nessuna lezione.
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

### D06-08 — Metà del livello 4 dei sistemi di secondo grado chiede cose che la lezione non spiega (B)

- **Dove**: V1.M07.L05 e V1.M07.A05 livello 4. Semi 9003, 9001, 9008.
- **Che cosa manca** (su 1000 esercizi):
  - x² + y² = 50 con **xy = 25** (182): da (x + y)² = 100 vengono **due** somme, 10 e −10, e fino a quattro coppie. La lezione mostra solo il caso con la somma data, dove la somma è una sola;
  - x² − y² = 13 con **x − y = −13** (319): la soluzione scompone in (x − y)(x + y) e «abbassa il grado». Con il metodo della lezione gli x² si cancellano e resta un'equazione di primo grado: la lezione vi accenna con mezza frase («quando l'equazione del passo 3 è davvero di secondo grado») e non mostra nessun caso;
  - **infinite soluzioni** (78 di questi): il riepilogo dice «quante soluzioni ci sono: due, una o nessuna».
- **Perché è un problema**: sono strade nuove, non varianti. Chi ha capito la lezione le incontra per la prima volta nella soluzione dell'esercizio.
- **Stato**: aperto.

### D06-11 — Δ/4 compare senza essere mai stato spiegato (B)

- **Dove**: V1.M08.L09, righe 122 e 139 («x² − 2x − k = 0 ha Δ/4 = 1 + k»); soluzioni di V1.M07.A05 livello 4 (290 su 1000, per esempio il seme 9000).
- **Perché è un problema**: in V1.M05, dove nasce il discriminante, Δ/4 non c'è. La prima spiegazione è in V1.M15.L06, sette moduli dopo. Qui chi legge calcola Δ = 4 + 4k e trova un numero diverso da quello scritto.
- **Stato**: aperto.

### D06-12 — «Dominio» e «codominio» non sono spiegati nella lezione che li introduce (B)

- **Dove**: V1.M08.L01, righe 17-30.
- **Che cosa si vede**: subito dopo la definizione di funzione: «ogni elemento del dominio ha un corrispondente» e «non si chiede niente agli elementi del codominio». Nessuna delle due parole è stata detta prima, e non sono nemmeno toccabili.
- **Perché è un problema**: le due definizioni nel file ci sono, ma in blocchi `glossario`, che l'app non mostra nella lezione (verificato aprendo la lezione come la vede Andrea). Sono le due parole più usate di tutto il modulo, e la decisione 127 di `STATO.md` chiede di spiegarle anche a parole.
- **Nella stessa famiglia**: vedi D06-30 per «ipotenusa», «cateto» e «raggio».
- **Stato**: aperto.

### D06-13 — «Da sotto passa a sopra, quindi si incontrano»: manca il motivo, e poco sopra c'è un caso in cui è falso (B)

- **Dove**: V1.M08.L09, esempio «Una soluzione che non si sa calcolare», «Almeno una» (riga 87).
- **Che cosa si vede**: «Con x = 1 […] minore. Con x = 2 […] maggiore. La curva che sale passa da sotto a sopra la retta: si incontrano tra 1 e 2».
- **Perché è sbagliato**: vale perché nessuno dei due grafici ha **interruzioni** tra 1 e 2, e questo non è detto. Sedici righe prima la stessa lezione mostra 1/x e x, che in x = 0 passano da sotto a sopra **senza** incontrarsi. Chi prende il ragionamento come regola conta un'intersezione in più: −1/x sta sopra 0 in x = −1 e sotto in x = 1, e −1/x = 0 non ha soluzioni.
- **Diffusione**: un esempio e il 18% degli esercizi del livello 4 di `A09` (la stessa frase, «In mezzo si incontrano»). Basterebbe dire che le due curve si disegnano senza staccare la penna, e che lo si dimostrerà in Analisi.
- **Stato**: aperto.

### D06-14 — Livello 4 di V1.M08: tre tipi di domanda che le lezioni non preparano (B)

- **L'ordine tra potenze, radici e reciproco** (`A07`, 29% del livello 4; semi 9014, 9005): «Sia −1 < x < 0: quale catena è vera?». V1.M08.L07 confronta solo le potenze, e solo per x > 0. Che tra 0 e 1 la radice sia **più grande** di x e il reciproco ancora di più, e che con i numeri negativi l'ordine si rovesci (il 10% del livello), non è scritto in nessuna lezione.
- **La «V» e una retta parallela a un ramo** (`A09`, 19%; seme 9005): |x − 5| = x + k ha una soluzione per k > −5, infinite per k = −5, nessuna per k < −5. V1.M08.L09 fa muovere solo rette orizzontali e non parla mai del caso parallelo, con le sue infinite soluzioni.
- **x⁴ (o x⁶) e una retta** (`A09`, 8%; seme 9000: x⁴ + 2x − 17 = 0, «due»): lo strumento della lezione per dire «al più una» è «una sale e l'altra scende». Qui a sinistra di 0 scendono tutte e due e non si può usare.
- **Stato**: aperto.

### D06-16 — «ln² x» non è mai spiegato, e lo usa un terzo del livello 3 (B)

- **Dove**: V1.M09.A06 e A07. Semi 2 (A06 livello 3), 4 (A07 livello 3).
- **Che cosa si vede**: «Risolvi l'equazione ln² x − ln x − 6 = 0».
- **Perché è un problema**: le lezioni V1.M09.L06 e L07 scrivono sempre (ln x)². In nessuna lezione del libro è scritto che ln² x vuol dire la stessa cosa. Ed è proprio il punto in cui si sbaglia: V1.M09.L04 insiste sulla differenza tra ln(x²) = 2 ln|x| e (ln x)², e chi legge ln² x per la prima volta può prenderlo per tutti e due. (La scrittura gemella sin² x è spiegata, in V1.M10.)
- **Diffusione**: A06: 27% del livello 3, 8% del 4. A07: 38% del livello 3, 8% del 4. Con le altre basi l'esercizio scrive (log₂ x)², come la lezione.
- **Stato**: aperto.

### D06-17 — Livello 4 di V1.M09: due tipi di domanda che le lezioni non preparano (B)

- **L'esponente con la x cambiata di segno** (`A02`, 34% del livello 4; seme 1): 2ˣ − 2⁵⁻ˣ = −4. Bisogna scrivere 2⁵⁻ˣ = 32/2ˣ, arrivare a t − 32/t = −4 e moltiplicare tutto per t, che si può perché è positivo. V1.M09.L02 mostra solo aˣ⁺ᵏ = aˣ · aᵏ; un'equazione con t al denominatore non c'è.
- **Disequazioni con un valore di t negativo** (`A07`, 25% del livello 4; seme 4): 9ˣ + 2 · 3ˣ⁺¹ − 27 ≤ 0 dà −9 ≤ t ≤ 3, e siccome t > 0 resta solo t ≤ 3. L'unico esempio di V1.M09.L07 ha 1 < t < 2, «tutti questi t sono positivi»: il caso in cui un estremo sparisce non si vede mai.
- **Più leggero**: tutto il livello 4 di `A04` ha un logaritmo **all'esponente** (3^(1 − 2 log₃ x) = 3/x²). Le due regole che servono ci sono (a^(log_a b) = b in L03, il coefficiente che diventa esponente in L04), ma nessun esempio le usa insieme.
- **Stato**: aperto.

## Difetti di gravità C

### D06-07 — Piccole cose in V1.M06 (C)

- L07, «Quando il numero non è positivo» (riga 135): nell'elenco manca |A| ≥ a con a ≤ 0, che vale per ogni x. C'è solo «>». Esce nel 5% del livello 2 e nel 4% del 3 di `A07` (|3x − 2| ≥ −1, |2x − 1| ≥ 0).
- L06: tutti gli esempi hanno sotto la radice un'espressione di primo grado. Nel 75% del livello 3 e nell'83% del 4 di `A06` c'è un trinomio, e la condizione A ≥ 0 dà due pezzi. Il metodo non cambia, ma la lezione non lo dice.
- **Stato**: aperto.

### D06-09 — Piccole cose in V1.M07 (C)

- L02, riga 133: del parametro che annulla un'equazione intera è mostrato solo il caso 0 = 2 (impossibile). In `A02` livello 4 capita spesso 0 = 0 (212 esercizi su 1000): quell'equazione non chiede niente e il sistema è indeterminato. La lezione non lo dice.
- L01, passo 5 del metodo: la lezione fa la verifica nelle equazioni **di partenza**, le soluzioni di `A01` la fanno «in forma normale». Al livello 3, dove la forma normale è da costruire, la seconda verifica non scoprirebbe un errore del passo 1.
- **Stato**: aperto.

### D06-15 — Piccole cose in V1.M08 (C)

- L02, riga 25: «Una formula smette di dare un numero reale solo in pochi punti». «Punti» vuol dire «parti della formula», ma subito prima si parlava di x: letto così è falso (√x non esiste per tutti gli x negativi).
- L03, righe 123-125: «decrescente» (definito in L06) e «vertice» («g(x) = (x − 1)² + 2 ha il vertice in (1; 2)») usati senza spiegazione. Del vertice di una parabola si parla davvero solo in V1.M12.L06, ma lo usano già L07, L08, L09 e gli esercizi di `A03`, `A06`, `A08`, `A09`: basterebbe dire una volta «il punto più basso (o più alto) della curva».
- L05, passo 2 del metodo e flashcard F07: «i y con una e una sola soluzione sono il dominio dell'inversa». Non è detto che, se qualche y ne ha **due**, l'inversa non esiste: applicata a x² la regola darebbe un'inversa con dominio {0}. Nell'esempio (2x + 1)/(x − 3) non si controlla che la x trovata sia diversa da 3 (lo è sempre).
- L07, riga 110: «i valori diventano grandissimi (in valore, positivi a destra e negativi a sinistra)»: manca «assoluto». Riga dopo: «il disegno tratteggia quello verticale, x = 0»: il tratteggio c'è ma sta sopra l'asse y, e non si vede.
- L09, riepilogo (riga 153): «i punti dove una funzione non esiste mai». Senza la virgola («non esiste, mai») dice un'altra cosa.
- **Stato**: aperto.

### D06-18 — Piccole cose in V1.M09 (C)

- Tre esempi con il «Quarto» caso attaccato in coda al terzo, senza andare a capo: L01 (riga 103), L03 (riga 79), L04 (riga 82). Nel file manca la riga vuota.
- L07, riga 72: il simbolo ≷ («riduci a log_a A ≷ log_a B») compare solo qui e non è spiegato.
- Due flashcard che si contraddicono. V1.M06.F03, «Quando si inverte il verso di una disequazione?»: «**Solo** quando si moltiplicano o si dividono i due membri per un numero negativo». V1.M09.F10: «Quando la base è tra 0 e 1». Nel ripasso capitano insieme, e la prima diventa falsa. Basta togliere «solo» o dire «tra le operazioni sui due membri».
- **Stato**: aperto.
