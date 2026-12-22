// Affermazioni su uno o due numeri interi («$a + b$ è multiplo di $5$», «se $a$ è pari, allora $b$ è dispari»),
// per i quesiti «quale deduzione è corretta». Un'affermazione è un dato, non una frase: da qui si ricavano il
// testo, la verità, il controesempio e il conto da mostrare; `readClaim` fa la strada inversa, dal testo.
//
// La verità di «per ogni» non si scrive mai: `counterexample` prova i casi che rispettano l'ipotesi. Le
// affermazioni sono congruenze tra polinomi a coefficienti interi, quindi dipendono solo dai resti dei numeri
// modulo `periodOf`: provare un periodo intero (o la famiglia a = qk, b = pk per un periodo di k) è una
// dimostrazione, non un campione. L'unica eccezione è «$ca < db$»: sulla famiglia a = qk, b = pk il suo segno non
// dipende da k, altrove si usa solo quando un controesempio la smentisce.

import { gcd, lcm } from "./primes";

/** c · aⁱ · bʲ (con una lettera sola, n sta al posto di a). */
export interface Monomial {
  readonly c: number;
  readonly i: number;
  readonly j: number;
}

/** Una somma di monomi divisa per un naturale (di solito 1). */
export interface Quantity {
  readonly terms: readonly Monomial[];
  readonly den: number;
}

/** Le lettere del testo: un numero n, oppure due numeri a e b. */
export type Letters = "n" | "ab";

export type Claim =
  | { readonly k: "multiple"; readonly q: Quantity; readonly d: number; readonly yes: boolean }
  | { readonly k: "parity"; readonly q: Quantity; readonly even: boolean }
  | { readonly k: "rest"; readonly q: Quantity; readonly d: number; readonly r: number }
  | { readonly k: "less"; readonly small: Quantity; readonly large: Quantity }
  | { readonly k: "both" | "either" | "if"; readonly first: Claim; readonly second: Claim };

// ───────────────────────────── costruttori ─────────────────────────────

/** ca·a + cb·b + c0. */
export const linear = (ca: number, cb = 0, c0 = 0): Quantity => ({
  terms: [{ c: ca, i: 1, j: 0 }, { c: cb, i: 0, j: 1 }, { c: c0, i: 0, j: 0 }].filter((t) => t.c !== 0),
  den: 1,
});
/** Una somma di monomi [c, i, j]. */
export const poly = (...terms: readonly (readonly [c: number, i: number, j: number])[]): Quantity => ({ terms: terms.map(([c, i, j]) => ({ c, i, j })), den: 1 });
export const over = (q: Quantity, den: number): Quantity => ({ ...q, den });

export const A = linear(1);
export const B = linear(0, 1);
export const AB = poly([1, 1, 1]);

export const multiple = (q: Quantity, d: number): Claim => ({ k: "multiple", q, d, yes: true });
export const notMultiple = (q: Quantity, d: number): Claim => ({ k: "multiple", q, d, yes: false });
export const parity = (q: Quantity, even: boolean): Claim => ({ k: "parity", q, even });
export const rest = (q: Quantity, d: number, r: number): Claim => ({ k: "rest", q, d, r });
export const less = (small: Quantity, large: Quantity): Claim => ({ k: "less", small, large });
export const both = (first: Claim, second: Claim): Claim => ({ k: "both", first, second });
export const either = (first: Claim, second: Claim): Claim => ({ k: "either", first, second });
export const ifThen = (first: Claim, second: Claim): Claim => ({ k: "if", first, second });

// ───────────────────────────── verità ─────────────────────────────

/** Il numeratore della quantità per quei numeri. */
export function numeratorAt(q: Quantity, a: number, b: number): number {
  let sum = 0;
  for (const { c, i, j } of q.terms) {
    let product = c;
    for (let n = 0; n < i; n++) product *= a;
    for (let n = 0; n < j; n++) product *= b;
    sum += product;
  }
  return sum;
}

const residue = (value: number, d: number): number => ((value % d) + d) % d;

