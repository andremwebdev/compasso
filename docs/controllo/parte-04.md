# Controllo generale, parte 4 — Matematica alla cieca, V1.M11-M15

Stato: finita

**In breve.** 32 difetti: **A 2, B 11, C 19**. La matematica tiene: 422 esercizi risolti a mano alla cieca, tutti concordi, e 47.400 ricalcolati dal testo con 3 sole risposte sbagliate, tutte dello stesso tipo (D04-01). I difetti sono intorno alla risposta: un decimale chiesto dal testo e poi rifiutato (D04-27), errori tipici che l'app non riconosce (D04-04), spiegazioni che parlano di un altro errore (D04-03), passaggi che insegnano la regola al contrario (D04-11, D04-17). Nei dieci composti di V1.M15 il passaggio indicato come punto dell'errore è quello vero in tutti i casi rifatti a mano; l'eccezione è in A10 livello 5 (D04-03).

Semi citati: danno gli esercizi descritti al commit `edcbf45`. Per rivedere un caso: `npm run esporta -- V1.M11.A03 --livelli 3 --semi 5132`.

## Come è stato controllato

1. Tutti i generatori, tutti i livelli. Esportazione **alla cieca** (`--cieco --quanti 1,2,3,3,3 --dal 3001`; per i dieci composti di V1.M15 2, 3, 6 e 6 esercizi ai livelli 2-5), soluzione a mano dal solo testo, risposte scritte in un file **prima** di vedere quelle dell'app, poi confronto con la valutazione vera dell'app.
2. Lettura di soluzione, indizi e risposte sbagliate degli stessi esercizi, più un esempio per ogni frase diversa dei passaggi e degli indizi e uno per ogni errore previsto, forma di domanda e livello.
3. Seconda strada: un programma scritto apposta, senza codice del repository, legge solo il testo mostrato, rifà il conto e lo confronta con la risposta dell'app (semi dal 5001).
4. Risposte scritte in altri modi, provate con la valutazione vera dell'app. Numeri: 42.051 riscritture giuste fatte da un programma (frazioni non ridotte, radici non semplificate, addendi scambiati, spazi, π prima o dopo), tutte accettate, e 29.123 quasi giuste (più uno, segno, reciproco, doppio), nessuna accettata. Equazioni, insiemi e disuguaglianze a mano. Poi gli errori tipici, contati su 300 semi.
5. Ogni difetto è stato ritrovato una seconda volta: i semi citati per A e B con lo script `esporta`, le percentuali dei C con una ricerca nuova.

| Modulo | Alla cieca a mano | Concordi | Seconda strada | Risposte dell'app sbagliate |
| --- | --- | --- | --- | --- |
| V1.M11 | 78 | 78 | 11.100 esercizi (300 semi per livello), con tutte le opzioni del livello 4, più 15.000 di A03 con i triangoli ricostruiti dai dati; 8.277 uguaglianze dei passaggi | 3, tutte di A03 (D04-01) |
| V1.M12 | 78 | 78 | 11.100 esercizi (300 semi per livello), con tutte le opzioni del livello 4; 9.597 uguaglianze dei passaggi | 0 (ma vedi D04-09) |
| V1.M13 | 54 | 54 | 7500 esercizi (300 semi per livello): casi contati uno per uno, senza formule; tutte le opzioni del livello 4; 20.316 uguaglianze dei passaggi, 335 false (già in D01-02) | 0 |
| V1.M14 | 42 | 42 | 5700 esercizi (300 semi per livello): dati ricostruiti uno per uno dalle tabelle, tutte le affermazioni e le opzioni del livello 4; 16.064 uguaglianze dei passaggi, 551 false (D04-24) | 0 |
| V1.M15 | 170 | 170 | 12.000 esercizi (300 semi per livello), con tutte le opzioni del livello 4; 42.980 uguaglianze dei passaggi; 3600 controesempi di A01 | 0, ma 93 giuste rifiutate (D04-27) |

## Che cosa non è stato controllato

