// Calcolo combinatorio e probabilità classica per i generatori di V1.M13: fattoriali, disposizioni,
// combinazioni e permutazioni con ripetizione come interi esatti (number, piccoli), probabilità come
// Rational, e le risposte sbagliate previste di tipo numero (diverse dalla giusta e tra loro).
// Qui ci sono solo i conti «per formula»; le verifiche dei generatori contano per un'altra strada
// (elenco degli esiti, triangolo di Tartaglia, ricorsione sui gruppi).

import type { ErrorCode } from "../../errori";
import type { ExpectedWrong, RichText } from "../../esercizi";
import { num, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { distinctWrongExpressions } from "./wrong";

/** Una frazione esatta (o un intero). */
export const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** Il fattoriale n! di un naturale piccolo. */
export function factorialOf(n: number): number {
  let out = 1;
  for (let i = 2; i <= n; i++) out *= i;
  return out;
}

/** Il fattoriale esatto come BigInt, anche oltre 18! (per le verifiche). */
export function bigFactorial(n: number): bigint {
  let out = 1n;
  for (let i = 2n; i <= BigInt(n); i++) out *= i;
  return out;
}

/** Disposizioni semplici D(n, k) = n(n − 1)⋯(n − k + 1). */
export function dispositions(n: number, k: number): number {
  let out = 1;
  for (let i = 0; i < k; i++) out *= n - i;
  return out;
}

/** Combinazioni semplici C(n, k), coefficiente binomiale. */
export function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  return dispositions(n, k) / factorialOf(k);
}

/** Permutazioni con ripetizione: n! diviso il fattoriale di ogni gruppo. */
export function multinomial(groups: readonly number[]): number {
  let out = factorialOf(groups.reduce((s, g) => s + g, 0));
  for (const g of groups) out /= factorialOf(g);
  return out;
}

/** Il LaTeX di un numero esatto (interi, frazioni ridotte). */
export const latexOf = (r: Rational | number): string => toLatex(num(r));

/** Il LaTeX di una frazione scritta così com'è, senza ridurla (casi favorevoli su casi possibili). */
export const rawFrac = (n: number, d: number): string => `\\dfrac{${n}}{${d}}`;

/** «n/d = ridotta», oppure solo la frazione se è già ridotta. Contiene un «=»: va da sola, mai come addendo di una somma (lì rawFrac). */
export const fracChain = (n: number, d: number): string => {
  const reduced = R(n, d);
  return reduced.n === BigInt(n) && reduced.d === BigInt(d) ? latexOf(reduced) : `${rawFrac(n, d)} = ${latexOf(reduced)}`;
};

/** Un candidato di risposta sbagliata: null se per questi numeri l'errore non si può fare. */
export type NumberCandidate = { readonly error: ErrorCode; readonly value: Rational | null; readonly note?: RichText } | null;

/**
 * Le risposte sbagliate previste di tipo numero: diverse dalla giusta e tra loro, nell'ordine dato,
 * al più quattro (o `most`, se gli errori da riconoscere sono di più). Con `probability` si scartano i valori fuori da (0; 1): un'opzione con una
 * probabilità maggiore di 1, o uguale a 1 (l'evento certo), non è credibile.
 */
export function numberWrongs(right: Rational, candidates: readonly NumberCandidate[], probability: boolean, most = 4): ExpectedWrong<Expr>[] {
  const kept = candidates.filter((c): c is { error: ErrorCode; value: Rational; note?: RichText } => {
    if (c === null || c.value === null) return false;
    if (c.value.sign() <= 0) return false;
    return !probability || c.value.cmp(1) < 0;
  });
  return distinctWrongExpressions(
    num(right),
    kept.map((c) => ({ ...c, value: num(c.value) })),
  ).slice(0, most);
}

/** Vero se ogni numero (giusta e sbagliate) sta nei limiti: numeratore e denominatore. */
export function withinLimits(values: readonly Rational[], maxInteger: number, maxDenominator: number): boolean {
  return values.every((v) => v.abs().n <= BigInt(maxInteger) && v.d <= BigInt(maxDenominator));
}

/** Il valore Rational di una risposta numerica (solo numeri esatti, come li costruiscono questi generatori). */
export function rationalOf(expr: Expr): Rational | null {
  return expr.kind === "num" ? expr.value : null;
}

/** I coefficienti binomiali fino alla riga n con il triangolo di Tartaglia (somme, nessuna divisione): per le verifiche. */
export function pascalRow(n: number): number[] {
  let row = [1];
  for (let i = 1; i <= n; i++) {
    const next = [1];
    for (let j = 1; j < i; j++) next.push((row[j - 1] as number) + (row[j] as number));
    next.push(1);
    row = next;
  }
  return row;
}

/** Le file distinte di oggetti a gruppi, contate per ricorsione sul primo posto: per le verifiche. */
export function countArrangements(groups: readonly number[]): number {
  const memo = new Map<string, number>();
  const go = (g: readonly number[]): number => {
    if (g.every((x) => x === 0)) return 1;
    const key = g.join(",");
    const known = memo.get(key);
    if (known !== undefined) return known;
    let total = 0;
    g.forEach((x, i) => {
      if (x > 0) total += go(g.map((y, j) => (j === i ? y - 1 : y)));
    });
    memo.set(key, total);
    return total;
  };
  return go(groups);
}

/** Le sequenze di k elementi diversi tra 0, 1, …, n − 1 che passano la prova, contate una per una (verifiche del livello 4). */
export function countSequences(n: number, k: number, ok: (sequence: readonly number[]) => boolean): number {
  let count = 0;
  const sequence: number[] = [];
  const go = (): void => {
    if (sequence.length === k) {
      if (ok(sequence)) count++;
      return;
    }
    for (let x = 0; x < n; x++) {
      if (sequence.includes(x)) continue;
      sequence.push(x);
      go();
      sequence.pop();
    }
  };
  go();
  return count;
}

/** I gruppi (senza ordine) di k elementi tra 0, 1, …, n − 1 che passano la prova, uno per uno. */
export function countSubsets(n: number, k: number, ok: (chosen: readonly number[]) => boolean): number {
  let count = 0;
  const go = (from: number, chosen: readonly number[]): void => {
    if (chosen.length === k) {
      if (ok(chosen)) count++;
      return;
    }
    for (let x = from; x <= n - (k - chosen.length); x++) go(x + 1, [...chosen, x]);
  };
  go(0, []);
  return count;
}

/** Le file diverse di oggetti a gruppi uguali (`groups[g]` oggetti del tipo g) che passano la prova, una per una. */
export function countRows(groups: readonly number[], ok: (row: readonly number[]) => boolean): number {
  const left = [...groups];
  const total = groups.reduce((s, g) => s + g, 0);
  const row: number[] = [];
  let count = 0;
  const go = (): void => {
    if (row.length === total) {
      if (ok(row)) count++;
      return;
    }
    left.forEach((x, g) => {
      if (x === 0) return;
      left[g] = x - 1;
      row.push(g);
      go();
      row.pop();
      left[g] = x;
    });
  };
  go();
  return count;
}
