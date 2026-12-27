// V1.M15.A03.g1 — Disequazioni composte con esponenziali e logaritmi (risposta: insieme).
//
// Composto costruito come V1.M15.A02.g1 (REGOLE.md, «Come scrivere un composto»): si scelgono gli zeri (interi,
// potenze della base, e, ln 2), poi la disequazione. Ogni forma è una catena di pezzi, ognuno di una sola abilità
// di base; ogni risposta sbagliata è una svista in un pezzo, portata fino in fondo da `compose`.
//
// Livello 2: (2ˣ − 8)(x − 1) ⋛ 0, un fattore esponenziale per uno di primo grado; tabella dei segni.
// Livello 3: |log_a x − c| ⋛ k, anche come k − |log_a x − c| ⋛ 0; fratta con un logaritmo e un termine di primo
//            grado, tabella dei segni sul dominio x > 0.
// Livello 4: la forma del TOL, fratta in t = log_a x: (t − p)/(t − q) ⋛ 0, anche con i segni cambiati, oppure
//            k/(t − q) ⋛ m, dove viene voglia di togliere il denominatore; tabella dei segni in t, poi si torna alla x.
// Livello 5: (b − aˣ)/(log_c(x − h) − n) ⋛ 0: dominio, zero del denominatore, due segni da studiare; tabella dei
//            segni sul dominio x > h.
//
// Errori tipici, con il pezzo in cui nascono:
//   COND.LOGARITMO (M09.A05)              il dominio dimenticato, oppure argomento ≥ 0;
//   ALG.INCOGNITA_AUSILIARIA (M09.A07)    gli estremi di t (di 2ˣ, di ln x) presi per estremi di x;
//   DISEQ.BASE_MINORE_DI_UNO (M09.A07)    verso non invertito con la base tra 0 e 1;
//   DISEQ.VERSO_NON_INVERTITO             8 − 2ˣ > 0 letto 2ˣ > 8; 3 − x > 0 letto x > 3;
//   DISEQ.SEGNO_DENOMINATORE (M06.A04)    moltiplicato per il denominatore: resta il numeratore;
//   COND.DENOMINATORE (M06.A04)           lo zero del denominatore incluso;
//   CALC.MENO_PARENTESI (M06.A04)         k − m(t − q) scritto k − mt − mq;
//   DISEQ.UNIONE_INTERSEZIONE (M06.A03/4) i fattori messi a sistema invece della tabella;
//   CALC.REGOLA_SEGNI (M06.A03/4)         i «−» contati al contrario nell'ultima riga;
//   ALG.VALORE_ASSOLUTO_CASO (M06.A07)    le barre tolte e basta: t < k al posto di −k < t < k;
//   DISEQ.VALORE_ASSOLUTO (M06.A07)       valori interni ed esterni scambiati;
//   CALC.SEGNO_TRASPORTO (M06.A07)        −k < t − c < k risolta sottraendo c;
//   DISEQ.ESTREMI                         gli zeri del numeratore inclusi o esclusi al contrario.
//
// Verifica: in una griglia di punti e attorno a ogni estremo, la disequazione del testo (falsa dove un
// logaritmo non esiste o un denominatore si annulla) vale se e solo se il punto sta nella risposta.

