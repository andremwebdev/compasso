// V1.M14.A03.g1 — Media, moda e mediana (risposta: un numero).
//
// Costruzione all'indietro: si sceglie prima la forma dei dati (una tabella delle frequenze o un elenco
// disordinato) con i numeri che rendono la risposta pulita e gli errori tutti diversi:
// - media da una tabella: il numero dei dati ha i soli fattori 2 e 5, così la media è un decimale finito;
// - mediana da una tabella: n pari e la frequenza cumulata di una modalità uguale a n/2, così i due dati
//   centrali sono diversi e l'errore «un solo valore centrale» si vede;
// - mediana da un elenco: i dati si mescolano dopo averli scelti;
// - moda: una sola frequenza massima.
//
// Livello 1: media da una tabella con 3-4 modalità; mediana di 5-7 dati disordinati; moda da una tabella.
// Livello 2: media da una tabella con 4-5 modalità; mediana di 6-8 dati (n pari); mediana da una tabella.
// Livello 3: mediana da una tabella con 5-6 modalità e 30-60 dati; media con le frequenze percentuali
//            come pesi; mediana di 8-10 temperature, anche negative.
//
// Errori tipici, rifatti sui numeri:
//   STAT.MEDIA_PONDERATA     media delle modalità senza pesi; somma dei prodotti divisa per il numero
//                            delle modalità invece che per il numero dei dati;
//   STAT.MEDIANA             valore centrale dei dati non ordinati;
//   STAT.MEDIANA_PARI        con n pari uno solo dei due valori centrali;
//   STAT.MODA_FREQUENZA      la frequenza massima al posto della moda;
//   STAT.INDICE_SCAMBIATO    un altro indice di posizione (media, mediana o moda) al posto di quello chiesto.
//
// Verifica: per un'altra strada, sui dati scritti uno per uno: la media come punto di equilibrio (la
// somma degli scarti dalla risposta è zero), la mediana trovando i dati ai posti centrali contando, senza
// ordinare, la moda contando le ripetizioni di ogni valore.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, expand, frequencyTableLatex, meanOf, medianOf, R, rationalOf, statExpr, statLatex, statWrongs, sumOf, withinLimits, type StatCandidate } from "../../comuni/statistics";

const CODE = "V1.M14.A03.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 10_000;
const MAX_DEN = 1_000;

/** Tabelle: che cosa si conta e su chi. */
const TABLES: readonly { readonly intro: (n: number) => string; readonly percent: string; readonly label: string; readonly lows: readonly number[]; readonly step: number }[] = [
  { intro: (n) => `Si sono raccolti i voti di $${n}$ studenti in una verifica.`, percent: "Si sono raccolti i voti di tutti gli studenti di una scuola in una verifica comune.", label: "voto", lows: [3, 4, 5], step: 1 },
  { intro: (n) => `Si è contato il numero di figli di $${n}$ famiglie.`, percent: "Si è contato il numero di figli delle famiglie di un paese.", label: "figli", lows: [0], step: 1 },
  { intro: (n) => `Si è chiesto a $${n}$ persone quanti libri hanno letto in un anno.`, percent: "Si è chiesto agli abitanti di una città quanti libri hanno letto in un anno.", label: "libri", lows: [0, 1], step: 1 },
  { intro: (n) => `Si è registrato il numero di scarpe di $${n}$ ragazzi.`, percent: "Si è registrato il numero di scarpe dei ragazzi di una scuola.", label: "numero", lows: [37, 38], step: 1 },
  { intro: (n) => `Si sono contati i minuti di ritardo di $${n}$ treni.`, percent: "Si sono contati i minuti di ritardo dei treni di una linea in un mese.", label: "minuti", lows: [0, 5], step: 5 },
];