- **I testi di tutti gli esercizi.** A occhio ho letto i campioni e un esempio per ogni frase diversa; negli altri semi i conti sono rifatti, le parole no.
- **Tutte le risposte sbagliate previste.** L'errore dichiarato è stato rifatto a mano su almeno un caso per errore, forma di domanda e livello, non in ogni seme.
- **Tutti gli errori tipici.** Li ho cercati per ogni forma di domanda, ma l'elenco è il mio: possono essercene altri.
- **Lo schermo.** Le risposte sono state date alla funzione che le valuta, non digitate nell'app: tastiera, formule sul telefono e disegni non sono provati.
- **Le lezioni** di V1.M11-M15 (chat 7): lette solo dove serviva un confronto con un esercizio.
- **Posto della giusta, forme rare, somiglianza con il TOL**: sono delle chat 1 e 10.
- **Semi sopra il 5300**, salvo A03 di V1.M11 e le conte citate nei difetti.

## Difetti di gravità A

### D04-01 — «Non necessariamente», ma i triangoli sono di sicuro congruenti (A)

- **Dove**: V1.M11.A03, livello 3. Semi 5132, 5149, 5286, 1088, 1125.
- **Che cosa si vede**: seme 5132: ABC con BC = 5 e angoli di 60° in B e in C; A′B′C′ con A′C′ = 5 e angoli di 60° in B′ e in C′. «I due triangoli sono congruenti?» Giusta per l'app: «Non necessariamente: con questi dati nessun criterio si applica». Chi risponde «Sì, per il secondo criterio» è segnato sbagliato.
- **Perché è sbagliato**: sono due triangoli equilateri di lato 5. Seme 5149: angoli 130°, 25°, 25° in tutti e due, e un lato di 9 che parte dal vertice di 130°: sono isosceli con i lati uguali lunghi 9, e il secondo criterio si applica (lato 9, angoli adiacenti 130° e 25°). La forma vuole il lato «in un'altra posizione», ma se i due angoli davanti ai due lati sono uguali la posizione è la stessa. Causa: `buildData`, caso `misplaced`, non esclude `angles[0] = angles[2]`.
- **Diffusione**: 74 semi su 5000 del livello 3 (1,5%; il 4% di quelli con il lato in un'altra posizione). Tutto il resto torna: nei casi «due lati e un angolo non compreso» i triangoli possibili sono davvero due. D01-16 parla dei casi in cui i triangoli sono di sicuro **non** congruenti.
- **Stato**: aperto.

### D04-27 — «Come frazione o come decimale», ma il decimale è sbagliato (A)

- **Dove**: V1.M15.A07, livelli 3 e 5, domande sulla probabilità. Semi 5016 (livello 3), 5001 (livello 5), 3001.
- **Che cosa si vede**: «Qual è la probabilità che abbia seguito il corso? Scrivi il valore esatto, **come frazione o come decimale**». Giusta 7/8. Chi scrive `0,875` riceve «Valore giusto, ma serve la forma esatta», e conta come errore.
- **Perché è sbagliato**: 0,875 è proprio 7/8, non un'approssimazione, ed è una delle due forme che il testo offre. Negli altri generatori del gruppo che dicono «come decimale» (V1.M14.A01, A03, A04, A05, V1.M15.A05) il decimale è accettato: 1475 prove su 1475. Qui il testo è cambiato, il controllo no. E con il simbolo % la regola cambia a caso: `50%` va bene, `87,5%` no.
- **Diffusione**: tutte le volte che la giusta è un decimale finito: 49 esercizi su 300 del livello 3 e 44 su 300 del livello 5 (16% e 15%).
- **Stato**: aperto.

## Difetti di gravità B

### D04-02 — L'opzione «ipotenusa trattata come un cateto» non viene da quell'errore (B)

- **Dove**: V1.M11.A04, livello 4, «L'altezza AH relativa all'ipotenusa è lunga». Semi 3003, 5007.
- **Che cosa si vede**: seme 3003, cateti 60 e 45. Tra le opzioni c'è 15√7, con l'errore `GEO.PITAGORA_IPOTENUSA`.
- **Perché è sbagliato**: 15√7 = √(60² − 45²) è l'**ipotenusa** di chi sottrae i quadrati, non la sua altezza. Chi fa quell'errore e va avanti trova 60 · 45 / (15√7), circa 68, che tra le opzioni non c'è. Il commento nel codice dice «poi il conto prosegue giusto», ma il conto non prosegue.
- **Diffusione**: 91 esercizi su 300 del livello 4 (30%).
- **Stato**: aperto.

### D04-03 — La spiegazione dell'errore parla di un altro caso (B)

- **Dove e che cosa si vede** (V1.M11):
  - A06 livello 3 (69%; seme 3002): angolo al centro 148°, W sull'arco interno all'angolo. Chi risponde 74° legge «un angolo alla circonferenza è la **metà** dell'angolo al centro», che è proprio quello che ha fatto. L'errore è l'arco (W guarda l'altro, di 212°), e la spiegazione non lo nomina.
  - A05 livello 4 (47%; seme 3001): il raggio si dimezza, l'altezza diventa il quadruplo. Chi risponde «raddoppia» legge «se due figure sono simili… i volumi stanno nel rapporto k³». Seguendola si arriva a 1/8, un'altra opzione sbagliata; la soluzione dice invece «la regola del cubo qui non vale».
  - A04 livello 2 (tutti; semi 5004, 3001): altezza con BH = 3 e HC = 9. Chi fa √(3² + 9²) legge «se l'incognita è un cateto, i quadrati si sottraggono»: farebbe √(81 − 9), sbagliato anche lui. Qui Pitagora non c'entra, perché i tre segmenti non stanno in uno stesso triangolo rettangolo. Lo stesso in A07 livello 4 (20%; seme 5002): chi **somma** le aree dei due cerchi di una corona legge la spiegazione dell'ipotenusa.
  - A10 e A11, «Formule di area o volume confuse»: spiega sempre il cono («un terzo del volume del cilindro»). La legge anche chi scambia superficie e volume della sfera (A11 livello 1, 44%), chi conta una base sola del cilindro (A11 livello 2, 35%), chi confonde volume e superfici di un parallelepipedo (A10 livello 1, 63%), chi usa l'altezza al posto dell'apotema (A10 livello 2, 61%).
  - A05 livelli 1-3 (tutti): rapporto di similitudine capovolto, spiegato con «da ax = b si dividono i due membri per a».
  - A01, A02 e A06, tutti i livelli: a chi scrive `107` al posto di `107°` si dice «180° corrispondono a π radianti». Il testo chiede il simbolo, quindi il rifiuto ha un motivo, ma la spiegazione non dice che manca il «°» (come in D03-18).
