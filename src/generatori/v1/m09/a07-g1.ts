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
//   ALG.INCOGNITA_AUSILIARIA    gli estremi di t presi per estremi di x.
//
// Verifica: in una griglia di punti e attorno a ogni estremo la disequazione del testo (calcolata con
// `evaluate`, falsa dove un logaritmo non esiste) vale se e solo se il punto sta nella risposta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, div, e, evaluate, ln, log, num, pow, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { allReals, interval, realSet, setIntersection, setToLatex, type Endpoint, type RealSet, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { flipRelation, isStrict, otherStrictness, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";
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
  | { readonly form: "logSubst"; readonly t1: number; readonly t2: number; readonly rel: SignRelation };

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
    case "logSubst": {
      const L = ln(x);
      return [sum(pow(L, 2), times(-(model.t1 + model.t2), L), num(model.t1 * model.t2)), num(0)];
    }
  }
}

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
      return ray(">", num(0));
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
  const hasBase = model.form !== "expSubst" && model.form !== "logSubst" && model.form !== "logSum";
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
        step(`**Risolvi.** $${toLatex(times(model.m, x))} ${r} ${model.k - model.q}$ (il termine noto cambia segno)${model.m < 0 ? `; dividendo per $${model.m}$, negativo, il verso si inverte di nuovo` : ""}. ${S(model)}.`),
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
        step(`**Un logaritmo per membro.** Somma di logaritmi = logaritmo del **prodotto**: $${toLatex(logOf(model.base, x))}\\big(x - ${p}\\big) ${rel} ${toLatex(logOf(model.base, num(K)))}$.`),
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

function draftOf(model: Model): ExerciseDraft {
  const [left, right] = sides(model);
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
  levels: [1, 2, 3],
  errors: ["DISEQ.BASE_MINORE_DI_UNO", "DISEQ.VERSO_NON_INVERTITO", "CALC.SEGNO_TRASPORTO", "DISEQ.ESTREMI", "COND.LOGARITMO", "DISEQ.SECONDO_GRADO", "ALG.RADICE_DEL_QUADRATO", "ALG.LOG_SOMMA", "ALG.INCOGNITA_AUSILIARIA"],
  limits: { maxInteger: 60, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "set") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return checks(model, exercise.answer.correct);
  },
});

