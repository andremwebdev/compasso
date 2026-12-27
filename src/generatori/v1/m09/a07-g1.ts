// V1.M09.A07.g1 — Disequazioni esponenziali e logaritmiche (risposta: insieme).
//
// Costruzione all'indietro: si sceglie prima la soluzione (gli estremi, anche come e, e², 1 + e, ln 2),
// poi la disequazione. La regola è quella della lezione V1.M09.L07: togliendo potenze o logaritmi il
// verso resta con la base maggiore di 1 e si inverte con la base tra 0 e 1; con i logaritmi la
// disequazione va a sistema con le condizioni di esistenza.
//
// Livello 1: a^(mx + q) ⋛ a^k (anche con base 1/2, 1/3); log_a(x + q) ⋛ c con base maggiore di 1.
// Livello 2: log_a(mx + q) ⋛ c anche con base tra 0 e 1 o in base e (estremi 1 + e, e²); a^(x²) ⋛ a^(k²).
// Livello 3: log_a x + log_a(x − p) ⋛ c; e^(2x) − s·eˣ + p ⋛ 0 (estremi ln t); (ln x)² − s·ln x + p ⋛ 0
//            (estremi eᵗ).
// Livello 4 «TOL», tre forme con una condizione o una riscrittura nascosta:
//   «argomento» log_b(x² − px) ⋛ c, base anche tra 0 e 1: x² − px ⋛ K con zeri interi r₁ < 0 < r₂
//               scelti prima (K = −r₁r₂ potenza della base) e la condizione x² − px > 0;
//   «mista»     4ˣ − 2ˣ⁺¹ − 8 ⋛ 0 (comuni/mixed-exponentials.ts): un valore di t è negativo, resta aˣ ⋛ t₁;
//   «potenza»   (log_b x)² ⋛ log_b xᵏ, o con un termine noto: log_b xᵏ = k·log_b x, zeri t₁ e t₂ = k − t₁.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.BASE_MINORE_DI_UNO    con la base tra 0 e 1 il verso non si inverte;
//   DISEQ.VERSO_NON_INVERTITO   dividendo per m < 0 il verso non si inverte;
//   CALC.SEGNO_TRASPORTO        il termine noto passa dall'altra parte senza cambiare segno;
//   DISEQ.ESTREMI               estremo incluso al posto di escluso (o viceversa);
//   COND.LOGARITMO              manca il sistema con le condizioni di esistenza;
//   DISEQ.SECONDO_GRADO         intervallo interno ed esterni scambiati;
//   ALG.RADICE_DEL_QUADRATO     x² ⋛ k² letto x ⋛ k;
//   ALG.LOG_SOMMA               log x + log(x − p) riunito come log(2x − p);
//   ALG.INCOGNITA_AUSILIARIA    gli estremi di t presi per estremi di x;
//   DISEQ.UNIONE_INTERSEZIONE   (livello 4) la soluzione unita alle condizioni invece che intersecata;
//   CALC.ESPONENTE_NEGATIVO     (livello 4) bˣ = −aʲ risolta come bˣ = a^(−j): un estremo che non c'è;
//   ALG.ESPONENZIALE_SOMMA      (livello 4) a^(x + h) scritto aˣ + aʰ;
//   ALG.DIVISIONE_PER_INCOGNITA (livello 4) diviso per log x, che può essere negativo o nullo;
//   ALG.LOG_POTENZA             (livello 4) (log x)² letto 2·log x.
// Al livello 4 COND.LOGARITMO compare anche come «x > 0» al posto di «argomento > 0».
//
// Verifica: in una griglia di punti e attorno a ogni estremo la disequazione del testo (calcolata con
// `evaluate`, falsa dove un logaritmo non esiste) vale se e solo se il punto sta nella risposta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, div, e, evaluate, ln, log, mul, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, emptySet, interval, realSet, setIntersection, setToInequalityLatex, setToLatex, setUnion, type Endpoint, type RealSet, type SolutionSet, isAllReals } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { flipRelation, isStrict, otherStrictness, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
import { drawMixed, mixedBase, mixedLeft, mixedSteps, solveBase, splitExponentialZeros, type MixedPowers } from "../../comuni/mixed-exponentials";
import { distinctWrongSets, markRare } from "../../comuni/wrong";
import { inside, linear, sum, times } from "../../comuni/writing";

const CODE = "V1.M09.A07.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");
const t = sym("t");
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** Una base: un razionale positivo diverso da 1, oppure e. */
type Base = { readonly kind: "q"; readonly value: Rational } | { readonly kind: "e" };
const bq = (n: number, d = 1): Base => ({ kind: "q", value: R(n, d) });
const E: Base = { kind: "e" };
const small = (b: Base): boolean => b.kind === "q" && b.value.cmp(1) < 0;
const baseExpr = (b: Base): Expr => (b.kind === "e" ? e : num(b.value));
const logOf = (b: Base, arg: Expr): Expr => (b.kind === "e" ? ln(arg) : log(num(b.value), arg));
/** b^c come numero (c intero): 8, 1/4, e², 1/e. */
const powerValue = (b: Base, c: number): Expr =>
  b.kind === "q" ? num(b.value.pow(c)) : c === 0 ? num(1) : c === 1 ? e : c > 0 ? pow(e, c) : div(1, c === -1 ? e : pow(e, -c));

