// V1.M10.A03.g1 — Tangente degli angoli notevoli; relazioni tra seno, coseno e tangente (risposta: un
// numero esatto).
//
// Costruzione all'indietro: si sceglie prima il punto P della circonferenza goniometrica (un angolo
// notevole, oppure il valore noto di una funzione e il quadrante); la risposta è la funzione chiesta in P,
// con tan α = sin α / cos α e 1 + tan²α = 1 / cos²α (lezione V1.M10.L03).
//
// Livello 1: tangente di π/6, π/3 e degli angoli opposti di mezzo giro (7π/6, 4π/3), in gradi o radianti;
//            oppure dato sin α o cos α = p/q nel I quadrante, la tangente.
// Livello 2: dato sin α o cos α e il quadrante, la tangente; dato tan α = p/q (o intero) e il quadrante,
//            il coseno o il seno.
// Livello 3: valori con la radice (tan α = √3/2, cos α = −√5/3) e il quadrante scritto come intervallo.
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO       la frazione capovolta (coseno su seno), oppure la funzione sbagliata tra seno e
//                          coseno quando si parte dalla tangente;
//   TRIG.SEGNO_QUADRANTE   il segno del coseno (o della tangente) non letto dal quadrante;
//   ALG.RADICE_SOMMA       √(1 − a²) scritta 1 − |a|, oppure √(1 + t²) scritta 1 + |t|.
//
// Verifica: si ricostruisce α in virgola mobile (dalla funzione nota e dal quadrante, o dall'angolo) e si
// calcola la funzione chiesta con Math.sin, Math.cos, Math.tan.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, radians, smallNumbers, surdExpr, surdLatex, trigOf, type Angle, type TrigFunction } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A03.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type SinCos = "sin" | "cos";
type Quadrant = 1 | 2 | 3 | 4;
type Interval = "no" | "radians" | "degrees";

type Model =
  /** La tangente di un angolo notevole. */
  | { readonly kind: "table"; readonly r: Angle; readonly inDegrees: boolean }
  /** Dato sin α o cos α nel quadrante q, la tangente. */
  | { readonly kind: "toTan"; readonly given: SinCos; readonly value: Surd; readonly q: Quadrant; readonly interval: Interval }
  /** Dato tan α = t nel quadrante q, il seno o il coseno. */
  | { readonly kind: "fromTan"; readonly want: SinCos; readonly t: Surd; readonly q: Quadrant; readonly interval: Interval };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Il segno di seno, coseno e tangente nei quattro quadranti. */
const SIGN: Readonly<Record<TrigFunction, readonly [number, number, number, number]>> = {
  cos: [1, -1, -1, 1],
  sin: [1, 1, -1, -1],
  tan: [1, -1, 1, -1],
};
const signIn = (f: TrigFunction, q: Quadrant): number => SIGN[f][q - 1] as number;

const TABLE_ANGLES: readonly Angle[] = [R(1, 6), R(1, 3), R(7, 6), R(4, 3), R(5, 6), R(2, 3), R(11, 6), R(5, 3)];

/** Le frazioni ridotte p/q con 0 < p < q ≤ maxQ, tutte con lo stesso peso. */
function fractionsUpTo(maxQ: number): readonly Rational[] {
  const list: Rational[] = [];
  for (let q = 2; q <= maxQ; q++) for (let p = 1; p < q; p++) if (R(p, q).d === BigInt(q)) list.push(R(p, q));
  return list;
}
const FRACTIONS_12 = fractionsUpTo(12);
const FRACTIONS_15 = fractionsUpTo(15);

function fractionValue(rng: Rng_, maxQ: 12 | 15): Rational {
  return rng.pick(maxQ === 12 ? FRACTIONS_12 : FRACTIONS_15);
}

/** Un valore di tangente: intero, frazione, o dalle terne (3/4, 5/12, 8/15). */
function tangentValue(rng: Rng_): Rational {
  const form = rng.pick(["integer", "fraction", "fraction", "triple"] as const);
  switch (form) {
    case "integer":
      return R(rng.int(1, 7));
    case "fraction":
      for (;;) {
        const value = R(rng.int(1, 9), rng.int(2, 9));
        if (!value.isInteger()) return value;
      }
    case "triple": {
      const [p, q] = rng.pick([[3, 4], [4, 3], [5, 12], [12, 5], [8, 15], [15, 8], [7, 24], [20, 21]] as const);
      return R(p, q);
    }
  }
}

