// V1.M15.A02.g1 — Domini composti: radici, logaritmi e frazioni insieme (risposta: insieme).
// È il GENERATORE DI RIFERIMENTO DEI COMPOSTI (REGOLE.md, «Come scrivere un composto»).
//
// Costruzione all'indietro, a catena: si scelgono gli zeri dei radicandi e degli argomenti e i punti da
// escludere, poi la formula. Ogni pezzo della catena (`ChainPart`) scrive o risolve una condizione, ed è di
// una sola abilità di base; l'ultimo le mette insieme. Le risposte sbagliate sono una svista in un pezzo,
// portata fino in fondo da `compose`, che scrive da sola `part` e `step`.
//
// Livello 2: due condizioni: √A ± log B, √A · log B, log B/√A, log B/(x − c).
// Livello 3: tre condizioni, una «≠»: √A/(log B − c) e √A + 1/(log B − c), con A anche di secondo grado.
// Livello 4: la forma del TOL, con una trappola: √(log B) con la base tra 0 e 1, √(c − log B),
//            1/√(…), ln(log B); √A + log((x − a)/(x − b)); log(x² − k²)/√A.
// Livello 5: estremi irrazionali e punti esclusi dentro gli intervalli: √A/log((x − h)² − k),
//            √(x² − k)/log B, √(log(x² − k)).
//
// Errori tipici, con il pezzo in cui nascono:
//   COND.RADICE_PARI (M08.A02)           la condizione della radice dimenticata;
//   COND.LOGARITMO (M09.A05)             l'argomento > 0 dimenticato, oppure scritto ≥ 0;
//   COND.DENOMINATORE (M08.A02)          il punto in cui il denominatore si annulla non escluso;
//   DISEQ.ESTREMI (M08.A02)              radicando > 0 al posto di ≥ 0;
//   DISEQ.VERSO_NON_INVERTITO            diviso (o moltiplicato) per un negativo senza invertire;
//   DISEQ.SECONDO_GRADO (M06.A02)        tra gli zeri e fuori dagli zeri scambiati;
//   ALG.RADICE_DEL_QUADRATO              x² > k letto x > √k; x² ≠ k letto x ≠ √k;
//   DISEQ.SEGNO_DENOMINATORE (M06.A04)   la fratta moltiplicata per il denominatore;
//   DISEQ.BASE_MINORE_DI_UNO (M09.A07)   verso non invertito con la base tra 0 e 1;
//   DISEQ.UNIONE_INTERSEZIONE            le condizioni unite invece che intersecate (strategia: senza `part`).
//
// Verifica: in una griglia di punti e attorno a ogni estremo, la formula del testo letta nodo per nodo
// (`definedAt`, conti esatti) dà un numero reale se e solo se il punto sta nella risposta.

