# REGOLE

Ogni modello che lavora su Compasso legge questo file per primo. Lo scheletro è della sessione 0 (specifica, sezione 12); la sessione 1 aggiunge la parte tecnica; ogni sessione successiva lo aggiorna se impara qualcosa di utile.

La specifica completa è in `docs/SPECIFICA.md`: è la fonte di verità su cosa costruire. Lo stato del lavoro è in `STATO.md`. Com'è fatto il motore matematico (strutture dati, moduli, come si estende) è in `docs/ARCHITETTURA.md`.

## Prima di toccare qualsiasi cosa

1. Leggere questo file.
2. Leggere `STATO.md` (cosa è fatto, cosa manca, problemi noti).
3. Leggere le sezioni di `docs/SPECIFICA.md` che riguardano il lavoro. La sezione 0 dice cosa fare per le decisioni che la specifica non prende.
4. Fare **solo** il compito della sessione indicata nel messaggio. Il resto è di altre sessioni.
5. Non chiedere decisioni che la specifica già prende. Per le altre, seguire la sezione 0 e annotarle in `STATO.md`, nella parte «Decisioni da rivedere».

**Che cosa leggere, per compito.** Non serve leggere tutto il repository: per ogni compito bastano queste parti.

| Compito | In questo file | Altro da leggere | File da tenere aperto |
| --- | --- | --- | --- |
| Generatore nuovo | «Il motore in breve», «Come aggiungere un generatore», «Come replicare un generatore» | specifica 4 («Generatori») e 7; `docs/ARCHITETTURA.md` solo per la parte del motore che usi | il generatore di riferimento della tabella |
| Livello 4 di un generatore che c'è già | «Il motore in breve», «I livelli 4 e 5» (in «Come aggiungere un generatore»), «Come aggiungere il livello 4 a un generatore» | `docs/COMPOSTI.md`, sezioni 2, 3.0 e 3.5; specifica 4 e 7 | il generatore da estendere e il riferimento più vicino della tabella |
| Lezione nuova | «Come scrivere una lezione» | specifica 3 («Teoria») e 4 | `src/contenuti/v1/m06/l04.md` |
| Dimostrazione | «Come scrivere una dimostrazione» | specifica 4 («Dimostrazioni interattive»); `src/riserva/LEGGIMI.md` (teoremi già dimostrati) | la lezione che contiene il teorema |
| Visualizzazione | «Come aggiungere una visualizzazione» | specifica 11; `docs/VISUALIZZAZIONI.md` | `src/visualizzazioni/disequazioni-grafico.tsx` e `-math.ts` |
| Errore tipico nuovo | «Catalogo degli errori» | specifica 5 | `src/errori/catalog.ts` |
| Interfaccia | «L'app in breve», «Dati, padronanza e ripasso», «Note tecniche» | specifica 3, 7 e 10 | il componente da cambiare |

**Come si lavora in una sessione**

- Un compito per sessione, quello del messaggio. Un difetto trovato fuori dal compito si annota in `STATO.md` («Problemi noti»), non si corregge.
- Salvare su GitHub (commit e push sul ramo `main`) **dopo ogni parte completata**: la capacità può finire a metà, e il lavoro non caricato è perso.
- I test si eseguono in modo silenzioso, così l'output mostra solo quello che fallisce: `npm test -- --reporter=dot --silent`. Un solo file: `npx vitest run test/generatori/v1/m06/a04-g1.test.ts --reporter=dot`.
- Se un test fallisce, si legge il messaggio del rapporto (dice controllo, livello e seme) prima di cambiare qualcosa. Mai cambiare un test per farlo passare (vedi «Divieti»).
- Alla fine: `STATO.md` aggiornato in forma breve (fatto, problemi, prossimo passo) e controllo su GitHub verde (vedi «Quando un lavoro è finito»).

## Lingua

- Nel codice: nomi (variabili, funzioni, tipi, file) in **inglese**.
- Commenti, contenuti, interfaccia e messaggi di commit: in **italiano**.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm ci` | installa le dipendenze esattamente come da `package-lock.json` |
| `npm run typecheck` | controlla i tipi (app e service worker) |
| `npm run build` | produce `dist/telefono/` (PWA a più file) e `dist/pc/compasso.html` (file unico) |
| `npm test` | esegue tutti i test (Vitest); il test di build ricostruisce le due versioni, apre la PC in jsdom e la telefono in Chrome senza finestra (schermo di iPhone XR, anche offline) |
| `npm run icone` | rigenera le icone PNG in `public/icons/` |
| `npm run esporta -- V1.M06.A04 --livelli 3,4 --semi 1000-1002` | scrive gli esercizi come li vede Andrea: testo, opzioni, giusta, sbagliate con il loro errore, passaggi, indizi (vedi sotto) |
| `npm run setaccio` (oppure `-- V1.M06 --semi 1000`) | cerca sospetti che la verifica automatica non guarda: giusta riconoscibile dalla forma, forme che non escono mai, esercizi ripetuti, italiano, simulazioni (vedi sotto) |
| `python3 scripts/verifica-esempi-errori.py` | verifica con sympy la matematica degli esempi del catalogo errori (serve `pip install sympy`; non fa parte del controllo su GitHub) |

**Esportare gli esercizi** (`scripts/esporta-esercizi.mjs`, logica in `test/strumenti/esporta.ts`). Serve a leggerli e a controllarli senza aprire il codice.

- Codici: un generatore, un'abilità (`V1.M06.A04`), un modulo (`V1.M06`), più moduli (`V1.M01-M05`), anche più di uno.
- `--livelli 3,4` e `--semi 1000-1002` (o `1000,1010`); oppure `--quanti 1,2,3,3,3 --dal 1001`: quanti esercizi ai livelli 1, 2, 3, 4 e 5, dal seme 1001.
- **`--cieco`** lascia solo il testo e le opzioni mescolate, con **le stesse lettere** della versione completa: si risolve, si scrivono le risposte, poi si rilancia lo stesso comando senza `--cieco` e si confronta.
- `--simulazione 7` (o `7,8,9`): i 25 quesiti della prova con quel seme, numerati; i codici compaiono solo senza `--cieco`.
- `--opzioni` mostra le opzioni anche ai livelli 1-3 (come nelle domande lampo); `--json` per uno script; `--file percorso` per non riempire lo schermo.

**Setaccio** (`scripts/setaccio.mjs`, logica in `test/strumenti/setaccio.ts`). Senza codici passa tutto il Volume 1 con 300 semi per livello (circa 5 minuti) e 200 simulazioni; `--semi`, `--dal` e `--prove` cambiano i numeri. Stampa **sospetti**, non difetti: ognuno si guarda con `npm run esporta`. I risultati di partenza sono in `docs/controllo/parte-01.md`.

## Convenzioni del codice

**Dove sta cosa**

| Cartella | Contenuto | Può importare da |
| --- | --- | --- |
| `src/codici.ts` | forme dei codici fissi e funzioni di controllo (`isLessonCode`…) | niente |
| `src/errori/` | catalogo unico degli errori | niente |
| `src/motore/` | matematica pura: numeri, espressioni, parser, equivalenza, forma, insiemi, matrici | solo se stesso |
| `src/esercizi/` | schema dei generatori, creazione dell'esercizio, valutazione delle risposte | `motore`, `errori`, `codici` |
| `src/generatori/` | un file per generatore, `comuni/` con gli strumenti condivisi; `index.ts` legge i generatori (dati leggeri dall'indice, generatore vero dai moduli caricati) | `esercizi`, `motore`, `errori`, `codici`, `moduli` |
| `src/contenuti/` | lezioni in Markdown (`v1/m06/l04.md`) e loro figure SVG (`v1/m01/l02-venn.svg`); `index.ts` legge le lezioni (codici e titoli dall'indice, testo dai moduli caricati); in `formato/` il codice che le legge e le controlla | `codici`, `errori`, `moduli`, `motore` (solo `formato/graph.ts`, per leggere i grafici) |
| `src/moduli/` | **gli elenchi**: un file per modulo (`v1/m06.ts`) con le sue lezioni e i suoi generatori; `index.ts` registro fisso dei 36 moduli; `indice.ts` indice leggero; `caricamento.ts` moduli caricati (`ensureModules`) | `codici`, `contenuti`, `generatori`, `esercizi` |
| `src/riserva/` | teoremi con dimostrazione già scritti, in attesa della lezione (`LEGGIMI.md` dice come usarli); non entra nell'app | — |
| `src/dati/` | progressi, ripasso, registro, backup | `codici`, `errori`, `esercizi` (solo tipi) |
| `src/visualizzazioni/` | le visualizzazioni interattive: `index.ts` (elenco), `comuni.tsx` (pezzi comuni), una coppia di file per visualizzazione | `motore`, `contenuti/formato` (`readGraph`), `codici`, `app/componenti` (`RichText`) |
| `src/app/` | interfaccia | tutto |

Il motore non importa mai da `app`, `dati`, `contenuti`, `esercizi`, `errori`.

**Stile**

- TypeScript rigoroso (`strict`, `noUncheckedIndexedAccess`): niente `any`, niente `// @ts-ignore`. `as` solo dove un commento spiega perché è sicuro.
- **Dati semplici e immutabili**: oggetti con un campo `kind`, proprietà `readonly`, nessuna modifica dopo la creazione. Le operazioni sono funzioni.
- **`switch` completi senza `default`** sulle unioni (`Expr`, `AnswerSpec`, `LessonBlock`…): quando si aggiunge un caso, il compilatore indica ogni punto da aggiornare.
- **Niente `Math.random`, niente `Date`** nel motore, negli esercizi e nei generatori: l'unica casualità è l'`Rng` ricevuto.
- **Mai numeri in virgola mobile per un risultato**: `Rational`, `Surd`, `Expr`. I `number` vanno bene per contare, per i livelli e per `evaluate` (confronti e grafici).
- Il motore segnala un uso sbagliato lanciando `EngineError` con un messaggio in italiano. Le funzioni che ricevono testo scritto da Andrea (`parseExpression`, `evaluateResponse`, `parseLesson`) **non lanciano mai**: restituiscono un risultato che descrive il problema.
- I messaggi che Andrea può leggere sono frasi complete in italiano, con le formule tra `$...$`.
- Un file fa una cosa; in cima un commento di due o tre righe dice quale. Ogni funzione esportata ha un commento `/** ... */` in italiano.
- File in `kebab-case` o una parola (`rational.ts`, `sign-table.ts`); tipi in `PascalCase`; funzioni e variabili in `camelCase`; codici di Compasso sempre come stringhe letterali.
- Ogni cartella con più file ha un `index.ts` che dice cosa è pubblico. Da fuori si importa dall'`index` (`from "../motore/expr"`).

**Test**

