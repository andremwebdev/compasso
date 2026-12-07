// V1.M10.A11.g1 — Disequazioni goniometriche (risposta: l'insieme periodico delle soluzioni).
//
// Costruzione all'indietro: si scelgono prima i bordi, cioè i valori notevoli a (o le radici t₁, t₂ in t =
// sin x o cos x) e il verso; i bordi in un periodo sono angoli notevoli, e gli archi tra un bordo e il
// successivo sono tutti soluzioni o tutti no (lezione V1.M10.L11). L'insieme si scrive partendo da un
// bordo in cui comincia un arco di soluzioni, così nessun arco resta spezzato, e si aggiunge il periodo.
//
// Livello 1: f(x) ⋈ a, oppure m·f(x) + n ⋈ 0 con m > 0 (2 sin x − 1 > 0), a notevole tra −1 e 1.
// Livello 2: argomento bx (b = 2, 3) oppure coefficiente negativo davanti alla funzione (−2 cos x + 1 ≥ 0).
// Livello 3: secondo grado in sin x o cos x (2sin²x − sin x − 1 < 0), anche con una radice impossibile,
//            e la tangente con argomento bx.
//
// Errori tipici, rifatti sugli insiemi:
//   TRIG.PERIODICITA          solo il pezzo di un giro, senza + 2kπ; per la tangente 2kπ invece di kπ;
//   DISEQ.ESTREMI             gli estremi inclusi invece che esclusi, o il contrario;
//   TRIG.SENO_COSENO          gli archi dell'altra funzione con lo stesso numero;
//   DISEQ.VERSO_NON_INVERTITO dividendo per il coefficiente negativo il verso resta quello di prima;
//   DISEQ.SECONDO_GRADO       in t, l'intervallo tra le radici scambiato con l'esterno.
//
// Verifica: in virgola mobile, in molti punti (lontani dai bordi) l'appartenenza all'insieme della
// risposta coincide con la verità della disequazione del testo, rifatta dal modello.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { interval, periodic, realSet, setToLatex, type Interval, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { exactTrig, radians, surdLatex, type Angle, type TrigFunction } from "../../comuni/trig";

const CODE = "V1.M10.A11.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Relation = "<" | ">" | "<=" | ">=";

