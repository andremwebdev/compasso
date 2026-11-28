// Strumenti comuni ai generatori di disequazioni (V1.M06, dopo il riferimento A04): il verso scritto in
// LaTeX e a parole, l'insieme «x ⋛ v», e la verifica indipendente per punti con conti esatti (radici
// quadrate e valori assoluti compresi): la disequazione del testo si prova in una griglia fitta e
// accanto a ogni estremo della risposta, e deve valere esattamente nei punti dell'insieme.

import { surdToExpr } from "../../motore/algebra/expand";
import type { SignRelation } from "../../motore/display";
import type { Expr } from "../../motore/expr";
import { Surd } from "../../motore/numbers/surd";
import { Rational } from "../../motore/numbers/rational";
import type { UPoly } from "../../motore/algebra/upoly";
import { allReals, atLeast, atMost, closed, emptySet, greaterThan, interval, lessThan, open, points, realSet, type RealSet } from "../../motore/sets";
import { surdAt } from "./equations";

export type { SignRelation };

/** I quattro versi. */
export const RELATIONS: readonly SignRelation[] = [">", ">=", "<", "<="];

/** Il verso in LaTeX. */
export const REL_LATEX: Readonly<Record<SignRelation, string>> = { ">": ">", ">=": "\\ge", "<": "<", "<=": "\\le" };

/** Vero per < e >. */
export const isStrict = (rel: SignRelation): boolean => rel === ">" || rel === "<";

/** Il verso invertito (moltiplicando per un negativo): < diventa >, ≤ diventa ≥. */
export const flipRelation = (rel: SignRelation): SignRelation => (rel === ">" ? "<" : rel === "<" ? ">" : rel === ">=" ? "<=" : ">=");

/** Stesso verso, con l'uguale tolto o aggiunto. */
export const otherStrictness = (rel: SignRelation): SignRelation => (rel === ">" ? ">=" : rel === ">=" ? ">" : rel === "<" ? "<=" : "<");

/** Vero se il confronto (segno di primo membro meno secondo) soddisfa il verso. */
export function orderHolds(order: number, rel: SignRelation): boolean {
  switch (rel) {
    case ">":
      return order > 0;
    case ">=":
      return order >= 0;
    case "<":
      return order < 0;
    case "<=":
      return order <= 0;
  }
}

/** L'insieme di «x ⋛ v». */
export function rayOf(rel: SignRelation, value: Surd | Rational | number): RealSet {
  const v = surdToExpr(Surd.from(value instanceof Surd ? value : Rational.from(value)));
  switch (rel) {
    case ">":
      return greaterThan(v);
    case ">=":
      return atLeast(v);
    case "<":
      return lessThan(v);
    case "<=":
      return atMost(v);
  }
}

/** «0 ⋛ b»: ℝ se è vera, ∅ se è falsa. */
export const constantTruth = (b: Rational, rel: SignRelation): RealSet => (orderHolds(Rational.ZERO.cmp(b), rel) ? allReals : emptySet);

/** Vero se la disequazione `left ⋛ right` vale in x = value (falso dove un membro non esiste). */
export function inequalityHolds(left: Expr, right: Expr, rel: SignRelation, value: Surd, variable = "x"): boolean {
  const l = surdAt(left, variable, value);
  const r = surdAt(right, variable, value);
  if (l === null || r === null) return false;
  return orderHolds(l.cmp(r), rel);
}

/** Il valore esatto di un estremo (un numero, anche con radici). */
const endpointValue = (endpoint: Expr): Surd | null => surdAt(endpoint, "x", Surd.ZERO);

/** Vero se il numero sta nell'insieme (confronti esatti; estremi con radici quadrate compresi). */
export function inSet(set: RealSet, value: Surd): boolean {
  return set.pieces.some((piece) => {
    if (typeof piece.lower !== "string") {
      const lower = endpointValue(piece.lower);
      if (!lower) return false;
      const order = value.cmp(lower);
      if (order < 0 || (order === 0 && !piece.lowerClosed)) return false;
    }
    if (typeof piece.upper !== "string") {
      const upper = endpointValue(piece.upper);
      if (!upper) return false;
      const order = value.cmp(upper);
      if (order > 0 || (order === 0 && !piece.upperClosed)) return false;
    }
    return true;
  });
}

