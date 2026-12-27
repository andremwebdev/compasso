// V1.M10.A07.g1 — Formule di addizione, sottrazione, duplicazione, bisezione (risposta: un numero esatto).
//
// Costruzione all'indietro: si scelgono prima i punti della circonferenza goniometrica, cioè gli angoli
// (notevoli) oppure seno e coseno di α e β con i loro quadranti; il valore chiesto si calcola con le
// formule della lezione V1.M10.L07 su numeri esatti con le radici (Surd).
//
// Livello 1: sin(α ± β) o cos(α ± β) con α notevole e β = 30°, 45°, 60° scritti nel testo (sin(45° + 30°)).
// Livello 2: un angolo da scomporre (cos 105° = cos(60° + 45°)); sin(α ± β) e cos(α ± β) dati sin α e cos β
//            con i quadranti; sin 2α e cos 2α dato sin α o cos α con il quadrante.
// Livello 3: bisezione, sin(α/2) e cos(α/2) dato cos α e il quadrante di α (anche come intervallo); somme
//            con i quadranti scritti come intervalli.
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SOMMA_ARGOMENTI   la funzione distribuita: sin(α + β) = sin α + sin β, sin 2α = 2 sin α,
//                          cos(α/2) = (cos α)/2;
//   TRIG.SENO_COSENO       la formula dell'altra funzione (cos(α + β) al posto di sin(α + β), 1 − 2cos²α al
//                          posto di 2cos²α − 1, la bisezione del seno per il coseno);
//   TRIG.SEGNO_QUADRANTE   il segno di una funzione ricavata con la relazione fondamentale (o della metà
//                          dell'angolo) non letto dal quadrante;
//   ALG.RADICE_SOMMA       √(1 − a²) scritta 1 − |a| nel ricavare la funzione che manca.
//
// Verifica: si ricostruiscono gli angoli in virgola mobile (dall'angolo notevole, oppure dal valore e dal
// quadrante con arcoseno e arcocoseno) e si calcola direttamente sin o cos dell'angolo chiesto.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, evaluate, num, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, radians, smallNumbers, surdExpr, surdLatex, trigOf, type Angle } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A07.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type SinCos = "sin" | "cos";
type Quadrant = 1 | 2 | 3 | 4;
type Interval = "no" | "radians" | "degrees";

/** Un angolo dato con il valore di una funzione e il quadrante. */
interface Given {
  readonly f: SinCos;
  readonly value: Rational;
  readonly q: Quadrant;
}

type Model =
  /** f(α ± β) con α e β notevoli; `split`: nel testo c'è solo l'angolo α ± β, da scomporre. */
  | { readonly kind: "notable"; readonly f: SinCos; readonly alpha: Angle; readonly beta: Angle; readonly sign: 1 | -1; readonly split: boolean; readonly inDegrees: boolean }
  /** f(α ± β) dati sin α e cos β con i quadranti. */
  | { readonly kind: "values"; readonly f: SinCos; readonly a: Given; readonly b: Given; readonly sign: 1 | -1; readonly interval: Interval }
  /** sin 2α o cos 2α. */
  | { readonly kind: "double"; readonly f: SinCos; readonly a: Given }
  /** sin(α/2) o cos(α/2) dato cos α nel quadrante q (α tra 0 e 2π). */
  | { readonly kind: "half"; readonly f: SinCos; readonly c: Rational; readonly q: Quadrant; readonly interval: Interval };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const SIGN: Readonly<Record<SinCos, readonly [number, number, number, number]>> = { cos: [1, -1, -1, 1], sin: [1, 1, -1, -1] };
const signIn = (f: SinCos, q: Quadrant): number => SIGN[f][q - 1] as number;

/** Gli angoli notevoli non sugli assi, in gradi. */
const THIRTY_TYPE = [30, 60, 120, 150, 210, 240, 300, 330];
const FORTY_FIVE_TYPE = [45, 135, 225, 315];

