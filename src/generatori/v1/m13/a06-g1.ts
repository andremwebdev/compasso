// V1.M13.A06.g1 — Probabilità condizionata e dell'intersezione, con il teorema del prodotto
// (risposta: una frazione).
//
// Costruzione all'indietro: si sceglie prima l'urna (o il mazzo) e la sequenza di estrazioni; la risposta è
// il prodotto delle probabilità di ogni estrazione, ognuna calcolata sapendo come sono andate le precedenti.
//
// Livello 1: due estrazioni in un ordine dato, senza o con reinserimento; la seconda estrazione sapendo
//            com'è andata la prima.
// Livello 2: due o tre estrazioni in un ordine dato, con colori diversi (anche tre colori); due carte
//            pescate una dopo l'altra.
// Livello 3: estrazioni senza reinserimento «in qualunque ordine»: si sommano i percorsi, che hanno tutti
//            la stessa probabilità.
//
// Errori tipici, rifatti sui numeri:
//   STAT.INDIPENDENZA            le probabilità moltiplicate come se l'urna non cambiasse (senza reinserimento);
//   STAT.RIPETIZIONE             con reinserimento, l'urna fatta cambiare come se non si rimettesse la pallina;
//   STAT.ORDINE_CONTA            l'ordine dimenticato: «prima rossa, poi blu» contato in tutti e due gli ordini,
//                                oppure «in qualunque ordine» contato con un ordine solo;
//   STAT.SCELTE_SOMMATE          le probabilità delle estrazioni successive sommate invece che moltiplicate;
//   STAT.CONDIZIONATA_SCAMBIATA  P(prima | seconda) al posto di P(seconda | prima).
//
// Verifica: elencando tutte le sequenze di estrazioni possibili (palline o carte numerate, ugualmente
// probabili) e contando quelle dell'evento, senza il teorema del prodotto.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { latexOf, multinomial, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A06.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 100_000;
const MAX_DEN = 100_000;

const COLORS: readonly { readonly one: string; readonly many: string }[] = [
  { one: "rossa", many: "rosse" },
  { one: "blu", many: "blu" },
  { one: "bianca", many: "bianche" },
  { one: "nera", many: "nere" },
  { one: "verde", many: "verdi" },
  { one: "gialla", many: "gialle" },
];
const DECK_TEXT = "un mazzo di $40$ carte (quattro semi; in ogni seme un asso, le carte dal $2$ al $7$ e tre figure)";
/** Categorie disgiunte del mazzo: quante sono e come si dicono. */
const CARD_KINDS: readonly { readonly count: number; readonly one: string; readonly many: string }[] = [
  { count: 4, one: "un asso", many: "assi" },
  { count: 12, one: "una figura", many: "figure" },
  { count: 24, one: "una carta dal $2$ al $7$", many: "carte dal $2$ al $7$" },
];

