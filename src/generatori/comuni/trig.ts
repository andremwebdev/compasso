// Strumenti comuni ai generatori di goniometria e trigonometria (V1.M10): angoli come multipli
// razionali di π, scritti in radianti o in gradi, e valori esatti di seno, coseno e tangente negli
// angoli notevoli (multipli di 30° e di 45°), come numeri con le radici (Surd).

import { surdToExpr } from "../../motore/algebra/expand";
import { degrees, div, fn, mul, neg, num, pi, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { Surd } from "../../motore/numbers/surd";

/** Le tre funzioni goniometriche. */
export type TrigFunction = "sin" | "cos" | "tan";

/** Un angolo come multiplo razionale di π: 1/6 è π/6, cioè 30°. */
export type Angle = Rational;

/** L'angolo r·π in radianti, scritto come su un quaderno: π/6, 5π/6, 2π, −π/3, 0. */
export function radians(r: Angle): Expr {
  if (r.isZero()) return num(0);
  if (r.sign() < 0) return neg(radians(r.neg()));
  const top = Number(r.n);
  const bottom = Number(r.d);
  const numerator = top === 1 ? pi : mul(top, pi);
  return bottom === 1 ? numerator : div(numerator, bottom);
}

/** La misura in gradi dell'angolo r·π (un razionale: 30, 22,5…). */
export const degreeValue = (r: Angle): Rational => r.mul(180);

/** L'angolo r·π in gradi, scritto 30° oppure −45° (la misura deve essere intera). */
export function degreesExpr(r: Angle): Expr {
  const d = degreeValue(r);
  if (!d.isInteger()) throw new Error(`degreesExpr: ${d.toString()} non è intero.`);
  return d.sign() < 0 ? neg(degrees(num(d.neg()))) : degrees(num(d));
}

/** L'angolo nella sua unità: in gradi oppure in radianti. */
export const angleExpr = (r: Angle, inDegrees: boolean): Expr => (inDegrees ? degreesExpr(r) : radians(r));

/** L'angolo equivalente in [0; 2π), cioè r ridotto in [0; 2). */
export function reduceTurn(r: Angle): Angle {
  const turns = Math.floor(r.div(2).toNumber());
  return r.sub(2 * turns);
}

/** Vero se l'angolo è un multiplo di 30° o di 45°: seno e coseno hanno un valore esatto in tabella. */
export function isNotable(r: Angle): boolean {
  const d = degreeValue(reduceTurn(r));
  return d.isInteger() && (d.toInteger() % 30 === 0 || d.toInteger() % 45 === 0);
}

const SQRT2_2 = Surd.sqrt(2).div(2);
const SQRT3_2 = Surd.sqrt(3).div(2);

/** Il seno degli angoli del primo quadrante, in gradi interi. */
function firstQuadrantSine(d: number): Surd {
  switch (d) {
    case 0:
      return Surd.ZERO;
    case 30:
      return Surd.from(Rational.of(1, 2));
    case 45:
      return SQRT2_2;
    case 60:
      return SQRT3_2;
    case 90:
      return Surd.ONE;
    default:
      throw new Error(`firstQuadrantSine: ${d}° non è notevole.`);
  }
}

/** Il seno esatto di un angolo notevole, con le simmetrie dei quattro quadranti. */
function exactSine(r: Angle): Surd {
  const d = degreeValue(reduceTurn(r)).toInteger();
  if (d <= 90) return firstQuadrantSine(d);
  if (d <= 180) return firstQuadrantSine(180 - d);
  if (d <= 270) return firstQuadrantSine(d - 180).neg();
  return firstQuadrantSine(360 - d).neg();
}

/** Il valore esatto di sin, cos o tan in un angolo notevole; null dove la tangente non esiste. */
export function exactTrig(f: TrigFunction, r: Angle): Surd | null {
  if (!isNotable(r)) throw new Error(`exactTrig: l'angolo ${r.toString()}π non è notevole.`);
  switch (f) {
    case "sin":
      return exactSine(r);
    case "cos":
      return exactSine(r.add(Rational.of(1, 2)));
    case "tan": {
      const c = exactSine(r.add(Rational.of(1, 2)));
      return c.isZero() ? null : exactSine(r).div(c);
    }
  }
}

/** Il quadrante di un angolo (1-4), oppure 0 se il lato finale sta su un asse. */
export function quadrant(r: Angle): 0 | 1 | 2 | 3 | 4 {
  const q = reduceTurn(r).mul(2);
  if (q.isInteger()) return 0;
  return (Math.floor(q.toNumber()) + 1) as 1 | 2 | 3 | 4;
}

/** Il numero con le radici come espressione pulita: √3/2, −√2/2, 2√2/3. */
export const surdExpr = (value: Surd): Expr => surdToExpr(value);

/** Il LaTeX di un numero con le radici. */
export const surdLatex = (value: Surd): string => toLatex(surdToExpr(value));

/** sin, cos o tan di un argomento. */
export const trigOf = (f: TrigFunction, argument: Expr): Expr => fn(f, argument);

/** Il nome a parole della funzione, per i testi. */
export const trigName = (f: TrigFunction): string => (f === "sin" ? "seno" : f === "cos" ? "coseno" : "tangente");

/**
 * Vero se tutti gli interi scritti nell'espressione (numeratori, denominatori, radicandi) sono al più
 * `max`: serve a scartare alla fonte gli esercizi con numeri poco puliti (REGOLE.md, «Numeri sotto
 * controllo alla fonte»).
 */
export function smallNumbers(expr: Expr, max: number): boolean {
  return (toLatex(expr).match(/\d+/g) ?? []).every((digits) => Number(digits) <= max);
}
