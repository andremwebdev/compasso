// V1.M10.A06.g1 — Archi associati: ricondurre al primo quadrante (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie prima l'angolo α del primo quadrante (π/6, π/4, π/3), poi il
// quadrante e i giri dell'angolo del testo, θ = π − α, π + α, 2π − α più un numero intero di giri; il
// valore è quello della stessa funzione in α, con il segno del quadrante di θ (lezione V1.M10.L06).
//
// Livello 1: un angolo tra −2π e 4π fuori dal primo quadrante (cos 150°, sin(−π/6), tan 5π/3, cos 13π/4).
// Livello 2: un coseno con più giri, positivo o negativo (cos(−11π/4), cos 600°), oppure due valori con
//            più giri sommati o sottratti (sin 17π/6 − tan(−5π/4)).
// Livello 3: un'espressione con due valori (coefficienti piccoli) o tre (coefficienti ±1) di archi
//            associati (2 sin 5π/6 − cos 4π/3, sin(−7π/6) − sin 5π/6 + tan 7π/4).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SEGNO_QUADRANTE  il valore di α con il segno sbagliato (cos 120° = cos 60°);
//   TRIG.SENO_COSENO      il valore dell'altra funzione in α, con il segno giusto (cos 2π/3 = −√3/2), per la
//                         tangente il reciproco;
//   TRIG.SOMMA_ARGOMENTI  la funzione distribuita sulla somma: cos(π − α) = cos π − cos α.
//
// Verifica: l'espressione del testo è del motore e si calcola in virgola mobile.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, evaluate, mul, neg, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, quadrant, reduceTurn, surdExpr, surdLatex, trigOf, type Angle, type TrigFunction } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A06.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** c · f(θ), con θ = shape(α) + 2kπ. */
interface Term {
  readonly c: number;
  readonly f: TrigFunction;
  readonly alpha: Angle;
  /** Come si scrive θ tra 0 e 2π: π − α, π + α, 2π − α. */
  readonly shape: "pi-minus" | "pi-plus" | "two-pi-minus";
  readonly turns: number;
}

