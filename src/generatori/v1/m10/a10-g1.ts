// V1.M10.A10.g1 — Equazioni goniometriche riconducibili a elementari (risposta: l'insieme periodico delle
// soluzioni).
//
// Costruzione all'indietro: si scelgono prima le equazioni elementari a cui l'equazione si riduce (i valori
// t₁, t₂ della funzione, oppure i fattori, oppure l'angolo aggiunto); l'equazione del testo si ottiene
// moltiplicando i fattori e sviluppando (lezione V1.M10.L10). Le soluzioni sono l'unione delle famiglie
// delle elementari, scritte con il periodo più piccolo comune (π oppure 2π).
//
// Livello 1: secondo grado in una funzione, 2sin²x − sin x − 1 = 0 (anche con una radice impossibile),
//            oppure un quadrato puro, sin²x = 1/4, tan²x = 3.
// Livello 2: un fattore comune (2 sin x cos x − sin x = 0, cos²x − cos x = 0); lineari con c = 0
//            (√3 sin x − cos x = 0); omogenee con le radici opposte (sin²x − 3cos²x = 0) o una nulla.
//            Dal livello 1 l'argomento può essere anche 2x o 3x (si divide alla fine).
// Livello 3: lineari con c ≠ 0 e l'angolo aggiunto (sin x + √3 cos x = 1); omogenee qualsiasi
//            (sin²x − sin x cos x = 0); secondo grado in coseno scritto con sin²x (2sin²x + 3cos x = 0).
// Livello 4 «TOL», in [0; 2π), risposta: un numero.
//   «somma»   la somma delle soluzioni di un'equazione di secondo grado in seno o coseno, già scritta con una
//             funzione sola (esempio T2 di docs/COMPOSTI.md), con l'altra al quadrato (2cos²x + 3sin x = 3) o
//             con cos 2x (cos 2x + 3sin x = 2); oppure di sin 2x = √3 cos x, che invita a dividere;
//   «quante»  quante soluzioni ha un'equazione di secondo grado in sin 3x o cos 2x.
//
// Errori tipici, rifatti sugli insiemi:
//   ALG.INCOGNITA_AUSILIARIA     i valori di t presi come soluzioni: x = 1 ∨ x = −1/2;
//   ALG.RADICE_DEL_QUADRATO      da sin²x = a² solo sin x = a (o solo tan x = t);
//   ALG.DIVISIONE_PER_INCOGNITA  il fattore comune semplificato: si perdono le sue soluzioni;
//   TRIG.SOLUZIONI_PERSE         di un seno (o coseno) solo la famiglia dell'arcoseno (arcocoseno);
//   TRIG.SENO_COSENO             le elementari risolte con l'altra funzione; per la tangente, il reciproco;
//   TRIG.PERIODICITA             la tangente con 2kπ;
//   CALC.SEGNO_TRASPORTO         con l'angolo aggiunto, x = u + φ invece di x = u − φ.
// Solo al livello 4:
//   COND.AUSILIARIA_IMPOSSIBILE  sin x = −2 non scartata: due soluzioni in più, con la somma che avrebbero per
//                                simmetria (π o 3π per il seno, 2π per il coseno);
//   ALG.FORMULA_RISOLUTIVA       i due valori di t con il segno opposto (b al posto di −b);
//   TRIG.SOMMA_ARGOMENTI         sin 2x = 2sin x, cos 2x = 2cos x;
//   FUNZ.DILATAZIONE_ORIZZONTALE da 3x = u, x = 3u;
//   LOG.ALTRA_DOMANDA            quante sono le soluzioni, invece della loro somma.
//
// Verifica: in virgola mobile, sull'equazione del testo: ogni soluzione della base la soddisfa (anche
// spostata di un periodo) e le radici contate su una griglia fitta in un periodo sono tante quante le basi.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { periodic, points, setToLatex, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { anglesBetween, doubleAngleWriting, exactTrig, radians, sumOfAngles, surdLatex, trigSum, type Angle, type TrigFunction, elementaryWork, withoutPeriod, withoutPi } from "../../comuni/trig";
import { distinctWrong, markRare } from "../../comuni/wrong";

const CODE = "V1.M10.A10.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);
const S = (n: number, d = 1): Surd => Surd.from(R(n, d));

type SinCos = "sin" | "cos";

/** Un'equazione elementare f(x + shift·π) = value. */
interface Elementary {
  readonly f: TrigFunction;
  readonly value: Surd;
  readonly shift: Angle;
}

/** Il fattore davanti alla x nell'argomento (sin 2x…): si risolve per 2x e alla fine si divide. */
type Model = ModelKind & { readonly b: number };

type ModelKind =
  /** p·(f − t₁)(f − t₂) = 0 sviluppata; `viaSine`: coseno scritto con sin²x = 1 − cos²x. */
  | { readonly kind: "quadratic"; readonly f: SinCos; readonly t1: Rational; readonly t2: Rational; readonly viaSine: boolean }
  /** f² = a² (con f anche tangente). */
  | { readonly kind: "square"; readonly f: TrigFunction; readonly a: Surd }
  /** g · (p·h − q) = 0 sviluppata: g = 0 oppure h = q/p. */
  | { readonly kind: "factor"; readonly g: SinCos; readonly h: SinCos; readonly value: Surd }
  /** a sin x + b cos x = 0, cioè tan x = −b/a. */
  | { readonly kind: "linear0"; readonly t: Surd; readonly scale: number }
  /** a sin x + b cos x = c = R·v, cioè sin(x + φ) = v. */
  | { readonly kind: "added"; readonly phi: Angle; readonly radius: "2" | "sqrt2"; readonly v: Surd }
  /** (tan − t₁)(tan − t₂) = 0 moltiplicata per cos²x. */
  | { readonly kind: "homogeneous"; readonly t1: Surd; readonly t2: Surd };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const POSSIBLE: readonly Rational[] = [R(-1), R(-1, 2), R(0), R(1, 2), R(1)];
const IMPOSSIBLE: readonly Rational[] = [R(2), R(-2), R(3, 2), R(-3, 2), R(3)];
const SQRT3 = Surd.sqrt(3);
const TANGENTS: readonly Surd[] = [S(0), S(1), S(-1), SQRT3, SQRT3.neg(), SQRT3.div(3), SQRT3.div(3).neg()];

function pickPair<T>(rng: Rng_, list: readonly T[], same: (a: T, b: T) => boolean): [T, T] {
  for (;;) {
    const a = rng.pick(list);
    const b = rng.pick(list);
    if (!same(a, b)) return [a, b];
  }
}

