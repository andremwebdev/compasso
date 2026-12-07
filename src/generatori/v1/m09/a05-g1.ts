// V1.M09.A05.g1 — Dominio di una funzione con i logaritmi (risposta: insieme).
//
// Costruzione all'indietro: si scelgono prima gli estremi del dominio (zeri interi degli argomenti),
// poi la funzione: log_a(mx + q), log_a di un polinomio di secondo grado con zeri scelti, somme di un
// logaritmo e di una radice (o di due logaritmi), log_a di una frazione. Il metodo è quello della
// lezione V1.M09.L05: argomenti positivi, le altre condizioni, tutte insieme.
//
// Livello 1: y = log_a(mx + q) (+ c): una semiretta aperta.
// Livello 2: y = log_a(x² − k²), log_a(k² − x²), log_a(x² − px), log_a(px − x²); y = log_a(x − p) +
//            √(q − x) oppure + log_a(q − x).
// Livello 3: y = log_a((x − r₁)/(x − r₂)) e log_a((r₁ − x)/(x − r₂)); log_a(±(x² − sx + p)) con due zeri.
//
// Errori tipici, rifatti sui numeri:
//   COND.LOGARITMO             argomento ≥ 0 invece di > 0 (estremi inclusi), o la condizione del
//                              logaritmo dimenticata nella somma;
//   DISEQ.VERSO_NON_INVERTITO  q − mx > 0 diviso per −m senza cambiare verso;
//   CALC.SEGNO_TRASPORTO       mx + q > 0 portato a mx > q;
//   ALG.COEFFICIENTE_INVERTITO da mx > −q scrive x > m/(−q);
//   DISEQ.SECONDO_GRADO        intervallo interno ed esterni scambiati;
//   ALG.RADICE_DEL_QUADRATO    x² > k² letto x > k;
//   ALG.DIVISIONE_PER_INCOGNITA x² − px > 0 diviso per x: x > p;
//   DISEQ.UNIONE_INTERSEZIONE  le condizioni della somma unite invece che intersecate;
//   COND.RADICE_PARI           la condizione della radice dimenticata;
//   DISEQ.SEGNO_DENOMINATORE   la frazione moltiplicata per il denominatore;
//   ALG.FORMULA_RISOLUTIVA     zeri del trinomio con i segni scambiati.
//
// Verifica: in una griglia di punti (e attorno agli estremi) gli argomenti dei logaritmi sono positivi
// e i radicandi non negativi se e solo se il punto sta nel dominio (conti esatti).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, div, frac, ln, log, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, atLeast, atMost, closed, greaterThan, interval, lessThan, open, realSet, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { step, surdAt } from "../../comuni/equations";
import { inSet, probePoints } from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";
import { inside, linear, sum, times } from "../../comuni/writing";

const CODE = "V1.M09.A05.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** La base del logaritmo: 2, 3, 1/2, 10 (log), e (ln). */
type Base = 2 | 3 | "1/2" | 10 | "e";

type Model =
  | { readonly form: "linear"; readonly base: Base; readonly m: number; readonly q: number; readonly c: number }
  | { readonly form: "squares"; readonly base: Base; readonly outside: boolean; readonly k: number }
  | { readonly form: "factorX"; readonly base: Base; readonly outside: boolean; readonly p: number }
  | { readonly form: "sum"; readonly base: Base; readonly p: number; readonly q: number; readonly second: "sqrt" | "log" }
  | { readonly form: "fraction"; readonly base: Base; readonly r1: number; readonly r2: number; readonly reversed: boolean }
  | { readonly form: "trinomial"; readonly base: Base; readonly r1: number; readonly r2: number; readonly outside: boolean };

// ───────────────────────────── scrittura ─────────────────────────────

function logOf(base: Base, arg: Expr): Expr {
  switch (base) {
    case "e":
      return ln(arg);
    case "1/2":
      return log(frac(1, 2), arg);
    default:
      return log(base, arg);
  }
}

/** ±(x − r₁)(x − r₂) sviluppato e scritto a mano. */
function trinomial(r1: number, r2: number, sign: 1 | -1): Expr {
  const [s, p] = [r1 + r2, r1 * r2];
  return sign > 0 ? sum(pow(x, 2), times(-s, x), num(p)) : sum(times(-1, pow(x, 2)), times(s, x), num(-p));
}