import type { SkillCode } from "../../../codici";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext } from "../../../esercizi";
import { signTable, signTableToLatex, solutionFromSigns } from "../../../motore/display";
import { abs, div, e, evaluate, ln, mul, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rng } from "../../../motore/random/rng";
import {
  atLeast, compareEndpoints, greaterThan, interval, isEmptySet, points, realSet, setToInequalityLatex, setToLatex, type Endpoint, type RealSet, type SolutionSet,
} from "../../../motore/sets";
import { compose, type ChainPart, type Composite, type Slip } from "../../comuni/composti";
import { inter, isSmallBase, logOf, powerOfBase, unite, type Base } from "../../comuni/domains";
import { step } from "../../comuni/equations";
import { flipRelation, isStrict, otherStrictness, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";
import { inside, sum, times } from "../../comuni/writing";

const CODE = "V1.M15.A03.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const PRODUCTS = "V1.M06.A03";
const FRACTIONS = "V1.M06.A04";
const ABSOLUTE = "V1.M06.A07";
const LOGS = "V1.M09.A05";
const EXP_LOG = "V1.M09.A07";

/** Sotto questa differenza due valori numerici sono lo stesso numero. */
const EPS = 1e-9;

const x = sym("x");
const t = sym("t");

/** Un fattore (o un membro di una fratta) con un solo zero; `sign` −1 vuol dire scritto al contrario: 8 − 2ˣ. */
type Factor =
  /** ±(baseˣ − value). Con base e lo zero è ln value, altrimenti l'intero `zero`. */
  | { readonly kind: "exp"; readonly base: Base; readonly value: Expr; readonly zero: Expr; readonly sign: 1 | -1 }
  /** ±(log_base(x − shift) − c). */
  | { readonly kind: "log"; readonly base: Base; readonly shift: number; readonly c: number; readonly sign: 1 | -1 }
  /** m·(x − zero). */
  | { readonly kind: "linear"; readonly m: number; readonly zero: number };

type Model =
  | { readonly form: "product"; readonly first: Factor; readonly second: Factor; readonly rel: SignRelation }
  | { readonly form: "fraction"; readonly top: Factor; readonly bottom: Factor; readonly rel: SignRelation }
  /** |t − c| ⋛ k con t = log_base x. `layout`: |…| ⋛ k, |…| − k ⋛ 0, k − |…| ⋛ 0. `rel` è il verso di |t − c| rispetto a k. */
  | { readonly form: "absolute"; readonly base: Base; readonly c: number; readonly k: number; readonly layout: "plain" | "minus" | "reversed"; readonly rel: SignRelation }
  /** (±(t − p))/(±(t − q)) ⋛ 0 con t = log_base x. */
  | { readonly form: "ratio"; readonly base: Base; readonly p: number; readonly q: number; readonly signs: readonly [1 | -1, 1 | -1]; readonly rel: SignRelation }
  /** k/(t − q) ⋛ m: portando m a sinistra il numeratore è k − m(t − q), con lo zero in q + k/m. */
  | { readonly form: "reciprocal"; readonly base: Base; readonly k: number; readonly m: number; readonly q: number; readonly rel: SignRelation };

type RatioModel = Extract<Model, { form: "ratio" | "reciprocal" }>;
type TableModel = Extract<Model, { form: "product" | "fraction" }>;

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Il massimo esponente (senza segno) che lascia numeri piccoli. */
const TOP: Readonly<Record<Base, number>> = { 2: 4, 3: 3, 5: 2, 10: 1, "1/2": 3, "1/3": 2, e: 4 };

/** base^n: 8, 1/9, e², 1/e. */
function powerExpr(base: Base, n: number): Expr {
  if (base !== "e") return num(powerOfBase(base, n));
  if (n === 0) return num(1);
  const positive = Math.abs(n) === 1 ? e : pow(e, Math.abs(n));
  return n > 0 ? positive : div(1, positive);
}
const baseExpr = (base: Base): Expr => powerExpr(base, 1);

const pickSign = (rng: Rng_): 1 | -1 => rng.pick([1, 1, -1] as const);
/** Un intero scritto come esponente della base, entro i numeri piccoli. */
const pickExponent = (rng: Rng_, base: Base, top = 4): number => rng.int(-Math.min(top, TOP[base]), Math.min(top, TOP[base]));

/** ±(aˣ − aᵏ); con base e, al livello 5, ±(eˣ − n) con lo zero in ln n. */
function expFactor(rng: Rng_, bases: readonly Base[]): Factor {
  const base = rng.pick(bases);
  const sign = pickSign(rng);
  if (base === "e") {
    const n = rng.pick([2, 3, 4, 5, 6, 7] as const);
    return { kind: "exp", base, value: num(n), zero: ln(num(n)), sign };
  }
  const k = isSmallBase(base) ? rng.pick([-3, -2, -1, 0, 1, 2]) : rng.pick([-1, 0, 1, 2, 3, 4]);
  const inRange = Math.max(-TOP[base], Math.min(TOP[base], k));
  return { kind: "exp", base, value: powerExpr(base, inRange), zero: num(inRange), sign };
}

/** ±(log(x − h) − c); il segno cambia solo se c > 0 (mai −ln x − 1). */
function logFactor(rng: Rng_, shifts: readonly number[]): Factor {
  const base = rng.pick(["e", "e", 2, 3, 5, 10, "1/2", "1/3"] as const);
  const shift = rng.pick(shifts);
  // Con l'argomento spostato lo zero è h + baseᶜ: niente frazioni come −74/25 (c ≥ 0) e niente h + eᶜ (c = 0).
  const drawn = rng.pick([0, pickExponent(rng, base, 2)]);
  const c = shift === 0 ? drawn : base === "e" ? 0 : Math.abs(drawn);
  return { kind: "log", base, shift, c, sign: c > 0 ? pickSign(rng) : 1 };
}

/** m(x − z); il coefficiente è negativo solo se il testo resta 3 − x. */
function linearFactor(rng: Rng_, min: number, max: number): Factor {
  const zero = rng.int(min, max);
  return { kind: "linear", m: rng.pick(zero > 0 ? [1, 1, 1, 2, -1] : zero === 0 ? [1] : [1, 1, 2]), zero };
}

/** Vero se il fattore è positivo a destra del suo zero. */
const isRising = (factor: Factor): boolean => (factor.kind === "linear" ? factor.m > 0 : isSmallBase(factor.base) !== factor.sign > 0);

/** Il verso che dà valori esterni ai due zeri (`outer`), oppure interni. L'uguale c'è due volte su tre. */
function relationFor(rng: Rng_, outer: boolean, sameDirection: boolean): SignRelation {
  const rel: SignRelation = outer === sameDirection ? ">" : "<";
  return rng.bool(2 / 3) ? otherStrictness(rel) : rel;
}

type Form = Model["form"];
const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["product"],
  3: ["absolute", "fraction"],
  4: ["ratio", "ratio", "reciprocal"],
  5: ["fraction"],
};

