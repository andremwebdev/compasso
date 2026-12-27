// V1.M06.A07.g1 — Disequazioni con un valore assoluto (risposta: insieme).
//
// Costruzione all'indietro: si sceglie prima il numero a (o l'espressione B(x)) e gli estremi della
// soluzione, poi l'espressione dentro le barre; al livello 3 il trinomio (x − h)² − k ha k − a e k + a
// quadrati, così gli zeri di A + a e A − a sono interi. La soluzione viene dal teorema V1.M06.T04 come
// nella lezione V1.M06.L07: |A| < a è il sistema −a < A < a, |A| > a è l'unione di A < −a e A > a; con
// a ≤ 0 si guarda solo il segno del valore assoluto; |A| < B(x) è −B < A < B.
//
// Livello 1: |px + q| ⋛ a con a > 0.
// Livello 2: il valore assoluto da isolare (|A| + c ⋛ d), il coefficiente di x negativo, a ≤ 0.
// Livello 3: un trinomio dentro le barre, la x anche fuori (|A| < B(x)), |A| ≤ 0 e |A| > 0.
// Livello 4 «TOL», con due condizioni da tenere insieme:
//   «due»      |A| ⋛ |B|, cioè (A − B)(A + B) ⋛ 0 (lezione V1.M06.L07, «due valori assoluti»);
//   «fascia»   a < |A| ≤ b: due disequazioni a sistema, la soluzione sono due intervalli;
//   «meno»     k − c·|A| ⋛ m: isolando |A| si divide per −c e il verso si inverte.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.VALORE_ASSOLUTO           lo schema sbagliato (dentro al posto di fuori, o il contrario) o una sola delle due parti;
//   DISEQ.UNIONE_INTERSEZIONE       le due parti unite invece che intersecate (minore), o intersecate invece che unite (maggiore);
//   ALG.VALORE_ASSOLUTO_NEGATIVO    |A| ⋛ a con a < 0 risolta come se a fosse positivo;
//   DISEQ.VERSO_NON_INVERTITO       dividendo per un coefficiente negativo il verso resta;
//   CALC.SEGNO_TRASPORTO            il numero portato dall'altra parte senza cambiare segno (isolando |A|, o nei tre membri);
//   DISEQ.SECONDO_GRADO             il segno di un trinomio scambiato;
//   DISEQ.ESTREMI                   gli estremi inclusi o esclusi al contrario;
//   ALG.VALORE_ASSOLUTO_CASO        (livello 4) le barre tolte e basta: A ⋛ B, oppure a < A ≤ b;
//   ALG.QUADRATO_BINOMIO            (livello 4) elevando |A| ⋛ |B| al quadrato, (px + q)² scritto p²x² + q².

