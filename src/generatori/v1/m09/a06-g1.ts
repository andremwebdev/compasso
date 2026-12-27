// V1.M09.A06.g1 — Equazioni logaritmiche con le condizioni di esistenza (risposta: insieme).
//
// Costruzione all'indietro, con il metodo della lezione V1.M09.L06 (condizioni, un logaritmo per
// membro, togli i logaritmi, controlla):
//   «numero»    log_a(mx + q) = c: si sceglie la soluzione x₀ e si ricava q = a^c − m·x₀;
//   «due»       log_a(m₁x + q₁) = log_a(m₂x + q₂): si sceglie x₀ e i due argomenti che lì coincidono;
//               al livello 3 l'argomento in x₀ è negativo (equazione impossibile);
//   «somma»     log_a(x − p₁) + log_a(x − p₂) = c (o = log_a K): si scelgono le due soluzioni r, r' di
//               (x − p₁)(x − p₂) = K, una accettabile e una da scartare (scartarle tutte e due non si può: con
//               K > 0 la più grande supera sempre p₂, e la forma che le chiedeva non usciva mai, D01-10);
//   «quadrato»  (log_a x)² − s·log_a x + p = 0: si scelgono t₁, t₂ (anche negativi), x = a^t.
//
// Livello 1: «numero»; «due» con soluzione accettabile.
// Livello 2: «somma» con una soluzione da scartare; «numero» con c negativo o nullo.
// Livello 3: «quadrato», anche in base e (x = e², x = 1/e); «prodotto» (qui sotto) con una soluzione da
//            scartare; «due» impossibile.
// Livello 4 «TOL», tre forme con una condizione o una proprietà nascosta:
//   «doppio»    2·log_a(x − p) = log_a(mx + q): log_a(x − p)² chiede x > p, non solo x ≠ p; si scelgono
//               p e le due soluzioni di (x − p)² = mx + q, una da scartare;
//   «prodotto»  log_a(x − p₁) + log_a(x − p₂) = log_a(mx + q), con una soluzione da scartare;
//               in queste due forme ogni tanto si scartano tutte e due, e l'equazione è impossibile;
//   «potenza»   (log_a x)² − log_a xᵏ + P = 0, con log_a xᵏ = k·log_a x: si scelgono t₁ + t₂ = k; se
//               P = 0 si scrive (log_a x)² = log_a xᵏ, e chi divide per log_a x perde x = 1.
//
// Errori tipici, rifatti sui numeri:
//   CALC.SEGNO_TRASPORTO        il termine noto passa all'altro membro senza cambiare segno;
//   ALG.COEFFICIENTE_INVERTITO  da Ax = B scrive x = A/B;
//   COND.LOGARITMO              tiene le soluzioni che violano le condizioni di esistenza;
//   ALG.LOG_SOMMA               log_a A + log_a B riunito come log_a(A + B);
//   ALG.FORMULA_RISOLUTIVA      soluzioni dell'equazione di secondo grado con i segni scambiati;
//   ALG.INCOGNITA_AUSILIARIA    i valori di t = log_a x presi per soluzioni;
//   CALC.ESPONENTE_NEGATIVO     a^(−n) scritto −aⁿ;
//   ALG.LOG_POTENZA             (livello 4) 2·log_a(x − p) letto log_a(2(x − p)); (log_a x)² letto 2·log_a x;
//   ALG.QUADRATO_BINOMIO        (livello 4) (x − p)² scritto x² + p²;
//   ALG.DIVISIONE_PER_INCOGNITA (livello 4) diviso per log_a x: si perde x = 1.
// Al livello 4 COND.LOGARITMO compare anche con le condizioni sostituite da «x > 0».
//
// Verifica: per un'altra strada. L'equazione senza logaritmi (o in t) si risolve con il motore
// (`polynomialZeros`), i candidati si provano sull'equazione di partenza (argomenti positivi, membri
// uguali): devono restare esattamente le soluzioni della risposta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { div, e, evaluate, ln, log, mul, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import type { Surd } from "../../../motore/numbers/surd";
import { upoly } from "../../../motore/algebra/upoly";
import { surdToExpr } from "../../../motore/algebra/expand";
import { Rng } from "../../../motore/random/rng";
import { emptySet, greaterThan, points, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { cleanSurds, polynomialZeros, step } from "../../comuni/equations";
import { quadraticZeros } from "../../comuni/inequalities";
import { both } from "../../comuni/tol";
import { distinctWrongSets, markRare, endpointHas } from "../../comuni/wrong";
import { inside, linear, sum, times } from "../../comuni/writing";

const CODE = "V1.M09.A06.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");
const t = sym("t");
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Base = 2 | 3 | 5 | 10 | "e";

