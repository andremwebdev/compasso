// V1.M06.A06.g1 — Disequazioni irrazionali con una radice quadrata: i due schemi (risposta: insieme).
//
// Costruzione all'indietro: si sceglie prima il secondo membro B(x) (un numero o x + m) e gli zeri
// r₁, r₂ di B² − A, poi il radicando A = B² − (x − r₁)(x − r₂) (al livello 3 anche di secondo grado,
// A = x² + …, così B² − A è di primo grado con lo zero scelto). La soluzione si ricava dagli schemi del
// teorema V1.M06.T03, come nella lezione V1.M06.L06: isola la radice, riconosci lo schema, risolvi i
// sistemi, unisci se sono due.
//
// Livello 1: √A ⋛ k con A di primo grado (k anche negativo o nullo), a volte con la radice da isolare.
// Livello 2: √A ⋛ x + m con A di primo grado: radice minore (un sistema) o maggiore (due sistemi).
// Livello 3: radicando di secondo grado, radice da isolare, e ancora i casi con un numero.
//
// Errori tipici, rifatti sui numeri:
//   COND.RADICE_PARI            la condizione A ≥ 0 dimenticata;
//   COND.SOLUZIONI_ESTRANEE     nello schema «minore» la condizione B > 0 dimenticata (il quadrato aggiunge soluzioni);
//   DISEQ.UNIONE_INTERSEZIONE   nello schema «maggiore» i due sistemi intersecati invece che uniti;
//   ALG.QUADRATO_BINOMIO        (x + m)² scritto x² + m²;
//   DISEQ.SECONDO_GRADO         il segno del trinomio di A ⋛ B² scambiato tra dentro e fuori;
//   DISEQ.ESTREMI               gli estremi sbagliati: l'uguale del verso, oppure A > 0 al posto di A ≥ 0;
//   CALC.SEGNO_TRASPORTO        isolando la radice, il numero passa dall'altra parte senza cambiare segno.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { systemToLatex } from "../../../motore/display";
import { add, num, pow, relation, sqrt, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setIntersection, setToInequalityLatex, setToLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { cleanSurds, step, surdAt } from "../../comuni/equations";
import {
  agreesEverywhere, discriminant, flipRelation, isStrict, otherStrictness, polySet, quadraticZeros, RELATIONS, REL_LATEX, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M06.A06.g1";
type Rng_ = GeneratorContext["rng"];

interface Model {
  /** Il radicando. */
  readonly a: UPoly;
  /** Il secondo membro dopo aver isolato la radice. */
  readonly b: UPoly;
  readonly rel: SignRelation;
  /** Il numero sommato alla radice nel testo: √A + c ⋛ B + c (0 se la radice è già isolata). */
  readonly c: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const linear = (root: number): UPoly => upoly(-root, 1);
const square = (p: UPoly): UPoly => upMul(p, p);
const less = (rel: SignRelation): boolean => rel === "<" || rel === "<=";

function buildLevel1(rng: Rng_): Model {
  const shape = rng.pick(["less", "less", "greaterNegative", "isolate"] as const);
  for (;;) {
    // A = p·x + q con lo zero estremo scelto: A ≥ 0 per x ≥ z (p > 0) o x ≤ z (p < 0).
    const p = rng.pick([1, 1, 2, 3, -1, -2]);
    const z = rng.int(-5, 5);
    const a = upoly(-p * z, p);
    let model: Model;
    switch (shape) {
      case "less":
        model = { a, b: upoly(rng.pick([-3, -2, -1, 0, 1, 2, 3, 4, 5])), rel: rng.pick(["<", "<="] as const), c: 0 };
        break;
      case "greaterNegative":
        model = { a, b: upoly(rng.pick([-4, -3, -2, -1, 0])), rel: rng.pick([">", ">="] as const), c: 0 };
        break;
      case "isolate":
        model = { a, b: upoly(rng.pick([-2, 1, 2, 3, 4])), rel: rng.pick(RELATIONS), c: rng.intExcept(-5, 5) };
        break;
    }
    if (acceptable(model, 2)) return model;
  }
}

/** A = B² − s·(x − r₁)(x − r₂) con B = x + m: così A ⋛ B² ha gli zeri r₁, r₂. A deve essere di primo grado. */
function linearRadicand(rng: Rng_, m: number): UPoly | null {
  const [r1, r2] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
  const a = upSub(square(upoly(m, 1)), upMul(linear(r1), linear(r2)));
  return a.length === 2 ? a : null;
}

function buildLevel2(rng: Rng_): Model {
  const rel = rng.pick(RELATIONS);
  for (;;) {
    const m = rng.int(-4, 4);
    const a = linearRadicand(rng, m);
    if (!a) continue;
    const model = { a, b: upoly(m, 1), rel, c: 0 };
    if (acceptable(model, 3)) return model;
  }
}

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["quadratic", "quadratic", "isolate", "number"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    const m = rng.int(-4, 4);
    let model: Model;
    switch (shape) {
      case "quadratic": {
        // A = (x − p)(x − q), B = x + m: A − B² è di primo grado; il suo zero deve essere un numero semplice.
        const [p, q] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
        const a = upMul(linear(p), linear(q));
        const difference = upSub(a, square(upoly(m, 1)));
        if (difference.length !== 2) continue;
        const zero = (difference[0] as Rational).neg().div(difference[1] as Rational);
        if (zero.d > 3n || zero.abs().cmp(12) > 0) continue;
        model = { a, b: upoly(m, 1), rel, c: 0 };
        break;
      }
      case "isolate": {
        // √A + c ⋛ x + m + c con A di primo grado.
        const a = linearRadicand(rng, m);
        if (!a) continue;
        model = { a, b: upoly(m, 1), rel, c: rng.intExcept(-5, 5) };
        break;
      }
      case "number": {
        // √((x − p)(x − q)) ⋛ k. Con k > 0 anche (x − p)(x − q) − k² deve avere zeri interi:
        // il discriminante (p − q)² + 4k² è un quadrato (terne pitagoriche: 3, 4, 5; 8, 6, 10; 6, 8, 10).
        const k = rng.pick([-2, -1, 0, 2, 2, 3, 4]);
        const q = rng.int(-5, 3);
        const gap = k === 2 ? 3 : k === 3 ? 8 : k === 4 ? 6 : rng.int(1, 6);
        const p = q + gap;
        if (p > 8) continue;
        model = { a: upMul(linear(p), linear(q)), b: upoly(k), rel, c: 0 };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

/** Numeri piccoli nel testo e abbastanza risposte sbagliate diverse. */
function acceptable(model: Model, minimum: number): boolean {
  if ([...model.a, ...model.b].some((value) => value.abs().cmp(40) > 0)) return false;
  const correct = answerOf(model);
  return cleanSet(correct) && wrongAnswers(model, correct).length >= minimum;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

const inter = (...sets: readonly RealSet[]): RealSet => sets.reduce<SolutionSet>((acc, set) => setIntersection(acc, set), sets[0] as RealSet) as RealSet;
const unite = (first: RealSet, second: RealSet): RealSet => setUnion(first, second) as RealSet;

/** Le parti dei sistemi del teorema, risolte una per una (per i passaggi e per gli errori). */
interface Pieces {
  readonly exists: RealSet; // A ≥ 0
  readonly sign: RealSet; // B > 0 (minore) oppure B ≥ 0 (maggiore)
  readonly negative: RealSet; // B < 0 (solo maggiore)
  readonly squared: RealSet; // A ⋛ B²
}

function piecesOf(model: Model, options: { readonly rel?: SignRelation; readonly bSquared?: UPoly; readonly strictRadicand?: boolean } = {}): Pieces {
  const rel = options.rel ?? model.rel;
  const bSquared = options.bSquared ?? square(model.b);
  return {
    exists: polySet(model.a, options.strictRadicand ? ">" : ">="),
    sign: polySet(model.b, less(rel) ? (isStrict(rel) ? ">" : ">=") : ">="),
    negative: polySet(model.b, "<"),
    squared: polySet(upSub(model.a, bSquared), rel),
  };
}

/** La soluzione dagli schemi del teorema. */
function fromPieces(rel: SignRelation, pieces: Pieces): RealSet {
  return less(rel) ? inter(pieces.exists, pieces.sign, pieces.squared) : unite(inter(pieces.negative, pieces.exists), inter(pieces.sign, pieces.squared));
}

const answerOf = (model: Model): RealSet => fromPieces(model.rel, piecesOf(model));

/** Il numero di √A ⋛ B² è pulito (zeri razionali o irrazionali semplici). */
function cleanZeros(p: UPoly): boolean {
  if (p.length < 3) return true;
  return discriminant(p).sign() < 0 || cleanSurds(quadraticZeros(p), 40, 12);
}

/** Vero se gli estremi dell'insieme sono numeri piccoli (entro i limiti del generatore). */
function cleanSet(set: RealSet): boolean {
  const ends = set.pieces.flatMap((piece) => [piece.lower, piece.upper]).filter((end): end is Expr => typeof end !== "string");
  return cleanSurds(ends.map((end) => surdAt(end, "x", Surd.ZERO) ?? Surd.from(1000)), 40, 12);
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { rel } = model;
  const pieces = piecesOf(model);
  const lessScheme = less(rel);

  // Senza la condizione di esistenza A ≥ 0.
  const noExistence = lessScheme ? inter(pieces.sign, pieces.squared) : unite(pieces.negative, inter(pieces.sign, pieces.squared));
  // Schema «minore» senza B > 0.
  const noSign = lessScheme ? inter(pieces.exists, pieces.squared) : null;
  // Schema «maggiore»: i due sistemi intersecati.
  const intersected = lessScheme ? null : setIntersection(inter(pieces.negative, pieces.exists), inter(pieces.sign, pieces.squared)) as RealSet;
  // (x + m)² scritto x² + m².
  const m = model.b[0] ?? Rational.ZERO;
  const sloppySquare = model.b.length === 2 && !m.isZero() ? upoly(m.mul(m), 0, 1) : null;
  const binomial = sloppySquare && cleanZeros(upSub(model.a, sloppySquare)) ? fromPieces(rel, piecesOf(model, { bSquared: sloppySquare })) : null;
  // Il segno del trinomio A − B² scambiato.
  const difference = upSub(model.a, square(model.b));
  const swapped = difference.length === 3 && discriminant(difference).sign() > 0
    ? fromPieces(rel, { ...pieces, squared: polySet(difference.map((value) => value.neg()), rel) })
    : null;
  // L'uguale del verso al contrario, oppure A > 0 al posto di A ≥ 0.
  const otherRel = otherStrictness(rel);
  const endpoints = fromPieces(otherRel, piecesOf(model, { rel: otherRel }));
  const strictRadicand = fromPieces(rel, piecesOf(model, { strictRadicand: true }));
  // Isolando la radice, il numero passa dall'altra parte senza cambiare segno: B + 2c al posto di B.
  const moved = model.c !== 0 ? upAdd(model.b, upoly(2 * model.c)) : null;
  const transport = moved && cleanZeros(upSub(model.a, square(moved))) ? fromPieces(rel, piecesOf({ ...model, b: moved })) : null;

  const candidates: WrongCandidate<SolutionSet>[] = [
    noSign && { error: "COND.SOLUZIONI_ESTRANEE", value: noSign },
    { error: "COND.RADICE_PARI", value: noExistence },
    transport && { error: "CALC.SEGNO_TRASPORTO", value: transport },
    binomial && { error: "ALG.QUADRATO_BINOMIO", value: binomial },
    swapped && { error: "DISEQ.SECONDO_GRADO", value: swapped },
    { error: "DISEQ.ESTREMI", value: endpoints },
    { error: "DISEQ.ESTREMI", value: strictRadicand },
    intersected && model.b.length === 2 ? { error: "DISEQ.UNIONE_INTERSEZIONE" as const, value: intersected } : null,
  ];
  return distinctWrongSets(correct, candidates.map((candidate) => (candidate && candidate.value.kind === "realset" && cleanSet(candidate.value) ? candidate : null)));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const show = (p: UPoly): Expr => (p.length === 0 ? num(0) : upolyToExpr(p));
const root = (model: Model): Expr => sqrt(show(model.a));

/** Il primo membro del testo: √A, oppure √A + c. */
function shownLeft(model: Model): Expr {
  if (model.c === 0) return root(model);
  return model.c > 0 ? add(root(model), num(model.c)) : sub(root(model), num(-model.c));
}
const shownRight = (model: Model): Expr => show(upAdd(model.b, upoly(model.c)));

/** B², scritto come quadrato se B ha la x. */
const bSquaredLatex = (model: Model): string => (model.b.length === 2 ? toLatex(pow(show(model.b), 2)) : toLatex(num((model.b[0] ?? Rational.ZERO).mul(model.b[0] ?? Rational.ZERO))));

/** Un insieme a parole: «per ogni x», «nessun x», oppure la disuguaglianza. */
const words = (set: RealSet): string =>
  set.pieces.length === 0 ? "nessun $x$" : setToLatex(set) === "\\mathbb{R}" ? "ogni $x$" : `$${setToInequalityLatex(set)}$`;
const cond = (latex: string, set: RealSet): string => `$${latex}$ dà ${words(set)}`;

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const { rel } = model;
  const result: SolutionStep[] = [];
  const pieces = piecesOf(model);
  const a = toLatex(show(model.a));
  const b = toLatex(show(model.b));
  const rootLatex = toLatex(root(model));

  result.push(model.c === 0
    ? step("**Passo 1.** La radice è già isolata.")
    : step(`**Passo 1.** Isola la radice: porta $${toLatex(num(model.c))}$ dall'altra parte, cambiando segno.`, `${rootLatex} ${REL_LATEX[rel]} ${b}`));

  const difference = upSub(model.a, square(model.b));
  // A ⋛ B² in forma normale, con il coefficiente direttore positivo (invertendo il verso se serve).
  const lead = difference[difference.length - 1] ?? Rational.ONE;
  const normalLatex = lead.sign() < 0 ? toLatex(relation(show(difference.map((value) => value.neg())), flipRelation(rel), 0)) : toLatex(relation(show(difference), rel, 0));
  const squaredText = `$${a} ${REL_LATEX[rel]} ${bSquaredLatex(model)}$, cioè $${normalLatex}$, dà ${words(pieces.squared)}`;
  if (less(rel)) {
    const signRel = isStrict(rel) ? ">" : "\\ge";
    result.push(step(`**Passo 2.** Radice ${isStrict(rel) ? "minore di" : "minore o uguale a"} $B(x) = ${b}$: un sistema.`, systemToLatex([`${a} \\ge 0`, `${b} ${signRel} 0`, `${a} ${REL_LATEX[rel]} ${bSquaredLatex(model)}`])));
    result.push(step(`**Passo 3.** Risolvi ogni disequazione: ${cond(`${a} \\ge 0`, pieces.exists)}; ${cond(`${b} ${signRel} 0`, pieces.sign)}; ${squaredText}. Intersecando:`, setToInequalityLatex(correct)));
    result.push(step("**Passo 4.** C'è un solo sistema: la sua soluzione è quella della disequazione.", `S = ${setToLatex(correct)}`));
    return result;
  }
  const first = inter(pieces.negative, pieces.exists);
  const second = inter(pieces.sign, pieces.squared);
  result.push(step(`**Passo 2.** Radice ${isStrict(rel) ? "maggiore di" : "maggiore o uguale a"} $B(x) = ${b}$: due sistemi, il primo con $B < 0$ e il secondo con $B \\ge 0$.`,
    `${systemToLatex([`${b} < 0`, `${a} \\ge 0`])} \\qquad ${systemToLatex([`${b} \\ge 0`, `${a} ${REL_LATEX[rel]} ${bSquaredLatex(model)}`])}`));
  result.push(step(`**Passo 3.** Primo sistema: ${cond(`${b} < 0`, pieces.negative)}, ${cond(`${a} \\ge 0`, pieces.exists)}; insieme, ${words(first)}. Secondo sistema: ${cond(`${b} \\ge 0`, pieces.sign)}; ${squaredText}; insieme, ${words(second)}.`));
  result.push(step("**Passo 4.** I due sistemi sono due casi alternativi: le loro soluzioni si **uniscono**.", `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  return {
    prompt: `Risolvi la disequazione $${toLatex(shownLeft(model))} ${REL_LATEX[model.rel]} ${toLatex(shownRight(model))}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: steps(model, correct),
    hints: [
      "È una disequazione irrazionale: una radice quadrata esiste solo se il radicando è maggiore o uguale a zero, e il quadrato conserva l'ordine solo tra numeri non negativi. Quale dei due schemi serve?",
      model.c !== 0
        ? "Isola prima la radice. Poi: radice minore di $B$ → un sistema ($A \\ge 0$, $B > 0$, $A < B^2$); radice maggiore di $B$ → l'unione di $\\{B < 0,\\ A \\ge 0\\}$ e $\\{B \\ge 0,\\ A > B^2\\}$."
        : "Radice minore di $B$ → un sistema ($A \\ge 0$, $B > 0$, $A < B^2$); radice maggiore di $B$ → l'unione di $\\{B < 0,\\ A \\ge 0\\}$ e $\\{B \\ge 0,\\ A > B^2\\}$. Se $B$ è un numero, il suo segno lo sai già.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A06",
  lesson: "V1.M06.L06",
  title: "Disequazioni irrazionali",
  levels: [1, 2, 3],
  errors: [
    "COND.RADICE_PARI", "COND.SOLUZIONI_ESTRANEE", "DISEQ.UNIONE_INTERSEZIONE", "ALG.QUADRATO_BINOMIO", "DISEQ.SECONDO_GRADO", "DISEQ.ESTREMI",
    "CALC.SEGNO_TRASPORTO",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: la disequazione con la radice si prova in tanti punti, con conti esatti (radici quadrate comprese).
    const zerosOf = (p: UPoly): Surd[] => (p.length === 2 ? [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))] : p.length === 3 ? quadraticZeros(p) : []);
    const extra = [...zerosOf(model.a), ...zerosOf(model.b), ...zerosOf(upSub(model.a, square(model.b)))];
    return agreesEverywhere(shownLeft(model), shownRight(model), model.rel, answer.correct, extra);
  },
});
