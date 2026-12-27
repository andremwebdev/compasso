// V1.M13.A04.g1 — Probabilità classica: casi favorevoli su casi possibili, contati (risposta: una frazione).
//
// Costruzione all'indietro: si sceglie prima l'esperimento (due dadi, un'urna, un mazzo di 40 carte) e
// l'evento come numero di esiti di ogni tipo; la probabilità è il rapporto tra i conteggi, ridotto.
//
// Livello 1: due dadi (somma, facce uguali, differenza); due palline estratte insieme, dello stesso colore.
// Livello 2: due palline di colori diversi; urne con tre colori; tre palline estratte insieme.
// Livello 3: tre palline, una per colore, oppure due di un colore e una di un altro; mani di carte con
//            un numero dato di figure (o di carte di denari).
//
// Errori tipici, rifatti sui numeri:
//   STAT.CASI_NON_EQUIPROBABILI  i valori della somma (o delle coppie senza ordine, o delle combinazioni di
//                                colori) presi come casi ugualmente probabili;
//   STAT.ORDINE_CONTA            casi possibili contati con l'ordine (disposizioni), favorevoli senza;
//   STAT.RIPETIZIONE             come se le palline o le carte si rimettessero dentro (estrazioni con
//                                reinserimento);
//   STAT.SCELTE_SOMMATE          i modi di scegliere da ogni colore sommati invece che moltiplicati.
//
// Verifica: elencando lo spazio campionario (le 36 coppie dei dadi, tutti i sottoinsiemi di palline o di
// carte) e contando gli esiti dell'evento uno per uno.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, dispositions, fracChain, multinomial, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A04.g1";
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

type DiceEvent = { readonly kind: "sum"; readonly s: number } | { readonly kind: "equal" } | { readonly kind: "difference"; readonly d: number };

/** Il mazzo: due categorie di carte (figure e no, denari e no). */
type Deck = "figures" | "coins";
const DECK: Readonly<Record<Deck, { readonly counts: readonly [number, number]; readonly one: string; readonly many: string; readonly other: string }>> = {
  figures: { counts: [12, 28], one: "figura", many: "figure", other: "carte che non sono figure" },
  coins: { counts: [10, 30], one: "carta di denari", many: "carte di denari", other: "carte degli altri semi" },
};

type Model =
  | { readonly kind: "dice"; readonly event: DiceEvent }
  /** Palline: counts per colore (indici in COLORS), k estratte insieme, target palline di ogni colore. */
  | { readonly kind: "urn"; readonly colors: readonly number[]; readonly counts: readonly number[]; readonly k: number; readonly target: readonly number[] }
  /** Carte: k pescate insieme, target[0] della categoria e target[1] no. */
  | { readonly kind: "cards"; readonly deck: Deck; readonly k: number; readonly target: readonly [number, number] };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Gli eventi sui due dadi: le undici somme, le facce uguali, quattro differenze (la 3 ha probabilità 1/6 come le 6 differenze). */
const DICE_EVENTS: readonly DiceEvent[] = [
  ...Array.from({ length: 11 }, (_, i): DiceEvent => ({ kind: "sum", s: i + 2 })),
  { kind: "equal" },
  ...[1, 2, 4, 5].map((d): DiceEvent => ({ kind: "difference", d })),
];

function buildDice(rng: Rng_): Model {
  return { kind: "dice", event: rng.pick(DICE_EVENTS) };
}

function urn(rng: Rng_, colorCount: number, min: number, max: number, k: number, target: readonly number[]): Model {
  const colors = rng.sample([0, 1, 2, 3, 4, 5], colorCount);
  const counts = colors.map((_, i) => rng.int(Math.max(min, target[i] ?? 0), max));
  return { kind: "urn", colors, counts, k, target };
}