- **In V1.M12**:
  - coordinate scambiate (`LOG.COPPIA_ORDINATA`): la spiegazione parla del prodotto cartesiano A × B e dell'esempio {1; 2} × {5}. La legge chi scambia x e y in una retta, un fascio, un centro: A03 livello 3, A09 livello 3 e A11 livello 2 (tutti), A02 livello 1 (50%), A10 livello 4 (48%), A03 e A04 livello 4 (18%, 10%). È il caso di D03-13 per le rette.
  - eccentricità capovolta, 5/3 al posto di 3/5 (A08 livelli 2 e 3, A09 livello 2, tutti): «da ax = b si dividono i due membri per a». Quello che serve sapere, che nell'ellisse e è sempre minore di 1, non c'è.
- **In V1.M13**:
  - A02 livello 4, «4 romanzi e 3 manuali, tutti diversi, alternati» (8% del livello; seme 5004). Chi tratta i romanzi come uguali trova 7!/(4!·3!) = 35 e legge «si divide n! per il fattoriale di ogni gruppo di oggetti uguali»: è proprio quello che ha fatto. L'errore è il contrario di quello spiegato (`STAT.ELEMENTI_UGUALI`).
  - A03 livello 4, due persone che non possono stare insieme (10%; semi 5005, 5045): 20 + 4 = 24, le scelte vietate **sommate** al totale invece che tolte. La spiegazione dice «elementi comuni contati due volte» (`LOG.INCLUSIONE_ESCLUSIONE`). In più 24 è maggiore di 20, che è il totale senza vincoli e sta tra le opzioni.
  - A01 livello 3, codice con 2 cifre diverse «la prima delle quali non è 0» (22%; seme 5004): chi lascia lo 0 davanti trova 10 · 9 = 90 e legge «con e senza ripetizione confusi».