type Model =
  | { readonly form: "expLinear"; readonly base: Base; readonly m: number; readonly q: number; readonly k: number; readonly rel: SignRelation }
  | { readonly form: "logLinear"; readonly base: Base; readonly m: number; readonly q: number; readonly c: number; readonly rel: SignRelation }
  | { readonly form: "expSquare"; readonly base: Base; readonly k: number; readonly rel: SignRelation }
  | { readonly form: "logSum"; readonly base: Base; readonly p: number; readonly K: number; readonly rel: SignRelation }
  | { readonly form: "expSubst"; readonly t1: number; readonly t2: number; readonly rel: SignRelation }
  | { readonly form: "logSubst"; readonly t1: number; readonly t2: number; readonly rel: SignRelation }
  // Livello 4.
  | { readonly form: "logQuadratic"; readonly base: Base; readonly r1: number; readonly r2: number; readonly c: number; readonly rel: SignRelation }
  | { readonly form: "mixed"; readonly powers: MixedPowers; readonly rel: SignRelation }
  | { readonly form: "logPower"; readonly base: Base; readonly t1: number; readonly t2: number; readonly rel: SignRelation };

// ───────────────────────────── insiemi ─────────────────────────────

const ep = (value: Expr | Rational | number): Expr => (value instanceof Rational || typeof value === "number" ? num(value) : value);

/** L'insieme di «x ⋛ v». */
function ray(rel: SignRelation, value: Expr): RealSet {
  switch (rel) {
    case ">":
      return realSet(interval(value, "+inf", false, false));
    case ">=":
      return realSet(interval(value, "+inf", true, false));
    case "<":
      return realSet(interval("-inf", value, false, false));
    case "<=":
      return realSet(interval("-inf", value, false, true));
  }
}

