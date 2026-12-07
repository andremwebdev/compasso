// V1.M10.A02.g1 — Seno e coseno degli angoli notevoli e segni nei quadranti (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie prima il punto P della circonferenza goniometrica, cioè l'angolo
// notevole oppure il valore noto (seno o coseno) e il quadrante; la risposta è l'altra coordinata di P,
// con la relazione fondamentale e il segno letto dal quadrante (lezione V1.M10.L02).
//
// Livello 1: seno o coseno di 0, π/6, π/4, π/3, π/2, π, 3π/2, 2π (in gradi o radianti); oppure dato
//            sin α (o cos α) = p/q nel I quadrante, l'altro.
// Livello 2: dato sin α (o cos α) = p/q e il quadrante (I-IV), l'altro: con terne (3/5, 4/5) o con
//            la radice (1/3 → 2√2/3).
// Livello 3: il valore noto ha la radice (cos α = −√5/3) e il quadrante si legge da un intervallo
//            (π < α < 3π/2, oppure in gradi).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO       il valore dell'altra funzione nello stesso angolo (sin 60° = 1/2), oppure il
//                          valore dato ripetuto come risposta (seno preso per coseno);
//   TRIG.SEGNO_QUADRANTE   il segno sbagliato: il valore del primo quadrante senza guardare dove sta α,
//                          oppure il «+» della radice preso per buono;
//   ALG.RADICE_SOMMA       √(1 − a²) scritta 1 − |a|.
//
// Verifica: per gli angoli, il valore del motore in virgola mobile; per la relazione fondamentale si
// ricostruisce α (arcoseno o arcocoseno, poi il quadrante) e si confronta l'altra funzione.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, radians, surdExpr, surdLatex, trigOf, type Angle } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A02.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type SinCos = "sin" | "cos";
type Quadrant = 1 | 2 | 3 | 4;

type Model =
  /** sin o cos di un angolo notevole del primo quadrante o sugli assi. */
  | { readonly kind: "table"; readonly f: SinCos; readonly r: Angle; readonly inDegrees: boolean }
  /** Dato f(α) = a nel quadrante q, l'altra funzione. `interval`: il quadrante scritto come intervallo. */
  | { readonly kind: "pythagoras"; readonly given: SinCos; readonly value: Surd; readonly q: Quadrant; readonly interval: "no" | "radians" | "degrees" };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const TABLE_ANGLES: readonly Angle[] = [R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(1), R(3, 2), R(2)];

/** Il segno di seno e coseno nei quattro quadranti. */
const SIGN: Readonly<Record<SinCos, readonly [number, number, number, number]>> = { cos: [1, -1, -1, 1], sin: [1, 1, -1, -1] };

/** Un valore p/q con 0 < p < q ≤ maxQ, ridotto. */
function fractionValue(rng: Rng_, maxQ: number): Rational {
  for (;;) {
    const q = rng.int(2, maxQ);
    const p = rng.int(1, q - 1);
    const value = R(p, q);
    if (value.d === BigInt(q)) return value;
  }
}

/** Le terne pitagoriche più usate: il valore dato e l'altro sono tutti e due razionali. */
const TRIPLES: readonly (readonly [number, number])[] = [[3, 5], [4, 5], [5, 13], [12, 13], [8, 17], [15, 17], [7, 25], [24, 25], [20, 29], [21, 29]];

function pythagoreanValue(rng: Rng_, maxQ: number): Rational {
  if (rng.bool(0.4)) {
    const [p, q] = rng.pick(TRIPLES);
    return R(p, q);
  }
  return fractionValue(rng, maxQ);
}

function buildLevel1(rng: Rng_): Model {
  if (rng.bool(0.45)) return { kind: "table", f: rng.pick(["sin", "cos"] as const), r: rng.pick(TABLE_ANGLES), inDegrees: rng.bool() };
  return { kind: "pythagoras", given: rng.pick(["sin", "cos"] as const), value: Surd.from(pythagoreanValue(rng, 12)), q: 1, interval: "no" };
}

function buildLevel2(rng: Rng_): Model {
  const given = rng.pick(["sin", "cos"] as const);
  const q = rng.pick([1, 2, 2, 3, 3, 4, 4] as const);
  const value = pythagoreanValue(rng, 12).mul(SIGN[given][q - 1] as number);
  return { kind: "pythagoras", given, value: Surd.from(value), q, interval: "no" };
}