/** L'affermazione vale per quei numeri? Una frazione che non è intera non è né pari, né dispari, né multipla. */
export function holdsAt(claim: Claim, a: number, b: number): boolean {
  switch (claim.k) {
    case "multiple":
      return (residue(numeratorAt(claim.q, a, b), claim.d * claim.q.den) === 0) === claim.yes;
    case "parity": {
      const value = numeratorAt(claim.q, a, b);
      return residue(value, claim.q.den) === 0 && (residue(value / claim.q.den, 2) === 0) === claim.even;
    }
    case "rest": {
      const value = numeratorAt(claim.q, a, b);
      return residue(value, claim.q.den) === 0 && residue(value / claim.q.den, claim.d) === claim.r;
    }
    case "less":
      return numeratorAt(claim.small, a, b) * claim.large.den < numeratorAt(claim.large, a, b) * claim.small.den;
    case "both":
      return holdsAt(claim.first, a, b) && holdsAt(claim.second, a, b);
    case "either":
      return holdsAt(claim.first, a, b) || holdsAt(claim.second, a, b);
    case "if":
      return !holdsAt(claim.first, a, b) || holdsAt(claim.second, a, b);
  }
}

/** Il modulo da cui dipende l'affermazione: con gli stessi resti dà sempre la stessa verità. */
export function periodOf(claim: Claim): number {
  switch (claim.k) {
    case "multiple":
    case "rest":
      return claim.d * claim.q.den;
    case "parity":
      return 2 * claim.q.den;
    case "less":
      return 1;
    default:
      return lcm(periodOf(claim.first), periodOf(claim.second));
  }
}

/** Quello che si sa dei numeri. */
export interface IntegerHypothesis {
  readonly letters: Letters;
  /** L'ipotesi come affermazione (dipende dai resti); null se è una relazione esatta come 3a = 2b. */
  readonly claim: Claim | null;
  /** Per una relazione pa = qb: a = qk, b = pk. */
  readonly ratio?: { readonly a: number; readonly b: number };
}

type Point = readonly [a: number, b: number];

/** Il primo numero (o la prima coppia) con i resti da 1 a `period` che supera la prova, dai più piccoli; null se nessuno. */
function firstInGrid(letters: Letters, period: number, test: (a: number, b: number) => boolean): Point | null {
  for (let top = 1; top <= period; top++) {
    if (letters === "n") {
      if (test(top, 0)) return [top, 0];
      continue;
    }
    for (let low = 1; low < top; low++) {
      if (test(low, top)) return [low, top];
      if (test(top, low)) return [top, low];
    }
    if (test(top, top)) return [top, top];
  }
  return null;
}

/**
 * Il primo caso che rispetta l'ipotesi e supera la prova. Si provano tutti quelli che servono a decidere le
 * affermazioni di quel periodo: un periodo intero di resti, oppure un periodo intero di k.
 */
export function firstCase(hypothesis: IntegerHypothesis, period: number, test: (a: number, b: number) => boolean): Point | null {
  const { claim, ratio, letters } = hypothesis;
  if (ratio) {
    for (let k = 1; k <= period; k++) if (test(ratio.a * k, ratio.b * k)) return [ratio.a * k, ratio.b * k];
    return null;
  }
  return claim && firstInGrid(letters, lcm(period, periodOf(claim)), (a, b) => holdsAt(claim, a, b) && test(a, b));
}

/** Il caso più piccolo che rispetta l'ipotesi e smentisce l'affermazione; null se l'affermazione segue dall'ipotesi. */
export const counterexample = (hypothesis: IntegerHypothesis, claim: Claim): Point | null => firstCase(hypothesis, periodOf(claim), (a, b) => !holdsAt(claim, a, b));

/** Vero se «prima» comporta «dopo» per tutti i numeri. */
export const implies = (letters: Letters, before: Claim, after: Claim): boolean => counterexample({ letters, claim: before }, after) === null;

/** Vero se l'affermazione vale per tutti i numeri, qualunque sia l'ipotesi: come deduzione non dice niente. */
export const isAlwaysTrue = (letters: Letters, claim: Claim): boolean =>
  claim.k !== "less" && firstInGrid(letters, periodOf(claim), (a, b) => !holdsAt(claim, a, b)) === null;

// ───────────────────────────── testo ─────────────────────────────

const power = (letter: string, exponent: number): string => (exponent === 0 ? "" : exponent === 1 ? letter : `${letter}^{${exponent}}`);

/** Una somma scritta come su un quaderno: 2a + b, n^{2} − 1. */
function sumLatex(terms: readonly { readonly c: number; readonly letters: string }[]): string {
  return terms.map(({ c, letters }, index) => {
    const size = Math.abs(c) === 1 && letters !== "" ? letters : `${Math.abs(c)}${letters}`;
    return index === 0 ? `${c < 0 ? "-" : ""}${size}` : ` ${c < 0 ? "-" : "+"} ${size}`;
  }).join("") || "0";
}

