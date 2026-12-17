// V1.M13.A05.g1 — Probabilità dell'evento contrario e dell'unione (risposta: una frazione).
//
// Costruzione all'indietro: si sceglie prima l'esperimento e l'evento (almeno uno, almeno due, A oppure B,
// né A né B), con numeri scelti in modo che il contrario o l'intersezione siano facili da contare; la
// risposta è la probabilità esatta, ridotta.
//
// Livello 1: «almeno una volta» in 2-3 prove ripetute (dado, urna con reinserimento): 1 − P(nessuna);
//            un numero o una carta «A oppure B».
// Livello 2: «almeno una volta» in 3-4 prove; «almeno uno» tra k oggetti presi insieme (carte, palline);
//            «almeno due teste» in n lanci di una moneta.
// Livello 3: «almeno due volte» con un dado o un'urna con reinserimento; «almeno uno» tra 3-4 carte;
//            «né A né B», il contrario dell'unione.
//
// Errori tipici, rifatti sui numeri:
//   STAT.CONTRARIO               il contrario di «almeno uno» preso come «tutti» o «uno solo»; il contrario
//                                di «almeno due» preso come «nessuno», «uno solo» o «al più due»;
//   STAT.EVENTI_NON_DISGIUNTI    probabilità sommate senza togliere l'intersezione (anche n · p per «almeno
//                                una volta», se non supera 1);
//   LOG.O_ESCLUSIVO              «oppure» esclusivo: l'intersezione tolta due volte;
//   LOG.UNIONE_INTERSEZIONE      la probabilità dell'intersezione al posto di quella dell'unione;
//   LOG.DE_MORGAN                «né A né B» preso come il contrario di «A e B».
//
// Verifica: per un'altra strada, senza il contrario e senza la formula dell'unione. Le prove ripetute e le
// estrazioni sommando direttamente i casi con 1, 2, … successi; i numeri e le carte elencandoli uno per uno.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, fracChain, latexOf, numberWrongs, pascalRow, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A05.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 100_000;
const MAX_DEN = 100_000;

const DECK_TEXT = "un mazzo di $40$ carte (quattro semi: denari, coppe, spade e bastoni; in ogni seme un asso, le carte dal $2$ al $7$ e tre figure: fante, cavallo e re)";
const SUITS = ["denari", "coppe", "spade", "bastoni"];

/** Una prova ripetuta: dado (m facce favorevoli su 6) o urna con reinserimento (m su N). */
type Trial = { readonly kind: "die"; readonly m: 1 | 2; readonly face: number } | { readonly kind: "urn"; readonly m: number; readonly N: number };
const DIE_EVENTS_2: readonly string[] = ["un numero maggiore di $4$", "un multiplo di $3$", "un numero minore di $3$"];

/** Una categoria di carte del mazzo: quante sono, come si dicono, e quante sono di un seme. */
const CARD_KINDS: readonly { readonly count: number; readonly one: string; readonly perSuit: number; readonly atLeast: string }[] = [
  { count: 12, one: "una figura", perSuit: 3, atLeast: "almeno una figura" },
  { count: 4, one: "un asso", perSuit: 1, atLeast: "almeno un asso" },
  { count: 4, one: "un re", perSuit: 1, atLeast: "almeno un re" },
  { count: 4, one: "un $7$", perSuit: 1, atLeast: "almeno un $7$" },
  { count: 10, one: "di denari", perSuit: 10, atLeast: "almeno una carta di denari" },
];

type Model =
  /** Almeno `atLeast` successi (1 o 2) in n prove ripetute. Con la moneta: m = 1, N = 2. */
  | { readonly kind: "repeated"; readonly trial: Trial | { readonly kind: "coin" }; readonly n: number; readonly atLeast: 1 | 2 }
  /** Almeno uno «speciale» tra k presi insieme: carte (kind = indice in CARD_KINDS) o palline. */
  | { readonly kind: "together"; readonly what: { readonly kind: "cards"; readonly card: number } | { readonly kind: "balls"; readonly red: number; readonly blue: number }; readonly k: number }
  /** Unione (o «né… né») tra «multiplo di a» e «multiplo di b» da 1 a N. */
  | { readonly kind: "numbers"; readonly N: number; readonly a: number; readonly b: number; readonly neither: boolean }
  /** Unione (o «né… né») tra un seme e una categoria di carte. */
  | { readonly kind: "cardUnion"; readonly suit: number; readonly card: number; readonly neither: boolean };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Una prova con n · (esiti favorevoli) < (esiti possibili): così anche n · p, la somma sbagliata, è minore di 1. */