- Un file di test per modulo: `test/motore/<modulo>.test.ts`, `test/esercizi/…`, `test/contenuti/…`, `test/generatori/…`.
- Nomi dei test in italiano, che dicono il comportamento («la divisione torna indietro: a = q·b + r»).
- Oltre ai casi singoli, dove ha senso un controllo a tappeto con dati generati da un `Rng` con chiave fissa.
- Ogni LaTeX prodotto dal codice si prova con KaTeX in modalità rigorosa (`throwOnError: true, strict: true`).
- Un difetto trovato diventa prima un test che fallisce, poi la correzione.
- Gli aiuti comuni dei test del motore sono in `test/motore/helpers.ts` (`parse`, `draws`, `drawsText`, `randomExpr`).
- Prima di salvare: `npm run typecheck && npm run build && npm test`, e si guarda che **ogni** comando sia finito bene (in una catena con `| tail` l'errore del primo comando si perde).

**Matematica nel testo**

- Formule tra `$...$` (in riga) e `$$...$$` (a centro pagina). Un dollaro vero si scrive `\$`.
- Nei file TypeScript il LaTeX si scrive con `String.raw` (o `tex` nel catalogo errori) per non raddoppiare le barre.
- Il LaTeX di un oggetto del motore **non si scrive a mano**: si ottiene con `toLatex(expr)`, `matrixToLatex`, `limitToLatex`, `setToLatex`, `signTableToLatex`, `variationTableToLatex`, `systemToLatex`. Così le convenzioni italiane (virgola decimale `1{,}5`, punto e virgola negli intervalli, punto di moltiplicazione solo dove serve) sono sempre le stesse.

## Il motore in breve

Dettagli e motivazioni in `docs/ARCHITETTURA.md`. Quello che serve a chi scrive generatori:

```ts
import { add, sub, mul, div, pow, sqrt, root, abs, neg, num, frac, decimal, sym, pi, e, sin, cos, ln, log,
         toLatex, evaluate, substitute, variables } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { equivalent } from "../../../motore/equivalence/equivalence";
import { checkForm } from "../../../motore/form";
import { parseExpression } from "../../../motore/parser";

const x = sym("x");
const p = add(mul(2, pow(x, 2)), mul(-3, x), 1);   // 2x² − 3x + 1
toLatex(p);                                         // "2x^{2} - 3x + 1"
equivalent(p, mul(sub(mul(2, x), 1), sub(x, 1)));   // true
checkForm(p, "factored");                           // { ok: false, reason: "…" }
```

- I costruttori **non semplificano**: `mul(1, x)` si mostra `1x`, `add(x, 0)` si mostra `x + 0`. Un generatore costruisce l'espressione già nella forma in cui vuole mostrarla, oppure la ripulisce con `simplify` (coefficienti, segni, frazioni, radicali, termini simili: non sviluppa e non scompone).
- `frac(6, 8)` è il numero 3/4 (ridotto); `div(6, 8)` è la frazione scritta 6/8. `decimal("1,50")` è 3/2 mostrato come 1,50.
- `a − b` si costruisce con `sub(a, b)`; l'opposto con `neg(a)`.
- Volume 1: `repeatingDecimal("0,1(6)")` (numero periodico, vale 1/6), `factorial(n)` (n!), `degrees(30, 15)` (30°15′, vale in radianti). Si leggono anche dal testo di Andrea (tabella in `docs/ARCHITETTURA.md`, sezione 5).
- `equivalent(a, b)`: uguali ovunque sono entrambe definite. `checkForm(expr, vincolo)`: guarda solo com'è scritta.
- Vincoli di forma disponibili: `expanded`, `factored`, `reducedFraction`, `rationalized`, `simplifiedRadicals`, `algebraicForm`, `trigonometricForm`, `exponentialForm`, `scientificNotation`, `degrees`, `radians`, `singleFraction`, `singleRadical`, `decimalNumber`. Cosa controlla ciascuno: `docs/ARCHITETTURA.md`, sezione 8. Sono severi (`√(1/2)` non è razionalizzata, `2√2/2` non è ridotta, `√2·√3` non è un radicale semplificato): se la risposta giusta del generatore non li rispetta, la verifica lo dice.
- Non creare mai `sym("π")`, `sym("ℯ")`, `sym("ⅈ")`: le costanti sono `pi`, `e`, `I`.
- Punti fragili del motore e cose da sapere prima di scrivere un generatore: `docs/REVISIONE.md` (sessione 4a). I più importanti sono qui sotto.

**Trappole del motore** (dalla revisione 4a: il motore fa così di proposito, il generatore deve tenerne conto)

| Che cosa | Che cosa succede | Che cosa fare |
| --- | --- | --- |
| Vincoli di forma severi | `√(1/2)`, `2√2/2`, `√2·√3`, `(√2)³` violano `rationalized`, `reducedFraction`, `simplifiedRadicals` | la risposta giusta si scrive già nella forma finale (`√2/2`, `√2`, `√6`, `2√2`); la verifica automatica (controllo 4) lo segnala |
| Ordine dei fattori | `upFactor` ordina per grado e coefficienti; `factorPolynomial` per radice crescente | per mostrare fattori si usa `factorPolynomial`, oppure si ordinano a mano |
| `log` e `ln` | `log x` senza base è in base 10; `ln` è il naturale | nei testi del Volume 2 scrivere sempre `ln` (decisione aperta in `STATO.md`) |
| `i` | è l'unità immaginaria solo con l'opzione `complex` della risposta; altrove è una lettera | negli esercizi sui complessi dichiarare `complex`; le risposte `matrix` non la leggono ancora |
| `e` | è sempre il numero di Nepero | mai usare `e` come nome di variabile o parametro |
| `1/2x` | vale `(1/2)·x`; `sin x/2` vale `(sin x)/2`, ma `sin π/3` vale `sin(π/3)` | nei testi scrivere le frazioni con `\dfrac` e gli argomenti tra parentesi |
| Insiemi periodici | l'unione tra una famiglia periodica e un punto o un intervallo non si rappresenta; la forma canonica può spezzare un intervallo a cavallo dello zero | costruire le equazioni goniometriche con soluzioni tutte periodiche; per mostrare la soluzione scrivere la base a mano |
| Insiemi scritti da Andrea | `[−∞; 2]`, `{1,2}`, `x = 1 e x = 2` e `x = ∅` sono testi non validi, con la spiegazione (non errori); `x = 3; x = 5` e `x_1 = 2 ∨ x_2 = 3` valgono «oppure»; `x ≠ 2; x ≠ 3`, `x ≠ ±3` e `ℝ ∖ {2; 3}` (anche con `\` o `−`) tolgono tutti i valori | negli indizi delle equazioni dire come si scrivono più soluzioni (`x = 3 ∨ x = 5`), in quelli dei domini come si scrivono più valori esclusi (`x ≠ 2; x ≠ 3`) |
| Confronto numerico | per funzioni goniometriche, esponenziali e logaritmi l'equivalenza si decide in punti casuali | evitare risposte con forti cancellazioni (`(1 − cos x)/x²`): scegliere una forma più stabile |
| Polinomi di grado alto | l'irriducibilità è garantita solo fino al grado 5 | nei generatori di scomposizione restare entro il grado 5 |
| Numeri periodici | `0,1(6)` (e `0,16̅`) vale esattamente 1/6 e non è un decimale: niente FORMA.DECIMALE; `0,5(3)` non è più 0,5·3. Un periodico resta periodico: `reducedFraction` lo rifiuta | si costruisce con `repeatingDecimal("0,1(6)")`; per «scrivi la frazione generatrice» dichiarare `reducedFraction`, altrimenti il periodico stesso è giusto |
| Notazione scientifica | `3,2E5` si legge `3,2·10^5` (solo E maiuscola; `2e5` è 2·e·5); `3,2·10^5` contiene un decimale: se la risposta giusta è l'intero 320000, è FORMA.DECIMALE | risposta giusta `mul(decimal("3,2"), pow(10, 5))` con `scientificNotation` |
| Gradi | `30°` è `fn("deg", 30)` e vale π/6 in radianti: `30°` e `π/6` sono equivalenti, `30°` e `30` no; `30°15′` è la somma di `deg` e `arcmin` | si costruisce con `degrees(30, 15)`; negli esercizi di conversione dichiarare `degrees` o `radians` |
| Fattoriale | `n!` è `fn("factorial", n)`: esatto sui naturali (fino a 300!), confrontato con Γ altrove; non si deriva; `5!=120` si legge 5 ≠ 120 | si costruisce con `factorial(n)`; nelle relazioni scrivere `5! = 120` con lo spazio |

Il resto del motore, per cartella (ogni cartella ha un `index.ts` da cui importare, salvo `algebra` e `calculus` che si importano per file):

| Serve | Da dove | Cosa usare |
| --- | --- | --- |
| Pulire, sviluppare | `motore/algebra/simplify`, `motore/algebra/expand` | `simplify(e)`, `expand(e)`, `upolyToExpr`, `exprToUPoly`, `surdToExpr` |
| Derivare, verificare una primitiva | `motore/calculus/derive` | `derive(e, "x")`, `deriveWithSteps`, `isAntiderivative(F, f)` |
| Insiemi di soluzioni | `motore/sets` | `closed(1, 3)`, `lessThan(2)`, `points(1, 2)`, `realSet(...)`, `periodic(base, periodo)`, `setUnion`, `setIntersection`, `setComplement`, `setsEqual`, `setToLatex`, `setToInequalityLatex` |
| Matrici | `motore/linalg` | `matrix([[1, 2], [3, 4]])`, `matAdd`, `matMul`, `transpose`, `determinant`, `inverse`, `rank`, `gaussElimination` (con i passaggi), `solveLinearSystem`, `eigenvalues`, `eigenvectors`, `matrixFromEigen` |
| Numeri complessi | `motore/complex` | `Complex.of(1, 2)`, `fromPolar`, `polarForm`, `complexExpr`, `trigonometricForm`, `exponentialForm`, `complexRoots`, `exactComplex` |
| Passaggi delle procedure | `motore/steps` | `solveQuadratic`, `ruffini`, `dividePolynomials`, `factorPolynomial`; ogni passaggio diventa testo con `stepText` |
| Tabelle e sistemi | `motore/display` | `signTable`, `solutionFromSigns`, `signStudySteps`, `signTableToLatex`, `variationTable`, `variationTableToLatex`, `systemToLatex` |
| Grafici statici | `motore/display` | `plotGraph(funzioni, finestra, { points })` (curve, punti notevoli esatti, asintoti, tacche), `graphToSvg` (SVG con sole classi `graf-…`), `graphPointToLatex` |

```ts
import { simplify } from "../../../motore/algebra/simplify";
import { derive } from "../../../motore/calculus/derive";
import { signTable, solutionFromSigns } from "../../../motore/display";
import { setToLatex } from "../../../motore/sets";
import { factorPolynomial, stepText } from "../../../motore/steps";

toLatex(simplify(add(mul(1, x), 0)));                       // "x"
toLatex(derive(mul(x, sin(x))));                            // "\\sin x + x \\cos x"
const table = signTable([{ expr: sub(x, 1) }, { expr: add(x, 2), role: "denominator" }]);
setToLatex(solutionFromSigns(table, ">="));                 // (−∞; −2) ∪ [1; +∞)
const scomposto = factorPolynomial(sub(pow(x, 2), 9));
toLatex(scomposto.result);                                  // "\\left(x + 3\\right)\\left(x - 3\\right)"
const steps = scomposto.steps.map((step) => ({ text: stepText(step) }));   // passaggi pronti per la soluzione
```

- **Tabella dei segni su un dominio**: se la disequazione ha senso solo per certi valori (un logaritmo, una radice), si passa il dominio: `signTable(fattori, { domain: greaterThan(0) })`. I suoi estremi diventano punti della tabella, gli zeri fuori spariscono, le caselle fuori sono barrate (`/`), e un fattore può anche non esistere lì. `solutionFromSigns` resta dentro il dominio e `signStudySteps` comincia dal passaggio del dominio (quindi i passaggi sono uno in più: attenzione a `step`). Per un fattore non polinomiale gli zeri si danno sempre: `{ expr: sub(ln(x), 1), zeros: [e] }`. Non serve intersecare a mano la soluzione con il dominio.
- Le **matrici** e i **numeri complessi** costruiti all'indietro (autovalori scelti, modulo e argomento scelti) restano esatti: non si usa mai la virgola mobile.
- Gli **insiemi** restano come sono scritti (`realSet(closed(3, 4), closed(1, 2))` non viene riordinato): `setsEqual` confronta le forme canoniche, `setToLatex` mostra la forma canonica.
- Le **soluzioni periodiche** sono `periodic(base, periodo)`: `x = π/6 + 2kπ` è `periodic(points(div(pi, 6)), mul(2, pi))`.

**Se al motore manca qualcosa** (una funzione, un vincolo, un tipo di risposta): non lo si aggira dentro un generatore e non si modifica il motore mentre si lavora sul generatore. Si annota in `STATO.md` («Problemi noti») e si passa a un altro generatore.

## Come aggiungere un generatore

Lo schema è fisso (`src/esercizi/schema.ts`) e la verifica automatica esiste (`src/esercizi/verify.ts`). **Un generatore nuovo non si scrive da zero: si copia quello di riferimento più vicino** e lo si adatta, seguendo «Come replicare un generatore» qui sotto.

**Prima di cominciare**

- Il codice dell'abilità e della lezione vengono dalla **scaletta del modulo** (`docs/SCALETTE.md`, da usare solo per i moduli con `Stato: approvata`). Se la scaletta del modulo non c'è, si scrive prima quella; i codici già assegnati sono in `STATO.md` e non si cambiano.
- Il **tipo di risposta** deve essere uno che l'app sa già mostrare e valutare: `number`, `expression`, `set`, `limit`, `matrix`, `choice`, `truefalse`, `ordering` (riordino con le frecce, dall'involucro parte 5; indicazioni sotto, in «Come replicare un generatore»).
- Si scrivono **a parole** i livelli e, per ogni forma di esercizio, gli errori tipici che può produrre (almeno tre dal livello 2). Se non se ne trovano tre credibili, la forma non va bene così.

**Dove**: `src/generatori/<volume>/<modulo>/<abilità>-<variante>.ts`, in minuscolo: il generatore `V1.M06.A04.g1` sta in `src/generatori/v1/m06/a04-g1.ts`. Il suo test in `test/generatori/v1/m06/a04-g1.test.ts`.

**Forma**

```ts
import { defineGenerator, exact } from "../../../esercizi";

export default defineGenerator({
  code: "V1.M06.A04.g1",            // mai rinominare
  skill: "V1.M06.A04",              // il codice senza «.g1»
  lesson: "V1.M06.L04",             // lezione di riferimento
  title: "Disequazioni fratte",
  levels: [1, 2, 3],
  errors: ["DISEQ.SEGNO_DENOMINATORE", "COND.DENOMINATORE"],   // tutti e soli quelli che può produrre
  limits: { maxInteger: 60, maxDenominator: 12 },               // «pulizia» dei numeri nelle risposte
  generate({ level, rng }) {
    // 1. scegli la SOLUZIONE (numeri puliti), 2. costruisci l'esercizio intorno,
    // 3. calcola le risposte sbagliate facendo davvero l'errore tipico.
    return { prompt, answer, steps, hints };
  },
  verify(exercise) {
    // Controllo indipendente da come è stata costruita la risposta: sostituire, derivare, moltiplicare.
    return true;
  },
});
```

**Regole**

1. **All'indietro**: prima la soluzione, poi l'esercizio. Mai generare numeri a caso e poi risolvere.
2. **Deterministico**: solo `rng`. Stesso seme e stesso livello → stesso esercizio, per sempre. Cambiare l'ordine delle estrazioni di un generatore già pubblicato cambia gli esercizi salvati: se serve una parte nuova, usare `rng.fork("nome")`.
3. **Livelli** (stesso significato per tutti): 1 = applicazione diretta, numeri semplici, uno o due passaggi; 2 = livello tipico di verifica; 3 = casi particolari, parametri, più tecniche insieme; **4 «TOL»** e **5 «sfida»**, facoltativi: vedi «I livelli 4 e 5» qui sotto.
4. **Tipo di risposta** (`answer.kind`): `choice`, `number`, `expression`, `set`, `limit`, `matrix`, `truefalse`, `ordering`. Si sceglie quello naturale per l'esercizio: se ha almeno tre risposte sbagliate previste, l'app può comunque mostrarlo come scelta multipla. Una risposta `set` dichiara la `variable` e si confronta per struttura; con `canonicalForm: true` deve anche essere scritta in forma canonica (solo se il testo lo chiede). **Il testo e la valutazione dicono la stessa cosa** (lo controlla la verifica, controllo 4): «senza il simbolo %» vuole `unit: "percent"` (valgono 12 e 12%), i gradi già nella domanda («Quanto misura $\beta$ in gradi?») `unit: "degrees"` (valgono 30 e 30°), «come frazione o come decimale» con una frazione come risposta giusta `decimals: true`. Una risposta che vale a meno del segno (MCD e mcm di polinomi) vuole `upToSign: true`: né $5 - x$ al posto di $x - 5$ né una sbagliata prevista possono contare come errore per il solo segno.
5. **Modalità** (solo `number`): `mode: exact` oppure `mode: approx(0.005)`. Il testo deve dirlo («arrotonda a due decimali»).
6. **Vincoli di forma**: `form: ["factored"]` solo se il testo chiede quella forma («scomponi»). La risposta giusta deve rispettarli. Con `number` non serve un vincolo per avere il risultato: `checkFinished` rifiuta già da solo un conto lasciato a metà (`docs/ARCHITETTURA.md`, sezione 8), quindi la giusta va scritta calcolata.
7. **Risposte sbagliate previste** (`answer.wrong`): ognuna è il risultato di **un** errore tipico preciso, fatto davvero sui numeri dell'esercizio, con il suo codice. Non devono essere equivalenti alla giusta né tra loro. Almeno tre quando l'esercizio può finire in una simulazione. Se per certi numeri un errore dà per caso il risultato giusto, quella risposta si scarta (o si cambiano i numeri).
8. **Codici di errore**: devono esistere in `src/errori/` (il compilatore lo controlla) ed essere dichiarati in `errors`. Prima di aggiungerne uno nuovo: sezione «Catalogo degli errori».
9. **Passaggi** (`steps`): la soluzione completa, un'idea per passaggio, con le formule ottenute da `toLatex`. **Indizi** (`hints`): esattamente due; il primo orienta («che tipo di disequazione è?»), il secondo dice come cominciare. Nessuno dei due dà la risposta.
10. **Testo** (`prompt`): in italiano, dando del tu, con la richiesta chiara e la forma voluta.

**I livelli 4 e 5** (`docs/COMPOSTI.md`, sezione 2; specifica, sezioni 4 e 7)

- **4 «TOL»**: l'app lo mostra **sempre** come scelta multipla a 5 opzioni (Esercizi, Practice, Oggi), qualunque sia `answer.kind`. Il testo quindi non dice «scrivi»; le opzioni sono la risposta giusta e quattro `wrong`, scelte da `src/esercizi/tol-options.ts` (vedi «Le cinque opzioni»): la prima del generatore c'è sempre.
- **5 «sfida»**: si risponde **sempre** scrivendo. `choice`, `truefalse` e `ordering` non sono ammessi.
- **Almeno quattro risposte sbagliate previste per ogni seme**, a tutti e due i livelli. Lo controllano `generateExercise` (l'esercizio non nasce) e la verifica automatica (controllo 1, con livello e seme). Si garantisce nella costruzione: si estrae di nuovo finché i quattro errori danno valori diversi, come nel generatore di prova `test/esercizi/fixtures/levels-generator.ts`. Con `truefalse` e `ordering` il livello 4 non si può fare: si cambia tipo di risposta solo in quel ramo (di solito `choice`).
- Aggiungere il 4 a un generatore che esiste: «Come aggiungere il livello 4 a un generatore», più sotto. In breve: il ramo nuovo viene **prima** degli altri (`if (level === 4) return buildLevel4(rng);`) e i livelli 1-3 non cambiano di una virgola.
- `switch` e tabelle sui tre livelli di base usano `basicLevel(level)` e `Record<BasicLevel, …>` (`src/generatori/comuni/levels.ts`): così restano completi senza `default`.
- Attenzione ai confronti già scritti: in molti generatori `level === 1 ? … : level === 2 ? … : …` manda il 4 nel ramo del 3. Dopo aver aggiunto il 4 a `levels` si rileggono tutti gli usi di `level`.
- Le domande lampo delle lezioni restano ai livelli 1-3 (`parseLesson` rifiuta gli altri).

**I campi dei composti** (`docs/COMPOSTI.md`, sezione 3.0; specifica, sezioni 4 e 5). Un esercizio composto è un generatore che dichiara `parts`; il resto dello schema è lo stesso. Il riferimento è `V1.M15.A02.g1`; come si costruisce: «Come scrivere un composto», più sotto.

```ts
skill: "V1.M15.A03",
lesson: "V1.M15.L02",
levels: [2, 3, 4, 5],                                  // mai il livello 1
parts: ["V1.M09.A05", "V1.M06.A04"],                   // le abilità di base che combina
// …e in generate, ogni risposta sbagliata è UN errore in UN pezzo, poi la catena prosegue giusta:
wrong: [
  { error: "COND.LOGARITMO", value: senzaDominio, part: "V1.M09.A05", step: 1 },
  { error: "COND.DENOMINATORE", value: zeroIncluso, part: "V1.M06.A04", step: 4 },
],
```

- `part`: l'abilità del pezzo in cui nasce l'errore, una di quelle in `parts`. L'app ne dice il nome e rimanda alla **sua** lezione, non a quella del composto. Se l'errore è della strategia del composto (la lettura del testo), `part` si omette e resta `step`: «Torna alla lezione» porta già alla lezione giusta.
- `step`: il passaggio della soluzione, **contato da 1** come lo vede Andrea. Se si aggiunge un passaggio prima, i numeri si spostano: si ricavano dalla costruzione dei passaggi, non si scrivono a memoria. Nella soluzione quel passaggio è segnato con «Qui nasce l'errore».
- I due campi sono facoltativi, ma un composto senza non dice dove si è sbagliato. `defineGenerator` controlla `parts` (forma dei codici, niente doppioni, niente se stesso, livelli da 2); `generateExercise` e la verifica (controllo 1, con livello e seme) controllano che `part` stia in `parts` e `step` tra i passaggi; `test/generatori/elenco.test.ts` che le abilità in `parts` esistano e non siano a loro volta composte.
- Il registro dei tentativi non salva né `part` né `step`: si ricavano rigenerando l'esercizio (generatore, livello, seme) e valutando di nuovo.

**Verifica automatica** (specifica, sezione 12). Ogni generatore ha un test che la chiama e pretende zero problemi:

```ts
import { expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a04-g1";

it("V1.M06.A04.g1 supera la verifica automatica", () => {
  const report = verifyGenerator(generator);            // 2.000 semi per ogni livello
  expect(report.problems, formatReport(report)).toEqual([]);
  expect(report.warnings).toEqual([]);
});
```

`verifyGenerator` fa i nove controlli della specifica su ogni esercizio; se qualcosa non va, il rapporto dice **quale controllo, quale livello e quale seme** (per rivedere l'esercizio: `generateExercise(generator, livello, seme)`):

1. il generatore non si interrompe, rispetta lo schema (nei composti anche `part` e `step`), impiega pochi millisecondi;
2. stesso seme, stesso esercizio;
3. la risposta giusta è ben definita e supera `verify` (la verifica indipendente del generatore);
4. la risposta giusta rispetta i vincoli di forma dichiarati (`form`, `canonicalForm`);
5. nessuna risposta sbagliata prevista vale quanto la giusta, e le sbagliate hanno valori diversi tra loro;
6. i codici di errore esistono nel catalogo e sono dichiarati in `errors`;
7. i numeri delle risposte (giusta e sbagliate) stanno entro `limits`;
8. testo, risposte, passaggi e indizi si disegnano con KaTeX;
9. ci sono i passaggi e due indizi diversi.

Gli **avvisi** (`report.warnings`) non bocciano da soli, ma un generatore finito non ne ha: `verify` mancante, codici dichiarati in `errors` ma mai prodotti, pochissimi esercizi diversi. Se il rapporto segnala un problema si corregge **il generatore**: non si allargano i limiti e non si tolgono risposte sbagliate solo per far passare il controllo.

**Come scrivere `verify`**: una strada diversa da quella usata per costruire la risposta. Sostituire la soluzione nell'equazione, provare la disequazione in punti dentro e fuori dall'insieme, derivare la primitiva (`isAntiderivative`), moltiplicare i fattori (`equivalent(expand(risposta), polinomio)`), controllare `A·x = b` (`matMul`) o `A·v = λ·v` (`isEigenpair`). I conti si fanno esatti (`Rational`, `equivalent`), non in virgola mobile: sul bordo di un intervallo un numero approssimato sbaglia.

**Lista di controllo prima di salvare**

- [ ] `npm run typecheck` passa (schema rispettato, codici di errore esistenti);
- [ ] il test del generatore chiama `verifyGenerator` e non trova problemi né avvisi;
- [ ] il generatore ha la sua `verify`, indipendente dalla costruzione;
- [ ] se ha i livelli 4 o 5: quattro risposte sbagliate per ogni seme, e al livello 4 il testo sta in piedi con le cinque opzioni;
- [ ] se è un composto: `parts` dichiarate, e ogni risposta sbagliata con la sua `part` e il suo `step`;
- [ ] il testo dice che forma è richiesta e, se serve un'approssimazione, con quale arrotondamento;
- [ ] il generatore è nell'elenco del suo modulo (`src/moduli/vN/mNN.ts`) e il suo test sta nel percorso corrispondente (lo controlla `test/generatori/elenco.test.ts`);
- [ ] il test controlla anche il numero di risposte sbagliate e il riconoscimento degli errori scritti a mano;
- [ ] una ventina di esercizi per livello sono stati letti a occhio;
- [ ] il generatore non ha toccato `src/motore/` né `src/esercizi/`.

## Come replicare un generatore

I generatori di riferimento sono dodici: cinque scritti nella sessione 3, quello dei limiti nella sessione E1, tre nella sessione E2 (primitive, equazioni differenziali, scelta multipla «verdetto: criterio»), quello vero o falso con i generatori di V1.M01, il riordino con quelli di V1.M11, il composto con V1.M15.A02. Coprono i tipi di risposta più usati: ogni generatore nuovo parte da uno di loro.

| Se la risposta è… | Copia | Che cosa mostra |
| --- | --- | --- |
| un insieme di soluzioni (disequazioni, domini, equazioni con più soluzioni) | `src/generatori/v1/m06/a04-g1.ts` — disequazioni fratte | zeri scelti prima, tabella dei segni nei passaggi, errori fatti con `solutionFromSigns`, verifica per punti con conti esatti |
| un'espressione in una forma precisa («scomponi», «sviluppa», «semplifica») | `src/generatori/v1/m04/a07-g1.ts` — scomposizione | fattori scelti prima e moltiplicati, vincolo `form`, passaggi scritti dal motore, errori scritti fattore per fattore |
| un'espressione in qualunque forma equivalente (derivate, primitive, semplificazioni) | `src/generatori/v2/m06/a03-g1.ts` — derivate | modello a pezzi (`Part`), regola applicata per esteso, errori = la regola applicata male, doppia verifica (simbolica e numerica) |
| un numero esatto (determinanti, valori, limiti finiti, probabilità) | `src/generatori/v3/m03/a01-g1.ts` — determinante | estrazione ripetuta finché i numeri sono puliti e gli errori danno risultati tutti diversi, verifica con un altro algoritmo |
| una matrice o un vettore (sistemi, prodotti, inverse) | `src/generatori/v3/m02/a01-g1.ts` — sistemi con Gauss | costruzione `L·U` perché i conti restino interi, passaggi registrati dal motore, verifica `A·x = b` |
| il valore di un limite (numero, `+∞`, `−∞`, «non esiste») | `src/generatori/v2/m03/a01-g1.ts` — limiti di successioni | un modello per forma di esercizio e un «piano» (`planOf`) che dà espressione, limite, errori e passaggi; risposte sbagliate con `distinctWrongLimits`; verifica con la prova numerica `confirmsLimit` (`src/generatori/comuni/limits.ts`): valori vicino al punto, posti pari e dispari |
| una primitiva (vale qualunque costante abbia) | `src/generatori/v2/m09/a01-g1.ts` — integrali indefiniti | `check: { kind: "antiderivative" }`: la risposta si deriva; l'ultima sbagliata è la primitiva senza `+ c`; primitive sbagliate filtrate per derivata |
| la soluzione di un'equazione differenziale | `src/generatori/v2/m12/a02-g1.ts` — secondo ordine | `check: { kind: "differentialEquation" }`: sostituzione, numero di costanti, condizioni di Cauchy; sbagliate filtrate con `checkVerdict` e `sameUnderCheck`; verifica simbolica con `solvesSymbolically` |
| un verdetto con la sua giustificazione (convergenza, criteri) | `src/generatori/v2/m11/a01-g1.ts` — serie | `choice` «**Verdetto**: perché»; il modello dichiara il comportamento (esponente, rapporto) e `verify` lo controlla numericamente sulla funzione del testo |
| un'affermazione vera o falsa (appartenenza, inclusione, logica) | `src/generatori/v1/m01/a01-g1.ts` — appartenenza e inclusione | si sceglie prima il valore di verità, poi l'affermazione che lo ha; `error` solo sulle affermazioni nate da un errore tipico (`{a} ∈ A`, `∅ ⊆ A`), le altre danno `NON_CLASSIFICATO`; verità ricalcolata dalla definizione dei simboli (`holds`, numero per numero, in `comuni/natural-sets.ts`); il test controlla che vere e false siano circa metà e metà |
| un riordino (passi di una costruzione, di una procedura) | `src/generatori/v1/m11/a08-g1.ts` — costruzioni con riga e compasso | il modello è la costruzione, `draftOf` scrive i passi nell'ordine giusto (il primo, con i dati, fisso); ogni passo usa qualcosa creato dal passo subito prima, così l'ordine giusto è uno; `verify` rifà la costruzione con le coordinate (ogni passo dichiara che cosa usa e crea) e controlla il risultato; il test prova l'ordine giusto, l'ordine di partenza e ogni scambio di due passi vicini |
| un esercizio composto (più abilità in catena), con qualunque tipo di risposta | `src/generatori/v1/m15/a02-g1.ts` — domini composti | la catena di pezzi (`ChainPart`) percorsa da `compose` (`comuni/composti.ts`): ogni errore è una svista in un pezzo, portata fino in fondo, con `part` e `step` scritti da soli; livelli 2-5; verifica sulla formula del testo letta nodo per nodo (`definedAt`, `comuni/domains.ts`). Vedi «Come scrivere un composto» |

Per la scelta multipla scritta a mano il riferimento è `V2.M11.A01.g1`; per il riordino **`V1.M11.A08.g1`** (passi delle costruzioni con riga e compasso, nella tabella qui sopra). Indicazioni per quei tipi:

- **`choice`** scritta a mano: solo quando la risposta non è un oggetto matematico (una proprietà, un metodo da scegliere). Ogni opzione sbagliata ha il suo codice di errore, come le risposte sbagliate previste.
- **`truefalse`**: un'affermazione costruita all'indietro, vera o falsa con la stessa probabilità; l'affermazione falsa è quella che nasce da un errore tipico, e il codice di chi risponde il contrario va nel campo `error` della risposta. Due soli esiti: niente scelta multipla.
- **`ordering`** (riordino). Come lo mostra l'app: gli elementi partono mescolati da `orderingStart` (deterministico dal seme, mai nell'ordine giusto, i fissi al loro posto), Andrea li sposta con le frecce ↑ e ↓ (`ReorderList`), conferma; giusta solo se l'ordine è esattamente quello di `items`; dopo la risposta vede ogni posto con ✓ o ✗ e l'ordine giusto. Niente scelta multipla, niente risposte sbagliate previste: un ordine sbagliato dà il codice del campo `error` (uno solo per esercizio) oppure `NON_CLASSIFICATO`. Esempio funzionante, solo per i test: `test/esercizi/fixtures/ordering-generator.ts` (ordine delle operazioni, `CALC.PRECEDENZA`). Indicazioni seguite da **`V1.M11.A08.g1`**, il riferimento:
  - **Un solo ordine giusto.** Ogni passo deve dipendere da quello prima: nomina un punto, un arco o una retta costruiti al passo precedente («Con centro in $C$, lo stesso raggio…»). Due passi indipendenti (due archi con centri diversi e stesso raggio) si uniscono in un passo solo, oppure il secondo si segna `fixed`. È la stessa regola delle dimostrazioni («Riordina funziona solo se l'ordine giusto è uno»).
  - **Fissi**: di solito il primo («Sono dati il segmento $AB$…») e al più un terzo degli elementi; almeno due elementi spostabili (lo controlla `generateExercise`), meglio da tre a sei: più di sette passi su un telefono sono troppi da far scorrere.
  - **All'indietro**: il modello è la costruzione (quale delle quattro, quali lettere, quali dati); `draftOf` scrive i passi nell'ordine giusto. Il `rng` sceglie costruzione, lettere e formulazioni, non l'ordine: lo mescola l'app.
  - **Livelli**: 1 = una costruzione con tre o quattro passi, i nomi dei punti già nel testo; 2 = cinque o sei passi, punti da nominare lungo la strada; 3 = due costruzioni concatenate (prima la perpendicolare da un punto, poi la parallela), al più sette passi. Ogni elemento si usa: niente passi in più da scartare (non sarebbe più un riordino).
  - **Errore**: `error` è il codice dell'errore che fa chi sbaglia l'ordine. Il catalogo oggi non ha un errore adatto alle costruzioni: prima del generatore si aggiunge la voce in GEO (sezione «Catalogo degli errori»), per esempio «passo che usa un punto non ancora costruito». Non si usa un codice che parla d'altro.
  - **Testo e passi**: il testo dice che cosa ordinare («Metti in ordine i passi per costruire l'asse del segmento $AB$»); ogni elemento è una frase con le lettere in `$…$`; `steps` ripete i passi in ordine con il perché di ognuno (non solo il testo degli elementi); i due indizi orientano («da quale dato parti?», «quale punto serve per tracciare la retta finale?»).
  - **`verify`**: ricostruisce la costruzione con le coordinate (numeri esatti, `Rational` o `Surd`) seguendo gli elementi nell'ordine giusto e controlla il risultato (la retta trovata è davvero l'asse, la bisettrice, la perpendicolare, la parallela) e che ogni elemento usi solo punti costruiti prima.
  - **Test**: `verifyGenerator` senza problemi né avvisi; per ogni seme provato che l'ordine giusto sia accettato, che l'ordine di partenza (`orderingStart`) dia il codice dell'errore, che ogni scambio di due elementi vicini spostabili sia sbagliato (prova che l'ordine giusto è uno solo a meno di passi uguali, che non devono esserci); nessun elemento uguale a un altro.
  - Il generatore di prova resta solo per i test dell'interfaccia.

**La struttura, uguale in tutti.** Un file ha sempre queste parti, in quest'ordine:

1. **Commento in cima**: che cosa allena, come è costruito all'indietro, che cosa cambia tra i tre livelli.
2. **Il modello** (`interface Model`): i pochi dati che definiscono un esercizio (gli zeri, i fattori, i pezzi della funzione, la matrice). Tutto il resto si ricava da lì.
3. **`buildModel(level, rng)`**: sceglie la soluzione e costruisce il modello. È l'**unico** punto che usa `rng`. Ogni livello ha la sua funzione (`buildLevel1`, …); dentro un livello, `rng.pick([...] as const)` sceglie la «forma» dell'esercizio e uno `switch` la costruisce.
4. **`draftOf(model)`**: dal modello ricava risposta giusta, risposte sbagliate, passaggi, indizi, testo. Non usa `rng`.
5. **`verify(exercise)`**: ricostruisce il modello con `buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed))` e controlla la risposta per una strada diversa da quella di `draftOf`.

**Procedura**

1. Scegli il riferimento dalla tabella e copialo nel posto del nuovo codice (`src/generatori/<volume>/<modulo>/<abilità>-g1.ts`); copia anche il suo test in `test/generatori/…` con lo stesso percorso.
2. Cambia `code`, `skill`, `lesson`, `title`. I codici di lezione e di abilità si prendono dalla scaletta (o da `STATO.md`): non si inventano.
3. Riscrivi il **modello** e `buildModel` per il nuovo argomento. Decidi prima a parole i tre livelli e scrivili nel commento in cima.
4. Elenca gli **errori tipici** dell'argomento, guardando il catalogo (`src/errori/catalog.ts`). Per ognuno scrivi nel commento come si manifesta («moltiplica per il denominatore: resta numeratore ⋛ 0») e poi il codice che **rifà il conto con quell'errore**. Se l'errore giusto nel catalogo non c'è, lo aggiungi (sezione «Catalogo degli errori»): non si usa un codice che parla d'altro, perché la spiegazione che Andrea leggerebbe sarebbe sbagliata.
5. Passa i candidati a `distinctWrongSets`, `distinctWrongExpressions` o `distinctWrongMatrices` (`src/generatori/comuni/wrong.ts`): tengono solo le risposte diverse dalla giusta e tra loro. Un candidato che per certi numeri non ha senso vale `null`. L'ordine conta: i primi quattro diventano le opzioni della scelta multipla, quindi gli errori più importanti vanno per primi.
6. Scrivi passaggi e indizi. Dove il motore sa già scrivere i passaggi (`factorPolynomial`, `gaussElimination`, `signStudySteps`, `solveQuadratic`, `ruffini`), si usano i suoi.
7. Scrivi `verify` (vedi sotto «Come scrivere `verify`»).
8. Aggiungi il generatore all'elenco **del suo modulo**, `src/moduli/<volume>/<modulo>.ts` (per `V1.M06.A04.g1`: `src/moduli/v1/m06.ts`): una riga di `import` (`import a04g1 from "../../generatori/v1/m06/a04-g1";`) e il nome in `generators`, in ordine di abilità. Nessun altro file da toccare: il registro dei moduli è fisso e l'indice leggero lo calcola la compilazione. Un generatore nell'elenco di un altro modulo fa fallire `test/generatori/elenco.test.ts`.
9. Esegui il test. Poi **leggi una ventina di esercizi** per livello, con risposte sbagliate e passaggi: la verifica automatica non vede un testo goffo, un esercizio banale o un errore poco credibile. Basta un test provvisorio che stampa `generateExercise(generator, livello, seme)` per i semi da 0 a 20.
10. Aggiungi le righe del generatore a `test/generatori/semi-congelati.test.ts` (due semi per livello): il test fallisce finché mancano.

**Che cosa deve contenere il test del generatore** (oltre a `verifyGenerator`): quante risposte sbagliate ha ogni esercizio (almeno tre dal livello 2 e quattro dal livello 4, per **ogni** seme provato e non «quasi sempre», perché l'esercizio possa diventare una scelta multipla); che la risposta giusta **scritta come la scriverebbe Andrea** sia accettata da `evaluateResponse` e ogni risposta sbagliata sia riconosciuta con il suo codice; per i generatori con vincolo di forma, che la risposta equivalente ma nella forma sbagliata dia `FORMA.NON_RICHIESTA`. Un test che gira su centinaia di semi ha un tempo massimo esplicito (`}, 30_000);`): su GitHub i test vanno circa tre volte più piano che in locale, e il limite normale è di 5 secondi.

**Abitudini che evitano i difetti più comuni**

- **Numeri sotto controllo alla fonte.** Se una risposta (anche sbagliata) esce dai `limits`, non si allargano i limiti: si restringono i numeri estratti, oppure si estrae di nuovo finché l'esercizio va bene (come fa `draw` nel determinante), sempre con lo stesso `rng`.
- **Errori che coincidono.** Capita che per certi numeri due errori diano la stessa risposta, o la risposta giusta. Se capita di rado, basta `distinctWrong…`, che scarta il doppione. Se capita spesso, si cambia la costruzione in modo che non capiti (nelle disequazioni fratte la posizione del fattore comune dipende dal verso; nei sistemi si accettano solo i numeri per cui i tre errori danno tre vettori diversi).
- **Una forma, tanti errori possibili.** Una forma di esercizio che lascia meno di due errori credibili (per esempio una frazione con il denominatore sempre positivo) si limita ai casi in cui gli errori ci sono, oppure si toglie.
- **Scrittura a mano.** Le espressioni mostrate si scrivono come su un quaderno: `−x` e non `−1x`, il meno davanti alla frazione, niente parentesi doppie. Il generatore decide la forma che mostra; `simplify` da solo non basta sempre.
- **Semi congelati.** `test/generatori/semi-congelati.test.ts` controlla il testo di due semi fissi per ogni generatore e livello: se cambia, vuol dire che è cambiato l'ordine delle estrazioni (o una forma, o un peso), e gli esercizi già salvati nel registro di Andrea non sono più gli stessi. Cambiare si può, ma è una decisione: si aggiorna la riga e si scrive il motivo in `STATO.md`. Per aggiungere scelta a una forma senza toccare le altre, l'estrazione nuova va **dentro** il ramo di quella forma.
- **Varietà.** Ogni livello deve dare almeno 100 esercizi diversi, e nessun esercizio deve uscire in più del 4% dei semi: la verifica automatica lo conta e avvisa. Il difetto tipico è una forma con pochi esercizi possibili che pesa quanto le altre (`x⁴ − t⁴` ha cinque esercizi: con un quinto delle estrazioni, `x⁴ − 1` usciva una volta su quindici). Rimedi: ripetere nell'elenco di `rng.pick` le forme ricche (i pesi), allargare i numeri della forma povera, aggiungere una forma. Prima di chiudere, conta gli esercizi diversi per livello.
- **Passaggi completi.** La soluzione mostra ogni conto in cui si può sbagliare: niente «si calcola allo stesso modo» o «risolvi dal basso verso l'alto» senza i numeri. Se un errore tipico del generatore nasce in un passaggio (il segno nel trasporto, il segno di un trinomio), quel passaggio deve esserci, scritto per esteso.
- **Una riga, uno schermo.** Una formula a centro pagina più larga di un telefono scorre di lato e il risultato resta fuori vista: una matrice e il suo conto, o una catena di tre uguaglianze, si spezzano in due formule.
- **Stesso fattore, una potenza.** Nelle risposte costruite a pezzi (anche in quelle sbagliate) un fattore ripetuto si scrive come potenza: `(x + 3)²(x − 3)`, non `(x + 3)(x + 3)(x − 3)`.
- **Ogni forma, i suoi errori.** Ogni errore tipico che una forma di esercizio rende possibile deve avere la sua risposta sbagliata. Se compare `−x`, c'è il verso non invertito (`DISEQ.VERSO_NON_INVERTITO`); se c'è un denominatore, la condizione dimenticata; se c'è un trasporto, il segno. La revisione 4b ha trovato proprio questo buco nelle disequazioni fratte.
- **Tre risposte sbagliate per ogni seme, non «quasi sempre».** Dal livello 2 il test lo controlla su tutti i semi provati. Se per certi numeri restano due sole risposte, si cambia la costruzione in quei casi (nelle fratte: lo zero doppio con verso stretto prende l'uguale).
- **Un errore tipico aggiunto dopo non cambia gli esercizi già pubblicati.** In quasi tutti i generatori il numero di sbagliate diverse decide quali numeri si accettano: una sbagliata in più, messa nel conto, cambia i semi. Quella nuova si aggiunge **solo in `draftOf`**, dopo che i numeri sono stati accettati (`distinctWrong…([...wrongAnswers(model), nuova])`); nelle catene si segna `late: true` e la scelta dei numeri guarda `composite.count`, non `composite.wrong.length`. Chat 12: senza questo accorgimento un errore in più in `V1.M03.A05` cambiava un testo su tre.
- **La forma si sceglie una volta sola, fuori dal ciclo che riprova.** `for (;;) { const form = rng.pick(…); … if (sbagliate < 3) continue; }` fa sparire in silenzio le forme con poche sbagliate: escono sempre le altre (chat 12, D01-10: undici generatori, uno chiedeva «prodotto di potenze» mai). Si scrive `const form = rng.pick(…); for (;;) { … }`; se la forma non riesce ad avere le sue sbagliate il ciclo non finisce, e lo si vede subito invece che mai. `test/generatori/forme.test.ts` conta quanto spesso escono quelle che erano sparite: se un generatore nuovo ha una forma che si scarta spesso, si aggiunge una riga lì.
- **Passaggi e indizi si rileggono da soli** (`test/generatori/passaggi.test.ts`, trenta semi per livello di ogni generatore): conti sbagliati, uguaglianze false, il risultato scritto dentro un indizio. Un generatore nuovo entra senza fare niente; se trasforma un'espressione si aggiunge a `IDENTITIES`. **Non vede** una regola falsa scritta a parole: quella la trova solo chi legge.
- **Il testo è quello che conta.** `verify` ricostruisce il modello dal seme, quindi non vede un testo scritto male da `draftOf` (un segno perso, un numero sbagliato nel LaTeX). Dopo aver letto gli esercizi a occhio, rifai il conto **a partire dal testo mostrato** per qualche centinaio di semi, con uno script sympy fuori dal repository (`pip install sympy`): legge il LaTeX del testo, risolve, confronta con la risposta. È la prova che ha controllato i 26.718 esercizi della revisione 4b; annota in `STATO.md` che l'hai fatta.
- **Risposte di tipo insieme con scritture nuove.** Se Andrea deve scrivere soluzioni di forma nuova (punti isolati, periodi, `e`, `ln 2`), aggiungi alcune risposte giuste del generatore al test di `test/app/moduli.test.ts` che le scrive un carattere alla volta: se l'anteprima dà per sbagliato un pezzo di risposta giusta, si aggiunge una chiusura a `SET_ENDINGS` (`src/app/risposta/preview.ts`).
- **Tempi su GitHub.** Le sue macchine impiegano fino al doppio di quella locale. Il limite normale di un test è 30 secondi (`testTimeout` in `vitest.config.ts`): chi in locale ne dura più di 10 ha il suo (`}, 120_000);`). Senza, passa in locale e fallisce su GitHub: è successo nella sessione 4b e nella chat 11 del controllo generale.
- **Strumenti comuni.** `src/generatori/comuni/` contiene quello che serve a più generatori (`rationalAt` per il valore esatto in un punto, `distinctWrong…`; per i limiti `limitLatex`, `distinctWrongLimits`, `confirmsLimit` in `limits.ts`; per i polinomi scritti termine per termine `termWriter` in `terms.ts`; per il calcolo letterale monomi e polinomi in x e y con le operazioni fatte a mano, anche sbagliate apposta, in `monomials.ts`, e le frazioni algebriche scritte a fattori, con semplificazione, C.E. e scomposizioni sbagliate tipiche, in `fractions.ts`; per le disequazioni `inequalities.ts`: versi, semiretta «x ⋛ v», soluzione esatta di un polinomio di grado al più 2 ⋛ 0 con le radici (`polySet`), e la verifica per punti `agreesEverywhere`, che prova la disequazione del testo anche con radici e valori assoluti). Nei test, `test/generatori/scrivi.ts` scrive una risposta come la scriverebbe Andrea (`limitText`, `plainText`).
- **Limiti.** Il motore non calcola limiti: il valore si legge dai dati scelti (coefficienti dominanti, sviluppi tenuti come frazioni esatte) e `verify` lo conferma con i valori vicino al punto. Con i numeri in virgola mobile un limite finito grande (`e¹²`) non va scambiato per un infinito, e le potenze che escono dalla portata (`(1 + 1/n)^(n²)`) vanno provate con `n` piccoli (`scales`). Una somma dopo `lim` va tra parentesi (lo fa `limitLatex`). Una funzione che serve a un secondo generatore si sposta lì; una funzione di matematica vera va nel motore, in una sessione dedicata, non dentro un generatore.

**Trappole emerse con i generatori di V1.M04.**

- Sulla tastiera del telefono le lettere sono solo `x`, `y`, `n`, `k`, `c`: nel calcolo letterale si usano `x` e `y` (mai `a`, `b`).
- Una risposta già nella forma del testo è equivalente alla giusta: negli esercizi «calcola», «sviluppa», «semplifica» serve il vincolo (`expanded`, `factored`, `reducedFraction`), e il test controlla che il testo copiato dia `FORMA.NON_RICHIESTA`.
- Le condizioni di esistenza come insieme: sul telefono non c'è un tasto per «e» (∧), ma i valori esclusi si scrivono uno dopo l'altro, `x ≠ 2; x ≠ 3` (o `x ≠ 2; 3`, `x ≠ ±3`): si escludono tutti. `x ≠ 2 ∨ x ≠ 3` invece vale ℝ, come dice la logica.

**Trappole emerse con i generatori di V1.M05.**

- Equazioni: la risposta è un insieme di punti (`points`, oppure `emptySet`, `allReals`); per costruirla, per i conti esatti con le radici e per la verifica «dai candidati» c'è `src/generatori/comuni/equations.ts`. Nei test `solutionsText` (`test/generatori/scrivi.ts`) scrive «x = 2 ∨ x = −3».
- `sympy.solveset` sui reali accetta $\sqrt{-7} = \sqrt{-7}$ (lavora nei complessi): nel ricalcolo dal testo delle irrazionali si scartano a mano le soluzioni con un radicando negativo. `parse_latex` legge `x\left(…\right)` come una funzione: si scrive `x \cdot (…)`; il valore assoluto va scritto con le barre semplici.
- Una retta più ripida di quella dentro le barre incontra sempre il grafico di $|A|$: «tutte e due le candidate da scartare» in $|px + q| = mx + n$ richiede $|m| < |p|$ (altrimenti l'estrazione non finisce mai).
- Una forma che si accetta sempre accanto a forme che si scartano spesso finisce per pesare molto più del previsto: contare gli esercizi per forma, non solo quelli diversi.

**Trappole emerse nella sessione E2.**

- `rng.intExcept(min, max, lista)` esclude **solo** la lista: lo zero va messo nella lista se non deve uscire.
- In `combinationLatex` (`comuni/ode.ts`) e simili, il coefficiente 1 si omette solo davanti a una lettera: un termine noto `±1` va scritto.
- Con un controllo speciale (`check`), una risposta sbagliata prevista che il controllo stesso riconosce (per esempio una soluzione con una costante sola) deve avere **quel** codice: filtrale con `checkVerdict` come in `V2.M12.A02.g1`.
- Valori esatti di integrali: `ExactSum` (`comuni/exact-sum.ts`) raccoglie i logaritmi spezzandoli nei primi; il numero si scrive con `toExpr()`.

**Trappole emerse con i generatori di V1.M06.**

- Se una forma si scarta spesso (frazioni che devono venire intere), scegliere la forma **una volta sola** prima del ciclo di estrazione e ripetere le estrazioni dentro la forma: con la scelta dentro il ciclo, in `V1.M06.A01.g1` le forme «facili» uscivano l'87% delle volte invece del 50%.
- Nelle disequazioni con le radici le risposte sbagliate possono avere estremi irrazionali o grandi: filtrarle con `cleanSurds` sugli estremi (come `cleanSet` in `A06` e `A07`), non solo sulla risposta giusta.
- Ricalcolo con sympy: `solveset` risolve anche le disequazioni con radici e valori assoluti; per i sistemi si interseca riga per riga di `\begin{cases}`, per le doppie disuguaglianze si spezza il testo nei due versi (`parse_latex` non legge una catena).

**Trappole emerse con i generatori di V1.M07.**

- Sistemi lineari: `src/generatori/comuni/linear-systems.ts` ha la soluzione esatta (`solveExact`), la classificazione 2×2 (`classify2`) e le equazioni scritte a mano (`linearSide`, `equationLatex`, `term`, `paren`). Molti errori si rifanno **risolvendo il sistema sbagliato** (un segno cambiato in una riga, il termine noto non moltiplicato): basta cambiare la riga e chiamare `solveExact`.
- Più coppie di soluzioni: la risposta `matrix` le confronta casella per casella, quindi il testo deve fissare l'ordine delle righe («con la $x$ minore nella prima riga») e le risposte sbagliate si ordinano allo stesso modo (`V1.M07.A05.g1`).
- Due errori diversi possono dare la stessa risposta per **ogni** seme (rette coincidenti: il segno sbagliato e $0 \cdot x = 0$ letto $x = 0$ danno lo stesso punto): `distinctWrong…` ne tiene uno solo e l'estrazione non finisce mai. Si conta prima, su carta, quante risposte diverse restano per ogni forma.
- Scelta tra affermazioni (verdetti con dei numeri dentro): le affermazioni si scrivono tutte con la stessa funzione (`statement`), così le opzioni si somigliano e la verifica confronta il testo esatto.

**Trappole emerse con i generatori di V1.M08.**

- Vero o falso con una teoria (iniettività, parità, proprietà delle funzioni elementari): si sceglie prima il **tipo** di affermazione, poi la verità, poi la configurazione; scegliendo la configurazione per prima, le forme con più affermazioni possibili pesano troppo (in `A03` l'immagine usciva quasi sempre).
- Un caso particolare può rendere vera un'affermazione nata come falsa: con $m = -1$ il punto $(q;\ 0)$ sta davvero sul grafico di $mx + q$ (`A07`); una funzione inversa di sé stessa ($4 - x$, $\frac{2x + 1}{x - 2}$) ha per risposta il testo (`A05`). La verifica per punti li trova: si escludono alla fonte.
- Coordinate di un punto: risposta `matrix` a una colonna, come i sistemi di V1.M07 (`A08`). Valori di un parametro: risposta `set` con `variable: "k"` (`A09`).
- `surdAt` valuta anche $|x|$ e le radici quadrate di razionali, ma lancia un errore con le radici cubiche: per la verifica di $\sqrt[3]{x}$ si usa `evaluate` con una tolleranza (`A07`).
- Ricalcolo con sympy: `parse_latex` legge `\sqrt[3]{x}` come $x^{1/3}$ (radice principale, complessa per $x < 0$): per il dominio si usa `real_root`; `is_monotonic` e `is_strictly_increasing` sbagliano con gli estremi chiusi, meglio contare le controimmagini con `solveset`.

**Trappole emerse con i generatori di V1.M11.**

- Angoli in gradi: risposta `deg(n)` (`src/generatori/comuni/geometry.ts`) con `form: ["degrees"]` e il testo che chiede il simbolo; la misura senza simbolo è `TRIG.GRADI_RADIANTI`. Se il testo non chiede il simbolo, `unit: "degrees"` e la sbagliata con quel codice è $30\pi$ (`V1.M10.A12.g1`). Con i binomi «$(ax + b)^\circ$» le risposte sbagliate si rifanno risolvendo l'equazione sbagliata (somma $90$ invece di $180$, segno nel trasporto) e si tengono solo se $x$ viene intero.
- Geometria con pochi codici: una forma che lascia un solo errore con la sua voce (lati di figure simili, settore in radianti) si toglie o si cambia, non si riempie con codici che parlano d'altro. Le terne pitagoriche danno numeri interi ma pochi esercizi: metà delle volte terna, metà numeri qualsiasi con i radicali, oppure più terne e un fattore di scala (contare gli esercizi diversi).
- Verifica di geometria: coordinate in virgola mobile (intersezioni di cerchi, formula di Gauss, prodotto misto, fette sottili per i solidi di rotazione) sono una strada diversa dai `Surd` del modello; attenzione ai segni (due piani simmetrici hanno i vertici alla stessa distanza, ma da parti opposte).

**Trappole emerse con i generatori di V1.M13.**

- Conteggi e probabilità: `src/generatori/comuni/counting.ts` ha fattoriali, disposizioni, coefficienti binomiali, permutazioni con ripetizione, `numberWrongs` (risposte sbagliate di tipo numero; con `probability` scarta i valori fuori da $(0; 1)$, che come opzioni non sono credibili) e i conteggi per le verifiche (`pascalRow`, `countArrangements`, `bigFactorial`). I fattoriali oltre $18!$ in virgola mobile non sono esatti: nelle verifiche si usa `bigFactorial`.
- Una forma che scarta spesso (somme di probabilità che superano $1$, denominatori fuori dai limiti) gonfia le forme che non scartano mai: in `A06` e `A07` la forma si sceglie una volta sola (`formOf`) e il ciclo estrae solo i numeri dentro la forma.
- Probabilità con $p = \frac12$ (monete): «tutti» e «nessuno» hanno la stessa probabilità, quindi l'errore sul contrario coincide con la risposta giusta; per «almeno uno» si usano dadi e urne con $p \neq \frac12$.
- Ricalcolo dal testo dei problemi a parole: i numeri si leggono con espressioni regolari forma per forma, e il conto si rifà contando gli esiti (`itertools`) o con sympy.

## Come aggiungere il livello 4 a un generatore

Vale per i generatori di `docs/COMPOSTI.md`, sezione 3.5. I riferimenti sono i nove generatori di V1.M09 e V1.M06 che ce l'hanno.

| Se il livello 4 è… | Guarda | Che cosa mostra |
| --- | --- | --- |
| «quale delle seguenti è vera» (o falsa), un ordine tra numeri; oppure il generatore è vero o falso | `src/generatori/v1/m09/a01-g1.ts` | risposta `choice` solo in quel ramo; ogni opzione è un'affermazione dei livelli 1-3, le quattro sbagliate una per errore; la verità si ricalcola in `verify` per tutte e cinque |
| la stessa domanda con una riscrittura nascosta | `src/generatori/v1/m09/a02-g1.ts` (esempio T1) | forme nuove nell'unione `Model`; un errore rifatto risolvendo l'equazione sbagliata; sbagliate con i logaritmi |
| la stessa domanda con una condizione nascosta | `src/generatori/v1/m09/a06-g1.ts`, `a07-g1.ts` | la condizione dimenticata e la condizione sostituita da «$x > 0$» sono due sbagliate con lo stesso codice |
| un'espressione al posto di un numero | `src/generatori/v1/m09/a04-g1.ts` | tipo di risposta diverso (`expression`) solo al livello 4 |
| un numero, ma le opzioni si leggono meglio scritte (potenze, intervalli, «del $25\%$») | `src/generatori/v1/m03/a04-g1.ts`, `a09-g1.ts`, `a10-g1.ts` | risposta `choice` con `tolWrongs` (`src/generatori/comuni/tol.ts`): ogni opzione porta una chiave con il suo valore esatto, così $2^{30}$ e $4^{15}$ non finiscono tra le stesse cinque |
| «quale deduzione è corretta», «quale numero è sicuramente…» | `src/generatori/v1/m02/a02-g1.ts`, `a07-g1.ts` | le affermazioni sono dati, la verità si decide provando i casi, e la soluzione dà un controesempio per ogni sbagliata |
| «quale deduzione è corretta» con ipotesi e affermazioni di molti tipi, o su numeri reali | `src/generatori/v1/m15/a01-g1.ts` | la verità la decide il codice per ogni affermazione possibile, e la giusta si sceglie dopo (vedi «Quesiti con affermazioni» in «Come scrivere un composto») |
| «quante soluzioni ha», «per quanti valori di $k$» | `src/generatori/v1/m05/a04-g1.ts`, `a08-g1.ts` | risposta `choice` con una chiave per opzione; la giusta si riconta in `verify` per un'altra strada. Se errori diversi danno lo stesso numero, l'opzione dice anche i valori |
| un'equazione che può essere impossibile o vera per infiniti valori | `src/generatori/v1/m05/a05-g1.ts`, `a07-g1.ts` | risposta `set` con intervalli; `verify` prova l'equazione su una griglia di numeri, perché gli zeri di un polinomio non bastano |
| una semplificazione con la condizione nascosta | `src/generatori/v1/m04/a09-g1.ts` | ogni opzione è una coppia (espressione, valori esclusi); un errore nel denominatore cambia anche le condizioni |
| la somma o il numero delle soluzioni di un'equazione goniometrica in un intervallo | `src/generatori/v1/m10/a10-g1.ts` (esempio T2), `a09-g1.ts` | risposta `number`; le soluzioni sono multipli razionali di $\pi$ (`anglesBetween`), il valore impossibile di $t$ dà le due soluzioni che avrebbe per simmetria; `verify` cerca le radici dell'equazione del testo su una griglia |
| «quali sono tutti gli $x$ per cui vale», con famiglie periodiche nelle opzioni | `src/generatori/v1/m10/a08-g1.ts` | ogni opzione è un insieme di angoli; la verità si ricalcola in angoli di prova esatti, e due opzioni con gli stessi angoli sono la stessa |
| un problema di geometria in cui le misure non sono date, o vanno preparate | `src/generatori/v1/m11/a05-g1.ts`, `a11-g1.ts` | rapporti che non dipendono dalle misure; `verify` inventa le misure e calcola le figure a fette sottili |
| «quale figura formano i punti che verificano…» | `src/generatori/v1/m12/a10-g1.ts` | la figura è un dato (`Locus`: circonferenze, rette, punti) e il testo dell'opzione nasce dai dati; `verify` confronta equazione e figura su una griglia e su punti presi sulla figura |
| «per quali valori di $k$», quando la risposta è uno o due numeri, tutti o nessuno | `src/generatori/v1/m07/a02-g1.ts`, `a04-g1.ts` | i valori speciali con il loro esito sono dati, e ogni errore li cambia (`parameterSlips`, `comuni/parameter-values.ts`); gli esiti si scelgono prima e i termini noti si ricavano, altrimenti si estrae a vuoto |
| «quante soluzioni ha», lette da due grafici o da un sistema | `src/generatori/v1/m07/a05-g1.ts`, `src/generatori/v1/m08/a09-g1.ts` | opzioni «due: … e …» con `countedOption` (`comuni/counted.ts`); `verify` riconta le radici per eliminazione o cercando i cambi di segno |
| «quale affermazione è vera» su funzioni, anche senza formula | `src/generatori/v1/m08/a06-g1.ts`, `a07-g1.ts` | ogni affermazione è un dato del catalogo dei livelli 1-3; senza formula, è sicuro solo quello che vale per molte funzioni di prova |
| un problema con un testo e più forme (conteggi, probabilità, medie) | `src/generatori/v1/m13/a02-g1.ts`, `a07-g1.ts`, `src/generatori/v1/m14/a05-g1.ts` | un `TolPlan` per forma (`src/generatori/comuni/tol-plan.ts`): testo, giusta, errori, passaggi, indizi; `drawPlanned` estrae finché le sbagliate sono quattro, `onlyCorrectHolds` prova le cinque opzioni contando |
| «dalla tabella si deduce che» | `src/generatori/v1/m14/a01-g1.ts` | ogni affermazione è un dato (che cosa conta, in che unità, che valore), la verità si conta sui dati |
| la negazione di una frase, «quale frase dice la stessa cosa», «allora di sicuro…» | `src/generatori/v1/m01/a07-g1.ts`, `a09-g1.ts` | la frase è una struttura; la chiave dell'opzione è il suo **significato** (vero o falso in ogni mondo piccolo), così due opzioni non dicono mai la stessa cosa |
| una disequazione che invita a dividere, semplificare, togliere il denominatore | `src/generatori/v1/m06/a03-g1.ts`, `a04-g1.ts`, `a06-g1.ts`, `a07-g1.ts` | la sbagliata principale è la scorciatoia, e viene per prima |

**Prima di scrivere.** La domanda da farsi non è «come lo rendo più difficile» ma «**quale scorciatoia sbagliata** prende chi ha due minuti e mezzo?». Il livello 4 si costruisce intorno a quella: dividere per $x^3$, elevare senza guardare il segno, leggere $2^{x + 1}$ come $2^x + 2$. Poi:

1. Scrivi su carta, per ogni forma, **almeno cinque errori** e rifai il conto su un esempio: per certi numeri due errori danno lo stesso valore, e ne servono sempre quattro diversi. Se una forma ne ha solo tre (per esempio $a^x + k\,a^{-x} = s$ con due valori di $t$ positivi), si limita ai numeri che ne danno quattro o si toglie: non si riempie con codici che parlano d'altro.
2. Tutti i passaggi stanno nella lezione dell'abilità. Se serve quella di un'altra abilità è un composto (`docs/COMPOSTI.md`, 3.0) e non va qui.
3. Due o tre forme bastano, con pesi diversi. Numeri puliti: la difficoltà è vedere la strada.

**Il codice, in ordine**

1. Prima di toccare il file, salva **per intero** (testo, opzioni, passaggi, indizi) qualche centinaio di semi dei livelli 1-3, con uno script fuori dal repository (vedi sotto). Alla fine il confronto deve dare zero differenze. I semi congelati non bastano: guardano due testi per livello, e una modifica a una funzione condivisa cambia di solito i passaggi, non il testo. È successo in `V1.M06.A04`: una nota pensata per $(x - 3)^2$ cambiava anche quella di $x^2$ al livello 3.
2. Le forme nuove si aggiungono all'unione `Model` (o in un campo facoltativo `tol`): il compilatore indica ogni `switch` da completare. Un `buildLevel4(rng)` a parte, chiamato nella **prima riga** di `buildModel`. Dentro: la forma si sceglie **una volta**, poi si estraggono i numeri finché `wrongAnswers(model).length >= TOL_WRONG`.
3. Un ciclo che non finisce mai è il difetto più facile da introdurre: se una combinazione estratta fuori dal ciclo non può dare quattro sbagliate, la pagina si blocca. Prova subito 2.000 semi contando le estrazioni; se una forma ne scarta più di nove su dieci, si costruisce meglio.
   È successo in `V1.M04.A09`: la forma in cui si semplifica tutto lasciava due sole sbagliate diverse, e la verifica restava ferma senza dire niente. Durante la scrittura, un contatore nel ciclo che lancia un errore con il nome della forma lo trova in un secondo (poi si toglie).
4. Le funzioni dei livelli 1-3 non si riordinano: se al livello 4 le sbagliate vanno in un altro ordine, si fa un elenco a parte (`if (model.tol) return distinctWrongSets(…)`).
5. `errors` cresce con i codici nuovi, `levels` diventa `[1, 2, 3, 4]`, il commento in cima descrive il livello 4 e i suoi errori. `limits` resta com'è: un candidato con numeri troppo grandi vale `null`.
6. Opzioni scritte come testo: `numberOption(valore)` (la chiave è il valore esatto) e `missingData(motivo)` («non si può dire», con il suo errore) sono in `comuni/tol.ts`.
7. Quello che serve a due generatori va in `comuni/` (`mixed-exponentials.ts` per $4^x - 2^{x + 1} - 8$, usato da `V1.M09.A02` e `A07`).

**Le cinque opzioni**

- **Il generatore dà tutte le sbagliate sensate, almeno quattro, dalla più importante**: prima la scorciatoia e la condizione dimenticata (la prima si vede sempre), poi verso e segni, per ultimi gli estremi inclusi o esclusi. Quali quattro si vedono lo decide `tolAnswer` (`src/esercizi/tol-options.ts`), una volta per tutte: niente `.slice(0, TOL_WRONG)`.
- **Perché così.** Se ogni sbagliata è la giusta con un cambiamento solo, la giusta è quella che somiglia a tutte le altre: prima della chat 12 chi non sapeva niente e sceglieva «quella con più pezzi in comune» indovinava il 36% delle volte invece del 20%. Adesso la giusta è il «centro» delle opzioni circa una volta su cinque, e il suo posto tra i numeri in ordine cambia da un seme all'altro. Lo prova `test/esercizi/opzioni-tol.test.ts` su tutti i generatori: un generatore nuovo che si lascia indovinare lo fa fallire.
- **Due errori insieme.** Servono opzioni che sbagliano due cose, altrimenti il centro resta la giusta. Per insiemi, numeri e testi con dei numeri le ricava `tol-options.ts` da quelle con un errore solo; nelle catene le dà `twice()` di `compose` (`tolWrongsOf(composite)`); dove l'automatismo non arriva le scrive il generatore, con il secondo codice in `also`: `{ ...both("ALG.LOG_POTENZA", "COND.LOGARITMO"), value }` (`comuni/tol.ts`). Se un generatore ne scrive almeno una, quelle automatiche non si aggiungono. Chi sceglie un'opzione così legge tutti e due gli errori. Solo al livello 4: ai livelli 1-3 vale ancora un errore per risposta.
- **`note`**: la spiegazione scritta per questo caso, al posto di quella del catalogo quando parlerebbe d'altro («Gli zeri del numeratore non si escludono: …»). Il codice resta, per il diario.
- Gli insiemi si scrivono da soli come al TOL (`setInWords`): «$x < 2$ oppure $x > 5$», «$x \ne 3$», «ogni valore reale di $x$», «nessun valore di $x$». Gli intervalli restano ai livelli dove si risponde scrivendo.
- Attenzione a quello che si impara a scartare: se $\varnothing$ o $\mathbb{R}$ compaiono sempre e non sono mai giuste, sono un'opzione regalata. Un trinomio sbagliato senza zeri reali vale `null`, non $\varnothing$. La cura migliore è una forma in cui ogni tanto sono la risposta giusta (`V1.M09.A06`: tutte e due le soluzioni da scartare), scelta con `rng.fork("nome")` così gli altri semi restano identici. Dove non si può, `rare: true` (o `markRare`, `comuni/wrong.ts`): l'opzione si vede solo ogni tanto, e solo se ne restano altre quattro («non si può dire», una somma di angoli senza $\pi$).
- Conta, su un paio di migliaia di semi, **quante volte è giusta ogni opzione quando compare** (con i numeri sostituiti da `#`): se «$\varnothing$» è giusta tre volte su quattro, o l'unico intervallo aperto lo è sempre, si aggiunge una forma o una sbagliata che pareggi il conto (`V1.M05.A05`, `A08`).
- Guarda anche **dove** sta la giusta tra le opzioni: se è sempre quella di mezzo (due intervalli vicini, uno sopra e uno sotto) o l'unica scritta con una certa base, si riconosce senza fare il conto. In `V1.M03.A09` un campo del modello decide quali vicini mostrare.
- In una stima («misura circa») le sbagliate devono essere lontane dalla giusta: in `V1.M10.A01` la proporzione capovolta dava $1{,}8$ radianti accanto a $1{,}7$. Un candidato troppo vicino vale `null`.
- Un'affermazione vera per ogni esercizio (una funzione monotona ha «al più una» soluzione) sarebbe sempre l'opzione giusta quando compare: se ne aggiunge una falsa con le stesse parole ($|f(x)| = 3$ ha «al più una» soluzione, `V1.M08.A06`).
- Con le opzioni numeriche conta **in che posto cade la giusta tra le cinque in ordine**, forma per forma. `tolAnswer` lo fa variare, ma solo se tra le sbagliate ce ne sono di più grandi e di più piccole: se la giusta è per forza la più grande si aggiunge una forma (`V1.M15.A05`: chi entra nel gruppo è più vecchio o più giovane della media).
- Un'opzione che compare solo in un caso dice da sola di che caso si tratta (in `V1.M01.A09` «esattamente $20$» usciva solo con una deduzione possibile): si mette ogni tanto anche negli altri.
- Le opzioni si leggono in fretta: niente radici con frazioni complicate ($\frac{4\sqrt{10}}{5}$) se si può evitare.

