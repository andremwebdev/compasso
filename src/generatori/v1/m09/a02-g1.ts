// V1.M09.A02.g1 — Equazioni esponenziali: stessa base e sostituzione t = aˣ
// (risposta: insieme delle soluzioni).
//
// Costruzione all'indietro: si sceglie prima la soluzione (o i valori di t = aˣ), poi l'equazione.
//   «potenze»   B₁^(m₁x + q₁) = B₂^(m₂x + q₂), con B₁ = p^k₁ e B₂ = p^k₂ (o un numero p^e): si sceglie
//               x₀ e si ricava q₂ (o e) perché gli esponenti nella base p coincidano in x₀;
//   «sostituisci» L·(aˣ)² − L(t₁ + t₂)·aˣ + L·t₁t₂ = 0: si scelgono t₁, t₂ = ±a^j; (aˣ)² si scrive (a²)ˣ
//               (L = 1) oppure a^(2x+1) (L = a, così t = 1/a dà coefficienti interi).
// I casi sono quelli della lezione V1.M09.L02. Le risposte sbagliate non contengono logaritmi (vengono
// nella lezione dopo): un errore che porterebbe ad aˣ = t con t non potenza di a non dà un candidato.
//
// Livello 1: p^(mx + q) = p^e, con p^e scritto come numero (intero o frazione).
// Livello 2: due basi potenze dello stesso numero; sostituzione con t₁, t₂ > 0 (anche c·(a²)ˣ).
// Livello 3: sostituzione con un valore di t (o tutti e due) negativo, anche con a^(2x+1);
//            potenze con una radice a secondo membro (2√2 = 2^(3/2), ∛4 = 2^(2/3)).
// Livello 4 «TOL»: le potenze da riscrivere prima della sostituzione. «mista» 4ˣ − 2ˣ⁺¹ − 8 = 0 (esempio
//            T1 di docs/COMPOSTI.md; comuni/mixed-exponentials.ts); «reciproca» 2ˣ − 2³⁻ˣ = 2, da
//            moltiplicare per 2ˣ. Qui le sbagliate possono contenere logaritmi (il TOL li ha tra le opzioni).
//            Ogni tanto la «mista» ha due valori di t negativi, 4ˣ + 3·2ˣ⁺¹ + 8 = 0, ed è impossibile.
//
// Errori tipici, rifatti sui numeri:
//   CALC.SEGNO_TRASPORTO        nell'equazione tra gli esponenti un termine cambia membro senza segno;
//   ALG.COEFFICIENTE_INVERTITO  da Ax = B scrive x = A/B;
//   CALC.ESPONENTE_NEGATIVO     1/pⁿ letto pⁿ; aˣ = −aʲ risolta come aˣ = a^(−j);
//   CALC.PROPRIETA_POTENZE      (p^k)^(mx + q) con k che moltiplica solo il primo termine; (a²)ˣ letto a^(x+2);
//   CALC.ESPONENTE_FRAZIONARIO  ⁿ√(pᵐ) letto p^(n/m);
//   ALG.INCOGNITA_AUSILIARIA    i valori di t presi per soluzioni;
//   ALG.FORMULA_RISOLUTIVA      i valori di t con il segno cambiato;
//   ALG.ESPONENZIALE_SOMMA      (livello 4) a^(x + h) scritto aˣ + aʰ;
//   ALG.TERMINE_SENZA_DENOMINATORE (livello 4) moltiplicando per aˣ il numero a destra resta com'è.
//
// Verifica: ogni soluzione rende uguali i due membri (calcolati con `evaluate`) e, su una griglia fitta
// di [−10; 10], i due membri si incrociano esattamente tante volte quante sono le soluzioni.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, frac, log, mul, num, pow, root, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { emptySet, points, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { Surd } from "../../../motore/numbers/surd";
import { step } from "../../comuni/equations";
import { drawMixed, mixedBase, mixedLeft, mixedSteps, solveBase, splitExponentialZeros, squareAsProductZero, wholeExponent, type MixedPowers } from "../../comuni/mixed-exponentials";
import { both } from "../../comuni/tol";
import { distinctWrongSets, markRare, endpointHas } from "../../comuni/wrong";
import { inside, linear, sum, times } from "../../comuni/writing";

