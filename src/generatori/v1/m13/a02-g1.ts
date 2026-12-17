// V1.M13.A02.g1 — Disposizioni e permutazioni, semplici e con ripetizione (risposta: un numero intero).
//
// Costruzione all'indietro: si sceglie prima il modello (n e k, oppure i gruppi di oggetti uguali), poi la
// situazione che lo ha; la risposta è il numero dato dalla formula.
//
// Livello 1: D(n, k), D'(n, k), P(n) chiesti con il simbolo, oppure «parole» di k lettere scelte tra n,
//            tutte diverse o anche ripetute.
// Livello 2: anagrammi (o file di palline) con due gruppi di oggetti uguali di grandezza diversa; parole o
//            numeri di k elementi tutti diversi.
// Livello 3: file di oggetti con tre gruppi di oggetti uguali (almeno due gruppi con più di un oggetto).
//
// Errori tipici, rifatti sui numeri:
//   STAT.RIPETIZIONE      n^k al posto di D(n, k), o D(n, k) al posto di n^k; n^n al posto di n!;
//   STAT.ORDINE_CONTA     le combinazioni C(n, k) al posto delle disposizioni;
//   STAT.SCELTE_SOMMATE   le possibilità dei posti sommate invece che moltiplicate;
//   STAT.ELEMENTI_UGUALI  n! senza dividere, o diviso per il fattoriale di un gruppo solo (o di due su tre).
//
// Verifica: per un'altra strada. Disposizioni come n!/(n − k)!, potenze come prodotto ripetuto, file con
// oggetti uguali contate per ricorsione sul primo posto (countArrangements), senza la formula.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, countArrangements, dispositions, factorialOf, latexOf, multinomial, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A02.g1";
type Rng_ = GeneratorContext["rng"];
const LIMIT = 1_000_000;

const ALPHABET = ["A", "B", "C", "D", "E", "F", "G", "H", "L", "M", "N", "P", "R", "S", "T"];
/** Parole vere con due gruppi di lettere uguali di grandezza diversa (L2) o tre gruppi (L3). */
const WORDS2: readonly string[] = ["MAMMA", "PAPPA", "BANANA", "ANANAS", "CICCIO", "MAMMINA"];
const WORDS3: readonly string[] = ["TARTARUGA", "TATUAGGIO", "ASSASSINA", "MAMMELLA", "CARAMELLA"];
const COLORS: readonly { readonly one: string; readonly many: string }[] = [
  { one: "rossa", many: "rosse" },
  { one: "blu", many: "blu" },
  { one: "verde", many: "verdi" },
  { one: "gialla", many: "gialle" },
  { one: "bianca", many: "bianche" },
  { one: "nera", many: "nere" },
];

type Symbol_ = "D" | "Dr" | "P";

type Model =
  /** Il valore di D(n, k), D'(n, k) o P(n), chiesto con il simbolo. */
  | { readonly kind: "symbol"; readonly symbol: Symbol_; readonly n: number; readonly k: number }
  /** Parole di k lettere scelte tra quelle date, tutte diverse o anche ripetute. */
  | { readonly kind: "words"; readonly letters: readonly string[]; readonly k: number; readonly repeat: boolean }
  /** Numeri di k cifre tutte diverse, con le cifre da 1 a m. */
  | { readonly kind: "digits"; readonly m: number; readonly k: number }
  /** File di oggetti a gruppi uguali: una parola (anagrammi), lettere date o palline colorate. */
  | { readonly kind: "row"; readonly groups: readonly number[]; readonly show: Show };

type Show = { readonly as: "word"; readonly word: string } | { readonly as: "letters"; readonly letters: readonly string[] } | { readonly as: "balls"; readonly colors: readonly number[] };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** I gruppi di lettere uguali di una parola, nell'ordine in cui le lettere compaiono. */
function groupsOfWord(word: string): { letters: string[]; groups: number[] } {
  const letters: string[] = [];
  const groups: number[] = [];
  for (const ch of word) {
    const i = letters.indexOf(ch);
    if (i < 0) {
      letters.push(ch);
      groups.push(1);
    } else groups[i] = (groups[i] as number) + 1;
  }
  return { letters, groups };
}

