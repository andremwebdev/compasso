// V1.M06.A02.g1 — Disequazioni di secondo grado: il segno del trinomio nei tre casi del discriminante
// (risposta: insieme).
//
// Costruzione all'indietro: si scelgono prima gli zeri (o lo zero doppio, o un trinomio senza zeri) e
// il coefficiente a, cioè il trinomio della forma normale P(x) = a(x − x₁)(x − x₂); poi, a volte, un
// secondo membro d·x + e, che si somma ai due membri per scrivere il testo. I passaggi sono i quattro
// della lezione V1.M06.L02: forma normale (con a > 0, invertendo il verso), discriminante e zeri,
// segno, soluzione.
//
// Livello 1: x² + bx + c ⋛ 0 con due zeri interi (anche pura x² − k² o spuria x² − px), già in forma normale.
// Livello 2: coefficiente a negativo o diverso da 1 (zeri anche frazionari), oppure un secondo membro
//            da portare a sinistra.
// Livello 3: Δ = 0 (un quadrato), Δ < 0 (nessuno zero), zeri irrazionali; con a negativo o un secondo membro.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.SECONDO_GRADO        segno «dentro» e «fuori» scambiati (con Δ < 0: ℝ e ∅ scambiati);
//   DISEQ.VERSO_NON_INVERTITO  cambiando segno a tutti i termini (a < 0) il verso resta;
//   DISEQ.ESTREMI              gli zeri inclusi con < o >, esclusi con ≤ o ≥;
//   DISEQ.ZERO_DOPPIO          (x − r)² studiato come x − r;
//   ALG.FORMULA_RISOLUTIVA     zeri con il segno cambiato (b al posto di −b);
//   CALC.REGOLA_SEGNI          −4ac preso con il segno sbagliato nel discriminante;
//   ALG.RADICE_DEL_QUADRATO    x² < k² letto come x < k;
//   CALC.SEGNO_TRASPORTO       il secondo membro portato a sinistra senza cambiare segno.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { simplify } from "../../../motore/algebra/simplify";
import { upAdd, upMul, upoly, upScale, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setToInequalityLatex, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { cleanSurds, step, surdLatex } from "../../comuni/equations";
import {
  agreesEverywhere, discriminant, flipRelation, isRationalSquare, isStrict, otherStrictness, polySet, quadraticZeros, RELATIONS, REL_LATEX,
  rayOf, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M06.A02.g1";
type Rng_ = GeneratorContext["rng"];

interface Model {
  /** I due membri del testo: un trinomio a sinistra, un polinomio di grado al più 1 a destra. */
  readonly left: UPoly;
  readonly right: UPoly;
  readonly rel: SignRelation;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const linear = (root: Rational | number): UPoly => upoly(Rational.from(root).neg(), 1);
/** a(x − p)(x − q), sviluppato. */
const fromRoots = (a: number, p: Rational | number, q: Rational | number): UPoly => upScale(upMul(linear(p), linear(q)), a);
const normal = (model: Model): UPoly => upSub(model.left, model.right);

/** Il testo con un secondo membro d·x + e (non nullo): il primo membro è P + d·x + e. */
function withRight(p: UPoly, rng: Rng_, rel: SignRelation): Model {
  const right = upoly(rng.int(-6, 6), rng.intExcept(-4, 4));
  return { left: upAdd(p, right), right, rel };
}

function buildLevel1(rng: Rng_): Model {
  const shape = rng.pick(["two", "two", "two", "pure", "spuria"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    let p: UPoly;
    switch (shape) {
      case "two": {
        const [x1, x2] = rng.sample([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2) as [number, number];
        p = fromRoots(1, x1, x2);
        break;
      }
      case "pure": {
        const k = rng.int(1, 7);
        p = fromRoots(1, -k, k);
        break;
      }
      case "spuria": {
        p = fromRoots(1, 0, rng.intExcept(-7, 7));
        break;
      }
    }
    const model = { left: p, right: upoly(), rel };
    if (acceptable(model)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  const shape = rng.pick(["negative", "scaled", "sides", "sides"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    let model: Model;
    switch (shape) {
      case "negative": {
        // −(x − p)(x − q), oppure con a = −2: il verso si inverte passando ad a > 0.
        const [x1, x2] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 2) as [number, number];
        model = { left: fromRoots(rng.pick([-1, -1, -2]), x1, x2), right: upoly(), rel };
        break;
      }
      case "scaled": {
        // a = 2, 3 o 4 con uno zero frazionario: (2x − 1)(x − 3).
        const a = rng.pick([2, 2, 3, 4]);
        const x1 = Rational.of(rng.intExcept(-7, 7, [0]), a);
        const x2 = rng.intExcept(-5, 5);
        if (x1.isInteger() || x1.eq(x2)) continue;
        model = { left: fromRoots(a * rng.pick([1, 1, -1]), x1, x2), right: upoly(), rel };
        break;
      }
      case "sides": {
        const [x1, x2] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 2) as [number, number];
        model = withRight(fromRoots(rng.pick([1, 1, -1, 2]), x1, x2), rng, rel);
        break;
      }
    }
    if (acceptable(model)) return model;
  }
}

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["square", "square", "none", "none", "irrational", "irrational"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    const a = rng.pick([1, 1, -1, 2, -2]);
    let p: UPoly;
    switch (shape) {
      case "square": {
        // a(x − r)²: Δ = 0.
        const r = rng.intExcept(-5, 5);
        p = fromRoots(a, r, r);
        break;
      }
      case "none": {
        // a((x − h)² + m) con m > 0: Δ < 0, il trinomio non si annulla mai.
        const h = rng.int(-4, 4);
        const m = rng.int(1, 6);
        p = upScale(upAdd(fromRoots(1, h, h), upoly(m)), a);
        break;
      }
      case "irrational": {
        // a((x − h)² − m) con m non quadrato: zeri h ± √m.
        const h = rng.int(-4, 4);
        const m = rng.pick([2, 3, 5, 6, 7, 8, 10, 12]);
        p = upScale(upSub(fromRoots(1, h, h), upoly(m)), Math.sign(a));
        break;
      }
    }
    // Il testo: in forma normale, oppure con un secondo membro (metà delle volte).
    const model = rng.bool() ? { left: p, right: upoly(), rel } : withRight(p, rng, rel);
    if (acceptable(model)) return model;
  }
}

/** Numeri piccoli nel testo e almeno tre risposte sbagliate diverse. */
function acceptable(model: Model): boolean {
  if ([...model.left, ...model.right].some((c) => c.abs().cmp(40) > 0 || !c.isInteger())) return false;
  if ((model.left[2] ?? Rational.ZERO).isZero()) return false;
  return wrongAnswers(model, answerOf(model)).length >= 3;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

const answerOf = (model: Model): RealSet => polySet(normal(model), model.rel);

/** La forma normale con a > 0: il trinomio e il verso (invertito se si è cambiato segno). */
function positiveForm(model: Model): { readonly q: UPoly; readonly rel: SignRelation; readonly flipped: boolean } {
  const p = normal(model);
  const negative = (p[2] as Rational).sign() < 0;
  return negative ? { q: upScale(p, -1), rel: flipRelation(model.rel), flipped: true } : { q: p, rel: model.rel, flipped: false };
}

const zerosAreRational = (p: UPoly): boolean => discriminant(p).sign() < 0 || isRationalSquare(discriminant(p));

/** La soluzione di p ⋛ 0, se i suoi zeri sono puliti (razionali, oppure irrazionali quando lo sono anche quelli giusti). */
function cleanSet(p: UPoly, rel: SignRelation, irrationalOk: boolean): RealSet | null {
  if (p.length < 3) return null;
  if (!irrationalOk && !zerosAreRational(p)) return null;
  const zeros = quadraticZeros(p);
  return cleanSurds(zeros, 40, 12) ? polySet(p, rel) : null;
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { q, rel, flipped } = positiveForm(model);
  const delta = discriminant(q);
  const zeros = quadraticZeros(q);
  const irrational = !zerosAreRational(q);
  const [c, b, a] = [q[0] ?? Rational.ZERO, q[1] ?? Rational.ZERO, q[2] as Rational];

  // Cambiando segno a tutti i termini il verso resta.
  const notFlipped = flipped ? polySet(q, model.rel) : null;
  // Dentro e fuori scambiati (con Δ < 0: «sempre» e «mai» scambiati). Non con Δ = 0.
  const swapped = delta.isZero() ? null : polySet(upScale(q, -1), rel);
  // Zeri inclusi o esclusi al contrario.
  const endpoints = delta.sign() < 0 ? null : polySet(q, otherStrictness(rel));
  // Zero doppio studiato come uno zero semplice: (x − r)² come x − r.
  const simpleZero = delta.isZero() ? rayOf(rel, zeros[0] as Surd) : null;
  // Zeri con il segno cambiato: sono gli zeri di q(−x).
  const formula = delta.sign() > 0 && !b.isZero() ? cleanSet(upoly(c, b.neg(), a), rel, irrational) : null;
  // −4ac con il segno sbagliato: il discriminante di ax² + bx − c.
  const signs = !c.isZero() ? cleanSet(upoly(c.neg(), b, a), rel, irrational) : null;
  // x² ⋛ k² letto come x ⋛ k (solo per a x² − c, con c/a quadrato).
  const pureRoot = b.isZero() && c.sign() < 0 && isRationalSquare(c.neg().div(a)) ? rayOf(rel, Surd.sqrt(c.neg().div(a))) : null;
  // Il secondo membro portato a sinistra senza cambiare segno.
  const transport = model.right.length > 0 ? cleanSet(upAdd(model.left, model.right), model.rel, irrational) : null;

  return distinctWrongSets(correct, [
    notFlipped && { error: "DISEQ.VERSO_NON_INVERTITO", value: notFlipped },
    swapped && { error: "DISEQ.SECONDO_GRADO", value: swapped },
    simpleZero && { error: "DISEQ.ZERO_DOPPIO", value: simpleZero },
    endpoints && { error: "DISEQ.ESTREMI", value: endpoints },
    pureRoot && { error: "ALG.RADICE_DEL_QUADRATO", value: pureRoot },
    transport && { error: "CALC.SEGNO_TRASPORTO", value: transport },
    formula && { error: "ALG.FORMULA_RISOLUTIVA", value: formula },
    signs && { error: "CALC.REGOLA_SEGNI", value: signs },
  ]);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const show = (p: UPoly): Expr => upolyToExpr(p);
const R = (value: Rational): string => toLatex(num(value));
/** Un numero tra parentesi se è negativo (dentro un prodotto o un quadrato). */
const P = (value: Rational): string => (value.sign() < 0 ? `\\left(${R(value)}\\right)` : R(value));

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const result: SolutionStep[] = [];
  const p = normal(model);
  const { q, rel, flipped } = positiveForm(model);
  const [c, b, a] = [q[0] ?? Rational.ZERO, q[1] ?? Rational.ZERO, q[2] as Rational];
  const relLatex = REL_LATEX[rel];

  // Passo 1: forma normale con a > 0.
  const chain: string[] = [];
  if (model.right.length > 0) chain.push(`${toLatex(show(p))} ${REL_LATEX[model.rel]} 0`);
  if (flipped) chain.push(`${toLatex(show(q))} ${relLatex} 0`);
  const coefficients = `$a = ${R(a)}$, $b = ${R(b)}$, $c = ${R(c)}$`;
  const parts = [
    model.right.length > 0 ? "porta tutto al primo membro, cambiando segno ai termini che passano" : "",
    flipped ? "il coefficiente di $x^{2}$ è negativo: moltiplica per $-1$, cioè cambia segno a tutti i termini, e **inverti il verso**" : "",
  ].filter((text) => text !== "");
  result.push(
    parts.length === 0
      ? step(`**Passo 1.** È già in forma normale, con ${coefficients}.`)
      : step(`**Passo 1.** Forma normale: ${parts.join("; poi ")}. Ora ${coefficients}.`, chain.join(" \\quad\\Longrightarrow\\quad ")),
  );

  // Passo 2: discriminante e zeri.
  const delta = discriminant(q);
  const zeros = quadraticZeros(q);
  const deltaLatex = `\\Delta = ${P(b)}^{2} - 4 \\cdot ${P(a)} \\cdot ${P(c)} = ${R(delta)}`;
  if (delta.sign() < 0) {
    result.push(step("**Passo 2.** Il discriminante è negativo: il trinomio non ha zeri.", `${deltaLatex} < 0`));
  } else if (delta.isZero()) {
    const r = zeros[0] as Surd;
    const square = toLatex(pow(simplify(sub(sym("x"), num(r.toRational()))), 2));
    const factor = a.eq(1) ? square : `${R(a)}${square}`;
    result.push(step(`**Passo 2.** Il discriminante è nullo: c'è uno zero doppio, $x = ${surdLatex(r)}$, e il trinomio è un quadrato (a meno di $a$): $${toLatex(show(q))} = ${factor}$.`, deltaLatex));
  } else {
    const [x1, x2] = zeros as [Surd, Surd];
    const minusB = b.isZero() ? "" : `${R(b.neg())} `;
    const formula = `x = \\frac{${minusB}\\pm \\sqrt{${R(delta)}}}{${R(a.mul(2))}}`;
    const first = step("**Passo 2.** Il discriminante è positivo: due zeri distinti, dalla formula risolutiva.", deltaLatex);
    result.push({ text: `${first.text}\n\n$$${formula} \\qquad x_1 = ${surdLatex(x1)}, \\quad x_2 = ${surdLatex(x2)}$$` });
  }

  // Passo 3: segno.
  const sign = delta.sign() < 0
    ? "**Passo 3.** Senza zeri il trinomio ha sempre il segno di $a$: è positivo per ogni $x$."
    : delta.isZero()
      ? `**Passo 3.** Un quadrato non è mai negativo: il trinomio è positivo per ogni $x \\ne ${surdLatex(zeros[0] as Surd)}$ e vale $0$ nello zero doppio.`
      : `**Passo 3.** $a > 0$: il trinomio è positivo fuori dagli zeri ($x < ${surdLatex(zeros[0] as Surd)} \\lor x > ${surdLatex(zeros[1] as Surd)}$) e negativo tra gli zeri.`;
  result.push(step(sign));

  // Passo 4: soluzione.
  const wanted = rel === ">" ? "positivo" : rel === ">=" ? "positivo o nullo" : rel === "<" ? "negativo" : "negativo o nullo";
  const zeroNote = delta.sign() < 0 ? "" : isStrict(rel) ? " Con il verso stretto gli zeri sono esclusi." : " Con l'uguale gli zeri sono inclusi.";
  result.push(step(`**Passo 4.** Serve dove il trinomio è ${wanted}.${zeroNote}`, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  return {
    prompt: `Risolvi la disequazione $${toLatex(show(model.left))} ${REL_LATEX[model.rel]} ${model.right.length > 0 ? toLatex(show(model.right)) : "0"}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: steps(model, correct),
    hints: [
      "È una disequazione di secondo grado: la soluzione dipende dal segno del trinomio. Che cosa ti dicono il segno di $a$ e il discriminante?",
      model.right.length > 0 || (normal(model)[2] as Rational).sign() < 0
        ? "Porta tutto al primo membro e, se il coefficiente di $x^{2}$ è negativo, cambia segno a tutti i termini invertendo il verso. Poi calcola $\\Delta$ e gli zeri: con $a > 0$ il trinomio è positivo fuori dagli zeri e negativo tra gli zeri."
        : "Calcola $\\Delta = b^{2} - 4ac$ e gli zeri del trinomio: con $a > 0$ è positivo fuori dagli zeri e negativo tra gli zeri. Se $\\Delta \\le 0$, guarda il segno di $a$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A02",
  lesson: "V1.M06.L02",
  title: "Disequazioni di secondo grado",
  levels: [1, 2, 3],
  errors: [
    "DISEQ.SECONDO_GRADO", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "DISEQ.ZERO_DOPPIO", "ALG.FORMULA_RISOLUTIVA", "CALC.REGOLA_SEGNI",
    "ALG.RADICE_DEL_QUADRATO", "CALC.SEGNO_TRASPORTO",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: la disequazione si prova in tanti punti, con conti esatti. Gli zeri del trinomio si
    // ricavano dal vertice e dal valore minimo (un'altra strada rispetto alla formula risolutiva).
    const p = normal(model);
    const [c, b, a] = [p[0] ?? Rational.ZERO, p[1] ?? Rational.ZERO, p[2] as Rational];
    const vertex = b.neg().div(a.mul(2));
    const spread = c.div(a).neg().add(vertex.mul(vertex));
    const extra = [Surd.from(vertex)];
    if (spread.sign() >= 0) extra.push(Surd.from(vertex).add(Surd.sqrt(spread)), Surd.from(vertex).sub(Surd.sqrt(spread)));
    return agreesEverywhere(show(model.left), model.right.length > 0 ? show(model.right) : num(0), model.rel, answer.correct, extra);
  },
});
