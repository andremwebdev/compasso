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
// Livello 4 «TOL», soluzioni in [0; 2π), dove c'è una scorciatoia sbagliata:
//   «duplicazione» sin 2x > √3 sin x, che invita a dividere per sin x;
//   «quadrato»     4sin²x < 3, tan²x ≥ 1, che invita a togliere il quadrato e basta;
//   «frazione»     (2sin x − 1)/cos x ≥ 0, che invita a togliere il denominatore;
//   «coseno 2x»    cos 2x + 3sin x > 2, di secondo grado in sin x dopo un'identità.
//
// Errori tipici, rifatti sugli insiemi:
//   TRIG.PERIODICITA          solo il pezzo di un giro, senza + 2kπ; per la tangente 2kπ invece di kπ;
//   DISEQ.ESTREMI             gli estremi inclusi invece che esclusi, o il contrario;
//   TRIG.SENO_COSENO          gli archi dell'altra funzione con lo stesso numero;
//   DISEQ.VERSO_NON_INVERTITO dividendo per il coefficiente negativo il verso resta quello di prima;
//   DISEQ.SECONDO_GRADO       in t, l'intervallo tra le radici scambiato con l'esterno.
// Solo al livello 4:
//   ALG.DIVISIONE_PER_INCOGNITA  sin 2x > √3 sin x divisa per sin x: resta 2cos x > √3;
//   ALG.RADICE_DEL_QUADRATO      sin²x < a² letta sin x < a;
//   DISEQ.SEGNO_DENOMINATORE     la frazione moltiplicata per il denominatore: resta il numeratore;
//   COND.DENOMINATORE            gli zeri del denominatore inclusi;
//   DISEQ.UNIONE_INTERSEZIONE    i due fattori messi a sistema, tutti e due con il segno chiesto;
//   CALC.REGOLA_SEGNI            nell'ultima riga della tabella i segni scambiati;
//   TRIG.SOMMA_ARGOMENTI         sin 2x = 2sin x, cos 2x = 2cos x.
//
// Verifica: in virgola mobile, in molti punti (lontani dai bordi) l'appartenenza all'insieme della
// risposta coincide con la verità della disequazione del testo, rifatta dal modello.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { interval, periodic, points, realSet, setToLatex, type Interval, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { anglesBetween, doubleAngleWriting, elementaryWork, exactTrig, periodLatex, radians, surdLatex, trigSum, type Angle, type TrigFunction } from "../../comuni/trig";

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
  // Se nessun arco passa da un periodo all'altro si usano i bordi come sono, tra 0 e P; altrimenti si sposta tutto di un
  // numero intero di periodi, perché il primo estremo stia tra −P/2 e P/2 (docs/controllo, D03-24).
  const lastTrue = Math.max(...Array.from({ length: n }, (_, k) => start + k).filter((k) => arcs[k % n]));
  const inside = at(lastTrue + 1).cmp(period) <= 0;
  const offset = inside ? R(0) : period.mul(Math.floor(at(start).div(period).add(R(1, 2)).toNumber()));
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

/** Da dove vengono i bordi: i conti dell'equazione, uno per valore. */
function bordersText(model: Model): string {
  const values = model.kind === "elementary" ? [model.a] : [model.t1, model.t2].filter((t) => t.abs().cmp(1) <= 0).map((t) => Surd.from(t));
  const found = values.map((value) => `Per ${elementaryWork(model.f, value, model.b)}`);
  return `${found.join(" ")}${model.f === "tan" ? ` In $${toLatex(radians(R(1, 2 * model.b)))}$ la tangente non esiste: è un bordo anche quello, e non è mai incluso.` : ""}`;
}

/** Angoli da provare, dal più comodo: i quarti di giro, poi gli altri notevoli, fino a due giri. */
const EASY: readonly Angle[] = [2, 4, 3, 6].flatMap((d) => Array.from({ length: 4 * d + 1 }, (_, i) => R(i, d)));

