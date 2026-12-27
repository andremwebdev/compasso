// V1.M10.A05.g1 — Valori di arcoseno, arcocoseno, arcotangente (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie prima l'angolo risultato dentro l'intervallo della funzione inversa
// (arcoseno e arcotangente in [−π/2; π/2], arcocoseno in [0; π]); il numero del testo è il seno, il coseno
// o la tangente di quell'angolo (lezione V1.M10.L05).
//
// Livello 1: un valore notevole, anche negativo (arcsin(−1/2) = −π/6), in radianti o in gradi; oppure la
//            somma di due valori con numeri positivi (arcsin(1/2) + arccos(1/2)).
// Livello 2: somme e differenze di due valori con numeri anche negativi; un valore in gradi.
// Livello 3: composizioni: arcsin(sin θ), arccos(cos θ), arctan(tan θ) con θ fuori dall'intervallo, e
//            cos(arcsin a), sin(arccos a) con a = ±p/q.
//
// Errori tipici, rifatti sui numeri:
//   TRIG.INVERSA_INTERVALLO  un angolo con lo stesso seno (coseno, tangente) ma fuori dall'intervallo:
//                            arcsin(−1/2) = 7π/6 o 11π/6, arccos(1/2) = −π/3, arcsin(sin 5π/6) = 5π/6;
//   TRIG.SENO_COSENO         l'inversa dell'altra funzione (arccos al posto di arcsin; per l'arcotangente
//                            la frazione capovolta), oppure il numero dato ripetuto come seno o coseno;
//   TRIG.SEGNO_QUADRANTE     il segno perso: arcsin(−1/2) = π/6, arccos(−1/2) = π/3, cos(arcsin a) < 0;
//   TRIG.GRADI_RADIANTI      il numero dei gradi dove si chiedono i radianti (30 al posto di π/6), oppure π rimasto
//                            nella conversione (30π al posto di 30°: 30 da solo è giusto, i gradi sono nel testo);
//   ALG.RADICE_SOMMA         √(1 − a²) scritta 1 − |a|.
//
// Verifica: il testo è un'espressione del motore (arcsin, arccos, arctan, sin, cos, tan), che si calcola in
// virgola mobile e si confronta con la risposta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, evaluate, fn, mul, num, pi, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, degreesExpr, degreeValue, exactTrig, radians, surdExpr, surdLatex, trigOf, type Angle, type TrigFunction } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A05.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type ArcName = "arcsin" | "arccos" | "arctan";

/** arcF(f(r)) = r, con r nell'intervallo di arcF. */
interface Term {
  readonly f: TrigFunction;
  readonly r: Angle;
}

type Model =
  | { readonly kind: "single"; readonly term: Term; readonly inDegrees: boolean }
  /** first + sign·second. */
  | { readonly kind: "sum"; readonly first: Term; readonly second: Term; readonly sign: 1 | -1 }
  /** arcF(F(θ)): il risultato è r, θ un angolo con lo stesso valore fuori dall'intervallo. */
  | { readonly kind: "undo"; readonly f: TrigFunction; readonly theta: Angle }
  /** outer(arcF(a)): cos(arcsin a) oppure sin(arccos a). */
  | { readonly kind: "compose"; readonly f: "sin" | "cos"; readonly a: Rational };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const ARC: Readonly<Record<TrigFunction, ArcName>> = { sin: "arcsin", cos: "arccos", tan: "arctan" };

/** I risultati notevoli di ogni funzione inversa, dentro il suo intervallo. */
const RESULTS: Readonly<Record<TrigFunction, readonly Angle[]>> = {
  sin: [R(-1, 2), R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2)],
  cos: [R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(2, 3), R(3, 4), R(5, 6), R(1)],
  tan: [R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3)],
};

/** I risultati con il numero del testo positivo (o nullo). */
const nonNegative = (f: TrigFunction): readonly Angle[] => RESULTS[f].filter((r) => (exactTrig(f, r) as Surd).sign() >= 0);

function pickTerm(rng: Rng_, positive: boolean): Term {
  const f = rng.pick(["sin", "sin", "cos", "cos", "tan"] as const);
  return { f, r: rng.pick(positive ? nonNegative(f) : RESULTS[f]) };
}