interface Model {
  readonly terms: readonly Term[];
  readonly inDegrees: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const ALPHAS: readonly Angle[] = [R(1, 6), R(1, 4), R(1, 3)];
const SHAPES = ["pi-minus", "pi-plus", "two-pi-minus"] as const;
const FUNCTIONS = ["sin", "cos", "tan"] as const;

/** θ tra 0 e 2π, prima dei giri. */
function baseAngle(term: Pick<Term, "alpha" | "shape">): Angle {
  switch (term.shape) {
    case "pi-minus":
      return R(1).sub(term.alpha);
    case "pi-plus":
      return R(1).add(term.alpha);
    case "two-pi-minus":
      return R(2).sub(term.alpha);
  }
}

const thetaOf = (term: Term): Angle => baseAngle(term).add(2 * term.turns);

function pickTerm(rng: Rng_, turns: readonly number[], c = 1, f: TrigFunction = rng.pick(FUNCTIONS)): Term {
  // Con π/4 seno e coseno coincidono: per il seno e la tangente l'errore «funzione scambiata» non si vede.
  const alpha = f === "cos" ? rng.pick(ALPHAS) : rng.pick([R(1, 6), R(1, 3)]);
  return { c, f, alpha, shape: rng.pick(SHAPES), turns: rng.pick(turns) };
}

function buildLevel1(rng: Rng_): Model {
  // Senza giri (II-IV quadrante), oppure un giro in meno (angolo negativo) o in più.
  return { terms: [pickTerm(rng, [0, 0, -1, 1])], inDegrees: rng.bool() };
}

function buildLevel2(rng: Rng_): Model {
  // Un coseno con più giri (ha tre errori diversi), oppure due valori con più giri, sommati o sottratti.
  if (rng.bool(0.4)) return { terms: [pickTerm(rng, [-3, -2, -1, 1, 2, 3], 1, "cos")], inDegrees: rng.bool(0.3) };
  return { terms: [pickTerm(rng, [-2, -1, 0, 1, 2]), pickTerm(rng, [-2, -1, 0, 1, 2], rng.pick([1, -1]))], inDegrees: false };
}

function buildLevel3(rng: Rng_): Model {
  // Due termini con coefficienti piccoli, oppure tre con coefficiente ±1: numeri ancora leggibili.
  const count = rng.pick([2, 2, 3]);
  const coefficient = (index: number): number => (count === 3 ? (index === 0 ? 1 : rng.pick([1, -1])) : index === 0 ? rng.pick([1, 1, 2]) : rng.pick([1, -1, 2, -2]));
  const terms = Array.from({ length: count }, (_, index) => pickTerm(rng, [-2, -1, 0, 0, 1, 2], coefficient(index)));
  return { terms, inDegrees: false };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    // La tangente deve esistere; i termini dell'espressione sono tutti diversi.
    if (model.terms.some((term) => exactTrig(term.f, thetaOf(term)) === null)) continue;
    const keys = model.terms.map((term) => `${term.f}${thetaOf(term).toString()}`);
    if (new Set(keys).size < keys.length) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

const valueOf = (term: Term): Surd => exactTrig(term.f, thetaOf(term)) as Surd;
const total = (model: Model, values: readonly Surd[]): Surd => values.reduce((sum, value, index) => sum.add(value.mul((model.terms[index] as Term).c)), Surd.ZERO);

/** I valori sbagliati di un termine, con l'errore che li produce. */
function termMistakes(term: Term): { readonly error: ErrorCode; readonly value: Surd }[] {
  const value = valueOf(term);
  const out: { error: ErrorCode; value: Surd }[] = [{ error: "TRIG.SEGNO_QUADRANTE", value: value.neg() }];
  // L'altra funzione in α, con il segno giusto (per la tangente, il reciproco).
  const sign = value.sign();
  const swapped = term.f === "tan" ? (exactTrig("tan", term.alpha) as Surd).inv() : (exactTrig(term.f === "sin" ? "cos" : "sin", term.alpha) as Surd);
  out.push({ error: "TRIG.SENO_COSENO", value: swapped.mul(sign) });
  // f(π ± α) = f(π) ± f(α), oppure f(2π − α) = f(2π) − f(α).
  if (term.f !== "tan") {
    const base = term.shape === "two-pi-minus" ? R(2) : R(1);
    const sum = term.shape === "pi-plus" ? 1 : -1;
    out.push({ error: "TRIG.SOMMA_ARGOMENTI", value: (exactTrig(term.f, base) as Surd).add((exactTrig(term.f, term.alpha) as Surd).mul(sum)) });
  }
  return out;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const values = model.terms.map(valueOf);
  const correct = total(model, values);
  const candidates: ExpectedWrong<Expr>[] = [];
  model.terms.forEach((term, index) => {
    for (const mistake of termMistakes(term)) {
      const changed = values.map((value, j) => (j === index ? mistake.value : value));
      candidates.push({ error: mistake.error, value: surdExpr(total(model, changed)) });
    }
  });
  // Nelle espressioni prima un errore per tipo, poi gli altri.
  const ordered = [...candidates.filter((_, i) => i % 3 === 0), ...candidates.filter((_, i) => i % 3 !== 0)];
  return distinctWrongExpressions(surdExpr(correct), model.terms.length > 1 ? ordered : candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const termExpr = (term: Term, inDegrees: boolean): Expr => trigOf(term.f, angleExpr(thetaOf(term), inDegrees));

function promptExpr(model: Model): Expr {
  const parts = model.terms.map((term) => {
    const base = termExpr(term, model.inDegrees);
    const magnitude = Math.abs(term.c) === 1 ? base : mul(Math.abs(term.c), base);
    return term.c < 0 ? neg(magnitude) : magnitude;
  });
  return parts.length === 1 ? (parts[0] as Expr) : add(...parts);
}

const ROMAN = ["", "I", "II", "III", "IV"] as const;
const SHAPE_LATEX = (term: Term, inDegrees: boolean): string => {
  const a = toLatex(angleExpr(term.alpha, inDegrees));
  const pi = inDegrees ? "180^{\\circ}" : "\\pi";
  const twoPi = inDegrees ? "360^{\\circ}" : "2\\pi";
  return term.shape === "pi-minus" ? `${pi} - ${a}` : term.shape === "pi-plus" ? `${pi} + ${a}` : `${twoPi} - ${a}`;
};

/** I quattro passi della lezione per un termine. */
function termSteps(term: Term, inDegrees: boolean, label: string): SolutionStep[] {
  const theta = thetaOf(term);
  const base = baseAngle(term);
  const q = quadrant(reduceTurn(theta));
  const value = valueOf(term);
  const name = term.f === "sin" ? "il seno" : term.f === "cos" ? "il coseno" : "la tangente";
  const positive = term.f === "tan" ? "positiva" : "positivo";
  const negative = term.f === "tan" ? "negativa" : "negativo";
  const thetaL = toLatex(angleExpr(theta, inDegrees));
  const baseL = toLatex(angleExpr(base, inDegrees));
  const k = Math.abs(term.turns);
  const unit = inDegrees ? "360^{\\circ}" : "2\\pi";
  const turnsText = term.turns === 0 ? `$${thetaL}$ è già tra $0$ e un giro.` : `$${thetaL} ${term.turns > 0 ? "-" : "+"} ${k === 1 ? unit : `${k} \\cdot ${unit}`} = ${baseL}$.`;
  return [
    step(`**${label}Passo 1.** ${turnsText}`),
    step(`**Passo 2.** $${baseL}$ è nel ${ROMAN[q]} quadrante, dove ${name} è ${value.sign() > 0 ? positive : negative}.`),
    step(`**Passo 3.** $${baseL} = ${SHAPE_LATEX(term, inDegrees)}$.`),
    step(`**Passo 4.** $${toLatex(termExpr(term, inDegrees))} = ${value.sign() > 0 ? "" : "-"}${toLatex(trigOf(term.f, angleExpr(term.alpha, inDegrees)))} = ${surdLatex(value)}$.`),
  ];
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.terms.length === 1) return termSteps(model.terms[0] as Term, model.inDegrees, "");
  const steps = model.terms.flatMap((term, index) => termSteps(term, model.inDegrees, `Termine ${index + 1}. `));
  const values = model.terms.map(valueOf);
  steps.push(step(`**Il conto.** Sostituisci i valori.`, `${toLatex(promptExpr(model))} = ${surdLatex(total(model, values))}`));
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const values = model.terms.map(valueOf);
  return {
    prompt: `Calcola $${toLatex(promptExpr(model))}$ riconducendoti al primo quadrante. Scrivi il valore esatto.`,
    answer: { kind: "number", correct: surdExpr(total(model, values)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: [
      "In quale quadrante cade l'angolo, dopo aver tolto i giri? Quale segno ha lì la funzione?",
      "Scrivi l'angolo come $\\pi - \\alpha$, $\\pi + \\alpha$ o $2\\pi - \\alpha$ con $\\alpha$ nel primo quadrante: la funzione resta la stessa, il segno lo dà il quadrante.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A06",
  lesson: "V1.M10.L06",
  title: "Archi associati",
  levels: [1, 2, 3],
  errors: ["TRIG.SEGNO_QUADRANTE", "TRIG.SENO_COSENO", "TRIG.SOMMA_ARGOMENTI"],
  limits: { maxInteger: 20, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return Math.abs(evaluate(promptExpr(model)) - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

