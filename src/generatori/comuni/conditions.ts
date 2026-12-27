// Condizioni su un numero (naturale n o reale x) per i generatori di logica di V1.M01: implicazioni,
// condizioni necessarie e sufficienti, contronominali.
//
// `implicationPair` costruisce all'indietro due condizioni con «forte ⇒ debole» vera e il viceversa
// falso. Ogni condizione ha il suo testo, la sua negazione già scritta («$n$ non è multiplo di $6$»,
// «$x \le 3$») e la prova `holds`; `checkImplication` decide le implicazioni provando i numeri uno per uno.

import type { GeneratorContext } from "../../esercizi";

type Rng_ = GeneratorContext["rng"];

export interface Condition {
  /** Il testo, con le formule tra $…$: «$n$ è multiplo di $6$». */
  readonly text: string;
  /** Il testo della negazione: «$n$ non è multiplo di $6$». */
  readonly negated: string;
  readonly holds: (value: number) => boolean;
}

export type Domain = "natural" | "real";

/** Due condizioni con «strong ⇒ weak» vera e «weak ⇒ strong» falsa. */
export interface ImplicationPair {
  readonly domain: Domain;
  readonly strong: Condition;
  readonly weak: Condition;
}

const multiple = (k: number): Condition => ({
  text: `$n$ è multiplo di $${k}$`,
  negated: `$n$ non è multiplo di $${k}$`,
  holds: (n) => n % k === 0,
});
const notMultiple = (k: number): Condition => ({ text: multiple(k).negated, negated: multiple(k).text, holds: (n) => n % k !== 0 });
const even: Condition = { text: "$n$ è pari", negated: "$n$ è dispari", holds: (n) => n % 2 === 0 };
const odd: Condition = { text: even.negated, negated: even.text, holds: (n) => n % 2 === 1 };
const greater = (a: number, letter: "n" | "x"): Condition => ({ text: `$${letter} > ${a}$`, negated: `$${letter} \\le ${a}$`, holds: (v) => v > a });
const lastDigitZero: Condition = { text: "l'ultima cifra di $n$ è $0$", negated: "l'ultima cifra di $n$ non è $0$", holds: (n) => n % 10 === 0 };
const lastTwoZero: Condition = { text: "le ultime due cifre di $n$ sono $00$", negated: "le ultime due cifre di $n$ non sono $00$", holds: (n) => n % 100 === 0 };
const squareGreater = (a: number): Condition => ({ text: `$x^2 > ${a * a}$`, negated: `$x^2 \\le ${a * a}$`, holds: (x) => x * x > a * a });
const squareLess = (a: number): Condition => ({ text: `$x^2 < ${a * a}$`, negated: `$x^2 \\ge ${a * a}$`, holds: (x) => x * x < a * a });
const less = (a: number): Condition => ({ text: `$x < ${a}$`, negated: `$x \\ge ${a}$`, holds: (x) => x < a });
const equal = (a: number): Condition => ({ text: `$x = ${a}$`, negated: `$x \\ne ${a}$`, holds: (x) => x === a });
const squareEqual = (a: number): Condition => ({ text: `$x^2 = ${a * a}$`, negated: `$x^2 \\ne ${a * a}$`, holds: (x) => x * x === a * a });

export type PairFamily = "multiples" | "even" | "thresholds" | "digits" | "squares" | "negated";

/** Due condizioni della famiglia scelta, con strong ⇒ weak vera e il viceversa falso. */
export function implicationPair(rng: Rng_, family: PairFamily): ImplicationPair {
  switch (family) {
    case "multiples": {
      const k = rng.int(2, 12);
      return { domain: "natural", strong: multiple(k * rng.int(2, 6)), weak: multiple(k) };
    }
    case "even":
      return { domain: "natural", strong: multiple(2 * rng.int(2, 12)), weak: even };
    case "thresholds": {
      const b = rng.int(0, 30);
      return { domain: "natural", strong: greater(b + rng.int(1, 20), "n"), weak: greater(b, "n") };
    }
    case "digits":
      if (rng.int(1, 3) === 1) return { domain: "natural", strong: lastDigitZero, weak: rng.pick([multiple(5), multiple(2), even]) };
      return { domain: "natural", strong: lastTwoZero, weak: multiple(rng.pick([4, 5, 10, 20, 25, 50])) };
    case "squares":
      return squaresPair(rng);
    case "negated": {
      if (rng.bool()) return { domain: "natural", strong: odd, weak: notMultiple(2 * rng.int(2, 9)) };
      const k = rng.int(2, 9);
      return { domain: "natural", strong: notMultiple(k), weak: notMultiple(k * rng.int(2, 5)) };
    }
  }
}

