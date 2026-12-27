// V1.M13.A01.g1 — Conteggi con il principio fondamentale e il fattoriale (risposta: un numero intero).
//
// Costruzione all'indietro: si scelgono prima le tappe (quante e con quante possibilità ciascuna), poi si
// scrive la situazione che le ha; la risposta è il prodotto delle possibilità.
//
// Livello 1: un codice di k simboli scelti tra n, anche ripetuti (n^k); n oggetti in fila (n!).
// Livello 2: premi o ruoli diversi a persone diverse (n(n − 1)⋯, tappe che calano di uno); un codice in
//            due blocchi, lettere tutte diverse e poi cifre anche ripetute.
// Livello 3: numeri di k cifre tutte diverse, prese da 1 a m, pari o dispari (prima la tappa con più
//            vincoli, l'ultima cifra); un codice con lettere diverse e cifre diverse con la prima non nulla.
//
// Errori tipici, rifatti sui numeri:
//   STAT.SCELTE_SOMMATE   le possibilità delle tappe sommate invece che moltiplicate;
//   STAT.RIPETIZIONE      ripetizione ammessa dove non lo è (n a ogni posto) o tolta dove lo è (n − 1, n − 2…);
//   STAT.ORDINE_CONTA     un blocco di elementi diversi contato come gruppo (combinazioni), senza ordine.
//
// Verifica: per un'altra strada. Con i fattoriali (n!/(n − k)!) invece del prodotto che cala, con la
// potenza scritta come prodotto ripetuto, e per il livello 3 contando tutte le sequenze di cifre una per una.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import { Rng } from "../../../motore/random/rng";
import { binomial, dispositions, factorialOf, latexOf, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A01.g1";
type Rng_ = GeneratorContext["rng"];
const LIMIT = 1_000_000;

/** Codici di k simboli tra n, anche ripetuti: la situazione e i nomi delle cose. */
type CodeContext = "flag" | "code" | "test" | "dice" | "words";
/** File di n oggetti diversi. */
const ROWS: readonly { readonly what: string; readonly verb: (n: number) => string }[] = [
  { what: "libri diversi", verb: () => "si possono mettere in fila su uno scaffale" },
  { what: "amici", verb: () => "si possono mettere in fila per una foto" },
  { what: "cantanti", verb: () => "si può stabilire l'ordine in cui si esibiscono" },
  { what: "quadri diversi", verb: () => "si possono appendere in fila su una parete" },
  { what: "studenti", verb: () => "si può stabilire l'ordine delle interrogazioni" },
  { what: "squadre in un torneo, senza pari merito", verb: () => "si può comporre la classifica finale" },
  { what: "persone", verb: (n) => `si possono sedere su $${n}$ sedie in fila` },
];
/** Premi o ruoli diversi, assegnati a persone diverse. */
const ROLES: readonly { readonly people: string; readonly roles: readonly string[] }[] = [
  { people: "atleti in gara", roles: ["la medaglia d'oro", "quella d'argento", "quella di bronzo", "il quarto posto"] },
  { people: "soci di un club", roles: ["un presidente", "un vicepresidente", "un segretario", "un tesoriere"] },
  { people: "studenti di una classe", roles: ["un rappresentante di classe", "un suo vice", "un responsabile del registro", "un responsabile della lavagna"] },
  { people: "partecipanti a una lotteria", roles: ["il primo premio", "il secondo", "il terzo", "il quarto"] },
];
const VOWELS = ["A", "E", "I", "O", "U"];
const LETTERS = ["A", "B", "C", "D", "E", "F", "G"];
const CONSONANTS = ["B", "C", "D", "F", "G", "H", "L", "M", "N", "P", "R", "S", "T", "V", "Z"];

/** Le lettere del codice: le vocali, oppure L consonanti scelte dal seme (in ordine alfabetico). */
function letterSet(rng: Rng_): readonly string[] {
  if (rng.int(0, 3) === 0) return VOWELS;
  const L = rng.int(4, 8);
  return [...rng.sample(CONSONANTS, L)].sort((a, b) => CONSONANTS.indexOf(a) - CONSONANTS.indexOf(b));
}

type Model =
  /** n^k: k posti, ognuno con n simboli, anche ripetuti. */
  | { readonly kind: "code"; readonly context: CodeContext; readonly n: number; readonly k: number; readonly letters: readonly string[] }
  /** n!: n oggetti diversi in fila. */
  | { readonly kind: "row"; readonly context: number; readonly n: number }
  /** D(n, k): k ruoli diversi a persone diverse. */
  | { readonly kind: "roles"; readonly context: number; readonly n: number; readonly k: number }
  /** Lettere (D(L, k1), oppure L^k1 con repeatLetters) per cifre (10^k2 con repeatDigits, oppure 9 · D(9, k2 − 1)). */
  | { readonly kind: "mixed"; readonly letters: readonly string[]; readonly k1: number; readonly k2: number; readonly repeatLetters: boolean; readonly repeatDigits: boolean }
  /** c · D(m − 1, k − 1): numeri di k cifre diverse tra 1 e m, con l'ultima pari o dispari. */
  | { readonly kind: "parity"; readonly m: number; readonly k: number; readonly odd: boolean };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildCode(rng: Rng_): Model {
  const context = rng.pick(["flag", "code", "test", "dice", "words"] as const);
  const code = (n: number, k: number, letters: readonly string[] = []): Model => ({ kind: "code", context, n, k, letters });
  switch (context) {
    case "flag":
      return code(rng.int(3, 9), rng.int(2, 3));
    case "code":
      return code(rng.int(4, 10), rng.int(2, 4));
    case "test": {
      const n = rng.int(3, 5);
      return code(n, rng.int(2, n));
    }
    case "dice": {
      const n = rng.pick([4, 6, 8, 10, 12] as const);
      return code(n, rng.int(2, n === 4 ? 4 : 3));
    }
    case "words": {
      const n = rng.int(3, 6);
      const letters = [...rng.sample(LETTERS, n)].sort();
      return code(n, rng.int(2, Math.min(n, 4)), letters);
    }
  }
}

function buildLevel1(rng: Rng_): Model {
  if (rng.pick(["code", "code", "row"] as const) === "row") return { kind: "row", context: rng.int(0, ROWS.length - 1), n: rng.int(4, 7) };
  return buildCode(rng);
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool()) return { kind: "roles", context: rng.int(0, ROLES.length - 1), n: rng.int(5, 15), k: rng.int(2, 4) };
  const letters = letterSet(rng);
  return { kind: "mixed", letters, k1: rng.int(2, 3), k2: rng.int(1, 3), repeatLetters: false, repeatDigits: true };
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool()) {
    const m = rng.int(5, 9);
    return { kind: "parity", m, k: rng.int(3, Math.min(5, m - 1)), odd: rng.bool() };
  }
  const letters = letterSet(rng);
  return { kind: "mixed", letters, k1: rng.int(2, 3), k2: rng.int(2, 4), repeatLetters: rng.bool(), repeatDigits: false };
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

