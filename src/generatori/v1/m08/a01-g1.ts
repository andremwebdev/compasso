// V1.M08.A01.g1 — Valori di una funzione: f(x₀) per sostituzione, e f(x + k) sviluppata
// (risposta: numero esatto, oppure espressione in forma sviluppata).
//
// Costruzione all'indietro: si scelgono i coefficienti della funzione polinomiale e il punto x₀
// (sempre negativo, perché è lì che si sbaglia), poi il valore esatto si calcola con i razionali.
// Per f(x + k) si sceglie la funzione e lo spostamento k; la risposta è il polinomio sviluppato.
//
// Livello 1: f(x) = ax² + bx + c in un intero negativo.
// Livello 2: un polinomio di terzo grado in un intero negativo, oppure ax² + bx + c in una frazione
//            negativa (con |a| ≥ 2).
// Livello 3: f(x + k) sviluppata, con f di secondo grado (|a| ≥ 2, b < 0), come f(a + 1) nella
//            lezione; oppure i casi del livello 2 con numeri più grandi.
//
// Errori tipici, rifatti sui numeri:
//   CALC.MENO_POTENZA      il negativo sostituito senza parentesi: (−3)² scritto −3² = −9 (solo
//                          nelle potenze pari: in quelle dispari il segno resta comunque);
//   CALC.REGOLA_SEGNI      il segno dei termini di grado dispari perso: b·(−3) preso come +3b
//                          (e (−2)³ preso come 8);
//   CALC.PRECEDENZA        la moltiplicazione fatta prima della potenza: a·(−3)² preso (a·(−3))²;
//                          in f(x + k), a(x + k)² preso (a(x + k))² = a²(x + k)²;
//   ALG.QUADRATO_BINOMIO   in f(x + k), (x + k)² sviluppato x² + k²;
//   CALC.MENO_PARENTESI    in f(x + k), b(x + k) con b < 0 scritto bx − bk (il segno del secondo
//                          termine non cambiato).

import { defineGenerator, exact, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, type UPoly } from "../../../motore/algebra/upoly";
import { mul, num, pow, substitute, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { rationalAt } from "../../comuni/exact";
import { step } from "../../comuni/equations";
import { distinctWrongExpressions, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M08.A01.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

type Model =
  /** f(x₀): coefficienti dal termine noto in su. */
  | { readonly task: "value"; readonly f: readonly number[]; readonly at: Rational }
  /** f(x + k) sviluppata, con f(x) = ax² + bx + c. */
  | { readonly task: "shift"; readonly f: readonly number[]; readonly k: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const nonZero = (rng: Rng_, min: number, max: number): number => rng.intExcept(min, max, [0]);

function quadraticAtInteger(rng: Rng_, range: number): Model {
  const a = rng.pick([1, 2, 3, -1, -2]);
  return { task: "value", f: [rng.int(-6, 6), nonZero(rng, -5, 5), a], at: Rational.of(-rng.int(1, range)) };
}

function cubicAtInteger(rng: Rng_, range: number): Model {
  // ax³ + bx² + cx + d: tutti i gradi presenti, così si sbaglia sia sulle potenze pari sia su quelle dispari.
  return { task: "value", f: [rng.int(-5, 5), nonZero(rng, -4, 4), nonZero(rng, -3, 3), rng.pick([1, 2, -1])], at: Rational.of(-rng.int(1, range)) };
}

function quadraticAtFraction(rng: Rng_): Model {
  const [p, q] = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 2], [1, 5], [3, 4]] as const);
  const a = rng.pick([2, 3, 4, 6, -2, -3]);
  return { task: "value", f: [rng.int(-5, 5), nonZero(rng, -5, 5), a], at: Rational.of(-p, q) };
}

function shift(rng: Rng_): Model {
  return { task: "shift", f: [rng.int(-6, 6), -rng.int(1, 5), rng.pick([2, 3, -2, 4])], k: nonZero(rng, -3, 3) };
}

function buildModel(level: number, rng: Rng_): Model {
  // La forma si sceglie una volta sola: rifarlo a ogni estrazione scartata favoriva quelle facili da accettare, e al livello 3
  // la cubica usciva nel 4% dei casi invece che nel 25% (docs/controllo, D01-10).
  const form = level === 1 ? "quadratic" : level === 2 ? rng.pick(["cubic", "fraction"] as const) : rng.pick(["shift", "shift", "cubic", "fraction"] as const);
  const draw = (): Model => {
    switch (form) {
      case "quadratic":
        return quadraticAtInteger(rng, 4);
      case "cubic":
        return cubicAtInteger(rng, level === 2 ? 3 : 4);
      case "fraction":
        return quadraticAtFraction(rng);
      case "shift":
        return shift(rng);
    }
  };
  for (;;) {
    const model = draw();
    const wrong = wrongAnswers(model);
    if (wrong.length >= (level === 1 ? 2 : 3) && [correctOf(model), ...wrong.map((item) => item.value)].every(small)) return model;
  }
}