/** Un angolo comodo per ogni arco, il valore che ci prende la funzione, e se la disequazione è vera. */
function arcsText(model: Model, cuts: readonly Angle[]): string {
  const period = periodOf(model);
  const X = model.b === 1 ? "x" : `${model.b}x`;
  const lines = cuts.map((from, i) => {
    const to = cuts[i + 1] ?? (cuts[0] as Angle).add(period);
    // L'argomento u = bx: prima gli angoli con seno, coseno e tangente più semplici.
    const inArc = (u: Angle): boolean => u.div(model.b).cmp(from) > 0 && u.div(model.b).cmp(to) < 0;
    const easy = EASY.find((u) => inArc(u) && exactTrig(model.f, u) !== null);
    // Un arco stretto può non contenere nessun angolo notevole: si prova quello di mezzo, con il valore approssimato.
    const probe = easy ?? from.add(to).div(2).mul(model.b);
    const value = easy ? `= ${surdLatex(exactTrig(model.f, easy) as Surd)}` : `\\approx ${trigAt(model.f, probe.toNumber() * Math.PI).toFixed(2).replace(".", "{,}")}`;
    const good = holds(model.relation, g(model, probe.div(model.b).toNumber() * Math.PI));
    return `${i === 0 ? "Tra" : "tra"} $${toLatex(radians(from))}$ e $${toLatex(radians(to))}$, per esempio con $${X} = ${toLatex(radians(probe))}$ viene $\\${model.f} ${X} ${value}$: ${good ? "**vera**" : "falsa"}`;
  });
  return lines.join("; ");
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
  const solution = solve(model) as SolutionSet;
  steps.push(step(`**I bordi.** Prima l'equazione. ${bordersText(model)} In un periodo, da $0$ a $${toLatex(radians(periodOf(model)))}$, i bordi sono quindi ${listAngles(cuts)}.`));
  steps.push(step(`**Gli archi giusti.** Tra un bordo e il successivo la disequazione è sempre vera o sempre falsa: basta un punto di prova per arco. ${arcsText(model, cuts)}.`));
  // Un estremo che non è tra i bordi è un bordo spostato di un periodo: si dice da dove viene.
  const shown = solution.kind === "periodic" ? solution.base.pieces.flatMap((piece) => [piece.lower, piece.upper]).flatMap((end) => (typeof end === "string" ? [] : [toLatex(end)])) : [];
  const moved = cuts.flatMap((cut) => {
    if (shown.includes(toLatex(radians(cut)))) return [];
    const other = [cut.sub(periodOf(model)), cut.add(periodOf(model))].find((angle) => shown.includes(toLatex(radians(angle))));
    return other ? [`$${toLatex(radians(cut))}$ si scrive anche $${toLatex(radians(other))}$`] : [];
  });
  steps.push(step(`**Il periodo.** ${moved.length > 0 ? `Un arco passa da un periodo al successivo: per scriverlo intero, ${moved.join(" e ")}. ` : ""}Agli estremi si aggiunge il periodo, $${periodLatex(periodOf(model))}$.`, setToLatex(solution)));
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type SinCos = "sin" | "cos";

type TolModel = TolKind & { readonly relation: Relation };
type TolKind =
  /** sin 2x ⋛ 2·value·g(x), cioè 2g(x)·(h(x) − value) ⋛ 0 con h l'altra funzione. */
  | { readonly kind: "doubleSine"; readonly g: SinCos; readonly value: Surd }
  /** m·f² ⋛ m·a², con f anche tangente. */
  | { readonly kind: "square"; readonly f: TrigFunction; readonly a: Surd; readonly zeroRight: boolean }
  /** (f − top)/(g − bottom) ⋛ 0, con i coefficienti che tolgono le frazioni. */
  | { readonly kind: "fraction"; readonly f: SinCos; readonly top: Surd; readonly g: SinCos; readonly bottom: Surd }
  /** cos 2x + … ⋛ …, cioè ±2(f − t₁)(f − t₂) ⋛ 0. */
  | { readonly kind: "doubleCosine"; readonly f: SinCos; readonly t1: Rational; readonly t2: Rational };

/** Un fattore f(x) − value; `pole`: sta al denominatore. */
interface Factor {
  readonly f: TrigFunction;
  readonly value: Surd;
  readonly pole?: boolean;
}

const otherOf = (f: SinCos): SinCos => (f === "sin" ? "cos" : "sin");
const DOUBLE_VALUES: readonly Surd[] = VALUES.sin.filter((value) => !value.isZero());
const FRACTION_VALUES: readonly Surd[] = [Surd.ZERO, Surd.ZERO, ...DOUBLE_VALUES];
const COSINE_ROOTS: readonly Rational[] = [R(-1), R(-1, 2), R(0), R(1, 2), R(1)];

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["doubleSine", "square", "fraction", "fraction", "doubleCosine"] as const);
  for (;;) {
    const model: TolModel = { ...drawTol(rng, kind), relation: rng.pick(RELATIONS) };
    if (tolInequalityLatex(model) !== null && !isTrivial(tolSolution(model)) && tolWrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

function drawTol(rng: Rng_, kind: TolModel["kind"]): TolKind {
  switch (kind) {
    case "doubleSine":
      return { kind, g: rng.pick(["sin", "cos"] as const), value: rng.pick(DOUBLE_VALUES) };
    case "square": {
      const f = rng.pick(["sin", "cos", "tan"] as const);
      return { kind, f, a: rng.pick(VALUES[f].filter((a) => a.sign() > 0)), zeroRight: rng.bool() };
    }
    case "fraction":
      return { kind, f: rng.pick(["sin", "cos"] as const), top: rng.pick(FRACTION_VALUES), g: rng.pick(["sin", "cos"] as const), bottom: rng.pick(FRACTION_VALUES) };
    case "doubleCosine":
      return { kind, f: rng.pick(["sin", "cos"] as const), t1: rng.pick(COSINE_ROOTS), t2: rng.pick([...COSINE_ROOTS, R(2), R(-2), R(3, 2), R(-3, 2)]) };
  }
}

/** I fattori il cui prodotto (o quoziente) si confronta con zero, e il verso da usare con loro. */
function factorsOf(model: TolModel): { readonly factors: readonly [Factor, Factor]; readonly relation: Relation } {
  const { relation } = model;
  switch (model.kind) {
    case "doubleSine":
      return { factors: [{ f: model.g, value: Surd.ZERO }, { f: otherOf(model.g), value: model.value }], relation };
    case "square":
      return { factors: [{ f: model.f, value: model.a }, { f: model.f, value: model.a.neg() }], relation };
    case "fraction":
      return { factors: [{ f: model.f, value: model.top }, { f: model.g, value: model.bottom, pole: true }], relation };
    case "doubleCosine": {
      const factor = (t: Rational): Factor => ({ f: model.f, value: Surd.from(t) });
      return { factors: [factor(model.t1), factor(model.t2)], relation: model.f === "sin" ? flip(relation) : relation };
    }
  }
}

const TURN_END = R(2);
const trigAt = (f: TrigFunction, x: number): number => (f === "sin" ? Math.sin(x) : f === "cos" ? Math.cos(x) : Math.tan(x));

/** Gli zeri di f(x) = value in [0; 2π). */
function zerosInTurn({ f, value }: Factor): Angle[] {
  const alpha = NOTABLE[f].find((r) => (exactTrig(f, r) as Surd).eq(value));
  if (alpha === undefined) return [];
  const bases = f === "sin" ? [alpha, R(1).sub(alpha)] : f === "cos" ? [alpha, alpha.neg()] : [alpha];
  return anglesBetween(bases.map((base) => ({ base, period: f === "tan" ? R(1) : R(2) })), R(0), TURN_END);
}

/** Una condizione su un angolo: vera, falsa, o senza senso (una tangente che non esiste) che vale falsa. */
type Condition = { readonly cuts: readonly Angle[]; readonly holds: (r: Angle) => boolean };

/** Il segno esatto di f(x) − value: zero solo dove l'angolo è uno degli zeri. */
function signAt(factor: Factor, r: Angle): number {
  if (zerosInTurn(factor).some((zero) => zero.eq(r))) return 0;
  return Math.sign(trigAt(factor.f, r.toNumber() * Math.PI) - factor.value.toNumber());
}

const TAN_POLES: readonly Angle[] = [R(1, 2), R(3, 2)];

/** Il prodotto (o quoziente) dei fattori ⋛ 0; `poles`: "included" se gli zeri del denominatore contano come soluzioni. */
function product(factors: readonly Factor[], relation: Relation, poles: "excluded" | "included" = "excluded"): Condition {
  const undefinedPoints = factors.some((factor) => factor.f === "tan") ? TAN_POLES : [];
  return {
    cuts: [...factors.flatMap(zerosInTurn), ...undefinedPoints],
    holds: (r) => {
      if (undefinedPoints.some((pole) => pole.eq(r))) return false;
      if (poles === "excluded" && factors.some((factor) => factor.pole && signAt(factor, r) === 0)) return false;
      return holds(relation, factors.reduce((sign, factor) => sign * signAt(factor, r), 1));
    },
  };
}

const both = (a: Condition, b: Condition): Condition => ({ cuts: [...a.cuts, ...b.cuts], holds: (r) => a.holds(r) && b.holds(r) });

/** L'insieme degli x di [0; 2π) che soddisfano la condizione: archi tra due bordi e punti isolati. */
function inTurn({ cuts, holds: test }: Condition): SolutionSet {
  const edges: Angle[] = [R(0)];
  for (const cut of [...cuts].sort((p, q) => p.cmp(q))) if (!(edges.at(-1) as Angle).eq(cut)) edges.push(cut);
  const pieces: Interval[] = [];
  let open: { readonly from: Angle; readonly closed: boolean } | null = null;
  for (const [i, edge] of edges.entries()) {
    const pointTrue = test(edge);
    const arcTrue = test(edge.add(edges[i + 1] ?? TURN_END).div(2));
    if (open && !pointTrue) {
      pieces.push(interval(radians(open.from), radians(edge), open.closed, false));
      open = null;
    }
    if (arcTrue) open ??= { from: edge, closed: pointTrue };
    else if (pointTrue) {
      // Il bordo chiude l'arco prima, oppure è un punto isolato.
      const start: { readonly from: Angle; readonly closed: boolean } = open ?? { from: edge, closed: true };
      pieces.push(interval(radians(start.from), radians(edge), start.closed, true));
      open = null;
    }
  }
  if (open) pieces.push(interval(radians(open.from), radians(TURN_END), open.closed, false));
  return pieces.length === 0 ? points() : realSet(...pieces);
}

function tolSolution(model: TolModel): SolutionSet {
  const { factors, relation } = factorsOf(model);
  return inTurn(product(factors, relation));
}

/** Nessuna soluzione, o tutto il giro. */
const isTrivial = (set: SolutionSet): boolean => {
  const latex = setToLatex(set);
  return latex === setToLatex(points()) || latex === setToLatex(realSet(interval(radians(R(0)), radians(TURN_END), true, false)));
};

function tolWrongAnswers(model: TolModel): ExpectedWrong<SolutionSet>[] {
  const { factors, relation } = factorsOf(model);
  const [first, second] = factors;
  const seen = new Set<string>([setToLatex(tolSolution(model))]);
  const out: ExpectedWrong<SolutionSet>[] = [];
  const push = (error: ErrorCode, condition: Condition | null): void => {
    if (condition === null) return;
    const value = inTurn(condition);
    const key = setToLatex(value);
    if (seen.has(key) || isTrivial(value)) return;
    seen.add(key);
    out.push({ error, value });
  };
  const swap = (factor: Factor): Factor => (factor.f === "tan" ? { ...factor, value: factor.value.inv() } : { ...factor, f: otherOf(factor.f) });
  const system = both(product([{ ...first, pole: false }], relation), product([{ ...second, pole: second.pole }], strictIf(relation, second.pole)));
  switch (model.kind) {
    case "doubleSine":
      push("ALG.DIVISIONE_PER_INCOGNITA", product([second], relation));
      push("DISEQ.UNIONE_INTERSEZIONE", system);
      // 2sin x ⋛ 2v·sin x: resta sin x ⋛ 0, perché 2 − 2v è positivo.
      if (model.g === "sin") push("TRIG.SOMMA_ARGOMENTI", product([first], relation));
      push("CALC.REGOLA_SEGNI", product(factors, flip(relation)));
      push("TRIG.SENO_COSENO", product([first, swap(second)], relation));
      break;
    case "square":
      push("ALG.RADICE_DEL_QUADRATO", product([first], relation));
      push("DISEQ.SECONDO_GRADO", product(factors, flip(relation)));
      push("TRIG.SENO_COSENO", product([swap(first), swap(second)], relation));
      // Le soluzioni del primo mezzo giro, senza quelle del secondo.
      push("TRIG.PERIODICITA", firstHalf(product(factors, relation)));
      break;
    case "fraction":
      push("DISEQ.SEGNO_DENOMINATORE", product([first], relation));
      push("COND.DENOMINATORE", product(factors, relation, "included"));
      push("DISEQ.UNIONE_INTERSEZIONE", system);
      push("CALC.REGOLA_SEGNI", product(factors, flip(relation)));
      break;
    case "doubleCosine": {
      push("DISEQ.VERSO_NON_INVERTITO", model.f === "sin" ? product(factors, flip(relation)) : null);
      push("DISEQ.SECONDO_GRADO", model.f === "cos" ? product(factors, flip(relation)) : null);
      push("DISEQ.UNIONE_INTERSEZIONE", system);
      push("TRIG.SENO_COSENO", product([swap(first), swap(second)], relation));
      break;
    }
  }
  push("DISEQ.ESTREMI", product(factors, toggleStrict(relation)));
  return out;
}

/** Il fattore al denominatore non può essere zero: nel sistema il suo verso è stretto. */
const strictIf = (relation: Relation, pole: boolean | undefined): Relation => (!pole ? relation : relation === "<=" ? "<" : relation === ">=" ? ">" : relation);

const firstHalf = (condition: Condition): Condition => ({ cuts: [...condition.cuts, R(1)], holds: (r) => r.cmp(1) < 0 && condition.holds(r) });

/** m·f(x) − m·value, con m che toglie le frazioni: 2sin x − 1, cos x. */
function binomial(f: TrigFunction, value: Surd): string {
  const m = clearing(value);
  return trigSum([[Surd.from(R(m)), `\\${f} x`], [value.mul(-m), ""]]);
}

/** La disequazione del testo; null se in quella forma non si scrive bene. */
function tolInequalityLatex(model: TolModel): string | null {
  const rel = RELATION_LATEX[model.relation];
  switch (model.kind) {
    case "doubleSine":
      return `\\sin 2x ${rel} ${trigSum([[model.value.mul(2), `\\${model.g} x`]])}`;
    case "square": {
      const square = model.a.mul(model.a).toRational();
      const m = Number(square.d);
      const term = `${m === 1 ? "" : m}\\${model.f}^{2} x`;
      return model.zeroRight ? `${term} - ${square.n} ${rel} 0` : `${term} ${rel} ${square.n}`;
    }
    case "fraction":
      // Lo stesso binomio sopra e sotto si semplificherebbe.
      if (model.f === model.g && model.top.eq(model.bottom)) return null;
      return `\\frac{${binomial(model.f, model.top)}}{${binomial(model.g, model.bottom)}} ${rel} 0`;
    case "doubleCosine": {
      if (model.t1.eq(model.t2)) return null;
      const written = doubleAngleWriting(model.f, model.t1, model.t2);
      // Senza il termine di primo grado cos 2x si confronta da solo con un numero: è un'altra forma.
      return written && !written.linear.isZero() ? `${written.left} ${rel} ${toLatex(num(written.right))}` : null;
    }
  }
}

const listAngles = (angles: readonly Angle[]): string => angles.map((angle) => `$${toLatex(radians(angle))}$`).join(" e ");

/** «sin x > 1/2 per …» in un giro, per i passaggi. */
function positiveIn(factor: Factor): string {
  const shown = binomial(factor.f, factor.value);
  const zeros = zerosInTurn(factor);
  return `$${shown}$ si annulla in ${listAngles(zeros)} ed è positivo per $x \\in ${setToLatex(inTurn(product([{ ...factor, pole: false }], ">")))}$`;
}

function tolSteps(model: TolModel): SolutionStep[] {
  const answer = setToLatex(tolSolution(model));
  const { factors, relation } = factorsOf(model);
  const [first, second] = factors;
  const rel = RELATION_LATEX[relation];
  const wantsPositive = relation === ">" || relation === ">=";
  const table = `**L'ultima riga.** Serve un ${model.kind === "fraction" ? "quoziente" : "prodotto"} ${wantsPositive ? "positivo: segni uguali" : "negativo: segni diversi"}${relation.length === 2 ? ` (o zero${model.kind === "fraction" ? ", ma solo dove si annulla il numeratore" : ""})` : ""}.`;
  switch (model.kind) {
    case "doubleSine":
      return [
        step(`**Non dividere.** $\\${model.g} x$ può essere negativo o zero: dividendo cambierebbe il verso in una parte del giro. Con $\\sin 2x = 2\\sin x\\cos x$ porta tutto a sinistra e raccogli.`, `\\${model.g} x\\left(${trigSum([[Surd.from(R(2)), `\\${second.f} x`], [model.value.mul(-2), ""]])}\\right) ${rel} 0`),
        step(`**Il primo fattore, in $[0; 2\\pi)$.** ${positiveIn(first)}.`),
        step(`**Il secondo fattore.** ${positiveIn(second)}.`),
        step(table, answer),
      ];
    case "square": {
      const a = surdLatex(model.a);
      const outside = wantsPositive;
      const pair = outside ? `\\${model.f} x ${rel} ${a} \\quad\\lor\\quad \\${model.f} x ${RELATION_LATEX[flip(relation)]} -${a}` : `-${a} ${rel} \\${model.f} x ${rel} ${a}`;
      return [
        step(`**Il quadrato.** Con $t = \\${model.f} x$ è $t^2 ${rel} ${toLatex(num(model.a.mul(model.a).toRational()))}$: vale ${outside ? "**fuori** dalle radici" : "**tra** le radici"} $t = \\pm ${a}$. Togliere il quadrato e basta perde i valori negativi di $t$.`, pair),
        step(`**I bordi in $[0; 2\\pi)$.** $\\${model.f} x = ${a}$ in ${listAngles(zerosInTurn(first))}; $\\${model.f} x = -${a}$ in ${listAngles(zerosInTurn(second))}.${model.f === "tan" ? " In $\\frac{\\pi}{2}$ e $\\frac{3\\pi}{2}$ la tangente non esiste: restano esclusi." : ""}`),
        step("**Gli archi.** Un punto di prova per ogni arco tra due bordi vicini.", answer),
      ];
    }
    case "fraction":
      return [
        step(`**Non togliere il denominatore.** Il segno di $${binomial(second.f, second.value)}$ cambia nel giro: serve la tabella dei segni. Il denominatore non può essere zero, quindi ${listAngles(zerosInTurn(second))} ${zerosInTurn(second).length === 1 ? "è escluso" : "sono esclusi"}.`),
        step(`**Numeratore.** ${positiveIn(first)}.`),
        step(`**Denominatore.** ${positiveIn(second)}.`),
        step(table, answer),
      ];
    case "doubleCosine": {
      const f = model.f;
      const quadratic = trigSum([[Surd.from(R(2)), "t^{2}"], [Surd.from(model.t1.add(model.t2).mul(-2)), "t"], [Surd.from(model.t1.mul(model.t2).mul(2)), ""]]);
      const [low, high] = model.t1.cmp(model.t2) < 0 ? [model.t1, model.t2] : [model.t2, model.t1];
      const impossible = [low, high].filter((t) => t.abs().cmp(1) > 0);
      return [
        step(`**Una sola funzione.** $\\cos 2x = ${f === "sin" ? "1 - 2\\sin^{2} x" : "2\\cos^{2} x - 1"}$. Con $t = \\${f} x$, portando tutto a sinistra${f === "sin" ? " e cambiando i segni (il verso si **inverte**)" : ""}:`, `${quadratic} ${rel} 0`),
        step(`**In $t$.** Gli zeri sono $t = ${toLatex(num(low))}$ e $t = ${toLatex(num(high))}$: vale ${wantsPositive ? "fuori dagli zeri" : "tra gli zeri"}.${impossible.length > 0 ? ` $\\${f} x$ sta tra $-1$ e $1$: ${toLatex(num(impossible[0] as Rational)).startsWith("-") ? "è sempre maggiore" : "è sempre minore"} di $${toLatex(num(impossible[0] as Rational))}$, e conta solo l'altro zero.` : ""}`),
        step(`**I bordi in $[0; 2\\pi)$.** ${factors.filter((factor) => zerosInTurn(factor).length > 0).map((factor) => `$\\${f} x = ${surdLatex(factor.value)}$ in ${listAngles(zerosInTurn(factor))}`).join("; ")}.`),
        step("**Gli archi.** Un punto di prova per ogni arco tra due bordi vicini.", answer),
      ];
    }
  }
}

function tolHints(model: TolModel): [string, string] {
  switch (model.kind) {
    case "doubleSine":
      return ["Scrivi $\\sin 2x$ con la duplicazione: i due membri hanno un fattore in comune. Di che segno è?", "Porta tutto a sinistra, raccogli e fai la tabella dei segni in un giro."];
    case "square":
      return ["Chiama $t$ la funzione goniometrica: per quali $t$ è vera la disequazione di secondo grado?", "Segna sulla circonferenza i punti con i due valori di $t$, uno positivo e uno negativo, poi scegli gli archi."];
    case "fraction":
      return ["Il denominatore è sempre positivo?", "Segno del numeratore e segno del denominatore in un giro, poi la regola dei segni. Attento a dove il denominatore è zero."];
    case "doubleCosine":
      return ["Quale delle scritture di $\\cos 2x$ lascia una sola funzione?", "Porta tutto a sinistra e risolvi in $t$: poi torna agli archi della circonferenza."];
  }
}

function tolDraft(model: TolModel): ExerciseDraft {
  return {
    prompt: `L'insieme delle soluzioni di $${tolInequalityLatex(model) as string}$ in $[0; 2\\pi)$ è:`,
    answer: { kind: "set", variable: "x", correct: tolSolution(model), wrong: tolWrongAnswers(model) },
    steps: tolSteps(model),
    hints: tolHints(model),
  };
}

/** I due membri della disequazione com'è scritta nel testo, in virgola mobile; null dove non esistono. */
function tolSides(model: TolModel, x: number): readonly [number, number] | null {
  switch (model.kind) {
    case "doubleSine":
      return [Math.sin(2 * x), 2 * model.value.toNumber() * trigAt(model.g, x)];
    case "square":
      return model.f === "tan" && Math.abs(Math.cos(x)) < 1e-9 ? null : [trigAt(model.f, x) ** 2, model.a.toNumber() ** 2];
    case "fraction": {
      const bottom = trigAt(model.g, x) - model.bottom.toNumber();
      return Math.abs(bottom) < 1e-9 ? null : [(trigAt(model.f, x) - model.top.toNumber()) / bottom, 0];
    }
    case "doubleCosine": {
      const written = doubleAngleWriting(model.f, model.t1, model.t2);
      return written && [Math.cos(2 * x) + written.linear.toNumber() * trigAt(model.f, x), written.right.toNumber()];
    }
  }
}

/** Il ricalcolo: la disequazione del testo in tutti i multipli di π/12 (dove stanno i bordi) e a metà tra due vicini. */
function tolVerify(model: TolModel, set: SolutionSet): boolean {
  if (set.kind !== "realset") return false;
  for (let k = 0; k < 48; k++) {
    const x = (k * Math.PI) / 24;
    const sides = tolSides(model, x);
    const difference = sides && sides[0] - sides[1];
    const truth = difference !== null && holds(model.relation, Math.abs(difference) < 1e-9 ? 0 : difference);
    const inside = set.pieces.some((piece) => {
      if (typeof piece.lower === "string" || typeof piece.upper === "string") return false;
      const [low, high] = [evaluate(piece.lower), evaluate(piece.upper)];
      return (x > low + 1e-9 && x < high - 1e-9) || (piece.lowerClosed && Math.abs(x - low) < 1e-9) || (piece.upperClosed && Math.abs(x - high) < 1e-9);
    });
    if (truth !== inside) return false;
  }
  return true;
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
  if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise.answer.correct);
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
  levels: [1, 2, 3, 4],
  errors: [
    "TRIG.PERIODICITA", "DISEQ.ESTREMI", "TRIG.SENO_COSENO", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO", "ALG.DIVISIONE_PER_INCOGNITA",
    "ALG.RADICE_DEL_QUADRATO", "DISEQ.SEGNO_DENOMINATORE", "COND.DENOMINATORE", "DISEQ.UNIONE_INTERSEZIONE", "CALC.REGOLA_SEGNI", "TRIG.SOMMA_ARGOMENTI",
  ],
  limits: { maxInteger: 30, maxDenominator: 18 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
