// V1.M10.A09.g1 — Equazioni goniometriche elementari (risposta: l'insieme delle soluzioni, periodico
// oppure i punti di un giro).
//
// Costruzione all'indietro: si sceglie prima la funzione e l'angolo α nell'intervallo della funzione inversa
// (arcoseno, arcocoseno, arcotangente); il numero a = f(α) è il secondo membro. Le soluzioni nell'argomento
// u sono le famiglie della lezione V1.M10.L09 (α e π − α per il seno, ±α per il coseno, α + kπ per la
// tangente; una sola famiglia per a = ±1 e a = 0); con u = b·x − c si ricava x = (u + c)/b, periodo
// compreso.
//
// Livello 1: f(x) = a oppure m·f(x) + n = 0 (2 sin x − 1 = 0), con a notevole; tutte le soluzioni, oppure
//            quelle in [0; 2π).
// Livello 2: argomento bx (b da 2 a 4) oppure x ± c (c = π/6, π/4, π/3, π/2).
// Livello 3: argomento bx − c; oppure le soluzioni in [0; 2π) di f(x) = a o di f(2x) = a.
// Livello 4 «TOL», risposta: un numero, senza scrivere le famiglie nella risposta.
//   «quante»  quante soluzioni ha sin 3x = 1/2 in [0; 2π) o in [0; π] (b da 2 a 6);
//   «somma»   la somma delle soluzioni di 2cos(x − π/6) = √3 in [0; 2π), [0; π] o [−π; π].
//
// Errori tipici, rifatti sugli insiemi:
//   TRIG.SOLUZIONI_PERSE         solo la famiglia di arcsin a (o di arccos a), senza l'altra;
//   TRIG.PERIODICITA             il periodo sbagliato: 2kπ non diviso per b, 2kπ per la tangente, kπ per
//                                seno e coseno con due famiglie; nell'intervallo, i punti persi così;
//   TRIG.SENO_COSENO             le soluzioni dell'altra funzione con lo stesso numero (cos x = 1/2 → ±π/6);
//   TRIG.SEGNO_QUADRANTE         il segno di a perso (sin x = −1/2 risolta come sin x = 1/2);
//   CALC.SEGNO_TRASPORTO         x − c = u risolta come x = u − c;
//   FUNZ.DILATAZIONE_ORIZZONTALE bx = u risolta come x = b·u;
//   LOG.ALTRA_DOMANDA            (livello 4) conta o somma in un giro intero invece che nell'intervallo del testo,
//                                oppure dice quante sono invece della somma.
//
// Verifica: in virgola mobile, ogni soluzione della base soddisfa l'equazione, e il numero di soluzioni in un
// periodo coincide con quello trovato scorrendo la funzione su una griglia fitta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import type { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { periodic, points, setToLatex, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { anglesBetween, exactTrig, radians, sumOfAngles, surdLatex, type Angle, type TrigFunction, withoutPeriod, withoutPi } from "../../comuni/trig";
import { distinctWrong, markRare } from "../../comuni/wrong";

const CODE = "V1.M10.A09.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

interface Model {
  readonly f: TrigFunction;
  /** L'angolo principale: a = f(alpha). */
  readonly alpha: Angle;
  /** u = b·x − c·π. */
  readonly b: number;
  readonly c: Angle;
  /** Il coefficiente davanti alla funzione nel testo. */
  readonly m: number;
  /** Come è scritta: già isolata (f = a), con lo zero a destra (m·f + n = 0), o m·f = m·a. */
  readonly form: "isolated" | "zero" | "equal";
  /** Vero se si chiedono solo le soluzioni in [0; 2π). */
  readonly inTurn: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const RESULTS: Readonly<Record<TrigFunction, readonly Angle[]>> = {
  sin: [R(-1, 2), R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2)],
  cos: [R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(2, 3), R(3, 4), R(5, 6), R(1)],
  tan: [R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3)],
};

const valueOf = (model: Pick<Model, "f" | "alpha">): Surd => exactTrig(model.f, model.alpha) as Surd;