type Model =
  | { readonly form: "number"; readonly base: Exclude<Base, "e">; readonly m: number; readonly q: Rational; readonly c: number }
  | { readonly form: "two"; readonly base: Base; readonly m1: number; readonly q1: number; readonly m2: number; readonly q2: number }
  | { readonly form: "sum"; readonly base: Exclude<Base, "e">; readonly p1: number; readonly p2: number; readonly K: number; readonly asLog: boolean }
  | { readonly form: "square"; readonly base: Base; readonly t1: number; readonly t2: number }
  // Livello 4.
  | { readonly form: "double"; readonly base: Base; readonly p: number; readonly m: number; readonly q: number; readonly swapped: boolean }
  | { readonly form: "product"; readonly base: Base; readonly p1: number; readonly p2: number; readonly m: number; readonly q: number }
  | { readonly form: "power"; readonly base: Base; readonly t1: number; readonly t2: number };

// ───────────────────────────── scrittura ─────────────────────────────

const logOf = (base: Base, arg: Expr): Expr => (base === "e" ? ln(arg) : log(base, arg));
const baseLatex = (base: Base): string => (base === "e" ? "e" : String(base));

/** a^t come numero: intero, frazione, oppure potenza di e (e², 1/e). */
function powerValue(base: Base, n: number): Expr {
  if (base === "e") return n === 0 ? num(1) : n === 1 ? e : n > 0 ? pow(e, n) : div(1, n === -1 ? e : pow(e, -n));
  return num(R(base).pow(n));
}

function sides(model: Model): [Expr, Expr] {
  switch (model.form) {
    case "number":
      return [logOf(model.base, argOf(model)), num(model.c)];
    case "two":
      return [logOf(model.base, inside(model.m1, model.q1)), logOf(model.base, inside(model.m2, model.q2))];
    case "sum": {
      const left = sum(logOf(model.base, model.p1 === 0 ? x : linear(1, -model.p1)), logOf(model.base, linear(1, -model.p2)));
      const kExp = exponentOf(model.base, model.K);
      return [left, model.asLog || kExp === null ? logOf(model.base, num(model.K)) : num(kExp)];
    }
    case "square": {
      const L = logOf(model.base, x);
      return [sum(pow(L, 2), times(-(model.t1 + model.t2), L), num(model.t1 * model.t2)), num(0)];
    }
    case "double": {
      const members: [Expr, Expr] = [times(2, logOf(model.base, linear(1, -model.p))), logOf(model.base, inside(model.m, model.q))];
      return model.swapped ? [members[1], members[0]] : members;
    }
    case "product":
      return [sum(logOf(model.base, linear(1, -model.p1)), logOf(model.base, linear(1, -model.p2))), logOf(model.base, inside(model.m, model.q))];
    case "power": {
      const { base, t1, t2 } = model;
      const [square, ofPower] = [pow(logOf(base, x), 2), logOf(base, pow(x, t1 + t2))];
      return t1 * t2 === 0 ? [square, ofPower] : [sum(square, times(-1, ofPower), num(t1 * t2)), num(0)];
    }
  }
}

/** mx + q scritto a mano (q − |m|x se m < 0 e q > 0 intero). */
const argOf = (model: Extract<Model, { form: "number" }>): Expr => (model.q.isInteger() ? inside(model.m, model.q.toInteger()) : sum(times(model.m, x), num(model.q)));