function sortedLetters(rng: Rng_, count: number): string[] {
  return [...rng.sample(ALPHABET, count)].sort((a, b) => ALPHABET.indexOf(a) - ALPHABET.indexOf(b));
}

function buildLevel1(rng: Rng_): Model {
  if (rng.bool()) {
    const symbol = rng.pick(["D", "D", "Dr", "Dr", "P"] as const);
    if (symbol === "P") return { kind: "symbol", symbol, n: rng.int(4, 7), k: 0 };
    const n = rng.int(3, 10);
    return { kind: "symbol", symbol, n, k: rng.int(2, Math.min(n, symbol === "D" ? 3 : 4)) };
  }
  const n = rng.int(3, 7);
  return { kind: "words", letters: sortedLetters(rng, n), k: rng.int(2, Math.min(n, 4)), repeat: rng.bool() };
}

/** Una fila con i gruppi dati: parola vera (se c'è), lettere scelte o palline colorate. */
function showOf(rng: Rng_, groups: readonly number[]): Show {
  if (rng.bool()) return { as: "letters", letters: sortedLetters(rng, groups.length) };
  return { as: "balls", colors: rng.sample([0, 1, 2, 3, 4, 5], groups.length) };
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["row", "row", "words", "digits"] as const);
  switch (form) {
    case "row": {
      if (rng.int(0, 3) === 0) {
        const word = rng.pick(WORDS2);
        return { kind: "row", groups: groupsOfWord(word).groups, show: { as: "word", word } };
      }
      const a = rng.int(2, 4);
      const b = rng.intExcept(2, 3, [a]);
      const singles = rng.int(0, 2);
      const groups = rng.shuffle([a, b, ...Array.from({ length: singles }, () => 1)]);
      return { kind: "row", groups, show: showOf(rng, groups) };
    }
    case "words": {
      const n = rng.int(5, 10);
      return { kind: "words", letters: sortedLetters(rng, n), k: rng.int(3, 4), repeat: false };
    }
    case "digits":
      return { kind: "digits", m: rng.int(5, 9), k: rng.int(3, 4) };
  }
}

