# Controllo generale, parte 2 — Matematica alla cieca, V1.M01-M05

Stato: finita

**In breve**: 34 difetti, 4 di gravità A, 14 di gravità B, 16 di gravità C (il codice D02-14 è confluito in D02-17). Le **risposte giuste sono tutte giuste**: 0 sbagliate su 333 esercizi risolti a mano alla cieca e su 62.800 rifatti da un programma. I difetti stanno in quello che c'è intorno: passaggi, indizi, spiegazioni degli errori, scritture accettate o rifiutate.

I semi citati danno gli esercizi descritti al commit `3e1ff98`. Per rivederne uno: `npm run esporta -- V1.M01.A09 --livelli 3 --semi 2094`.

## Che cosa è stato controllato

| Modulo | Alla cieca, a mano | Ricalcolati dal testo con un programma mio | Risposte dell'app sbagliate |
| --- | --- | --- | --- |
| V1.M01 | 63 esercizi (semi 1001-1003) | 11.600 (semi 2000-2399, tutti i livelli) | 0 |
| V1.M02 | 63 esercizi (semi 1001-1003) | 12.000 (semi 2000-2399), più 15.500 uguaglianze e disuguaglianze dei passaggi | 0 |
| V1.M03 | 78 esercizi (semi 1001-1003) | 14.800 (semi 2000-2399), più 30.000 uguaglianze e disuguaglianze e 2.500 arrotondamenti dei passaggi | 0 |
| V1.M04 | 69 esercizi (semi 1001-1003) | 13.200 (semi 2000-2399), più 15.200 uguaglianze (anche con le lettere), 800 tabelle di Ruffini e le condizioni di esistenza di 2.800 esercizi | 0 |
| V1.M05 | 60 esercizi (semi 1001-1003) | 11.200 (semi 2000-2399), più 18.000 controlli sui passaggi: equazioni equivalenti, discriminanti, condizioni di esistenza, soluzioni tenute o scartate | 0 |

## Difetti di gravità A

### D02-21 — Un mcm giusto viene rifiutato per il verso di un fattore (A)

- **Dove**: V1.M04.A08, livello 3. Semi 2002, 2028, 2009, 1001.
- **Che cosa si vede**: seme 2002: «Trova il mcm di A = 6x² − 18x, B = −45 + 24x − 3x² e C = 2x² − 12x + 18. Scrivilo scomposto in fattori, con il numero davanti positivo». B = 3(5 − x)(x − 3), quindi `6x(5-x)(x-3)^2`: **sbagliata**, «Segni sbagliati nei fattori». Accettate: `6x(x-5)(x-3)^2` e anche `-6x(5-x)(x-3)^2`, che ha davanti un numero **negativo**.
- **Perché è sbagliato**: MCD e mcm valgono a meno del segno; il testo chiede solo che sia positivo il numero davanti, e 6 lo è. Il fattore 5 − x sta così nel polinomio B, e la soluzione stessa dice che 5 − x «è lo stesso fattore x − 5, con un segno davanti, che non entra in MCD e mcm».
- **Diffusione**: metà del livello 3 (213 semi su 400) ha un polinomio con il segno girato e un fattore così nella risposta. In 61 (15%) quella risposta giusta è proprio una delle «sbagliate» previste. Provati 183 semi con la valutazione vera: rifiutata sempre. Negli altri generatori del gruppo il segno conta davvero (scomposizioni) o è già gestito bene (frazioni: `(x+3)/(3-x)` è accettata).
- **Stato**: aperto.

### D02-22 — «Il denominatore non si annulla mai», e invece si annulla (A)

- **Dove**: V1.M04.A09, livello 3, frazioni con x e y, passaggio 2. Semi 2002, 2004.
- **Che cosa si vede**: «Semplifica (x² + 10xy + 25y²)/(x² − 25y²)». Passaggio 1: il denominatore è (x + 5y)(x − 5y). Passaggio 2: «C.E. dal denominatore scomposto: **nessuna, il denominatore non si annulla mai** (e il fattore con la y diverso da zero)».
- **Perché è sbagliato**: per x = 5y e per x = −5y il denominatore vale zero (per esempio x = 5, y = 1). La parentesi in fondo dice il contrario della frase prima, e le condizioni vere, x ≠ 5y e x ≠ −5y, non sono scritte da nessuna parte.
- **Diffusione**: 27% del livello 3 (106 semi su 400). In altri 27 semi si legge «x ≠ 0 (e il fattore con la y diverso da zero)»: non è falso, ma manca x ≠ 3y. Con la sola x le condizioni sono sempre giuste.
- **Stato**: aperto.