const prime: Condition = {
  text: "$n$ è un numero primo",
  negated: "$n$ non è un numero primo",
  holds: (n) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) }, (_, i) => i + 1).every((d) => d === 1 || n % d !== 0),
};
const square: Condition = { text: "$n$ è un quadrato perfetto", negated: "$n$ non è un quadrato perfetto", holds: (n) => Number.isInteger(Math.sqrt(n)) };
const isOdd: Condition = { text: "$n$ è dispari", negated: "$n$ non è dispari", holds: (n) => n % 2 === 1 };
const isEven: Condition = { text: "$n$ è pari", negated: "$n$ non è pari", holds: (n) => n % 2 === 0 };
const above = (a: number): Condition => ({ text: `$n$ è maggiore di $${a}$`, negated: `$n$ non è maggiore di $${a}$`, holds: (n) => n > a });
const below = (a: number): Condition => ({ text: `$n$ è minore di $${a}$`, negated: `$n$ non è minore di $${a}$`, holds: (n) => n < a });
const lastDigit = (d: number): Condition => ({ text: `l'ultima cifra di $n$ è $${d}$`, negated: `l'ultima cifra di $n$ non è $${d}$`, holds: (n) => n % 10 === d });

/**
 * Due condizioni su un naturale che non valgono mai insieme: «n è multiplo di 10» e «n è dispari». Se è vera una, l'altra è
 * falsa, quindi le frasi con una parte negata («è multiplo di 10 solo se non è dispari») sono vere (docs/controllo, D02-01).
 */
export function exclusivePair(rng: Rng_): readonly [Condition, Condition] {
  const pair = ((): readonly [Condition, Condition] => {
    switch (rng.pick(["parity", "prime", "square", "order", "digit"] as const)) {
      case "parity":
        return [multiple(rng.pick([4, 6, 8, 10, 12, 14, 16, 18, 20])), isOdd];
      case "prime":
        return [multiple(rng.pick([4, 6, 8, 9, 10, 12, 15, 21, 25])), prime];
      case "square":
        return [square, prime];
      case "order": {
        const b = rng.int(5, 40);
        return [above(b + rng.int(3, 20)), below(b)];
      }
      case "digit": {
        const d = rng.int(0, 9);
        return [lastDigit(d), d % 2 === 0 ? isOdd : isEven];
      }
    }
  })();
  return rng.bool() ? pair : [pair[1], pair[0]];
}

function squaresPair(rng: Rng_): ImplicationPair {
  const a = rng.int(1, 9);
  switch (rng.pick(["greater", "less", "equal"] as const)) {
    case "greater":
      return { domain: "real", strong: greater(a, "x"), weak: squareGreater(a) };
    case "less":
      return { domain: "real", strong: squareLess(a), weak: less(a) };
    case "equal":
      return { domain: "real", strong: equal(rng.bool() ? a : -a), weak: squareEqual(a) };
  }
}

/** Due condizioni con lo stesso verdetto nei due versi: equivalenti, oppure nessuna delle due comporta l'altra. */
export interface ConditionPair {
  readonly domain: Domain;
  readonly first: Condition;
  readonly second: Condition;
}

