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
// Livello 4 «TOL» (scelta multipla, risposta `choice`): un dato x che non si conosce, da ricavare dalla media per
//            trovare la mediana, o dalla mediana per trovare la media; da una tabella, quale relazione d'ordine
//            tra media, mediana e moda è vera. In più, LOG.ALTRA_DOMANDA (x al posto dell'indice, o l'indice
//            dei soli dati conosciuti) e STAT.MEDIA_AGGIORNATA (diviso per i soli dati conosciuti).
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
// ordinare, la moda contando le ripetizioni di ogni valore. Al livello 4 si provano tutti gli x possibili (uno
// solo deve dare il numero del testo) e ogni relazione si rilegge dall'opzione.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, expand, frequencyTableLatex, meanOf, medianOf, R, rationalOf, statExpr, statLatex, statWrongs, sumOf, withinLimits, type StatCandidate } from "../../comuni/statistics";
import type { TolOption, TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, plainOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { numberIn } from "../../comuni/word-problems";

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
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Un dato x che non si conosce, ricavato dalla media (`mean`: si chiede la mediana) o dalla mediana (si chiede la media). */
  | { readonly kind: "mean" | "median"; readonly known: readonly number[]; readonly at: number; readonly x: number; readonly tilt: 0 | 1 }
  /** Come stanno in ordine media, mediana e moda di una tabella. */
  | { readonly kind: "order"; readonly ctx: number; readonly values: readonly number[]; readonly freqs: readonly number[] };

/** I dati come sono scritti, con x (il suo valore) al suo posto. */
const written = ({ known, at, x }: Extract<TolModel, { kind: "mean" | "median" }>): number[] => [...known.slice(0, at), x, ...known.slice(at)];

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel | null {
  switch (kind) {
    case "mean": {
      const known = Array.from({ length: rng.pick([4, 4, 5] as const) }, () => rng.int(1, 20));
      const n = known.length + 1;
      const mean = rng.int(5, 16);
      const x = mean * n - known.reduce((s, v) => s + v, 0);
      return x >= 1 && x <= 30 && !known.includes(x) ? { kind, known, at: rng.int(0, n - 1), x, tilt: rng.pick([0, 1] as const) } : null;
    }
    case "median": {
      // Quattro dati: x sta tra i due centrali solo se la mediana è diversa da quella di x piccolissimo o grandissimo.
      const known = Array.from({ length: 3 }, () => rng.int(1, 24));
      const [low = 0, , high = 0] = [...known].sort((a, b) => a - b);
      const x = rng.int(1, 24);
      const sum = known.reduce((s, v) => s + v, x);
      return x > low && x < high && !known.includes(x) && sum % 2 === 0 ? { kind, known, at: rng.int(0, 3), x, tilt: rng.pick([0, 1] as const) } : null;
    }
    case "order":
      return drawTable(rng.pick(ORDERS), rng);
  }
}

type Index = "media" | "mediana" | "moda";
/** Tutti gli ordini possibili di tre valori diversi, dal più piccolo. */
const ORDERS: readonly (readonly [Index, Index, Index])[] = [
  ["moda", "mediana", "media"], ["moda", "media", "mediana"], ["mediana", "moda", "media"], ["mediana", "media", "moda"], ["media", "moda", "mediana"], ["media", "mediana", "moda"],
];

/** Moda, mediana e media di una tabella; null se la moda non è unica. */
function indicesOf(values: readonly number[], freqs: readonly number[]): Record<Index, Rational> | null {
  const moda = modeOf({ kind: "modeTable", ctx: 0, values, freqs });
  const data = expand(values, freqs);
  return moda === null ? null : { media: meanOf(data), mediana: medianOf(data), moda: R(moda) };
}

/**
 * Una tabella con i tre indici nell'ordine scelto: scegliendo l'ordine per primo, tutti e sei sono giusti
 * altrettanto spesso. La moda sta in mezzo solo se un valore è lontano dagli altri: metà delle tabelle lo ha.
 */
function drawTable(order: readonly [Index, Index, Index], rng: Rng_): TolModel | null {
  const middle = order[1] === "moda";
  for (let i = 0; i < 400; i++) {
    const far = middle || rng.bool();
    // I voti, i libri letti e i minuti di ritardo possono avere un valore lontano; figli e scarpe no.
    const ctx = far ? rng.pick([0, 2, 4] as const) : rng.int(0, TABLES.length - 1);
    const { step: gap } = TABLES[ctx] ?? TABLES[0]!;
    // Lontano verso l'alto se la media è la più grande, verso il basso se è la più piccola.
    const below = order[0] === "media" || (order[2] !== "media" && rng.bool());
    // Un voto non supera 10.
    if (far && ctx === 0 && !below) continue;
    const jump = rng.int(ctx === 0 ? 4 : 5, ctx === 0 ? 5 : 9);
    const low = rng.pick([1, 2] as const);
    const values = !far
      ? valuesOf(rng, ctx, 5)
      : below
        ? [0, jump, jump + 1, jump + 2, jump + 3].map((v) => (v + (ctx === 0 ? 1 : low)) * gap)
        : [0, 1, 2, 3, 3 + jump].map((v) => (v + low - 1) * gap);
    const freqs = composition(rng, rng.pick([20, 25, 40, 50] as const), 5);
    const indices = indicesOf(values, freqs);
    if (indices && indices[order[0]].cmp(indices[order[1]]) < 0 && indices[order[1]].cmp(indices[order[2]]) < 0) return { kind: "order", ctx, values, freqs };
  }
  return null;
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["mean", "mean", "mean", "median", "median", "order", "order", "order"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

/** Un numero sbagliato come opzione. */
const wrongValue = (value: Rational | null, error: ErrorCode): TolSlip => (value === null || value.sign() <= 0 ? null : { ...plainOption(value), error });

/** «moda < mediana < media», dai tre valori; null se due sono uguali (nessuna relazione giusta ha un uguale). */
function orderOption(values: Readonly<Record<Index, Rational>>): TolOption | null {
  const names: readonly Index[] = [...(["moda", "mediana", "media"] as const)].sort((a, b) => values[a].cmp(values[b]));
  if (names.some((name, i) => i > 0 && values[names[i - 1] ?? name].eq(values[name]))) return null;
  const text = names.map((name) => `\\text{${name}}`).join(" < ");
  return { text: `$${text}$`, key: text };
}

function unknownPlan(m: Extract<TolModel, { kind: "mean" | "median" }>): TolPlan {
  const data = written(m);
  const n = data.length;
  const { x, at, known, tilt } = m;
  const s = [...data].sort((a, b) => a - b);
  const mean = meanOf(data);
  const median = medianOf(data);
  const sumKnown = known.reduce((t, v) => t + v, 0);
  const list = data.map((v, i) => (i === at ? "$x$" : `$${v}$`));
  const shown = `${list.slice(0, -1).join(", ")} e ${list[n - 1]}`;
  const L = (r: Rational | number): string => plainOption(r).key;
  const centre = n % 2 === 1 ? `il dato al posto $${(n + 1) / 2}$: $${L(median)}$` : `la media dei due al centro: $\\dfrac{${s[n / 2 - 1]} + ${s[n / 2]}}{2} = ${L(median)}$`;
  if (m.kind === "mean") {
    // Il centro dell'elenco come è scritto, senza ordinarlo.
    const unsorted = n % 2 === 1 ? R(data[(n - 1) / 2] ?? 0) : R((data[n / 2 - 1] ?? 0) + (data[n / 2] ?? 0), 2);
    return {
      prompt: `La media dei dati ${shown} è $${L(mean)}$. La loro mediana è:`,
      correct: plainOption(median),
      slips: [
        wrongValue(unsorted, "STAT.MEDIANA"),
        n % 2 === 0 ? wrongValue(R(s[tilt === 0 ? n / 2 - 1 : n / 2] ?? 0), "STAT.MEDIANA_PARI") : null,
        wrongValue(mean, "STAT.INDICE_SCAMBIATO"),
        wrongValue(R(x), "LOG.ALTRA_DOMANDA"),
        // La mediana dei soli dati conosciuti; il centro tra il più piccolo e il più grande.
        wrongValue(medianOf(known), "LOG.ALTRA_DOMANDA"),
        n % 2 === 0 ? wrongValue(R(s[tilt === 0 ? n / 2 : n / 2 - 1] ?? 0), "STAT.MEDIANA_PARI") : null,
      ],
      steps: [
        `**Passo 1. Il dato che manca.** Il totale è la media per il numero dei dati: $${L(mean)} \\cdot ${n} = ${sumKnown + x}$. Gli altri sommano $${sumKnown}$, quindi $x = ${sumKnown + x} - ${sumKnown} = ${x}$.`,
        `**Passo 2. Ordina.** $${s.join(",\\ ")}$.`,
        `**Passo 3. Il centro.** I dati sono $${n}$: la mediana è ${centre}.`,
      ],
      hints: ["Dalla media e dal numero dei dati che cosa puoi ricavare?", "Trova $x$ dal totale, poi metti tutti i dati in ordine prima di cercare il centro."],
    };
  }
  const known3 = [...known].sort((a, b) => a - b);
  const partner = known3[1] ?? 0;
  return {
    prompt: `La mediana dei quattro dati ${shown} è $${L(median)}$. La loro media è:`,
    correct: plainOption(mean),
    slips: [
      // x preso uguale alla mediana, come se il centro fosse un dato solo.
      wrongValue(R(sumKnown, 1).add(median).div(n), "STAT.MEDIANA_PARI"),
      wrongValue(median, "STAT.INDICE_SCAMBIATO"),
      tilt === 0 ? wrongValue(R(sumKnown, n - 1), "LOG.ALTRA_DOMANDA") : wrongValue(R(sumKnown + x, n - 1), "STAT.MEDIA_AGGIORNATA"),
      wrongValue(R(x), "LOG.ALTRA_DOMANDA"),
      wrongValue(R(sumKnown + x, n - 1), "STAT.MEDIA_AGGIORNATA"),
    ],
    steps: [
      `**Passo 1. Quale dato fa coppia con $x$.** I tre conosciuti in ordine sono $${known3.join(",\\ ")}$. Con quattro dati la mediana è la media dei due al centro. Uno è $${partner}$. Se l'altro fosse $${known3[0]}$ la mediana sarebbe $${L(R((known3[0] ?? 0) + partner, 2))}$, se fosse $${known3[2]}$ sarebbe $${L(R((known3[2] ?? 0) + partner, 2))}$: quindi è $x$.`,
      `**Passo 2. Il dato che manca.** $\\dfrac{x + ${partner}}{2} = ${L(median)}$, cioè $x = ${L(median.mul(2))} - ${partner} = ${x}$.`,
      `**Passo 3. La media.** $\\dfrac{${data.join(" + ")}}{${n}} = \\dfrac{${sumKnown + x}}{${n}} = ${L(mean)}$.`,
    ],
    hints: ["Con quattro dati, quanti stanno al centro? E la mediana come si trova?", "Metti in ordine i tre dati conosciuti: $x$ deve fare coppia, al centro, con quello di mezzo."],
  };
}

function orderPlan(m: Extract<TolModel, { kind: "order" }>): TolPlan {
  const t = TABLES[m.ctx] ?? TABLES[0]!;
    const data = expand(m.values, m.freqs);
  const n = data.length;
  const right = indicesOf(m.values, m.freqs) as Record<Index, Rational>;
  const slip = (changed: Partial<Record<Index, Rational>>, error: ErrorCode): TolSlip => {
    const option = orderOption({ ...right, ...changed });
    return option && { ...option, error };
  };
  const correct = orderOption(right) as TolOption;
  const { media, mediana, moda } = right;
  const cumulated = m.freqs.map((_, i) => m.freqs.slice(0, i + 1).reduce((s, f) => s + f, 0));
  const products = m.values.reduce((s, v, i) => s + v * (m.freqs[i] ?? 0), 0);
  const L = (r: Rational | number): string => plainOption(r).key;
  const s = [...data].sort((a, b) => a - b);
  return {
    prompt: `${t.intro(n)} I dati sono riassunti in questa tabella delle frequenze:\n\n$$${frequencyTableLatex(t.label, m.values, m.freqs)}$$\n\nQuale relazione tra media, mediana e moda è vera?`,
    correct,
    slips: [
      // La media dei cinque valori senza pesi; la mediana dei cinque valori; la frequenza al posto della moda.
      slip({ media: R(m.values.reduce((sum, v) => sum + v, 0), m.values.length) }, "STAT.MEDIA_PONDERATA"),
      slip({ mediana: R(m.values[2] ?? 0) }, "STAT.MEDIANA"),
      slip({ moda: R(Math.max(...m.freqs)) }, "STAT.MODA_FREQUENZA"),
      slip({ media: mediana, mediana: media }, "STAT.INDICE_SCAMBIATO"),
      slip({ moda: mediana, mediana: moda }, "STAT.INDICE_SCAMBIATO"),
      slip({ media: moda, moda: media }, "STAT.INDICE_SCAMBIATO"),
      slip({ media: mediana, mediana: moda, moda: media }, "STAT.INDICE_SCAMBIATO"),
      slip({ media: moda, mediana: media, moda: mediana }, "STAT.INDICE_SCAMBIATO"),
    ],
    steps: [
      `**Moda.** La frequenza più alta è $${Math.max(...m.freqs)}$, della modalità $${L(moda)}$: la moda è $${L(moda)}$.`,
      `**Mediana.** I dati sono $${n}$; le frequenze cumulate sono $${cumulated.join(",\\ ")}$. ${n % 2 === 1 ? `Il centro è il posto $${(n + 1) / 2}$: la mediana è $${L(mediana)}$.` : `I posti centrali sono $${n / 2}$ e $${n / 2 + 1}$, con i dati $${s[n / 2 - 1]}$ e $${s[n / 2]}$: la mediana è $${L(mediana)}$.`}`,
      `**Media.** Ogni valore per la sua frequenza, diviso per il numero dei dati: $\\dfrac{${products}}{${n}} = ${L(media)}$.`,
      `**Confronto.** ${correct.text}.`,
    ],
    hints: ["Moda e mediana si leggono quasi senza conti: comincia da quelle.", "Per la media non serve il valore esatto: basta capire se è più grande o più piccola degli altri due."],
  };
}

const tolPlan = (m: TolModel): TolPlan => (m.kind === "order" ? orderPlan(m) : unknownPlan(m));

/** La mediana trovata contando, senza ordinare: il più piccolo dato con almeno p dati minori o uguali. */
function medianByCounting(data: readonly number[]): Rational {
  const n = data.length;
  const atPlace = (p: number): number => Math.min(...data.filter((v) => data.filter((y) => y <= v).length >= p));
  return R(atPlace(Math.floor((n + 1) / 2)) + atPlace(Math.floor(n / 2) + 1), 2);
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  const plan = tolPlan(m);
  if (m.kind === "order") {
    const data = expand(m.values, m.freqs);
    const count = (v: number): number => data.filter((y) => y === v).length;
    const moda = data.reduce((best, v) => (count(v) > count(best) ? v : best), data[0] ?? 0);
    const values: Record<string, Rational> = { media: sumOf(data).div(data.length), mediana: medianByCounting(data), moda: R(moda) };
    // Ogni opzione si rilegge: tre nomi e due segni.
    return onlyCorrectHolds(exercise, plan, (option) => {
      const [, a = "", first = "", b = "", second = "", c = ""] = /\\text\{(\w+)\} ([<=]) \\text\{(\w+)\} ([<=]) \\text\{(\w+)\}/.exec(option) ?? [];
      const holds = (x: string, sign: string, y: string): boolean => {
        const difference = (values[x] ?? R(0)).cmp(values[y] ?? R(0));
        return sign === "=" ? difference === 0 : difference < 0;
      };
      return holds(a, first, b) && holds(b, second, c);
    });
  }
  // Tutti gli x possibili: uno solo dà il numero del testo.
  const given = m.kind === "mean" ? meanOf(written(m)) : medianOf(written(m));
  const candidates = Array.from({ length: 200 }, (_, i) => i - 60).filter((x) => {
    const data = written({ ...m, x });
    return (m.kind === "mean" ? sumOf(data).div(data.length) : medianByCounting(data)).eq(given);
  });
  const [x] = candidates;
  if (x === undefined || candidates.length !== 1) return false;
  const data = written({ ...m, x });
  const expected = m.kind === "mean" ? medianByCounting(data) : sumOf(data).div(data.length);
  return onlyCorrectHolds(exercise, plan, (option) => numberIn(option)?.eq(expected) ?? false);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A03",
  lesson: "V1.M14.L03",
  title: "Media, moda e mediana",
  levels: [1, 2, 3, 4],
  errors: ["STAT.MEDIA_PONDERATA", "STAT.MEDIANA", "STAT.MEDIANA_PARI", "STAT.MODA_FREQUENZA", "STAT.INDICE_SCAMBIATO", "STAT.MEDIA_AGGIORNATA", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