function trialOf(rng: Rng_, n: number): Trial {
  if (rng.bool()) {
    const m = n <= 2 ? rng.pick([1, 2] as const) : 1;
    return { kind: "die", m, face: m === 1 ? rng.int(1, 6) : rng.int(0, 2) };
  }
  if (n === 1) {
    // «Almeno due volte»: almeno due palline blu, così le sequenze di «nessuna» non si riducono a una.
    const N = rng.int(5, 12);
    return { kind: "urn", m: rng.intExcept(1, N - 2, [N / 2]), N };
  }
  // N^n resta entro i limiti dei denominatori.
  const N = rng.int(Math.max(5, n + 2), n >= 5 ? 10 : 12);
  return { kind: "urn", m: rng.intExcept(1, Math.ceil(N / n) - 1, [N / 2]), N };
}

const PAIRS: readonly (readonly [number, number])[] = [
  [2, 3], [2, 5], [3, 4], [3, 5], [4, 5], [4, 6], [5, 6], [3, 10], [4, 10], [6, 10], [2, 7], [3, 7], [6, 9], [4, 9],
];

function repeated(rng: Rng_, n: number, atLeast: 1 | 2): Model {
  return { kind: "repeated", trial: trialOf(rng, atLeast === 1 ? n : 1), n, atLeast };
}

function buildNumbers(rng: Rng_, neither: boolean): Model {
  const [a, b] = rng.pick(PAIRS);
  return { kind: "numbers", N: rng.pick([20, 24, 30, 36, 40, 50, 60, 90, 100] as const), a, b, neither };
}

function buildCardUnion(rng: Rng_, neither: boolean): Model {
  return { kind: "cardUnion", suit: rng.int(0, 3), card: rng.int(0, 3), neither };
}

function buildTogether(rng: Rng_, kMin: number, kMax: number): Model {
  const k = rng.int(kMin, kMax);
  if (rng.int(0, 2) === 0) return { kind: "together", what: { kind: "cards", card: rng.int(0, CARD_KINDS.length - 1) }, k };
  // k · rosse < totale, così anche la somma sbagliata k · p resta minore di 1.
  const blue = rng.int(2 * k - 1, 12);
  return { kind: "together", what: { kind: "balls", red: rng.int(2, Math.floor((blue - 1) / (k - 1))), blue }, k };
}