import { defineGenerator, TOL_WRONG, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, upScale, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { systemToLatex } from "../../../motore/display";
import { abs, add, num, relation, sub, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setIntersection, setToInequalityLatex, setToLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { allReals, cleanSurds, emptySet, step, surdAt } from "../../comuni/equations";
import {
  agreesEverywhere, discriminant, flipRelation, inequalityHolds, inSet, otherStrictness, probePoints, polySet, quadraticZeros, RELATIONS, REL_LATEX, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";
import { times } from "../../comuni/writing";

const CODE = "V1.M06.A07.g1";
type Rng_ = GeneratorContext["rng"];

interface Model {
  /** L'espressione dentro le barre. */
  readonly inner: UPoly;
  /** Il secondo membro dopo aver isolato |A|: un numero a, oppure B(x) di primo grado. */
  readonly right: UPoly;
  readonly rel: SignRelation;
  /** Il numero sommato a |A| nel testo: |A| + c ⋛ a + c (0 se è già isolato). */
  readonly c: number;
  readonly tol?: Tol;
}

/** Le tre forme del livello 4. In «due» e «fascia» `right` è B oppure b; in «meno» `right` e `rel` sono già quelli di |A| isolato. */
type Tol =
  | { readonly kind: "two" }
  | { readonly kind: "band"; readonly low: number; readonly lowRel: "<" | "<=" }
  | { readonly kind: "minus"; readonly k: number; readonly factor: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const less = (rel: SignRelation): boolean => rel === "<" || rel === "<=";

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const p = rng.pick([1, 1, 2, 3]);
    const model = { inner: upoly(rng.intExcept(-7, 7), p), right: upoly(rng.int(1, 8)), rel: rng.pick(RELATIONS), c: 0 };
    if (acceptable(model, 3)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  const shape = rng.pick(["isolate", "isolate", "negative", "nonPositive"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    const q = rng.intExcept(-7, 7);
    let model: Model;
    switch (shape) {
      case "isolate":
        model = { inner: upoly(q, rng.pick([1, 2, 3])), right: upoly(rng.int(1, 7)), rel, c: rng.intExcept(-6, 6) };
        break;
      case "negative":
        // |q − px| con q > 0: il coefficiente di x è negativo.
        model = { inner: upoly(Math.abs(q), rng.pick([-1, -2, -3])), right: upoly(rng.int(1, 7)), rel, c: rng.pick([0, 0, rng.intExcept(-5, 5)]) };
        break;
      case "nonPositive":
        model = { inner: upoly(q, rng.pick([1, 2, 3])), right: upoly(rng.pick([-5, -4, -3, -2, -1])), rel, c: rng.pick([0, rng.intExcept(-5, 5)]) };
        break;
    }
    if (acceptable(model, 3)) return model;
  }
}

/** Le coppie (k, a) con k − a e k + a quadrati: (x − h)² − k ± a ha zeri interi. */
const SQUARE_PAIRS: readonly (readonly [number, number])[] = [[2, 2], [5, 4], [8, 8], [10, 6], [13, 12], [17, 8], [25, 16], [20, 16]];

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["trinomial", "trinomial", "outside", "outside", "zero"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    let model: Model;
    switch (shape) {
      case "trinomial": {
        const [k, a] = rng.pick(SQUARE_PAIRS);
        const h = rng.int(-3, 3);
        const inner = upSub(upMul(upoly(-h, 1), upoly(-h, 1)), upoly(k));
        model = { inner, right: upoly(a), rel, c: 0 };
        break;
      }
      case "outside": {
        // |px + q| < mx + n (oppure ≤): −B < A < B.
        const p = rng.pick([1, 1, 2, -1]);
        const m = rng.pick([1, 2, 3, -1, -2]);
        if (Math.abs(m) === Math.abs(p)) continue;
        const q = rng.intExcept(-6, 6);
        if (p < 0 && q < 0) continue;
        model = { inner: upoly(q, p), right: upoly(rng.int(-6, 6), m), rel: rng.pick(["<", "<="] as const), c: 0 };
        break;
      }
      case "zero": {
        // |A| ≤ 0 (solo dove A = 0) oppure |A| > 0 (dove A ≠ 0); a volte con un trinomio dentro.
        const inner = rng.bool() ? upoly(rng.intExcept(-7, 7), rng.pick([1, 2, 3])) : upMul(upoly(-rng.int(-4, 4), 1), upoly(-rng.int(-4, 4), 1));
        model = { inner, right: upoly(), rel: rng.pick(["<=", ">", "<=", ">", "<", ">="] as const), c: rng.pick([0, 0, rng.intExcept(-5, 5)]) };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

/** |px + q| ⋛ |rx + s|, con due punti in cui i due membri sono uguali (uno solo se |p| = |r|). */
function twoBars(rng: Rng_): Model | null {
  const [p, r] = [rng.pick([1, 1, 2, 3]), rng.pick([1, 1, 2, -1])];
  const [q, s] = [rng.int(-7, 7), rng.int(-7, 7)];
  // Un fattore comune a tutti e due i membri si semplificherebbe: |2x − 6| ⋛ |2x|.
  if ([p, q, r, s].every((value) => value % 2 === 0) || [p, q, r, s].every((value) => value % 3 === 0)) return null;
  if ((q === 0 && s === 0) || p * s === q * r || p * s === -q * r || (r < 0 && s <= 0)) return null;
  return { inner: upoly(q, p), right: upoly(s, r), rel: rng.pick(RELATIONS), c: 0, tol: { kind: "two" } };
}

/** a ⋖ |px + q| ⋖ b con 0 < a < b. */
function band(rng: Rng_): Model {
  const low = rng.int(1, 5);
  const p = rng.pick([1, 1, 2, -1]);
  const q = rng.intExcept(-6, 6, [0]);
  return { inner: upoly(p < 0 ? Math.abs(q) : q, p), right: upoly(low + rng.int(1, 5)), rel: rng.pick(["<", "<="] as const), c: 0, tol: { kind: "band", low, lowRel: rng.pick(["<", "<="] as const) } };
}

/** k − c·|px + q| ⋛ m: |A| ⋚ (k − m)/c. Con `beyond` quel numero è negativo: nessuna soluzione, oppure ogni x. */
function minusBars(rng: Rng_, beyond: boolean): Model {
  const factor = rng.pick([1, 1, 2, 3]);
  const m = rng.intExcept(-6, 6, [0]);
  const a = beyond ? -rng.int(1, 6) : rng.int(1, 6);
  return { inner: upoly(rng.intExcept(-6, 6, [0]), rng.pick([1, 1, 2])), right: upoly(a), rel: rng.pick(RELATIONS), c: 0, tol: { kind: "minus", k: m + factor * a, factor } };
}

/** Livello 4: la forma si sceglie una volta, poi si estraggono i numeri finché le sbagliate sono quattro. */
function buildLevel4(rng: Rng_): Model {
  const form = rng.pick(["two", "two", "band", "minus"] as const);
  // «Nessun valore» e «ogni valore reale» escono spesso tra le sbagliate: ogni tanto devono essere la giusta (docs/controllo, D01-06).
  const beyond = form === "minus" && rng.fork("oltre").bool(0.5);
  for (;;) {
    const model = form === "two" ? twoBars(rng) : form === "band" ? band(rng) : minusBars(rng, beyond);
    if (!model || (model.tol?.kind === "minus" && Math.abs(model.tol.k) > 20) || (model.tol?.kind === "minus" && model.tol.k === 0)) continue;
    if (acceptable(model, TOL_WRONG)) return model;
  }
}

/** Numeri piccoli, soluzione pulita e abbastanza risposte sbagliate diverse. */
function acceptable(model: Model, minimum: number): boolean {
  const correct = answerOf(model);
  return cleanSet(correct) && wrongAnswers(model, correct).length >= minimum;
}

function buildModel(level: number, rng: Rng_): Model {
  if (level === 4) return buildLevel4(rng);
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

/** Il verso per la parte «A ⋗ −B»: quello opposto al verso dato, con lo stesso uguale. */
const mirror = (rel: SignRelation): SignRelation => flipRelation(rel);

/** Le due parti: A ⋗ −B e A ⋖ B (minore), oppure A ⋖ −B e A ⋗ B (maggiore). */
function parts(inner: UPoly, right: UPoly, rel: SignRelation): readonly [RealSet, RealSet] {
  const lower = polySet(upAdd(inner, right), mirror(rel)); // A + B ⋗ 0, cioè A ⋗ −B (o A ⋖ −B)
  const upper = polySet(upSub(inner, right), rel); // A − B ⋖ 0, cioè A ⋖ B (o A ⋗ B)
  return [lower, upper];
}

function combine(rel: SignRelation, [lower, upper]: readonly [RealSet, RealSet]): RealSet {
  return (less(rel) ? setIntersection(lower, upper) : setUnion(lower, upper)) as RealSet;
}

/** A² − B², che con (A − B)(A + B) ha lo stesso segno di |A| − |B|. */
const squareDifference = (a: UPoly, b: UPoly): UPoly => upSub(upMul(a, a), upMul(b, b));
/** |A| ⋛ a con a numero positivo. */
const barsAgainst = (inner: UPoly, a: number | Rational, rel: SignRelation): RealSet => combine(rel, parts(inner, upoly(a), rel));

/** «fascia»: a ⋖ |A| ⋖ b, dai due sistemi. */
function bandSet(model: Model, tol: Extract<Tol, { kind: "band" }>, inner = model.inner, flipStrict = false): RealSet {
  const [lowRel, rel] = [flipRelation(tol.lowRel), model.rel].map((verse) => (flipStrict ? otherStrictness(verse) : verse)) as [SignRelation, SignRelation];
  return setIntersection(barsAgainst(inner, tol.low, lowRel), barsAgainst(inner, model.right[0] as Rational, rel)) as RealSet;
}

function answerOf(model: Model): RealSet {
  if (model.tol?.kind === "two") return polySet(squareDifference(model.inner, model.right), model.rel);
  if (model.tol?.kind === "band") return bandSet(model, model.tol);
  return combine(model.rel, parts(model.inner, model.right, model.rel));
}

/** Vero se gli estremi dell'insieme sono numeri piccoli. */
function cleanSet(set: RealSet): boolean {
  const ends = set.pieces.flatMap((piece) => [piece.lower, piece.upper]).filter((end): end is Expr => typeof end !== "string");
  return cleanSurds(ends.map((end) => surdAt(end, "x", Surd.ZERO) ?? Surd.from(1000)), 40, 12);
}

/** Vero se gli zeri di ax² + c sono numeri razionali o radici senza frazioni (2√2, non 4√10/5): le opzioni restano leggibili. */
const hasSimpleRoots = (p: UPoly): boolean => p.length < 3 || quadraticZeros(p).every((zero) => zero.isRational() || zero.terms.every(([, coefficient]) => coefficient.d === 1n));

/** Le risposte sbagliate del livello 4: prima le barre tolte e il verso, poi gli altri errori. */
function tolWrongs(model: Model, tol: Tol): WrongCandidate<SolutionSet>[] {
  const { inner, right, rel } = model;
  const both = (first: RealSet, second: RealSet, join: typeof setUnion): RealSet => join(first, second) as RealSet;
  const swappedSign = upoly((inner[0] ?? Rational.ZERO).neg(), inner[1] as Rational);
  switch (tol.kind) {
    case "two": {
      const difference = squareDifference(inner, right);
      const [minus, plus] = [polySet(upSub(inner, right), rel), polySet(upAdd(inner, right), rel)];
      const squareOnly = (p: UPoly): UPoly => upoly((p[0] ?? Rational.ZERO).mul(p[0] ?? Rational.ZERO), 0, (p[1] as Rational).mul(p[1] as Rational));
      const sloppy = upSub(squareOnly(inner), squareOnly(right));
      return [
        { error: "ALG.VALORE_ASSOLUTO_CASO", value: minus },
        // I due fattori messi a sistema (o uniti) invece della regola dei segni.
        { error: "DISEQ.UNIONE_INTERSEZIONE", value: both(minus, plus, less(rel) ? setIntersection : setUnion) },
        difference.length === 3 ? { error: "DISEQ.SECONDO_GRADO", value: polySet(upScale(difference, -1), rel) } : null,
        hasSimpleRoots(sloppy) ? { error: "ALG.QUADRATO_BINOMIO", value: polySet(sloppy, rel) } : null,
        { error: "DISEQ.ESTREMI", value: polySet(difference, otherStrictness(rel)) },
      ];
    }
    case "band": {
      const high = right[0] as Rational;
      const above = polySet(upSub(inner, upoly(tol.low)), flipRelation(tol.lowRel));
      const below = polySet(upSub(inner, upoly(high)), rel);
      const falling = (inner[1] as Rational).sign() < 0;
      return [
        { error: "ALG.VALORE_ASSOLUTO_CASO", value: both(above, below, setIntersection) },
        // a < |A| risolta come |A| < a.
        { error: "DISEQ.VALORE_ASSOLUTO", value: barsAgainst(inner, tol.low, tol.lowRel) },
        { error: "DISEQ.UNIONE_INTERSEZIONE", value: both(barsAgainst(inner, tol.low, flipRelation(tol.lowRel)), barsAgainst(inner, high, rel), setUnion) },
        falling ? null : { error: "CALC.SEGNO_TRASPORTO", value: bandSet(model, tol, swappedSign) },
        { error: "DISEQ.ESTREMI", value: bandSet(model, tol, inner, true) },
      ];
    }
    case "minus": {
      const a = right[0] as Rational;
      const m = tol.k - tol.factor * a.toInteger();
      // k passa a destra senza cambiare segno: −c|A| ⋛ m + k, quindi |A| ⋚ −(m + k)/c.
      const moved = Rational.of(-(m + tol.k), tol.factor);
      const [lower, upper] = parts(inner, right, rel);
      if (a.sign() < 0) {
        return [
          // Il numero negativo trattato come se fosse positivo.
          { error: "ALG.VALORE_ASSOLUTO_NEGATIVO", value: barsAgainst(inner, a.neg(), rel) },
          { error: "DISEQ.VERSO_NON_INVERTITO", value: less(rel) ? allReals : emptySet },
          { error: "ALG.VALORE_ASSOLUTO_CASO", value: upper },
          { error: "ALG.VALORE_ASSOLUTO_NEGATIVO", also: "DISEQ.VERSO_NON_INVERTITO", value: barsAgainst(inner, a.neg(), flipRelation(rel)) },
          { error: "ALG.VALORE_ASSOLUTO_NEGATIVO", also: "DISEQ.ESTREMI", value: barsAgainst(inner, a.neg(), otherStrictness(rel)) },
        ];
      }
      return [
        // Dividendo per −c il verso resta.
        { error: "DISEQ.VERSO_NON_INVERTITO", value: barsAgainst(inner, a, flipRelation(rel)) },
        { error: "CALC.SEGNO_TRASPORTO", value: moved.sign() > 0 ? barsAgainst(inner, moved, rel) : less(rel) ? emptySet : allReals },
        { error: "ALG.VALORE_ASSOLUTO_CASO", value: upper },
        { error: "DISEQ.UNIONE_INTERSEZIONE", value: both(lower, upper, less(rel) ? setUnion : setIntersection) },
        { error: "CALC.SEGNO_TRASPORTO", value: barsAgainst(swappedSign, a, rel) },
        { error: "DISEQ.ESTREMI", value: barsAgainst(inner, a, otherStrictness(rel)) },
      ];
    }
  }
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { inner, right, rel } = model;
  if (model.tol) return distinctWrongSets(correct, tolWrongs(model, model.tol).map((candidate) => (candidate && cleanSet(candidate.value as RealSet) ? candidate : null)));
  const [lower, upper] = parts(inner, right, rel);
  const constant = right.length <= 1;
  const a = right[0] ?? Rational.ZERO;

  // Lo schema dell'altro verso: dentro al posto di fuori (o il contrario), con lo stesso uguale.
  const otherScheme = combine(flipRelation(rel), parts(inner, right, flipRelation(rel)));
  // Una parte sola: A ⋖ a (oppure A ⋗ a), senza l'altra.
  const onlyOne = upper;
  // Le due parti combinate al contrario.
  const combined = (less(rel) ? setUnion(lower, upper) : setIntersection(lower, upper)) as RealSet;
  // a < 0 trattato come positivo.
  const negativeIgnored = constant && a.sign() < 0 ? combine(rel, parts(inner, upoly(a.neg()), rel)) : null;
  // Dividendo per il coefficiente negativo di x (A di primo grado) il verso resta: si risolve con −A.
  const falling = inner.length === 2 && (inner[1] as Rational).sign() < 0;
  const notFlipped = falling ? combine(rel, notFlippedParts(model)) : null;
  // Isolando |A| il numero passa senza cambiare segno: a + 2c al posto di a.
  const moved = model.c !== 0 ? combine(rel, parts(inner, upAdd(right, upoly(2 * model.c)), rel)) : null;
  // Nei tre membri, il termine noto di A sommato invece che sottratto (A di primo grado, a > 0).
  const q = inner[0] ?? Rational.ZERO;
  const threeMembers = constant && a.sign() > 0 && inner.length === 2 && !q.isZero() ? combine(rel, parts(upoly(q.neg(), inner[1] as Rational), right, rel)) : null;
  // Il segno di un trinomio scambiato nelle due parti.
  const trinomial = inner.length === 3 && [upAdd(inner, right), upSub(inner, right)].some((p) => p.length === 3 && discriminant(p).sign() > 0);
  const swapped = trinomial
    ? combine(rel, [polySet(upScale(upAdd(inner, right), -1), mirror(rel)), polySet(upScale(upSub(inner, right), -1), rel)])
    : null;
  // Gli estremi al contrario.
  const endpoints = combine(otherStrictness(rel), parts(inner, right, otherStrictness(rel)));

  const candidates: WrongCandidate<SolutionSet>[] = [
    negativeIgnored && { error: "ALG.VALORE_ASSOLUTO_NEGATIVO", value: negativeIgnored },
    { error: "DISEQ.VALORE_ASSOLUTO", value: otherScheme },
    notFlipped && { error: "DISEQ.VERSO_NON_INVERTITO", value: notFlipped },
    moved && { error: "CALC.SEGNO_TRASPORTO", value: moved },
    { error: "DISEQ.UNIONE_INTERSEZIONE", value: combined },
    swapped && { error: "DISEQ.SECONDO_GRADO", value: swapped },
    { error: "DISEQ.VALORE_ASSOLUTO", value: onlyOne },
    threeMembers && { error: "CALC.SEGNO_TRASPORTO", value: threeMembers },
    { error: "DISEQ.ESTREMI", value: endpoints },
  ];
  return distinctWrongSets(correct, candidates.map((candidate) => (candidate && candidate.value.kind === "realset" && cleanSet(candidate.value) ? candidate : null)));
}

/** Le due parti risolte dividendo per il coefficiente negativo senza invertire il verso. */
function notFlippedParts(model: Model): readonly [RealSet, RealSet] {
  const { inner, right, rel } = model;
  // A ⋗ −a con A = px + q, p < 0: x ⋗ (−a − q)/p senza invertire; A ⋖ a: x ⋖ (a − q)/p.
  const p = inner[1] as Rational;
  const q = inner[0] ?? Rational.ZERO;
  const a = right[0] ?? Rational.ZERO;
  const ray = (verse: SignRelation, value: Rational): RealSet => polySet(upoly(value.neg(), 1), verse);
  if (right.length > 1) return parts(inner, right, rel);
  return [ray(mirror(rel), a.neg().sub(q).div(p)), ray(rel, a.sub(q).div(p))];
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const show = (p: UPoly): Expr => (p.length === 0 ? num(0) : upolyToExpr(p));
/** Dentro le barre, q − px si scrive con il numero davanti: |5 − 2x|. */
function innerExpr(p: UPoly): Expr {
  if (p.length === 2 && (p[1] as Rational).sign() < 0 && (p[0] ?? Rational.ZERO).sign() > 0) {
    return sub(num(p[0] as Rational), show(upoly(0, (p[1] as Rational).neg())));
  }
  return show(p);
}
const bars = (model: Model): Expr => abs(innerExpr(model.inner));

function shownLeft(model: Model): Expr {
  if (model.c === 0) return bars(model);
  return model.c > 0 ? add(bars(model), num(model.c)) : sub(bars(model), num(-model.c));
}
const shownRight = (model: Model): Expr => show(upAdd(model.right, upoly(model.c)));

/** Un insieme a parole. */
const words = (set: RealSet): string =>
  set.pieces.length === 0 ? "nessun $x$" : setToLatex(set) === "\\mathbb{R}" ? "ogni $x$" : `$${setToInequalityLatex(set)}$`;

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const { inner, right, rel } = model;
  const result: SolutionStep[] = [];
  const A = toLatex(innerExpr(inner));
  const B = toLatex(show(right));
  const barsLatex = toLatex(bars(model));
  const constant = right.length <= 1;
  const a = right[0] ?? Rational.ZERO;

  if (model.c !== 0) result.push(step(`**Passo 1.** Isola il valore assoluto: porta $${toLatex(num(model.c))}$ dall'altra parte, cambiando segno.`, `${barsLatex} ${REL_LATEX[rel]} ${B}`));

  const first = model.c !== 0 ? "**Passo 2.**" : "**Passo 1.**";
  const next = model.c !== 0 ? ["**Passo 3.**", "**Passo 4.**"] : ["**Passo 2.**", "**Passo 3.**"];
  if (constant && (a.sign() < 0 || (a.isZero() && (rel === "<" || rel === ">=")))) {
    // Un valore assoluto non è mai negativo.
    const always = !less(rel);
    result.push(step(`${first} Il numero a destra non è positivo, e un valore assoluto è sempre maggiore o uguale a zero: $${barsLatex} ${REL_LATEX[rel]} ${B}$ è ${always ? "vera per ogni $x$" : "falsa per ogni $x$"}.`, `S = ${setToLatex(correct)}`));
    return result;
  }
  if (constant && a.isZero()) {
    const text = rel === "<="
      ? `${first} Un valore assoluto non è mai negativo: $${barsLatex} \\le 0$ vale solo dove vale $0$, cioè dove $${A} = 0$.`
      : `${first} Un valore assoluto non è mai negativo: $${barsLatex} > 0$ vale dove non vale $0$, cioè dove $${A} \\ne 0$.`;
    result.push(step(text, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
    return result;
  }
  const [lower, upper] = parts(inner, right, rel);
  // Con un trinomio dentro, le due disequazioni si scrivono in forma normale prima di risolverle.
  const normalOf = (p: UPoly, verse: SignRelation): string => (inner.length === 3 ? `, cioè $${toLatex(relation(show(p), verse, 0))}$,` : "");
  const firstNormal = normalOf(upAdd(inner, right), mirror(rel));
  const secondNormal = normalOf(upSub(inner, right), rel);
  const minus = constant ? toLatex(num(a.neg())) : `-\\left(${B}\\right)`;
  const lowRel = REL_LATEX[mirror(rel)];
  if (less(rel)) {
    const kind = constant ? `del tipo $|A| ${REL_LATEX[rel]} a$ con $a = ${B} > 0$` : `del tipo $|A| ${REL_LATEX[rel]} B(x)$`;
    result.push(step(`${first} È ${kind}: equivale alla doppia disuguaglianza $${minus} ${REL_LATEX[rel]} ${A} ${REL_LATEX[rel]} ${B}$, cioè al sistema`, systemToLatex([`${A} ${lowRel} ${minus}`, `${A} ${REL_LATEX[rel]} ${B}`])));
    result.push(step(`${next[0]} La prima${firstNormal} dà ${words(lower)}; la seconda${secondNormal} dà ${words(upper)}. Le soluzioni si **intersecano**.`));
  } else {
    result.push(step(`${first} È del tipo $|A| ${REL_LATEX[rel]} a$ con $a = ${B} > 0$: equivale a $${A} ${lowRel} ${minus} \\lor ${A} ${REL_LATEX[rel]} ${B}$, due disequazioni le cui soluzioni si **uniscono**.`));
    result.push(step(`${next[0]} La prima${firstNormal} dà ${words(lower)}; la seconda${secondNormal} dà ${words(upper)}.`));
  }
  result.push(step(`${next[1]} ${less(rel) ? "Intersecando" : "Unendo"}:`, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

/** Il testo del livello 4, senza i dollari. */
function tolLatex(model: Model, tol: Tol): string {
  const [A, rel] = [toLatex(bars(model)), REL_LATEX[model.rel]];
  switch (tol.kind) {
    case "two":
      return `${A} ${rel} ${toLatex(abs(innerExpr(model.right)))}`;
    case "band":
      return `${tol.low} ${REL_LATEX[tol.lowRel]} ${A} ${rel} ${toLatex(show(model.right))}`;
    case "minus": {
      const { left, right, rel: verse } = minusSides(model, tol);
      return `${toLatex(left)} ${REL_LATEX[verse]} ${toLatex(right)}`;
    }
  }
}

/** I due membri di k − c·|A| ⋛ m. */
function minusSides(model: Model, tol: Extract<Tol, { kind: "minus" }>): { readonly left: Expr; readonly right: Expr; readonly rel: SignRelation } {
  const m = tol.k - tol.factor * (model.right[0] as Rational).toInteger();
  return { left: sub(num(tol.k), times(tol.factor, bars(model))), right: num(m), rel: flipRelation(model.rel) };
}

function tolSteps(model: Model, tol: Tol, correct: RealSet): SolutionStep[] {
  const { inner, right, rel } = model;
  const [A, barsLatex, r] = [toLatex(innerExpr(inner)), toLatex(bars(model)), REL_LATEX[rel]];
  // Due formule, una sotto l'altra: in fila con i due intervalli uscirebbero dallo schermo del telefono.
  const result = `${setToInequalityLatex(correct)}$$\n\n$$S = ${setToLatex(correct)}`;
  switch (tol.kind) {
    case "two": {
      const B = toLatex(innerExpr(right));
      const [difference, total, product] = [upSub(inner, right), upAdd(inner, right), squareDifference(inner, right)];
      const zeros = quadraticOrLinearZeros(product);
      // Con il coefficiente direttore negativo si cambia segno a tutto, e il verso si inverte.
      const negative = (product[product.length - 1] as Rational).sign() < 0;
      const normal = toLatex(relation(show(negative ? upScale(product, -1) : product), negative ? flipRelation(rel) : rel, 0));
      const squared = (latex: string): string => (latex === "x" ? "x^{2}" : `\\left(${latex}\\right)^{2}`);
      const factored = (p: UPoly): string => (p.length === 1 ? toLatex(show(p)) : `\\left(${toLatex(show(p))}\\right)`);
      return [
        step("**Passo 1.** I due membri non sono mai negativi: elevando al quadrato l'ordine si conserva, e i valori assoluti spariscono.", `${squared(A)} ${r} ${squared(B)}`),
        { text: `${step(`**Passo 2.** Porta tutto a sinistra: è una differenza di quadrati, $(A - B)(A + B)$, con $A - B = ${toLatex(show(difference))}$ e $A + B = ${toLatex(show(total))}$.`, `${factored(difference)}${difference.length === 1 ? " \\cdot " : ""}${factored(total)} ${r} 0`).text}\n\n${step("Sviluppando:", normal).text}` },
        step(`**Passo 3.** ${zeros.length === 2 ? `Gli zeri sono $${toLatex(num(zeros[0] as Rational))}$ e $${toLatex(num(zeros[1] as Rational))}$: è il segno di un trinomio.` : `I termini con $x^2$ si cancellano: resta una disequazione di primo grado, con lo zero in $${toLatex(num(zeros[0] as Rational))}$.`}`, result),
      ];
    }
    case "band": {
      const high = toLatex(show(right));
      const [above, below] = [barsAgainst(inner, tol.low, flipRelation(tol.lowRel)), barsAgainst(inner, right[0] as Rational, rel)];
      const aboveRel = REL_LATEX[flipRelation(tol.lowRel)];
      return [
        step("**Passo 1.** È una doppia disuguaglianza: due disequazioni che devono valere insieme.", systemToLatex([`${barsLatex} ${aboveRel} ${tol.low}`, `${barsLatex} ${r} ${high}`])),
        step(`**Passo 2.** La prima è del tipo «maggiore», due semirette: $${A} ${REL_LATEX[tol.lowRel]} ${-tol.low} \\lor ${A} ${aboveRel} ${tol.low}$ dà ${words(above)}. La seconda è del tipo «minore», un intervallo: $-${high} ${r} ${A} ${r} ${high}$ dà ${words(below)}.`),
        step("**Passo 3.** È un sistema: le soluzioni si **intersecano**.", result),
      ];
    }
    case "minus": {
      const { left, right: m, rel: verse } = minusSides(model, tol);
      const a = toLatex(show(right));
      const [lower, upper] = parts(inner, right, rel);
      const moved = `${toLatex(times(-tol.factor, bars(model)))} ${REL_LATEX[verse]} ${toLatex(num(-tol.factor * (right[0] as Rational).toInteger()))}`;
      const isolate = step(`**Passo 1.** Isola il valore assoluto in $${toLatex(left)} ${REL_LATEX[verse]} ${toLatex(m)}$: porta $${tol.k}$ a destra cambiando segno, poi dividi per $${-tol.factor}$, che è negativo: il verso **si inverte**.`, `${moved} \\quad\\Longrightarrow\\quad ${barsLatex} ${r} ${a}`);
      if ((right[0] as Rational).sign() < 0) {
        return [
          isolate,
          step(`**Passo 2.** A destra c'è un numero negativo, e un valore assoluto è sempre maggiore o uguale a zero: $${barsLatex} ${r} ${a}$ è ${less(rel) ? "falsa per ogni $x$" : "vera per ogni $x$"}. Lo schema con $-${toLatex(num((right[0] as Rational).neg()))}$ e $${toLatex(num((right[0] as Rational).neg()))}$ vale solo se il numero a destra è positivo.`, `S = ${setToLatex(correct)}`),
        ];
      }
      return [
        isolate,
        less(rel)
          ? step(`**Passo 2.** È del tipo «minore»: $-${a} ${r} ${A} ${r} ${a}$, un sistema. La prima dà ${words(lower)}, la seconda ${words(upper)}; si **intersecano**.`)
          : step(`**Passo 2.** È del tipo «maggiore»: $${A} ${REL_LATEX[mirror(rel)]} -${a} \\lor ${A} ${r} ${a}$. La prima dà ${words(lower)}, la seconda ${words(upper)}; si **uniscono**.`),
        step("**Passo 3.** Quindi:", result),
      ];
    }
  }
}

/** Gli zeri razionali di un polinomio di primo o secondo grado. */
const quadraticOrLinearZeros = (p: UPoly): Rational[] => (p.length === 2 ? [(p[0] as Rational).neg().div(p[1] as Rational)] : quadraticZeros(p).map((zero) => zero.toRational()));

const TOL_HINTS: Readonly<Record<Tol["kind"], readonly [string, string]>> = {
  two: ["Tutti e due i membri sono maggiori o uguali a zero: quale operazione toglie i valori assoluti senza cambiare l'ordine?", "Eleva al quadrato e porta tutto a sinistra: $A^2 - B^2 = (A - B)(A + B)$. Togliere le barre e basta fa perdere dei casi."],
  band: ["Sono due disequazioni insieme: quali sono, prese una alla volta?", "Risolvi $|A| > a$ (due semirette) e $|A| < b$ (un intervallo), poi intersecale: la soluzione può essere fatta di due pezzi."],
  minus: ["Il valore assoluto ha un segno meno davanti: che cosa succede al verso quando lo isoli?", "Porta il numero dall'altra parte, dividi per il coefficiente negativo invertendo il verso, e solo allora scegli lo schema: con $a > 0$, $|A| < a$ è un sistema e $|A| > a$ un'unione. Prima guarda il segno del numero rimasto a destra."],
};

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  if (model.tol) {
    return {
      prompt: `L'insieme delle soluzioni di $${tolLatex(model, model.tol)}$ è:`,
      answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
      steps: tolSteps(model, model.tol, correct),
      hints: TOL_HINTS[model.tol.kind],
    };
  }
  return {
    prompt: `Risolvi la disequazione $${toLatex(shownLeft(model))} ${REL_LATEX[model.rel]} ${toLatex(shownRight(model))}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: steps(model, correct),
    hints: [
      "C'è un valore assoluto: un valore assoluto non è mai negativo, e $|A| < a$ e $|A| > a$ si risolvono in due modi diversi. Quale dei due casi è questo?",
      `${model.c !== 0 ? "Isola prima il valore assoluto. " : ""}Con $a > 0$: $|A| < a$ è il sistema $-a < A < a$ (intersezione); $|A| > a$ è $A < -a \\lor A > a$ (unione). Se il numero a destra non è positivo, basta il segno del valore assoluto.`,
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A07",
  lesson: "V1.M06.L07",
  title: "Disequazioni con valore assoluto",
  levels: [1, 2, 3, 4],
  errors: [
    "DISEQ.VALORE_ASSOLUTO", "DISEQ.UNIONE_INTERSEZIONE", "ALG.VALORE_ASSOLUTO_NEGATIVO", "DISEQ.VERSO_NON_INVERTITO", "CALC.SEGNO_TRASPORTO",
    "DISEQ.SECONDO_GRADO", "DISEQ.ESTREMI", "ALG.VALORE_ASSOLUTO_CASO", "ALG.QUADRATO_BINOMIO",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: la disequazione con il valore assoluto si prova in tanti punti, con conti esatti.
    const zerosOf = (p: UPoly): Surd[] => (p.length === 2 ? [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))] : p.length === 3 ? quadraticZeros(p) : []);
    const extra = [...zerosOf(model.inner), ...zerosOf(upAdd(model.inner, model.right)), ...zerosOf(upSub(model.inner, model.right))];
    const set = answer.correct;
    if (model.tol?.kind === "two") return agreesEverywhere(bars(model), abs(innerExpr(model.right)), model.rel, set, extra);
    if (model.tol?.kind === "minus") {
      const { left, right, rel } = minusSides(model, model.tol);
      return agreesEverywhere(left, right, rel, set, extra);
    }
    if (model.tol?.kind === "band") {
      const { low, lowRel } = model.tol;
      return probePoints(set, extra).every((value) => (inequalityHolds(num(low), bars(model), lowRel, value) && inequalityHolds(bars(model), show(model.right), model.rel, value)) === inSet(set, value));
    }
    return agreesEverywhere(shownLeft(model), shownRight(model), model.rel, set, extra);
  },
});
