// V1.M08.A06.g1 — Monotonia e parità: un'affermazione su una funzione, vera o falsa (risposta: vero o
// falso, come V1.M01.A01.g1).
//
// Costruzione all'indietro: si sceglie prima se l'affermazione è vera o falsa, poi la funzione e
// l'insieme che la rendono tale. Le funzioni sono quelle della lezione V1.M08.L06: polinomi con
// esponenti scelti (tutti pari, tutti dispari o misti), x/(x² + k), x²/(x² + k), |x| con potenze,
// √(x² + k) e √x per la parità; mx + q, (x − h)² + c e k/(x − h) per la monotonia.
//
// Livello 1: parità di polinomi di due termini; monotonia di mx + q in ℝ.
// Livello 2: polinomi di tre termini, frazioni; monotonia di (x − h)² + c in una semiretta o in ℝ.
// Livello 3: dominio non simmetrico (un intervallo, √x), valore assoluto, √(x² + k); monotonia di
//            k/(x − h) in uno dei due pezzi o in tutto il dominio.
//
// Errori tipici (il codice va sulle affermazioni a cui risponde il contrario chi fa quell'errore):
//   CALC.MENO_POTENZA           f(−x) calcolato senza parentesi: (−x)⁴ preso −x⁴ o (−x)³ preso x³, che
//                               scambia pari e dispari (sulle funzioni pari o dispari);
//   LOG.NEGAZIONE_PER_OGNI      «non è pari, quindi è dispari» (sulle funzioni né pari né dispari);
//   DISEQ.VERSO_NON_INVERTITO   moltiplicando x₁ < x₂ per m < 0 il verso non si inverte (mx + q con m < 0).
// Le altre affermazioni (dominio non simmetrico, monotonia su un'unione) danno NON_CLASSIFICATO.
//
// Verifica: parità ricalcolata dalla formula del testo in tanti numeri (f(−v) contro f(v) e −f(v),
// e −v nel dominio); monotonia controllata su coppie ordinate di punti dell'insieme.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upoly } from "../../../motore/algebra/upoly";
import { abs, add, div, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, closed, setComplement, setIntersection, points, setToLatex, atLeast, atMost, greaterThan, lessThan, type RealSet } from "../../../motore/sets";
import { surdAt } from "../../comuni/equations";
import { inSet } from "../../comuni/inequalities";

const CODE = "V1.M08.A06.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

type Parity = "even" | "odd" | "neither";

/** Una funzione per la parità. */
type ParityLaw =
  /** Somma di termini c·xⁿ (dal grado più alto). */
  | { readonly kind: "poly"; readonly terms: readonly (readonly [coefficient: number, degree: number])[] }
  /** xᵖ/(x² + k), p = 1 o 2, oppure (x + c)/(x² + k). */
  | { readonly kind: "ratio"; readonly top: 1 | 2 | "shifted"; readonly c: number; readonly k: number }
  /** a·|x| + b·x² (pari) oppure x·|x| + b·x (dispari). */
  | { readonly kind: "abs"; readonly odd: boolean; readonly a: number; readonly b: number }
  /** √(x² + k) (pari) oppure √x (dominio non simmetrico). */
  | { readonly kind: "sqrt"; readonly k: number | null };

/** Una funzione per la monotonia. */
type MonotoneLaw =
  | { readonly kind: "linear"; readonly m: number; readonly q: number }
  | { readonly kind: "square"; readonly h: number; readonly c: number }
  | { readonly kind: "reciprocal"; readonly k: number; readonly h: number };

/** L'insieme in cui si guarda la monotonia: ℝ, una semiretta dal punto h, un pezzo (h; ±∞), tutto il dominio. */
type Where = "all" | "right" | "left" | "openRight" | "openLeft" | "domain";

type Model =
  | { readonly task: "parity"; readonly law: ParityLaw; readonly interval: readonly [number, number] | null; readonly claim: "even" | "odd"; readonly truth: boolean }
  | { readonly task: "monotone"; readonly law: MonotoneLaw; readonly where: Where; readonly claim: "increasing" | "decreasing"; readonly truth: boolean };

