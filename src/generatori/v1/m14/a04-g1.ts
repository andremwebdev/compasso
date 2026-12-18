// V1.M14.A04.g1 — Varianza e deviazione standard (risposta: un numero).
//
// Costruzione all'indietro:
// - dati in un elenco (livello 1): si sceglie prima la media intera, poi gli scarti interi con somma zero;
//   i dati sono media più scarto;
// - dati in un elenco o in una tabella (livello 2): il numero dei dati ha i soli fattori 2 e 5, così media
//   e varianza sono decimali finiti;
// - deviazione standard: si sceglie prima σ, la varianza è σ²;
// - dati riassunti (livello 3): si danno n, la somma e la somma dei quadrati; per la deviazione standard
//   media e σ sono scelte come cateti di una terna pitagorica, così anche la radice della media dei
//   quadrati è intera e l'errore che la prende si può scrivere.
//
// Livello 1: varianza di 4-5 dati con media intera (dalla definizione); deviazione standard dalla varianza.
// Livello 2: varianza di 5 o 10 dati; varianza da una tabella delle frequenze (con T02). Il numero dei
//            dati è 5, 10, 20, 25 o 50: la varianza ha al più quattro cifre decimali.
// Livello 3: varianza da n, somma e somma dei quadrati; deviazione standard dagli stessi dati riassunti.
//
// Errori tipici, rifatti sui numeri:
//   STAT.VARIANZA_FORMULA      la media dei quadrati senza togliere il quadrato della media; i due termini
//                              scambiati (varianza negativa); la media al posto del suo quadrato; il
//                              quadrato della somma diviso per n invece del quadrato della media;
//   STAT.DEVIAZIONE_VARIANZA   la varianza al posto della deviazione standard e viceversa; il quadrato
//                              della varianza;
//   STAT.MEDIA_PONDERATA       nella tabella, la somma dei quadrati degli scarti divisa per il numero delle
//                              modalità invece che per il numero dei dati (o senza le frequenze).
//
// Verifica: per un'altra strada. Elenco e tabella: la varianza dalla definizione, con gli scarti dei dati
// scritti uno per uno. Dati riassunti: con n pari si costruiscono n dati (metà media + σ, metà media − σ)
// che hanno la stessa somma e la stessa somma dei quadrati, e se ne calcola la varianza dalla definizione.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, expand, frequencyTableLatex, meanOf, R, rationalOf, statExpr, statLatex, statWrongs, sumOf, varianceOf, withinLimits, type StatCandidate } from "../../comuni/statistics";

const CODE = "V1.M14.A04.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 100_000;
const MAX_DEN = 10_000;

const TABLES: readonly { readonly intro: (n: number) => string; readonly label: string; readonly lows: readonly number[] }[] = [
  { intro: (n) => `Si sono raccolti i voti di $${n}$ studenti in una verifica.`, label: "voto", lows: [3, 4, 5] },
  { intro: (n) => `Si è contato il numero di figli di $${n}$ famiglie.`, label: "figli", lows: [0] },
  { intro: (n) => `Si è chiesto a $${n}$ persone quanti libri hanno letto in un anno.`, label: "libri", lows: [0, 1] },
  { intro: (n) => `Si è registrato il numero di scarpe di $${n}$ ragazzi.`, label: "numero", lows: [37, 38] },
];

const LISTS: readonly ((n: number) => string)[] = [
  (n) => `Questi sono i punti segnati da un giocatore di basket in $${n}$ partite:`,
  (n) => `Queste sono le automobili passate davanti a una scuola in $${n}$ minuti, minuto per minuto:`,
  (n) => `Questi sono i messaggi ricevuti da una persona in $${n}$ ore, ora per ora:`,
  (n) => `Questi sono i pezzi difettosi trovati in $${n}$ scatole:`,
];

/** Terne pitagoriche (media, σ, radice della media dei quadrati). */
const TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [12, 9, 15], [8, 15, 17], [15, 8, 17], [12, 16, 20], [16, 12, 20], [7, 24, 25], [24, 7, 25], [15, 20, 25], [20, 15, 25],
];