type Model =
  /**
   * Estrazioni da categorie (palline di colori, o carte): counts per categoria, la sequenza (indici delle
   * categorie, nell'ordine), con o senza reinserimento; anyOrder: l'evento è «in qualunque ordine».
   */
  | {
      readonly kind: "draws";
      readonly source: { readonly kind: "urn"; readonly colors: readonly number[] } | { readonly kind: "cards" };
      readonly counts: readonly number[];
      readonly sequence: readonly number[];
      readonly replace: boolean;
      readonly anyOrder: boolean;
    }
  /** Senza reinserimento: sapendo che la prima è del tipo `first`, la seconda è del tipo `second`. */
  | { readonly kind: "given"; readonly colors: readonly number[]; readonly counts: readonly number[]; readonly first: number; readonly second: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function urnDraws(rng: Rng_, colorCount: number, k: number, replace: boolean, distinct: boolean, anyOrder = false): Model {
  const colors = rng.sample([0, 1, 2, 3, 4, 5], colorCount);
  let sequence: number[];
  do sequence = Array.from({ length: k }, () => rng.int(0, colorCount - 1));
  while (distinct && new Set(sequence).size < 2);
  const counts = colors.map((_, i) => rng.int(Math.max(2, sequence.filter((s) => s === i).length + 1), 8));
  return { kind: "draws", source: { kind: "urn", colors }, counts, sequence, replace, anyOrder };
}

function cardDraws(rng: Rng_, anyOrder: boolean): Model {
  const first = rng.int(0, 2);
  const second = anyOrder ? rng.intExcept(0, 2, [first]) : rng.int(0, 2);
  return { kind: "draws", source: { kind: "cards" }, counts: CARD_KINDS.map((c) => c.count), sequence: [first, second], replace: false, anyOrder };
}

/** Le forme di ogni livello: la forma si sceglie una volta sola, poi si estrae dentro la forma finché i numeri vanno bene. */
type Builder = (rng: Rng_) => Model;

function formOf(level: number, rng: Rng_): Builder {
  if (level === 1) {
    const form = rng.pick(["without", "without", "with", "given"] as const);
    switch (form) {
      case "without":
        return (r) => urnDraws(r, 2, 2, false, false);
      case "with":
        return (r) => urnDraws(r, 2, 2, true, true);
      case "given":
        return (r) => {
          const colors = r.sample([0, 1, 2, 3, 4, 5], 2);
          const counts = colors.map(() => r.int(2, 9));
          const first = r.int(0, 1);
          return { kind: "given", colors, counts, first, second: 1 - first };
        };
    }
  }
  if (level === 2) {
    const form = rng.int(0, 9) === 0 ? "cards" : rng.pick(["without", "without", "without", "with", "with"] as const);
    switch (form) {
      case "without":
        return (r) => urnDraws(r, r.pick([2, 3] as const), r.int(2, 3), false, true);
      case "with":
        return (r) => urnDraws(r, r.pick([2, 3] as const), 3, true, true);
      case "cards":
        return (r) => cardDraws(r, false);
    }
  }
  // Livello 3. Con tre estrazioni servono tre colori: con due la somma sbagliata dei fattori supera sempre 1.
  const form = rng.int(0, 11) === 0 ? "cards" : rng.pick(["two", "three"] as const);
  switch (form) {
    case "two":
      return (r) => urnDraws(r, r.pick([2, 3] as const), 2, false, true, true);
    case "three":
      return (r) => urnDraws(r, 3, 3, false, true, true);
    case "cards":
      return (r) => cardDraws(r, true);
  }
}

function buildModel(level: number, rng: Rng_): Model {
  const build = formOf(level, rng);
  for (;;) {
    const model = build(rng);
    const wrong = wrongCandidates(model);
    const values = [rightValue(model), ...wrong.map((w) => w.value)];
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits(values, MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

type Draws = Extract<Model, { kind: "draws" }>;
const total = (counts: readonly number[]): number => counts.reduce((s, x) => s + x, 0);

/** I fattori del percorso: la probabilità di ogni estrazione, sapendo le precedenti (o sempre la stessa urna). */
function factors(counts: readonly number[], sequence: readonly number[], replace: boolean): Rational[] {
  const left = [...counts];
  let N = total(counts);
  return sequence.map((s) => {
    const f = R(left[s] ?? 0, N);
    if (!replace) {
      left[s] = (left[s] ?? 0) - 1;
      N--;
    }
    return f;
  });
}

const productOf = (xs: readonly Rational[]): Rational => xs.reduce((p, x) => p.mul(x), R(1));
const sumOf = (xs: readonly Rational[]): Rational => xs.reduce((p, x) => p.add(x), R(0));

/** Quanti ordini diversi ha la sequenza (le sue permutazioni con ripetizione). */
function orders(sequence: readonly number[]): number {
  const groups = [...new Set(sequence)].map((s) => sequence.filter((x) => x === s).length);
  return multinomial(groups);
}

function rightValue(model: Model): Rational {
  if (model.kind === "given") return R(model.counts[model.second] ?? 0, total(model.counts) - 1);
  const path = productOf(factors(model.counts, model.sequence, model.replace));
  return model.anyOrder ? path.mul(orders(model.sequence)) : path;
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  if (model.kind === "given") {
    const N = total(model.counts);
    c.push({ error: "STAT.INDIPENDENZA", value: R(model.counts[model.second] ?? 0, N) });
    c.push({ error: "STAT.CONDIZIONATA_SCAMBIATA", value: R(model.counts[model.first] ?? 0, N - 1) });
  } else {
    const path = factors(model.counts, model.sequence, model.replace);
    const other = factors(model.counts, model.sequence, !model.replace);
    const k = orders(model.sequence);
    if (model.anyOrder) {
      c.push({ error: "STAT.ORDINE_CONTA", value: productOf(path) });
      c.push({ error: "STAT.INDIPENDENZA", value: productOf(other).mul(k) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: sumOf(path) });
    } else {
      c.push({ error: model.replace ? "STAT.RIPETIZIONE" : "STAT.INDIPENDENZA", value: productOf(other) });
      c.push({ error: "STAT.ORDINE_CONTA", value: k > 1 ? productOf(path).mul(k) : null });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: sumOf(path) });
    }
  }
  return numberWrongs(rightValue(model), c, true).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come frazione.";
const ORDINALS = ["la prima", "la seconda", "la terza"];
const NUMBER_WORDS = ["", "una", "due", "tre"];
const color = (i: number): { one: string; many: string } => COLORS[i] ?? COLORS[0]!;

/** «$5$ palline rosse, $3$ blu e $2$ verdi». */
function urnContent(colors: readonly number[], counts: readonly number[]): string {
  const items = counts.map((n, i) => `$${n}$ ${i === 0 ? "palline " : ""}${color(colors[i] ?? 0).many}`);
  return items.length === 2 ? `${items[0]} e ${items[1]}` : `${items[0]}, ${items[1]} e ${items[2]}`;
}

/** Il nome singolare della categoria i (colore o tipo di carta). */
function oneOf(model: Draws, i: number): string {
  return model.source.kind === "urn" ? color(model.source.colors[i] ?? 0).one : (CARD_KINDS[i]?.one ?? "");
}

/** «la prima sia rossa e la seconda blu», «la prima sia un asso e la seconda una figura». */
function sequenceText(model: Draws): string {
  const parts = model.sequence.map((s, i) => `${ORDINALS[i]} ${i === 0 ? "sia " : ""}${oneOf(model, s)}`);
  return parts.length === 2 ? `${parts[0]} e ${parts[1]}` : `${parts[0]}, ${parts[1]} e ${parts[2]}`;
}

/** «una rossa e una blu», «due rosse e una blu», «un asso e una figura». */
function anyOrderText(model: Draws): string {
  const kinds = [...new Set(model.sequence)].sort((a, b) => a - b);
  const parts = kinds.map((s) => {
    const n = model.sequence.filter((x) => x === s).length;
    if (model.source.kind === "cards") return CARD_KINDS[s]?.one ?? "";
    return `${NUMBER_WORDS[n]} ${n === 1 ? color(model.source.colors[s] ?? 0).one : color(model.source.colors[s] ?? 0).many}`;
  });
  return parts.length === 2 ? `${parts[0]} e ${parts[1]}` : `${parts[0]}, ${parts[1]} e ${parts[2]}`;
}

function promptOf(model: Model): string {
  if (model.kind === "given") {
    return `Un'urna contiene ${urnContent(model.colors, model.counts)}. Se ne estraggono $2$, una dopo l'altra, senza rimettere nell'urna la prima. Sapendo che la prima è ${color(model.colors[model.first] ?? 0).one}, qual è la probabilità che la seconda sia ${color(model.colors[model.second] ?? 0).one}? ${TAIL}`;
  }
  const k = model.sequence.length;
  if (model.source.kind === "cards") {
    const how = "una dopo l'altra, senza rimettere la prima nel mazzo";
    const event = model.anyOrder ? `di avere ${anyOrderText(model)}, in qualunque ordine` : `che ${sequenceText(model)}`;
    return `Da ${DECK_TEXT} si pescano $2$ carte, ${how}. Qual è la probabilità ${event}? ${TAIL}`;
  }
  const how = model.replace ? "rimettendo ogni volta nell'urna la pallina estratta" : "senza rimettere nell'urna le palline estratte";
  const event = model.anyOrder ? `di estrarre ${anyOrderText(model)}, in qualunque ordine` : `che ${sequenceText(model)}`;
  return `Un'urna contiene ${urnContent(model.source.colors, model.counts)}. Se ne estraggono $${k}$, una dopo l'altra, ${how}. Qual è la probabilità ${event}? ${TAIL}`;
}

const L = (r: Rational): string => latexOf(r);

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  if (model.kind === "given") {
    const N = total(model.counts);
    const first = color(model.colors[model.first] ?? 0);
    const second = color(model.colors[model.second] ?? 0);
    return [
      step(`**Che cosa si sa.** La prima è ${first.one}: nell'urna restano $${N - 1}$ palline, e le ${second.many} sono ancora $${model.counts[model.second]}$.`),
      step(`**La probabilità condizionata.** Si guarda solo l'urna dopo la prima estrazione:`, `P(\\text{seconda ${second.one}} \\mid \\text{prima ${first.one}}) = ${L(right)}`),
    ];
  }
  const path = factors(model.counts, model.sequence, model.replace);
  const product = `${path.map(L).join(" \\cdot ")} = ${L(productOf(path))}`;
  const N = total(model.counts);
  const intro = model.replace
    ? `**L'urna non cambia.** Ogni pallina si rimette dentro: a ogni estrazione le palline sono $${N}$, e le probabilità sono sempre le stesse (estrazioni indipendenti).`
    : `**L'urna cambia.** Ogni estrazione toglie un${model.source.kind === "cards" ? "a carta" : "a pallina"}: la probabilità di ogni estrazione si calcola sapendo com'è andata la precedente.`;
  const steps = [step(intro), step(`**Il teorema del prodotto.** Un fattore per ogni estrazione, nell'ordine:`, product)];
  if (model.anyOrder) {
    const k = orders(model.sequence);
    steps.push(step(`**In qualunque ordine.** Gli ordini possibili sono $${k}$, e ogni percorso ha la stessa probabilità (gli stessi fattori, in un altro ordine). I percorsi sono incompatibili: si sommano.`, `P = ${k} \\cdot ${L(productOf(path))} = ${L(right)}`));
  }
  return steps;
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.kind === "given") return ["Che cosa sai già? Com'è fatta l'urna dopo la prima estrazione?", "Conta le palline rimaste e quelle del colore che ti interessa."];
  if (model.anyOrder) return ["In quanti ordini diversi può succedere?", "Calcola la probabilità di un ordine con il teorema del prodotto, poi moltiplica per il numero degli ordini."];
  return model.replace
    ? ["Dopo ogni estrazione l'urna torna com'era?", "Le estrazioni sono indipendenti: moltiplica le probabilità di ogni estrazione."]
    : ["Dopo ogni estrazione l'urna è la stessa di prima?", "Teorema del prodotto: ogni fattore si calcola sapendo che cosa è già uscito."];
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map((w) => ({ error: w.error, value: num(w.value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Tutte le sequenze di k oggetti numerati (distinti se senza reinserimento): conta quelle che passano il test. */
function countSequences(N: number, k: number, replace: boolean, test: (seq: readonly number[]) => boolean): { hits: number; total: number } {
  let hits = 0;
  let all = 0;
  const seq: number[] = [];
  const go = (): void => {
    if (seq.length === k) {
      all++;
      if (test(seq)) hits++;
      return;
    }
    for (let i = 0; i < N; i++) {
      if (!replace && seq.includes(i)) continue;
      seq.push(i);
      go();
      seq.pop();
    }
  };
  go();
  return { hits, total: all };
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  const typeOf: number[] = model.counts.flatMap((c, i) => Array.from({ length: c }, () => i));
  if (model.kind === "given") {
    // Probabilità condizionata come rapporto di conteggi: |prima e seconda| / |prima|.
    const both = countSequences(typeOf.length, 2, false, (s) => typeOf[s[0] ?? 0] === model.first && typeOf[s[1] ?? 0] === model.second).hits;
    const first = countSequences(typeOf.length, 2, false, (s) => typeOf[s[0] ?? 0] === model.first).hits;
    return answer.eq(R(both, first));
  }
  const want = [...model.sequence].sort((a, b) => a - b).join(",");
  const { hits, total: all } = countSequences(typeOf.length, model.sequence.length, model.replace, (s) => {
    const types = s.map((x) => typeOf[x] ?? -1);
    return model.anyOrder ? [...types].sort((a, b) => a - b).join(",") === want : types.every((t, i) => t === model.sequence[i]);
  });
  return answer.eq(R(hits, all));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A06",
  lesson: "V1.M13.L06",
  title: "Probabilità condizionata e teorema del prodotto",
  levels: [1, 2, 3],
  errors: ["STAT.INDIPENDENZA", "STAT.RIPETIZIONE", "STAT.ORDINE_CONTA", "STAT.SCELTE_SOMMATE", "STAT.CONDIZIONATA_SCAMBIATA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