/** I numeri di una forma; null se non vanno bene insieme. */
function buildForm(level: number, form: Form, rng: Rng_): Model | null {
  switch (form) {
    case "product": {
      const [power, line] = [expFactor(rng, [2, 2, 3, 5, 10, "1/2", "1/3"]), linearFactor(rng, -6, 6)];
      const rel = relationFor(rng, rng.bool(), isRising(power) === isRising(line));
      // x(2ˣ − 8), non (2ˣ − 8)x.
      return line.kind === "linear" && line.zero === 0 ? { form, first: line, second: power, rel } : { form, first: power, second: line, rel };
    }
    case "fraction": {
      // Con i valori esterni il dominio dimenticato cambia la risposta: escono più spesso.
      const outer = rng.bool(0.65);
      if (level === 3) {
        const [log, line] = [logFactor(rng, [0]), linearFactor(rng, 1, 9)];
        const [top, bottom] = rng.bool() ? [log, line] : [line, log];
        return { form, top, bottom, rel: relationFor(rng, outer, isRising(log) === isRising(line)) };
      }
      const [top, bottom] = [expFactor(rng, [2, 2, 3, 5, "1/2", "1/3", "e", "e"]), logFactor(rng, [0, 0, 0, -3, -2, -1, 1, 2])];
      return { form, top, bottom, rel: relationFor(rng, outer, isRising(top) === isRising(bottom)) };
    }
    case "absolute": {
      const base = rng.pick(["e", "e", 2, 2, 3, 3, 5, 10, "1/2", "1/3"] as const);
      const c = rng.bool() ? 0 : pickExponent(rng, base, 2);
      const k = rng.int(1, 4);
      if (Math.abs(c) + k > TOP[base]) return null;
      const layout = rng.pick(["plain", "minus", "reversed"] as const);
      return { form, base, c, k, layout, rel: relationFor(rng, rng.bool(), true) };
    }
    case "ratio": {
      const base = rng.pick(["e", "e", "e", 2, 3, 5, "1/2", "1/3"] as const);
      const [p, q] = [pickExponent(rng, base, 3), pickExponent(rng, base, 3)];
      if (p === q) return null;
      // 1 − ln x sì, −ln x − 1 no.
      const signs = [p > 0 ? pickSign(rng) : 1, q > 0 ? pickSign(rng) : 1] as const;
      return { form, base, p, q, signs, rel: relationFor(rng, rng.bool(0.65), signs[0] === signs[1]) };
    }
    case "reciprocal": {
      const base = rng.pick(["e", "e", "e", 2, 3, 5, "1/2", "1/3"] as const);
      const [q, m] = [pickExponent(rng, base, 3), rng.pick([1, 1, 2, 3, -1])];
      const k = Math.abs(m) * rng.int(1, 5);
      if (Math.abs(q + k / m) > TOP[base]) return null;
      return { form, base, k, m, q, rel: relationFor(rng, rng.bool(0.65), m < 0) };
    }
  }
}

/** Vero per un punto isolato, o per un punto solo tolto da un intervallo: confondono e non allenano. */
function isDegenerate(set: SolutionSet): boolean {
  if (set.kind !== "realset") return true;
  const { pieces } = set;
  return pieces.some((piece, index) => {
    const next = pieces[index + 1];
    return compareEndpoints(piece.lower, piece.upper) === 0 || (next !== undefined && compareEndpoints(piece.upper, next.lower) === 0);
  });
}

/** Dove la disequazione ha senso: x > h per il logaritmo di x − h; null se non ci sono logaritmi. */
function borderOf(model: Model): number | null {
  if (model.form === "product") return null;
  if (model.form !== "fraction") return 0;
  return [model.top, model.bottom].reduce<number | null>((border, factor) => (factor.kind === "log" ? factor.shift : border), null);
}

/**
 * Vero se i due zeri stanno nel dominio e sono diversi: altrimenti un segno non andrebbe studiato. Nemmeno lo
 * zero sbagliato di un fattore coincide con quello dell'altro: la risposta sbagliata sarebbe tutto ℝ.
 */
function hasTwoZeros(model: Model): boolean {
  if (model.form !== "product" && model.form !== "fraction") return true;
  const [first, second] = factorsOf(model);
  const border = borderOf(model) ?? -Infinity;
  const at = (zero: Expr | null): number => (zero === null ? NaN : evaluate(zero));
  const same = (a: Expr | null, b: Expr | null): boolean => Math.abs(at(a) - at(b)) < EPS;
  const zeros = [zeroOf(first), zeroOf(second)] as const;
  return zeros.every((zero) => at(zero) > border) && !same(...zeros) && !same(auxiliaryZero(first), zeros[1]) && !same(zeros[0], auxiliaryZero(second));
}

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function buildModel(level: number, rng: Rng_): { readonly model: Model; readonly composite: Composite<SolutionSet> } {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(level, form, rng);
    if (!model || !hasTwoZeros(model)) continue;
    const composite = compose(START, chainOf(model), answerOfState, distinctWrongSets);
    if (!composite || composite.count < (level >= 4 ? 4 : 3)) continue;
    if (![composite.correct, ...composite.wrong.map((item) => item.value)].some(isDegenerate)) return { model, composite };
  }
}

// ───────────────────────────── il testo della disequazione ─────────────────────────────

/** u − c oppure c − u, scritti a mano: ln x + 1, 2 − ln x, ln x. */
const minusConstant = (u: Expr, c: number, sign: 1 | -1 = 1): Expr => (sign < 0 ? sub(num(c), u) : sum(u, num(-c)));

function factorExpr(factor: Factor): Expr {
  switch (factor.kind) {
    case "exp": {
      const power = pow(baseExpr(factor.base), x);
      return factor.sign > 0 ? sub(power, factor.value) : sub(factor.value, power);
    }
    case "log":
      return minusConstant(logOf(factor.base, inside(1, -factor.shift)), factor.c, factor.sign);
    case "linear":
      return inside(factor.m, -factor.m * factor.zero);
  }
}

/** Dove si annulla: per il logaritmo h + base^c, un numero solo (con base e l'argomento spostato ha sempre c = 0). */
function zeroOf(factor: Factor): Expr {
  if (factor.kind === "exp") return factor.zero;
  if (factor.kind === "linear") return num(factor.zero);
  return factor.base === "e" && factor.c !== 0 ? powerExpr("e", factor.c) : num(powerOfBase(factor.base, factor.c).add(factor.shift));
}
const factorsOf = (model: TableModel): readonly [Factor, Factor] => (model.form === "product" ? [model.first, model.second] : [model.top, model.bottom]);