import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { surdToExpr } from "../../../motore/algebra/expand";
import { upoly, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { add, div, ln, mul, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, compareEndpoints, isEmptySet, setToInequalityLatex, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { compose, type ChainPart, type Composite, type Slip } from "../../comuni/composti";
import { definedAt, fractionSign, inter, isSmallBase, linearPoly, logOf, polyExpr, powerOfBase, quadPoly, unite, without, type Base } from "../../comuni/domains";
import { cleanSurds, surdAt } from "../../comuni/equations";
import { discriminant, flipRelation, inSet, polySet, probePoints, quadraticZeros, rayOf, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M15.A02.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const ROOTS = "V1.M08.A02";
const LOGS = "V1.M09.A05";
const TRINOMIALS = "V1.M06.A02";
const FRACTIONS = "V1.M06.A04";
const LOG_INEQUALITIES = "V1.M09.A07";

/** L'argomento di un logaritmo: un polinomio di grado 1 o 2, oppure (x − a)/(x − b). */
type Argument = { readonly kind: "poly"; readonly poly: UPoly } | { readonly kind: "fraction"; readonly a: number; readonly b: number };

type Model =
  /** √A + log B, log B + √A, √A − log B, √A · log B. */
  | { readonly form: "sum"; readonly base: Base; readonly root: UPoly; readonly arg: Argument; readonly layout: "rootFirst" | "logFirst" | "minus" | "product" }
  /** log B / √A. */
  | { readonly form: "logOverRoot"; readonly base: Base; readonly root: UPoly; readonly arg: Argument }
  /** log B / (x − pole). */
  | { readonly form: "logOverLinear"; readonly base: Base; readonly arg: Argument; readonly pole: number }
  /** √A / (log B − c), oppure √A + 1/(log B − c) con `split`. */
  | { readonly form: "rootOverLog"; readonly base: Base; readonly root: UPoly; readonly arg: UPoly; readonly c: number; readonly split: boolean }
  /**
   * Un logaritmo dentro una radice (o dentro ln): √L, 1/√L, ln L, con L = log B − c se la base è tra 0 e 1,
   * L = c − log B se è maggiore di 1. In tutti e due i casi B resta limitato dall'alto: B ⋚ base^c.
   * `closedFirst`: tra le opzioni l'errore sull'argomento è «≥ 0» invece di «dimenticato».
   */
  | { readonly form: "nested"; readonly outer: Outer; readonly base: Base; readonly arg: UPoly; readonly c: number; readonly closedFirst: boolean };

type Outer = "root" | "rootDen" | "ln";

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const poly = (p: UPoly): Argument => ({ kind: "poly", poly: p });
const integerZero = (rng: Rng_): number => rng.int(-6, 6);
/** Le pendenze, con i pesi. */
const STEEP = [1, 1, 2, 3, -1, -1, -2, -3] as const;
const GENTLE = [1, 1, 1, 2, -1, -1, -1, -2] as const;
/** A = p(x − z), con pendenza anche negativa. */
const line = (rng: Rng_, slopes: readonly number[] = STEEP): UPoly => linearPoly(rng.pick(slopes), integerZero(rng));
/** Come `line` per l'argomento di un logaritmo; con lo zero in 0 la pendenza è ±1 (log 2x + 2 si legge male). */
function argumentLine(rng: Rng_, slopes: readonly number[]): UPoly {
  const p = rng.pick(slopes);
  const z = integerZero(rng);
  return linearPoly(z === 0 ? Math.sign(p) : p, z);
}
/** ±(x² − k). */
const pureSquare = (k: number, sign: 1 | -1): UPoly => upoly(-sign * k, 0, sign);
const pickSign = (rng: Rng_): 1 | -1 => rng.pick([1, -1] as const);
const pickBase = (rng: Rng_): Base => rng.pick(["e", "e", 2, 3, 5, 10, "1/2"] as const);

/** Una base e un esponente c piccolo (log B = c nel denominatore), per lo più 0. */
function pickLevel(rng: Rng_): { readonly base: Base; readonly c: number } {
  const base = pickBase(rng);
  const nonZero: Readonly<Record<Base, readonly number[]>> = { e: [0], 2: [1, 2], 3: [1, 2], 5: [1], 10: [1], "1/2": [-1, -2], "1/3": [-1] };
  return { base, c: rng.bool(0.6) ? 0 : rng.pick(nonZero[base]) };
}

/** Una base e una soglia per un logaritmo dentro una radice: con base < 1 log B ≥ c, con base > 1 log B ≤ c. */
function pickThreshold(rng: Rng_): { readonly base: Base; readonly c: number } {
  const [base, c] = rng.pick([["1/2", 0], ["1/2", 0], ["1/2", -1], ["1/2", -2], ["1/3", 0], ["1/3", 0], ["1/3", -1], [2, 1], [2, 2], [2, 3], [3, 1], [3, 2], [5, 1]] as const);
  return { base, c };
}

type Form = "sum" | "logOverRoot" | "logOverLinear" | "linearOverLog" | "quadraticOverLog" | "split" | "nested" | "sumFraction" | "logSquareOverRoot" | "overLogSquare" | "overLogShifted" | "squareOverLog" | "nestedSquare";

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["sum", "sum", "logOverRoot", "logOverLinear"],
  3: ["linearOverLog", "linearOverLog", "quadraticOverLog", "split"],
  4: ["nested", "nested", "nested", "sumFraction", "logSquareOverRoot"],
  5: ["overLogSquare", "overLogSquare", "overLogShifted", "squareOverLog", "nestedSquare"],
};

function buildForm(form: Form, rng: Rng_): Model {
  switch (form) {
    case "sum":
      return { form: "sum", base: pickBase(rng), root: line(rng), arg: poly(argumentLine(rng, STEEP)), layout: rng.pick(["rootFirst", "logFirst", "minus", "product"] as const) };
    case "logOverRoot":
      return { form, base: pickBase(rng), root: line(rng), arg: poly(argumentLine(rng, STEEP)) };
    case "logOverLinear":
      return { form, base: pickBase(rng), arg: poly(argumentLine(rng, STEEP)), pole: rng.int(-7, 7) };
    case "linearOverLog":
    case "split":
      return { form: "rootOverLog", ...pickLevel(rng), root: line(rng), arg: argumentLine(rng, GENTLE), split: form === "split" };
    case "quadraticOverLog": {
      const [r1, r2] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
      return { form: "rootOverLog", ...pickLevel(rng), root: quadPoly(pickSign(rng), r1, r2), arg: argumentLine(rng, GENTLE), split: false };
    }
    case "nested":
      return { form, outer: rng.pick(["root", "root", "rootDen", "ln"] as const), ...pickThreshold(rng), arg: argumentLine(rng, GENTLE), closedFirst: rng.bool() };
    case "sumFraction": {
      const [a, b] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
      return { form: "sum", base: pickBase(rng), root: line(rng), arg: { kind: "fraction", a, b }, layout: rng.pick(["rootFirst", "logFirst", "minus"] as const) };
    }
    case "logSquareOverRoot":
      return { form: "logOverRoot", base: pickBase(rng), root: line(rng), arg: poly(pureSquare(rng.int(1, 6) ** 2, pickSign(rng))) };
    case "overLogSquare":
      return { form: "rootOverLog", base: pickBase(rng), c: 0, root: line(rng, GENTLE), arg: pureSquare(rng.int(1, 15), pickSign(rng)), split: false };
    case "overLogShifted": {
      // ±((x − h)² − k), con uno tra k e k ± 1 quadrato: una coppia di zeri è intera, l'altra irrazionale.
      const h = rng.intExcept(-3, 3, [0]);
      const sign = pickSign(rng);
      const k = rng.pick(sign > 0 ? [1, 3, 4, 8, 9] : [2, 4, 5, 9, 10]);
      return { form: "rootOverLog", base: pickBase(rng), c: 0, root: line(rng, GENTLE), arg: upoly(sign * (h * h - k), -2 * sign * h, sign), split: false };
    }
    case "squareOverLog":
      return { form: "rootOverLog", ...pickLevel(rng), root: pureSquare(rng.int(2, 15), pickSign(rng)), arg: argumentLine(rng, GENTLE), split: false };
    case "nestedSquare":
      return { form: "nested", outer: rng.pick(["root", "root", "rootDen"] as const), ...pickThreshold(rng), arg: pureSquare(rng.int(1, 12), pickSign(rng)), closedFirst: false };
  }
}

/** Gli estremi di un insieme, come numeri esatti. */
const endpointsOf = (set: RealSet): Surd[] =>
  set.pieces.flatMap((piece) => [piece.lower, piece.upper]).flatMap((end) => (typeof end === "string" ? [] : [surdAt(end, "x", Surd.ZERO) ?? Surd.ZERO]));

const isolated = (set: RealSet): boolean =>
  set.pieces.some((piece) => typeof piece.lower !== "string" && typeof piece.upper !== "string" && piece.lowerClosed && piece.upperClosed && compareEndpoints(piece.lower, piece.upper) === 0);

/** Vero se l'esercizio è buono: abbastanza sbagliate, insiemi non degeneri, numeri puliti. */
function isGood(level: number, { correct, wrong }: Composite<SolutionSet>): boolean {
  if (wrong.length < (level >= 4 ? 4 : 3) || isEmptySet(correct)) return false;
  // Tra le cinque opzioni del livello 4 l'insieme vuoto si scarterebbe senza pensare.
  if (level === 4 && wrong.slice(0, 4).some((item) => isEmptySet(item.value))) return false;
  const sets = [correct, ...wrong.map((item) => item.value)].flatMap((set) => (set.kind === "realset" ? [set] : []));
  // Un punto isolato (lo zero di un trinomio che tocca appena l'altra condizione) confonde e non allena.
  if (sets.some(isolated)) return false;
  const ends = sets.flatMap(endpointsOf);
  if (!cleanSurds(ends, 30, 1)) return false;
  // Fino al livello 4 estremi interi; al 5 almeno uno irrazionale nella risposta giusta.
  return level <= 4 ? ends.every((end) => end.isRational()) : endpointsOf(sets[0] as RealSet).some((end) => !end.isRational());
}

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function buildModel(level: number, rng: Rng_): { readonly model: Model; readonly composite: Composite<SolutionSet> } {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(form, rng);
    const composite = compose(START, chainOf(model), domainOfState, distinctWrongSets);
    if (composite && isGood(level, composite)) return { model, composite };
  }
}

// ───────────────────────────── la formula ─────────────────────────────

const isPure = (p: UPoly): boolean => p.length === 3 && (p[1] as Rational).isZero();

/** Il polinomio come sul quaderno: anche 4 − x², non −x² + 4. */
const written = (p: UPoly): Expr => (isPure(p) && (p[2] as Rational).sign() < 0 ? sub(num(p[0] as Rational), pow(sym("x"), 2)) : polyExpr(p));

const argumentExpr = (arg: Argument): Expr => (arg.kind === "poly" ? written(arg.poly) : div(written(upoly(-arg.a, 1)), written(upoly(-arg.b, 1))));

/** log B − c. */
function logMinus(base: Base, arg: UPoly, c: number): Expr {
  const log = logOf(base, written(arg));
  return c === 0 ? log : c > 0 ? sub(log, num(c)) : add(log, num(-c));
}

/** Il logaritmo dentro la radice (o dentro ln): log B − c, oppure c − log B. */
const innerOf = (model: Extract<Model, { form: "nested" }>): Expr =>
  isSmallBase(model.base) ? logMinus(model.base, model.arg, model.c) : sub(num(model.c), logOf(model.base, written(model.arg)));

/** Una radice e un logaritmo sommati, sottratti o moltiplicati: le condizioni sono le stesse. */
function combined(layout: Extract<Model, { form: "sum" }>["layout"], root: Expr, log: Expr): Expr {
  switch (layout) {
    case "rootFirst":
      return add(root, log);
    case "logFirst":
      return add(log, root);
    case "minus":
      return sub(root, log);
    case "product":
      return mul(root, log);
  }
}

function functionOf(model: Model): Expr {
  switch (model.form) {
    case "sum":
      return combined(model.layout, sqrt(written(model.root)), logOf(model.base, argumentExpr(model.arg)));
    case "logOverRoot":
      return div(logOf(model.base, argumentExpr(model.arg)), sqrt(written(model.root)));
    case "logOverLinear":
      return div(logOf(model.base, argumentExpr(model.arg)), written(upoly(-model.pole, 1)));
    case "rootOverLog": {
      const root = sqrt(written(model.root));
      const bottom = logMinus(model.base, model.arg, model.c);
      return model.split ? add(root, div(num(1), bottom)) : div(root, bottom);
    }
    case "nested": {
      const inner = innerOf(model);
      return model.outer === "ln" ? ln(inner) : model.outer === "root" ? sqrt(inner) : div(num(1), sqrt(inner));
    }
  }
}

// ───────────────────────────── lo stato della catena ─────────────────────────────

/** Le condizioni raccolte fin qui. */
interface DomainState {
  /** Le soluzioni delle condizioni già risolte (da intersecare). */
  readonly sets: readonly RealSet[];
  /** I valori esclusi dai denominatori. */
  readonly excluded: readonly Expr[];
  /** Il verso della condizione appena scritta e ancora da risolvere; null se non ce n'è (o è stata dimenticata). */
  readonly pending: SignRelation | null;
}

const START: DomainState = { sets: [], excluded: [], pending: null };
const withSet = (state: DomainState, set: RealSet): DomainState => ({ ...state, sets: [...state.sets, set], pending: null });
const withExcluded = (state: DomainState, values: readonly Expr[]): DomainState => ({ ...state, excluded: [...state.excluded, ...values] });
const withPending = (state: DomainState, pending: SignRelation | null): DomainState => ({ ...state, pending });
/** Risolve la condizione in sospeso; se è stata dimenticata non c'è niente da risolvere. */
const solvePending = (state: DomainState, solve: (rel: SignRelation) => RealSet): DomainState => (state.pending === null ? state : withSet(state, solve(state.pending)));

const intersection = (sets: readonly RealSet[]): RealSet => sets.reduce(inter, allReals);
const domainOfState = ({ sets, excluded }: DomainState): SolutionSet => (excluded.length === 0 ? intersection(sets) : without(intersection(sets), ...excluded));

// ───────────────────────────── i pezzi ─────────────────────────────

type Piece = ChainPart<DomainState>;
type DomainSlip = Slip<DomainState>;

const text = (content: string): readonly SolutionStep[] => [{ text: content }];
const latexOf = (p: UPoly): string => toLatex(written(p));
const conditionOf = (set: RealSet): string => setToInequalityLatex(set);
const lead = (p: UPoly): number => (p[p.length - 1] as Rational).sign();
const isLinear = (p: UPoly): boolean => p.length === 2;
const zerosOf = (p: UPoly): Surd[] => (isLinear(p) ? [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))] : quadraticZeros(p));
const zeroExprs = (p: UPoly): Expr[] => zerosOf(p).map((zero) => surdToExpr(zero));
/** Vero per il polinomio x: la condizione x > 0 è già risolta. */
const isIdentity = (p: UPoly): boolean => latexOf(p) === "x";
/** «, cioè x ≤ 3 (…)»: la condizione di primo grado risolta; niente se il polinomio è già x. */
const solvedLinear = (p: UPoly, rel: SignRelation): string => (isIdentity(p) ? "" : `, cioè $${conditionOf(polySet(p, rel))}$${flipNote(p)}`);
/** x ≠ a e x ≠ b. */
const notEqual = (values: readonly Expr[]): string => values.map((value) => `$x \\ne ${toLatex(value)}$`).join(" e ");