function buildLevel1(rng: Rng_): ModelKind {
  if (rng.bool(0.65)) {
    const f = rng.pick(["sin", "cos"] as const);
    if (rng.bool(0.3)) return { kind: "quadratic", f, t1: rng.pick(POSSIBLE.filter((t) => !t.isZero())), t2: rng.pick(IMPOSSIBLE), viaSine: false };
    const [t1, t2] = pickPair(rng, POSSIBLE, (a, b) => a.eq(b));
    return { kind: "quadratic", f, t1, t2, viaSine: false };
  }
  const f = rng.pick(["sin", "cos", "tan"] as const);
  const a = f === "tan" ? rng.pick([S(1), SQRT3, SQRT3.div(3)]) : rng.pick([S(1, 2), Surd.sqrt(2).div(2), SQRT3.div(2)]);
  return { kind: "square", f, a };
}

const HALF_VALUES: readonly Surd[] = [S(1, 2), S(-1, 2), Surd.sqrt(2).div(2), Surd.sqrt(2).div(2).neg(), SQRT3.div(2), SQRT3.div(2).neg(), S(1), S(-1)];

function buildLevel2(rng: Rng_): ModelKind {
  const form = rng.pick(["factor", "factor", "linear0", "homogeneous"] as const);
  switch (form) {
    case "factor":
      return { kind: "factor", g: rng.pick(["sin", "cos"] as const), h: rng.pick(["sin", "cos"] as const), value: rng.pick(HALF_VALUES) };
    case "linear0":
      return { kind: "linear0", t: rng.pick(TANGENTS.filter((t) => !t.isZero())), scale: rng.pick([1, 1, 2]) };
    case "homogeneous": {
      // Radici opposte (sin²x − 3cos²x = 0) oppure una radice nulla (sin²x − sin x cos x = 0).
      const t = rng.pick([S(1), SQRT3, SQRT3.div(3), S(-1), SQRT3.neg(), SQRT3.div(3).neg()]);
      return rng.bool() ? { kind: "homogeneous", t1: t.sign() > 0 ? t : t.neg(), t2: t.sign() > 0 ? t.neg() : t } : { kind: "homogeneous", t1: S(0), t2: t };
    }
  }
}