/** I due membri e il verso, com'è scritta la disequazione; u è t per i passaggi, log_a x per il testo. */
function sidesOf(model: Model, u?: Expr): { readonly left: Expr; readonly right: Expr; readonly rel: SignRelation } {
  const { rel } = model;
  switch (model.form) {
    case "product":
      return { left: mul(factorExpr(model.first), factorExpr(model.second)), right: num(0), rel };
    case "fraction":
      return { left: div(factorExpr(model.top), factorExpr(model.bottom)), right: num(0), rel };
    case "absolute": {
      const bars = abs(minusConstant(u ?? logOf(model.base, x), model.c));
      if (model.layout === "plain") return { left: bars, right: num(model.k), rel };
      return model.layout === "minus" ? { left: sub(bars, num(model.k)), right: num(0), rel } : { left: sub(num(model.k), bars), right: num(0), rel: flipRelation(rel) };
    }
    case "ratio": {
      const log = u ?? logOf(model.base, x);
      return { left: div(minusConstant(log, model.p, model.signs[0]), minusConstant(log, model.q, model.signs[1])), right: num(0), rel };
    }
    case "reciprocal":
      return { left: div(num(model.k), minusConstant(u ?? logOf(model.base, x), model.q)), right: num(model.m), rel };
  }
}

/** La disequazione in LaTeX. */
function inequalityLatex(model: Model, u?: Expr): string {
  const { left, right, rel } = sidesOf(model, u);
  return `${toLatex(left)} ${REL_LATEX[rel]} ${toLatex(right)}`;
}

// ───────────────────────────── lo stato della catena ─────────────────────────────

/** Il segno di un fattore già studiato: dove si annulla e se è positivo a destra dello zero. */
interface Studied {
  readonly zero: Expr;
  readonly rising: boolean;
  readonly role: "numerator" | "denominator";
}

interface State {
  /** Il dominio; null se non ce n'è uno da imporre (o se è stato dimenticato). */
  readonly domain: RealSet | null;
  /** I segni studiati fin qui, nella x oppure in t. */
  readonly factors: readonly Studied[];
  /** Le soluzioni in t, quando si passa dall'incognita ausiliaria. */
  readonly inT: RealSet | null;
  /** Le soluzioni in x: la risposta. */
  readonly solution: RealSet | null;
}

const START: State = { domain: null, factors: [], inT: null, solution: null };
const answerOfState = ({ solution }: State): SolutionSet | null => (solution === null || isEmptySet(solution) ? null : solution);
const restrict = (set: RealSet, domain: RealSet | null): RealSet => (domain === null ? set : inter(set, domain));

/** Dove il prodotto (o il quoziente) dei fattori ha il segno chiesto: la tabella dei segni, con x − zero o zero − x al posto di ogni fattore. */
function fromSigns(factors: readonly Studied[], rel: SignRelation, domain: RealSet | null): RealSet {
  const rows = factors.map(({ zero, rising, role }) => ({ expr: rising ? sub(x, zero) : sub(zero, x), zeros: [zero], role }));
  return solutionFromSigns(signTable(rows, domain ? { domain } : {}), rel);
}

const strictOf = (rel: SignRelation): SignRelation => (isStrict(rel) ? rel : otherStrictness(rel));

// ───────────────────────────── i pezzi ─────────────────────────────

type Piece = ChainPart<State>;
type StateSlip = Slip<State>;

const baseNote = (base: Base): string => `la base $${toLatex(baseExpr(base))}$ è ${isSmallBase(base) ? "tra $0$ e $1$, quindi il verso si **inverte**" : "maggiore di $1$, quindi il verso **resta**"}`;

/** Il dominio del logaritmo: x > h. */
function domainPiece(border: number): Piece {
  const argument = toLatex(inside(1, -border));
  return {
    skill: LOGS,
    apply: (s) => ({ ...s, domain: greaterThan(border) }),
    steps: () => [step(`**Il dominio.** Il logaritmo esiste solo se il suo argomento è **positivo**: $${argument} > 0$${border === 0 ? "" : `, cioè $x > ${border}$`}. Le soluzioni si cercano solo qui dentro.`)],
    slips: [
      { error: "COND.LOGARITMO", apply: (s) => s },
      { error: "COND.LOGARITMO", apply: (s) => ({ ...s, domain: atLeast(border) }), minor: true },
    ],
  };
}

/** Lo zero di chi si ferma al valore di 2ˣ (o di ln x) e lo prende per la x; null se non si distingue. */
function auxiliaryZero(factor: Factor): Expr | null {
  if (factor.kind === "exp") return factor.value;
  return factor.kind === "log" && factor.c !== 0 ? num(factor.shift + factor.c) : null;
}

/** «Quando è positivo?», risolta per esteso. */
function signText(factor: Factor): string {
  const expr = toLatex(factorExpr(factor));
  const positive = setToInequalityLatex(isRising(factor) ? greaterThan(zeroOf(factor)) : inverseRay(zeroOf(factor)));
  if (factor.kind === "linear") return `**Il segno di $${expr}$.** Si annulla per $x = ${factor.zero}$ ed è positivo per $${positive}$${factor.m < 0 ? " (il coefficiente di $x$ è negativo: il verso si inverte)" : ""}.`;
  const verse = factor.sign > 0 ? ">" : "<";
  if (factor.kind === "exp") {
    const power = toLatex(pow(baseExpr(factor.base), x));
    return `**Il segno di $${expr}$.** È positivo quando $${power} ${verse} ${toLatex(factor.value)}$, cioè $${power} ${verse} ${toLatex(pow(baseExpr(factor.base), factor.zero))}$. Confronta gli esponenti: ${baseNote(factor.base)}. Quindi $${positive}$.`;
  }
  const log = logOf(factor.base, inside(1, -factor.shift));
  const target = powerExpr(factor.base, factor.c);
  const argument = toLatex(inside(1, -factor.shift));
  const after = isSmallBase(factor.base) === factor.sign > 0 ? "<" : ">";
  const shifted = factor.shift === 0 ? "" : `, cioè $${positive}$`;
  return `**Il segno di $${expr}$.** È positivo quando $${toLatex(log)} ${verse} ${factor.c}$, cioè $${toLatex(log)} ${verse} ${toLatex(logOf(factor.base, target))}$. Confronta gli argomenti: ${baseNote(factor.base)}. Quindi $${argument} ${after} ${toLatex(target)}$${shifted}.`;
}