- **In V1.M15**:
  - A10 livello 5, «due soluzioni distinte, tutte e due negative» (68% del livello; seme 5001). Chi dimentica il discriminante e tiene solo somma e prodotto trova −6 < k < 0. È l'errore più naturale, ma lo stesso insieme viene anche da un segno sbagliato dentro il discriminante, e l'app sceglie quello: «un meno davanti a una parentesi cambia il segno di ogni termine». Succede in 187 esercizi su 204 (100 con `CALC.MENO_PARENTESI`, 67 con `ALG.QUADRATO_BINOMIO`, 20 con `ALG.SEGNI_FATTORI`).
  - A01 livelli 2 e 5 (12%, 35%; semi 5002, 5001): «multiplo di 6 e di 10, quindi di 60», il prodotto al posto del minimo comune multiplo. La spiegazione (`CALC.CRITERIO_DIVISIBILITA`) parla di ultima cifra e somma delle cifre.
  - A07 livello 2 (20%; seme 5002): 5 studenti su 7, Carla c'è, Giulia non può. Chi si dimentica di Giulia trova C(6; 4) = 15 e legge «con e senza ripetizione confusi».
- **Perché è sbagliato**: è il difetto D02-15: un solo testo per codice, scritto per il caso più frequente. Nei primi tre casi la spiegazione conferma l'errore o porta a un altro.
- **Stato**: aperto.

### D04-04 — Errori tipici che l'app non riconosce (B)

- **Dove** (V1.M11, provati con la valutazione vera):
  - A07 livelli 2 e 3 (tutti gli esercizi: trapezio, triangoli, rombo, esagono) e A10 livelli 2 e 3 (superficie laterale della piramide): chi dimentica il «diviso 2» riceve «non classificato». Seme 3001 di A07 livello 2: 240 al posto di 120. Il catalogo ha la voce giusta (`GEO.FORMULA_SOLIDO`: «triangoli e trapezi sono metà di un parallelogramma»), ma i due generatori non la usano per questo.
  - A01 livello 3 (tutti): «Quanto misura ciascuno degli **altri** due angoli?». Chi si ferma ai due angoli del testo (33° al posto di 147°, seme 3001) riceve «non classificato». È la svista che la domanda cerca. Lo stesso al livello 2 per chi dà il secondo angolo al posto del primo (82° al posto di 98°).
- **In V1.M12** (stessa prova, tutti gli esercizi delle forme citate):
  - A07 livelli 1 e 2: fuoco e direttrice dalla parte sbagliata del vertice. Per y = −2x² − 4x + 6 (livello 2, seme 5011) la direttrice è y = 65/8: chi risponde 63/8 riceve «non classificato». Il catalogo ha `GEO.FUOCO_PARABOLA`, usato solo per la distanza sbagliata.
  - A09 livello 2, iperboli con −1 a destra (31%): il trabocchetto è dividere c per il semiasse giusto. Per x² − y²/9 = −1 (seme 3001) chi divide per l'altro scrive √10 al posto di √10/3: «non classificato».
  - raggio, distanza e semidistanza focale senza la radice: A06 livelli 1 e 3 (33 per √33, livello 1, seme 5002), A11, A01, A08, A09. In A04 lo stesso errore è riconosciuto.
  - A03 livelli 1 e 2: la retta parallela al posto della perpendicolare, e il contrario (livello 1, seme 3001: −2x − 1 per x/2 + 4); A06 livello 3: la retta del raggio al posto della tangente.
- **In V1.M13** (il caso più grave del gruppo: sono gli errori su cui il livello è costruito):
  - «almeno uno»: chi si ferma a P(nessuno) e dimentica l'ultimo «1 −». A05 livelli 1, 2 e 3 (48%, 89%, 12%), A07 livello 2 (18%); lo stesso con «almeno due», A05 livello 3 e A07 livello 3 (29%, 41%). Esempio: A05 livello 1, seme 5003, 125/216 al posto di 91/216: «non classificato». Nel livello 4 la stessa svista è un'opzione, con il codice `STAT.CONTRARIO`.
  - A05 livello 3, «né A né B»: P(A ∪ B) senza il complemento (54%). Se poi la giusta è 1/2 (9 semi su 300, per esempio 5049) la svista dà il numero giusto e non si vede.
  - A01 livello 3: numeri pari o dispari contati senza guardare la parità (47%; seme 5002, 120 per 60); codici con lo 0 ammesso davanti, o escluso anche dopo (53%; seme 5001, 30240 e 21168 per 27216).
  - A04 livello 1, due dadi (28%): i casi favorevoli senza ordine, su 36: 2/36 per la somma 10. È l'errore di cui parla il secondo indizio.