function buildLevel3(rng: Rng_): ModelKind {
  const form = rng.pick(["added", "added", "homogeneous", "viaSine"] as const);
  switch (form) {
    case "added": {
      const radius = rng.pick(["2", "2", "sqrt2"] as const);
      const phi = radius === "2" ? rng.pick([R(1, 6), R(1, 3), R(-1, 6), R(-1, 3), R(2, 3), R(5, 6)]) : rng.pick([R(1, 4), R(-1, 4), R(3, 4)]);
      const v = radius === "2" ? rng.pick([S(1, 2), S(-1, 2), Surd.sqrt(2).div(2), Surd.sqrt(2).div(2).neg(), SQRT3.div(2), SQRT3.div(2).neg(), S(1), S(-1)]) : rng.pick([S(1, 2), S(-1, 2), Surd.sqrt(2).div(2), Surd.sqrt(2).div(2).neg(), S(1), S(-1)]);
      return { kind: "added", phi, radius, v };
    }
    case "homogeneous": {
      const [t1, t2] = pickPair(rng, TANGENTS, (a, b) => a.eq(b) || a.add(b).isZero());
      return { kind: "homogeneous", t1, t2 };
    }
    case "viaSine": {
      const t1 = rng.pick(POSSIBLE.filter((t) => !t.isZero()));
      const t2 = rng.pick([...IMPOSSIBLE, ...POSSIBLE.filter((t) => !t.eq(t1))]);
      return { kind: "quadratic", f: "cos", t1, t2, viaSine: true };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const kind = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const model: Model = { ...kind, b: rng.pick(level === 1 ? [1, 1, 2] : [1, 1, 2, 3]) };
    if (!termsAreClean(model)) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── dalle elementari alle soluzioni ─────────────────────────────

/** Una famiglia: base + k·period, tutto in multipli di π. */
interface Family {
  readonly base: Angle;
  readonly period: Rational;
}

const NOTABLE: Readonly<Record<TrigFunction, readonly Angle[]>> = {
  sin: [R(-1, 2), R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2)],
  cos: [R(0), R(1, 6), R(1, 4), R(1, 3), R(1, 2), R(2, 3), R(3, 4), R(5, 6), R(1)],
  tan: [R(-1, 3), R(-1, 4), R(-1, 6), R(0), R(1, 6), R(1, 4), R(1, 3)],
};

/** L'angolo principale di f con valore v, oppure null se non c'è (valore impossibile o non notevole). */
function principal(f: TrigFunction, value: Surd): Angle | null {
  return NOTABLE[f].find((r) => (exactTrig(f, r) as Surd).eq(value)) ?? null;
}

/** Le famiglie di un'elementare in bx; `onlyFirst`: solo quella dell'arcoseno o dell'arcocoseno. */
function familiesOf(eq: Elementary, b: number, onlyFirst = false): Family[] {
  return familiesInArgument(eq, onlyFirst).map((family) => ({ base: family.base.div(b), period: family.period.div(b) }));
}

function familiesInArgument(eq: Elementary, onlyFirst: boolean): Family[] {
  const alpha = principal(eq.f, eq.value);
  if (alpha === null) return [];
  const shifted = (bases: Angle[], period: Rational): Family[] => bases.map((base) => ({ base: base.sub(eq.shift), period }));
  if (eq.f === "tan") return shifted([alpha], R(1));
  if (eq.value.isZero()) return shifted([eq.f === "sin" ? R(0) : R(1, 2)], R(1));
  if (eq.value.isRational() && eq.value.toRational().abs().eq(1)) return shifted([alpha], R(2));
  const second = eq.f === "sin" ? R(1).sub(alpha) : alpha.neg();
  return shifted(onlyFirst ? [alpha] : [alpha, second], R(2));
}

/** L'unione delle famiglie, con il periodo più piccolo possibile tra π e 2π; null se è vuota. */
function unionOf(families: readonly Family[], b: number): { readonly bases: Angle[]; readonly period: Rational } | null {
  if (families.length === 0) return null;
  const full = R(2, b);
  const half = R(1, b);
  const mod = (value: Rational, period: Rational): Rational => value.sub(period.mul(Math.floor(value.div(period).toNumber())));
  // Tutte le basi con periodo 2π, senza doppioni.
  const expanded: Angle[] = [];
  for (const family of families) {
    const copies = family.period.eq(half) ? [family.base, family.base.add(half)] : family.period.eq(full) ? [family.base] : [family.base, family.base.add(family.period)];
    for (const copy of copies) if (!expanded.some((other) => mod(other.sub(copy), full).isZero())) expanded.push(copy);
  }
  // Se l'insieme non cambia spostandolo di mezzo periodo, basta il periodo più piccolo.
  const halfInvariant = expanded.every((base) => expanded.some((other) => mod(other.sub(base.add(half)), full).isZero()));
  if (!halfInvariant) return { bases: expanded, period: full };
  const bases: Angle[] = [];
  for (const base of expanded) if (!bases.some((other) => mod(other.sub(base), half).isZero())) bases.push(base);
  return { bases, period: half };
}

function keyOf(union: { readonly bases: Angle[]; readonly period: Rational } | null): string {
  if (union === null) return "vuoto";
  const mod = (value: Rational): Rational => value.sub(union.period.mul(Math.floor(value.div(union.period).toNumber())));
  return `${union.period.toString()}|${union.bases.map((b) => mod(b).toString()).sort().join(",")}`;
}

/** Le basi scritte come sul quaderno: in [−P/4; 3P/4) (per 2kπ: tra −π/2 e 3π/2). */
function writtenBases(union: { readonly bases: Angle[]; readonly period: Rational }): Angle[] {
  const low = union.period.div(-4);
  return union.bases.map((base) => {
    let value = base;
    while (value.cmp(low) < 0) value = value.add(union.period);
    while (value.cmp(low.add(union.period)) >= 0) value = value.sub(union.period);
    return value;
  });
}

const setOf = (union: { readonly bases: Angle[]; readonly period: Rational } | null): SolutionSet =>
  union === null ? points() : periodic(points(...writtenBases(union).map(radians)), radians(union.period));

/** Le elementari a cui l'equazione si riduce. */
function elementaries(model: Model): Elementary[] {
  const none = R(0);
  switch (model.kind) {
    case "quadratic":
      return [model.t1, model.t2].map((t) => ({ f: model.f, value: Surd.from(t), shift: none }));
    case "square":
      return [model.a, model.a.neg()].map((value) => ({ f: model.f, value, shift: none }));
    case "factor":
      return [
        { f: model.g, value: S(0), shift: none },
        { f: model.h, value: model.value, shift: none },
      ];
    case "linear0":
      return [{ f: "tan", value: model.t, shift: none }];
    case "added":
      return [{ f: "sin", value: model.v, shift: model.phi }];
    case "homogeneous":
      return [model.t1, model.t2].map((value) => ({ f: "tan" as const, value, shift: none }));
  }
}

const solutionUnion = (model: Model) => unionOf(elementaries(model).flatMap((eq) => familiesOf(eq, model.b)), model.b);
const solutionOf = (model: Model): SolutionSet => setOf(solutionUnion(model));

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const eqs = elementaries(model);
  const union = (list: readonly Elementary[], onlyFirst = false) => unionOf(list.flatMap((eq) => familiesOf(eq, model.b, onlyFirst)), model.b);
  const doubledPeriod = () => unionOf(eqs.flatMap((eq) => familiesOf(eq, model.b).map((family) => ({ ...family, period: R(2, model.b) }))), model.b);
  const correct = union(eqs);
  const seen = new Set<string>([keyOf(correct)]);
  const wrong: ExpectedWrong<SolutionSet>[] = [];
  const push = (error: ErrorCode, families: ReturnType<typeof unionOf>): void => {
    const key = keyOf(families);
    if (families === null || seen.has(key)) return;
    seen.add(key);
    wrong.push({ error, value: setOf(families) });
  };
  const other = (f: TrigFunction): TrigFunction => (f === "sin" ? "cos" : f === "cos" ? "sin" : "tan");
  // Le elementari dell'altra funzione (per la tangente, il reciproco).
  const swapped = eqs.map((eq) => (eq.f === "tan" ? { ...eq, value: eq.value.isZero() ? eq.value : eq.value.inv() } : { ...eq, f: other(eq.f) }));
  const opposite = eqs.map((eq) => ({ ...eq, value: eq.value.neg() }));
  switch (model.kind) {
    case "quadratic": {
      const values = [model.t1, model.t2].filter((t) => t.abs().cmp(1) <= 0);
      if (values.length > 0 && !model.viaSine) {
        const pointsWrong = points(...[model.t1, model.t2].map((t) => num(t)));
        const key = `punti|${[model.t1, model.t2].map(String).sort().join(",")}`;
        if (!seen.has(key)) {
          seen.add(key);
          wrong.push({ error: "ALG.INCOGNITA_AUSILIARIA", value: pointsWrong });
        }
      }
      push("TRIG.SOLUZIONI_PERSE", union(eqs, true));
      push("TRIG.SENO_COSENO", union(swapped));
      // Le soluzioni in t con i segni scambiati. Senza, le equazioni riportate al coseno non uscivano mai (D01-10).
      if (model.viaSine) push("ALG.FORMULA_RISOLUTIVA", union(opposite));
      break;
    }
    case "square":
      push("ALG.RADICE_DEL_QUADRATO", union([eqs[0] as Elementary]));
      push("TRIG.SENO_COSENO", union(swapped));
      if (model.f === "tan") push("TRIG.PERIODICITA", doubledPeriod());
      else push("TRIG.SOLUZIONI_PERSE", union(eqs, true));
      break;
    case "factor":
      push("ALG.DIVISIONE_PER_INCOGNITA", union([eqs[1] as Elementary]));
      push("TRIG.SOLUZIONI_PERSE", union(eqs, true));
      push("TRIG.SENO_COSENO", union([eqs[0] as Elementary, swapped[1] as Elementary]));
      break;
    case "linear0":
    case "homogeneous":
      push("TRIG.PERIODICITA", doubledPeriod());
      push("TRIG.SENO_COSENO", union(swapped));
      if (model.kind === "homogeneous" && model.t1.add(model.t2).isZero()) push("ALG.RADICE_DEL_QUADRATO", union([eqs[0] as Elementary]));
      // Diviso per il seno, che può essere zero; oppure le soluzioni in t con i segni scambiati (anche queste non uscivano mai).
      if (model.kind === "homogeneous" && model.t1.isZero()) push("ALG.DIVISIONE_PER_INCOGNITA", union([eqs[1] as Elementary]));
      if (model.kind === "homogeneous") push("ALG.FORMULA_RISOLUTIVA", union(opposite));
      if (model.kind === "linear0") push("TRIG.SEGNO_QUADRANTE", union([{ f: "tan", value: model.t.neg(), shift: R(0) }]));
      break;
    case "added":
      push("CALC.SEGNO_TRASPORTO", union([{ f: "sin", value: model.v, shift: model.phi.neg() }]));
      push("TRIG.SOLUZIONI_PERSE", union(eqs, true));
      push("TRIG.SENO_COSENO", union([{ f: "cos", value: model.v, shift: model.phi }]));
      break;
  }
  return wrong.slice(0, 4);
}

// ───────────────────────────── il testo: l'equazione sviluppata ─────────────────────────────

/** Somma di termini (coefficiente, monomio) = destra. */
const polynomial = (terms: readonly (readonly [Surd, string])[], right = "0"): string => `${trigSum(terms)} = ${right}`;

/** Il minimo moltiplicatore intero che toglie i denominatori dai coefficienti (al più 12). */
function clearing(coefficients: readonly Surd[]): number {
  for (let p = 1; p <= 12; p++) if (coefficients.every((c) => !surdLatex(c.mul(p)).includes("frac"))) return p;
  return 1;
}

/** Vero se i coefficienti dell'equazione sono leggibili. */
function termsAreClean(model: Model): boolean {
  return !equationLatex(model).includes("frac") || model.kind === "square" || model.kind === "added";
}

function equationLatex(model: Model): string {
  const X = model.b === 1 ? "x" : `${model.b}x`;
  switch (model.kind) {
    case "quadratic": {
      const s = model.t1.add(model.t2);
      const q = model.t1.mul(model.t2);
      const p = clearing([Surd.from(s), Surd.from(q)].map((c) => c));
      const [A, B, C] = [S(p), Surd.from(s.mul(-p)), Surd.from(q.mul(p))];
      const f = `\\${model.f}`;
      if (!model.viaSine) return polynomial([[A, `${f}^{2} ${X}`], [B, `${f} ${X}`], [C, ""]]);
      // A cos² = A − A sin²
      return polynomial([[A.neg(), `\\sin^{2} ${X}`], [B, `\\cos ${X}`], [C.add(A), ""]]);
    }
    case "square":
      return `\\${model.f}^{2} ${X} = ${surdLatex(model.a.mul(model.a))}`;
    case "factor": {
      // g·(p·h − p·value) con p che toglie i denominatori.
      const p = clearing([model.value]);
      const product = model.g === model.h ? `\\${model.g}^{2} ${X}` : `\\sin ${X}\\cos ${X}`;
      return polynomial([[S(p), product], [model.value.mul(-p), `\\${model.g} ${X}`]]);
    }
    case "linear0": {
      // sin x − t cos x = 0, moltiplicata per il denominatore di t (e per scale).
      const p = clearing([model.t]) * model.scale;
      return polynomial([[S(p), `\\sin ${X}`], [model.t.mul(-p), `\\cos ${X}`]]);
    }
    case "added": {
      // R sin(x + φ) = R cos φ sin x + R sin φ cos x.
      const radius = model.radius === "2" ? S(2) : Surd.sqrt(2);
      const a = radius.mul(exactTrig("cos", model.phi) as Surd);
      const b = radius.mul(exactTrig("sin", model.phi) as Surd);
      return polynomial([[a, `\\sin ${X}`], [b, `\\cos ${X}`]], surdLatex(radius.mul(model.v)));
    }
    case "homogeneous": {
      const s = model.t1.add(model.t2);
      const q = model.t1.mul(model.t2);
      const p = clearing([s, q]);
      return polynomial([[S(p), `\\sin^{2} ${X}`], [s.mul(-p), `\\sin ${X}\\cos ${X}`], [q.mul(p), `\\cos^{2} ${X}`]]);
    }
  }
}

// ───────────────────────────── passaggi ─────────────────────────────

function elementaryLatex(eq: Elementary, b: number): string {
  const X = b === 1 ? "x" : `${b}x`;
  const arg = eq.shift.isZero() ? X : `\\left(${X} ${eq.shift.sign() > 0 ? "+" : "-"} ${toLatex(radians(eq.shift.abs()))}\\right)`;
  return `\\${eq.f} ${arg} = ${surdLatex(eq.value)}`;
}

const argument = (model: Model): string => (model.b === 1 ? "x" : `${model.b}x`);

/** Perché nel risultato qualche angolo è scritto in un altro modo: un periodo in più o in meno, o due famiglie in una. */
function gatherText(model: Model): string {
  const union = solutionUnion(model);
  if (union === null) return "";
  const found = elementaries(model).flatMap((eq) => familiesOf(eq, model.b));
  const written = writtenBases(union);
  const merged = found.some((family) => family.period.cmp(union.period) > 0);
  const split = found.find((family) => family.period.cmp(union.period) < 0);
  const moved = merged ? [] : found.flatMap(({ base, period }) => {
    if (written.some((other) => other.eq(base))) return [];
    const same = written.find((other) => other.sub(base).div(period).isInteger());
    return same ? [`$${toLatex(radians(base))}$ e $${toLatex(radians(same))}$`] : [];
  });
  return [
    merged ? ` Le famiglie i cui angoli distano $${toLatex(radians(union.period))}$ si scrivono insieme, con periodo $${toLatex(radians(union.period))}$.` : "",
    split ? ` La famiglia con periodo $${toLatex(radians(split.period))}$ si scrive come due, con periodo $${toLatex(radians(union.period))}$: così il periodo è lo stesso per tutte.` : "",
    moved.length > 0 ? ` Due angoli che differiscono di un periodo danno la stessa famiglia: ${moved.join("; ")}.` : "",
  ].join("");
}

function stepsOf(model: Model): SolutionStep[] {
  const eqs = elementaries(model);
  const possible = eqs.filter((eq) => principal(eq.f, eq.value) !== null);
  const impossible = eqs.filter((eq) => principal(eq.f, eq.value) === null);
  // L'argomento com'è nell'equazione: x, 2x, 3x.
  const u = argument(model);
  const first = ((): string => {
    switch (model.kind) {
      case "quadratic":
        return `${model.viaSine ? `Sostituisci $\\sin^2 ${u} = 1 - \\cos^2 ${u}$: l'equazione ha solo il coseno. ` : ""}Poni $t = \\${model.f} ${u}$: un'equazione di secondo grado in $t$, con soluzioni $t = ${toLatex(num(model.t1))}$ e $t = ${toLatex(num(model.t2))}$.`;
      case "square":
        return `Da $\\${model.f}^{2} ${u} = ${surdLatex(model.a.mul(model.a))}$: $\\${model.f} ${u} = ${surdLatex(model.a)}$ oppure $\\${model.f} ${u} = ${surdLatex(model.a.neg())}$ (tutte e due le radici).`;
      case "factor":
        return `Raccogli $\\${model.g} ${u}$ e usa la legge di annullamento del prodotto (non dividere per $\\${model.g} ${u}$, che può essere zero).`;
      case "linear0":
        return `Dividi per $\\cos ${u}$: si può, perché dove $\\cos ${u} = 0$ il seno vale $\\pm 1$ e l'equazione sarebbe falsa. Resta un'equazione nella tangente.`;
      case "added": {
        const radius = model.radius === "2" ? "2" : "\\sqrt{2}";
        const [cos, sin] = [exactTrig("cos", model.phi) as Surd, exactTrig("sin", model.phi) as Surd];
        const R = model.radius === "2" ? S(2) : Surd.sqrt(2);
        const [a, b] = [cos.mul(R), sin.mul(R)];
        const squares = `${surdLatex(a.mul(a))} + ${surdLatex(b.mul(b))}`;
        return `**Angolo aggiunto.** Il seno ha davanti $a = ${surdLatex(a)}$, il coseno $b = ${surdLatex(b)}$: $R = \\sqrt{a^2 + b^2} = \\sqrt{${squares}} = ${radius}$. Serve l'angolo $\\varphi$ con $\\cos\\varphi = \\frac{a}{R} = ${surdLatex(cos)}$ e $\\sin\\varphi = \\frac{b}{R} = ${surdLatex(sin)}$: è $\\varphi = ${toLatex(radians(model.phi))}$. Per la formula di addizione il primo membro è $${radius}\\sin\\left(${u} ${model.phi.sign() > 0 ? "+" : "-"} ${toLatex(radians(model.phi.abs()))}\\right)$; poi si divide per $${radius}$.`;
      }
      case "homogeneous":
        return `Omogenea di secondo grado con $\\sin^2 ${u}$: dividi per $\\cos^2 ${u}$ (dove $\\cos ${u} = 0$ il primo membro non si annulla) e scomponi in $\\tan ${u}$.`;
    }
  })();
  const steps: SolutionStep[] = [step(`**Passo 1.** ${first}`)];
  steps.push(step(`**Passo 2.** Le equazioni elementari: ${possible.map((eq) => `$${elementaryLatex(eq, model.b)}$`).join(", ")}.${impossible.length > 0 ? ` Invece ${impossible.map((eq) => `$${elementaryLatex(eq, model.b)}$`).join(" e ")} è impossibile: il valore è fuori da $[-1; 1]$.` : ""}`));
  // Ogni equazione con i suoi due conti: gli angoli dell'argomento, poi la x (docs/controllo, D03-24).
  possible.forEach((eq, i) => steps.push(step(`**Passo ${3 + i}.** Per ${elementaryWork(eq.f, eq.value, model.b, eq.shift)}`)));
  steps.push(step(`**Passo ${3 + possible.length}.** ${possible.length > 1 ? "Metti insieme le famiglie" : "Le soluzioni"}.${gatherText(model)}`, setToLatex(solutionOf(model))));
  return steps;
}