const natural = (first: Condition, second: Condition): ConditionPair => ({ domain: "natural", first, second });
const real = (first: Condition, second: Condition): ConditionPair => ({ domain: "real", first, second });
/** Coppie di numeri primi tra loro: multiplo di tutti e due vuol dire multiplo del prodotto. */
const COPRIME = [[2, 3], [3, 4], [2, 5], [3, 5], [2, 7], [4, 5], [2, 9], [3, 7], [5, 6], [3, 8], [2, 11], [4, 7], [5, 9]] as const;
const multipleOfBoth = (p: number, q: number): Condition => ({ text: `$n$ è multiplo di $${p}$ e di $${q}$`, negated: `$n$ non è multiplo di tutti e due, $${p}$ e $${q}$`, holds: (n) => n % p === 0 && n % q === 0 });
const atLeastNatural = (a: number): Condition => ({ text: `$n \\ge ${a}$`, negated: `$n < ${a}$`, holds: (n) => n >= a });
const lastDigitZeroFive: Condition = { text: "l'ultima cifra di $n$ è $0$ oppure $5$", negated: "l'ultima cifra di $n$ non è né $0$ né $5$", holds: (n) => n % 5 === 0 };
const oddSquare: Condition = { text: "$n^2$ è dispari", negated: "$n^2$ è pari", holds: (n) => (n * n) % 2 === 1 };

/** Due condizioni equivalenti: vera l'una quando è vera l'altra («se e solo se»). */
export function equivalentPair(rng: Rng_, level: 1 | 2 | 3): ConditionPair {
  if (level === 1) {
    const [p, q] = rng.pick(COPRIME);
    return rng.bool(0.8) ? natural(multiple(p * q), multipleOfBoth(p, q)) : rng.bool() ? natural(multiple(10), lastDigitZero) : natural(even, multiple(2));
  }
  if (level === 2) {
    const a = rng.int(3, 40);
    return rng.bool(0.6) ? natural(greater(a, "n"), atLeastNatural(a + 1)) : rng.pick([natural(multiple(10), lastDigitZero), natural(multiple(100), lastTwoZero), natural(multiple(5), lastDigitZeroFive)]);
  }
  const a = rng.int(1, 9);
  const beyond: Condition = { text: `$x < -${a}$ oppure $x > ${a}$`, negated: `$-${a} \\le x \\le ${a}$`, holds: (x) => x < -a || x > a };
  const between: Condition = { text: `$-${a} < x < ${a}$`, negated: `$x \\le -${a}$ oppure $x \\ge ${a}$`, holds: (x) => -a < x && x < a };
  const either: Condition = { text: `$x = ${a}$ oppure $x = -${a}$`, negated: `$x \\ne ${a}$ e $x \\ne -${a}$`, holds: (x) => Math.abs(x) === a };
  return rng.pick([real(squareGreater(a), beyond), real(squareLess(a), between), real(squareEqual(a), either), real(squareEqual(a), either), natural(odd, oddSquare)]);
}

/** Due condizioni di cui nessuna comporta l'altra. */
export function unrelatedPair(rng: Rng_, level: 1 | 2 | 3): ConditionPair {
  if (level === 1) {
    for (;;) {
      const [p, q] = [rng.int(2, 15), rng.int(2, 15)];
      if (p % q !== 0 && q % p !== 0) return natural(multiple(p), multiple(q));
    }
  }
  if (level === 2) {
    // La soglia non è più piccola del multiplo: così il controesempio più semplice non è lo zero.
    const k = rng.int(2, 12);
    return natural(greater(rng.int(k, 30), "n"), multiple(k));
  }
  const [a, b] = [rng.int(2, 9), rng.int(1, 9)];
  return rng.bool() ? real(less(b), squareGreater(a)) : real(greater(-b, "x"), squareGreater(a));
}

/** Il nome del numero nel testo: «un numero naturale $n$», «un numero reale $x$». */
export const domainText = (domain: Domain): string => (domain === "natural" ? "un numero naturale $n$" : "un numero reale $x$");

/** I numeri su cui si provano le condizioni: naturali fino a 3000, reali a quarti tra −30 e 30. */
function samples(domain: Domain): number[] {
  if (domain === "natural") return Array.from({ length: 3001 }, (_, i) => i);
  return Array.from({ length: 241 }, (_, i) => -30 + i / 4);
}

/** Vero se, per ogni numero provato, «a» vera comporta «b» vera. */
export function checkImplication(domain: Domain, a: (v: number) => boolean, b: (v: number) => boolean): boolean {
  return samples(domain).every((v) => !a(v) || b(v));
}