**Testo, passaggi, indizi**

- Il testo finisce con «è:» o con una domanda: «L'insieme delle soluzioni di $…$ è:», «Quale delle seguenti disuguaglianze è **vera**?». Mai «Risolvi», mai «scrivi».
- Gli indizi dei livelli 1-3 spiegano come si scrive la risposta: al livello 4 non servono, se ne scrivono altri due.
- Un numero estratto dentro una frase cambia articolo e concordanza («dei $8$», «$1$ persone hanno»): si gira la frase («in totale $8$»), si usano `il` e `del` di `comuni/word-problems.ts`, e alla fine si cercano con uno script gli articoli davanti a $1$, $8$, $11$, $80$.
- I passaggi dicono perché la scorciatoia è sbagliata («Non dividere per $x^3$: può essere negativo»). Una formula per riga: due uguaglianze con la freccia in mezzo escono dallo schermo.

**`verify`** ricostruisce il modello e prova la disequazione **com'è scritta nel testo** (con i membri scambiati, se il testo li scambia). Per i punti con una radice irrazionale `surdAt` dà `null`: lì si usa il valore numerico (`tolHolds` in `V1.M06.A06`).

**Test**

- `expectTolLevel(generator, semi)` (`test/generatori/livello4.ts`): cinque opzioni diverse per ogni seme, testo e indizi senza «scrivi», ogni opzione riconosciuta con il suo errore; restituisce i codici usciti. Il test che pretende tutti i codici dichiarati (`toEqual(generator.errors)`) li aggiunge ai suoi.
- `tolOptions(generator, seme)`: testo, giusta e **le prime quattro sbagliate del generatore** con il loro errore, per fissare gli esempi di `docs/COMPOSTI.md`. Non sono per forza le quattro che si vedono.
- Se la batteria intera non finisce in una volta (l'ambiente si può riavviare), si divide: `npx vitest run --shard=1/8 --reporter=dot --silent`, poi `2/8` e così via.
- `verifyGenerator` prova da solo anche il livello 4: alza il tempo massimo del test se era sotto i 120 secondi.
- Due righe nuove nei semi congelati, **nessuna cambiata**.
- Prima di caricare si esegue anche tutta `test/app`: alcuni test elencano i generatori per livello, e un livello 4 nuovo li cambia (è successo a `composti-vista.test.ts`, ripasso misto di V1.M09).

**Ricalcolo con sympy dal testo** (300 semi per generatore, script fuori dal repository). Il modo che ha funzionato: un piccolo lettore scritto a mano per il LaTeX del testo e delle opzioni (`parse_latex` sbaglia $\ln^{2} x$, $\log_2 x^{2}$ e `x\left(…\right)`); poi i **punti critici** esatti (zeri di polinomi con `real_roots`, dopo la sostituzione $t = 2^x$ o $t = \ln x$) e il segno con 40 cifre in ogni punto e in ogni intervallo, senza `solveset`. Lo stesso script controlla che le cinque opzioni siano insiemi diversi e che nessuna sbagliata sia giusta. Provalo anche scambiando la giusta con una sbagliata: deve accorgersene ogni volta. Attenzione: sympy scrive `Abs(2*x)` come `2*Abs(x)`.

**Uno script per leggere e confrontare gli esercizi** (senza Vitest, mille semi in un secondo): un file `.ts` che importa `generateExercise`, `choiceOptions` e il generatore, e stampa JSON, compilato con `npx esbuild file.ts --bundle --platform=node --format=esm --outfile=file.mjs`.

**Tempi.** Il livello 4 aggiunge circa la metà al tempo del file di test del suo generatore, cioè lo 0,4% al controllo intero (misure in `STATO.md`, «Test»).

## Come scrivere un composto

Vale tutto quello che c'è in «Come aggiungere» e «Come replicare un generatore»; qui c'è solo quello che cambia. Si copia `src/generatori/v1/m15/a02-g1.ts` (domini composti). La famiglia, i livelli, gli errori e gli esempi di ogni composto sono in `docs/COMPOSTI.md`, sezione 3: gli esempi devono uscire dal generatore con le stesse risposte sbagliate, e il test lo controlla.

**La catena.** Un composto è un elenco di pezzi, `ChainPart<S>` (`src/generatori/comuni/composti.ts`). `S` è lo **stato**, i dati che passano da un pezzo al successivo: per i domini le condizioni già risolte, i valori esclusi e il verso della condizione appena scritta; per un problema con le percentuali sarebbe il prezzo a quel punto. Ogni pezzo dichiara:

| Campo | Che cosa contiene |
| --- | --- |
| `skill` | l'abilità di base, una di `parts`; `null` se il passaggio è la strategia del composto (mettere insieme le condizioni, leggere il testo) |
| `apply(prima)` | il passaggio fatto bene: lo stato dopo |
| `steps(prima, dopo)` | i passaggi scritti per Andrea, almeno uno, con il titolo in grassetto uguale per lo stesso pezzo |
| `slips` | le sviste: `error` e `apply(prima)`, lo stato che lascia chi sbaglia (`null` se con quei numeri non si può) |

`compose(inizio, pezzi, rispostaDa, distinct…)` percorre la catena giusta, poi la rifà una volta per ogni svista **proseguendo giusta**, e restituisce risposta, passaggi e sbagliate con `part` e `step` già scritti. Quei due campi non si scrivono mai a mano.

**Regole**

1. **Un pezzo, un'abilità.** Se un passaggio ne usa due (scrivere la condizione di una radice, poi studiare il segno del trinomio) sono due pezzi: l'errore deve portare alla lezione giusta. Il primo lascia nello stato quello che il secondo deve risolvere (`pending` nei domini).
2. **I pezzi dopo leggono lo stato, non il modello.** Se la condizione è stata dimenticata il pezzo dopo non ha niente da risolvere, e la sua svista dà `null`. Un pezzo che riparte dal modello «aggiusta» l'errore, e la risposta sbagliata torna giusta.
3. **`essential: true` sulla condizione dimenticata.** Se dimenticarla non cambia la risposta, con quei numeri la condizione è inutile: `compose` dà `null` e si estrae di nuovo. È quello che garantisce che ogni abilità dichiarata serva davvero.
4. **L'ordine delle sbagliate lo fa `compose`**: prima le `COND.…`, poi le altre nell'ordine della catena, in fondo le `minor: true`. Al livello 4 la prima si vede sempre, le altre a turno: si segna `minor` l'errore meno interessante, non se ne toglie uno. Due sviste possono avere lo stesso codice se danno risposte diverse (argomento $> 0$ dimenticato, oppure scritto $\ge 0$). Una svista aggiunta a un composto già pubblicato ha `late: true`: si vede tra le opzioni ma non conta per scegliere i numeri (`composite.count`), così gli esercizi restano gli stessi.
5. **Una svista per volta** nelle catene (le risposte con due sviste le costruisce `twice()`, per il livello 4), e mai una svista scritta come risultato finale: sempre come stato, così si propaga da sola. Una svista che porta a una risposta mai giusta («non si può dire») ha `rare: true`; una spiegazione scritta per quel caso va in `note`.
6. **La forma si sceglie una volta**, poi si estraggono i numeri finché `compose` non dà `null` e l'esercizio è buono (`isGood`: abbastanza sbagliate, numeri puliti, niente insiemi vuoti tra le opzioni del livello 4, niente punti isolati). Una forma scartata più di nove volte su dieci va costruita meglio: il tempo di generazione è controllato.
7. **`verify` non usa la catena**: legge la formula o i dati del testo. Per i domini `definedAt(formula, "x", punto)`, che capisce radici, un logaritmo e la somma di un logaritmo e di un intero.
8. **Funzioni di altri generatori**: si spostano in `comuni/`, senza toccare le loro estrazioni. Prima e dopo si confrontano gli esercizi **interi** (testo, risposte, passaggi) di qualche centinaio di semi: i semi congelati vedono solo due testi per livello.

**Livelli** (2-5): 2 = due pezzi e l'intersezione, 3 = tre condizioni, 4 = la forma del TOL (testo che finisce con «è:», cinque opzioni), 5 = estremi irrazionali o casi da distinguere, risposta scritta. Le domande lampo della lezione prendono i livelli 2 e 3.

**Test, oltre ai soliti**: ogni sbagliata ha `step` su un passaggio il cui titolo corrisponde alla sua `part`; tutte le abilità di `parts` compaiono; gli esempi di `docs/COMPOSTI.md` escono con i loro codici.

**Problemi con un testo** (`V1.M15.A04.g1` percentuali, `V1.M15.A05.g1` medie). Si copia A05 e si usa `src/generatori/comuni/word-problems.ts`:

- `Solving`: lo stato contiene `answer`, `null` finché la risposta non c'è. Una svista che dà subito il risultato (la media semplice, le percentuali sommate) scrive `answer`, e i pezzi dopo, fatti con `piece`, non la toccano. `lastLook` è il pezzo che riguarda la risposta già trovata.
- `insufficientSlip()` è l'opzione «non si può dire» (`LOG.DATI_INSUFFICIENTI`): sta in un pezzo con `skill: null`, solo al livello 4, al più una per esercizio.
- `answerOf` sceglie il tipo di risposta: `choice` al livello 4, con le opzioni scritte a parole da `optionText`, `number` agli altri. Con `choice` la verifica confronta solo i testi: che i valori siano diversi lo garantisce `solveProblem`.
- `il`, `del`, `delNumber` scrivono articolo e preposizione giusti davanti a un numero (l'$8\%$, dell'$80\%$, il $40\%$): mai «il $${p}…» a mano.
- L'errore di lettura del testo (`CALC.RAPPORTO_PARTE_TUTTO`, `LOG.DATI_INSUFFICIENTI`) non ha `part`: porta alla lezione del composto.
- `verify` rilegge il valore da quello che si vede (`shownValue`) e lo rimette in una popolazione vera. Il test usa `checkRecognition` (`test/generatori/v1/m15/problemi.ts`).

**Problemi di probabilità e conteggi** (`V1.M15.A07.g1`). Si usa `word-problems.ts` come sopra.

- La verifica **conta**: `population` costruisce 100 casi regione per regione, `countGrid` i 100 · 100 casi di un albero, `countRows` e `countSubsets` le file e i gruppi uno per uno (con memoria: gli stessi numeri tornano spesso).
- Due errori nello stesso punto ma di abilità diverse vogliono due pezzi: il prodotto senza indipendenza sta in «La parte comune» (M13.A06), la parte comune tolta male in «Le regioni» (M01.A03), la somma semplice in «L'unione» (M13.A05).
- L'indipendenza si scrive sempre nel testo, e dice **di che cosa**: con una persona scelta a caso che prova due volte, gli esiti sono indipendenti «per uno stesso giocatore», non in assoluto.
- Numeri che fanno coincidere due errori: con $p + q = 100$ il minimo della parte comune è $0$; con due gruppi del $50\%$ «casi non equiprobabili» dà la risposta giusta; un gruppo di colore con un oggetto solo toglie un errore. Si scartano nel modello.

**Problemi di geometria e trigonometria** (`V1.M15.A08.g1`, `V1.M15.A09.g1`). Gli strumenti sono in `src/generatori/comuni/figures.ts`: misure esatte $a + b\pi$ (`Measure`, con `solveMeasure`, `withUnit`), rapporti con una radice e $\pi$ (`Monomial`), seno e coseno dei multipli di 15° (`sinCos15`), numeri con i termini positivi davanti (`lengthExpr`), coordinate per la verifica (`polygonArea`, `angleAt`, `meet`, `sliceVolume`).

- La verifica mette le figure nel piano e **misura**; quando basta un vertice sulla circonferenza lo trova per bisezione, così non rifà Pitagora come il modello. In trigonometria mette la risposta al suo posto e ricalcola gli angoli del testo con `atan2`.
- «Quale affermazione è vera» (`claims` in A08): cinque rapporti fissi per scena, uno col valore giusto e quattro con quello di una svista. Non è una catena, quindi non passa da `compose`: `step` si ricava dal numero dell'affermazione, e la verifica misura tutti e cinque i rapporti.
- Con quattro intervalli di angoli e un'opzione assurda servono **tre** errori che cadano in tre intervalli diversi da quello giusto: succede solo per pochi rapporti. Si conta su carta prima di scegliere i numeri.
- Prima di togliere una forma, contare le sbagliate diverse per gli angoli simmetrici: con 30° e 60° scambiare le due tangenti lascia uguale la loro differenza; con 45° seno e coseno coincidono.
- Numeri credibili: una scala a 30° scivola, un campanile di 2 metri non esiste. Si filtrano nel modello.

**Quesiti con affermazioni** («quale deduzione è corretta», «quale informazione basta»: `V1.M15.A01.g1`). Non è una catena, quindi non passa da `compose`. Gli strumenti sono in `src/generatori/comuni/`: `integer-claims.ts` (interi), `real-claims.ts` (reali), `deductions.ts` (scelta delle cinque opzioni); ipotesi e affermazioni stanno in `deductions-integers.ts` e `deductions-reals.ts`.

- **Mai scrivere quale è vera.** Per ogni ipotesi si propongono molte affermazioni (`Candidate`): `why` dice perché vale *se* è vera, `error` da quale errore nasce *se* è falsa. La verità la decide `judge`, provando i numeri; il controesempio va nella soluzione. Un'affermazione vera senza `why` si scarta.
- **Interi**: un'affermazione è una congruenza tra polinomi, quindi provare un periodo intero dei resti (`periodOf`) la **dimostra**. Per $3a = 2b$ si prova la famiglia $a = 2k$, $b = 3k$. Il periodo al quadrato è il numero di coppie: moduli piccoli.
- **Reali**: `probes` prova estremi, dintorni a distanza $\frac{1}{64}$, zero, frazioni, numeri lontani. È un campione: dopo ogni modifica si rifà il ricalcolo con z3 (`pip install z3-solver`), che dimostra ogni coppia ipotesi-affermazione dal testo mostrato.
- **Il codice si ricava, quando si può**: `LOG.INVERSA` solo se dall'affermazione segue davvero l'ipotesi, `ALG.COEFFICIENTE_INVERTITO` solo se sarebbe vera con i coefficienti scambiati, `LOG.DA_UN_ESEMPIO` solo se vale per il caso più semplice. Un `error` scritto a mano va controllato rifacendo l'errore: con $|x| = x$ la somma $x + |x|$ viene $2x$, negativa, non positiva.
- **La forma della frase** (`Shape`): `chooseOptions` estrae prima la forma della giusta e mette sempre almeno una sbagliata della stessa forma. Una forma che non è mai giusta è un'opzione regalata: il test conta, forma per forma, quante volte è giusta quando compare (tra l'8% e il 42%).
- Due affermazioni che dicono la stessa cosa, o l'una il contrario dell'altra, non stanno insieme; quelle quasi sempre false non si confrontano (con $b \le 0$, $|b| = b$ e $ab \ge 0$ valgono solo per $b = 0$, ma sono due errori diversi).
- `verify` rilegge ipotesi e opzioni **dal testo** (`readClaim`, `readRealTest`): una frase nuova si aggiunge anche lì.