/** α notevole e β del primo quadrante, uno «da 30°» e l'altro «da 45°»: α ± β è un multiplo di 15° non notevole. */
function notablePair(rng: Rng_, alphas: (d: number) => boolean): { readonly alpha: Angle; readonly beta: Angle } {
  for (;;) {
    const thirty = rng.bool(0.6);
    const alpha = rng.pick((thirty ? THIRTY_TYPE : FORTY_FIVE_TYPE).filter(alphas));
    const beta = thirty ? 45 : rng.pick([30, 60]);
    return { alpha: R(alpha, 180), beta: R(beta, 180) };
  }
}

/** Le frazioni p/q (ridotte) con 0 < p < q ≤ 13, tutte con lo stesso peso. */
const FRACTIONS: readonly Rational[] = (() => {
  const list: Rational[] = [];
  for (let q = 2; q <= 13; q++) for (let p = 1; p < q; p++) if (R(p, q).d === BigInt(q)) list.push(R(p, q));
  return list;
})();
const TRIPLES: readonly Rational[] = [R(3, 5), R(4, 5), R(5, 13), R(12, 13), R(8, 17), R(15, 17), R(7, 25), R(24, 25)];

function givenAngle(rng: Rng_, f: SinCos, tidy: boolean): Given {
  const q = rng.pick([1, 2, 3, 4] as const);
  const value = rng.pick(tidy ? TRIPLES : FRACTIONS).mul(signIn(f, q));
  return { f, value, q };
}

function buildLevel1(rng: Rng_): Model {
  const { alpha, beta } = notablePair(rng, () => true);
  return { kind: "notable", f: rng.pick(["sin", "cos"] as const), alpha, beta, sign: rng.pick([1, -1] as const), split: false, inDegrees: rng.bool() };
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["split", "values", "values", "double", "double"] as const);
  switch (form) {
    case "split": {
      // Un angolo fuori dal primo quadrante, scritto come α + β (o α − β) con α del II-IV quadrante.
      const { alpha, beta } = notablePair(rng, (d) => d > 90);
      return { kind: "notable", f: rng.pick(["sin", "cos"] as const), alpha, beta, sign: rng.pick([1, -1] as const), split: true, inDegrees: rng.bool(0.7) };
    }
    case "values":
      return { kind: "values", f: rng.pick(["sin", "cos"] as const), a: givenAngle(rng, "sin", true), b: givenAngle(rng, "cos", true), sign: rng.pick([1, -1] as const), interval: "no" };
    case "double":
      return { kind: "double", f: rng.pick(["sin", "cos"] as const), a: givenAngle(rng, rng.pick(["sin", "cos"] as const), rng.bool(0.6)) };
  }
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.6)) {
    const q = rng.pick([1, 2, 3, 4] as const);
    const c = rng.pick(FRACTIONS.filter((value) => value.d <= 9n)).mul(signIn("cos", q));
    return { kind: "half", f: rng.pick(["sin", "cos"] as const), c, q, interval: rng.pick(["no", "radians", "degrees"] as const) };
  }
  return { kind: "values", f: rng.pick(["sin", "cos"] as const), a: givenAngle(rng, "sin", true), b: givenAngle(rng, "cos", true), sign: rng.pick([1, -1] as const), interval: rng.pick(["radians", "degrees"] as const) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongAnswers(model, true);
    const clean = [correctExpr(model), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 400));
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const complementAbs = (value: Rational): Surd => Surd.sqrt(Rational.ONE.sub(value.mul(value)));

/** Seno e coseno di un angolo dato; `rootMistake`: la funzione che manca calcolata come 1 − |a|. */
function sinCos(given: Given, options: { readonly flipSign?: boolean; readonly rootMistake?: boolean } = {}): { readonly sin: Surd; readonly cos: Surd } {
  const other: SinCos = given.f === "sin" ? "cos" : "sin";
  const magnitude = options.rootMistake ? Surd.from(Rational.ONE.sub(given.value.abs())) : complementAbs(given.value);
  const missing = magnitude.mul(signIn(other, given.q) * (options.flipSign ? -1 : 1));
  return given.f === "sin" ? { sin: Surd.from(given.value), cos: missing } : { sin: missing, cos: Surd.from(given.value) };
}

