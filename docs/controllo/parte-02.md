# Controllo generale, parte 2 — Matematica alla cieca, V1.M01-M05

Stato: in corso, fatto fino a V1.M03

I semi citati danno gli esercizi descritti al commit `3e1ff98`. Per rivederne uno: `npm run esporta -- V1.M01.A09 --livelli 3 --semi 2094`.

## Che cosa è stato controllato

| Modulo | Alla cieca, a mano | Ricalcolati dal testo con un programma mio | Risposte dell'app sbagliate |
| --- | --- | --- | --- |
| V1.M01 | 63 esercizi (semi 1001-1003) | 11.600 (semi 2000-2399, tutti i livelli) | 0 |
| V1.M02 | 63 esercizi (semi 1001-1003) | 12.000 (semi 2000-2399), più 15.500 uguaglianze e disuguaglianze dei passaggi | 0 |
| V1.M03 | 78 esercizi (semi 1001-1003) | 14.800 (semi 2000-2399), più 30.000 uguaglianze e disuguaglianze e 2.500 arrotondamenti dei passaggi | 0 |

## Difetti di gravità B

### D02-01 — Frasi false date per vere (B)

- **Dove**: V1.M01.A09, livello 3. Semi 2094, 2151, 2043, 2119, 1003.
- **Che cosa si vede**: «La condizione «n è multiplo di 10» è sufficiente per «n è dispari»»; «n ≤ 14 se n > 24»; «n è multiplo di 21 solo se n non è multiplo di 7». Si chiede quale frase «dice la stessa cosa».
- **Perché è sbagliato**: la forma logica torna, ma il testo afferma una cosa falsa sui numeri. L'abilità A05 chiede proprio di riconoscere che una condizione così **non** è sufficiente: qui la si dà per buona. Causa: al livello 3 si mette un «non» a caso in una delle due parti di una frase vera.
- **Diffusione**: tutte le frasi con i numeri del livello 3 sono false (117 su 117, il 29% del livello). Un altro 39% sono frasi comuni contro il buon senso («Luca guida l'auto se Luca non ha la patente», «Vado al mare se non c'è il sole»): è lo stesso difetto di D01-12, che parlava solo di «a meno che» al livello 2. Ragionevoli restano solo gli «a meno che» del livello 3.
- **Stato**: aperto.

### D02-02 — La regola per «nessuno» è scritta al contrario (B)