/** Elenchi: che cosa sono i dati (le temperature solo al livello 3, anche negative). */
const LISTS: readonly { readonly intro: (n: number) => string; readonly min: number; readonly max: number }[] = [
  { intro: (n) => `Questi sono i punteggi di $${n}$ ragazzi in una gara:`, min: 3, max: 30 },
  { intro: (n) => `Queste sono le età di $${n}$ persone in una sala d'attesa:`, min: 15, max: 80 },
  { intro: (n) => `Questi sono i minuti impiegati da $${n}$ studenti per finire un compito:`, min: 10, max: 60 },
];
const TEMPERATURES = { intro: (n: number) => `Queste sono le temperature minime, in gradi Celsius, registrate in una città in $${n}$ giorni:`, min: -8, max: 9 };

type Model =
  | { readonly kind: "meanTable" | "medianTable" | "modeTable"; readonly ctx: number; readonly values: readonly number[]; readonly freqs: readonly number[] }
  /** Media con le frequenze percentuali (che sommano 100) come pesi. */
  | { readonly kind: "meanPercent"; readonly ctx: number; readonly values: readonly number[]; readonly freqs: readonly number[] }
  /** Mediana di dati in un elenco disordinato; ctx = −1 per le temperature. */
  | { readonly kind: "medianList"; readonly ctx: number; readonly data: readonly number[] };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Una scomposizione di n in k parti positive, scelte con k − 1 tagli distinti. */
function composition(rng: Rng_, n: number, k: number): number[] {
  const cuts = rng.sample(Array.from({ length: n - 1 }, (_, j) => j + 1), k - 1).sort((a, b) => a - b);
  return [...cuts, n].map((c, j) => c - (j === 0 ? 0 : (cuts[j - 1] ?? 0)));
}

function valuesOf(rng: Rng_, ctx: number, k: number): number[] {
  const t = TABLES[ctx] ?? TABLES[0]!;
  const low = rng.pick(t.lows);
  return Array.from({ length: k }, (_, j) => low + j * t.step);
}

function table(rng: Rng_, kind: "meanTable" | "modeTable", ns: readonly number[], kMin: number, kMax: number): Model {
  const ctx = rng.int(0, TABLES.length - 1);
  const k = rng.int(kMin, kMax);
  return { kind, ctx, values: valuesOf(rng, ctx, k), freqs: composition(rng, rng.pick(ns), k) };
}

/** Tabella con n pari e una frequenza cumulata uguale a n/2: i due dati centrali sono in modalità vicine. */
function medianTable(rng: Rng_, ns: readonly number[], kMin: number, kMax: number): Model {
  const ctx = rng.int(0, TABLES.length - 1);
  const k = rng.int(kMin, kMax);
  const n = rng.pick(ns);
  const left = rng.int(1, k - 1);
  return { kind: "medianTable", ctx, values: valuesOf(rng, ctx, k), freqs: [...composition(rng, n / 2, left), ...composition(rng, n / 2, k - left)] };
}

function meanPercent(rng: Rng_): Model {
  const ctx = rng.int(0, TABLES.length - 1);
  const k = rng.int(4, 5);
  // Percentuali multiple di 5: sommano 100.
  return { kind: "meanPercent", ctx, values: valuesOf(rng, ctx, k), freqs: composition(rng, 20, k).map((p) => 5 * p) };
}

function medianList(rng: Rng_, n: number, temperatures: boolean): Model {
  const ctx = temperatures ? -1 : rng.int(0, LISTS.length - 1);
  const range = temperatures ? TEMPERATURES : (LISTS[ctx] ?? LISTS[0]!);
  // Dati scelti con ripetizioni possibili, poi mescolati: l'elenco è disordinato.
  const data = Array.from({ length: n }, () => rng.int(range.min, range.max));
  return { kind: "medianList", ctx, data };
}

