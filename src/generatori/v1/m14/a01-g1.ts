// V1.M14.A01.g1 — Frequenze assolute, relative, percentuali e cumulate (risposta: un numero).
//
// Costruzione all'indietro: si sceglie prima il numero dei dati n (con i soli fattori 2 e 5, così le
// frequenze relative sono decimali finiti), poi le frequenze delle modalità (una scomposizione di n in
// parti positive), poi la domanda. La risposta è letta dalla tabella: una frequenza relativa, una
// percentuale, una frequenza cumulata («al più v»), il suo complemento («almeno v»).
//
// Livello 1: tabella con 4-5 modalità; frequenza relativa, percentuale, «al più v».
// Livello 2: tabella con 5-6 modalità; anche «almeno v».
// Livello 3: i dati in un elenco disordinato da contare (20 o 25 dati), con le domande del livello 2;
//            oppure dalla tabella la percentuale dei dati «al più v» o «almeno v» (relativa cumulata).
//
// Errori tipici, rifatti sui numeri:
//   STAT.FREQUENZA_RELATIVA    frequenza divisa per il numero delle modalità; frequenza assoluta letta
//                              come percentuale (f/100 per la relativa, f per la percentuale);
//   STAT.FREQUENZA_CUMULATA    la sola frequenza della modalità; le precedenti senza la modalità; la
//                              somma dalla parte opposta; per la relativa, la cumulata al posto della
//                              semplice.
//
// Verifica: per un'altra strada, contando i dati scritti uno per uno (o quelli dell'elenco) che hanno
// la proprietà chiesta, e dividendo per il loro numero.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, expand, frequencyTableLatex, R, rationalOf, statExpr, statLatex, statWrongs, withinLimits, type StatCandidate } from "../../comuni/statistics";

const CODE = "V1.M14.A01.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 10_000;
const MAX_DEN = 1_000;

/** Un contesto: che cosa si conta, su chi, e come si dicono «al più» e «almeno». */
interface Context {
  readonly intro: (n: number) => string;
  readonly label: string;
  readonly units: string;
  readonly lows: readonly number[];
  readonly atMost: (v: string) => string;
  readonly atLeast: (v: string) => string;
  readonly have: (v: string) => string;
}

const CONTEXTS: readonly Context[] = [
  {
    intro: (n) => `Si sono raccolti i voti di $${n}$ studenti in una verifica.`,
    label: "voto",
    units: "studenti",
    lows: [3, 4, 5],
    atMost: (v) => `hanno preso al più ${v}`,
    atLeast: (v) => `hanno preso almeno ${v}`,
    have: (v) => `hanno preso ${v}`,
  },
  {
    intro: (n) => `Si è contato il numero di figli di $${n}$ famiglie.`,
    label: "figli",
    units: "famiglie",
    lows: [0],
    atMost: (v) => `hanno al più ${v} figli`,
    atLeast: (v) => `hanno almeno ${v} figli`,
    have: (v) => `hanno ${v} figli`,
  },
  {
    intro: (n) => `Si è chiesto a $${n}$ persone quanti libri hanno letto in un anno.`,
    label: "libri",
    units: "persone",
    lows: [0, 1],
    atMost: (v) => `hanno letto al più ${v} libri`,
    atLeast: (v) => `hanno letto almeno ${v} libri`,
    have: (v) => `hanno letto ${v} libri`,
  },
  {
    intro: (n) => `Si è registrato il numero di scarpe di $${n}$ ragazzi.`,
    label: "numero",
    units: "ragazzi",
    lows: [37, 38],
    atMost: (v) => `portano al più il ${v}`,
    atLeast: (v) => `portano almeno il ${v}`,
    have: (v) => `portano il ${v}`,
  },
];

type Ask =
  | { readonly kind: "relative" | "percent" | "atMost" | "atLeast"; readonly i: number }
  | { readonly kind: "cumPercent"; readonly i: number; readonly side: "atMost" | "atLeast" };