function buildLevel1(rng: Rng_): Model {
  if (rng.bool(0.45)) return { kind: "single", term: pickTerm(rng, false), inDegrees: rng.bool(0.3) };
  return { kind: "sum", first: pickTerm(rng, true), second: pickTerm(rng, true), sign: 1 };
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool(0.25)) return { kind: "single", term: pickTerm(rng, false), inDegrees: true };
  return { kind: "sum", first: pickTerm(rng, false), second: pickTerm(rng, false), sign: rng.pick([1, -1] as const) };
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.55)) {
    const f = rng.pick(["sin", "cos", "tan"] as const);
    // θ: un angolo notevole fuori dall'intervallo della funzione inversa (II o III quadrante per il seno,
    // negativo o oltre π per il coseno, oltre mezzo giro per la tangente).
    for (;;) {
      const theta = R(rng.intExcept(-12, 23, [0]), rng.pick([3, 4, 6]));
      if (inRange(f, theta) || theta.d === 1n || exactTrig(f, theta) === null) continue;
      return { kind: "undo", f, theta };
    }
  }
  for (;;) {
    const q = rng.int(3, 13);
    const p = rng.int(1, q - 1);
    if (R(p, q).d !== BigInt(q)) continue;
    return { kind: "compose", f: rng.pick(["sin", "cos"] as const), a: R(p * rng.pick([1, -1]), q) };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model, true).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** Vero se r sta nell'intervallo dei risultati della funzione inversa. */
function inRange(f: TrigFunction, r: Angle): boolean {
  if (f === "cos") return r.sign() >= 0 && r.cmp(1) <= 0;
  const half = R(1, 2);
  return f === "sin" ? r.abs().cmp(half) <= 0 : r.abs().cmp(half) < 0;
}

/** Il risultato principale di arcF(F(θ)): l'angolo dell'intervallo con lo stesso valore. */
function principal(f: TrigFunction, theta: Angle): Angle {
  const value = exactTrig(f, theta) as Surd;
  const found = RESULTS[f].find((r) => (exactTrig(f, r) as Surd).eq(value));
  if (!found) throw new Error("principal: valore non notevole");
  return found;
}

/** |√(1 − a²)|. */
const complementAbs = (a: Rational): Surd => Surd.sqrt(Rational.ONE.sub(a.mul(a)));

/** Il valore giusto, come angolo (multiplo di π) o come numero con le radici. */
function correctExpr(model: Model): Expr {
  switch (model.kind) {
    case "single":
      return angleExpr(model.term.r, model.inDegrees);
    case "sum":
      return radians(model.first.r.add(model.second.r.mul(model.sign)));
    case "undo":
      return radians(principal(model.f, model.theta));
    case "compose":
      return surdExpr(complementAbs(model.a));
  }
}

/**
 * Gli angoli sbagliati per un singolo arcF(v), con l'errore che li produce. Con `choosing` manca l'arcocoseno preso
 * nell'altro mezzo giro (7π/6 per 5π/6: D03-20), arrivato dopo: quelle sbagliate decidono quali numeri vanno bene, e gli
 * esercizi già usciti devono restare quelli.
 */
function termMistakes(term: Term, choosing: boolean): { readonly error: ErrorCode; readonly r: Angle }[] {
  const value = exactTrig(term.f, term.r) as Surd;
  const out: { error: ErrorCode; r: Angle }[] = [];
  // Un angolo con lo stesso valore, fuori dall'intervallo.
  if (term.f === "sin") out.push({ error: "TRIG.INVERSA_INTERVALLO", r: R(1).sub(term.r) });
  if (term.f === "sin" && term.r.sign() < 0) out.push({ error: "TRIG.INVERSA_INTERVALLO", r: term.r.add(2) });
  if (term.f === "cos" && !choosing && !term.r.isZero()) out.push({ error: "TRIG.INVERSA_INTERVALLO", r: R(2).sub(term.r) });
  if (term.f === "cos" && !term.r.isZero()) out.push({ error: "TRIG.INVERSA_INTERVALLO", r: term.r.neg() });
  if (term.f === "tan" && term.r.sign() < 0) out.push({ error: "TRIG.INVERSA_INTERVALLO", r: term.r.add(1) });
  // Il segno perso: l'angolo del numero positivo.
  if (value.sign() < 0) {
    const positive = RESULTS[term.f].find((r) => (exactTrig(term.f, r) as Surd).eq(value.neg()));
    if (positive) out.push({ error: "TRIG.SEGNO_QUADRANTE", r: positive });
  }
  // L'inversa dell'altra funzione (per la tangente, la frazione capovolta).
  if (term.f === "tan") {
    if (!value.isZero()) {
      const flipped = RESULTS.tan.find((r) => (exactTrig("tan", r) as Surd).eq(value.inv()));
      if (flipped) out.push({ error: "TRIG.SENO_COSENO", r: flipped });
    }
  } else {
    const otherF: TrigFunction = term.f === "sin" ? "cos" : "sin";
    const swapped = RESULTS[otherF].find((r) => (exactTrig(otherF, r) as Surd).eq(value));
    if (swapped) out.push({ error: "TRIG.SENO_COSENO", r: swapped });
  }
  return out;
}