function buildLevel1(rng: Rng_): Model {
  const form = rng.pick(["mean", "median", "mode"] as const);
  switch (form) {
    case "mean":
      return table(rng, "meanTable", [10, 20], 3, 4);
    case "median":
      return medianList(rng, rng.pick([5, 7] as const), false);
    case "mode":
      return table(rng, "modeTable", [20, 25, 40], 4, 5);
  }
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["mean", "list", "table"] as const);
  switch (form) {
    case "mean":
      return table(rng, "meanTable", [20, 25, 40, 50], 4, 5);
    case "list":
      return medianList(rng, rng.pick([6, 8] as const), false);
    case "table":
      return medianTable(rng, [20, 24, 30], 4, 5);
  }
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["table", "percent", "temperatures"] as const);
  switch (form) {
    case "table":
      return medianTable(rng, [30, 36, 40, 50, 60], 5, 6);
    case "percent":
      return meanPercent(rng);
    case "temperatures":
      return medianList(rng, rng.pick([8, 9, 10] as const), true);
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (!acceptable(model)) continue;
    const wrong = wrongCandidates(model);
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits([rightValue(model), ...wrong.map((w) => w.value)], MAX_INT, MAX_DEN)) return model;
  }
}

/** Condizioni sui dati: moda unica dove serve; elenco davvero disordinato. */
function acceptable(m: Model): boolean {
  if (m.kind !== "medianList" && modeOf(m) === null) return false;
  if (m.kind === "medianList") {
    const sorted = [...m.data].sort((a, b) => a - b);
    if (m.data.every((x, j) => x === sorted[j]) || m.data.every((x, j) => x === sorted[sorted.length - 1 - j])) return false;
  }
  return true;
}

// ───────────────────────────── i conti ─────────────────────────────

/** I dati scritti uno per uno (dalla tabella, o l'elenco). Per le percentuali, 100 dati «virtuali». */
const dataOf = (m: Model): number[] => (m.kind === "medianList" ? [...m.data] : expand(m.values, m.freqs));

/** La moda, se è unica (null altrimenti). */
function modeOf(m: Model): number | null {
  const data = dataOf(m);
  const counts = new Map<number, number>();
  for (const x of data) counts.set(x, (counts.get(x) ?? 0) + 1);
  const max = Math.max(...counts.values());
  const modes = [...counts.entries()].filter(([, c]) => c === max).map(([x]) => x);
  return modes.length === 1 ? (modes[0] ?? null) : null;
}

const meanValue = (m: Model): Rational => meanOf(dataOf(m));
const medianValue = (m: Model): Rational => medianOf(dataOf(m));
const sorted = (m: Model): number[] => dataOf(m).sort((a, b) => a - b);

function rightValue(m: Model): Rational {
  switch (m.kind) {
    case "meanTable":
    case "meanPercent":
      return meanValue(m);
    case "medianTable":
    case "medianList":
      return medianValue(m);
    case "modeTable":
      return R(modeOf(m) ?? 0);
  }
}

/** La moda come candidato di risposta sbagliata (null se non è unica). */
const modeCandidate = (m: Model): Rational | null => {
  const mode = modeOf(m);
  return mode === null ? null : R(mode);
};

function wrongCandidates(m: Model): { error: ErrorCode; value: Rational }[] {
  const c: StatCandidate[] = [];
  switch (m.kind) {
    case "meanTable":
    case "meanPercent": {
      const k = m.values.length;
      const products = sumOf(m.values.map((v, j) => v * (m.freqs[j] ?? 0)));
      c.push({ error: "STAT.MEDIA_PONDERATA", value: sumOf(m.values).div(k) });
      c.push({ error: "STAT.MEDIA_PONDERATA", value: products.div(k) });
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: medianValue(m) });
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: modeCandidate(m) });
      break;
    }
    case "medianTable":
    case "medianList": {
      const s = sorted(m);
      const n = s.length;
      if (m.kind === "medianList") {
        const d = m.data;
        c.push({ error: "STAT.MEDIANA", value: n % 2 === 1 ? R(d[(n - 1) / 2] ?? 0) : R((d[n / 2 - 1] ?? 0) + (d[n / 2] ?? 0), 2) });
      }
      if (n % 2 === 0) {
        c.push({ error: "STAT.MEDIANA_PARI", value: R(s[n / 2 - 1] ?? 0) });
        c.push({ error: "STAT.MEDIANA_PARI", value: R(s[n / 2] ?? 0) });
      }
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: meanValue(m) });
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: modeCandidate(m) });
      break;
    }
    case "modeTable":
      c.push({ error: "STAT.MODA_FREQUENZA", value: R(Math.max(...m.freqs)) });
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: meanValue(m) });
      c.push({ error: "STAT.INDICE_SCAMBIATO", value: medianValue(m) });
      break;
  }
  // Una media periodica come opzione sbagliata si mostra come frazione: va bene, è il conto fatto.
  return statWrongs(rightValue(m), c, false);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const tableCtx = (m: Model) => TABLES[m.ctx] ?? TABLES[0]!;