### D02-27 — La verifica «nell'equazione di partenza» usa un'altra equazione (A)

- **Dove**: V1.M05.A06, livelli 2 e 3, ultimo passaggio. Semi 2000, 2001, 2008.
- **Che cosa si vede**: seme 2000: √(x + 3) − 2 = x + 1. «Verifica nell'equazione di partenza: con x = −3 **il secondo membro vale 0** ≥ 0 e la radice vale lo stesso: va bene».
- **Perché è sbagliato**: nell'equazione di partenza, con x = −3, il secondo membro vale −2. Lo 0 è il secondo membro di √(x + 3) = x + 3, cioè dopo aver isolato la radice. Non è solo un nome: la regola usata nello stesso passaggio è «il secondo membro è negativo, mentre una radice non è mai negativa: è estranea» (seme 2008). Chi la applica dove dice il testo trova −2, negativo, e scarta −3, che è una soluzione giusta.
- **Diffusione**: tutto il livello 2 e il 77% del 3 (tutti gli esercizi in cui c'è una radice da isolare). Nel 43% e nel 37% dei semi il segno cambia, quindi la regola applicata all'equazione di partenza dà il risultato contrario. Al livello 1 la radice è già sola e la frase è giusta.
- **Stato**: aperto.

### D02-02 — La regola per «nessuno» è scritta al contrario (A)

- **Dove**: V1.M01.A07, livello 4, primo passaggio. Semi 2024, 2073, 2044.
- **Che cosa si vede**: seme 2024, negazione di «C'è almeno una scatola che contiene penne o matite». Passaggio 1: ««C'è almeno un» diventa «ogni» (o «nessuno», se poi si nega)». Passaggio 2: si nega il resto. Risultato: «Nessuna scatola contiene penne o matite».
- **Perché è sbagliato**: è il contrario. Con «ogni» il resto si nega, con «nessuno» **non** si nega: «nessuna scatola contiene A o B» è «ogni scatola non contiene né A né B». Chi segue i passaggi scritti ottiene «nessuna scatola non contiene…», che dice l'opposto. La risposta giusta è giusta.
- **Diffusione**: 12% del livello 4 (50 semi su 400: tutte le frasi «c'è almeno un… che ha A e/o B»).
- **Stato**: aperto.

## Difetti di gravità B

### D02-01 — Frasi false date per vere (B)

- **Dove**: V1.M01.A09, livello 3. Semi 2094, 2151, 2043, 2119, 1003.
- **Che cosa si vede**: «La condizione «n è multiplo di 10» è sufficiente per «n è dispari»»; «n ≤ 14 se n > 24»; «n è multiplo di 21 solo se n non è multiplo di 7». Si chiede quale frase «dice la stessa cosa».
- **Perché è sbagliato**: la forma logica torna, ma il testo afferma una cosa falsa sui numeri. L'abilità A05 chiede proprio di riconoscere che una condizione così **non** è sufficiente: qui la si dà per buona. Causa: al livello 3 si mette un «non» a caso in una delle due parti di una frase vera.
- **Diffusione**: tutte le frasi con i numeri del livello 3 sono false (117 su 117, il 29% del livello). Un altro 39% sono frasi comuni contro il buon senso («Luca guida l'auto se Luca non ha la patente», «Vado al mare se non c'è il sole»): è lo stesso difetto di D01-12, che parlava solo di «a meno che» al livello 2. Ragionevoli restano solo gli «a meno che» del livello 3.
- **Stato**: aperto.

### D02-03 — Indizi che parlano di un altro esercizio (B)

- **Dove e che cosa si vede**:
  - V1.M03.A08 livello 3, somme (43% del livello; semi 1001, 1003, 2000). «Calcola 1·10⁻³ + 1·10⁻⁴». Indizio 2: «Nei prodotti gli esponenti di 10 si sommano, nei quozienti si sottraggono». Nessuno dei due indizi parla della somma (serve la stessa potenza di 10), e «gli esponenti si sommano» è proprio lo sbaglio previsto: 2·10⁻⁷.
  - V1.M01.A08 livello 2, deduzioni a catena (47%; semi 1002, 2002, 2003). «Sono vere «se n > 25, allora n > 20» e «se n > 20, allora n > 18». Ne deduci che è vera anche…». Indizio 1: «Che cosa si sa: che l'ipotesi è vera, che è falsa, che la tesi è vera o che è falsa?». Qui di n non si sa niente: si mettono in fila due implicazioni, e nessun indizio lo dice.
  - V1.M02.A09 livello 3, da base 2 a base 8 o 16 e ritorno (30%; semi 1001, 2000). La soluzione converte a gruppi di cifre; l'indizio 2 parla di resti, che lì non ci sono.
  - V1.M03.A04 livello 3, 10⁻² : (2⁻¹ · 5⁻¹) (4%; seme 2016). L'indizio 1 dice «porta tutte le potenze alla stessa base»: 2 e 5 non si possono portare alla stessa base, serve lo stesso **esponente**.
- **Perché è sbagliato**: un indizio costa merito. Questi non servono, e il primo porta all'errore.
- **Diffusione**: quattro generatori. Causa comune: gli indizi sono uno per generatore o per livello, non per forma dell'esercizio.
- **Stato**: aperto.

### D02-09 — Ricopiare la domanda vale come risposta giusta (B)

- **Dove**: V1.M02.A01, V1.M03.A01, A03 e A04, V1.M04.A10 (tutti i livelli), V1.M03.A07 (livelli 1 e 2), V1.M03.A08 livello 1 («scrivi per esteso»).
- **Che cosa si vede** (provato con la valutazione vera dell'app, 60 semi per livello: accettata sempre):
  - «Calcola il valore dell'espressione −5² + (−2)·(−8) − (−6). Rispondi con un numero intero» → `-5^2+(-2)*(-8)-(-6)` è **giusta** (V1.M02.A01, seme 1001);
  - «Calcola 4/3 + 3/2 : 2/3 e scrivi il risultato come frazione ridotta ai minimi termini» → `4/3+3/2:2/3` è **giusta** (V1.M03.A03, seme 1001): il controllo «ridotta» guarda le frazioni una per una, e sono già ridotte;
  - «Calcola e scrivi il risultato come una sola frazione ridotta ai minimi termini: 4/(x − 5) + 4/(x + 4)» → `4/(x-5)+4/(x+4)` è **giusta** (V1.M04.A10, seme 1001), per lo stesso motivo;
  - «Scrivi ∛4·√2 come un solo radicale» → `∛4*√2` è **giusta** (V1.M03.A07, seme 1001);
  - «Scrivi 5·10⁻³ come numero per esteso, senza potenze di 10» → `5*10^-3` è **giusta** (V1.M03.A08, seme 2003).
- **Perché è sbagliato**: il testo chiede un numero o una forma precisa, e l'app non la controlla. Senza vincolo ogni scrittura equivalente è giusta (specifica, sezione 7): qui il vincolo manca, o non basta. `REGOLE.md`, trappole di V1.M04, chiede già il vincolo e un test con il testo ricopiato.
- **Diffusione**: la domanda ricopiata vale in questi sette generatori. Un **conto lasciato a metà** vale in tutti i 21 generatori di V1.M02-M05 con risposta numerica o «frazione ridotta»: V1.M02.A01, A02, A04, A05, A06, A09; V1.M03.A01-A10; V1.M04.A05, A09, A10; V1.M05.A03, A08 (provato con la risposta giusta più «+3−3», 15 semi per livello). Esempi veri: `36*42/6` per mcm(36, 42); `2^-2` per 1/4; `(8+2√7)/6` dove si chiede di semplificare; `3*(-1)^3-3*(-1)^2+3*(-1)` per il resto −9. I «Problemi noti» ne parlano solo per V1.M02.A05. Funzionano «sviluppato», «scomposto» e «notazione scientifica».
- **Stato**: aperto.

### D02-10 — Un indizio falso sui numeri irrazionali (B)

- **Dove**: V1.M02.A07, livelli 1-3, indizio 1 di «Quale di questi numeri è irrazionale?». Semi 1001 (livello 1), 1001 (livello 3).
- **Che cosa si vede**: «Infinite cifre non bastano: devono anche non ripetersi mai».
- **Perché è sbagliato**: le cifre sono dieci, quindi in un numero con infinite cifre si ripetono per forza. Quello che non deve esserci è un **gruppo** che si ripete sempre uguale (il periodo), come dice bene il passaggio 1. Nel livello 3 la giusta è spesso 0,8080080008…, dove 8 e 0 si ripetono di continuo: chi prende l'indizio alla lettera la scarta.
- **Diffusione**: 78% dei livelli 1-3; al livello 3 la giusta è un numero di quel tipo in un esercizio su quattro di quelli con questo indizio.
- **Stato**: aperto.

### D02-11 — «In croce» con numeri che non si sa da dove vengono (B)

- **Dove**: V1.M02.A08, tutti i livelli. Semi 1002 (livello 3), 1001 (livello 1), 1003 (livello 4).
- **Che cosa si vede**: «−17/6 < −2,2: … (in croce, 11 · 6 = 66 è minore di 5 · 17 = 85)». «−0,638 < −3/5: … (in croce, 3 · 500 = 1500 è minore di 5 · 319 = 1595)».
- **Perché è sbagliato**: manca il passaggio che serve, cioè 2,2 = 11/5 e 0,638 = 319/500 (decimale scritto come frazione e già semplificato). Senza, 11, 5, 319 e 500 spuntano dal nulla.
- **Diffusione**: tutti gli esercizi dei livelli 1 e 2, l'85% del 3, il 62% del 4.
- **Stato**: aperto.

### D02-15 — La spiegazione dell'errore parla di un altro caso (B)

- **Dove e che cosa si vede**:
  - V1.M04.A04, tutti i livelli (68%, 100%, 99%; seme 2000), divisione tra polinomi: «Il resto deve stare tra 0 e b − 1: se viene b o più, nel dividendo ci sta ancora un b». Vale per i numeri interi. Con i polinomi conta il **grado**, e il resto giusto può essere −4 o −6x.
  - V1.M04.A03, tutti i livelli (67%, 100%, 97%; seme 2000): (2x − 3)² con 2x² al posto di 4x². L'errore è il 2 non elevato; la spiegazione dice «nel prodotto si sommano gli esponenti; nella potenza di una potenza si moltiplicano». Del numero davanti non parla. Lo stesso nelle potenze di V1.M04.A01, livello 1 (35%).
  - V1.M04.A01 e A04, livello 1, quozienti (36% e 30%; semi 2003 e 2002): a chi ha **sommato** gli esponenti in x⁴ : x² si risponde «nel prodotto si sommano gli esponenti». Che nel quoziente si sottraggono non è scritto.
  - V1.M05.A04 livelli 2 e 3 (42% e 33%; semi 2006 e 2002), A02 livello 1 (6%; seme 2001), A07 livello 3 (19%; seme 2002): a chi da x² = 9 ricava solo 3 si dice «la radice quadrata non è mai negativa… √9 = 3, **non −3**. Nei limiti per x → −∞…». Sembra dargli ragione; che le soluzioni sono due, 3 e −3, non è scritto; i limiti sono di Analisi 1.
  - V1.M05.A07 livelli 2, 3 e 4 (65%, 49%, 46%; seme 2001): in |x + 10| = 3x + 14 chi tiene anche −6 legge «elevare al quadrato i due membri può aggiungere soluzioni». Qui nessuno ha elevato al quadrato: manca la condizione 3x + 14 ≥ 0.
  - V1.M02.A02 livelli 2 e 3 (31% e 100%; seme 1001): elenca i criteri per 2, 3, 4, 5, 9 e 10; niente per 11, né per 15, 36, 45, dove servono due criteri insieme.
  - V1.M03.A11 livelli 3 e 4, potenze (65% e 58%; seme 1001): per 7²⁰ e 2⁵⁰ parla di decimali, frazioni e radici, non dello stesso esponente.
- **Perché è sbagliato**: la spiegazione è il momento in cui si impara dall'errore. Qui non dice che cosa correggere; con i polinomi dice una cosa falsa, con x² = 9 conferma l'errore.
- **Diffusione**: otto generatori. Causa comune: un solo testo per codice di errore, scritto per il caso più frequente.
- **Stato**: aperto.

### D02-17 — L'app dà il nome sbagliato all'errore (B)

- **Dove e che cosa si vede**:
  - V1.M03.A05, livelli 1 (15%), 2 (8%) e 3 (6%); semi 2006, 2011, 2008: √18 − √72 = −3√2. A chi scrive 3√2 l'app dice «Fattore portato fuori dalla radice senza estrarne la radice: √48 = 4√3, non 16√3». Ma 3√2 e 6√2 sono giusti: è sbagliato solo il segno. L'app ci arriva da un'altra strada, 9√2 − 6√2, che dà per caso lo stesso numero.
  - V1.M03.A06, livelli 2 e 3 (2%; semi 1002, 2036): lo stesso quando il denominatore diventa −1. Segno perso, detto «Frazione moltiplicata solo al numeratore».
  - V1.M04.A06, livello 2 (18%; seme 2001): 9x² − 4y² scomposto in (9x + 4y)(9x − 4y), cioè senza fare le radici: detto «(a + b)² = a² + b²», «dimentica il doppio prodotto».
  - V1.M02.A05, livelli 2 e 3 (100% e 75%; seme 1001): 3,375 → 3/8 è di chi dimentica la parte intera: detto «Potenza di 10 sbagliata».
  - V1.M04.A09, livello 4 (11%; seme 2000): «tranne x = −6 e x = −3», dove −6 annulla solo il numeratore: detto «Denominatore nullo non escluso», ma il denominatore è stato escluso, e anche troppo.
  - V1.M05.A02 livelli 1-3 (37%, 44%, 16%; seme 1002 del livello 3), A04 livello 2 (42%), A06 livello 2 (18%), A07 livello 3 (17%), solo dal computer: `x = -4 e x = 6` è letto «tutte e due insieme», cioè ∅ (questo è nei «Problemi noti»), ma poi l'app dice «Segno non cambiato nel trasporto» o «Regola dei segni sbagliata», perché ∅ è una delle sbagliate previste. Le soluzioni dell'app elencano proprio così: «le candidate sono x = −5 **e** x = 5».
- **Perché è sbagliato**: chi legge corregge una cosa che sapeva fare, e nel diario entra l'errore sbagliato.
- **Stato**: aperto.

### D02-18 — Dal computer: «2,5%» segnata sbagliata (B)

- **Dove**: V1.M03.A10, risposte in percentuale (livelli 1 e 2: semi 2000, 1001). Solo con la tastiera del computer: su quella dell'app il tasto `%` non c'è.
- **Che cosa si vede**: «Che percentuale di 400 è 10?»: `2,5%` è **sbagliata**, con «Percentuale applicata male». «Qual è la variazione percentuale?»: `-37%` è sbagliata, «non classificato».
- **Perché è sbagliato**: la risposta è giusta e finisce nel registro come errore. Il testo avvisa di non mettere `%`, ma allora la risposta andrebbe fatta correggere («scrivi solo il numero»), non bocciata.
- **Nella stessa famiglia**: il punto delle migliaia, `6.528` per 6528 (V1.M02.A04, seme 2002) e `160.000` (V1.M03.A08, seme 2005), è il difetto D03-05 e vale anche qui. In più `160 000`, scritto come lo scrive l'app nei testi, non viene letto: «Tra due numeri manca un'operazione».
- **Stato**: aperto.

### D02-23 — Ruffini dove la lezione insegna una strada più corta (B)

- **Dove**: V1.M04.A07, livello 3: trinomi in x² (18%) e quattro termini a coppie (15%). Semi 2000, 2006, 2003.
- **Che cosa si vede**: seme 2000: x⁴ − 12x² − 64. La soluzione prova x = 4, fa Ruffini, poi x = −4 e di nuovo Ruffini: sette passaggi e due tabelle. Seme 2003: x³ − 4x² + 4x − 16 con Ruffini, invece di x²(x − 4) + 4(x − 4). L'indizio 2 dice «Cerca una radice tra i divisori del termine noto».
- **Perché è sbagliato**: la lezione L07 dà un ordine: tre termini, trinomio in x²; quattro, a coppie; «Ruffini, **se niente funziona**». x⁴ − 12x² − 64 = (x² − 16)(x² + 4) è in una riga. Lo dice anche l'indizio 1 («infine Ruffini»). Una delle risposte sbagliate previste, (x² + 16)(x − 2)(x + 2), è l'errore di chi usa il trinomio in x²: la soluzione non fa mai vedere quella strada.
- **Diffusione**: 129 semi su 400. È un caso diverso da quello dei «Problemi noti» (formula risolutiva con a ≠ 1).
- **Stato**: aperto.

### D02-24 — Il conto più importante non si vede (B)

- **Dove**: V1.M04.A10, somme e differenze, passaggio 3: livello 1 (59%), 2 (48%), 3 (43%). Semi 2004, 2010.
- **Che cosa si vede**: x/(x² − 1) − 3/(x + 1). «Ogni numeratore si moltiplica per quello che manca al suo denominatore. Il meno davanti alla seconda frazione cambia il segno di tutto il suo numeratore. **Il numeratore è −2x + 3**».
- **Perché è sbagliato**: manca x − 3(x − 1) = x − 3x + 3, cioè proprio il punto in cui nascono gli errori previsti dal generatore (meno non distribuito, numeratori sommati). Chi ha sbagliato lì non può ritrovarsi. La lezione L10 quel conto lo scrive.
- **Diffusione**: metà del generatore. Più leggero in V1.M04.A06, livello 2, raccoglimento a coppie (31%; seme 2000): si passa da x³ + 3x² + 4x + 12 a (x + 3)(x² + 4) senza x²(x + 3) + 4(x + 3).
- **Stato**: aperto.

### D02-28 — «0·x = −13»: l'errore tipico del livello non viene riconosciuto (B)

- **Dove**: V1.M05.A01, livello 3, equazioni con i denominatori in cui la x sparisce. Semi 2000, 2001, 2002.
- **Che cosa si vede**: seme 2000: il passaggio 3 arriva a `0 · x = −13`. Chi fa l'errore previsto (`ALG.ZERO_PER_X`, «0·x = b letto come x = b») scrive `x = −13`, e l'app risponde «non classificato». Riconosce invece `x = −13/4`, che nella soluzione non compare mai.
- **Perché è sbagliato**: la risposta prevista è calcolata prima di togliere i denominatori, la soluzione dopo. L'errore per cui il livello esiste non entra mai nel diario. È lo stesso difetto di D03-01 (V1.M06.A01), qui molto più diffuso.
- **Diffusione**: 223 semi su 400 (56% del livello). Senza denominatori è giusto (33 su 33); giusto anche in V1.M05.A05, livello 4.
- **Stato**: aperto.

### D02-29 — Al livello 3 la risposta è quasi sempre «impossibile» (B)

- **Dove**: V1.M05, livello 3: A01 (∅ è giusta nel 64% dei semi), A05 (61%), A07 (45%), A06 (31%).
- **Che cosa si vede**: due tipi di equazione sono impossibili **sempre**: |A| + c = d (129 semi su 129, A07: 2000-2399) e √A = √B (93 su 93, A06). In A05 le soluzioni si scartano tutte e due in 244 semi su 400.
- **Perché è sbagliato**: chi risponde ∅ senza fare conti ha ragione due volte su tre, e basta riconoscere la forma: «c'è un numero sommato al valore assoluto, quindi è impossibile». È falso: |x| + 1 = 3 ha due soluzioni, e √(2x + 1) = √(x + 3) ha x = 2. |A| + c = d con soluzione, prevista al livello 2, è tra le forme che non escono mai (D01-10).
- **Stato**: aperto.

### D02-30 — L'app pretende una forma che il testo non chiede (B)

- **Dove e che cosa si vede**:
  - V1.M05, frazioni che sono decimali finiti: A02 livelli 2 e 3 (39%, 15%), A03 livelli 2 e 3 (43%, 26%), A08 livello 2 (26%), A07 livello 2 (15%), A01 livello 3 (10%). «Risolvi 4x² − 6x − 5 = −9x + 5» → `{-2;1,25}` è **sbagliata**: «Valore giusto, ma serve la forma esatta» (A02, seme 2000).
  - V1.M04.A04 livelli 1-3 (20%, 7%, 30%) e A05 livello 2 (6%): «Scrivi il quoziente Q(x)» → `2(x+1)` per 2x + 2 è **sbagliata**: «C'è ancora un prodotto o una potenza da sviluppare: x + 1» (A04, seme 2018). Il messaggio indica pure il pezzo sbagliato: x + 1 non è un prodotto.
- **Perché è sbagliato**: la risposta è giusta e la condizione non è scritta. Sui decimali la regola è voluta (specifica, sezione 7; `STATO.md`, decisione 12), ma la stessa sezione chiede che il testo dica quale forma vale: in V1.M05 non lo dice mai, e non lo dicono le lezioni di V1.M01-M05. In più la spiegazione dell'errore dice «un valore decimale **approssimato** non è accettato: √2, non 1,414»: ma 1,25 è proprio 5/4, come insegna V1.M02.L04. In V1.M03 il testo lo dice («come numero intero o frazione»), in V1.M05.A03 livello 3 anche («sviluppato»).
- **Stato**: aperto.

### D02-31 — Insiemi scritti in modo normale: messaggio falso o nessun messaggio (B)

- **Dove**: risposte di tipo insieme, solo con la tastiera del computer. V1.M04.A09 (seme 1001), A10; V1.M05, tutti gli insiemi (A02, livello 3, seme 1002).
- **Che cosa si vede**:
  - condizioni di esistenza scritte `ℝ \ {-2; 1}` o `ℝ - {-2; 1}`: «ℝ si usa solo per scrivere un insieme di soluzioni, **e qui la risposta non è un insieme**». Lo stesso con `x=∅`;
  - `{4,6}`: «Qui la virgola è ambigua: per due soluzioni scrivi {4; 6}», giusto. `{-4,6}` e `{-4,-6}`: **sbagliata**, «non classificato», senza avviso (letto −4,6).
- **Perché è sbagliato**: in questi esercizi la risposta **è** un insieme, e «ℝ meno due numeri» è il modo più comune di scriverlo (la differenza tra insiemi è in V1.M01.L02). L'avviso sulla virgola è promesso da `docs/ARCHITETTURA.md`, ma con il meno davanti non scatta, e una risposta giusta conta come errore.
- **Stato**: aperto.

## Difetti di gravità C

Le percentuali sono su 400 semi del livello. Tutti aperti.

| Codice | Dove | Che cosa si vede | Quanto |
| --- | --- | --- | --- |
| D02-04 | V1.M01.A01 livello 3 (2002) | la domanda è su B ⊂ A (inclusione propria), l'indizio 1 parla di ⊆; il «in più» di ⊂ non è ricordato | 24% |
| D02-05 | V1.M01.A04 livello 3 (1001, 1002), passaggio 3 | «Nell'ultima colonna ci sono 1 V» | 30% |
| D02-06 | V1.M01.A03 livello 3 (1002, 1003) | «una classe di 54 studenti»: su 80 classi, 75 hanno più di 35 studenti, fino a 76 | 19% |
| D02-07 | V1.M01.A09 livello 4 (1002) | «Allora di sicuro Paolo: può saltare qualunque misura», «può spendere qualunque cifra»: vuol dire «non si può sapere», ma si legge come una capacità di Paolo. È la risposta giusta tre volte su dieci | 52% |
| D02-08 | V1.M01.A09 livelli 1-3 (1001, 1002) | opzioni che cominciano ora con la minuscola ora con la maiuscola: «se il cielo è sereno, allora…» e «Faccio una passeggiata se e solo se…»; la frase di partenza non è tra «» | tutto |
| D02-12 | V1.M02.A01 livello 3 (1002, 2004), passaggio 4; V1.M04.A02 livelli 1 e 2 (2000, 2006), A03 livello 3 (2002); V1.M05.A03 livelli 1 e 3 (2027, 2006) | uguaglianze che non dicono niente: «Il meno davanti alla parentesi cambia il segno: −26 = −26» (voleva dire −(26) = −26); «si riducono i termini simili: 4x² + 4x = 4x² + 4x» | 17%; 8%, 12%, 4%; 9%, 20% |
| D02-13 | V1.M02.A07 livello 3 (1002, 1003) | √0,64 e √0,16 scritti senza le graffe della virgola: si legge «0, 64», con uno spazio in mezzo. È l'unico punto dei moduli M01-M02 | 48% |
| D02-16 | V1.M02.A06 livello 3 (2000) | «Il periodo è 9: il numero è il decimale limitato 571/100»: quella è una frazione, il decimale è 5,71 | 17% |
| D02-19 | V1.M03.A10 livello 4 (2008, 2059), passaggio 2 | (100 − 120)/120 ≈ −0,166 e 2/3 ≈ 0,666: troncati, non arrotondati (−0,167 e 0,667). L'abilità A09 insegna proprio che non è la stessa cosa; una riga dopo c'è «circa il 16,7%» | 4% |
| D02-20 | passaggi di V1.M03.A11 livelli 1 e 3 (1001, 2002), V1.M03.A07 livelli 1 (1001) e 2 (1002) | «(2)² = 4»; «11¹⁰ = (11¹)¹⁰ = 11¹⁰»; il passaggio «L'esponente. Resta 3¹», che ripete il precedente; √ con l'indice 2 scritto | 35%, 57%, 100%, 1% |
| D02-25 | V1.M04.A08 livello 4, MCD e mcm (2000, 2004) | tra le opzioni c'è la giusta moltiplicata per un numero: x(x − 4) e 3x(x − 4). Con la regola della lezione (numero davanti = MCD dei numeri) la giusta è una sola; con la definizione usuale, MCD a meno di una costante, sarebbero vere tutte e due. Il testo non dice quale vale | 55% |
| D02-26 | V1.M04.A06 livello 2 (2023) | «Scomponi 4x(x + 5) + 1(x + 5)»: l'1 davanti alla parentesi non si scrive | 7% |
| D02-32 | V1.M05.A07 livelli 1-3, indizio 2 | «risolvi A = R e A = −R»: la lettera R non è spiegata; l'indizio 1 usa k e B | tutto |
| D02-33 | V1.M05.A05 livelli 1 e 2 (2003), A08 livello 3 (2001), A03 livello 1 (2013, 2019), A06 (2003) | scritture lasciate a metà: «denominatore comune (x)(x + 5)», «2(x)», «(x)²»; «Δ = 0 − 4k»; «x² − 1x + (−20)», «x² − 0x + (−16)» | 10%, 10%; 6%; 8%; 3% |
| D02-34 | V1.M05.A08 livello 1, indizio 2 (2014) | «Scrivi la risposta come k ≤ 4»: è un esempio di scrittura, ma a volte è proprio la risposta giusta | 6% |
| D02-35 | V1.M05.A05 livello 2, passaggio 1 (2001) | «Il denominatore 2x − 12 = 2(x − 6).»: manca il verbo («si scompone») | 42% |

## Che cosa NON è stato controllato

- **Come si vede sullo schermo**: formule, tabelle e tastiera del telefono. Tutto è stato letto come testo; le risposte sono state provate con la valutazione dell'app, non toccando i tasti.
- **Il codice dei generatori**: non è stato letto. Le cause scritte nei difetti vengono da quello che si vede. Letti solo il catalogo degli errori, il lettore delle risposte e i tasti.
- **Le lezioni**: aperte solo dove serviva una convenzione o il metodo insegnato (⊂, ℕ, «a meno che», ordine di grandezza, irriducibile, MCD, scomposizione). Le controlla la chat 5.
- **Errore dichiarato e risposta sbagliata**: rifatti con un programma per V1.M01.A02, V1.M04.A05 e le condizioni di esistenza di V1.M04.A09 e A10 (tutti giusti); per gli altri letti a campione, 2-6 casi per ogni errore e livello.
- **Opzioni**: controllate la verità di ognuna e i doppioni (nessuno). Posizione, forma e frequenza erano compito della chat 1; qui c'è solo D02-29.
- **Semi**: 1001-1003 e 2000-2399. Un difetto più raro di 1 su 400 può essere sfuggito.

## Sospetti esaminati

Guardati e **non** contati come difetti, per non rifare il lavoro:

- V1.M01.A03: «solo quei due» si può leggere in due modi, ma la lezione L03 fissa quale vale.
- V1.M04.A06: x² − 5 dato come non scomponibile. Va bene: la lezione L06 definisce «irriducibile» con i coefficienti razionali, e l'app accetta anche i fattori con le radici.
- Risposte scritte `k = 6`, `Q(x) = 3x + 1`, `x = 3/5` dove serve solo il numero o l'espressione: l'app avvisa e non conta il tentativo.
- V1.M05.A07 livello 4, √(x² + 18x + 81) = −x − 9 e simili: le soluzioni sono giuste, estremo compreso.

Da decidere, non risolto:

- «x = −4 e x = 6»: in logica la «e» dà ∅, in italiano è il modo normale di elencare due soluzioni, e l'app stessa lo usa nelle soluzioni. Accettarlo, o avvisare senza contare l'errore, è una scelta di Andrea.
