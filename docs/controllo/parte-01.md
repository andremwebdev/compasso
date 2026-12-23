# Controllo generale, parte 1 — Setaccio automatico dei generatori

Stato: **finita** (23 dicembre 2026). Difetti: **2 di gravità A, 14 di gravità B, 12 di gravità C**. Nessun generatore è stato cambiato: i semi citati danno gli esercizi descritti al commit `56f4f8f`.

Per rivedere un caso: `npm run esporta -- V1.M11.A05 --livelli 3 --semi 1009`. Per rifare il setaccio: `npm run setaccio` (numeri di partenza in fondo).

## Che cosa è stato controllato

| Che cosa | Quanto | Esito |
| --- | --- | --- |
| Generazione | tutti i 133 generatori del Volume 1, tutti i livelli (466 combinazioni), 1000 semi ciascuna: 466.000 esercizi | nessun errore, nessun blocco |
| Formule | 566.433 testi (domande, opzioni, passaggi, indizi) disegnati con il vero programma dell'app | tutte si disegnano; nessun codice LaTeX, `undefined` o `NaN` a vista |
| Opzioni uguali o equivalenti | 535.756 opzioni rilette con un lettore di formule scritto a parte | nessuna coppia di opzioni equivalenti di cui una sia la giusta |
| Uguaglianze nei passaggi | 81.167 uguaglianze tra numeri ricalcolate a parte, più quelle tra espressioni con lettere confrontate caso per caso | false solo quelle di D01-02 |
| Indizi | ricerca della risposta dentro i due indizi | la svela solo D01-28, in pochi casi |
| Conti a mano | circa 300 esercizi: 3 di livello 4 e 2 di livello 3 (più 2 di livello 5) per ogni generatore che ha il livello 4 | nessuna risposta giusta sbagliata |
| Posizione mostrata della giusta | tutti i livelli 4 | uniforme: 20% per ogni lettera |
| Lunghezza della giusta | tutti i livelli 4 | non aiuta: la più lunga è giusta nel 15% dei casi, la più corta nel 17% |
| Simulazioni | 200 prove, 5000 quesiti | nessuna fallita (vedi sotto) |
| Test esistenti | 22 errori introdotti in una copia, uno alla volta | 10 scoperti, 12 no (D01-15) |

**Simulazioni, che cosa funziona.** Aree sempre 3 aritmetica, 3 logica, 4 algebra, 4 funzioni, 6 geometria, 3 trigonometria, 2 statistica; sempre livello 4 e cinque opzioni diverse; mai la stessa abilità né lo stesso testo due volte nella stessa prova; giusta in A 20%, B 20%, C 20%, D 20%, E 21%. In cinque prove di fila gli esercizi già visti uguali sono lo 0,2%, in dieci lo 0,5%; stesso testo con altri numeri 6% e 12%. I difetti sono D01-13 e D01-14.

## Che cosa NON è stato controllato

- **La matematica alla cieca**: i conti a mano sono un campione; la fanno le chat 2, 3 e 4. Le opzioni a parole (142.783: affermazioni, classificazioni, soluzioni periodiche) non sono state confrontate tra loro con un programma.
- **Le uguaglianze con funzioni, insiemi o simboli** che il lettore non capisce (circa 160.000 pezzi di formula): saltate.
- Quanto le formule siano larghe sul telefono, l'app, le lezioni, Oggi, la padronanza (chat 5-9).
- La somiglianza con il TOL vero (chat 10): D01-03 e D01-06 vanno misurati anche sui quesiti del Politecnico, prima di correggerli.
- Che ogni sbagliata nasca davvero dall'errore che dichiara: guardato solo negli esercizi fatti a mano.
- Volumi 2 e 3.

## Difetti di gravità A

### D01-01 — Cubi con lato e volume che non vanno insieme (A)

- **Dove**: V1.M11.A05, livello 3 (173 semi su 1000: per esempio 1008, 1009, 1011, 1013) e livello 2 (55 semi su 1000: 1038, 1040, 1056).
- **Che cosa si vede**: seme 1009: «Due cubi simili hanno volumi 125 e 8. Un lato del primo è lungo 10. Quanto è lungo il lato corrispondente del secondo?». Risposta dell'app: 4.
- **Perché è sbagliato**: un cubo di volume 125 ha lato 5, non 10. Il secondo cubo ha volume 8, quindi lato 2: chi fa questo conto, giusto, viene segnato sbagliato. Il 4 viene solo dal rapporto dei volumi. Livello 2, seme 1038: cubo di lato 6 e volume 27 (dovrebbe essere 216). Seme 1013: superfici 16 e 9, volume 64 (dovrebbe essere circa 4,4). Causa: la figura si sceglie a caso, le misure anche, senza legame tra loro.
- **Diffusione**: 17% del livello 3, 6% del livello 2 (dei cubi del livello 2 sono giusti 9 su 64).
- **Stato**: aperto. Lo stesso problema con figure diverse dal cubo è D01-07.

