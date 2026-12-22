// Esponenziali «a basi miste», che diventano di secondo grado in t = bˣ solo dopo aver riscritto due
// potenze: 4ˣ − 2ˣ⁺¹ − 8, 3²ˣ⁺¹ − 2·3ˣ⁺¹ − 9, (1/4)ˣ − (1/2)ˣ⁻¹ − 8. Le usano il livello 4 delle equazioni
// (V1.M09.A02) e delle disequazioni (V1.M09.A07). Si costruiscono all'indietro, dai due valori di t.

import { surdToExpr } from "../../motore/algebra/expand";
import { upoly } from "../../motore/algebra/upoly";
import type { GeneratorContext } from "../../esercizi";
import { frac, log, num, pow, sym, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { Surd } from "../../motore/numbers/surd";
import { step } from "./equations";
import { quadraticZeros } from "./inequalities";
import { linear, sum, times } from "./writing";

const x = sym("x");
const t = sym("t");

/** L·(t − t₁)(t − t₂) con t = bˣ, b = a oppure 1/a; il termine in t si scrive −c·b^(x ± h), con c·aʰ = L(t₁ + t₂). */
export interface MixedPowers {
  readonly a: number;
  /** Vero se la base è 1/a. */
  readonly inverse: boolean;
  /** I due valori di t: ± potenze di a, il primo positivo. */
  readonly t1: number;
  readonly t2: number;
  /** Come è scritto il quadrato: (a²)ˣ, a²ˣ oppure a²ˣ⁺¹ (che vale a·t², con 1/a: (1/a)²ˣ⁻¹). */
  readonly square: "base" | "exponent" | "shifted";
  /** Lo spostamento dell'esponente nel termine di primo grado: b^(x + h), con 1/a b^(x − h). */
  readonly h: number;
}

/** La base b. */
export const mixedBase = (m: Pick<MixedPowers, "a" | "inverse">): Expr => (m.inverse ? frac(1, m.a) : num(m.a));
/** Il coefficiente di t²: 1, oppure a se il quadrato è scritto a²ˣ⁺¹. */
export const mixedLead = (m: MixedPowers): number => (m.square === "shifted" ? m.a : 1);
/** Il coefficiente c del termine −c·b^(x ± h). */
const mixedCoefficient = (m: MixedPowers): number => (mixedLead(m) * (m.t1 + m.t2)) / m.a ** m.h;
const shiftOf = (m: MixedPowers, h: number): number => (m.inverse ? -h : h);

/** Il primo membro com'è nel testo. */
export function mixedLeft(m: MixedPowers): Expr {
  const square = m.square === "base" ? pow(m.inverse ? frac(1, m.a * m.a) : num(m.a * m.a), x) : pow(mixedBase(m), linear(2, m.square === "shifted" ? shiftOf(m, 1) : 0));
  return sum(square, times(-mixedCoefficient(m), pow(mixedBase(m), linear(1, shiftOf(m, m.h)))), num(mixedLead(m) * m.t1 * m.t2));
}

/** Il trinomio in t. */
export const mixedTrinomial = (m: MixedPowers): Expr =>
  sum(times(mixedLead(m), pow(t, 2)), times(-mixedLead(m) * (m.t1 + m.t2), t), num(mixedLead(m) * m.t1 * m.t2));

/** Estrae i numeri: `signs` sono i segni ammessi per t₂. Con t₂ < 0 la soluzione di «= 0» è una sola. */
export function drawMixed(rng: GeneratorContext["rng"], signs: readonly (1 | -1)[]): MixedPowers {
  const a = rng.pick([2, 2, 2, 3, 3, 5]);
  const inverse = rng.bool(0.3);
  const square = rng.pick(["base", "base", "exponent", "shifted"] as const);
  const sign = rng.pick(signs);
  for (;;) {
    const lead = square === "shifted" ? a : 1;
    const [j1, j2] = rng.sample(square === "shifted" ? [0, 1, 2, 3] : [1, 2, 3, 4], 2) as [number, number];
    const [t1, t2] = [a ** j1, sign * a ** j2];
    const middle = lead * (t1 + t2);
    // Tutte le potenze di a escono dal coefficiente: 2ˣ⁺³, non 2·2ˣ⁺².
    let h = 0;
    while (middle % a ** (h + 1) === 0) h += 1;
    if ((sign < 0 && j2 === 0) || h === 0 || Math.abs(lead * t1 * t2) > 140 || Math.abs(middle / a ** h) > 15) continue;
    return { a, inverse, t1, t2, square, h };
  }
}

/** L'esponente intero j con a^j = |v|, null se non c'è. */
export function wholeExponent(a: number, v: Rational): number | null {
  for (let j = -8; j <= 8; j++) if (Rational.of(a).pow(j).eq(v)) return j;
  return null;
}

/** La soluzione di bˣ = v: un intero, oppure log_b v; null se v ≤ 0 o se dentro il logaritmo c'è un numero oltre `max`. */
export function solveBase(m: Pick<MixedPowers, "a" | "inverse">, v: Surd, max = 140): Expr | null {
  if (v.sign() <= 0) return null;
  if (v.isRational()) {
    const j = wholeExponent(m.a, v.toRational());
    if (j !== null) return num(m.inverse ? -j : j);
  }
  const tidy = v.terms.every(([radicand, c]) => radicand <= BigInt(max) && c.abs().cmp(40) <= 0 && c.d <= 12n);
  return tidy ? log(mixedBase(m), surdToExpr(v)) : null;
}

/** I valori di t di chi scrive b^(x ± h) = bˣ + b^(± h) (ALG.ESPONENZIALE_SOMMA): zeri di L·t² − c·t − c·aʰ + L·t₁t₂. */
export function splitExponentialZeros(m: MixedPowers): Surd[] {
  const [L, c] = [mixedLead(m), mixedCoefficient(m)];
  return quadraticZeros(upoly(-c * m.a ** m.h + L * m.t1 * m.t2, -c, L));
}

/** Il valore di t di chi scrive (b²)ˣ = b²·bˣ (CALC.PROPRIETA_POTENZE): b²·t − (t₁ + t₂)·t + t₁t₂ = 0; null se la t sparisce. */
export function squareAsProductZero(m: MixedPowers): Surd | null {
  const coefficient = (m.inverse ? Rational.of(1, m.a * m.a) : Rational.of(m.a * m.a)).sub(m.t1 + m.t2);
  return coefficient.isZero() ? null : Surd.from(Rational.of(-m.t1 * m.t2).div(coefficient));
}

/** I due passaggi fino al trinomio in t: riscrivere le potenze, sostituire. `closing` è «= 0» o «< 0». */
export function mixedSteps(m: MixedPowers, closing: string): { readonly text: string }[] {
  const b = toLatex(mixedBase(m));
  const bx = toLatex(pow(mixedBase(m), x));
  const quadratic = `${m.inverse ? `\\left[${bx}\\right]` : `\\left(${bx}\\right)`}^{2}`;
  const squareLatex = toLatex(m.square === "base" ? pow(m.inverse ? frac(1, m.a * m.a) : num(m.a * m.a), x) : pow(mixedBase(m), linear(2, m.square === "shifted" ? shiftOf(m, 1) : 0)));
  const shifted = toLatex(pow(mixedBase(m), linear(1, shiftOf(m, m.h))));
  const factor = m.a ** m.h;
  return [
    step(`**Una sola potenza.** Scrivi tutto con $${bx}$. Il quadrato: $${squareLatex} = ${m.square === "shifted" ? `${m.a} \\cdot ` : ""}${quadratic}$. L'altro termine: sommare all'esponente vuol dire **moltiplicare** la potenza, $${shifted} = ${m.inverse ? `\\left(${b}\\right)` : b}^{${shiftOf(m, m.h)}} \\cdot ${bx} = ${factor} \\cdot ${bx}$.`),
    step(`**Sostituisci** $t = ${bx}$, con $t > 0$:`, `${toLatex(mixedTrinomial(m))} ${closing}`),
  ];
}