/** Dividere per un coefficiente negativo senza invertire il verso (solo primo grado). */
const wrongDirection = (p: UPoly, rel: SignRelation): DomainSlip[] =>
  isLinear(p) && lead(p) < 0 ? [{ error: "DISEQ.VERSO_NON_INVERTITO", apply: (s) => withSet(s, rayOf(rel, zerosOf(p)[0] as Surd)), minor: true }] : [];

/** Perché il verso cambia, detto in breve. */
const flipNote = (p: UPoly): string => (lead(p) < 0 ? " (il coefficiente di $x$ è negativo: il verso si inverte)" : "");

/** Come si trovano gli zeri: x² = k, oppure il discriminante. */
function zerosNote(p: UPoly): string {
  const c = p[0] as Rational;
  if (c.isZero()) return " (raccogliendo $x$)";
  return isPure(p) ? ` (da $x^2 = ${toLatex(num(c.abs()))}$)` : ` (formula risolutiva, con $\\Delta = ${toLatex(num(discriminant(p)))}$)`;
}

/** Il segno di un trinomio, dopo la condizione che lo chiede: fuori dagli zeri o tra gli zeri. */
function trinomialPiece(p: UPoly): Piece {
  const outside = lead(p) > 0;
  return {
    skill: TRINOMIALS,
    apply: (s) => solvePending(s, (rel) => polySet(p, rel)),
    steps: (before, after) =>
      text(
        `**Il segno del trinomio.** Gli zeri di $${latexOf(p)}$ sono $${zeroExprs(p).map((z) => toLatex(z)).join("$ e $")}$${zerosNote(p)}. Il coefficiente di $x^2$ è ${outside ? "positivo: il trinomio è positivo **fuori** dagli zeri" : "negativo: il trinomio è positivo **tra** gli zeri"}. ${before.pending === ">" ? "Serve $> 0$, quindi gli zeri sono esclusi" : "Serve $\\ge 0$, quindi gli zeri sono compresi"}: $${conditionOf(after.sets[after.sets.length - 1] as RealSet)}$.`,
      ),
    slips: [
      { error: "DISEQ.SECONDO_GRADO", apply: (s) => (s.pending === null ? null : solvePending(s, (rel) => polySet(p, flipRelation(rel)))) },
      // x² > k letto x > √k (k − x² > 0 letto x < √k): lo zero negativo perso.
      { error: "ALG.RADICE_DEL_QUADRATO", apply: (s) => (isPure(p) ? solvePending(s, (rel) => rayOf(outside ? rel : flipRelation(rel), zerosOf(p)[1] as Surd)) : null) },
    ],
  };
}

