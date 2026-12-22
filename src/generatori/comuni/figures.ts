// Strumenti comuni ai problemi di geometria e trigonometria di V1.M15 (A08, A09): misure esatte del tipo
// a + b·π (aree di figure miste, volumi di solidi di rotazione), radici di numeri esatti, seno e coseno dei
// multipli di 15°, e le coordinate per le verifiche. La catena è quella di `composti.ts`.

import { surdToExpr } from "../../motore/algebra/expand";
import { add, div, mul, pi, sub, toLatex, type Expr } from "../../motore/expr";
import { extractPower, gcd } from "../../motore/numbers/integers";
import { Rational, type RationalLike } from "../../motore/numbers/rational";
import { Surd } from "../../motore/numbers/surd";
import type { ChainPart, Composite } from "./composti";
import { compose } from "./composti";
import { exactTrig, radians } from "./trig";
import { distinctWrong, type WrongCandidate } from "./wrong";

/** Una misura esatta: plain + pi·π, con i due coefficienti eventualmente irrazionali. */
export interface Measure {
  readonly plain: Surd;
  readonly pi: Surd;
}

export const surd = (value: Surd | RationalLike): Surd => Surd.from(value);
/** Una misura senza π. */
export const plain = (value: Surd | RationalLike): Measure => ({ plain: surd(value), pi: Surd.ZERO });
/** Una misura multipla di π. */
export const timesPi = (value: Surd | RationalLike): Measure => ({ plain: Surd.ZERO, pi: surd(value) });
export const plus = (a: Measure, b: Measure): Measure => ({ plain: a.plain.add(b.plain), pi: a.pi.add(b.pi) });
export const minus = (a: Measure, b: Measure): Measure => ({ plain: a.plain.sub(b.plain), pi: a.pi.sub(b.pi) });
export const sameMeasure = (a: Measure, b: Measure): boolean => a.plain.eq(b.plain) && a.pi.eq(b.pi);
export const measureNumber = (m: Measure): number => m.plain.toNumber() + m.pi.toNumber() * Math.PI;

const isNegative = (e: Expr): boolean => e.kind === "neg" || (e.kind === "num" && e.value.sign() < 0) || (e.kind === "mul" && e.factors[0] !== undefined && isNegative(e.factors[0]));
/** Un numero con le radici, con i termini positivi davanti: 34√3 − 34 e non −34 + 34√3. */
export function lengthExpr(value: Surd): Expr {
  const ordered = (e: Expr): Expr => (e.kind === "add" ? add(...[...e.terms].sort((a, b) => Number(isNegative(a)) - Number(isNegative(b)))) : e);
  const e = surdToExpr(value);
  return e.kind === "div" ? div(ordered(e.num), e.den) : ordered(e);
}

/** Un coefficiente per π, senza parentesi inutili: 9π/2, 2√17π, 64√3π/3. */
function piExpr(s: Surd): Expr {
  if (s.isRational()) return radians(s.toRational());
  const withPi = (e: Expr): Expr => (e.kind === "mul" ? mul(...e.factors, pi) : mul(e, pi));
  const coefficient = surdToExpr(s);
  return coefficient.kind === "div" ? div(withPi(coefficient.num), coefficient.den) : withPi(coefficient);
}

/** La misura scritta come su un quaderno: 32, 16√5, 25π, 96 + 8π, 25π − 48. */
export function measureExpr(m: Measure): Expr {
  if (m.pi.isZero()) return lengthExpr(m.plain);
  if (m.plain.isZero()) return piExpr(m.pi);
  if (m.pi.sign() < 0) return sub(surdToExpr(m.plain), piExpr(m.pi.neg()));
  return m.plain.sign() < 0 ? sub(piExpr(m.pi), surdToExpr(m.plain.neg())) : add(surdToExpr(m.plain), piExpr(m.pi));
}