export function quantityLatex(q: Quantity, letters: Letters): string {
  const [first, second] = letters === "n" ? ["n", ""] : ["a", "b"];
  const top = sumLatex(q.terms.map((t) => ({ c: t.c, letters: power(first, t.i) + power(second, t.j) })));
  return q.den === 1 ? top : `\\dfrac{${top}}{${q.den}}`;
}

/** Il predicato senza il soggetto: «è multiplo di $5$», «è dispari». */
function predicate(claim: Claim): string | null {
  switch (claim.k) {
    case "multiple":
      return `${claim.yes ? "" : "non "}è multiplo di $${claim.d}$`;
    case "parity":
      return claim.even ? "è pari" : "è dispari";
    default:
      return null;
  }
}

const subject = (claim: Claim, letters: Letters): string | null => (claim.k === "multiple" || claim.k === "parity" ? `$${quantityLatex(claim.q, letters)}$` : null);

export function claimText(claim: Claim, letters: Letters): string {
  switch (claim.k) {
    case "multiple":
    case "parity":
      return `${subject(claim, letters)} ${predicate(claim)}`;
    case "rest":
      return `$${quantityLatex(claim.q, letters)}$ diviso per $${claim.d}$ dà resto $${claim.r}$`;
    case "less":
      return `$${quantityLatex(claim.small, letters)} < ${quantityLatex(claim.large, letters)}$`;
    case "if":
      return `se ${claimText(claim.first, letters)}, allora ${claimText(claim.second, letters)}`;
    case "both":
    case "either": {
      const { first, second } = claim;
      const joint = claim.k === "both" ? "e" : "oppure";
      const sameSubject = subject(first, letters) !== null && subject(first, letters) === subject(second, letters);
      // «n è multiplo di 4 e di 6», «ab è pari ma non multiplo di 4», «n è multiplo di 4 oppure di 6».
      if (sameSubject && second.k === "multiple") {
        if (second.yes && first.k === "multiple" && first.yes) return `${claimText(first, letters)} ${joint} di $${second.d}$`;
        if (!second.yes && claim.k === "both") return `${claimText(first, letters)} ma non multiplo di $${second.d}$`;
      }
      // «a oppure b è dispari».
      if (claim.k === "either" && predicate(first) !== null && predicate(first) === predicate(second)) return `${subject(first, letters)} oppure ${subject(second, letters)} ${predicate(first)}`;
      return `${claimText(first, letters)} ${joint} ${claimText(second, letters)}`;
    }
  }
}

/** I numeri del caso: «$n = 24$», «$a = 4$ e $b = 6$». */
export const pointText = (letters: Letters, [a, b]: readonly [number, number]): string => (letters === "n" ? `$n = ${a}$` : `$a = ${a}$ e $b = ${b}$`);

const isLetter = (q: Quantity): boolean => q.den === 1 && q.terms.length === 1 && q.terms[0]?.c === 1 && q.terms[0].i + q.terms[0].j === 1;

/** Quanto vale davvero la quantità, detto con le parole dell'affermazione: «$a + b = 10$ è pari». */
export function factText(claim: Claim, letters: Letters, point: readonly [number, number]): string {
  const [a, b] = point;
  const shown = (q: Quantity): { text: string; value: number | null } => {
    const top = numeratorAt(q, a, b);
    if (isLetter(q)) return { text: `$${top}$`, value: top };
    const whole = residue(top, q.den) === 0;
    return { text: `$${quantityLatex(q, letters)} = ${whole ? top / q.den : `\\dfrac{${top}}{${q.den}}`}$`, value: whole ? top / q.den : null };
  };
  switch (claim.k) {
    case "multiple": {
      const { text, value } = shown(claim.q);
      return value === null ? `${text} non è un intero` : `${text} ${residue(value, claim.d) === 0 ? "è" : "non è"} multiplo di $${claim.d}$`;
    }
    case "parity": {
      const { text, value } = shown(claim.q);
      return value === null ? `${text} non è un intero` : `${text} è ${residue(value, 2) === 0 ? "pari" : "dispari"}`;
    }
    case "rest": {
      const { text, value } = shown(claim.q);
      return value === null ? `${text} non è un intero` : `${text} diviso per $${claim.d}$ dà resto $${residue(value, claim.d)}$`;
    }
    case "less":
      return `${shown(claim.small).text} ${holdsAt(claim, a, b) ? "è" : "non è"} minore di ${shown(claim.large).text}`;
    default: {
      // «a oppure b» vera: basta la parte che vale.
      if (claim.k === "either" && holdsAt(claim, a, b)) return factText(holdsAt(claim.first, a, b) ? claim.first : claim.second, letters, point);
      const [first, second] = [factText(claim.first, letters, point), factText(claim.second, letters, point)];
      return first === second ? first : `${first} e ${second}`;
    }
  }
}

