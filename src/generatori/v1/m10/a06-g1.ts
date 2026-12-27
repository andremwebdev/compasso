// V1.M10.A06.g1 — Archi associati: ricondurre al primo quadrante (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie prima l'angolo α del primo quadrante (π/6, π/4, π/3), poi il
// quadrante e i giri dell'angolo del testo, θ = π − α, π + α, 2π − α più un numero intero di giri; il
// valore è quello della stessa funzione in α, con il segno del quadrante di θ (lezione V1.M10.L06).
//
// Livello 1: un angolo tra −2π e 4π fuori dal primo quadrante (cos 150°, sin(−π/6), tan 5π/3, cos 13π/4).
// Livello 2: un coseno con più giri, positivo o negativo (cos(−11π/4), cos 600°), oppure due valori con
//            più giri sommati o sottratti (sin 17π/6 − tan(−5π/4)).
// Livello 3: un'espressione con due valori (coefficienti piccoli) o tre (coefficienti ±1) di archi
//            associati (2 sin 5π/6 − cos 4π/3, sin(−7π/6) − sin 5π/6 + tan 7π/4).
// Livello 4 «TOL», con le lettere al posto dei numeri:
//   «quale è vera»  α acuto e β = π − α (o π + α, 2π − α, π/2 ± α): cinque uguaglianze tra le funzioni di β e di
//                   α, una sola vera per ogni α (risposta `choice`);
//   «espressione»   cos(π + x) − sin(π/2 − x) + sin(π − x) semplificata (risposta: un'espressione).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SEGNO_QUADRANTE  il valore di α con il segno sbagliato (cos 120° = cos 60°);
//   TRIG.SENO_COSENO      il valore dell'altra funzione in α, con il segno giusto (cos 2π/3 = −√3/2), per la
//                         tangente il reciproco;
//   TRIG.SOMMA_ARGOMENTI  la funzione distribuita sulla somma: cos(π − α) = cos π − cos α.
//
// Verifica: l'espressione del testo è del motore e si calcola in virgola mobile; al livello 4 in molti angoli, e
// per «quale è vera» si ricalcola la verità di tutte e cinque le uguaglianze.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { add, cos, div, evaluate, mul, neg, pi, sin, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { both } from "../../comuni/tol";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, quadrant, reduceTurn, surdExpr, surdLatex, trigOf, type Angle, type TrigFunction } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A06.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** c · f(θ), con θ = shape(α) + 2kπ. */
interface Term {
  readonly c: number;
  readonly f: TrigFunction;
  readonly alpha: Angle;
  /** Come si scrive θ tra 0 e 2π: π − α, π + α, 2π − α. */
  readonly shape: "pi-minus" | "pi-plus" | "two-pi-minus";
  readonly turns: number;
}

