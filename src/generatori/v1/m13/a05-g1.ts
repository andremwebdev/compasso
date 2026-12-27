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
// Livello 4 «TOL» (scelta multipla, risposta `choice`): da P(A), P(B) e P(nessuno dei due) la parte comune, uno
//            solo, o A senza B; almeno due uguali in tre o quattro scelte a caso; «almeno uno» nascosto nel più
//            grande, nel più piccolo o nel prodotto dei numeri usciti; multiplo di a o di b ma non di tutti e
//            due. In più, LOG.ALTRA_DOMANDA (almeno uno invece di uno solo, tutti uguali invece di almeno due) e
//            STAT.INDIPENDENZA (P(A) · P(B) quando il testo non dice che sono indipendenti).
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
// estrazioni sommando direttamente i casi con 1, 2, … successi; i numeri e le carte elencandoli uno per uno. Al
// livello 4 si contano tutti i casi, uno per uno, e si provano le cinque opzioni.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, dispositions, fracChain, latexOf, numberWrongs, pascalRow, R, rationalOf, rawFrac, withinLimits, type NumberCandidate } from "../../comuni/counting";
import { step } from "../../comuni/equations";
import type { TolOption, TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, plainOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { cap, numberIn } from "../../comuni/word-problems";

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

/**
 * L'ultimo «1 −» dimenticato: chi si ferma alla probabilità dell'evento contrario. È la svista su cui sono costruiti questi
 * livelli (docs/controllo, D04-04); sta fuori da wrongCandidates, che decide quali numeri vanno bene.
 */
function complementLeft(model: Model): NumberCandidate {
  const late = (contrary: string): NumberCandidate => ({
    error: "STAT.CONTRARIO",
    value: R(1).sub(rightValue(model)),
    note: `Questa è la probabilità dell'evento **contrario**, «${contrary}». Il conto è giusto, manca l'ultimo passaggio: $1$ meno questo numero.`,
  });
  if (model.kind === "repeated") return late(model.atLeast === 1 ? "nemmeno una volta" : "nessuna volta o una sola");
  if (model.kind === "together") return late("nessuna");
  return model.neither ? late("l'uno, l'altro o tutti e due") : null;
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
        step(`**L'unione.** $A$ e $B$ non sono incompatibili: l'intersezione si toglie una volta.`, `P(A \\cup B) = ${rawFrac(count(pa), total)} + ${rawFrac(count(pb), total)} - ${rawFrac(count(pab), total)} = ${fracChain(count(pa) + count(pb) - count(pab), total)}`),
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
  const wrong = numberWrongs(rightValue(model), [complementLeft(model), ...wrongCandidates(model)], true, 6);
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
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** P(A), P(B) e P(nessuno dei due), in centesimi: tutti e due, uno solo, solo A? */
  | { readonly kind: "given"; readonly ask: "both" | "one" | "onlyA"; readonly a: number; readonly b: number; readonly none: number; readonly tilt: 0 | 1 }
  /** k scelte a caso tra m possibilità: almeno due uguali. */
  | { readonly kind: "same"; readonly ctx: number; readonly m: number; readonly k: number; readonly tilt: 0 | 1 }
  /** «Almeno uno» (o «nessuno», con `none`) nascosto in una frase sul massimo, sul minimo o sul prodotto di k numeri da 1 a N. */
  | { readonly kind: "hidden"; readonly rule: "max" | "min" | "product"; readonly v: number; readonly N: number; readonly k: number; readonly none: boolean }
  /** Multiplo di a o di b, ma non di tutti e due. */
  | { readonly kind: "oneOf"; readonly N: number; readonly a: number; readonly b: number };

const SAME: readonly { readonly text: (k: string, m: number) => string; readonly ms: readonly number[]; readonly who: string; readonly what: string }[] = [
  { ms: [5, 6, 7, 8, 9, 10], who: "amici", what: "gusti diversi", text: (k, m) => `${cap(k)} amici scelgono un gelato, ognuno a caso e per conto suo, tra $${m}$ gusti. La probabilità che almeno due scelgano lo stesso gusto è:` },
  { ms: [6], who: "dadi", what: "numeri diversi", text: (k) => `Si lanciano ${k} dadi. La probabilità che almeno due mostrino lo stesso numero è:` },
  { ms: [5, 6, 7, 8, 9, 10], who: "persone", what: "piani diversi", text: (k, m) => `${cap(k)} persone salgono in ascensore e ognuna scende, a caso e per conto suo, a un piano da $1$ a $${m}$. La probabilità che almeno due scendano allo stesso piano è:` },
  { ms: [10], who: "cifre", what: "cifre diverse", text: (k) => `Un codice è formato da ${k} cifre da $0$ a $9$, scelte a caso. La probabilità che almeno due cifre siano uguali è:` },
];
const HOW_MANY = ["", "", "due", "tre", "quattro"];

/** Da 1 a N, quanti numeri rendono vera la condizione su uno solo. */
const favourable = ({ rule, v, N }: Extract<TolModel, { kind: "hidden" }>): number => (rule === "max" ? N - v + 1 : rule === "min" ? v : Math.floor(N / v));

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel | null {
  const tilt = rng.pick([0, 1] as const);
  switch (kind) {
    case "given": {
      const [a, b, none] = [5 * rng.int(4, 17), 5 * rng.int(4, 17), 5 * rng.int(1, 9)];
      const both = a + b + none - 100;
      return a !== b && both >= 5 && both < Math.min(a, b) ? { kind, ask: rng.pick(["both", "one", "onlyA"] as const), a, b, none, tilt } : null;
    }
    case "same": {
      // I dadi e le cifre hanno un numero solo di possibilità: escono meno degli altri.
      const ctx = rng.pick([0, 0, 0, 0, 1, 2, 2, 2, 2, 3] as const);
      return { kind, ctx, m: rng.pick((SAME[ctx] as (typeof SAME)[number]).ms), k: rng.pick([3, 3, 4] as const), tilt };
    }
    case "hidden": {
      const N = rng.pick([6, 6, 6, 8, 10, 12] as const);
      const rule = rng.pick(["max", "min", "product"] as const);
      const v = rule === "product" ? rng.pick([3, 5, 7] as const) : rng.int(2, N - 1);
      const model = { kind, rule, v, N, k: rng.int(2, N === 6 ? 4 : N === 12 ? 2 : 3), none: rng.bool(0.3) };
      const m = favourable(model);
      return m > 0 && 2 * m !== N && (rule !== "min" || m < N) ? model : null;
    }
    case "oneOf": {
      const [a, b] = rng.pick(PAIRS);
      return { kind, N: rng.pick([20, 24, 30, 36, 40, 50, 60, 90, 100] as const), a, b };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["given", "given", "given", "same", "same", "hidden", "hidden", "hidden", "oneOf", "oneOf"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

/** Una probabilità sbagliata: fuori da (0; 1) non è un'opzione credibile. */
const chance = (value: Rational, error: ErrorCode): TolSlip => (value.sign() > 0 && value.cmp(1) < 0 ? { ...plainOption(value), error } : null);
/** Una frazione qualsiasi, anche quelle che darebbero un decimale finito. */
const fraction = (value: Rational, error?: ErrorCode): TolSlip => {
  if (value.sign() <= 0 || value.cmp(1) >= 0) return null;
  return { text: `$${latexOf(value).replace(/\\frac/g, "\\dfrac")}$`, key: value.toString(), error: error ?? "STAT.CONTRARIO" };
};
const rightFraction = (value: Rational): TolOption => fraction(value) as TolOption;

function givenPlan(m: Extract<TolModel, { kind: "given" }>): TolPlan {
  const [a, b, none] = [R(m.a, 100), R(m.b, 100), R(m.none, 100)];
  const D = (r: Rational): string => plainOption(r).key;
  const union = R(1).sub(none);
  const both = a.add(b).sub(union);
  const product = a.mul(b);
  const right = m.ask === "both" ? both : m.ask === "one" ? union.sub(both) : a.sub(both);
  const question = m.ask === "both" ? "si verifichino tutti e due" : m.ask === "one" ? "se ne verifichi uno solo" : "si verifichi $A$ ma non $B$";
  const slips: Record<typeof m.ask, readonly TolSlip[]> = {
    both: [
      chance(product, "STAT.INDIPENDENZA"),
      chance(union, "LOG.UNIONE_INTERSEZIONE"),
      // «Nessuno» usato al posto del suo contrario, o dimenticato.
      m.tilt === 0 ? chance(a.add(b).sub(none), "STAT.CONTRARIO") : chance(a.add(b).sub(1), "STAT.CONTRARIO"),
      chance(a.add(b).sub(1), "STAT.CONTRARIO"),
      chance(union.sub(both), "LOG.ALTRA_DOMANDA"),
    ],
    one: [
      chance(union, "LOG.ALTRA_DOMANDA"),
      chance(both, "LOG.UNIONE_INTERSEZIONE"),
      m.tilt === 0 ? chance(R(1).sub(both), "STAT.CONTRARIO") : chance(a.add(b).sub(product).sub(product), "STAT.INDIPENDENZA"),
      chance(a.add(b), "STAT.EVENTI_NON_DISGIUNTI"),
      chance(a.add(b).sub(product).sub(product), "STAT.INDIPENDENZA"),
      chance(R(1).sub(both), "STAT.CONTRARIO"),
    ],
    onlyA: [
      chance(a.sub(product), "STAT.INDIPENDENZA"),
      chance(R(1).sub(b), "STAT.CONTRARIO"),
      m.tilt === 0 ? chance(both, "LOG.UNIONE_INTERSEZIONE") : chance(union.sub(a), "LOG.ALTRA_DOMANDA"),
      chance(union, "LOG.UNIONE_INTERSEZIONE"),
      chance(both, "LOG.UNIONE_INTERSEZIONE"),
    ],
  };
  const last = {
    both: `**Attenzione.** Moltiplicare $${D(a)} \\cdot ${D(b)}$ si può solo se gli eventi sono indipendenti, e il testo non lo dice.`,
    one: `**Passo 3. Uno solo.** Dall'unione si toglie la parte comune: $${D(union)} - ${D(both)} = ${D(union.sub(both))}$.`,
    onlyA: `**Passo 3. $A$ ma non $B$.** Da $A$ si toglie la parte comune: $${D(a)} - ${D(both)} = ${D(right)}$. Oppure, dall'unione si toglie $B$: $${D(union)} - ${D(b)} = ${D(right)}$.`,
  }[m.ask];
  return {
    prompt: `Di due eventi $A$ e $B$ si sa che $P(A) = ${D(a)}$ e $P(B) = ${D(b)}$. La probabilità che non si verifichi nessuno dei due è $${D(none)}$. La probabilità che ${question} è:`,
    correct: plainOption(right),
    slips: slips[m.ask],
    steps: [
      `**Passo 1. L'unione.** Il contrario di «nessuno dei due» è «almeno uno»: $P(A \\cup B) = 1 - ${D(none)} = ${D(union)}$.`,
      `**Passo 2. La parte comune.** Sommando $P(A)$ e $P(B)$ è contata due volte: $P(A \\cap B) = ${D(a)} + ${D(b)} - ${D(union)} = ${D(both)}$.`,
      last,
    ],
    hints: ["Qual è il contrario di «nessuno dei due»?", "Trova prima $P(A \\cup B)$, poi usa $P(A \\cup B) = P(A) + P(B) - P(A \\cap B)$."],
  };
}

function samePlan(m: Extract<TolModel, { kind: "same" }>): TolPlan {
  const { m: options, k, tilt } = m;
  const c = SAME[m.ctx] as (typeof SAME)[number];
  const total = options ** k;
  const factors = Array.from({ length: k }, (_, i) => options - i);
  const different = factors.reduce((p, x) => p * x, 1);
  const right = R(total - different, total);
  const pairs = binomial(k, 2);
  return {
    prompt: c.text(HOW_MANY[k] ?? "", options),
    correct: rightFraction(right),
    slips: [
      fraction(R(different, total), "STAT.CONTRARIO"),
      // Il contrario di «almeno due uguali» preso come «tutti uguali».
      fraction(R(total - options, total), "STAT.CONTRARIO"),
      fraction(R(pairs, options), "STAT.EVENTI_NON_DISGIUNTI"),
      tilt === 0 ? fraction(R(options, total), "LOG.ALTRA_DOMANDA") : null,
      // Esattamente due uguali.
      fraction(R(pairs * options * dispositions(options - 1, k - 2), total), "LOG.ALTRA_DOMANDA"),
      fraction(R(options, total), "LOG.ALTRA_DOMANDA"),
    ],
    steps: [
      `**Passo 1. Il contrario.** «Almeno due uguali» ha per contrario «tutti diversi», non «tutti uguali».`,
      `**Passo 2. Tutti diversi.** I casi possibili sono $${options}^{${k}} = ${total}$, ugualmente probabili. Con ${c.what} le scelte calano di uno: $${factors.join(" \\cdot ")} = ${different}$.`,
      `**Passo 3. La differenza.** $1 - ${rawFrac(different, total)} = ${fracChain(total - different, total)}$.`,
    ],
    hints: ["Contare direttamente è lungo: qual è il contrario di «almeno due uguali»?", "Conta i casi in cui sono tutti diversi: la seconda scelta ha una possibilità in meno, e così via."],
  };
}

function hiddenPlan(m: Extract<TolModel, { kind: "hidden" }>): TolPlan {
  const { rule, v, N, k, none } = m;
  const good = favourable(m);
  const bad = N - good;
  const p = R(good, N);
  const q = R(bad, N);
  const nobody = q.pow(k);
  const everybody = p.pow(k);
  const one = p.mul(q.pow(k - 1)).mul(k);
  const right = none ? nobody : R(1).sub(nobody);
  const word = HOW_MANY[k] ?? "";
  const dice = N === 6;
  const start = dice ? `Si lanciano ${word} dadi.` : `Da un sacchetto con i numeri da $1$ a $${N}$ se ne estraggono ${word}, uno alla volta, rimettendolo ogni volta nel sacchetto.`;
  const event = {
    max: none ? `il numero più grande ${dice ? "uscito" : "estratto"} sia minore di $${v}$` : `il numero più grande ${dice ? "uscito" : "estratto"} sia almeno $${v}$`,
    min: none ? `il numero più piccolo ${dice ? "uscito" : "estratto"} sia maggiore di $${v}$` : `il numero più piccolo ${dice ? "uscito" : "estratto"} sia al più $${v}$`,
    product: `il prodotto dei numeri ${dice ? "usciti" : "estratti"} ${none ? "non sia" : "sia"} multiplo di $${v}$`,
  }[rule];
  const single = rule === "max" ? `almeno $${v}$` : `al più $${v}$`;
  const why = {
    max: `Il più grande è almeno $${v}$ quando **almeno uno** dei numeri lo è.`,
    min: `Il più piccolo è al più $${v}$ quando **almeno uno** dei numeri lo è.`,
    product: `$${v}$ è un numero primo: divide il prodotto quando divide **almeno uno** dei numeri.`,
  }[rule];
  return {
    prompt: `${start} La probabilità che ${event} è:`,
    correct: rightFraction(right),
    slips: none
      ? [
          // Il contrario della condizione su uno solo; «non tutti» al posto di «nessuno».
          fraction(R(1).sub(nobody), "STAT.CONTRARIO"),
          fraction(R(1).sub(everybody), "LOG.DE_MORGAN"),
          fraction(R(1).sub(p.mul(k)), "STAT.EVENTI_NON_DISGIUNTI"),
          fraction(q, "LOG.ALTRA_DOMANDA"),
          fraction(everybody, "LOG.DE_MORGAN"),
        ]
      : [
          fraction(p.mul(k), "STAT.EVENTI_NON_DISGIUNTI"),
          fraction(everybody, "LOG.UNIONE_INTERSEZIONE"),
          fraction(nobody, "STAT.CONTRARIO"),
          fraction(R(1).sub(everybody), "STAT.CONTRARIO"),
          fraction(one, "LOG.ALTRA_DOMANDA"),
        ],
    steps: [
      `**Passo 1. Traduci.** ${why} ${none ? "Il testo chiede il contrario: **nessuno**." : "Il contrario è «nessuno»."}`,
      `**Passo 2. Uno alla volta.** I numeri ${rule === "product" ? `multipli di $${v}$` : `che valgono ${single}`} su $${N}$: $${good}$; gli altri: $${bad}$. La probabilità di uno degli altri è $${fracChain(bad, N)}$.`,
      `**Passo 3. Nessuno.** ${dice ? "I dadi sono indipendenti" : "Il numero si rimette, quindi le estrazioni sono indipendenti"}: $\\left(${latexOf(q)}\\right)^{${k}} = ${latexOf(nobody)}$.`,
      ...(none ? [] : [`**Passo 4. Almeno uno.** $1 - ${latexOf(nobody)} = ${latexOf(right)}$.`]),
    ],
    hints: [
      rule === "product" ? "Che cosa deve succedere ai singoli numeri perché il prodotto sia un multiplo?" : `Se il ${rule === "max" ? "più grande" : "più piccolo"} rispetta la condizione, quanti dei numeri la rispettano di sicuro?`,
      "Riscrivi la richiesta con «almeno uno» o «nessuno», poi conta il caso «nessuno».",
    ],
  };
}

function oneOfPlan(m: Extract<TolModel, { kind: "oneOf" }>): TolPlan {
  const { N, a, b } = m;
  const lcm = (a * b) / gcd(a, b);
  const [A, B, AB] = [Math.floor(N / a), Math.floor(N / b), Math.floor(N / lcm)];
  const union = A + B - AB;
  const right = R(union - AB, N);
  return {
    prompt: `Si sceglie a caso un numero intero da $1$ a $${N}$. La probabilità che sia multiplo di $${a}$ o di $${b}$, ma non di tutti e due, è:`,
    correct: rightFraction(right),
    slips: [
      fraction(R(union, N), "LOG.ALTRA_DOMANDA"),
      fraction(R(A + B, N), "STAT.EVENTI_NON_DISGIUNTI"),
      fraction(R(AB, N), "LOG.UNIONE_INTERSEZIONE"),
      fraction(R(N - union, N), "STAT.CONTRARIO"),
      fraction(R(N - AB, N), "STAT.CONTRARIO"),
    ],
    steps: [
      `**Passo 1. Conta.** Da $1$ a $${N}$ i multipli di $${a}$ sono $${A}$, quelli di $${b}$ sono $${B}$. I multipli di tutti e due sono i multipli di $${lcm}$ (il minimo comune multiplo): $${AB}$.`,
      `**Passo 2. Togli i comuni.** Nella somma $${A} + ${B} = ${A + B}$ i comuni sono contati due volte, e qui non vanno contati affatto: si tolgono due volte, $${A + B} - 2 \\cdot ${AB} = ${union - AB}$.`,
      `**Passo 3. La probabilità.** $${fracChain(union - AB, N)}$. Togliendoli una volta sola si avrebbe «almeno uno dei due», $${rawFrac(union, N)}$.`,
    ],
    hints: ["Quante volte conti un numero che è multiplo di tutti e due, se sommi i due gruppi? E quante volte lo vuoi contare?", "Conta i multipli del primo, quelli del secondo e quelli comuni, poi togli i comuni da tutti e due i gruppi."],
  };
}

function tolPlan(m: TolModel): TolPlan {
  switch (m.kind) {
    case "given":
      return givenPlan(m);
    case "same":
      return samePlan(m);
    case "hidden":
      return hiddenPlan(m);
    case "oneOf":
      return oneOfPlan(m);
  }
}

/** Tutte le sequenze di k numeri da 1 a N, contate una per una: la frazione di quelle che passano la prova. */
function share(N: number, k: number, ok: (xs: readonly number[]) => boolean): Rational {
  let hits = 0;
  for (let code = 0; code < N ** k; code++) if (ok(Array.from({ length: k }, (_, i) => (Math.floor(code / N ** i) % N) + 1))) hits++;
  return R(hits, N ** k);
}

/** La probabilità rifatta contando i casi: nessuna formula dell'unione né del contrario. */
function countTol(m: TolModel): Rational {
  switch (m.kind) {
    case "given": {
      // 100 casi ugualmente probabili: A i primi, B sovrapposto di x; si cerca l'x che lascia fuori i casi del testo.
      for (let x = 0; x <= Math.min(m.a, m.b); x++) {
        const cases: readonly { readonly inA: boolean; readonly inB: boolean }[] = Array.from({ length: 100 }, (_, i) => ({ inA: i < m.a, inB: i >= m.a - x && i < m.a - x + m.b }));
        if (m.a - x + m.b > 100 || cases.filter(({ inA, inB }) => !inA && !inB).length !== m.none) continue;
        return R(cases.filter(({ inA, inB }) => (m.ask === "both" ? inA && inB : m.ask === "one" ? inA !== inB : inA && !inB)).length, 100);
      }
      return R(0);
    }
    case "same":
      return share(m.m, m.k, (xs) => new Set(xs).size < xs.length);
    case "hidden":
      return share(m.N, m.k, (xs) => {
        const holds = m.rule === "max" ? Math.max(...xs) >= m.v : m.rule === "min" ? Math.min(...xs) <= m.v : xs.reduce((p, x) => p * x, 1) % m.v === 0;
        return holds !== m.none;
      });
    case "oneOf":
      return share(m.N, 1, ([x = 0]) => (x % m.a === 0) !== (x % m.b === 0));
  }
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  const expected = countTol(m);
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => numberIn(option)?.eq(expected) ?? false);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A05",
  lesson: "V1.M13.L05",
  title: "Evento contrario e unione",
  levels: [1, 2, 3, 4],
  errors: ["STAT.CONTRARIO", "STAT.EVENTI_NON_DISGIUNTI", "LOG.O_ESCLUSIVO", "LOG.UNIONE_INTERSEZIONE", "LOG.DE_MORGAN", "LOG.ALTRA_DOMANDA", "STAT.INDIPENDENZA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