/** Vero se il numero ha il numeratore al più 200 senza segno (i polinomi hanno sempre coefficienti piccoli). */
function small(expr: Expr): boolean {
  if (expr.kind !== "num") return true;
  const top = expr.value.n < 0n ? -expr.value.n : expr.value.n;
  return top <= 200n;
}

// ───────────────────────────── risposta giusta e sbagliate ─────────────────────────────

const poly = (coefficients: readonly number[]): UPoly => upoly(...coefficients);
const fExpr = (model: Model): Expr => upolyToExpr(poly(model.f));
const asNumber = (value: Rational): Expr => num(value);

/** Σ termini, con il valore di ogni potenza dato da `powerOf` (per rifare gli errori). */
function valueWith(model: Model & { task: "value" }, powerOf: (degree: number, coefficient: number) => Rational): Rational {
  return model.f.reduce((total, coefficient, degree) => (coefficient === 0 ? total : total.add(degree === 0 ? Rational.of(coefficient) : powerOf(degree, coefficient))), Rational.ZERO);
}

function correctOf(model: Model): Expr {
  if (model.task === "value") return asNumber(valueWith(model, (d, c) => model.at.pow(d).mul(c)));
  const [c, b, a] = model.f as [number, number, number];
  // a(x + k)² + b(x + k) + c = a x² + (2ak + b) x + (ak² + bk + c).
  return upolyToExpr(upoly(a * model.k * model.k + b * model.k + c, 2 * a * model.k + b, a));
}