function hintsOf(model: Model): [string, string] {
  const u = argument(model);
  const last = model.b === 1 ? "" : ` Alla fine dividi tutto per $${model.b}$, periodo compreso.`;
  switch (model.kind) {
    case "quadratic":
    case "square":
      return [
        "C'è una sola funzione goniometrica: che sostituzione la rende un'equazione algebrica?",
        // Seno e coseno stanno tra −1 e 1; la tangente prende tutti i valori, e lì non si scarta niente.
        `Risolvi in $t$${model.f === "tan" ? " (la tangente può valere qualunque numero: vanno bene tutti)" : ", scarta i valori fuori da $[-1; 1]$"}, poi torna a $${u}$ con un'equazione elementare per ogni valore.${last}`,
      ];
    case "factor":
      return ["C'è un fattore comune ai due termini?", `Raccogli e usa la legge di annullamento del prodotto: ogni fattore uguale a zero è un'equazione elementare.${last}`];
    case "linear0":
      return ["Il secondo membro è zero: per che cosa puoi dividere?", `Dividendo per $\\cos ${u}$ resta un'equazione in $\\tan ${u}$, con periodo $\\pi$.${last}`];
    case "added":
      return ["Il primo membro si può scrivere come un solo seno?", `Con $R = \\sqrt{a^2 + b^2}$ raccogli $R$ e riconosci $\\sin(${u} + \\varphi)$; poi risolvi l'elementare e sottrai $\\varphi$.${last}`];
    case "homogeneous":
      return ["Ogni termine ha grado due in seno e coseno: per che cosa puoi dividere?", `Dividi per $\\cos^2 ${u}$: ottieni un'equazione di secondo grado in $\\tan ${u}$.${last}`];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const union = solutionUnion(model);
  return {
    prompt: `Risolvi l'equazione $${equationLatex(model)}$. Scrivi tutte le soluzioni, con $k \\in \\mathbb{Z}$.`,
    // Il periodo dimenticato sta qui e non in wrongAnswers, che decide quali numeri vanno bene: gli esercizi già usciti restano quelli.
    answer: { kind: "set", variable: "x", correct: setOf(union), wrong: [...wrongAnswers(model), ...(union === null ? [] : withoutPeriod(writtenBases(union), union.period))] },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolEquation =
  /** p(f − t₁)(f − t₂) = 0; `writing`: sviluppata, con l'altra funzione al quadrato, con cos 2x. */
  | { readonly kind: "quadratic"; readonly f: SinCos; readonly t1: Rational; readonly t2: Rational; readonly writing: "plain" | "square" | "double" }
  /** sin 2x = 2·value·g(x), cioè g(x)·(h(x) − value) = 0 con h l'altra funzione. */
  | { readonly kind: "doubleSine"; readonly g: SinCos; readonly value: Surd };

interface TolModel {
  readonly ask: "sum" | "count";
  /** L'argomento bx (sempre x quando si chiede la somma). */
  readonly b: number;
  readonly equation: TolEquation;
}

const otherOf = (f: SinCos): SinCos => (f === "sin" ? "cos" : "sin");
const DOUBLE_VALUES: readonly Surd[] = HALF_VALUES.filter((value) => !(value.isRational() && value.toRational().abs().eq(1)));

function drawTolEquation(rng: Rng_, form: "plain" | "square" | "double" | "doubleSine"): TolEquation {
  if (form === "doubleSine") return { kind: "doubleSine", g: rng.pick(["sin", "cos"] as const), value: rng.pick(DOUBLE_VALUES) };
  const f = rng.pick(["sin", "cos"] as const);
  const t1 = rng.pick(POSSIBLE);
  const t2 = rng.pick(rng.bool(0.45) ? IMPOSSIBLE : POSSIBLE.filter((t) => !t.eq(t1)));
  return { kind: "quadratic", f, t1, t2, writing: form };
}

function buildLevel4(rng: Rng_): TolModel {
  const ask = rng.bool(0.72) ? "sum" : "count";
  const form = ask === "count" ? "plain" : rng.pick(["plain", "plain", "square", "square", "double", "double", "doubleSine"] as const);
  for (;;) {
    const model: TolModel = { ask, b: ask === "sum" ? 1 : rng.pick([2, 3, 4]), equation: drawTolEquation(rng, form) };
    if (tolEquationLatex(model) !== null && tolWrongAnswers(model).length >= TOL_WRONG) return model;
  }
}

function tolElementaries(equation: TolEquation): [Elementary, Elementary] {
  const at = (f: SinCos, value: Surd): Elementary => ({ f, value, shift: R(0) });
  return equation.kind === "quadratic"
    ? [at(equation.f, Surd.from(equation.t1)), at(equation.f, Surd.from(equation.t2))]
    : [at(equation.g, S(0)), at(otherOf(equation.g), equation.value)];
}

const isImpossible = (eq: Elementary): boolean => principal(eq.f, eq.value) === null;

/** Le soluzioni in [0; 2π), in multipli di π. */
const turnSolutions = (eqs: readonly Elementary[], b: number, onlyFirst = false): Angle[] =>
  anglesBetween(eqs.flatMap((eq) => familiesOf(eq, b, onlyFirst)), R(0), R(2));

const tolSolutions = (model: TolModel): Angle[] => turnSolutions(tolElementaries(model.equation), model.b);
const tolCorrect = (model: TolModel): Expr => (model.ask === "sum" ? radians(sumOfAngles(tolSolutions(model))) : num(tolSolutions(model).length));

/** Un candidato per la somma: una lista di angoli (null se è vuota) o un numero senza π. */
type TolValue = { readonly expr: Expr; readonly key: string };
const piValue = (r: Rational): TolValue => ({ expr: radians(r), key: r.isZero() ? "0" : `${r.toString()}π` });
const plainValue = (r: Rational): TolValue => ({ expr: num(r), key: r.toString() });

function tolWrongAnswers(model: TolModel): ExpectedWrong<Expr>[] {
  const eqs = tolElementaries(model.equation);
  const solutions = tolSolutions(model);
  if (solutions.length === 0) return [];
  const slip = (error: ErrorCode, value: TolValue | null) => value && { error, value };
  const candidates = model.ask === "sum" ? sumSlips(model.equation, eqs, solutions, slip) : countSlips(model.b, eqs, solutions, slip);
  const correct = model.ask === "sum" ? piValue(sumOfAngles(solutions)) : plainValue(R(solutions.length));
  return distinctWrong(correct, candidates, (a, b) => a.key === b.key)
    .map(({ error, value }) => ({ error, value: value.expr }));
}

type Slip = (error: ErrorCode, value: TolValue | null) => ExpectedWrong<TolValue> | null;

function sumSlips(equation: TolEquation, eqs: readonly [Elementary, Elementary], solutions: readonly Angle[], slip: Slip): (ExpectedWrong<TolValue> | null)[] {
  const sum = (list: readonly Elementary[], onlyFirst = false): TolValue | null => {
    const angles = turnSolutions(list, 1, onlyFirst);
    return angles.length === 0 ? null : piValue(sumOfAngles(angles));
  };
  const swap = (eq: Elementary): Elementary => ({ ...eq, f: otherOf(eq.f as SinCos) });
  // La seconda soluzione persa in una sola delle due equazioni elementari.
  const lostIn = (which: 0 | 1): TolValue | null => {
    const angles = [...turnSolutions([eqs[which]], 1, true), ...turnSolutions([eqs[1 - which] as Elementary], 1, false)];
    const kept = angles.filter((angle, i) => angles.findIndex((other) => other.eq(angle)) === i);
    return kept.length === 0 || kept.length === solutions.length ? null : piValue(sumOfAngles(kept));
  };
  const howMany = slip("LOG.ALTRA_DOMANDA", plainValue(R(solutions.length)));
  if (equation.kind === "doubleSine") {
    const [common, rest] = eqs;
    return [
      slip("ALG.DIVISIONE_PER_INCOGNITA", sum([rest])),
      slip("TRIG.SOLUZIONI_PERSE", sum(eqs, true)),
      slip("TRIG.SENO_COSENO", sum([common, swap(rest)])),
      // 2 sin x = c·sin x: resta solo sin x = 0. (Con il coseno a destra resta una tangente non notevole.)
      equation.g === "sin" ? slip("TRIG.SOMMA_ARGOMENTI", sum([common])) : null,
      slip("CALC.SEGNO_TRASPORTO", sum([common, { ...rest, value: rest.value.neg() }])),
      slip("TRIG.SOLUZIONI_PERSE", lostIn(0)),
      slip("TRIG.SOLUZIONI_PERSE", lostIn(1)),
      howMany,
    ];
  }
  const { f, t1, t2, writing } = equation;
  const impossible = eqs.find(isImpossible);
  // Le due soluzioni che sin x = −2 avrebbe per simmetria: x e π − x (somma π, o 3π se il seno è negativo).
  const phantom = impossible === undefined ? null : f === "cos" ? R(2) : impossible.value.sign() > 0 ? R(1) : R(3);
  // cos 2x + B cos x = C con cos 2x = 2cos x: cos x = C/(2 + B).
  const written = writing === "double" && f === "cos" ? doubleAngleWriting(f, t1, t2) : null;
  const slope = written?.linear.add(2);
  const linear = written && slope && !slope.isZero() ? written.right.div(slope) : null;
  return [
    phantom && slip("COND.AUSILIARIA_IMPOSSIBILE", piValue(sumOfAngles(solutions).add(phantom))),
    // cos x = c con |c| < 1 ha due soluzioni di somma 2π, anche se c non è un valore notevole.
    linear && linear.abs().cmp(1) < 0 ? slip("TRIG.SOMMA_ARGOMENTI", piValue(R(2))) : null,
    slip("TRIG.SOLUZIONI_PERSE", sum(eqs, true)),
    slip("ALG.FORMULA_RISOLUTIVA", sum(eqs.map((eq) => ({ ...eq, value: eq.value.neg() })))),
    slip("TRIG.SENO_COSENO", sum(eqs.map(swap))),
    // Il segno perso: sin x = −1/2 risolta come sin x = 1/2.
    slip("TRIG.SEGNO_QUADRANTE", sum(eqs.map((eq) => (eq.value.sign() < 0 ? { ...eq, value: eq.value.neg() } : eq)))),
    slip("TRIG.SOLUZIONI_PERSE", lostIn(0)),
    slip("TRIG.SOLUZIONI_PERSE", lostIn(1)),
    slip("ALG.INCOGNITA_AUSILIARIA", plainValue(t1.add(t2))),
    howMany,
  ];
}

function countSlips(b: number, eqs: readonly [Elementary, Elementary], solutions: readonly Angle[], slip: Slip): (ExpectedWrong<TolValue> | null)[] {
  const families = eqs.flatMap((eq) => familiesOf(eq, 1));
  const count = (list: readonly Family[]): TolValue | null => {
    const n = anglesBetween(list, R(0), R(2)).length;
    return n === 0 ? null : plainValue(R(n));
  };
  return [
    eqs.some(isImpossible) ? slip("COND.AUSILIARIA_IMPOSSIBILE", plainValue(R(solutions.length + 2 * b))) : null,
    // Il periodo non diviso per b.
    slip("TRIG.PERIODICITA", count(families.map(({ base, period }) => ({ base: base.div(b), period })))),
    slip("TRIG.SOLUZIONI_PERSE", plainValue(R(turnSolutions(eqs, b, true).length))),
    slip("FUNZ.DILATAZIONE_ORIZZONTALE", count(families.map(({ base, period }) => ({ base: base.mul(b), period: period.mul(b) })))),
    // kπ al posto di 2kπ in tutte le famiglie.
    slip("TRIG.PERIODICITA", count(families.map(({ base }) => ({ base: base.div(b), period: R(1, b) })))),
    // Una soluzione per ogni valore di t.
    slip("ALG.INCOGNITA_AUSILIARIA", plainValue(R(2))),
  ];
}

/** L'equazione del testo; null se in quella scrittura i coefficienti non sono puliti. */
function tolEquationLatex(model: TolModel): string | null {
  const { equation } = model;
  if (equation.kind === "doubleSine") return `\\sin 2x = ${trigSum([[equation.value.mul(2), `\\${equation.g} x`]])}`;
  const { f, t1, t2, writing } = equation;
  if (writing === "double") {
    const written = doubleAngleWriting(f, t1, t2);
    return written && `${written.left} = ${toLatex(num(written.right))}`;
  }
  const [A, B, C] = quadraticCoefficients(t1, t2);
  if (writing === "plain") return equationLatex({ kind: "quadratic", f, t1, t2, viaSine: false, b: model.b });
  // A(1 − g²) + B f + C = 0, con i segni cambiati perché cominci con un termine positivo.
  return polynomial([[S(A), `\\${otherOf(f)}^{2} x`], [Surd.from(B.neg()), `\\${f} x`]], toLatex(num(C.add(A))));
}

/** I coefficienti interi di A(t − t₁)(t − t₂). */
function quadraticCoefficients(t1: Rational, t2: Rational): readonly [number, Rational, Rational] {
  const s = t1.add(t2);
  const q = t1.mul(t2);
  const p = clearing([Surd.from(s), Surd.from(q)]);
  return [p, s.mul(-p), q.mul(p)];
}

/** Le soluzioni di un'elementare in [0; 2π), scritte in fila. */
const listed = (angles: readonly Angle[]): string => angles.map((angle) => `$${toLatex(radians(angle))}$`).join(angles.length === 2 ? " e " : ", ");

function tolSteps(model: TolModel): SolutionStep[] {
  const { equation, b } = model;
  const eqs = tolElementaries(equation);
  const X = b === 1 ? "x" : `${b}x`;
  const steps: SolutionStep[] = [];
  if (equation.kind === "doubleSine") {
    const { g, value } = equation;
    const h = otherOf(g);
    const factor = polynomial([[S(2), `\\${h} x`], [value.mul(-2), ""]]).replace(" = 0", "");
    steps.push(step(`**Raccogli.** $\\sin 2x = 2\\sin x\\cos x$: porta tutto a sinistra e raccogli $\\${g} x$. Non dividere per $\\${g} x$: può essere zero, e quelle soluzioni sparirebbero.`, `\\${g} x\\left(${factor}\\right) = 0`));
  } else {
    const { f, t1, t2, writing } = equation;
    const [A, B, C] = quadraticCoefficients(t1, t2);
    const g = otherOf(f);
    const identity = writing === "square" ? `Sostituisci $\\${g}^{2} x = 1 - \\${f}^{2} x$: resta solo $\\${f} x$. ` : writing === "double" ? `Sostituisci $\\cos 2x = ${f === "sin" ? "1 - 2\\sin^{2} x" : "2\\cos^{2} x - 1"}$: resta solo $\\${f} x$. ` : "";
    steps.push(step(`**Una sola funzione.** ${identity}Con $t = \\${f} ${X}$ l'equazione diventa`, polynomial([[S(A), "t^{2}"], [Surd.from(B), "t"], [Surd.from(C), ""]])));
    const impossible = eqs.find(isImpossible);
    const discarded = impossible ? ` Il secondo si scarta: $\\${f} ${X} = ${surdLatex(impossible.value)}$ è impossibile, perché $${surdLatex(impossible.value)}$ è fuori da $[-1; 1]$. Da lì non viene **nessuna** soluzione.` : " Sono tutti e due tra $-1$ e $1$.";
    steps.push(step(`**I valori di $t$.** $t = ${toLatex(num(t1))}$ oppure $t = ${toLatex(num(t2))}$.${discarded}`));
  }
  const possible = eqs.filter((eq) => !isImpossible(eq));
  if (model.ask === "sum") {
    const solutions = tolSolutions(model);
    steps.push(step(`**Le soluzioni in $[0; 2\\pi)$.** ${possible.map((eq) => `$${elementaryLatex(eq, 1)}$: ${listed(turnSolutions([eq], 1))}`).join("; ")}.`));
    steps.push(step("**La somma.**", `${solutions.map((angle) => toLatex(radians(angle))).join(" + ")} = ${toLatex(tolCorrect(model))}`));
    return steps;
  }
  const perTurn = possible.map((eq) => turnSolutions([eq], 1).length);
  const said = (n: number): string => (n === 1 ? "una soluzione" : "due soluzioni");
  steps.push(step(`**In un giro.** Mentre l'argomento $u = ${X}$ fa un giro, ${possible.map((eq, i) => `$\\${eq.f} u = ${surdLatex(eq.value)}$ ha ${said(perTurn[i] as number)}`).join(" e ")}.`));
  steps.push(step(`**Quanti giri.** Se $x$ va da $0$ a $2\\pi$, $${X}$ va da $0$ a $${2 * b}\\pi$: fa $${b}$ giri.`, `${b} \\cdot ${perTurn.length === 1 ? perTurn[0] : `\\left(${perTurn.join(" + ")}\\right)`} = ${tolSolutions(model).length}`));
  return steps;
}

function tolDraft(model: TolModel): ExerciseDraft {
  const equation = tolEquationLatex(model) as string;
  const first = model.equation.kind === "doubleSine" ? "Con la duplicazione i due membri hanno un fattore in comune: che cosa si fa con un fattore che può essere zero?" : model.equation.writing === "plain" ? "C'è una sola funzione goniometrica: che sostituzione rende l'equazione di secondo grado?" : "Compaiono funzioni diverse: quale identità ne lascia una sola?";
  return {
    prompt: model.ask === "sum" ? `La somma delle soluzioni di $${equation}$ in $[0; 2\\pi)$ è:` : `Quante soluzioni ha l'equazione $${equation}$ nell'intervallo $[0; 2\\pi)$?`,
    answer: { kind: "number", correct: tolCorrect(model), wrong: model.ask === "sum" ? markRare(tolWrongAnswers(model), withoutPi) : tolWrongAnswers(model), mode: exact },
    steps: tolSteps(model),
    hints: [
      first,
      model.ask === "sum"
        ? "Riduci a equazioni elementari, scarta quelle impossibili e segna sulla circonferenza **tutte** le soluzioni di un giro, prima di sommarle."
        : `Trova i valori possibili della funzione, conta le soluzioni in un giro dell'argomento, poi chiediti quanti giri fa $${model.b}x$ quando $x$ ne fa uno.`,
    ],
  };
}

/** Il ricalcolo: le radici dell'equazione com'è scritta nel testo, cercate su una griglia fitta in [0; 2π). */
function tolVerify(model: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const { equation, b } = model;
  const at = (x: number): number => {
    const value = (f: SinCos): number => (f === "sin" ? Math.sin(b * x) : Math.cos(b * x));
    if (equation.kind === "doubleSine") return Math.sin(2 * x) - 2 * equation.value.toNumber() * value(equation.g);
    const square = equation.writing === "plain" ? value(equation.f) ** 2 : equation.writing === "square" ? 1 - value(otherOf(equation.f)) ** 2 : (1 + (equation.f === "cos" ? 1 : -1) * Math.cos(2 * x)) / 2;
    return square - equation.t1.add(equation.t2).toNumber() * value(equation.f) + equation.t1.mul(equation.t2).toNumber();
  };
  const steps = 24_000;
  const h = (2 * Math.PI) / steps;
  const g = (i: number): number => Math.abs(at((i - 0.3) * h));
  const roots: number[] = [];
  for (let i = 0; i < steps; i++) if (g(i) < 2e-3 && g(i) <= g(i - 1) && g(i) < g(i + 1)) roots.push(i * h);
  const answer = evaluate(exercise.answer.correct);
  return model.ask === "count" ? roots.length === answer : Math.abs(roots.reduce((sum, x) => sum + x, 0) - answer) < 5e-3;
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il primo membro meno il secondo, in virgola mobile, rifatto dal modello (non dal testo). */
function residual(model: Model, x0: number): number {
  const x = model.b * x0;
  const s = Math.sin(x);
  const c = Math.cos(x);
  switch (model.kind) {
    case "quadratic": {
      const t = model.f === "sin" ? s : c;
      return (t - model.t1.toNumber()) * (t - model.t2.toNumber());
    }
    case "square": {
      const t = model.f === "sin" ? s : model.f === "cos" ? c : s / c;
      return model.f === "tan" ? s * s - model.a.toNumber() ** 2 * c * c : t * t - model.a.toNumber() ** 2;
    }
    case "factor":
      return (model.g === "sin" ? s : c) * ((model.h === "sin" ? s : c) - model.value.toNumber());
    case "linear0":
      return s - model.t.toNumber() * c;
    case "added":
      return Math.sin(x + model.phi.toNumber() * Math.PI) - model.v.toNumber();
    case "homogeneous":
      return (s - model.t1.toNumber() * c) * (s - model.t2.toNumber() * c);
  }
}

function countRoots(model: Model, from: number, length: number): number {
  const steps = 20000;
  const h = length / steps;
  const g = (i: number): number => Math.abs(residual(model, from + i * h));
  let count = 0;
  for (let i = 0; i < steps; i++) {
    const value = g(i);
    if (value < 5e-3 && value <= g(i - 1) && value < g(i + 1)) count++;
  }
  return count;
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  if (exercise.answer.kind !== "set") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const set = exercise.answer.correct;
  if (set.kind !== "periodic") return false;
  const period = evaluate(set.period);
  const values = set.base.pieces.map((piece) => (typeof piece.lower === "string" ? NaN : evaluate(piece.lower)));
  const solves = values.every((x) => [0, 1, -2].every((k) => Math.abs(residual(model, x + k * period)) < 1e-9));
  return solves && countRoots(model, 0.0731, period) === values.length;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A10",
  lesson: "V1.M10.L10",
  title: "Equazioni goniometriche riconducibili",
  levels: [1, 2, 3, 4],
  errors: [
    "ALG.INCOGNITA_AUSILIARIA", "ALG.FORMULA_RISOLUTIVA", "ALG.RADICE_DEL_QUADRATO", "ALG.DIVISIONE_PER_INCOGNITA", "TRIG.SOLUZIONI_PERSE", "TRIG.SENO_COSENO", "TRIG.PERIODICITA",
    "TRIG.SEGNO_QUADRANTE", "CALC.SEGNO_TRASPORTO", "COND.AUSILIARIA_IMPOSSIBILE", "TRIG.SOMMA_ARGOMENTI", "FUNZ.DILATAZIONE_ORIZZONTALE", "LOG.ALTRA_DOMANDA",
  ],
  // Un angolo tra 0 e 2π con denominatore 36 ha il numeratore fino a 71 (67π/36).
  limits: { maxInteger: 71, maxDenominator: 36 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});