/** Quante cifre pari o dispari ci sono tra 1 e m. */
const parityCount = (m: number, odd: boolean): number => (odd ? Math.ceil(m / 2) : Math.floor(m / 2));

type Mixed = Extract<Model, { kind: "mixed" }>;
const lettersValue = (m: Mixed): number => (m.repeatLetters ? m.letters.length ** m.k1 : dispositions(m.letters.length, m.k1));
const digitsValue = (m: Mixed): number => (m.repeatDigits ? 10 ** m.k2 : 9 * dispositions(9, m.k2 - 1));

function rightValue(model: Model): number {
  switch (model.kind) {
    case "code":
      return model.n ** model.k;
    case "row":
      return factorialOf(model.n);
    case "roles":
      return dispositions(model.n, model.k);
    case "mixed":
      return lettersValue(model) * digitsValue(model);
    case "parity":
      return parityCount(model.m, model.odd) * dispositions(model.m - 1, model.k - 1);
  }
}

/** Le possibilità delle tappe, nell'ordine in cui la soluzione le sceglie. */
function stages(model: Model): number[] {
  switch (model.kind) {
    case "code":
      return Array.from({ length: model.k }, () => model.n);
    case "row":
      return Array.from({ length: model.n }, (_, i) => model.n - i);
    case "roles":
      return Array.from({ length: model.k }, (_, i) => model.n - i);
    case "mixed": {
      const L = model.letters.length;
      const letters = Array.from({ length: model.k1 }, (_, i) => (model.repeatLetters ? L : L - i));
      const digits = model.repeatDigits ? Array.from({ length: model.k2 }, () => 10) : [9, ...Array.from({ length: model.k2 - 1 }, (_, i) => 9 - i)];
      return [...letters, ...digits];
    }
    case "parity":
      return [parityCount(model.m, model.odd), ...Array.from({ length: model.k - 1 }, (_, i) => model.m - 1 - i)];
  }
}

