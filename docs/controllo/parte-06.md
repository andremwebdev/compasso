# Controllo generale, parte 6 — Lezioni di V1.M06-M10

Stato: finita

**In breve.** 27 difetti: **A 4, B 16, C 7**. La matematica delle lezioni tiene: 130 esempi svolti, 84 domande scritte a mano e 16 dimostrazioni rifatti, nessun risultato sbagliato. Tre dei quattro difetti gravi sono frasi false, messe in una regola, in un riquadro e in un riepilogo; il quarto è una dimostrazione da riordinare che ha due ordini giusti. Il problema più diffuso è un altro: gli esercizi, soprattutto al livello 4, chiedono cose che la lezione non spiega (tabella più sotto). I peggiori: D06-10, D06-02, D06-01, D06-04, D06-19.

Righe citate: quelle dei file al commit `2679324`. Gli esercizi citati si rivedono con `npm run esporta -- V1.M06.A03 --livelli 3 --semi 31`.

## Come è stato controllato

1. **Lettura** per intero delle 42 lezioni, nell'ordine in cui le trova Andrea; definizioni e teoremi (80 e 16) due volte.
2. **Conti rifatti** a mano: tutti gli esempi e tutte le opzioni delle domande scritte a mano. Seconda strada con programmi scritti apposta: 304 controlli su soluzioni, domini e valori (gli insiemi provati punto per punto), 663 uguaglianze e disuguaglianze tra soli numeri scritte nelle lezioni e 232 uguaglianze con le lettere. Nessun errore, oltre alle frasi scritte apposta come false.
3. **Dimostrazioni**: i 100 passaggi delle 16 dimostrazioni; le 52 versioni sbagliate (sono false lì dove stanno?); l'ordine per «Riordina» (è uno solo?).
4. **Disegni**: i 27 grafici, le 4 figure e le 7 visualizzazioni guardati come immagini e confrontati con il testo.
5. **Copertura**: 18.000 esercizi (semi 9000-9119, tutti i livelli dei 42 generatori) divisi per forma, con testo e soluzione confrontati con la lezione e con i suoi prerequisiti. Le percentuali sono contate sui semi 1-1000. Poi, con un programma, ogni parola e ogni simbolo degli esercizi cercati nelle lezioni fatte fino a quel punto.
6. **Collegamenti**: i 251 rimandi, ognuno con la sua destinazione: nessuno porta nel posto sbagliato. Parole del glossario usate prima della loro spiegazione, lette una per una.
7. **Come si vedono nell'app**: le 42 lezioni aperte in Chrome, larghe come un telefono, e il testo mostrato confrontato con il file: nessuna formula in errore (ma D06-27), e niente che manchi oltre ai blocchi `glossario` (D06-12).

| Modulo | Lezioni | Esempi | Domande a mano | Dimostrazioni | Disegni | Esercizi per la copertura | Difetti |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V1.M06 | 7 | 23 | 15 | 4 | 1 | 3000 | A 2, B 4, C 1 |
| V1.M07 | 6 | 18 | 19 | 0 | 6 | 2520 | B 1, C 1 |
| V1.M08 | 9 | 30 | 19 | 3 | 16 | 3720 | A 2, B 5, C 1 |
| V1.M09 | 7 | 21 | 16 | 2 | 4 | 3120 | B 2, C 2 |
| V1.M10 | 13 | 38 | 15 | 7 | 11 | 5640 | B 4, C 1 |
| tra un modulo e l'altro | | | | | | | C 1 |

## Che cosa non è stato controllato

