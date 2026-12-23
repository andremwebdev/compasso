# Controllo generale, parte 2 — Matematica alla cieca, V1.M01-M05

Stato: in corso, fatto fino a V1.M01

I semi citati danno gli esercizi descritti al commit `3e1ff98`. Per rivederne uno: `npm run esporta -- V1.M01.A09 --livelli 3 --semi 2094`.

## Che cosa è stato controllato

| Modulo | Alla cieca, a mano | Ricalcolati dal testo con un programma mio | Risposte dell'app sbagliate |
| --- | --- | --- | --- |
| V1.M01 | 63 esercizi (semi 1001-1003) | 11.600 (semi 2000-2399, tutti i livelli) | 0 |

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

### D02-03 — Indizi di un altro esercizio nelle deduzioni a catena (B)

- **Dove**: V1.M01.A08, livello 2, esercizi con due implicazioni. Semi 1002, 2002, 2003, 2009.
- **Che cosa si vede**: «Per ogni n sono vere «se n > 25, allora n > 20» e «se n > 20, allora n > 18». Ne deduci che è vera anche…». Indizio 1: «Che cosa si sa: che l'ipotesi è vera, che è falsa, che la tesi è vera o che è falsa?».
- **Perché è sbagliato**: qui di n non si sa niente, si mettono in fila due implicazioni. Tutti e due gli indizi parlano dell'altro tipo di esercizio (una sola implicazione e un fatto su n) e nessuno dice di concatenarle. Costano merito e non servono.
- **Diffusione**: 47% del livello 2 (189 semi su 400).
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
