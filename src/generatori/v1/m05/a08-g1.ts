// V1.M05.A08.g1 — Equazioni parametriche: per quali valori del parametro k le soluzioni sono reali,
// distinte, assenti, con segni dati; il valore di k che dà una soluzione assegnata
// (risposta: insieme dei valori di k, oppure un numero).
//
// Costruzione all'indietro: si sceglie prima la soglia del discriminante (un numero pulito), poi i
// coefficienti che la producono: in ax² + bx + k = 0 la soglia è b²/(4a), quindi b si prende pari
// e a tra i divisori di b²/4. Per la soluzione assegnata si sceglie prima la soluzione r.
//
// Livello 1: x² + bx + k = 0, soluzioni reali, distinte o nessuna.
// Livello 2: ax² + bx + k = 0 con a ≠ 1 (anche negativo); il valore di k per cui x = r è una
//            soluzione di x² + kx + c = 0. (Niente Δ di secondo grado in k: le disequazioni arrivano in V1.M06.)
// Livello 3: (k − a)x² + bx + c = 0 con due soluzioni distinte (il caso k = a va escluso);
//            x² + bx + k = 0 con due soluzioni distinte e dello stesso segno.
// Livello 4 «TOL», tre domande in cui il caso del coefficiente nullo o una condizione si nascondono:
//   - per quanti valori di k l'equazione ha per soluzione un solo numero (risposta `choice`): Δ = 0, e in più il
//     valore che annulla il coefficiente di x², se lì l'equazione di primo grado ha una soluzione;
//   - una soluzione è data: quanto vale l'altra (un numero);
//   - (k − a)x² + bx + c = 0 con soluzioni di segno opposto, oppure tutte e due positive (o negative), distinte o anche coincidenti.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.VERSO_NON_INVERTITO      dividendo per un numero negativo non inverte il verso;
//   DISEQ.ESTREMI                  Δ ≥ 0 al posto di Δ > 0 (o il contrario);
//   CALC.REGOLA_SEGNI              nel discriminante −4ac preso con il segno sbagliato;
//   ALG.PARAMETRO_COEFFICIENTE     non esclude il valore di k che annulla il coefficiente di x²;
//   ALG.SOMMA_PRODOTTO             prodotto (o somma) delle soluzioni con il segno sbagliato;
//   DISEQ.UNIONE_INTERSEZIONE      le condizioni messe insieme con l'unione invece che a sistema;
//   CALC.SEGNO_TRASPORTO, CALC.MENO_POTENZA, ALG.COEFFICIENTE_INVERTITO  nel conto di k da una soluzione data.
// Solo al livello 4:
//   ALG.FORMULA_RISOLUTIVA         Δ = 0 è di secondo grado in k, risolta con b al posto di −b;
//   ALG.SEGNI_FATTORI              k − a si annulla per k = a, non per k = −a.

