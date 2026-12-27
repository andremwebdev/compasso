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
// Livello 4 «TOL» (scelta multipla, risposta `choice`): dalla tabella delle frequenze cumulate (percentuali o
//            assolute) «si deduce che…», con cinque affermazioni: una modalità sola, «almeno», «più di», «meno
//            di», «da… a…», dette in percentuale o con quanti sono. Ogni falsa è una lettura sbagliata della
//            tabella: la cumulata presa per la frequenza, una colonna in più o in meno, una percentuale letta
//            come numero di persone (o il contrario).
//
// Errori tipici, rifatti sui numeri:
//   STAT.FREQUENZA_RELATIVA    frequenza divisa per il numero delle modalità; frequenza assoluta letta
//                              come percentuale (f/100 per la relativa, f per la percentuale);
//   STAT.FREQUENZA_CUMULATA    la sola frequenza della modalità; le precedenti senza la modalità; la
//                              somma dalla parte opposta; per la relativa, la cumulata al posto della
//                              semplice.
//
// Verifica: per un'altra strada, contando i dati scritti uno per uno (o quelli dell'elenco) che hanno
// la proprietà chiesta, e dividendo per il loro numero. Al livello 4 così per tutte e cinque le frasi.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, expand, frequencyTableLatex, R, rationalOf, relativeForPercent, statExpr, statLatex, statWrongs, withinLimits, type StatCandidate } from "../../comuni/statistics";
import type { TolOption } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { cap, il, numberIn } from "../../comuni/word-problems";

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
  const right = rightValue(m);
  // Relativa e percentuale scambiate (fuori da wrongCandidates, che decide quali numeri vanno bene: D04-04).
  const swapped = m.ask.kind === "relative" ? relativeForPercent(right, "relative") : m.ask.kind === "percent" || m.ask.kind === "cumPercent" ? relativeForPercent(right, "percent") : null;
  return {
    prompt: promptOf(m),
    answer: { kind: "number", correct: statExpr(right), wrong: asExpected(statWrongs(right, [swapped, ...wrongCandidates(m)], true, 6)), mode: exact, ...(m.ask.kind === "percent" || m.ask.kind === "cumPercent" ? { unit: "percent" as const } : {}) },
    steps: stepsOf(m),
    hints: hintsOf(m),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type Style = "exact" | "atMost" | "lessThan" | "atLeast" | "moreThan" | "between";

/** Un'affermazione: «il 35% degli studenti ha preso almeno 7». Le modalità sono indici della tabella. */
interface Claim {
  readonly style: Style;
  readonly i: number;
  /** L'ultima modalità, per «da … a …». */
  readonly j: number;
  /** Detta in percentuale, oppure con quanti sono. */
  readonly percent: boolean;
  readonly value: Rational;
  readonly error: ErrorCode | null;
}

interface TolModel {
  readonly ctx: number;
  readonly n: number;
  readonly values: readonly number[];
  /** Quanti dati per ogni modalità. */
  readonly freqs: readonly number[];
  /** La tabella dà le cumulate percentuali, oppure quelle assolute. */
  readonly percentTable: boolean;
  /** La prima è vera, le altre false. */
  readonly claims: readonly Claim[];
}

/** Un'indagine: chi, che cosa fa (al singolare e al plurale), e che cosa si conta. */
const SURVEYS: readonly {
  readonly intro: (n: number) => string;
  readonly label: string;
  readonly of: string;
  /** «studente», «studenti». */
  readonly units: readonly [one: string, many: string];
  readonly verb: readonly [one: string, many: string];
  /** Dopo il numero: « figlio», « figli»; niente per i voti. */
  readonly things: readonly [one: string, many: string];
  readonly lows: readonly number[];
}[] = [
  { intro: (n) => `Si sono raccolti i voti di $${n}$ studenti in una verifica.`, label: "voto", of: "degli studenti", units: ["studente", "studenti"], verb: ["ha preso", "hanno preso"], things: ["", ""], lows: [3, 4, 5] },
  { intro: (n) => `Si è contato il numero di figli di $${n}$ famiglie.`, label: "figli", of: "delle famiglie", units: ["famiglia", "famiglie"], verb: ["ha", "hanno"], things: [" figlio", " figli"], lows: [0] },
  { intro: (n) => `Si è chiesto a $${n}$ persone quanti libri hanno letto in un anno.`, label: "libri", of: "delle persone", units: ["persona", "persone"], verb: ["ha letto", "hanno letto"], things: [" libro", " libri"], lows: [0, 1] },
  { intro: (n) => `Si sono contate le assenze di $${n}$ studenti in un mese.`, label: "assenze", of: "degli studenti", units: ["studente", "studenti"], verb: ["ha fatto", "hanno fatto"], things: [" assenza", " assenze"], lows: [0, 1] },
];

const surveyOf = (m: TolModel) => SURVEYS[m.ctx] as (typeof SURVEYS)[number];
const sumFrom = (freqs: readonly number[], from: number, to: number): number => freqs.slice(Math.max(from, 0), to + 1).reduce((s, f) => s + f, 0);

/** Quanti dati rendono vera l'affermazione, dalle frequenze. */
function sizeOf(freqs: readonly number[], { style, i, j }: Pick<Claim, "style" | "i" | "j">): number {
  const last = freqs.length - 1;
  switch (style) {
    case "exact":
      return sumFrom(freqs, i, i);
    case "atMost":
      return sumFrom(freqs, 0, i);
    case "lessThan":
      return sumFrom(freqs, 0, i - 1);
    case "atLeast":
      return sumFrom(freqs, i, last);
    case "moreThan":
      return sumFrom(freqs, i + 1, last);
    case "between":
      return sumFrom(freqs, i, j);
  }
}

/** Lo stesso numero letto male dalla riga delle cumulate. */
function misread(freqs: readonly number[], { style, i, j }: Pick<Claim, "style" | "i" | "j">): number {
  const F = (index: number): number => sumFrom(freqs, 0, index);
  const n = F(freqs.length - 1);
  switch (style) {
    // La cumulata presa per la frequenza della modalità.
    case "exact":
      return F(i);
    // Una colonna in più o in meno.
    case "atMost":
      return F(i - 1);
    case "lessThan":
      return F(i);
    case "atLeast":
      return n - F(i);
    case "moreThan":
      return n - F(i - 1);
    case "between":
      return F(j) - F(i);
  }
}

const STYLES: readonly Style[] = ["exact", "atMost", "lessThan", "atLeast", "moreThan", "between"];

function drawTol(percentTable: boolean, rng: Rng_): TolModel | null {
  const ctx = rng.int(0, SURVEYS.length - 1);
  const k = 5;
  const n = percentTable ? rng.pick([20, 40, 50, 200, 400] as const) : rng.pick([20, 25, 40, 50, 80] as const);
  const low = rng.pick((SURVEYS[ctx] as (typeof SURVEYS)[number]).lows);
  // Con la tabella in percentuale ogni frequenza è un numero intero di punti percentuali.
  const parts = percentTable ? ({ 20: 20, 40: 20, 50: 50 } as Record<number, number>)[n] ?? 100 : n;
  const freqs = composition(rng, parts, k).map((f) => (f * n) / parts);
  // Niente modalità quasi vuote.
  if (freqs.some((f) => 100 * f < 4 * n)) return null;

  const claim = (style: Style, wrong: "cumulated" | "relative" | null): Claim => {
    const i = rng.int(1, style === "between" ? k - 3 : k - 2);
    const j = style === "between" ? rng.int(i + 1, k - 2) : i;
    const where = { style, i, j };
    const share = (size: number, percent: boolean): Rational => (percent ? R(100 * size, n) : R(size));
    // Il numero della tabella con l'unità sbagliata: 35% letto come 35 studenti, o il contrario.
    if (wrong === "relative") return { ...where, percent: !percentTable, value: share(sizeOf(freqs, where), percentTable), error: "STAT.FREQUENZA_RELATIVA" };
    if (wrong === "cumulated") return { ...where, percent: rng.bool(0.8) === percentTable, ...{ value: R(0) }, error: "STAT.FREQUENZA_CUMULATA" };
    // Vera: «al più» nella stessa unità della tabella si legge e basta, quindi si cambia unità.
    const percent = style === "atMost" ? !percentTable : rng.bool(0.7) === percentTable;
    return { ...where, percent, value: share(sizeOf(freqs, where), percent), error: null };
  };
  const [right, relative, ...others] = [rng.pick(STYLES), rng.pick(STYLES), ...rng.sample(STYLES, 3)] as [Style, Style, Style, Style, Style];
  const claims = [
    claim(right, null),
    claim(relative, "relative"),
    ...others.map((style) => {
      const c = claim(style, "cumulated");
      const size = misread(freqs, c);
      return { ...c, value: c.percent ? R(100 * size, n) : R(size) };
    }),
  ];
  const model = { ctx, n, values: Array.from({ length: k }, (_, index) => low + index), freqs, percentTable, claims };
  const truth = (c: Claim): Rational => (c.percent ? R(100 * sizeOf(freqs, c), n) : R(sizeOf(freqs, c)));
  // Una lettura sbagliata può dare per caso il numero giusto, o più persone di quante sono; e due affermazioni
  // non parlano delle stesse modalità.
  const subject = (c: Claim): string => `${c.style} ${c.i} ${c.j}`;
  const sound = claims.every((c, index) => truth(c).eq(c.value) === (index === 0) && c.value.sign() > 0 && (c.percent || c.value.cmp(n) <= 0));
  return sound && new Set(claims.map(subject)).size === claims.length ? model : null;
}

/** Il tipo di tabella si sceglie una volta: in percentuale si scarta di più, e uscirebbe meno. */
function buildLevel4(rng: Rng_): TolModel {
  const percentTable = rng.bool(0.6);
  return drawPlanned(() => drawTol(percentTable, rng), tolPlan);
}

/** «almeno $2$ figli», «da $5$ a $7$», «$2$ o $3$ libri», «esattamente $1$ libro». */
function amount(m: TolModel, { style, i, j }: Pick<Claim, "style" | "i" | "j">): string {
  const { things } = surveyOf(m);
  const v = m.values[i] ?? 0;
  const thing = things[style !== "between" && v === 1 ? 0 : 1];
  switch (style) {
    case "exact":
      return `esattamente $${v}$${thing}`;
    case "atMost":
      return `al più $${v}$${thing}`;
    case "lessThan":
      return `meno di $${v}$${thing}`;
    case "atLeast":
      return `almeno $${v}$${thing}`;
    case "moreThan":
      return `più di $${v}$${thing}`;
    case "between":
      return j === i + 1 ? `$${v}$ o $${m.values[j] ?? 0}$${thing}` : `da $${v}$ a $${m.values[j] ?? 0}$${thing}`;
  }
}

function claimText(m: TolModel, c: Claim): string {
  const { of, units, verb } = surveyOf(m);
  if (c.percent) return `${il(c.value)} ${of} ${verb[0]} ${amount(m, c)}`;
  const form = c.value.eq(1) ? 0 : 1;
  return `$${statLatex(c.value)}$ ${units[form]} ${verb[form]} ${amount(m, c)}`;
}

/** Quanto vale davvero, con il conto: «$80 - 35 = 45$». */
function truthText(m: TolModel, c: Claim): string {
  const unit = (size: number): Rational => (m.percentTable ? R(100 * size, m.n) : R(size));
  const F = (index: number): Rational => unit(sumFrom(m.freqs, 0, index));
  const all = unit(m.n);
  const [from, to] = ((): [Rational | null, Rational] => {
    switch (c.style) {
      case "exact":
        return [F(c.i - 1), F(c.i)];
      case "atMost":
        return [null, F(c.i)];
      case "lessThan":
        return [null, F(c.i - 1)];
      case "atLeast":
        return [F(c.i - 1), all];
      case "moreThan":
        return [F(c.i), all];
      case "between":
        return [F(c.i - 1), F(c.j)];
    }
  })();
  const value = from ? to.sub(from) : to;
  const sign = m.percentTable ? "\\%" : "";
  const read = from ? `$${statLatex(to)}${sign} - ${statLatex(from)}${sign} = ${statLatex(value)}${sign}$` : `$${statLatex(value)}${sign}$`;
  if (c.percent === m.percentTable) return read;
  return m.percentTable
    ? `${read}, cioè $${statLatex(value.div(100))} \\cdot ${m.n} = ${sizeOf(m.freqs, c)}$`
    : `${read} su $${m.n}$, cioè ${il(R(100 * sizeOf(m.freqs, c), m.n))}`;
}

function tolPlan(m: TolModel): TolPlan {
  const s = surveyOf(m);
  const [right, ...wrong] = m.claims as [Claim, ...Claim[]];
  const option = (c: Claim): TolOption => ({ text: claimText(m, c), key: claimText(m, c) });
  const cells = m.values.map((_, i) => (m.percentTable ? `${statLatex(R(100 * sumFrom(m.freqs, 0, i), m.n))}\\%` : sumFrom(m.freqs, 0, i)));
  return {
    prompt: `${s.intro(m.n)} La tabella dà le frequenze ${m.percentTable ? "percentuali " : ""}cumulate:\n\n$$${frequencyTableLatex(s.label, m.values, cells, "\\text{cumulata}")}$$\n\nDalla tabella si deduce che:`,
    correct: option(right),
    slips: wrong.map((c) => ({ ...option(c), error: c.error ?? "STAT.FREQUENZA_CUMULATA" })),
    steps: [
      `**Come si legge.** Ogni colonna conta i dati con quella modalità **o una minore**. Per una modalità sola, o per un tratto, si fa la differenza tra due colonne; per «almeno» e «più di» si parte dal totale, ${m.percentTable ? "$100\\%$" : `$${m.n}$`}.`,
      `**L'affermazione giusta.** «${cap(claimText(m, right))}»: ${truthText(m, right)}.`,
      ...wrong.map((c) => `**Non** «${claimText(m, c)}»: ${c.style === "atMost" || c.style === "lessThan" ? "si legge" : "il conto è"} ${truthText(m, c)}.`),
    ],
    hints: ["La colonna di una modalità comprende anche tutte quelle prima: come trovi quanti dati ha lei sola?", `Per ogni affermazione chiediti quali modalità comprende («più di» esclude il numero, «almeno» lo comprende) e se parla di una percentuale o di quanti sono.`],
  };
}

/** I dati scritti uno per uno: quelli che rendono vera ogni frase si contano, e il numero si rilegge dalla frase. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const data = expand(m.values, m.freqs);
  if (data.length !== m.n) return false;
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => {
    const claim = m.claims.find((c) => claimText(m, c) === option);
    const shown = numberIn(option);
    if (!claim || !shown) return false;
    const [u, v] = [m.values[claim.i] ?? 0, m.values[claim.j] ?? 0];
    const tests: Record<Style, (x: number) => boolean> = { exact: (x) => x === u, atMost: (x) => x <= u, lessThan: (x) => x < u, atLeast: (x) => x >= u, moreThan: (x) => x > u, between: (x) => x >= u && x <= v };
    const hits = data.filter(tests[claim.style]).length;
    return option.includes("%") ? shown.eq(R(100 * hits, m.n)) : shown.eq(hits);
  });
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A01",
  lesson: "V1.M14.L01",
  title: "Frequenze relative, percentuali e cumulate",
  levels: [1, 2, 3, 4],
  errors: ["STAT.FREQUENZA_RELATIVA", "STAT.FREQUENZA_CUMULATA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