/** Il coefficiente più piccolo (1, 2 o 3) che toglie la frazione da m·a. */
function coefficientFor(f: TrigFunction, alpha: Angle): number {
  const a = exactTrig(f, alpha) as Surd;
  return [1, 2, 3].find((m) => !surdLatex(a.mul(m)).includes("frac")) ?? 1;
}

/** La scrittura dell'equazione: isolata, con lo zero a destra, oppure con un coefficiente da dividere. */
function writing(rng: Rng_, f: TrigFunction, alpha: Angle): Pick<Model, "m" | "form"> {
  const form = rng.pick(["isolated", "zero", "zero", "equal"] as const);
  if (form === "isolated") return { m: 1, form };
  if (form === "zero") return { m: coefficientFor(f, alpha), form };
  return { m: rng.int(2, 4), form };
}

function pickAngle(rng: Rng_): { f: TrigFunction; alpha: Angle } {
  const f = rng.pick(["sin", "sin", "cos", "cos", "tan"] as const);
  return { f, alpha: rng.pick(RESULTS[f]) };
}

function buildLevel1(rng: Rng_): Model {
  const { f, alpha } = pickAngle(rng);
  return { f, alpha, b: 1, c: R(0), ...writing(rng, f, alpha), inTurn: rng.bool(0.35) };
}

function buildLevel2(rng: Rng_): Model {
  const { f, alpha } = pickAngle(rng);
  const shifted = rng.bool(0.45);
  const c = shifted ? rng.pick([R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(-1, 6), R(-1, 4), R(-1, 3), R(-1, 2)]) : R(0);
  return { f, alpha, b: shifted ? 1 : rng.int(2, 4), c, ...writing(rng, f, alpha), inTurn: false };
}