- **In V1.M14**:
  - frequenza relativa al posto della percentuale (0,12 per 12) e viceversa: A01 livelli 1, 2 e 3 (62%, 54%, 81%), A02 livello 3 (67%). Il catalogo ha `STAT.FREQUENZA_RELATIVA`, e la sua spiegazione dice proprio «la percentuale è la relativa per 100».
  - A04 livelli 1 e 2 (66%, 45%): la somma dei quadrati degli scarti, senza dividere (18 al posto di 4,5; seme 5001).
- **In V1.M15**:
  - A10 livello 5 (68%): solo il discriminante, senza somma e prodotto: k < −3 ∨ k > 6 al posto di −6 < k < −3 (seme 5001). Mai riconosciuto, 204 su 204.
  - A09 livello 5, il cortile a quattro lati (44%): Pitagora in un triangolo che non è rettangolo, cioè il teorema del coseno senza l'ultimo termine: 17√3 per 13√3 (seme 5001). Mai riconosciuto, 133 su 133.
  - A07 livello 2 (tutti): il conto senza il vincolo, 8! = 40320 per 10080 (seme 5001) o C(7; 5) = 21 per 5 (seme 5002).
  - A07 livello 5, Bayes (50%): la probabilità di tutti quelli che superano l'esame (64/100) al posto di quella chiesta (7/8, seme 5001).
  - A04 livello 3 (27%): percentuali sommate, +20% − 50% = −30%, quindi 24 : 0,7 (seme 5008). Se il numero viene brutto l'app non lo mette tra gli errori previsti, ma chi lo scrive c'è lo stesso: il livello è costruito su questo sbaglio.
  - A01 livello 5 (65%): i k per cui la deduzione è **vera** al posto di quelli per cui c'è un controesempio, o viceversa (semi 5002, 5003).
  - A10 livello 2 (47%): il resto posto uguale a 0 e non al numero del testo (seme 5001, −5 per 6).
- **Perché è sbagliato**: il diario degli errori serve proprio a questi casi, e resta vuoto (come D03-20).
- **Stato**: aperto.

### D04-09 — «5x² + 5y² = 8 rappresenta un'ellisse»: per la lezione è vero, per l'esercizio è falso (B)

- **Dove**: V1.M12.A10, livello 1. Semi 5004, 1027, 1045.
- **Che cosa si vede**: «L'equazione 5x² + 5y² = 8 rappresenta un'ellisse: vero o falso?». Giusta: «Falso: è una circonferenza, non un'ellisse».
- **Perché è sbagliato**: la circonferenza è un caso particolare di ellisse, e lo dice anche l'app: V1.M12.L07 definisce l'ellisse con 0 ≤ c < a (fuochi anche coincidenti) e scrive «vale 0 ≤ e < 1: e = 0 per la circonferenza». La tabella di V1.M12.L09 invece le tiene separate. Chi risponde «vero» con la definizione della lezione viene segnato sbagliato.
- **Diffusione**: 60 semi su 2000 del livello 1 (3%).
- **Stato**: aperto.

### D04-10 — Triangoli che non esistono (B)

- **Dove**: V1.M12.A01, livello 3, «Il triangolo ABC ha i vertici A e B e il baricentro G. Quali sono le coordinate di C?». Semi 5073, 5085, 1129 (C coincide con A o con B), 5248, 1047 (C sulla retta AB).
- **Che cosa si vede**: seme 5073: A(5; 4), B(−7; 7), G(−3; 6). Risposta dell'app: C(−7; 7), cioè B.
- **Perché è sbagliato**: con C uguale a B, o allineato con A e B, il triangolo non c'è. Il conto torna, ma chi disegna la figura per controllare pensa di avere sbagliato.
- **Diffusione**: 114 semi su 3000 del livello 3 (3,8%); in 16 C è proprio uno degli altri due vertici.
- **Stato**: aperto.