const TAIL = "Scrivi il risultato come numero decimale o come frazione.";

/** Un elenco di numeri come formule separate (va a capo sul telefono): $-3$, $5$, … */
const inlineList = (data: readonly number[]): string => data.map((x) => `$${x}$`).join(", ");

function promptOf(m: Model): string {
  switch (m.kind) {
    case "meanTable":
    case "medianTable":
    case "modeTable": {
      const t = tableCtx(m);
      const n = m.freqs.reduce((s, f) => s + f, 0);
      const ask = m.kind === "meanTable" ? `Qual è la media? ${TAIL}` : m.kind === "medianTable" ? `Qual è la mediana? ${TAIL}` : "Qual è la moda?";
      return `${t.intro(n)} I dati sono riassunti in questa tabella delle frequenze:\n\n$$${frequencyTableLatex(t.label, m.values, m.freqs)}$$\n\n${ask}`;
    }
    case "meanPercent": {
      const t = tableCtx(m);
      return `${t.percent} La tabella dà la frequenza percentuale di ogni modalità:\n\n$$${frequencyTableLatex(t.label, m.values, m.freqs.map((p) => `${p}\\%`), "\\%")}$$\n\nQual è la media? ${TAIL}`;
    }
    case "medianList": {
      const intro = m.ctx === -1 ? TEMPERATURES.intro(m.data.length) : (LISTS[m.ctx] ?? LISTS[0]!).intro(m.data.length);
      return `${intro}\n\n${inlineList(m.data)}.\n\nQual è la mediana? ${TAIL}`;
    }
  }
}

/** I posti centrali e la mediana, a parole, a partire dai dati ordinati. */
function centreSteps(s: readonly number[]): SolutionStep[] {
  const n = s.length;
  const median = medianOf(s);
  if (n % 2 === 1) {
    const p = (n + 1) / 2;
    return [step(`**Trova il centro.** $n = ${n}$ è dispari: il centro è il dato al posto $\\dfrac{${n} + 1}{2} = ${p}$, cioè $${s[p - 1]}$. La mediana è $${statLatex(median)}$.`)];
  }
  const a = s[n / 2 - 1] ?? 0;
  const b = s[n / 2] ?? 0;
  return [
    step(`**Trova il centro.** $n = ${n}$ è pari: i posti centrali sono il $${n / 2}°$ e il $${n / 2 + 1}°$, con i dati $${a}$ e $${b}$.`),
    step(`**Calcola.** La mediana è la media dei due centrali.`, `\\dfrac{${a} + ${b < 0 ? `(${b})` : b}}{2} = ${statLatex(median)}`),
  ];
}

