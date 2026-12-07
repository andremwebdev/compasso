// V1.M10.A13.g1 — Triangoli qualunque: area con il seno, teorema dei seni, teorema del coseno (risposta:
// un numero esatto, oppure un angolo in gradi).
//
// Costruzione all'indietro: si sceglie prima il triangolo, cioè gli angoli notevoli e uno o due lati interi;
// gli altri elementi seguono dalle formule della lezione V1.M10.L13, con numeri esatti con le radici (il
// seno del terzo angolo, anche di 75° o 105°, con la formula di addizione: 75° = 30° + 45°).
//
// Livello 1: l'area ½ab sin γ con γ ottuso (120°, 135°, 150°); oppure il teorema dei seni per il lato
//            opposto a un angolo dato (b = a sin β / sin α).
// Livello 2: il teorema dei seni per il lato opposto al terzo angolo (c = a sin γ / sin α, γ = 180° − α − β).
// Livello 3: il teorema del coseno per un angolo, dati i tre lati (γ di 60° o di 120°).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO           il coseno al posto del seno (nell'area, nella proporzione), o l'angolo che ha
//                              quel numero come seno;
//   TRIG.SEGNO_QUADRANTE       il segno dell'angolo ottuso perso: un'area negativa, o 60° invece di 120°;
//   ALG.COEFFICIENTE_INVERTITO la proporzione capovolta: b = a sin α / sin β;
//   TRIG.SOMMA_ARGOMENTI       sin γ = sin(α + β) scritto sin α + sin β;
//   TRIG.GRADI_RADIANTI        l'angolo senza il simbolo del grado.
//
// Verifica: si costruisce il triangolo in virgola mobile con le coordinate dei vertici (dagli angoli e da
// un lato) e si misurano direttamente lati, angoli e area.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { exactTrig, smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A13.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  /** Area con due lati e l'angolo compreso γ (in gradi). */
  | { readonly kind: "area"; readonly a: number; readonly b: number; readonly gamma: number }
  /** Teorema dei seni: dati a, α, β, il lato b (opposto a β) oppure c (opposto a γ). */
  | { readonly kind: "sines"; readonly a: number; readonly alpha: number; readonly beta: number; readonly wanted: "b" | "c" }
  /** Teorema del coseno: dati a, b, c, l'angolo γ (opposto a c). */
  | { readonly kind: "cosines"; readonly a: number; readonly b: number; readonly gamma: number };

// ───────────────────────────── i valori esatti ─────────────────────────────