- **Le visualizzazioni in movimento.** Guardate solo come si aprono: maniglie e cursori non li ho mossi.
- **L'aspetto sul telefono.** Il testo mostrato è confrontato da un programma; a occhio ho guardato solo V1.M08.L01 e i disegni. Tema scuro e schermi stretti sono della parte 8. Quello che c'è già lì non lo ripeto (per esempio le coordinate non calcolate in V1.M10.L05).
- **Le dimostrazioni nell'app.** Ordine e versioni sbagliate giudicati leggendo il testo e il codice, non facendo gli esercizi con il dito.
- **Le risposte degli esercizi**: sono nella parte 3. Qui gli esercizi servono solo per la copertura e per il confronto dei metodi.
- **Le forme rare.** Una domanda che esce meno di una volta su cento può essermi sfuggita.
- **Un manuale accanto.** Dimostrazioni e definizioni sono controllate per logica, non confrontate con un libro.

Sospetti non risolti: nessuno.

## Difetti di altre parti che valgono anche qui

Già contati altrove; qui solo i punti di V1.M06-M10, per chi corregge.

- **D05-25**, riquadri «Attenzione» che hanno per titolo la formula falsa («ATTENZIONE · log(a+b) = log a + log b»): 7 su 94. V1.M07.L05 (riga 57), V1.M08.L07 (138), V1.M09.L02 (102), L04 (96), L06 (85), V1.M10.L07 (128), L08 (60).
- **D05-23**, durata troppo bassa. Al ritmo delle altre lezioni del Volume 1 (circa 55 parole e formule al minuto) V1.M06.L04 è di circa 31 minuti e ne dichiara 20; V1.M07.L01 26 contro 19; V1.M06.L01 24 contro 17. All'opposto V1.M10.L10 e L11: ne dichiarano 20 e sono di 12-13, e sono proprio quelle in cui manca una spiegazione (D06-19, D06-21).

## Copertura: che cosa manca

Cose chieste dagli esercizi e non spiegate nella loro lezione né in un prerequisito.

| Esercizio | Quanti | Che cosa manca | Difetto |
| --- | --- | --- | --- |
| V1.M06.A03 livelli 3, 4 | 7%, 18% | un punto da solo tra le soluzioni | D06-05 |
| V1.M06.A03 livello 4 | 37% | perché non si divide per un quadrato | D06-05 |
| V1.M06.A04 livelli 3, 4 | 5%, 4% | un punto da solo tra le soluzioni | D06-05 |
| V1.M06.A06 livello 1 | 15% | √A > k con k positivo, √A ≤ 0 (spiegati dopo la domanda) | D06-03 |
| V1.M06.A07 livelli 2, 3 | 5%, 4% | \|A\| ≥ a con a ≤ 0 | D06-07 |
| V1.M07.A02 livello 4 | 21% | il parametro che riduce un'equazione a 0 = 0 | D06-09 |
| V1.M07.A05 livello 4 | 50% | somma non data, x² − y² con x − y, infinite soluzioni | D06-08 |
| V1.M07.A05 livello 4 | 29% | Δ/4, nella soluzione | D06-11 |
| V1.M08.A02 livello 4 | 26% | una radice più o meno un numero al denominatore | D06-10 |
| V1.M08.A07 livello 4 | 29% | l'ordine tra potenze, radici e reciproco | D06-14 |
| V1.M08.A09 livello 4 | 19%, 8% | «V» e retta parallela a un ramo; x⁴ e una retta | D06-14 |
| V1.M09.A06, A07 livello 3 | 27%, 38% | che cosa vuol dire ln² x | D06-16 |
| V1.M09.A02 livello 4 | 34% | 2⁵⁻ˣ, cioè t al denominatore | D06-17 |
| V1.M09.A07 livello 4 | 25% | un estremo di t negativo, da scartare | D06-17 |
| V1.M10.A05 livello 3 | 51% | gli archi associati (lezione dopo) | D06-20 |
| V1.M10.A08 livello 4 | 26%, 17% | equazioni e disequazioni goniometriche (lezioni dopo) | D06-20 |
| V1.M10.A10 livello 3 | 61%, 47% | angolo aggiunto con un coefficiente negativo; con 2x o 3x | D06-21 |
| V1.M10.A10 livello 4 | 21% | cos 2x insieme a sin x o cos x | D06-21 |
| V1.M10.A11 livelli 2, 3 | 49%, 32% | argomento 2x o 3x | D06-19 |
| V1.M10.A11 livello 3 | 51% | un valore di t fuori da [−1; 1] | D06-19 |
| V1.M10.A11 livello 4 | 13% | un punto da solo tra le soluzioni | D06-19 |