const CODE = "V1.M09.A02.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

/** Un esponente lineare mx + q. */
interface Lin {
  readonly m: number;
  readonly q: number;
}

/** Il secondo membro di «potenze»: un'altra potenza p^k₂ con esponente lineare, oppure il numero p^e. */
type Right = { readonly kind: "power"; readonly k: number; readonly lin: Lin } | { readonly kind: "number"; readonly e: Rational; readonly root: boolean };

type Model =
  | { readonly form: "powers"; readonly p: number; readonly k: number; readonly lin: Lin; readonly right: Right; readonly x0: Rational }
  | { readonly form: "subst"; readonly a: number; readonly lead: 1 | "a"; readonly c: number; readonly t: readonly [Rational, Rational] }
  /** Livello 4: 4ˣ − 2ˣ⁺¹ − 8 = 0. */
  | { readonly form: "mixed"; readonly powers: MixedPowers }
  /** Livello 4: aˣ − a^(j₁+j₂)·a⁻ˣ = a^j₁ − a^j₂, cioè t = a^j₁ oppure t = −a^j₂; `joined` scrive a^(j₁+j₂−x). */
  | { readonly form: "reciprocal"; readonly a: number; readonly j1: number; readonly j2: number; readonly joined: boolean };

// ───────────────────────────── numeri ─────────────────────────────

const R = (n: number, d = 1): Rational => Rational.of(n, d);
const l = (r: Rational | number): string => toLatex(num(r));

/** p^k scritto come base: 4, 8, oppure 1/2, 1/4 se k < 0. */
const baseNumber = (p: number, k: number): Expr => (k > 0 ? num(p ** k) : frac(1, p ** -k));

/** L'esponente intero j tale che a^j = t, se c'è (|j| ≤ 8). */
function exponentOf(a: number, t: Rational): number | null {
  for (let j = -8; j <= 8; j++) if (Rational.of(a).pow(j).eq(t)) return j;
  return null;
}

/** La soluzione di aˣ = t (t > 0 potenza di a), come numero intero; null se t ≤ 0. */
function solveExp(a: number, t: Rational): Expr | null {
  if (t.sign() <= 0) return null;
  const j = exponentOf(a, t);
  return j !== null ? num(j) : null;
}

/** L'insieme dei punti dati (senza ripetizioni). */
function pointsOf(values: readonly (Expr | null)[]): RealSet {
  const kept: Expr[] = [];
  for (const value of values) if (value && !kept.some((other) => Math.abs(evaluate(other) - evaluate(value)) < 1e-12)) kept.push(value);
  return kept.length === 0 ? emptySet : points(...kept);
}

/** La soluzione dell'equazione lineare Ax + B = Cx + D (null se A = C). */
function solveLinear(A: Rational, B: Rational, C: Rational, D: Rational): Rational | null {
  const coefficient = A.sub(C);
  return coefficient.isZero() ? null : D.sub(B).div(coefficient);
}

const isClean = (r: Rational | null, maxDen = 6, maxAbs = 12): r is Rational => r !== null && r.d <= BigInt(maxDen) && r.abs().cmp(maxAbs) <= 0;

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Il numero p^e del secondo membro, scritto come intero, frazione o radice. */
function numberExpr(p: number, e: Rational, asRoot: boolean): Expr {
  if (!asRoot) return e.isInteger() ? (e.sign() >= 0 ? num(p ** e.toInteger()) : frac(1, p ** -e.toInteger())) : num(0);
  // e = n/d con d = 2 o 3: p^⌊e⌋ · ᵈ√(p^r).
  const d = Number(e.d);
  const whole = Math.floor(e.toNumber());
  const rest = Number(e.n) - whole * d;
  const radical = root(d, rest === 1 ? num(p) : num(p ** rest));
  return whole === 0 ? radical : mul(num(p ** whole), radical);
}

