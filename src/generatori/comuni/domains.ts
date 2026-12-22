// Strumenti comuni ai domini di funzione: i polinomi delle condizioni (radicandi, argomenti) scritti
// come sul quaderno, le operazioni sugli insiemi che servono quando le condizioni si mettono insieme, il
// logaritmo in una delle basi usate, e la verifica indipendente `definedAt`, che legge la formula del
// testo nodo per nodo e dice, con conti esatti, se in un punto dà un numero reale.
// Le funzioni sono nate in V1.M08.A02.g1 e V1.M09.A05.g1; le usano anche i composti di V1.M15.

import { upolyToExpr } from "../../motore/algebra/expand";
import { upMul, upoly, type UPoly } from "../../motore/algebra/upoly";
import { EngineError } from "../../motore/errors";
import { children, evaluate, frac, ln, log, num, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import type { Surd } from "../../motore/numbers/surd";
import { allReals, points, setComplement, setIntersection, setUnion, type RealSet, type SolutionSet } from "../../motore/sets";
import { surdAt } from "./equations";
import { polySet } from "./inequalities";
import { inside } from "./writing";

// ───────────────────────────── polinomi delle condizioni ─────────────────────────────

/** p·(x − z): il polinomio di primo grado con pendenza p e zero z. */
export const linearPoly = (p: number, z: number): UPoly => upoly(-p * z, p);

/** s·(x − r₁)(x − r₂). */
export const quadPoly = (s: number, r1: number, r2: number): UPoly => upMul(upoly(s), upMul(upoly(-r1, 1), upoly(-r2, 1)));

/** Un polinomio (a coefficienti interi) scritto come sul quaderno: 6 − 2x, non −2x + 6. */
export const polyExpr = (p: UPoly): Expr => (p.length === 2 ? inside(Number((p[1] as Rational).n), Number((p[0] as Rational).n)) : upolyToExpr(p));

// ───────────────────────────── insiemi ─────────────────────────────

// Unione e intersezione di insiemi non periodici danno un insieme non periodico: la conversione è sicura.
const real = (set: SolutionSet): RealSet => set as RealSet;

/** L'insieme senza i valori dati. */
export const without = (set: RealSet, ...values: readonly (number | Expr)[]): RealSet =>
  real(setIntersection(set, setComplement(points(...values.map((v) => (typeof v === "number" ? num(v) : v))))));

/** I reali senza i valori dati. */
export const allBut = (...values: readonly (number | Expr)[]): RealSet => without(allReals, ...values);

/** L'intersezione di due insiemi. */
export const inter = (a: RealSet, b: RealSet): RealSet => real(setIntersection(a, b));

/** L'unione di due insiemi. */
export const unite = (a: RealSet, b: RealSet): RealSet => real(setUnion(a, b));

/** (x − a)/(x − b) > 0, oppure ≥ 0 con `withEqual`, dalla tabella dei segni: a incluso solo con l'uguale, b mai. */
export function fractionSign(a: number, b: number, withEqual: boolean): RealSet {
  const numerator = polySet(upoly(-a, 1), withEqual ? ">=" : ">");
  const numeratorNegative = polySet(upoly(-a, 1), withEqual ? "<=" : "<");
  return unite(inter(numerator, polySet(upoly(-b, 1), ">")), inter(numeratorNegative, polySet(upoly(-b, 1), "<")));
}

// ───────────────────────────── logaritmi ─────────────────────────────

/** La base di un logaritmo: un intero (10 si scrive log), un mezzo, un terzo, e (si scrive ln). */
export type Base = 2 | 3 | 5 | 10 | "1/2" | "1/3" | "e";

/** log_base(arg), scritto come si usa: ln in base e, log in base 10. */
export function logOf(base: Base, arg: Expr): Expr {
  switch (base) {
    case "e":
      return ln(arg);
    case "1/2":
      return log(frac(1, 2), arg);
    case "1/3":
      return log(frac(1, 3), arg);
    default:
      return log(base, arg);
  }
}

/** Vero se la base sta tra 0 e 1: il logaritmo è decrescente e il verso si inverte. */
export const isSmallBase = (base: Base): boolean => base === "1/2" || base === "1/3";

/** base^exponent, esatto (base diversa da e, a meno che l'esponente sia 0). */
export function powerOfBase(base: Base, exponent: number): Rational {
  if (exponent === 0) return Rational.ONE;
  if (base === "e") throw new EngineError("powerOfBase: una potenza di e non è un numero razionale.");
  const value = base === "1/2" ? Rational.of(1, 2) : base === "1/3" ? Rational.of(1, 3) : Rational.of(base);
  return value.pow(exponent);
}

// ───────────────────────────── verifica: la formula esiste in un punto? ─────────────────────────────

const isLogarithm = (expr: Expr): boolean => expr.kind === "log" || (expr.kind === "fn" && expr.name === "ln");
const hasLogarithm = (expr: Expr): boolean => isLogarithm(expr) || children(expr).some(hasLogarithm);

/** Il segno di log_b(arg) − t in x = value, dal confronto esatto tra l'argomento e b^t (t intero). */
function logarithmOrder(expr: Expr, t: number, variable: string, value: Surd): number | null {
  if (expr.kind !== "log" && expr.kind !== "fn") return null;
  const argument = surdAt(expr.arg, variable, value);
  if (!argument || argument.sign() <= 0) return null;
  if (expr.kind === "fn") {
    // Con t ≠ 0 e^t non è algebrico, quindi non è mai uguale all'argomento: basta il confronto approssimato.
    return t === 0 ? argument.cmp(1) : Math.sign(argument.toNumber() - Math.exp(t));
  }
  const base = surdAt(expr.base, variable, value)?.toRational();
  if (!base) return null;
  const order = argument.cmp(base.pow(t));
  return base.cmp(1) > 0 ? order : -order;
}

/**
 * Il segno esatto dell'espressione in x = value; null dove non esiste. Legge espressioni algebriche, un
 * logaritmo di un'espressione algebrica, e la somma di un logaritmo (anche con il meno) e di un intero.
 */
function signAt(expr: Expr, variable: string, value: Surd): number | null {
  if (expr.kind === "root") {
    const inner = signAt(expr.arg, variable, value);
    return inner === null || inner < 0 ? null : inner;
  }
  if (!hasLogarithm(expr)) return surdAt(expr, variable, value)?.sign() ?? null;
  if (isLogarithm(expr)) return logarithmOrder(expr, 0, variable, value);
  if (expr.kind === "neg") {
    const inner = signAt(expr.arg, variable, value);
    return inner === null ? null : 0 - inner;
  }
  if (expr.kind === "add") {
    const constant = expr.terms.filter((term) => !hasLogarithm(term)).reduce((total, term) => total + evaluate(term), 0);
    const [term, ...others] = expr.terms.filter(hasLogarithm);
    if (term && others.length === 0 && Number.isInteger(constant)) {
      // c + log ⋛ 0 ⟺ log ⋛ −c;   c − log ⋛ 0 ⟺ c ⋛ log.
      if (isLogarithm(term)) return logarithmOrder(term, -constant, variable, value);
      if (term.kind === "neg" && isLogarithm(term.arg)) {
        const order = logarithmOrder(term.arg, constant, variable, value);
        return order === null ? null : 0 - order;
      }
    }
  }
  throw new EngineError("signAt: espressione con un logaritmo che non so confrontare con zero.");
}

/**
 * Vero se in x = value la formula dà un numero reale: ogni denominatore è diverso da zero, ogni
 * radicando (indice pari) maggiore o uguale a zero, ogni argomento di logaritmo positivo. Conti esatti.
 */
export function definedAt(expr: Expr, variable: string, value: Surd): boolean {
  if (!children(expr).every((child) => definedAt(child, variable, value))) return false;
  if (expr.kind === "div") return signAt(expr.den, variable, value) !== 0;
  if (expr.kind === "root" && expr.index % 2 === 0) return (signAt(expr.arg, variable, value) ?? -1) >= 0;
  if (isLogarithm(expr) && (expr.kind === "log" || expr.kind === "fn")) return signAt(expr.arg, variable, value) === 1;
  return true;
}