Spiegate per intero (o ricavabili in un passo da quello che la lezione dice): V1.M06.A01, A02, A05; V1.M07.A01, A03, A04, A06; V1.M08.A01, A03-A06, A08; V1.M09.A01, A03-A05; V1.M10.A01-A04, A06, A07, A09, A12, A13.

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

### D06-25 — «Riordina» dà per sbagliato un ordine giusto: V1.M08.T02 (A)

- **Dove**: V1.M08.L05, dimostrazione di V1.M08.T02 (il grafico dell'inversa), modalità «Riordina».
- **Che cosa si vede**: i passaggi 2, 3 e 4 sono tre «se e solo se» separati: (a; b) sta nel grafico di f ⇔ a ∈ A e b = f(a); a ∈ A e b = f(a) ⇔ b ∈ B e a = f⁻¹(b); b ∈ B e a = f⁻¹(b) ⇔ (b; a) sta nel grafico di f⁻¹. Il 2 è fisso, il 3 e il 4 si spostano, e l'app accetta solo 3-4.
- **Perché è sbagliato**: il passaggio 4 è la definizione di grafico di f⁻¹ e non dipende dal 3. Scrivere prima le due definizioni di grafico (2 e 4) e poi il legame tra f e f⁻¹ (3) è una dimostrazione giusta, forse la più spontanea: il passaggio 5 chiede solo di mettere in fila i tre «se e solo se». Nel codice (`drill.ts`, `isInOrder`) vale soltanto l'ordine del file.
- **Diffusione**: una dimostrazione su 16; nelle altre 15 l'ordine è davvero uno. È la famiglia di D05-01. Il tentativo non pesa sulla padronanza.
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
- **Nella stessa famiglia**: anche «ipotenusa» e «cateto» (V1.M10.L12) sono spiegati solo in blocchi nascosti; lì però la figura e i nomi dei lati li chiariscono. In V1.M03-M05 la stessa causa è D05-02.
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

- **L'esponente con la x cambiata di segno** (`A02`, 34% del livello 4; seme 1): 2ˣ − 2⁵⁻ˣ = −4. Bisogna scrivere 2⁵⁻ˣ = 32/2ˣ, arrivare a t − 32/t = −4 e moltiplicare tutto per t, che si può perché è positivo. V1.M09.L02 mostra solo aˣ⁺ᵏ = aˣ · aᵏ; un'equazione con t al denominatore non c'è. In più, oltre l'80% del livello 4 ha tra le opzioni un logaritmo, che si impara nella lezione dopo (e non è mai la risposta giusta: D03-25).
- **Disequazioni con un valore di t negativo** (`A07`, 25% del livello 4; seme 4): 9ˣ + 2 · 3ˣ⁺¹ − 27 ≤ 0 dà −9 ≤ t ≤ 3, e siccome t > 0 resta solo t ≤ 3. L'unico esempio di V1.M09.L07 ha 1 < t < 2, «tutti questi t sono positivi»: il caso in cui un estremo sparisce non si vede mai.
- **Più leggero**: tutto il livello 4 di `A04` ha un logaritmo **all'esponente** (3^(1 − 2 log₃ x) = 3/x²). Le due regole che servono ci sono (a^(log_a b) = b in L03, il coefficiente che diventa esponente in L04), ma nessun esempio le usa insieme.
- **Stato**: aperto.

### D06-19 — Disequazioni goniometriche: la lezione spiega il caso semplice, gli esercizi ne chiedono altri tre (B)

- **Dove**: V1.M10.L11 e V1.M10.A11, livelli 2-4.
- **Che cosa manca** (su 1000 esercizi per livello):
  - l'argomento **2x o 3x**: cos 2x ≤ 1/2 (livello 2, seme 9013), −tan 2x + √3 > 0 (livello 3, seme 3). È il 49% del livello 2 e il 32% del 3. La lezione dice «aggiungi 2kπ a tutti e due gli estremi (kπ per la tangente)», ma qui si aggiunge kπ oppure kπ/2. Che il periodo si divide è spiegato in L09, e solo per le equazioni. La seconda domanda lampo della lezione è proprio di livello 2;
  - un valore di t **fuori da [−1; 1]**: 2 cos² x + 5 cos x + 2 < 0 (livello 3, seme 1) ha radici −2 e −1/2. Succede nel 51% del livello 3. La soluzione dice «da quel lato la condizione è sempre vera o sempre falsa», senza dire quale delle due; nell'unico esempio della lezione le radici sono −1/2 e 1;
  - un **punto da solo** tra le soluzioni: 13% del livello 4. In cos 2x − 2 sin x ≤ 1 (seme 9002) la soluzione è [0; π] ∪ {3π/2}, come in D06-05. Più spesso (8%) il punto è lo 0: un arco arriva a 2π, il giro è [0; 2π), e lo 0 resta staccato (seme 9: {0} ∪ [2π/3; π] ∪ [4π/3; 2π)).
- **Il metodo è un altro**: la lezione sceglie l'arco guardando i punti sopra o sotto la retta y = a. Le soluzioni dei livelli 1-3 dicono sempre: «Tra un bordo e il successivo la disequazione è sempre vera o sempre falsa: basta un punto di prova per arco». La lezione non parla mai di punti di prova, né del perché ne basta uno.
- **Perché è un problema**: è la più corta delle 42 lezioni (562 parole e 104 formule) e quella con più cose nuove negli esercizi.
- **Stato**: aperto.

### D06-20 — Due esercizi di V1.M10 chiedono cose che si imparano nelle lezioni dopo (B)

- **`A08` livello 4** (lezione L08, identità). «Quali sono tutti gli x reali per cui vale sin 4x = 2 sin 2x?» (seme 9001) è un'equazione: 26% del livello. «√(1 − cos² 2x) = −sin 2x» (seme 9010) è una disequazione: 17%. Le equazioni goniometriche si imparano in L09 e L10, le disequazioni in L11. L08 stessa lo dice: «è un'equazione, e la risolverai nella prossima lezione».
- **`A05` livello 3** (lezione L05, funzioni inverse). arcsin(sin 5π/3) (seme 9000), arctan(tan 8π/3) (seme 9004): nel 51% del livello l'angolo sta fuori da [−π/2; π]. Il valore «dentro» si trova con gli archi associati, che sono L06. Con la circonferenza ci si può arrivare, ma il metodo è nella lezione dopo; gli esempi di L05 usano solo 5π/6 e −π/3.
- **Perché è un problema**: il livello 4 si apre appena l'abilità è padroneggiata, quindi può arrivare prima di quelle lezioni.
- **Stato**: aperto.

### D06-21 — L'angolo aggiunto: un solo esempio, con i due coefficienti positivi (B)

- **Dove**: V1.M10.L10, «Equazioni lineari in seno e coseno»; V1.M10.A10 livello 3.
- **Che cosa si vede**: la lezione scrive a sin x + b cos x come R sin(x + φ), con cos φ = a/R e sin φ = b/R. L'esempio ha a = 1 e b = √3, e φ = π/3 si riconosce a occhio. Al livello 3 di `A10` solo il 21% degli esercizi è così: nel 61% uno dei due coefficienti è negativo e φ non sta nel primo quadrante (seme 9000: −√3 sin x + cos x = −1, φ = 5π/6), nel 47% l'argomento è 2x o 3x (seme 2).
- **Perché è un problema**: scegliere il quadrante di φ dai segni di a e di b è il passaggio difficile. Non lo spiega la lezione e non lo spiega la soluzione, che scrive soltanto «il primo membro è 2 sin(x + 5π/6)» (D03-24). Manca anche il perché un φ così esiste: (a/R)² + (b/R)² = 1, quindi quel punto sta sulla circonferenza goniometrica.
- **Più leggero**: nel 21% del livello 4 l'equazione ha cos 2x insieme a sin x o cos x (seme 3: cos 2x − 2 sin x = 1). La formula è in L07, ma nessun esempio di L10 la usa così.
- **Stato**: aperto.

### D06-22 — «Seno e coseno hanno segni opposti»: le parole della regola, con un altro significato (B)

- **Dove**: V1.M10.L03, riquadro `TRIG.SEGNO_QUADRANTE` (riga 112).
- **Che cosa si vede**: «tan α = 2 vale sia nel I sia nel III quadrante, e nei due casi seno e coseno hanno segni opposti». Cinquanta righe prima c'è la regola: la tangente è positiva «quando seno e coseno hanno lo stesso segno (I e III quadrante)», negativa «quando hanno segni opposti (II e IV)».
- **Perché è sbagliato**: il riquadro vuole dire che, passando dal I al III quadrante, seno e coseno cambiano segno tutti e due. Letta con le parole della regola, però, la frase dice il contrario della regola. Ed è il riquadro che deve togliere il dubbio: «sai tan α e il quadrante» è circa metà delle domande dei livelli 2 e 3 di `A03`.
- **Stato**: aperto.

### D06-26 — Due versioni «sbagliate» che in quel punto della dimostrazione sono vere (B)

- **Dove**: «Trova lo sbagliato» e «Completa» in V1.M08.T03 (L06), passaggio 3, e in V1.M08.T01 (L05), passaggio 5.
- **Che cosa si vede**:
  - T03, «strettamente monotona, quindi iniettiva». Versione sbagliata: «Se f è strettamente crescente, f(x₁) ≤ f(x₂); se è strettamente decrescente, f(x₁) ≥ f(x₂)». È vera: dove vale <, vale anche ≤. Quello che non regge più è il passaggio **dopo**, «In tutti e due i casi f(x₁) ≠ f(x₂)». Chi indica quello ragiona bene, e l'app gli dice che ha sbagliato.
  - T01, «invertibile se e solo se biiettiva». Versione sbagliata: «Per ogni x ∈ A esiste uno e un solo y ∈ B con f(x) = y». È la definizione di funzione: vera sempre, e lo dice anche il motivo. Qui non serve, ma non è falsa.
- **Perché è sbagliato**: `REGOLE.md` chiede che la versione sbagliata sia «falsa nel contesto», altrimenti non c'è niente da trovare. È la famiglia di D05-08.
- **Diffusione**: 2 versioni su 52. Le altre sono false dove stanno, o sono ragionamenti che non reggono.
- **Stato**: aperto.

## Difetti di gravità C

### D06-07 — Piccole cose in V1.M06 (C)

- L01, principi di equivalenza (T01): sono enunciati e dimostrati per **polinomi**. L04 li usa subito con le frazioni (porta l'1 al primo membro di (x + 1)/(x − 2) > 1), V1.M09 e V1.M10 con esponenziali, logaritmi e seni. Valgono ancora, dove le espressioni esistono, ma nessuna lezione lo dice. Per le equazioni fratte V1.M05.L05 lo spiega.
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

### D06-23 — Piccole cose in V1.M10 (C)

- L01, definizione di radiante (riga 32): «l'arco che i suoi lati staccano». I lati di un angolo ne staccano due: è quello contenuto nell'angolo.
- L03, visualizzazione (riga 33): si apre con l'angolo a 60°, dove tan α = √3 ≈ 1,73, ma il disegno arriva a circa 1,35. Il punto T, appena definito nel testo, è fuori dal riquadro: si vede solo scendendo sotto i 52° circa.
- L04, grafici (righe 19, 25, 67, 94): le tacche dell'asse x sono −6, −4, −2, 2, 4, mentre tutto il testo parla di π/2, π, 2π.
- L05, riga 23: «su [−π/2; π/2] il coseno prende due volte ogni valore positivo». Il valore 1 una volta sola.
- L09, riga 92: «4π/3 e 5π/3, tutte e due nel III e IV quadrante». Una è nel III, l'altra nel IV.
- L13, definizione (riga 18): «Risolvere un triangolo […] conoscendone alcune. Il problema può avere una soluzione, due o nessuna». Con i soli tre angoli i triangoli sono infiniti. L12 lo dice («purché almeno uno sia un lato»), qui manca.
- L13, prima figura (riga 13): la lettera β tocca il lato a.
- Parole e simboli senza spiegazione: «sinusoide» (L05, riga 83), ↦ (L04, riga 11), «angolo al centro» (34% del livello 4 di `A01`; si spiega in V1.M11.L06).
- `A03` livello 1, tan 7π/6 (seme 9000): la soluzione usa seno e coseno del III quadrante. La lezione ha appena dato tan(α + π) = tan α, che risolve in una riga.
- **Stato**: aperto.

### D06-24 — La stessa cosa in modi diversi da una lezione all'altra (C)

- **Riquadri «Definizione» che non sono definizioni.** V1.M07.L02 `D06`: «Il sistema è determinato se ab′ − a′b ≠ 0». Ma «determinato» è già definito in L01 («una e una sola soluzione»): questo è un criterio, cioè un teorema, e il testo sopra lo dimostra. Lo stesso V1.M06.L04 `D03` (la regola dei segni per una frazione) e V1.M09.L04 `D07` (la condizione di esistenza di un logaritmo). Ogni definizione diventa da sola una flashcard «Definisci…», quindi tornano così anche nel ripasso.
- **Insiemi di numeri.** Con la virgola in V1.M01, V1.M02 e V1.M08 (L02 righe 44 e 53, L03 riga 30: {−2, 2}), con il punto e virgola in V1.M05 e in tutte le risposte degli esercizi. E l'app con la virgola non va d'accordo: `{1,2}` riceve «Qui la virgola è ambigua», `{-2,2}`, copiato da V1.M08.L02, è letto come il numero −2,2 e conta come errore (D02-31).
- **«Tale che».** V1.M01.L01 lo introduce con la barra ({x ∈ ℕ | …}); V1.M08.L03 e L04 usano i due punti ({f(x) : x ∈ A}), senza dire che è la stessa cosa.
- **Insieme vuoto.** In V1.M01 e in V1.M09.L02 il simbolo è quello tondo, in V1.M05, in V1.M06 e nelle risposte dell'app è quello stretto, che sembra uno zero barrato.
- **«(punto)».** Sotto i grafici, ogni punto segnato apposta è seguito dalla parola «(punto)»: «B(−π; 0) (punto), D(π/2; 1) (punto)». Accanto agli altri c'è un'informazione («zero», «sull'asse y»), qui no. Vale per i 13 grafici su 27 che hanno punti scelti.
- **Stato**: aperto.

### D06-27 — Il codice delle formule al posto delle formule, nella prima riga di tre lezioni (C)

- **Dove**: riga «Alla fine saprai» di V1.M09.L01, L03 e L05; titolo dell'esempio di V1.M08.L03 (riga 27). Fuori da questi moduli, anche V1.M02.L06.
- **Che cosa si vede**: «Alla fine saprai Disegnare il grafico di `$y = \log_a x$` come simmetrico di `$y = a^x$`», «Esempio svolto · L'immagine di `$x^2$`»: con i dollari e la barra, proprio così.
- **Perché**: `LessonView.tsx` scrive l'obiettivo e il titolo del riquadro come testo semplice. Nel file della lezione non si nota.
- **Stato**: aperto.