**Problemi che diventano equazioni** (`V1.M15.A06.g1`). Si usa `word-problems.ts`; le frasi sulle età stanno in `src/generatori/comuni/ages.ts` (`AgeFact`: testo, equazione e verità di ogni frase).

- L'ultimo pezzo è sempre «La domanda» (`questionPiece`): si elencano **tutte** le quantità del problema, una è quella chiesta e le altre diventano `LOG.ALTRA_DOMANDA` da sole. Cambiare la domanda moltiplica gli esercizi senza altre righe.
- Quando «non si può dire» è giusta, la catena finisce con `undecided`: le sbagliate sono quattro valori possibili (`LOG.DA_UN_ESEMPIO`). Che i dati non bastino lo dimostra la verifica, provando tutti i casi.
- Le scelte che decidono la risposta (forma, verdetto, dati sufficienti o no) si estraggono **una volta** (`Plan`): dentro il ciclo, quelle che scartano di più uscirebbero di meno.
- Una frase non comincia con una cifra se quella prima finisce con un numero: «55. 8 anni fa» si legge 55,8.

**Parametri** (`V1.M15.A10.g1`). Lo stato contiene la condizione in $k$ (`u·k + v`, oppure $\Delta$ come polinomio in $k$), e ogni forma ha il suo tipo di risposta: `compose` si chiama forma per forma.

