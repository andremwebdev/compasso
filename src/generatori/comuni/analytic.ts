// Strumenti comuni ai generatori di geometria analitica (V1.M12): coordinate scritte all'italiana,
// punti come vettori nelle caselle, rette ed equazioni in x, y (e z) scritte come sul quaderno.

import type { ErrorCode } from "../../errori";
import type { ExpectedWrong } from "../../esercizi";
import { add, mul, neg, num, sym, toLatex, type Expr } from "../../motore/expr";
import { columnVector, type Matrix } from "../../motore/linalg";
import { Rational } from "../../motore/numbers/rational";
import type { Surd } from "../../motore/numbers/surd";
import { surdExpr } from "./trig";

export const X = sym("x");
export const Y = sym("y");
export const Z = sym("z");

/** Un razionale da un intero o da un razionale. */
export const R = (n: number | Rational): Rational => Rational.from(n);

/** Un numero in LaTeX (frazioni con \frac). */
export const nl = (r: number | Rational): string => toLatex(num(R(r)));

/** Un numero in LaTeX, tra parentesi se è negativo: per le sostituzioni scritte nei passaggi. */
export const pl = (r: number | Rational): string => (R(r).sign() < 0 ? `\\left(${nl(r)}\\right)` : nl(r));

/** Un punto in LaTeX: (1;\ −2) oppure (1;\ −2;\ 3). */
export const pointLatex = (coords: readonly (number | Rational)[]): string => `\\left(${coords.map(nl).join(";\\ ")}\\right)`;

/** Le coordinate di un punto come vettore colonna, per le risposte nelle caselle. */
export const pointVector = (coords: readonly (number | Rational)[]): Matrix => columnVector(coords.map((c) => num(R(c))));

/**
 * Il quadrato della lunghezza al posto della lunghezza: è mancata la radice alla fine (docs/controllo, D04-04). `what` è
 * la quantità, con la preposizione: «della distanza».
 */
export const rootForgotten = (square: number | Rational, what: string, error: ErrorCode = "LOG.ALTRA_DOMANDA"): ExpectedWrong<Expr> => ({
  error,
  value: num(R(square)),
  note: `Il conto è giusto fin qui, ma questo è il **quadrato** ${what}: manca l'ultimo passaggio, la radice quadrata.`,
});

/** La differenza b − a scritta per esteso, con le parentesi se a è negativo: «4 − (−2)». */
export const diffLatex = (b: number | Rational, a: number | Rational): string => `${nl(b)} - ${pl(a)}`;

/** k·e scritto a mano: e, −e, 3e, \frac{2}{3}e, −\frac{2}{3}e. */
export function termOf(k: Rational, e: Expr): Expr {
  if (k.eq(1)) return e;
  if (k.eq(-1)) return neg(e);
  return k.sign() < 0 ? neg(mul(num(k.neg()), e)) : mul(num(k), e);
}

/** La somma dei termini k·e non nulli, scritta a mano (il segno meno al posto di «+ −»); 0 se non resta niente. */
export function linearCombination(parts: readonly (readonly [number | Rational, Expr | null])[]): Expr {
  const terms: Expr[] = [];
  for (const [value, e] of parts) {
    const k = R(value);
    if (k.isZero()) continue;
    const piece = e === null ? num(k.abs()) : termOf(k.abs(), e);
    terms.push(k.sign() < 0 ? neg(piece) : piece);
  }
  return terms.length === 0 ? num(0) : terms.length === 1 ? (terms[0] as Expr) : add(...terms);
}

/** Il secondo membro dell'equazione esplicita y = mx + q. */
export const lineExpr = (m: number | Rational, q: number | Rational): Expr => linearCombination([[m, X], [q, null]]);

/** L'equazione esplicita in LaTeX: y = −2x + 3. */
export const explicitLatex = (m: number | Rational, q: number | Rational): string => `y = ${toLatex(lineExpr(m, q))}`;

/** Il primo membro dell'equazione implicita ax + by + c. */
export const implicitExpr = (a: number | Rational, b: number | Rational, c: number | Rational): Expr => linearCombination([[a, X], [b, Y], [c, null]]);

/** L'equazione implicita in LaTeX: 3x − 4y + 1 = 0. */
export const implicitLatex = (a: number | Rational, b: number | Rational, c: number | Rational): string => `${toLatex(implicitExpr(a, b, c))} = 0`;

/** Un'espressione in LaTeX. */
export const ex = (e: Expr): string => toLatex(e);

/** Un radicale in LaTeX. */
export const sl = (s: Surd): string => toLatex(surdExpr(s));

/** Massimo comun divisore di più interi (positivo; 0 se sono tutti nulli). */
export function gcdAll(...values: number[]): number {
  let g = 0;
  for (const v of values) {
    let [p, q] = [Math.abs(g), Math.abs(v)];
    while (q !== 0) [p, q] = [q, p % q];
    g = p;
  }
  return g;
}

/**
 * La retta per (x0; y0) con coefficiente angolare m, in forma implicita a coefficienti interi primi tra loro
 * e con a > 0 (o b > 0 se a = 0): serve a scrivere nel testo le rette date in forma implicita.
 */
export function implicitThrough(m: Rational, x0: Rational, y0: Rational): [number, number, number] {
  // y − y0 = m(x − x0)  →  m·x − y + (y0 − m·x0) = 0, poi si moltiplica per il denominatore.
  const c = y0.sub(m.mul(x0));
  const d = Number(m.d) * Number(c.d) / gcdAll(Number(m.d), Number(c.d));
  let a = Number(m.mul(d).n);
  let b = -d;
  let k = Number(c.mul(d).n);
  const g = gcdAll(a, b, k);
  [a, b, k] = [a / g, b / g, k / g];
  if (a < 0 || (a === 0 && b < 0)) [a, b, k] = [-a, -b, -k];
  return [a, b, k];
}

/**
 * Una catena di uguaglianze senza membri ripetuti di seguito: «e = √51/10 = √51/10» diventa «e = √51/10».
 * Il primo membro può cominciare con il nome della grandezza («c = »), che non conta nel confronto.
 */
export function chain(...parts: string[]): string {
  const bare = (part: string): string => part.replace(/^[a-zA-Z]+ = /, "");
  return parts.filter((part, i) => i === 0 || bare(part) !== bare(parts[i - 1] as string)).join(" = ");
}
