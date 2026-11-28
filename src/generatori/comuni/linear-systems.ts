// Strumenti comuni ai generatori dei sistemi (V1.M07): equazioni lineari scritte a mano, soluzione
// esatta con le frazioni (eliminazione con Rational, nessuna virgola mobile), classificazione di un
// sistema di due equazioni, numeri tra parentesi nei passaggi.

import { simplify } from "../../motore/algebra/simplify";
import { add, mul, neg, num, relation, substitute, sym, toLatex, type Expr } from "../../motore/expr";
import { rationalAt } from "./exact";
import { Rational } from "../../motore/numbers/rational";

/** Le incognite, nell'ordine in cui si scrive la soluzione. */
export const UNKNOWNS = ["x", "y", "z"] as const;

/** Il primo membro a·x + b·y (+ c·z) scritto come su un quaderno: niente termini nulli, «x» e «−y». */
export function linearSide(coefficients: readonly (number | Rational)[], names: readonly string[] = UNKNOWNS): Expr {
  const terms: Expr[] = [];
  coefficients.forEach((value, k) => {
    const r = Rational.from(value);
    if (!r.isZero()) terms.push(mul(num(r), sym(names[k] as string)));
  });
  return terms.length === 0 ? num(0) : simplify(add(...terms));
}

/** L'equazione a·x + b·y (+ c·z) = d in LaTeX. */
export const equationLatex = (coefficients: readonly (number | Rational)[], right: number | Rational, names: readonly string[] = UNKNOWNS): string =>
  toLatex(relation(linearSide(coefficients, names), "=", num(Rational.from(right))));

/** Un numero in LaTeX, tra parentesi se è negativo (per i prodotti scritti nei passaggi). */
export const paren = (value: number | Rational): string => {
  const r = Rational.from(value);
  const text = toLatex(num(r));
  return r.sign() < 0 ? `\\left(${text}\\right)` : text;
};

/** Un numero in LaTeX. */
export const numLatex = (value: number | Rational): string => toLatex(num(Rational.from(value)));

/**
 * La soluzione esatta del sistema di righe [coefficienti…, termine noto], con n incognite e n equazioni;
 * null se il sistema non è determinato.
 */
export function solveExact(rows: readonly (readonly (number | Rational)[])[]): Rational[] | null {
  const n = rows.length;
  const m: Rational[][] = rows.map((row) => row.map((value) => Rational.from(value)));
  for (let col = 0; col < n; col++) {
    const pivotRow = m.findIndex((row, r) => r >= col && !(row[col] as Rational).isZero());
    if (pivotRow < 0) return null;
    [m[col], m[pivotRow]] = [m[pivotRow] as Rational[], m[col] as Rational[]];
    const pivot = m[col] as Rational[];
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const row = m[r] as Rational[];
      const factor = (row[col] as Rational).div(pivot[col] as Rational);
      if (factor.isZero()) continue;
      for (let c = col; c <= n; c++) row[c] = (row[c] as Rational).sub(factor.mul(pivot[c] as Rational));
    }
  }
  return m.map((row, r) => (row[n] as Rational).div(row[r] as Rational));
}

/** Com'è un sistema di due equazioni lineari in due incognite (ognuna con un coefficiente non nullo). */
export type Outcome = "determined" | "impossible" | "indeterminate";

/** Classifica il sistema [a, b, c], [a', b', c'] con il prodotto in croce e la proporzione dei termini noti. */
export function classify2(first: readonly (number | Rational)[], second: readonly (number | Rational)[]): Outcome {
  const [a, b, c] = first.map((v) => Rational.from(v)) as [Rational, Rational, Rational];
  const [a2, b2, c2] = second.map((v) => Rational.from(v)) as [Rational, Rational, Rational];
  if (!a.mul(b2).sub(a2.mul(b)).isZero()) return "determined";
  // Primi membri proporzionali: indeterminato se lo sono anche i termini noti (tutti i minori nulli).
  return a.mul(c2).sub(a2.mul(c)).isZero() && b.mul(c2).sub(b2.mul(c)).isZero() ? "indeterminate" : "impossible";
}

/** Il valore del primo membro a·x + b·y (+ c·z) per la soluzione data. */
export const evaluateLinear = (coefficients: readonly (number | Rational)[], values: readonly Rational[]): Rational =>
  coefficients.reduce<Rational>((total, value, k) => total.add(Rational.from(value).mul(values[k] ?? Rational.ZERO)), Rational.ZERO);

/** Vero se i numeri sono «puliti»: interi o frazioni entro i limiti dati. */
export const cleanRationals = (values: readonly Rational[], maxInteger: number, maxDenominator: number): boolean =>
  values.every((value) => value.abs().n <= BigInt(maxInteger) && value.d <= BigInt(maxDenominator));

/** Il massimo comun divisore di due interi (positivo). */
export function gcd(a: number, b: number): number {
  let [p, q] = [Math.abs(a), Math.abs(b)];
  while (q !== 0) [p, q] = [q, p % q];
  return p;
}

/** Il valore esatto di un'espressione razionale quando le incognite hanno i valori dati; null dove non è definita. */
export function valueAt(expr: Expr, values: Readonly<Record<string, Rational>>): Rational | null {
  const replacements: Record<string, Expr> = {};
  for (const [name, value] of Object.entries(values)) replacements[name] = num(value);
  return rationalAt(substitute(expr, replacements), "x", Rational.ZERO);
}

/** Un termine k·e scritto a mano: e per k = 1, −e per k = −1, niente moltiplicazione da semplificare. */
export const term = (k: number | Rational, e: Expr): Expr => {
  const r = Rational.from(k);
  return r.eq(1) ? e : r.eq(-1) ? neg(e) : mul(num(r), e);
};

/** Il minimo comune multiplo di due interi non nulli (positivo). */
export const lcm = (a: number, b: number): number => Math.abs(a * b) / gcd(a, b);