- Perché $k$ sparisca in $x = a$ si usa $k(x^2 - ax)$; con $k(x^2 + ax)$ sparisce in $-a$, e chi sbaglia il segno trova «per ogni $k$» o «per nessun $k$».
- Insiemi vuoti e $\mathbb{R}$ non si tengono tra le sbagliate (`cleanSet`): non sarebbero mai giusti.
- Il ricalcolo con sympy importa `re` dopo `from sympy import *`, che lo copre.

**Disequazioni composte** (`V1.M15.A03.g1`). Lo stato contiene il segno di ogni fattore già studiato (zero e verso), e `fromSigns` ricava la soluzione dalla tabella dei segni ristretta al dominio: ogni svista è uno zero, un verso, un ruolo o un dominio cambiato. Con l'incognita ausiliaria la tabella si fa in $t$, e un pezzo a parte riporta gli intervalli alla $x$ (`backToX`).

- Due fattori con il verso sbagliato danno la stessa risposta (il segno opposto del prodotto), qualunque sia il codice: `distinct` ne tiene uno solo, quindi quelle sviste valgono come una quando si contano le quattro sbagliate.
- Lo zero di una svista può cadere sullo zero dell'altro fattore: la risposta sbagliata diventa $\mathbb{R}$ o un punto isolato. Si scarta nell'estrazione (`hasTwoZeros`).

**Trappole emerse con `V1.M15.A02`**

- $\log_{\frac12} 2x + 2$ si legge male: un argomento senza parentesi seguito da una somma si evita scegliendo i numeri (con lo zero in $0$ la pendenza è $\pm1$).
- Una risposta lunga (quattro intervalli con le radici) a centro pagina esce dallo schermo: in riga, dentro la frase, va a capo ai segni $\cup$.
- $4 - x^2$ e non $-x^2 + 4$: `polyExpr` ordina per grado, il generatore riscrive il caso.
- I confronti tra numeri con radici costano: le sviste essenziali si provano per prime proprio per scartare presto.
- Ricalcolo con sympy: le disequazioni con un logaritmo si risolvono a mano in $t = \ln A$ e poi in $A$ (`solveset` sulla disequazione intera è lento e non sempre risponde); il LaTeX `\ln 2x` ha l'argomento senza parentesi.

## Come scrivere una lezione

La sintassi è fissa; la legge e la controlla `src/contenuti/formato/` (`parseLesson`), che dice riga e motivo di ogni problema. **La lezione di riferimento è `src/contenuti/v1/m06/l04.md` (disequazioni fratte): una lezione nuova si scrive tenendola aperta accanto.**

**Che cosa mostra la lezione di riferimento**

- Comincia da quello che Andrea sa già e dice subito che cosa cambia. Niente premesse.
- Prima di dare il metodo fa vedere **perché serve**: un conto semplice che, fatto nel modo spontaneo, dà un risultato falso (e lo si controlla con un numero).
- Ogni termine nuovo ha la sua definizione in un riquadro; ogni errore tipico ha il suo riquadro `attenzione` con il codice del catalogo, messo **dove quell'errore si fa**, non in fondo.
- Il metodo è un elenco numerato di passi, e gli esempi svolti ripetono gli stessi passi con le stesse parole («Passo 1», «Passo 2»…).
- Gli esempi vanno dal più semplice al più ricco, e ognuno aggiunge una sola difficoltà.
- L'app mostra la lezione **a tratti: ogni tratto finisce con una domanda lampo**, e il tratto seguente si apre dopo la risposta. Quindi le domande vanno messe ogni due o tre blocchi, subito dopo l'idea che controllano; quello che sta dopo l'ultima domanda è la chiusura (riepilogo).
- Domande lampo di due tipi: scritte a mano per controllare un'idea (con il codice di errore sulle opzioni sbagliate tipiche), prese dal generatore per provare il metodo (livello 1 a metà lezione, livello 2 verso la fine).
- Frasi brevi, dando del tu, senza punti esclamativi né complimenti. Il rigore non si abbassa: le condizioni si scrivono sempre.