/** Seno e coseno di un angolo in gradi, multiplo di 15°: i multipli di 30° e 45° dalla tabella, gli altri come somma. */
function sinCos(d: number): { readonly sin: Surd; readonly cos: Surd } {
  if (d % 30 === 0 || d % 45 === 0) return { sin: exactTrig("sin", R(d, 180)) as Surd, cos: exactTrig("cos", R(d, 180)) as Surd };
  // d = p + 45 con p multiplo di 30 (75° = 30° + 45°): formula di addizione su due angoli notevoli.
  const p = d - 45;
  const first = { sin: exactTrig("sin", R(p, 180)) as Surd, cos: exactTrig("cos", R(p, 180)) as Surd };
  const second = { sin: Surd.sqrt(2).div(2), cos: Surd.sqrt(2).div(2) };
  return { sin: first.sin.mul(second.cos).add(first.cos.mul(second.sin)), cos: first.cos.mul(second.cos).sub(first.sin.mul(second.sin)) };
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const ANGLES = [30, 45, 60, 90, 120, 135, 150];

function buildLevel1(rng: Rng_): Model {
  if (rng.bool()) {
    const a = rng.int(2, 15);
    const b = rng.int(2, 15);
    return { kind: "area", a, b, gamma: rng.pick([120, 135, 150]) };
  }
  for (;;) {
    const alpha = rng.pick(ANGLES);
    const beta = rng.pick(ANGLES);
    if (alpha + beta >= 180 || alpha === beta) continue;
    return { kind: "sines", a: rng.int(2, 20), alpha, beta, wanted: "b" };
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const alpha = rng.pick(ANGLES);
    const beta = rng.pick(ANGLES);
    if (alpha + beta >= 180) continue;
    return { kind: "sines", a: rng.int(2, 20), alpha, beta, wanted: "c" };
  }
}

function buildLevel3(rng: Rng_): Model {
  return { kind: "cosines", a: rng.int(2, 12), b: rng.int(2, 12), gamma: rng.pick([60, 120]) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (model.kind === "cosines" && model.a === model.b) continue;
    const wrong = wrongAnswers(model);
    const clean = [correctExpr(model), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 2000));
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** c² dal teorema del coseno (razionale per γ = 60° o 120°). */
const cSquared = (a: number, b: number, gamma: number): Rational => R(a * a + b * b).sub(R(2 * a * b).mul((sinCos(gamma).cos as Surd).toRational()));

/** Il terzo angolo. */
const thirdAngle = (model: { alpha: number; beta: number }): number => 180 - model.alpha - model.beta;

function correctExpr(model: Model): Expr {
  switch (model.kind) {
    case "area":
      return surdExpr(sinCos(model.gamma).sin.mul(model.a * model.b).div(2));
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      return surdExpr(sinCos(target).sin.mul(model.a).div(sinCos(model.alpha).sin));
    }
    case "cosines":
      return degrees(num(model.gamma));
  }
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const push = (error: ErrorCode, value: Surd | null): void => {
    candidates.push(value === null || value.isZero() ? null : { error, value: surdExpr(value) });
  };
  switch (model.kind) {
    case "area": {
      const { sin, cos } = sinCos(model.gamma);
      push("TRIG.SENO_COSENO", cos.mul(model.a * model.b).div(2));
      push("TRIG.SEGNO_QUADRANTE", sin.mul(model.a * model.b).div(-2));
      break;
    }
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      const sa = sinCos(model.alpha);
      const st = sinCos(target);
      push("ALG.COEFFICIENTE_INVERTITO", sa.sin.mul(model.a).div(st.sin));
      push("TRIG.SENO_COSENO", sa.cos.isZero() ? null : st.cos.mul(model.a).div(sa.cos));
      if (model.wanted === "c") push("TRIG.SOMMA_ARGOMENTI", sa.sin.add(sinCos(model.beta).sin).mul(model.a).div(sa.sin));
      break;
    }
    case "cosines":
      candidates.push({ error: "TRIG.SEGNO_QUADRANTE", value: degrees(num(180 - model.gamma)) });
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(model.gamma) });
      // L'angolo che ha come seno il valore trovato per il coseno: 1/2 → 30°, −1/2 → −30°.
      candidates.push({ error: "TRIG.SENO_COSENO", value: degrees(num(model.gamma === 60 ? 30 : -30)) });
      break;
  }
  return distinctWrongExpressions(correctExpr(model), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const deg = (d: number): string => `${d}^{\\circ}`;

function promptOf(model: Model): string {
  switch (model.kind) {
    case "area":
      return `In un triangolo due lati misurano $a = ${model.a}$ e $b = ${model.b}$, e l'angolo compreso tra loro è $\\gamma = ${deg(model.gamma)}$. Calcola l'area del triangolo, in forma esatta.`;
    case "sines":
      return `In un triangolo il lato $a = ${model.a}$ è opposto all'angolo $\\alpha = ${deg(model.alpha)}$, e l'angolo $\\beta$, opposto al lato $b$, misura $${deg(model.beta)}$. ${model.wanted === "b" ? "Quanto è lungo il lato $b$?" : "Quanto è lungo il lato $c$, opposto al terzo angolo $\\gamma$?"} Scrivi il valore esatto.`;
    case "cosines":
      return `In un triangolo i lati misurano $a = ${model.a}$, $b = ${model.b}$ e $c = ${surdLatex(Surd.sqrt(cSquared(model.a, model.b, model.gamma)))}$. Quanto misura l'angolo $\\gamma$, opposto a $c$? Scrivi la misura in gradi.`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  switch (model.kind) {
    case "area": {
      const { sin } = sinCos(model.gamma);
      return [
        step(`**Il seno.** $\\sin ${deg(model.gamma)} = \\sin ${deg(180 - model.gamma)} = ${surdLatex(sin)}$: in un triangolo il seno di un angolo ottuso è positivo.`),
        step(`**L'area.** Metà del prodotto di due lati per il seno dell'angolo compreso.`, `\\text{Area} = \\frac12 ab\\sin\\gamma = \\frac12 \\cdot ${model.a} \\cdot ${model.b} \\cdot ${surdLatex(sin)} = ${toLatex(correctExpr(model))}`),
      ];
    }
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      const steps: SolutionStep[] = [];
      if (model.wanted === "c") {
        const gamma = thirdAngle(model);
        steps.push(step(`**Il terzo angolo.** $\\gamma = 180^{\\circ} - ${deg(model.alpha)} - ${deg(model.beta)} = ${deg(gamma)}$, e $\\sin ${deg(gamma)} = ${surdLatex(sinCos(gamma).sin)}$${gamma % 30 !== 0 && gamma % 45 !== 0 ? " (formula di addizione)" : ""}.`));
      }
      const side = model.wanted;
      steps.push(step(`**Teorema dei seni.** $\\frac{a}{\\sin\\alpha} = \\frac{${side}}{\\sin${side === "b" ? "\\beta" : "\\gamma"}}$, quindi $${side} = \\frac{a\\sin${side === "b" ? "\\beta" : "\\gamma"}}{\\sin\\alpha}$.`, `${side} = \\frac{${model.a} \\cdot ${surdLatex(sinCos(target).sin)}}{${surdLatex(sinCos(model.alpha).sin)}} = ${toLatex(correctExpr(model))}`));
      return steps;
    }
    case "cosines": {
      const c2 = cSquared(model.a, model.b, model.gamma);
      const cos = (sinCos(model.gamma).cos as Surd).toRational();
      return [
        step(`**Teorema del coseno.** $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$, quindi $\\cos\\gamma = \\frac{a^2 + b^2 - c^2}{2ab}$.`, `\\cos\\gamma = \\frac{${model.a * model.a} + ${model.b * model.b} - ${toLatex(num(c2))}}{${2 * model.a * model.b}} = ${toLatex(num(cos))}`),
        step(`**L'angolo.** Tra $0^{\\circ}$ e $180^{\\circ}$ il coseno decide l'angolo senza ambiguità: ${cos.sign() < 0 ? "negativo vuol dire ottuso" : "positivo vuol dire acuto"}, $\\gamma = ${deg(model.gamma)}$.`),
      ];
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctExpr(model), wrong: wrongAnswers(model), mode: exact, ...(model.kind === "cosines" ? { form: ["degrees" as const] } : {}) },
    steps: stepsOf(model),
    hints:
      model.kind === "area"
        ? ["Quale formula dà l'area con due lati e l'angolo compreso?", "Area $= \\frac12 ab\\sin\\gamma$; il seno di un angolo ottuso è quello del suo supplementare, positivo."]
        : model.kind === "sines"
          ? ["Conosci un lato e l'angolo opposto: quale teorema li lega agli altri?", "Teorema dei seni: ogni lato diviso il seno dell'angolo opposto dà lo stesso numero. Se serve, il terzo angolo è $180^\\circ$ meno gli altri due."]
          : ["Conosci i tre lati: quale teorema dà un angolo?", "Dal teorema del coseno ricava $\\cos\\gamma = \\dfrac{a^2 + b^2 - c^2}{2ab}$; il segno dice se l'angolo è acuto o ottuso."],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il triangolo con le coordinate: C nell'origine, CA sull'asse x, CB a un angolo γ. */
function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = evaluate(exercise.answer.correct);
  const rad = (d: number): number => (d * Math.PI) / 180;
  if (model.kind === "area" || model.kind === "cosines") {
    // a = CB, b = CA.
    const A = [model.b, 0];
    const B = [model.a * Math.cos(rad(model.gamma)), model.a * Math.sin(rad(model.gamma))];
    const area = Math.abs((A[0] as number) * (B[1] as number) - (A[1] as number) * (B[0] as number)) / 2;
    if (model.kind === "area") return Math.abs(area - answer) < 1e-9;
    // L'angolo in C misurato dai lati, con il valore di c scritto nel testo.
    const c = Math.hypot((A[0] as number) - (B[0] as number), (A[1] as number) - (B[1] as number));
    const gamma = Math.acos((model.a ** 2 + model.b ** 2 - c ** 2) / (2 * model.a * model.b));
    return Math.abs(gamma - answer) < 1e-9 && Math.abs(c ** 2 - cSquared(model.a, model.b, model.gamma).toNumber()) < 1e-9;
  }
  // Teorema dei seni: B nell'origine, BC = a sull'asse x, l'angolo β in B e γ in C.
  const gamma = 180 - model.alpha - model.beta;
  const t = Math.tan(rad(model.beta));
  const u = Math.tan(rad(gamma));
  // A sta sulla retta da B con angolo β e su quella da C con angolo 180° − γ.
  let x: number;
  if (model.beta === 90) x = 0;
  else if (gamma === 90) x = model.a;
  else x = (u * model.a) / (u + t);
  const y = model.beta === 90 ? model.a * Math.tan(rad(gamma)) : x * t;
  const b = Math.hypot(x - model.a, y);
  const c = Math.hypot(x, y);
  return Math.abs((model.wanted === "b" ? b : c) - answer) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A13",
  lesson: "V1.M10.L13",
  title: "Triangoli qualunque",
  levels: [1, 2, 3],
  errors: ["TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "ALG.COEFFICIENTE_INVERTITO", "TRIG.SOMMA_ARGOMENTI", "TRIG.GRADI_RADIANTI"],
  limits: { maxInteger: 2000, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