### D01-02 — Catena di uguaglianze false nella soluzione dell'unione di eventi (A)

- **Dove**: V1.M13.A05, passaggio «L'unione», livello 1 (437 semi su 1000: 1000, 1005, 1011) e livello 3 (524 su 1000: 1001, 1002, 1003, 1005).
- **Che cosa si vede**: seme 1000, livello 1: `P(A ∪ B) = 10/40 = 1/4 + 4/40 = 1/10 − 1/40 = 13/40`.
- **Perché è sbagliato**: letta com'è scritta dice che 10/40 = 1/4 + 4/40, che è falso (0,25 contro 0,35), e che 1/4 + 4/40 = 1/10 − 1/40 (0,35 contro 0,075). Voleva dire 10/40 + 4/40 − 1/40 = 13/40. La risposta finale è giusta. Causa: `fracChain`, che scrive «frazione = frazione ridotta», è usata dentro una somma (`a05-g1.ts`, riga 338). È l'unico punto del Volume 1 in cui succede.
- **Diffusione**: metà del generatore ai livelli 1 e 3.
- **Stato**: aperto.

## Difetti di gravità B

### D01-03 — La giusta è spesso l'opzione più simile a tutte le altre (B)

- **Dove**: livello 4, quasi tutto il Volume 1; alcune scelte multiple dei livelli 1-3.
- **Che cosa si vede**: scegliendo sempre l'opzione che ha più pezzi in comune con le altre, senza leggere la domanda, si indovina il 36% dei quesiti di livello 4 (a caso: 20%). Nelle 200 simulazioni: 38% giuste, in media **5,6 punti su 25** (a caso: 0). Per area: funzioni 59%, geometria 46%, algebra 38%, logica 29%, trigonometria 28%, statistica 24%, aritmetica 21%.
- **Perché è sbagliato**: ogni sbagliata è la giusta con un solo errore, quindi la giusta sta «in mezzo». In parte è inevitabile e succede anche nei test veri, ma sopra il 50% il quesito si risolve senza matematica.
- **Diffusione**: sopra il 50% al livello 4: V1.M15.A03 82%, M12.A10 78%, M09.A06 78%, M04.A09 72%, M06.A06 72%, M07.A04 68%, M07.A05 63%, M15.A02 62%, M08.A02 60%, M12.A04 60%, M11.A11 59%, M12.A06 58%, M05.A08 57%, M09.A04 57%, M04.A08 54%, M08.A09 52%. Ai livelli 1-3: M01.A07 livello 1 e M07.A02 livello 1 **100%**, M01.A09 livello 1 78%, M02.A03 63-72%, M01.A06 livello 3 68%.
- **Stato**: aperto. La chat 10 confronti queste percentuali con i quesiti veri.

### D01-04 — V1.M15.A09: negli intervalli la giusta è sempre allo stesso posto (B)

- **Dove**: V1.M15.A09, livello 4 (sta in ogni simulazione). Semi 1001, 1002, 1003, 1004.
- **Che cosa si vede**: «Detto α l'angolo…, si ha:» con quattro intervalli: la giusta è sempre «α < 30°» (231 volte) o «α ≥ 60°» (245 volte), mai i due intervalli centrali. Con «un angolo di 1 radiante» la giusta è sempre il secondo intervallo: r/2 < d < r√2/2 (190 su 190) oppure r√2/2 < h < r√3/2 (163 su 163).
- **Perché è sbagliato**: dopo due o tre esercizi si risponde senza fare i conti. La decisione 338 di `STATO.md` lo lasciava «da guardare».
- **Diffusione**: l'83% del livello.
- **Stato**: aperto.

### D01-05 — «Non si può dire» quasi mai giusta (B)