/** Una radice quadrata con radicando algebrico: radicando ≥ 0, oppure > 0 se la radice sta al denominatore. */
function rootPieces(p: UPoly, inDenominator: boolean): Piece[] {
  const rel: SignRelation = inDenominator ? ">" : ">=";
  const reason = inDenominator
    ? `**La radice al denominatore.** Il radicando deve essere maggiore o uguale a zero, e la radice non può valere zero perché sta al denominatore: insieme, $${latexOf(p)} > 0$`
    : `**La radice.** È di indice pari: il radicando deve essere maggiore o uguale a zero, $${latexOf(p)} \\ge 0$`;
  // Chi dimentica la radice al denominatore ricorda comunque che il denominatore non si annulla.
  const forgotten = (s: DomainState): DomainState => withPending(inDenominator ? withExcluded(s, zeroExprs(p)) : s, null);
  const boundary = inDenominator ? "COND.DENOMINATORE" : "DISEQ.ESTREMI";
  const other: SignRelation = inDenominator ? ">=" : ">";
  if (isLinear(p)) {
    const solve = (r: SignRelation) => (s: DomainState): DomainState => withSet(s, polySet(p, r));
    return [
      {
        skill: ROOTS,
        apply: solve(rel),
        steps: () => text(`${reason}${solvedLinear(p, rel)}.`),
        slips: [{ error: "COND.RADICE_PARI", apply: forgotten, essential: true }, { error: boundary, apply: solve(other), essential: inDenominator }, ...wrongDirection(p, rel)],
      },
    ];
  }
  return [
    {
      skill: ROOTS,
      apply: (s) => withPending(s, rel),
      steps: () => text(`${reason}.`),
      slips: [{ error: "COND.RADICE_PARI", apply: forgotten, essential: true }, { error: boundary, apply: (s) => withPending(s, other), essential: inDenominator }],
    },
    trinomialPiece(p),
  ];
}