const inverseRay = (zero: Expr): RealSet => realSet(interval("-inf", zero, false, false));

/** Il segno di un fattore. Un termine di primo grado è dell'abilità della tabella, gli altri delle disequazioni esponenziali e logaritmiche. */
function factorPiece(factor: Factor, role: Studied["role"], table: SkillCode): Piece {
  const studied: Studied = { zero: zeroOf(factor), rising: isRising(factor), role };
  const put = (s: State, change: Partial<Studied> = {}): State => ({ ...s, factors: [...s.factors, { ...studied, ...change }] });
  const flipped = (s: State): State => put(s, { rising: !studied.rising });
  const auxiliary = auxiliaryZero(factor);
  const slips: StateSlip[] = [];
  if (auxiliary) slips.push({ error: "ALG.INCOGNITA_AUSILIARIA", apply: (s) => put(s, { zero: auxiliary }) });
  if (factor.kind !== "linear" && isSmallBase(factor.base)) slips.push({ error: "DISEQ.BASE_MINORE_DI_UNO", apply: flipped });
  if (factor.kind === "linear" ? factor.m < 0 : factor.sign < 0) slips.push({ error: "DISEQ.VERSO_NON_INVERTITO", apply: flipped, minor: factor.kind === "linear" });
  return { skill: factor.kind === "linear" ? table : EXP_LOG, apply: (s) => put(s), steps: () => [step(signText(factor))], slips };
}

/** Gli errori di chi mette insieme i segni; `finish` porta l'insieme trovato nello stato. */
function tableSlips(rel: SignRelation, isFraction: boolean, reading: number, finish: (s: State, set: RealSet) => State): StateSlip[] {
  const solveWith = (s: State, factors: readonly Studied[], r: SignRelation): State => finish(s, fromSigns(factors, r, s.domain));
  const system = (s: State): State =>
    finish(s, s.factors.map((factor) => fromSigns([{ ...factor, role: "numerator" }], factor.role === "denominator" ? strictOf(rel) : rel, s.domain)).reduce(inter));
  const slips: StateSlip[] = [];
  if (isFraction) {
    slips.push({ error: "DISEQ.SEGNO_DENOMINATORE", apply: (s) => solveWith(s, s.factors.filter((factor) => factor.role === "numerator"), rel) });
    if (!isStrict(rel)) slips.push({ error: "COND.DENOMINATORE", apply: (s) => solveWith(s, s.factors.map((factor) => ({ ...factor, role: "numerator" as const })), rel), step: reading });
  }
  slips.push(
    { error: "DISEQ.UNIONE_INTERSEZIONE", apply: system, minor: isFraction },
    { error: "CALC.REGOLA_SEGNI", apply: (s) => solveWith(s, s.factors, flipRelation(rel)), minor: true },
    { error: "DISEQ.ESTREMI", apply: (s) => solveWith(s, s.factors, otherStrictness(rel)), step: reading, minor: true },
  );
  return slips;
}

/** Quali colonne della tabella si prendono. */
const wanted = (rel: SignRelation): string => `si prendono gli intervalli con il segno $${rel === ">" || rel === ">=" ? "+" : "-"}$`;

/** Che cosa succede agli zeri, detto quando si legge la tabella. */
function zerosNote(rel: SignRelation, isFraction: boolean): string {
  if (!isFraction) return isStrict(rel) ? "gli zeri sono esclusi" : "gli zeri sono compresi";
  return isStrict(rel) ? "gli zeri sono esclusi tutti e due" : "lo zero del numeratore è compreso, quello del denominatore **mai**";
}

/** La tabella dei segni nella x, ristretta al dominio: è l'ultimo pezzo delle forme «product» e «fraction». */
function tablePiece(model: TableModel): Piece {
  const isFraction = model.form === "fraction";
  const { rel } = model;
  const finish = (s: State, solution: RealSet): State => ({ ...s, solution });
  return {
    skill: isFraction ? FRACTIONS : PRODUCTS,
    apply: (s) => finish(s, fromSigns(s.factors, rel, s.domain)),
    steps: (before, after) => {
      const rows = factorsOf(model).map((factor, index) => ({ expr: factorExpr(factor), zeros: [zeroOf(factor)], role: isFraction && index === 1 ? ("denominator" as const) : ("numerator" as const) }));
      const table = signTable(rows, { label: isFraction ? "\\text{frazione}" : "\\text{prodotto}", ...(before.domain ? { domain: before.domain } : {}) });
      const outside = before.domain ? " Le caselle con $/$ sono fuori dal dominio: lì non si studia niente." : "";
      const missing = isFraction ? " Dove si annulla il denominatore la frazione non esiste ($\\nexists$)." : "";
      return [
        step(`**La tabella dei segni.** Segni uguali danno $+$, segni diversi danno $-$.${outside}${missing}`, signTableToLatex(table)),
        step(`**La soluzione.** Serve $${isFraction ? "\\text{frazione}" : "\\text{prodotto}"} ${REL_LATEX[rel]} 0$, quindi ${wanted(rel)}; ${zerosNote(rel, isFraction)}. $S = ${setToLatex(after.solution as RealSet)}$.`),
      ];
    },
    slips: tableSlips(rel, isFraction, 2, finish),
  };
}