// ───────────────────────────── dimostrazione con il parametro ─────────────────────────────

/** I numeri scritti con un parametro: a = a1·k + a0, b = b1·k + b0. */
export interface Parametric {
  readonly a: readonly [slope: number, constant: number];
  readonly b: readonly [slope: number, constant: number];
}

/** I coefficienti in k della quantità, dal termine noto in su (senza il denominatore). */
function inParameter(q: Quantity, family: Parametric): number[] {
  const times = (p: readonly number[], [m, c]: readonly [number, number]): number[] =>
    Array.from({ length: p.length + 1 }, (_, i) => (p[i] ?? 0) * c + (p[i - 1] ?? 0) * m);
  const total: number[] = [];
  for (const t of q.terms) {
    let product = [t.c];
    for (let n = 0; n < t.i; n++) product = times(product, family.a);
    for (let n = 0; n < t.j; n++) product = times(product, family.b);
    product.forEach((c, i) => (total[i] = (total[i] ?? 0) + c));
  }
  return total;
}

const parameterLatex = (coefficients: readonly number[]): string =>
  sumLatex(coefficients.map((c, i) => ({ c, letters: power("k", i) })).filter((t) => t.c !== 0).reverse());

/**
 * Perché l'affermazione vale per ogni k: la quantità scritta con k, con il divisore raccolto («$a + b = 5k$»,
 * «$n^2 = 144k^2 = 36 \cdot 4k^2$»). null se così non si vede: quell'affermazione non si propone come giusta.
 */
export function proofText(claim: Claim, letters: Letters, family: Parametric): string | null {
  /** q = d·(…) + r, se ogni termine con k è multiplo di d. */
  const split = (q: Quantity, d: number): { text: string; r: number } | null => {
    const coefficients = inParameter(q, family);
    if (coefficients.some((c) => c % q.den !== 0)) return null;
    const p = coefficients.map((c) => c / q.den);
    if (p.some((c, i) => i > 0 && c % d !== 0)) return null;
    const r = residue(p[0] ?? 0, d);
    const inner = p.map((c, i) => (i === 0 ? c - r : c) / d);
    const terms = inner.filter((c) => c !== 0).length;
    const factored = terms === 1 && /^k/.test(parameterLatex(inner)) ? `${d}${parameterLatex(inner)}` : `${d} \\cdot ${terms > 1 ? `\\left(${parameterLatex(inner)}\\right)` : parameterLatex(inner)}`;
    const chain = [quantityLatex(q, letters), parameterLatex(p), `${factored}${r === 0 ? "" : ` + ${r}`}`];
    return { text: `$${chain.filter((part, i) => part !== chain[i - 1]).join(" = ")}$`, r };
  };
  switch (claim.k) {
    case "multiple": {
      const s = split(claim.q, claim.d);
      if (!s) return null;
      return claim.yes ? `${s.text}, multiplo di $${claim.d}$ per ogni $k$` : `${s.text}: diviso per $${claim.d}$ dà sempre resto $${s.r}$, quindi non è mai multiplo di $${claim.d}$`;
    }
    case "parity": {
      const s = split(claim.q, 2);
      return s && `${s.text}, ${claim.even ? "pari" : "dispari"} per ogni $k$`;
    }
    case "rest": {
      const s = split(claim.q, claim.d);
      return s && `${s.text}: il resto è $${s.r}$ per ogni $k$`;
    }
    case "less":
      return `$${quantityLatex(claim.small, letters)} = ${parameterLatex(inParameter(claim.small, family))}$ e $${quantityLatex(claim.large, letters)} = ${parameterLatex(inParameter(claim.large, family))}$, con $k$ positivo`;
    case "either": {
      // Basta una delle due parti, se vale sempre.
      for (const part of [claim.first, claim.second]) {
        const hypothesis: IntegerHypothesis = { letters, claim: null, ratio: { a: family.a[0], b: family.b[0] } };
        if (family.a[1] === 0 && family.b[1] === 0 && counterexample(hypothesis, part) === null) return `${proofText(part, letters, family)}: basta una delle due`;
      }
      return null;
    }
    case "both": {
      const [first, second] = [proofText(claim.first, letters, family), proofText(claim.second, letters, family)];
      return first && second && `${first}; ${second}`;
    }
    case "if":
      return null;
  }
}

