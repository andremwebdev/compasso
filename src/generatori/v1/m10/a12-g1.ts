// V1.M10.A12.g1 — Risolvere triangoli rettangoli (risposta: un lato, un angolo o l'area, esatti).
//
// Costruzione all'indietro: si sceglie prima il triangolo, cioè l'angolo acuto β (30°, 45°, 60°) e un lato
// noto intero; gli altri lati seguono dal teorema della lezione V1.M10.L12 (b = a sin β, c = a cos β,
// b = c tan β, con a l'ipotenusa, b il cateto opposto a β e c quello adiacente).
//
// Livello 1: dato l'ipotenusa e β, un cateto; oppure dati due lati (notevoli), l'angolo β in gradi.
// Livello 2: dato un cateto e β, l'ipotenusa o l'altro cateto (anche con β in radianti).
// Livello 3: l'area, dati un lato e β (due passi: il lato che manca, poi base per altezza diviso 2).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO           la funzione sbagliata: il coseno con il cateto opposto (o il seno con
//                              l'adiacente, la tangente al posto dell'una o dell'altra); per l'angolo, il
//                              complementare;
//   ALG.COEFFICIENTE_INVERTITO dividere invece di moltiplicare, o il contrario (b = a / sin β);
//   TRIG.GRADI_RADIANTI        l'angolo senza il simbolo del grado (30 invece di 30°).
//
// Verifica: si ricostruiscono in virgola mobile i tre lati dall'angolo e dal lato noto (con Math.sin,
// Math.cos), si controlla Pitagora e si confronta la grandezza chiesta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, smallNumbers, surdExpr, surdLatex, type Angle } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A12.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Side = "a" | "b" | "c";
type Ratio = "sin" | "cos" | "tan";