interface Model {
  readonly kind: "elementary" | "quadratic";
  readonly f: TrigFunction;
  /** Elementare: il valore a; di secondo grado: le radici t₁ < t₂ (razionali). */
  readonly a: Surd;
  readonly t1: Rational;
  readonly t2: Rational;
  readonly relation: Relation;
  /** Argomento b·x. */
  readonly b: number;
  /** Il coefficiente davanti alla funzione nel testo (negativo: il verso si inverte dividendo). */
  readonly m: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const VALUES: Readonly<Record<TrigFunction, readonly Surd[]>> = {
  sin: [Surd.from(R(0)), Surd.from(R(1, 2)), Surd.from(R(-1, 2)), Surd.sqrt(2).div(2), Surd.sqrt(2).div(-2), Surd.sqrt(3).div(2), Surd.sqrt(3).div(-2)],
  cos: [Surd.from(R(0)), Surd.from(R(1, 2)), Surd.from(R(-1, 2)), Surd.sqrt(2).div(2), Surd.sqrt(2).div(-2), Surd.sqrt(3).div(2), Surd.sqrt(3).div(-2)],
  tan: [Surd.from(R(0)), Surd.ONE, Surd.ONE.neg(), Surd.sqrt(3), Surd.sqrt(3).neg(), Surd.sqrt(3).div(3), Surd.sqrt(3).div(-3)],
};
const RELATIONS: readonly Relation[] = ["<", ">", "<=", ">="];

/** Il coefficiente più piccolo (1, 2, 3) che toglie la frazione da m·a. */
function clearing(a: Surd): number {
  return [1, 2, 3].find((m) => !surdLatex(a.mul(m)).includes("frac")) ?? 1;
}

function elementary(rng: Rng_, f: TrigFunction, b: number, negative: boolean): Model {
  const a = rng.pick(VALUES[f]);
  const base = rng.bool(0.4) && !negative ? 1 : clearing(a);
  const m = negative ? -base : base;
  return { kind: "elementary", f, a, t1: R(0), t2: R(0), relation: rng.pick(RELATIONS), b, m };
}

function buildLevel1(rng: Rng_): Model {
  return elementary(rng, rng.pick(["sin", "sin", "cos", "cos", "tan"] as const), 1, false);
}

function buildLevel2(rng: Rng_): Model {
  const f = rng.pick(["sin", "sin", "cos", "cos", "tan"] as const);
  return rng.bool(0.5) ? elementary(rng, f, rng.pick([2, 3]), false) : elementary(rng, f, 1, true);
}

const ROOTS: readonly Rational[] = [R(-1, 2), R(0), R(1, 2), R(2), R(-2), R(3, 2)];

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.3)) return elementary(rng, "tan", rng.pick([2, 3]), rng.bool(0.3));
  const f = rng.pick(["sin", "cos"] as const);
  for (;;) {
    const p = rng.pick(ROOTS);
    const q = rng.pick(ROOTS);
    if (p.cmp(q) >= 0 || (p.abs().cmp(1) > 0 && q.abs().cmp(1) > 0)) continue;
    return { kind: "quadratic", f, a: Surd.ZERO, t1: p, t2: q, relation: rng.pick(RELATIONS), b: 1, m: 1 };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const solution = solve(model);
    if (solution === null) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── la disequazione in virgola mobile ─────────────────────────────

/** Il primo membro meno il secondo, con il verso già sistemato: la disequazione è g(x) ⋈ 0. */
function g(model: Model, x: number): number {
  const u = model.b * x;
  const value = model.f === "sin" ? Math.sin(u) : model.f === "cos" ? Math.cos(u) : Math.tan(u);
  if (model.kind === "quadratic") return (value - model.t1.toNumber()) * (value - model.t2.toNumber());
  return model.m * value - model.m * model.a.toNumber();
}

const holds = (relation: Relation, value: number): boolean =>
  relation === "<" ? value < 0 : relation === ">" ? value > 0 : relation === "<=" ? value <= 0 : value >= 0;

/** Vero se in x la disequazione ha senso (la tangente esiste). */
function defined(model: Model, x: number): boolean {
  return model.f !== "tan" || Math.abs(Math.cos(model.b * x)) > 1e-9;
}

// ───────────────────────────── i bordi e gli archi ─────────────────────────────

const NOTABLE: Readonly<Record<TrigFunction, readonly Angle[]>> = {
  sin: [R(-1, 2), R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2)],
  cos: [R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(2, 3), R(3, 4), R(5, 6), R(1)],
  tan: [R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3)],
};

/** Il periodo in x (multiplo di π). */
const periodOf = (model: Model): Rational => (model.f === "tan" ? R(1, model.b) : R(2, model.b));

/** I bordi in [0; P): soluzioni delle equazioni f(bx) = valore, e gli asintoti della tangente. */
function boundaries(model: Model): Angle[] {
  const period = periodOf(model);
  const values = model.kind === "elementary" ? [model.a] : [model.t1, model.t2].filter((t) => t.abs().cmp(1) <= 0).map((t) => Surd.from(t));
  const found: Angle[] = [];
  const add = (angle: Angle): void => {
    let value = angle;
    while (value.sign() < 0) value = value.add(period);
    while (value.cmp(period) >= 0) value = value.sub(period);
    if (!found.some((other) => other.eq(value))) found.push(value);
  };
  for (const value of values) {
    const alpha = NOTABLE[model.f].find((r) => (exactTrig(model.f, r) as Surd).eq(value));
    if (alpha === undefined) continue;
    const inArgument = model.f === "sin" ? [alpha, R(1).sub(alpha)] : model.f === "cos" ? [alpha, alpha.neg()] : [alpha];
    // u = b·x: in [0; 2π) per x ci sono b copie di ogni soluzione in u.
    for (const u of inArgument) for (let k = 0; k < 2 * model.b; k++) add(u.add(model.f === "tan" ? k : 2 * k).div(model.b));
  }
  if (model.f === "tan") add(R(1, 2 * model.b));
  return found.sort((p, q) => p.cmp(q));
}

/**
 * L'insieme delle soluzioni: gli archi veri tra bordi consecutivi, scritti partendo da un bordo in cui
 * comincia un arco vero. null se la disequazione vale sempre o mai (non si usa).
 */