function wrongCandidates(model: Model): { error: ErrorCode; value: ReturnType<typeof R>; note?: string }[] {
  const sum = stages(model).reduce((s, x) => s + x, 0);
  const c: { error: ErrorCode; value: ReturnType<typeof R> | null; note?: string }[] = [];
  switch (model.kind) {
    case "code":
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
      c.push({ error: "STAT.RIPETIZIONE", value: model.k <= model.n ? R(dispositions(model.n, model.k)) : null });
      break;
    case "row":
      c.push({ error: "STAT.RIPETIZIONE", value: R(model.n ** model.n) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
      break;
    case "roles":
      c.push({ error: "STAT.ORDINE_CONTA", value: R(binomial(model.n, model.k)) });
      c.push({ error: "STAT.RIPETIZIONE", value: R(model.n ** model.k) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
      break;
    case "mixed": {
      const L = model.letters.length;
      const digits = digitsValue(model);
      const letters = lettersValue(model);
      const otherLetters = model.repeatLetters ? dispositions(L, model.k1) : L ** model.k1;
      const otherDigits = model.repeatDigits ? dispositions(10, model.k2) : 9 * 10 ** (model.k2 - 1);
      if (!model.repeatDigits) {
        c.push({ error: "LOG.ALTRA_DOMANDA", value: R(letters * dispositions(10, model.k2)), note: "La **prima** cifra non può essere $0$: per quel posto le scelte sono $9$, non $10$." });
        c.push({ error: "LOG.ALTRA_DOMANDA", value: R(letters * dispositions(9, model.k2)), note: "Lo $0$ è vietato solo al **primo** posto. Dal secondo in poi si può usare: anche lì le cifre ancora libere sono $9$, perché torna lo $0$ ed esce quella già scelta." });
      }
      c.push({ error: "STAT.RIPETIZIONE", value: R(otherLetters * digits) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(letters + digits) });
      c.push({ error: "STAT.ORDINE_CONTA", value: model.repeatLetters ? null : R(binomial(L, model.k1) * digits) });
      c.push({ error: "STAT.RIPETIZIONE", value: R(letters * otherDigits) });
      break;
    }
    case "parity": {
      const p = parityCount(model.m, model.odd);
      c.push({
        error: "LOG.ALTRA_DOMANDA",
        value: R(dispositions(model.m, model.k)),
        note: `Così li hai contati tutti, ${model.odd ? "anche i numeri pari" : "anche i numeri dispari"}. Il vincolo è sull'**ultima** cifra: si sceglie per prima, tra $${p}$ cifre, e poi si riempiono gli altri posti.`,
      });
      c.push({ error: "STAT.RIPETIZIONE", value: R(p * model.m ** (model.k - 1)) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(sum) });
      c.push({ error: "STAT.ORDINE_CONTA", value: R(p * binomial(model.m - 1, model.k - 1)) });
      break;
    }
  }
  return numberWrongs(R(rightValue(model)), c, false, 7).map(({ value, ...rest }) => ({ ...rest, value: rationalOf(value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il numero.";
const list = (items: readonly string[]): string => `$${items.join(",\\ ")}$`;

function promptOf(model: Model): string {
  switch (model.kind) {
    case "code":
      switch (model.context) {
        case "flag":
          return `Una bandiera ha $${model.k}$ strisce, da colorare una dopo l'altra con $${model.n}$ colori a disposizione; uno stesso colore si può usare più volte, anche in strisce vicine. Quante bandiere diverse si possono ottenere? ${TAIL}`;
        case "code":
          return `Un codice è formato da $${model.k}$ simboli, ognuno scelto tra $${model.n}$ simboli diversi; i simboli si possono ripetere. Quanti codici diversi ci sono? ${TAIL}`;
        case "test":
          return `Un test ha $${model.k}$ domande, e ognuna ha $${model.n}$ risposte possibili. In quanti modi diversi si può compilare il test rispondendo a tutte le domande? ${TAIL}`;
        case "dice":
          return `Si lancia $${model.k}$ volte un dado a $${model.n}$ facce, numerate da $1$ a $${model.n}$, e si scrive la sequenza dei risultati. Quante sequenze diverse si possono ottenere? ${TAIL}`;
        case "words":
          return `Quante «parole» di $${model.k}$ lettere (anche senza senso) si possono scrivere con le lettere ${list(model.letters)}, se ogni lettera si può usare più volte? ${TAIL}`;
      }
      break;
    case "row": {
      const row = ROWS[model.context] ?? ROWS[0];
      return `Ci sono $${model.n}$ ${row?.what}. In quanti modi diversi ${row?.verb(model.n)}? ${TAIL}`;
    }
    case "roles": {
      const roles = (ROLES[model.context] ?? ROLES[0])!;
      const chosen = roles.roles.slice(0, model.k);
      const last = chosen[chosen.length - 1];
      return `Tra $${model.n}$ ${roles.people} si assegnano ${chosen.slice(0, -1).join(", ")} e ${last}, a persone diverse. In quanti modi si può fare? ${TAIL}`;
    }
    case "mixed": {
      const letters = model.letters === VOWELS ? `le vocali ${list(model.letters)}` : `le lettere ${list(model.letters)}`;
      const head = model.repeatLetters ? `$${model.k1}$ lettere, anche ripetute, scelte tra ${letters}` : `$${model.k1}$ lettere tutte diverse, scelte tra ${letters}`;
      const many = model.k2 === 1 ? "$1$ cifra da $0$ a $9$" : `$${model.k2}$ cifre`;
      const digits = model.repeatDigits ? `seguite da ${many}${model.k2 === 1 ? "" : " da $0$ a $9$, anche ripetute"}` : `seguite da ${many} tutte diverse, la prima delle quali non è $0$`;
      return `Un codice è formato da ${head}, ${digits}. Quanti codici diversi ci sono? ${TAIL}`;
    }
    case "parity":
      return `Quanti numeri ${model.odd ? "dispari" : "pari"} di $${model.k}$ cifre, tutte diverse, si possono scrivere usando solo le cifre da $1$ a $${model.m}$? ${TAIL}`;
  }
}

const product = (xs: readonly number[]): string => xs.join(" \\cdot ");

function stepsOf(model: Model): SolutionStep[] {
  const s = stages(model);
  const right = rightValue(model);
  switch (model.kind) {
    case "code":
      return [
        step(`**Le tappe.** Si sceglie un simbolo per ogni posto: $${model.k}$ tappe. Ogni posto ha sempre $${model.n}$ possibilità, perché i simboli si possono ripetere.`),
        step(`**Il principio fondamentale.** Tappe successive: i modi si moltiplicano.`, `${product(s)} = ${model.n}^{${model.k}} = ${latexOf(right)}`),
      ];
    case "row":
      return [
        step(`**Le tappe.** Si riempiono i $${model.n}$ posti uno dopo l'altro: il primo ha $${model.n}$ possibilità, il secondo $${model.n - 1}$ (qualunque sia il primo), e così via fino all'ultimo, che ne ha $1$.`),
        step(`**Il fattoriale.** I modi sono il prodotto delle possibilità:`, `${model.n}! = ${product(s)} = ${latexOf(right)}`),
      ];
    case "roles":
      return [
        step(`**Le tappe.** Si assegna un ruolo alla volta, a persone diverse: $${model.n}$ possibilità per il primo, $${model.n - 1}$ per il secondo (chiunque abbia avuto il primo), e così via. L'ordine conta: i ruoli sono diversi.`),
        step(`**Il principio fondamentale.** $${model.k}$ tappe, si moltiplica:`, `${product(s)} = ${latexOf(right)}`),
      ];
    case "mixed": {
      const L = model.letters.length;
      const ls = s.slice(0, model.k1);
      const ds = s.slice(model.k1);
      return [
        step(
          model.repeatLetters
            ? `**Le lettere.** Anche ripetute: $${L}$ possibilità per ogni lettera. In tutto $${product(ls)} = ${lettersValue(model)}$.`
            : `**Le lettere.** Tutte diverse: $${L}$ possibilità per la prima, una in meno per ogni lettera dopo. In tutto $${product(ls)} = ${lettersValue(model)}$.`,
        ),
        step(
          model.repeatDigits
            ? `**Le cifre.** Anche ripetute: $10$ possibilità per ogni cifra. In tutto $${product(ds)} = ${digitsValue(model)}$.`
            : `**Le cifre.** Prima la tappa con più vincoli: la prima cifra non è $0$, quindi ha $9$ possibilità; la seconda ne ha ancora $9$, perché esce la cifra già usata ma entra lo $0$${ds.length > 2 ? "; da lì in poi una in meno per ogni cifra" : ""}. In tutto $${product(ds)} = ${digitsValue(model)}$.`,
        ),
        step(`**Il principio fondamentale.** Le lettere **e** poi le cifre: si moltiplica.`, `${lettersValue(model)} \\cdot ${digitsValue(model)} = ${latexOf(right)}`),
      ];
    }
    case "parity": {
      const p = parityCount(model.m, model.odd);
      const digits = Array.from({ length: model.m }, (_, i) => i + 1).filter((d) => (d % 2 === 1) === model.odd);
      return [
        step(`**La tappa con più vincoli.** Si comincia dall'ultima cifra, che deve essere ${model.odd ? "dispari" : "pari"}: ${list(digits.map(String))}, cioè $${p}$ possibilità.`),
        step(`**Le altre cifre.** Tutte diverse da quelle già usate: $${model.m - 1}$ possibilità per la prima cifra del numero, poi una in meno per ognuna delle successive (nessuna è $0$, quindi nessun altro vincolo).`),
        step(`**Il principio fondamentale.**`, `${product(s)} = ${latexOf(right)}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "code":
      return ["Quante tappe ci sono, e quante possibilità ha ognuna? Conta che si può ripetere.", "Le tappe sono successive: si moltiplicano le possibilità, $" + `${model.n}` + "$ per ogni posto."];
    case "row":
      return ["Riempi i posti uno alla volta: quante possibilità ha il primo? E il secondo?", "Le possibilità calano di uno a ogni posto: il prodotto è il fattoriale."];
    case "roles":
      return ["Una stessa persona può avere due ruoli? E se scambi due persone, cambia qualcosa?", "Assegna i ruoli uno alla volta: le possibilità calano di uno a ogni ruolo, e si moltiplicano."];
    case "mixed":
      return ["Dividi il codice in due blocchi, le lettere e le cifre: in ognuno, che cosa si può ripetere?", "Conta i modi di ogni blocco con il principio fondamentale, poi moltiplica i due risultati."];
    case "parity":
      return ["Da quale cifra conviene cominciare a scegliere?", "Comincia dall'ultima cifra, che deve essere " + (model.odd ? "dispari" : "pari") + "; poi le altre, tutte diverse."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map(({ value, ...rest }) => ({ ...rest, value: num(value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Conta le sequenze di k cifre da 1 a m, tutte diverse, con l'ultima della parità data: una per una. */
function countParity(m: number, k: number, odd: boolean): number {
  let count = 0;
  const total = m ** k;
  for (let code = 0; code < total; code++) {
    const digits: number[] = [];
    let x = code;
    for (let i = 0; i < k; i++) {
      digits.push((x % m) + 1);
      x = Math.floor(x / m);
    }
    if (new Set(digits).size !== k) continue;
    if (((digits[0] as number) % 2 === 1) === odd) count++;
  }
  return count;
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  const arrangements = (n: number, k: number): number => factorialOf(n) / factorialOf(n - k);
  let expected: number;
  switch (model.kind) {
    case "code":
      expected = Array.from({ length: model.k }).reduce<number>((p) => p * model.n, 1);
      break;
    case "row":
      expected = arrangements(model.n, model.n);
      break;
    case "roles":
      expected = arrangements(model.n, model.k);
      break;
    case "mixed":
      expected =
        (model.repeatLetters ? Array.from({ length: model.k1 }).reduce<number>((p) => p * model.letters.length, 1) : arrangements(model.letters.length, model.k1)) *
        (model.repeatDigits ? 10 ** model.k2 : arrangements(10, model.k2) - arrangements(9, model.k2 - 1));
      break;
    case "parity":
      expected = countParity(model.m, model.k, model.odd);
      break;
  }
  return answer.eq(expected);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A01",
  lesson: "V1.M13.L01",
  title: "Principio fondamentale e fattoriale",
  levels: [1, 2, 3],
  errors: ["STAT.SCELTE_SOMMATE", "STAT.RIPETIZIONE", "STAT.ORDINE_CONTA", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: LIMIT, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
