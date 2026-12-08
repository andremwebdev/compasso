// Strumenti comuni ai generatori di geometria euclidea (V1.M11): angoli in gradi, binomi «ax + b» scritti
// a mano, controllo dei numeri puliti.

import { degrees, num, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";

/** L'angolo di `d` gradi come espressione del motore (vale d·π/180 in radianti). */
export const deg = (d: number | Rational): Expr => degrees(num(d));

/** L'angolo di `d` gradi scritto in LaTeX: 35^{\circ}. */
export const degLatex = (d: number | Rational): string => toLatex(deg(d));

/** Un binomio `a·x + b` scritto come sul quaderno (2x + 10, x − 5, −3x + 40), in LaTeX. */
export function linearLatex(a: number, b: number, letter = "x"): string {
  const head = a === 1 ? letter : a === -1 ? `-${letter}` : `${a}${letter}`;
  if (b === 0) return head;
  return b > 0 ? `${head} + ${b}` : `${head} - ${-b}`;
}

/** Un angolo scritto come binomio in gradi: (2x + 10)^{\circ}. */
export const linearAngleLatex = (a: number, b: number): string => `\\left(${linearLatex(a, b)}\\right)^{\\circ}`;

/** Vero se il razionale è un intero. */
export const isInt = (r: Rational): boolean => r.isInteger();

/** Il numero intero di un razionale intero (lancia se non lo è). */
export function toInt(r: Rational): number {
  if (!r.isInteger()) throw new Error(`toInt: ${r.toString()} non è intero.`);
  return Number(r.n);
}