function wrongAnswers(model: Model, choosing = false): ExpectedWrong<Expr>[] {
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  switch (model.kind) {
    case "single": {
      for (const mistake of termMistakes(model.term, choosing)) candidates.push({ error: mistake.error, value: angleExpr(mistake.r, model.inDegrees) });
      // Il numero dei gradi dove si chiedono i radianti; se si chiedono i gradi, π/6 · 180 = 30π senza dividere per π.
      const inDegrees = num(degreeValue(model.term.r));
      if (!model.term.r.isZero()) candidates.push({ error: "TRIG.GRADI_RADIANTI", value: model.inDegrees ? mul(inDegrees, pi) : inDegrees });
      break;
    }
    case "sum": {
      const total = (a: Angle, b: Angle): Expr => radians(a.add(b.mul(model.sign)));
      for (const mistake of termMistakes(model.first, choosing)) candidates.push({ error: mistake.error, value: total(mistake.r, model.second.r) });
      for (const mistake of termMistakes(model.second, choosing)) candidates.push({ error: mistake.error, value: total(model.first.r, mistake.r) });
      break;
    }
    case "undo": {
      const r = principal(model.f, model.theta);
      candidates.push({ error: "TRIG.INVERSA_INTERVALLO", value: radians(model.theta) });
      for (const mistake of termMistakes({ f: model.f, r }, choosing)) candidates.push({ error: mistake.error, value: radians(mistake.r) });
      if (!r.isZero()) candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(degreeValue(r)) });
      break;
    }
    case "compose": {
      const c = complementAbs(model.a);
      candidates.push({ error: "TRIG.SEGNO_QUADRANTE", value: surdExpr(c.neg()) });
      candidates.push({ error: "TRIG.SENO_COSENO", value: num(model.a) });
      candidates.push({ error: "ALG.RADICE_SOMMA", value: num(Rational.ONE.sub(model.a.abs())) });
      break;
    }
  }
  return distinctWrongExpressions(correctExpr(model), candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const arcOf = (f: TrigFunction, value: Expr): Expr => fn(ARC[f], value);
const termExpr = (term: Term): Expr => arcOf(term.f, surdExpr(exactTrig(term.f, term.r) as Surd));

/** L'espressione del testo (serve anche alla verifica). */
function promptExpr(model: Model): Expr {
  switch (model.kind) {
    case "single":
      return termExpr(model.term);
    case "sum":
      return model.sign > 0 ? add(termExpr(model.first), termExpr(model.second)) : sub(termExpr(model.first), termExpr(model.second));
    case "undo":
      return arcOf(model.f, trigOf(model.f, radians(model.theta)));
    case "compose":
      return trigOf(model.f, arcOf(model.f === "cos" ? "sin" : "cos", num(model.a)));
  }
}

const INTERVAL: Readonly<Record<TrigFunction, string>> = {
  sin: "\\left[-\\frac{\\pi}{2}; \\frac{\\pi}{2}\\right]",
  cos: "[0; \\pi]",
  tan: "\\left(-\\frac{\\pi}{2}; \\frac{\\pi}{2}\\right)",
};

function termStep(term: Term, label: string): SolutionStep {
  const value = exactTrig(term.f, term.r) as Surd;
  return step(`**${label}** $${toLatex(termExpr(term))}$: serve l'angolo di $${INTERVAL[term.f]}$ con ${term.f === "sin" ? "seno" : term.f === "cos" ? "coseno" : "tangente"} $${surdLatex(value)}$. È $${toLatex(radians(term.r))}$, perché $${toLatex(trigOf(term.f, radians(term.r)))} = ${surdLatex(value)}$.`);
}

function stepsOf(model: Model): SolutionStep[] {
  switch (model.kind) {
    case "single": {
      const steps = [termStep(model.term, "L'angolo giusto.")];
      if (model.inDegrees) steps.push(step(`**In gradi.** $${toLatex(radians(model.term.r))} = ${toLatex(degreesExpr(model.term.r))}$.`));
      return steps;
    }
    case "sum":
      return [
        termStep(model.first, "Primo termine."),
        termStep(model.second, "Secondo termine."),
        step(`**Il conto.**`, `${toLatex(radians(model.first.r))} ${model.sign > 0 ? "+" : "-"} ${model.second.r.sign() < 0 ? `\\left(${toLatex(radians(model.second.r))}\\right)` : toLatex(radians(model.second.r))} = ${toLatex(correctExpr(model))}`),
      ];
    case "undo": {
      const r = principal(model.f, model.theta);
      const value = exactTrig(model.f, model.theta) as Surd;
      return [
        step(`**Dentro.** $${toLatex(trigOf(model.f, radians(model.theta)))} = ${surdLatex(value)}$.`),
        step(`**Fuori.** $${toLatex(arcOf(model.f, surdExpr(value)))}$ è l'angolo di $${INTERVAL[model.f]}$ con quel valore: $${toLatex(radians(r))}$. Non è $${toLatex(radians(model.theta))}$, che sta fuori dall'intervallo.`),
      ];
    }
    case "compose": {
      const arc = model.f === "cos" ? "arcsin" : "arccos";
      const inner = model.f === "cos" ? "sin" : "cos";
      const where = model.f === "cos" ? `$\\arcsin$ dà un angolo di $${INTERVAL.sin}$, dove il coseno non è negativo` : `$\\arccos$ dà un angolo di $${INTERVAL.cos}$, dove il seno non è negativo`;
      return [
        step(`**Il nome.** Sia $\\alpha = \\${arc}\\left(${toLatex(num(model.a))}\\right)$: allora $\\${inner}\\alpha = ${toLatex(num(model.a))}$.`),
        step(`**Relazione fondamentale.** $\\${model.f}^{2}\\alpha = 1 - \\left(${toLatex(num(model.a))}\\right)^{2} = ${toLatex(num(Rational.ONE.sub(model.a.mul(model.a))))}$, quindi $\\${model.f}\\alpha = \\pm${surdLatex(complementAbs(model.a))}$.`),
        step(`**Il segno.** ${where}: $\\${model.f}\\alpha = ${surdLatex(complementAbs(model.a))}$.`),
      ];
    }
  }
}

function promptOf(model: Model): string {
  const expr = toLatex(promptExpr(model));
  switch (model.kind) {
    case "single":
      return model.inDegrees ? `Calcola $${expr}$ e scrivi il risultato in gradi.` : `Calcola $${expr}$ in radianti.`;
    case "sum":
    case "undo":
      return `Calcola $${expr}$ in radianti.`;
    case "compose":
      return `Calcola $${expr}$ in forma esatta.`;
  }
}

function draftOf(model: Model): ExerciseDraft {
  const degreesAnswer = model.kind === "single" && model.inDegrees;
  // «in radianti»: 90° vale quanto π/2, ma non è quello che si chiede (D03-15).
  const measure = degreesAnswer ? { form: ["degrees" as const], unit: "degrees" as const } : model.kind === "compose" ? {} : { form: ["radians" as const] };
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctExpr(model), wrong: wrongAnswers(model), mode: exact, ...measure },
    steps: stepsOf(model),
    hints:
      model.kind === "compose"
        ? ["Chiama $\\alpha$ l'angolo dentro: che cosa sai di $\\alpha$, e in quale intervallo sta?", "Con la relazione fondamentale trovi l'altra funzione a meno del segno; il segno lo dà l'intervallo della funzione inversa."]
        : [
            "In quale intervallo sta il risultato di $\\arcsin$, $\\arccos$, $\\arctan$?",
            model.kind === "undo"
              ? "Calcola prima il valore dentro, poi cerca l'angolo con quel valore dentro l'intervallo della funzione inversa."
              : "Cerca tra gli angoli notevoli quello che ha il valore dato e sta nell'intervallo; se il numero è negativo, l'intervallo ti dice il quadrante.",
          ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A05",
  lesson: "V1.M10.L05",
  title: "Funzioni goniometriche inverse",
  levels: [1, 2, 3],
  errors: ["TRIG.INVERSA_INTERVALLO", "TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "TRIG.GRADI_RADIANTI", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 360, maxDenominator: 13 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // I gradi valgono in radianti: 30° e π/6 sono lo stesso numero.
    return Math.abs(evaluate(promptExpr(model)) - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

