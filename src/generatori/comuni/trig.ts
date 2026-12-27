// Strumenti comuni ai generatori di goniometria e trigonometria (V1.M10): angoli come multipli
// razionali di π, scritti in radianti o in gradi, e valori esatti di seno, coseno e tangente negli
// angoli notevoli (multipli di 30° e di 45°), come numeri con le radici (Surd).

import type { ExpectedWrong } from "../../esercizi";
import { surdToExpr } from "../../motore/algebra/expand";
import { degrees, div, evaluate, fn, mul, neg, num, pi, some, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { Surd } from "../../motore/numbers/surd";
import { points, type SolutionSet } from "../../motore/sets";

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

// ───────────────────────────── equazioni scritte termine per termine ─────────────────────────────

/** Un termine c·monomio, con il segno davanti (tranne il primo). */
function trigTerm(coefficient: Surd, monomial: string, first: boolean): string {
  if (coefficient.isZero()) return "";
  const negative = coefficient.sign() < 0;
  const abs = negative ? coefficient.neg() : coefficient;
  const one = abs.isRational() && abs.toRational().eq(1);
  const body = monomial === "" ? surdLatex(abs) : one ? monomial : `${needsParens(abs) ? `\\left(${surdLatex(abs)}\\right)` : surdLatex(abs)}${monomial}`;
  if (first) return `${negative ? "-" : ""}${body}`;
  return ` ${negative ? "-" : "+"} ${body}`;
}

const needsParens = (value: Surd): boolean => surdLatex(value).includes("+") || surdLatex(value).includes("-");

/** Somma di termini (coefficiente, monomio), come 2\sin^{2} x - \sin x - 1; i termini con coefficiente zero non si scrivono. */
export function trigSum(terms: readonly (readonly [Surd, string])[]): string {
  let out = "";
  for (const [c, m] of terms) out += trigTerm(c, m, out === "");
  return out === "" ? "0" : out;
}

/**
 * Un'equazione (o disequazione) di secondo grado in t = sin x o t = cos x, con zeri t₁ e t₂, scritta con
 * cos 2x: «cos 2x + 3 sin x» e il numero a destra. `flipped` dice che, per tornare a 2(t − t₁)(t − t₂),
 * i segni sono cambiati (con il seno, perché cos 2x = 1 − 2sin²x). null se i coefficienti non sono interi.
 */
export function doubleAngleWriting(f: "sin" | "cos", t1: Rational, t2: Rational): { readonly left: string; readonly right: Rational; readonly linear: Rational; readonly flipped: boolean } | null {
  const b = t1.add(t2).mul(-2);
  const c = t1.mul(t2).mul(2);
  if (!b.isInteger() || !c.isInteger()) return null;
  // Seno: 2t² + bt + c = (1 − cos 2x) + b sin x + c. Coseno: (1 + cos 2x) + b cos x + c.
  const flipped = f === "sin";
  const linear = flipped ? b.neg() : b;
  const right = flipped ? c.add(1) : c.add(1).neg();
  return { left: trigSum([[Surd.ONE, "\\cos 2x"], [Surd.from(linear), `\\${f} x`]]), right, linear, flipped };
}

/** Gli angoli base + k·period (tutto in multipli di π) da `from` compreso a `to`, in ordine e senza doppioni. */
export function anglesBetween(families: readonly { readonly base: Angle; readonly period: Rational }[], from: Rational, to: Rational, toIncluded = false): Angle[] {
  const found: Angle[] = [];
  for (const { base, period } of families) {
    let value = base.sub(period.mul(Math.floor(base.sub(from).div(period).toNumber())));
    while (value.cmp(from) < 0) value = value.add(period);
    for (; value.cmp(to) < 0 || (toIncluded && value.eq(to)); value = value.add(period)) {
      const angle = value;
      if (!found.some((other) => other.eq(angle))) found.push(angle);
    }
  }
  return found.sort((p, q) => p.cmp(q));
}

/** La somma di angoli in multipli di π. */
export const sumOfAngles = (angles: readonly Angle[]): Rational => angles.reduce((sum, angle) => sum.add(angle), Rational.of(0));

/** Un numero diverso da zero senza π: tra le somme di angoli notevoli non è mai quella giusta (docs/controllo, D03-25). */
export const withoutPi = (value: Expr): boolean => !some(value, (node) => node.kind === "const" && node.name === "pi") && Math.abs(evaluate(value)) > 1e-9;

/**
 * Le soluzioni di un giro solo, senza «+ 2kπ»: l'errore più comune delle equazioni goniometriche (docs/controllo,
 * D03-19). Si riconoscono le basi come sono scritte (±π/3), portate nel primo periodo (π/3 e 5π/3), e tutte quelle
 * tra 0 e 2π.
 */
export function withoutPeriod(bases: readonly Angle[], period: Rational): ExpectedWrong<SolutionSet>[] {
  const mod = (value: Rational): Rational => value.sub(period.mul(Math.floor(value.div(period).toNumber())));
  const oneTurn = anglesBetween(bases.map((base) => ({ base, period })), Rational.of(0), Rational.of(2));
  const seen = new Set<string>();
  const out: ExpectedWrong<SolutionSet>[] = [];
  for (const list of [bases, bases.map(mod), oneTurn]) {
    const key = [...new Set(list.map((angle) => angle.toString()))].sort().join(",");
    if (key === "" || seen.has(key)) continue;
    seen.add(key);
    out.push({ error: "TRIG.PERIODICITA", value: points(...list.map(radians)) });
  }
  return out;
}

// ───────────────────────────── passaggi delle equazioni elementari ─────────────────────────────

const PRINCIPAL: Readonly<Record<TrigFunction, readonly Angle[]>> = {
  sin: [[-1, 2], [-1, 3], [-1, 4], [-1, 6], [0, 1], [1, 6], [1, 4], [1, 3], [1, 2]].map(([n, d]) => Rational.of(n as number, d as number)),
  cos: [[0, 1], [1, 6], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [5, 6], [1, 1]].map(([n, d]) => Rational.of(n as number, d as number)),
  tan: [[-1, 3], [-1, 4], [-1, 6], [0, 1], [1, 6], [1, 4], [1, 3]].map(([n, d]) => Rational.of(n as number, d as number)),
};

/** L'angolo notevole di f con quel valore (quello dell'arcoseno, dell'arcocoseno, dell'arcotangente); null se non c'è. */
export const principalAngle = (f: TrigFunction, value: Surd): Angle | null => PRINCIPAL[f].find((r) => exactTrig(f, r)?.eq(value)) ?? null;

const angle = (r: Angle): string => toLatex(radians(r));
const inBrackets = (r: Angle): string => (r.sign() < 0 ? `\\left(${angle(r)}\\right)` : angle(r));

/** k volte il periodo: 2kπ, kπ, \frac{2k\pi}{3}. */
export function periodLatex(period: Rational): string {
  const top = period.n === 1n ? "k\\pi" : `${period.n}k\\pi`;
  return period.d === 1n ? top : `\\frac{${top}}{${period.d}}`;
}

/** Gli angoli di un giro (o di mezzo, con il periodo π) in cui f vale `value`, con la frase che dice da dove vengono. */
export function elementaryAngles(f: TrigFunction, value: Surd): { readonly bases: readonly Angle[]; readonly period: Rational; readonly why: string } | null {
  const alpha = principalAngle(f, value);
  if (alpha === null) return null;
  const [half, turn] = [Rational.of(1), Rational.of(2)];
  if (f === "tan") return { bases: [alpha], period: half, why: `l'angolo notevole è $${angle(alpha)}$, e la tangente si ripete ogni $\\pi$` };
  const name = f === "sin" ? "seno" : "coseno";
  if (value.isZero()) return { bases: [f === "sin" ? Rational.of(0) : Rational.of(1, 2)], period: half, why: `il ${name} vale $0$ in ${f === "sin" ? "$0$ e in $\\pi$" : "$\\frac{\\pi}{2}$ e in $\\frac{3\\pi}{2}$"}, cioè ogni mezzo giro` };
  if (value.isRational() && value.toRational().abs().eq(1)) return { bases: [alpha], period: turn, why: `il ${name} vale $${surdLatex(value)}$ una volta sola in un giro, in $${angle(alpha)}$` };
  const second = f === "sin" ? half.sub(alpha) : alpha.neg();
  return {
    bases: [alpha, second],
    period: turn,
    why: `l'angolo notevole è $${angle(alpha)}$, e il ${name} vale lo stesso in ${f === "sin" ? `$\\pi - ${inBrackets(alpha)} = ${angle(second)}$` : `$${angle(second)}$`}`,
  };
}

/**
 * I passaggi di un'equazione elementare f(bx + φ) = v: prima gli angoli dell'argomento, poi la x. Sono i conti in cui
 * nascono gli errori (la seconda famiglia persa, il segno di φ): prima si vedeva solo il risultato (docs/controllo, D03-24).
 */
export function elementaryWork(f: TrigFunction, value: Surd, b = 1, shift: Angle = Rational.of(0)): string {
  const X = b === 1 ? "x" : `${b}x`;
  const plain = b === 1 && shift.isZero();
  const u = shift.isZero() ? X : `${X} ${shift.sign() > 0 ? "+" : "-"} ${angle(shift.abs())}`;
  const found = elementaryAngles(f, value);
  const equation = `$\\${f} ${shift.isZero() ? X : `\\left(${u}\\right)`} = ${surdLatex(value)}$`;
  if (!found) return equation;
  const list = (left: string, bases: readonly Angle[], period: Rational): string => bases.map((base) => `$${left} = ${base.isZero() ? "" : `${angle(base)} + `}${periodLatex(period)}$`).join(" oppure ");
  const inX = found.bases.map((base) => base.sub(shift).div(b));
  const moves = [shift.isZero() ? "" : `${shift.sign() > 0 ? "togliendo" : "aggiungendo"} $${angle(shift.abs())}$`, b === 1 ? "" : `dividendo tutto per $${b}$`].filter((move) => move !== "").join(" e poi ");
  return `${equation}: ${found.why}. Quindi ${list(u, found.bases, found.period)}${plain ? "" : `; ${moves}, ${list("x", inX, found.period.div(b))}`}.`;
}