function buildLevel3(rng: Rng_): Model {
  const { f, alpha } = pickAngle(rng);
  if (rng.bool(0.45)) return { f, alpha, b: rng.pick([1, 2]), c: R(0), ...writing(rng, f, alpha), inTurn: true };
  return { f, alpha, b: rng.int(2, 4), c: rng.pick([R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(-1, 6), R(-1, 4), R(-1, 3)]), ...writing(rng, f, alpha), inTurn: false };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── le soluzioni ─────────────────────────────

/** Le famiglie nell'argomento u: le basi (multipli di π) e il periodo (multiplo di π). */
interface Families {
  readonly bases: readonly Angle[];
  readonly period: Rational;
}

function familiesOf(f: TrigFunction, alpha: Angle): Families {
  const a = exactTrig(f, alpha) as Surd;
  if (f === "tan") return { bases: [alpha], period: R(1) };
  if (a.isZero()) return { bases: [f === "sin" ? R(0) : R(1, 2)], period: R(1) };
  if (a.isRational() && a.toRational().abs().eq(1)) return { bases: [alpha], period: R(2) };
  return { bases: f === "sin" ? [alpha, R(1).sub(alpha)] : [alpha, alpha.neg()], period: R(2) };
}

/** Dalle famiglie in u = b·x − c alle famiglie in x (con gli errori del passaggio, se richiesti). */
function toX(families: Families, b: number, c: Angle, mistake: "none" | "shift" | "stretch" | "period" = "none"): Families {
  const shift = mistake === "shift" ? c.neg() : c;
  const scale = (value: Rational): Rational => (mistake === "stretch" ? value.mul(b) : value.div(b));
  const bases = families.bases.map((u) => scale(u.add(shift)));
  const period = mistake === "period" ? families.period : mistake === "stretch" ? families.period.mul(b) : families.period.div(b);
  return { bases, period };
}

/** Le soluzioni in [0; 2π) di una famiglia in x. */
function inOneTurn(families: Families): Angle[] {
  const found: Angle[] = [];
  for (const base of families.bases) {
    for (let k = -40; k <= 40; k++) {
      const value = base.add(families.period.mul(k));
      if (value.sign() >= 0 && value.cmp(2) < 0 && !found.some((other) => other.eq(value))) found.push(value);
    }
  }
  return found.sort((p, q) => p.cmp(q));
}

function setOf(families: Families, inTurn: boolean): SolutionSet {
  if (inTurn) return points(...inOneTurn(families).map(radians));
  return periodic(points(...families.bases.map(radians)), radians(families.period));
}

const correctFamilies = (model: Model): Families => toX(familiesOf(model.f, model.alpha), model.b, model.c);
const solutionOf = (model: Model): SolutionSet => setOf(correctFamilies(model), model.inTurn);

/**
 * Una chiave che identifica l'insieme: i punti di un giro, oppure il periodo e le basi ridotte in
 * [0; periodo). Due famiglie danno lo stesso insieme se e solo se hanno la stessa chiave (tutti i numeri
 * sono multipli razionali di π): confrontare le chiavi è molto più veloce che confrontare gli insiemi.
 */
function keyOf(families: Families, inTurn: boolean): string {
  if (inTurn) return inOneTurn(families).map((r) => r.toString()).join(",");
  const reduced = families.bases.map((base) => base.sub(families.period.mul(Math.floor(base.div(families.period).toNumber()))));
  const unique = [...new Set(reduced.map((r) => r.toString()))].sort();
  return `${families.period.toString()}|${unique.join(",")}`;
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const base = familiesOf(model.f, model.alpha);
  const seen = new Set<string>([keyOf(correctFamilies(model), model.inTurn)]);
  const wrong: ExpectedWrong<SolutionSet>[] = [];
  const push = (error: ErrorCode, families: Families): void => {
    const key = keyOf(families, model.inTurn);
    if (seen.has(key) || (model.inTurn && key === "")) return;
    seen.add(key);
    wrong.push({ error, value: setOf(families, model.inTurn) });
  };
  const a = valueOf(model);
  // Una famiglia sola.
  if (base.bases.length === 2) push("TRIG.SOLUZIONI_PERSE", toX({ bases: [base.bases[0] as Angle], period: base.period }, model.b, model.c));
  // Il periodo.
  if (model.b !== 1) push("TRIG.PERIODICITA", toX(base, model.b, model.c, "period"));
  if (model.f === "tan") push("TRIG.PERIODICITA", toX({ bases: base.bases, period: R(2) }, model.b, model.c));
  else if (base.bases.length === 2) push("TRIG.PERIODICITA", toX({ bases: base.bases, period: R(1) }, model.b, model.c));
  // L'altra funzione con lo stesso numero.
  if (model.f !== "tan") {
    const other: TrigFunction = model.f === "sin" ? "cos" : "sin";
    const swapped = RESULTS[other].find((r) => (exactTrig(other, r) as Surd).eq(a));
    if (swapped) push("TRIG.SENO_COSENO", toX(familiesOf(other, swapped), model.b, model.c));
  }
  // Il segno di a perso.
  if (a.sign() < 0) {
    const positive = RESULTS[model.f].find((r) => (exactTrig(model.f, r) as Surd).eq(a.neg()));
    if (positive) push("TRIG.SEGNO_QUADRANTE", toX(familiesOf(model.f, positive), model.b, model.c));
  }
  if (!model.c.isZero()) push("CALC.SEGNO_TRASPORTO", toX(base, model.b, model.c, "shift"));
  if (model.b !== 1 && !model.inTurn) push("FUNZ.DILATAZIONE_ORIZZONTALE", toX(base, model.b, model.c, "stretch"));
  // Al più quattro: i confronti tra insiemi periodici costano, e quattro errori bastano.
  return wrong.slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** L'argomento scritto a mano: x, 3x, x − π/4, 2x + π/3. */
function argumentLatex(b: number, c: Angle): string {
  const bx = b === 1 ? "x" : `${b}x`;
  if (c.isZero()) return bx;
  return `${bx} ${c.sign() > 0 ? "-" : "+"} ${toLatex(radians(c.abs()))}`;
}

function equationLatex(model: Model): string {
  const arg = argumentLatex(model.b, model.c);
  const fn = model.b === 1 && model.c.isZero() ? `\\${model.f} x` : `\\${model.f}\\left(${arg}\\right)`;
  const a = valueOf(model);
  if (model.form === "isolated") return `${fn} = ${surdLatex(a)}`;
  const m = model.m === 1 ? "" : `${model.m}`;
  if (model.form === "equal") return `${m}${fn} = ${surdLatex(a.mul(model.m))}`;
  const n = a.mul(model.m).neg();
  const constant = n.isZero() ? "" : n.sign() > 0 ? ` + ${surdLatex(n)}` : ` - ${surdLatex(n.neg())}`;
  return `${m}${fn}${constant} = 0`;
}

const ARC: Readonly<Record<TrigFunction, string>> = { sin: "\\arcsin", cos: "\\arccos", tan: "\\arctan" };

function stepsOf(model: Model): SolutionStep[] {
  const a = valueOf(model);
  const u = model.b === 1 && model.c.isZero() ? "x" : `\\left(${argumentLatex(model.b, model.c)}\\right)`;
  const base = familiesOf(model.f, model.alpha);
  const kPeriod = base.period.eq(1) ? "k\\pi" : "2k\\pi";
  const left = model.b === 1 && model.c.isZero() ? "x" : argumentLatex(model.b, model.c);
  const families = base.bases.map((p) => `${left} = ${toLatex(radians(p))} + ${kPeriod}`);
  const steps: SolutionStep[] = [
    step(`**Passo 1.** ${model.form === "isolated" ? "La funzione è già isolata" : model.m === 1 ? "Isola la funzione: porta il numero a destra" : `Isola la funzione: ${model.form === "zero" ? "porta il numero a destra e " : ""}dividi per $${model.m}$`}: $\\${model.f} ${u} = ${surdLatex(a)}$.`),
    step(`**Passo 2.** ${model.f === "tan" ? "Con la tangente non c'è niente da controllare." : `$${surdLatex(a)}$ sta tra $-1$ e $1$: ci sono soluzioni.`}`),
    step(`**Passo 3.** $${ARC[model.f]}\\left(${surdLatex(a)}\\right) = ${toLatex(radians(model.alpha))}$.`),
    step(`**Passo 4.** ${base.bases.length === 2 ? (model.f === "sin" ? "Con il seno le famiglie sono due, $\\alpha$ e $\\pi - \\alpha$" : "Con il coseno gli angoli sono opposti, $\\pm\\alpha$") : "Una sola famiglia"}, con $k$ intero: $${families.join(" \\lor ")}$.`),
  ];
  if (model.b !== 1 || !model.c.isZero()) {
    const what = [model.c.isZero() ? "" : `${model.c.sign() > 0 ? "aggiungi" : "togli"} $${toLatex(radians(model.c.abs()))}$`, model.b === 1 ? "" : `dividi **tutto** per $${model.b}$, anche il periodo`].filter((s) => s !== "").join(", poi ");
    steps.push(step(`**Ricava $x$.** In ogni famiglia ${what}.`));
  }
  const answer = setToLatex(solutionOf(model));
  if (model.inTurn) {
    steps.push(step(`**In un giro.** Dai valori di $k$ tieni quelli che danno $0 \\le x < 2\\pi$.`, answer));
  } else {
    steps.push(step(`**Le soluzioni.**`, answer));
  }
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const equation = equationLatex(model);
  const families = correctFamilies(model);
  return {
    prompt: model.inTurn ? `Risolvi $${equation}$ nell'intervallo $[0; 2\\pi)$.` : `Risolvi l'equazione $${equation}$. Scrivi tutte le soluzioni, con $k \\in \\mathbb{Z}$.`,
    // Il periodo dimenticato sta qui e non in wrongAnswers, che decide quali numeri vanno bene: gli esercizi già usciti restano quelli.
    answer: { kind: "set", variable: "x", correct: solutionOf(model), wrong: [...wrongAnswers(model), ...(model.inTurn ? [] : withoutPeriod(families.bases, families.period))] },
    steps: stepsOf(model),
    hints: [
      "Isola la funzione goniometrica: quale angolo notevole ha quel valore?",
      model.f === "tan"
        ? "La tangente ha periodo $\\pi$: una famiglia, $\\alpha + k\\pi$. Se l'argomento non è solo $x$, ricava $x$ alla fine, periodo compreso."
        : "Con il seno le famiglie sono $\\alpha$ e $\\pi - \\alpha$, con il coseno $\\pm\\alpha$, sempre $+ 2k\\pi$. Se l'argomento non è solo $x$, ricava $x$ alla fine, periodo compreso.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function lhs(model: Model, x: number): number {
  const u = model.b * x - model.c.toNumber() * Math.PI;
  return model.f === "sin" ? Math.sin(u) : model.f === "cos" ? Math.cos(u) : Math.tan(u);
}

/** Le soluzioni di f(u) = a in [from; from + length), contate scorrendo una griglia fitta. */
function countRoots(model: Model, from: number, length: number): number {
  const a = valueOf(model).toNumber();
  const steps = 8000;
  const h = length / steps;
  const g = (i: number): number => Math.abs(lhs(model, from + i * h) - a);
  let count = 0;
  for (let i = 0; i < steps; i++) {
    const value = g(i);
    if (value < 2e-2 && value <= g(i - 1) && value < g(i + 1)) count++;
  }
  return count;
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** L'intervallo del testo, in multipli di π. */
interface Range {
  readonly from: Rational;
  readonly to: Rational;
  readonly toIncluded: boolean;
  readonly latex: string;
}

const TURN: Range = { from: R(0), to: R(2), toIncluded: false, latex: "[0; 2\\pi)" };
const HALF: Range = { from: R(0), to: R(1), toIncluded: true, latex: "[0; \\pi]" };
const CENTRED: Range = { from: R(-1), to: R(1), toIncluded: true, latex: "[-\\pi; \\pi]" };

interface TolModel {
  readonly ask: "sum" | "count";
  readonly equation: Model;
  readonly range: Range;
}

function buildLevel4(rng: Rng_): TolModel {
  const ask = rng.pick(["sum", "count"] as const);
  for (;;) {
    const { f, alpha } = pickAngle(rng);
    const shifted = rng.bool(ask === "sum" ? 0.6 : 0.2);
    const c = shifted ? rng.pick([R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(-1, 6), R(-1, 4), R(-1, 3), R(-1, 2)]) : R(0);
    const b = ask === "sum" ? rng.pick([1, 1, 2]) : rng.pick([2, 3, 4, 5, 6]);
    const range = ask === "sum" ? rng.pick([TURN, TURN, HALF, CENTRED]) : shifted ? TURN : rng.pick([TURN, HALF, HALF]);
    const model: TolModel = { ask, equation: { f, alpha, b, c, ...writing(rng, f, alpha), inTurn: false }, range };
    const solutions = tolSolutions(model);
    if (solutions.length < (ask === "sum" ? 2 : 3)) continue;
    if (tolWrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

const inRange = ({ bases, period }: Families, range: Range): Angle[] =>
  anglesBetween(bases.map((base) => ({ base, period })), range.from, range.to, range.toIncluded);

const tolSolutions = (model: TolModel): Angle[] => inRange(correctFamilies(model.equation), model.range);

/** Un numero con o senza π: due scritture dello stesso valore hanno la stessa chiave. */
interface TolValue {
  readonly expr: Expr;
  readonly key: string;
}
const countValue = (angles: readonly Angle[]): TolValue => ({ expr: num(angles.length), key: `${angles.length}` });
function sumValue(angles: readonly Angle[]): TolValue {
  const sum = sumOfAngles(angles);
  return { expr: radians(sum), key: sum.isZero() ? "0" : `${sum.toString()}π` };
}

function tolWrongAnswers(model: TolModel): ExpectedWrong<Expr>[] {
  const { equation, range, ask } = model;
  const { f, alpha, b, c } = equation;
  const base = familiesOf(f, alpha);
  const value = ask === "sum" ? sumValue : countValue;
  const slip = (error: ErrorCode, families: Families | null, where: Range = range): ExpectedWrong<TolValue> | null => {
    const angles = families === null ? [] : inRange(families, where);
    // Una somma con il denominatore troppo grande non è un'opzione leggibile, e 72 soluzioni in un giro non le crede nessuno.
    if (angles.length === 0 || angles.length > 48 || (ask === "sum" && sumOfAngles(angles).d > 12n)) return null;
    return { error, value: value(angles) };
  };
  const a = valueOf(equation);
  const first = base.bases.length === 2 ? { bases: base.bases.slice(0, 1), period: base.period } : null;
  const otherPeriod: Families | null = f === "tan" ? { bases: base.bases, period: R(2) } : base.bases.length === 2 ? { bases: base.bases, period: R(1) } : null;
  const inX = (families: Families | null): Families | null => families && toX(families, b, c);
  const solutions = tolSolutions(model);
  if (ask === "sum" && sumOfAngles(solutions).d > 12n) return [];
  const undivided = b === 1 ? null : slip("TRIG.PERIODICITA", toX(base, b, c, "period"));
  const wholeTurn = range === HALF ? slip("LOG.ALTRA_DOMANDA", correctFamilies(equation), TURN) : null;
  // Il periodo diviso per b e l'intervallo moltiplicato per b: si contano b volte le stesse soluzioni.
  const tooWide = slip("TRIG.PERIODICITA", correctFamilies(equation), { ...range, from: range.from.mul(b), to: range.to.mul(b) });
  const other: TrigFunction = f === "sin" ? "cos" : "sin";
  const swapped = f === "tan" ? undefined : RESULTS[other].find((r) => (exactTrig(other, r) as Surd).eq(a));
  const positive = a.sign() < 0 ? RESULTS[f].find((r) => (exactTrig(f, r) as Surd).eq(a.neg())) : undefined;
  const candidates =
    ask === "count"
      ? [undivided, slip("TRIG.SOLUZIONI_PERSE", inX(first)), wholeTurn, slip("TRIG.PERIODICITA", inX(otherPeriod)), slip("FUNZ.DILATAZIONE_ORIZZONTALE", toX(base, b, c, "stretch")), tooWide]
      : [
          slip("TRIG.SOLUZIONI_PERSE", inX(first)),
          undivided,
          c.isZero() ? null : slip("CALC.SEGNO_TRASPORTO", toX(base, b, c, "shift")),
          swapped === undefined ? null : slip("TRIG.SENO_COSENO", toX(familiesOf(other, swapped), b, c)),
          positive === undefined ? null : slip("TRIG.SEGNO_QUADRANTE", toX(familiesOf(f, positive), b, c)),
          wholeTurn,
          slip("TRIG.PERIODICITA", inX(otherPeriod)),
          { error: "LOG.ALTRA_DOMANDA" as const, value: countValue(solutions) },
        ];
  return distinctWrong(value(solutions), candidates, (p, q) => p.key === q.key)
    .map((wrong) => ({ error: wrong.error, value: wrong.value.expr }));
}

function tolSteps(model: TolModel): SolutionStep[] {
  const { equation, range, ask } = model;
  const steps = stepsOf(equation);
  const solutions = tolSolutions(model);
  const families = correctFamilies(equation);
  if (ask === "count" && range === TURN) {
    const perFamily = R(2).div(families.period).toInteger();
    const n = families.bases.length;
    steps.push(step(`**Quante in un giro.** Le soluzioni di una famiglia distano $${toLatex(radians(families.period))}$ l'una dall'altra: in $${range.latex}$, che è lungo $2\\pi$ e ha un estremo solo, ce ne stanno $${perFamily}$.${n === 2 ? " Le famiglie sono due, senza soluzioni in comune." : ""}`, n === 2 ? `2 \\cdot ${perFamily} = ${solutions.length}` : undefined));
    return steps;
  }
  steps.push(step(`**Nell'intervallo.** Dai valori di $k$ tieni solo le soluzioni in $${range.latex}$: ${solutions.map((angle) => `$${toLatex(radians(angle))}$`).join(", ")}.${ask === "count" ? ` Sono $${solutions.length}$.` : ""}`));
  if (ask === "sum") {
    const terms = solutions.map((angle, i) => (i === 0 ? toLatex(radians(angle)) : `${angle.sign() < 0 ? "-" : "+"} ${toLatex(radians(angle.abs()))}`)).join(" ");
    steps.push(step("**La somma.**", `${terms} = ${toLatex(sumValue(solutions).expr)}`));
  }
  return steps;
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { equation, range, ask } = model;
  const solutions = tolSolutions(model);
  return {
    prompt: ask === "sum" ? `La somma delle soluzioni di $${equationLatex(equation)}$ in $${range.latex}$ è:` : `Quante soluzioni ha l'equazione $${equationLatex(equation)}$ nell'intervallo $${range.latex}$?`,
    answer: { kind: "number", correct: (ask === "sum" ? sumValue(solutions) : countValue(solutions)).expr, wrong: ask === "sum" ? markRare(tolWrongAnswers(model), withoutPi) : tolWrongAnswers(model), mode: exact },
    steps: tolSteps(model),
    hints:
      ask === "sum"
        ? ["Isola la funzione: quanti punti della circonferenza hanno quel valore?", "Prima tutte le soluzioni con il loro periodo, poi solo quelle che cadono nell'intervallo del testo. Alla fine sommale."]
        : ["Quanto distano tra loro due soluzioni della stessa famiglia, dopo aver ricavato $x$?", `Se $x$ percorre l'intervallo, quanti giri fa l'argomento $${argumentLatex(equation.b, equation.c)}$? In ogni giro conta le soluzioni.`],
  };
}

/** Il ricalcolo: le radici dell'equazione del testo cercate su una griglia fitta, estremi compresi se lo sono. */
function tolVerify(model: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const { equation, range } = model;
  const a = valueOf(equation).toNumber();
  const from = range.from.toNumber() * Math.PI;
  const length = (range.to.toNumber() - range.from.toNumber()) * Math.PI;
  const steps = 24_000;
  const h = length / steps;
  const g = (i: number): number => Math.abs(lhs(equation, from + (i - 0.3) * h) - a);
  const roots: number[] = [];
  for (let i = 0; i < steps + (range.toIncluded ? 1 : 0); i++) if (g(i) < 1e-2 && g(i) <= g(i - 1) && g(i) < g(i + 1)) roots.push(from + i * h);
  const answer = evaluate(exercise.answer.correct);
  return model.ask === "count" ? roots.length === answer : Math.abs(roots.reduce((sum, x) => sum + x, 0) - answer) < 1e-2;
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  if (exercise.answer.kind !== "set") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const set = exercise.answer.correct;
  const a = valueOf(model).toNumber();
  const realBase = set.kind === "periodic" ? set.base : set;
  const values = realBase.pieces.map((piece) => (typeof piece.lower === "string" ? NaN : evaluate(piece.lower)));
  if (values.some((x) => !(Math.abs(lhs(model, x) - a) < 1e-9))) return false;
  if (set.kind === "periodic") {
    const period = evaluate(set.period);
    // Le basi spostate di un periodo sono ancora soluzioni, e in un periodo non ce ne sono altre:
    // tante radici in [0,123; 0,123 + T) quante sono le basi.
    const shifted = values.every((x) => [1, -1, 3].every((k) => Math.abs(lhs(model, x + k * period) - a) < 1e-9));
    return shifted && countRoots(model, 0.123, period) === values.length;
  }
  return values.every((x) => x >= 0 && x < 2 * Math.PI) && countRoots(model, 0, 2 * Math.PI) === values.length;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A09",
  lesson: "V1.M10.L09",
  title: "Equazioni goniometriche elementari",
  levels: [1, 2, 3, 4],
  errors: ["TRIG.SOLUZIONI_PERSE", "TRIG.PERIODICITA", "TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "CALC.SEGNO_TRASPORTO", "FUNZ.DILATAZIONE_ORIZZONTALE", "LOG.ALTRA_DOMANDA"],
  // Un angolo tra 0 e 2π con denominatore 48 ha il numeratore fino a 95.
  limits: { maxInteger: 95, maxDenominator: 48 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});