- **Dove**: livello 4 di 10 generatori. In quanti esercizi compare, sempre sbagliata: V1.M15.A05 (tutti), M15.A07 69%, M15.A04 62%, M10.A13 56%, M11.A05 48%, M08.A09 25%, M11.A04 23%, M11.A11 18%, M15.A09 17%, M13.A07 16%. In M15.A09 anche «è notte» (45%) è sempre sbagliata.
- **Perché è sbagliato**: si impara a scartarla e restano quattro opzioni. È a volte giusta solo in M15.A06 e M08.A06 (30% circa), dove infatti funziona.
- **Diffusione**: più generatori. Le decisioni 314, 339, 353, 380, 387 e 394 lo sapevano caso per caso; l'effetto complessivo no.
- **Stato**: aperto.

### D01-06 — Opzioni sempre giuste o sempre sbagliate per la loro forma (B)

- **Dove e quanto** (1000 semi per livello).
  - **Mai giuste**: ∅ in V1.M09.A06 (76% degli esercizi), M06.A07 (44%), M09.A02 (28%), M06.A06 (27%), M06.A03 (26%); ℝ in M06.A07 (70%) e M09.A07 (23%); «un solo valore» in M05.A07 (oltre 80%), M12.A04 (50-60%), M07.A05 e M12.A06 (25%); «due soluzioni reali, tutte e due positive» in M05.A04 (33%); «per ogni valore di k» in M15.A10 (22%).
  - **Sempre giuste**: `x²/25` e simili in M09.A04 (19%); «tre: (±√13; 6) e (0; −7)» in M12.A10 (12%); `(−∞; k)` in M07.A05 (12%); «del 100/3 %, cioè circa il 33,3%» in M15.A04 (20%: è l'unica con il «circa»).
  - **Livelli 1-3**: in M01.A05 «necessaria e sufficiente» e «né necessaria né sufficiente» ci sono sempre e non sono mai giuste, quindi si sceglie tra due; in M11.A03 livello 1 «Non necessariamente» non è mai giusta, al livello 3 non lo sono mai il primo e il terzo criterio; in M07.A02 «Determinato per ogni valore di k» c'è sempre e non è mai giusta.
- **Perché è sbagliato**: `REGOLE.md` chiede che ∅ e ℝ a volte siano giusti. In M01.A05 si perde proprio il caso «se e solo se».
- **Stato**: aperto.

### D01-07 — Solidi e rombi simili con misure impossibili (B)

- **Dove**: V1.M11.A05, livello 3 «superfici → volume» (327 semi su 1000 oltre ai cubi: 1000, 1004, 1006); livello 2, rombi (59 su 1000: 1004, 1048, 1049).
- **Che cosa si vede**: seme 1000: due cilindri con superfici 9 e 4, volume del primo 27. Seme 1004: rombo di lato 5 e area 125.
- **Perché è sbagliato**: con superficie 9 nessun solido supera il volume 2,54 (quello della sfera); un rombo di lato 5 ha area al più 25. La risposta con i rapporti torna lo stesso, per questo è B e non A.
- **Diffusione**: tutti gli esercizi di quel tipo del livello 3.
- **Stato**: aperto.

### D01-08 — Tra i valori in ordine, la giusta è sempre allo stesso posto (B)

- **Dove**: livello 4, una quarantina di forme di domanda in 15 generatori. Le più nette: V1.M10.A09 «Quante soluzioni ha…» sempre la quarta su cinque (495 su 495); M11.A04 altezza relativa all'ipotenusa sempre la seconda (344 su 344); M11.A07 pezzo di corona circolare sempre la terza (248 su 248); M12.A06 «una sola tangente» seconda; M14.A04 somma dei quadrati quarta; M11.A11 rotazioni terza; M15.A08 figure in un semicerchio seconda; M15.A05 «arriva una persona» sempre la più grande; M15.A07 «esattamente uno» terza; M10.A12 triangolo isoscele, perimetro, quarta. Al 95-97%: M03.A10 «il p% del q%» terza, M03.A04 «il numero è uguale a» seconda.
- **Perché è sbagliato**: `REGOLE.md` chiede di controllarlo; gli errori previsti sbagliano sempre dalla stessa parte. Pesa meno di D01-04 perché le opzioni si mostrano mescolate e bisogna accorgersene.
- **Stato**: aperto.

### D01-09 — «Quale è il maggiore?»: è sempre il decimale più corto (B)

- **Dove**: V1.M02.A08, livelli 1, 2 e 3. Semi 1000, 1001, 1002.
- **Che cosa si vede**: «Quale di questi numeri è il maggiore: 0,51, 0,533, 0,6, 16/29?». Giusta 0,6.
- **Perché è sbagliato**: la giusta è sempre l'unico decimale con una cifra dopo la virgola (100% ai livelli 1 e 2, 85% al 3), e si chiede sempre il maggiore: frazioni e radici non sono mai giuste. Serviva a smascherare chi crede che «più cifre = più grande», ma insegna la regola opposta, falsa anche lei.
- **Diffusione**: tutto il generatore.
- **Stato**: aperto.

### D01-10 — Tipi di esercizio scritti ma che non escono mai (B)

- **Dove**: 0 volte su 1000 semi: V1.M03.A05 livello 3 (prodotto di radici), M04.A02 livello 3 (tre binomi), M05.A07 livello 2 (|A| + c = d), M09.A03 livello 3 (logaritmi uno dentro l'altro), M09.A06 livello 3 (due soluzioni da scartare), M10.A10 livello 3 (equazioni omogenee e quelle che si riportano al seno: resta solo l'angolo aggiunto), M11.A05 livello 3 (dalle aree al lato). Quasi mai: M08.A01 livello 3 (cubica, 4% invece di 25%), M05.A06 livello 3 (nessuna soluzione buona, 5% invece di 25%), M05.A01 livello 3 (casi speciali, 7% invece di 20%), M02.A09 livello 1 (da dieci a due, 7% invece di 33%), M05.A02 livello 1 (pure, 9% invece di 25%), M11.A11 livello 4 (acqua, 10% invece di 50%).
- **Perché è sbagliato**: Andrea non incontra mai quei casi, anche se `STATO.md` e i commenti dicono che ci sono. Causa comune: quella forma produce meno di tre sbagliate diverse, e il generatore ne estrae in silenzio un'altra.
- **Stato**: aperto.

### D01-11 — Livelli 4 non più difficili del 3 (B)

- **Dove**: V1.M15.A10 livello 4 (22%: semi 1002, 1003): «Il resto della divisione di P(x) per x + 1 è 4. Allora k vale» è lo stesso esercizio del suo livello 2 e del livello 4 di M04.A05. V1.M04.A09 livello 4 (39%: seme 1001): le stesse frazioni dei livelli 1 e 2, con in più le condizioni. V1.M06.A03 livello 4 (pochi, 2%: semi 1001, 1023, 1024): «x² < 3x», da livello 1.
- **Perché è sbagliato**: M15 è il modulo dei quesiti composti; il livello 4 deve valere un quesito del TOL.
- **Stato**: aperto.

### D01-12 — «A, a meno che B» con frasi contrarie al buon senso (B)

- **Dove**: V1.M01.A09 livello 2, un terzo degli esercizi. Semi 1072, 1057, 1078, 1033.
- **Che cosa si vede**: «La pianta cresce, a meno che la pianta riceva acqua»; «Anna supera l'esame, a meno che Anna studi»; «La lampadina si accende, a meno che ci sia corrente».
- **Perché è sbagliato**: la logica torna, ma quasi tutte le 18 frasi dicono il contrario del vero (fa eccezione «Esco, a meno che piova»): chi ragiona sul significato sbaglia, chi impara il significato di «a meno che» si confonde. Manca anche il «non» che l'italiano comune ci mette («a meno che non piova»).
- **Diffusione**: 333 semi su 1000 del livello.
- **Stato**: aperto.

### D01-13 — Simulazione: sei abilità ci sono in tutte le prove (B)

- **Dove**: simulazione del TOL, 200 prove. V1.M15.A01, A02, A03, A04, A08 e A09 nel 100% delle prove; A06 80%, A10 78%, A07 69%, A05 62%.
- **Perché è sbagliato**: in Funzioni due posti su quattro sono sempre gli stessi (domini e disequazioni composte). Il «Problema noto» di `STATO.md` parla solo di Logica e Geometria. Sommato a D01-03 e D01-04, i quesiti che si riconoscono meglio sono proprio quelli che tornano ogni volta. Causa: il primo quesito di ogni area viene dai composti, e ogni area ne ha uno o due.
- **Stato**: aperto.

### D01-14 — Due esercizi quasi uguali che il controllo non vede (B)

- **Dove**: V1.M09.A02 livello 2: «4^x − 5·2^x + 4 = 0» esce nel 7% dei semi, altre tre equazioni nel 6% circa. Nelle simulazioni: «Il dominio di f(x) = … è:» esce due volte nella stessa prova, da V1.M08.A02 e da V1.M15.A02, in 57 prove su 200.
- **Perché è sbagliato**: il limite di `REGOLE.md` è il 4%. La verifica automatica non se ne accorge perché conta {0; 2} e {2; 0} come due esercizi diversi. Negli altri generatori il limite tiene.
- **Stato**: aperto.

### D01-15 — I test non guardano passaggi, indizi e gran parte dei testi (B)

- **Come si è provato**: 22 errori realistici introdotti uno alla volta in una copia del repository, mai salvati. Per ognuno: test del generatore, semi congelati, controllo dei tipi.

| Tipo di errore | Provati | Scoperti | Passati inosservati |
| --- | --- | --- | --- |
| Risposta giusta sbagliata (estremo incluso, formula, mediana) | 3 | 3 | — |
| Passaggi di soluzione (segno, formula, conto intermedio) | 6 | 0 | P(A∪B) con il segno sbagliato (V1.M13.A05), superficie senza il 2 (M11.A10), sen² = 1 + cos² (M10.A02), direttrice con il segno opposto (M12.A07), varianza con il più (M14.A04), termine spostato senza cambiare segno (M08.A05) |
| Indizi (regola falsa, risposta svelata) | 2 | 0 | «aumento del p% = per 1 − p/100» (M03.A10), secondo indizio con il risultato (M12.A08) |
| Testo della domanda (verbo, dati scambiati, parola) | 5 | 3 | «A è necessaria per B» capovolta (M01.A09), media sbagliata (M15.A05) |
| Codice o valore di una sbagliata | 2 | 0 | codici di due errori scambiati (M11.A07), valore che nessun errore dà (M07.A06) |
| Composti: punto in cui nasce l'errore | 2 | 2 | — |
| Opzioni non mescolate, simulazione senza composti | 2 | 2 | — |

- **Riprova**: 11 dei 12 errori sfuggiti, messi tutti insieme (manca solo l'indizio con il risultato, provato da solo), passano anche i 69 file di test che non sono di un singolo generatore (1678 test). Non li vede nessun test.
- **Come leggerla**: la risposta giusta è ben protetta. I tre testi scoperti lo sono stati **solo** dai semi congelati, che confrontano con il testo di ieri: se l'errore c'era già quando sono stati congelati, o se la forma non è tra i due semi del livello, nessuno lo vede. Passaggi, indizi e spiegazione degli errori non li controlla nessun test: è così che D01-02 è arrivato fin qui.
- **Altri punti ciechi, dimostrati dai difetti qui sopra**: dati del problema in contraddizione tra loro (D01-01), forme che non escono mai (D01-10), ripetizioni nascoste (D01-14), forma e posto delle opzioni (D01-03, 04, 06, 08), italiano (difetti C). `npm run setaccio` ora copre gli ultimi quattro.
- **Stato**: aperto.

### D01-16 — «Non necessariamente» quando i triangoli sono di sicuro non congruenti (B)

- **Dove**: V1.M11.A03 livello 3, 242 semi su 1000 (1001).
- **Che cosa si vede**: LMN con LM = 15 e angoli 70° in L, 35° in M; RST con ST = 15 e angoli 70° in R, 35° in S. «I due triangoli sono congruenti?» Giusta: «Non necessariamente: con questi dati nessun criterio si applica»; nel passaggio: «in generale, dimensioni diverse».
- **Perché è sbagliato**: gli angoli sono gli stessi (70°, 35°, 75°), ma il lato di 15 sta davanti all'angolo di 75° nel primo e davanti a quello di 70° nel secondo. Hanno la stessa forma e misure diverse: **non** sono congruenti, senza «forse» (ricalcolato per tutti e 242). La risposta più precisa, «no», tra le opzioni non c'è. Resta la scelta migliore tra le quattro, per questo non è A. Al livello 2, con due lati e un angolo non compreso, «non necessariamente» invece è esatto.
- **Diffusione**: un quarto del livello 3.
- **Stato**: aperto.

## Difetti di gravità C

Le percentuali sono su 1000 semi del livello. Tutti aperti.

| Codice | Dove | Che cosa si vede | Quanto |
| --- | --- | --- | --- |
| D01-17 | V1.M14.A01 e M14.A02, livelli 1-3 | «Quanti famiglie hanno…», «Quanti persone hanno…» nella domanda (M14.A01 semi 1005, 1007, 1001); «I persone che hanno letto…» nei passaggi | domanda: A01 18%, 23%, 12%; A02 7%, 25%, 11% |
| D01-18 | V1.M10.A12 livello 2 (1003) | «Quanto è lungo l'ipotenusa» | 49% |
| D01-19 | V1.M08.A09 livello 3 (1001) e V1.M05.A04 livello 4, passaggi (1003) | «l'equazione ha nessuna soluzione» | 15%, 17% |
| D01-20 | V1.M07.A06 livelli 2 (1000) e 3; V1.M03.A10 livello 1; V1.M13.A03 livello 3 (1006); V1.M15.A05 livello 3 (1158); passaggi di V1.M15.A01 e M15.A09 livello 2 | articolo davanti ai numeri: «il 1%», «il 80%», «i 11 rimasti», «i 8 della seconda squadra» | 34% in M07.A06 livello 2, altrove 1-17% |
| D01-21 | V1.M14.A01, M14.A02, M14.A05, M07.A02, M03.A08, M10.A01 livello 4, M13.A04 | «1 figli», «1 libri», «1 punti», «è 1 volte», «di 1 posti», «1 radianti sono» | 1-24% |
| D01-22 | V1.M15.A07 livello 4 (1335, 1362, 1411) | «bandierina biancha», «perlina biancha» | 0,5% |
| D01-23 | V1.M13.A07 livelli 1-3 (1000); V1.M14.A02 livelli 2-3 (1009) | «la macchina A ne produce i 1/5», «gli altri 1/10»; «Quanti studenti hanno almeno 5 minuti?» | 22%, 8%, 33%; 24%, 11% |
| D01-24 | V1.M07.A06 livello 3 (1504) | prezzi al contrario: tablet 60 euro e custodia 180, casco più caro della bicicletta | metà degli esercizi con quegli oggetti |
| D01-25 | V1.M13.A05 livelli 2-3, M13.A06 livello 2, M13.A07 | risultati come 9025/14641 o 40951/100000 da scrivere a mano | 7-28% |
| D01-26 | V1.M11.A05 livello 3 | «un lato» di un cono o di un cilindro; «lato» di un cubo invece di «spigolo» | 24% |
| D01-27 | passaggi di V1.M04.A05 livello 3 (1002), M07.A06 livelli 1-2 (1000), M08.A05, M08.A06, M08.A07 livello 1, M12.A02 livello 1; M08.A06 livelli 2-3 (1003); M09.A02 livelli 2-3 (1000, 1001) | «−1k», «1x», «−1y»; due segni di fila: «x₂ + x₁ − −2»; spazio prima della virgola o della parentesi | 37%, 30%, 8-14%; 16% e 8%; 28-50% |
| D01-28 | V1.M10.A01 livello 4 (1008) | «Un angolo di 1 radiante misura circa»: l'indizio 2 dice «un radiante è poco meno di 60°», e tra le opzioni c'è un solo valore così (57°) | 1,6% |

## Sospetti non risolti

- V1.M15.A03, M15.A07 e M15.A08 livello 5: meno passaggi del livello 4. Può voler dire che sono più facili, o solo che i passaggi sono più lunghi.
- V1.M10.A06 livello 4 «sen β = −cos α» e V1.M15.A01 livello 4 «√(x²) = x»: compaiono nel 22-26% e non sono mai giuste, ma sono errori tipici e una alla volta sono buone opzioni.
- Un programma addestrato solo sulla forma delle opzioni indovina molto più del 36% di D01-03, in qualche generatore oltre l'80%. È un limite teorico, non qualcosa che una persona farebbe.

## Numeri di partenza per la chat 13

`npm run setaccio`, 300 semi per livello dal 1000 e 200 prove (circa 5 minuti), 153 sospetti:

| Sospetto | Quanti |
| --- | --- |
| italiano | 31 |
| forma che non esce mai | 8 |
| forma che esce di rado | 8 |
| opzione mai giusta | 50 |
| opzione quasi sempre giusta | 18 |
| più simile alle altre | 31 |
| posto fisso tra i numeri in ordine | 6 |
| stesso esercizio troppo spesso | 1 |

Nelle simulazioni: sei abilità in ogni prova; 5,5 punti su 25 a chi sceglie l'opzione più simile alle altre.

I sospetti del setaccio non sono difetti: molti sono voluti (per esempio la contronominale sempre giusta in V1.M01.A06). Dopo le correzioni devono scendere a zero «forma che non esce mai» e «italiano», e i punti di chi sceglie l'opzione più simile devono avvicinarsi a quelli dei test veri (chat 10).
