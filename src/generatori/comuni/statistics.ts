// Statistica descrittiva per i generatori di V1.M14: numeri esatti mostrati come decimali finiti
// quando lo sono (6,2; 0,35) e come frazioni altrimenti, tabelle delle frequenze in LaTeX, elenchi
// di dati, e le risposte sbagliate previste di tipo numero (diverse dalla giusta e tra loro).
// Qui ci sono i conti «per formula»; le verifiche dei generatori rifanno i conti per un'altra strada
// (dati scritti uno per uno, scarti, ordinamento).

import type { ErrorCode } from "../../errori";
import type { ExpectedWrong, RichText } from "../../esercizi";
import { decimal, num, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";

/** Una frazione esatta (o un intero). */
export const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** Cifre dopo la virgola di un decimale finito, oppure null se il numero è periodico. */
export function decimalDigits(r: Rational): number | null {
  let d = r.d;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives++;
  }
  return d === 1n ? Math.max(twos, fives) : null;
}

/** Il numero come espressione: intero, decimale finito (con la virgola) o frazione. */
export function statExpr(r: Rational): Expr {
  if (r.isInteger()) return num(r);
  const digits = decimalDigits(r);
  return digits === null ? num(r) : decimal(r.toDecimalString(digits));
}

/** Il LaTeX di un numero: 6{,}2, \dfrac{20}{3}, 7. */
export const statLatex = (r: Rational | number): string => toLatex(statExpr(typeof r === "number" ? R(r) : r));

/** Un candidato di risposta sbagliata: null se per questi numeri l'errore non si può fare. */
export type StatCandidate = { readonly error: ErrorCode; readonly value: Rational | null; readonly note?: RichText } | null;

/**
 * Le risposte sbagliate previste: diverse dalla giusta e tra loro, nell'ordine dato, al più quattro (o `most`).
 * Con `positive` si scartano i valori minori o uguali a zero (frequenze, conteggi, deviazioni).
 */
export function statWrongs(right: Rational, candidates: readonly StatCandidate[], positive: boolean, most = 4): { error: ErrorCode; value: Rational; note?: RichText }[] {
  const kept: { error: ErrorCode; value: Rational; note?: RichText }[] = [];
  for (const c of candidates) {
    if (c === null || c.value === null) continue;
    if (positive && c.value.sign() <= 0) continue;
    if (c.value.eq(right) || kept.some((k) => k.value.eq(c.value as Rational))) continue;
    kept.push({ ...c, value: c.value });
  }
  return kept.slice(0, most);
}

/** Le risposte sbagliate come espressioni, mostrate come decimali dove possibile. */
export const asExpected = (wrongs: readonly { error: ErrorCode; value: Rational; note?: RichText }[], wrap: (r: Rational) => Expr = statExpr): ExpectedWrong<Expr>[] =>
  wrongs.map((w) => ({ ...w, value: wrap(w.value) }));

/**
 * La frequenza relativa al posto della percentuale, o il contrario (docs/controllo, D04-04). `asked` è quella chiesta:
 * la risposta giusta si divide o si moltiplica per 100.
 */
export const relativeForPercent = (right: Rational, asked: "relative" | "percent"): StatCandidate => ({
  error: "STAT.FREQUENZA_RELATIVA",
  value: asked === "percent" ? right.div(100) : right.mul(100),
  note: asked === "percent"
    ? "Questa è la frequenza **relativa**, un numero tra $0$ e $1$. La domanda chiede la percentuale: è la relativa moltiplicata per $100$."
    : "Questa è la **percentuale**. La domanda chiede la frequenza relativa, un numero tra $0$ e $1$: la frequenza divisa per il numero dei dati, senza moltiplicare per $100$.",
});

/** Vero se ogni numero sta nei limiti: numeratore e denominatore. */
export function withinLimits(values: readonly Rational[], maxInteger: number, maxDenominator: number): boolean {
  return values.every((v) => v.abs().n <= BigInt(maxInteger) && v.d <= BigInt(maxDenominator));
}

/** Il valore Rational di una risposta numerica (numeri esatti, interi, decimali o frazioni). */
export function rationalOf(expr: Expr): Rational | null {
  return expr.kind === "num" ? expr.value : null;
}

/**
 * Una tabella delle frequenze in orizzontale (sta su un telefono fino a sette modalità):
 * nella prima riga le modalità, nella seconda le frequenze. Le etichette sono testo senza accenti.
 */
export function frequencyTableLatex(label: string, values: readonly (number | string)[], freqs: readonly (number | string)[], freqLabel = "f"): string {
  const cell = (v: number | string): string => (typeof v === "number" ? statLatex(v) : v);
  return `\\begin{array}{c|${"c".repeat(values.length)}} \\text{${label}} & ${values.map(cell).join(" & ")} \\\\ \\hline ${freqLabel} & ${freqs.map(cell).join(" & ")} \\end{array}`;
}

/** Un elenco di dati in LaTeX, separati da virgole: 6,\ 7,\ 5. */
export const dataListLatex = (values: readonly (number | Rational)[]): string => values.map((v) => statLatex(v)).join(",\\ ");

/** I dati scritti uno per uno da una tabella (valore ripetuto tante volte quanto la sua frequenza). */
export function expand(values: readonly number[], freqs: readonly number[]): number[] {
  const out: number[] = [];
  values.forEach((v, i) => {
    for (let j = 0; j < (freqs[i] ?? 0); j++) out.push(v);
  });
  return out;
}

/** Somma di numeri esatti. */
export const sumOf = (values: readonly (number | Rational)[]): Rational => values.reduce<Rational>((s, v) => s.add(v), R(0));

/** Media aritmetica dei dati scritti uno per uno. */
export const meanOf = (data: readonly (number | Rational)[]): Rational => sumOf(data).div(data.length);

/** Varianza dalla definizione: media dei quadrati degli scarti (per le verifiche). */
export function varianceOf(data: readonly (number | Rational)[]): Rational {
  const m = meanOf(data);
  return sumOf(data.map((x) => R(0).add(x).sub(m).pow(2))).div(data.length);
}

/** Mediana dei dati: li ordina e prende il centro (per le verifiche). */
export function medianOf(data: readonly number[]): Rational {
  const sorted = [...data].sort((a, b) => a - b);
  const n = sorted.length;
  if (n % 2 === 1) return R(sorted[(n - 1) / 2] ?? 0);
  return R((sorted[n / 2 - 1] ?? 0) + (sorted[n / 2] ?? 0), 2);
}

/** Massimo comun divisore di due naturali. */
export function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}