- **Dove**: V1.M01.A07, livello 4, primo passaggio. Semi 2024, 2073, 2044.
- **Che cosa si vede**: seme 2024, negazione di «C'è almeno una scatola che contiene penne o matite». Passaggio 1: ««C'è almeno un» diventa «ogni» (o «nessuno», se poi si nega)». Passaggio 2: si nega il resto. Risultato: «Nessuna scatola contiene penne o matite».
- **Perché è sbagliato**: è il contrario. Con «ogni» il resto si nega, con «nessuno» **non** si nega: «nessuna scatola contiene A o B» è «ogni scatola non contiene né A né B». Chi segue i passaggi scritti ottiene «nessuna scatola non contiene…», che dice l'opposto. La risposta giusta è giusta.
- **Diffusione**: 12% del livello 4 (50 semi su 400: tutte le frasi «c'è almeno un… che ha A e/o B»).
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

- **Dove**: V1.M02.A01, V1.M03.A01, A03 e A04 (tutti i livelli), V1.M03.A07 (livelli 1 e 2), V1.M03.A08 livello 1 («scrivi per esteso»).
- **Che cosa si vede** (provato con la valutazione vera dell'app, 60 semi per livello: accettata sempre):
  - «Calcola il valore dell'espressione −5² + (−2)·(−8) − (−6). Rispondi con un numero intero» → `-5^2+(-2)*(-8)-(-6)` è **giusta** (V1.M02.A01, seme 1001);
  - «Calcola 4/3 + 3/2 : 2/3 e scrivi il risultato come frazione ridotta ai minimi termini» → `4/3+3/2:2/3` è **giusta** (V1.M03.A03, seme 1001): il controllo «ridotta» guarda le frazioni una per una, e sono già ridotte;
  - «Scrivi ∛4·√2 come un solo radicale» → `∛4*√2` è **giusta** (V1.M03.A07, seme 1001);
  - «Scrivi 5·10⁻³ come numero per esteso, senza potenze di 10» → `5*10^-3` è **giusta** (V1.M03.A08, seme 2003).
- **Perché è sbagliato**: il testo chiede un numero o una forma precisa, e l'app non la controlla. Valgono come giusti anche i conti a metà: `-25+16+6`; `36*42/6` per mcm(36, 42) (V1.M02.A04); `2^-2` o `2/8` per 1/4 (V1.M03.A04); `√8` per 2√2 (V1.M03.A07); `(8+2√7)/6` dove il testo dice «semplifica il risultato» (V1.M03.A06). I «Problemi noti» lo dicono solo per V1.M02.A05 («come numero decimale»).
- **Diffusione**: sei generatori accettano la domanda ricopiata, altri sei i conti a metà. Dove il vincolo c'è funziona: «notazione scientifica», «porta fuori dalla radice», «razionalizza».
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

### D02-17 — Un segno sbagliato preso per un errore sulle radici (B)

- **Dove**: V1.M03.A05, livello 1 (15%), 2 (8%) e 3 (6%); V1.M03.A06 livelli 2 e 3 (2%). Semi 2006, 2011, 2008; per A06 1002, 2036.
- **Che cosa si vede**: seme 2006: √18 − √72 = −3√2. A chi scrive 3√2 l'app dice «Fattore portato fuori dalla radice senza estrarne la radice: √48 = 4√3, non 16√3».
- **Perché è sbagliato**: chi scrive 3√2 ha portato fuori benissimo (3√2 e 6√2) e ha sbagliato il segno. L'app ci arriva da un'altra strada, 9√2 − 6√2, che dà per caso lo stesso numero. La spiegazione non c'entra e nel diario entra l'errore sbagliato. In A06 lo stesso con «Frazione moltiplicata solo al numeratore» quando il denominatore diventa −1.
- **Stato**: aperto.

### D02-18 — Dal computer: «2,5%» e «6.528» segnate sbagliate (B)

- **Dove**: V1.M03.A10, risposte in percentuale (livelli 1 e 2: semi 2000, 1001); tutte le risposte da 1000 in su (V1.M02.A04 seme 2002, V1.M03.A08 livello 1 seme 2005). Solo con la tastiera del computer: sul telefono i tasti `%`, punto e spazio non ci sono.
- **Che cosa si vede**: «Che percentuale di 400 è 10?»: `2,5%` è **sbagliata**, con «Percentuale applicata male». «Qual è la variazione percentuale?»: `-37%` è sbagliata, «non classificato». `6.528` per 6528 e `160.000` per 160000 sono sbagliate; `160 000`, scritto come lo scrive l'app nei testi, non viene letto («Tra due numeri manca un'operazione»).
- **Perché è sbagliato**: la risposta è giusta, e finisce nel registro come errore. Il testo avvisa di non mettere `%`, ma allora la risposta andrebbe fatta correggere («scrivi solo il numero»), non bocciata. Il punto delle migliaia è l'uso comune in Italia: l'app lo legge come virgola (6,528) senza dirlo.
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
| D02-12 | V1.M02.A01 livello 3 (1002, 2004), passaggio 4 | «Il meno davanti alla parentesi cambia il segno: −26 = −26». Voleva dire −(26) = −26 | 17% |
| D02-13 | V1.M02.A07 livello 3 (1002, 1003) | √0,64 scritto senza le graffe della virgola: si legge «0, 64», con uno spazio in mezzo. È l'unico punto dei moduli M01-M02 | 48% |
| D02-14 | V1.M02.A05 livelli 2 e 3 (1001) | 3,375 → 3/8 è di chi dimentica la parte intera; l'app dice «Potenza di 10 sbagliata da decimale a frazione» | 100% e 75% |
| D02-15 | V1.M02.A02 livelli 2 e 3 (1001); V1.M03.A11 livelli 3 e 4, potenze (1001) | la spiegazione dell'errore non parla dell'esercizio. A02: elenca i criteri per 2, 3, 4, 5, 9 e 10, niente per 11 né per 15, 36, 45, dove servono due criteri insieme. A11: per 7²⁰ e 2⁵⁰ parla di decimali, frazioni e radici, non dello stesso esponente | 31% e 100%; 65% e oltre |
| D02-16 | V1.M02.A06 livello 3 (2000) | «Il periodo è 9: il numero è il decimale limitato 571/100»: quella è una frazione, il decimale è 5,71 | 17% |
| D02-19 | V1.M03.A10 livello 4 (2008, 2059), passaggio 2 | (100 − 120)/120 ≈ −0,166 e 2/3 ≈ 0,666: troncati, non arrotondati (−0,167 e 0,667). L'abilità A09 insegna proprio che non è la stessa cosa; una riga dopo c'è «circa il 16,7%» | 4% |
| D02-20 | passaggi di V1.M03.A11 livelli 1 e 3 (1001, 2002), V1.M03.A07 livelli 1 (1001) e 2 (1002) | «(2)² = 4»; «11¹⁰ = (11¹)¹⁰ = 11¹⁰»; il passaggio «L'esponente. Resta 3¹», che ripete il precedente; √ con l'indice 2 scritto | 35%, 57%, 100%, 1% |