type Model =
  | { readonly kind: "varList"; readonly ctx: number; readonly data: readonly number[] }
  | { readonly kind: "varTable"; readonly ctx: number; readonly values: readonly number[]; readonly freqs: readonly number[] }
  /** Deviazione standard data la varianza σ². */
  | { readonly kind: "sdFromVar"; readonly sigma: Rational }
  /** Dati riassunti: n, somma, somma dei quadrati; si chiede la varianza o (sd) la deviazione standard. */
  | { readonly kind: "varSummary" | "sdSummary"; readonly n: number; readonly sum: number; readonly squares: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function composition(rng: Rng_, n: number, k: number): number[] {
  const cuts = rng.sample(Array.from({ length: n - 1 }, (_, j) => j + 1), k - 1).sort((a, b) => a - b);
  return [...cuts, n].map((c, j) => c - (j === 0 ? 0 : (cuts[j - 1] ?? 0)));
}

/** Livello 1: media intera e scarti interi con somma zero (non tutti nulli). */
function listWithIntegerMean(rng: Rng_): Model {
  const n = rng.int(4, 5);
  const mean = rng.int(4, 12);
  for (;;) {
    const devs = Array.from({ length: n - 1 }, () => rng.int(-4, 4));
    const last = -devs.reduce((s, d) => s + d, 0);
    if (Math.abs(last) > 4 || [...devs, last].every((d) => d === 0)) continue;
    return { kind: "varList", ctx: rng.int(0, LISTS.length - 1), data: [...devs, last].map((d) => mean + d) };
  }
}

function listLevel2(rng: Rng_): Model {
  const n = rng.pick([5, 10] as const);
  const low = rng.int(0, 6);
  return { kind: "varList", ctx: rng.int(0, LISTS.length - 1), data: Array.from({ length: n }, () => low + rng.int(0, 6)) };
}

function varTable(rng: Rng_): Model {
  const ctx = rng.int(0, TABLES.length - 1);
  const k = rng.int(3, 5);
  const low = rng.pick((TABLES[ctx] ?? TABLES[0]!).lows);
  return { kind: "varTable", ctx, values: Array.from({ length: k }, (_, j) => low + j), freqs: composition(rng, rng.pick([10, 20, 50] as const), k) };
}

/** σ: un intero da 1 a 12 o un decimale con una cifra (0,5; 1,5; 0,3…). */
function sdFromVar(rng: Rng_): Model {
  return { kind: "sdFromVar", sigma: rng.bool(0.6) ? R(rng.int(1, 12)) : R(rng.intExcept(1, 29, [0, 10, 20]), 10) };
}

function varSummary(rng: Rng_): Model {
  const n = rng.pick([5, 10, 20, 25, 50] as const);
  const sum = rng.int(-n, 8 * n);
  // Somma dei quadrati maggiore di sum²/n, così la varianza è positiva.
  const min = Math.floor((sum * sum) / n) + 1;
  return { kind: "varSummary", n, sum, squares: min + rng.int(0, 6 * n) };
}

function sdSummary(rng: Rng_): Model {
  const n = rng.pick([8, 10, 20, 50] as const);
  const [mean, sigma] = rng.pick(TRIPLES);
  const sign = rng.bool(0.25) ? -1 : 1;
  return { kind: "sdSummary", n, sum: sign * mean * n, squares: n * (mean * mean + sigma * sigma) };
}

function buildLevel1(rng: Rng_): Model {
  return rng.int(0, 2) === 0 ? sdFromVar(rng) : listWithIntegerMean(rng);
}

function buildLevel2(rng: Rng_): Model {
  return rng.bool() ? listLevel2(rng) : varTable(rng);
}

function buildLevel3(rng: Rng_): Model {
  return rng.int(0, 2) === 0 ? sdSummary(rng) : varSummary(rng);
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (rightValue(model).sign() <= 0) continue;
    const wrong = wrongCandidates(model);
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits([rightValue(model), ...wrong.map((w) => w.value)], MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

/** La radice esatta di un razionale che è un quadrato perfetto, oppure null. */
function exactSqrt(r: Rational): Rational | null {
  if (r.sign() < 0) return null;
  const root = (b: bigint): bigint | null => {
    const s = BigInt(Math.round(Math.sqrt(Number(b))));
    return s * s === b ? s : null;
  };
  const n = root(r.n);
  const d = root(r.d);
  return n === null || d === null ? null : Rational.of(n, d);
}

const dataOf = (m: Extract<Model, { kind: "varList" | "varTable" }>): number[] => (m.kind === "varList" ? [...m.data] : expand(m.values, m.freqs));

/** n, media e media dei quadrati (dai dati o dal riassunto). */
function moments(m: Exclude<Model, { kind: "sdFromVar" }>): { n: number; mean: Rational; meanSq: Rational } {
  if ("sum" in m) return { n: m.n, mean: R(m.sum, m.n), meanSq: R(m.squares, m.n) };
  const data = dataOf(m);
  return { n: data.length, mean: meanOf(data), meanSq: sumOf(data.map((x) => x * x)).div(data.length) };
}

/** La varianza con la formula di T02: media dei quadrati meno quadrato della media. */
function variance(m: Exclude<Model, { kind: "sdFromVar" }>): Rational {
  const { mean, meanSq } = moments(m);
  return meanSq.sub(mean.pow(2));
}

function rightValue(m: Model): Rational {
  switch (m.kind) {
    case "sdFromVar":
      return m.sigma;
    case "varList":
    case "varTable":
    case "varSummary":
      return variance(m);
    case "sdSummary":
      return exactSqrt(variance(m)) ?? R(0);
  }
}

function wrongCandidates(m: Model): { error: ErrorCode; value: Rational }[] {
  const c: StatCandidate[] = [];
  switch (m.kind) {
    case "sdFromVar": {
      const v = m.sigma.pow(2);
      c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: v });
      c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: v.pow(2) });
      break;
    }
    case "varList":
    case "varTable":
    case "varSummary": {
      const { n, mean, meanSq } = moments(m);
      const v = variance(m);
      c.push({ error: "STAT.VARIANZA_FORMULA", value: meanSq });
      c.push({ error: "STAT.VARIANZA_FORMULA", value: mean.pow(2).sub(meanSq) });
      c.push({ error: "STAT.VARIANZA_FORMULA", value: meanSq.sub(mean) });
      if (m.kind === "varSummary") c.push({ error: "STAT.VARIANZA_FORMULA", value: meanSq.sub(R(m.sum * m.sum, n)) });
      if (m.kind === "varTable") {
        // Quadrati degli scarti pesati con le frequenze ma divisi per le k modalità, oppure senza pesi.
        const k = m.values.length;
        const squares = m.values.map((x, j) => R(x).sub(mean).pow(2).mul(m.freqs[j] ?? 0));
        c.push({ error: "STAT.MEDIA_PONDERATA", value: sumOf(squares).div(k) });
        c.push({ error: "STAT.MEDIA_PONDERATA", value: sumOf(m.values.map((x) => R(x).sub(mean).pow(2))).div(k) });
      }
      c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: exactSqrt(v) });
      break;
    }
    case "sdSummary": {
      const { meanSq } = moments(m);
      const v = variance(m);
      c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: v });
      c.push({ error: "STAT.VARIANZA_FORMULA", value: exactSqrt(meanSq) });
      c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: v.pow(2) });
      break;
    }
  }
  return statWrongs(rightValue(m), c, false);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come numero decimale o come frazione.";