function buildLevel1(rng: Rng_): Model {
  if (rng.bool(0.15)) return { kind: "table", r: rng.pick(TABLE_ANGLES.slice(0, 4)), inDegrees: rng.bool() };
  return { kind: "toTan", given: rng.pick(["sin", "cos"] as const), value: Surd.from(fractionValue(rng, 15)), q: 1, interval: "no" };
}

function buildLevel2(rng: Rng_): Model {
  const q = rng.pick([1, 2, 3, 4] as const);
  if (rng.bool(0.15)) return { kind: "table", r: rng.pick(TABLE_ANGLES), inDegrees: rng.bool() };
  if (rng.bool()) {
    const given = rng.pick(["sin", "cos"] as const);
    return { kind: "toTan", given, value: Surd.from(fractionValue(rng, 12).mul(signIn(given, q))), q, interval: "no" };
  }
  return { kind: "fromTan", want: rng.pick(["sin", "cos"] as const), t: Surd.from(tangentValue(rng).mul(signIn("tan", q))), q, interval: "no" };
}

/** Un valore √m/d con m non quadrato. */
function surdValue(rng: Rng_, below1: boolean): Surd {
  for (;;) {
    const d = rng.int(2, 6);
    const m = rng.int(2, below1 ? d * d - 1 : 4 * d * d);
    if (!Number.isInteger(Math.sqrt(m))) return Surd.sqrt(m).div(d);
  }
}

function buildLevel3(rng: Rng_): Model {
  const q = rng.pick([1, 2, 3, 4] as const);
  const interval = rng.pick(["radians", "radians", "degrees"] as const);
  if (rng.bool()) {
    const given = rng.pick(["sin", "cos"] as const);
    return { kind: "toTan", given, value: surdValue(rng, true).mul(signIn(given, q)), q, interval };
  }
  const t = rng.bool(0.4) ? Surd.sqrt(rng.pick([2, 3, 5, 6, 7])) : surdValue(rng, false);
  return { kind: "fromTan", want: rng.pick(["sin", "cos"] as const), t: t.mul(signIn("tan", q)), q, interval };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongAnswers(model);
    const clean = [surdExpr(correctValue(model)), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 200));
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

const other = (f: SinCos): SinCos => (f === "sin" ? "cos" : "sin");
const abs = (value: Surd): Surd => (value.sign() < 0 ? value.neg() : value);

/** |√(1 − a²)|. */
const complementAbs = (value: Surd): Surd => Surd.sqrt(Rational.ONE.sub(value.mul(value).toRational()));

/** |cos α| = 1/√(1 + t²). */
const cosineFromTan = (t: Surd): Surd => Surd.sqrt(Rational.ONE.div(Rational.ONE.add(t.mul(t).toRational())));

/** Seno e coseno del punto, a partire dal modello (con i segni del quadrante). */
function sineCosine(model: Exclude<Model, { kind: "table" }>): { readonly sin: Surd; readonly cos: Surd } {
  if (model.kind === "toTan") {
    const missing = complementAbs(model.value).mul(signIn(other(model.given), model.q));
    return model.given === "sin" ? { sin: model.value, cos: missing } : { sin: missing, cos: model.value };
  }
  const cos = cosineFromTan(model.t).mul(signIn("cos", model.q));
  return { sin: model.t.mul(cos), cos };
}