// ───────────────────────────── i pezzi con t = log x ─────────────────────────────

const withT = (s: State, inT: RealSet): State => ({ ...s, inT });

/** La sostituzione t = log_a x: nessun errore tipico nasce qui. */
function substitutionPiece(model: RatioModel): Piece {
  return {
    skill: EXP_LOG,
    apply: (s) => s,
    steps: () => [step(`**Sostituzione.** Con $t = ${toLatex(logOf(model.base, x))}$ la disequazione diventa una fratta (qui $t$ può essere anche negativo o nullo).`, inequalityLatex(model, t))],
    slips: [],
  };
}

/** Un termine ±m(t − zero) scritto a mano. */
const linearInT = (m: number, constant: number): Expr => (m < 0 && constant > 0 ? sum(num(constant), times(m, t)) : sum(times(m, t), num(constant)));

/** Le due righe della tabella in t: numeratore e denominatore, con il loro zero. */
function rowsInT(model: RatioModel): readonly [{ readonly expr: Expr; readonly zero: number; readonly rising: boolean }, { readonly expr: Expr; readonly zero: number; readonly rising: boolean }] {
  if (model.form === "reciprocal") {
    const { k, m, q } = model;
    return [{ expr: linearInT(-m, k + m * q), zero: q + k / m, rising: m < 0 }, { expr: minusConstant(t, q), zero: q, rising: true }];
  }
  const { p, q, signs } = model;
  return [{ expr: minusConstant(t, p, signs[0]), zero: p, rising: signs[0] > 0 }, { expr: minusConstant(t, q, signs[1]), zero: q, rising: signs[1] > 0 }];
}

/** I segni di numeratore e denominatore in t; per k/(t − q) ⋛ m prima si porta tutto a un membro. */
function signsInTPiece(model: RatioModel): Piece {
  const [top, bottom] = rowsInT(model);
  const studied = (row: typeof top, role: Studied["role"]): Studied => ({ zero: num(row.zero), rising: row.rising, role });
  const both = [studied(top, "numerator"), studied(bottom, "denominator")] as const;
  const falling = [top, bottom].findIndex((row) => !row.rising);
  const slips: StateSlip[] = [];
  const signs = [top, bottom].map((row) => `$${toLatex(row.expr)}$ si annulla per $t = ${row.zero}$ ed è positivo per $t ${row.rising ? ">" : "<"} ${row.zero}$`).join("; ");
  const steps = [step(`**I segni.** ${signs}.`)];
  if (model.form === "reciprocal") {
    const { base, k, m, q, rel } = model;
    const bracket = toLatex(minusConstant(t, q));
    const product = q === 0 ? toLatex(times(Math.abs(m), t)) : `${Math.abs(m) === 1 ? "" : Math.abs(m)}(${bracket})`;
    steps.unshift(
      step(
        `**Un membro solo.** Non moltiplicare per $${bracket}$: non sai se è positivo. Porta $${m}$ a sinistra e fai il denominatore comune.`,
        `\\frac{${k} ${m > 0 ? "-" : "+"} ${product}}{${bracket}} ${REL_LATEX[rel]} 0 \\quad\\Longrightarrow\\quad ${toLatex(div(top.expr, bottom.expr))} ${REL_LATEX[rel]} 0`,
      ),
    );
    // k − m(t − q) scritto k − mt − mq: lo zero del numeratore diventa k/m − q.
    const sloppy = k / m - q;
    if (m > 0 && q !== 0 && Math.abs(sloppy) <= TOP[base] && sloppy !== q) slips.push({ error: "CALC.MENO_PARENTESI", apply: (s) => ({ ...s, factors: [{ ...both[0], zero: num(sloppy) }, both[1]] }), minor: true });
  }
  if (falling >= 0) {
    slips.push({ error: "DISEQ.VERSO_NON_INVERTITO", apply: (s) => ({ ...s, factors: both.map((factor, index) => (index === falling ? { ...factor, rising: true } : factor)) }), step: steps.length, minor: true });
  }
  return { skill: FRACTIONS, apply: (s) => ({ ...s, factors: both }), steps: () => steps, slips };
}

/** La tabella dei segni in t: il dominio non c'entra ancora, riguarda la x. */
function tableInTPiece(model: RatioModel): Piece {
  const { rel } = model;
  const finish = (s: State, inT: RealSet): State => withT(s, inT);
  const solveInT = (slip: StateSlip): StateSlip => ({ ...slip, apply: (s) => { const after = slip.apply({ ...s, domain: null }); return after && { ...after, domain: s.domain }; } });
  return {
    skill: FRACTIONS,
    apply: (s) => finish(s, fromSigns(s.factors, rel, null)),
    steps: (_, after) => {
      const [top, bottom] = rowsInT(model);
      const table = signTable([{ expr: top.expr }, { expr: bottom.expr, role: "denominator" }], { variable: "t", label: "\\text{frazione}" });
      return [
        step("**La tabella dei segni.** Segni uguali danno $+$, segni diversi danno $-$. Dove si annulla il denominatore la frazione non esiste ($\\nexists$).", signTableToLatex(table)),
        step(`**La soluzione in $t$.** Serve $\\text{frazione} ${REL_LATEX[rel]} 0$, quindi ${wanted(rel)}; ${zerosNote(rel, true)}. Dunque $${setToInequalityLatex(after.inT as RealSet, { variable: "t" })}$.`),
      ];
    },
    slips: tableSlips(rel, true, 2, finish).map(solveInT),
  };
}