function solve(model: Model): SolutionSet | null {
  const period = periodOf(model);
  const cuts = boundaries(model);
  if (cuts.length === 0) return null;
  const n = cuts.length;
  const at = (i: number): Angle => (cuts[((i % n) + n) % n] as Angle).add(period.mul(Math.floor(i / n)));
  const value = (angle: Angle): number => angle.toNumber() * Math.PI;
  const arcTrue = (i: number): boolean => {
    const mid = (value(at(i)) + value(at(i + 1))) / 2;
    return holds(model.relation, g(model, mid));
  };
  const pointIn = (i: number): boolean => {
    const x = value(at(i));
    return defined(model, x) && holds(model.relation, Math.abs(g(model, x)) < 1e-9 ? 0 : g(model, x));
  };
  const arcs = Array.from({ length: n }, (_, i) => arcTrue(i));
  if (arcs.every((t) => t) || arcs.every((t) => !t)) return null;
  // Il primo bordo dopo cui comincia un arco vero (prima c'è un arco falso).
  const start = arcs.findIndex((t, i) => t && !arcs[(i - 1 + n) % n]);
  // Si sposta tutto di un numero intero di periodi, perché il primo estremo stia tra −P/2 e P/2.
  const offset = period.mul(Math.floor(at(start).div(period).add(R(1, 2)).toNumber()));
  const shown = (angle: Angle) => radians(angle.sub(offset));
  const pieces: Interval[] = [];
  let i = start;
  while (i < start + n) {
    if (!arcs[i % n]) {
      i++;
      continue;
    }
    const from = i;
    // Unisce gli archi veri consecutivi separati da un bordo incluso.
    while (i + 1 < start + n && arcs[(i + 1) % n] && pointIn(i + 1)) i++;
    pieces.push(interval(shown(at(from)), shown(at(i + 1)), pointIn(from), pointIn(i + 1)));
    i++;
  }
  return periodic(realSet(...pieces), radians(period));
}

// ───────────────────────────── risposte sbagliate ─────────────────────────────

const flip = (relation: Relation): Relation => (relation === "<" ? ">" : relation === ">" ? "<" : relation === "<=" ? ">=" : "<=");
const toggleStrict = (relation: Relation): Relation => (relation === "<" ? "<=" : relation === "<=" ? "<" : relation === ">" ? ">=" : ">");

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = solve(model);
  if (correct === null) return [];
  const seen = new Set<string>([setToLatex(correct)]);
  const out: ExpectedWrong<SolutionSet>[] = [];
  const push = (error: ErrorCode, set: SolutionSet | null): void => {
    if (set === null) return;
    const key = setToLatex(set);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ error, value: set });
  };
  // Il pezzo di un giro, senza periodo.
  if (correct.kind === "periodic") push("TRIG.PERIODICITA", correct.base);
  if (model.f === "tan" && correct.kind === "periodic") push("TRIG.PERIODICITA", periodic(correct.base, radians(periodOf(model).mul(2))));
  push("DISEQ.ESTREMI", solve({ ...model, relation: toggleStrict(model.relation) }));
  if (model.m < 0) push("DISEQ.VERSO_NON_INVERTITO", solve({ ...model, m: -model.m, relation: model.relation }));
  if (model.kind === "quadratic") push("DISEQ.SECONDO_GRADO", solve({ ...model, relation: flip(model.relation) }));
  if (model.f !== "tan") push("TRIG.SENO_COSENO", solve({ ...model, f: model.f === "sin" ? "cos" : "sin" }));
  return out.slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const RELATION_LATEX: Readonly<Record<Relation, string>> = { "<": "<", ">": ">", "<=": "\\le", ">=": "\\ge" };

/** Con m negativo, il verso si inverte quando si divide. */
const effectiveRelation = (model: Model): Relation => (model.m < 0 ? flip(model.relation) : model.relation);

function inequalityLatex(model: Model): string {
  const X = model.b === 1 ? "x" : `${model.b}x`;
  const rel = RELATION_LATEX[model.relation];
  if (model.kind === "quadratic") {
    // p(t − t₁)(t − t₂) con coefficienti interi.
    const s = model.t1.add(model.t2);
    const q = model.t1.mul(model.t2);
    const p = Number(BigInt(s.d) * BigInt(q.d) / gcd(BigInt(s.d), BigInt(q.d)));
    const A = p;
    const B = s.mul(-p);
    const C = q.mul(p);
    const f = `\\${model.f}`;
    let text = `${A === 1 ? "" : A}${f}^{2} ${X}`;
    if (!B.isZero()) text += ` ${B.sign() > 0 ? "+" : "-"} ${B.abs().eq(1) ? "" : toLatex(num(B.abs()))}${f} ${X}`;
    if (!C.isZero()) text += ` ${C.sign() > 0 ? "+" : "-"} ${toLatex(num(C.abs()))}`;
    return `${text} ${rel} 0`;
  }
  const fn = `\\${model.f} ${X}`;
  // m·f + n ⋈ 0, con n = −m·a.
  if (model.m === 1) return `${fn} ${rel} ${surdLatex(model.a)}`;
  const n = model.a.mul(-model.m);
  const coefficient = model.m === -1 ? "-" : `${model.m}`;
  const constant = n.isZero() ? "" : n.sign() > 0 ? ` + ${surdLatex(n)}` : ` - ${surdLatex(n.neg())}`;
  return `${coefficient}${fn}${constant} ${rel} 0`;
}