function buildLevel1(rng: Rng_): Model {
  if (rng.int(0, 2) === 0) return buildDice(rng);
  return urn(rng, 2, 2, 9, 2, [2, 0]);
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["different", "three", "triple"] as const);
  switch (form) {
    case "different":
      return urn(rng, 2, 2, 9, 2, [1, 1]);
    case "three":
      return urn(rng, 3, 1, 7, 2, rng.pick([[2, 0, 0], [1, 1, 0]] as const));
    case "triple":
      return urn(rng, 2, 3, 9, 3, [3, 0]);
  }
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["each", "mixed", "mixed", "cards"] as const);
  switch (form) {
    case "each":
      return urn(rng, 3, 2, 7, 3, [1, 1, 1]);
    case "mixed":
      return urn(rng, 2, 2, 9, 3, [2, 1]);
    case "cards": {
      const k = rng.int(2, 3);
      const j = rng.int(0, k);
      return { kind: "cards", deck: rng.pick(["figures", "coins"] as const), k, target: [j, k - j] };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    const values = [rightValue(model), ...wrong.map((w) => w.value)];
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits(values, MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const FACES = [1, 2, 3, 4, 5, 6];
/** Vero se la coppia (a; b) fa parte dell'evento. */
function inEvent(event: DiceEvent, a: number, b: number): boolean {
  switch (event.kind) {
    case "sum":
      return a + b === event.s;
    case "equal":
      return a === b;
    case "difference":
      return Math.abs(a - b) === event.d;
  }
}

/** Le coppie ordinate dell'evento (formula: si contano per righe, una faccia del primo dado alla volta). */
function diceFavourable(event: DiceEvent): number {
  switch (event.kind) {
    case "sum":
      return 6 - Math.abs(event.s - 7);
    case "equal":
      return 6;
    case "difference":
      return 2 * (6 - event.d);
  }
}

/** Le coppie senza ordine dell'evento. */
function diceUnordered(event: DiceEvent): number {
  switch (event.kind) {
    case "sum":
      return Math.floor((6 - Math.abs(event.s - 7) + 1) / 2);
    case "equal":
      return 6;
    case "difference":
      return 6 - event.d;
  }
}

/** I valori che può prendere la grandezza dell'evento (11 somme, uguali o diverse, 6 differenze). */
const diceValues = (event: DiceEvent): number => (event.kind === "sum" ? 11 : event.kind === "equal" ? 2 : 6);

/** Categorie (quante per tipo), estratte e target delle estrazioni insieme. */
function drawOf(model: Exclude<Model, { kind: "dice" }>): { counts: readonly number[]; k: number; target: readonly number[] } {
  return model.kind === "urn" ? model : { counts: DECK[model.deck].counts, k: model.k, target: model.target };
}

const productOf = (xs: readonly number[]): number => xs.reduce((p, x) => p * x, 1);

function favourable(model: Exclude<Model, { kind: "dice" }>): number {
  const { counts, target } = drawOf(model);
  return productOf(counts.map((c, i) => binomial(c, target[i] ?? 0)));
}

function possible(model: Exclude<Model, { kind: "dice" }>): number {
  const { counts, k } = drawOf(model);
  return binomial(counts.reduce((s, c) => s + c, 0), k);
}

function rightValue(model: Model): Rational {
  if (model.kind === "dice") return R(diceFavourable(model.event), 36);
  return R(favourable(model), possible(model));
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  if (model.kind === "dice") {
    c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: R(1, diceValues(model.event)) });
    c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: R(diceUnordered(model.event), 21) });
  } else {
    const { counts, k, target } = drawOf(model);
    const N = counts.reduce((s, x) => s + x, 0);
    const used = target.filter((t) => t > 0).length;
    // Combinazioni di tipi (quante per tipo): binomial(m + k − 1, k) con m tipi.
    const kinds = binomial(counts.length + k - 1, k);
    c.push({ error: "STAT.ORDINE_CONTA", value: R(favourable(model), dispositions(N, k)) });
    c.push({ error: "STAT.RIPETIZIONE", value: R(multinomial(target) * productOf(counts.map((x, i) => x ** (target[i] ?? 0))), N ** k) });
    c.push({ error: "STAT.SCELTE_SOMMATE", value: used >= 2 ? R(counts.map((x, i) => ((target[i] ?? 0) > 0 ? binomial(x, target[i] ?? 0) : 0)).reduce((s, x) => s + x, 0), possible(model)) : null });
    c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: R(1, kinds) });
  }
  return numberWrongs(rightValue(model), c, true).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come frazione.";