const big = (latex: string): string => latex.replace(/\\frac/g, "\\dfrac");
export const measureLatex = (m: Measure): string => big(toLatex(measureExpr(m)));
/** Un numero con le radici, con le frazioni grandi. */
export const lengthLatex = (value: Surd | RationalLike): string => big(toLatex(lengthExpr(surd(value))));

/** La misura con la sua unità: 32 cm², (20 + 4√41) cm². */
export function withUnit(m: Measure, unit: string): string {
  const text = measureLatex(m);
  const isSum = measureExpr(m).kind === "add";
  return `${isSum ? `\\left(${text}\\right)` : text}\\ ${unit}`;
}
export const CM = "\\text{cm}";
export const CM2 = "\\text{cm}^2";
export const CM3 = "\\text{cm}^3";

/** La radice quadrata esatta di un numero razionale positivo; null se è negativo, nullo o irrazionale. */
export const rootOf = (value: Surd): Surd | null => (value.isRational() && value.sign() > 0 ? Surd.sqrt(value.toRational()) : null);

/** Vero se tutti gli interi della misura sono al più `maxInteger` e i denominatori al più `maxDenominator`. */
export function isTidyMeasure(m: Measure, maxInteger: number, maxDenominator: number): boolean {
  const numbers = toLatex(measureExpr(m)).match(/\d+/g) ?? [];
  const bottoms = [...toLatex(measureExpr(m)).matchAll(/\\frac\{(?:[^{}]|\{[^{}]*\})*\}\{(\d+)\}/g)].map((match) => Number(match[1]));
  return numbers.every((digits) => Number(digits) <= maxInteger) && bottoms.every((d) => d <= maxDenominator);
}

/** Risolve la catena: le misure non positive o con numeri brutti si scartano. */
export const solveMeasure = <S extends { readonly answer: Measure | null }>(start: S, parts: readonly ChainPart<S>[], maxInteger: number, maxDenominator: number): Composite<Measure> | null =>
  compose<S, Measure>(
    start,
    parts,
    ({ answer }) => (answer !== null && measureNumber(answer) > 1e-9 && isTidyMeasure(answer, maxInteger, maxDenominator) ? answer : null),
    (correct, candidates: readonly WrongCandidate<Measure>[]) => distinctWrong(correct, candidates, sameMeasure),
  );

// ───────────────────────────── rapporti tra figure ─────────────────────────────

/** Un solo termine: coef·π^power. Lati, aree e volumi di figure costruite su un raggio sono tutti così. */
export interface Monomial {
  readonly coef: Surd;
  readonly power: number;
}
export const mono = (coef: Surd | RationalLike, power = 0): Monomial => ({ coef: surd(coef), power });
export const ratio = (a: Monomial, b: Monomial): Monomial => ({ coef: a.coef.div(b.coef), power: a.power - b.power });
export const sameMonomial = (a: Monomial, b: Monomial): boolean => a.power === b.power && a.coef.eq(b.coef);
export const monomialNumber = (m: Monomial): number => m.coef.toNumber() * Math.PI ** m.power;

/** Un rapporto positivo con una sola radice, con π sopra o sotto: 3√3/4, 2/π, π/6, 3√3/(2π). */
export function monomialLatex({ coef, power }: Monomial): string {
  const square = coef.mul(coef).toRational();
  const { outside, inside } = extractPower(square.n * square.d, 2);
  const common = gcd(outside, square.d);
  const [top, bottom] = [outside / common, square.d / common];
  const side = (n: bigint, root: bigint, withPi: boolean): string => {
    const factors = [...(n === 1n ? [] : [`${n}`]), ...(root === 1n ? [] : [`\\sqrt{${root}}`]), ...(withPi ? ["\\pi"] : [])];
    return factors.length === 0 ? "1" : factors.join("");
  };
  const [over, under] = [side(top, inside, power === 1), side(bottom, 1n, power === -1)];
  return under === "1" ? over : `\\dfrac{${over}}{${under}}`;
}