/** Da un insieme di valori di t all'insieme degli x con log_base x lì dentro, senza guardare il dominio. `keep`: il verso resta sempre. */
function backToX(set: RealSet, base: Base, keep: boolean): RealSet {
  const reversed = isSmallBase(base) && !keep;
  const power = (end: Endpoint): Endpoint => (typeof end === "string" ? end : powerExpr(base, evaluate(end)));
  const turned = (end: Endpoint): Endpoint => (end === "-inf" ? "+inf" : end === "+inf" ? "-inf" : power(end));
  const pieces = set.pieces.map((piece) =>
    reversed
      ? { lower: turned(piece.upper), upper: turned(piece.lower), lowerClosed: piece.upperClosed, upperClosed: piece.lowerClosed }
      : { lower: power(piece.lower), upper: power(piece.upper), lowerClosed: piece.lowerClosed, upperClosed: piece.upperClosed },
  );
  // Senza invertire il verso un intervallo può diventare impossibile (x > 4 e x < 1/4): non ha soluzioni.
  const possible = pieces.filter((piece) => compareEndpoints(piece.lower, piece.upper) < 0).map((piece) => realSet(piece));
  return possible.length === 0 ? realSet() : possible.reduce(unite);
}

/** Il ritorno alla x: è l'ultimo pezzo delle forme con t. */
function returnPiece(base: Base): Piece {
  const back = (keep: boolean) => (s: State): State => ({ ...s, solution: restrict(backToX(s.inT as RealSet, base, keep), s.domain) });
  return {
    skill: EXP_LOG,
    apply: back(false),
    steps: (before, after) => {
      const log = toLatex(logOf(base, x));
      const inT = setToInequalityLatex(before.inT as RealSet, { variable: "t" });
      const loose = setToInequalityLatex(backToX(before.inT as RealSet, base, false));
      const powers = endsOf(before.inT as RealSet).map((end) => `$${toLatex(end)} = ${toLatex(logOf(base, powerExpr(base, evaluate(end))))}$`).join(" e ");
      return [
        step(`**Torna alla $x$.** Quelli trovati sono valori di $t = ${log}$, non di $x$. Si scrive ${powers}, poi si confrontano gli argomenti: ${baseNote(base)}. Da $${inT}$ viene $${loose}$.`),
        step(`**La soluzione.** Insieme al dominio $x > 0$: $S = ${setToLatex(after.solution as RealSet)}$.`),
      ];
    },
    slips: [
      // Gli estremi di t dati come risposta: il dominio, scritto per la x, non viene più guardato.
      { error: "ALG.INCOGNITA_AUSILIARIA", apply: (s) => ({ ...s, solution: s.inT }) },
      { error: "DISEQ.BASE_MINORE_DI_UNO", apply: (s) => (isSmallBase(base) ? back(true)(s) : null) },
    ],
  };
}

/** Gli estremi finiti di un insieme. */
const endsOf = (set: RealSet): Expr[] => set.pieces.flatMap((piece) => [piece.lower, piece.upper]).filter((end): end is Expr => typeof end !== "string");

/** Il valore assoluto: |t − c| < k vuol dire c − k < t < c + k; |t − c| > k vuol dire fuori. */
function absolutePiece(model: Extract<Model, { form: "absolute" }>): Piece {
  const { base, c, k, rel } = model;
  const inner = rel === "<" || rel === "<=";
  const band = (center: number, within: boolean, closed: boolean): RealSet =>
    within
      ? realSet(interval(num(center - k), num(center + k), closed, closed))
      : realSet(interval("-inf", num(center - k), false, closed), interval(num(center + k), "+inf", closed, false));
  const closed = !isStrict(rel);
  const [strict, wide] = [REL_LATEX[inner ? rel : flipRelation(rel)], REL_LATEX[inner ? flipRelation(rel) : rel]];
  return {
    skill: ABSOLUTE,
    apply: (s) => withT(s, band(c, inner, closed)),
    steps: (_, after) => {
      const content = toLatex(minusConstant(t, c));
      const isolated = `|${content}| ${REL_LATEX[rel]} ${k}`;
      const start = model.layout === "plain" ? `la disequazione è $${isolated}$` : `la disequazione diventa $${inequalityLatex(model, t)}$, cioè $${isolated}$${model.layout === "reversed" ? " (cambiando segno il verso si inverte)" : ""}`;
      const opened = inner ? `$-${k} ${strict} ${content} ${strict} ${k}$, valori **interni**` : `$${content} ${strict} -${k}$ oppure $${content} ${wide} ${k}$, valori **esterni**`;
      const moved = c === 0 ? "" : ` ${c > 0 ? "Sommando" : "Togliendo"} $${Math.abs(c)}$ a ogni membro: $${setToInequalityLatex(after.inT as RealSet, { variable: "t" })}$.`;
      return [step(`**Il valore assoluto.** Con $t = ${toLatex(logOf(base, x))}$ ${start}. Un valore assoluto ${inner ? "minore" : "maggiore"} di un numero positivo vuol dire ${opened}.${moved}`)];
    },
    slips: [
      { error: "ALG.VALORE_ASSOLUTO_CASO", apply: (s) => withT(s, realSet(inner ? interval("-inf", num(c + k), false, closed) : interval(num(c + k), "+inf", closed, false))) },
      { error: "DISEQ.VALORE_ASSOLUTO", apply: (s) => withT(s, band(c, !inner, closed)) },
      { error: "CALC.SEGNO_TRASPORTO", apply: (s) => (c === 0 ? null : withT(s, band(-c, inner, closed))) },
      { error: "DISEQ.ESTREMI", apply: (s) => withT(s, band(c, inner, !closed)), minor: true },
    ],
  };
}

