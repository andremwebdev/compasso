// Conti con le percentuali, in razionali esatti: fattori delle variazioni, prodotto dei fattori, numeri
// scritti come decimali all'italiana. Nati in V1.M03.A10.g1, servono anche ai problemi di V1.M15.

import { decimal, frac, num, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";

/** Il fattore di una variazione del p% (p con il segno): +25 → 5/4, −40 → 3/5. */
export const factorOf = (p: number): Rational => Rational.of(100 + p, 100);

/** Il fattore di più variazioni una dopo l'altra: il prodotto dei fattori. */
export const productOf = (ps: readonly number[]): Rational => ps.reduce((acc, p) => acc.mul(factorOf(p)), Rational.of(1, 1));

/** Quante cifre dopo la virgola servono, al più `max` (null se non bastano). */
export function places(r: Rational, max = 2): number | null {
  for (let k = 0; k <= max; k++) if (r.mul(10 ** k).isInteger()) return k;
  return null;
}

/** Il numero scritto come decimale (o intero); se non è un decimale finito, come frazione. */
export function decExpr(r: Rational): Expr {
  const k = places(r, 6);
  if (k === null) return frac(r.n, r.d);
  if (k === 0) return num(Number(r.n));
  const scaled = Number(r.mul(10 ** k).n);
  const sign = scaled < 0 ? "-" : "";
  const digits = String(Math.abs(scaled)).padStart(k + 1, "0");
  return decimal(`${sign}${digits.slice(0, -k)},${digits.slice(-k)}`);
}

/** LaTeX di un numero decimale finito (al più sei cifre dopo la virgola), all'italiana: 0{,}75. */
export function decLatex(r: Rational): string {
  const k = places(r, 6) ?? 0;
  const scaled = Number(r.mul(10 ** k).n);
  const sign = scaled < 0 ? "-" : "";
  const digits = String(Math.abs(scaled)).padStart(k + 1, "0");
  return k === 0 ? `${sign}${digits}` : `${sign}${digits.slice(0, -k)}{,}${digits.slice(-k)}`;
}

/** Una variazione percentuale con il segno: +12{,}5\%, −4\%. */
export const signedPercent = (r: Rational): string => `${r.cmp(0) > 0 ? "+" : ""}${decLatex(r)}\\%`;