const L = (r: Rational | number): string => statLatex(r);
/** Un numero tra parentesi se è negativo (dentro una formula, dopo un segno). */
const P = (r: Rational | number): string => (R(0).add(r).sign() < 0 ? `\\left(${L(r)}\\right)` : L(r));

function promptOf(m: Model): string {
  switch (m.kind) {
    case "varList":
      return `${(LISTS[m.ctx] ?? LISTS[0]!)(m.data.length)}\n\n${m.data.map((x) => `$${x}$`).join(", ")}.\n\nQual è la varianza? ${TAIL}`;
    case "varTable": {
      const t = TABLES[m.ctx] ?? TABLES[0]!;
      const n = m.freqs.reduce((s, f) => s + f, 0);
      return `${t.intro(n)} I dati sono riassunti in questa tabella delle frequenze:\n\n$$${frequencyTableLatex(t.label, m.values, m.freqs)}$$\n\nQual è la varianza? ${TAIL}`;
    }
    case "sdFromVar":
      return `Un insieme di dati ha varianza $${L(m.sigma.pow(2))}$. Qual è la sua deviazione standard? ${TAIL}`;
    case "varSummary":
    case "sdSummary": {
      const what = m.kind === "varSummary" ? `la varianza? ${TAIL}` : `la deviazione standard? ${TAIL}`;
      return `Di $${m.n}$ dati si sa che la loro somma è $${m.sum}$ e che la somma dei loro quadrati è $${m.squares}$. Qual è ${what}`;
    }
  }
}