/** I punti di prova: una griglia di sesti tra −10 e 10, numeri lontani, ogni estremo con i suoi dintorni e i punti dati. */
export function probePoints(answer: RealSet, extra: readonly Surd[] = []): Surd[] {
  const result: Surd[] = [];
  for (let k = -60; k <= 60; k++) result.push(Surd.from(Rational.of(k, 6)));
  for (const far of [-1000, -97, -45, 45, 97, 1000]) result.push(Surd.from(far));
  const nudge = Rational.of(1, 97);
  const around = (value: Surd): void => {
    result.push(value, value.sub(nudge), value.add(nudge));
  };
  for (const piece of answer.pieces) {
    for (const endpoint of [piece.lower, piece.upper]) {
      if (typeof endpoint === "string") continue;
      const value = endpointValue(endpoint);
      if (value) around(value);
    }
  }
  extra.forEach(around);
  return result;
}

/** La verifica comune: in ogni punto di prova la disequazione vale se e solo se il punto sta nella risposta. */
export function agreesEverywhere(left: Expr, right: Expr, rel: SignRelation, answer: RealSet, extra: readonly Surd[] = []): boolean {
  return probePoints(answer, extra).every((value) => inequalityHolds(left, right, rel, value) === inSet(answer, value));
}

// ───────────────────────────── polinomi di grado al più 2 ─────────────────────────────

const coefficient = (p: UPoly, degree: number): Rational => p[degree] ?? Rational.ZERO;

/** Il discriminante b² − 4ac di un polinomio di secondo grado. */
export const discriminant = (p: UPoly): Rational => coefficient(p, 1).mul(coefficient(p, 1)).sub(coefficient(p, 2).mul(coefficient(p, 0)).mul(4));

/** Vero se il numero razionale (non negativo) è il quadrato di un razionale. */
export function isRationalSquare(value: Rational): boolean {
  return value.sign() >= 0 && Surd.sqrt(value).isRational();
}

/** Gli zeri reali di un polinomio di secondo grado, in ordine crescente (uno solo se Δ = 0, nessuno se Δ < 0). */
export function quadraticZeros(p: UPoly): Surd[] {
  const a = coefficient(p, 2);
  const b = coefficient(p, 1);
  const delta = discriminant(p);
  if (delta.sign() < 0) return [];
  const root = Surd.sqrt(delta);
  const first = root.neg().sub(b).div(a.mul(2));
  const second = root.sub(b).div(a.mul(2));
  if (delta.isZero()) return [first];
  return first.cmp(second) < 0 ? [first, second] : [second, first];
}

const asExpr = (value: Surd): Expr => surdToExpr(value);

/**
 * Le soluzioni esatte di p(x) ⋛ 0 per un polinomio di grado al più 2 (con le radici quadrate):
 * grado 0, una disuguaglianza tra numeri; grado 1, una semiretta; grado 2, il segno del trinomio.
 */
export function polySet(p: UPoly, rel: SignRelation): RealSet {
  const degree = p.length - 1;
  if (degree <= 0) return orderHolds(coefficient(p, 0).sign(), rel) ? allReals : emptySet;
  if (degree === 1) {
    const a = coefficient(p, 1);
    return rayOf(a.sign() > 0 ? rel : flipRelation(rel), coefficient(p, 0).neg().div(a));
  }
  if (coefficient(p, 2).sign() < 0) return polySet(p.map((c) => c.neg()), flipRelation(rel));
  const zeros = quadraticZeros(p);
  const positive = rel === ">" || rel === ">=";
  const withZeros = !isStrict(rel);
  if (zeros.length === 0) return positive ? allReals : emptySet;
  if (zeros.length === 1) {
    const r = asExpr(zeros[0] as Surd);
    if (rel === ">=") return allReals;
    if (rel === "<") return emptySet;
    return rel === "<=" ? points(r) : realSet(interval("-inf", r, false, false), interval(r, "+inf", false, false));
  }
  const [x1, x2] = zeros.map(asExpr) as [Expr, Expr];
  if (!positive) return withZeros ? closed(x1, x2) : open(x1, x2);
  return realSet(interval("-inf", x1, false, withZeros), interval(x2, "+inf", withZeros, false));
}