const color = (i: number): { one: string; many: string } => COLORS[i] ?? COLORS[0]!;
const NUMBER_WORDS = ["", "una", "due", "tre"];

function diceEventText(event: DiceEvent): string {
  switch (event.kind) {
    case "sum":
      return `la somma dei due numeri sia $${event.s}$`;
    case "equal":
      return "escano due numeri uguali";
    case "difference":
      return `la differenza tra il numero più grande e il più piccolo sia $${event.d}$`;
  }
}

/** «tutte e due rosse», «una rossa e una blu», «due rosse e una nera», «una per colore». */
function urnEventText(model: Extract<Model, { kind: "urn" }>): string {
  const { target, colors, k } = model;
  if (target.length === 3 && target.every((t) => t === 1)) return "una per colore";
  const parts = target
    .map((t, i) => ({ t, c: colors[i] ?? 0 }))
    .filter(({ t }) => t > 0)
    .map(({ t, c }) => (t === k ? `tutte e ${NUMBER_WORDS[k]} ${color(c).many}` : `${NUMBER_WORDS[t]} ${t === 1 ? color(c).one : color(c).many}`));
  if (parts.length === 2 && model.counts.length === 2 && k === 2) return "di colori diversi";
  return parts.join(" e ");
}

function promptOf(model: Model): string {
  switch (model.kind) {
    case "dice":
      return `Si lanciano due dadi. Qual è la probabilità che ${diceEventText(model.event)}? ${TAIL}`;
    case "urn": {
      const items = model.counts.map((n, i) => `$${n}$ ${i === 0 ? (n === 1 ? "pallina " : "palline ") : ""}${n === 1 ? color(model.colors[i] ?? 0).one : color(model.colors[i] ?? 0).many}`);
      const content = items.length === 2 ? `${items[0]} e ${items[1]}` : `${items[0]}, ${items[1]} e ${items[2]}`;
      return `Un'urna contiene ${content}. Se ne estraggono $${model.k}$ insieme. Qual è la probabilità che siano ${urnEventText(model)}? ${TAIL}`;
    }
    case "cards": {
      const deck = DECK[model.deck];
      const [j] = model.target;
      const event = j === model.k ? `che siano tutte ${deck.many}` : j === 0 ? `che nessuna sia una ${deck.one}` : `di avere esattamente $${j}$ ${j === 1 ? deck.one : deck.many}`;
      return `Da un mazzo di $40$ carte (quattro semi da $10$ carte: denari, coppe, spade e bastoni, con $3$ figure per seme) se ne pescano $${model.k}$ insieme. Qual è la probabilità ${event}? ${TAIL}`;
    }
  }
}

const falling = (n: number, k: number): string => Array.from({ length: k }, (_, i) => n - i).join(" \\cdot ");
const binomCalc = (n: number, k: number): string => (k === 0 ? `\\binom{${n}}{0} = 1` : k === 1 ? `\\binom{${n}}{1} = ${n}` : `\\binom{${n}}{${k}} = \\frac{${falling(n, k)}}{${k}!} = ${binomial(n, k)}`);

