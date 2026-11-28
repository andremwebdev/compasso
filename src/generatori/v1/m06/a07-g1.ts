// V1.M06.A07.g1 — Disequazioni con un valore assoluto (risposta: insieme).
//
// Costruzione all'indietro: si sceglie prima il numero a (o l'espressione B(x)) e gli estremi della
// soluzione, poi l'espressione dentro le barre; al livello 3 il trinomio (x − h)² − k ha k − a e k + a
// quadrati, così gli zeri di A + a e A − a sono interi. La soluzione viene dal teorema V1.M06.T04 come
// nella lezione V1.M06.L07: |A| < a è il sistema −a < A < a, |A| > a è l'unione di A < −a e A > a; con
// a ≤ 0 si guarda solo il segno del valore assoluto; |A| < B(x) è −B < A < B.
//
// Livello 1: |px + q| ⋛ a con a > 0.
// Livello 2: il valore assoluto da isolare (|A| + c ⋛ d), il coefficiente di x negativo, a ≤ 0.
// Livello 3: un trinomio dentro le barre, la x anche fuori (|A| < B(x)), |A| ≤ 0 e |A| > 0.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.VALORE_ASSOLUTO           lo schema sbagliato (dentro al posto di fuori, o il contrario) o una sola delle due parti;
//   DISEQ.UNIONE_INTERSEZIONE       le due parti unite invece che intersecate (minore), o intersecate invece che unite (maggiore);
//   ALG.VALORE_ASSOLUTO_NEGATIVO    |A| ⋛ a con a < 0 risolta come se a fosse positivo;
//   DISEQ.VERSO_NON_INVERTITO       dividendo per un coefficiente negativo il verso resta;
//   CALC.SEGNO_TRASPORTO            il numero portato dall'altra parte senza cambiare segno (isolando |A|, o nei tre membri);
//   DISEQ.SECONDO_GRADO             il segno di un trinomio scambiato;
//   DISEQ.ESTREMI                   gli estremi inclusi o esclusi al contrario.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, upScale, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { systemToLatex } from "../../../motore/display";
import { abs, add, num, relation, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setIntersection, setToInequalityLatex, setToLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { cleanSurds, step, surdAt } from "../../comuni/equations";
import {
  agreesEverywhere, discriminant, flipRelation, otherStrictness, polySet, quadraticZeros, RELATIONS, REL_LATEX, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M06.A07.g1";
type Rng_ = GeneratorContext["rng"];

interface Model {
  /** L'espressione dentro le barre. */
  readonly inner: UPoly;
  /** Il secondo membro dopo aver isolato |A|: un numero a, oppure B(x) di primo grado. */
  readonly right: UPoly;
  readonly rel: SignRelation;
  /** Il numero sommato a |A| nel testo: |A| + c ⋛ a + c (0 se è già isolato). */
  readonly c: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const less = (rel: SignRelation): boolean => rel === "<" || rel === "<=";

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const p = rng.pick([1, 1, 2, 3]);
    const model = { inner: upoly(rng.intExcept(-7, 7), p), right: upoly(rng.int(1, 8)), rel: rng.pick(RELATIONS), c: 0 };
    if (acceptable(model, 3)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  const shape = rng.pick(["isolate", "isolate", "negative", "nonPositive"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    const q = rng.intExcept(-7, 7);
    let model: Model;
    switch (shape) {
      case "isolate":
        model = { inner: upoly(q, rng.pick([1, 2, 3])), right: upoly(rng.int(1, 7)), rel, c: rng.intExcept(-6, 6) };
        break;
      case "negative":
        // |q − px| con q > 0: il coefficiente di x è negativo.
        model = { inner: upoly(Math.abs(q), rng.pick([-1, -2, -3])), right: upoly(rng.int(1, 7)), rel, c: rng.pick([0, 0, rng.intExcept(-5, 5)]) };
        break;
      case "nonPositive":
        model = { inner: upoly(q, rng.pick([1, 2, 3])), right: upoly(rng.pick([-5, -4, -3, -2, -1])), rel, c: rng.pick([0, rng.intExcept(-5, 5)]) };
        break;
    }
    if (acceptable(model, 3)) return model;
  }
}

/** Le coppie (k, a) con k − a e k + a quadrati: (x − h)² − k ± a ha zeri interi. */
const SQUARE_PAIRS: readonly (readonly [number, number])[] = [[2, 2], [5, 4], [8, 8], [10, 6], [13, 12], [17, 8], [25, 16], [20, 16]];

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["trinomial", "trinomial", "outside", "outside", "zero"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    let model: Model;
    switch (shape) {
      case "trinomial": {
        const [k, a] = rng.pick(SQUARE_PAIRS);
        const h = rng.int(-3, 3);
        const inner = upSub(upMul(upoly(-h, 1), upoly(-h, 1)), upoly(k));
        model = { inner, right: upoly(a), rel, c: 0 };
        break;
      }
      case "outside": {
        // |px + q| < mx + n (oppure ≤): −B < A < B.
        const p = rng.pick([1, 1, 2, -1]);
        const m = rng.pick([1, 2, 3, -1, -2]);
        if (Math.abs(m) === Math.abs(p)) continue;
        const q = rng.intExcept(-6, 6);
        if (p < 0 && q < 0) continue;
        model = { inner: upoly(q, p), right: upoly(rng.int(-6, 6), m), rel: rng.pick(["<", "<="] as const), c: 0 };
        break;
      }
      case "zero": {
        // |A| ≤ 0 (solo dove A = 0) oppure |A| > 0 (dove A ≠ 0); a volte con un trinomio dentro.
        const inner = rng.bool() ? upoly(rng.intExcept(-7, 7), rng.pick([1, 2, 3])) : upMul(upoly(-rng.int(-4, 4), 1), upoly(-rng.int(-4, 4), 1));
        model = { inner, right: upoly(), rel: rng.pick(["<=", ">", "<=", ">", "<", ">="] as const), c: rng.pick([0, 0, rng.intExcept(-5, 5)]) };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

/** Numeri piccoli, soluzione pulita e abbastanza risposte sbagliate diverse. */
function acceptable(model: Model, minimum: number): boolean {
  const correct = answerOf(model);
  return cleanSet(correct) && wrongAnswers(model, correct).length >= minimum;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

/** Il verso per la parte «A ⋗ −B»: quello opposto al verso dato, con lo stesso uguale. */
const mirror = (rel: SignRelation): SignRelation => flipRelation(rel);

/** Le due parti: A ⋗ −B e A ⋖ B (minore), oppure A ⋖ −B e A ⋗ B (maggiore). */
function parts(inner: UPoly, right: UPoly, rel: SignRelation): readonly [RealSet, RealSet] {
  const lower = polySet(upAdd(inner, right), mirror(rel)); // A + B ⋗ 0, cioè A ⋗ −B (o A ⋖ −B)
  const upper = polySet(upSub(inner, right), rel); // A − B ⋖ 0, cioè A ⋖ B (o A ⋗ B)
  return [lower, upper];
}

function combine(rel: SignRelation, [lower, upper]: readonly [RealSet, RealSet]): RealSet {
  return (less(rel) ? setIntersection(lower, upper) : setUnion(lower, upper)) as RealSet;
}

const answerOf = (model: Model): RealSet => combine(model.rel, parts(model.inner, model.right, model.rel));

/** Vero se gli estremi dell'insieme sono numeri piccoli. */
function cleanSet(set: RealSet): boolean {
  const ends = set.pieces.flatMap((piece) => [piece.lower, piece.upper]).filter((end): end is Expr => typeof end !== "string");
  return cleanSurds(ends.map((end) => surdAt(end, "x", Surd.ZERO) ?? Surd.from(1000)), 40, 12);
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { inner, right, rel } = model;
  const [lower, upper] = parts(inner, right, rel);
  const constant = right.length <= 1;
  const a = right[0] ?? Rational.ZERO;

  // Lo schema dell'altro verso: dentro al posto di fuori (o il contrario), con lo stesso uguale.
  const otherScheme = combine(flipRelation(rel), parts(inner, right, flipRelation(rel)));
  // Una parte sola: A ⋖ a (oppure A ⋗ a), senza l'altra.
  const onlyOne = upper;
  // Le due parti combinate al contrario.
  const combined = (less(rel) ? setUnion(lower, upper) : setIntersection(lower, upper)) as RealSet;
  // a < 0 trattato come positivo.
  const negativeIgnored = constant && a.sign() < 0 ? combine(rel, parts(inner, upoly(a.neg()), rel)) : null;
  // Dividendo per il coefficiente negativo di x (A di primo grado) il verso resta: si risolve con −A.
  const falling = inner.length === 2 && (inner[1] as Rational).sign() < 0;
  const notFlipped = falling ? combine(rel, notFlippedParts(model)) : null;
  // Isolando |A| il numero passa senza cambiare segno: a + 2c al posto di a.
  const moved = model.c !== 0 ? combine(rel, parts(inner, upAdd(right, upoly(2 * model.c)), rel)) : null;
  // Nei tre membri, il termine noto di A sommato invece che sottratto (A di primo grado, a > 0).
  const q = inner[0] ?? Rational.ZERO;
  const threeMembers = constant && a.sign() > 0 && inner.length === 2 && !q.isZero() ? combine(rel, parts(upoly(q.neg(), inner[1] as Rational), right, rel)) : null;
  // Il segno di un trinomio scambiato nelle due parti.
  const trinomial = inner.length === 3 && [upAdd(inner, right), upSub(inner, right)].some((p) => p.length === 3 && discriminant(p).sign() > 0);
  const swapped = trinomial
    ? combine(rel, [polySet(upScale(upAdd(inner, right), -1), mirror(rel)), polySet(upScale(upSub(inner, right), -1), rel)])
    : null;
  // Gli estremi al contrario.
  const endpoints = combine(otherStrictness(rel), parts(inner, right, otherStrictness(rel)));

  const candidates: WrongCandidate<SolutionSet>[] = [
    negativeIgnored && { error: "ALG.VALORE_ASSOLUTO_NEGATIVO", value: negativeIgnored },
    { error: "DISEQ.VALORE_ASSOLUTO", value: otherScheme },
    notFlipped && { error: "DISEQ.VERSO_NON_INVERTITO", value: notFlipped },
    moved && { error: "CALC.SEGNO_TRASPORTO", value: moved },
    { error: "DISEQ.UNIONE_INTERSEZIONE", value: combined },
    swapped && { error: "DISEQ.SECONDO_GRADO", value: swapped },
    { error: "DISEQ.VALORE_ASSOLUTO", value: onlyOne },
    threeMembers && { error: "CALC.SEGNO_TRASPORTO", value: threeMembers },
    { error: "DISEQ.ESTREMI", value: endpoints },
  ];
  return distinctWrongSets(correct, candidates.map((candidate) => (candidate && candidate.value.kind === "realset" && cleanSet(candidate.value) ? candidate : null)));
}

/** Le due parti risolte dividendo per il coefficiente negativo senza invertire il verso. */
function notFlippedParts(model: Model): readonly [RealSet, RealSet] {
  const { inner, right, rel } = model;
  // A ⋗ −a con A = px + q, p < 0: x ⋗ (−a − q)/p senza invertire; A ⋖ a: x ⋖ (a − q)/p.
  const p = inner[1] as Rational;
  const q = inner[0] ?? Rational.ZERO;
  const a = right[0] ?? Rational.ZERO;
  const ray = (verse: SignRelation, value: Rational): RealSet => polySet(upoly(value.neg(), 1), verse);
  if (right.length > 1) return parts(inner, right, rel);
  return [ray(mirror(rel), a.neg().sub(q).div(p)), ray(rel, a.sub(q).div(p))];
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const show = (p: UPoly): Expr => (p.length === 0 ? num(0) : upolyToExpr(p));
/** Dentro le barre, q − px si scrive con il numero davanti: |5 − 2x|. */
function innerExpr(p: UPoly): Expr {
  if (p.length === 2 && (p[1] as Rational).sign() < 0 && (p[0] ?? Rational.ZERO).sign() > 0) {
    return sub(num(p[0] as Rational), show(upoly(0, (p[1] as Rational).neg())));
  }
  return show(p);
}
const bars = (model: Model): Expr => abs(innerExpr(model.inner));

function shownLeft(model: Model): Expr {
  if (model.c === 0) return bars(model);
  return model.c > 0 ? add(bars(model), num(model.c)) : sub(bars(model), num(-model.c));
}
const shownRight = (model: Model): Expr => show(upAdd(model.right, upoly(model.c)));

/** Un insieme a parole. */
const words = (set: RealSet): string =>
  set.pieces.length === 0 ? "nessun $x$" : setToLatex(set) === "\\mathbb{R}" ? "ogni $x$" : `$${setToInequalityLatex(set)}$`;

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const { inner, right, rel } = model;
  const result: SolutionStep[] = [];
  const A = toLatex(innerExpr(inner));
  const B = toLatex(show(right));
  const barsLatex = toLatex(bars(model));
  const constant = right.length <= 1;
  const a = right[0] ?? Rational.ZERO;

  if (model.c !== 0) result.push(step(`**Passo 1.** Isola il valore assoluto: porta $${toLatex(num(model.c))}$ dall'altra parte, cambiando segno.`, `${barsLatex} ${REL_LATEX[rel]} ${B}`));

  const first = model.c !== 0 ? "**Passo 2.**" : "**Passo 1.**";
  const next = model.c !== 0 ? ["**Passo 3.**", "**Passo 4.**"] : ["**Passo 2.**", "**Passo 3.**"];
  if (constant && (a.sign() < 0 || (a.isZero() && (rel === "<" || rel === ">=")))) {
    // Un valore assoluto non è mai negativo.
    const always = !less(rel);
    result.push(step(`${first} Il numero a destra non è positivo, e un valore assoluto è sempre maggiore o uguale a zero: $${barsLatex} ${REL_LATEX[rel]} ${B}$ è ${always ? "vera per ogni $x$" : "falsa per ogni $x$"}.`, `S = ${setToLatex(correct)}`));
    return result;
  }
  if (constant && a.isZero()) {
    const text = rel === "<="
      ? `${first} Un valore assoluto non è mai negativo: $${barsLatex} \\le 0$ vale solo dove vale $0$, cioè dove $${A} = 0$.`
      : `${first} Un valore assoluto non è mai negativo: $${barsLatex} > 0$ vale dove non vale $0$, cioè dove $${A} \\ne 0$.`;
    result.push(step(text, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
    return result;
  }
  const [lower, upper] = parts(inner, right, rel);
  // Con un trinomio dentro, le due disequazioni si scrivono in forma normale prima di risolverle.
  const normalOf = (p: UPoly, verse: SignRelation): string => (inner.length === 3 ? `, cioè $${toLatex(relation(show(p), verse, 0))}$,` : "");
  const firstNormal = normalOf(upAdd(inner, right), mirror(rel));
  const secondNormal = normalOf(upSub(inner, right), rel);
  const minus = constant ? toLatex(num(a.neg())) : `-\\left(${B}\\right)`;
  const lowRel = REL_LATEX[mirror(rel)];
  if (less(rel)) {
    const kind = constant ? `del tipo $|A| ${REL_LATEX[rel]} a$ con $a = ${B} > 0$` : `del tipo $|A| ${REL_LATEX[rel]} B(x)$`;
    result.push(step(`${first} È ${kind}: equivale alla doppia disuguaglianza $${minus} ${REL_LATEX[rel]} ${A} ${REL_LATEX[rel]} ${B}$, cioè al sistema`, systemToLatex([`${A} ${lowRel} ${minus}`, `${A} ${REL_LATEX[rel]} ${B}`])));
    result.push(step(`${next[0]} La prima${firstNormal} dà ${words(lower)}; la seconda${secondNormal} dà ${words(upper)}. Le soluzioni si **intersecano**.`));
  } else {
    result.push(step(`${first} È del tipo $|A| ${REL_LATEX[rel]} a$ con $a = ${B} > 0$: equivale a $${A} ${lowRel} ${minus} \\lor ${A} ${REL_LATEX[rel]} ${B}$, due disequazioni le cui soluzioni si **uniscono**.`));
    result.push(step(`${next[0]} La prima${firstNormal} dà ${words(lower)}; la seconda${secondNormal} dà ${words(upper)}.`));
  }
  result.push(step(`${next[1]} ${less(rel) ? "Intersecando" : "Unendo"}:`, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  return {
    prompt: `Risolvi la disequazione $${toLatex(shownLeft(model))} ${REL_LATEX[model.rel]} ${toLatex(shownRight(model))}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: steps(model, correct),
    hints: [
      "C'è un valore assoluto: un valore assoluto non è mai negativo, e $|A| < a$ e $|A| > a$ si risolvono in due modi diversi. Quale dei due casi è questo?",
      `${model.c !== 0 ? "Isola prima il valore assoluto. " : ""}Con $a > 0$: $|A| < a$ è il sistema $-a < A < a$ (intersezione); $|A| > a$ è $A < -a \\lor A > a$ (unione). Se il numero a destra non è positivo, basta il segno del valore assoluto.`,
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A07",
  lesson: "V1.M06.L07",
  title: "Disequazioni con valore assoluto",
  levels: [1, 2, 3],
  errors: [
    "DISEQ.VALORE_ASSOLUTO", "DISEQ.UNIONE_INTERSEZIONE", "ALG.VALORE_ASSOLUTO_NEGATIVO", "DISEQ.VERSO_NON_INVERTITO", "CALC.SEGNO_TRASPORTO",
    "DISEQ.SECONDO_GRADO", "DISEQ.ESTREMI",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: la disequazione con il valore assoluto si prova in tanti punti, con conti esatti.
    const zerosOf = (p: UPoly): Surd[] => (p.length === 2 ? [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))] : p.length === 3 ? quadraticZeros(p) : []);
    const extra = [...zerosOf(model.inner), ...zerosOf(upAdd(model.inner, model.right)), ...zerosOf(upSub(model.inner, model.right))];
    return agreesEverywhere(shownLeft(model), shownRight(model), model.rel, answer.correct, extra);
  },
});