interface Model {
  readonly ctx: number;
  readonly values: readonly number[];
  readonly freqs: readonly number[];
  readonly ask: Ask;
  /** I dati in un elenco disordinato da contare (livello 3), oppure null se c'è la tabella. */
  readonly list: readonly number[] | null;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Una scomposizione di n in k parti positive, scelte con k − 1 tagli distinti. */
function composition(rng: Rng_, n: number, k: number): number[] {
  const cuts = rng.sample(Array.from({ length: n - 1 }, (_, j) => j + 1), k - 1).sort((a, b) => a - b);
  return [...cuts, n].map((c, j) => c - (j === 0 ? 0 : (cuts[j - 1] ?? 0)));
}

function tableOf(rng: Rng_, ns: readonly number[], kMin: number, kMax: number): Pick<Model, "ctx" | "values" | "freqs"> {
  const ctx = rng.int(0, CONTEXTS.length - 1);
  const context = CONTEXTS[ctx] ?? CONTEXTS[0]!;
  const k = rng.int(kMin, kMax);
  const low = rng.pick(context.lows);
  return { ctx, values: Array.from({ length: k }, (_, j) => low + j), freqs: composition(rng, rng.pick(ns), k) };
}

/** Domanda su una modalità interna (né la prima né l'ultima), dove gli errori sulle cumulate sono tutti diversi. */
const inner = (rng: Rng_, k: number): number => rng.int(1, k - 2);

function buildLevel1(rng: Rng_): Model {
  const table = tableOf(rng, [20, 25, 40, 50], 4, 5);
  const kind = rng.pick(["relative", "percent", "atMost"] as const);
  return { ...table, ask: { kind, i: inner(rng, table.values.length) }, list: null };
}

function buildLevel2(rng: Rng_): Model {
  const table = tableOf(rng, [20, 25, 40, 50, 80], 5, 6);
  const kind = rng.pick(["relative", "percent", "atMost", "atLeast"] as const);
  return { ...table, ask: { kind, i: inner(rng, table.values.length) }, list: null };
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool()) {
    const table = tableOf(rng, [20, 25], 4, 5);
    const kind = rng.pick(["relative", "percent", "atMost", "atLeast"] as const);
    return { ...table, ask: { kind, i: inner(rng, table.values.length) }, list: rng.shuffle(expand(table.values, table.freqs)) };
  }
  const table = tableOf(rng, [20, 25, 40, 50, 80], 5, 6);
  return { ...table, ask: { kind: "cumPercent", i: inner(rng, table.values.length), side: rng.pick(["atMost", "atLeast"] as const) }, list: null };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits([rightValue(model), ...wrong.map((w) => w.value)], MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const total = (m: Model): number => m.freqs.reduce((s, f) => s + f, 0);
/** Frequenza cumulata fino alla modalità j compresa (0 per j < 0). */
const cumulated = (m: Model, j: number): number => m.freqs.slice(0, j + 1).reduce((s, f) => s + f, 0);
const freq = (m: Model, j: number): number => m.freqs[j] ?? 0;

function rightValue(m: Model): Rational {
  const n = total(m);
  const { i } = m.ask;
  switch (m.ask.kind) {
    case "relative":
      return R(freq(m, i), n);
    case "percent":
      return R(100 * freq(m, i), n);
    case "atMost":
      return R(cumulated(m, i));
    case "atLeast":
      return R(n - cumulated(m, i - 1));
    case "cumPercent":
      return R(100 * (m.ask.side === "atMost" ? cumulated(m, i) : n - cumulated(m, i - 1)), n);
  }
}

function wrongCandidates(m: Model): { error: ErrorCode; value: Rational }[] {
  const n = total(m);
  const k = m.values.length;
  const { i } = m.ask;
  const f = freq(m, i);
  const F = cumulated(m, i);
  const before = cumulated(m, i - 1);
  const c: StatCandidate[] = [];
  switch (m.ask.kind) {
    case "relative":
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: R(f, k) });
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: n === 100 ? null : R(f, 100) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(F, n) });
      break;
    case "percent":
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: R(f) });
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: R(100 * f, k) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(100 * F, n) });
      break;
    case "atMost":
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(f) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(before) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(n - before) });
      break;
    case "atLeast":
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(n - F) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(F) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(f) });
      break;
    case "cumPercent": {
      const [mine, opposite, excluded] = m.ask.side === "atMost" ? [F, n - before, before] : [n - before, F, n - F];
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(100 * f, n) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(100 * excluded, n) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: R(100 * opposite, n) });
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: n === 100 ? null : R(mine) });
      break;
    }
  }
  return statWrongs(rightValue(m), c, true);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ctxOf = (m: Model): Context => CONTEXTS[m.ctx] ?? CONTEXTS[0]!;