**Prima di scrivere una lezione**

- La lezione è nella scaletta del modulo (`docs/SCALETTE.md`, modulo approvato), con codice, prerequisiti, abilità, termini e teoremi. I prerequisiti si scrivono solo se quelle lezioni **esistono già** (la verifica rifiuta un codice che non c'è): quelli che mancano si annotano in `STATO.md` e si aggiungono quando arrivano.
- Ogni abilità in `abilita` deve avere **già** il suo generatore `…g1`, con `lesson` uguale al codice della lezione (il test lo pretende). Quindi: prima il generatore, poi la lezione; oppure la lezione con `abilita: []` e l'abilità aggiunta quando il generatore c'è.
- Ogni lezione ha almeno una definizione, un esempio svolto, una domanda lampo, un riquadro attenzione e il riepilogo (`test/contenuti/lezioni.test.ts` lo controlla).
- Si guardano gli esercizi di livello 3 dei generatori della lezione: ogni caso che usano (zero doppio, polinomio senza zeri, parametro) deve essere spiegato nella lezione. Andrea li fa alla fine.

**Difetti trovati nella lezione di riferimento** (revisione 4b), da non ripetere:

- **Definizioni vere alla lettera.** «Si può sempre scrivere come $N/D$» era falso per una disequazione qualsiasi: la definizione deve dire le ipotesi («tra polinomi e frazioni di polinomi»). Una frase che vale «di solito» non va in un riquadro.
- **Niente «ha due zeri» quando non è sempre così.** Ogni affermazione generale si controlla sui casi limite: discriminante nullo o negativo, coefficiente negativo, denominatore costante.
- **Ogni esempio svolto ha tutti i passi del metodo**, con lo stesso nome («Passo 1», «Passo 2»…), anche quando un passo è banale.
- **Ogni simbolo si spiega alla prima comparsa** (`∨` si legge «oppure»), anche se sembra ovvio.
- **Durata ricalcolata** dopo ogni aggiunta: tra 10 e 20 minuti. Se si sfora, la lezione va divisa in due.
- **Controlla ogni numero**: gli esempi e le domande lampo scritte a mano si rifanno a parte (a mano o con sympy). Un esempio sbagliato insegna l'errore.

**Per aggiungere una lezione**: il file `.md` al suo posto, due righe nell'elenco **del suo modulo** `src/moduli/vN/mNN.ts` (per `V1.M06.L04`: `src/moduli/v1/m06.ts`, con `import l04 from "../../contenuti/v1/m06/l04.md";` e `"V1.M06.L04": l04,` in `lessons`), e `npm test` (il test `test/contenuti/lezioni.test.ts` esegue la verifica dei contenuti su tutte le lezioni vere, prova ogni formula con KaTeX e controlla che l'elenco sia completo). Le abilità dichiarate in `abilita` devono avere il loro generatore `…g1`, che rimanda a quella lezione.

**Dove**: `src/contenuti/<volume>/<modulo>/<lezione>.md`, in minuscolo: la lezione `V1.M06.L04` sta in `src/contenuti/v1/m06/l04.md`.

**Intestazione** (obbligatoria, tutte le chiavi):

```markdown
---
codice: V1.M06.L04
titolo: Disequazioni fratte
obiettivo: Risolvere una disequazione fratta studiando il segno di numeratore e denominatore.
prerequisiti: [V1.M06.L03, V1.M04.L07]
durata: 15
abilita: [V1.M06.A04]
termini: [segno-di-una-frazione]
---
```

- `obiettivo`: una frase, «cosa saprai fare alla fine»;
- `durata`: minuti, da 10 a 20 (fino a 35 solo V1.M15.L03, per decisione di Andrea: `LONGER_LESSONS` in `src/contenuti/formato/parse.ts`);
- `prerequisiti`, `abilita`, `termini`: elenchi tra quadre, anche vuoti (`[]`). Le abilità sono del modulo della lezione;
- `termini`: i termini del glossario che **questa** lezione definisce. Ognuno deve avere, nella lezione, esattamente un blocco che lo definisce.

**Blocchi speciali**. Un blocco si apre con `:::nome{attributi}` e si chiude con `:::` su una riga a sé. I blocchi **non si annidano**. Gli attributi si scrivono `chiave=valore` oppure `chiave="valore con spazi"`.

| Blocco | Attributi | Contenuto |
| --- | --- | --- |
| `definizione` | `id` (V1.M06.D02), `nome`, `termine` (facoltativo) | l'enunciato. Con `termine`, è anche la voce del glossario |
| `teorema` | `id` (V2.M06.T03), `nome` | l'enunciato, completo di ipotesi |
| `dimostrazione` | `di` (codice del teorema) | passaggi (vedi sotto). Va dopo il suo teorema, nella stessa lezione |
| `esempio` | `titolo` (facoltativo) | esempio svolto |
| `attenzione` | `errore` (codice del catalogo) | l'errore tipico e come evitarlo |
| `domanda` | `generatore`, `livello` **oppure** nessuno | domanda lampo (vedi sotto) |
| `visualizzazione` | `id` (VIS.nome) + parametri iniziali | vuoto |
| `grafico` | `funzioni`, `finestra`, `punti` (facoltativo) | didascalia (facoltativa) |
| `figura` | `file` (lNN-nome.svg, accanto alla lezione) | didascalia (obbligatoria) |
| `flashcard` | `id` (V2.M06.F05) | davanti, poi `::retro`, poi dietro |
| `glossario` | `termine`, `nome` | definizione breve (1-2 frasi) di un termine che non merita un riquadro |
| `riepilogo` | nessuno | i punti da ricordare. Uno solo, **ultimo blocco** della lezione |

I codici `id` di definizioni, teoremi e flashcard sono del modulo della lezione. `nome` è quello mostrato ad Andrea e usato nelle flashcard automatiche («Definisci…», «Enuncia…»): ogni definizione e ogni teorema diventa una flashcard da solo, non va riscritto.

**Dentro un blocco, le sezioni** si aprono con `::nome` su una riga a sé.

Domanda lampo scritta a mano: testo, opzioni (una sola giusta, `[x]`), spiegazione. Un'opzione sbagliata può dichiarare l'errore tipico:

```markdown
:::domanda
Il segno di $\dfrac{x-1}{x+2}$ per $x = 0$ è:

- [ ] positivo {errore=DISEQ.SEGNO_DENOMINATORE}
- [x] negativo
- [ ] nullo

::spiegazione
Il numeratore vale $-1$, il denominatore $2$: segni discordi.
:::
```

Domanda lampo da un generatore (il blocco resta vuoto):

```markdown
:::domanda{generatore=V1.M06.A04.g1 livello=1}
:::
```

Dimostrazione: un'eventuale frase introduttiva, poi i passaggi. Ogni passaggio è `::passo` (con `{fisso}` se nella modalità «riordina» non si sposta, con `{dopo=1}` se dipende solo dal passaggio 1 e non da quello subito prima) seguito da `::perche` (la giustificazione). **Almeno due passaggi** hanno una o due versioni sbagliate: `::sbagliato` seguito da `::motivo`. Da qui l'app ricava la dimostrazione statica e le tre modalità interattive (riordina, trova lo sbagliato, completa), che registrano i tentativi (contesto `dimostrazione`).

```markdown
:::dimostrazione{di=V2.M06.T03}
::passo{fisso}
Poni $g(x) = f(x) - \dfrac{f(b)-f(a)}{b-a}(x-a)$.
::perche
È $f$ meno la retta per gli estremi.
::passo
$g(a) = g(b)$.
::perche
Basta sostituire.
::sbagliato
$g(a) = g(b) = 0$.
::motivo
In $a$ il termine sottratto vale $0$, quindi $g(a) = f(a)$.
::passo
Esiste $c \in (a, b)$ con $g'(c) = 0$.
::perche
Per il teorema di Rolle applicato a $g$.
::sbagliato
Esiste $c \in (a, b)$ con $g(c) = 0$.
::motivo
Rolle parla della derivata, non della funzione.
:::
```

Visualizzazione con parametri iniziali, flashcard manuale:

```markdown
:::visualizzazione{id=VIS.disequazioni-grafico funzione="(x-1)/(x+2)" soglia=0}
:::

:::flashcard{id=V1.M06.F02}
Quando si può moltiplicare una disequazione per il denominatore?
::retro
Solo se il segno del denominatore è noto: se è negativo il verso si inverte.
:::
```

**Grafici e figure**

Un **grafico** lo disegna il motore (`plotGraph` e `graphToSvg` in `src/motore/display/graph.ts`): si scrivono solo le funzioni e la finestra.

```markdown
:::grafico{funzioni="(x-1)/(x+2); x/2 - 1" finestra="-6; 6; -4; 4" punti="4"}
La funzione $y = \dfrac{x-1}{x+2}$ e la retta $y = \dfrac{x}{2} - 1$.
:::
```

