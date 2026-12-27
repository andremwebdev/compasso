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
// Livello 4 «TOL», a cinque opzioni:
//   - cinque affermazioni dei livelli 1-3, ognuna su una funzione diversa: quale è vera, o quale è falsa;
//   - f pari e g dispari, note solo in un punto: quanto vale 2f(−3) − g(−3) + g(0). A volte manca davvero un dato:
//     g(0) = 0 perché g è dispari, ma f(0) non si sa;
//   - f strettamente crescente (o decrescente) senza formula: quale affermazione è sicuramente vera.
//
// Errori tipici (il codice va sulle affermazioni a cui risponde il contrario chi fa quell'errore):
//   CALC.MENO_POTENZA           f(−x) calcolato senza parentesi: (−x)⁴ preso −x⁴ o (−x)³ preso x³, che
//                               scambia pari e dispari (sulle funzioni pari o dispari);
//   LOG.NEGAZIONE_PER_OGNI      «non è pari, quindi è dispari» (sulle funzioni né pari né dispari);
//   DISEQ.VERSO_NON_INVERTITO   moltiplicando x₁ < x₂ per m < 0 il verso non si inverte (mx + q con m < 0).
// Le altre affermazioni (dominio non simmetrico, monotonia su un'unione) danno NON_CLASSIFICATO.
// Solo al livello 4:
//   LOG.DA_UN_ESEMPIO           quello che vale in un pezzo (1/x, x²) o per una funzione crescente (f(x) = x) preso per
//                               tutti i casi;
//   FUNZ.DOMINIO_CODOMINIO      parità giudicata dalla formula, con un dominio non simmetrico;
//   ALG.VALORE_ASSOLUTO_CASO    |f(x)| = 3 letta solo f(x) = 3;
//   CALC.REGOLA_SEGNI, CALC.CONFRONTO_NUMERI, LOG.DATI_INSUFFICIENTI  nelle altre due forme.
//
// Verifica: parità ricalcolata dalla formula del testo in tanti numeri (f(−v) contro f(v) e −f(v),
// e −v nel dominio); monotonia controllata su coppie ordinate di punti dell'insieme. Al livello 4 le funzioni senza
// formula si sostituiscono con molte funzioni vere: è sicuro solo quello che vale per tutte.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upoly } from "../../../motore/algebra/upoly";
import { abs, add, div, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, closed, setComplement, setIntersection, points, setToLatex, atLeast, atMost, greaterThan, lessThan, type RealSet } from "../../../motore/sets";
import { surdAt } from "../../comuni/equations";
import { inSet } from "../../comuni/inequalities";
import { numberOption, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";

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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un'affermazione sbagliata con l'errore di chi la sceglie. */
interface Slipped<C> {
  readonly error: ErrorCode;
  readonly claim: C;
}

/** Un'affermazione su una funzione f strettamente monotona in ℝ, di cui non si conosce la formula. */
type AbstractClaim =
  /** c·f(a) < c·f(b), oppure con >. */
  | { readonly kind: "order"; readonly a: number; readonly b: number; readonly c: number; readonly rel: "<" | ">" }
  /** f(p) > 0 oppure f(p) < 0. */
  | { readonly kind: "sign"; readonly p: number; readonly rel: "<" | ">" }
  /** f(−p) = −f(p). */
  | { readonly kind: "odd"; readonly p: number }
  /** L'equazione f(x) = v (o |f(x)| = v, con v > 0) ha al più, almeno, esattamente una soluzione. */
  | { readonly kind: "solutions"; readonly v: number; readonly how: "atMost" | "atLeast" | "exactly"; readonly absolute?: true }
  /** La funzione f(−x), o −c·f(x), è strettamente crescente (o decrescente). */
  | { readonly kind: "transformed"; readonly by: "mirror" | number; readonly increasing: boolean };

type TolModel =
  | { readonly kind: "catalog"; readonly ask: "vera" | "falsa"; readonly right: Claim; readonly wrong: readonly Slipped<Claim>[] }
  /** α·f(−a) + β·g(−a) + γ·h(0), con h = g (che vale 0) oppure f (che non si sa); `fEven`: f è la pari. */
  | { readonly kind: "values"; readonly fEven: boolean; readonly a: number; readonly F: number; readonly G: number; readonly alpha: number; readonly beta: number; readonly gamma: number; readonly zeroOf: "odd" | "even" }
  | { readonly kind: "abstract"; readonly increasing: boolean; readonly right: AbstractClaim; readonly wrong: readonly Slipped<AbstractClaim>[] };

type CatalogModel = Extract<TolModel, { kind: "catalog" }>;
type ValuesModel = Extract<TolModel, { kind: "values" }>;
type AbstractModel = Extract<TolModel, { kind: "abstract" }>;

function buildLevel4(rng: Rng_): TolModel {
  switch (rng.pick(["catalog", "catalog", "catalog", "values", "values", "abstract", "abstract"] as const)) {
    case "catalog":
      return drawCatalog(rng);
    case "values":
      return drawValues(rng);
    case "abstract":
      return drawAbstract(rng);
  }
}

// — Cinque affermazioni su cinque funzioni —

/** Un'affermazione di parità su una funzione pari o dispari (dominio simmetrico), vera o falsa. */
function symmetricClaim(rng: Rng_, truth: boolean): Claim {
  const parity = rng.pick(["even", "odd"] as const);
  const { law, interval } = rng.bool(0.6) ? parityLaw(3, rng, parity) : parityLaw(2, rng, parity);
  return { task: "parity", law, interval, claim: truth === (parity === "even") ? "even" : "odd" };
}

/** −kx + q, oppure −k/(x − h) in uno dei due pezzi: chi non inverte il verso risponde il contrario. */
function invertedClaim(rng: Rng_, truth: boolean, shape: "linear" | "reciprocal"): Claim {
  if (shape === "linear") {
    const law: MonotoneLaw = { kind: "linear", m: -rng.int(1, 6), q: rng.intExcept(-9, 9, [0]) };
    return { task: "monotone", law, where: rng.pick(["all", "domain"] as const), claim: truth ? "decreasing" : "increasing" };
  }
  const law: MonotoneLaw = { kind: "reciprocal", k: -rng.int(1, 6), h: rng.int(-4, 4) };
  return { task: "monotone", law, where: rng.pick(["openRight", "openLeft"] as const), claim: truth ? "increasing" : "decreasing" };
}

/** Una formula pari o dispari in un intervallo non simmetrico: l'affermazione che guarda solo la formula. */
function intervalClaim(rng: Rng_): Claim {
  const claim = rng.pick(["even", "odd"] as const);
  const a = rng.int(1, 4);
  const b = a + rng.int(1, 3);
  return { task: "parity", law: polyLaw(rng, 2, claim), interval: rng.bool() ? [-a, b] : [-b, a], claim };
}

/** Una funzione monotona solo a pezzi, con l'affermazione che vale in un pezzo estesa a tutto l'insieme. */
function piecesClaim(rng: Rng_): Claim {
  if (rng.bool(0.4)) return { task: "monotone", law: { kind: "square", h: rng.int(-4, 4), c: rng.int(-5, 5) }, where: "all", claim: "increasing" };
  const k = rng.intExcept(-6, 6, [0]);
  return { task: "monotone", law: { kind: "reciprocal", k, h: rng.int(-4, 4) }, where: "domain", claim: k > 0 ? "decreasing" : "increasing" };
}

/** Né pari né dispari, detta dispari perché non è pari. */
const neitherClaim = (rng: Rng_): Claim => ({ task: "parity", law: polyLaw(rng, rng.pick([2, 3]), "neither"), interval: null, claim: "odd" });

/** Un'affermazione vera e senza trappole: un pezzo di parabola, un ramo di k/(x − h). */
function plainTrueClaim(rng: Rng_): Claim {
  const side = rng.bool();
  if (rng.bool()) return { task: "monotone", law: { kind: "square", h: rng.int(-4, 4), c: rng.int(-5, 5) }, where: side ? "right" : "left", claim: side ? "increasing" : "decreasing" };
  return { task: "monotone", law: { kind: "reciprocal", k: rng.int(1, 6), h: rng.int(-4, 4) }, where: side ? "openRight" : "openLeft", claim: "decreasing" };
}

function drawCatalog(rng: Rng_): CatalogModel {
  const ask = rng.pick(["vera", "vera", "falsa"] as const);
  const falseClaims: readonly (() => Slipped<Claim>)[] = [
    () => ({ error: "CALC.MENO_POTENZA", claim: symmetricClaim(rng, false) }),
    () => ({ error: "DISEQ.VERSO_NON_INVERTITO", claim: invertedClaim(rng, false, rng.pick(["linear", "reciprocal"] as const)) }),
    () => ({ error: "FUNZ.DOMINIO_CODOMINIO", claim: intervalClaim(rng) }),
    () => ({ error: "LOG.DA_UN_ESEMPIO", claim: piecesClaim(rng) }),
    () => ({ error: "LOG.NEGAZIONE_PER_OGNI", claim: neitherClaim(rng) }),
  ];
  if (ask === "vera") {
    const wrong = rng.sample(falseClaims, TOL_WRONG).map((make) => make());
    const right = rng.pick([() => symmetricClaim(rng, true), () => symmetricClaim(rng, true), () => invertedClaim(rng, true, "linear"), () => invertedClaim(rng, true, "reciprocal"), () => plainTrueClaim(rng)])();
    return distinctFunctions([right, ...wrong.map((item) => item.claim)]) ? { kind: "catalog", ask, right, wrong } : drawCatalog(rng);
  }
  // Quale è falsa: le quattro vere sono quelle che un errore tipico fa sembrare false.
  const wrong: Slipped<Claim>[] = [
    { error: "CALC.MENO_POTENZA", claim: symmetricClaim(rng, true) },
    { error: "CALC.MENO_POTENZA", claim: symmetricClaim(rng, true) },
    { error: "DISEQ.VERSO_NON_INVERTITO", claim: invertedClaim(rng, true, "linear") },
    { error: "DISEQ.VERSO_NON_INVERTITO", claim: invertedClaim(rng, true, "reciprocal") },
  ];
  const right = rng.pick(falseClaims)().claim;
  return distinctFunctions([right, ...wrong.map((item) => item.claim)]) ? { kind: "catalog", ask, right, wrong } : drawCatalog(rng);
}

const claimFunction = (claim: Claim): string => toLatex(claim.task === "parity" ? parityExpr(claim.law) : monotoneExpr(claim.law));
const distinctFunctions = (claims: readonly Claim[]): boolean => new Set(claims.map(claimFunction)).size === claims.length;

function claimText(claim: Claim): string {
  const f = claimFunction(claim);
  if (claim.task === "parity") {
    const domain = claim.interval ? `, con dominio $${setToLatex(closed(num(claim.interval[0]), num(claim.interval[1])))}$,` : "";
    return `$f(x) = ${f}$${domain} è ${claim.claim === "even" ? "pari" : "dispari"}`;
  }
  const where = claim.where === "domain" ? "nel suo dominio" : `in $${setToLatex(whereSet(claim.law, claim.where))}$`;
  return `$f(x) = ${f}$ è strettamente ${claim.claim === "increasing" ? "crescente" : "decrescente"} ${where}`;
}

/** Perché l'affermazione è vera o falsa, in una riga. */
function claimReason(claim: Claim): string {
  if (claim.task === "parity") {
    const { law, interval } = claim;
    if (interval && interval[0] !== -interval[1]) {
      const [inside, outside] = interval[1] > -interval[0] ? [interval[1], -interval[1]] : [interval[0], -interval[0]];
      return `il dominio non è simmetrico ($${inside}$ c'è, $${outside}$ no), quindi non è né pari né dispari`;
    }
    const parity = parityOf(law, interval);
    if (parity === "neither") {
      const at = (v: number): string => toLatex(num((surdAt(parityExpr(law), "x", Surd.from(v)) ?? Surd.ZERO).toRational()));
      return `$f(1) = ${at(1)}$ e $f(-1) = ${at(-1)}$, né uguali né opposti: non è né pari né dispari`;
    }
    return `mettendo $-x$ tra parentesi viene $f(-x) = ${parity === "even" ? "" : "-"}f(x)$: è ${parity === "even" ? "pari" : "dispari"}`;
  }
  const { law, where } = claim;
  switch (law.kind) {
    case "linear":
      return `il coefficiente di $x$ è $${law.m}$, negativo: moltiplicando $x_1 < x_2$ il verso si inverte e la retta scende`;
    case "square":
      return where === "all"
        ? `scende fino al vertice, in $x = ${law.h}$, e poi sale: in $\\mathbb{R}$ non è monotona`
        : `il vertice è in $x = ${law.h}$: da lì in poi la parabola sale, prima scende`;
    case "reciprocal": {
      const piece = law.k > 0 ? "scende" : "sale";
      if (where !== "domain") return `in ognuno dei due pezzi, $x < ${law.h}$ e $x > ${law.h}$, il grafico ${piece}`;
      const [u, v] = [law.h - 1, law.h + 1];
      return `${piece} in ognuno dei due pezzi, ma non nella loro unione: $${u} < ${v}$ e $f(${u}) = ${-law.k} ${law.k > 0 ? "<" : ">"} ${law.k} = f(${v})$`;
    }
  }
}

function catalogDraft({ ask, right, wrong }: CatalogModel): ExerciseDraft {
  const others = ask === "vera" ? "false" : "vere";
  return {
    prompt: `Quale delle seguenti affermazioni è **${ask}**?`,
    answer: { kind: "choice", correct: claimText(right), wrong: wrong.map(({ error, claim }) => ({ error, value: claimText(claim) })) },
    steps: [
      { text: `**Quella ${ask}** è «${claimText(right)}»: ${claimReason(right)}.` },
      { text: `**Le altre sono ${others}.**\n\n${wrong.map(({ claim }) => `- $f(x) = ${claimFunction(claim)}$: ${claimReason(claim)}.`).join("\n")}` },
    ],
    hints: [
      "Per la parità guarda prima il dominio, poi $f(-x)$. Per la monotonia guarda **in quale insieme** è detta.",
      "Per smentire un'affermazione basta un numero, o una coppia di numeri: prova con $1$ e $-1$, o con due punti ai lati di quello che la formula non accetta.",
    ],
  };
}

// — Una pari e una dispari, note in un punto —

function drawValues(rng: Rng_): ValuesModel {
  for (;;) {
    const model: ValuesModel = {
      kind: "values", fEven: rng.bool(), a: rng.int(1, 6), F: rng.intExcept(-7, 7, [0]), G: rng.intExcept(-7, 7, [0]),
      alpha: rng.pick([1, 1, 2, 3]), beta: rng.pick([1, -1, 2, -2, 3]), gamma: rng.pick([1, 1, -1, 2, 4]), zeroOf: rng.pick(["odd", "odd", "even"] as const),
    };
    if (Math.abs(model.alpha * model.F) !== Math.abs(model.beta * model.G)) return model;
  }
}

/** Il nome della funzione valutata in 0. */
const zeroName = ({ fEven, zeroOf }: ValuesModel): "f" | "g" => ((zeroOf === "even") === fEven ? "f" : "g");

function valuesAnswer(model: ValuesModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const { fEven, F, G, alpha, beta, zeroOf } = model;
  const [first, second] = [alpha * F, beta * G];
  // f(−a) = ±f(a) e g(−a) = ±g(a): il segno di ciascuna.
  const combine = (sf: number, sg: number): number => sf * first + sg * second;
  const right = fEven ? combine(1, -1) : combine(-1, 1);
  const missing: TolOption = { text: `non si può dire: $${zeroName(model)}(0)$ non è dato`, key: "dati insufficienti" };
  const slip = (error: ErrorCode, value: number, note: string): TolSlip => ({ ...numberOption(value), error, note });
  // f(−a) si legge dalla parità della funzione: per la pari il meno sparisce, per la dispari esce (D03-10).
  const [evenName, oddName] = fEven ? ["f", "g"] : ["g", "f"];
  const evenRule = `$${evenName}$ è **pari**: $${evenName}(-x) = ${evenName}(x)$, il meno sparisce`;
  const oddRule = `$${oddName}$ è **dispari**: $${oddName}(-x) = -${oddName}(x)$, il meno esce davanti`;
  const slips = [
    // Il meno dell'argomento lasciato cadere, o portato fuori, per tutte e due.
    slip("CALC.REGOLA_SEGNI", combine(1, 1), `Qui il meno è sparito in tutte e due. ${evenRule}; ${oddRule}.`),
    slip("CALC.MENO_POTENZA", combine(-1, -1), `Qui il meno è uscito in tutte e due, come se fossero tutte e due dispari. ${oddRule}; ${evenRule}.`),
    slip("CALC.MENO_POTENZA", 0 - right, `Qui pari e dispari sono scambiate. ${evenRule}; ${oddRule}.`),
  ];
  if (zeroOf === "odd") return { correct: numberOption(right), wrong: tolWrongs(numberOption(right), [{ ...missing, error: "LOG.DATI_INSUFFICIENTI" }, ...slips]) };
  // f(0) = 0 vale per le dispari, non per le pari.
  const zeroGiven = `Il conto usa $${zeroName(model)}(0) = 0$, che però vale solo per le funzioni **dispari**: $${zeroName(model)}$ è pari e in $0$ può valere qualunque numero, per esempio $x^2 + 5$ vale $5$.`;
  return { correct: missing, wrong: tolWrongs(missing, [slip("LOG.DA_UN_ESEMPIO", right, zeroGiven), ...slips]) };
}

/** k·f(…) in una somma: il primo termine senza +. */
const piece = (k: number, name: string, first = false): string => `${k < 0 ? (first ? "-" : " - ") : first ? "" : " + "}${Math.abs(k) === 1 ? "" : Math.abs(k)}${name}`;

function valuesDraft(model: ValuesModel): ExerciseDraft {
  const { fEven, a, F, G, alpha, beta, gamma, zeroOf } = model;
  const { correct, wrong } = valuesAnswer(model);
  const name = zeroName(model);
  const expression = `${piece(alpha, `f(-${a})`, true)}${piece(beta, `g(-${a})`)}${piece(gamma, `${name}(0)`)}`;
  const [vf, vg] = fEven ? [F, -G] : [-F, G];
  const inParens = (v: number): string => (v < 0 ? `(${v})` : `${v}`);
  const rule = (even: boolean, letter: string, value: number): string => (even ? `$${letter}$ è pari: $${letter}(-${a}) = ${letter}(${a}) = ${value}$` : `$${letter}$ è dispari: $${letter}(-${a}) = -${letter}(${a}) = ${0 - value}$`);
  const sum = alpha * vf + beta * vg;
  return {
    prompt: `Le funzioni $f$ e $g$ sono definite in tutto $\\mathbb{R}$; $f$ è ${fEven ? "pari" : "dispari"}, $g$ è ${fEven ? "dispari" : "pari"}, $f(${a}) = ${F}$ e $g(${a}) = ${G}$. Il valore di $${expression}$ è:`,
    answer: { kind: "choice", correct: correct.text, wrong },
    steps: [
      { text: `**In $-${a}$.** ${rule(fEven, "f", F)}. ${rule(!fEven, "g", G)}.` },
      {
        text: zeroOf === "odd"
          ? `**In $0$.** $${name}$ è dispari e definita in $0$: $${name}(0) = -${name}(0)$, quindi $${name}(0) = 0$. Non serve che il testo lo dica.`
          : `**In $0$.** $${name}$ è pari: la definizione dice solo $${name}(0) = ${name}(0)$, quindi $${name}(0)$ può essere un numero qualsiasi. (Sono le funzioni **dispari** a valere $0$ in $0$.)`,
      },
      {
        text: zeroOf === "odd"
          ? `**Il conto.**\n\n$$${piece(alpha, `\\cdot ${inParens(vf)}`, true).replace(/^(-?)\\cdot /, "$1")}${piece(beta, `\\cdot ${inParens(vg)}`).replace(/([+-] )\\cdot /, "$1")} = ${sum}$$`
          : `**Il conto** si ferma a $${sum}${piece(gamma, `${name}(0)`)}$, che dipende da un numero non dato: non si può dire.`,
      },
    ],
    hints: [
      "Pari: $f(-x) = f(x)$. Dispari: $f(-x) = -f(x)$. Riscrivi i valori in $-x$ con quelli dati.",
      `Resta il valore in $0$: che cosa dice la definizione di funzione ${zeroOf === "odd" ? "dispari" : "pari"} quando $x = 0$?`,
    ],
  };
}

// — Una funzione monotona senza formula —

/** Funzioni strettamente crescenti in ℝ, diverse tra loro per segno, zeri e simmetrie: per decidere che cosa è sicuro. */
const INCREASING_SAMPLES: readonly ((v: number) => number)[] = [
  (v) => v, (v) => v ** 3, (v) => 2 * v + 25, (v) => v - 40, (v) => 2 ** v, (v) => -(2 ** -v), (v) => v / (1 + Math.abs(v)) + 3, (v) => v + Math.sin(v) / 2 - 1,
];

/** Vero se l'affermazione vale per ogni funzione di prova con la monotonia data. */
function surelyTrue(claim: AbstractClaim, increasing: boolean): boolean {
  const samples = increasing ? INCREASING_SAMPLES : INCREASING_SAMPLES.map((f) => (v: number): number => -f(v));
  const compare = (left: number, right: number, rel: "<" | ">"): boolean => (rel === "<" ? left < right : left > right);
  return samples.every((f) => {
    switch (claim.kind) {
      case "order":
        return compare(claim.c * f(claim.a), claim.c * f(claim.b), claim.rel);
      case "sign":
        return compare(f(claim.p), 0, claim.rel);
      case "odd":
        return Math.abs(f(-claim.p) + f(claim.p)) < 1e-9;
      case "solutions": {
        // Una funzione strettamente monotona passa per v al più una volta: ci passa se cambia lato tra −60 e 60.
        const crosses = (v: number): number => ((f(-60) - v) * (f(60) - v) < 0 ? 1 : 0);
        const count = crosses(claim.v) + (claim.absolute ? crosses(-claim.v) : 0);
        return claim.how === "atMost" ? count <= 1 : claim.how === "atLeast" ? count >= 1 : count === 1;
      }
      case "transformed": {
        const g = (v: number): number => (claim.by === "mirror" ? f(-v) : claim.by * f(v));
        return [-5, -2, -1, 0, 1, 3, 6].every((v, i, all) => i === 0 || g(v) > g(all[i - 1] as number) === claim.increasing);
      }
    }
  });
}

function drawAbstract(rng: Rng_): AbstractModel {
  const increasing = rng.bool();
  const p = rng.int(1, 5);
  const [a, b] = rng.sample([-7, -6, -5, -4, -3, -2, -1], 2) as [number, number];
  const [u, v] = rng.sample([-4, -3, -2, 0, 1, 2, 3, 5], 2) as [number, number];
  const scale = -rng.int(1, 4);
  const level = rng.pick([0, 0, rng.intExcept(-5, 5, [0])]);
  const by = rng.pick(["mirror", -rng.int(1, 3)] as const);
  // La versione giusta di ogni confronto: tra f(a) e f(b), e con il numero negativo davanti.
  const relOf = (first: number, second: number, c: number): "<" | ">" => (first < second === increasing === c > 0 ? "<" : ">");
  const other = (rel: "<" | ">"): "<" | ">" => (rel === "<" ? ">" : "<");
  const plain = relOf(a, b, 1);
  const scaled = relOf(u, v, scale);
  const trueClaims: readonly AbstractClaim[] = [
    { kind: "order", a, b, c: 1, rel: plain },
    { kind: "order", a: u, b: v, c: scale, rel: scaled },
    { kind: "solutions", v: level, how: "atMost" },
    { kind: "transformed", by, increasing: !increasing },
  ];
  const falseClaims: readonly Slipped<AbstractClaim>[] = [
    // −7 creduto maggiore di −3, oppure il verso che una funzione decrescente inverte.
    { error: increasing ? "CALC.CONFRONTO_NUMERI" : "DISEQ.VERSO_NON_INVERTITO", claim: { kind: "order", a, b, c: 1, rel: other(plain) } },
    { error: "DISEQ.VERSO_NON_INVERTITO", claim: { kind: "order", a: u, b: v, c: scale, rel: other(scaled) } },
    { error: "LOG.DA_UN_ESEMPIO", claim: { kind: "solutions", v: level, how: rng.pick(["atLeast", "exactly"] as const) } },
    { error: "DISEQ.VERSO_NON_INVERTITO", claim: { kind: "transformed", by, increasing } },
  ];
  const pick = rng.int(0, 3);
  // Della stessa affermazione giusta non si mostra il contrario: basterebbe quello a trovarla.
  const rest = rng.sample(falseClaims.filter((_, i) => i !== pick), 2);
  const examples: readonly Slipped<AbstractClaim>[] = rng.sample<Slipped<AbstractClaim>>([
    { error: "LOG.DA_UN_ESEMPIO", claim: rng.bool() ? { kind: "sign", p, rel: increasing ? ">" : "<" } : { kind: "sign", p: -p, rel: increasing ? "<" : ">" } },
    { error: "LOG.DA_UN_ESEMPIO", claim: { kind: "odd", p: rng.int(1, 6) } },
    { error: "ALG.VALORE_ASSOLUTO_CASO", claim: { kind: "solutions", v: rng.int(1, 6), how: "atMost", absolute: true } },
  ], 2);
  return { kind: "abstract", increasing, right: trueClaims[pick] as AbstractClaim, wrong: rng.shuffle([...rest, ...examples]) };
}

const HOW_TEXT = { atMost: "al più una soluzione", atLeast: "almeno una soluzione", exactly: "esattamente una soluzione" } as const;
const scaledF = (c: number, at: string): string => piece(c, `f(${at})`, true);

function abstractText(claim: AbstractClaim): string {
  switch (claim.kind) {
    case "order":
      return `$${scaledF(claim.c, String(claim.a))} ${claim.rel} ${scaledF(claim.c, String(claim.b))}$`;
    case "sign":
      return `$f(${claim.p}) ${claim.rel} 0$`;
    case "odd":
      return `$f(-${claim.p}) = -f(${claim.p})$`;
    case "solutions":
      return `l'equazione $${claim.absolute ? "|f(x)|" : "f(x)"} = ${claim.v}$ ha ${HOW_TEXT[claim.how]}`;
    case "transformed":
      return `la funzione $${claim.by === "mirror" ? "f(-x)" : scaledF(claim.by, "x")}$ è strettamente ${claim.increasing ? "crescente" : "decrescente"}`;
  }
}

function abstractReason(claim: AbstractClaim, increasing: boolean): string {
  const word = increasing ? "crescente" : "decrescente";
  switch (claim.kind) {
    case "order": {
      const [low, high] = [Math.min(claim.a, claim.b), Math.max(claim.a, claim.b)];
      const base = `$${low} < ${high}$ e $f$ è ${word}, quindi $f(${low}) ${increasing ? "<" : ">"} f(${high})$`;
      return claim.c === 1 ? base : `${base}; moltiplicando per $${claim.c}$, negativo, il verso si inverte`;
    }
    case "sign":
    case "odd": {
      // Una retta spostata in basso (o in alto) quanto basta: nel punto dato ha il segno opposto.
      const shift = claim.kind === "sign" && claim.rel === "<" ? 40 : -40;
      const example = `${increasing ? "x" : "-x"} ${shift < 0 ? "-" : "+"} 40`;
      const at = (v: number): number => (increasing ? v : -v) + shift;
      const values = claim.kind === "sign" ? `$f(${claim.p}) = ${at(claim.p)}$` : `$f(-${claim.p}) = ${at(-claim.p)}$ e $f(${claim.p}) = ${at(claim.p)}$`;
      return `con $f(x) = ${example}$, che è strettamente ${word}, viene ${values}`;
    }
    case "solutions":
      if (claim.absolute) return `$|f(x)| = ${claim.v}$ vuol dire $f(x) = ${claim.v}$ **oppure** $f(x) = -${claim.v}$, e ognuna può avere una soluzione: con $f(x) = ${increasing ? "x" : "-x"}$ sono due`;
      return claim.how === "atMost"
        ? `due soluzioni diverse avrebbero lo stesso valore $${claim.v}$, ma una funzione strettamente monotona è iniettiva`
        : "di sicuro le soluzioni non sono più di una, ma possono anche mancare: una funzione può crescere (o decrescere) sempre senza raggiungere quel valore";
    case "transformed":
      return claim.by === "mirror"
        ? `se $x_1 < x_2$ allora $-x_1 > -x_2$: con $-x$ al posto di $x$ la monotonia si scambia`
        : `moltiplicando per $${claim.by}$, negativo, il verso si inverte: la monotonia si scambia`;
  }
}

function abstractDraft({ increasing, right, wrong }: AbstractModel): ExerciseDraft {
  return {
    prompt: `La funzione $f$ è strettamente ${increasing ? "crescente" : "decrescente"} in $\\mathbb{R}$. Non si sa altro. Quale affermazione è **sicuramente vera**?`,
    answer: { kind: "choice", correct: abstractText(right), wrong: wrong.map(({ error, claim }) => ({ error, value: abstractText(claim) })) },
    steps: [
      { text: `**È sicura:** ${abstractText(right)}. Infatti ${abstractReason(right, increasing)}.` },
      { text: `**Le altre no.**\n\n${wrong.map(({ claim }) => `- «${abstractText(claim)}»: ${abstractReason(claim, increasing)}.`).join("\n")}` },
    ],
    hints: [
      `Strettamente ${increasing ? "crescente" : "decrescente"}: da $x_1 < x_2$ segue $f(x_1) ${increasing ? "<" : ">"} f(x_2)$. Dice qualcosa sul **segno** dei valori?`,
      "Prova a smentire ogni affermazione con una funzione semplice, per esempio una retta spostata molto in alto o molto in basso.",
    ],
  };
}

// — Testo e verifica —

const tolDraft = (model: TolModel): ExerciseDraft => (model.kind === "catalog" ? catalogDraft(model) : model.kind === "values" ? valuesDraft(model) : abstractDraft(model));

/** La somma con funzioni vere al posto di f e g: il suo valore se è sempre lo stesso, null se cambia. */
function sampledValue(model: ValuesModel): number | null {
  const { fEven, a, F, G, alpha, beta, gamma } = model;
  const results = [0, 1, -2, 5].map((t) => {
    // Con questi polinomi la pari vale P in a e la dispari vale D in a, qualunque sia t.
    const [P, D] = fEven ? [F, G] : [G, F];
    const even = (v: number): number => P + t * (v * v - a * a);
    const odd = (v: number): number => (D * v) / a + t * v * (v * v - a * a);
    const [f, g] = fEven ? [even, odd] : [odd, even];
    return alpha * f(-a) + beta * g(-a) + gamma * (zeroName(model) === "f" ? f(0) : g(0));
  });
  return results.every((value) => Math.abs(value - (results[0] as number)) < 1e-9) ? Math.round(results[0] as number) : null;
}

function tolHolds(model: TolModel, correct: RichText): boolean {
  switch (model.kind) {
    case "catalog": {
      const wanted = model.ask === "vera";
      const holds = (claim: Claim, truth: boolean): boolean => truthOf(claim) === truth && checkedTruth({ ...claim, truth } as Model);
      return correct === claimText(model.right) && holds(model.right, wanted) && model.wrong.every(({ claim }) => holds(claim, !wanted));
    }
    case "values": {
      const value = sampledValue(model);
      return value === null ? model.zeroOf === "even" && correct === valuesAnswer(model).correct.text : correct === numberOption(value).text;
    }
    case "abstract":
      return correct === abstractText(model.right) && surelyTrue(model.right, model.increasing) && model.wrong.every(({ claim }) => !surelyTrue(claim, model.increasing));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A06",
  lesson: "V1.M08.L06",
  title: "Monotonia e parità",
  levels: [1, 2, 3, 4],
  errors: [
    "CALC.MENO_POTENZA", "LOG.NEGAZIONE_PER_OGNI", "DISEQ.VERSO_NON_INVERTITO",
    "LOG.DA_UN_ESEMPIO", "FUNZ.DOMINIO_CODOMINIO", "ALG.VALORE_ASSOLUTO_CASO", "CALC.REGOLA_SEGNI", "CALC.CONFRONTO_NUMERI", "LOG.DATI_INSUFFICIENTI",
  ],
  limits: { maxInteger: 60, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify(exercise: Exercise) {
    if (exercise.level === 4) return exercise.answer.kind === "choice" && tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise.answer.correct);
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return exercise.answer.kind === "truefalse" && exercise.answer.correct === model.truth && truthOf(model) === model.truth && checkedTruth(model);
  },
});
