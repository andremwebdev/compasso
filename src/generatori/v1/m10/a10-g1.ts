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
//
// Errori tipici, rifatti sugli insiemi:
//   ALG.INCOGNITA_AUSILIARIA     i valori di t presi come soluzioni: x = 1 ∨ x = −1/2;
//   ALG.RADICE_DEL_QUADRATO      da sin²x = a² solo sin x = a (o solo tan x = t);
//   ALG.DIVISIONE_PER_INCOGNITA  il fattore comune semplificato: si perdono le sue soluzioni;
//   TRIG.SOLUZIONI_PERSE         di un seno (o coseno) solo la famiglia dell'arcoseno (arcocoseno);
//   TRIG.SENO_COSENO             le elementari risolte con l'altra funzione; per la tangente, il reciproco;
//   TRIG.PERIODICITA             la tangente con 2kπ;
//   CALC.SEGNO_TRASPORTO         con l'angolo aggiunto, x = u + φ invece di x = u − φ.
//
// Verifica: in virgola mobile, sull'equazione del testo: ogni soluzione della base la soddisfa (anche
// spostata di un periodo) e le radici contate su una griglia fitta in un periodo sono tante quante le basi.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { periodic, points, setToLatex, type SolutionSet } from "../../../motore/sets";
import { step } from "../../comuni/equations";
import { exactTrig, radians, surdLatex, type Angle, type TrigFunction } from "../../comuni/trig";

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

function setOf(union: { readonly bases: Angle[]; readonly period: Rational } | null): SolutionSet {
  if (union === null) return points();
  // Basi scritte come sul quaderno: in [−P/4; 3P/4) (per 2kπ: tra −π/2 e 3π/2).
  const low = union.period.div(-4);
  const normal = (base: Angle): Angle => {
    let value = base;
    while (value.cmp(low) < 0) value = value.add(union.period);
    while (value.cmp(low.add(union.period)) >= 0) value = value.sub(union.period);
    return value;
  };
  return periodic(points(...union.bases.map((base) => radians(normal(base)))), radians(union.period));
}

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

const solutionOf = (model: Model): SolutionSet => setOf(unionOf(elementaries(model).flatMap((eq) => familiesOf(eq, model.b)), model.b));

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

/** Un termine c·monomio, con il segno davanti (tranne il primo). */
function term(coefficient: Surd, monomial: string, first: boolean): string {
  if (coefficient.isZero()) return "";
  const negative = coefficient.sign() < 0;
  const abs = negative ? coefficient.neg() : coefficient;
  const one = abs.isRational() && abs.toRational().eq(1);
  const body = monomial === "" ? surdLatex(abs) : one ? monomial : `${needsParens(abs) ? `\\left(${surdLatex(abs)}\\right)` : surdLatex(abs)}${monomial}`;
  if (first) return `${negative ? "-" : ""}${body}`;
  return ` ${negative ? "-" : "+"} ${body}`;
}

const needsParens = (value: Surd): boolean => surdLatex(value).includes("+") || surdLatex(value).includes("-");

/** Somma di termini (coefficiente, monomio), = destra. */
function polynomial(terms: readonly (readonly [Surd, string])[], right = "0"): string {
  let out = "";
  for (const [c, m] of terms) {
    const piece = term(c, m, out === "");
    out += piece;
  }
  return `${out} = ${right}`;
}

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