const val = (m: Model, j: number): string => `$${m.values[j] ?? 0}$`;

function question(m: Model): string {
  const c = ctxOf(m);
  const v = val(m, m.ask.i);
  switch (m.ask.kind) {
    case "relative":
      return `Qual è la frequenza relativa della modalità ${v}? Scrivi il risultato come numero decimale.`;
    case "percent":
      return `Qual è la percentuale di ${c.units} che ${c.have(v)}? Scrivi solo il numero, senza il simbolo $\\%$.`;
    case "atMost":
      return `Quanti ${c.units} ${c.atMost(v)}? Rispondi con un numero intero.`;
    case "atLeast":
      return `Quanti ${c.units} ${c.atLeast(v)}? Rispondi con un numero intero.`;
    case "cumPercent":
      return `Qual è la percentuale di ${c.units} che ${m.ask.side === "atMost" ? c.atMost(v) : c.atLeast(v)}? Scrivi solo il numero, senza il simbolo $\\%$.`;
  }
}

function promptOf(m: Model): string {
  const c = ctxOf(m);
  const n = total(m);
  if (m.list) return `${c.intro(n)} Ecco i dati, nell'ordine in cui sono stati raccolti:\n\n${m.list.map((x) => `$${x}$`).join(", ")}.\n\n${question(m)}`;
  return `${c.intro(n)} I dati sono riassunti in questa tabella delle frequenze:\n\n$$${frequencyTableLatex(c.label, m.values, m.freqs)}$$\n\n${question(m)}`;
}

/** «f_1 + f_2 + … = F», con i numeri. */
const sumLatex = (parts: readonly number[]): string => (parts.length === 1 ? `${parts[0]}` : `${parts.join(" + ")} = ${parts.reduce((s, p) => s + p, 0)}`);

