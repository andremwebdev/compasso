# Controllo generale, riepilogo dei difetti

Stato: **finito** (chat 11, 25 dicembre 2026); **difetti di gravità B corretti** (chat 12, 27 dicembre 2026). Raccoglie i dieci file `parte-01.md` … `parte-10.md`, tutti finiti, e i difetti trovati da Andrea. Qui c'è una riga per difetto; i dettagli (semi, citazioni, conti) restano nel file della sua parte, sotto lo stesso codice. Lo stato aggiornato è quello di questo file: nelle parti resta «aperto», com'era quando sono state scritte.

| Gravità | Righe | Corrette | Restano |
| --- | --- | --- | --- |
| **A** | 46 | 46 | **0** |
| **B** | 93 | 88 | **5**, che aspettano una risposta di Andrea (domande 4, 5, 6, 7, 8) |
| **C** | 82 | 4 | **78** (1 aspetta una risposta di Andrea) |

Restano alla chat 13 (C), con le correzioni che le risposte di Andrea sbloccano. Le otto domande sono in fondo; nelle domande 2, 3 e 5 i numeri sono quelli dopo le correzioni della chat 12.

## Come si legge

- **Una riga per difetto, senza doppioni.** Se lo stesso difetto è stato trovato da più chat, i codici stanno tutti nella stessa riga e il primo è quello principale. Un codice compare una volta sola (lo controlla `test/contenuti/riepilogo.test.ts`).
- **Gravità rivista.** Le dieci chat hanno usato la scala di `docs/CONTROLLO.md` in modo un po' diverso l'una dall'altra. Qui vale per tutti la stessa regola, e chi è cambiato lo dice («era B»):
  - **A**: una frase, una regola, un indizio o un passaggio che, **così com'è scritto in quel punto, è falso** e porta chi lo segue a un risultato sbagliato; una **risposta giusta contata come errore**; **progressi persi**;
  - **B**: confonde, insegna male, parla di un altro caso, manca una spiegazione, opzione che si scarta senza sapere niente;
  - **C**: estetica e lingua.