// ───────────────────────────── angoli ─────────────────────────────

/** Seno e coseno esatti di un multiplo di 15° tra 0° e 180° (75° = 30° + 45°, con le formule di addizione). */
export function sinCos15(d: number): { readonly sin: Surd; readonly cos: Surd } {
  const at = (f: "sin" | "cos", degrees: number): Surd => exactTrig(f, Rational.of(degrees, 180)) as Surd;
  if (d % 30 === 0 || d % 45 === 0) return { sin: at("sin", d), cos: at("cos", d) };
  const p = d - 45;
  return p < 0
    ? { sin: at("sin", 45).mul(at("cos", 45 - d)).sub(at("cos", 45).mul(at("sin", 45 - d))), cos: at("cos", 45).mul(at("cos", 45 - d)).add(at("sin", 45).mul(at("sin", 45 - d))) }
    : { sin: at("sin", p).mul(at("cos", 45)).add(at("cos", p).mul(at("sin", 45))), cos: at("cos", p).mul(at("cos", 45)).sub(at("sin", p).mul(at("sin", 45))) };
}

/** Un angolo in gradi dentro una formula: 60^\circ. */
export const degreesLatex = (d: number): string => `${d}^{\\circ}`;

// ───────────────────────────── coordinate, per le verifiche ─────────────────────────────

/** Un punto del piano, in virgola mobile: le verifiche non riusano i conti esatti del modello. */
export type Point = readonly [x: number, y: number];
export const distance = (a: Point, b: Point): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Area di un poligono dai vertici, con la formula di Gauss. */
export const polygonArea = (points: readonly Point[]): number =>
  Math.abs(points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length] as Point; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
export const perimeter = (points: readonly Point[]): number => points.reduce((sum, p, i) => sum + distance(p, points[(i + 1) % points.length] as Point), 0);
/** I vertici di un poligono regolare di n lati inscritto nella circonferenza di raggio r con centro nell'origine. */
export const regularPolygon = (n: number, r = 1): Point[] => Array.from({ length: n }, (_, i): Point => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
/** Distanza di un punto dalla retta per altri due. */
export const distanceToLine = (p: Point, a: Point, b: Point): number => (2 * polygonArea([p, a, b])) / distance(a, b);
/** L'intersezione della retta per a con direzione u e della retta per b con direzione v (angoli in gradi). */
export function meet(a: Point, u: number, b: Point, v: number): Point {
  const [c, s, k, t] = [Math.cos((u * Math.PI) / 180), Math.sin((u * Math.PI) / 180), Math.cos((v * Math.PI) / 180), Math.sin((v * Math.PI) / 180)];
  const det = c * t - s * k;
  const m = ((b[0] - a[0]) * t - (b[1] - a[1]) * k) / det;
  return [a[0] + m * c, a[1] + m * s];
}
/** L'angolo di vertice v tra i punti p e q, in gradi, con atan2. */
export function angleAt(v: Point, p: Point, q: Point): number {
  const turn = Math.atan2(p[1] - v[1], p[0] - v[0]) - Math.atan2(q[1] - v[1], q[0] - v[0]);
  const d = Math.abs((turn * 180) / Math.PI) % 360;
  return d > 180 ? 360 - d : d;
}
/** Volume di un solido di rotazione, raggio r(z) con z da 0 a h: tante fette sottili (metodo di Simpson). */
export function sliceVolume(radius: (z: number) => number, h: number, slices = 2000): number {
  const f = (i: number): number => radius((h * i) / slices) ** 2;
  let sum = f(0) + f(slices);
  for (let i = 1; i < slices; i++) sum += (i % 2 === 1 ? 4 : 2) * f(i);
  return (Math.PI * sum * h) / (3 * slices);
}
export const close = (a: number, b: number, tolerance = 1e-6): boolean => Math.abs(a - b) <= tolerance * Math.max(1, Math.abs(b));