function stepsOf(m: Model): SolutionStep[] {
  switch (m.kind) {
    case "sdFromVar": {
      const v = m.sigma.pow(2);
      return [step(`**Deviazione standard.** È la radice quadrata della varianza.`, `\\sigma = \\sqrt{${L(v)}} = ${L(m.sigma)}`)];
    }
    case "varList": {
      const { n, mean } = moments(m);
      const v = variance(m);
      if (mean.isInteger()) {
        const devs = m.data.map((x) => x - mean.toNumber());
        const sq = devs.map((d) => d * d);
        return [
          step(`**Media.**`, `\\bar x = \\dfrac{${m.data.join(" + ")}}{${n}} = \\dfrac{${m.data.reduce((s, x) => s + x, 0)}}{${n}} = ${L(mean)}`),
          step(`**Scarti dalla media.** Ogni dato meno $${L(mean)}$ (controllo: sommano $0$).`, devs.join(",\\ ")),
          step(`**Quadrati degli scarti.**`, `${sq.join(" + ")} = ${sq.reduce((s, x) => s + x, 0)}`),
          step(`**Varianza.** La media dei quadrati degli scarti.`, `\\sigma^2 = \\dfrac{${sq.reduce((s, x) => s + x, 0)}}{${n}} = ${L(v)}`),
        ];
      }
      return formulaSteps(m, m.data.map((x) => `${x}^2`).join(" + "), m.data.reduce((s, x) => s + x * x, 0));
    }
    case "varTable": {
      const parts = m.values.map((x, j) => `${x}^2 \\cdot ${m.freqs[j] ?? 0}`).join(" + ");
      const total = m.values.reduce((s, x, j) => s + x * x * (m.freqs[j] ?? 0), 0);
      const products = m.values.map((x, j) => x * (m.freqs[j] ?? 0));
      const { n, mean } = moments(m);
      return [
        step(`**Media.** Ogni valore per la sua frequenza, diviso per $n = ${n}$.`, `\\bar x = \\dfrac{${products.join(" + ")}}{${n}} = ${L(mean)}`),
        ...formulaSteps(m, parts, total),
      ];
    }
    case "varSummary":
    case "sdSummary": {
      const { n, mean, meanSq } = moments(m);
      const v = variance(m);
      const steps = [
        step(`**Media.** La somma divisa per il numero dei dati.`, `\\bar x = \\dfrac{${m.sum}}{${n}} = ${L(mean)}`),
        step(`**Media dei quadrati.** La somma dei quadrati divisa per $n$.`, `\\dfrac{${m.squares}}{${n}} = ${L(meanSq)}`),
        step(`**Varianza.** Media dei quadrati meno quadrato della media (teorema [[V1.M14.T02]]).`, `\\sigma^2 = ${L(meanSq)} - ${P(mean)}^2 = ${L(meanSq)} - ${L(mean.pow(2))} = ${L(v)}`),
      ];
      if (m.kind === "sdSummary") steps.push(step(`**Deviazione standard.** La radice della varianza.`, `\\sigma = \\sqrt{${L(v)}} = ${L(rightValue(m))}`));
      return steps;
    }
  }
}