/** Un logaritmo: argomento > 0. `closedFirst` mette «≥ 0» prima di «dimenticato» tra le sbagliate. */
function logPieces(arg: Argument, closedFirst = false, name = "Il logaritmo"): Piece[] {
  const condition = `**${name}.** L'argomento deve essere **positivo** (zero escluso), $${toLatex(argumentExpr(arg))} > 0$`;
  if (arg.kind === "fraction") {
    const { a, b } = arg;
    const pole = num(b);
    return [
      {
        skill: LOGS,
        apply: (s) => withPending(s, ">"),
        steps: () => text(`${condition}. È una disequazione fratta: contiene già la condizione sul denominatore, $${latexOf(upoly(-b, 1))} \\ne 0$.`),
        slips: [
          { error: "COND.LOGARITMO", apply: (s) => withPending(withExcluded(s, [pole]), null), essential: true },
          { error: "COND.LOGARITMO", apply: (s) => withPending(s, ">="), minor: true },
        ],
      },
      {
        skill: FRACTIONS,
        apply: (s) => solvePending(s, (rel) => fractionSign(a, b, rel === ">=")),
        steps: (_, after) =>
          text(
            `**Il segno della frazione.** Il numeratore si annulla in $x = ${a}$ ed è positivo per $x > ${a}$; il denominatore si annulla in $x = ${b}$ ed è positivo per $x > ${b}$. Con la tabella dei segni, la frazione è positiva dove i due hanno lo stesso segno: $${conditionOf(after.sets[after.sets.length - 1] as RealSet)}$.`,
          ),
        // Moltiplicata per il denominatore: resta il segno del numeratore.
        slips: [{ error: "DISEQ.SEGNO_DENOMINATORE", apply: (s) => (s.pending === null ? null : solvePending(s, (rel) => rayOf(rel, a))), essential: true }],
      },
    ];
  }
  const p = arg.poly;
  if (isLinear(p)) {
    return [
      {
        skill: LOGS,
        apply: (s) => withSet(s, polySet(p, ">")),
        steps: () => text(`${condition}${solvedLinear(p, ">")}.`),
        slips: [
          { error: "COND.LOGARITMO", apply: (s) => s, essential: true, minor: closedFirst },
          { error: "COND.LOGARITMO", apply: (s) => withSet(s, polySet(p, ">=")), minor: !closedFirst },
          ...wrongDirection(p, ">"),
        ],
      },
    ];
  }
  return [
    {
      skill: LOGS,
      apply: (s) => withPending(s, ">"),
      steps: () => text(`${condition}.`),
      slips: [
        { error: "COND.LOGARITMO", apply: (s) => withPending(s, null), essential: true, minor: closedFirst },
        { error: "COND.LOGARITMO", apply: (s) => withPending(s, ">="), minor: !closedFirst },
      ],
    },
    trinomialPiece(p),
  ];
}

