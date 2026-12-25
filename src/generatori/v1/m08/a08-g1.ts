// V1.M08.A08.g1 — Trasformazioni dei grafici: dove va un punto (o il vertice) del grafico di f sul
// grafico di y = a·f(b(x − c)) + d (risposta: le due coordinate nelle caselle).
//
// Costruzione all'indietro: si sceglie la funzione elementare f (x², |x|, √x, 1/x, x³), un punto
// P(x₀; f(x₀)) con coordinate intere e i numeri a, b, c, d; il punto trasformato si calcola con la regola
// della lezione V1.M08.L08: (c + x₀/b; a·f(x₀) + d). Al livello 3 la funzione è scritta come
// a·f(bx − k) + d, con b da raccogliere: c = k/b.
//
// Livello 1: il vertice di (x − c)² + d o di |x − c| + d.
// Livello 2: un punto di f con a·f(x − c) + d (a anche negativo).
// Livello 3: un punto di f con a·f(bx − k) + d, b = 2 o 3 da raccogliere.
//
// Errori tipici, rifatti sui numeri:
//   FUNZ.TRASLAZIONE_ORIZZONTALE  la traslazione orizzontale al contrario: x₀/b − c;
//   LOG.COPPIA_ORDINATA           le due coordinate scambiate;
//   CALC.PRECEDENZA               a·(f(x₀) + d): la somma fatta prima della moltiplicazione;
//   FUNZ.DILATAZIONE_ORIZZONTALE  le ascisse moltiplicate per b invece che divise: c + b·x₀;
//   FUNZ.FATTORE_NON_RACCOLTO     la traslazione letta in f(bx − k) come k: k + x₀/b.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { abs, add, div, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { columnVector, type Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step, surdAt } from "../../comuni/equations";
import { Surd } from "../../../motore/numbers/surd";
import { distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M08.A08.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

type Base = "square" | "abs" | "sqrt" | "reciprocal" | "cube";

interface Model {
  readonly task: "vertex" | "point";
  readonly base: Base;
  /** L'ascissa del punto di partenza (per il vertice è 0). */
  readonly x0: number;
  readonly a: number;
  readonly b: number;
  /** La traslazione orizzontale vera, c = k/b. */
  readonly c: Rational;
  readonly d: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const baseValue = (base: Base, at: Rational): Rational => {
  switch (base) {
    case "square":
      return at.mul(at);
    case "abs":
      return at.abs();
    case "sqrt":
      // Solo nei punti con radice intera (0, 1, 4, 9).
      return Rational.of(Math.round(Math.sqrt(at.toNumber())));
    case "reciprocal":
      return at.inv();
    case "cube":
      return at.mul(at).mul(at);
  }
};

/** Le ascisse dei punti di partenza con ordinata intera o semplice. */
const startPoints: Readonly<Record<Base, readonly number[]>> = {
  square: [-3, -2, -1, 1, 2, 3],
  abs: [-4, -3, -2, -1, 1, 2, 3, 4],
  sqrt: [1, 4, 9],
  reciprocal: [-2, -1, 1, 2],
  cube: [-2, -1, 1, 2],
};

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    let model: Model;
    if (level === 1) {
      model = { task: "vertex", base: rng.pick(["square", "abs"] as const), x0: 0, a: 1, b: 1, c: Rational.of(rng.intExcept(-6, 6, [0])), d: rng.intExcept(-6, 6, [0]) };
    } else {
      const base = rng.pick(["square", "abs", "sqrt", "reciprocal", "cube"] as const);
      const b = level === 2 ? 1 : rng.pick([2, 3]);
      // Al livello 3 il punto di partenza ha l'ascissa multipla di b, così le coordinate restano intere (tranne 1/x).
      const x0 = rng.pick(startPoints[base]);
      const k = level === 2 ? rng.intExcept(-5, 5, [0]) : b * rng.intExcept(-4, 4, [0]);
      model = { task: "point", base, x0, a: rng.pick([2, 3, -1, -2, 1]), b, c: Rational.of(k, b), d: rng.intExcept(-6, 6, [0]) };
      if (level === 3 && base !== "reciprocal" && x0 % b !== 0) continue;
    }
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── la regola, giusta e sbagliata ─────────────────────────────

const startY = (model: Model): Rational => baseValue(model.base, Rational.of(model.x0));
const image = (model: Model): [Rational, Rational] => [model.c.add(Rational.of(model.x0, model.b)), startY(model).mul(model.a).add(model.d)];
const vector = ([u, v]: readonly [Rational, Rational]): Matrix => columnVector([num(u), num(v)]);

function wrongAnswers(model: Model) {
  const [u, v] = image(model);
  const xb = Rational.of(model.x0, model.b);
  const candidates = [
    { error: "FUNZ.TRASLAZIONE_ORIZZONTALE" as const, value: vector([xb.sub(model.c), v]) },
    { error: "LOG.COPPIA_ORDINATA" as const, value: vector([v, u]) },
    model.task === "point" && model.a !== 1 ? { error: "CALC.PRECEDENZA" as const, value: vector([u, startY(model).add(model.d).mul(model.a)]) } : null,
    model.b !== 1 ? { error: "FUNZ.DILATAZIONE_ORIZZONTALE" as const, value: vector([model.c.add(model.x0 * model.b), v]) } : null,
    model.b !== 1 ? { error: "FUNZ.FATTORE_NON_RACCOLTO" as const, value: vector([model.c.mul(model.b).add(xb), v]) } : null,
  ];
  return distinctWrongMatrices(vector([u, v]), candidates);
}

// ───────────────────────────── testo ─────────────────────────────

function baseOf(base: Base, arg: Expr): Expr {
  switch (base) {
    case "square":
      return pow(arg, 2);
    case "abs":
      return abs(arg);
    case "sqrt":
      return sqrt(arg);
    case "reciprocal":
      return div(1, arg);
    case "cube":
      return pow(arg, 3);
  }
}

/** bx − k scritto a mano (x − c quando b = 1). */
function inner(model: Model): Expr {
  const k = model.c.mul(model.b);
  const bx = model.b === 1 ? x : mul(model.b, x);
  return k.isZero() ? bx : k.sign() > 0 ? sub(bx, num(k)) : add(bx, num(k.neg()));
}

/** a·f(bx − k) + d scritto a mano. */
function transformed(model: Model): Expr {
  const core = baseOf(model.base, inner(model));
  // a/(bx − k) per 1/x, non a · 1/(bx − k).
  const positive = model.base === "reciprocal" ? div(Math.abs(model.a), inner(model)) : Math.abs(model.a) === 1 ? core : mul(Math.abs(model.a), core);
  const scaled = model.a < 0 ? neg(positive) : positive;
  return model.d > 0 ? add(scaled, num(model.d)) : sub(scaled, num(-model.d));
}

/**
 * La stessa funzione detta con f: 2\,f(3x + 6) - 1. Al livello 3 il testo la scrive: dalla sola formula 1/(2x − 4)
 * si potrebbe anche raccogliere e portare fuori il 2, ½·f(x − 2), che manda P in un altro punto dello stesso grafico.
 */
const symbolic = (model: Model): string =>
  `${model.a === 1 ? "" : model.a === -1 ? "-" : `${model.a}\\,`}f(${toLatex(inner(model))}) ${model.d > 0 ? "+" : "-"} ${Math.abs(model.d)}`;

const l = (value: Rational): string => toLatex(num(value));
const point = ([u, v]: readonly [Rational, Rational]): string => `(${l(u)};\\ ${l(v)})`;

function stepsOf(model: Model): SolutionStep[] {
  const [u, v] = image(model);
  const y0 = startY(model);
  const g = toLatex(transformed(model));
  if (model.task === "vertex") {
    const word = model.base === "square" ? "la parabola $y = x^2$" : "la «V» di $y = |x|$";
    return [
      step(`**Orizzontale.** La parentesi è $${toLatex(inner(model))} = x - (${l(model.c)})$: $c = ${l(model.c)}$, cioè ${model.c.sign() > 0 ? "a destra" : "a sinistra"} di $${l(model.c.abs())}$.`),
      step(`**Verticale.** $${model.d > 0 ? "+" : "-"}${Math.abs(model.d)}$: $d = ${model.d}$, ${model.d > 0 ? "in alto" : "in basso"} di $${Math.abs(model.d)}$.`),
      step(`**Vertice.** $y = ${g}$ è ${word} traslata: il vertice $(0;\\ 0)$ va in $(0 + ${model.c.sign() < 0 ? `(${l(model.c)})` : l(model.c)};\\ 0 + ${model.d < 0 ? `(${model.d})` : model.d}) = ${point([u, v])}$. Controllo: con $x = ${l(model.c)}$ la parentesi vale zero e $y = ${model.d}$.`),
    ];
  }
  const k = model.c.mul(model.b);
  const collect = model.b === 1
    ? step(`**I numeri.** $y = ${g}$ è $a\\,f\\big(b(x - c)\\big) + d$ con $a = ${model.a}$, $b = 1$, $c = ${l(model.c)}$, $d = ${model.d}$.`)
    : step(`**Raccogli $b$.** $${toLatex(inner(model))} = ${model.b}\\left(x ${k.sign() > 0 ? "-" : "+"} ${l(model.c.abs())}\\right)$: $b = ${model.b}$ e $c = ${l(model.c)}$ (non $${l(k)}$). Poi $a = ${model.a}$, $d = ${model.d}$.`);
  return [
    collect,
    step(`**La regola.** Il punto $\\big(x_0;\\ f(x_0)\\big)$ va in $\\left(c + \\dfrac{x_0}{b};\\ a\\,f(x_0) + d\\right)$: prima le ascisse divise per $b$, poi la traslazione; prima la moltiplicazione per $a$, poi $+d$.`),
    step(`**I conti.** Ascissa: $${l(model.c)} + ${model.b === 1 ? (model.x0 < 0 ? `(${model.x0})` : model.x0) : `\\dfrac{${model.x0}}{${model.b}}`} = ${l(u)}$. Ordinata: $${model.a} \\cdot ${y0.sign() < 0 ? `(${l(y0)})` : l(y0)} ${model.d < 0 ? "-" : "+"} ${Math.abs(model.d)} = ${l(v)}$. Il punto è $${point([u, v])}$.`),
    step(`**Controllo.** $g(${l(u)}) = ${l(v)}$: sostituendo $x = ${l(u)}$ nella formula, l'argomento vale $${model.x0}$ e $f(${model.x0}) = ${l(y0)}$.`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const g = toLatex(transformed(model));
  const f = toLatex(baseOf(model.base, x));
  const fill = "Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$.";
  const prompt = model.task === "vertex"
    ? `Il grafico di $y = ${g}$ si ottiene da quello di $y = ${f}$. In quale punto va il vertice $(0;\\ 0)$? ${fill}`
    : `Il punto $P${point([Rational.of(model.x0), startY(model)])}$ sta sul grafico di $f(x) = ${f}$. In quale punto va sul grafico di ${model.b === 1 ? "" : `$y = ${symbolic(model)}$, cioè `}$y = ${g}$? ${fill}`;
  return {
    prompt,
    answer: { kind: "matrix", correct: vector(image(model)), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "Leggi la formula come $a\\,f\\big(b(x - c)\\big) + d$: quali sono i quattro numeri? Attento ai segni dentro la parentesi.",
      model.b === 1
        ? "Il punto $\\big(x_0;\\ f(x_0)\\big)$ va in $\\big(x_0 + c;\\ a\\,f(x_0) + d\\big)$: con $(x - c)$ nella formula il grafico va a destra di $c$."
        : "Raccogli il coefficiente della $x$ dentro la funzione. Poi il punto $\\big(x_0;\\ f(x_0)\\big)$ va in $\\left(c + \\dfrac{x_0}{b};\\ a\\,f(x_0) + d\\right)$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A08",
  lesson: "V1.M08.L08",
  title: "Trasformazioni dei grafici",
  levels: [1, 2, 3],
  errors: ["FUNZ.TRASLAZIONE_ORIZZONTALE", "LOG.COPPIA_ORDINATA", "CALC.PRECEDENZA", "FUNZ.DILATAZIONE_ORIZZONTALE", "FUNZ.FATTORE_NON_RACCOLTO"],
  limits: { maxInteger: 60, maxDenominator: 6 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "matrix") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const [u, v] = answer.correct.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : null));
    if (!u || !v) return false;
    // Il punto sta sul grafico della formula del testo, e l'argomento della funzione vale x₀ (è il trasformato di P).
    const g = transformed(model);
    const at = (w: Rational): Surd | null => surdAt(g, "x", Surd.from(w));
    const onGraph = at(u)?.eq(Surd.from(v)) === true;
    const argument = surdAt(inner(model), "x", Surd.from(u));
    if (model.task === "vertex") {
      // Il vertice è il punto più basso: i vicini stanno più in alto, e lì l'argomento vale zero.
      const near = [u.sub(1), u.add(1)].map(at);
      return onGraph && near.every((w) => w !== null && w.cmp(Surd.from(v)) > 0) && argument?.isZero() === true;
    }
    return onGraph && argument?.eq(Surd.from(model.x0)) === true;
  },
});