### D04-11 — «Si porta tutto a sinistra, y cambia segno e q resta com'è» (B)

- **Dove**: V1.M12.A04, livelli 2 e 3, passaggio sulla forma implicita. Semi 3001, 5001.
- **Che cosa si vede**: «y = 3x + 6: si porta tutto a **sinistra**, y cambia segno e q resta com'è: 3x − y + 6 = 0».
- **Perché è sbagliato**: y è già a sinistra. Portando tutto a sinistra cambiano segno 3x e 6 (y − 3x − 6 = 0); qui invece è y che è passata a destra. L'equazione è giusta, ma la frase insegna la regola del trasporto al contrario: cambia segno il termine fermo e non quelli che si spostano.
- **Diffusione**: tutti gli esercizi dei due livelli.
- **Stato**: aperto.

### D04-12 — «0,5x + 4» è sbagliata, e il testo non chiede le frazioni (B)

- **Dove**: V1.M12, rette e punti: A03 livello 1 (77%) e 2 (48%), A02 livello 3 (65%), A05 livelli 1-3 (53%, 56%, 35%), A06 livello 3 (27%), A07 livelli 1 e 2 (17%, 31%), A09 livello 3 (29%). Semi 3001 (A03), 3003 (A02).
- **Che cosa si vede**: «Scrivi la sua equazione esplicita y = mx + q: nella casella va solo il secondo membro». Chi scrive `0,5x+4` al posto di x/2 + 4 riceve «Valore giusto, ma serve la forma esatta», e conta come errore.
- **Perché è sbagliato**: 0,5 è esattamente ½, e in questi testi la frase «valore esatto» non c'è (negli esercizi con risposta numerica sì). È il difetto D02-30, più diffuso qui che in V1.M05.
- **Dove il testo dice «valore esatto»** il rifiuto è voluto (decisione 12 di `STATO.md`), ma la frase non avverte: −0,6 è il valore esatto di −3/5, e 19,5 m lo è di 39/2 m. Succede in V1.M12.A02 livello 1 (28%), A03 livello 3 (38%), A04 livello 1 (38%), A07 livelli 1-3 (10%, 27%, 59%) e in V1.M15.A09 livelli 2, 3 e 5 (7%, 11%, 18%). In V1.M13 il testo dice «come frazione», e lì è chiaro.
- **Stato**: aperto.

### D04-17 — «Poi ogni cifra ha una possibilità in meno», ma il conto è 9 · 9 · 8 (B)

- **Dove**: V1.M13.A01, livello 3, passaggio 2 dei codici con cifre tutte diverse «la prima delle quali non è 0». Semi 3002, 5001, 5004.
- **Che cosa si vede**: «la prima cifra non è 0, quindi ha 9 possibilità; **poi ogni cifra ha una possibilità in meno** (lo 0 ora è ammesso, le cifre già usate no). In tutto 9 · 9 · 8 = 648».
- **Perché è sbagliato**: la seconda cifra ha ancora 9 possibilità, non una in meno: esce la cifra già usata ma entra lo 0. È il punto difficile dell'esercizio, e la frase dice il contrario del conto. Chi segue la frase scrive 9 · 8 · 7.
- **Diffusione**: 160 esercizi su 300 del livello 3 (53%).
- **Stato**: aperto.

### D04-18 — «Con qualcuno che possa guidare»: non dice dove (B)

- **Dove**: V1.M13.A02, livello 4, auto e pulmini. Semi 5041, 5073.
- **Che cosa si vede**: «5 amici partono in un'auto con 5 posti; solo 2 di loro hanno la patente. I modi diversi di occupare i posti, con qualcuno che possa guidare, sono:». Giusta 48 (= 2 · 4!), e tra le opzioni c'è 120 (= 5!).
- **Perché è sbagliato**: manca «al posto di guida». Alla lettera, in macchina c'è sempre qualcuno che può guidare (i due con la patente partono comunque), quindi ogni disposizione va bene e i modi sono 120.
- **Diffusione**: 15 esercizi su 300 del livello 4 (5%).
- **Stato**: aperto.