- `funzioni`: da una a tre funzioni di `x`, separate da `;`, scritte come le legge `parseExpression` (`sqrt(x)`, `ln(x)`, `2^x`, `sin(x)`). Si distinguono per colore **e** tratteggio (continua, a tratti, a punti); sotto il disegno compare la legenda con le formule.
- `finestra`: quattro numeri separati da `;`, nell'ordine x minimo; x massimo; y minimo; y massimo. Valgono anche costanti (`-2pi`, `3/2`, `1,5`).
- `punti` (facoltativo): ascisse di altri punti da segnare, separate da `;`, su ogni curva definita lì (un'intersezione tra due curve si scrive così).
- Il motore segna da solo, **esatti**: zeri e asintoti verticali delle funzioni razionali, buchi (punti esclusi con limite finito), intersezione con l'asse $y$. Per le altre funzioni (seno, logaritmo, radici) gli zeri non li cerca: se servono, vanno in `punti`. Le lettere A, B, C… vanno in ordine di ascissa e sotto il disegno c'è l'elenco con le coordinate.
- La curva è interrotta dove la funzione non è definita (anche ai poli della tangente, che il motore non conosce: lì non disegna l'asintoto).
- Un parametro sbagliato è un problema della verifica dei contenuti (`Grafico: …`); se arrivasse nell'app, il riquadro mostra il messaggio e la lezione continua.

Una **figura** è un file SVG scritto a mano, accanto alla lezione, per ciò che non è il grafico di una funzione (diagrammi di Venn in V1.M01, figure di geometria in V1.M11).

```markdown
:::figura{file=l02-venn-unione.svg}
L'unione $A \cup B$: tutta la parte colorata, dentro almeno uno dei due cerchi.
:::
```

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200">
  <title>Diagramma di Venn: l'unione di A e B</title>
  <rect class="fig-linea" x="8" y="8" width="304" height="184" rx="6"/>
  <circle class="fig-area-1 fig-linea" cx="125" cy="100" r="62"/>
  <circle class="fig-area-1 fig-linea" cx="195" cy="100" r="62"/>
  <text class="fig-testo-corsivo" x="88" y="104">A</text>
  <text class="fig-testo-corsivo" x="222" y="104">B</text>
</svg>
```

- **File**: `src/contenuti/vN/mNN/lNN-nome.svg` (per `V1.M01.L02`: `l02-…`, minuscolo e trattini). Va nell'elenco del modulo, come la lezione: `import l02Venn from "../../contenuti/v1/m01/l02-venn-unione.svg";` e `figures: { "v1/m01/l02-venn-unione.svg": l02Venn }` in `defineModule`.
- **Didascalia obbligatoria**: dice che cosa mostra la figura, anche a chi non la vede.
- **Regole del file** (le controlla `checkFigure`): comincia con `<svg` e ha il `viewBox`, senza `width` né `height` (si adatta allo schermo; disegnare su una larghezza di circa 320); solo forme, testo, gruppi, `defs`, `marker`, `clipPath`, `use`; niente `script`, `style`, immagini, `foreignObject`, riferimenti fuori dal file; gli `id` cominciano con il nome del file (`l02-venn-unione-freccia`); nel testo `<` e `>` si scrivono `&lt;` e `&gt;`.
- **Colori solo dalle classi** (mai `fill="…"`, `stroke="…"` o codici di colore; ammessi solo `none` e `currentColor`): `fig-linea` (contorno d'inchiostro), `fig-sottile` (linea di costruzione), `fig-tratteggio`, `fig-accento` (contorno arancione), `fig-area-1`/`-2`/`-3` (riempimento trasparente blu, arancione, verde: le sovrapposizioni si vedono), `fig-pieno` (punti, frecce), `fig-testo`, `fig-testo-corsivo` (lettere matematiche). Una forma senza classe è un contorno d'inchiostro senza riempimento. L'elenco è `FIGURE_CLASSES` in `src/contenuti/formato/figure.ts`; le regole sono in `styles.css` e seguono il tema.
- Le formule vere non stanno nella figura (il testo SVG non passa da KaTeX): lettere e numeri semplici sì, il resto va nella didascalia.

Una figura che nessuna lezione usa è un avviso della verifica. La prova in Chrome di grafici e figure (`test/app/grafici-chrome.test.ts`) usa la lezione di prova `test/contenuti/prova/v1/m01/l99.md`, che non entra nell'app; con `COMPASSO_FOTO=cartella` salva le fotografie nei due temi a 414 e 320 px.

**Nel testo**

- Markdown normale: paragrafi, **grassetto**, *corsivo*, elenchi, tabelle, titoli da `##` in giù (il titolo della lezione è nell'intestazione).
- Formule: `$...$` in riga, `$$...$$` a centro pagina. Virgola decimale dentro una formula: `1{,}5`. Dollaro vero: `\$`.
- Rimandi: `[[termine-del-glossario]]` (termine toccabile), `[[termine|testo mostrato]]` per plurali e forme flesse (`[[segno-di-una-frazione|i segni]]`), `[[V1.M06.L03]]` per una lezione, `[[V2.M06.T03]]` per un teorema, `[[V1.M06.D02]]` per una definizione.

**Ordine di una lezione** (specifica, sezione 3): spiegazione a blocchi brevi con una domanda lampo ogni uno o due blocchi; esempi svolti; riquadri di definizione e teorema con la dimostrazione subito sotto; riquadri «attenzione» dove l'errore nasce; visualizzazione dove prevista; riepilogo.

**Tono**: rigoroso ma informale, dando del tu. Ogni termine tecnico si spiega alla prima comparsa; un termine già spiegato in una lezione precedente non si rispiega: si scrive `[[termine]]`. Volumi 2 e 3: definizioni precise, enunciati completi di ipotesi. Molti esempi, niente riempitivi.

**Glossario**: prima di definire un termine, cercarlo nelle lezioni esistenti (`termini:` delle intestazioni). Se esiste già, si rimanda; se no, lo definisce la lezione in cui compare per la prima volta lungo i prerequisiti. **Un blocco `:::glossario` nella lezione non si vede**: si apre solo toccando il termine. Quindi il termine si spiega anche nel testo, dove compare la prima volta, con le parole di chi legge («l'unione, cioè gli elementi che stanno in almeno uno dei due insiemi»); lo controlla `test/contenuti/lezioni.test.ts`.

**Quello che chiede il livello 4 sta nella lezione.** Un'idea che serve a rispondere a un quesito del livello 4 (un caso con il parametro, un modo di leggere la domanda) si spiega nella lezione dell'abilità, con un esempio, prima del riepilogo: sezione «## Per il livello 4: …». Chi aggiunge una forma al livello 4 rilegge la lezione e aggiunge quello che manca (chat 12, D05-02 e D07-02).

**Controllo**: `parseLesson(testo)` restituisce l'elenco dei problemi di una lezione. I controlli tra file li fa `verifyContents(file, catalogo)` (in `src/contenuti/formato/`): posto del file (`v1/m06/l04.md` per `V1.M06.L04`), codici unici, prerequisiti che esistono e non fanno giri, rimandi a glossario, lezioni, definizioni, teoremi, errori, generatori (con il livello chiesto) e visualizzazioni, ogni termine definito in una sola lezione. Una lezione entra nell'app solo se `verifyContents` non trova problemi; un termine usato fuori dalla catena dei prerequisiti è un avviso da guardare. Il test che la esegue su tutte le lezioni vere nasce con la prima lezione (sessione 3).

## Come scrivere una dimostrazione

La sintassi è in «Come scrivere una lezione» (blocco `dimostrazione`, esempio di Lagrange). Qui c'è come farla **bene**, perché dalla stessa sorgente l'app ricava la dimostrazione statica e tre esercizi (specifica, sezione 4): **riordina**, **trova lo sbagliato**, **completa**. Nella lezione l'app mostra la versione statica; le tre modalità sono nella scheda Dimostrazioni (sezione Esercizi), funzionano sulle dimostrazioni scritte così come sono e registrano un tentativo per giro.

**Dove e quando**

- Dentro la lezione del teorema, subito dopo il blocco `teorema`, con `di=` uguale al suo `id` (la verifica lo controlla).
- Si dimostrano i teoremi principali dei Volumi 2 e 3 e, nel Volume 1, solo dove il ragionamento è parte del programma (per assurdo, induzione, Pitagora). Un teorema senza dimostrazione si enuncia comunque completo.
- Una dimostrazione usa solo definizioni e teoremi delle lezioni che sono tra i prerequisiti (o della lezione stessa), citati con `[[V2.M06.T02]]` nella giustificazione.
- **Prima di scrivere una dimostrazione, guardare la riserva**: `src/riserva/<volume>/<modulo>/tNN.md` contiene teoremi già enunciati e dimostrati (sessione 4d: zeri, Weierstrass, Fermat, Rolle, Lagrange). Il file si incolla nella lezione così com'è e poi **si cancella**, insieme alla sua riga in `src/riserva/LEGGIMI.md`: il test `test/contenuti/riserva.test.ts` verifica i file di riserva insieme alle lezioni vere e fallisce se un teorema sta in due posti. Una dimostrazione nuova scritta prima della sua lezione va lì, con lo stesso formato (solo il blocco `teorema` e il blocco `dimostrazione`).
- La dimostrazione si **confronta con un libro di testo** universitario (specifica, sezione 13, fase 6) e la fonte si annota in `STATO.md`. Una dimostrazione inventata da capo non entra.

**I passaggi**

- Da 4 a 10 passaggi. Ogni passaggio è **una sola mossa logica** (una definizione applicata, un teorema usato, un conto), con il risultato scritto per intero: mai «analogamente» o «si ottiene facilmente».
- `::perche` dice **che cosa** giustifica il passaggio (l'ipotesi, il teorema, la definizione), in una frase. Ogni ipotesi del teorema deve essere usata in almeno un passaggio, e la giustificazione lo dice («perché $f$ è continua in $[a, b]$»).
- **Riordina accetta ogni ordine giusto, se la dimostrazione lo dichiara.** Senza dire niente un passaggio viene dopo tutti quelli prima. Se dipende solo da alcuni si scrive da quali: `::passo{dopo=2}`, `::passo{dopo="1 3"}` (i numeri dei passaggi, da 1): può stare in ogni posto dopo di loro. Per ogni passaggio ci si chiede «che cosa deve essere già stato detto?»: un'uguaglianza che vale da sola, una definizione, un secondo fatto preso dall'ipotesi non dipendono dal passaggio prima. Se manca, Andrea riordina bene e risulta sbagliato (è successo in sei dimostrazioni; `test/app/ripasso.test.ts` tiene l'elenco di quelle con più ordini).
- `{fisso}` anche per i passaggi che non ha senso spostare: di solito il primo («Poni…», «Supponi per assurdo…») e l'ultimo («Quindi…»). Non più di un terzo dei passaggi.

**Le versioni sbagliate** (`::sbagliato` e `::motivo`, almeno due passaggi, al più due versioni per passaggio)

- Ogni versione sbagliata è un **errore che uno studente fa davvero**: implicazione rovesciata, ipotesi dimenticata, `f` scambiata con `f'`, `<` al posto di `≤`, quantificatori scambiati («esiste» per «per ogni»), conclusione presa per ipotesi, caso limite dimenticato. Niente frasi assurde che si scartano senza pensare.
- Deve essere **falsa nel contesto**, non solo diversa: una strada alternativa ma corretta non è una versione sbagliata (in «trova lo sbagliato» Andrea non avrebbe niente da trovare).
- Deve **somigliare** alla giusta (stessa lunghezza, stessa forma), perché in «completa» si sceglie tra giusta e sbagliate: se si riconosce dall'aspetto, l'esercizio non allena niente.
- Le versioni sbagliate dello stesso passaggio sono diverse tra loro, e nessuna coincide con un altro passaggio della dimostrazione.
- `::motivo` dice in una o due frasi **perché** è sbagliata, nominando l'ipotesi o la regola violata, e se possibile mostra il controesempio.

**Controllo prima di salvare**: `npm test` (la verifica controlla struttura, teorema, numero di versioni sbagliate e ogni formula con KaTeX); poi si legge la dimostrazione tre volte, come la vedrebbe Andrea nelle tre modalità: mescolata (c'è un solo ordine giusto?), con un passaggio sostituito (si capisce che è sbagliato?), con un passaggio nascosto (le opzioni sono credibili?).

## Come aggiungere una visualizzazione

Le visualizzazioni sono undici, con codici fissi (specifica, sezione 11): non se ne aggiungono altre senza una decisione di Andrea (`STATO.md`, «Domande aperte»). La prima, `VIS.disequazioni-grafico`, ha costruito l'impalcatura: **le successive la copiano**, come i generatori copiano il generatore di riferimento. File da tenere aperti: `src/visualizzazioni/disequazioni-grafico.tsx` (componente), `src/visualizzazioni/disequazioni-grafico-math.ts` (matematica), i loro test in `test/visualizzazioni/` e `test/app/visualizzazioni-chrome.test.ts`.

**Prima di scrivere codice**: la scheda della visualizzazione in `docs/VISUALIZZAZIONI.md` (una sezione per codice, sul modello di quella di `VIS.disequazioni-grafico`): che cosa si manipola, che cosa si vede, i parametri iniziali che una lezione può passare (nome, significato, valore predefinito, valori ammessi), che cosa deve far capire (dalla tabella della specifica), le lezioni che la usano. Si aggiorna anche la riga «Stato» della tabella in cima.

**Dove**

- `src/visualizzazioni/<nome>.tsx` (il codice senza `VIS.`: `VIS.disequazioni-grafico` → `disequazioni-grafico.tsx`) per il componente; la matematica in `<nome>-math.ts`, senza Preact, così si prova da sola. **Mai due file con lo stesso nome e estensione diversa** (`.ts` e `.tsx`): l'import senza estensione diventa ambiguo.
- `src/visualizzazioni/index.ts`: l'elenco `VISUALIZATIONS` (codice, componente, `checkParams`). Una riga per visualizzazione; le visualizzazioni sono poche e restano nel file principale, non nei moduli. Da qui arrivano `visualizationCodes` e `checkVisualizationParams` alla verifica dei contenuti, e `VisualizationBlock` a `LessonView`.
- `src/visualizzazioni/comuni.tsx`: `VisualizationBox` (il riquadro «Visualizzazione · titolo»), `VisualizationProblem` (il messaggio per i parametri sbagliati), `Slider` (cursore con nome e valore in KaTeX), `useDragHandle` (maniglia col dito), `toDrawing`, `pathOf`, `svgNumber`. Si usano questi, non si riscrivono.
- Test: `test/visualizzazioni/<nome>.test.ts` (matematica), `test/visualizzazioni/<nome>-vista.test.ts` (componente in jsdom), un caso nella prova in Chrome: `test/app/visualizzazioni-chrome.test.ts` (lezione vera) oppure una prova per visualizzazione con le sue lezioni vere (`test/app/visualizzazioni-<nome>-chrome.test.ts`, pagina in `test/app/anteprima/`). Le cinque del Volume 1 sono tutte in lezioni vere: la lezione finta `visualizzazioni-prova.md` e la sua prova sono state tolte con le lezioni di V1.M12; per una visualizzazione nuova ancora senza lezione si rifà una pagina finta sul modello di `anteprima/visualizzazioni-coniche.tsx`. `test/visualizzazioni/helpers.ts` ha `lessonParams(codice)`: i parametri di quella visualizzazione in tutte le lezioni vere.

**Come è fatta** (`VIS.disequazioni-grafico`)

- **Il grafico di base è quello dei grafici statici**: `readGraph` (che controlla anche la finestra) e `graphToSvg` disegnano assi, griglia, curva, asintoti e buchi; sopra c'è un secondo `<svg class="vis-sopra">` con lo stesso `viewBox` (`GRAPH_WIDTH × GRAPH_HEIGHT`) per le parti che si muovono. Le coordinate vengono da `graphFrame(finestra)` (`sx`, `sy` e le inverse `px`, `py`), la stessa cornice di `graphToSvg`: i due disegni coincidono (la prova in Chrome lo controlla).
- **Matematica esatta dove si mostra un risultato.** I numeri che si trascinano e finiscono in un risultato esatto vanno a passi esatti (la soglia a passi di $\tfrac12$, `snapThreshold`), e da lì il motore lavora con `Rational`: zeri, tabella dei segni (`signTable`), soluzione (`solutionFromSigns`, `setToLatex`). I parametri della lezione sono limitati a quello che il motore risolve esatto per **ogni** posizione dei cursori (qui: numeratore e denominatore di grado al più 2), e il test lo prova posizione per posizione. Le grandezze solo da guardare (la sonda) sono in virgola mobile e si scrivono con `≈`.
- **Funzioni razionali**: `rationalFunction`, `subtractConstant` (f − k come una sola frazione) e gli altri in `src/motore/display/rational-function.ts`. Non semplificano i fattori comuni: dove si annullano la funzione non esiste.
- **Parametri**: `read…Params(params)` legge il testo con `parseExpression`, non lancia mai, restituisce l'impostazione o l'elenco dei problemi in italiano; un parametro sconosciuto è un problema. `check…Params` dà solo i problemi, per `checkParams` nell'elenco. La verifica dei contenuti li segnala con riga (`Visualizzazione VIS.…: …`); se arrivassero nell'app, il riquadro mostra il messaggio e la lezione continua.

**Regole**

- **Solo 2D, in SVG**, con Preact: nessuna libreria nuova di grafici, nessun file caricato da internet. Tutto offline.
- **Tocco prima di tutto**: le maniglie hanno un cerchio visibile e un'area di tocco trasparente (`vis-presa`) di raggio **29 unità del disegno** (a 320 px di schermo il disegno è largo circa 250 px: 45 px di diametro); pulsanti e cursori alti almeno `var(--tocco)`. Le maniglie usano `useDragHandle`: eventi `pointer` con cattura del puntatore, aggiornamento al più una volta per fotogramma (`requestAnimationFrame`), e `touchstart` con `preventDefault` (con il solo `touch-action: none` il dito sulla maniglia faceva anche scorrere la pagina). Fuori dalle maniglie il dito scorre la pagina come sempre.
- **Larghezza da 320 px in su senza scorrimento orizzontale della pagina.** Formule e tabelle larghe stanno in un contenitore che scorre di lato, e nei testi lo dicono da sole con una barra e «continua →» (`src/app/testo/overflow.ts` misura, `styles.css` disegna: chi mostra testo con `RichText` non deve fare niente); meglio ancora tenerle corte (la riga di f(x) − k mostra solo il risultato). I pulsanti hanno etichette brevi (il verso è il solo simbolo, con `aria-label` a parole).
- **Fluida su iPhone XR**: al più qualche centinaio di punti per curva; quello che non cambia mentre si trascina (il grafico di base) si calcola con `useMemo` solo quando cambia la funzione.
- **I parametri della lezione sono testo**: si leggono con `parseExpression` (che non lancia mai) e si controllano. Il test della visualizzazione legge **tutti** i parametri usati nelle lezioni vere.
- **Grafici**: dove la funzione non è definita o salta la curva si interrompe (lo fa già `plotGraph`): mai un segmento verticale che unisce i due rami. Zeri e punti notevoli mostrati vengono dal motore, esatti.
- **Numeri mostrati**: con la virgola decimale e, se approssimati, con `≈`. Dentro una formula la virgola si scrive `{,}` (`approximateLatex`): «−4, 98» con lo spazio è l'errore da non fare. Le formule con KaTeX, ottenute da `toLatex`, `setToLatex`.
- **Temi**: colori solo dalle variabili CSS dell'app (classi `vis-…` in `styles.css`), così funzionano il tema chiaro e quello scuro. Uso fissato dalla prima: retta e maniglie mobili in `--arancio`, curva ripassata in `--blu` più spessa, soluzione sull'asse in `--ese`, sonda in `--inchiostro`; nella tabella le caselle della soluzione hanno fondo `--def-fondo` **e** il simbolo ✓ (mai solo il colore).
- **Si usa anche senza trascinare**: ogni grandezza che si trascina ha anche un cursore (`Slider`) con il valore scritto.
- **Sopra il disegno solo cose che non cambiano altezza mentre si trascina** (pulsanti di scelta): formule, valori e testi che cambiano vanno sotto. Se sopra qualcosa cresce (una frazione che compare), il disegno scivola sotto il dito e la maniglia salta (visualizzazioni parte 2).
- **Formule lunghe a pezzi**: in un elenco di punti ogni punto è una formula a sé (`$A(1; 0)$, $B(0; 2)$`), così la riga va a capo; una sola formula lunga allarga la pagina a 320 px.
- **Unità uguali sui due assi** quando contano forme o simmetrie (circonferenze, coniche, $y = x$): finestra fissa con `equalScaleWindow`; il piano vuoto (assi, griglia) è `graphToSvg(emptyPlane(finestra))`.
- **Pezzi comuni per i parametri** in `src/visualizzazioni/parametri.ts`: `unknownParams`, `readStepRational` (numero a passi esatti in un intervallo, anche senza lo zero), `snapToStep`, `stepValues` (per i controlli a tappeto), `readYesNo`. Valori esatti di costanti (radici, angoli notevoli): `exactConstant` in `trasformazioni-funzioni-math.ts`.

**Nella lezione**: il blocco `:::visualizzazione{id=VIS.nome parametro=valore …}` con `:::` subito sotto, dopo gli esempi a cui si collega, con prima un paragrafo che dice che cosa provare («trascina…, guarda…»). La durata della lezione si ricalcola (un minuto in più).

**Test**: la matematica con casi singoli (gli esempi svolti della lezione si ritrovano) e un controllo a tappeto contro i valori della funzione per ogni posizione dei cursori e ogni parametro delle lezioni; il componente in jsdom (`// @vitest-environment jsdom` in cima, `act` da `preact/test-utils`, `getBoundingClientRect` finto per il trascinamento) con i parametri predefiniti, quelli di ogni lezione, pulsanti, cursori, maniglie e un parametro sbagliato; la prova in Chrome (pagina `test/app/anteprima/visualizzazioni.tsx` con la lezione vera) col dito (`page.touch`), nei due temi, a 414 e 320 px, senza rete. Con `COMPASSO_FOTO=cartella` salva le fotografie: guardarle prima di chiudere. Un file di test non si importa da un altro (ne ripeterebbe i test): gli aiuti comuni vanno in `helpers.ts`.

## Catalogo degli errori

Il catalogo è in `src/errori/` (`catalog.ts`): 65 voci iniziali in 12 categorie, dalla specifica, sezione 5, più quelle aggiunte con i generatori (7 nella sessione 3, 5 nella sessione E1 per limiti e Taylor, 18 nella sessione E2 per integrali, convergenza ed equazioni differenziali, 2 su decisione di Andrea, 4 di logica e insiemi con le lezioni di V1.M01, 6 con i loro generatori, 4 di calcolo con le lezioni di V1.M02, 4 di calcolo con i loro generatori, 7 di calcolo con i generatori di V1.M03, 1 di algebra con i generatori di V1.M04, 9 di algebra con i generatori di V1.M05, 1 di algebra con i generatori di V1.M07, 4 di funzioni con i generatori di V1.M08, 1 di disequazioni con le lezioni di V1.M09, 1 di algebra con i generatori di V1.M09, 3 di trigonometria con le lezioni di V1.M10, 8 di geometria con le lezioni di V1.M11, 2 di geometria con i loro generatori, 6 di geometria con le lezioni di V1.M12, 8 di combinatoria e probabilità con le lezioni di V1.M13, 1 con i loro generatori, 8 di statistica con le lezioni di V1.M14, 3 con i loro generatori, 1 di calcolo e 1 di logica con i problemi di V1.M15, 1 di logica con il livello 4 di V1.M02, 1 di geometria e 1 di logica con i problemi di geometria e trigonometria di V1.M15, 1 di logica con i problemi che diventano equazioni di V1.M15, 1 sulle condizioni con il livello 4 di V1.M10: oggi sono 185).

- **Prima di aggiungere un errore, controllare che non esista già**: cercare per nome e per descrizione, non solo per codice. Due voci per lo stesso errore spezzano i dati di Andrea.
- Un codice ha la forma `CATEGORIA.NOME` (maiuscole, cifre e trattino basso). La categoria deve essere una delle dodici di `errorCategories`.
- Ogni voce ha tutti i campi: codice, nome, categoria, spiegazione, esempio concreto, rimando (modulo, lezione o «tutte»).
- La matematica nei testi sta tra `$...$` (LaTeX). La virgola decimale dentro una formula si scrive `{,}` (esempio: `1{,}414`).
- Ogni esempio nuovo va **verificato** (in `scripts/verifica-esempi-errori.py` si aggiunge un controllo con `@check("CODICE")`; lo script controlla anche che nessuna voce resti senza controllo).
- Il test `test/errori.test.ts` confronta il catalogo con la tabella di `docs/SPECIFICA.md`: se si aggiunge una voce al catalogo, si aggiunge anche alla tabella della specifica (e viceversa).
- `NON_CLASSIFICATO` non è una voce: è lo stato di una risposta sbagliata che non corrisponde a nessun errore.
- Il codice che parla di **un altro errore** non si usa, nemmeno se somiglia: Andrea leggerebbe la spiegazione sbagliata. La revisione 4b aveva lasciato fuori «zero doppio trattato come zero semplice» proprio perché `DISEQ.SECONDO_GRADO` parla d'altro: ora ha la sua voce, `DISEQ.ZERO_DOPPIO`.
- La tabella degli errori della specifica ha una seconda copia nel Progetto di Claude («Compasso — Specifica»): se la sessione può scriverci, la aggiorna; altrimenti lo annota in `STATO.md` perché Andrea la aggiorni.

**Per aggiungere una voce, in ordine**: la voce in `src/errori/catalog.ts`; la riga nella tabella di `docs/SPECIFICA.md`, sezione 5; il controllo `@check("CODICE")` in `scripts/verifica-esempi-errori.py`, eseguito; `npm test`; il numero di voci aggiornato qui sopra e in `STATO.md`.

## Quando un lavoro è finito

Un lavoro è finito solo se **tutte e tre** le cose sono vere:

1. compilazione (`npm run typecheck` e `npm run build`) e tutti i test (`npm test`) superati;
2. controllo automatico su GitHub verde;
3. `STATO.md` aggiornato.

Senza tutte e tre, il lavoro non è finito.

Per guardare il controllo su GitHub: `gh run list --repo andremwebdev/compasso --limit 3` (il primo deve essere `completed success` sull'ultimo commit) e, se è rosso, `gh run view <numero> --log-failed`. Su GitHub i test vanno circa tre volte più piano che in locale: un test che in locale impiega più di un secondo e mezzo ha bisogno di un tempo massimo esplicito.

Il lavoro si salva su GitHub (commit e push) dopo ogni parte completata, non solo alla fine: la capacità di una sessione può finire a metà. Modifiche piccole, descrizioni chiare, ramo principale.

## Divieti

- **Mai rinominare un codice** (errori, moduli, lezioni, generatori): progressi, diario e generatori puntano ai codici.
- **Mai cambiare il formato dei dati salvati** senza conversione e test.
- **Mai modificare il motore** mentre si lavora su un generatore: se il motore ha un limite, si annota in `STATO.md`.
- **Mai indebolire o saltare un test** per farlo passare: se un test è sbagliato lo si corregge dicendo perché, se il codice è sbagliato si corregge il codice.
- **Mai cambiare gli esercizi di un generatore già pubblicato senza deciderlo**: se cambia una riga dei semi congelati, il motivo va in `STATO.md` («Decisioni da rivedere»).
- **Mai chiudere una sessione con il controllo su GitHub rosso.**
- **Nessuna dipendenza nuova** (`npm install`) senza un motivo scritto in `STATO.md`: ogni libreria pesa sul telefono e deve funzionare offline.
- **Nessuna richiesta di rete esterna e nessun tracciamento**: niente analisi d'uso, niente caratteri o librerie caricati da internet. Tutto è incorporato o salvato sul dispositivo (i test della build lo controllano per la versione PC).

## Note tecniche dell'impalcatura

- Le due versioni nascono dallo stesso codice con `scripts/build.mjs`; la costante `__TARGET__` (`"telefono"` o `"pc"`) distingue i due casi nel codice. Il service worker si registra solo nella versione telefono.
- Il service worker (`src/app/sw.ts`) salva in anticipo tutti i file della build in una cache `compasso-<hash del contenuto>`: ogni pubblicazione ha un nome nuovo. I file si scaricano saltando la cache HTTP (`reload`) e quella di GitHub Pages (`?v=<versione>`), e si servono solo dalla cache della propria versione (mai file di due pubblicazioni insieme).
- **Aggiornamento** (`src/app/register-sw.ts`): `sw.js` si registra con `updateViaCache: "none"` e si controlla all'apertura e a ogni ritorno in primo piano (`visibilitychange`: su iPhone l'app installata resta sospesa, non si chiude). La versione nuova scaricata **aspetta**: compare «Versione nuova disponibile» con «Aggiorna» (anche riaprendo l'app; **solo cambiando pagina**, mai mentre si legge o si risponde: `src/app/update-notice.ts`), che manda `skipWaiting` e ricarica la pagina. Solo all'attivazione si cancellano le cache vecchie (prefisso `compasso-`); IndexedDB e localStorage non si toccano mai. La prova è in `test/build.test.ts` («dopo una nuova pubblicazione…»): se si cambia il service worker, deve restare verde.
- GitHub Pages serve l'app sotto `/compasso/`: nell'app si usano solo percorsi relativi.
- `src/app/sw.ts` ha un suo `tsconfig.sw.json` (libreria WebWorker) ed è escluso dal `tsconfig.json` principale.
- I file `.md` delle lezioni e le figure `.svg` si importano come testo: `loader` in `scripts/build.mjs` e `scripts/indice-contenuti.mjs`, due piccoli plugin in `vitest.config.ts`, le dichiarazioni in `src/contenuti/markdown.d.ts`.
- **Contenuti per modulo** (specifica, sezione 12). Ogni modulo ha un file `src/moduli/vN/mNN.ts` con le sue lezioni e i suoi generatori; il registro `src/moduli/index.ts` li carica con `import()` ed è **fisso** (36 righe, una per modulo: non si tocca). Versione telefono: moduli ES (`<script type="module">`, `splitting`), ogni modulo diventa `dist/telefono/moduli/vN/mNN.js` e si legge solo quando serve; il codice in comune sta in `chunks/`; il service worker salva tutto per l'uso offline. Versione PC: gli `import()` restano dentro il file unico.
- **Indice leggero** (`src/moduli/indice.ts`): per ogni modulo codici e titoli delle lezioni, prerequisiti dichiarati, termini del glossario, codici delle flashcard, nomi dei teoremi (e se la lezione li dimostra), e dei generatori codice, abilità, lezione, titolo, livelli, errori (e `parts` nei composti). Non si scrive a mano: lo calcola `scripts/indice-contenuti.mjs` (con `indexModule` di `src/moduli/indicizza.ts`) e la compilazione e Vitest lo inseriscono come costante `__CONTENT_INDEX__`. Se serve un dato nuovo senza caricare i moduli, si aggiunge lì (con il test in `test/moduli/moduli.test.ts`).
- **Due modi di leggere i contenuti**. Senza caricare nulla (indice): `lessonCodes`, `lessonInfo`, `generatorInfos`, `findGeneratorInfo`, `isWritten`, `generatorsOfModule`… bastano per navigazione, Oggi, Esercizi, diario, «Lo so già». Con il modulo caricato: `loadLesson`, `lessonSource`, `findGenerator`, `loadedGenerators` restituiscono `null`/`undefined` finché il modulo non c'è. Una schermata che ha bisogno del testo di una lezione o di generare esercizi si avvolge in `<WithModules modules={…}>{() => …}</WithModules>` (`src/app/caricamento.tsx`, mostra «Caricamento…»; se un modulo non arriva c'è «Riprova», che al secondo tentativo riapre l'app quando il sito risponde, perché il motore di Safari non richiede più un file fallito), come fanno `LessonView`, `ExerciseSeries`, il mazzo di flashcard, la scheda di un rimando e le dimostrazioni. Il codice di una lezione, di un generatore, di una definizione o di una flashcard dice il suo modulo (`moduleOf`, `modulesOf`).
- Nei test `test/setup.ts` carica tutti i moduli prima di ogni file: lì `loadLesson` e `findGenerator` funzionano sempre. Il caricamento a richiesta vero lo provano `test/moduli/moduli.test.ts` e la prova in Chrome di `test/build.test.ts` (all'avvio nessun file `moduli/`, poi solo quelli usati, e tutto anche senza rete).
- La prova in Chrome usa il protocollo DevTools da `test/chrome.ts` (nessuna dipendenza): Chrome si cerca in `CHROME_PATH` o tra i nomi soliti; su GitHub c'è sempre, in locale senza Chrome quella prova si salta con un avviso.

## L'app in breve

- `src/app/state.ts`: sezione e schermata aperte (`open(...)`, `goBack()`; ogni `open` entra nella cronologia del browser, così il tasto «indietro» funziona), dati di Andrea in segnali (`attempts`, `lessonProgress`, `days`, `reviews`, `checks`, `settings`, `backupInfo`, `todaySession`), `masteries` (padronanza calcolata), e le funzioni che scrivono (`recordAttempt`, `saveLessonProgress`, `recordDay`, `recordReview`, `recordCheck`, `saveSettings`, `saveBackupInfo`, `saveTodaySession`, `replaceAllData`). Un tipo di schermata nuovo si aggiunge a `Screen` e allo `switch` di `App.tsx`.
- `src/app/programma.ts`: lezioni scritte o «in arrivo», stato di ogni lezione, moduli «Lo so già», prerequisiti mancanti, prossima lezione di un binario. Il programma viene da `src/contenuti/programma/data.ts`, **generato** da `docs/SCALETTE.md`: se cambi le scalette, rigenera con `COMPASSO_SCRIVI=1 npx vitest run test/contenuti/programma.test.ts` (il test fallisce finché il file non è allineato).
- `src/app/difficolta.ts`: i nomi dei livelli (`levelLabel`: «4 · TOL», «5 · sfida»), le scelte da mostrare per un gruppo di abilità (`difficultyOptions`: solo i livelli che hanno) e il filtro (`withDifficulty`). Nel ripasso misto la difficoltà si sceglie **prima** dei moduli e si vedono solo quelli che ce l'hanno; ne servono due, ma se il livello è in un modulo solo («5 · sfida» in V1.M15) basta quello. Un livello non si scrive mai a mano nell'interfaccia.
- `src/app/schermate/`: `Oggi` (sessione a cinque fasi; i conti in `src/app/oggi/plan.ts`), `Teoria` (volume, modulo, glossario con ricerca), `Dimostrazioni` (l'elenco dei teoremi dimostrati e la dimostrazione completa da rileggere), `LessonView` (la lezione a tratti; con `embedded` dentro Oggi), `Esercizi` (tre schede), `Practice` (una serie aperta da qualunque parte), `Ripasso` (mazzo di flashcard, dimostrazioni interattive), `Tu` (serie, padronanza, diario, impostazioni, backup) `Test` (inizio e ripresa della simulazione), `Simulazione` (la prova), `EsitoSimulazione` (analisi e revisione), `checks.ts` (controllo «Lo so già»).
- `src/app/componenti/ExerciseSeries.tsx`: **l'unica** serie di esercizi (difficoltà fissa o automatica), usata da Practice e da Oggi. `ExerciseView.tsx`: **l'unica** schermata di esercizio; registra da sola il tentativo. Un tipo di risposta nuovo si aggiunge qui e in `preview.ts`. Un livello fisso che l'abilità non ha diventa il più vicino (`closestLevel`), da qualunque schermata arrivi la serie. Opzioni o risposta scritta lo decide `shownAsChoice` (`src/esercizi/choices.ts`): 4 sempre opzioni, 5 mai.
- **Composti** (generatori con `parts`): `ExerciseView` dice il passaggio in cui nasce l'errore e rimanda alla lezione dell'abilità (`WrongPlace`, `PartLesson`), leggendo `part` e `step` dalla valutazione. **Che cosa può proporre l'app** (`programma.ts`): ogni scelta fatta dall'app passa da `studiedGenerators`, che tiene solo le abilità già spiegate (lezione completata o coperta da «Lo so già»): ripasso, esercizi e punti deboli di Oggi, «Allenati su questo». Nel ripasso misto con «Automatica» i moduli li sceglie Andrea, quindi basta `eligibleGenerators`: aspettano la lezione solo i composti. Quello che sceglie Andrea (un'abilità, un modulo, un livello fisso nel ripasso misto) non ci passa. Una scelta automatica nuova usa `studiedGenerators`: un esercizio su una cosa mai spiegata si sbaglia, e riempie di altri errori diario e ripasso (chat 9 e 12, D09-01). Unica eccezione la simulazione del TOL: il test vero non guarda le lezioni fatte. Prove in `test/app/composti-vista.test.ts`.
- **Simulazione del TOL** (`src/app/simulazione/`, funzioni pure): `areas.ts` (la tabella delle aree: quanti quesiti e da quali moduli), `compose.ts` (`composeExam(seme, sorgente, recenti)`: 25 quesiti, sempre gli stessi con lo stesso seme e la stessa prova prima; i generatori della prova prima, `lastExamGenerators`, tornano solo se nell'area non c'è altro, e al loro posto può entrare un livello 3), `session.ts` (cronometro, risposte, tempo per domanda, `examAttempts`: le righe del registro), `analysis.ts` (punteggio in quarti di punto, numeri interi; aree, tempi, strategia della penalità). **Il risultato non si salva a parte**: si ricava dai tentativi con `examResult(attempts, id)`, e così deve fare lo storico. Un livello 4 o un composto nuovo entra da solo, purché il suo modulo o la sua abilità sia in `EXAM_AREAS`.
  - Il cronometro è l'ora di inizio più 65 minuti; il tempo per domanda conta solo con la pagina in vista. Gli identificatori dei tentativi dipendono dalla prova: consegnare due volte non crea doppioni. `ExerciseView` con `review` mostra una risposta già data senza registrare niente.
  - Prove: `test/app/simulazione.test.ts` (composizione, punteggio, analisi), `test/app/simulazione-vista.test.ts` (abbandono, tempo scaduto) e la prova intera in Chrome in `test/build.test.ts`. Le fotografie si salvano con `COMPASSO_FOTO=cartella`.
- **Riordino**: `ReorderList.tsx` (elenco con le frecce ↑ e ↓, i fissi tratteggiati, ✓ e ✗ dopo la risposta) e `src/app/risposta/ordering.ts` (`moveItem`, `moveTarget`, `rightPlaces`) servono sia alla risposta `ordering` di `ExerciseView` sia a «riordina» delle dimostrazioni. Prove: `test/app/riordino-vista.test.ts` (jsdom) e `test/app/riordino-chrome.test.ts` (telefono simulato, pagina `test/app/anteprima/riordino.tsx`).
- `src/app/ripasso/`: `cards.ts` (flashcard automatiche da definizioni e teoremi più le manuali; dimostrazioni delle lezioni), `drill.ts` (le tre modalità: riordina, trova lo sbagliato, completa; `proofAttempt` scrive la riga del registro). Il componente `ProofDrills` (`Ripasso.tsx`) registra un tentativo per giro: alla prima risposta, e nel riordino al primo «Controlla» (spostando un passaggio l'esito sparisce: l'ordine giusto non si scopre senza controllare).
- **Rimandi e glossario**: un `[[rimando]]` diventa un pulsante con `data-ref`, e lo apre **un ascoltatore solo**, `onReferenceClick` su `<main>` in `App.tsx`: funziona in ogni schermata (lezioni, flashcard, dimostrazioni, soluzioni), anche dentro la scheda. Una schermata nuova non deve fare niente. La scheda è `ReferenceSheet.tsx`, aperta con `openReference(codice)`: termine, definizione, teorema o simbolo; Esc e «indietro» chiudono la scheda, non la schermata. I testi li trova `src/app/lezione/glossary.ts` (`findReference`), con la ricerca (`searchGlossary`). `test/app/rimandi-vista.test.ts` prova che nessun rimando di lezioni e soluzioni è morto.
- **Simboli matematici** (`src/glossario/symbols.ts`): una voce per simbolo, con come si legge, che cosa vuol dire, un esempio, le parole per cercarlo e i comandi LaTeX che lo disegnano (`commands`). **Un comando nuovo in una lezione o in un generatore vuole la sua voce**: `test/glossario.test.ts` legge tutte le formule e dice quale manca. I codici `simbolo-…` non si rinominano.
- `src/app/testo/render.ts`: `renderRichText` trasforma il testo ricco (Markdown, `$formule$`, `[[rimandi]]`) in HTML con marked e KaTeX. I motivi del parser, che possono citare quello che ha scritto Andrea, passano con `untrusted`.
- `src/app/risposta/`: `preview.ts` (anteprima con gli stessi parser della valutazione; `gridPreview` per matrici e vettori), `keys.ts` (i sei livelli della tastiera matematica e `pressKey`), `levels.ts` (`keyboardFor`: quali livelli mostrare e quale aprire per un tipo di risposta), `seeds.ts` (`freshSeed`: un seme che non ridà un esercizio già uscito nella serie).
- **Tastiera**: livelli Base, Funzioni, Insiemi, Analisi (+∞, −∞, «non esiste»), Matrici (solo con le caselle: «◂ casella», «casella ▸»), ℂ (solo con `complex`). Frazioni, potenze, radici e funzioni si scrivono **a modello**: il tasto mette le parentesi chiuse con il cursore dentro (`‸` nell'`insert`), ⇥ esce dalla casella o passa alla prossima (numeratore → denominatore, indice → radicando). Il parser legge `()` come casella vuota (□, testo incompleto). Negli Insiemi frazione e radice restano senza modello (`1/3`, `√2`). Base ha anche `n!`, `·10ⁿ` (a modello) e «periodo» (`(‸)`, dopo le cifre decimali); Funzioni ha `°`, `′`, `″` e le lettere α, β, θ. Un tasto nuovo: in `keys.ts`, con un caso nel test «la tastiera» di `test/app/moduli.test.ts` che lo scrive e lo rilegge.
- **Aspetto**: tutti i valori (colori dei due temi, caratteri, scala delle spaziature `--s-1`…`--s-7`, raggi, area di tocco) sono variabili in cima a `styles.css`; nei componenti si usano solo le variabili. `test/app/aspetto.test.ts` controlla il contrasto AA delle coppie testo/fondo e 3:1 dei contorni dei comandi (`--bordo`): una coppia nuova si aggiunge lì. Niente `opacity` sui testi. I caratteri dell'interfaccia (IBM Plex) li incorpora `scripts/build.mjs` (`UI_FONTS`); le icone le disegna `npm run icone`.
- `SET_ENDINGS` in `preview.ts` dice quando un insieme è «scritto a metà» e non sbagliato. Un test in `test/app/moduli.test.ts` scrive le risposte delle disequazioni fratte un carattere alla volta: quando un generatore nuovo ha risposte di tipo insieme con scritture nuove, aggiungi lì le sue risposte.
- Il campo di risposta è un `<input inputmode="none">`: sul telefono non apre la tastiera di sistema, sul computer accetta la tastiera fisica e Invio conferma.
- Tema: `settings.theme` mette `data-theme` sulla pagina e colora i meta `theme-color` (`THEME_COLORS` in `state.ts`, uguali a `--carta`); in `styles.css` i colori scuri valgono con `prefers-color-scheme: dark` (se non è scelto «chiaro») e con `data-theme="dark"`: i due blocchi scuri devono restare identici (il test lo controlla).

## Dati, padronanza e ripasso

- `src/dati/`: `openStore()` apre IndexedDB (ripiego: localStorage, poi memoria). `DATA_VERSION` (oggi **6**) è la versione della struttura dei dati: **quando si cambia un tipo in `types.ts` il numero sale di uno**, si aggiunge il passo in `upgrade` (`store.ts`) e in `STEPS` (`migrate.ts`), con un test che parte da dati della versione precedente. La 2 ha aggiunto giorni di studio, ripassi delle flashcard, controlli «Lo so già», impostazioni, stato del backup e sessione di Oggi (magazzino `meta` per i valori singoli). La 3 ha aggiunto i tentativi sulle dimostrazioni: contesto `dimostrazione` e campo facoltativo `proof` (teorema e modalità); nessun magazzino nuovo, i dati vecchi restano come sono. La 4 ha portato il livello dei tentativi da 1-3 a 1-5: niente da trasformare; in lettura (`migrateData`, anche per i backup) un livello che non esiste diventa `null` e il tentativo resta. La 5 ha aggiunto la simulazione del TOL in corso (`exam`, valore singolo di `meta`; rovinata vale «nessuna») e il campo facoltativo `exam` dei tentativi (prova, posto della domanda, opzione scelta, dubbio). La 6 ha aggiunto la serie di esercizi in corso (`series`, valore singolo di `meta`; rovinata vale «nessuna»).
- **Salvare** (`state.ts` e `store.ts`): una riga è salvata solo quando la transazione è **finita** (`transact`), non quando risponde la richiesta: con il disco pieno la richiesta dice sì e la transazione fallisce dopo. I dati in memoria sono sempre completi; quello che l'archivio non ha confermato resta in `unsaved`, `dataProblem` lo dice in cima alla pagina e si riprova da solo (alla prima scrittura riuscita e al ritorno in primo piano) o con «Riprova». Una scrittura rilegge il valore dai segnali quando parte. Se iOS chiude l'archivio, si riapre da solo. Una funzione nuova che scrive passa da `save`, come le altre.
- **Ripiego provvisorio**: se IndexedDB su quel dispositivo ha già funzionato e adesso non si apre, si riprova; poi si usa localStorage con `temporary`, l'app lo dice, e alla prima apertura riuscita quello che ci è finito si unisce ai progressi (`joinFallback`).
- **Due schede**: prima di scrivere una lezione si rilegge quella salvata e vale il punto più avanti (`mergeLesson`); una prova consegnata non si riscrive (`handInExam`). Un valore che due schede possono cambiare insieme segue la stessa regola.
- **Backup letto riga per riga** (`rows.ts`): una riga rovinata resta fuori e si dice quante sono, un file senza un elenco si rifiuta, la sostituzione è tutta o niente. Un campo nuovo ha il suo controllo in `rows.ts`.
- **La data** si chiede con `today()` **nel momento in cui serve**, mai in una costante della schermata: l'app resta aperta oltre la mezzanotte (`connectDay` ridisegna chi la legge). La sessione di Oggi cominciata prima di mezzanotte si finisce dopo e vale per il giorno in cui è cominciata, fino a quattro ore dall'inizio.
- **Serie di esercizi in corso** (`seriesSession`): `Practice` la salva a ogni passo (seme e prossimo livello compresi); la scheda «Serie in corso» in cima a Esercizi la riprende o la chiude. Ce n'è una sola: cominciarne un'altra prende il suo posto (le risposte già date restano nel registro). Oggi e la simulazione hanno la loro sessione.
- **Tutto si ricava dai registri** (tentativi, ripassi, controlli, giorni): padronanza, scadenze, serie e diario non sono salvati a parte. Così l'unione di due backup (`mergeData`) dà gli stessi risultati di un solo dispositivo.
- **Dimostrazioni** (contesto `dimostrazione`): nel registro con teorema e modalità, `skill` null, `error` `NON_CLASSIFICATO` se sbagliate. Non entrano nella padronanza delle abilità (un teorema non è un'abilità), nel riassunto per abilità né nel diario (le versioni sbagliate non hanno codici del catalogo); in Tu sono contate a parte. Servono alla fase 8, se si vorrà un indicatore per teorema.
- **Padronanza** (`mastery.ts`, taratura della fase 8 da fare sui dati veri): contano i tentativi tranne le domande lampo, le dimostrazioni e le domande mai aperte di una simulazione (`neverOpened`: `millis` 0). Merito di una risposta giusta: livello 1 = 0,7, 2 = 0,9, 3, 4 e 5 = 1, moltiplicato per 1 / 0,75 / 0,5 con 0 / 1 / 2 indizi; sbagliate, «Non lo so» e distrazioni valgono 0. Peso di ogni risultato `0,5^(giorni/30)`; punteggio = media pesata. Livelli: nuovo (nessun risultato); consolidato con punteggio ≥ 0,65, almeno 4 risultati e una giusta di livello ≥ 2; padroneggiato con ≥ 0,85, almeno 6 risultati e due giuste di livello ≥ 3; altrimenti in apprendimento. Decadimento: oltre 60 giorni senza attività si scende di un livello (mai sotto «in apprendimento»). «Lo so già» superato vale quattro giuste di livello 2 per ogni abilità del modulo. Lezioni, moduli e volumi: media dei livelli delle abilità, per difetto.
- **Ripasso a intervalli** (abilità e flashcard; `afterCorrect` e `afterWrong` in `mastery.ts`): gradini 1, 3, 7, 16, 35, 90 giorni. Una giusta sale di un gradino **solo se il ripasso era dovuto**; data prima resta sul gradino e l'intervallo ricomincia da quel giorno (sei giorni di fila non sono un intervallo di tre mesi). Una sbagliata riparte da 1 giorno. Per le abilità la scadenza non va mai oltre i 60 giorni del decadimento. Flashcard: «subito» è una giusta, «a fatica» resta sul gradino, «non la sapevo» riparte.
- **Che cosa è da ripassare** (`dueGenerators` in `programma.ts`, `dueFlashcards` in `Esercizi.tsx`): le abilità spiegate e in scadenza, più quelle di una lezione finita senza fare gli esercizi (dal giorno dopo). L'ordine è `lateness`: quanto è passato in confronto all'intervallo, non da quanti giorni è scaduta. Flashcard: prima le «non la sapevo», poi le mai viste delle lezioni completate, poi le altre. «Lo so già»: le abilità scadono a scaglioni su quattro settimane (`knownDelays`), le flashcard mai viste riempiono solo il tempo che avanza (`spareFlashcards`).
- **Difficoltà automatica**: dal livello di padronanza (nuovo 1, in apprendimento 2, consolidato 3, padroneggiato 4), portato al più vicino tra i livelli che l'abilità ha (`closestLevel`: padroneggiata senza il 4 → 3, composto nuovo → 2); in una serie scende dopo due errori di fila e sale dopo tre giuste di fila (contati dall'ultimo cambio), sempre tra i livelli dell'abilità. All'inizio di una serie `autoStart` guarda tutte le risposte date sull'abilità: due errori di fila, anche in giorni diversi, mettono un tetto un livello più in basso finché non arrivano tre giuste di fila. La rampa dopo una lezione (`rampLevels`) percorre i primi tre livelli dell'abilità: 1 → 2 → 3, per un composto 2 → 3 → 4.
- **Serie** (`streak.ts`): conta i giorni con la sessione di Oggi completata; i giorni liberi (al più due da lunedì a domenica, mai di fila) tengono la serie ma non la allungano.
- **Diario** (`diary.ts`): esclude le domande lampo e le dimostrazioni; peso che si dimezza ogni 30 giorni; andamento «stabile» se la differenza è al più 1 o un quinto.
- **Oggi** (`src/app/oggi/plan.ts`): taratura della specifica in `PHASE_MINUTES`; un esercizio vale 2 minuti, una flashcard mezzo; le fasi vuote si saltano; il binario alterna quelli attivi dopo l'ultimo giorno completato, salvo una lezione da riprendere (`lessonToResume`: toccato almeno un «Continua» e prerequisiti fatti). «Punti deboli» e «Allenati su questo» passano a `ExerciseSeries` l'errore da allenare (`targets`): `seedAllowing` cerca un esercizio in cui quell'errore si può fare, perché un generatore ne dichiara molti e in un esercizio qualunque spesso quello non c'è. Finite le lezioni, gli esercizi partono dalle abilità ferme da più tempo. Prove in `test/app/oggi-proposte.test.ts`; il giro di sessanta giorni con dieci studenti simulati è `node scripts/controllo-09-studente.mjs`.
