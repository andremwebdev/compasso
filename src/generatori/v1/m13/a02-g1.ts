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
// Livello 4 «TOL» (scelta multipla, risposta `choice`): un vincolo da mettere per primo. Bandierine e anagrammi
//            con il primo posto deciso; segnali di una, due o tre bandierine (casi separati, che si sommano);
//            numeri pari, dispari o maggiori di 500; un posto che possono occupare solo alcuni (chi guida);
//            due gruppi alternati. Oltre agli errori qui sotto, il vincolo dimenticato (LOG.ALTRA_DOMANDA).
//
// Errori tipici, rifatti sui numeri:
//   STAT.RIPETIZIONE      n^k al posto di D(n, k), o D(n, k) al posto di n^k; n^n al posto di n!;
//   STAT.ORDINE_CONTA     le combinazioni C(n, k) al posto delle disposizioni;
//   STAT.SCELTE_SOMMATE   le possibilità dei posti sommate invece che moltiplicate;
//   STAT.ELEMENTI_UGUALI  n! senza dividere, o diviso per il fattoriale di un gruppo solo (o di due su tre).
//
// Verifica: per un'altra strada. Disposizioni come n!/(n − k)!, potenze come prodotto ripetuto, file con
// oggetti uguali contate per ricorsione sul primo posto (countArrangements), senza la formula. Al livello 4 le
// file, le sigle e i numeri si elencano uno per uno e si contano quelli che rispettano il vincolo.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, countArrangements, countRows, countSequences, dispositions, factorialOf, latexOf, multinomial, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";
import type { TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, plainOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { noted } from "../../comuni/wrong";
import { cap } from "../../comuni/word-problems";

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
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** File di oggetti a gruppi uguali, con il gruppo `lead` al primo posto (`ends`: anche all'ultimo). */
  | { readonly kind: "flags"; readonly show: Show; readonly ctx: number; readonly groups: readonly number[]; readonly lead: number; readonly ends: boolean; readonly tilt: 0 | 1 }
  /** Sequenze di `from`, …, `to` elementi scelti tra n, tutti diversi o anche ripetuti. */
  | { readonly kind: "signals"; readonly ctx: number; readonly n: number; readonly from: number; readonly to: number; readonly repeat: boolean }
  /** Numeri di k cifre diverse, con le cifre da 1 a m, e una condizione su una cifra sola. */
  | { readonly kind: "digits"; readonly m: number; readonly k: number; readonly rule: "even" | "odd" | "above"; readonly from: number; readonly tilt: 0 | 1 }
  /** n in fila (o a sedere), un posto riservato a uno dei d che possono occuparlo. */
  | { readonly kind: "seat"; readonly ctx: number; readonly n: number; readonly d: number; readonly tilt: 0 | 1 }
  /** a di un tipo e b dell'altro, tutti diversi, alternati. */
  | { readonly kind: "alternate"; readonly ctx: number; readonly a: number; readonly b: number };

const TOL_ROWS: readonly { readonly text: (list: string, color: string) => string; readonly one: string; readonly many: string; readonly masculine: boolean }[] = [
  { one: "bandierina", many: "bandierine", masculine: false, text: (list, color) => `Su un'asta si appendono, una sotto l'altra, ${list}; quelle dello stesso colore sono uguali. I segnali diversi con una bandierina ${color} in cima sono:` },
  { one: "perlina", many: "perline", masculine: false, text: (list, color) => `Su un filo si infilano ${list}; quelle dello stesso colore sono uguali. Le file diverse che cominciano, da sinistra, con una perlina ${color} sono:` },
  { one: "gettone", many: "gettoni", masculine: true, text: (list, color) => `Si mettono in fila, da sinistra a destra, ${list}; quelli dello stesso colore sono uguali. Le file diverse con un gettone ${color} al primo posto sono:` },
];
/** I colori al maschile: rosso, rossi. */
const masculine = (color: string): string => (color === "verde" || color === "verdi" || color === "blu" ? color : color.replace(/a$/, "o").replace(/che$/, "chi").replace(/e$/, "i"));

const SIGNALS: readonly { readonly text: (n: number, lengths: string, repeat: boolean) => string; readonly what: string; readonly nMin: number; readonly nMax: number }[] = [
  { what: "bandierine", nMin: 4, nMax: 7, text: (n, lengths, repeat) => `Con bandierine di $${n}$ colori si fanno segnali, appendendone in fila ${lengths}; ${repeat ? "i colori si possono ripetere" : "i colori devono essere tutti diversi"}. I segnali possibili sono:` },
  { what: "lettere", nMin: 4, nMax: 8, text: (n, lengths, repeat) => `Una sigla è formata da ${lengths} lettere, scelte tra $${n}$; ${repeat ? "una lettera si può ripetere" : "le lettere devono essere tutte diverse"}. Le sigle possibili sono:` },
  { what: "tasti", nMin: 4, nMax: 9, text: (n, lengths, repeat) => `Una tastiera ha $${n}$ tasti. Un codice si compone premendone, uno dopo l'altro, ${lengths}; ${repeat ? "lo stesso tasto si può premere più volte" : "ogni tasto si può premere una volta sola"}. I codici possibili sono:` },
];
const NUMBER_WORDS = ["zero", "uno", "due", "tre", "quattro"];

const SEATS: readonly { readonly text: (n: number, d: number) => string; readonly place: string; readonly who: string; readonly ns: readonly number[] }[] = [
  { ns: [5], place: "al volante", who: "chi ha la patente", text: (n, d) => `$${n}$ amici partono in un'auto con $${n}$ posti; solo $${d}$ di loro hanno la patente. I modi diversi di occupare i posti, con al volante qualcuno che ha la patente, sono:` },
  { ns: [6, 7], place: "al volante", who: "chi ha la patente", text: (n, d) => `Una squadra di $${n}$ persone parte in un pulmino con $${n}$ posti; solo $${d}$ di loro possono guidarlo. I modi diversi di occupare i posti, con al volante qualcuno che può guidarlo, sono:` },
  { ns: [5, 6, 7], place: "all'inizio", who: "un romanzo", text: (n, d) => `Su uno scaffale si mettono in fila $${n}$ libri diversi, di cui $${d}$ romanzi. I modi di disporli con un romanzo al primo posto a sinistra sono:` },
  { ns: [5, 6, 7], place: "all'inizio", who: "un bambino", text: (n, d) => `Per una foto si mettono in fila $${n}$ persone, di cui $${d}$ bambini. I modi di disporsi con un bambino al primo posto a sinistra sono:` },
  { ns: [5, 6, 7], place: "all'inizio", who: "un brano allegro", text: (n, d) => `In un concerto si suonano $${n}$ brani diversi, di cui $${d}$ allegri. Gli ordini possibili, se il primo brano deve essere allegro, sono:` },
];

const ALTERNATES: readonly {
  readonly text: (a: number, b: number) => string;
  /** Come si chiama uno di loro, e tutti: «un ragazzo», «i ragazzi». */
  readonly one: readonly [string, string];
  readonly names: readonly [string, string];
}[] = [
  { one: ["un ragazzo", "una ragazza"], names: ["i ragazzi", "le ragazze"], text: (a, b) => `$${a}$ ragazzi e $${b}$ ragazze si siedono in fila su $${a + b}$ sedie, alternati: mai due ragazzi o due ragazze vicini. I modi possibili sono:` },
  { one: ["un romanzo", "un manuale"], names: ["i romanzi", "i manuali"], text: (a, b) => `Su uno scaffale si mettono in fila $${a}$ romanzi e $${b}$ manuali, tutti diversi, alternati: mai due romanzi o due manuali vicini. I modi possibili sono:` },
  { one: ["un brano lento", "un brano veloce"], names: ["i brani lenti", "i brani veloci"], text: (a, b) => `In un concerto si suonano $${a}$ brani lenti e $${b}$ veloci, tutti diversi, alternati: mai due lenti o due veloci di seguito. Gli ordini possibili sono:` },
  { one: ["un'auto", "una moto"], names: ["le auto", "le moto"], text: (a, b) => `$${a}$ auto e $${b}$ moto, tutte diverse, parcheggiano in fila in $${a + b}$ posti, alternate: mai due auto o due moto vicine. I modi possibili sono:` },
];

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel | null {
  const tilt = rng.pick([0, 1] as const);
  switch (kind) {
    case "flags": {
      if (rng.bool(0.35)) {
        const word = rng.pick([...WORDS2, ...WORDS3, "CAVALLO", "PALLINA", "MATTINA", "SETTETTO"]);
        const { groups } = groupsOfWord(word);
        const lead = rng.int(0, groups.length - 1);
        const ends = (groups[lead] ?? 0) >= 2 && rng.bool();
        return { kind, show: { as: "word", word }, ctx: 0, groups, lead, ends, tilt };
      }
      const groups = [rng.int(1, 4), rng.int(1, 4), rng.int(1, 3)];
      const total = groups.reduce((s, g) => s + g, 0);
      if (total < 5 || total > 8 || groups.filter((g) => g > 1).length < 2) return null;
      return { kind, show: { as: "balls", colors: rng.sample([0, 1, 2, 3, 4, 5], 3) }, ctx: rng.int(0, TOL_ROWS.length - 1), groups, lead: rng.int(0, 2), ends: false, tilt };
    }
    case "signals": {
      const ctx = rng.int(0, SIGNALS.length - 1);
      const { nMin, nMax } = SIGNALS[ctx] as (typeof SIGNALS)[number];
      const to = rng.int(2, 4);
      return { kind, ctx, n: rng.int(nMin, nMax), from: rng.int(Math.max(1, to - 2), to - 1), to, repeat: rng.bool(0.35) };
    }
    case "digits": {
      const m = rng.int(5, 9);
      return { kind, m, k: rng.int(3, 4), rule: rng.pick(["even", "odd", "above"] as const), from: rng.int(3, m - 1), tilt };
    }
    case "seat": {
      const ctx = rng.int(0, SEATS.length - 1);
      const n = rng.pick((SEATS[ctx] as (typeof SEATS)[number]).ns);
      return { kind, ctx, n, d: rng.int(2, n - 2), tilt };
    }
    case "alternate": {
      const [a, b] = rng.pick([[2, 3], [3, 2], [3, 3], [4, 3], [3, 4], [4, 4]] as const);
      return { kind, ctx: rng.int(0, ALTERNATES.length - 1), a, b };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["flags", "flags", "flags", "signals", "signals", "digits", "digits", "seat", "alternate"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

const OTHER_QUESTION: ErrorCode = "LOG.ALTRA_DOMANDA";

/** Un errore con il suo valore; quelli non interi, o troppo grandi per una riga, si scartano. */
const wrongCount = (value: number, error: ErrorCode): TolSlip => (value > 0 && Number.isInteger(value) && value <= 100_000 ? { ...plainOption(value), error } : null);
const sumOf = (xs: readonly number[]): number => xs.reduce((s, x) => s + x, 0);
/** «una, due o tre» (femminile) o «uno, due o tre». */
const lengthsText = (from: number, to: number, feminine: boolean): string => {
  const words = Array.from({ length: to - from + 1 }, (_, i) => (feminine && from + i === 1 ? "una" : (NUMBER_WORDS[from + i] ?? "")));
  return `${words.slice(0, -1).join(", ")} o ${words[words.length - 1]}`;
};

function flagsPlan(m: Extract<TolModel, { kind: "flags" }>): TolPlan {
  const { groups, lead, ends, show } = m;
  const total = sumOf(groups);
  const fixed = ends ? 2 : 1;
  const own = groups[lead] ?? 1;
  const rest = groups.map((g, i) => (i === lead ? g - fixed : g));
  const right = multinomial(rest);
  const left = total - fixed;
  const divisor = (gs: readonly number[]): number => gs.reduce((p, g) => p * factorialOf(g), 1);
  const biggest = Math.max(...rest);
  const letter = show.as === "word" ? (groupsOfWord(show.word).letters[lead] ?? "") : "";
  const rowText = TOL_ROWS[m.ctx] as (typeof TOL_ROWS)[number];
  const gender = (color: string): string => (rowText.masculine ? masculine(color) : color);
  const colorOf = (i: number) => COLORS[show.as === "balls" ? (show.colors[i] ?? 0) : 0] as (typeof COLORS)[number];
  const list = groups.map((g, i) => `$${g}$ ${i === 0 ? `${g === 1 ? rowText.one : rowText.many} ` : ""}${gender(g === 1 ? colorOf(i).one : colorOf(i).many)}`);
  const names = show.as === "word" ? groupsOfWord(show.word).letters.map((l) => `lettere ${l}`) : groups.map((_, i) => `${rowText.many} ${gender(colorOf(i).many)}`);
  const big = rest.map((g, i) => ({ g, i })).filter(({ g }) => g > 1);
  const fraction = big.length ? `\\frac{${left}!}{${big.map(({ g }) => `${g}!`).join(" \\cdot ")}} = \\frac{${factorialOf(left)}}{${divisor(rest)}}` : `${left}!`;
  return {
    prompt:
      show.as === "word"
        ? `Gli anagrammi della parola ${show.word} (anche senza senso) che cominciano ${ends ? "e finiscono " : ""}con la lettera ${letter} sono:`
        : rowText.text(`${list.slice(0, -1).join(", ")} e ${list[list.length - 1]}`, gender(colorOf(lead).one)),
    correct: plainOption(right),
    slips: [
      // Il vincolo dimenticato; oggetti uguali contati come diversi: tutti, quello fissato, o un gruppo solo.
      wrongCount(multinomial(groups), OTHER_QUESTION),
      // Le file che il vincolo esclude.
      m.tilt === 1 && !ends ? wrongCount(multinomial(groups) - right, OTHER_QUESTION) : null,
      m.tilt === 0 ? wrongCount(right * own * (ends ? own - 1 : 1), "STAT.ELEMENTI_UGUALI") : wrongCount(factorialOf(left) / divisor(groups), "STAT.ELEMENTI_UGUALI"),
      wrongCount(factorialOf(left), "STAT.ELEMENTI_UGUALI"),
      wrongCount(right * factorialOf(biggest), "STAT.ELEMENTI_UGUALI"),
      wrongCount(factorialOf(left) / divisor(groups), "STAT.ELEMENTI_UGUALI"),
      wrongCount(factorialOf(left) / factorialOf(biggest), "STAT.ELEMENTI_UGUALI"),
      wrongCount(right * own, "STAT.ELEMENTI_UGUALI"),
    ],
    steps: [
      show.as === "word"
        ? `**Passo 1. Prima il vincolo.** ${ends ? `Al primo e all'ultimo posto c'è una ${letter}` : `Al primo posto c'è una ${letter}`}: un modo solo, perché le ${letter} sono uguali. Restano $${left}$ lettere per $${left}$ posti.`
        : `**Passo 1. Prima il vincolo.** Il primo posto è fissato: un modo solo, perché ${rowText.masculine ? "i" : "le"} ${rowText.many} dello stesso colore sono uguali. Restano $${left}$ ${rowText.many} per $${left}$ posti.`,
      `**Passo 2. Che cosa resta.** ${big.length ? `Tra gli oggetti rimasti ci sono gruppi di uguali: ${big.map(({ g, i }) => `$${g}$ ${names[i]}`).join(", ")}. Attenzione: ${show.as === "word" ? `le ${letter}` : `${rowText.masculine ? "i" : "le"} ${names[lead]}`} erano $${own}$ e ora ${own - fixed === 1 ? "ne resta $1$" : own === fixed ? "non ce ne sono più" : `sono $${own - fixed}$`}.` : `Gli oggetti rimasti, $${left}$, sono tutti diversi tra loro.`}`,
      `**Passo 3. Il conto.** Permutazioni ${big.length ? "con ripetizione" : "semplici"}: $${fraction} = ${right}$.`,
    ],
    hints: [`${ends ? "Due posti sono già decisi" : "Un posto è già deciso"}: quanti oggetti restano da mettere in fila, e quali?`, `Fissa ${ends ? "i due posti" : "il posto"} del vincolo, poi conta le file di quello che resta dividendo per ogni gruppo di oggetti uguali.`],
  };
}

function signalsPlan(m: Extract<TolModel, { kind: "signals" }>): TolPlan {
  const { n, from, to, repeat } = m;
  const c = SIGNALS[m.ctx] as (typeof SIGNALS)[number];
  const lengths = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const with_ = lengths.map((k) => n ** k);
  const without = lengths.map((k) => dispositions(n, k));
  const good = repeat ? with_ : without;
  const right = sumOf(good);
  const feminine = c.what !== "tasti";
  const factors = (k: number): string => Array.from({ length: k }, (_, i) => (repeat ? n : n - i)).join(" \\cdot ");
  return {
    prompt: c.text(n, lengthsText(from, to, feminine), repeat),
    correct: plainOption(right),
    slips: [
      // Solo i più lunghi; ripetizione sì o no; senza ordine; casi separati moltiplicati invece che sommati.
      wrongCount(good[good.length - 1] ?? 0, OTHER_QUESTION),
      wrongCount(sumOf(repeat ? without : with_), "STAT.RIPETIZIONE"),
      wrongCount(sumOf(lengths.map((k) => binomial(n, k))), "STAT.ORDINE_CONTA"),
      wrongCount(good.reduce((p, x) => p * x, 1), "STAT.SCELTE_SOMMATE"),
      wrongCount(sumOf(lengths.map((k) => (repeat ? n * k : sumOf(Array.from({ length: k }, (_, i) => n - i))))), "STAT.SCELTE_SOMMATE"),
    ],
    steps: [
      `**Passo 1. Casi separati.** ${lengths.map((k) => `$${k}$`).join(", ").replace(/, ([^,]*)$/, " oppure $1")} ${c.what}: sono casi che non hanno niente in comune, quindi si contano uno per uno e si **sommano**.`,
      `**Passo 2. Ogni caso.** L'ordine conta e ${repeat ? "si può ripetere: ogni posto ha sempre le stesse scelte" : "non si ripete: le scelte calano di uno a ogni posto"}. ${lengths.map((k, i) => `${i === 0 ? "Con" : "con"} $${k}$: ${k === 1 ? `$${n}$` : `$${factors(k)} = ${repeat ? n ** k : dispositions(n, k)}$`}`).join("; ")}.`,
      `**Passo 3. La somma.** $${good.join(" + ")} = ${right}$. Dentro un caso le scelte si moltiplicano, tra un caso e l'altro si sommano.`,
    ],
    hints: ["Puoi dividere il problema in casi, secondo la lunghezza: i casi hanno qualcosa in comune?", "Conta le sequenze di ogni lunghezza, poi somma."],
  };
}

function digitsPlan(m: Extract<TolModel, { kind: "digits" }>): TolPlan {
  const { m: top, k, rule, tilt } = m;
  const allowed = Array.from({ length: top }, (_, i) => i + 1).filter((x) => (rule === "even" ? x % 2 === 0 : rule === "odd" ? x % 2 === 1 : x >= m.from));
  const c = allowed.length;
  const others = dispositions(top - 1, k - 1);
  const right = c * others;
  const rest = Array.from({ length: k - 1 }, (_, i) => top - 1 - i);
  const limit = m.from * 10 ** (k - 1);
  const kindText = rule === "even" ? "I numeri pari" : rule === "odd" ? "I numeri dispari" : "I numeri";
  return {
    prompt: `${kindText} di $${k}$ cifre, tutte diverse, che si possono scrivere usando solo le cifre da $1$ a $${top}$${rule === "above" ? ` e che sono maggiori di $${limit}$` : ""} sono:`,
    correct: plainOption(right),
    slips: [
      wrongCount(dispositions(top, k), OTHER_QUESTION),
      // La cifra del vincolo ancora disponibile per gli altri posti; cifre ripetute; altri posti senza ordine.
      wrongCount(c * dispositions(top, k - 1), "STAT.RIPETIZIONE"),
      tilt === 0 ? wrongCount(c * binomial(top - 1, k - 1), "STAT.ORDINE_CONTA") : wrongCount(c * top ** (k - 1), "STAT.RIPETIZIONE"),
      tilt === 0 ? wrongCount(c + others, "STAT.SCELTE_SOMMATE") : wrongCount(others, OTHER_QUESTION),
      wrongCount(c * binomial(top - 1, k - 1), "STAT.ORDINE_CONTA"),
      wrongCount(c * top ** (k - 1), "STAT.RIPETIZIONE"),
    ],
    steps: [
      rule === "above"
        ? `**Passo 1. Prima il vincolo.** Un numero di $${k}$ cifre è maggiore di $${limit}$ se la prima cifra è ${allowed.map((x) => `$${x}$`).join(", ").replace(/, ([^,]*)$/, " o $1")} (lo zero non c'è, quindi $${limit}$ stesso non si può scrivere): $${c}$ scelte.`
        : `**Passo 1. Prima il vincolo.** Un numero è ${rule === "even" ? "pari" : "dispari"} se lo è l'ultima cifra: ${allowed.map((x) => `$${x}$`).join(", ").replace(/, ([^,]*)$/, " o $1")}, $${c}$ scelte.`,
      `**Passo 2. Gli altri posti.** Una cifra è già usata: ne restano $${top - 1}$ per $${k - 1}$ posti, tutte diverse e in ordine: $${rest.join(" \\cdot ")} = ${others}$.`,
      `**Passo 3. Il prodotto.** Sono scelte successive: $${c} \\cdot ${others} = ${right}$.`,
    ],
    hints: ["Quale cifra decide se il numero va bene? Conviene sceglierla per prima.", "Conta le scelte per la cifra del vincolo; per gli altri posti ricordati che una cifra è già usata."],
  };
}

function seatPlan(m: Extract<TolModel, { kind: "seat" }>): TolPlan {
  const { n, d, tilt } = m;
  const c = SEATS[m.ctx] as (typeof SEATS)[number];
  const others = factorialOf(n - 1);
  const right = d * others;
  return {
    prompt: c.text(n, d),
    correct: plainOption(right),
    slips: [
      wrongCount(factorialOf(n), OTHER_QUESTION),
      wrongCount(d * factorialOf(n), "STAT.RIPETIZIONE"),
      wrongCount(d + others, "STAT.SCELTE_SOMMATE"),
      // I d messi in ordine tra loro, come se occupassero d posti.
      tilt === 0 ? wrongCount(factorialOf(d) * others, "STAT.ORDINE_CONTA") : null,
      wrongCount(others, OTHER_QUESTION),
    ],
    steps: [
      `**Passo 1. Prima il vincolo.** ${cap(c.place)} può esserci ${c.who}: $${d}$ scelte.`,
      `**Passo 2. Gli altri.** Restano $${n - 1}$ posti per $${n - 1}$, tutti diversi e senza altri vincoli: $${n - 1}! = ${others}$ modi.`,
      `**Passo 3. Il prodotto.** Le due scelte si fanno una dopo l'altra: $${d} \\cdot ${others} = ${right}$. Senza vincolo sarebbero $${n}! = ${factorialOf(n)}$.`,
    ],
    hints: ["Un posto non può essere di chiunque: conviene riempirlo per primo.", "Scegli chi occupa il posto con il vincolo, poi metti gli altri nei posti che restano."],
  };
}

function alternatePlan(m: Extract<TolModel, { kind: "alternate" }>): TolPlan {
  const { a, b } = m;
  const c = ALTERNATES[m.ctx] as (typeof ALTERNATES)[number];
  const starts = a === b ? 2 : 1;
  const [fa, fb] = [factorialOf(a), factorialOf(b)];
  const right = starts * fa * fb;
  return {
    prompt: c.text(a, b),
    correct: plainOption(right),
    slips: [
      // Chi comincia: dimenticato, oppure contato quando non si può scegliere.
      wrongCount(a === b ? fa * fb : 2 * fa * fb, "STAT.ORDINE_CONTA"),
      wrongCount(factorialOf(a + b), OTHER_QUESTION),
      noted(wrongCount(factorialOf(a + b) / (fa * fb), "STAT.ELEMENTI_UGUALI"), "Qui gli oggetti sono tutti **diversi** tra loro: scambiarne due cambia la fila. Dividere per i fattoriali dei due gruppi vorrebbe dire trattare come uguali quelli dello stesso gruppo."),
      wrongCount(starts * (fa + fb), "STAT.SCELTE_SOMMATE"),
      wrongCount(starts * a ** a * b ** b, "STAT.RIPETIZIONE"),
    ],
    steps: [
      a === b
        ? `**Passo 1. Chi comincia.** I due gruppi sono uguali: la fila può cominciare con ${c.one[0]} o con ${c.one[1]}, $2$ possibilità. Dopo, i posti dei due gruppi sono decisi.`
        : `**Passo 1. Chi comincia.** ${cap(a > b ? c.names[0] : c.names[1])} sono di più, quindi occupano il primo e l'ultimo posto. Non si può scegliere: $1$ possibilità.`,
      `**Passo 2. Dentro ogni gruppo.** Gli elementi sono tutti diversi: $${a}! = ${fa}$ modi per ${c.names[0]}, $${b}! = ${fb}$ per ${c.names[1]}.`,
      `**Passo 3. Il prodotto.** $${starts === 2 ? "2 \\cdot " : ""}${fa} \\cdot ${fb} = ${right}$.`,
    ],
    hints: ["Da quale gruppo può cominciare la fila?", "Decidi quali posti toccano a ciascun gruppo, poi metti in ordine ogni gruppo nei suoi posti."],
  };
}

function tolPlan(m: TolModel): TolPlan {
  switch (m.kind) {
    case "flags":
      return flagsPlan(m);
    case "signals":
      return signalsPlan(m);
    case "digits":
      return digitsPlan(m);
    case "seat":
      return seatPlan(m);
    case "alternate":
      return alternatePlan(m);
  }
}

/** Il conteggio rifatto elencando le file una per una. */
function countTol(m: TolModel): number {
  switch (m.kind) {
    case "flags": {
      const groups = m.show.as === "word" ? groupsOfWord(m.show.word).groups : m.groups;
      return countRows(groups, (row) => row[0] === m.lead && (!m.ends || row[row.length - 1] === m.lead));
    }
    case "signals": {
      let count = 0;
      for (let k = m.from; k <= m.to; k++) {
        // Ogni sequenza è un numero di k cifre in base n: con cifre tutte diverse, o qualsiasi.
        for (let code = 0; code < m.n ** k; code++) {
          const digits = Array.from({ length: k }, (_, i) => Math.floor(code / m.n ** i) % m.n);
          if (m.repeat || new Set(digits).size === k) count++;
        }
      }
      return count;
    }
    case "digits": {
      let count = 0;
      for (let x = 10 ** (m.k - 1); x < 10 ** m.k; x++) {
        const digits = [...String(x)].map(Number);
        if (digits.some((y) => y < 1 || y > m.m) || new Set(digits).size < m.k) continue;
        if (m.rule === "above" ? x > m.from * 10 ** (m.k - 1) : (x % 2 === 0) === (m.rule === "even")) count++;
      }
      return count;
    }
    case "seat":
      return countSequences(m.n, m.n, ([first = 0]) => first < m.d);
    case "alternate":
      return countSequences(m.a + m.b, m.a + m.b, (row) => row.every((x, i) => i === 0 || x < m.a !== (row[i - 1] ?? 0) < m.a));
  }
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  const expected = `$${countTol(m)}$`;
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => option === expected);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A02",
  lesson: "V1.M13.L02",
  title: "Disposizioni e permutazioni",
  levels: [1, 2, 3, 4],
  errors: ["STAT.RIPETIZIONE", "STAT.ORDINE_CONTA", "STAT.SCELTE_SOMMATE", "STAT.ELEMENTI_UGUALI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: LIMIT, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