interface Model {
  readonly terms: readonly Term[];
  readonly inDegrees: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const ALPHAS: readonly Angle[] = [R(1, 6), R(1, 4), R(1, 3)];
const SHAPES = ["pi-minus", "pi-plus", "two-pi-minus"] as const;
const FUNCTIONS = ["sin", "cos", "tan"] as const;

/** θ tra 0 e 2π, prima dei giri. */
function baseAngle(term: Pick<Term, "alpha" | "shape">): Angle {
  switch (term.shape) {
    case "pi-minus":
      return R(1).sub(term.alpha);
    case "pi-plus":
      return R(1).add(term.alpha);
    case "two-pi-minus":
      return R(2).sub(term.alpha);
  }
}

const thetaOf = (term: Term): Angle => baseAngle(term).add(2 * term.turns);

function pickTerm(rng: Rng_, turns: readonly number[], c = 1, f: TrigFunction = rng.pick(FUNCTIONS)): Term {
  // Con π/4 seno e coseno coincidono: per il seno e la tangente l'errore «funzione scambiata» non si vede.
  const alpha = f === "cos" ? rng.pick(ALPHAS) : rng.pick([R(1, 6), R(1, 3)]);
  return { c, f, alpha, shape: rng.pick(SHAPES), turns: rng.pick(turns) };
}

function buildLevel1(rng: Rng_): Model {
  // Senza giri (II-IV quadrante), oppure un giro in meno (angolo negativo) o in più.
  return { terms: [pickTerm(rng, [0, 0, -1, 1])], inDegrees: rng.bool() };
}

function buildLevel2(rng: Rng_): Model {
  // Un coseno con più giri (ha tre errori diversi), oppure due valori con più giri, sommati o sottratti.
  if (rng.bool(0.4)) return { terms: [pickTerm(rng, [-3, -2, -1, 1, 2, 3], 1, "cos")], inDegrees: rng.bool(0.3) };
  return { terms: [pickTerm(rng, [-2, -1, 0, 1, 2]), pickTerm(rng, [-2, -1, 0, 1, 2], rng.pick([1, -1]))], inDegrees: false };
}

function buildLevel3(rng: Rng_): Model {
  // Due termini con coefficienti piccoli, oppure tre con coefficiente ±1: numeri ancora leggibili.
  const count = rng.pick([2, 2, 3]);
  const coefficient = (index: number): number => (count === 3 ? (index === 0 ? 1 : rng.pick([1, -1])) : index === 0 ? rng.pick([1, 1, 2]) : rng.pick([1, -1, 2, -2]));
  const terms = Array.from({ length: count }, (_, index) => pickTerm(rng, [-2, -1, 0, 0, 1, 2], coefficient(index)));
  return { terms, inDegrees: false };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    // La tangente deve esistere; i termini dell'espressione sono tutti diversi.
    if (model.terms.some((term) => exactTrig(term.f, thetaOf(term)) === null)) continue;
    const keys = model.terms.map((term) => `${term.f}${thetaOf(term).toString()}`);
    if (new Set(keys).size < keys.length) continue;
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

const valueOf = (term: Term): Surd => exactTrig(term.f, thetaOf(term)) as Surd;
const total = (model: Model, values: readonly Surd[]): Surd => values.reduce((sum, value, index) => sum.add(value.mul((model.terms[index] as Term).c)), Surd.ZERO);

/** I valori sbagliati di un termine, con l'errore che li produce. */
function termMistakes(term: Term): { readonly error: ErrorCode; readonly value: Surd }[] {
  const value = valueOf(term);
  const out: { error: ErrorCode; value: Surd }[] = [{ error: "TRIG.SEGNO_QUADRANTE", value: value.neg() }];
  // L'altra funzione in α, con il segno giusto (per la tangente, il reciproco).
  const sign = value.sign();
  const swapped = term.f === "tan" ? (exactTrig("tan", term.alpha) as Surd).inv() : (exactTrig(term.f === "sin" ? "cos" : "sin", term.alpha) as Surd);
  out.push({ error: "TRIG.SENO_COSENO", value: swapped.mul(sign) });
  // f(π ± α) = f(π) ± f(α), oppure f(2π − α) = f(2π) − f(α).
  if (term.f !== "tan") {
    const base = term.shape === "two-pi-minus" ? R(2) : R(1);
    const sum = term.shape === "pi-plus" ? 1 : -1;
    out.push({ error: "TRIG.SOMMA_ARGOMENTI", value: (exactTrig(term.f, base) as Surd).add((exactTrig(term.f, term.alpha) as Surd).mul(sum)) });
  }
  return out;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const values = model.terms.map(valueOf);
  const correct = total(model, values);
  const candidates: ExpectedWrong<Expr>[] = [];
  model.terms.forEach((term, index) => {
    for (const mistake of termMistakes(term)) {
      const changed = values.map((value, j) => (j === index ? mistake.value : value));
      candidates.push({ error: mistake.error, value: surdExpr(total(model, changed)) });
    }
  });
  // Nelle espressioni prima un errore per tipo, poi gli altri.
  const ordered = [...candidates.filter((_, i) => i % 3 === 0), ...candidates.filter((_, i) => i % 3 !== 0)];
  return distinctWrongExpressions(surdExpr(correct), model.terms.length > 1 ? ordered : candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const termExpr = (term: Term, inDegrees: boolean): Expr => trigOf(term.f, angleExpr(thetaOf(term), inDegrees));

function promptExpr(model: Model): Expr {
  const parts = model.terms.map((term) => {
    const base = termExpr(term, model.inDegrees);
    const magnitude = Math.abs(term.c) === 1 ? base : mul(Math.abs(term.c), base);
    return term.c < 0 ? neg(magnitude) : magnitude;
  });
  return parts.length === 1 ? (parts[0] as Expr) : add(...parts);
}

const ROMAN = ["", "I", "II", "III", "IV"] as const;
const SHAPE_LATEX = (term: Term, inDegrees: boolean): string => {
  const a = toLatex(angleExpr(term.alpha, inDegrees));
  const pi = inDegrees ? "180^{\\circ}" : "\\pi";
  const twoPi = inDegrees ? "360^{\\circ}" : "2\\pi";
  return term.shape === "pi-minus" ? `${pi} - ${a}` : term.shape === "pi-plus" ? `${pi} + ${a}` : `${twoPi} - ${a}`;
};

/** I quattro passi della lezione per un termine. */
function termSteps(term: Term, inDegrees: boolean, label: string): SolutionStep[] {
  const theta = thetaOf(term);
  const base = baseAngle(term);
  const q = quadrant(reduceTurn(theta));
  const value = valueOf(term);
  const name = term.f === "sin" ? "il seno" : term.f === "cos" ? "il coseno" : "la tangente";
  const positive = term.f === "tan" ? "positiva" : "positivo";
  const negative = term.f === "tan" ? "negativa" : "negativo";
  const thetaL = toLatex(angleExpr(theta, inDegrees));
  const baseL = toLatex(angleExpr(base, inDegrees));
  const k = Math.abs(term.turns);
  const unit = inDegrees ? "360^{\\circ}" : "2\\pi";
  const turnsText = term.turns === 0 ? `$${thetaL}$ è già tra $0$ e un giro.` : `$${thetaL} ${term.turns > 0 ? "-" : "+"} ${k === 1 ? unit : `${k} \\cdot ${unit}`} = ${baseL}$.`;
  return [
    step(`**${label}Passo 1.** ${turnsText}`),
    step(`**Passo 2.** $${baseL}$ è nel ${ROMAN[q]} quadrante, dove ${name} è ${value.sign() > 0 ? positive : negative}.`),
    step(`**Passo 3.** $${baseL} = ${SHAPE_LATEX(term, inDegrees)}$.`),
    step(`**Passo 4.** $${toLatex(termExpr(term, inDegrees))} = ${value.sign() > 0 ? "" : "-"}${toLatex(trigOf(term.f, angleExpr(term.alpha, inDegrees)))} = ${surdLatex(value)}$.`),
  ];
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.terms.length === 1) return termSteps(model.terms[0] as Term, model.inDegrees, "");
  const steps = model.terms.flatMap((term, index) => termSteps(term, model.inDegrees, `Termine ${index + 1}. `));
  const values = model.terms.map(valueOf);
  // Il passaggio con i valori al loro posto: 2 · 1/2 − 2 · 1/2 (docs/controllo, D03-24).
  const replaced = model.terms.map(({ c }, i) => {
    const value = values[i] as Surd;
    const times = Math.abs(c) === 1 ? "" : `${Math.abs(c)} \\cdot `;
    const shown = value.sign() < 0 && (i > 0 || c !== 1) ? `\\left(${surdLatex(value)}\\right)` : surdLatex(value);
    return `${c < 0 ? (i === 0 ? "-" : "- ") : i === 0 ? "" : "+ "}${times}${shown}`;
  });
  steps.push(step(`**Il conto.** Sostituisci i valori.`, `${toLatex(promptExpr(model))} = ${replaced.join(" ")} = ${surdLatex(total(model, values))}`));
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const values = model.terms.map(valueOf);
  return {
    prompt: `Calcola $${toLatex(promptExpr(model))}$ riconducendoti al primo quadrante. Scrivi il valore esatto.`,
    answer: { kind: "number", correct: surdExpr(total(model, values)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: [
      "In quale quadrante cade l'angolo, dopo aver tolto i giri? Quale segno ha lì la funzione?",
      "Scrivi l'angolo come $\\pi - \\alpha$, $\\pi + \\alpha$ o $2\\pi - \\alpha$ con $\\alpha$ nel primo quadrante: la funzione resta la stessa, il segno lo dà il quadrante.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Gli archi associati: a·(π/2) ± α. */
type Relation = "pi-minus" | "pi-plus" | "two-pi-minus" | "half-minus" | "half-plus";
const RELATIONS: readonly Relation[] = ["pi-minus", "pi-plus", "two-pi-minus", "half-minus", "half-plus"];

/** Il numero di quarti di giro e il segno di α: π − α sono due quarti, meno α. */
const PARTS: Readonly<Record<Relation, { readonly quarters: number; readonly sign: 1 | -1 }>> = {
  "pi-minus": { quarters: 2, sign: -1 },
  "pi-plus": { quarters: 2, sign: 1 },
  "two-pi-minus": { quarters: 4, sign: -1 },
  "half-minus": { quarters: 1, sign: -1 },
  "half-plus": { quarters: 1, sign: 1 },
};
/** Con π/2 le funzioni si scambiano; con π e 2π restano le stesse. */
const swaps = (relation: Relation): boolean => PARTS[relation].quarters === 1;
const betaOf = (relation: Relation, alpha: number): number => (PARTS[relation].quarters * Math.PI) / 2 + PARTS[relation].sign * alpha;

/** Il secondo membro di «f(β) = …»: ± una funzione di α (cot è 1/tan α), oppure un numero ± f(α). */
type Side = { readonly kind: "function"; readonly sign: 1 | -1; readonly f: TrigFunction | "cot" } | { readonly kind: "split"; readonly constant: number; readonly sign: 1 | -1; readonly f: "sin" | "cos" };

interface Claim {
  readonly f: TrigFunction;
  readonly side: Side;
  /** «cos α + cos β = 0» invece di «cos β = −cos α». */
  readonly asSum: boolean;
}

type TolModel =
  | { readonly kind: "which"; readonly relation: Relation; readonly wording: number; readonly right: Claim; readonly wrong: readonly { readonly claim: Claim; readonly error: ErrorCode }[] }
  | { readonly kind: "expression"; readonly terms: readonly SymbolicTerm[] };

/** ± f(relazione con x). */
interface SymbolicTerm {
  readonly sign: 1 | -1;
  readonly f: "sin" | "cos";
  readonly relation: Relation | "minus";
}

const numeric = (f: TrigFunction | "cot", x: number): number => (f === "sin" ? Math.sin(x) : f === "cos" ? Math.cos(x) : f === "tan" ? Math.tan(x) : 1 / Math.tan(x));
const sideValue = (side: Side, alpha: number): number => (side.kind === "function" ? 0 : side.constant) + side.sign * numeric(side.f, alpha);

/** Angoli acuti di prova: nessuno è notevole, e 45° non c'è (lì seno e coseno coincidono). */
const TEST_ANGLES: readonly number[] = [0.13, 0.37, 0.61, 0.98, 1.21, 1.49];
const claimHolds = (relation: Relation, claim: Claim): boolean => TEST_ANGLES.every((alpha) => Math.abs(numeric(claim.f, betaOf(relation, alpha)) - sideValue(claim.side, alpha)) < 1e-9);

/** L'uguaglianza giusta per f(β): la funzione (scambiata con π/2) e il segno del quadrante di β, con α acuto. */
function trueSide(relation: Relation, f: TrigFunction): Extract<Side, { kind: "function" }> {
  const changed: Record<TrigFunction, TrigFunction | "cot"> = { sin: "cos", cos: "sin", tan: "cot" };
  return { kind: "function", f: swaps(relation) ? changed[f] : f, sign: numeric(f, betaOf(relation, 0.5)) > 0 ? 1 : -1 };
}

const OTHER: Readonly<Record<TrigFunction | "cot", TrigFunction | "cot">> = { sin: "cos", cos: "sin", tan: "cot", cot: "tan" };

/** Le uguaglianze false su f(β), una per errore. */
function falseClaims(relation: Relation, f: TrigFunction): { claim: Claim; error: ErrorCode }[] {
  const right = trueSide(relation, f);
  const plain = (side: Side): Claim => ({ f, side, asSum: false });
  const out: { claim: Claim; error: ErrorCode }[] = [
    { error: "TRIG.SEGNO_QUADRANTE", claim: plain({ ...right, sign: right.sign === 1 ? -1 : 1 }) },
    { error: "TRIG.SENO_COSENO", claim: plain({ ...right, f: OTHER[right.f] }) },
  ];
  if (f !== "tan") {
    const { quarters, sign } = PARTS[relation];
    const constant = Math.round(numeric(f, (quarters * Math.PI) / 2));
    // sin(π − α) = sin π − sin α = 0 − sin α è già l'errore di segno: con la costante zero non si vede la somma.
    if (constant !== 0) out.push({ error: "TRIG.SOMMA_ARGOMENTI", claim: plain({ kind: "split", constant, sign, f }) });
  }
  return out;
}

function whichForm(rng: Rng_): TolModel {
  const relation = rng.pick(RELATIONS);
  const written = (claim: Claim): Claim => ({ ...claim, asSum: claim.side.kind === "function" && claim.side.f === claim.f && rng.bool(0.35) });
  const f = rng.pick(["sin", "cos", "cos", "sin", "tan"] as const);
  const right = written({ f, side: trueSide(relation, f), asSum: false });
  const pool = FUNCTIONS.flatMap((g) => falseClaims(relation, g));
  // Sempre l'errore sulla stessa uguaglianza della giusta, e almeno due codici diversi.
  const own = rng.pick(pool.filter((item) => item.claim.f === f));
  for (;;) {
    const wrong = [own, ...rng.sample(pool.filter((item) => item !== own), TOL_WRONG - 1)];
    if (new Set(wrong.map((item) => item.error)).size < 2) continue;
    const chosen = { kind: "which", relation, wording: rng.int(0, 2), right, wrong: wrong.map(({ claim, error }) => ({ claim: written(claim), error })) } as const;
    // Altre uguaglianze false, anche con la funzione e il segno sbagliati insieme: tra tutte, tol-options.ts sceglie le quattro da mostrare.
    const twice = FUNCTIONS.map((g) => {
      const true_ = trueSide(relation, g);
      return { ...both("TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE"), claim: { f: g, side: { ...true_, f: OTHER[true_.f], sign: true_.sign === 1 ? -1 : 1 }, asSum: false } as const };
    });
    return { ...chosen, wrong: [...chosen.wrong, ...twice, ...pool.filter((item) => !wrong.includes(item))] };
  }
}

const EXPRESSION_RELATIONS = [...RELATIONS, "minus"] as const;

function expressionForm(rng: Rng_): TolModel {
  for (;;) {
    const terms = Array.from({ length: rng.pick([3, 3, 4]) }, (_, index): SymbolicTerm => ({
      sign: index === 0 ? 1 : rng.pick([1, -1]),
      f: rng.pick(["sin", "cos"] as const),
      relation: rng.pick(EXPRESSION_RELATIONS),
    }));
    // Termini tutti diversi, almeno uno con π/2 (dove le funzioni si scambiano) e uno senza.
    if (new Set(terms.map((term) => `${term.f}${term.relation}`)).size < terms.length) continue;
    const half = terms.filter((term) => term.relation !== "minus" && swaps(term.relation)).length;
    if (half === 0 || half === terms.length) continue;
    const model = { kind: "expression", terms } as const;
    if (expressionWrongs(terms).length >= TOL_WRONG) return model;
  }
}

const buildLevel4 = (rng: Rng_): TolModel => (rng.bool(0.55) ? whichForm(rng) : expressionForm(rng));

// Espressioni: ogni termine diventa ± sin x o ± cos x.

const x = sym("x");

function termResult(term: SymbolicTerm): { readonly f: "sin" | "cos"; readonly sign: 1 | -1 } {
  if (term.relation === "minus") return { f: term.f, sign: term.f === "cos" ? 1 : -1 };
  const { f, sign } = trueSide(term.relation, term.f);
  return { f: f === "sin" ? "sin" : "cos", sign };
}

/** a·sin x + b·cos x, scritto a mano: −2cos x, sin x − cos x, 0. */
function linear(a: number, b: number): Expr {
  const one = (k: number, value: Expr): Expr => (Math.abs(k) === 1 ? value : mul(Math.abs(k), value));
  const signed = (k: number, value: Expr): Expr => (k < 0 ? neg(one(k, value)) : one(k, value));
  if (a === 0 && b === 0) return surdExpr(Surd.ZERO);
  if (b === 0) return signed(a, sin(x));
  if (a === 0) return signed(b, cos(x));
  return b < 0 ? sub(signed(a, sin(x)), one(b, cos(x))) : add(signed(a, sin(x)), one(b, cos(x)));
}

/** La somma dei termini; `change` dice come un errore cambia il risultato di un termine. */
function totalOf(terms: readonly SymbolicTerm[], change: (term: SymbolicTerm, index: number) => { readonly f: "sin" | "cos"; readonly sign: 1 | -1 }): [number, number] {
  let [a, b] = [0, 0];
  terms.forEach((term, index) => {
    const { f, sign } = change(term, index);
    if (f === "sin") a += term.sign * sign;
    else b += term.sign * sign;
  });
  return [a, b];
}

function expressionWrongs(terms: readonly SymbolicTerm[]): ExpectedWrong<Expr>[] {
  const flipped = (sign: 1 | -1): 1 | -1 => (sign === 1 ? -1 : 1);
  const isHalf = (term: SymbolicTerm): boolean => term.relation !== "minus" && swaps(term.relation);
  const candidates: { error: ErrorCode; value: [number, number] }[] = [
    // Con π/2 la funzione lasciata com'è, in tutti i termini.
    { error: "TRIG.SENO_COSENO", value: totalOf(terms, (term) => (isHalf(term) ? { ...termResult(term), f: term.f } : termResult(term))) },
  ];
  terms.forEach((_, wrongIndex) => {
    // Il segno sbagliato in un termine: prima quelli che un segno meno ce l'hanno (si perde).
    candidates.push({ error: "TRIG.SEGNO_QUADRANTE", value: totalOf(terms, (term, index) => (index === wrongIndex ? { ...termResult(term), sign: flipped(termResult(term).sign) } : termResult(term))) });
  });
  terms.forEach((wrongTerm, wrongIndex) => {
    if (isHalf(wrongTerm)) candidates.push({ error: "TRIG.SENO_COSENO", value: totalOf(terms, (term, index) => (index === wrongIndex ? { ...termResult(term), f: term.f } : termResult(term))) });
  });
  // Due segni sbagliati insieme.
  terms.forEach((_, first) =>
    terms.forEach((__, second) => {
      if (first < second) candidates.push({ error: "TRIG.SEGNO_QUADRANTE", value: totalOf(terms, (term, index) => (index === first || index === second ? { ...termResult(term), sign: flipped(termResult(term).sign) } : termResult(term))) });
    }),
  );
  const seen = new Set([totalOf(terms, termResult).join()]);
  const out: ExpectedWrong<Expr>[] = [];
  for (const { error, value } of candidates) {
    if (seen.has(value.join())) continue;
    seen.add(value.join());
    out.push({ error, value: linear(...value) });
  }
  return out;
}

function associatedExpr(relation: Relation | "minus", angle: Expr): Expr {
  switch (relation) {
    case "minus":
      return neg(angle);
    case "pi-minus":
      return sub(pi, angle);
    case "pi-plus":
      return add(pi, angle);
    case "two-pi-minus":
      return sub(mul(2, pi), angle);
    case "half-minus":
      return sub(div(pi, 2), angle);
    case "half-plus":
      return add(div(pi, 2), angle);
  }
}

const symbolicExpr = (term: SymbolicTerm): Expr => (term.f === "sin" ? sin : cos)(associatedExpr(term.relation, x));
const expressionOf = (terms: readonly SymbolicTerm[]): Expr => add(...terms.map((term) => (term.sign === 1 ? symbolicExpr(term) : neg(symbolicExpr(term)))));

// Testo e passaggi.

const associatedLatex = (relation: Relation): string => toLatex(associatedExpr(relation, sym("alpha")));

function sideLatex(side: Side): string {
  if (side.kind === "split") return `${side.constant} ${side.sign > 0 ? "+" : "-"} \\${side.f} \\alpha`;
  const body = side.f === "cot" ? "\\frac{1}{\\tan \\alpha}" : `\\${side.f} \\alpha`;
  return `${side.sign < 0 ? "-" : ""}${body}`;
}

function claimLatex({ f, side, asSum }: Claim): RichText {
  if (asSum && side.kind === "function") return `$\\${f} \\alpha ${side.sign < 0 ? "+" : "-"} \\${f} \\beta = 0$`;
  return `$\\${f} \\beta = ${sideLatex(side)}$`;
}

/** Il legame tra i due angoli, detto in tre modi. */
function relationText(relation: Relation, wording: number): string {
  const total = relation === "two-pi-minus" ? "2\\pi" : swaps(relation) ? "\\frac{\\pi}{2}" : "\\pi";
  const linked = PARTS[relation].sign === -1 ? `\\alpha + \\beta = ${total}` : `\\beta - \\alpha = ${total}`;
  switch (wording) {
    case 0:
      return `Sia $\\alpha$ un angolo acuto e sia $\\beta = ${associatedLatex(relation)}$.`;
    case 1:
      return `Gli angoli $\\alpha$ e $\\beta$, con $\\alpha$ acuto, sono tali che $${linked}$.`;
    default:
      return `Siano $\\alpha$ un angolo acuto e $\\beta$ un angolo con $${linked}$.`;
  }
}

const SYMMETRY: Readonly<Record<Relation, string>> = {
  "pi-minus": "I punti di $\\alpha$ e di $\\beta$ sono simmetrici rispetto all'asse $y$: stessa ordinata, ascissa opposta.",
  "pi-plus": "I punti di $\\alpha$ e di $\\beta$ sono simmetrici rispetto all'origine: tutte e due le coordinate cambiano segno.",
  "two-pi-minus": "I punti di $\\alpha$ e di $\\beta$ sono simmetrici rispetto all'asse $x$: stessa ascissa, ordinata opposta.",
  "half-minus": "I punti di $\\alpha$ e di $\\beta$ sono simmetrici rispetto alla retta $y = x$: ascissa e ordinata si scambiano.",
  "half-plus": "Il punto di $\\beta$ è quello di $\\alpha$ girato di un quarto di giro: ascissa e ordinata si scambiano, e l'ascissa diventa negativa (II quadrante).",
};

function tolDraft(model: TolModel): ExerciseDraft {
  if (model.kind === "which") {
    const { relation, wording, right, wrong } = model;
    const facts = FUNCTIONS.map((f) => `\\${f} \\beta = ${sideLatex(trueSide(relation, f))}`);
    const split = wrong.find((item) => item.claim.side.kind === "split");
    return {
      prompt: `${relationText(relation, wording)} Quale delle seguenti uguaglianze è **vera** per ogni valore di $\\alpha$?`,
      answer: { kind: "choice", correct: claimLatex(right), wrong: wrong.map(({ claim, error }) => ({ error, value: claimLatex(claim) })) },
      steps: [
        step(`**Il legame.** $\\beta = ${associatedLatex(relation)}$. ${SYMMETRY[relation]}`),
        step("**Seno e coseno.**", `${facts[0]} \\qquad ${facts[1]}`),
        step("**La tangente**, dividendo il seno per il coseno:", facts[2]),
        step(`**Conclusione.** L'uguaglianza vera è ${claimLatex(right)}. Le altre hanno il segno o la funzione sbagliati${split ? `; ${claimLatex(split.claim)} nasce dal distribuire $\\${split.claim.f}$ sulla ${PARTS[relation].sign === 1 ? "somma" : "differenza"}, che non si può fare` : ""}.`),
      ],
      hints: [
        "Disegna $\\alpha$ e $\\beta$ sulla circonferenza goniometrica: con quale simmetria si passa da un punto all'altro?",
        "Leggi dalla simmetria che cosa succede all'ascissa (il coseno) e all'ordinata (il seno). Per scartare un'opzione basta provare con $\\alpha = \\frac{\\pi}{6}$.",
      ],
    };
  }
  const { terms } = model;
  const total = linear(...totalOf(terms, termResult));
  return {
    prompt: `L'espressione $${toLatex(expressionOf(terms))}$ è uguale, per ogni $x$ reale, a:`,
    answer: { kind: "expression", correct: total, wrong: expressionWrongs(terms) },
    steps: [
      ...terms.map((term) => {
        const { f, sign } = termResult(term);
        const half = term.relation !== "minus" && swaps(term.relation);
        const why = term.relation === "minus" ? (term.f === "cos" ? "il coseno è pari" : "il seno è dispari") : half ? "con $\\frac{\\pi}{2}$ seno e coseno si scambiano" : "la funzione resta la stessa, il segno è quello del quadrante";
        return step(`$${toLatex(symbolicExpr(term))} = ${sign < 0 ? "-" : ""}\\${f} x$: ${why}.`);
      }),
      step("**Sostituisci**, attento ai segni meno davanti ai termini.", substituted(terms)),
      step("**Somma** i termini simili.", toLatex(total)),
      step(`**Controllo** con $x = 0$: l'espressione vale $${Math.round(evaluate(expressionOf(terms), { x: 0 }))}$, come $${toLatex(total)}$.`),
    ],
    hints: [
      "Ogni termine è un arco associato a $x$: in quali la funzione resta la stessa, e in quali seno e coseno si scambiano?",
      "Per il segno immagina $x$ nel primo quadrante e guarda in quale quadrante cade l'angolo. Le formule valgono poi per ogni $x$.",
    ],
  };
}

/** I termini già trasformati, in fila: −cos x − cos x + sin x. */
function substituted(terms: readonly SymbolicTerm[]): string {
  return terms
    .map((term, index) => {
      const { f, sign } = termResult(term);
      const negative = term.sign * sign < 0;
      return index === 0 ? `${negative ? "-" : ""}\\${f} x` : `${negative ? "-" : "+"} \\${f} x`;
    })
    .join(" ");
}

function tolVerify(model: TolModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (model.kind === "which") {
    return answer.kind === "choice" && claimHolds(model.relation, model.right) && model.wrong.every(({ claim }) => !claimHolds(model.relation, claim));
  }
  if (answer.kind !== "expression") return false;
  const shown = expressionOf(model.terms);
  return Array.from({ length: 40 }, (_, k) => -6 + 0.317 * k).every((at) => Math.abs(evaluate(shown, { x: at }) - evaluate(answer.correct, { x: at })) < 1e-9);
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A06",
  lesson: "V1.M10.L06",
  title: "Archi associati",
  levels: [1, 2, 3, 4],
  errors: ["TRIG.SEGNO_QUADRANTE", "TRIG.SENO_COSENO", "TRIG.SOMMA_ARGOMENTI"],
  limits: { maxInteger: 20, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise: Exercise) => {
    if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return Math.abs(evaluate(promptExpr(model)) - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