function buildLevel3(rng: Rng_): Model {
  if (rng.int(0, 7) === 0) {
    const word = rng.pick(WORDS3);
    return { kind: "row", groups: groupsOfWord(word).groups, show: { as: "word", word } };
  }
  const a = rng.int(2, 4);
  const b = rng.int(2, 3);
  const c = rng.int(1, 3);
  const groups = rng.shuffle([a, b, c]);
  return { kind: "row", groups, show: showOf(rng, groups) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    const values = [R(rightValue(model)), ...wrong.map((w) => w.value)];
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits(values, LIMIT, 1)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

/** n e k delle disposizioni (o della potenza) del modello; n = k per le permutazioni. */
function nk(model: Exclude<Model, { kind: "row" }>): { n: number; k: number; repeat: boolean } {
  switch (model.kind) {
    case "symbol":
      return model.symbol === "P" ? { n: model.n, k: model.n, repeat: false } : { n: model.n, k: model.k, repeat: model.symbol === "Dr" };
    case "words":
      return { n: model.letters.length, k: model.k, repeat: model.repeat };
    case "digits":
      return { n: model.m, k: model.k, repeat: false };
  }
}

function rightValue(model: Model): number {
  if (model.kind === "row") return multinomial(model.groups);
  const { n, k, repeat } = nk(model);
  return repeat ? n ** k : dispositions(n, k);
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  if (model.kind === "row") {
    const n = model.groups.reduce((s, g) => s + g, 0);
    const big = model.groups.filter((g) => g > 1);
    c.push({ error: "STAT.ELEMENTI_UGUALI", value: R(factorialOf(n)) });
    // Diviso per un gruppo solo (prima il più grande), o per tutti i gruppi tranne uno.
    for (const g of [...big].sort((x, y) => y - x)) c.push({ error: "STAT.ELEMENTI_UGUALI", value: R(factorialOf(n) / factorialOf(g)) });
    if (big.length === 3) for (const skip of [...big].sort((x, y) => x - y)) c.push({ error: "STAT.ELEMENTI_UGUALI", value: R((factorialOf(n) * factorialOf(skip)) / big.reduce((p, g) => p * factorialOf(g), 1)) });
  } else {
    const { n, k, repeat } = nk(model);
    const sum = repeat ? n * k : Array.from({ length: k }, (_, i) => n - i).reduce((s, x) => s + x, 0);
    if (repeat) {
      c.push({ error: "STAT.RIPETIZIONE", value: k <= n ? R(dispositions(n, k)) : null });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
    } else {
      c.push({ error: "STAT.RIPETIZIONE", value: R(n ** k) });
      c.push({ error: "STAT.ORDINE_CONTA", value: k < n ? R(binomial(n, k)) : null });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
    }
  }
  return numberWrongs(R(rightValue(model)), c, false).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il numero.";
const list = (items: readonly string[]): string => `$${items.join(",\\ ")}$`;

/** Le palline: «$3$ palline rosse, $2$ blu e $1$ verde». */
function ballsText(groups: readonly number[], colors: readonly number[]): string {
  const parts = groups.map((g, i) => {
    const color = COLORS[colors[i] ?? 0] ?? COLORS[0]!;
    return `$${g}$ ${i === 0 ? (g === 1 ? "pallina " : "palline ") : ""}${g === 1 ? color.one : color.many}`;
  });
  return `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

/** Le lettere ripetute come nella fila: A, A, A, B, B, C. */
const lettersRow = (letters: readonly string[], groups: readonly number[]): string[] => letters.flatMap((l, i) => Array.from({ length: groups[i] ?? 1 }, () => l));

function promptOf(model: Model): string {
  switch (model.kind) {
    case "symbol": {
      const symbol = model.symbol === "D" ? `D_{${model.n},${model.k}}` : model.symbol === "Dr" ? `D'_{${model.n},${model.k}}` : `P_{${model.n}}`;
      return `Quanto vale $${symbol}$? ${TAIL}`;
    }
    case "words":
      return `Quante «parole» di $${model.k}$ lettere (anche senza senso) si possono scrivere con le lettere ${list(model.letters)}, ${model.repeat ? "se ogni lettera si può usare più volte" : "se le lettere devono essere tutte diverse"}? ${TAIL}`;
    case "digits":
      return `Quanti numeri di $${model.k}$ cifre, tutte diverse, si possono scrivere usando solo le cifre da $1$ a $${model.m}$? ${TAIL}`;
    case "row":
      switch (model.show.as) {
        case "word":
          return `Quanti sono gli anagrammi della parola ${model.show.word}, cioè le parole (anche senza senso) che si ottengono riordinandone tutte le lettere? ${TAIL}`;
        case "letters":
          return `Quante «parole» diverse (anche senza senso) si possono scrivere usando tutte le lettere ${list(lettersRow(model.show.letters, model.groups))}, ognuna una volta? ${TAIL}`;
        case "balls":
          return `In quanti modi diversi si possono mettere in fila ${ballsText(model.groups, model.show.colors)}? Le palline dello stesso colore sono uguali tra loro. ${TAIL}`;
      }
  }
}

const product = (xs: readonly number[]): string => xs.join(" \\cdot ");

/** Il nome di un gruppo di oggetti uguali, per i passaggi. */
function groupName(model: Extract<Model, { kind: "row" }>, i: number): string {
  const g = model.groups[i] ?? 1;
  switch (model.show.as) {
    case "word":
      return `$${g}$ lettere ${groupsOfWord(model.show.word).letters[i] ?? ""}`;
    case "letters":
      return `$${g}$ lettere ${model.show.letters[i] ?? ""}`;
    case "balls":
      return `$${g}$ palline ${(COLORS[model.show.colors[i] ?? 0] ?? COLORS[0]!).many}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  if (model.kind === "row") {
    const n = model.groups.reduce((s, g) => s + g, 0);
    const big = model.groups.map((g, i) => ({ g, i })).filter(({ g }) => g > 1);
    const denom = big.map(({ g }) => `${g}!`).join(" \\cdot ");
    const denomValue = big.reduce((p, { g }) => p * factorialOf(g), 1);
    return [
      step(`**Il modello.** Si mettono in fila $${n}$ oggetti, tutti, e alcuni sono uguali tra loro: ${big.map(({ i }) => groupName(model, i)).join(", ")}. Sono permutazioni con ripetizione.`),
      step(`**Se fossero tutti diversi** le file sarebbero $${n}! = ${factorialOf(n)}$. Ma scambiando tra loro oggetti uguali la fila non cambia: ogni fila vera è contata $${denom} = ${denomValue}$ volte.`),
      step(`**Il conto.** Si divide per il fattoriale di ogni gruppo di oggetti uguali:`, `\\frac{${n}!}{${denom}} = \\frac{${factorialOf(n)}}{${denomValue}} = ${latexOf(right)}`),
    ];
  }
  const { n, k, repeat } = nk(model);
  const factors = Array.from({ length: k }, (_, i) => (repeat ? n : n - i));
  if (model.kind === "symbol") {
    switch (model.symbol) {
      case "D":
        return [
          step(`**La formula.** $D_{n,k}$ è il prodotto di $k$ fattori che partono da $n$ e calano di uno: qui $${k}$ fattori da $${n}$ in giù.`),
          step(`**Il conto.**`, `D_{${n},${k}} = ${product(factors)} = ${latexOf(right)}`),
        ];
      case "Dr":
        return [
          step(`**La formula.** Con ripetizione ogni posto ha sempre $n$ scelte: $D'_{n,k} = n^k$.`),
          step(`**Il conto.**`, `D'_{${n},${k}} = ${n}^{${k}} = ${latexOf(right)}`),
        ];
      case "P":
        return [
          step(`**La formula.** Le permutazioni di $n$ elementi sono $P_n = n!$.`),
          step(`**Il conto.**`, `P_{${n}} = ${n}! = ${product(factors)} = ${latexOf(right)}`),
        ];
    }
  }
  const what = model.kind === "words" ? "lettere" : "cifre";
  return [
    step(
      repeat
        ? `**Il modello.** Sequenze ordinate di $${k}$ ${what} scelte tra $${n}$, anche ripetute: disposizioni con ripetizione, ogni posto ha sempre $${n}$ scelte.`
        : `**Il modello.** Sequenze ordinate di $${k}$ ${what} tutte diverse, scelte tra $${n}$: disposizioni semplici. L'ordine conta (cambiando l'ordine cambia la sequenza), e le scelte calano di uno a ogni posto.`,
    ),
    step(`**Il conto.**`, repeat ? `D'_{${n},${k}} = ${n}^{${k}} = ${latexOf(right)}` : `D_{${n},${k}} = ${product(factors)} = ${latexOf(right)}`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "symbol":
      return model.symbol === "Dr"
        ? ["L'apice dice che gli elementi si possono ripetere: quante scelte ha ogni posto?", "$D'_{n,k} = n^k$."]
        : model.symbol === "D"
          ? ["Quanti fattori ha il prodotto, e da quale numero parte?", "$D_{n,k}$: $k$ fattori che partono da $n$ e calano di uno."]
          : ["Le permutazioni di $n$ elementi sono le loro file: quanti modi ci sono?", "$P_n = n!$."];
    case "words":
    case "digits":
      return ["L'ordine conta? Gli elementi si possono ripetere?", model.kind === "words" && model.repeat ? "Con ripetizione ogni posto ha sempre le stesse scelte: è una potenza." : "Senza ripetizione le scelte calano di uno a ogni posto: è $D_{n,k}$."];
    case "row":
      return ["Gli oggetti sono tutti diversi? Che cosa succede alla fila se ne scambi due uguali?", "Parti da $n!$ e dividi per il fattoriale di **ogni** gruppo di oggetti uguali."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map((w) => ({ error: w.error, value: num(w.value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  if (model.kind === "row") {
    // Le lettere della parola, contate di nuovo dal testo della parola.
    const groups = model.show.as === "word" ? groupsOfWord(model.show.word).groups : model.groups;
    return answer.eq(countArrangements(groups));
  }
  const { n, k, repeat } = nk(model);
  const expected = repeat ? Array.from({ length: k }).reduce<number>((p) => p * n, 1) : factorialOf(n) / factorialOf(n - k);
  return answer.eq(expected);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A02",
  lesson: "V1.M13.L02",
  title: "Disposizioni e permutazioni",
  levels: [1, 2, 3],
  errors: ["STAT.RIPETIZIONE", "STAT.ORDINE_CONTA", "STAT.SCELTE_SOMMATE", "STAT.ELEMENTI_UGUALI"],
  limits: { maxInteger: LIMIT, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