function stepsOf(m: Model): SolutionStep[] {
  switch (m.kind) {
    case "meanTable":
    case "meanPercent": {
      const products = m.values.map((v, j) => `${v} \\cdot ${m.freqs[j] ?? 0} = ${v * (m.freqs[j] ?? 0)}`);
      const sum = m.values.reduce((s, v, j) => s + v * (m.freqs[j] ?? 0), 0);
      const n = m.freqs.reduce((s, f) => s + f, 0);
      const weights = m.kind === "meanPercent" ? "le frequenze percentuali, che sommano $100$" : `le frequenze, che sommano $n = ${n}$`;
      return [
        step(`**Prodotti.** Ogni valore per il suo peso: qui i pesi sono ${weights}.`, products.join(",\\quad ")),
        step(`**Somma e divisione.** Si divide per la somma dei pesi, non per le $${m.values.length}$ modalità.`, `\\bar x = \\dfrac{${sum}}{${n}} = ${statLatex(rightValue(m))}`),
      ];
    }
    case "medianTable": {
      const s = sorted(m);
      const cum: number[] = [];
      m.freqs.reduce((acc, f) => {
        cum.push(acc + f);
        return acc + f;
      }, 0);
      return [
        step(`**Ordina.** La tabella è già in ordine crescente; i dati sono $n = ${s.length}$.`),
        step(`**Frequenze cumulate.** Dicono fino a quale posto arriva ogni modalità.`, frequencyTableLatex(tableCtx(m).label, m.values, cum, "\\text{cumulata}")),
        ...centreSteps(s),
      ];
    }
    case "medianList": {
      const s = sorted(m);
      return [step(`**Ordina.** Dal più piccolo al più grande:`, s.join(",\\ ")), ...centreSteps(s)];
    }
    case "modeTable": {
      const max = Math.max(...m.freqs);
      return [step(`**Frequenza più alta.** La frequenza massima è $${max}$, e appartiene alla modalità $${modeOf(m)}$.`), step(`**Moda.** La moda è la modalità, $${modeOf(m)}$, non la sua frequenza $${max}$.`)];
    }
  }
}

function hintsOf(m: Model): readonly [string, string] {
  switch (m.kind) {
    case "meanTable":
      return ["Ogni valore compare tante volte quanto la sua frequenza: come lo conti nella somma?", "Moltiplica ogni valore per la sua frequenza, somma, e dividi per il numero dei dati."];
    case "meanPercent":
      return ["Le percentuali possono fare da pesi: quanto sommano?", "Moltiplica ogni valore per la sua percentuale, somma, e dividi per $100$."];
    case "medianTable":
      return ["Quanti dati ci sono, e quali posti stanno al centro?", "Con le frequenze cumulate trovi quale modalità occupa ciascuno dei posti centrali."];
    case "medianList":
      return ["Che cosa va fatto ai dati prima di cercare il centro?", m.data.length % 2 === 0 ? "Ordinali; con un numero pari di dati i centrali sono due: fai la loro media." : "Ordinali; con un numero dispari di dati il centro è un dato solo."];
    case "modeTable":
      return ["La moda è un valore dei dati o un numero di volte?", "Trova la frequenza più alta e leggi a quale modalità appartiene."];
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
  if (answer === null) return false;
  const data = dataOf(m);
  switch (m.kind) {
    case "meanTable":
    case "meanPercent": {
      // La media come punto di equilibrio: la somma degli scarti dalla risposta è zero.
      return sumOf(data.map((x) => R(x).sub(answer))).isZero();
    }
    case "medianTable":
    case "medianList": {
      // Il dato al posto p, trovato contando senza ordinare: il più piccolo x con almeno p dati ≤ x.
      const n = data.length;
      const atPlace = (p: number): number => Math.min(...data.filter((x) => data.filter((y) => y <= x).length >= p));
      const expected = n % 2 === 1 ? R(atPlace((n + 1) / 2)) : R(atPlace(n / 2) + atPlace(n / 2 + 1), 2);
      return answer.eq(expected);
    }
    case "modeTable": {
      const count = (v: number): number => data.filter((x) => x === v).length;
      return answer.isInteger() && m.values.every((v) => v === answer.toNumber() || count(v) < count(answer.toNumber()));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A03",
  lesson: "V1.M14.L03",
  title: "Media, moda e mediana",
  levels: [1, 2, 3],
  errors: ["STAT.MEDIA_PONDERATA", "STAT.MEDIANA", "STAT.MEDIANA_PARI", "STAT.MODA_FREQUENZA", "STAT.INDICE_SCAMBIATO"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
