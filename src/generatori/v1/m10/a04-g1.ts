// V1.M10.A04.g1 — Periodo delle funzioni goniometriche trasformate (risposta: un numero esatto, multiplo di π).
//
// Costruzione all'indietro: si sceglie prima il periodo, cioè la funzione di partenza (seno, coseno,
// tangente: periodo 2π o π) e il fattore b > 0 davanti alla x; poi la funzione del testo y = a·f(bx − c) + d,
// con i numeri a, c, d che non cambiano il periodo (lezione V1.M10.L04, «Trasformare i grafici»).
//
// Livello 1: y = f(bx) con b intero da 2 a 10, oppure y = a·f(bx).
// Livello 2: y = a·f(bx) + d, con b intero oppure b = 1/k (sin(x/3), periodo 6π).
// Livello 3: b frazionario p/q, traslazione orizzontale dentro l'argomento (sin(2x/3 − π/4)) e tangente.
//
// Errori tipici, rifatti sui numeri (T₀ il periodo di f, T = T₀/b quello giusto):
//   FUNZ.DILATAZIONE_ORIZZONTALE  il periodo moltiplicato per b invece che diviso (T₀·b), oppure lasciato
//                                 com'era (T₀), come se il fattore b non cambiasse niente;
//   TRIG.PERIODICITA              il periodo della funzione sbagliata: π per seno e coseno, 2π per la
//                                 tangente, poi diviso per b.
//
// Verifica: in virgola mobile, f(x + T) = f(x) in molti punti, e nessun T/k (k = 2…6) è un periodo.

import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { radians, type TrigFunction } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A04.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

interface Model {
  readonly f: TrigFunction;
  /** Il coefficiente davanti alla funzione (mai 0). */
  readonly a: number;
  /** Il fattore davanti alla x (positivo). */
  readonly b: Rational;
  /** La traslazione dentro l'argomento, come multiplo di π: f(bx − c·π). */
  readonly c: Rational;
  /** La costante aggiunta. */
  readonly d: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const FUNCTIONS = ["sin", "sin", "cos", "cos", "tan"] as const;

function buildLevel1(rng: Rng_): Model {
  const f = rng.pick(FUNCTIONS);
  const b = R(rng.int(2, 10));
  const a = rng.bool(0.3) ? 1 : rng.pick([2, 3, 4, 5, -1, -2, -3]);
  return { f, a, b, c: R(0), d: 0 };
}

function buildLevel2(rng: Rng_): Model {
  const f = rng.pick(FUNCTIONS);
  const b = rng.bool(0.65) ? R(rng.int(2, 9)) : R(1, rng.int(2, 6));
  const a = rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4]);
  const d = rng.intExcept(-5, 5, [0]);
  return { f, a, b, c: R(0), d };
}