interface Model {
  /** β come multiplo di π (1/6, 1/4, 1/3). */
  readonly beta: Angle;
  /** Il lato noto e la sua misura (intera). */
  readonly known: Side;
  readonly value: number;
  /** Che cosa si chiede: un lato, l'angolo (dati due lati) o l'area. */
  readonly wanted: Side | "angle" | "area";
  /** Per l'angolo: il secondo lato noto. */
  readonly second: Side;
  readonly inDegrees: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const BETAS: readonly Angle[] = [R(1, 6), R(1, 4), R(1, 3)];

function buildLevel1(rng: Rng_): Model {
  const beta = rng.pick(BETAS);
  if (rng.bool(0.6)) return { beta, known: "a", value: rng.int(2, 30), wanted: rng.pick(["b", "c"] as const), second: "a", inDegrees: true };
  const [known, second] = rng.pick([["a", "b"], ["a", "c"], ["b", "c"]] as const);
  return { beta, known, value: rng.int(2, 20), wanted: "angle", second, inDegrees: true };
}

function buildLevel2(rng: Rng_): Model {
  const known = rng.pick(["b", "c"] as const);
  const wanted = rng.pick((["a", "b", "c"] as const).filter((side) => side !== known));
  return { beta: rng.pick(BETAS), known, value: rng.int(2, 30), wanted, second: "a", inDegrees: rng.bool(0.7) };
}

function buildLevel3(rng: Rng_): Model {
  return { beta: rng.pick(BETAS), known: rng.pick(["a", "b", "c"] as const), value: rng.int(2, 20), wanted: "area", second: "a", inDegrees: rng.bool(0.7) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongAnswers(model);
    const clean = [correctExpr(model), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 1200));
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const trig = (f: Ratio, beta: Angle): Surd => exactTrig(f, beta) as Surd;

/** Il fattore che porta dall'ipotenusa a ogni lato: a = 1·a, b = sin β·a, c = cos β·a. */
function factor(side: Side, beta: Angle): Surd {
  return side === "a" ? Surd.ONE : side === "b" ? trig("sin", beta) : trig("cos", beta);
}

/** Tutti i lati esatti del triangolo, dal lato noto. */
function sides(model: Model): Record<Side, Surd> {
  const a = Surd.from(R(model.value)).div(factor(model.known, model.beta));
  return { a, b: a.mul(trig("sin", model.beta)), c: a.mul(trig("cos", model.beta)) };
}

function correctValue(model: Model): Surd | null {
  const all = sides(model);
  if (model.wanted === "angle") return null;
  if (model.wanted === "area") return all.b.mul(all.c).div(2);
  return all[model.wanted];
}

/** Il secondo lato noto (per l'angolo) è intero? Si sceglie il triangolo con il primo lato intero. */
function correctExpr(model: Model): Expr {
  if (model.wanted === "angle") return degrees(num(model.beta.mul(180)));
  return surdExpr(correctValue(model) as Surd);
}

/**
 * Il lato «to» ricavato dal lato «from» con una funzione di β, moltiplicando o dividendo: la formula giusta
 * e quelle sbagliate nascono tutte così.
 */
function viaRatio(fromValue: Surd, ratio: Ratio, beta: Angle, multiply: boolean): Surd {
  return multiply ? fromValue.mul(trig(ratio, beta)) : fromValue.div(trig(ratio, beta));
}

/** Le formule (rapporto, moltiplica?) che portano da un lato all'altro: quella giusta. */
function rightFormula(from: Side, to: Side): { ratio: Ratio; multiply: boolean } {
  const key = `${from}${to}`;
  switch (key) {
    case "ab":
      return { ratio: "sin", multiply: true };
    case "ac":
      return { ratio: "cos", multiply: true };
    case "ba":
      return { ratio: "sin", multiply: false };
    case "ca":
      return { ratio: "cos", multiply: false };
    case "cb":
      return { ratio: "tan", multiply: true };
    default:
      return { ratio: "tan", multiply: false };
  }
}

/** I valori sbagliati del lato «to», con il codice: altra funzione, oppure operazione capovolta. */
function sideMistakes(model: Model, to: Side): { error: ErrorCode; value: Surd }[] {
  const from = model.known;
  const given = Surd.from(R(model.value));
  const right = rightFormula(from, to);
  const out: { error: ErrorCode; value: Surd }[] = [{ error: "ALG.COEFFICIENTE_INVERTITO", value: viaRatio(given, right.ratio, model.beta, !right.multiply) }];
  for (const ratio of ["sin", "cos", "tan"] as const) if (ratio !== right.ratio) out.push({ error: "TRIG.SENO_COSENO", value: viaRatio(given, ratio, model.beta, right.multiply) });
  return out;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const candidates: ExpectedWrong<Expr>[] = [];
  if (model.wanted === "angle") {
    const d = model.beta.mul(180);
    candidates.push({ error: "TRIG.SENO_COSENO", value: degrees(num(R(90).sub(d))) });
    candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(d) });
  } else if (model.wanted === "area") {
    const all = sides(model);
    // Il lato che manca sbagliato, poi l'area con quello.
    const missing = (["b", "c"] as const).filter((side) => side !== model.known);
    for (const side of missing) {
      const other = side === "b" ? all.c : all.b;
      for (const mistake of sideMistakes(model, side)) candidates.push({ error: mistake.error, value: surdExpr(mistake.value.mul(other).div(2)) });
    }
    if (model.known === "a") {
      // Dall'ipotenusa servono tutti e due i cateti: lo scambio di seno e coseno nel secondo.
      candidates.push({ error: "TRIG.SENO_COSENO", value: surdExpr(all.b.mul(all.b).div(2)) });
      candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: surdExpr(all.a.div(trig("sin", model.beta)).mul(all.c).div(2)) });
    }
  } else {
    for (const mistake of sideMistakes(model, model.wanted)) candidates.push({ error: mistake.error, value: surdExpr(mistake.value) });
  }
  return distinctWrongExpressions(correctExpr(model), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const NAME: Readonly<Record<Side, string>> = { a: "l'ipotenusa $a$", b: "il cateto $b$, opposto a $\\beta$", c: "il cateto $c$, adiacente a $\\beta$" };
const SHORT: Readonly<Record<Side, string>> = { a: "l'ipotenusa", b: "il cateto opposto a $\\beta$", c: "il cateto adiacente a $\\beta$" };

function sideValueLatex(model: Model, side: Side): string {
  return surdLatex(sides(model)[side]);
}

function promptOf(model: Model): string {
  const intro = "In un triangolo rettangolo $a$ è l'ipotenusa, $b$ il cateto opposto all'angolo acuto $\\beta$ e $c$ il cateto adiacente.";
  const beta = toLatex(angleExpr(model.beta, model.inDegrees));
  if (model.wanted === "angle") return `${intro} Sai che $${model.known} = ${sideValueLatex(model, model.known)}$ e $${model.second} = ${sideValueLatex(model, model.second)}$. Quanto misura $\\beta$ in gradi?`;
  const given = `Sai che $${model.known} = ${model.value}$ e $\\beta = ${beta}$.`;
  if (model.wanted === "area") return `${intro} ${given} Calcola l'area del triangolo, in forma esatta.`;
  return `${intro} ${given} Quanto è lungo ${NAME[model.wanted]}? Scrivi il valore esatto.`;
}

function formulaLatex(from: Side, to: Side, beta: string): string {
  const { ratio, multiply } = rightFormula(from, to);
  return multiply ? `${to} = ${from}\\${ratio} ${beta}` : `${to} = \\frac{${from}}{\\${ratio} ${beta}}`;
}

function stepsOf(model: Model): SolutionStep[] {
  const beta = toLatex(angleExpr(model.beta, model.inDegrees));
  const all = sides(model);
  if (model.wanted === "angle") {
    const pair = `${model.known}${model.second}`;
    const ratio: Ratio = pair === "bc" ? "tan" : pair === "ab" ? "sin" : "cos";
    const fraction = ratio === "tan" ? `\\frac{b}{c}` : ratio === "sin" ? `\\frac{b}{a}` : `\\frac{c}{a}`;
    const value = trig(ratio, model.beta);
    return [
      step(`**Quale funzione.** ${ratio === "tan" ? "Con i due cateti serve la tangente (opposto su adiacente)" : ratio === "sin" ? "Con il cateto opposto e l'ipotenusa serve il seno" : "Con il cateto adiacente e l'ipotenusa serve il coseno"}: $\\${ratio}\\beta = ${fraction} = ${surdLatex(value)}$.`),
      step(`**L'angolo.** $\\beta$ è acuto e il valore è notevole: $\\beta = ${toLatex(degrees(num(model.beta.mul(180))))}$.`),
    ];
  }
  if (model.wanted === "area") {
    const missing = model.known === "a" ? (["b", "c"] as const) : ([model.known === "b" ? "c" : "b"] as const);
    const steps = missing.map((side) => step(`**${side === "b" ? "Il cateto opposto" : "Il cateto adiacente"}.** $${formulaLatex(model.known, side, beta)}$, quindi $${side} = ${surdLatex(all[side])}$.`));
    steps.push(step(`**L'area.** I cateti sono base e altezza.`, `\\text{Area} = \\frac{b \\cdot c}{2} = \\frac{${surdLatex(all.b)} \\cdot ${surdLatex(all.c)}}{2} = ${surdLatex(correctValue(model) as Surd)}`));
    return steps;
  }
  return [
    step(`**Quale formula.** Conosci ${SHORT[model.known]} e cerchi ${SHORT[model.wanted]}: il seno va con il cateto opposto, il coseno con l'adiacente, la tangente tra i cateti.`, formulaLatex(model.known, model.wanted, beta)),
    step(`**Il conto.** Con $\\${rightFormula(model.known, model.wanted).ratio} ${beta} = ${surdLatex(trig(rightFormula(model.known, model.wanted).ratio, model.beta))}$: $${model.wanted} = ${surdLatex(correctValue(model) as Surd)}$.`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctExpr(model), wrong: wrongAnswers(model), mode: exact, ...(model.wanted === "angle" ? { form: ["degrees" as const] } : {}) },
    steps: stepsOf(model),
    hints: [
      "Disegna il triangolo: il cateto che ti serve tocca il vertice di $\\beta$ (adiacente) oppure no (opposto)?",
      model.wanted === "angle" ? "Fai il rapporto dei due lati noti: è il seno, il coseno o la tangente di $\\beta$." : "Seno = opposto / ipotenusa, coseno = adiacente / ipotenusa, tangente = opposto / adiacente: ricava il lato che manca.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const t = model.beta.toNumber() * Math.PI;
  const k = model.known === "a" ? 1 : model.known === "b" ? Math.sin(t) : Math.cos(t);
  const a = model.value / k;
  const b = a * Math.sin(t);
  const c = a * Math.cos(t);
  if (Math.abs(a * a - b * b - c * c) > 1e-9) return false;
  const answer = evaluate(exercise.answer.correct);
  // L'angolo: il motore vale 30° = π/6; dai due lati noti si ricava con l'arcotangente.
  if (model.wanted === "angle") return Math.abs(answer - Math.atan2(b, c)) < 1e-9;
  const expected = model.wanted === "area" ? (b * c) / 2 : model.wanted === "a" ? a : model.wanted === "b" ? b : c;
  return Math.abs(answer - expected) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A12",
  lesson: "V1.M10.L12",
  title: "Triangoli rettangoli",
  levels: [1, 2, 3],
  errors: ["TRIG.SENO_COSENO", "ALG.COEFFICIENTE_INVERTITO", "TRIG.GRADI_RADIANTI"],
  limits: { maxInteger: 1200, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