import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext } from "../../../esercizi";
import { expand, exprToUPoly } from "../../../motore/algebra/expand";
import { upoly } from "../../../motore/algebra/upoly";
import { add, mul, num, pow, substitute, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import {
  atLeast, atMost, greaterThan, interval, lessThan, open, realSet, setIntersection, setToInequalityLatex, setUnion,
  type RealSet, type SolutionSet,
} from "../../../motore/sets";
import { monomial, step } from "../../comuni/equations";
import { discriminant, quadraticZeros } from "../../comuni/inequalities";
import { both, listSlips, tolWrongs, type ListSlip, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongExpressions, distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M05.A08.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");
const k = sym("k");

/** Che cosa si chiede delle soluzioni. */
type Ask = "real" | "distinct" | "none";

type Model =
  /** a x² + b x + k + c = 0. */
  | { readonly kind: "constant"; readonly a: number; readonly b: number; readonly c: number; readonly ask: Ask }
  /** x² + k x + c = 0 ha la soluzione r: quanto vale k? */
  | { readonly kind: "given"; readonly r: number; readonly c: number }
  /** (k − a) x² + b x + c = 0 con due soluzioni distinte. */
  | { readonly kind: "leading"; readonly a: number; readonly b: number; readonly c: number }
  /** x² + b x + k + c = 0 con due soluzioni distinte e concordi (positive se b < 0). */
  | { readonly kind: "signs"; readonly b: number; readonly c: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const model: Model = { kind: "constant", a: 1, b: 2 * rng.intExcept(-5, 5), c: rng.pick([0, 0, rng.intExcept(-5, 5)]), ask: rng.pick(["real", "distinct", "none"] as const) };
    if (acceptable(model, 2)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const shape = rng.pick(["constant", "constant", "given"] as const);
    let model: Model;
    switch (shape) {
      case "constant": {
        // La soglia b²/(4a) deve essere un intero o un mezzo: a divide b²/4 (o 2a lo divide).
        const half = rng.intExcept(-6, 6);
        const a = rng.pick([2, 3, -1, -2, 4]);
        if ((half * half * 2) % Math.abs(a) !== 0) continue;
        model = { kind: "constant", a, b: 2 * half, c: 0, ask: rng.pick(["real", "distinct", "none"] as const) };
        break;
      }
      case "given": {
        const r = -rng.int(1, 6);
        model = { kind: "given", r, c: rng.intExcept(-12, 12) };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

function buildLevel3(rng: Rng_): Model {
  for (;;) {
    let model: Model;
    if (rng.bool()) {
      // Soglia a + b²/(4c) con b²/(4c) intero.
      const half = rng.intExcept(-6, 6);
      const c = rng.pick([1, 2, 3, -1, -2, -3]);
      if ((half * half) % Math.abs(c) !== 0) continue;
      model = { kind: "leading", a: rng.intExcept(-4, 4, []), b: 2 * half, c };
    } else {
      model = { kind: "signs", b: 2 * rng.intExcept(-5, 5), c: rng.int(-4, 4) };
    }
    if (acceptable(model, 3)) return model;
  }
}

function acceptable(model: Model, minimumWrong: number): boolean {
  return wrongCount(model) >= minimumWrong;
}

function wrongCount(model: Model): number {
  return model.kind === "given" ? wrongNumbers(model, correctNumber(model)).length : wrongSets(model, correctSet(model)).length;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── risposte, giuste e sbagliate ─────────────────────────────

const R = (value: number | Rational): Rational => Rational.from(value);

/** Dove «Δ ⋛ 0» con Δ = m·k + q (m ≠ 0), per la domanda data. */
function linearCondition(m: Rational, q: Rational, ask: Ask): RealSet {
  const threshold = num(q.neg().div(m));
  const positive = m.sign() > 0; // Δ > 0 per k > soglia
  switch (ask) {
    case "real":
      return positive ? atLeast(threshold) : atMost(threshold);
    case "distinct":
      return positive ? greaterThan(threshold) : lessThan(threshold);
    case "none":
      return positive ? lessThan(threshold) : greaterThan(threshold);
  }
}

/** La domanda con l'uguale tolto o aggiunto. */
const otherStrictness = (ask: Ask): Ask | "noneOrZero" => (ask === "real" ? "distinct" : ask === "distinct" ? "real" : "noneOrZero");

/** L'intersezione di due insiemi di numeri reali è ancora un insieme di numeri reali (mai periodico). */
function asReal(set: SolutionSet): RealSet {
  if (set.kind !== "realset") throw new Error("insieme periodico inatteso");
  return set;
}

function correctSet(model: Exclude<Model, { kind: "given" }>): RealSet {
  switch (model.kind) {
    case "constant": {
      // Δ = b² − 4a(k + c)
      return linearCondition(R(-4 * model.a), R(model.b * model.b - 4 * model.a * model.c), model.ask);
    }
    case "leading": {
      const distinct = linearCondition(R(-4 * model.c), R(model.b * model.b + 4 * model.a * model.c), "distinct");
      return asReal(setIntersection(distinct, realSet(lessThan(model.a), greaterThan(model.a))));
    }
    case "signs": {
      const t = R(model.b * model.b).div(4).sub(model.c);
      return open(-model.c, num(t));
    }
  }
}

function wrongSets(model: Exclude<Model, { kind: "given" }>, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const candidates: WrongCandidate<SolutionSet>[] = [];
  const with0 = (ask: Ask | "noneOrZero", m: Rational, q: Rational): RealSet =>
    ask === "noneOrZero" ? (m.sign() > 0 ? atMost(num(q.neg().div(m))) : atLeast(num(q.neg().div(m)))) : linearCondition(m, q, ask);
  switch (model.kind) {
    case "constant": {
      const { a, b, c, ask } = model;
      const m = R(-4 * a);
      const q = R(b * b - 4 * a * c);
      // Il verso non invertito dividendo per −4a < 0 (o invertito quando non serviva).
      const flipped = linearCondition(m.neg(), q.neg(), ask);
      candidates.push({ error: "DISEQ.VERSO_NON_INVERTITO", value: flipped });
      candidates.push({ error: "DISEQ.ESTREMI", value: with0(otherStrictness(ask), m, q) });
      // Δ = b² + 4a(k + c).
      candidates.push({ error: "CALC.REGOLA_SEGNI", value: linearCondition(m.neg(), R(b * b + 4 * a * c), ask) });
      break;
    }
    case "leading": {
      const { a, b, c } = model;
      const m = R(-4 * c);
      const q = R(b * b + 4 * a * c);
      const distinct = linearCondition(m, q, "distinct");
      candidates.push({ error: "ALG.PARAMETRO_COEFFICIENTE", value: distinct });
      const excludeA = realSet(lessThan(a), greaterThan(a));
      candidates.push({ error: "DISEQ.VERSO_NON_INVERTITO", value: setIntersection(linearCondition(m.neg(), q.neg(), "distinct"), excludeA) });
      candidates.push({ error: "DISEQ.ESTREMI", value: setIntersection(linearCondition(m, q, "real"), excludeA) });
      break;
    }
    case "signs": {
      const c = model.c;
      const t = num(R(model.b * model.b).div(4).sub(c));
      const delta = lessThan(t);
      // Prodotto preso con il segno sbagliato, −(k + c) > 0: k < −c (insieme al discriminante).
      candidates.push({ error: "ALG.SOMMA_PRODOTTO", value: setIntersection(delta, lessThan(-c)) });
      candidates.push({ error: "DISEQ.ESTREMI", value: realSet(interval(-c, t, true, true)) });
      candidates.push({ error: "DISEQ.VERSO_NON_INVERTITO", value: setIntersection(greaterThan(t), greaterThan(-c)) });
      candidates.push({ error: "DISEQ.UNIONE_INTERSEZIONE", value: setUnion(delta, greaterThan(-c)) });
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

/** x² + kx + c = 0 con x = r: r² + kr + c = 0, quindi k = −(r² + c)/r. */
const correctNumber = (model: Extract<Model, { kind: "given" }>): Rational => R(model.r * model.r + model.c).neg().div(model.r);

function wrongNumbers(model: Extract<Model, { kind: "given" }>, correct: Rational) {
  const { r, c } = model;
  const clean = (value: Rational): boolean => value.abs().cmp(40) <= 0 && value.d <= 12n;
  const candidates: WrongCandidate<Expr>[] = [];
  const push = (error: "CALC.SEGNO_TRASPORTO" | "CALC.MENO_POTENZA" | "ALG.COEFFICIENTE_INVERTITO", value: Rational | null): void => {
    candidates.push(value && clean(value) ? { error, value: num(value) } : null);
  };
  // kr = −(r² + c) senza cambiare segno: k = (r² + c)/r.
  push("CALC.SEGNO_TRASPORTO", R(r * r + c).div(r));
  // r² con r negativo scritto −r²: −r² + kr + c = 0.
  push("CALC.MENO_POTENZA", R(-r * r + c).neg().div(r));
  // k = r/(−(r² + c)).
  push("ALG.COEFFICIENTE_INVERTITO", r * r + c === 0 ? null : R(r).div(R(r * r + c).neg()));
  return distinctWrongExpressions(num(correct), candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** Aggiunge il termine noto c in coda (niente se è zero). */
const withConstant = (sum: Expr, c: number): Expr => (c === 0 ? sum : sum.kind === "add" ? add(...sum.terms, num(c)) : add(sum, num(c)));

/** k − a scritto a mano (k da solo se a = 0). */
const kMinus = (a: number): Expr => (a === 0 ? k : add(k, num(-a)));

/** Il primo membro dell'equazione, con k. */
function equationOf(model: Model): Expr {
  switch (model.kind) {
    case "constant":
      return withConstant(add(monomial(model.a, 2), monomial(model.b, 1), k), model.c);
    case "given":
      return model.c === 0 ? add(pow(x, 2), mul(k, x)) : add(pow(x, 2), mul(k, x), num(model.c));
    case "leading":
      return add(mul(kMinus(model.a), pow(x, 2)), monomial(model.b, 1), num(model.c));
    case "signs":
      return withConstant(add(pow(x, 2), monomial(model.b, 1), k), model.c);
  }
}

const ASK_TEXT: Readonly<Record<Ask, string>> = { real: "ha soluzioni reali", distinct: "ha due soluzioni reali distinte", none: "non ha soluzioni reali" };
const ASK_DELTA: Readonly<Record<Ask, string>> = { real: "\\Delta \\ge 0", distinct: "\\Delta > 0", none: "\\Delta < 0" };

function promptOf(model: Model): string {
  const equation = `$${toLatex(equationOf(model))} = 0$`;
  switch (model.kind) {
    case "constant":
      return `Per quali valori di $k$ l'equazione ${equation} ${ASK_TEXT[model.ask]}?`;
    case "given":
      return `Trova il valore di $k$ per cui $x = ${model.r}$ è una soluzione dell'equazione ${equation}.`;
    case "leading":
      return `Per quali valori di $k$ l'equazione ${equation} ha due soluzioni reali distinte?`;
    case "signs":
      return `Per quali valori di $k$ l'equazione ${equation} ha due soluzioni reali distinte e ${model.b < 0 ? "positive" : "negative"}?`;
  }
}

const inParens = (value: number): string => (value < 0 ? `\\left(${value}\\right)` : `${value}`);

function stepsOf(model: Model): { text: string }[] {
  switch (model.kind) {
    case "constant": {
      const { a, b, c, ask } = model;
      const correct = correctSet(model);
      const m = -4 * a;
      const q = b * b - 4 * a * c;
      const cTerm = c === 0 ? "k" : `\\left(${toLatex(add(k, num(c)))}\\right)`;
      const divide = m < 0 ? `dividendo per $${m}$, che è negativo, il verso si inverte` : `dividendo per $${m}$, che è positivo, il verso resta`;
      const delta = toLatex(q === 0 ? monomial(m, 1, k) : add(num(q), monomial(m, 1, k)));
      return [
        step(`**Passo 1.** Il coefficiente di $x^2$ è $${a}$, mai zero: l'equazione è di secondo grado per ogni $k$, e ${ASK_TEXT[ask]} se e solo se $${ASK_DELTA[ask]}$.${c === 0 ? "" : ` Il termine noto è $c = ${toLatex(add(k, num(c)))}$.`}`),
        step("**Passo 2.** Calcola il discriminante.", `\\Delta = ${inParens(b)}^{2} - 4 \\cdot ${inParens(a)} \\cdot ${cTerm} = ${delta}`),
        step(`**Passo 3.** Risolvi la disuguaglianza in $k$: ${divide}.`, `${delta} ${ASK_DELTA[ask].replace("\\Delta ", "")} \\quad\\Longrightarrow\\quad ${setToInequalityLatex(correct, { variable: "k" })}`),
      ];
    }
    case "given": {
      const { r, c } = model;
      const value = correctNumber(model);
      return [
        step(`**Passo 1.** Una soluzione rende vera l'equazione: sostituisci $x = ${r}$. Attento: $${inParens(r)}^{2} = ${r * r}$.`, `${inParens(r)}^{2} + k \\cdot ${inParens(r)}${c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c)}`} = 0 \\quad\\Longrightarrow\\quad ${toLatex(monomial(r, 1, k))} ${r * r + c < 0 ? "-" : "+"} ${Math.abs(r * r + c)} = 0`),
        step(`**Passo 2.** Risolvi l'equazione di primo grado in $k$: porta il numero dall'altra parte cambiando segno, poi dividi per $${r}$.`, `k = \\frac{${-(r * r + c)}}{${r}} = ${toLatex(num(value))}`),
      ];
    }
    case "leading": {
      const { a, b, c } = model;
      const correct = correctSet(model);
      const m = -4 * c;
      const q = b * b + 4 * a * c;
      return [
        step(`**Passo 1.** Il coefficiente di $x^2$ è $${toLatex(kMinus(a))}$, che vale zero per $k = ${a}$: lì l'equazione diventa $${toLatex(add(monomial(b, 1), num(c)))} = 0$, di primo grado, con una sola soluzione. Quindi $k = ${a}$ si esclude.`),
        step("**Passo 2.** Per $k \\ne " + a + "$ servono due soluzioni distinte: $\\Delta > 0$.", `\\Delta = ${inParens(b)}^{2} - 4 \\cdot ${inParens(c)} \\cdot \\left(${toLatex(kMinus(a))}\\right) = ${toLatex(add(num(q), monomial(m, 1, k)))} > 0`),
        step(`**Passo 3.** Risolvi in $k$ (${m < 0 ? "dividendo per un numero negativo il verso si inverte" : "dividendo per un numero positivo il verso resta"}) e togli $k = ${a}$.`, `${setToInequalityLatex(correct, { variable: "k" })}`),
      ];
    }
    case "signs": {
      const { b, c } = model;
      const t = R(b * b).div(4).sub(c);
      const constant = c === 0 ? "k" : toLatex(add(k, num(c)));
      const deltaLatex = toLatex(add(num(b * b - 4 * c), monomial(-4, 1, k)));
      return [
        step("**Passo 1.** Distinte: $\\Delta > 0$.", `\\Delta = ${inParens(b)}^{2} - 4${c === 0 ? "k" : `\\left(${constant}\\right)`} = ${deltaLatex} > 0 \\quad\\Longrightarrow\\quad k < ${toLatex(num(t))}`),
        step(`**Passo 2.** Dello stesso segno: il prodotto $p = \\dfrac{c}{a} = ${constant}$ deve essere positivo, $k > ${-c}$.`),
        step(`**Passo 3.** Il segno lo dice la somma: $s = -\\dfrac{b}{a} = ${-b}$, ${b < 0 ? "positiva: le soluzioni sono positive" : "negativa: le soluzioni sono negative"} per ogni $k$.`),
        step("**Passo 4.** Le condizioni devono valere **insieme** (a sistema): si prende l'intersezione.", `${-c} < k < ${toLatex(num(t))}`),
      ];
    }
  }
}

function hintsOf(model: Model): [string, string] {
  if (model.kind === "given") {
    return ["Che cosa vuol dire che un numero è una soluzione?", "Sostituisci il numero al posto di $x$: resta un'equazione di primo grado in $k$."];
  }
  const first =
    model.kind === "leading"
      ? "Il parametro è nel coefficiente di $x^2$: per quale $k$ l'equazione non è più di secondo grado?"
      : "Le domande sul numero di soluzioni di un'equazione di secondo grado sono domande sul discriminante.";
  const second =
    model.kind === "signs"
      ? "Servono tre condizioni insieme: $\\Delta > 0$, il segno del prodotto $\\dfrac{c}{a}$ e quello della somma $-\\dfrac{b}{a}$. Scrivi l'insieme dei $k$ come $0 < k < 5$ o come intervallo."
      : "Calcola $\\Delta$ in funzione di $k$ e risolvi la disuguaglianza: se dividi per un numero negativo il verso si inverte. Scrivi la risposta come $k \\le 4$ o come intervallo.";
  return [first, second];
}

function draftOf(model: Model): ExerciseDraft {
  if (model.kind === "given") {
    const correct = num(correctNumber(model));
    return {
      prompt: promptOf(model),
      answer: { kind: "number", correct, wrong: wrongNumbers(model, correctNumber(model)), mode: exact },
      steps: stepsOf(model),
      hints: hintsOf(model),
    };
  }
  const correct = correctSet(model);
  return {
    prompt: promptOf(model),
    answer: { kind: "set", variable: "k", correct, wrong: wrongSets(model, correct) },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** u·k + v: un coefficiente dell'equazione. */
type Linear = readonly [u: number, v: number];

type TolModel =
  /** Un solo numero per soluzione. `form`: Δ di secondo grado in k; termine noto fisso; coefficienti che si annullano insieme. */
  | { readonly kind: "single"; readonly form: "square" | "fixed" | "together"; readonly a: number; readonly half: number; readonly c: number }
  /** x = r è una soluzione e l'altra è `other`; k è il coefficiente della x oppure il termine noto. */
  | { readonly kind: "other"; readonly r: number; readonly other: number; readonly at: "linear" | "constant" }
  /** (k − a)x² + 2·half·x + c = 0: segno opposto, oppure dello stesso segno (`equal`: anche coincidenti). */
  | { readonly kind: "opposite" | "same"; readonly a: number; readonly half: number; readonly c: number; readonly equal: boolean };

type TolShape = "square" | "fixed" | "together" | "other" | "opposite" | "same";

function drawLevel4(rng: Rng_, shape: TolShape): TolModel {
  switch (shape) {
    case "square": {
      // Δ/4 = half² − (k − a)(k − c): i valori di k sono interi se (a − c)² + 4·half² è un quadrato.
      const [gap, half] = rng.pick([[0, 1], [0, 2], [0, 3], [0, 4], [3, 2], [3, 2], [-3, 2], [-3, 2], [8, 3], [-8, 3], [6, 4], [-6, 4], [5, 6], [-5, 6]] as const);
      const a = rng.intExcept(-6, 6);
      return { kind: "single", form: "square", a, half: half * rng.sign(), c: a - gap };
    }
    case "fixed":
      return { kind: "single", form: "fixed", a: rng.intExcept(-6, 6), half: rng.intExcept(-6, 6), c: rng.intExcept(-9, 9) };
    case "together":
      return { kind: "single", form: "together", a: rng.intExcept(-7, 7), half: 1, c: rng.intExcept(-9, 9) };
    case "other":
      return { kind: "other", r: -rng.int(1, 6), other: rng.intExcept(-9, 9, [0, 1, -1]), at: rng.pick(["linear", "constant"] as const) };
    case "opposite":
    case "same":
      return { kind: shape, a: rng.intExcept(-6, 6), half: rng.intExcept(-6, 6), c: rng.pick([1, 2, 3, 4, -1, -2, -3, -4]), equal: shape === "same" && rng.bool() };
  }
}

/** La soglia di Δ con il termine noto fisso, k = a + half²/c, deve essere un intero piccolo. */
const threshold = ({ a, half, c }: { readonly a: number; readonly half: number; readonly c: number }): Rational => Rational.of(half * half, c).add(a);

function tolClean(model: TolModel): boolean {
  if (model.kind === "other") return model.r !== model.other && model.r !== -model.other;
  if (model.kind === "single" && model.form !== "fixed") return true;
  const t = threshold(model);
  return t.isInteger() && t.abs().cmp(30) <= 0;
}

function buildLevel4(rng: Rng_): TolModel {
  const shape = rng.pick(["square", "square", "fixed", "fixed", "together", "other", "other", "opposite", "opposite", "same", "same"] as const);
  for (;;) {
    const model = drawLevel4(rng, shape);
    if (tolClean(model) && tolWrongCount(model) >= TOL_WRONG) return model;
  }
}

type TolCoefficients = readonly [x2: Linear, x1: Linear, x0: Linear];

/** I coefficienti dell'equazione del testo. */
function tolCoefficients(model: TolModel): TolCoefficients {
  switch (model.kind) {
    case "single": {
      const { form, a, half, c } = model;
      const top: Linear = [1, -a];
      if (form === "square") return [top, [0, 2 * half], [1, -c]];
      return form === "fixed" ? [top, [0, 2 * half], [0, c]] : [top, [2, -2 * a], [0, c]];
    }
    case "other": {
      const { r, other, at } = model;
      return at === "linear" ? [[0, 1], [1, 0], [0, r * other]] : [[0, 1], [0, -(r + other)], [1, 0]];
    }
    case "opposite":
    case "same":
      return [[1, -model.a], [0, 2 * model.half], [0, model.c]];
  }
}

function tolEquation(model: TolModel): Expr {
  const [, x1, x0] = tolCoefficients(model);
  const top = model.kind === "other" ? pow(x, 2) : mul(kMinus(model.a), pow(x, 2));
  const middle = x1[0] === 0 ? monomial(x1[1], 1) : model.kind === "other" ? mul(k, x) : mul(num(x1[0]), kMinus(-x1[1] / x1[0]), x);
  if (x0[0] === 0) return add(top, middle, num(x0[1]));
  return x0[1] === 0 ? add(top, middle, k) : add(top, middle, k, num(x0[1]));
}

// — Un solo numero —

const NUMBER_WORDS = ["nessuno", "uno", "due", "tre"];

/** «due: $k = -3$ e $k = 2$». */
function valuesOption(values: readonly number[]): TolOption {
  const sorted = [...new Set(values)].sort((p, q) => p - q);
  const items = sorted.map((value) => `$k = ${value}$`);
  const list = items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`;
  return { text: `${NUMBER_WORDS[sorted.length]}${list ? `: ${list}` : ""}`, key: sorted.join("/") };
}

type Single = Extract<TolModel, { kind: "single" }>;

/** Gli zeri interi di Δ/4 = half² ∓ (k − a)(k − c); vuoto se non ce ne sono, null se non sono interi. */
function squareZeros({ a, half, c }: Single, sign: 1 | -1): number[] | null {
  const root = Math.sqrt((a - c) ** 2 + sign * 4 * half * half);
  if (Number.isNaN(root)) return [];
  const zeros = [(a + c - root) / 2, (a + c + root) / 2];
  return zeros.every(Number.isInteger) ? zeros : null;
}

function singleValues(model: Single): number[] {
  const { form, a, c } = model;
  if (form === "square") return [a, ...(squareZeros(model, 1) as number[])];
  return form === "fixed" ? [a, threshold(model).toInteger()] : [a + c];
}

const singleSlips = (model: Single): TolSlip[] => listSlips(singleValues(model), singleErrors(model), String, valuesOption);

function singleErrors(model: Single): ListSlip<number>[] {
  const { form, a, half, c } = model;
  const slip = (error: NonNullable<TolSlip>["error"], values: readonly number[] | null): ListSlip<number> => values && { error, items: values };
  if (form === "square") {
    const zeros = squareZeros(model, 1) as number[];
    const wrongSign = squareZeros(model, -1);
    return [
      slip("ALG.PARAMETRO_COEFFICIENTE", zeros),
      slip("CALC.REGOLA_SEGNI", wrongSign && [a, ...wrongSign]),
      slip("ALG.SEGNI_FATTORI", [-a, ...zeros]),
      slip("ALG.FORMULA_RISOLUTIVA", [a, ...zeros.map((z) => -z)]),
    ];
  }
  if (form === "fixed") {
    const t = threshold(model).toInteger();
    return [
      slip("ALG.PARAMETRO_COEFFICIENTE", [t]),
      slip("CALC.REGOLA_SEGNI", [a, 2 * a - t]),
      slip("ALG.SEGNI_FATTORI", [-a, t]),
      slip("CALC.SEGNO_TRASPORTO", [a, -t]),
      slip("CALC.SEGNO_TRASPORTO", [a, (half * half) / c - a]),
    ];
  }
  return [
    // Per k = a resta c = 0, falsa: quel valore va scartato, non aggiunto.
    slip("ALG.PARAMETRO_COEFFICIENTE", [a, a + c]),
    slip("CALC.REGOLA_SEGNI", [a - c]),
    slip("CALC.SEGNO_TRASPORTO", [c - a]),
    slip("ALG.FORMULA_RISOLUTIVA", [-a, -a - c]),
  ];
}

// — L'altra soluzione —

function otherWrongs({ r, other, at }: Extract<TolModel, { kind: "other" }>): ExpectedWrong<Expr>[] {
  const value = (error: ExpectedWrong<Expr>["error"], v: Rational | number): WrongCandidate<Expr> => ({ error, value: num(v) });
  const b = -(r + other);
  return distinctWrongExpressions(
    num(other),
    at === "linear"
      ? [
          value("ALG.SOMMA_PRODOTTO", -other),
          // k ricavato con il segno sbagliato, poi la somma.
          value("CALC.SEGNO_TRASPORTO", b - r),
          value("CALC.MENO_POTENZA", other - 2 * r),
          value("ALG.COEFFICIENTE_INVERTITO", Rational.of(1, other)),
          { ...both("ALG.SOMMA_PRODOTTO", "ALG.COEFFICIENTE_INVERTITO"), value: num(Rational.of(-1, other)) },
        ]
      : [
          value("ALG.SOMMA_PRODOTTO", b - r),
          value("CALC.SEGNO_TRASPORTO", -other),
          // k = r² − br invece di −r² − br, poi l'altra è k/r.
          value("CALC.MENO_POTENZA", r - b),
          value("ALG.COEFFICIENTE_INVERTITO", Rational.of(1, other)),
          { ...both("CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO"), value: num(Rational.of(-1, other)) },
        ],
  );
}

// — I segni —

type Signs = Extract<TolModel, { kind: "opposite" | "same" }>;

/** I k da una parte di v: a destra se `side` > 0. */
const beyond = (v: Rational | number, side: number, closed = false): RealSet => {
  const end = num(v);
  if (side > 0) return closed ? atLeast(end) : greaterThan(end);
  return closed ? atMost(end) : lessThan(end);
};
/** I k tra a e la soglia di Δ, con gli estremi compresi o no. */
function between({ a, half, c }: Signs, closedA = false, closedT = false): RealSet {
  const t = num(threshold({ a, half, c }));
  return c > 0 ? realSet(interval(a, t, closedA, closedT)) : realSet(interval(t, a, closedT, closedA));
}

const signsSet = (model: Signs): RealSet => (model.kind === "opposite" ? beyond(model.a, -model.c) : between(model, false, model.equal));

function signsWrongs(model: Signs): ExpectedWrong<SolutionSet>[] {
  const { kind, a, c } = model;
  const t = threshold(model);
  return distinctWrongSets(
    signsSet(model),
    kind === "opposite"
      ? [
          { error: "ALG.SOMMA_PRODOTTO", value: beyond(a, c) },
          { error: "DISEQ.UNIONE_INTERSEZIONE", value: beyond(t, -c) },
          { error: "ALG.PARAMETRO_COEFFICIENTE", value: beyond(a, -c, true) },
          { error: "CALC.SEGNO_TRASPORTO", value: beyond(-a, -c) },
          // Due errori insieme.
          { ...both("CALC.SEGNO_TRASPORTO", "ALG.SOMMA_PRODOTTO"), value: beyond(-a, c) },
          { ...both("CALC.SEGNO_TRASPORTO", "ALG.PARAMETRO_COEFFICIENTE"), value: beyond(-a, -c, true) },
          { ...both("DISEQ.UNIONE_INTERSEZIONE", "ALG.SOMMA_PRODOTTO"), value: beyond(t, c) },
        ]
      : [
          // Con Δ calcolato con il segno sbagliato la condizione su Δ è sempre vera quando p > 0.
          { error: "CALC.REGOLA_SEGNI", value: beyond(a, c) },
          { error: "ALG.SOMMA_PRODOTTO", value: beyond(a, -c) },
          { error: "ALG.PARAMETRO_COEFFICIENTE", value: between(model, true, model.equal) },
          { error: "DISEQ.ESTREMI", value: between(model, false, !model.equal) },
          // Due errori insieme.
          { ...both("CALC.REGOLA_SEGNI", "ALG.PARAMETRO_COEFFICIENTE"), value: beyond(a, c, true) },
          { ...both("ALG.PARAMETRO_COEFFICIENTE", "DISEQ.ESTREMI"), value: between(model, true, !model.equal) },
        ],
  );
}

function tolWrongCount(model: TolModel): number {
  switch (model.kind) {
    case "single":
      return tolWrongs(valuesOption(singleValues(model)), singleSlips(model)).length;
    case "other":
      return otherWrongs(model).length;
    default:
      return signsWrongs(model).length;
  }
}

/** ± n in mezzo a una somma. */
const plus = (n: number): string => `${n < 0 ? "-" : "+"} ${Math.abs(n)}`;

function singleSteps(model: Single): { text: string }[] {
  const { form, a, half, c } = model;
  const top = toLatex(kMinus(a));
  const product = form === "square" && a === c ? `\\left(${top}\\right)^2` : form === "square" ? `\\left(${top}\\right)${c === 0 ? "k" : `\\left(${toLatex(kMinus(c))}\\right)`}` : `${c === 1 ? "" : c === -1 ? "-" : c}\\left(${top}\\right)`;
  const atA = toLatex(form === "square" && a === c ? monomial(2 * half, 1) : add(monomial(2 * half, 1), num(form === "square" ? a - c : c)));
  const answer = valuesOption(singleValues(model)).text;
  const first = step(
    "**Passo 1.** Il coefficiente di $x^2$ si annulla per $k = " + a + "$: quel valore si guarda a parte. " +
      (form === "together" ? `Si annulla anche il coefficiente della $x$, e resta $${c} = 0$, falsa: nessuna soluzione, quindi $k = ${a}$ **non** va contato.` : `L'equazione diventa di primo grado e ha una sola soluzione: $k = ${a}$ **va contato**.`),
    form === "together" ? undefined : `${atA} = 0`,
  );
  if (form === "square") {
    const [z1, z2] = squareZeros(model, 1) as [number, number];
    return [
      first,
      step(`**Passo 2.** Per $k \\ne ${a}$ l'equazione è di secondo grado, e ha un solo numero per soluzione quando le due soluzioni coincidono: $\\Delta = 0$. Il coefficiente della $x$ è pari, quindi basta $\\frac{\\Delta}{4}$.`, `\\frac{\\Delta}{4} = ${inParens(half)}^2 - ${product} = 0`),
      step(`**Passo 3.** È un'equazione di secondo grado in $k$: le soluzioni hanno somma $${z1 + z2}$ e prodotto $${z1 * z2}$, quindi $k = ${z1}$ e $k = ${z2}$.`, toLatex(add(pow(k, 2), ...(z1 + z2 === 0 ? [] : [monomial(-(z1 + z2), 1, k)]), ...(z1 * z2 === 0 ? [] : [num(z1 * z2)]))) + " = 0"),
      step(`**Passo 4.** In tutto i valori sono ${answer}.`),
    ];
  }
  if (form === "fixed") {
    const t = threshold(model).toInteger();
    return [
      first,
      step(`**Passo 2.** Per $k \\ne ${a}$ serve $\\Delta = 0$: due soluzioni coincidenti sono un numero solo.`, `\\frac{\\Delta}{4} = ${inParens(half)}^2 ${c < 0 ? "+" : "-"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}\\left(${top}\\right) = 0 \\quad\\Longrightarrow\\quad k = ${t}`),
      step(`**Passo 3.** In tutto i valori sono ${answer}.`),
    ];
  }
  return [
    first,
    step(`**Passo 2.** Per $k \\ne ${a}$ serve $\\Delta = 0$. Si raccoglie $${top}$, che qui non è zero.`, `\\frac{\\Delta}{4} = \\left(${top}\\right)^2 - ${product.startsWith("-") ? `(${product})` : product} = \\left(${top}\\right)\\left(${toLatex(kMinus(a + c))}\\right) = 0`),
    step(`**Passo 3.** Resta un solo valore, $k = ${a + c}$.`),
  ];
}

function otherSteps({ r, other, at }: Extract<TolModel, { kind: "other" }>): { text: string }[] {
  const b = -(r + other);
  return at === "linear"
    ? [
        step(`**Passo 1.** Non serve trovare $k$: il termine noto è il prodotto delle soluzioni (il coefficiente di $x^2$ è $1$).`, `x_1 \\cdot x_2 = ${r * other}`),
        step(`**Passo 2.** Una è $${r}$, quindi l'altra si trova dividendo.`, `x_2 = \\frac{${r * other}}{${r}} = ${other}`),
        step(`**Controllo.** La somma delle soluzioni è $${r + other} = -k$, quindi $k = ${b}$; e con $x = ${r}$: $${r * r} ${plus(b * r)} ${plus(r * other)} = 0$.`),
      ]
    : [
        step(`**Passo 1.** Non serve trovare $k$: la somma delle soluzioni è l'opposto del coefficiente della $x$ (il coefficiente di $x^2$ è $1$).`, `x_1 + x_2 = ${-b}`),
        step(`**Passo 2.** Una è $${r}$, quindi l'altra si trova per differenza.`, `x_2 = ${-b} - (${r}) = ${other}`),
        step(`**Controllo.** Il prodotto delle soluzioni è $k = ${r * other}$; e con $x = ${r}$: $${r * r} ${plus(b * r)} ${plus(r * other)} = 0$.`),
      ];
}

function signsSteps(model: Signs): { text: string }[] {
  const { kind, a, half, c } = model;
  const top = toLatex(kMinus(a));
  const t = toLatex(num(threshold(model)));
  const answer = setToInequalityLatex(signsSet(model), { variable: "k" });
  const first = step(`**Passo 1.** Due soluzioni ci sono solo se l'equazione è di secondo grado: $k \\ne ${a}$.`);
  const productLatex = `p = \\frac{${c}}{${top}}`;
  if (kind === "opposite") {
    return [
      first,
      step(`**Passo 2.** Di segno opposto: il prodotto delle soluzioni è negativo. Il numeratore è ${c > 0 ? "positivo" : "negativo"}, quindi $${top}$ deve essere ${c > 0 ? "negativo" : "positivo"}.`, `${productLatex} < 0 \\quad\\Longrightarrow\\quad ${answer}`),
      step(`**Passo 3.** E il discriminante? Non dà altre condizioni: se $${top}$ e $${c}$ hanno segno diverso, $-4ac$ è positivo e $\\Delta$ è positivo di sicuro.`),
    ];
  }
  return [
    first,
    step(model.equal ? "**Passo 2.** Distinte o coincidenti: $\\Delta \\ge 0$, con l'uguale." : "**Passo 2.** Distinte: $\\Delta > 0$.", `\\frac{\\Delta}{4} = ${inParens(half)}^2 ${c < 0 ? "+" : "-"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}\\left(${top}\\right) ${model.equal ? "\\ge" : ">"} 0 \\quad\\Longrightarrow\\quad k ${c > 0 ? (model.equal ? "\\le" : "<") : model.equal ? "\\ge" : ">"} ${t}`),
    step("**Passo 3.** Dello stesso segno: il prodotto delle soluzioni è positivo.", `${productLatex} > 0 \\quad\\Longrightarrow\\quad k ${c > 0 ? ">" : "<"} ${a}`),
    step(`**Passo 4.** Il segno lo dice la somma, $s = \\dfrac{${-2 * half}}{${top}}$: con le condizioni del passo 3 è sempre ${samePositive(model) ? "positiva" : "negativa"}, come serve. Le condizioni valgono **insieme**.`, answer),
  ];
}

/** Con p > 0 il segno delle soluzioni è quello di −b/(k − a), e k − a ha il segno di c. */
const samePositive = ({ half, c }: Signs): boolean => half * c < 0;

function tolDraft(model: TolModel): ExerciseDraft {
  const equation = `$${toLatex(tolEquation(model))} = 0$`;
  if (model.kind === "single") {
    const correct = valuesOption(singleValues(model));
    return {
      prompt: `Per quanti valori di $k$ l'equazione ${equation} ha per soluzione un solo numero reale?`,
      answer: { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, singleSlips(model)) },
      steps: singleSteps(model),
      hints: ["L'equazione è di secondo grado per ogni valore di $k$?", "Guarda a parte il valore di $k$ che annulla il coefficiente di $x^2$. Per gli altri valori serve $\\Delta = 0$."],
    };
  }
  if (model.kind === "other") {
    return {
      prompt: `L'equazione ${equation} ha la soluzione $x = ${model.r}$. L'altra soluzione è:`,
      answer: { kind: "number", correct: num(model.other), wrong: otherWrongs(model), mode: exact },
      steps: otherSteps(model),
      hints: ["Puoi rispondere senza calcolare $k$: che cosa sai della somma e del prodotto delle soluzioni?", model.at === "linear" ? "Il termine noto non contiene $k$: è il prodotto delle due soluzioni." : "Il coefficiente della $x$ non contiene $k$: cambiato di segno è la somma delle due soluzioni."],
    };
  }
  const ask = model.kind === "opposite" ? "due soluzioni reali di segno opposto" : `due soluzioni reali ${model.equal ? "(distinte o coincidenti)" : "distinte"}, tutte e due ${samePositive(model) ? "positive" : "negative"}`;
  return {
    prompt: `Per quali valori di $k$ l'equazione ${equation} ha ${ask}?`,
    answer: { kind: "set", variable: "k", correct: signsSet(model), wrong: signsWrongs(model) },
    steps: signsSteps(model),
    hints: ["Il segno delle soluzioni si legge dalla somma e dal prodotto, senza calcolarle.", "Scrivi il prodotto $\\dfrac{c}{a}$ in funzione di $k$ e decidi quando ha il segno che serve. Poi controlla $\\Delta$ e il valore di $k$ che annulla il coefficiente di $x^2$."],
  };
}

/** Le soluzioni reali dell'equazione del testo per un valore di k (mai «ogni x» in queste forme). */
function solutionsAt(model: TolModel, value: Rational): Surd[] {
  const [x2, x1, x0] = tolCoefficients(model).map(([u, v]) => value.mul(u).add(v)) as [Rational, Rational, Rational];
  if (!x2.isZero()) {
    const p = upoly(x0, x1, x2);
    return discriminant(p).sign() < 0 ? [] : quadraticZeros(p);
  }
  return x1.isZero() ? [] : [Surd.from(x0.neg().div(x1))];
}

/** Si risolve l'equazione per molti valori di k (i terzi tra −40 e 40, e i dintorni degli estremi) e si guarda se le soluzioni sono come chiede il testo. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (model.kind === "other") {
    if (answer.kind !== "number" || answer.correct.kind !== "num") return false;
    // k dal testo, imponendo che r sia una soluzione; poi si risolve.
    const [, [u1, v1], [u0, v0]] = tolCoefficients(model);
    const value = Rational.of(-(model.r * model.r + v1 * model.r + v0), u1 * model.r + u0);
    const others = solutionsAt(model, value).filter((v) => !v.eq(model.r));
    return others.length === 1 && (others[0] as Surd).eq(answer.correct.value);
  }
  const grid = Array.from({ length: 241 }, (_, i) => Rational.of(i - 120, 3));
  const distinct = (values: readonly Surd[]): Surd[] => values.filter((v, i) => values.findIndex((w) => w.eq(v)) === i);
  if (model.kind === "single") {
    const good = grid.filter((value) => distinct(solutionsAt(model, value)).length === 1);
    return answer.kind === "choice" && good.every((value) => value.isInteger()) && answer.correct === valuesOption(good.map((value) => value.toInteger())).text;
  }
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const set = answer.correct;
  const ends = [R(model.a), threshold(model)].flatMap((end) => [end, end.add(Rational.of(1, 97)), end.sub(Rational.of(1, 97))]);
  return [...grid, ...ends].every((value) => {
    const all = solutionsAt(model, value);
    const [first, second] = model.kind === "same" && model.equal && value.cmp(model.a) !== 0 && all.length > 0 ? [all[0], all[all.length - 1]] : distinct(all);
    const signs = first && second ? [first.sign(), second.sign()] : [];
    const wantedSigns = model.kind === "opposite" ? signs.length === 2 && signs[0] !== signs[1] && !signs.includes(0) : signs.length === 2 && signs.every((sign) => sign === (samePositive(model) ? 1 : -1));
    return wantedSigns === inSet(set, value);
  });
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** I coefficienti dell'equazione del testo come funzioni di k: ogni coefficiente è di primo grado in k,
 *  quindi bastano i polinomi che il motore ricava per k = 0 e per k = 1. */
type Coefficients = (value: Rational) => readonly Rational[] | null;

function coefficientsOf(model: Model): Coefficients {
  const at0 = exprToUPoly(expand(substitute(equationOf(model), { k: num(0) })));
  const at1 = exprToUPoly(expand(substitute(equationOf(model), { k: num(1) })));
  if (!at0 || !at1) return () => null;
  return (value) => [0, 1, 2].map((i) => {
    const c0 = at0[i] ?? Rational.ZERO;
    const c1 = at1[i] ?? Rational.ZERO;
    return c0.add(c1.sub(c0).mul(value));
  });
}

/** Le soluzioni reali distinte con k fissato. */
function rootsAt(coefficients: Coefficients, value: Rational): Surd[] | "degenerate" {
  const p = coefficients(value);
  if (!p || (p[2] as Rational).isZero()) return "degenerate";
  const [c, b, a] = p as [Rational, Rational, Rational];
  const delta = b.mul(b).sub(a.mul(c).mul(4));
  if (delta.sign() < 0) return [];
  if (delta.isZero()) return [Surd.from(b.neg().div(a.mul(2)))];
  const center = Surd.from(b.neg().div(a.mul(2)));
  const offset = Surd.sqrt(delta).div(a.mul(2).abs());
  return [center.sub(offset), center.add(offset)];
}

/** Vero se con k = value l'equazione ha le soluzioni che il testo chiede. */
function wanted(model: Model, coefficients: Coefficients, value: Rational): boolean {
  const roots = rootsAt(coefficients, value);
  if (roots === "degenerate") return false;
  switch (model.kind) {
    case "constant":
      return model.ask === "real" ? roots.length > 0 : model.ask === "distinct" ? roots.length === 2 : roots.length === 0;
    case "leading":
      return roots.length === 2;
    case "signs":
      return roots.length === 2 && roots.every((r) => r.sign() === (model.b < 0 ? 1 : -1));
    case "given":
      return false;
  }
}

/** Vero se value sta nell'insieme (estremi razionali, confronto esatto). */
function inSet(set: RealSet, value: Rational): boolean {
  return set.pieces.some((piece) => {
    const lower = piece.lower;
    const upper = piece.upper;
    if (typeof lower !== "string" && lower.kind === "num") {
      const order = value.cmp(lower.value);
      if (order < 0 || (order === 0 && !piece.lowerClosed)) return false;
    }
    if (typeof upper !== "string" && upper.kind === "num") {
      const order = value.cmp(upper.value);
      if (order > 0 || (order === 0 && !piece.upperClosed)) return false;
    }
    return true;
  });
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M05.A08",
  lesson: "V1.M05.L08",
  title: "Equazioni parametriche",
  levels: [1, 2, 3, 4],
  errors: [
    "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "CALC.REGOLA_SEGNI", "ALG.PARAMETRO_COEFFICIENTE",
    "ALG.SOMMA_PRODOTTO", "DISEQ.UNIONE_INTERSEZIONE", "CALC.SEGNO_TRASPORTO", "CALC.MENO_POTENZA", "ALG.COEFFICIENTE_INVERTITO",
    "ALG.FORMULA_RISOLUTIVA", "ALG.SEGNI_FATTORI",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise) => {
    if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)));
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const { answer } = exercise;
    if (model.kind === "given") {
      // Con il k trovato, x = r rende vera l'equazione del testo.
      if (answer.kind !== "number" || answer.correct.kind !== "num") return false;
      const p = exprToUPoly(expand(substitute(equationOf(model), { k: answer.correct })));
      return p !== null && p.reduceRight<Rational>((acc, coefficient) => acc.mul(model.r).add(coefficient), Rational.ZERO).isZero();
    }
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    // Per tanti valori di k (una griglia fitta e gli estremi con i dintorni) si risolve davvero l'equazione
    // e si controlla che k sta nella risposta se e solo se le soluzioni sono come chiede il testo.
    const set = answer.correct;
    const probes: Rational[] = [];
    for (let i = -60; i <= 60; i++) probes.push(Rational.of(i, 3));
    for (const piece of set.pieces) {
      for (const end of [piece.lower, piece.upper]) {
        if (typeof end === "string" || end.kind !== "num") continue;
        probes.push(end.value, end.value.add(Rational.of(1, 97)), end.value.sub(Rational.of(1, 97)));
      }
    }
    if (model.kind === "leading") probes.push(R(model.a));
    const coefficients = coefficientsOf(model);
    return probes.every((value) => wanted(model, coefficients, value) === inSet(set, value));
  },
});