/** Passaggi con T02, data la somma dei quadrati già scritta (dall'elenco o dalla tabella). */
function formulaSteps(m: Extract<Model, { kind: "varList" | "varTable" }>, squaresLatex: string, squaresTotal: number): SolutionStep[] {
  const { n, mean, meanSq } = moments(m);
  const v = variance(m);
  const steps: SolutionStep[] = [];
  if (m.kind === "varList") steps.push(step(`**Media.**`, `\\bar x = \\dfrac{${m.data.join(" + ")}}{${n}} = ${L(mean)}`));
  steps.push(step(`**Media dei quadrati.** ${m.kind === "varTable" ? "Ogni quadrato per la sua frequenza, poi" : "La somma dei quadrati dei dati,"} diviso per $n = ${n}$.`, `\\dfrac{${squaresLatex}}{${n}} = \\dfrac{${squaresTotal}}{${n}} = ${L(meanSq)}`));
  steps.push(step(`**Varianza.** Media dei quadrati meno quadrato della media (teorema [[V1.M14.T02]]).`, `\\sigma^2 = ${L(meanSq)} - ${P(mean)}^2 = ${L(meanSq)} - ${L(mean.pow(2))} = ${L(v)}`));
  return steps;
}

function hintsOf(m: Model): readonly [string, string] {
  switch (m.kind) {
    case "sdFromVar":
      return ["Che legame c'è tra varianza e deviazione standard?", "La deviazione standard è la radice quadrata della varianza."];
    case "varList":
      return ["Calcola prima la media.", "Varianza: media dei quadrati degli scarti, oppure media dei quadrati meno quadrato della media."];
    case "varTable":
      return ["Calcola prima la media, pesando ogni valore con la sua frequenza.", "Media dei quadrati (ogni quadrato per la sua frequenza, diviso per $n$) meno quadrato della media."];
    case "varSummary":
      return ["Dalla somma ricavi la media, dalla somma dei quadrati la media dei quadrati.", "$\\sigma^2 = \\dfrac{\\text{somma dei quadrati}}{n} - \\bar x^2$."];
    case "sdSummary":
      return ["Prima la varianza: dalla somma ricavi la media, dalla somma dei quadrati la media dei quadrati.", "$\\sigma^2 = \\dfrac{\\text{somma dei quadrati}}{n} - \\bar x^2$, poi la radice."];
  }
}

function draftOf(m: Model): ExerciseDraft {
  return { prompt: promptOf(m), answer: { kind: "number", correct: statExpr(rightValue(m)), wrong: asExpected(wrongCandidates(m)), mode: exact }, steps: stepsOf(m), hints: hintsOf(m) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const m = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null || answer.sign() <= 0) return false;
  switch (m.kind) {
    case "sdFromVar":
      return answer.pow(2).eq(m.sigma.pow(2));
    case "varList":
    case "varTable":
      return answer.eq(varianceOf(dataOf(m)));
    case "varSummary": {
      // n dati con la stessa somma e la stessa somma dei quadrati: n − 1 uguali a c e uno uguale a d.
      // Al posto di cercarli si controlla l'identità della definizione: n·σ² = Σx² − (Σx)²/n.
      return answer.mul(m.n).eq(R(m.squares).sub(R(m.sum * m.sum, m.n)));
    }
    case "sdSummary": {
      // Con n pari: metà dei dati media + σ, metà media − σ hanno la stessa somma e la stessa somma dei quadrati.
      if (m.n % 2 !== 0) return false;
      const mean = R(m.sum, m.n);
      const data = [...Array<Rational>(m.n / 2).fill(mean.add(answer)), ...Array<Rational>(m.n / 2).fill(mean.sub(answer))];
      return sumOf(data).eq(R(m.sum)) && sumOf(data.map((x) => x.pow(2))).eq(R(m.squares)) && varianceOf(data).eq(answer.pow(2));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A04",
  lesson: "V1.M14.L04",
  title: "Varianza e deviazione standard",
  levels: [1, 2, 3],
  errors: ["STAT.VARIANZA_FORMULA", "STAT.DEVIAZIONE_VARIANZA", "STAT.MEDIA_PONDERATA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