/** B = base^c: i valori in cui log B − c vale zero. */
const levelPoly = (base: Base, arg: UPoly, c: number): UPoly => upSub(arg, upoly(powerOfBase(base, c)));

/** Un denominatore log B − c, oppure x − pole: i valori che lo annullano si escludono. */
function denominatorPiece(bottom: Expr, zeros: readonly Expr[], explanation: string): Piece {
  return {
    skill: ROOTS,
    apply: (s) => withExcluded(s, zeros),
    steps: () => text(`**Il denominatore.** Non deve annullarsi, $${toLatex(bottom)} \\ne 0$${explanation}: ${notEqual(zeros)}.`),
    slips: [
      { error: "COND.DENOMINATORE", apply: (s) => s, essential: true },
      // x² ≠ k letto x ≠ √k: la soluzione negativa persa (solo se le due sono opposte).
      { error: "ALG.RADICE_DEL_QUADRATO", apply: (s) => (areOpposite(zeros) ? withExcluded(s, zeros.slice(1)) : null), minor: true },
    ],
  };
}

const areOpposite = (zeros: readonly Expr[]): boolean => {
  const [first, second] = zeros.map((zero) => surdAt(zero, "x", Surd.ZERO));
  return !!first && !!second && first.add(second).isZero();
};

function logDenominatorPiece(base: Base, arg: UPoly, c: number): Piece {
  const zeros = zeroExprs(levelPoly(base, arg, c));
  const [log, level] = [toLatex(logOf(base, written(arg))), toLatex(num(powerOfBase(base, c)))];
  // Un trinomio completo: si porta tutto a un membro prima di cercare gli zeri.
  const moved = isLinear(arg) || isPure(arg) ? "" : `, cioè $${latexOf(levelPoly(base, arg, c))} \\ne 0$`;
  const solved = isIdentity(arg) ? "" : `, quindi serve $${latexOf(arg)} \\ne ${level}$${moved}`;
  const why = c === 0 ? `. Un logaritmo vale $0$ solo quando l'argomento è $1$${solved}` : `, quindi $${log} \\ne ${c}$. Il logaritmo vale $${c}$ quando l'argomento è $${level}$${solved}`;
  return denominatorPiece(logMinus(base, arg, c), zeros, why);
}