/** Gli argomenti dei logaritmi e i radicandi della funzione. */
function conditionsOf(model: Model): { readonly positive: readonly Expr[]; readonly nonNegative: readonly Expr[] } {
  switch (model.form) {
    case "linear":
      return { positive: [inside(model.m, model.q)], nonNegative: [] };
    case "squares":
      return { positive: [model.outside ? sub(pow(x, 2), num(model.k * model.k)) : sub(num(model.k * model.k), pow(x, 2))], nonNegative: [] };
    case "factorX":
      return { positive: [model.outside ? sum(pow(x, 2), times(-model.p, x)) : sum(times(model.p, x), times(-1, pow(x, 2)))], nonNegative: [] };
    case "sum":
      return model.second === "sqrt" ? { positive: [linear(1, -model.p)], nonNegative: [inside(-1, model.q)] } : { positive: [linear(1, -model.p), inside(-1, model.q)], nonNegative: [] };
    case "fraction":
      return { positive: [div(model.reversed ? inside(-1, model.r1) : linear(1, -model.r1), linear(1, -model.r2))], nonNegative: [] };
    case "trinomial":
      return { positive: [trinomial(model.r1, model.r2, model.outside ? 1 : -1)], nonNegative: [] };
  }
}

function functionOf(model: Model): Expr {
  const { positive, nonNegative } = conditionsOf(model);
  switch (model.form) {
    case "linear": {
      const f = logOf(model.base, positive[0] as Expr);
      return model.c === 0 ? f : model.c > 0 ? add(f, num(model.c)) : sub(f, num(-model.c));
    }
    case "sum":
      return model.second === "sqrt" ? add(logOf(model.base, positive[0] as Expr), sqrt(nonNegative[0] as Expr)) : add(logOf(model.base, positive[0] as Expr), logOf(model.base, positive[1] as Expr));
    default:
      return logOf(model.base, positive[0] as Expr);
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pickBase = (rng: Rng_): Base => rng.pick([2, 3, "1/2", 10, "e", "e"] as const);

function buildLevel(level: number, rng: Rng_): Model {
  const base = pickBase(rng);
  if (level === 1) {
    const m = rng.pick([1, 2, 3, -1, -2, -3]);
    // Lo zero −q/m intero o con denominatore piccolo.
    const q = rng.intExcept(-9, 9, [0]);
    return { form: "linear", base, m, q, c: rng.pick([0, 0, 1, -2, 3]) };
  }
  if (level === 2) {
    const form = rng.pick(["squares", "factorX", "sum", "sum"] as const);
    switch (form) {
      case "squares":
        return { form, base, outside: rng.bool(), k: rng.int(1, 7) };
      case "factorX":
        return { form, base, outside: rng.bool(), p: rng.intExcept(-7, 7, [0]) };
      case "sum": {
        const p = rng.int(-6, 4);
        return { form, base, p, q: p + rng.int(1, 7), second: rng.pick(["sqrt", "log"] as const) };
      }
    }
  }
  const form = rng.pick(["fraction", "fraction", "trinomial"] as const);
  const [r1, r2] = rng.sample([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2) as [number, number];
  return form === "fraction" ? { form, base, r1, r2, reversed: rng.bool() } : { form, base, r1, r2, outside: rng.bool() };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── dominio e risposte sbagliate ─────────────────────────────

const v = (r: Rational | number): Expr => num(r);
const between = (a: number, b: number, closedEnds = false): RealSet => (closedEnds ? closed(Math.min(a, b), Math.max(a, b)) : open(Math.min(a, b), Math.max(a, b)));
const outsideOf = (a: number, b: number, closedEnds = false): RealSet => {
  const [lo, hi] = [Math.min(a, b), Math.max(a, b)];
  return closedEnds ? realSet(interval("-inf", lo, false, true), interval(hi, "+inf", true, false)) : realSet(interval("-inf", lo, false, false), interval(hi, "+inf", false, false));
};

/** La soluzione di mx + q > 0 (o ≥ 0). */
function linearRay(m: number, q: number, strict = true): RealSet {
  const zero = v(R(-q, m));
  if (m > 0) return strict ? greaterThan(zero) : atLeast(zero);
  return strict ? lessThan(zero) : atMost(zero);
}

function domainOf(model: Model): RealSet {
  switch (model.form) {
    case "linear":
      return linearRay(model.m, model.q);
    case "squares":
      return model.outside ? outsideOf(-model.k, model.k) : between(-model.k, model.k);
    case "factorX":
      return model.outside ? outsideOf(0, model.p) : between(0, model.p);
    case "sum":
      return model.second === "sqrt" ? realSet(interval(model.p, model.q, false, true)) : open(model.p, model.q);
    case "fraction":
      return model.reversed ? between(model.r1, model.r2) : outsideOf(model.r1, model.r2);
    case "trinomial":
      return model.outside ? outsideOf(model.r1, model.r2) : between(model.r1, model.r2);
  }
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = domainOf(model);
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const addCandidate = (error: ErrorCode, value: RealSet | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  switch (model.form) {
    case "linear": {
      const { m, q } = model;
      // Lo zero è −q/m; i conti sbagliati sullo stesso verso o sul verso.
      if (m < 0) addCandidate("DISEQ.VERSO_NON_INVERTITO", greaterThan(v(R(-q, m))));
      addCandidate("CALC.SEGNO_TRASPORTO", linearRay(m, -q));
      addCandidate("COND.LOGARITMO", linearRay(m, q, false));
      addCandidate("ALG.COEFFICIENTE_INVERTITO", Math.abs(m) === 1 ? null : m > 0 ? greaterThan(v(R(m, -q))) : lessThan(v(R(m, -q))));
      break;
    }
    case "squares": {
      const { k, outside } = model;
      addCandidate("DISEQ.SECONDO_GRADO", outside ? between(-k, k) : outsideOf(-k, k));
      addCandidate("ALG.RADICE_DEL_QUADRATO", outside ? greaterThan(k) : lessThan(k));
      addCandidate("COND.LOGARITMO", outside ? outsideOf(-k, k, true) : between(-k, k, true));
      break;
    }
    case "factorX": {
      const { p, outside } = model;
      addCandidate("DISEQ.SECONDO_GRADO", outside ? between(0, p) : outsideOf(0, p));
      // x² − px > 0 diviso per x: x > p (px − x² > 0: x < p).
      addCandidate("ALG.DIVISIONE_PER_INCOGNITA", outside ? greaterThan(p) : lessThan(p));
      addCandidate("COND.LOGARITMO", outside ? outsideOf(0, p, true) : between(0, p, true));
      break;
    }
    case "sum": {
      const { p, q, second } = model;
      addCandidate("DISEQ.UNIONE_INTERSEZIONE", allReals);
      if (second === "sqrt") addCandidate("COND.RADICE_PARI", greaterThan(p));
      addCandidate("COND.LOGARITMO", closed(p, q));
      // q − x > 0 (o ≥ 0) diviso per −1 senza cambiare verso: x > q, insieme a x > p.
      addCandidate("DISEQ.VERSO_NON_INVERTITO", second === "sqrt" ? atLeast(q) : greaterThan(q));
      break;
    }
    case "fraction": {
      const { r1, r2, reversed } = model;
      // Moltiplicata per il denominatore: resta il segno del numeratore.
      addCandidate("DISEQ.SEGNO_DENOMINATORE", reversed ? lessThan(r1) : greaterThan(r1));
      addCandidate("DISEQ.SECONDO_GRADO", reversed ? outsideOf(r1, r2) : between(r1, r2));
      // Numeratore ≥ 0: lo zero del numeratore entra nel dominio.
      const [lo, hi] = [Math.min(r1, r2), Math.max(r1, r2)];
      const withZero = reversed
        ? realSet(interval(lo, hi, lo === r1, hi === r1))
        : realSet(interval("-inf", lo, false, lo === r1), interval(hi, "+inf", hi === r1, false));
      addCandidate("COND.LOGARITMO", withZero);
      break;
    }
    case "trinomial": {
      const { r1, r2, outside } = model;
      addCandidate("DISEQ.SECONDO_GRADO", outside ? between(r1, r2) : outsideOf(r1, r2));
      addCandidate("ALG.FORMULA_RISOLUTIVA", outside ? outsideOf(-r1, -r2) : between(-r1, -r2));
      addCandidate("COND.LOGARITMO", outside ? outsideOf(r1, r2, true) : between(r1, r2, true));
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const D = (set: SolutionSet): string => `$D = ${setToLatex(set)}$`;

function stepsOf(model: Model): SolutionStep[] {
  const { positive, nonNegative } = conditionsOf(model);
  const conditions = [...positive.map((arg) => `${toLatex(arg)} > 0`), ...nonNegative.map((arg) => `${toLatex(arg)} \\ge 0`)];
  const first = step(`**Le condizioni.** Ogni argomento di un logaritmo deve essere **positivo** (zero escluso)${nonNegative.length > 0 ? ", ogni radicando di una radice quadrata maggiore o uguale a zero" : ""}:`, conditions.join(" \\qquad "));
  const domain = domainOf(model);
  switch (model.form) {
    case "linear": {
      const { m, q } = model;
      const zero = toLatex(v(R(-q, m)));
      return [
        first,
        step(`**Risolvi.** $${toLatex(times(m, x))} > ${-q}$${m < 0 ? `: dividendo per $${m}$, negativo, il verso si **inverte**` : `: dividi per $${m}$`}, quindi $x ${m > 0 ? ">" : "<"} ${zero}$.`),
        step(`**Dominio.** ${D(domain)}. Lo zero dell'argomento è escluso: il logaritmo di $0$ non esiste.${model.c !== 0 ? ` Il termine $${model.c > 0 ? "+" : "-"}\\,${Math.abs(model.c)}$ non pone condizioni.` : ""}`),
      ];
    }
    case "squares":
    case "factorX":
    case "trinomial": {
      const zeros = model.form === "squares" ? [-model.k, model.k] : model.form === "factorX" ? [0, model.p] : [model.r1, model.r2];
      const [lo, hi] = [Math.min(...zeros), Math.max(...zeros)];
      const leadPositive = model.outside;
      return [
        first,
        step(`**Gli zeri.** ${model.form === "factorX" ? `Raccogliendo $x$` : model.form === "squares" ? "Differenza di quadrati" : "Scomponendo il trinomio"}: gli zeri sono $x = ${lo}$ e $x = ${hi}$. ${model.form === "factorX" ? "Non si divide per $x$: può essere negativo o nullo." : ""}`),
        step(`**Il segno.** Il coefficiente di $x^2$ è ${leadPositive ? "positivo: il trinomio è positivo **fuori** dagli zeri" : "negativo: il trinomio è positivo **tra** gli zeri"}, zeri esclusi. ${D(domain)}.`),
      ];
    }
    case "sum":
      return [
        first,
        step(`**Una per una.** $x > ${model.p}$ e $x ${model.second === "sqrt" ? "\\le" : "<"} ${model.q}$.`),
        step(`**Tutte insieme.** I valori che soddisfano **tutte e due** le condizioni (intersezione): ${D(domain)}.`),
      ];
    case "fraction": {
      const { r1, r2, reversed } = model;
      return [
        first,
        step(`**Segno della frazione.** Il numeratore si annulla in $x = ${r1}$, il denominatore in $x = ${r2}$. Non si moltiplica per il denominatore (il suo segno cambia): si studia il segno con la tabella dei segni, numeratore e denominatore separati.`),
        step(`**Dominio.** La frazione è positiva ${reversed ? "**tra** i due zeri" : "**fuori** dai due zeri"}, estremi esclusi ($x = ${r1}$ annulla l'argomento, $x = ${r2}$ il denominatore). ${D(domain)}.`),
      ];
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Trova il dominio della funzione $y = ${toLatex(functionOf(model))}$.`,
    answer: { kind: "set", variable: "x", correct: domainOf(model), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "Quali condizioni pone un logaritmo sul suo argomento? E le altre parti della funzione?",
      "Scrivi «argomento $> 0$» per ogni logaritmo (e «radicando $\\ge 0$» per le radici), risolvi e prendi i valori che le soddisfano tutte. Il dominio si scrive con gli intervalli, per esempio $(-\\infty; 2) \\cup (3; +\\infty)$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** In ogni punto di prova: condizioni vere ⇔ punto nel dominio (conti esatti). */
function checks(model: Model, answer: SolutionSet): boolean {
  if (answer.kind !== "realset") return false;
  const { positive, nonNegative } = conditionsOf(model);
  const holds = (value: Surd): boolean =>
    positive.every((arg) => surdAt(arg, "x", value)?.sign() === 1) && nonNegative.every((arg) => (surdAt(arg, "x", value)?.sign() ?? -1) >= 0);
  return probePoints(answer).every((value) => holds(value) === inSet(answer, value));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A05",
  lesson: "V1.M09.L05",
  title: "Dominio di funzioni con i logaritmi",
  levels: [1, 2, 3],
  errors: ["COND.LOGARITMO", "DISEQ.VERSO_NON_INVERTITO", "CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "DISEQ.SECONDO_GRADO", "ALG.RADICE_DEL_QUADRATO", "ALG.DIVISIONE_PER_INCOGNITA", "DISEQ.UNIONE_INTERSEZIONE", "COND.RADICE_PARI", "DISEQ.SEGNO_DENOMINATORE", "ALG.FORMULA_RISOLUTIVA"],
  limits: { maxInteger: 60, maxDenominator: 9 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "set") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return checks(model, exercise.answer.correct);
  },
});