function stepsOf(model: Model): SolutionStep[] {
  const eqs = elementaries(model);
  const possible = eqs.filter((eq) => principal(eq.f, eq.value) !== null);
  const impossible = eqs.filter((eq) => principal(eq.f, eq.value) === null);
  const first = ((): string => {
    switch (model.kind) {
      case "quadratic":
        return `${model.viaSine ? "Sostituisci $\\sin^2 x = 1 - \\cos^2 x$: l'equazione ha solo il coseno. " : ""}Poni $t = \\${model.f} ${model.b === 1 ? "x" : `${model.b}x`}$: un'equazione di secondo grado in $t$, con soluzioni $t = ${toLatex(num(model.t1))}$ e $t = ${toLatex(num(model.t2))}$.`;
      case "square":
        return `Da $\\${model.f}^{2} x = ${surdLatex(model.a.mul(model.a))}$: $\\${model.f} x = ${surdLatex(model.a)}$ oppure $\\${model.f} x = ${surdLatex(model.a.neg())}$ (tutte e due le radici).`;
      case "factor":
        return `Raccogli $\\${model.g} x$ e usa la legge di annullamento del prodotto (non dividere per $\\${model.g} x$, che può essere zero).`;
      case "linear0":
        return "Dividi per $\\cos x$: si può, perché dove $\\cos x = 0$ il seno vale $\\pm 1$ e l'equazione sarebbe falsa. Resta un'equazione nella tangente.";
      case "added": {
        const radius = model.radius === "2" ? "2" : "\\sqrt{2}";
        return `Angolo aggiunto: $R = ${radius}$, e il primo membro è $${radius}\\sin\\left(${model.b === 1 ? "x" : `${model.b}x`} ${model.phi.sign() > 0 ? "+" : "-"} ${toLatex(radians(model.phi.abs()))}\\right)$ (formula di addizione). Dividi per $${radius}$.`;
      }
      case "homogeneous":
        return "Omogenea di secondo grado con $\\sin^2 x$: dividi per $\\cos^2 x$ (dove $\\cos x = 0$ il primo membro non si annulla) e scomponi in $\\tan x$.";
    }
  })();
  const steps: SolutionStep[] = [step(`**Passo 1.** ${first}`)];
  steps.push(step(`**Passo 2.** Le equazioni elementari: ${possible.map((eq) => `$${elementaryLatex(eq, model.b)}$`).join(", ")}.${impossible.length > 0 ? ` Invece ${impossible.map((eq) => `$${elementaryLatex(eq, model.b)}$`).join(" e ")} è impossibile: il valore è fuori da $[-1; 1]$.` : ""}`));
  const divide = model.b === 1 ? "" : ` Alla fine dividi **tutto** per $${model.b}$, periodo compreso.`;
  steps.push(step(`**Passo 3.** Risolvi ciascuna e metti insieme le famiglie.${divide}`, setToLatex(solutionOf(model))));
  return steps;
}

function hintsOf(model: Model): [string, string] {
  switch (model.kind) {
    case "quadratic":
    case "square":
      return ["C'è una sola funzione goniometrica: che sostituzione la rende un'equazione algebrica?", "Risolvi in $t$, scarta i valori fuori da $[-1; 1]$, poi torna a $x$ con un'equazione elementare per ogni valore."];
    case "factor":
      return ["C'è un fattore comune ai due termini?", "Raccogli e usa la legge di annullamento del prodotto: ogni fattore uguale a zero è un'equazione elementare."];
    case "linear0":
      return ["Il secondo membro è zero: per che cosa puoi dividere?", "Dividendo per $\\cos x$ resta un'equazione in $\\tan x$, con periodo $\\pi$."];
    case "added":
      return ["Il primo membro si può scrivere come un solo seno?", "Con $R = \\sqrt{a^2 + b^2}$ raccogli $R$ e riconosci $\\sin(x + \\varphi)$; poi risolvi l'elementare e sottrai $\\varphi$."];
    case "homogeneous":
      return ["Ogni termine ha grado due in seno e coseno: per che cosa puoi dividere?", "Dividi per $\\cos^2 x$: ottieni un'equazione di secondo grado in $\\tan x$."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Risolvi l'equazione $${equationLatex(model)}$. Scrivi tutte le soluzioni, con $k \\in \\mathbb{Z}$.`,
    answer: { kind: "set", variable: "x", correct: solutionOf(model), wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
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
  levels: [1, 2, 3],
  errors: ["ALG.INCOGNITA_AUSILIARIA", "ALG.RADICE_DEL_QUADRATO", "ALG.DIVISIONE_PER_INCOGNITA", "TRIG.SOLUZIONI_PERSE", "TRIG.SENO_COSENO", "TRIG.PERIODICITA", "TRIG.SEGNO_QUADRANTE", "CALC.SEGNO_TRASPORTO"],
  limits: { maxInteger: 60, maxDenominator: 36 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});