function buildLevel3(rng: Rng_): Model {
  const given = rng.pick(["sin", "cos"] as const);
  const q = rng.pick([1, 2, 3, 4] as const);
  for (;;) {
    // a = √m/d con m non quadrato e m < d².
    const d = rng.int(2, 6);
    const m = rng.int(2, d * d - 1);
    if (Number.isInteger(Math.sqrt(m))) continue;
    const value = Surd.sqrt(m).div(d).mul(SIGN[given][q - 1] as number);
    return { kind: "pythagoras", given, value, q, interval: rng.pick(["radians", "radians", "degrees"] as const) };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

const other = (f: SinCos): SinCos => (f === "sin" ? "cos" : "sin");

/** |√(1 − a²)|: il valore assoluto dell'altra funzione. */
function otherAbs(value: Surd): Surd {
  return Surd.sqrt(Rational.ONE.sub(value.mul(value).toRational()));
}

function correctValue(model: Model): Surd {
  if (model.kind === "table") return exactTrig(model.f, model.r) as Surd;
  return otherAbs(model.value).mul(SIGN[other(model.given)][model.q - 1] as number);
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const correct = correctValue(model);
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const add = (error: ErrorCode, value: Surd): void => {
    candidates.push({ error, value: surdExpr(value) });
  };
  if (model.kind === "table") {
    add("TRIG.SENO_COSENO", exactTrig(other(model.f), model.r) as Surd);
    if (!correct.isZero()) add("TRIG.SEGNO_QUADRANTE", correct.neg());
  } else {
    add("TRIG.SEGNO_QUADRANTE", correct.neg());
    add("ALG.RADICE_SOMMA", Surd.ONE.sub(model.value.sign() < 0 ? model.value.neg() : model.value).mul(correct.sign()));
    add("TRIG.SENO_COSENO", model.value);
  }
  return distinctWrongExpressions(surdExpr(correct), candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const ROMAN = ["I", "II", "III", "IV"] as const;
/** sin α o cos α, scritto a mano. */
const ofAlpha = (f: SinCos): string => `\\${f}\\alpha`;

/** Il quadrante scritto come intervallo dell'angolo: π/2 < α < π, oppure 90° < α < 180°. */
function intervalLatex(q: Quadrant, inDegrees: boolean): string {
  const from = R(q - 1, 2);
  const to = R(q, 2);
  return `${toLatex(angleExpr(from, inDegrees))} < \\alpha < ${toLatex(angleExpr(to, inDegrees))}`;
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.kind === "table") {
    const point = `\\left(${surdLatex(exactTrig("cos", model.r) as Surd)};\\ ${surdLatex(exactTrig("sin", model.r) as Surd)}\\right)`;
    return [
      step(`**Il punto.** All'angolo $${toLatex(angleExpr(model.r, model.inDegrees))}$ corrisponde sulla circonferenza goniometrica il punto $P = ${point}$.`),
      step(`**La coordinata.** Il ${model.f === "cos" ? "coseno è l'ascissa" : "seno è l'ordinata"} di $P$: $${toLatex(trigOf(model.f, angleExpr(model.r, model.inDegrees)))} = ${surdLatex(correctValue(model))}$.`),
    ];
  }
  const g = model.given;
  const f = other(g);
  const square = Rational.ONE.sub(model.value.mul(model.value).toRational());
  const sign = SIGN[f][model.q - 1] as number;
  const where = model.interval === "no" ? `$\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante` : `$${intervalLatex(model.q, model.interval === "degrees")}$ vuol dire che $\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante`;
  return [
    step(`**Relazione fondamentale.** Da $\\sin^2\\alpha + \\cos^2\\alpha = 1$ ricavi il quadrato di $${ofAlpha(f)}$.`, `\\${f}^{2}\\alpha = 1 - \\left(${surdLatex(model.value)}\\right)^{2} = ${toLatex(num(square))}`),
    step(`**A meno del segno.** Quindi $${ofAlpha(f)} = \\pm${surdLatex(otherAbs(model.value))}$.`),
    step(`**Il segno dal quadrante.** ${where.charAt(0).toUpperCase() + where.slice(1)}, dove il ${f === "cos" ? "coseno" : "seno"} è ${sign > 0 ? "positivo" : "negativo"}: $${ofAlpha(f)} = ${surdLatex(correctValue(model))}$.`),
  ];
}

function promptOf(model: Model): string {
  if (model.kind === "table") return `Calcola $${toLatex(trigOf(model.f, angleExpr(model.r, model.inDegrees)))}$. Scrivi il valore esatto.`;
  const f = other(model.given);
  const where = model.interval === "no" ? `che $\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante` : `che $${intervalLatex(model.q, model.interval === "degrees")}$`;
  return `Sai che $${ofAlpha(model.given)} = ${surdLatex(model.value)}$ e ${where}. Calcola $${ofAlpha(f)}$ in forma esatta.`;
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: surdExpr(correctValue(model)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints:
      model.kind === "table"
        ? ["Dove arriva il lato finale dell'angolo sulla circonferenza goniometrica?", "Il coseno è l'ascissa del punto, il seno l'ordinata: usa la tabella degli angoli notevoli."]
        : ["Che cosa lega seno e coseno dello stesso angolo?", "Con $\\sin^2\\alpha + \\cos^2\\alpha = 1$ trovi l'altra funzione a meno del segno; il segno lo decide il quadrante."],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** L'angolo α nel quadrante q con f(α) = a, ricostruito in virgola mobile. */
function angleFrom(given: SinCos, a: number, q: Quadrant): number {
  const base = given === "sin" ? Math.asin(a) : Math.acos(a);
  const candidates = given === "sin" ? [base, Math.PI - base] : [base, -base];
  const inQuadrant = (t: number): boolean => {
    const reduced = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return reduced > ((q - 1) * Math.PI) / 2 && reduced < (q * Math.PI) / 2;
  };
  const found = candidates.find(inQuadrant);
  if (found === undefined) throw new Error("angolo non trovato");
  return found;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A02",
  lesson: "V1.M10.L02",
  title: "Seno e coseno",
  levels: [1, 2, 3],
  errors: ["TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 150, maxDenominator: 30 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const answer = evaluate(exercise.answer.correct);
    if (model.kind === "table") return Math.abs(evaluate(trigOf(model.f, radians(model.r))) - answer) < 1e-9;
    const t = angleFrom(model.given, model.value.toNumber(), model.q);
    return Math.abs((model.given === "sin" ? Math.cos(t) : Math.sin(t)) - answer) < 1e-9;
  },
});