// ───────────────────────────── teoria ─────────────────────────────

function parityOf(law: ParityLaw, interval: readonly [number, number] | null): Parity {
  if (interval && interval[0] !== -interval[1]) return "neither";
  switch (law.kind) {
    case "poly": {
      const degrees = law.terms.filter(([c]) => c !== 0).map(([, d]) => d % 2);
      return degrees.every((d) => d === 0) ? "even" : degrees.every((d) => d === 1) ? "odd" : "neither";
    }
    case "ratio":
      return law.top === 1 ? "odd" : law.top === 2 ? "even" : "neither";
    case "abs":
      return law.odd ? "odd" : "even";
    case "sqrt":
      return law.k === null ? "neither" : "even";
  }
}

/** La monotonia stretta nell'insieme: "increasing", "decreasing" o null. */
function monotonyOf(law: MonotoneLaw, where: Where): "increasing" | "decreasing" | null {
  switch (law.kind) {
    case "linear":
      return law.m > 0 ? "increasing" : "decreasing";
    case "square":
      return where === "right" ? "increasing" : where === "left" ? "decreasing" : null;
    case "reciprocal": {
      if (where === "domain") return null;
      return law.k > 0 ? "decreasing" : "increasing";
    }
  }
}

type Claim = { readonly task: "parity"; readonly law: ParityLaw; readonly interval: readonly [number, number] | null; readonly claim: "even" | "odd" }
  | { readonly task: "monotone"; readonly law: MonotoneLaw; readonly where: Where; readonly claim: "increasing" | "decreasing" };

