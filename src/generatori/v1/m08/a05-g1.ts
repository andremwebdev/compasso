// V1.M08.A05.g1 — Funzione inversa di una funzione lineare o di una funzione omografica
// (risposta: espressione di f⁻¹(x), in qualunque forma equivalente).
//
// Costruzione all'indietro: si scelgono i coefficienti di f (interi piccoli, con ad − bc ≠ 0 per la
// frazione); l'inversa si ricava con i tre passi della lezione V1.M08.L05: y = f(x), ricava x,
// rinomina. Nei passaggi c'è anche il dominio dell'inversa e il controllo con un numero.
//
// Livello 1: f(x) = mx + q.
// Livello 2: f(x) = (ax + b)/(cx + d), e f(x) = (px + q)/r.
// Livello 3: f(x) = (ax + b)/(cx + d) con numeri più grandi (anche a = 0), f(x) = (px + q)/r.
// Mai una funzione inversa di sé stessa (4 − x, (2x + 1)/(x − 2)): la risposta sarebbe il testo.
//
// Errori tipici, rifatti sui numeri:
//   FUNZ.INVERSA_RECIPROCO     l'inversa presa come reciproco: 1/f(x);
//   CALC.SEGNO_TRASPORTO       ricavando la x un termine passa dall'altra parte senza cambiare segno;
//   ALG.COEFFICIENTE_INVERTITO da k·x = N si scrive x = k/N invece di x = N/k.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { div, neg, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { rationalAt } from "../../comuni/exact";
import { step } from "../../comuni/equations";
import { inside } from "../../comuni/writing";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M08.A05.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  /** f(x) = mx + q. */
  | { readonly shape: "linear"; readonly m: number; readonly q: number }
  /** f(x) = (px + q)/r. */
  | { readonly shape: "scaled"; readonly p: number; readonly q: number; readonly r: number }
  /** f(x) = (ax + b)/(cx + d). */
  | { readonly shape: "fraction"; readonly a: number; readonly b: number; readonly c: number; readonly d: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function fractionModel(rng: Rng_, range: number, allowZeroA: boolean): Model {
  for (;;) {
    const a = allowZeroA && rng.bool(0.25) ? 0 : rng.intExcept(-range, range, [0]);
    const b = rng.intExcept(-range - 2, range + 2, [0]);
    const c = rng.pick([1, 1, 2]);
    const d = rng.intExcept(-range - 1, range + 1, [0]);
    // ad − bc ≠ 0 (altrimenti f è costante); d ≠ −a (altrimenti f è l'inversa di sé stessa e la risposta è il testo).
    if (a * d - b * c !== 0 && d !== -a && gcd(gcd(a, b), gcd(c, d)) === 1) return { shape: "fraction", a, b, c, d };
  }
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function scaledModel(rng: Rng_, pRange: number, qRange: number, rMax: number): Model {
  for (;;) {
    const p = rng.intExcept(-pRange, pRange, [0]);
    const q = rng.intExcept(-qRange, qRange, [0]);
    const r = rng.int(2, rMax);
    // Frazione non semplificabile, e mai p = ±r (con p = −r la funzione è l'inversa di sé stessa).
    if (gcd(gcd(p, q), r) === 1 && Math.abs(p) !== r) return { shape: "scaled", p, q, r };
  }
}

function drawModel(level: number, rng: Rng_): Model {
  switch (level) {
    case 1:
      return { shape: "linear", m: rng.intExcept(-5, 5, [-1, 0, 1]), q: rng.intExcept(-9, 9, [0]) };
    case 2:
      return rng.pick(["fraction", "fraction", "scaled"] as const) === "fraction" ? fractionModel(rng, 3, false) : scaledModel(rng, 4, 7, 6);
    default:
      return rng.pick(["fraction", "fraction", "scaled"] as const) === "fraction" ? fractionModel(rng, 5, true) : scaledModel(rng, 6, 9, 9);
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = drawModel(level, rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── le formule ─────────────────────────────

/** (αx + β)/(γx + δ) scritta a mano: il denominatore con la x positiva davanti, niente denominatore 1. */
function ratio(alpha: number, beta: number, gamma: number, delta: number): Expr {
  if (gamma < 0 || (gamma === 0 && delta < 0)) return ratio(-alpha, -beta, -gamma, -delta);
  const bottom = (): Expr => (gamma === 0 ? num(delta) : inside(gamma, delta));
  // Numeratore tutto negativo: il meno va davanti alla frazione, −(x + 7)/2 e non (−x − 7)/2.
  if (alpha <= 0 && beta <= 0 && (alpha < 0 || beta < 0) && !(gamma === 0 && delta === 1)) return neg(div(alpha === 0 ? num(-beta) : inside(-alpha, -beta), bottom()));
  const top = alpha === 0 ? num(beta) : inside(alpha, beta);
  if (gamma === 0 && delta === 1) return top;
  return div(top, bottom());
}

function functionOf(model: Model): Expr {
  switch (model.shape) {
    case "linear":
      return inside(model.m, model.q);
    case "scaled":
      return ratio(model.p, model.q, 0, model.r);
    case "fraction":
      return ratio(model.a, model.b, model.c, model.d);
  }
}

/** I coefficienti (α, β, γ, δ) dell'inversa (αx + β)/(γx + δ). */
function inverseCoefficients(model: Model): [number, number, number, number] {
  switch (model.shape) {
    case "linear":
      // y = mx + q → x = (y − q)/m.
      return [1, -model.q, 0, model.m];
    case "scaled":
      // y = (px + q)/r → px = ry − q → x = (ry − q)/p.
      return [model.r, -model.q, 0, model.p];
    case "fraction":
      // y(cx + d) = ax + b → x(cy − a) = b − dy → x = (−dy + b)/(cy − a).
      return [-model.d, model.b, model.c, -model.a];
  }
}

const inverseOf = (model: Model): Expr => ratio(...inverseCoefficients(model));

function wrongAnswers(model: Model) {
  const [alpha, beta, gamma, delta] = inverseCoefficients(model);
  const f = functionOf(model);
  // Il reciproco di f: si scambiano numeratore e denominatore della formula.
  const reciprocal = model.shape === "linear" ? div(num(1), f) : model.shape === "scaled" ? ratio(0, model.r, model.p, model.q) : ratio(model.c, model.d, model.a, model.b);
  // Il termine che passa dall'altra parte senza cambiare segno: −q diventa +q (−dy diventa +dy).
  const transported = model.shape === "fraction" ? ratio(-alpha, beta, gamma, delta) : ratio(alpha, -beta, gamma, delta);
  // Da k·x = N si scrive x = k/N: il coefficiente della x al numeratore.
  const inverted = ratio(gamma, delta, alpha, beta);
  return distinctWrongExpressions(inverseOf(model), [
    { error: "FUNZ.INVERSA_RECIPROCO", value: reciprocal },
    { error: "CALC.SEGNO_TRASPORTO", value: transported },
    { error: "ALG.COEFFICIENTE_INVERTITO", value: inverted },
  ]);
}

// ───────────────────────────── passaggi ─────────────────────────────

const yOf = (expr: Expr): string => toLatex(expr).replace(/x/g, "y");

/** Un numero intero del dominio di f per il controllo, con f(x₀) nel dominio dell'inversa. */
function checkPoint(model: Model): [number, Rational] {
  const f = functionOf(model);
  for (const x0 of [2, 3, 1, 4, -1, 5, -2, 6]) {
    const value = rationalAt(f, "x", Rational.of(x0));
    if (value) return [x0, value];
  }
  return [0, rationalAt(f, "x", Rational.ZERO) ?? Rational.ZERO];
}

function stepsOf(model: Model): SolutionStep[] {
  const f = toLatex(functionOf(model));
  const inverse = inverseOf(model);
  const [x0, y0] = checkPoint(model);
  const yLatex = toLatex(num(y0));
  const control = step(`**Controllo.** $f(${x0}) = ${yLatex}$ e $f^{-1}\\left(${yLatex}\\right) = ${x0}$.`);
  switch (model.shape) {
    case "linear": {
      const { m, q } = model;
      return [
        step(`**Passo 1.** $y = ${f}$.`),
        step(`**Passo 2.** Porta $${q}$ dall'altra parte, cambiando segno: $${m}x = ${toLatex(inside(1, -q)).replace(/x/g, "y")}$. Dividi per $${m}$: $x = ${yOf(inverse)}$. Per ogni $y$ c'è una e una sola $x$.`),
        step("**Passo 3.** Rinomina le lettere: il dominio dell'inversa è $\\mathbb{R}$.", `f^{-1}(x) = ${toLatex(inverse)}`),
        control,
      ];
    }
    case "scaled": {
      const { p, q, r } = model;
      return [
        step(`**Passo 1.** $y = ${f}$.`),
        step(`**Passo 2.** Moltiplica per $${r}$: $${r}y = ${toLatex(inside(p, q))}$. Porta $${q}$ dall'altra parte, cambiando segno: $${p}x = ${toLatex(inside(r, -q)).replace(/x/g, "y")}$. Dividi per $${p}$: $x = ${yOf(inverse)}$.`),
        step("**Passo 3.** Rinomina le lettere: il dominio dell'inversa è $\\mathbb{R}$.", `f^{-1}(x) = ${toLatex(inverse)}`),
        control,
      ];
    }
    case "fraction": {
      const { a, b, c, d } = model;
      const excluded = Rational.of(a, c);
      const left = toLatex(inside(c, -a)).replace(/x/g, "y");
      const right = toLatex(inside(-d, b)).replace(/x/g, "y");
      const ay = a === 0 ? "" : ` e i termini con la $x$ a sinistra`;
      return [
        step(`**Passo 1.** $y = ${f}$, con $${toLatex(inside(c, d))} \\ne 0$.`),
        step(`**Passo 2.** Moltiplica per il denominatore, che non è zero: $y \\cdot (${toLatex(inside(c, d))}) = ${a === 0 ? b : toLatex(inside(a, b))}$. Porta i termini senza $x$ a destra${ay}, cambiando segno, e raccogli la $x$: $x(${left}) = ${right}$.`),
        step(`Se $y \\ne ${toLatex(num(excluded))}$ c'è una sola soluzione, $x = ${yOf(inverse)}$; se $y = ${toLatex(num(excluded))}$ l'equazione diventa $0 \\cdot x = ${toLatex(num(Rational.of(b).sub(excluded.mul(d))))}$, impossibile: quel valore non è raggiunto.`),
        step(`**Passo 3.** Rinomina le lettere. Il dominio dell'inversa è $x \\ne ${toLatex(num(excluded))}$.`, `f^{-1}(x) = ${toLatex(inverse)}`),
        control,
      ];
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Trova l'inversa di $f(x) = ${toLatex(functionOf(model))}$ e scrivi $f^{-1}(x)$.`,
    answer: { kind: "expression", correct: inverseOf(model), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "L'inversa riporta ogni $f(x)$ nella sua $x$: non è il reciproco $\\dfrac{1}{f(x)}$. Che equazione devi risolvere, e rispetto a quale lettera?",
      model.shape === "fraction"
        ? "Scrivi $y = f(x)$, moltiplica per il denominatore, porta i termini con la $x$ da una parte e raccoglila. Poi scambia i nomi delle lettere."
        : "Scrivi $y = f(x)$ e ricava la $x$: i termini che passano dall'altra parte cambiano segno, poi dividi per il coefficiente della $x$. Infine scambia i nomi delle lettere.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A05",
  lesson: "V1.M08.L05",
  title: "Funzione inversa",
  levels: [1, 2, 3],
  errors: ["FUNZ.INVERSA_RECIPROCO", "CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO"],
  limits: { maxInteger: 12, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "expression") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // f(f⁻¹(v)) = v e f⁻¹(f(v)) = v in tanti punti, con la formula del testo.
    const f = functionOf(model);
    let checked = 0;
    for (let k = -12; k <= 12; k++) {
      const v = Rational.of(k, 3);
      const back = rationalAt(answer.correct, "x", v);
      const there = back && rationalAt(f, "x", back);
      const forth = rationalAt(f, "x", v);
      const again = forth && rationalAt(answer.correct, "x", forth);
      if (there && !there.eq(v)) return false;
      if (again && !again.eq(v)) return false;
      if (there && again) checked += 1;
    }
    return checked >= 15;
  },
});