function powersModel(level: number, rng: Rng_): Model {
  for (;;) {
    const p = level === 1 ? rng.pick([2, 3, 5]) : rng.pick([2, 2, 3]);
    const x0 = R(rng.int(-3, 4));
    if (level === 1) {
      const lin = { m: rng.pick([1, 1, 2, 3, -1]), q: rng.intExcept(-4, 4, [0]) };
      const e = x0.mul(lin.m).add(lin.q);
      const limit = p === 2 ? 6 : p === 3 ? 4 : 3;
      if (e.abs().cmp(limit) > 0) continue;
      return { form: "powers", p, k: 1, lin, right: { kind: "number", e, root: false }, x0 };
    }
    if (level === 2) {
      const ks = p === 2 ? [1, 2, 3, -1, -2] : [1, 2, 3, -1];
      const [k1, k2] = rng.sample(ks, 2) as [number, number];
      const lin1 = { m: rng.pick([1, 2, -1]), q: rng.int(-3, 3) };
      const m2 = rng.pick([1, 2, -1, 3]);
      // k₁(m₁x₀ + q₁) = k₂(m₂x₀ + q₂): q₂ intero.
      const q2 = x0.mul(lin1.m).add(lin1.q).mul(k1).div(k2).sub(x0.mul(m2));
      if (!q2.isInteger() || q2.abs().cmp(5) > 0 || k1 * lin1.m === k2 * m2 || (lin1.q === 0 && q2.isZero())) continue;
      return { form: "powers", p, k: k1, lin: lin1, right: { kind: "power", k: k2, lin: { m: m2, q: q2.toInteger() } }, x0 };
    }
    // Livello 3: radice a secondo membro, p^e con e = n/2 o n/3; x₀ frazione semplice.
    const k = rng.pick(p === 2 ? [1, 2, 3] : [1, 2]);
    const e = rng.pick([R(1, 2), R(3, 2), R(5, 2), R(1, 3), R(2, 3), R(4, 3)]);
    if (p === 3 && e.cmp(2) > 0) continue;
    const m = rng.pick([1, 2, -1]);
    const q = rng.int(-2, 2);
    // k(mx + q) = e.
    const solution = e.div(k).sub(q).div(m);
    if (!isClean(solution, 6, 6)) continue;
    return { form: "powers", p, k, lin: { m, q }, right: { kind: "number", e, root: true }, x0: solution };
  }
}

function substModel(level: number, rng: Rng_): Model {
  for (;;) {
    const a = rng.pick(level === 2 ? [2, 2, 2, 3, 3, 5] : [2, 2, 3, 5]);
    const lead: 1 | "a" = level === 3 && rng.bool() ? "a" : 1;
    const js = lead === "a" ? [-1, 0, 1, 2] : a === 5 ? [0, 1, 2] : a === 2 && level === 2 ? [0, 1, 2, 3, 4] : [0, 1, 2, 3];
    // Al livello 2 l'equazione può essere moltiplicata per un numero: c·(a²)ˣ − …
    const [j1, j2] = rng.sample(js, 2) as [number, number];
    const signs: [number, number] = level === 2 ? [1, 1] : rng.pick([[1, -1], [1, -1], [-1, 1], [-1, -1]] as const) as [number, number];
    const t: [Rational, Rational] = [R(a).pow(j1).mul(signs[0]), R(a).pow(j2).mul(signs[1])];
    const c = lead === "a" ? 1 : rng.pick([1, 1, 2, 3]);
    const L = lead === "a" ? a : c;
    const b = t[0].add(t[1]).mul(L);
    const p = t[0].mul(t[1]).mul(L);
    if (!b.isInteger() || !p.isInteger() || b.isZero() || p.abs().cmp(150) > 0 || b.abs().cmp(60) > 0) continue;
    return { form: "subst", a, lead, c, t };
  }
}

/** aˣ − a^n·a⁻ˣ = s con n = j₁ + j₂. */
function reciprocalModel(rng: Rng_): Model {
  const a = rng.pick([2, 2, 3, 3, 5]);
  const joined = rng.bool();
  for (;;) {
    const [j1, j2] = [rng.int(0, 4), rng.int(1, 4)];
    if (j1 === j2 || a ** (j1 + j2) > 140) continue;
    return { form: "reciprocal", a, j1, j2, joined };
  }
}

/** Gli stessi numeri con tutti e due i valori di t negativi: un'equazione impossibile. */
const bothNegative = (powers: MixedPowers): MixedPowers => ({ ...powers, t1: -powers.t1, t2: -powers.t2 });