/** sin(α ± β) o cos(α ± β) con le formule di addizione e sottrazione. */
function sumFormula(f: SinCos, a: { sin: Surd; cos: Surd }, b: { sin: Surd; cos: Surd }, sign: 1 | -1): Surd {
  if (f === "sin") return a.sin.mul(b.cos).add(a.cos.mul(b.sin).mul(sign));
  return a.cos.mul(b.cos).sub(a.sin.mul(b.sin).mul(sign));
}

const notablePoint = (r: Angle): { sin: Surd; cos: Surd } => ({ sin: exactTrig("sin", r) as Surd, cos: exactTrig("cos", r) as Surd });

/** Il quadrante di α/2 per α nel quadrante q, tra 0 e 2π. */
const halfQuadrant = (q: Quadrant): Quadrant => (q <= 2 ? 1 : 2);

function correctValue(model: Model): Surd {
  switch (model.kind) {
    case "notable":
      return sumFormula(model.f, notablePoint(model.alpha), notablePoint(model.beta), model.sign);
    case "values":
      return sumFormula(model.f, sinCos(model.a), sinCos(model.b), model.sign);
    case "double": {
      const { sin, cos } = sinCos(model.a);
      return model.f === "sin" ? sin.mul(cos).mul(2) : cos.mul(cos).sub(sin.mul(sin));
    }
    case "half": {
      const inside = (model.f === "cos" ? Rational.ONE.add(model.c) : Rational.ONE.sub(model.c)).div(2);
      return Surd.sqrt(inside).mul(signIn(model.f, halfQuadrant(model.q)));
    }
  }
}

const correctExpr = (model: Model): Expr => surdExpr(correctValue(model));

/**
 * Le risposte sbagliate. Con `choosing` servono solo a decidere quali numeri vanno bene, e sono quelle di quando il
 * generatore è uscito: gli esercizi già visti restano quelli.
 */