function truthOf(model: Claim): boolean {
  if (model.task === "parity") return parityOf(model.law, model.interval) === model.claim;
  return monotonyOf(model.law, model.where) === model.claim;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const coefficient = (rng: Rng_): number => rng.pick([1, 1, 2, 3, -1, -2, 4, 5]);

/** Un polinomio di `count` termini con esponenti tutti pari, tutti dispari o misti. */
function polyLaw(rng: Rng_, count: number, parity: Parity): ParityLaw {
  const pool = parity === "even" ? [0, 2, 4, 6] : parity === "odd" ? [1, 3, 5, 7] : [0, 1, 2, 3, 4, 5];
  for (;;) {
    const degrees = rng.sample(pool, count).sort((a, b) => b - a);
    if (parity === "neither" && (degrees.every((d) => d % 2 === 0) || degrees.every((d) => d % 2 === 1))) continue;
    if ((degrees[0] ?? 0) === 0) continue;
    return { kind: "poly", terms: degrees.map((d, i) => [i === 0 ? rng.pick([1, 1, 2, 3, -1]) : coefficient(rng), d] as const) };
  }
}

function parityLaw(level: number, rng: Rng_, parity: Parity): { law: ParityLaw; interval: readonly [number, number] | null } {
  if (level === 1) return { law: polyLaw(rng, 2, parity), interval: null };
  if (level === 2) {
    if (rng.bool(0.6)) return { law: polyLaw(rng, 3, parity), interval: null };
    const k = rng.int(1, 9);
    return { law: { kind: "ratio", top: parity === "odd" ? 1 : parity === "even" ? 2 : "shifted", c: rng.intExcept(-4, 4, [0]), k }, interval: null };
  }
  switch (parity) {
    case "even":
      return rng.pick([
        () => ({ law: { kind: "abs", odd: false, a: coefficient(rng), b: rng.intExcept(-3, 3, [0]) } as ParityLaw, interval: null }),
        () => ({ law: { kind: "sqrt", k: rng.int(1, 9) } as ParityLaw, interval: null }),
        () => { const a = rng.int(1, 4); return { law: polyLaw(rng, 2, "even"), interval: [-a, a] as const }; },
      ])();
    case "odd":
      return rng.pick([
        () => ({ law: { kind: "abs", odd: true, a: 1, b: rng.intExcept(-4, 4, [0]) } as ParityLaw, interval: null }),
        () => ({ law: { kind: "ratio", top: 1, c: 0, k: rng.int(1, 9) } as ParityLaw, interval: null }),
        () => { const a = rng.int(1, 4); return { law: polyLaw(rng, 2, "odd"), interval: [-a, a] as const }; },
      ])();
    case "neither":
      return rng.pick([
        () => ({ law: { kind: "sqrt", k: null } as ParityLaw, interval: null }),
        // La formula è pari o dispari, ma il dominio non è simmetrico.
        () => { const a = rng.int(1, 4); return { law: polyLaw(rng, 2, rng.bool() ? "even" : "odd"), interval: [-a, a + rng.int(1, 3)] as const }; },
        () => ({ law: polyLaw(rng, 3, "neither"), interval: null }),
      ])();
  }
}

function monotoneLaw(level: number, rng: Rng_): { law: MonotoneLaw; where: Where } {
  if (level === 1) return { law: { kind: "linear", m: rng.intExcept(-5, 5, [0]), q: rng.int(-6, 6) }, where: "all" };
  if (level === 2) {
    if (rng.bool(0.3)) return { law: { kind: "linear", m: rng.intExcept(-5, 5, [0]), q: rng.int(-6, 6) }, where: "all" };
    return { law: { kind: "square", h: rng.int(-4, 4), c: rng.int(-5, 5) }, where: rng.pick(["right", "left", "all"] as const) };
  }
  if (rng.bool(0.3)) return { law: { kind: "square", h: rng.intExcept(-4, 4, [0]), c: rng.int(-5, 5) }, where: rng.pick(["right", "left", "all"] as const) };
  return { law: { kind: "reciprocal", k: rng.intExcept(-5, 5, [0]), h: rng.int(-4, 4) }, where: rng.pick(["openRight", "openLeft", "domain"] as const) };
}

function buildModel(level: number, rng: Rng_): Model {
  const truth = rng.bool();
  if (rng.bool()) {
    const claim = rng.pick(["even", "odd"] as const);
    // Vera: la funzione ha la parità dell'affermazione. Falsa: ha l'altra, oppure nessuna delle due.
    const parity: Parity = truth ? claim : rng.pick([claim === "even" ? "odd" : "even", "neither"] as const);
    const { law, interval } = parityLaw(level, rng, parity);
    return { task: "parity", law, interval, claim, truth };
  }
  for (;;) {
    const { law, where } = monotoneLaw(level, rng);
    const claim = rng.pick(["increasing", "decreasing"] as const);
    const model = { task: "monotone" as const, law, where, claim };
    if (truthOf(model) === truth) return { ...model, truth };
  }
}

// ───────────────────────────── testo ─────────────────────────────

function parityExpr(law: ParityLaw): Expr {
  switch (law.kind) {
    case "poly": {
      const coefficients: number[] = [];
      for (const [c, d] of law.terms) coefficients[d] = (coefficients[d] ?? 0) + c;
      return upolyToExpr(upoly(...Array.from({ length: coefficients.length }, (_, i) => coefficients[i] ?? 0)));
    }
    case "ratio": {
      const top = law.top === 1 ? x : law.top === 2 ? pow(x, 2) : law.c > 0 ? add(x, num(law.c)) : sub(x, num(-law.c));
      return div(top, add(pow(x, 2), num(law.k)));
    }
    case "abs": {
      const first = law.odd ? mul(x, abs(x)) : law.a === 1 ? abs(x) : mul(law.a, abs(x));
      const second = law.odd ? x : pow(x, 2);
      const b = Math.abs(law.b);
      const piece = b === 1 ? second : mul(b, second);
      return law.b > 0 ? add(first, piece) : sub(first, piece);
    }
    case "sqrt":
      return law.k === null ? sqrt(x) : sqrt(add(pow(x, 2), num(law.k)));
  }
}

function monotoneExpr(law: MonotoneLaw): Expr {
  switch (law.kind) {
    case "linear":
      return upolyToExpr(upoly(law.q, law.m));
    case "square": {
      const shifted = law.h === 0 ? x : law.h > 0 ? sub(x, num(law.h)) : add(x, num(-law.h));
      const square = pow(shifted, 2);
      return law.c === 0 ? square : law.c > 0 ? add(square, num(law.c)) : sub(square, num(-law.c));
    }
    case "reciprocal": {
      const den = law.h === 0 ? x : law.h > 0 ? sub(x, num(law.h)) : add(x, num(-law.h));
      return law.k > 0 ? div(num(law.k), den) : neg(div(num(-law.k), den));
    }
  }
}

function whereSet(law: MonotoneLaw, where: Where): RealSet {
  const h = law.kind === "linear" ? 0 : law.h;
  switch (where) {
    case "all":
      return allReals;
    case "right":
      return atLeast(num(h));
    case "left":
      return atMost(num(h));
    case "openRight":
      return greaterThan(num(h));
    case "openLeft":
      return lessThan(num(h));
    case "domain":
      return setIntersection(allReals, setComplement(points(num(h)))) as RealSet;
  }
}

function promptOf(model: Model): string {
  if (model.task === "parity") {
    const f = toLatex(parityExpr(model.law));
    const domain = model.interval ? `, con dominio $${setToLatex(closed(num(model.interval[0]), num(model.interval[1])))}$` : "";
    return `Sia $f(x) = ${f}$${domain}. L'affermazione «$f$ è ${model.claim === "even" ? "pari" : "dispari"}» è vera o falsa?`;
  }
  const f = toLatex(monotoneExpr(model.law));
  const set = model.where === "domain" ? "nel suo dominio" : `in $${setToLatex(whereSet(model.law, model.where))}$`;
  return `Sia $f(x) = ${f}$. L'affermazione «$f$ è strettamente ${model.claim === "increasing" ? "crescente" : "decrescente"} ${set}» è vera o falsa?`;
}

// ───────────────────────────── passaggi ─────────────────────────────

/** f(−x) scritto passo per passo per i polinomi. */
function polyAtMinus(terms: ParityLaw & { kind: "poly" }): string {
  const minus = terms.terms.map(([c, d]) => {
    if (d === 0) return `${c}`;
    const base = d === 1 ? "(-x)" : `(-x)^{${d}}`;
    return `${c === 1 ? "" : c === -1 ? "-" : c}${base}`;
  });
  return minus.join(" + ").replace(/\+ -/g, "- ");
}

function paritySteps(model: Model & { task: "parity" }): SolutionStep[] {
  const { law, interval } = model;
  const parity = parityOf(law, interval);
  const f = toLatex(parityExpr(law));
  const steps: SolutionStep[] = [];
  if (interval && interval[0] !== -interval[1]) {
    steps.push({ text: `Il dominio $${setToLatex(closed(num(interval[0]), num(interval[1])))}$ non è simmetrico rispetto a $0$: $${interval[1]}$ c'è, $${-interval[1]}$ no. Né pari né dispari, qualunque sia la formula.` });
  } else if (law.kind === "sqrt" && law.k === null) {
    steps.push({ text: "Il dominio di $\\sqrt{x}$ è $[0;\\ +\\infty)$, che non è simmetrico: $1$ c'è, $-1$ no. Né pari né dispari." });
  } else {
    const domainText = interval ? `Il dominio $${setToLatex(closed(num(interval[0]), num(interval[1])))}$ è simmetrico rispetto a $0$.` : "Il dominio è $\\mathbb{R}$, simmetrico rispetto a $0$.";
    steps.push({ text: `${domainText} Calcola $f(-x)$ mettendo $-x$ **tra parentesi**: le potenze pari tolgono il segno, quelle dispari lo tengono${law.kind === "abs" ? ", e $|-x| = |x|$" : ""}.` });
    const minusF = law.kind === "poly" ? `f(-x) = ${polyAtMinus(law)}` : "";
    const value = parity === "even" ? `f(-x) = ${f} = f(x)` : parity === "odd" ? `f(-x) = -\\left(${f}\\right) = -f(x)` : "f(-x) \\ne f(x) \\text{ e } f(-x) \\ne -f(x)";
    steps.push({ text: minusF ? `$${minusF}$, quindi:\n\n$$${value}$$` : `$$${value}$$` });
    if (parity === "neither") {
      const fAt = (v: number): string => toLatex(num((surdAt(parityExpr(law), "x", Surd.from(v)) ?? Surd.ZERO).toRational()));
      steps.push({ text: `Per esserne sicuri basta un numero: $f(1) = ${fAt(1)}$ e $f(-1) = ${fAt(-1)}$, né uguali né opposti.` });
    }
  }
  steps.push({ text: `Quindi $f$ ${parity === "even" ? "è pari" : parity === "odd" ? "è dispari" : "non è né pari né dispari"}, e l'affermazione è ${model.truth ? "vera" : "falsa"}.` });
  return steps;
}

function monotoneSteps(model: Model & { task: "monotone" }): SolutionStep[] {
  const { law, where } = model;
  const verdict = monotonyOf(law, where);
  const steps: SolutionStep[] = [];
  switch (law.kind) {
    case "linear":
      steps.push({ text: law.m > 0
        ? `Se $x_1 < x_2$, moltiplicando per $${law.m}$, positivo, il verso resta: $${law.m}x_1 < ${law.m}x_2$, e sommando $${law.q}$ si ha $f(x_1) < f(x_2)$.`
        : `Se $x_1 < x_2$, moltiplicando per $${law.m}$, negativo, il verso **si inverte**: $${law.m}x_1 > ${law.m}x_2$, e sommando $${law.q}$ si ha $f(x_1) > f(x_2)$.` });
      break;
    case "square":
      steps.push({ text: `Il grafico è una parabola con il vertice in $x = ${law.h}$: scende a sinistra del vertice e sale a destra. Se $${law.h} \\le x_1 < x_2$, allora $f(x_2) - f(x_1) = (x_2 - x_1)(x_2 + x_1 - ${2 * law.h})$, prodotto di due positivi; a sinistra del vertice il secondo fattore è negativo.` });
      if (where === "all") steps.push({ text: `In tutto $\\mathbb{R}$ non è monotona: $f(${law.h - 1}) = f(${law.h + 1})$ e in mezzo $f(${law.h}) = ${law.c}$ è più piccolo.` });
      break;
    case "reciprocal":
      steps.push({ text: `Il grafico è quello di $${law.k < 0 ? "-" : ""}\\dfrac{${Math.abs(law.k)}}{x}$ spostato: in ognuno dei due pezzi, $x < ${law.h}$ e $x > ${law.h}$, $f$ è strettamente ${law.k > 0 ? "decrescente" : "crescente"}.` });
      if (where === "domain") {
        const [u, v] = [law.h - 1, law.h + 1];
        const fu = Rational.of(law.k, u - law.h);
        const fv = Rational.of(law.k, v - law.h);
        steps.push({ text: `Nel dominio intero no: $${u} < ${v}$, ma $f(${u}) = ${toLatex(num(fu))}$ e $f(${v}) = ${toLatex(num(fv))}$. Due pezzi monotoni non fanno una funzione monotona nella loro unione.` });
      }
      break;
  }
  const name = verdict === "increasing" ? "strettamente crescente" : verdict === "decreasing" ? "strettamente decrescente" : "non monotona";
  steps.push({ text: `Quindi nell'insieme dato $f$ è ${name}, e l'affermazione è ${model.truth ? "vera" : "falsa"}.` });
  return steps;
}

/** Il codice di chi risponde il contrario, quando nasce da un errore tipico. */
function errorOf(model: Model): ErrorCode | null {
  if (model.task === "monotone") return model.law.kind === "linear" && model.law.m < 0 ? "DISEQ.VERSO_NON_INVERTITO" : null;
  const parity = parityOf(model.law, model.interval);
  const symmetric = !model.interval || model.interval[0] === -model.interval[1];
  if (!symmetric || (model.law.kind === "sqrt" && model.law.k === null)) return null;
  // Il segno di (−x)ⁿ sbagliato scambia pari e dispari: vale sulle funzioni pari e su quelle dispari.
  if (parity !== "neither") return "CALC.MENO_POTENZA";
  // «Non pari, quindi dispari»: chi lo pensa dice vera «f è dispari».
  return model.claim === "odd" ? "LOG.NEGAZIONE_PER_OGNI" : null;
}

function draftOf(model: Model): ExerciseDraft {
  const error = errorOf(model);
  const hints: [string, string] = model.task === "parity"
    ? ["Pari: $f(-x) = f(x)$; dispari: $f(-x) = -f(x)$, per ogni $x$ del dominio. Che cosa devi controllare prima della formula?", "Guarda se il dominio è simmetrico rispetto a $0$; poi calcola $f(-x)$ con $-x$ tra parentesi e confrontalo con $f(x)$ e con $-f(x)$."]
    : ["Strettamente crescente: da $x_1 < x_2$ segue $f(x_1) < f(x_2)$, per ogni coppia dell'insieme. La monotonia dipende dall'insieme: quale è?", "Pensa al grafico nell'insieme dato: sale, scende, o fa tutte e due le cose? Per smentire basta una coppia di punti."];
  return {
    prompt: promptOf(model),
    answer: error ? { kind: "truefalse", correct: model.truth, error } : { kind: "truefalse", correct: model.truth },
    steps: model.task === "parity" ? paritySteps(model) : monotoneSteps(model),
    hints,
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function checkedTruth(model: Model): boolean {
  if (model.task === "parity") {
    const f = parityExpr(model.law);
    const inDomain = (v: Rational): boolean => (model.interval ? v.cmp(model.interval[0]) >= 0 && v.cmp(model.interval[1]) <= 0 : true) && surdAt(f, "x", Surd.from(v)) !== null;
    let even = true;
    let odd = true;
    for (let k = -40; k <= 40; k++) {
      const v = Rational.of(k, 4);
      if (!inDomain(v)) continue;
      if (!inDomain(v.neg())) return model.truth === false;
      const plus = surdAt(f, "x", Surd.from(v));
      const minus = surdAt(f, "x", Surd.from(v.neg()));
      if (!plus || !minus) return false;
      if (!minus.eq(plus)) even = false;
      if (!minus.eq(plus.neg())) odd = false;
    }
    return (model.claim === "even" ? even : odd) === model.truth;
  }
  // Monotonia: coppie di punti dell'insieme in ordine crescente, con il segno di f(x₂) − f(x₁).
  const f = monotoneExpr(model.law);
  const set = whereSet(model.law, model.where);
  const values: Rational[] = [];
  const valuesAt: Rational[] = [];
  for (let k = -60; k <= 60; k++) {
    const v = Rational.of(k, 6);
    if (!inSet(set, Surd.from(v))) continue;
    const value = surdAt(f, "x", Surd.from(v));
    if (!value) return false;
    values.push(v);
    valuesAt.push(value.toRational());
  }
  let increasing = true;
  let decreasing = true;
  for (let i = 0; i < values.length; i++) {
    for (let j = i + 1; j < values.length; j++) {
      const order = (valuesAt[j] as Rational).cmp(valuesAt[i] as Rational);
      if (order <= 0) increasing = false;
      if (order >= 0) decreasing = false;
    }
  }
  return (model.claim === "increasing" ? increasing : decreasing) === model.truth;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A06",
  lesson: "V1.M08.L06",
  title: "Monotonia e parità",
  levels: [1, 2, 3],
  errors: ["CALC.MENO_POTENZA", "LOG.NEGAZIONE_PER_OGNI", "DISEQ.VERSO_NON_INVERTITO"],
  limits: { maxInteger: 60, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify(exercise: Exercise) {
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return exercise.answer.kind === "truefalse" && exercise.answer.correct === model.truth && truthOf(model) === model.truth && checkedTruth(model);
  },
});