// ───────────────────────────── lettura dal testo ─────────────────────────────

function readQuantity(latex: string): Quantity | null {
  const fraction = /^\\dfrac\{(.+)\}\{(\d+)\}$/.exec(latex);
  if (fraction) {
    const top = readQuantity(fraction[1] ?? "");
    return top && over(top, Number(fraction[2]));
  }
  const terms: Monomial[] = [];
  for (const piece of latex.replace(/ - /g, " + -").split(" + ")) {
    const match = /^(-?)(\d*)(?:([an])(?:\^\{(\d+)\})?)?(?:b(?:\^\{(\d+)\})?)?$/.exec(piece);
    if (!match || piece === "" || piece === "-") return null;
    const c = (match[1] === "-" ? -1 : 1) * Number(match[2] || 1);
    terms.push({ c, i: match[3] ? Number(match[4] ?? 1) : 0, j: piece.includes("b") ? Number(match[5] ?? 1) : 0 });
  }
  return { terms, den: 1 };
}

/** Rilegge un'affermazione dal testo mostrato; null se la frase non è una di quelle di `claimText`. */
export function readClaim(text: string): Claim | null {
  const pair = (k: "both" | "either" | "if", first: string, second: string): Claim | null => {
    const [one, two] = [readClaim(first), readClaim(second)];
    return one && two && { k, first: one, second: two };
  };
  const implication = /^se (.+), allora (.+)$/.exec(text);
  if (implication) return pair("if", implication[1] ?? "", implication[2] ?? "");
  const sameSubject = /^(\$[^$]+\$) (è multiplo di \$\d+\$|è pari) (e|oppure|ma non multiplo) di \$(\d+)\$$/.exec(text);
  if (sameSubject) {
    const [, who = "", what = "", joint, d = ""] = sameSubject;
    return pair(joint === "oppure" ? "either" : "both", `${who} ${what}`, `${who} ${joint === "ma non multiplo" ? "non " : ""}è multiplo di $${d}$`);
  }
  const twoSubjects = /^(\$[^$]+\$) oppure (\$[^$]+\$) ([^$]+(?:\$\d+\$)?)$/.exec(text);
  if (twoSubjects) return pair("either", `${twoSubjects[1]} ${twoSubjects[3]}`, `${twoSubjects[2]} ${twoSubjects[3]}`);
  for (const [k, joint] of [["either", " oppure "], ["both", " e "]] as const) {
    const at = text.indexOf(joint);
    if (at >= 0) return pair(k, text.slice(0, at), text.slice(at + joint.length));
  }
  const comparison = /^\$([^$<]+) < ([^$<]+)\$$/.exec(text);
  if (comparison) {
    const [small, large] = [readQuantity(comparison[1] ?? ""), readQuantity(comparison[2] ?? "")];
    return small && large && less(small, large);
  }
  const simple = /^\$([^$]+)\$ (.+)$/.exec(text);
  const q = simple && readQuantity(simple[1] ?? "");
  if (!simple || !q) return null;
  const what = simple[2] ?? "";
  if (what === "è pari" || what === "è dispari") return parity(q, what === "è pari");
  const divisor = /^(non )?è multiplo di \$(\d+)\$$/.exec(what);
  if (divisor) return divisor[1] ? notMultiple(q, Number(divisor[2])) : multiple(q, Number(divisor[2]));
  const remainder = /^diviso per \$(\d+)\$ dà resto \$(\d+)\$$/.exec(what);
  return remainder && rest(q, Number(remainder[1]), Number(remainder[2]));
}

/** I divisori di n diversi da 1 e da n. */
export const properDivisors = (n: number): number[] => Array.from({ length: Math.max(n - 2, 0) }, (_, i) => i + 2).filter((d) => n % d === 0);
export { gcd, lcm };