### D04-21 — «12%» al posto di «12»: sbagliato, senza una parola (B)

- **Dove**: V1.M14.A01 livelli 1-3 e A02 livello 3, domande sulla percentuale. Semi 5002 (A01), 5001 (A02).
- **Che cosa si vede**: «Scrivi solo il numero, senza il simbolo %». Chi per abitudine scrive `12%` riceve «sbagliato, non classificato», e conta come errore.
- **Perché è sbagliato**: il conto è giusto, è solo la scrittura. Per i gradi senza simbolo l'app almeno spiega che cosa manca; qui niente. E nello stesso generatore, quando si chiede la frequenza relativa, `20%` per 0,2 è accettato: la stessa abitudine una volta va bene e la volta dopo no.
- **In V1.M15**: lo stesso in A04 livelli 3 e 5 (38%, 100%) e A07 livelli 3 e 5 (62%, 25%). In A04 livello 2 (20%; seme 5021) va peggio: a `37,5%` per 37,5 si risponde «percentuale applicata male», cioè il conto sarebbe sbagliato, e non lo è.
- **Diffusione**: 30%, 27% e 69% dei tre livelli di V1.M14.A01, 67% del livello 3 di A02.
- **Stato**: aperto.

### D04-22 — Età medie di 149 anni tra le opzioni (B)

- **Dove**: V1.M14.A05, livello 4, domande sull'età media. Semi 5005, 5014, 5016.
- **Che cosa si vede**: seme 5005: «L'età media delle 3 nuove è: 21, 29, 18, 63, 448/3». 448/3 fa 149 anni.
- **Perché è sbagliato**: si scarta senza sapere niente di medie. Con i punti e con i pacchi la stessa sbagliata (il totale diviso per i soli nuovi) resta credibile.
- **Diffusione**: 43 delle 53 domande sull'età (81%), 14% del livello 4.
- **Stato**: aperto.

## Difetti di gravità C

Le percentuali sono su 300 semi del livello. Tutti aperti.