/** La catena dell'esercizio: i pezzi, nell'ordine in cui si risolve. */
function chainOf(model: Model): Piece[] {
  const border = borderOf(model);
  const domain = border === null ? [] : [domainPiece(border)];
  switch (model.form) {
    case "product":
      return [factorPiece(model.first, "numerator", PRODUCTS), factorPiece(model.second, "numerator", PRODUCTS), tablePiece(model)];
    case "fraction":
      return [...domain, factorPiece(model.top, "numerator", FRACTIONS), factorPiece(model.bottom, "denominator", FRACTIONS), tablePiece(model)];
    case "absolute":
      return [...domain, absolutePiece(model), returnPiece(model.base)];
    case "ratio":
    case "reciprocal":
      return [...domain, substitutionPiece(model), signsInTPiece(model), tableInTPiece(model), returnPiece(model.base)];
  }
}

// ───────────────────────────── testo ─────────────────────────────

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "product":
      return ["È un prodotto confrontato con zero: conta solo il segno di ogni fattore.", "Chiediti quando ogni fattore è maggiore di zero. Per l'esponenziale porta il numero alla stessa base e confronta gli esponenti; poi fai la tabella dei segni."];
    case "fraction":
      return ["Prima di tutto: per quali $x$ esiste il logaritmo? La tabella dei segni si fa solo lì.", "Studia quando il numeratore è positivo e quando lo è il denominatore, separatamente. Attento allo zero del denominatore: lì la frazione non esiste."];
    case "absolute":
      return ["Le barre racchiudono un logaritmo. Che condizione pone, e che cosa vuol dire che un valore assoluto è minore (o maggiore) di un numero?", `Chiama $t$ il logaritmo e risolvi la disequazione con il valore assoluto in $t$. Alla fine torna alla $x$ guardando la base.`];
    case "ratio":
    case "reciprocal":
      return ["Il logaritmo compare solo come blocco: che cosa diventa la disequazione se lo chiami $t$? E per quali $x$ esiste?", "In $t$ è una fratta: segno del numeratore, segno del denominatore, tabella. Senza togliere il denominatore, che può essere negativo. I valori di $t$ vanno poi riportati alla $x$."];
  }
}

function draftOf(level: number, model: Model, { correct, wrong, steps, twice }: Composite<SolutionSet>): ExerciseDraft {
  const inequality = `$${inequalityLatex(model)}$`;
  return {
    prompt: level === 4 ? `La disequazione ${inequality} è verificata per:` : `Risolvi ${inequality}.`,
    answer: { kind: "set", variable: "x", correct, wrong: level === 4 ? [...wrong, ...twice().filter((item) => !isDegenerate(item.value))] : wrong },
    steps,
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** La disequazione del testo in un punto: falsa dove un membro non esiste o il denominatore vale zero. */
function holdsAt(model: Model, value: number): boolean {
  const { left, right, rel } = sidesOf(model);
  if (left.kind === "div" && Math.abs(evaluate(left.den, { x: value })) < EPS) return false;
  const difference = evaluate(left, { x: value }) - evaluate(right, { x: value });
  if (!Number.isFinite(difference)) return false;
  if (Math.abs(difference) < EPS) return !isStrict(rel);
  return difference > 0 === (rel === ">" || rel === ">=");
}

function inAnswer(set: RealSet, value: number): boolean {
  const at = (end: Endpoint): number => (end === "-inf" ? -Infinity : end === "+inf" ? Infinity : evaluate(end));
  const close = (end: number): boolean => Math.abs(value - end) < 1e-12 * Math.max(1, Math.abs(end));
  return set.pieces.some((piece) => {
    const [lower, upper] = [at(piece.lower), at(piece.upper)];
    return (close(lower) ? piece.lowerClosed : value > lower) && (close(upper) ? piece.upperClosed : value < upper);
  });
}

function checks({ generator, level, seed, answer }: Exercise): boolean {
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const { model } = buildModel(level, Rng.forExercise(generator, level, seed));
  const probes: number[] = [];
  for (let k = -160; k <= 640; k++) probes.push(k / 16 + 1 / 1000);
  // Anche gli estremi delle risposte sbagliate: è lì che una condizione dimenticata si vede.
  for (const set of [answer.correct, ...answer.wrong.map((item) => item.value)]) {
    if (set.kind === "realset") for (const end of endsOf(set)) probes.push(evaluate(end), evaluate(end) - 1e-5, evaluate(end) + 1e-5);
  }
  const { correct } = answer;
  return probes.every((value) => holdsAt(model, value) === inAnswer(correct, value));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A03",
  lesson: "V1.M15.L02",
  title: "Disequazioni composte con esponenziali e logaritmi",
  levels: [2, 3, 4, 5],
  parts: [PRODUCTS, FRACTIONS, ABSOLUTE, LOGS, EXP_LOG],
  errors: [
    "COND.LOGARITMO", "COND.DENOMINATORE", "DISEQ.SEGNO_DENOMINATORE", "ALG.INCOGNITA_AUSILIARIA", "DISEQ.BASE_MINORE_DI_UNO", "DISEQ.VERSO_NON_INVERTITO",
    "ALG.VALORE_ASSOLUTO_CASO", "DISEQ.VALORE_ASSOLUTO", "DISEQ.UNIONE_INTERSEZIONE", "CALC.REGOLA_SEGNI", "CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "DISEQ.ESTREMI",
  ],
  limits: { maxInteger: 32, maxDenominator: 32 },
  generate: ({ level, rng }) => {
    const { model, composite } = buildModel(level, rng);
    return draftOf(level, model, composite);
  },
  verify: checks,
});