- **Causa**: i codici K sono spiegati nella tabella qui sotto. Correggere la causa vale più che correggere una riga.
- **Stato**: aperto · corretto (con il commit) · aspetta Andrea (c'è una domanda) · non riprodotto.

## Cause comuni

| Causa | Che cosa succede | Difetti |
| --- | --- | --- |
| **K1** Archivio | l'errore di lettura o di scrittura non arriva all'app, che va avanti come se fosse salvato | D08-01, 02, 03, 05, 16 |
| **K2** Due schede | ogni scheda riscrive quello che ricordava all'apertura | D08-06, 09 |
| **K3** Data | la data si legge quando la schermata si disegna, non quando si tocca | D08-04, 07 |
| **K4** Scritture | un modo normale di scrivere la risposta non è capito, o è letto in un altro modo | D03-05, 06, 07, 18, D02-17 (ultimo punto), 18, 30, 31, D04-12, 21, 27 |
| **K5** Dimostrazioni | «Riordina» conosce un ordine solo; versioni «sbagliate» che in quel punto sono vere | D05-01, 08, D06-25, 26, D07-01 |
| **K6** Dati impossibili | i numeri si estraggono senza controllare che la figura o la situazione esista | D01-01, 07, 16, 24, D02-06, D04-01, 10, 22, 28 |
| **K7** Due letture | il testo ammette due risposte, l'app ne accetta una | D02-25, D03-08, D04-09, 18, D05-09, D10-07 |
| **K8** Regola del caso particolare | una regola vera nell'esempio è scritta come se valesse sempre | D05-03, 06, 07, 12, 13, 14, 17, 18, 19, 20, D06-01, 02, 04, 10, 13, 18, 22, D07-04, 10, 11 |
| **K9** Passaggi | una frase dei passaggi, scritta per una forma, esce anche nelle altre | D01-02, D02-02, 11, 19, 22, 23, 24, 27, D03-09, 12, 14, 23, 24, 27, D04-11, 14, 17, 24 |
| **K10** Indizi | gli indizi sono uno per generatore o per livello, non per forma | D01-28, D02-03, 04, 10, 32, 34, D03-02, 22, 28, D04-15, 25, 30, D05-10 |
| **K11** Spiegazione unica | il catalogo ha un solo testo per codice di errore, scritto per il caso più frequente | D02-15, D03-13, 21, D04-03 |
| **K12** Errori previsti | l'errore tipico manca, ha il nome di un altro, o è calcolato per un'altra strada | D02-17, 21, 28, D03-01, 03, 10, 16, 19, 20, D04-02, 04, 31, 32 |
| **K13** Forma non controllata | la domanda ricopiata, o il conto lasciato a metà, vale come risposta | D02-09, D03-15 |
| **K14** Forme sostituite | se una forma non dà abbastanza sbagliate, il generatore ne estrae in silenzio un'altra | D01-10, D02-29 |
| **K15** Opzioni che si riconoscono | ogni sbagliata è la giusta con un solo cambiamento; certe forme sono sempre giuste o mai | D01-03, 04, 05, 06, 08, 09, D03-25, D10-04, 05 |
| **K16** Frasi contro il buon senso | la forma logica torna, il fatto è falso | D01-12, D02-01, 07 |
| **K17** Lezioni prima del livello 4 | il livello 4 è stato aggiunto a lezioni già scritte, e chiede idee che non ci sono | D05-04, 05, D06-03, 05, 08, 11, 14, 16, 17, 19, 20, 21, D07-03, 07, 12, 14, 16 |
| **K18** Definizioni nascoste | l'app non mostra i blocchi `glossario` dentro la lezione | D05-02, D06-12, D07-02 |
| **K19** Pulizia delle formule | «x = 4, cioè x = 4», «1x», «− −2»: manca una pulizia comune | D01-27, D02-05, 12, 20, 26, 33, D03-04, 11, 17, D04-06, 08, 16, 26, 29 |
| **K20** Articoli e numeri | «il 1%», «1 figli», «I persone» | D01-17, 18, 19, 20, 21, 22, 23, D03-29, D04-05, 19, 23 |
| **K21** Oggi propone cose mai studiate | la regola «solo dopo la lezione» vale solo per i composti | D09-01, 05 |
| **K22** Quando torna il ripasso | flashcard e abilità non tornano quando dice la specifica | D09-02, 08, 09, 10, 13 |
| **K23** Composizione della simulazione | escono solo i livelli 4, e i composti per primi | D01-13, 14, D10-01, 02, 03 |
| **K24** Testo semplice o senza stile | l'app non applica lo stile a tabelle, titoli e note | D05-25, D06-27, D08-10, 11, 18, 22 |

## Gravità A

### Progressi e dati

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| D08-01 | ogni schermata che salva | se il telefono chiude l'archivio mentre l'app è aperta, la risposta si perde e l'app si blocca, senza dirlo | K1 | corretto (18e29cc) |
| D08-02 | ogni salvataggio | memoria piena: niente viene salvato e l'app non lo dice | K1 | corretto (18e29cc) |
| D08-03 | apertura dell'app | se l'archivio non si apre una volta, app vuota, e le risposte di quella volta finiscono in un secondo archivio che poi non si vede più | K1 | corretto (e955a28) |
| D08-04 | Oggi | la sessione che passa la mezzanotte si perde | K3 | corretto (fd1d2c8) |
| D08-05 | Tu → Backup | un file di backup rovinato cancella i dati del telefono, e a volte l'app non si apre più | K1 | corretto (3500661) |
| D08-06 | la stessa lezione in due schede | una lezione completata torna «da finire» | K2 | corretto (c1923b1) |
| D08-09 | la simulazione in due schede | una prova già consegnata viene riscritta con zero punti | K2 | corretto (1994f12) |
| DA-01 (Andrea) | Esercizi | se si esce dagli esercizi, anche per sbaglio, la serie in corso si perde | — | corretto (4dc9683) |

### Risposte giuste contate come errori

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| D01-01 | V1.M11.A05, livelli 2 e 3 | cubi con lato e volume che non vanno insieme: chi parte dal volume trova un altro numero | K6 | corretto (2144a8c) |
| D02-21 | V1.M04.A08, livello 3 | un mcm giusto è rifiutato per il verso di un fattore, (5 − x) al posto di (x − 5) | K12 | corretto (19bd82b) |
| D03-05 | risposte sopra il mille, dal PC | «12.000» è letto come 12 | K4 | corretto (4670597) |
| D03-06 | V1.M08.A02 livello 1, A04 livello 3; V1.M04.A09, A10 | «x ≠ ±6» è contato come ℝ, con l'accusa di aver dimenticato il denominatore | K4 | corretto (6b94b30) |
| D03-18 | V1.M10.A12, A13, A05 | «Quanto misura β in gradi?»: `30` è sbagliato perché manca il simbolo | K4 | corretto (937e2f0) |
| D04-01 | V1.M11.A03, livello 3 | «Non necessariamente», ma i triangoli sono di sicuro congruenti | K6 | corretto (0a84d7b) |
| D04-27 | V1.M15.A07, livelli 3 e 5 | il testo dice «come frazione o come decimale», ma 0,875 è rifiutato | K4 | corretto (937e2f0) |
| D05-01, D06-25, D07-01 | «Riordina» in sei dimostrazioni: V1.M02.T03, V1.M04.T02, V1.M05.T04, V1.M08.T02, V1.M11.T15, V1.M13.T09 | l'ordine giusto non è uno solo, ma l'app accetta solo quello della lezione | K5 | corretto (bed6be5) |
| D02-18, D04-21 (era B) | V1.M03.A10; V1.M14.A01, A02; V1.M15.A04, A07; dal PC | `2,5%` al posto di `2,5` conta come errore, a volte come «percentuale applicata male» | K4 | corretto (937e2f0) |
| D02-31, D03-07 (era B) | ogni risposta «insieme» | `ℝ ∖ {4}`, come insegna la lezione, non è accettato e il messaggio dice una cosa falsa; `{-4,6}` è letto −4,6 e conta come errore | K4 | corretto (9c4e651) |
| D03-08 (era B) | V1.M08.A08, livello 3 | «In quale punto va P?» ha due risposte giuste, l'app ne accetta una | K7 | corretto (9e24d9e) |
| D04-09 (era B) | V1.M12.A10, livello 1 | «5x² + 5y² = 8 è un'ellisse»: vero per la lezione, falso per l'esercizio | K7 | corretto (d54b1c4) |
| D04-18 (era B) | V1.M13.A02, livello 4 | «con qualcuno che possa guidare»: non dice dove, e alla lettera è giusta un'altra opzione | K7 | corretto (dcb373a) |
| D05-08, D06-26 (era B) | «Trova lo sbagliato» e «Completa»: V1.M01.T04, V1.M02.T01, V1.M08.T01, V1.M08.T03 | cinque passaggi dati per sbagliati che in quel punto sono veri | K5 | corretto (a119612) |
| D05-09 (era B) | V1.M04.L04, L05, domande lampo | due domande con più di una risposta difendibile | K7 | corretto (a3f32b1) |

### Frasi, regole e passaggi falsi

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| D01-02 | V1.M13.A05, livelli 1 e 3, passaggi | catena di uguaglianze false: «10/40 = 1/4 + 4/40 = …» | K9 | corretto (017134d) |
| D02-02 | V1.M01.A07, livello 4, passaggi | la regola per negare con «nessuno» è scritta al contrario | K9 | corretto (069f419) |
| D02-22 | V1.M04.A09, livello 3, passaggi | «il denominatore non si annulla mai», e invece si annulla | K9 | corretto (aae9bd1) |
| D02-27 | V1.M05.A06, livelli 2 e 3, passaggi | la verifica «nell'equazione di partenza» usa un'altra equazione | K9 | corretto (e47b895) |
| D06-01 | V1.M06.L03, riquadro; L02, riga 172 | il riquadro sullo zero doppio dice negativo dove è positivo | K8 | corretto (a7bf1f6) |
| D06-02 | V1.M06.L03 | «un fattore che non si annulla mai si può togliere»: falso se è sempre negativo | K8 | corretto (33fd7da) |
| D06-10 | V1.M08.L02, riepilogo, riquadro, flashcard F03 | «radice al denominatore: radicando > 0»: falso se la radice non è da sola | K8 | corretto (392e785) |
| D02-10, D05-10 (era B) | V1.M02.A07, indizio; V1.M02.L06 | le cifre di un irrazionale «non si ripetono mai»: si ripetono, non c'è un periodo | K10 | corretto (f1de452) |
| D03-02, D06-04 (era B) | V1.M06.A06, indizio; V1.M06.L06 | con ≤ si perde il punto in cui radicando e secondo membro valgono zero | K8, K10 | corretto (879a6c5) |
| D03-12 (era B) | V1.M09.A06 livello 2, A07 livello 3, A01, passaggi | «log₂(x − 4)(x − 7)» senza parentesi vuol dire un'altra cosa | K9 | corretto (9c52022) |
| D03-21 (era B) | V1.M10.A09, A10, A01, spiegazione dell'errore | «l'altra soluzione è π − x₁»: per il coseno è falso | K11 | corretto (44a7b27) |
| D03-22 (era B) | V1.M10.A10 livello 1, indizio | «scarta i valori fuori da [−1; 1]» anche con la tangente | K10 | corretto (8a2de33) |
| D03-23 (era B) | V1.M10.A10 livelli 1 e 2, passaggi | «Da tan² x = 1» quando l'equazione è tan² 2x = 1 | K9 | corretto (8a2de33) |
| D03-27 (era B) | V1.M07.A05, livelli 1-3, passaggi | «portando l'altro termine a destra con il segno cambiato», ma il segno non cambia | K9 | corretto (96a8bc7) |
| D03-28 (era B) | V1.M08.A09, livello 4, indizio | «il grafico della radice non va mai sotto l'asse x», ma nell'equazione c'è −√x | K10 | corretto (cbc823b) |
| D04-11 (era B) | V1.M12.A04, livelli 2 e 3, passaggi | «si porta tutto a sinistra, y cambia segno»: è la regola del trasporto al contrario | K9 | corretto (ee6ed33) |
| D04-17 (era B) | V1.M13.A01, livello 3, passaggi | «poi ogni cifra ha una possibilità in meno», ma il conto è 9 · 9 · 8 | K9 | corretto (c3c7e34) |
| D05-06 (era B) | V1.M04.L06, L07, flashcard F07 | «una somma di quadrati non si scompone», «il falso quadrato non si scompone»: non sempre | K8 | corretto (fc275c1) |
| D05-07 (era B) | V1.M03.L07, flashcard F11 | il metodo di stima a volte dà un ordine di grandezza che l'esercizio rifiuta | K8 | corretto (3d3de52) |
| D06-22 (era B) | V1.M10.L03, riquadro | «seno e coseno hanno segni opposti» nel I e nel III quadrante | K8 | corretto (e67a169) |
| D07-04 (era B) | V1.M11.L03, riquadro e flashcard F03 | «non ci sono altri criteri»: ce n'è uno, e L06 lo usa | K8 | corretto (6f5c485) |
| D07-11 (era B) | V1.M13.L01, riepilogo | «si comincia dalla tappa con più vincoli»: con i numeri pari dà un risultato sbagliato | K8 | corretto (2506fd1) |
| D07-09, primo punto (era C) | V1.M12.L01, flashcard F02 | baricentro: «le medie delle coordinate dei tre vertici, divise per 3» divide due volte | — | corretto (0aa70a4) |

## Gravità B

In grassetto quelli da cui conviene partire: toccano molti esercizi o la simulazione.

### Trovati da Andrea

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| DA-02 | Esercizi → Ripasso misto | la difficoltà 5 si sceglie solo qui, servono due moduli, ma ad averla è solo V1.M15: il secondo modulo non serve a niente | — | corretto (dac902c) |
| DA-03 | Teoria → Glossario | mancano i simboli (⊂, ∪, ∈…); manca una barra di ricerca | — | corretto (231b92a) |
| D08-12, DA-04 | lezioni, flashcard, dimostrazioni, soluzioni | teoremi e definizioni sottolineati che, toccati, non aprono niente (149 su 630) | — | corretto (2e7edb3) |
| DA-05 | Teoria | manca un posto dove rileggere le dimostrazioni già complete | — | corretto (05e500b) |

### Simulazione del TOL

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| **D01-03, D10-04** | livello 4, quasi tutto | scegliendo solo dalla forma delle opzioni si prendono 14,5 punti su 25 | K15 | corretto (66d38e1) |
| **D01-13, D10-01** | simulazione | sei abilità in ogni prova; 15 quesiti su 25 sono dello stesso tipo della prova prima | K23 | corretto (7a8a010): tra due prove di fila tornano 4 tipi, prima 15; nei due test ufficiali sono 6 |
| **D10-02** | simulazione | metà dei generatori non entra mai | K23 | aspetta Andrea (domanda 5): ora entrano 74 generatori su 133, prima 67 (7a8a010) |
| D10-03 | simulazione | aree e tipi di domanda diversi dai due test ufficiali | K23 | aspetta Andrea (domande 4 e 5) |
| **D01-05** | livello 4 di 10 generatori | «Non si può dire» quasi mai giusta | K15 | corretto (a0a3ea1) |
| **D01-06, D03-25** | livello 4 di 15 generatori, più V1.M01.A05, V1.M11.A03, V1.M07.A02 | opzioni sempre giuste o mai giuste per la loro forma (∅, ℝ, numeri senza π) | K15 | corretto (a0a3ea1) |
| D01-04 | V1.M15.A09, livello 4 | negli intervalli la giusta è sempre allo stesso posto | K15 | corretto (66d38e1) |
| D01-08 | livello 4, 15 generatori | tra i valori in ordine la giusta è sempre allo stesso posto | K15 | corretto (66d38e1) |
| D10-05 | V1.M15.A01, livello 4 | \|b\| = b e √(b²) = b insieme: si scartano tutte e due | K15 | corretto (a0a3ea1) |
| D10-06 | domini, disequazioni, parametri | soluzioni scritte come intervalli, che al TOL non si usano | — | corretto (a0a3ea1) |
| D10-07 | V1.M01.A09, livello 4 | «a meno che» in un regolamento: due letture, tutte e due tra le opzioni | K7 | aspetta Andrea (domanda 7) |
| D01-11 | V1.M15.A10, V1.M04.A09, V1.M06.A03, livello 4 | livelli 4 non più difficili del 3 | — | corretto (a0a3ea1) |

### Risposte ed errori riconosciuti

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| **D02-09, D03-15** | V1.M02-M04, V1.M09, V1.M10 | ricopiare la domanda, o lasciare il conto a metà, vale come risposta giusta | K13 | corretto (66d38e1) |
| **D02-15, D03-13, D04-03** | circa 40 forme in tutti i moduli | la spiegazione dell'errore parla di un altro caso | K11 | corretto (a0a3ea1) |
| **D03-19** | V1.M10.A09, A10, livelli 1-3 | dimenticare «+ 2kπ» non è riconosciuto | K12 | corretto (a0a3ea1) |
| **D03-20, D04-04** | V1.M06, V1.M09-M15 | altri errori tipici non riconosciuti, o con il nome sbagliato | K12 | corretto (a0a3ea1) |
| D02-28, D03-01 | V1.M05.A01, V1.M06.A01, livello 3 | «0 · x = −13» letto x = −13 non è riconosciuto: l'app aspetta il numero di prima di togliere i denominatori | K12 | corretto (a0a3ea1) |
| D02-30, D04-12 | V1.M05, V1.M04.A04 e A05, V1.M12 | `1,25` al posto di 5/4 è rifiutato e il testo non dice che serve la frazione; `2(x+1)` al posto di 2x + 2 | K4 | aspetta Andrea (domanda 6) |
| D02-17 | V1.M03.A05, A06, V1.M04.A06, A09, V1.M02.A05, V1.M05 | l'app dà il nome sbagliato all'errore; `x = −4 e x = 6` è letto ∅ | K12, K4 | corretto (a0a3ea1) |
| D03-03 | V1.M06.A01, livelli 1-3 | verso girato scambiato per una divisione rovesciata, e viceversa | K12 | corretto (a0a3ea1) |
| D03-10 | V1.M08.A06, livello 4 | funzione pari trattata da dispari: spiegato un altro errore | K12 | corretto (a0a3ea1) |
| D04-02 | V1.M11.A04, livello 4 | l'opzione «ipotenusa trattata come un cateto» non viene da quell'errore | K12 | corretto (a0a3ea1) |

### Testi, passaggi e indizi

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| D01-07 | V1.M11.A05, livelli 2 e 3 | solidi e rombi simili con misure impossibili | K6 | corretto (2144a8c) |
| D01-09 | V1.M02.A08, livelli 1-3 | «Quale è il maggiore?»: è sempre il decimale più corto | K15 | corretto (a0a3ea1) |
| **D01-10** | 13 generatori | tipi di esercizio scritti ma che non escono mai, o quasi | K14 | corretto (a0a3ea1) |
| D01-12, D02-01 | V1.M01.A09, livelli 2 e 3 | frasi false o contrarie al buon senso date per vere | K16 | corretto (a0a3ea1) |
| D01-14 | V1.M09.A02 livello 2; simulazione | esercizi quasi uguali che il controllo non vede | K23 | corretto (7a8a010) |
| D01-15 | test | nessun test guarda passaggi, indizi e gran parte dei testi | — | corretto (a0a3ea1) |
| D01-16 | V1.M11.A03, livello 3 | «Non necessariamente» quando i triangoli sono di sicuro **non** congruenti | K6 | corretto (0a84d7b) |
| D02-03 | V1.M03.A08, A04, V1.M01.A08, V1.M02.A09 | indizi che parlano di un altro esercizio | K10 | corretto (a0a3ea1) |
| D02-11 | V1.M02.A08 | «in croce» con numeri che non si sa da dove vengono | K9 | corretto (a0a3ea1) |
| D02-19 (era C) | V1.M03.A10, livello 4 | 2/3 ≈ 0,666: troncato, non arrotondato | K9 | corretto (a0a3ea1) |
| D02-23 | V1.M04.A07, livello 3 | Ruffini dove la lezione insegna una strada più corta | K9 | corretto (a0a3ea1) |
| D02-24 | V1.M04.A10, A06 | il conto più importante non si vede | K9 | corretto (a0a3ea1) |
| D02-25 (era C) | V1.M04.A08, livello 4 | tra le opzioni c'è la giusta moltiplicata per un numero: il testo non dice quale MCD vale | K7 | corretto (a0a3ea1) |
| D02-29 | V1.M05.A01, A05, A06, A07, livello 3 | la risposta è quasi sempre «impossibile» | K14 | corretto (a0a3ea1) |
| D03-09 | V1.M08.A03 | «meno 4 f prende tutti i valori maggiori o uguali a −4» | K9 | corretto (a0a3ea1) |
| D03-14 | V1.M09.A07, livelli 1 e 2 | «il verso si inverte di nuovo», ma prima non si era invertito | K9 | corretto (a0a3ea1) |
| D03-24 | V1.M10.A10, A11, A06 | i passaggi si fermano prima del punto difficile | K9 | corretto (a0a3ea1) |
| D04-10 | V1.M12.A01, livello 3 | triangoli che non esistono: C coincide con B | K6 | corretto (a0a3ea1) |
| D04-14 (era C) | V1.M12.A07, livelli 1 e 2 | «la distanza dal vertice: −1/6»: una distanza negativa | K9 | corretto (a0a3ea1) |
| D04-22 | V1.M14.A05, livello 4 | età medie di 149 anni tra le opzioni | K6 | corretto (a0a3ea1) |
| D04-24 (era C) | V1.M14.A01, livello 4 | «100 − 80 = 20%»: uguaglianza falsa, mancano i simboli % | K9 | corretto (a0a3ea1) |

### Lezioni

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| **D05-02, D06-12, D07-02** | 16 lezioni, circa 30 termini | definizioni scritte nel file che l'app non mostra | K18 | corretto (5f6a41c) |
| **D05-04** | V1.M01-M05, 14 casi | quello che gli esercizi chiedono e le lezioni non mostrano | K17 | corretto (5f6a41c) |
| **D05-05, D06-11** | «quadrato perfetto», «mantissa», Δ/4, ℤ, ∄… | parole e simboli usati e mai spiegati prima | K17 | corretto (5f6a41c) |
| D05-03 | V1.M01.L08 | «a meno che **non** piova»: la lezione non avverte, e la sua regola dà il contrario | K8 | corretto (5f6a41c) |
| D05-11 | V1.M02.L01-L03, V1.M03.L03 | regole di base date senza il perché | — | corretto (5f6a41c) |
| D05-12 (era C) | V1.M02.L03 | Euclide, «l'ultimo resto diverso da 0»: con 48 e 12 non c'è | K8 | corretto (5f6a41c) |
| D05-14 (era C) | V1.M01.L03 | nel metodo manca un passo per tre insiemi | K8 | corretto (5f6a41c) |
| D05-18 (era C) | V1.M02.L05, teorema T05 | manca x > 0 | K8 | corretto (5f6a41c) |
| D05-23, D07-17 | V1.M02.L02, V1.M05.L01, V1.M06.L01, L04, V1.M07.L01, V1.M12.L02, L03, V1.M15.L01, L02, L04, L05 | lezioni molto più lunghe di quello che dichiarano | — | aspetta Andrea (domanda 8) |
| D05-25 | 19 riquadri «Attenzione» | il titolo del riquadro è la formula falsa | K24 | corretto (66d38e1) |
| D06-03 | V1.M06.L06 | la prima domanda arriva prima della spiegazione | K17 | corretto (5f6a41c) |
| **D06-05** | V1.M06.L03, L04 | punto isolato e divisione per un quadrato non spiegati | K17 | corretto (5f6a41c) |
| D06-06 | V1.M06.L04 | funzione, grafico e retta y = k usati prima di essere spiegati | — | corretto (5f6a41c) |
| D06-08 | V1.M07.L05 | metà del livello 4 dei sistemi di secondo grado non è spiegata | K17 | corretto (5f6a41c) |
| D06-13 | V1.M08.L09 | «da sotto passa a sopra, quindi si incontrano»: manca il motivo | K8 | corretto (5f6a41c) |
| D06-14 | V1.M08.L07, L09 | livello 4: tre tipi di domanda non preparati | K17 | corretto (5f6a41c) |
| D06-16 | V1.M09.L06, L07 | «ln² x» non è mai spiegato | K17 | corretto (5f6a41c) |
| D06-17 | V1.M09.L02, L07 | livello 4: due tipi di domanda non preparati | K17 | corretto (5f6a41c) |
| **D06-19** | V1.M10.L11 | disequazioni goniometriche: argomento 2x, t fuori da [−1; 1], punto da solo | K17 | corretto (5f6a41c) |
| D06-20 | V1.M10.A08, A05 | esercizi che chiedono cose delle lezioni dopo | K17 | corretto (5f6a41c) |
| D06-21 | V1.M10.L10 | l'angolo aggiunto: un solo esempio, con i coefficienti positivi | K17 | corretto (5f6a41c) |
| D06-18 (era C) | V1.M06.F03, V1.M09.F10, L01, L03, L04, L07 | due flashcard che si contraddicono («**solo** quando…»); altre piccole cose in V1.M09 | K8 | corretto (5f6a41c) |
| D07-03 | V1.M11.L05, L07, L11 | geometria, livello 4: idee non spiegate (corona circolare, tagli, volumi che non cambiano) | K17 | corretto (5f6a41c) |
| D07-05 | V1.M11.L07, L11 | area del cerchio, superficie del cono e della sfera: solo la formula | — | corretto (5f6a41c) |
| D07-07 | V1.M12.L02, L03, L05, L09 | geometria analitica, livello 4: idee non spiegate | K17 | corretto (5f6a41c) |
| D07-10 | V1.M13.L04-L07 | la probabilità è definita solo per esiti ugualmente probabili, ma si usa anche altrove | K8 | corretto (5f6a41c) |
| D07-12 | V1.M13.L02, L03, L05-L07 | calcolo combinatorio e probabilità: idee chieste e non spiegate | K17 | corretto (5f6a41c) |
| D07-14 | V1.M14.A04, livello 4 | chiede il teorema della lezione dopo | K17 | corretto (5f6a41c) |
| D07-16 | V1.M15.L01 | la lezione parla di numeri naturali, il livello 4 solo di numeri reali | K17 | corretto (5f6a41c) |

### App, Oggi e ripasso

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| **D09-01** | Oggi, «Punti deboli» e «Ripasso»; diario | esercizi su lezioni mai fatte: il 51% dei punti deboli | K21 | corretto (7a8a010) |
| **D09-02** | Oggi, «Ripasso» | una flashcard «Non la sapevo» torna dopo tre settimane, come una «Subito» | K22 | corretto (7a8a010) |
| **D09-03** | Oggi, finite le lezioni | ogni giorno gli stessi 13 esercizi nello stesso ordine | — | corretto (7a8a010) |
| D09-04 | Oggi, «Lezione nuova» | basta aprire una lezione per guardarla, e Oggi la mette davanti alle altre | — | corretto (7a8a010) |
| D09-05 | Oggi, «Esercizi sulla lezione» | esercizi su cose mai spiegate, dal primo giorno | K21 | corretto (7a8a010) |
| D09-06 | «Punti deboli», «Allenati su questo» | l'errore da allenare spesso in quell'esercizio non si può fare | — | corretto (7a8a010) |
| D09-07 | Oggi, «Ripasso» | la difficoltà non scende mai, neanche dopo cinque errori di fila | — | corretto (7a8a010) |
| D09-08 | ripasso delle abilità | sei risposte giuste in sei giorni, e l'abilità sparisce per tre mesi | K22 | corretto (7a8a010) |
| D09-09 | ripasso | una lezione finita senza fare gli esercizi non torna mai | K22 | corretto (7a8a010) |
| D09-10 | «Lo so già» su più moduli | riempie il ripasso in un giorno solo | K22 | corretto (7a8a010) |
| D08-07 | Oggi | app lasciata aperta fino al giorno dopo: «Inizia la sessione» non risponde | K3 | corretto (fd1d2c8) |
| D08-08 | «Lo so già» | si supera sbagliando quanto si vuole, con «Esercizio simile» | — | corretto (128e5c5) |
| D08-10 | 31 tabelle delle lezioni | senza righe né spazi: due colonne si leggono come una formula sola | K24 | corretto (128e5c5) |
| D08-11 | formule lunghe | tagliate senza nessun segno: la parte che si vede sembra finita | K24 | corretto (128e5c5) |
| D08-13 | avviso «Versione nuova disponibile» | sposta la pagina sotto il dito, anche nella simulazione | — | corretto (128e5c5) |
| D08-14 | «Riprova» (motore di Safari) | non funziona mai | — | corretto (128e5c5) |
| D08-15 | V1.M11.A08 | un doppio tocco su «Avanti» registra come sbagliato un riordino mai guardato | — | corretto (128e5c5) |

## Gravità C

| Codice | Dove | Che cosa non va | Causa | Stato |
| --- | --- | --- | --- | --- |
| D01-17 | V1.M14.A01, A02 | «Quanti famiglie», «I persone» | K20 | aperto |
| D01-18 | V1.M10.A12, livello 2 | «Quanto è lungo l'ipotenusa» | K20 | aperto |
| D01-19 | V1.M08.A09, V1.M05.A04 | «l'equazione ha nessuna soluzione» | K20 | aperto |
| D01-20 | V1.M07.A06, V1.M03.A10, V1.M13.A03, V1.M15.A05, A01, A09 | «il 1%», «il 80%», «i 11 rimasti» | K20 | aperto |
| D01-21 | V1.M14, V1.M07.A02, V1.M03.A08, V1.M10.A01, V1.M13.A04 | «1 figli», «è 1 volte», «1 radianti sono» | K20 | aperto |
| D01-22 | V1.M15.A07, livello 4 | «bandierina biancha» | K20 | aperto |
| D01-23 | V1.M13.A07, V1.M14.A02 | «ne produce i 1/5», «Quanti studenti hanno almeno 5 minuti?» | K20 | aperto |
| D01-24 | V1.M07.A06, livello 3 | prezzi al contrario: casco più caro della bicicletta | K6 | aperto |
| D01-25 | V1.M13.A05, A06, A07 | risultati come 9025/14641 da scrivere a mano | — | aperto |
| D01-26 | V1.M11.A05, livello 3 | «un lato» di un cono o di un cilindro | — | aperto |
| D01-27 | V1.M04.A05, V1.M07.A06, V1.M08.A05-A07, V1.M12.A02, V1.M09.A02 | «−1k», «1x», «x₂ + x₁ − −2» | K19 | aperto |
| D01-28 | V1.M10.A01, livello 4 | l'indizio lascia una sola opzione possibile | K10 | aperto |
| D02-04 | V1.M01.A01, livello 3 | domanda su ⊂, indizio su ⊆ | K10 | aperto |
| D02-05 | V1.M01.A04, livello 3 | «ci sono 1 V» | K19 | aperto |
| D02-06 | V1.M01.A03, livello 3 | «una classe di 54 studenti» | K6 | aperto |
| D02-07 | V1.M01.A09, livello 4 | «può saltare qualunque misura» per dire «non si può sapere» | K16 | aperto |
| D02-08 | V1.M01.A09, livelli 1-3 | opzioni ora con la minuscola ora con la maiuscola | — | aperto |
| D02-12 | V1.M02.A01, V1.M04.A02, A03, V1.M05.A03 | uguaglianze che non dicono niente: «−26 = −26» | K19 | aperto |
| D02-13 | V1.M02.A07, livello 3 | «0, 64» con uno spazio dopo la virgola | — | aperto |
| D02-16 | V1.M02.A06, livello 3 | «è il decimale limitato 571/100» | — | aperto |
| D02-20 | V1.M03.A11, A07 | «(2)² = 4», «Resta 3¹», √ con l'indice 2 scritto | K19 | aperto |
| D02-26 | V1.M04.A06, livello 2 | «+ 1(x + 5)» | K19 | aperto |
| D02-32 | V1.M05.A07, indizio 2 | la lettera R non è spiegata | K10 | aperto |
| D02-33 | V1.M05.A05, A08, A03, A06 | «(x)(x + 5)», «x² − 1x + (−20)» | K19 | aperto |
| D02-34, D04-30 | V1.M05.A08 livello 1, V1.M15.A10 livello 3, indizio 2 | l'esempio di scrittura a volte è proprio la risposta | K10 | aperto |
| D02-35 | V1.M05.A05, livello 2 | manca il verbo | — | aperto |
| D03-04 | V1.M06.A05, A06, A03, A07 | «x ≤ 0, cioè x ≤ 0» | K19 | aperto |
| D03-11 | V1.M08.A01, A03, A05, A06, A08, A09 | piccole cose di scrittura | K19 | aperto |
| D03-16 | V1.M09.A02, livello 4 | ∅ spiegato con un errore che non porta a ∅ | K12 | aperto |
| D03-17 | V1.M09.A01, A02, A06, A07 | piccole cose di scrittura | K19 | aperto |
| D03-26 | V1.M10.A01, A06-A08, A10, A12; messaggi | piccole cose | — | aperto |
| D03-29 | V1.M07.A02, A03, A06 | piccole cose di scrittura | K20 | aperto |
| D04-05 | V1.M11.A02, livello 1 | «Il alterno esterno» | K20 | aperto |
| D04-06 | V1.M11.A01, A02, A05, A06 | «x = 4 ⇒ x = 4», «k = 5/3 = 5/3» | K19 | aperto |
| D04-07 | V1.M11.A09, livello 3 | la spiegazione elenca i casi senza dire quale vale | — | aperto |
| D04-08 | V1.M11.A11 | «(25√5)π» | K19 | aperto |
| D04-13 | V1.M12.A10, livello 1 | «è nessun punto, non una circonferenza» | — | aperto |
| D04-15 | V1.M12.A03, livello 3, indizio 1 | frase che non torna | K10 | aperto |
| D04-16 | V1.M12.A01, A02, A03 | «√41 = √41» | K19 | aperto |
| D04-19 | V1.M13.A02, A05 | «le I erano 1», «1 sequenze» | K20 | aperto |
| D04-20 | V1.M13.A06, livello 1 | «la prima sia bianca e la seconda bianca» | — | aperto |
| D04-23 | V1.M14.A02, livello 1 | «Quanti automobili hanno risposto» | K20 | aperto |
| D04-25 | V1.M14.A01, indizio 1 | chiede il totale, che non serve | K10 | aperto |
| D04-26 | V1.M14.A05, A02 | «1x», «17/90 = 17/90» | K19 | aperto |
| D04-28 | V1.M15.A05, livello 5 | un nuovo giocatore di 80 anni | K6 | aperto |
| D04-29 | V1.M15.A09, A07 | uguaglianze ripetute | K19 | aperto |
| D04-31 | V1.M15.A04, livello 5 | lo sbaglio cercato a volte dà il numero giusto | K12 | aperto |
| D04-32 | V1.M15.A08, livello 3 | errore previsto che passa per la radice di un numero negativo | K12 | aperto |
| D05-13 | V1.M03.L07 | arrotondamento: prima della virgola le cifre non si tolgono | K8 | aperto |
| D05-15 | V1.M01.L08 | «il contrario» usato per l'inversa | — | corretto (5f6a41c) |
| D05-16 | V1.M04.L07, V1.M05.L03 | la lettera s con due segni diversi | — | aperto |
| D05-17 | V1.M04.L06, V1.M05.L03 | definizioni di scomposizione e irriducibile non del tutto esatte | K8 | aperto |
| D05-19 | V1.M03.L05 | condizioni in più o in meno sulle radici | K8 | aperto |
| D05-20 | V1.M04.L02 | il termine di grado più alto con due lettere | K8 | aperto |
| D05-21 | V1.M02.L06, L01, V1.M04.L05, V1.M01.L01 | cose usate prima di essere dette | — | aperto |
| D05-22 | V1.M01.A05, V1.M03.A07, V1.M05.A04, A07 | le soluzioni seguono passi diversi dalla lezione | — | aperto |
| D05-24 | V1.M01.L01, figura | la lettera B tocca la linea | — | aperto |
| D06-07 | V1.M06.L01, L06, L07 | piccole cose | — | aperto |
| D06-09 | V1.M07.L01, L02 | piccole cose | — | aperto |
| D06-15 | V1.M08.L02, L03, L05, L07, L09 | piccole cose | — | aperto |
| D06-23 | V1.M10.L01, L03-L05, L09, L13, A03 | piccole cose | — | aperto |
| D06-24 | tra i moduli | la stessa cosa scritta in modi diversi; regole nei riquadri «Definizione» | — | aperto |
| D06-27 | V1.M02.L06, V1.M08.L03, V1.M09.L01, L03, L05 | il codice delle formule nell'obiettivo e nei titoli | K24 | aperto |
| D07-06 | V1.M11.L01-L03, L05-L08, L10, L11 | ipotesi che mancano, frasi non esatte, parole | — | aperto |
| D07-08 | V1.M12.L02, V1.M13.L07 | tratti lunghissimi prima della prima domanda | — | aperto |
| D07-09, gli altri punti | V1.M12.L02, L07-L09 | piccole cose | — | aperto |
| D07-13 | V1.M13.L01-L04, L07 | piccole cose | — | aperto |
| D07-15 | V1.M14.L01-L05 | piccole cose | — | aperto |
| D07-18 | V1.M15.L02, L05, L06 | piccole cose | — | aperto |
| D08-16 | apertura con dati di una versione futura | «versione NaN» | K1 | corretto (3500661) |
| D08-17, D09-11 | Oggi e Teoria | la durata della scaletta, non quella della lezione | — | aperto |
| D08-18 | Tu, «Lo so già» | segni di formattazione e note di lavoro in 15 abilità | K24 | aperto |
| D08-19 | scheda del glossario | Esc non la chiude, «indietro» lascia la lezione | — | corretto (2e7edb3) |
| D08-20 | etichette, tastiera del PC | opzioni senza nome per il lettore di schermo, Tab lungo | — | aperto |
| D08-21 | telefono in orizzontale | con la tastiera aperta non si vede che cosa si scrive | — | aperto |
| D08-22 | schermi più stretti dell'XR | la pagina scorre di lato in nove lezioni | K24 | aperto |
| D08-23 | ritocchi | virgole a inizio riga, punti tagliati, testo sopra lo schermo | — | aperto |
| D09-12 | Oggi, dopo la chiusura | «puoi farne un'altra» in una schermata che non si apre | — | aspetta Andrea (domanda 1) |
| D09-13 | padronanza | dopo 60 giorni il livello scende, ma il ripasso resta a 90 | K22 | corretto (7a8a010) |
| D09-14 | Oggi, lezioni con più abilità | qualcuna comincia da un livello troppo alto o non esce | — | aperto |
| D10-08 | specifica, sezioni 1, 7, 8, 14 | date del 2026 e «da verificare» ormai verificati | — | aperto |
| D10-09 | testi del livello 4 | frasi che il TOL non usa mai («Senza calcolatrice:») | — | aperto |

## Domande per Andrea

Le correzioni qui sotto cambiano la specifica o il modo di studiare: restano ferme finché Andrea non risponde. Le prime cinque vengono dalle parti 9 e 10, dove ci sono tutti i numeri. Basta rispondere, per esempio, «1B, 2A, 3B…»; per una domanda senza risposta resta tutto com'è.

### 1. Oggi deve portarti al TOL, o alla fine del Volume 1? (D09-12)

Una lezione al giorno in ordine, come dice la specifica, finisce il Volume 1 il 28 aprile 2027 senza saltare mai, verso il 17 giugno con due giorni liberi a settimana. Le finestre del TOL sono 10 marzo - 29 maggio e, dal 4 giugno, la seconda. Il 10 marzo saresti alla quarta lezione di goniometria: senza geometria, probabilità e statistica.

- **A.** Come oggi, in ordine. Niente da costruire. Punti attesi nella simulazione il 28 aprile, per uno studente medio: 12 su 25.
- **B.** «Percorso TOL»: prima le 62 lezioni che servono al test, poi allenamento ogni giorno; le altre 62 dopo. Punti attesi il 28 aprile: 20 su 25. Costa circa una chat, e 43 di quelle lezioni avviseranno che manca un prerequisito. **Consigliata.**
- **C.** Due lezioni al giorno. 63 giorni in tutto, ma sessioni di più di un'ora e il doppio da ripassare.

### 2. Quanto tempo al ripasso?

Per far tornare tutto quando dice la specifica servirebbero circa 20 minuti al giorno; la specifica ne dà 8 su 40, quindi la coda cresce finché ci sono lezioni nuove. Dalla chat 12 passa davanti quello che è più in ritardo rispetto al suo intervallo: un'abilità sbagliata torna dopo 5 giorni, prima ne aspettava 10.

- **A.** Restano 8 minuti. Dopo 60 giorni uno studente medio ha 53 abilità in ritardo e riesce il 69% degli esercizi difficili.
- **B.** 16 minuti, tolti agli altri esercizi (2 dopo la lezione invece di 5). In ritardo ne restano 45, ma si impara uguale (68%).
- **C.** Giornate di solo ripasso quando le abilità in ritardo sono più di 15. Si impara meglio (82%) e in ritardo ne restano 13, ma in 60 giorni si fanno 46 lezioni invece di 60.

**Consiglio** (cambiato: B non conviene più): A se conta arrivare al test avendo visto più argomenti, C se conta saperli bene. Con il percorso TOL della domanda 1, A fino al test e C dopo.

### 3. Quando un errore è corretto?

I «Punti deboli» seguono gli errori più frequenti e non guardano le risposte giuste: si può restare per settimane sullo stesso errore anche dopo averlo superato.

- **A.** Come oggi. Uno studente medio ritrova la stessa abilità anche in 25 sessioni di fila.
- **B.** Un errore esce dopo tre risposte giuste di fila negli esercizi che lo prevedono; se torna, rientra. La stessa abilità al più 4 sessioni di fila, ma i risultati non migliorano (65% di esercizi difficili riusciti invece di 69%).

**Consiglio** (cambiato): resta con A, e passa a B se dopo qualche settimana i «Punti deboli» ti sembrano sempre uguali.

### 4. Quanti quesiti per area nella simulazione? (D10-03)

Nell'ordine: logica, aritmetica, algebra, funzioni, geometria, trigonometria, statistica.

- **A.** Come adesso: 3, 3, 4, 4, 6, 3, 2.
- **B.** Come nei due test ufficiali: 5, 3, 4, 3, 6, 2, 2 (contando `V1.M15.A01` in algebra). I punteggi per area di prima e di dopo non si confrontano più bene. **Consigliata.**

### 5. Solo quesiti di livello 4 nella simulazione? (D10-02, D10-03)

- **A.** Quasi tutti, come adesso: uno più facile entra solo al posto di una ripetizione. La prova resta un po' più dura di quella vera, e 59 tipi di esercizio su 133 non ci entrano mai.
- **B.** 20-21 di livello 4 e 4-5 più facili: tempi e punteggio più vicini al vero, prove meno ripetitive. **Consigliata.**

### 6. `1,25` vale come 5/4? (D02-30, D04-12)

La specifica (sezione 7) accetta i decimali solo dove il testo li chiede: «Risolvi 4x² − 6x − 5 = −9x + 5» rifiuta `1,25` e vuole 5/4, ma il testo non lo dice.

- **A.** Accettare un decimale quando è **esattamente** uguale (1,25 sì, 0,33 al posto di 1/3 no), tranne dove l'esercizio chiede apposta una frazione. Cambia la specifica. **Consigliata.**
- **B.** Continuare a rifiutarlo, scrivendolo nel testo di una decina di generatori («Scrivi le soluzioni come frazioni»).
- **C.** Non contarlo come errore: l'app chiede di riscriverlo come frazione.

### 7. «A meno che» nei regolamenti (D10-07)

«Un socio vota, a meno che abbia al più 12 mesi di iscrizione»: la lezione insegna che la frase non dice niente su chi ha al più 12 mesi, ma in un regolamento vero si capisce che non vota. Tutte e due le risposte sono tra le opzioni, e ne vale una. Capita in un esercizio su quattro di V1.M01.A09 al livello 4.

- **A.** Togliere i regolamenti con «a meno che» dal livello 4: nei test ufficiali questa frase non c'è mai. La lezione la spiega ancora. **Consigliata.**
- **B.** Tenerli e scrivere nel testo quale lettura vale.
- **C.** Lasciare com'è.

### 8. Lezioni molto più lunghe di quello che dicono (D05-23, D07-17)

Undici lezioni dichiarano al massimo 20 minuti e ne chiedono di più: V1.M15.L01 circa 45, V1.M15.L04 circa 37, V1.M15.L05 circa 34, V1.M02.L02 e V1.M06.L04 circa 31, le altre sei tra 24 e 27. Nella chat 12 si sono aggiunte le sezioni «Per il livello 4»: con quelle altre 40 lezioni chiedono da 21 a 30 minuti (la più lunga è V1.M10.L11).

- **A.** Scrivere la durata vera. Costo minimo, ma quei giorni Oggi supera i 40 minuti.
- **B.** Dividere in due le cinque più lunghe e scrivere la durata vera delle altre. Cinque giorni di programma in più, circa una chat; i codici esistenti non cambiano. **Consigliata**: è quello che dice già `REGOLE.md` («se si sfora, la lezione va divisa in due»).

### Già deciso, da cambiare solo se non ti va

- **«x = −4 e x = 6»**: in logica quella «e» dà l'insieme vuoto, a parole è un modo normale di elencare due soluzioni. L'app ora non lo conta come errore: spiega di scrivere `x = −4 ∨ x = 6` oppure `{−4; 6}`, e si riscrive (D02-17).
- Le dieci **aggiunte** per somigliare di più al TOL vero (`parte-10.md`, sezione 6) non sono correzioni: si scelgono alla fine del controllo.