function buildLevel1(rng: Rng_): Model {
  const form = rng.pick(["repeated", "repeated", "numbers", "cards"] as const);
  switch (form) {
    case "repeated":
      return repeated(rng, rng.int(2, 3), 1);
    case "numbers":
      return buildNumbers(rng, false);
    case "cards":
      return buildCardUnion(rng, false);
  }
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["repeated", "repeated", "repeated", "repeated", "repeated", "together", "together", "together", "together", "together", "together", "coin"] as const);
  switch (form) {
    case "repeated":
      return repeated(rng, rng.int(3, 5), 1);
    case "together":
      return buildTogether(rng, 2, 3);
    case "coin":
      return { kind: "repeated", trial: { kind: "coin" }, n: rng.int(4, 8), atLeast: 2 };
  }
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["twice", "together", "neither", "neither"] as const);
  switch (form) {
    case "twice":
      return repeated(rng, rng.int(3, 4), 2);
    case "together":
      return buildTogether(rng, 3, 4);
    case "neither":
      return rng.bool() ? buildNumbers(rng, true) : buildCardUnion(rng, true);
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

/** Esiti favorevoli e possibili di una prova. */
function mN(model: Extract<Model, { kind: "repeated" }>): { m: number; N: number } {
  const t = model.trial;
  return t.kind === "coin" ? { m: 1, N: 2 } : t.kind === "die" ? { m: t.m, N: 6 } : { m: t.m, N: t.N };
}

/** Probabilità di esattamente j successi in n prove, contando le sequenze: C(n, j) m^j (N − m)^(n − j) / N^n. */
function exactly(model: Extract<Model, { kind: "repeated" }>, j: number): Rational {
  const { m, N } = mN(model);
  return R(binomial(model.n, j) * m ** j * (N - m) ** (model.n - j), N ** model.n);
}

/** Speciali e totale per le estrazioni insieme. */
function MN(model: Extract<Model, { kind: "together" }>): { M: number; N: number } {
  const w = model.what;
  return w.kind === "cards" ? { M: CARD_KINDS[w.card]?.count ?? 12, N: 40 } : { M: w.red, N: w.red + w.blue };
}

/** Le tre probabilità dell'unione: P(A), P(B), P(A ∩ B). */
function unionParts(model: Extract<Model, { kind: "numbers" | "cardUnion" }>): { pa: Rational; pb: Rational; pab: Rational } {
  if (model.kind === "numbers") {
    const lcm = (model.a * model.b) / gcd(model.a, model.b);
    return { pa: R(Math.floor(model.N / model.a), model.N), pb: R(Math.floor(model.N / model.b), model.N), pab: R(Math.floor(model.N / lcm), model.N) };
  }
  const card = CARD_KINDS[model.card] ?? CARD_KINDS[0]!;
  return { pa: R(10, 40), pb: R(card.count, 40), pab: R(card.perSuit, 40) };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

function rightValue(model: Model): Rational {
  switch (model.kind) {
    case "repeated": {
      let none = exactly(model, 0);
      if (model.atLeast === 2) none = none.add(exactly(model, 1));
      return R(1).sub(none);
    }
    case "together": {
      const { M, N } = MN(model);
      return R(1).sub(R(binomial(N - M, model.k), binomial(N, model.k)));
    }
    case "numbers":
    case "cardUnion": {
      const { pa, pb, pab } = unionParts(model);
      const union = pa.add(pb).sub(pab);
      return model.neither ? R(1).sub(union) : union;
    }
  }
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  const one = R(1);
  switch (model.kind) {
    case "repeated": {
      const { m, N } = mN(model);
      if (model.atLeast === 1) {
        c.push({ error: "STAT.CONTRARIO", value: one.sub(exactly(model, model.n)) });
        c.push({ error: "STAT.CONTRARIO", value: one.sub(exactly(model, 1)) });
        c.push({ error: "STAT.EVENTI_NON_DISGIUNTI", value: R(model.n * m, N) });
      } else {
        c.push({ error: "STAT.CONTRARIO", value: one.sub(exactly(model, 0)) });
        c.push({ error: "STAT.CONTRARIO", value: one.sub(exactly(model, 1)) });
        c.push({ error: "STAT.CONTRARIO", value: one.sub(exactly(model, 0)).sub(exactly(model, 1)).sub(exactly(model, 2)) });
      }
      break;
    }
    case "together": {
      const { M, N } = MN(model);
      const total = binomial(N, model.k);
      c.push({ error: "STAT.CONTRARIO", value: one.sub(R(binomial(M, model.k), total)) });
      c.push({ error: "STAT.CONTRARIO", value: one.sub(R(M * binomial(N - M, model.k - 1), total)) });
      c.push({ error: "STAT.EVENTI_NON_DISGIUNTI", value: R(model.k * M, N) });
      break;
    }
    case "numbers":
    case "cardUnion": {
      const { pa, pb, pab } = unionParts(model);
      const complement = (x: Rational): Rational => (model.neither ? one.sub(x) : x);
      c.push({ error: "STAT.EVENTI_NON_DISGIUNTI", value: complement(pa.add(pb)) });
      c.push({ error: model.neither ? "LOG.DE_MORGAN" : "LOG.UNIONE_INTERSEZIONE", value: complement(pab) });
      c.push({ error: "LOG.O_ESCLUSIVO", value: complement(pa.add(pb).sub(pab).sub(pab)) });
      break;
    }
  }
  return numberWrongs(rightValue(model), c, true).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come frazione.";

/** «un $6$», «un multiplo di $3$»…: l'evento del dado. */
const dieEvent = (t: Extract<Trial, { kind: "die" }>): string => (t.m === 1 ? `un $${t.face}$` : (DIE_EVENTS_2[t.face] ?? "un multiplo di $3$"));

function promptOf(model: Model): string {
  switch (model.kind) {
    case "repeated": {
      const t = model.trial;
      switch (t.kind) {
        case "coin":
          return `Si lancia una moneta $${model.n}$ volte. Qual è la probabilità di ottenere almeno due teste? ${TAIL}`;
        case "die":
          return model.atLeast === 1
            ? `Si lancia un dado $${model.n}$ volte. Qual è la probabilità che esca almeno una volta ${dieEvent(t)}? ${TAIL}`
            : `Si lancia un dado $${model.n}$ volte. Qual è la probabilità che esca ${dieEvent(t)} almeno due volte? ${TAIL}`;
        case "urn":
          return `Un'urna contiene $${t.m}$ ${t.m === 1 ? "pallina rossa" : "palline rosse"} e $${t.N - t.m}$ blu. Si estrae una pallina, se ne guarda il colore e la si rimette nell'urna; si fa così $${model.n}$ volte in tutto. Qual è la probabilità di estrarre ${model.atLeast === 1 ? "almeno una volta una pallina rossa" : "una pallina rossa almeno due volte"}? ${TAIL}`;
      }
      break;
    }
    case "together": {
      const w = model.what;
      if (w.kind === "cards") return `Da ${DECK_TEXT} se ne pescano $${model.k}$ insieme. Qual è la probabilità di avere ${CARD_KINDS[w.card]?.atLeast}? ${TAIL}`;
      return `Un'urna contiene $${w.red}$ palline rosse e $${w.blue}$ blu. Se ne estraggono $${model.k}$ insieme. Qual è la probabilità che almeno una sia rossa? ${TAIL}`;
    }
    case "numbers":
      return `Si sceglie a caso un numero intero da $1$ a $${model.N}$. Qual è la probabilità che ${model.neither ? `non sia né multiplo di $${model.a}$ né multiplo di $${model.b}$` : `sia multiplo di $${model.a}$ oppure di $${model.b}$`}? ${TAIL}`;
    case "cardUnion": {
      const card = CARD_KINDS[model.card] ?? CARD_KINDS[0]!;
      const suit = SUITS[model.suit] ?? "denari";
      return `Si pesca una carta da ${DECK_TEXT}. Qual è la probabilità che ${model.neither ? `non sia né di ${suit} né ${card.one}` : `sia di ${suit} oppure ${card.one}`}? ${TAIL}`;
    }
  }
}

const L = (r: Rational): string => latexOf(r);

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  switch (model.kind) {
    case "repeated": {
      const { m, N } = mN(model);
      const q = N - m;
      const n = model.n;
      const p0 = exactly(model, 0);
      const seqs = `$${N}^{${n}} = ${N ** n}$`;
      if (model.atLeast === 1)
        return [
          step(`**Il contrario.** Il contrario di «almeno una volta» è «nessuna volta». Gli esiti sono le sequenze di $${n}$ risultati: ${seqs}, ugualmente probabili.`),
          step(`**Nessuna volta.** A ogni prova $${q}$ esiti su $${N}$ sono sfavorevoli: le sequenze sono $${q}^{${n}} = ${q ** n}$.`, `P(\\text{nessuna}) = ${fracChain(q ** n, N ** n)}`),
          step(`**L'evento contrario.**`, `P = 1 - ${L(p0)} = ${L(right)}`),
        ];
      const p1 = exactly(model, 1);
      return [
        step(`**Il contrario.** Il contrario di «almeno due volte» è «meno di due volte», cioè nessuna volta oppure una volta sola: due eventi incompatibili. Gli esiti sono le ${seqs} sequenze, ugualmente probabili.`),
        step(`**Nessuna volta.** $${q}^{${n}} = ${q ** n}$ sequenze.`, `P(0) = ${fracChain(q ** n, N ** n)}`),
        step(`**Una volta sola.** La prova riuscita si sceglie in $${n}$ modi; lì $${m}$ ${m === 1 ? "esito" : "esiti"}, nelle altre $${q}$: $${n} \\cdot ${m} \\cdot ${q}^{${n - 1}} = ${n * m * q ** (n - 1)}$ sequenze.`, `P(1) = ${fracChain(n * m * q ** (n - 1), N ** n)}`),
        step(`**L'evento contrario.**`, `P = 1 - ${L(p0)} - ${L(p1)} = ${L(right)}`),
      ];
    }
    case "together": {
      const { M, N } = MN(model);
      const k = model.k;
      return [
        step(`**Il contrario.** Il contrario di «almeno uno» è «nessuno»: tutte le $${k}$ scelte tra le $${N - M}$ che non vanno bene.`),
        step(`**I conteggi.** Casi possibili $\\binom{${N}}{${k}} = ${binomial(N, k)}$; casi di «nessuno» $\\binom{${N - M}}{${k}} = ${binomial(N - M, k)}$.`, `P(\\text{nessuno}) = ${fracChain(binomial(N - M, k), binomial(N, k))}`),
        step(`**L'evento contrario.**`, `P = 1 - ${L(R(binomial(N - M, k), binomial(N, k)))} = ${L(right)}`),
      ];
    }
    case "numbers":
    case "cardUnion": {
      const { pa, pb, pab } = unionParts(model);
      const union = pa.add(pb).sub(pab);
      const count = (r: Rational): number => (model.kind === "numbers" ? Math.round(r.toNumber() * model.N) : Math.round(r.toNumber() * 40));
      const total = model.kind === "numbers" ? model.N : 40;
      const names =
        model.kind === "numbers"
          ? { a: `multipli di $${model.a}$`, b: `multipli di $${model.b}$`, ab: `multipli di tutti e due, cioè di $${(model.a * model.b) / gcd(model.a, model.b)}$` }
          : { a: `carte di ${SUITS[model.suit]}`, b: `carte che sono ${CARD_KINDS[model.card]?.one}`, ab: `carte che sono tutte e due le cose` };
      const steps = [
        step(`**Gli eventi.** $A$: ${names.a}, $${count(pa)}$ casi su $${total}$. $B$: ${names.b}, $${count(pb)}$. $A \\cap B$: ${names.ab}, $${count(pab)}$.`),
        step(`**L'unione.** $A$ e $B$ non sono incompatibili: l'intersezione si toglie una volta.`, `P(A \\cup B) = ${fracChain(count(pa), total)} + ${fracChain(count(pb), total)} - ${fracChain(count(pab), total)} = ${L(union)}`),
      ];
      if (model.neither) steps.push(step(`**Né $A$ né $B$.** È il contrario di «$A$ oppure $B$»:`, `P = 1 - ${L(union)} = ${L(right)}`));
      return steps;
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "repeated":
    case "together":
      return model.kind === "repeated" && model.atLeast === 2
        ? ["Contare direttamente «almeno due» è lungo: qual è il contrario?", "Il contrario di «almeno due» è «al più uno»: nessuno oppure uno solo."]
        : ["Contare direttamente «almeno uno» è lungo: qual è il contrario?", "Il contrario di «almeno uno» è «nessuno»: calcola quella probabilità e toglila da $1$."];
    case "numbers":
    case "cardUnion":
      return model.neither
        ? ["«Né $A$ né $B$» è il contrario di quale evento?", "Calcola $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$, poi toglila da $1$."]
        : ["I due eventi possono verificarsi insieme?", "$P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$: conta anche i casi comuni."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map((w) => ({ error: w.error, value: num(w.value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Le 40 carte: seme (0-3) e valore (1-10, con 8, 9, 10 le figure e 10 il re). */
const CARDS = Array.from({ length: 40 }, (_, i) => ({ suit: Math.floor(i / 10), value: (i % 10) + 1 }));
const CARD_TESTS: readonly ((c: { suit: number; value: number }) => boolean)[] = [
  (c) => c.value >= 8,
  (c) => c.value === 1,
  (c) => c.value === 10,
  (c) => c.value === 7,
  (c) => c.suit === 0,
];

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  switch (model.kind) {
    case "repeated": {
      // Somma diretta dei casi con atLeast, atLeast + 1, …, n successi (triangolo di Tartaglia).
      const { m, N } = mN(model);
      const row = pascalRow(model.n);
      let hits = 0;
      for (let j = model.atLeast; j <= model.n; j++) hits += (row[j] ?? 0) * m ** j * (N - m) ** (model.n - j);
      return answer.eq(R(hits, N ** model.n));
    }
    case "together": {
      const { M, N } = MN(model);
      let hits = 0;
      for (let j = 1; j <= model.k; j++) hits += (pascalRow(M)[j] ?? 0) * (pascalRow(N - M)[model.k - j] ?? 0);
      if (model.what.kind === "cards" && CARDS.filter(CARD_TESTS[model.what.card] ?? (() => false)).length !== M) return false;
      return answer.eq(R(hits, pascalRow(N)[model.k] ?? 1));
    }
    case "numbers": {
      let hits = 0;
      for (let x = 1; x <= model.N; x++) {
        const inUnion = x % model.a === 0 || x % model.b === 0;
        if (inUnion !== model.neither) hits++;
      }
      return answer.eq(R(hits, model.N));
    }
    case "cardUnion": {
      const test = CARD_TESTS[model.card] ?? (() => false);
      const hits = CARDS.filter((c) => (c.suit === model.suit || test(c)) !== model.neither).length;
      return answer.eq(R(hits, 40));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A05",
  lesson: "V1.M13.L05",
  title: "Evento contrario e unione",
  levels: [1, 2, 3],
  errors: ["STAT.CONTRARIO", "STAT.EVENTI_NON_DISGIUNTI", "LOG.O_ESCLUSIVO", "LOG.UNIONE_INTERSEZIONE", "LOG.DE_MORGAN"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
