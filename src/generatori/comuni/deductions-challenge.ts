// Il livello 5 «sfida» di V1.M15.A01.g1: la deduzione è scritta nel testo, e la risposta è un numero o un
// insieme da scrivere (al livello 5 non si sceglie tra opzioni).
//
// - Quanti controesempi: «quanti naturali da 1 a 100 sono controesempi della deduzione «se n è multiplo di 4 e di
//   6, allora n è multiplo di 8»?». Le sbagliate contano un altro insieme.
// - Per quali k la deduzione «se k < x < k + 2, allora x² < 9» vale per ogni x, oppure ha almeno un
//   controesempio. L'ipotesi è l'intervallo di estremi k + low e k + high, la tesi sta dentro o fuori da (u; v).
//
// Ogni risposta sbagliata è un errore in un passaggio, poi il resto è fatto bene.

import type { AnswerSpec, ExerciseDraft, GeneratorContext, RichText, SolutionStep } from "../../esercizi";
import { exact } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import { upolyToExpr } from "../../motore/algebra/expand";
import { abs, add, num, pow, sub, sym, toLatex, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { atLeast, atMost, closed, greaterThan, lessThan, open, setComplement, setToInequalityLatex, setToLatex, type RealSet } from "../../motore/sets";
import { lcm, linear, multiple, both, claimText, gcd, type Claim } from "./integer-claims";
import { REL_LATEX, type SignRelation } from "./inequalities";
import { unite } from "./domains";
import { distinctWrongExpressions, distinctWrongSets } from "./wrong";

type Rng_ = GeneratorContext["rng"];

/** Una risposta sbagliata, con il passaggio (da 1) in cui nasce. */
interface Slip<V> {
  readonly error: ErrorCode;
  readonly value: V;
  readonly step: number;
  readonly note?: RichText;
}
/** La bozza senza le abilità dei pezzi: le aggiunge il generatore, dal codice dell'errore. */
export interface ChallengeDraft extends ExerciseDraft {
  readonly answer: Extract<AnswerSpec, { kind: "number" | "set" }>;
}

const ENOUGH = 4;

// ───────────────────────────── quanti controesempi ─────────────────────────────

export interface CountModel {
  readonly kind: "count";
  readonly top: number;
  /** I divisori dell'ipotesi (uno o due) e quello della tesi. */
  readonly given: readonly number[];
  readonly thesis: number;
}

const N = linear(1);
export const givenClaim = ({ given }: CountModel): Claim => {
  const [first, second] = given as readonly [number, number | undefined];
  return second === undefined ? multiple(N, first) : both(multiple(N, first), multiple(N, second));
};

const upTo = (top: number, d: number): number => Math.floor(top / d);

function countSlips({ top, given, thesis }: CountModel): { right: number; wrong: Slip<number>[] } {
  const all = given.reduce(lcm);
  const common = lcm(all, thesis);
  const [hypothesis, shared] = [upTo(top, all), upTo(top, common)];
  const product = given.reduce((p, d) => p * d, 1);
  const notProduct = (numbers: string, multiple: number, wrongOne: number): string =>
    `Un numero multiplo di ${numbers} è multiplo del loro **mcm**, che qui è $${multiple}$. Il prodotto, $${wrongOne}$, va bene solo quando non hanno divisori comuni.`;
  return {
    right: hypothesis - shared,
    wrong: [
      // Scambia ipotesi e tesi: multipli della tesi che non rispettano l'ipotesi.
      { error: "LOG.INVERSA", value: upTo(top, thesis) - shared, step: 1 },
      // Il prodotto al posto del mcm: nell'ipotesi, oppure tra ipotesi e tesi.
      ...(product !== all ? [{ error: "CALC.CRITERIO_DIVISIBILITA", value: upTo(top, product) - upTo(top, lcm(product, thesis)), step: 2, note: notProduct(given.map((d) => `$${d}$`).join(" e di "), all, product) } as const] : []),
      { error: "CALC.CRITERIO_DIVISIBILITA", value: hypothesis - upTo(top, all * thesis), step: 3, note: notProduct(`$${all}$ e di $${thesis}$`, common, all * thesis) },
      // Conta tutti quelli che rispettano l'ipotesi, oppure quelli per cui la deduzione funziona.
      { error: "LOG.DIFFERENZA_INSIEMI", value: hypothesis, step: 4 },
      { error: "LOG.DIFFERENZA_INSIEMI", value: shared, step: 4 },
    ],
  };
}

function countModel(rng: Rng_): CountModel {
  const two = rng.int(1, 3) !== 1;
  for (;;) {
    const top = rng.pick([60, 80, 90, 100, 120, 150, 180, 200, 240, 250, 300]);
    const given = two ? [rng.int(2, 12), rng.int(2, 15)] : [rng.int(4, 15)];
    const thesis = rng.int(4, 24);
    const all = given.reduce(lcm);
    const model: CountModel = { kind: "count", top, given: [...given].sort((p, q) => p - q), thesis };
    // Con due condizioni nessuna è inutile, e hanno un fattore in comune: il mcm non è il prodotto.
    if (two && (given.includes(all) || gcd(given[0] as number, given[1] as number) === 1)) continue;
    // La deduzione è falsa, e i multipli di tutti e due non sono i multipli del prodotto.
    if (all % thesis === 0 || thesis % all === 0 || gcd(all, thesis) === 1 || all > 60) continue;
    const { right, wrong } = countSlips(model);
    const values = new Set([right, ...wrong.map((w) => w.value)]);
    if (right >= 4 && right <= 40 && upTo(top, lcm(all, thesis)) >= 2 && wrong.every((w) => w.value > 0) && values.size > ENOUGH) return model;
  }
}

function countDraft(model: CountModel): ChallengeDraft {
  const { top, given, thesis } = model;
  const { right, wrong } = countSlips(model);
  const all = given.reduce(lcm);
  const common = lcm(all, thesis);
  const condition = claimText(givenClaim(model), "n");
  const conclusion = claimText(multiple(N, thesis), "n");
  const steps: SolutionStep[] = [
    { text: `**Che cos'è un controesempio.** Un numero che rispetta l'ipotesi («${condition}») e rende falsa la tesi («${conclusion}»). I multipli di $${thesis}$ che non rispettano l'ipotesi non contano: smentirebbero la deduzione inversa.` },
    {
      text: given.length === 1
        ? `**Quanti rispettano l'ipotesi.** I multipli di $${all}$ da $1$ a $${top}$ sono $${upTo(top, all)}$, perché $${top} = ${upTo(top, all)} \\cdot ${all}${top % all === 0 ? "" : ` + ${top % all}`}$.`
        : `**Quanti rispettano l'ipotesi.** Essere multiplo di $${given.join("$ e di $")}$ vuol dire essere multiplo del loro mcm, $${all}$ (non del prodotto, $${given.reduce((p, d) => p * d, 1)}$: i due numeri hanno un fattore in comune). I multipli di $${all}$ da $1$ a $${top}$ sono $${upTo(top, all)}$.`,
    },
    { text: `**Quanti rispettano anche la tesi.** Sono i multipli di $${all}$ e di $${thesis}$, cioè del loro mcm, $${common}$: da $1$ a $${top}$ sono $${upTo(top, common)}$. Per questi la deduzione funziona.` },
    { text: `**I controesempi.** Rispettano l'ipotesi ma non la tesi: $${upTo(top, all)} - ${upTo(top, common)} = ${right}$.` },
  ];
  return {
    prompt: `Quanti numeri naturali da $1$ a $${top}$ sono controesempi della deduzione «se ${condition}, allora ${conclusion}»? Scrivi solo il numero.`,
    answer: { kind: "number", mode: exact, correct: num(right), wrong: distinctWrongExpressions(num(right), wrong.map((w) => ({ ...w, value: num(w.value) }))) },
    steps,
    hints: ["Un controesempio rispetta l'ipotesi o la tesi? Trova il primo.", "Conta i numeri che rispettano l'ipotesi, poi togli quelli per cui è vera anche la tesi: sono i multipli di un mcm."],
  };
}

// ───────────────────────────── per quali k ─────────────────────────────

export interface ParameterModel {
  readonly kind: "parameter";
  /** «Vale per ogni x» oppure «ha almeno un controesempio». */
  readonly ask: "always" | "refuted";
  /** L'ipotesi: x tra k + low e k + high, estremi compresi o no. «centered»: scritta |x − k| < high. */
  readonly hypothesis: { readonly low: number; readonly high: number; readonly closed: boolean; readonly centered: boolean };
  /** La tesi: x dentro (o fuori) dall'intervallo di estremi u e v. */
  readonly thesis: { readonly inside: boolean; readonly u: number; readonly v: number; readonly closed: boolean; readonly form: "square" | "abs" | "trinomial" };
}

const [x, k] = [sym("x"), sym("k")];

/** I k per cui l'intervallo dell'ipotesi sta tutto dove la tesi è vera. `flip`: estremi compresi al contrario. */
function alwaysSet({ low, high, closed: closedP }: ParameterModel["hypothesis"], { inside, u, v, closed: closedQ }: Omit<ParameterModel["thesis"], "form">, flip = false): RealSet {
  // Un estremo dell'ipotesi può toccare u o v, tranne quando l'ipotesi lo comprende e la tesi no.
  const included = (closedP && !closedQ) === flip;
  if (inside) return included ? closed(u - low, v - high) : open(u - low, v - high);
  return included ? unite(atMost(u - high), atLeast(v - low)) : unite(lessThan(u - high), greaterThan(v - low));
}

function parameterSlips({ ask, hypothesis, thesis }: ParameterModel): { right: RealSet; wrong: Slip<RealSet>[] } {
  const { low, high, closed: closedP } = hypothesis;
  const { inside, u, v, closed: closedQ } = thesis;
  const right = alwaysSet(hypothesis, thesis);
  // Chi risponde alla domanda «ha un controesempio» fa gli stessi errori, poi prende il complementare.
  const asked = (set: RealSet): RealSet => (ask === "always" ? set : setComplement(set) as RealSet);
  const single: RealSet = inside ? (closedQ ? closed(u, v) : open(u, v)) : closedQ ? unite(atMost(u), atLeast(v)) : unite(lessThan(u), greaterThan(v));
  const touching = closedP && closedQ;
  const some: RealSet = inside
    ? (touching ? closed(u - high, v - low) : open(u - high, v - low))
    : touching ? unite(atMost(u - low), atLeast(v - high)) : unite(lessThan(u - low), greaterThan(v - high));
  const included = !(closedP && !closedQ);
  // Solo il lato di v: da x² < 9 si scrive x < 3, da x² > 9 si scrive x > 3.
  const half: RealSet = inside ? (included ? atMost(v - high) : lessThan(v - high)) : included ? atLeast(v - low) : greaterThan(v - low);
  const swapped: RealSet = alwaysSet(hypothesis, { inside: !inside, u, v, closed: closedQ });
  const moved: RealSet = alwaysSet({ ...hypothesis, low: -low, high: -high }, thesis);
  const isAbs = thesis.form === "abs";
  return {
    right: asked(right),
    wrong: [
      { error: isAbs ? "DISEQ.VALORE_ASSOLUTO" : "DISEQ.SECONDO_GRADO", value: asked(swapped), step: 1 },
      ...(thesis.form === "trinomial" ? [] : [{ error: isAbs ? "ALG.VALORE_ASSOLUTO_CASO" : "ALG.RADICE_DEL_QUADRATO", value: asked(half), step: 1 } as const]),
      // Guarda un solo x (x = k), oppure si accontenta di un x per cui la tesi è vera.
      { error: "LOG.DA_UN_ESEMPIO", value: asked(single), step: 2 },
      ask === "always"
        ? { error: "LOG.DA_UN_ESEMPIO", value: some, step: 2 }
        // Il contrario di «per ogni x la tesi è vera» preso come «per ogni x la tesi è falsa».
        : { error: "LOG.NEGAZIONE_PER_OGNI", value: alwaysSet(hypothesis, { inside: !inside, u, v, closed: !closedQ }), step: 2 },
      { error: "CALC.SEGNO_TRASPORTO", value: asked(moved), step: 3 },
      { error: ask === "always" ? "DISEQ.ESTREMI" : "LOG.NEGAZIONE_DISUGUAGLIANZA", value: asked(alwaysSet(hypothesis, thesis, true)), step: 4 },
    ],
  };
}

function parameterModel(rng: Rng_): ParameterModel {
  const ask = rng.pick(["always", "refuted"] as const);
  const form = rng.pick(["square", "abs", "abs", "trinomial"] as const);
  const centered = rng.int(1, 3) === 1;
  for (;;) {
    const half = rng.int(2, 7);
    const [u, v] = form === "square" ? [-half, half] : form === "abs" ? [rng.pick([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]), 0] : [rng.int(-6, 5), rng.int(-3, 9)];
    const [left, right] = form === "abs" ? [u - half, u + half] : [u, v];
    const width = centered ? rng.int(1, 4) : rng.int(1, 6);
    const hypothesis = { low: centered ? -width : 0, high: width, closed: rng.bool(), centered };
    // L'intervallo dell'ipotesi ci sta dentro con spazio di avanzo; niente radice 0 nel trinomio.
    if (right - left <= hypothesis.high - hypothesis.low || left === 0 || right === 0 || right - left > 14) continue;
    const model: ParameterModel = { kind: "parameter", ask, hypothesis, thesis: { inside: rng.bool(), u: left, v: right, closed: rng.bool(), form } };
    // Con l'intervallo centrato spostare i segni scambia gli estremi: serve spazio anche lì.
    const slips = parameterSlips(model);
    if (distinctWrongSets(slips.right, slips.wrong).length >= ENOUGH) return model;
  }
}

const thesisRelation = ({ inside, closed: c }: ParameterModel["thesis"]): SignRelation => (inside ? (c ? "<=" : "<") : c ? ">=" : ">");

/** La tesi com'è scritta: x² < 9, |x − 2| < 3, x² − 5x + 6 > 0. */
export function thesisSides({ form, u, v }: ParameterModel["thesis"]): { left: Expr; right: Expr } {
  if (form === "square") return { left: pow(x, 2), right: num(v * v) };
  if (form === "abs") return { left: abs(add(x, -(u + v) / 2)), right: num((v - u) / 2) };
  return { left: upolyToExpr([u * v, -(u + v), 1].map((c) => Rational.of(c)), "x"), right: num(0) };
}

const shiftedK = (by: number): Expr => (by === 0 ? k : by > 0 ? add(k, by) : sub(k, -by));

function hypothesisLatex({ low, high, closed: c, centered }: ParameterModel["hypothesis"]): string {
  const sign = REL_LATEX[c ? "<=" : "<"];
  return centered ? `\\left|x - k\\right| ${sign} ${high}` : `${toLatex(shiftedK(low))} ${sign} x ${sign} ${toLatex(shiftedK(high))}`;
}

function parameterDraft(model: ParameterModel): ChallengeDraft {
  const { ask, hypothesis, thesis } = model;
  const { right, wrong } = parameterSlips(model);
  const always = alwaysSet(hypothesis, thesis);
  const { low, high, closed: closedP, centered } = hypothesis;
  const { inside, u, v, closed: closedQ } = thesis;
  const { left, right: bound } = thesisSides(thesis);
  const relation = REL_LATEX[thesisRelation(thesis)];
  const thesisText = `${toLatex(left)} ${relation} ${toLatex(bound)}`;
  const given = hypothesisLatex(hypothesis);
  const solution = inside ? (closedQ ? closed(u, v) : open(u, v)) : closedQ ? unite(atMost(u), atLeast(v)) : unite(lessThan(u), greaterThan(v));
  const [start, end] = [toLatex(shiftedK(low)), toLatex(shiftedK(high))];
  const edges = !(closedP && !closedQ);
  const le = edges ? "\\le" : "<";
  const ge = edges ? "\\ge" : ">";
  const deduction = `«se $${given}$, allora $${thesisText}$»`;
  const ends = closedP ? "compresi" : "esclusi";
  const steps: SolutionStep[] = [
    { text: `**Dove è vera la tesi.** $${thesisText}$ vale per $${setToInequalityLatex(solution)}$.` },
    {
      text: `**Che cosa vuol dire «per ogni».** L'ipotesi ${centered ? `$${given}$ dice che $x$ sta` : "dice che $x$ sta"} tra $${start}$ e $${end}$, estremi ${ends}. La deduzione è corretta solo se **tutto** questo intervallo sta dove la tesi è vera: non basta un $x$ che va bene. ${inside ? `Deve stare tra $${u}$ e $${v}$.` : `Deve stare tutto prima di $${u}$ oppure tutto dopo $${v}$.`}`,
    },
    {
      text: inside
        ? `**Le condizioni su $k$.** L'estremo sinistro non va prima di $${u}$ e il destro non va oltre $${v}$: $${start} ${ge} ${u}$ e $${end} ${le} ${v}$, cioè $k ${ge} ${u - low}$ e $k ${le} ${v - high}$.`
        : `**Le condizioni su $k$.** $${end} ${le} ${u}$ oppure $${start} ${ge} ${v}$, cioè $k ${le} ${u - high}$ oppure $k ${ge} ${v - low}$.`,
    },
    {
      text: `**Gli estremi.** ${edges
        ? closedP
          ? `Quando un estremo dell'intervallo tocca $${u}$ o $${v}$ la deduzione è ancora corretta, perché lì la tesi è vera: i valori limite di $k$ sono compresi.`
          : `Quando un estremo dell'intervallo tocca $${u}$ o $${v}$ la deduzione è ancora corretta, perché quell'estremo non rispetta l'ipotesi: i valori limite di $k$ sono compresi.`
        : `Se un estremo dell'intervallo tocca $${u}$ o $${v}$, quell'$x$ rispetta l'ipotesi ma rende falsa la tesi: i valori limite di $k$ sono esclusi.`}${ask === "always" ? "" : ` La deduzione è corretta per $${setToInequalityLatex(always, { variable: "k" })}$; ha almeno un controesempio per tutti gli altri $k$.`}`,
    },
    { text: `Quindi $${setToInequalityLatex(right, { variable: "k" })}$, cioè $S = ${setToLatex(right)}$.` },
  ];
  // La domanda opposta: fuori da parameterSlips, che decide quali numeri vanno bene (docs/controllo, D04-04).
  const opposite: Slip<RealSet> = {
    error: "LOG.ALTRA_DOMANDA",
    value: setComplement(right) as RealSet,
    step: steps.length,
    note: ask === "always"
      ? "Questi sono i $k$ per cui la deduzione ha almeno un controesempio. La domanda chiede gli altri: quelli per cui è corretta per ogni $x$."
      : "Questi sono i $k$ per cui la deduzione è corretta per ogni $x$. La domanda chiede gli altri: quelli per cui c'è almeno un controesempio.",
  };
  return {
    prompt: ask === "always"
      ? `Per quali valori reali di $k$ la deduzione ${deduction} è corretta per ogni $x$ reale?`
      : `Per quali valori reali di $k$ esiste almeno un controesempio reale $x$ alla deduzione ${deduction}?`,
    answer: { kind: "set", variable: "k", correct: right, wrong: distinctWrongSets(right, [opposite, ...wrong].filter((w) => w.value.pieces.length > 0)) as Slip<RealSet>[] },
    steps,
    hints: [
      `Risolvi prima la tesi: per quali $x$ è vera $${thesisText}$? Poi disegna sulla stessa retta l'intervallo dell'ipotesi, che si sposta con $k$.`,
      ask === "always" ? "La deduzione vale per ogni $x$ se l'intervallo dell'ipotesi sta tutto dentro le soluzioni della tesi." : "Trova prima i $k$ per cui la deduzione è corretta per ogni $x$: i controesempi ci sono per tutti gli altri.",
    ],
  };
}

export type ChallengeModel = CountModel | ParameterModel;
export const challengeModel = (rng: Rng_): ChallengeModel => (rng.int(1, 3) === 1 ? countModel(rng) : parameterModel(rng));
export const challengeDraft = (model: ChallengeModel): ChallengeDraft => (model.kind === "count" ? countDraft(model) : parameterDraft(model));