/** Dentro (lo < x < hi) o fuori, con gli estremi inclusi se il verso non è stretto. */
function between(lo: Expr, hi: Expr, inner: boolean, strict: boolean): RealSet {
  return inner
    ? realSet(interval(lo, hi, !strict, !strict))
    : realSet(interval("-inf", lo, false, !strict), interval(hi, "+inf", !strict, false));
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pickRel = (rng: Rng_): SignRelation => rng.pick([">", ">=", "<", "<="] as const);

/** log_b(x² − px) ⋛ c con x² − px − K = (x − r₁)(x − r₂), K = a^j. */
function logQuadraticForm(rng: Rng_): Model | null {
  const [a, top] = rng.pick([[2, 5], [2, 5], [3, 3], [5, 2], [10, 1]] as const);
  const j = rng.int(1, top);
  const K = a ** j;
  const r2 = rng.pick(Array.from({ length: K }, (_, index) => index + 1).filter((value) => K % value === 0 && value * value !== K && value <= 30 && K / value <= 30));
  const inverse = rng.bool();
  return { form: "logQuadratic", base: inverse ? bq(1, a) : bq(a), r1: -K / r2, r2, c: inverse ? -j : j, rel: pickRel(rng) };
}

/** Le basi di «potenza» con il massimo esponente che lascia numeri piccoli. */
const POWER_BASES: readonly (readonly [Base, number])[] = [[bq(2), 5], [bq(3), 3], [bq(5), 2], [E, 5], [E, 5], [bq(1, 2), 3], [bq(1, 3), 2]];

function logPowerForm(rng: Rng_): Model | null {
  const [base, top] = rng.pick(POWER_BASES);
  const [t1, t2] = [rng.pick([0, 0, -1, -2]), rng.int(2, top)];
  return t1 + t2 < 2 ? null : { form: "logPower", base, t1, t2, rel: pickRel(rng) };
}

/** Livello 4: la forma si sceglie una volta, poi si estraggono i numeri finché le sbagliate sono quattro. */
function buildLevel4(rng: Rng_): Model {
  const form = rng.pick(["logQuadratic", "logQuadratic", "mixed", "logPower"] as const);
  for (;;) {
    const model: Model | null = form === "logQuadratic" ? logQuadraticForm(rng) : form === "logPower" ? logPowerForm(rng) : { form, powers: drawMixed(rng, [-1]), rel: pickRel(rng) };
    if (model && wrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

function draw(level: number, rng: Rng_): Model | null {
  if (level === 1) {
    if (rng.bool()) {
      const base = rng.pick([bq(2), bq(3), bq(5), bq(1, 2), bq(1, 3)]);
      const k = rng.int(-2, base.kind === "q" && (base.value.eq(2) || base.value.eq(R(1, 2))) ? 4 : 2);
      return { form: "expLinear", base, m: rng.pick([1, 1, 2, -1]), q: rng.intExcept(-5, 5, [0]), k, rel: pickRel(rng) };
    }
    const base = rng.pick([bq(2), bq(3), bq(10)]);
    return { form: "logLinear", base, m: 1, q: rng.intExcept(-6, 6, [0]), c: rng.int(0, base.kind === "q" && base.value.eq(2) ? 3 : base.kind === "q" && base.value.eq(10) ? 1 : 2), rel: pickRel(rng) };
  }
  if (level === 2) {
    const form = rng.pick(["logLinear", "logLinear", "expLinear", "expSquare"] as const);
    switch (form) {
      case "logLinear": {
        const base = rng.pick([bq(2), bq(1, 2), bq(1, 3), bq(3), E, E]);
        const m = base.kind === "e" ? 1 : rng.pick([1, 2, -1]);
        return { form, base, m, q: rng.intExcept(-6, 6, [0]), c: base.kind === "e" ? rng.pick([1, 2, -1]) : rng.int(-2, 2), rel: pickRel(rng) };
      }
      case "expLinear": {
        const base = rng.pick([bq(1, 2), bq(1, 3), bq(2, 3), bq(4), bq(1, 4)]);
        return { form, base, m: rng.pick([2, -1, -2, 3]), q: rng.intExcept(-5, 5, [0]), k: rng.int(-2, 2), rel: pickRel(rng) };
      }
      case "expSquare": {
        const base = rng.pick([bq(2), bq(3), bq(1, 2), bq(1, 3)]);
        return { form, base, k: rng.int(1, base.kind === "q" && (base.value.eq(2) || base.value.eq(R(1, 2))) ? 3 : 2), rel: pickRel(rng) };
      }
    }
  }
  const form = rng.pick(["logSum", "expSubst", "logSubst"] as const);
  switch (form) {
    case "logSum": {
      const base = rng.pick([bq(2), bq(3), bq(10)]);
      const p = rng.int(1, 6);
      // x(x − p) ⋛ K con K = base^c e zeri interi: x² − px − K = 0.
      const r = rng.int(p + 1, p + 8);
      const K = r * (r - p);
      if (K > 40) return null;
      return { form, base, p, K, rel: pickRel(rng) };
    }
    case "expSubst": {
      const [t1, t2] = (rng.sample([1, 2, 3, 4, 5, 6], 2) as [number, number]).sort((a, b) => a - b) as [number, number];
      return { form, t1, t2, rel: pickRel(rng) };
    }
    case "logSubst": {
      const [t1, t2] = (rng.sample([-2, -1, 0, 1, 2, 3], 2) as [number, number]).sort((a, b) => a - b) as [number, number];
      return { form, t1, t2, rel: pickRel(rng) };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  if (level === 4) return buildLevel4(rng);
  for (;;) {
    const model = draw(level, rng);
    if (model && wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── disequazione e soluzione ─────────────────────────────

/** I due membri della disequazione. */
function sides(model: Model): [Expr, Expr] {
  switch (model.form) {
    case "expLinear":
      return [pow(baseExpr(model.base), inside(model.m, model.q)), powerValue(model.base, model.k)];
    case "logLinear":
      return [logOf(model.base, inside(model.m, model.q)), num(model.c)];
    case "expSquare":
      return [pow(baseExpr(model.base), pow(x, 2)), powerValue(model.base, model.k * model.k)];
    case "logSum": {
      // Il secondo membro: un intero c se K = a^c, altrimenti log_a K.
      const c = model.base.kind === "q" ? [0, 1, 2, 3, 4, 5, 6].find((j) => (model.base as { value: Rational }).value.pow(j).eq(model.K)) : undefined;
      return [add(logOf(model.base, x), logOf(model.base, linear(1, -model.p))), c === undefined ? logOf(model.base, num(model.K)) : num(c)];
    }
    case "expSubst":
      return [sum(pow(e, linear(2, 0)), times(-(model.t1 + model.t2), pow(e, x)), num(model.t1 * model.t2)), num(0)];
    case "logQuadratic":
      return [logOf(model.base, quadraticArgument(model)), num(model.c)];
    case "mixed":
      return [mixedLeft(model.powers), num(0)];
    case "logPower": {
      const { base, t1, t2 } = model;
      const [square, ofPower] = [pow(logOf(base, x), 2), logOf(base, pow(x, t1 + t2))];
      return t1 === 0 ? [square, ofPower] : [sum(square, times(-1, ofPower), num(t1 * t2)), num(0)];
    }
    case "logSubst": {
      const L = ln(x);
      return [sum(pow(L, 2), times(-(model.t1 + model.t2), L), num(model.t1 * model.t2)), num(0)];
    }
  }
}

/** x² − (r₁ + r₂)x: l'argomento di «argomento». */
const quadraticArgument = (model: Extract<Model, { form: "logQuadratic" }>): Expr => sum(pow(x, 2), times(-(model.r1 + model.r2), x));

/** Dove x² − px ha il segno del verso dato: fuori da 0 e p (o dentro). */
const argumentSign = (model: Extract<Model, { form: "logQuadratic" }>, strict: boolean): RealSet => {
  const p = model.r1 + model.r2;
  return between(num(Math.min(0, p)), num(Math.max(0, p)), false, strict);
};

/** Il verso dopo aver tolto potenze o logaritmi (invertito con la base tra 0 e 1). */
const afterBase = (base: Base, rel: SignRelation): SignRelation => (small(base) ? flipRelation(rel) : rel);

/** mx + q ⋛ v risolta: x ⋛ (v − q)/m, verso invertito se m < 0. */
function linearRay(m: number, q: Expr | number, rel: SignRelation, v: Expr, flipForM = true): RealSet {
  const bound = m === 1 ? sum(v, times(-1, ep(q))) : div(sum(v, times(-1, ep(q))), m);
  const simplified = numericOrExpr(bound);
  return ray(m < 0 && flipForM ? flipRelation(rel) : rel, simplified);
}

/** Un'espressione costante razionale diventa un numero; le altre restano com'erano. */
function numericOrExpr(value: Expr): Expr {
  const n = evaluate(value);
  for (const d of [1, 2, 3, 4, 6, 8, 9, 12, 16, 27]) {
    const top = Math.round(n * d);
    if (Math.abs(top / d - n) < 1e-12) return num(R(top, d));
  }
  return value;
}

/** Le condizioni di esistenza (dove servono). */
function conditions(model: Model): RealSet {
  switch (model.form) {
    case "logLinear":
      return linearRay(model.m, model.q, ">", num(0));
    case "logSum":
      return ray(">", num(model.p));
    case "logSubst":
    case "logPower":
      return ray(">", num(0));
    case "logQuadratic":
      return argumentSign(model, true);
    default:
      return allReals;
  }
}

/** La soluzione, eventualmente con errori: `keepBase` tiene il verso, `noSystem` toglie le condizioni, `swapStrict` scambia stretto e largo. */
interface Mistakes {
  readonly keepBase?: boolean;
  readonly keepM?: boolean;
  readonly transport?: boolean;
  readonly noSystem?: boolean;
  readonly swapStrict?: boolean;
  readonly squareAsLinear?: boolean;
  readonly logSum?: boolean;
  readonly tAsX?: boolean;
  readonly swapInner?: boolean;
  /** Livello 4: la soluzione unita alle condizioni; «x > 0» al posto delle condizioni; argomento ≥ 0 al posto di > 0. */
  readonly union?: boolean;
  readonly positiveOnly?: boolean;
  readonly looseCondition?: boolean;
}

function solve(model: Model, mistakes: Mistakes = {}): RealSet {
  const rel = mistakes.swapStrict ? otherStrictness(model.rel) : model.rel;
  const withSystem = (set: RealSet): RealSet => (mistakes.noSystem ? set : setIntersection(set, conditions(model)) as RealSet);
  switch (model.form) {
    case "expLinear": {
      const r = mistakes.keepBase ? rel : afterBase(model.base, rel);
      return linearRay(model.m, mistakes.transport ? -model.q : model.q, r, num(model.k), !mistakes.keepM);
    }
    case "logLinear": {
      const r = mistakes.keepBase ? rel : afterBase(model.base, rel);
      const target = powerValue(model.base, model.c);
      return withSystem(linearRay(model.m, mistakes.transport ? -model.q : model.q, r, target, !mistakes.keepM));
    }
    case "expSquare": {
      const r = mistakes.keepBase ? rel : afterBase(model.base, rel);
      const k = num(model.k);
      if (mistakes.squareAsLinear) return ray(r, k);
      const inner = r === "<" || r === "<=";
      return between(num(-model.k), k, mistakes.swapInner ? !inner : inner, isStrict(r));
    }
    case "logSum": {
      const { p, K } = model;
      if (mistakes.logSum) return withSystem(ray(rel, num(R(K + p, 2))));
      // x² − px − K ⋛ 0: zeri r₁ < r₂.
      const disc = Math.sqrt(p * p + 4 * K);
      const [r1, r2] = [(p - disc) / 2, (p + disc) / 2];
      const inner = rel === "<" || rel === "<=";
      return withSystem(between(num(Math.round(r1)), num(Math.round(r2)), mistakes.swapInner ? !inner : inner, isStrict(rel)));
    }
    case "logQuadratic": {
      const r = mistakes.keepBase ? rel : afterBase(model.base, rel);
      const inner = r === "<" || r === "<=";
      const set = between(num(model.r1), num(model.r2), mistakes.swapInner ? !inner : inner, isStrict(r));
      if (mistakes.union) return setUnion(set, conditions(model)) as RealSet;
      if (mistakes.positiveOnly) return setIntersection(set, ray(">", num(0))) as RealSet;
      if (mistakes.looseCondition) return setIntersection(set, argumentSign(model, false)) as RealSet;
      return withSystem(set);
    }
    case "mixed": {
      const { powers } = model;
      // t ⋛ t₁ (t₂ è negativo, t no); con la base 1/a il verso si inverte tornando alla x.
      const verse = powers.inverse && !mistakes.keepBase ? flipRelation(rel) : rel;
      if (mistakes.tAsX) return between(num(powers.t2), num(powers.t1), rel === "<" || rel === "<=", isStrict(rel));
      return ray(mistakes.swapInner ? flipRelation(verse) : verse, solveBase(powers, Surd.from(powers.t1)) as Expr);
    }
    case "logPower": {
      const { base, t1, t2 } = model;
      const inner = (rel === "<" || rel === "<=") !== (mistakes.swapInner ?? false);
      if (mistakes.tAsX) return between(num(t1), num(t2), inner, isStrict(rel));
      const [first, second] = [powerValue(base, t1), powerValue(base, t2)];
      return withSystem(small(base) ? between(second, first, inner, isStrict(rel)) : between(first, second, inner, isStrict(rel)));
    }
    case "expSubst": {
      const { t1, t2 } = model;
      const inner = rel === "<" || rel === "<=";
      const [lo, hi] = mistakes.tAsX ? [num(t1), num(t2)] : [t1 === 1 ? num(0) : ln(num(t1)), ln(num(t2))];
      return between(lo, hi, mistakes.swapInner ? !inner : inner, isStrict(rel));
    }
    case "logSubst": {
      const { t1, t2 } = model;
      const inner = rel === "<" || rel === "<=";
      const [lo, hi] = mistakes.tAsX ? [num(t1), num(t2)] : [powerValue(E, t1), powerValue(E, t2)];
      const set = between(lo, hi, mistakes.swapInner ? !inner : inner, isStrict(rel));
      return mistakes.tAsX ? set : withSystem(set);
    }
  }
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = solve(model);
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const add2 = (error: ErrorCode, value: RealSet | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  const hasBase = model.form !== "expSubst" && model.form !== "logSubst" && model.form !== "logSum" && model.form !== "mixed" && model.form !== "logPower";
  if (hasBase && small(model.base)) add2("DISEQ.BASE_MINORE_DI_UNO", solve(model, { keepBase: true }));
  switch (model.form) {
    case "expLinear":
    case "logLinear":
      if (model.form === "logLinear") add2("COND.LOGARITMO", solve(model, { noSystem: true }));
      if (model.m < 0) add2("DISEQ.VERSO_NON_INVERTITO", solve(model, { keepM: true }));
      add2("CALC.SEGNO_TRASPORTO", solve(model, { transport: true }));
      break;
    case "expSquare":
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      add2("ALG.RADICE_DEL_QUADRATO", solve(model, { squareAsLinear: true }));
      break;
    case "logSum":
      add2("COND.LOGARITMO", solve(model, { noSystem: true }));
      add2("ALG.LOG_SOMMA", solve(model, { logSum: true }));
      break;
    case "logQuadratic":
      add2("COND.LOGARITMO", solve(model, { noSystem: true }));
      add2("COND.LOGARITMO", solve(model, { positiveOnly: true }));
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      add2("DISEQ.UNIONE_INTERSEZIONE", solve(model, { union: true }));
      break;
    case "mixed": {
      const { powers, rel } = model;
      const verse = powers.inverse ? flipRelation(rel) : rel;
      if (powers.inverse) add2("DISEQ.BASE_MINORE_DI_UNO", solve(model, { keepBase: true }));
      add2("ALG.INCOGNITA_AUSILIARIA", solve(model, { tAsX: true }));
      // Il valore negativo di t riportato alla x come se fosse 1/|t₂|: due estremi invece di uno.
      const [end, extra] = [solveBase(powers, Surd.from(powers.t1)), solveBase(powers, Surd.from(R(1, -powers.t2)))] as [Expr, Expr];
      const [lo, hi] = evaluate(end) < evaluate(extra) ? [end, extra] : [extra, end];
      add2("CALC.ESPONENTE_NEGATIVO", between(lo, hi, rel === "<" || rel === "<=", isStrict(rel)));
      const split = splitExponentialZeros(powers).find((zero) => zero.sign() > 0);
      const splitEnd = split ? solveBase(powers, split, 60) : null;
      add2("ALG.ESPONENZIALE_SOMMA", splitEnd && ray(verse, splitEnd));
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      break;
    }
    case "logPower": {
      const { base, t1, t2, rel } = model;
      const k = t1 + t2;
      // Da L ⋛ v (L = log_b x) alla x, con x > 0.
      const fromLog = (verse: SignRelation, v: number): RealSet => setIntersection(ray(small(base) ? flipRelation(verse) : verse, powerValue(base, v)), ray(">", num(0))) as RealSet;
      if (t1 === 0) add2("ALG.DIVISIONE_PER_INCOGNITA", fromLog(rel, k));
      add2("ALG.INCOGNITA_AUSILIARIA", solve(model, { tAsX: true }));
      add2("COND.LOGARITMO", solve(model, { noSystem: true }));
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      // (log x)² letto 2·log x: (2 − k)·L + t₁t₂ ⋛ 0.
      const P = t1 * t2;
      if (k === 2) add2("ALG.LOG_POTENZA", (P === 0 ? !isStrict(rel) : rel === "<" || rel === "<=") ? ray(">", num(0)) : emptySet);
      else if (P % (k - 2) === 0 && Math.abs(P / (k - 2)) <= (base.kind === "e" ? 6 : 2)) add2("ALG.LOG_POTENZA", fromLog(flipRelation(rel), P / (k - 2)));
      break;
    }
    case "expSubst":
      add2("ALG.INCOGNITA_AUSILIARIA", solve(model, { tAsX: true }));
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      break;
    case "logSubst":
      add2("COND.LOGARITMO", solve(model, { noSystem: true }));
      add2("ALG.INCOGNITA_AUSILIARIA", solve(model, { tAsX: true }));
      add2("DISEQ.SECONDO_GRADO", solve(model, { swapInner: true }));
      break;
  }
  add2("DISEQ.ESTREMI", solve(model, { swapStrict: true }));
  if (model.form === "logQuadratic") add2("COND.LOGARITMO", solve(model, { looseCondition: true }));
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const S = (model: Model): string => `$S = ${setToLatex(solve(model))}$`;

function baseSentence(base: Base): string {
  return small(base) ? `la base $${toLatex(baseExpr(base))}$ è tra $0$ e $1$: il verso si **inverte**` : `la base $${toLatex(baseExpr(base))}$ è maggiore di $1$: il verso **resta**`;
}

function stepsOf(model: Model): SolutionStep[] {
  const [left, right] = sides(model);
  const rel = REL_LATEX[model.rel];
  switch (model.form) {
    case "expLinear": {
      const r = REL_LATEX[afterBase(model.base, model.rel)];
      return [
        step(`**Stessa base.** $${toLatex(right)} = ${toLatex(pow(baseExpr(model.base), model.k))}$.`),
        step(`**Verso.** Togli le potenze: ${baseSentence(model.base)}.`, `${toLatex(inside(model.m, model.q))} ${r} ${model.k}`),
        step(`**Risolvi.** $${toLatex(times(model.m, x))} ${r} ${model.k - model.q}$ (il termine noto cambia segno)${model.m < 0 ? `; dividendo per $${model.m}$, negativo, il verso si inverte${small(model.base) ? " di nuovo" : ""}` : ""}. ${S(model)}.`),
      ];
    }
    case "logLinear": {
      const r = afterBase(model.base, model.rel);
      const target = powerValue(model.base, model.c);
      return [
        step(`**Condizioni.** $${toLatex(inside(model.m, model.q))} > 0$, cioè $${setToLatex(conditions(model))}$ come insieme.`),
        step(`**Un logaritmo per membro.** $${model.c} = ${toLatex(logOf(model.base, pow(baseExpr(model.base), model.c)))} = ${toLatex(logOf(model.base, target))}$.`),
        step(`**Verso.** Togli i logaritmi: ${baseSentence(model.base)}.`, `${toLatex(inside(model.m, model.q))} ${REL_LATEX[r]} ${toLatex(target)}`),
        step(`**Sistema.** La soluzione di questa disequazione va messa insieme alle condizioni (intersezione). ${S(model)}.`),
      ];
    }
    case "expSquare": {
      const r = afterBase(model.base, model.rel);
      return [
        step(`**Stessa base.** $${toLatex(right)} = ${toLatex(pow(baseExpr(model.base), model.k * model.k))}$.`),
        step(`**Verso.** Togli le potenze: ${baseSentence(model.base)}.`, `x^{2} ${REL_LATEX[r]} ${model.k * model.k}`),
        step(`**Risolvi.** Gli zeri di $x^2 - ${model.k * model.k}$ sono $\\pm ${model.k}$ (non solo $${model.k}$): ${r === "<" || r === "<=" ? "valori **interni**" : "valori **esterni**"}. ${S(model)}.`),
      ];
    }
    case "logSum": {
      const { p, K } = model;
      const disc = Math.sqrt(p * p + 4 * K);
      const [r1, r2] = [Math.round((p - disc) / 2), Math.round((p + disc) / 2)];
      return [
        step(`**Condizioni.** $x > 0$ e $x - ${p} > 0$: insieme, $x > ${p}$.`),
        step(`**Un logaritmo per membro.** Somma di logaritmi = logaritmo del **prodotto**: $${toLatex(logOf(model.base, mul(x, sub(x, p))))} ${rel} ${toLatex(logOf(model.base, num(K)))}$.`),
        step(`**Verso.** ${baseSentence(model.base)}:`, `x^{2} - ${p}x - ${K} ${rel} 0 \\quad\\Longrightarrow\\quad (x - ${r2})(x + ${-r1}) ${rel} 0`),
        step(`**Sistema.** ${model.rel === "<" || model.rel === "<=" ? `Valori interni a $${r1}$ e $${r2}$` : `Valori esterni a $${r1}$ e $${r2}$`}, insieme a $x > ${p}$. ${S(model)}.`),
      ];
    }
    case "expSubst": {
      const { t1, t2 } = model;
      const inner = model.rel === "<" || model.rel === "<=";
      return [
        step(`**Sostituisci** $t = e^x$, con $t > 0$ ($e^{2x} = (e^x)^2$):`, `${toLatex(sum(pow(t, 2), times(-(t1 + t2), t), num(t1 * t2)))} ${rel} 0`),
        step(`**Risolvi in $t$.** Gli zeri sono $t = ${t1}$ e $t = ${t2}$: ${inner ? `$${t1} ${isStrict(model.rel) ? "<" : "\\le"} t ${isStrict(model.rel) ? "<" : "\\le"} ${t2}$` : `$t ${isStrict(model.rel) ? "<" : "\\le"} ${t1} \\lor t ${isStrict(model.rel) ? ">" : "\\ge"} ${t2}$`} (con $t > 0$).`),
        step(`**Torna alla $x$.** $e^x = ${t1}$ per $x = ${toLatex(t1 === 1 ? num(0) : ln(num(t1)))}$ e $e^x = ${t2}$ per $x = ${toLatex(ln(num(t2)))}$; la base $e$ è maggiore di $1$, il verso resta. ${S(model)}.`),
      ];
    }
    case "logQuadratic": {
      const { base, r1, r2, c } = model;
      const r = afterBase(base, model.rel);
      const arg = toLatex(quadraticArgument(model));
      const K = -r1 * r2;
      const inner = r === "<" || r === "<=";
      const loose = setToInequalityLatex(solve(model, { noSystem: true }));
      return [
        step(`**Condizioni.** $${arg} > 0$, cioè $${setToInequalityLatex(conditions(model))}$ (non basta $x > 0$: è l'argomento che deve essere positivo).`),
        step(`**Un logaritmo per membro.** $${c} = ${toLatex(logOf(base, pow(baseExpr(base), c)))} = ${toLatex(logOf(base, num(K)))}$.`),
        step(`**Verso.** Togli i logaritmi: ${baseSentence(base)}.`, `${arg} ${REL_LATEX[r]} ${K}`),
        step(`**Risolvi.** $${toLatex(sum(quadraticArgument(model), num(-K)))} ${REL_LATEX[r]} 0$ ha gli zeri $${r1}$ e $${r2}$: valori ${inner ? "interni" : "esterni"}, $${loose}$.`),
        step(`**Sistema.** Interseca con le condizioni. ${S(model)}.`),
      ];
    }
    case "mixed": {
      const { powers } = model;
      const { t1, t2, inverse } = powers;
      const bx = toLatex(pow(mixedBase(powers), x));
      const inner = model.rel === "<" || model.rel === "<=";
      const asPower = toLatex(pow(mixedBase(powers), solveBase(powers, Surd.from(t1)) as Expr));
      return [
        ...mixedSteps(powers, `${rel} 0`),
        step(`**Risolvi in $t$.** Gli zeri sono $t = ${t1}$ e $t = ${t2}$: valori ${inner ? "interni" : "esterni"}. Ma $t$ è una potenza, quindi $t > 0$: del valore $${t2}$ non resta niente, e la condizione è solo $t ${rel} ${t1}$${inner ? " (con $t > 0$, che vale sempre)" : ""}.`),
        step(`**Torna alla $x$.** $${bx} ${rel} ${t1} = ${asPower}$; ${baseSentence(inverse ? bq(1, powers.a) : bq(powers.a))}. ${S(model)}.`),
      ];
    }
    case "logPower": {
      const { base, t1, t2 } = model;
      const k = t1 + t2;
      const L = toLatex(logOf(base, x));
      const inner = model.rel === "<" || model.rel === "<=";
      const strict = isStrict(model.rel) ? "<" : "\\le";
      const above = isStrict(model.rel) ? ">" : "\\ge";
      return [
        step(`**Condizioni.** $x > 0$.`),
        step(`**Un solo logaritmo.** $${toLatex(logOf(base, pow(x, k)))} = ${toLatex(times(k, logOf(base, x)))}$ (l'esponente è dell'argomento), mentre $${toLatex(pow(logOf(base, x), 2))}$ è il quadrato di tutto il logaritmo. Con $t = ${L}$, portando tutto a sinistra (non si divide per $t$: il suo segno non è noto):`, `${toLatex(sum(pow(t, 2), times(-k, t), num(t1 * t2)))} ${rel} 0`),
        step(`**Risolvi in $t$.** Zeri $t = ${t1}$ e $t = ${t2}$, valori ${inner ? "interni" : "esterni"}: $${inner ? `${t1} ${strict} t ${strict} ${t2}` : `t ${strict} ${t1} \\lor t ${above} ${t2}`}$.`),
        step(`**Torna alla $x$.** $${L} = ${t1}$ per $x = ${toLatex(powerValue(base, t1))}$, $${L} = ${t2}$ per $x = ${toLatex(powerValue(base, t2))}$; ${baseSentence(base)}. Poi il sistema con $x > 0$. ${S(model)}.`),
      ];
    }
    case "logSubst": {
      const { t1, t2 } = model;
      const inner = model.rel === "<" || model.rel === "<=";
      return [
        step(`**Condizioni.** $x > 0$.`),
        step(`**Sostituisci** $t = \\ln x$ ($t$ può essere anche negativo):`, `${toLatex(sum(pow(t, 2), times(-(t1 + t2), t), num(t1 * t2)))} ${rel} 0`),
        step(`**Risolvi in $t$.** Zeri $t = ${t1}$ e $t = ${t2}$: valori ${inner ? "interni" : "esterni"}.`),
        step(`**Torna alla $x$.** $\\ln x = ${t1}$ per $x = ${toLatex(powerValue(E, t1))}$, $\\ln x = ${t2}$ per $x = ${toLatex(powerValue(E, t2))}$; la base $e$ è maggiore di $1$. Poi il sistema con $x > 0$. ${S(model)}.`),
      ];
    }
  }
}

/** Gli indizi del livello 4 (null agli altri): niente su come si scrive la risposta. */
function tolHints(model: Model): [string, string] | null {
  switch (model.form) {
    case "logQuadratic":
      return ["Quali valori di $x$ rendono positivo **tutto** l'argomento del logaritmo? E la base, è maggiore o minore di $1$?", "Scrivi il secondo membro come logaritmo nella stessa base, togli i logaritmi (verso invertito se la base è tra $0$ e $1$) e interseca con le condizioni."];
    case "mixed":
      return ["Tutte le potenze vengono dalla stessa: quale? Porta fuori dall'esponente il numero che si somma alla $x$.", "Con $t = a^x$ diventa una disequazione di secondo grado; prima di tornare alla $x$ ricorda che $t$ è sempre positivo, e guarda la base."];
    case "logPower":
      return ["Il quadrato del logaritmo e il logaritmo della potenza non sono la stessa cosa: come si riscrive il secondo?", "$\\log_a x^k = k \\log_a x$: con $t = \\log_a x$ diventa di secondo grado. Non dividere per $t$: porta tutto a sinistra e guarda il segno."];
    default:
      return null;
  }
}

function draftOf(model: Model): ExerciseDraft {
  const [left, right] = sides(model);
  const hints = tolHints(model);
  if (hints) {
    return {
      prompt: `L'insieme delle soluzioni di $${toLatex(left)} ${REL_LATEX[model.rel]} ${toLatex(right)}$ è:`,
      answer: { kind: "set", variable: "x", correct: solve(model), wrong: markRare(wrongAnswers(model), isAllReals) },
      steps: stepsOf(model),
      hints,
    };
  }
  return {
    prompt: `Risolvi la disequazione $${toLatex(left)} ${REL_LATEX[model.rel]} ${toLatex(right)}$.`,
    answer: { kind: "set", variable: "x", correct: solve(model), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "Che base hanno le potenze o i logaritmi? Da lei dipende il verso, quando li togli.",
      "Porta i due membri alla stessa base (o allo stesso logaritmo), togli potenze o logaritmi (verso invertito se la base è tra $0$ e $1$) e, con i logaritmi, metti a sistema con le condizioni di esistenza. Gli estremi come $e$ o $\\ln 2$ si scrivono esatti: per esempio $(0; \\ln 2)$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function holdsAt(model: Model, value: number): boolean {
  const [left, right] = sides(model);
  const [l, r] = [evaluate(left, { x: value }), evaluate(right, { x: value })];
  if (!Number.isFinite(l) || !Number.isFinite(r)) return false;
  const diff = l - r;
  const eps = 1e-9 * Math.max(1, Math.abs(l), Math.abs(r));
  switch (model.rel) {
    case ">":
      return diff > eps;
    case ">=":
      return diff > -eps;
    case "<":
      return diff < -eps;
    case "<=":
      return diff < eps;
  }
}

function inAnswer(set: RealSet, value: number): boolean {
  const at = (endpoint: Endpoint): number => (endpoint === "-inf" ? -Infinity : endpoint === "+inf" ? Infinity : evaluate(endpoint));
  return set.pieces.some((piece) => {
    const [lo, hi] = [at(piece.lower), at(piece.upper)];
    const close = (a: number): boolean => Math.abs(value - a) < 1e-12 * Math.max(1, Math.abs(a));
    const aboveLo = close(lo) ? piece.lowerClosed : value > lo;
    const belowHi = close(hi) ? piece.upperClosed : value < hi;
    return aboveLo && belowHi;
  });
}

function checks(model: Model, answer: SolutionSet): boolean {
  if (answer.kind !== "realset") return false;
  const probes: number[] = [];
  for (let k = -160; k <= 320; k++) probes.push(k / 16 + 1 / 1000);
  for (const piece of answer.pieces) {
    for (const endpoint of [piece.lower, piece.upper]) {
      if (typeof endpoint === "string") continue;
      const v = evaluate(endpoint);
      probes.push(v, v - 1e-6, v + 1e-6);
    }
  }
  return probes.every((value) => holdsAt(model, value) === inAnswer(answer, value));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A07",
  lesson: "V1.M09.L07",
  title: "Disequazioni esponenziali e logaritmiche",
  levels: [1, 2, 3, 4],
  errors: ["DISEQ.BASE_MINORE_DI_UNO", "DISEQ.VERSO_NON_INVERTITO", "CALC.SEGNO_TRASPORTO", "DISEQ.ESTREMI", "COND.LOGARITMO", "DISEQ.SECONDO_GRADO", "ALG.RADICE_DEL_QUADRATO", "ALG.LOG_SOMMA", "ALG.INCOGNITA_AUSILIARIA", "DISEQ.UNIONE_INTERSEZIONE", "CALC.ESPONENTE_NEGATIVO", "ALG.ESPONENZIALE_SOMMA", "ALG.DIVISIONE_PER_INCOGNITA", "ALG.LOG_POTENZA"],
  limits: { maxInteger: 60, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "set") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return checks(model, exercise.answer.correct);
  },
});