| Codice | Dove | Che cosa si vede | Quanto |
| --- | --- | --- | --- |
| D04-05 | V1.M11.A02 livello 1 (3001), passaggio 2 | «**Il** alterno esterno misura anche lui 129°», «Il alterno interno» | 42% |
| D04-06 | V1.M11.A01 livello 3 (3002), A02 livelli 2 e 3 (3002), A06 livello 2 (3002): «x = 4 ⇒ x = 4»; V1.M11.A05 livelli 2 e 3 (3002, 3001): «k = 5/3 = 5/3» | uguaglianze ripetute che non dicono niente | 44%, 7%, 44%, 38%; 33%, 31% |
| D04-07 | V1.M11.A09 livello 3 (3002, 5010) | la spiegazione elenca i casi possibili senza dire quale vale: «o stanno sulla stessa faccia ad angolo retto, o una è perpendicolare a un piano che contiene l'altra»; «non è perpendicolare a tutte le rette… (o non lo incontra affatto)» | 39% |
| D04-08 | V1.M11.A11 livelli 2 e 3 (3002) | la giusta è mostrata (25√5)π, con parentesi che non servono | 25%, 33% |
| D04-13 | V1.M12.A10 livello 1 (5009), passaggio 2 | «L'affermazione è falsa: è **nessun punto**, non una circonferenza» | 13% |
| D04-14 | V1.M12.A07 livelli 1 e 2 (5011, 5001) | «**La distanza** dal vertice: 1/(4a) = −1/6»: una distanza negativa, quando la parabola è rivolta in giù | 9%, 54% |
| D04-15 | V1.M12.A03 livello 3 (5001), indizio 1 | «La retta del fascio che passa per P è quella **le cui coordinate di P** rendono vera l'equazione» | 100% |
| D04-16 | V1.M12.A01 livelli 1 e 2 (5001, 5003) e, in pochi casi, A02 e A03 livello 3 | «√(16 + 25) = √41 = √41»: il risultato scritto due volte (come D04-06) | 70%, 23% |
| D04-19 | V1.M13.A02 livello 4 (5013, 5017); A05 livello 2, monete (5008) | «le I **erano 1** e ora non ce ne sono più»; «1⁴ = **1 sequenze**» | 8%, 11% |
| D04-20 | V1.M13.A06 livello 1 (3001, 5005) | «la probabilità che **la prima sia bianca e la seconda bianca**»: «che siano tutte e due bianche» | 17% |
| D04-23 | V1.M14.A02 livello 1 (5019, 5020) | «Quanti **automobili hanno risposto** «rosso»?»: la domanda è scritta per le persone | 7% |
| D04-24 | V1.M14.A01 livello 4 (5001, 5003), passaggi | «100 − 80 = 20%», «85 − 80 = 5%»: a sinistra mancano i simboli %, e l'uguaglianza è falsa | 54% |
| D04-25 | V1.M14.A01 livelli 1 e 2, indizio 1 (5001, 5005) | domanda «Quante famiglie hanno al più 2 figli?», indizio «quante unità ci sono **in tutto**?»: il totale non serve | 38%, 46% |
| D04-26 | V1.M14.A05 livello 4 (5002, 5028); A02 livello 1 (5010, 5012) | «**1x** = 480 − 420» (come D01-27); «17/90 = 17/90» (come D04-06) | 3%; 12% |
| D04-28 | V1.M15.A05 livello 5 (5169, 5197) | «In una squadra di 18 giocatori l'età media è 21 anni… Quanti anni ha il nuovo giocatore?» **80**. Il conto torna, ma un numero così fa pensare di avere sbagliato; 32 volte su 39 il nuovo giocatore ha più di 50 anni | 11% |
| D04-29 | V1.M15.A09 livello 3 (5001, 5002); A07 livello 5 (5020) | «27 − 9√3 = (27 − 9√3) m», «13/25 = 13/25» (come D04-06) | 27%; 10% |
| D04-30 | V1.M15.A10 livello 3 (5042, 5171, 5288), indizio 2 | «Scrivi la risposta come k < −3 ∨ k > 1»: l'esempio di scrittura è proprio la risposta giusta | 1% |
| D04-31 | V1.M15.A04 livello 5 (3001, 5005, 5250) | sommare le percentuali, lo sbaglio che l'esercizio cerca, dà il numero giusto: +20 + x − 50 = −55 dà −25, come il conto vero | 1% |
| D04-32 | V1.M15.A08 livello 3, tangenti (5006, 5031) | l'errore previsto «diametro preso per raggio» vale 2 · 30 − 2 = 58: la radice di un numero negativo è contata come −1. Nessuno può arrivarci | 11% |

## Sospetti non risolti

- V1.M15.A06 livello 2, età (12% del livello; seme 5001): chi legge «quattro anni **fa**» come «**tra** quattro anni» trova 41, lo stesso numero di chi sbaglia un trasporto. L'app dice «segno non cambiato nel trasporto», passaggio 3; nell'altro caso lo sbaglio sarebbe al passaggio 2. Dalla sola risposta non si può sapere quale dei due è.

## Già scritti da altri, ritrovati qui

- **D03-05**, il punto delle migliaia: è in questo gruppo che pesa di più. Hanno risposta da 1000 in su V1.M13.A01 livelli 2 e 3 (55%, 64%), A03 livello 3 (40%), A02 livello 3 (28%), V1.M15.A04 livello 2 (26%) e A07 livello 2 (22%). `10.080` è «sbagliato», senza avviso; `10 080` riceve «manca un'operazione».
- **D01-02**: 335 uguaglianze false nei passaggi di V1.M13.A05, livelli 1 e 3. **D01-01 e D01-07** (V1.M11.A05), **D01-17**, **D01-22**, **D01-25**: confermati.
- Problema noto di `STATO.md`, gli estremi arrotondati di un intervallo (−3,16 per −√10) dati come «non classificato» e non come `FORMA.DECIMALE`: in V1.M15.A02 livello 5 può succedere in tutti gli esercizi, in A03 livelli 3 e 5 nel 12% e nel 35%.
- «È notte» e «non si può dire» tra le opzioni di V1.M15 sono volute (`docs/COMPOSTI.md`): non sono segnate.