function wrongAnswers(model: Model): ReturnType<typeof distinctWrongExpressions> {
  const correct = correctOf(model);
  const candidates: WrongCandidate<Expr>[] = [];
  if (model.task === "value") {
    const x0 = model.at;
    const leading = model.f.length - 1;
    // Senza parentesi: x₀ⁿ con n pari diventa −|x₀|ⁿ.
    candidates.push({ error: "CALC.MENO_POTENZA", value: asNumber(valueWith(model, (d, c) => (d % 2 === 0 && d > 0 ? x0.pow(d).neg() : x0.pow(d)).mul(c))) });
    // Il segno dei termini di grado dispari perso.
    candidates.push({ error: "CALC.REGOLA_SEGNI", value: asNumber(valueWith(model, (d, c) => x0.abs().pow(d).mul(c))) });
    // a·x₀ⁿ preso (a·x₀)ⁿ nel termine di grado massimo.
    const a = model.f[leading] ?? 1;
    candidates.push(Math.abs(a) === 1 ? null : { error: "CALC.PRECEDENZA", value: asNumber(valueWith(model, (d, c) => (d === leading ? x0.mul(c).pow(d) : x0.pow(d).mul(c)))) });
  } else {
    const [c, b, a] = model.f as [number, number, number];
    const k = model.k;
    // (x + k)² = x² + k².
    candidates.push({ error: "ALG.QUADRATO_BINOMIO", value: upolyToExpr(upoly(a * k * k + b * k + c, b, a)) });
    // b(x + k) con b < 0 scritto bx − bk.
    candidates.push({ error: "CALC.MENO_PARENTESI", value: upolyToExpr(upoly(a * k * k - b * k + c, 2 * a * k + b, a)) });
    // a(x + k)² preso a²(x + k)².
    candidates.push({ error: "CALC.PRECEDENZA", value: upolyToExpr(upAdd(upMul(upoly(a * a), upMul(upoly(k, 1), upoly(k, 1))), upoly(b * k + c, b))) });
  }
  return distinctWrongExpressions(correct, candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** «f(argomento)» in LaTeX. */
const f = (argument: Expr): string => `f\\left(${toLatex(argument)}\\right)`;

/** c·base senza il coefficiente ±1. */
const termLatex = (c: number, base: Expr): string => (c === 1 ? toLatex(base) : c === -1 ? `-${toLatex(base)}` : toLatex(mul(c, base)));

function stepsOf(model: Model): SolutionStep[] {
  const definition = fExpr(model);
  if (model.task === "value") {
    const point = asNumber(model.at);
    const substituted = substitute(definition, { x: point });
    const powers = model.f
      .map((c, d) => (c === 0 || d < 2 ? null : `$${toLatex(pow(point, d))} = ${toLatex(asNumber(model.at.pow(d)))}$`))
      .filter((text): text is string => text !== null)
      .reverse();
    const terms = model.f
      .map((c, d) => (c === 0 || d === 0 ? null : `$${termLatex(c, d === 1 ? point : pow(point, d))} = ${toLatex(asNumber(model.at.pow(d).mul(c)))}$`))
      .filter((text): text is string => text !== null)
      .reverse();
    return [
      step(`**Passo 1.** Sostituisci $${toLatex(point)}$ al posto di ogni $x$, **tra parentesi**.`, `${f(point)} = ${toLatex(substituted)}`),
      step(`**Passo 2.** Prima le potenze, con il segno dentro la parentesi: ${powers.join("; ")}. Una potenza pari di un negativo è positiva, una dispari è negativa.`),
      step(`**Passo 3.** Poi le moltiplicazioni: ${terms.join("; ")}.`),
      step("**Passo 4.** Somma i termini.", `${f(point)} = ${toLatex(correctOf(model))}`),
    ];
  }
  const [c, b, a] = model.f as [number, number, number];
  const k = model.k;
  const xk = upolyToExpr(upoly(k, 1));
  const substituted = substitute(definition, { x: xk });
  const square = upolyToExpr(upoly(k * k, 2 * k, 1));
  return [
    step(`**Passo 1.** Sostituisci $${toLatex(xk)}$ al posto di ogni $x$, tutto tra parentesi.`, `${f(xk)} = ${toLatex(substituted)}`),
    step(`**Passo 2.** Sviluppa il quadrato del binomio, con il doppio prodotto: $${toLatex(pow(xk, 2))} = ${toLatex(square)}$. Poi moltiplica per $${a}$ **dopo** aver fatto la potenza: $${toLatex(mul(a, pow(xk, 2)))} = ${toLatex(upolyToExpr(upoly(a * k * k, 2 * a * k, a)))}$.`),
    step(`**Passo 3.** Distribuisci $${b}$ su tutti e due i termini della parentesi: $${toLatex(mul(b, xk))} = ${toLatex(upolyToExpr(upoly(b * k, b)))}$.`),
    step(`**Passo 4.** Somma i termini simili${c === 0 ? "" : `, con il termine noto $${c}$`}.`, `${f(xk)} = ${toLatex(correctOf(model))}`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const definition = `$f(x) = ${toLatex(fExpr(model))}$`;
  if (model.task === "value") {
    const point = asNumber(model.at);
    return {
      prompt: `Sia ${definition}. Calcola $${f(point)}$.`,
      answer: { kind: "number", correct: correctOf(model), wrong: wrongAnswers(model), mode: exact },
      steps: stepsOf(model),
      hints: [
        "Calcolare $f$ in un numero vuol dire mettere quel numero al posto di ogni $x$ della formula. Il numero è negativo: come lo scrivi?",
        "Scrivi il numero tra parentesi in ogni posto dove c'era la $x$. Poi calcola nell'ordine: potenze, moltiplicazioni, somme.",
      ],
    };
  }
  const xk = upolyToExpr(upoly(model.k, 1));
  return {
    prompt: `Sia ${definition}. Calcola $${f(xk)}$ e scrivilo in forma sviluppata (somma di monomi).`,
    answer: { kind: "expression", correct: correctOf(model), wrong: wrongAnswers(model), form: ["expanded"] },
    steps: stepsOf(model),
    hints: [
      `Al posto della $x$ va un'espressione intera, $${toLatex(xk)}$: come la scrivi per non perdere nessun pezzo?`,
      `Scrivi $${toLatex(xk)}$ tra parentesi al posto di ogni $x$, poi sviluppa il quadrato (con il doppio prodotto) e distribuisci i coefficienti.`,
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A01",
  lesson: "V1.M08.L01",
  title: "Valori di una funzione",
  levels: [1, 2, 3],
  errors: ["CALC.MENO_POTENZA", "CALC.REGOLA_SEGNI", "CALC.PRECEDENZA", "ALG.QUADRATO_BINOMIO", "CALC.MENO_PARENTESI"],
  limits: { maxInteger: 200, maxDenominator: 64 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const { answer } = exercise;
    const definition = fExpr(model);
    if (model.task === "value") {
      // Il valore si ricalcola dalla formula del testo, con la sostituzione esatta del motore.
      if (answer.kind !== "number") return false;
      const expected = rationalAt(definition, "x", model.at);
      const given = rationalAt(answer.correct, "x", Rational.ZERO);
      return expected !== null && given !== null && expected.eq(given);
    }
    // f(x + k) e la risposta coincidono in tanti punti: f(t + k) calcolato con la formula del testo.
    if (answer.kind !== "expression") return false;
    for (let t = -6; t <= 6; t++) {
      const value = Rational.of(t, 3);
      const expected = rationalAt(definition, "x", value.add(model.k));
      const given = rationalAt(answer.correct, "x", value);
      if (!expected || !given || !expected.eq(given)) return false;
    }
    return true;
  },
});