function wrongAnswers(model: Model, choosing = false): ExpectedWrong<Expr>[] {
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const push = (error: ErrorCode, value: Surd): void => {
    candidates.push({ error, value: surdExpr(value) });
  };
  const other: SinCos = model.f === "sin" ? "cos" : "sin";
  switch (model.kind) {
    case "notable": {
      const a = notablePoint(model.alpha);
      const b = notablePoint(model.beta);
      push("TRIG.SOMMA_ARGOMENTI", a[model.f].add(b[model.f].mul(model.sign)));
      push("TRIG.SENO_COSENO", sumFormula(other, a, b, model.sign));
      if (model.split) push("TRIG.SEGNO_QUADRANTE", correctValue(model).neg());
      break;
    }
    case "values": {
      const a = sinCos(model.a);
      const b = sinCos(model.b);
      push("TRIG.SOMMA_ARGOMENTI", a[model.f].add(b[model.f].mul(model.sign)));
      push("TRIG.SEGNO_QUADRANTE", sumFormula(model.f, sinCos(model.a, { flipSign: true }), b, model.sign));
      push("TRIG.SENO_COSENO", sumFormula(other, a, b, model.sign));
      push("ALG.RADICE_SOMMA", sumFormula(model.f, sinCos(model.a, { rootMistake: true }), b, model.sign));
      push("TRIG.SEGNO_QUADRANTE", sumFormula(model.f, a, sinCos(model.b, { flipSign: true }), model.sign));
      break;
    }
    case "double": {
      const { sin, cos } = sinCos(model.a);
      const wrongRoot = sinCos(model.a, { rootMistake: true });
      if (model.f === "sin") {
        push("TRIG.SOMMA_ARGOMENTI", sin.mul(2));
        push("TRIG.SEGNO_QUADRANTE", correctValue(model).neg());
        push("ALG.RADICE_SOMMA", wrongRoot.sin.mul(wrongRoot.cos).mul(2));
      } else {
        push("TRIG.SOMMA_ARGOMENTI", cos.mul(2));
        // 1 − 2cos²α al posto di 2cos²α − 1 (o 2sin²α − 1 al posto di 1 − 2sin²α).
        push("TRIG.SENO_COSENO", correctValue(model).neg());
        push("ALG.RADICE_SOMMA", wrongRoot.cos.mul(wrongRoot.cos).sub(wrongRoot.sin.mul(wrongRoot.sin)));
      }
      break;
    }
    case "half": {
      const correct = correctValue(model);
      push("TRIG.SEGNO_QUADRANTE", correct.neg());
      // sin(α/2) preso come metà di sin α, non di cos α (D03-20).
      const sine = Surd.sqrt(Rational.ONE.sub(model.c.mul(model.c))).mul(signIn("sin", model.q));
      push("TRIG.SOMMA_ARGOMENTI", (choosing || model.f === "cos" ? Surd.from(model.c) : sine).div(2));
      const swapped = (model.f === "cos" ? Rational.ONE.sub(model.c) : Rational.ONE.add(model.c)).div(2);
      push("TRIG.SENO_COSENO", Surd.sqrt(swapped).mul(correct.sign()));
      break;
    }
  }
  return distinctWrongExpressions(correctExpr(model), candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ROMAN = ["I", "II", "III", "IV"] as const;
const paren = (value: Surd): string => (value.isRational() && value.toRational().isInteger() && value.sign() >= 0 ? surdLatex(value) : `\\left(${surdLatex(value)}\\right)`);
const ql = (value: Rational): string => toLatex(num(value));

function intervalLatex(name: string, q: Quadrant, inDegrees: boolean): string {
  return `${toLatex(angleExpr(R(q - 1, 2), inDegrees))} < ${name} < ${toLatex(angleExpr(R(q, 2), inDegrees))}`;
}

function whereText(name: string, q: Quadrant, interval: Interval): string {
  return interval === "no" ? `$${name}$ nel ${ROMAN[q - 1]} quadrante` : `$${intervalLatex(name, q, interval === "degrees")}$`;
}

/** L'argomento α ± β scritto nel testo. */
function sumArgument(alpha: Expr, beta: Expr, sign: 1 | -1): Expr {
  return sign > 0 ? add(alpha, beta) : sub(alpha, beta);
}

/** Il passaggio che ricava la funzione che manca di un angolo dato. */
function missingStep(given: Given, name: string): SolutionStep {
  const other: SinCos = given.f === "sin" ? "cos" : "sin";
  const value = sinCos(given)[other];
  return step(`**${other === "cos" ? "Coseno" : "Seno"} di $${name}$.** $\\${other}^{2}${name} = 1 - ${paren(Surd.from(given.value))}^{2} = ${ql(Rational.ONE.sub(given.value.mul(given.value)))}$; nel ${ROMAN[given.q - 1]} quadrante il ${other === "cos" ? "coseno" : "seno"} è ${signIn(other, given.q) > 0 ? "positivo" : "negativo"}: $\\${other}${name} = ${surdLatex(value)}$.`);
}

function formulaStep(f: SinCos, a: { sin: Surd; cos: Surd }, b: { sin: Surd; cos: Surd }, sign: 1 | -1, left: string, result: Surd): SolutionStep {
  const op = sign > 0 ? "+" : "-";
  const symbolic = f === "sin" ? `\\sin\\alpha\\cos\\beta ${op} \\cos\\alpha\\sin\\beta` : `\\cos\\alpha\\cos\\beta ${sign > 0 ? "-" : "+"} \\sin\\alpha\\sin\\beta`;
  const numeric = f === "sin" ? `${paren(a.sin)} \\cdot ${paren(b.cos)} ${op} ${paren(a.cos)} \\cdot ${paren(b.sin)}` : `${paren(a.cos)} \\cdot ${paren(b.cos)} ${sign > 0 ? "-" : "+"} ${paren(a.sin)} \\cdot ${paren(b.sin)}`;
  return step(`**Formula di ${sign > 0 ? "addizione" : "sottrazione"}.** $${left} = ${symbolic}$.`, `${left} = ${numeric} = ${surdLatex(result)}`);
}

function stepsOf(model: Model): SolutionStep[] {
  const result = correctValue(model);
  switch (model.kind) {
    case "notable": {
      const unit = (r: Angle): Expr => angleExpr(r, model.inDegrees);
      const a = notablePoint(model.alpha);
      const b = notablePoint(model.beta);
      const steps: SolutionStep[] = [];
      if (model.split) steps.push(step(`**Scomponi.** $${toLatex(unit(model.alpha.add(model.beta.mul(model.sign))))} = ${toLatex(sumArgument(unit(model.alpha), unit(model.beta), model.sign))}$: due angoli di cui conosci seno e coseno.`));
      steps.push(step(`**I valori.** Con $\\alpha = ${toLatex(unit(model.alpha))}$ e $\\beta = ${toLatex(unit(model.beta))}$: $\\sin\\alpha = ${surdLatex(a.sin)}$, $\\cos\\alpha = ${surdLatex(a.cos)}$, $\\sin\\beta = ${surdLatex(b.sin)}$, $\\cos\\beta = ${surdLatex(b.cos)}$.`));
      steps.push(formulaStep(model.f, a, b, model.sign, `\\${model.f}(\\alpha ${model.sign > 0 ? "+" : "-"} \\beta)`, result));
      return steps;
    }
    case "values":
      return [
        missingStep(model.a, "\\alpha"),
        missingStep(model.b, "\\beta"),
        formulaStep(model.f, sinCos(model.a), sinCos(model.b), model.sign, `\\${model.f}(\\alpha ${model.sign > 0 ? "+" : "-"} \\beta)`, result),
      ];
    case "double": {
      const { sin, cos } = sinCos(model.a);
      const last =
        model.f === "sin"
          ? step(`**Duplicazione.** $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$.`, `\\sin 2\\alpha = 2 \\cdot ${paren(sin)} \\cdot ${paren(cos)} = ${surdLatex(result)}`)
          : step(`**Duplicazione.** $\\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha$.`, `\\cos 2\\alpha = ${paren(cos)}^{2} - ${paren(sin)}^{2} = ${surdLatex(result)}`);
      return [missingStep(model.a, "\\alpha"), last];
    }
    case "half": {
      const inside = (model.f === "cos" ? Rational.ONE.add(model.c) : Rational.ONE.sub(model.c)).div(2);
      const hq = halfQuadrant(model.q);
      return [
        step(`**Dove sta la metà.** $\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante, tra $${toLatex(radians(R(model.q - 1, 2)))}$ e $${toLatex(radians(R(model.q, 2)))}$; allora $\\frac{\\alpha}{2}$ sta tra $${toLatex(radians(R(model.q - 1, 4)))}$ e $${toLatex(radians(R(model.q, 4)))}$, nel ${ROMAN[hq - 1]} quadrante, dove il ${model.f === "cos" ? "coseno" : "seno"} è ${signIn(model.f, hq) > 0 ? "positivo" : "negativo"}.`),
        step(`**Bisezione.** $\\${model.f}\\frac{\\alpha}{2} = \\pm\\sqrt{\\frac{1 ${model.f === "cos" ? "+" : "-"} \\cos\\alpha}{2}}$, con il segno del passo prima.`, `\\${model.f}\\frac{\\alpha}{2} = ${signIn(model.f, hq) > 0 ? "" : "-"}\\sqrt{\\frac{1 ${model.f === "cos" ? "+" : "-"} ${paren(Surd.from(model.c))}}{2}} = ${signIn(model.f, hq) > 0 ? "" : "-"}\\sqrt{${ql(inside)}} = ${surdLatex(result)}`),
      ];
    }
  }
}

function promptOf(model: Model): string {
  switch (model.kind) {
    case "notable": {
      const unit = (r: Angle): Expr => angleExpr(r, model.inDegrees);
      const argument = model.split ? unit(model.alpha.add(model.beta.mul(model.sign))) : sumArgument(unit(model.alpha), unit(model.beta), model.sign);
      return `Calcola $${toLatex(trigOf(model.f, argument))}$ con le formule di addizione e sottrazione. Scrivi il valore esatto.`;
    }
    case "values":
      return `Sai che $\\sin\\alpha = ${ql(model.a.value)}$ con ${whereText("\\alpha", model.a.q, model.interval)}, e che $\\cos\\beta = ${ql(model.b.value)}$ con ${whereText("\\beta", model.b.q, model.interval)}. Calcola $\\${model.f}(\\alpha ${model.sign > 0 ? "+" : "-"} \\beta)$ in forma esatta.`;
    case "double":
      return `Sai che $\\${model.a.f}\\alpha = ${ql(model.a.value)}$ e che $\\alpha$ è nel ${ROMAN[model.a.q - 1]} quadrante. Calcola $\\${model.f} 2\\alpha$ in forma esatta.`;
    case "half": {
      const where = model.interval === "no" ? `$0 < \\alpha < 2\\pi$ e $\\alpha$ è nel ${ROMAN[model.q - 1]} quadrante` : `$${intervalLatex("\\alpha", model.q, model.interval === "degrees")}$`;
      return `Sai che $\\cos\\alpha = ${ql(model.c)}$ e che ${where}. Calcola $\\${model.f}\\frac{\\alpha}{2}$ in forma esatta.`;
    }
  }
}

function hintsOf(model: Model): [string, string] {
  switch (model.kind) {
    case "notable":
      return [
        model.split ? "Scrivi l'angolo come somma o differenza di due angoli di cui conosci seno e coseno." : "Il seno di una somma non è la somma dei seni: quale formula serve?",
        "Nel coseno compaiono coseno per coseno e seno per seno, con il segno opposto all'operazione; nel seno i prodotti misti, con lo stesso segno.",
      ];
    case "values":
      return ["Per la formula servono seno e coseno di tutti e due gli angoli: quali mancano?", "Trova le funzioni che mancano con la relazione fondamentale (segno dal quadrante), poi applica la formula di addizione o sottrazione."];
    case "double":
      return ["Quale formula dà $\\sin 2\\alpha$ o $\\cos 2\\alpha$ a partire da $\\sin\\alpha$ e $\\cos\\alpha$?", "Ricava la funzione che manca (segno dal quadrante), poi usa $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$ o $\\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha$."];
    case "half":
      return ["In quale quadrante cade $\\dfrac{\\alpha}{2}$?", "Usa la formula di bisezione con $\\cos\\alpha$; il segno è quello della funzione nel quadrante di $\\dfrac{\\alpha}{2}$, non di $\\alpha$."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctExpr(model), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** L'angolo nel quadrante q con f = value, in virgola mobile. */
function angleFrom(f: SinCos, value: number, q: Quadrant): number {
  const base = f === "sin" ? Math.asin(value) : Math.acos(value);
  const candidates = f === "sin" ? [base, Math.PI - base, base + 2 * Math.PI] : [base, 2 * Math.PI - base];
  const found = candidates.find((t) => t > ((q - 1) * Math.PI) / 2 && t < (q * Math.PI) / 2);
  if (found === undefined) throw new Error("angolo non trovato");
  return found;
}

function directValue(model: Model): number {
  const fn = (f: SinCos, t: number): number => (f === "sin" ? Math.sin(t) : Math.cos(t));
  switch (model.kind) {
    case "notable":
      return fn(model.f, (model.alpha.toNumber() + model.sign * model.beta.toNumber()) * Math.PI);
    case "values":
      return fn(model.f, angleFrom("sin", model.a.value.toNumber(), model.a.q) + model.sign * angleFrom("cos", model.b.value.toNumber(), model.b.q));
    case "double":
      return fn(model.f, 2 * angleFrom(model.a.f, model.a.value.toNumber(), model.a.q));
    case "half":
      return fn(model.f, angleFrom("cos", model.c.toNumber(), model.q) / 2);
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A07",
  lesson: "V1.M10.L07",
  title: "Formule di addizione, duplicazione, bisezione",
  levels: [1, 2, 3],
  errors: ["TRIG.SOMMA_ARGOMENTI", "TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 700, maxDenominator: 700 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return Math.abs(directValue(model) - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