function correctValue(model: Model): Surd {
  if (model.kind === "table") return exactTrig("tan", model.r) as Surd;
  const { sin, cos } = sineCosine(model);
  return model.kind === "toTan" ? sin.div(cos) : model.want === "sin" ? sin : cos;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const correct = correctValue(model);
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const add = (error: ErrorCode, value: Surd | null): void => {
    candidates.push(value === null || value.isZero() ? null : { error, value: surdExpr(value) });
  };
  switch (model.kind) {
    case "table":
      add("TRIG.SENO_COSENO", correct.inv());
      add("TRIG.SEGNO_QUADRANTE", correct.neg());
      break;
    case "toTan": {
      add("TRIG.SEGNO_QUADRANTE", correct.neg());
      add("TRIG.SENO_COSENO", correct.inv());
      // √(1 − a²) scritta 1 − |a|: l'altra funzione sbagliata, con il segno giusto.
      const wrongOther = Surd.ONE.sub(abs(model.value)).mul(signIn(other(model.given), model.q));
      add("ALG.RADICE_SOMMA", model.given === "sin" ? model.value.div(wrongOther) : wrongOther.div(model.value));
      break;
    }
    case "fromTan": {
      add("TRIG.SEGNO_QUADRANTE", correct.neg());
      const { sin, cos } = sineCosine(model);
      add("TRIG.SENO_COSENO", model.want === "sin" ? cos : sin);
      // √(1 + t²) scritta 1 + |t|.
      const wrongCos = Surd.ONE.div(Surd.ONE.add(abs(model.t))).mul(signIn("cos", model.q));
      add("ALG.RADICE_SOMMA", model.want === "cos" ? wrongCos : model.t.mul(wrongCos));
      break;
    }
  }
  return distinctWrongExpressions(surdExpr(correct), candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const ROMAN = ["I", "II", "III", "IV"] as const;
const ofAlpha = (f: TrigFunction): string => `\\${f}\\alpha`;
const NAME: Readonly<Record<TrigFunction, string>> = { sin: "il seno", cos: "il coseno", tan: "la tangente" };

function intervalLatex(q: Quadrant, inDegrees: boolean): string {
  return `${toLatex(angleExpr(R(q - 1, 2), inDegrees))} < \\alpha < ${toLatex(angleExpr(R(q, 2), inDegrees))}`;
}

function whereText(q: Quadrant, interval: Interval): string {
  return interval === "no" ? `$\\alpha$ è nel ${ROMAN[q - 1]} quadrante` : `$${intervalLatex(q, interval === "degrees")}$: $\\alpha$ è nel ${ROMAN[q - 1]} quadrante`;
}

/** Tra parentesi, tranne gli interi positivi (per le potenze e i prodotti). */
const paren = (value: Surd): string => (value.isRational() && value.toRational().isInteger() && value.sign() >= 0 ? surdLatex(value) : `\\left(${surdLatex(value)}\\right)`);

function stepsOf(model: Model): SolutionStep[] {
  if (model.kind === "table") {
    const angle = toLatex(angleExpr(model.r, model.inDegrees));
    const sin = exactTrig("sin", model.r) as Surd;
    const cos = exactTrig("cos", model.r) as Surd;
    return [
      step(`**Seno e coseno.** Dalla tabella e dal quadrante: $\\sin ${angle} = ${surdLatex(sin)}$ e $\\cos ${angle} = ${surdLatex(cos)}$.`),
      step(`**Il rapporto.** La tangente è seno diviso coseno (non il contrario).`, `\\tan ${angle} = \\frac{${surdLatex(sin)}}{${surdLatex(cos)}} = ${surdLatex(correctValue(model))}`),
    ];
  }
  const { sin, cos } = sineCosine(model);
  const where = whereText(model.q, model.interval);
  if (model.kind === "toTan") {
    const f = other(model.given);
    const missing = f === "sin" ? sin : cos;
    return [
      step(`**Passo 1.** Con la relazione fondamentale: $\\${f}^{2}\\alpha = 1 - ${paren(model.value)}^{2} = ${toLatex(num(missing.mul(missing).toRational()))}$, quindi $${ofAlpha(f)} = \\pm${surdLatex(abs(missing))}$.`),
      step(`**Passo 2.** ${where.charAt(0).toUpperCase() + where.slice(1)}, dove ${NAME[f]} è ${signIn(f, model.q) > 0 ? "positivo" : "negativo"}: $${ofAlpha(f)} = ${surdLatex(missing)}$.`),
      step(`**Passo 3.** La tangente è seno diviso coseno.`, `\\tan\\alpha = \\frac{${surdLatex(sin)}}{${surdLatex(cos)}} = ${surdLatex(correctValue(model))}`),
    ];
  }
  const square = cos.mul(cos).toRational();
  const steps = [
    step(`**Passo 1.** Da $1 + \\tan^2\\alpha = \\dfrac{1}{\\cos^2\\alpha}$: $\\cos^2\\alpha = \\dfrac{1}{1 + ${paren(model.t)}^{2}} = ${toLatex(num(square))}$, quindi $\\cos\\alpha = \\pm${surdLatex(abs(cos))}$.`),
    step(`**Passo 2.** ${where.charAt(0).toUpperCase() + where.slice(1)}, dove il coseno è ${signIn("cos", model.q) > 0 ? "positivo" : "negativo"}: $\\cos\\alpha = ${surdLatex(cos)}$.`),
  ];
  if (model.want === "sin") steps.push(step(`**Passo 3.** $\\sin\\alpha = \\tan\\alpha \\cdot \\cos\\alpha$.`, `\\sin\\alpha = ${paren(model.t)} \\cdot ${paren(cos)} = ${surdLatex(sin)}`));
  return steps;
}

function promptOf(model: Model): string {
  if (model.kind === "table") return `Calcola $${toLatex(trigOf("tan", angleExpr(model.r, model.inDegrees)))}$. Scrivi il valore esatto.`;
  const where = model.interval === "no" ? `che $\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante` : `che $${intervalLatex(model.q, model.interval === "degrees")}$`;
  const given = model.kind === "toTan" ? `${ofAlpha(model.given)} = ${surdLatex(model.value)}` : `\\tan\\alpha = ${surdLatex(model.t)}`;
  const want = model.kind === "toTan" ? "tan" : model.want;
  return `Sai che $${given}$ e ${where}. Calcola $${ofAlpha(want)}$ in forma esatta.`;
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: surdExpr(correctValue(model)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints:
      model.kind === "table"
        ? ["Che cos'è la tangente, in termini di seno e coseno?", "Trova seno e coseno dell'angolo (con i segni del quadrante) e dividi il seno per il coseno."]
        : model.kind === "toTan"
          ? ["Per la tangente servono seno e coseno: quale dei due manca?", "Trova la funzione che manca con $\\sin^2\\alpha + \\cos^2\\alpha = 1$, scegli il segno dal quadrante, poi dividi il seno per il coseno."]
          : ["Quale relazione lega la tangente al coseno?", "Usa $1 + \\tan^2\\alpha = \\dfrac{1}{\\cos^2\\alpha}$ per il coseno (segno dal quadrante); il seno è $\\tan\\alpha \\cdot \\cos\\alpha$."],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** α nel quadrante q, ricostruito in virgola mobile dalla funzione nota. */
function angleFrom(f: TrigFunction, a: number, q: Quadrant): number {
  const base = f === "sin" ? Math.asin(a) : f === "cos" ? Math.acos(a) : Math.atan(a);
  const candidates = f === "sin" ? [base, Math.PI - base] : f === "cos" ? [base, -base] : [base, base + Math.PI];
  const found = candidates.find((t) => {
    const reduced = ((t % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    return reduced > ((q - 1) * Math.PI) / 2 && reduced < (q * Math.PI) / 2;
  });
  if (found === undefined) throw new Error("angolo non trovato");
  return found;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A03",
  lesson: "V1.M10.L03",
  title: "Tangente",
  levels: [1, 2, 3],
  errors: ["TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 200, maxDenominator: 200 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const answer = evaluate(exercise.answer.correct);
    let t: number;
    let want: TrigFunction;
    if (model.kind === "table") {
      t = evaluate(radians(model.r));
      want = "tan";
    } else if (model.kind === "toTan") {
      t = angleFrom(model.given, model.value.toNumber(), model.q);
      want = "tan";
    } else {
      t = angleFrom("tan", model.t.toNumber(), model.q);
      want = model.want;
    }
    const value = want === "sin" ? Math.sin(t) : want === "cos" ? Math.cos(t) : Math.tan(t);
    return Math.abs(value - answer) < 1e-9;
  },
});