function buildLevel3(rng: Rng_): Model {
  const f = rng.pick(["sin", "cos", "tan", "tan"] as const);
  for (;;) {
    const b = R(rng.int(1, 7), rng.int(2, 6));
    if (b.isInteger() || b.n === 1n) continue;
    const a = rng.pick([1, 2, 3, -1, -2, 4, -5]);
    const c = rng.pick([R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(-1, 6), R(-1, 4), R(-1, 3), R(2, 3)]);
    const d = rng.int(-4, 4);
    return { f, a, b, c, d };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    // Con b = 1/2 per seno e coseno due errori danno lo stesso periodo: si estrae di nuovo.
    if (wrongAnswers(model).length >= 3) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** Il periodo della funzione di partenza, come multiplo di π. */
const basePeriod = (f: TrigFunction): Rational => (f === "tan" ? R(1) : R(2));

const periodOf = (model: Model): Rational => basePeriod(model.f).div(model.b);

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const t0 = basePeriod(model.f);
  const wrongBase = model.f === "tan" ? R(2) : R(1);
  return distinctWrongExpressions(radians(periodOf(model)), [
    { error: "FUNZ.DILATAZIONE_ORIZZONTALE", value: radians(t0.mul(model.b)) },
    { error: "TRIG.PERIODICITA", value: radians(wrongBase.div(model.b)) },
    { error: "FUNZ.DILATAZIONE_ORIZZONTALE", value: radians(t0) },
  ]);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const l = (r: Rational): string => toLatex(num(r));

/** bx scritto a mano: 2x, \frac{x}{3}, \frac{2}{3}x. */
function bxLatex(b: Rational): string {
  if (b.isInteger()) return b.eq(1) ? "x" : `${b.toInteger()}x`;
  if (b.n === 1n) return `\\frac{x}{${b.d}}`;
  return `${l(b)}x`;
}

/** L'argomento della funzione: bx oppure bx − c·π. */
function argumentLatex(model: Model): string {
  if (model.c.isZero()) return bxLatex(model.b);
  const sign = model.c.sign() > 0 ? "-" : "+";
  return `${bxLatex(model.b)} ${sign} ${toLatex(radians(model.c.abs()))}`;
}

/** La funzione del testo: y = a·f(bx − c) + d. */
function functionLatex(model: Model): string {
  const coefficient = model.a === 1 ? "" : model.a === -1 ? "-" : `${model.a}`;
  const fn = `${coefficient}\\${model.f}\\left(${argumentLatex(model)}\\right)`;
  const constant = model.d === 0 ? "" : model.d > 0 ? ` + ${model.d}` : ` - ${-model.d}`;
  return `y = ${fn}${constant}`;
}

/** T = T₀/b, senza ripetere due volte la stessa scrittura. */
function periodFormula(t0: Rational, b: Rational): string {
  const division = `\\frac{${toLatex(radians(t0))}}{${l(b)}}`;
  const result = toLatex(radians(t0.div(b)));
  return division === result ? `T = ${result}` : `T = ${division} = ${result}`;
}

function stepsOf(model: Model): SolutionStep[] {
  const t0 = basePeriod(model.f);
  const others: string[] = [];
  if (model.a !== 1) others.push(`il fattore $${model.a}$ davanti allunga (o ribalta) l'onda in verticale`);
  if (model.d !== 0) others.push(`$${model.d > 0 ? "+" : "-"}\\,${Math.abs(model.d)}$ la sposta in verticale`);
  if (!model.c.isZero()) others.push(`$${toLatex(radians(model.c.abs()))}$ dentro l'argomento la sposta in orizzontale`);
  const steps = [
    step(`**La funzione di partenza.** $y = \\${model.f} x$ ha periodo $${toLatex(radians(t0))}$.`),
    step(`**Il fattore davanti alla $x$.** Qui $b = ${l(model.b)}$: l'onda si ${model.b.cmp(1) > 0 ? "stringe" : "allarga"} e il periodo si **divide** per $b$. Se $x$ aumenta di $T$, l'argomento aumenta di $bT$, che deve valere $${toLatex(radians(t0))}$.`, periodFormula(t0, model.b)),
  ];
  if (others.length > 0) steps.push(step(`**Il resto non cambia il periodo:** ${others.join(", ")}.`));
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Qual è il periodo della funzione $${functionLatex(model)}$? Scrivi il valore esatto.`,
    answer: { kind: "number", correct: radians(periodOf(model)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: [
      `Quale periodo ha $\\${model.f} x$, e quali numeri della formula cambiano il periodo?`,
      `Conta solo il fattore $b$ davanti alla $x$: il periodo di $\\${model.f} x$ si divide per $b$.`,
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** La funzione del testo in virgola mobile. */
function valueAt(model: Model, x: number): number {
  const t = model.b.toNumber() * x - model.c.toNumber() * Math.PI;
  const base = model.f === "sin" ? Math.sin(t) : model.f === "cos" ? Math.cos(t) : Math.tan(t);
  return model.a * base + model.d;
}

/** Vero se T è un periodo: f(x + T) = f(x) in punti sparsi (lontani dagli asintoti della tangente). */
function isPeriod(model: Model, period: number): boolean {
  for (let k = 0; k < 40; k++) {
    const x = 0.37 + 0.913 * k;
    const y = valueAt(model, x);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) continue;
    if (Math.abs(valueAt(model, x + period) - y) > 1e-7 * Math.max(1, Math.abs(y))) return false;
  }
  return true;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A04",
  lesson: "V1.M10.L04",
  title: "Periodo delle funzioni goniometriche",
  levels: [1, 2, 3],
  errors: ["FUNZ.DILATAZIONE_ORIZZONTALE", "TRIG.PERIODICITA"],
  limits: { maxInteger: 60, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const period = evaluate(exercise.answer.correct);
    if (!(period > 0) || !isPeriod(model, period)) return false;
    return [2, 3, 4, 5, 6].every((k) => !isPeriod(model, period / k));
  },
});