function stepsOf(model: Model): SolutionStep[] {
  if (model.kind === "dice") {
    const pairs: string[] = [];
    for (const a of FACES) for (const b of FACES) if (inEvent(model.event, a, b)) pairs.push(`(${a};\\ ${b})`);
    const fav = diceFavourable(model.event);
    return [
      step(`**I casi possibili.** Le coppie ordinate (primo dado; secondo dado): $6 \\cdot 6 = 36$, tutte ugualmente probabili.`),
      step(`**I casi favorevoli.** Le coppie dell'evento, contando $(a;\\ b)$ e $(b;\\ a)$ come esiti diversi: $${pairs.join(",\\ ")}$. Sono $${fav}$.`),
      step(`**La probabilità.**`, `P = ${fracChain(fav, 36)}`),
    ];
  }
  const { counts, k, target } = drawOf(model);
  const N = counts.reduce((s, x) => s + x, 0);
  const names = model.kind === "urn" ? model.colors.map((c) => `palline ${color(c).many}`) : [DECK[model.deck].many, DECK[model.deck].other];
  const used = counts.map((x, i) => ({ x, t: target[i] ?? 0, name: names[i] ?? "" })).filter(({ t }) => t > 0);
  const fav = favourable(model);
  const pos = possible(model);
  return [
    step(`**I casi possibili.** Si estraggono $${k}$ ${model.kind === "urn" ? "palline" : "carte"} insieme, quindi l'ordine non conta: i casi sono i gruppi di $${k}$ tra $${N}$, tutti ugualmente probabili.`, binomCalc(N, k)),
    step(
      used.length === 1
        ? `**I casi favorevoli.** Tutte tra le $${used[0]?.x}$ ${used[0]?.name}: $${binomCalc(used[0]?.x ?? 0, used[0]?.t ?? 0)}$.`
        : `**I casi favorevoli.** Per il principio fondamentale si moltiplicano i modi di scegliere da ogni gruppo: ${used.map(({ x, t, name }) => `$${t}$ tra le $${x}$ ${name}, $${binomCalc(x, t)}$`).join("; ")}. In tutto $${used.map(({ x, t }) => binomial(x, t)).join(" \\cdot ")} = ${fav}$.`,
    ),
    step(`**La probabilità.** Favorevoli su possibili, contati tutti e due senza ordine:`, `P = ${fracChain(fav, pos)}`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.kind === "dice") return ["Quali sono i casi ugualmente probabili: le somme possibili o le coppie di facce?", "Conta le coppie ordinate dell'evento tra le $36$: $(1;\\ 3)$ e $(3;\\ 1)$ sono due esiti diversi."];
  return ["Si estrae tutto insieme: l'ordine conta? Conta casi possibili e favorevoli nello stesso modo.", "Casi possibili: un coefficiente binomiale. Casi favorevoli: i modi di scegliere da ogni gruppo, moltiplicati."];
}

function draftOf(model: Model): ExerciseDraft {
  // I casi favorevoli contati senza ordine, su 36 (fuori da wrongCandidates, che decide quali numeri vanno bene: D04-04).
  const unordered = model.kind === "dice"
    ? { error: "STAT.CASI_NON_EQUIPROBABILI" as const, value: R(diceUnordered(model.event), 36), note: "I $36$ casi possibili sono coppie **ordinate**: primo dado, secondo dado. Anche i casi favorevoli si contano così: quando i due numeri sono diversi, $(a; b)$ e $(b; a)$ sono due casi." }
    : null;
  const wrong = numberWrongs(rightValue(model), [unordered, ...wrongCandidates(model)], true, 6);
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Tutti i sottoinsiemi di k elementi di {0, …, N − 1}, uno per uno: si conta quanti soddisfano il test. */
function countSubsets(N: number, k: number, test: (chosen: readonly number[]) => boolean): { hits: number; total: number } {
  let hits = 0;
  let total = 0;
  const chosen: number[] = [];
  const go = (from: number): void => {
    if (chosen.length === k) {
      total++;
      if (test(chosen)) hits++;
      return;
    }
    for (let i = from; i < N; i++) {
      chosen.push(i);
      go(i + 1);
      chosen.pop();
    }
  };
  go(0);
  return { hits, total };
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  if (model.kind === "dice") {
    let hits = 0;
    for (const a of FACES) for (const b of FACES) if (inEvent(model.event, a, b)) hits++;
    return answer.eq(R(hits, 36));
  }
  const { counts, k, target } = drawOf(model);
  // Ogni oggetto ha il suo tipo: i primi counts[0] del tipo 0, poi counts[1] del tipo 1, e così via.
  const typeOf: number[] = counts.flatMap((c, i) => Array.from({ length: c }, () => i));
  const { hits, total } = countSubsets(typeOf.length, k, (chosen) => target.every((t, i) => chosen.filter((x) => typeOf[x] === i).length === t));
  return answer.eq(R(hits, total));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A04",
  lesson: "V1.M13.L04",
  title: "Probabilità classica",
  levels: [1, 2, 3],
  errors: ["STAT.CASI_NON_EQUIPROBABILI", "STAT.ORDINE_CONTA", "STAT.RIPETIZIONE", "STAT.SCELTE_SOMMATE"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