function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? a : gcd(b, a % b);
}

function stepsOf(model: Model): SolutionStep[] {
  const X = model.b === 1 ? "x" : `${model.b}x`;
  const steps: SolutionStep[] = [];
  if (model.kind === "quadratic") {
    const impossible = [model.t1, model.t2].filter((t) => t.abs().cmp(1) > 0);
    steps.push(step(`**Sostituzione.** Con $t = \\${model.f} x$ le radici sono $t = ${toLatex(num(model.t1))}$ e $t = ${toLatex(num(model.t2))}$; la disequazione in $t$ vale ${model.relation === "<" || model.relation === "<=" ? "tra le radici" : "fuori dalle radici"}.${impossible.length > 0 ? " Una radice è fuori da $[-1; 1]$: da quel lato la condizione è sempre vera o sempre falsa." : ""}`));
  } else if (model.m !== 1) {
    steps.push(step(`**Isola la funzione.** ${model.m < 0 ? `Dividendo per $${model.m}$, negativo, il verso si **inverte**` : `Dividi per $${model.m}$`}: $\\${model.f} ${X} ${RELATION_LATEX[effectiveRelation(model)]} ${surdLatex(model.a)}$.`));
  }
  const cuts = boundaries(model);
  steps.push(step(`**I bordi.** In un periodo, da $0$ a $${toLatex(radians(periodOf(model)))}$, i bordi sono $${cuts.map((c) => toLatex(radians(c))).join(";\\ ")}$${model.f === "tan" ? " (dove la tangente non esiste, il bordo non è mai incluso)" : ""}.`));
  steps.push(step(`**Gli archi giusti.** Tra un bordo e il successivo la disequazione è sempre vera o sempre falsa: basta un punto di prova per arco. Si parte da un bordo in cui comincia un arco di soluzioni, così nessun arco resta spezzato.`));
  steps.push(step(`**Il periodo.** Aggiungi $${model.f === "tan" ? "k\\pi" : "2k\\pi"}${model.b === 1 ? "" : `/${model.b}`}$ a tutti e due gli estremi.`, setToLatex(solve(model) as SolutionSet)));
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Risolvi la disequazione $${inequalityLatex(model)}$. Scrivi tutte le soluzioni, con $k \\in \\mathbb{Z}$.`,
    answer: { kind: "set", variable: "x", correct: solve(model) as SolutionSet, wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "Risolvi prima l'equazione corrispondente: dove sono i bordi sulla circonferenza goniometrica?",
      "Scegli gli archi giusti in un periodo (un punto di prova per arco), scrivili partendo dall'inizio di un arco di soluzioni e aggiungi il periodo a tutti e due gli estremi.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Vero se x appartiene all'insieme periodico (in virgola mobile). */
function contains(set: SolutionSet, x: number): boolean {
  if (set.kind !== "periodic") return false;
  const period = evaluate(set.period);
  return set.base.pieces.some((piece) => {
    if (typeof piece.lower === "string" || typeof piece.upper === "string") return false;
    const lo = evaluate(piece.lower);
    const hi = evaluate(piece.upper);
    const shifted = x - Math.floor((x - lo) / period) * period;
    return (piece.lowerClosed ? shifted >= lo - 1e-12 : shifted > lo) && (piece.upperClosed ? shifted <= hi + 1e-12 : shifted < hi);
  });
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "set") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const set = exercise.answer.correct;
  for (let k = 0; k < 400; k++) {
    const x = -9.7 + 0.04857 * k;
    if (!defined(model, x)) continue;
    const value = g(model, x);
    if (Math.abs(value) < 1e-6) continue;
    if (contains(set, x) !== holds(model.relation, value)) return false;
  }
  return true;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A11",
  lesson: "V1.M10.L11",
  title: "Disequazioni goniometriche",
  levels: [1, 2, 3],
  errors: ["TRIG.PERIODICITA", "DISEQ.ESTREMI", "TRIG.SENO_COSENO", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO"],
  limits: { maxInteger: 30, maxDenominator: 18 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