/** Un logaritmo dentro una radice o dentro ln: prima il suo argomento, poi la condizione di fuori, poi la disequazione. */
function nestedPieces(model: Extract<Model, { form: "nested" }>): Piece[] {
  const { outer, base, arg, c } = model;
  const inner = toLatex(innerOf(model));
  const small = isSmallBase(base);
  const level = levelPoly(base, arg, c);
  const strict = outer !== "root";
  const rel: SignRelation = strict ? ">" : ">=";
  const zeros = zeroExprs(level);
  // Con la base tra 0 e 1: log B ⋛ c dà B ⋚ base^c. Con la base maggiore di 1: c − log B ⋛ 0 dà log B ⋚ c, quindi B ⋚ base^c.
  const solve = (r: SignRelation): RealSet => polySet(level, flipRelation(r));
  const outside: Piece = {
    skill: outer === "ln" ? LOGS : ROOTS,
    apply: (s) => withPending(s, rel),
    steps: () =>
      text(
        outer === "root"
          ? `**La radice.** Il radicando deve essere maggiore o uguale a zero: $${inner} \\ge 0$.`
          : outer === "rootDen"
            ? `**La radice al denominatore.** Il radicando deve essere maggiore o uguale a zero, e la radice non può valere zero perché sta al denominatore: insieme, $${inner} > 0$.`
            : `**Il logaritmo esterno.** Anche il suo argomento deve essere **positivo**: $${inner} > 0$.`,
      ),
    slips: [
      outer === "ln"
        ? { error: "COND.LOGARITMO", apply: (s) => withPending(s, null), essential: true }
        : { error: "COND.RADICE_PARI", apply: (s) => withPending(outer === "rootDen" ? withExcluded(s, zeros) : s, null), essential: true },
      { error: outer === "ln" ? "COND.LOGARITMO" : outer === "root" ? "DISEQ.ESTREMI" : "COND.DENOMINATORE", apply: (s) => withPending(s, strict ? ">=" : ">") },
    ],
  };
  const inequality: Piece = {
    skill: LOG_INEQUALITIES,
    apply: (s) => solvePending(s, solve),
    steps: (_, after) => {
      const log = toLatex(logOf(base, written(arg)));
      const value = toLatex(num(powerOfBase(base, c)));
      const [side, flipped] = [REL_LATEX[rel], REL_LATEX[flipRelation(rel)]];
      const start = small
        ? `$${log} ${side} ${c}$, cioè $${log} ${side} ${toLatex(logOf(base, num(powerOfBase(base, c))))}$. La base è tra $0$ e $1$, quindi il verso **si inverte**`
        : `$${log} ${flipped} ${c}$, cioè $${log} ${flipped} ${toLatex(logOf(base, num(powerOfBase(base, c))))}$. La base è maggiore di $1$, quindi il verso resta`;
      const solved = conditionOf(after.sets[after.sets.length - 1] as RealSet);
      return text(`**La disequazione con il logaritmo.** ${start}: $${latexOf(arg)} ${flipped} ${value}$${isIdentity(arg) ? "" : `, che dà $${solved}$`}.`);
    },
    slips: [
      {
        error: small ? "DISEQ.BASE_MINORE_DI_UNO" : "DISEQ.VERSO_NON_INVERTITO",
        apply: (s) => (s.pending === null ? null : solvePending(s, (r) => polySet(level, r))),
      },
    ],
  };
  return [...logPieces(poly(arg), model.closedFirst, outer === "ln" ? "Il logaritmo interno" : "Il logaritmo"), outside, inequality];
}

/** L'ultimo passaggio: tutte le condizioni insieme. È la strategia del composto, quindi senza abilità di base. */
const togetherPiece: Piece = {
  skill: null,
  apply: (s) => s,
  steps: (_, after) => {
    const lines = [...after.sets.map((set) => conditionOf(set)), ...(after.excluded.length === 0 ? [] : [after.excluded.map((value) => `x \\ne ${toLatex(value)}`).join(" \\land ")])];
    // Il dominio in riga, non a centro pagina: con quattro intervalli va a capo invece di uscire dallo schermo.
    return text(
      `**Tutte insieme.** Il dominio contiene gli $x$ che soddisfano **tutte** le condizioni: si fa l'intersezione.\n\n$$\\begin{cases} ${lines.join(" \\\\ ")} \\end{cases}$$\n\nQuindi $D = ${setToLatex(domainOfState(after))}$.`,
    );
  },
  slips: [{ error: "DISEQ.UNIONE_INTERSEZIONE", apply: (s) => (s.sets.length < 2 ? null : { ...s, sets: [s.sets.reduce(unite)] }), minor: true }],
};