function exponentOf(base: Base, K: number): number | null {
  if (base === "e") return null;
  for (let j = 0; j <= 12; j++) if (base ** j === K) return j;
  return null;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function numberForm(rng: Rng_, level: number): Model | null {
  const base = rng.pick([2, 3, 5, 10] as const);
  const c = level === 1 ? rng.int(1, base === 2 ? 4 : 2) : rng.pick([0, -1, -2]);
  const m = rng.pick([2, 3, -1, -2, 1]);
  const x0 = R(rng.intExcept(-6, 9, []));
  const q = R(base).pow(c).sub(x0.mul(m));
  if (q.isZero() || q.abs().cmp(40) > 0) return null;
  return { form: "number", base, m, q, c };
}

function twoForm(rng: Rng_, impossible: boolean): Model | null {
  const base = rng.pick([2, 3, 10, "e", "e"] as const);
  const x0 = rng.intExcept(-6, 8, []);
  const [m1, m2] = rng.sample([1, 2, 3, -1, -2], 2) as [number, number];
  // Il valore comune dei due argomenti in x₀: positivo, oppure negativo (impossibile).
  const value = impossible ? -rng.int(1, 6) : rng.int(1, 9);
  const q1 = value - m1 * x0;
  const q2 = value - m2 * x0;
  if (q1 === 0 || q2 === 0 || Math.abs(q1) > 15 || Math.abs(q2) > 15) return null;
  return { form: "two", base, m1, q1, m2, q2 };
}

function sumForm(rng: Rng_): Model | null {
  const base = rng.pick([2, 3, 10] as const);
  const asLog = rng.bool(0.4);
  const K = asLog ? rng.int(2, 30) : base ** rng.int(1, base === 10 ? 1 : base === 3 ? 2 : 4);
  if (asLog && exponentOf(base, K) !== null) return null;
  // Le soluzioni r, r' di (x − p₁)(x − p₂) = K: p₁ + p₂ = r + r', p₁p₂ = r·r' + K.
  const [r, r2] = rng.sample([-8, -6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9], 2) as [number, number];
  const s = r + r2;
  const disc = s * s - 4 * (r * r2 + K);
  const root = Math.round(Math.sqrt(Math.max(disc, 0)));
  if (disc <= 0 || root * root !== disc || (s + root) % 2 !== 0) return null;
  const [p1, p2] = [(s - root) / 2, (s + root) / 2];
  const accepted = [r, r2].filter((value) => value > p2).length;
  if (accepted !== 1 || Math.abs(p1) > 9 || Math.abs(p2) > 9) return null;
  return { form: "sum", base, p1, p2, K, asLog };
}

function squareForm(rng: Rng_): Model | null {
  const base = rng.pick([2, 3, 10, "e", "e"] as const);
  const [t1, t2] = rng.sample([-3, -2, -1, 0, 1, 2, 3], 2) as [number, number];
  if (base !== "e" && (base as number) ** Math.max(Math.abs(t1), Math.abs(t2)) > 1000) return null;
  return { form: "square", base, t1, t2 };
}

/** Due soluzioni intere del trinomio: la prima accettabile (> bound) e la seconda da scartare; con `none` si scartano tutte e due. */
function acceptedAndRejected(rng: Rng_, bound: number, none: boolean): [number, number] {
  if (none) return rng.sample([1, 2, 3, 4, 5, 6, 7, 8], 2).map((distance) => bound - distance) as [number, number];
  return [bound + rng.int(1, 8), bound - rng.int(1, 8)];
}

/** 2·log(x − p) = log(mx + q): (x − p)² − mx − q ha per zeri r₁ > p e r₂ < p. */
function doubleForm(rng: Rng_, none: boolean): Model | null {
  const p = rng.intExcept(-5, 5, [0]);
  const [r1, r2] = acceptedAndRejected(rng, p, none);
  const [m, q] = [r1 + r2 - 2 * p, p * p - r1 * r2];
  if (m === 0 || q === 0 || Math.abs(m) > 9 || Math.abs(q) > 40) return null;
  return { form: "double", base: rng.pick([2, 3, 5, 10, "e"] as const), p, m, q, swapped: rng.bool(0.3) };
}

/** log(x − p₁) + log(x − p₂) = log(mx + q), con p₁ < p₂. */
function productForm(rng: Rng_, none: boolean): Model | null {
  const p1 = rng.int(-5, 4);
  const p2 = p1 + rng.int(1, 5);
  const [r1, r2] = acceptedAndRejected(rng, p2, none);
  const [m, q] = [r1 + r2 - p1 - p2, p1 * p2 - r1 * r2];
  if (m === 0 || q === 0 || Math.abs(m) > 9 || Math.abs(q) > 40) return null;
  return { form: "product", base: rng.pick([2, 3, 5, 10, "e"] as const), p1, p2, m, q };
}

/** (log x)² − k·log x + P con k = t₁ + t₂ ≥ 2 e un valore di t negativo o nullo. */
function powerForm(rng: Rng_): Model | null {
  const base = rng.pick([2, 3, 5, 10, "e", "e"] as const);
  const [t1, t2] = [rng.pick([0, 0, 0, -1, -1, -2, -3]), rng.int(2, 6)];
  if (t1 + t2 < 2 || (base !== "e" && (base as number) ** Math.max(-t1, t2) > 1000)) return null;
  return { form: "power", base, t1, t2 };
}

/** Livello 4: la forma si sceglie una volta, poi si estraggono i numeri finché le sbagliate sono quattro. */
function buildLevel4(rng: Rng_): Model {
  const form = rng.pick(["double", "double", "product", "product", "power"] as const);
  // «Nessun valore di x» esce spesso tra le sbagliate: ogni tanto deve essere la giusta (docs/controllo, D01-06).
  const none = rng.fork("impossibile").bool(0.15);
  for (;;) {
    const model = form === "double" ? doubleForm(rng, none) : form === "product" ? productForm(rng, none) : powerForm(rng);
    if (model && wrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

function draw(level: number, rng: Rng_): Model | null {
  if (level === 1) return rng.bool() ? numberForm(rng, 1) : twoForm(rng, false);
  if (level === 2) return rng.bool(0.6) ? sumForm(rng) : numberForm(rng, 2);
  const form = rng.pick(["square", "square", "sum", "two"] as const);
  return form === "square" ? squareForm(rng) : form === "sum" ? productForm(rng, false) : twoForm(rng, true);
}

function buildModel(level: number, rng: Rng_): Model {
  if (level === 4) return buildLevel4(rng);
  for (;;) {
    const model = draw(level, rng);
    if (model && wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── soluzioni e risposte sbagliate ─────────────────────────────

const pts = (values: readonly (Rational | Expr)[]): RealSet => {
  const kept: Expr[] = [];
  for (const value of values) {
    const expr = value instanceof Rational ? num(value) : value;
    if (!kept.some((other) => Math.abs(evaluate(other) - evaluate(expr)) < 1e-12)) kept.push(expr);
  }
  return kept.length === 0 ? emptySet : points(...kept);
};

/** Le soluzioni di (x − p₁)(x − p₂) = K, in ordine. */
function sumRoots(model: Extract<Model, { form: "sum" }>): [number, number] {
  const s = model.p1 + model.p2;
  const root = Math.round(Math.sqrt(s * s - 4 * (model.p1 * model.p2 - model.K)));
  return [(s - root) / 2, (s + root) / 2];
}

function solutionOf(model: Model): RealSet {
  switch (model.form) {
    case "number":
      return pts([R(model.base).pow(model.c).sub(model.q).div(model.m)]);
    case "two": {
      const x0 = R(model.q2 - model.q1, model.m1 - model.m2);
      return x0.mul(model.m1).add(model.q1).sign() > 0 ? pts([x0]) : emptySet;
    }
    case "sum":
      return pts(sumRoots(model).filter((value) => value > model.p2).map((value) => R(value)));
    case "square":
    case "power":
      return pts([powerValue(model.base, model.t1), powerValue(model.base, model.t2)]);
    case "double":
    case "product":
      return surdPoints(quadraticZeros(argumentsEquation(model)).filter((zero) => zero.toNumber() > boundOf(model)));
  }
}

const surdPoints = (values: readonly Surd[]): RealSet => pts(values.map(surdToExpr));

/** Con «doppio» e «prodotto» le condizioni si riducono a x > bound: dove vale, anche mx + q è positivo. */
const boundOf = (model: Extract<Model, { form: "double" | "product" }>): number => (model.form === "double" ? model.p : model.p2);

/** Il trinomio dell'equazione tra gli argomenti: (x − p)(x − p′) − (mx + q). */
function argumentsEquation(model: Extract<Model, { form: "double" | "product" }>): ReturnType<typeof upoly> {
  const [p, other] = model.form === "double" ? [model.p, model.p] : [model.p1, model.p2];
  return upoly(p * other - model.q, -(p + other + model.m), 1);
}

/** Le risposte sbagliate comuni a «doppio» e «prodotto». */
function argumentWrongs(model: Extract<Model, { form: "double" | "product" }>): (ExpectedWrong<SolutionSet> | null)[] {
  const { m, q } = model;
  const bound = boundOf(model);
  const [p, other] = model.form === "double" ? [model.p, model.p] : [model.p1, model.p2];
  const zeros = quadraticZeros(argumentsEquation(model));
  const none = zeros.every((zero) => zero.toNumber() <= bound);
  const moved = quadraticZeros(upoly(p * other + q, -(p + other + m), 1));
  const accepted = (values: readonly Surd[]): RealSet => surdPoints(values.filter((value) => value.toNumber() > bound));
  // Se il trinomio sbagliato non ha zeri reali non è un candidato: «∅» tra le opzioni viene solo dalle condizioni.
  const ifClean = (error: ErrorCode, values: readonly Surd[]) => (values.length > 0 && cleanSurds(values, 40, 12) ? { error, value: accepted(values) } : null);
  // La somma presa per il logaritmo della somma, il doppio per il logaritmo del doppio: 2x − p − p′ = mx + q.
  const summed = m === 2 ? null : R(q + p + other, 2 - m);
  const keepsSummed = summed !== null && summed.cmp(bound) > 0;
  return [
    { error: "COND.LOGARITMO", value: surdPoints(zeros) },
    summed && summed.d <= 12n && summed.abs().cmp(40) <= 0 ? { error: model.form === "double" ? "ALG.LOG_POTENZA" : "ALG.LOG_SOMMA", value: keepsSummed ? pts([summed]) : emptySet } : null,
    // Le condizioni sostituite da «x > 0»: scarta le soluzioni negative e tiene le positive.
    { error: "COND.LOGARITMO", value: surdPoints(zeros.filter((zero) => zero.sign() > 0)) },
    // (x − p)² = x² + p².
    model.form === "double" ? ifClean("ALG.QUADRATO_BINOMIO", quadraticZeros(upoly(p * p - q, -m, 1))) : null,
    ifClean("ALG.FORMULA_RISOLUTIVA", zeros.map((zero) => zero.neg())),
    // Il termine noto mx + q portato a sinistra senza cambiare il segno di q.
    ifClean("CALC.SEGNO_TRASPORTO", moved),
    // Se l'equazione è impossibile: un altro errore, e niente condizioni.
    ...(none ? [{ ...both("COND.LOGARITMO", "ALG.FORMULA_RISOLUTIVA"), value: surdPoints(zeros.map((zero) => zero.neg())) }] : []),
    none && moved.length > 0 && cleanSurds(moved, 40, 12) ? { ...both("COND.LOGARITMO", "CALC.SEGNO_TRASPORTO"), value: surdPoints(moved) } : null,
  ];
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = solutionOf(model);
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const add = (error: ErrorCode, value: RealSet | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  const clean = (r: Rational | null): r is Rational => r !== null && r.d <= 12n && r.abs().cmp(60) <= 0;
  switch (model.form) {
    case "number": {
      const target = R(model.base).pow(model.c);
      add("CALC.SEGNO_TRASPORTO", pts([target.add(model.q).div(model.m)]));
      const diff = target.sub(model.q);
      add("ALG.COEFFICIENTE_INVERTITO", diff.isZero() ? null : pts([R(model.m).div(diff)]));
      break;
    }
    case "two": {
      const { m1, q1, m2, q2 } = model;
      const x0 = R(q2 - q1, m1 - m2);
      if (solutionOf(model).pieces.length === 0) add("COND.LOGARITMO", pts([x0]));
      // m₁x + q₁ = m₂x + q₂: q₁ portato a destra senza cambiare segno.
      const transported = R(q2 + q1, m1 - m2);
      add("CALC.SEGNO_TRASPORTO", clean(transported) ? pts([transported]) : null);
      add("ALG.COEFFICIENTE_INVERTITO", q2 === q1 ? null : pts([R(m1 - m2, q2 - q1)]));
      break;
    }
    case "sum": {
      const { p1, p2, K } = model;
      const roots = sumRoots(model);
      add("COND.LOGARITMO", pts(roots.map((value) => R(value))));
      // log(x − p₁) + log(x − p₂) preso log(2x − p₁ − p₂): 2x − p₁ − p₂ = K.
      add("ALG.LOG_SOMMA", pts([R(K + p1 + p2, 2)]));
      add("ALG.FORMULA_RISOLUTIVA", pts(roots.map((value) => -value).filter((value) => value > p2).map((value) => R(value))));
      break;
    }
    case "square": {
      const { base, t1, t2 } = model;
      add("ALG.INCOGNITA_AUSILIARIA", pts([R(t1), R(t2)]));
      add("ALG.FORMULA_RISOLUTIVA", pts([powerValue(base, -t1), powerValue(base, -t2)]));
      if (t1 < 0 || t2 < 0) {
        const negative = (n: number): Expr => (n >= 0 ? powerValue(base, n) : times(-1, powerValue(base, -n)));
        add("CALC.ESPONENTE_NEGATIVO", pts([negative(t1), negative(t2)]));
      }
      break;
    }
    case "double":
    case "product":
      candidates.push(...argumentWrongs(model));
      break;
    case "power": {
      const { base, t1, t2 } = model;
      const [k, P] = [t1 + t2, t1 * t2];
      if (P === 0) add("ALG.DIVISIONE_PER_INCOGNITA", pts([powerValue(base, k)]));
      add("ALG.INCOGNITA_AUSILIARIA", pts([R(t1), R(t2)]));
      // (log x)² letto log x² = 2·log x: (2 − k)·t + P = 0.
      if (k === 2) add("ALG.LOG_POTENZA", P === 0 ? greaterThan(num(0)) : emptySet);
      else if (P % (k - 2) === 0 && (base === "e" || (base as number) ** Math.abs(P / (k - 2)) <= 1000)) add("ALG.LOG_POTENZA", pts([powerValue(base, P / (k - 2))]));
      add("ALG.FORMULA_RISOLUTIVA", pts([powerValue(base, -t1), powerValue(base, -t2)]));
      if (t1 < 0) add("CALC.ESPONENTE_NEGATIVO", pts([times(-1, powerValue(base, -t1)), powerValue(base, t2)]));
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

function stepsOf(model: Model): SolutionStep[] {
  const S = `$S = ${setToLatex(solutionOf(model))}$`;
  const a = baseLatex(model.base);
  switch (model.form) {
    case "number": {
      const { m, q, c } = model;
      const arg = toLatex(argOf(model));
      const target = R(model.base).pow(c);
      const zero = R(-1).mul(q).div(m);
      return [
        step(`**Condizioni.** $${arg} > 0$, cioè $x ${m > 0 ? ">" : "<"} ${toLatex(num(zero))}$.`),
        step(`**Togli il logaritmo.** Per la definizione, $\\log_a A = c$ vuol dire $A = a^c$:`, `${arg} = ${a}^{${c}} = ${toLatex(num(target))}`),
        step(`**Risolvi.** $${toLatex(times(m, x))} = ${toLatex(num(target))} ${q.sign() > 0 ? "-" : "+"} ${toLatex(num(q.abs()))} = ${toLatex(num(target.sub(q)))}$ (il termine noto cambia segno passando a destra)${m === 1 ? "" : `, quindi $x = ${toLatex(num(target.sub(q).div(m)))}$`}.`),
        step(`**Controlla.** La soluzione rispetta la condizione. ${S}.`),
      ];
    }
    case "two": {
      const { m1, q1, m2, q2 } = model;
      const [A, B] = [toLatex(inside(m1, q1)), toLatex(inside(m2, q2))];
      const x0 = R(q2 - q1, m1 - m2);
      const value = x0.mul(m1).add(q1);
      const ok = value.sign() > 0;
      return [
        step(`**Condizioni.** Tutti e due gli argomenti positivi: $${A} > 0$ e $${B} > 0$.`),
        step(`**Togli i logaritmi.** Stessa base: $\\log_a A = \\log_a B$ vale se e solo se $A = B$ (con $A, B > 0$):`, `${A} = ${B}`),
        step(`**Risolvi.** $${toLatex(times(m1 - m2, x))} = ${q2 - q1}$${m1 - m2 === 1 ? "" : `, quindi $x = ${toLatex(num(x0))}$`}.`),
        step(`**Controlla.** In $x = ${toLatex(num(x0))}$ gli argomenti valgono $${toLatex(num(value))}$: ${ok ? "positivi, la soluzione è accettabile" : "negativi, quindi la soluzione **si scarta**: i logaritmi non esistono"}. ${S}.`),
      ];
    }
    case "sum": {
      const { p1, p2, K } = model;
      const [r, r2] = sumRoots(model);
      const kLatex = model.asLog || exponentOf(model.base, K) === null ? `\\log_{${a}} ${K}` : String(exponentOf(model.base, K));
      return [
        step(`**Condizioni** sull'equazione di partenza: $${toLatex(linear(1, -p1))} > 0$ e $${toLatex(linear(1, -p2))} > 0$, tutte e due insieme: $x > ${p2}$.`),
        step(`**Un logaritmo per membro.** La somma dei logaritmi è il logaritmo del **prodotto**: $\\log_{${a}}\\big(${p1 === 0 ? "x" : `(${toLatex(linear(1, -p1))})`}(${toLatex(linear(1, -p2))})\\big) = ${kLatex}$.`),
        step(`**Togli i logaritmi.** $(${toLatex(p1 === 0 ? x : linear(1, -p1))})(${toLatex(linear(1, -p2))}) = ${K}$, cioè $${toLatex(sum(pow(x, 2), times(-(p1 + p2), x), num(p1 * p2 - K)))} = 0$: $x = ${r}$ oppure $x = ${r2}$.`),
        step(`**Controlla.** Si tengono solo le soluzioni con $x > ${p2}$: ${[r, r2].map((value) => `$${value}$ ${value > p2 ? "va bene" : "si scarta"}`).join(", ")}. ${S}.`),
      ];
    }
    case "double":
    case "product": {
      const { m, q } = model;
      const bound = boundOf(model);
      const [p, other] = model.form === "double" ? [model.p, model.p] : [model.p1, model.p2];
      const [left, right] = [toLatex(linear(1, -p)), toLatex(linear(1, -other))];
      const arg = toLatex(inside(m, q));
      const squared = model.form === "double" ? `\\left(${left}\\right)^{2}` : p === 0 ? `x\\left(${right}\\right)` : other === 0 ? `x\\left(${left}\\right)` : `\\left(${left}\\right)\\left(${right}\\right)`;
      const zeros = quadraticZeros(argumentsEquation(model)).map((zero) => zero.toRational()).reverse();
      return [
        step(`**Condizioni** sull'equazione di partenza: ${model.form === "double" ? `$${left} > 0$` : `$${left} > 0$, $${right} > 0$`} e $${arg} > 0$. Dalle prime: $x > ${bound}$. ${model.form === "double" ? `Attento: $\\left(${left}\\right)^{2}$ è positivo anche prima di $${bound}$, ma lì $\\log\\left(${left}\\right)$ non esiste.` : ""}`.trimEnd()),
        step(`**Un logaritmo per membro.** ${model.form === "double" ? "Il coefficiente $2$ diventa l'esponente dell'argomento" : "La somma dei logaritmi è il logaritmo del **prodotto**"}, poi si tolgono i logaritmi:`, `${squared} = ${arg}`),
        step(`**Risolvi.** $${toLatex(sum(pow(x, 2), times(-(p + other + m), x), num(p * other - q)))} = 0$: ${zeros.map((zero) => `$x = ${toLatex(num(zero))}$`).join(" oppure ")}. Dove vale $${squared} = ${arg}$ con $x > ${bound}$, anche $${arg}$ è positivo.`),
        step(`**Controlla.** Si tengono solo le soluzioni con $x > ${bound}$: ${zeros.map((zero) => `$${toLatex(num(zero))}$ ${zero.cmp(bound) > 0 ? "va bene" : "si scarta"}`).join(", ")}. ${S}.`),
      ];
    }
    case "power": {
      const { base, t1, t2 } = model;
      const L = toLatex(logOf(base, x));
      const k = t1 + t2;
      const values = `t = ${t1} \\ \\lor\\ t = ${t2}`;
      return [
        step(`**Condizioni.** $x > 0$.`),
        step(`**Un solo logaritmo.** $${toLatex(logOf(base, pow(x, k)))} = ${toLatex(times(k, logOf(base, x)))}$ (l'esponente è dell'argomento), mentre $${toLatex(pow(logOf(base, x), 2))}$ è il quadrato di tutto il logaritmo: con $t = ${L}$,`, `${toLatex(sum(pow(t, 2), times(-k, t), num(t1 * t2)))} = 0 \\quad\\Longrightarrow\\quad ${values}`),
        ...(t1 === 0 ? [step(`**Non dividere per $t$**: si perderebbe $t = 0$. Si raccoglie: $${toLatex(t)}\\left(t - ${k}\\right) = 0$.`)] : []),
        step(`**Torna alla $x$.** ${[t1, t2].map((value) => `$${L} = ${value}$ dà $x = ${a}^{${value}} = ${toLatex(powerValue(base, value))}$`).join("; ")}. Tutte e due positive. ${S}.`),
      ];
    }
    case "square": {
      const { base, t1, t2 } = model;
      const L = toLatex(logOf(base, x));
      return [
        step(`**Condizioni.** $x > 0$.`),
        step(`**Sostituisci** $t = ${L}$ (qui $t$ può essere anche negativo: il logaritmo assume tutti i valori reali):`, `${toLatex(sum(pow(t, 2), times(-(t1 + t2), t), num(t1 * t2)))} = 0 \\quad\\Longrightarrow\\quad t = ${Math.min(t1, t2)} \\ \\lor\\ t = ${Math.max(t1, t2)}`),
        step(`**Torna alla $x$.** ${[t1, t2].map((value) => `$${L} = ${value}$ dà $x = ${a}^{${value}} = ${toLatex(powerValue(base, value))}$`).join("; ")}. Tutte e due positive. ${S}.`),
      ];
    }
  }
}

const isTol = (model: Model): boolean => model.form === "double" || model.form === "product" || model.form === "power";

/** Gli indizi del livello 4: niente su come si scrive la risposta. */
const tolHints = (model: Model): [string, string] =>
  model.form === "power"
    ? ["Ci sono un quadrato **del** logaritmo e il logaritmo di una potenza: non sono la stessa cosa. Come si riscrive il secondo?", "$\\log_a x^k = k \\log_a x$: poni $t = \\log_a x$, risolvi in $t$ (che può avere qualunque segno) e poi torna alla $x$ con $x = a^t$."]
    : ["Prima delle trasformazioni: per quali $x$ esiste **ogni** logaritmo dell'equazione di partenza?", "Scrivi le condizioni, porta l'equazione a un solo logaritmo per membro (coefficiente all'esponente, somma in prodotto), uguaglia gli argomenti e scarta le soluzioni che non rispettano le condizioni."];

function draftOf(model: Model): ExerciseDraft {
  const [left, right] = sides(model);
  if (isTol(model)) {
    return {
      prompt: `L'insieme delle soluzioni di $${toLatex(left)} = ${toLatex(right)}$ è:`,
      answer: { kind: "set", variable: "x", correct: solutionOf(model), wrong: markRare(wrongAnswers(model), (set) => endpointHas(set, (node) => node.kind === "root")) },
      steps: stepsOf(model),
      hints: tolHints(model),
    };
  }
  return {
    prompt: `Risolvi l'equazione $${toLatex(left)} = ${toLatex(right)}$.`,
    answer: { kind: "set", variable: "x", correct: solutionOf(model), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      model.form === "square" ? "Il logaritmo compare al quadrato: quale sostituzione conviene?" : "Prima delle trasformazioni: quali valori di $x$ sono ammessi dai logaritmi?",
      "Scrivi le condizioni sull'equazione di partenza, porta l'equazione a $\\log_a A = c$ (cioè $A = a^c$) o a $\\log_a A = \\log_a B$ (cioè $A = B$), risolvi e scarta le soluzioni che non rispettano le condizioni. Più soluzioni si scrivono $x = 1 \\lor x = 2$; nessuna, $\\varnothing$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** I candidati dell'equazione senza logaritmi, provati su quella di partenza. */
function independentSolutions(model: Model): number[] | null {
  const [left, right] = sides(model);
  const holds = (value: number): boolean => {
    const [l, r] = [evaluate(left, { x: value }), evaluate(right, { x: value })];
    return Number.isFinite(l) && Number.isFinite(r) && Math.abs(l - r) < 1e-9;
  };
  let candidates: number[];
  switch (model.form) {
    case "number": {
      const zeros = polynomialZeros(sub(argOf(model), num(R(model.base).pow(model.c))));
      candidates = (zeros ?? []).map((z) => z.toNumber());
      break;
    }
    case "two": {
      const zeros = polynomialZeros(sub(inside(model.m1, model.q1), inside(model.m2, model.q2)));
      candidates = (zeros ?? []).map((z) => z.toNumber());
      break;
    }
    case "sum": {
      const zeros = polynomialZeros(sub(sum(pow(x, 2), times(-(model.p1 + model.p2), x), num(model.p1 * model.p2)), num(model.K)));
      candidates = (zeros ?? []).map((z) => z.toNumber());
      break;
    }
    case "double":
    case "product": {
      // Il prodotto degli argomenti di sinistra meno quello di destra, sviluppato dal motore.
      const [p, other] = model.form === "double" ? [model.p, model.p] : [model.p1, model.p2];
      const zeros = polynomialZeros(sub(mul(linear(1, -p), linear(1, -other)), inside(model.m, model.q)));
      candidates = (zeros ?? []).map((z) => z.toNumber());
      break;
    }
    case "power":
    case "square": {
      const zeros = polynomialZeros(sum(pow(x, 2), times(-(model.t1 + model.t2), x), num(model.t1 * model.t2)));
      const base = model.base === "e" ? Math.E : model.base;
      candidates = (zeros ?? []).map((z) => base ** z.toNumber());
      break;
    }
  }
  return candidates.filter(holds).sort((p, q) => p - q);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A06",
  lesson: "V1.M09.L06",
  title: "Equazioni logaritmiche",
  levels: [1, 2, 3, 4],
  errors: ["CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "COND.LOGARITMO", "ALG.LOG_SOMMA", "ALG.FORMULA_RISOLUTIVA", "ALG.INCOGNITA_AUSILIARIA", "CALC.ESPONENTE_NEGATIVO", "ALG.LOG_POTENZA", "ALG.QUADRATO_BINOMIO", "ALG.DIVISIONE_PER_INCOGNITA"],
  limits: { maxInteger: 1000, maxDenominator: 1000 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const expected = independentSolutions(model);
    const given = answer.correct.pieces.map((piece) => (typeof piece.lower === "string" ? NaN : evaluate(piece.lower))).sort((p, q) => p - q);
    return expected !== null && expected.length === given.length && expected.every((value, index) => Math.abs(value - (given[index] ?? NaN)) < 1e-9 * Math.max(1, Math.abs(value)));
  },
});