/** Livello 4: la forma si sceglie una volta, poi si estraggono i numeri finché le sbagliate sono quattro. */
function buildLevel4(rng: Rng_): Model {
  const form = rng.pick(["mixed", "mixed", "mixed", "bothPositive", "reciprocal", "reciprocal"] as const);
  // «Nessun valore di x» esce spesso tra le sbagliate: ogni tanto deve essere la giusta (docs/controllo, D01-06).
  const none = form === "mixed" && rng.fork("impossibile").bool(0.2);
  for (;;) {
    const model: Model = form === "reciprocal" ? reciprocalModel(rng) : { form: "mixed", powers: none ? bothNegative(drawMixed(rng, [1])) : drawMixed(rng, [form === "mixed" ? -1 : 1]) };
    if (wrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

function buildModel(level: number, rng: Rng_): Model {
  if (level === 4) return buildLevel4(rng);
  for (;;) {
    let model: Model;
    if (level === 1) model = powersModel(1, rng);
    else if (level === 2) {
      model = rng.bool() ? powersModel(2, rng) : substModel(2, rng);
    } else {
      const form = rng.pick(["subst", "subst", "powers"] as const);
      model = form === "powers" ? powersModel(3, rng) : substModel(3, rng);
    }
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── equazione e soluzione ─────────────────────────────

/** I due membri dell'equazione, scritti a mano. */
function sides(model: Model): [Expr, Expr] {
  switch (model.form) {
    case "powers": {
      const left = pow(baseNumber(model.p, model.k), inside(model.lin.m, model.lin.q));
      const right = model.right.kind === "power" ? pow(baseNumber(model.p, model.right.k), inside(model.right.lin.m, model.right.lin.q)) : numberExpr(model.p, model.right.e, model.right.root);
      return [left, right];
    }
    case "subst": {
      const { a, t } = model;
      const L = model.lead === "a" ? a : model.c;
      const square = model.lead === "a" ? pow(a, linear(2, 1)) : times(model.c, pow(a * a, x));
      const b = t[0].add(t[1]).mul(L).neg();
      const c = t[0].mul(t[1]).mul(L);
      return [sum(square, times(b.toInteger(), pow(a, x)), num(c)), num(0)];
    }
    case "mixed":
      return [mixedLeft(model.powers), num(0)];
    case "reciprocal": {
      const { a, j1, j2, joined } = model;
      const second = joined ? pow(a, sum(num(j1 + j2), times(-1, x))) : times(a ** (j1 + j2), pow(a, times(-1, x)));
      return [sum(pow(a, x), times(-1, second)), num(a ** j1 - a ** j2)];
    }
  }
}

/** Le soluzioni giuste. */
function solutionOf(model: Model): RealSet {
  switch (model.form) {
    case "powers":
      return points(num(model.x0));
    case "subst":
      return pointsOf(model.t.map((t) => solveExp(model.a, t)));
    case "mixed":
      return pointsOf([model.powers.t1, model.powers.t2].map((value) => solveBase(model.powers, Surd.from(value))));
    case "reciprocal":
      return points(num(model.j1));
  }
}

// ───────────────────────────── risposte sbagliate ─────────────────────────────

/** Gli esponenti nella base p come Ax + B (lato sinistro) e Cx + D (lato destro). */
function exponentSides(model: Extract<Model, { form: "powers" }>): [Rational, Rational, Rational, Rational] {
  const { k, lin, right } = model;
  const [A, B] = [R(k * lin.m), R(k * lin.q)];
  return right.kind === "power" ? [A, B, R(right.k * right.lin.m), R(right.k * right.lin.q)] : [A, B, R(0), right.e];
}

/**
 * 5^(x + 3) = 1 risolta con x + 3 = 1: l'uno preso per 5¹ (docs/controllo, D03-20). Sta fuori da wrongAnswers, che decide
 * quali numeri vanno bene: gli esercizi già usciti restano quelli.
 */
function oneAsPower(model: Model): ExpectedWrong<SolutionSet> | null {
  if (model.form !== "powers" || model.right.kind !== "number" || !model.right.e.isZero()) return null;
  const [A, B] = exponentSides(model);
  const value = solveLinear(A, B, R(0), R(1));
  return value && { error: "CALC.PROPRIETA_POTENZE", value: points(num(value)), note: "$1$ non è una potenza con esponente $1$: qualunque base elevata a $0$ dà $1$. Il secondo membro si scrive quindi con esponente $0$, e l'equazione diventa «esponente di sinistra uguale a $0$»." };
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = solutionOf(model);
  const pointOr = (r: Rational | null): RealSet | null => (isClean(r, 12, 30) ? points(num(r)) : null);
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const add = (error: ErrorCode, value: RealSet | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  switch (model.form) {
    case "powers": {
      const [A, B, C, D] = exponentSides(model);
      const { k, lin, right } = model;
      // k che moltiplica solo il primo termine scritto della parentesi.
      const firstOnly = (kk: number, ln: Lin): [Rational, Rational] => (ln.m < 0 && ln.q > 0 ? [R(ln.m), R(kk * ln.q)] : [R(kk * ln.m), R(ln.q)]);
      if (k !== 1 && lin.q !== 0 || (right.kind === "power" && right.k !== 1 && right.lin.q !== 0)) {
        const [A1, B1] = k !== 1 && lin.q !== 0 ? firstOnly(k, lin) : [A, B];
        const [C1, D1] = right.kind === "power" ? (right.k !== 1 && right.lin.q !== 0 ? firstOnly(right.k, right.lin) : [C, D]) : [C, D];
        add("CALC.PROPRIETA_POTENZE", pointOr(solveLinear(A1, B1, C1, D1)));
      }
      if (right.kind === "number" && right.root) {
        const swapped = R(Number(right.e.d), Number(right.e.n));
        add("CALC.ESPONENTE_FRAZIONARIO", pointOr(solveLinear(A, B, C, swapped)));
      }
      if (right.kind === "number" && !right.root && right.e.sign() < 0) add("CALC.ESPONENTE_NEGATIVO", pointOr(solveLinear(A, B, C, D.neg())));
      // Segno nel trasporto: il termine noto di sinistra passa a destra senza cambiare segno (se c'è), altrimenti Cx.
      if (!B.isZero()) add("CALC.SEGNO_TRASPORTO", pointOr(solveLinear(A, R(0), C, D.add(B))));
      else if (!C.isZero()) add("CALC.SEGNO_TRASPORTO", pointOr(solveLinear(A.add(C), B, R(0), D)));
      const AC = A.sub(C);
      const DB = D.sub(B);
      add("ALG.COEFFICIENTE_INVERTITO", DB.isZero() ? null : pointOr(AC.div(DB)));
      break;
    }
    case "subst": {
      const { a, t } = model;
      add("ALG.INCOGNITA_AUSILIARIA", pointsOf(t.map((value) => num(value))));
      if (t.some((value) => value.sign() < 0)) {
        // aˣ = −aʲ letta come aˣ = a^(−j).
        add("CALC.ESPONENTE_NEGATIVO", pointsOf(t.map((value) => (value.sign() > 0 ? solveExp(a, value) : solveExp(a, value.neg().inv())))));
      }
      add("ALG.FORMULA_RISOLUTIVA", pointsOf(t.map((value) => solveExp(a, value.neg()))));
      // aˣ letta come a·x: 2ˣ = 8 dà x = 4.
      if (t.every((value) => value.sign() > 0)) add("CALC.PROPRIETA_POTENZE", pointsOf(t.map((value) => num(value.div(a)))));
      if (model.lead === 1) {
        // (a²)ˣ letto a^(x+2) = a²·t: l'equazione diventa (a² − s)·t + p = 0.
        const s = t[0].add(t[1]);
        const p = t[0].mul(t[1]);
        const coefficient = R(a * a).sub(s);
        // Solo se si risolve con la stessa base (t potenza di a) o non ha soluzioni (t ≤ 0): niente logaritmi, che vengono dopo.
        const wrongT = coefficient.isZero() ? null : p.neg().div(coefficient);
        add("CALC.PROPRIETA_POTENZE", wrongT === null || (wrongT.sign() > 0 && exponentOf(a, wrongT) === null) ? null : pointsOf([solveExp(a, wrongT)]));
      }
      break;
    }
    case "mixed": {
      const { powers } = model;
      const { t1, t2 } = powers;
      // bˣ = −aʲ letta come bˣ = a^(−j).
      if (t2 < 0) add("CALC.ESPONENTE_NEGATIVO", pointsOf([t1, t2].map((value) => solveBase(powers, Surd.from(value > 0 ? value : R(1, -value))))));
      add("ALG.INCOGNITA_AUSILIARIA", pointsOf([num(t1), num(t2)]));
      add("ALG.FORMULA_RISOLUTIVA", pointsOf([t1, t2].map((value) => solveBase(powers, Surd.from(-value)))));
      // b^(x + h) = bˣ + bʰ: gli zeri positivi del trinomio sbagliato (null se un numero viene troppo grande).
      const split = splitExponentialZeros(powers).filter((zero) => zero.sign() > 0);
      const splitSolutions = split.map((zero) => solveBase(powers, zero));
      add("ALG.ESPONENZIALE_SOMMA", splitSolutions.includes(null) ? null : pointsOf(splitSolutions));
      // (b²)ˣ letto b^(x + 2), cioè b²·t: resta un'equazione di primo grado in t.
      const linearZero = squareAsProductZero(powers);
      const linearSolution = linearZero && solveBase(powers, linearZero);
      add("CALC.PROPRIETA_POTENZE", linearZero === null || (linearZero.sign() > 0 && linearSolution === null) ? null : pointsOf([linearSolution]));
      // Con due valori negativi: i valori di t con il segno cambiato, presi anche per soluzioni.
      if (t1 < 0) candidates.push({ ...both("ALG.INCOGNITA_AUSILIARIA", "ALG.FORMULA_RISOLUTIVA"), value: pointsOf([num(-t1), num(-t2)]) });
      break;
    }
    case "reciprocal": {
      const { a, j1, j2, joined } = model;
      const [s, k] = [a ** j1 - a ** j2, a ** (j1 + j2)];
      const base = { a, inverse: false };
      add("CALC.ESPONENTE_NEGATIVO", points(num(j1), num(-j2)));
      add("ALG.INCOGNITA_AUSILIARIA", points(num(a ** j1), num(-(a ** j2))));
      // a^(n − x) = aⁿ − aˣ: 2t − aⁿ = s.
      if (joined) add("ALG.ESPONENZIALE_SOMMA", pointsOf([solveBase(base, Surd.from(R(s + k, 2)))]));
      // t² − k = s: il secondo membro non è moltiplicato per t. t = √(s + k), x = ½·log_a(s + k).
      const root2 = Surd.sqrt(R(s + k));
      const whole = wholeExponent(a, R(s + k));
      add("ALG.TERMINE_SENZA_DENOMINATORE", pointsOf([whole !== null ? num(R(whole, 2)) : root2.isRational() ? solveBase(base, root2) : mul(frac(1, 2), log(a, num(s + k)))]));
      add("ALG.FORMULA_RISOLUTIVA", points(num(j2)));
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

function stepsOf(model: Model): SolutionStep[] {
  const [left, right] = sides(model);
  const S = `$S = ${setToLatex(solutionOf(model))}$`;
  switch (model.form) {
    case "powers": {
      const [A, B, C, D] = exponentSides(model);
      const p = model.p;
      const lhs = toLatex(inside(A.toInteger(), B.toInteger()));
      const rhs = toLatex(C.isZero() ? num(D) : inside(C.toInteger(), D.toInteger()));
      const multiplies = model.k !== 1 || (model.right.kind === "power" && model.right.k !== 1);
      const rewrite = model.right.kind === "number"
        ? `$${toLatex(right)} = ${p}^{${l(model.right.e)}}$${model.right.root ? " (l'indice della radice va al denominatore dell'esponente)" : ""}`
        : `$${toLatex(baseNumber(p, model.right.k))} = ${p}^{${model.right.k}}$`;
      return [
        step(`**Stessa base.** Scrivi tutto in base $${p}$: ${model.k === 1 ? "il primo membro è già in base $" + p + "$" : `$${toLatex(baseNumber(p, model.k))} = ${p}^{${model.k}}$`} e ${rewrite}. Nella potenza di una potenza l'esponente si moltiplica **tutto**:`, `${p}^{${lhs}} = ${p}^{${rhs}}`),
        step(`**Esponenti uguali.** Le potenze di $${p}$ sono uguali solo se gli esponenti sono uguali:`, `${lhs} = ${rhs}`),
        step(`**Risolvi.** Porta i termini con la $x$ a sinistra e i numeri a destra, cambiando segno: $${toLatex(times(A.sub(C).toInteger(), x))} = ${l(D.sub(B))}$${A.sub(C).eq(1) ? "" : `, quindi $x = ${l(model.x0)}$`}. Le soluzioni: ${S}.`),
      ];
    }
    case "subst": {
      const { a, t, lead } = model;
      const L = lead === "a" ? a : model.c;
      const tt = sym("t");
      const poly = sum(times(L, pow(tt, 2)), times(t[0].add(t[1]).mul(L).neg().toInteger(), tt), num(t[0].mul(t[1]).mul(L)));
      const square = lead === "a" ? `${a}^{2x + 1} = ${a} \\cdot \\left(${a}^{x}\\right)^{2}` : `${a * a}^{x} = \\left(${a}^{2}\\right)^{x} = \\left(${a}^{x}\\right)^{2}`;
      const values = t.map((value) => `$t = ${l(value)}$`).join(" oppure ");
      const back = t.map((value) => (value.sign() <= 0 ? `$${a}^x = ${l(value)}$ è impossibile ($${a}^x$ è sempre positiva)` : `$${a}^x = ${l(value)} = ${a}^{${exponentOf(a, value) ?? 0}}$ dà $x = ${exponentOf(a, value) ?? 0}$`)).join("; ");
      return [
        step(`**Una sola potenza.** $${square}$: l'equazione parla solo di $${a}^x$ e del suo quadrato.`),
        step(`**Sostituisci** $t = ${a}^x$, con $t > 0$:`, `${toLatex(poly)} = 0`),
        step(`**Risolvi in $t$.** Le soluzioni sono ${values} (controllo: la loro somma è $${l(t[0].add(t[1]))}$ e il loro prodotto $${l(t[0].mul(t[1]))}$ ${L === 1 ? "" : `, come chiedono i coefficienti divisi per $${L}$`}). ${t.some((value) => value.sign() < 0) ? "I valori negativi si scartano." : "Tutti e due positivi."}`),
        step(`**Torna alla $x$.** ${back}. Le soluzioni: ${S}.`),
      ];
    }
    case "mixed": {
      const { powers } = model;
      const bx = toLatex(pow(mixedBase(powers), x));
      return [...mixedSteps(powers, "= 0"), ...quadraticSteps([powers.t1, powers.t2], bx, (value) => solveBase(powers, Surd.from(value)), S)];
    }
    case "reciprocal": {
      const { a, j1, j2, joined } = model;
      const [s, k] = [a ** j1 - a ** j2, a ** (j1 + j2)];
      const tt = sym("t");
      const rewritten = joined ? `${a}^{${j1 + j2} - x} = \\dfrac{${a}^{${j1 + j2}}}{${a}^{x}} = \\dfrac{${k}}{${a}^{x}}` : `${a}^{-x} = \\dfrac{1}{${a}^{x}}`;
      return [
        step(`**Una sola potenza.** $${rewritten}$: con $t = ${a}^x$ ($t > 0$) l'equazione è`, `t - \\dfrac{${k}}{t} = ${s}`),
        step(`**Togli il denominatore.** Moltiplica **ogni** termine per $t$, che è positivo (anche $${s}$), e porta tutto a sinistra:`, `${toLatex(sum(pow(tt, 2), times(-s, tt), num(-k)))} = 0`),
        ...quadraticSteps([a ** j1, -(a ** j2)], `${a}^{x}`, (value) => solveExp(a, R(value)), S),
      ];
    }
  }
}

/** Gli ultimi due passaggi del livello 4: i valori di t e il ritorno alla x. */
function quadraticSteps(values: readonly [number, number], bx: string, solve: (value: number) => Expr | null, S: string): SolutionStep[] {
  const [t1, t2] = values;
  const back = values.map((value) => {
    const solution = solve(value);
    return solution === null ? `$${bx} = ${value}$ è impossibile ($${bx}$ è sempre positiva)` : `$${bx} = ${value}$ dà $x = ${toLatex(solution)}$`;
  });
  return [
    step(`**Risolvi in $t$.** $t = ${t1}$ oppure $t = ${t2}$ (somma $${t1 + t2}$, prodotto $${t1 * t2}$). ${t1 < 0 ? "Sono tutti e due negativi: si scartano." : t2 < 0 ? "Il valore negativo si scarta." : "Sono tutti e due positivi."}`),
    step(`**Torna alla $x$.** ${back.join("; ")}. ${S}.`),
  ];
}

function hintsOf(model: Model): [string, string] {
  switch (model.form) {
    case "powers":
      return ["Le basi che compaiono sono potenze dello stesso numero: quale?", "Scrivi i due membri come potenze di quel numero, poi uguaglia gli esponenti. Se le soluzioni sono più di una, scrivile così: $x = 1 \\lor x = 2$; se non ce ne sono, $\\varnothing$."];
    case "subst":
      return ["Una potenza è il quadrato dell'altra: quale sostituzione trasforma l'equazione in una di secondo grado?", "Poni $t = a^x$ (con $t > 0$), risolvi in $t$, scarta i valori non positivi e poi torna alla $x$. Più soluzioni si scrivono $x = 1 \\lor x = 2$; nessuna soluzione, $\\varnothing$."];
    case "mixed":
      return ["Le potenze sembrano diverse, ma vengono tutte dalla stessa: quale?", "Porta fuori dall'esponente il numero che si somma alla $x$ ($a^{x + h} = a^h \\cdot a^x$), poi poni $t = a^x$. Alla fine ricorda che $t$ deve essere positivo."];
    case "reciprocal":
      return ["Una delle due potenze ha la $x$ con il meno: come la ottieni dall'altra?", "$a^{n - x} = \\dfrac{a^n}{a^x}$. Poni $t = a^x$, con $t > 0$, e moltiplica tutti i termini per $t$."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const [left, right] = sides(model);
  return {
    prompt: model.form === "mixed" || model.form === "reciprocal"
      ? `L'insieme delle soluzioni di $${toLatex(left)} = ${toLatex(right)}$ è:`
      : `Risolvi l'equazione $${toLatex(left)} = ${toLatex(right)}$.`,
    // Una soluzione scritta con un logaritmo qui non è mai quella giusta (docs/controllo, D03-25).
    answer: { kind: "set", variable: "x", correct: solutionOf(model), wrong: markRare(distinctWrongSets(solutionOf(model), [oneAsPower(model), ...wrongAnswers(model)]), (set) => endpointHas(set, (node) => node.kind === "log")) },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Le soluzioni dell'insieme risolvono l'equazione del testo, e non ce ne sono altre in [−10; 10]. */
function checks(model: Model, answer: SolutionSet): boolean {
  if (answer.kind !== "realset") return false;
  const [left, right] = sides(model);
  const f = (v: number): number => evaluate(left, { x: v }) - evaluate(right, { x: v });
  const roots = answer.pieces.map((piece) => (typeof piece.lower === "string" ? NaN : evaluate(piece.lower)));
  const scale = (v: number): number => Math.max(1, Math.abs(evaluate(left, { x: v })));
  if (!roots.every((r) => Number.isFinite(r) && Math.abs(f(r)) <= 1e-9 * scale(r))) return false;
  let crossings = 0;
  const STEP = 1 / 64;
  for (let v = -10; v < 10; v += STEP) {
    const [u, w] = [f(v), f(v + STEP)];
    if (u === 0 || u * w < 0) crossings += 1;
  }
  return crossings === roots.length;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A02",
  lesson: "V1.M09.L02",
  title: "Equazioni esponenziali",
  levels: [1, 2, 3, 4],
  errors: ["CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "CALC.ESPONENTE_NEGATIVO", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_FRAZIONARIO", "ALG.INCOGNITA_AUSILIARIA", "ALG.FORMULA_RISOLUTIVA", "ALG.ESPONENZIALE_SOMMA", "ALG.TERMINE_SENZA_DENOMINATORE"],
  limits: { maxInteger: 150, maxDenominator: 25 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "set") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return checks(model, exercise.answer.correct);
  },
});