/** La catena dell'esercizio: i pezzi, nell'ordine in cui si risolve. */
function chainOf(model: Model): Piece[] {
  switch (model.form) {
    case "sum":
      return [...rootPieces(model.root, false), ...logPieces(model.arg), togetherPiece];
    case "logOverRoot":
      return [...logPieces(model.arg), ...rootPieces(model.root, true), togetherPiece];
    case "logOverLinear":
      return [...logPieces(model.arg), denominatorPiece(written(upoly(-model.pole, 1)), [num(model.pole)], ""), togetherPiece];
    case "rootOverLog":
      return [...rootPieces(model.root, false), ...logPieces(poly(model.arg)), logDenominatorPiece(model.base, model.arg, model.c), togetherPiece];
    case "nested":
      return [...nestedPieces(model), togetherPiece];
  }
}

// ───────────────────────────── testo ─────────────────────────────

function hintsOf(model: Model): readonly [string, string] {
  const first = "Leggi la formula pezzo per pezzo: dove c'è una radice, dove un logaritmo, dove un denominatore? Ognuno pone la sua condizione.";
  switch (model.form) {
    case "sum":
      return [first, "Radicando $\\ge 0$ e argomento del logaritmo $> 0$. Risolvi le due condizioni una per volta, poi tieni gli $x$ che le soddisfano tutte e due."];
    case "logOverRoot":
      return [first, "La radice sta al denominatore: deve esistere e non valere zero. Che cosa chiede, allora, al radicando? Poi c'è l'argomento del logaritmo."];
    case "logOverLinear":
      return [first, "Argomento del logaritmo $> 0$ e denominatore $\\ne 0$, tutte e due insieme."];
    case "rootOverLog":
      return [first, "Le condizioni sono **tre**: radicando $\\ge 0$, argomento $> 0$ e denominatore $\\ne 0$. Per l'ultima: per quale argomento il logaritmo prende il valore che annulla il denominatore?"];
    case "nested":
      return ["Qui c'è un logaritmo dentro un'altra funzione. Quali condizioni pone quello di dentro, e quali la funzione di fuori?", `Parti da dentro: l'argomento di $${toLatex(logOf(model.base, written(model.arg)))}$ è positivo. Poi scrivi la condizione di fuori e, prima di passare agli argomenti, guarda se la base è maggiore o minore di $1$.`];
  }
}

/** Le sbagliate con due sviste che si possono mostrare: niente insieme vuoto, punti isolati o estremi scomodi. */
const isShowable = (set: SolutionSet): boolean => set.kind === "realset" && !isEmptySet(set) && !isolated(set) && cleanSurds(endpointsOf(set), 30, 1);

function draftOf(level: number, model: Model, { correct, wrong, steps, twice }: Composite<SolutionSet>): ExerciseDraft {
  const formula = `$f(x) = ${toLatex(functionOf(model))}$`;
  return {
    prompt: level === 4 ? `Il dominio di ${formula} è:` : `Trova il dominio di ${formula}.`,
    answer: { kind: "set", variable: "x", correct, wrong: level === 4 ? [...wrong, ...twice().filter((item) => isShowable(item.value))] : wrong },
    steps,
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Dalla formula del testo, senza passare dalla catena: definita nel punto ⇔ il punto sta nella risposta. */
function checks(exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const domain = answer.correct;
  const f = functionOf(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)).model);
  // Anche gli estremi delle risposte sbagliate: è lì che una condizione dimenticata si vede.
  const extra = answer.wrong.flatMap(({ value }) => (value.kind === "realset" ? endpointsOf(value) : []));
  return probePoints(domain, extra).every((value) => definedAt(f, "x", value) === inSet(domain, value));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A02",
  lesson: "V1.M15.L02",
  title: "Domini composti",
  levels: [2, 3, 4, 5],
  parts: [ROOTS, LOGS, TRINOMIALS, FRACTIONS, LOG_INEQUALITIES],
  errors: [
    "COND.RADICE_PARI", "COND.LOGARITMO", "COND.DENOMINATORE", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO",
    "ALG.RADICE_DEL_QUADRATO", "DISEQ.SEGNO_DENOMINATORE", "DISEQ.BASE_MINORE_DI_UNO", "DISEQ.UNIONE_INTERSEZIONE",
  ],
  limits: { maxInteger: 30, maxDenominator: 1 },
  generate: ({ level, rng }) => {
    const { model, composite } = buildModel(level, rng);
    return draftOf(level, model, composite);
  },
  verify: checks,
});