function stepsOf(m: Model): SolutionStep[] {
  const c = ctxOf(m);
  const n = total(m);
  const { i } = m.ask;
  const v = val(m, i);
  const f = freq(m, i);
  const right = rightValue(m);
  const steps: SolutionStep[] = [];
  if (m.list) steps.push(step(`**Conta i dati.** Si conta quante volte compare ogni valore; le frequenze sommano $n = ${n}$:`, frequencyTableLatex(c.label, m.values, m.freqs)));
  switch (m.ask.kind) {
    case "relative":
      steps.push(step(`**Frequenza relativa.** La frequenza assoluta di ${v} è $${f}$; si divide per il numero totale dei dati, $n = ${n}$ (non per le $${m.values.length}$ modalità).`, `\\dfrac{${f}}{${n}} = ${statLatex(right)}`));
      break;
    case "percent":
      steps.push(step(`**Frequenza relativa.** I ${c.units} che ${c.have(v)} sono $${f}$ su $n = ${n}$.`, `\\dfrac{${f}}{${n}} = ${statLatex(R(f, n))}`));
      steps.push(step(`**Percentuale.** La frequenza relativa per $100$.`, `${statLatex(R(f, n))} \\cdot 100 = ${statLatex(right)}`));
      break;
    case "atMost":
      steps.push(step(`**Quali modalità.** «Al più» ${v} vuol dire ${v} oppure una modalità minore: dalla prima colonna fino a ${v} compresa.`));
      steps.push(step(`**Frequenza cumulata.** Si sommano le loro frequenze.`, sumLatex(m.freqs.slice(0, i + 1))));
      break;
    case "atLeast":
      steps.push(step(`**Quali modalità.** «Almeno» ${v} vuol dire ${v} oppure una modalità maggiore: da ${v} compresa fino all'ultima colonna.`));
      steps.push(step(`**Somma.** Si sommano le loro frequenze (oppure: $${n}$ meno quelli con una modalità minore di ${v}, $${n} - ${cumulated(m, i - 1)}$).`, sumLatex(m.freqs.slice(i))));
      break;
    case "cumPercent": {
      const atMost = m.ask.side === "atMost";
      const parts = atMost ? m.freqs.slice(0, i + 1) : m.freqs.slice(i);
      const count = parts.reduce((s, p) => s + p, 0);
      steps.push(step(`**Quali modalità.** ${atMost ? `«Al più» ${v}: dalla prima colonna fino a ${v} compresa.` : `«Almeno» ${v}: da ${v} compresa fino all'ultima colonna.`} Le loro frequenze si sommano.`, sumLatex(parts)));
      steps.push(step(`**Percentuale.** Si divide per $n = ${n}$ e si moltiplica per $100$.`, `\\dfrac{${count}}{${n}} \\cdot 100 = ${statLatex(R(count, n))} \\cdot 100 = ${statLatex(right)}`));
      break;
    }
  }
  return steps;
}

function hintsOf(m: Model): readonly [string, string] {
  const first: string = m.list ? "Prima conta quante volte compare ogni valore: fai la tabella delle frequenze." : "Guarda la riga delle frequenze: quante unità ci sono in tutto?";
  switch (m.ask.kind) {
    case "relative":
      return [first, "La frequenza relativa è la frequenza assoluta divisa per il numero totale dei dati $n$."];
    case "percent":
      return [first, "Dividi la frequenza per il numero totale dei dati, poi moltiplica per $100$."];
    case "atMost":
      return [first, "«Al più» comprende la modalità stessa e tutte quelle minori: somma le loro frequenze."];
    case "atLeast":
      return [first, "«Almeno» comprende la modalità stessa e tutte quelle maggiori: somma le loro frequenze."];
    case "cumPercent":
      return [first, "Somma le frequenze delle modalità giuste (comprendendo quella del testo), poi dividi per $n$ e moltiplica per $100$."];
  }
}

function draftOf(m: Model): ExerciseDraft {
  return {
    prompt: promptOf(m),
    answer: { kind: "number", correct: statExpr(rightValue(m)), wrong: asExpected(wrongCandidates(m)), mode: exact },
    steps: stepsOf(m),
    hints: hintsOf(m),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const m = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  const data = m.list ?? expand(m.values, m.freqs);
  // L'elenco deve contenere ogni modalità tante volte quanto la sua frequenza.
  if (m.values.some((v, j) => data.filter((x) => x === v).length !== freq(m, j)) || data.length !== total(m)) return false;
  const v = m.values[m.ask.i] ?? 0;
  const count = (test: (x: number) => boolean): number => data.filter(test).length;
  const n = data.length;
  switch (m.ask.kind) {
    case "relative":
      return answer.eq(R(count((x) => x === v), n));
    case "percent":
      return answer.eq(R(100 * count((x) => x === v), n));
    case "atMost":
      return answer.eq(R(count((x) => x <= v)));
    case "atLeast":
      return answer.eq(R(count((x) => x >= v)));
    case "cumPercent":
      return answer.eq(R(100 * count(m.ask.side === "atMost" ? (x) => x <= v : (x) => x >= v), n));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A01",
  lesson: "V1.M14.L01",
  title: "Frequenze relative, percentuali e cumulate",
  levels: [1, 2, 3],
  errors: ["STAT.FREQUENZA_RELATIVA", "STAT.FREQUENZA_CUMULATA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
