// V1.M06.A01.g1 — Disequazioni di primo grado, soluzione come intervallo (risposta: insieme).
//
// Costruzione all'indietro, come V1.M05.A01.g1: si sceglie prima l'estremo della soluzione (oppure il
// caso in cui la x sparisce), poi i termini dei due membri; l'ultimo numero si ricava perché i due
// membri siano uguali proprio nell'estremo scelto. Ogni membro è un elenco di termini c·(px + q)/d:
// così si rifanno i conti anche sbagliando, un errore alla volta, e i passaggi seguono i quattro
// passi della lezione V1.M06.L01 (sviluppa, porta, riduci, dividi guardando il segno).
//
// Livello 1: ax + b ⋛ cx + d, oppure a(x + p) ⋛ cx + d; il coefficiente finale è positivo o negativo.
// Livello 2: un meno davanti a una parentesi, due parentesi, oppure due frazioni e un numero.
// Livello 3: la x sparisce (0·x ⋛ b: S = ℝ o S = ∅, anche con le frazioni e con 0 ≤ 0 o 0 < 0),
//            frazioni in tutti e due i membri con estremo frazionario.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.VERSO_NON_INVERTITO       dividendo per un coefficiente negativo il verso resta;
//   DISEQ.ESTREMI                   l'estremo incluso con < o >, escluso con ≤ o ≥;
//   CALC.SEGNO_TRASPORTO            i termini con la x del secondo membro, o i numeri del primo, passano senza cambiare segno;
//   CALC.MENO_PARENTESI             −c(px + q) diventa −cpx + cq: cambia segno solo il primo termine;
//   ALG.TERMINE_SENZA_DENOMINATORE  togliendo i denominatori, i termini senza frazione non si moltiplicano per il mcm;
//   ALG.COEFFICIENTE_INVERTITO      da ax < b si scrive x < a/b;
//   ALG.ZERO_PER_X                  da 0·x < b si scrive x < b.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, div, mul, neg, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setToInequalityLatex, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { isClean, monomial, step } from "../../comuni/equations";
import {
  agreesEverywhere, constantTruth, flipRelation, isStrict, otherStrictness, RELATIONS, REL_LATEX, rayOf, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M06.A01.g1";
type Rng_ = GeneratorContext["rng"];

/** Un termine c·(px + q)/d. Con `paren` falso il termine è un monomio solo (p = 0 oppure q = 0). */
interface Term {
  readonly c: number;
  readonly p: number;
  readonly q: number;
  readonly d: number;
  readonly paren: boolean;
}

interface Model {
  readonly left: readonly Term[];
  readonly right: readonly Term[];
  readonly rel: SignRelation;
  /** Vero se una frazione del testo si può semplificare (succede solo quando la x sparisce). */
  readonly reducible?: boolean;
}

/** Il valore lineare A·x + B, con numeri esatti. */
interface Linear {
  readonly a: Rational;
  readonly b: Rational;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const xTerm = (k: number): Term => ({ c: 1, p: k, q: 0, d: 1, paren: false });
const constTerm = (k: number): Term => ({ c: 1, p: 0, q: k, d: 1, paren: false });
const paren = (c: number, p: number, q: number): Term => ({ c, p, q, d: 1, paren: true });
const fraction = (sign: number, p: number, q: number, d: number): Term => ({ c: sign, p, q, d, paren: true });

const termValue = (t: Term): Linear => ({ a: Rational.of(t.c * t.p, t.d), b: Rational.of(t.c * t.q, t.d) });
const sum = (values: readonly Linear[]): Linear =>
  values.reduce((acc, v) => ({ a: acc.a.add(v.a), b: acc.b.add(v.b) }), { a: Rational.ZERO, b: Rational.ZERO });
const sideValue = (side: readonly Term[]): Linear => sum(side.map(termValue));
const at = (v: Linear, value: Rational): Rational => v.a.mul(value).add(v.b);

/** L'ultimo termine numerico del secondo membro che rende uguali i due membri per x = s (l'estremo). */
function closeWith(left: readonly Term[], right: readonly Term[], s: number, rel: SignRelation): Model {
  const missing = at(sideValue(left), Rational.of(s)).sub(at(sideValue(right), Rational.of(s)));
  return { left, right: missing.isZero() ? right : [...right, constTerm(missing.toInteger())], rel };
}

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const s = rng.int(-8, 8);
    const rel = rng.pick(RELATIONS);
    const shape = rng.pick(["sides", "sides", "paren"] as const);
    let model: Model;
    if (shape === "sides") {
      const [a, c] = rng.sample([-3, -2, 2, 3, 4, 5, 6, 7], 2) as [number, number];
      model = closeWith([xTerm(a), constTerm(rng.intExcept(-9, 9))], [xTerm(c)], s, rel);
    } else {
      const a = rng.int(2, 5);
      const c = rng.pick([1, 2, 3, 4, 5, 6, 7].filter((value) => value !== a));
      model = closeWith([paren(a, 1, rng.intExcept(-6, 6))], [xTerm(c)], s, rel);
    }
    if (acceptable(model)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const s = rng.int(-7, 7);
    const rel = rng.pick(RELATIONS);
    const shape = rng.pick(["minus", "minus", "twoParen", "fractions", "fractions"] as const);
    let model: Model;
    switch (shape) {
      case "minus": {
        // ax − c(px + q) ⋛ rx + k
        const a = rng.int(2, 7);
        const c = rng.pick([1, 1, 2, 3]);
        const p = rng.int(1, 3);
        const r = rng.intExcept(-4, 5, [0, a - c * p]);
        model = closeWith([xTerm(a), paren(-c, p, rng.intExcept(-6, 6))], [xTerm(r)], s, rel);
        break;
      }
      case "twoParen": {
        // a(x + p) + k ⋛ c(x + q) + h
        const [a, c] = rng.sample([-3, -2, 2, 3, 4, 5], 2) as [number, number];
        model = closeWith([paren(a, 1, rng.intExcept(-5, 5)), constTerm(rng.intExcept(-6, 6))], [paren(c, 1, rng.intExcept(-5, 5))], s, rel);
        break;
      }
      case "fractions": {
        // (px + q)/m ∓ (x + h)/n ⋛ k, con k intero: i due quozienti sono interi in x = s.
        const [m, n] = rng.sample([2, 3, 4, 5, 6], 2) as [number, number];
        const sign = rng.pick([-1, -1, 1]);
        const p1 = rng.pick([1, 1, 2]);
        const q1 = m * rng.int(-3, 3) - p1 * s;
        const q2 = n * rng.int(-3, 3) - s;
        model = closeWith([fraction(1, p1, q1, m), fraction(sign, 1, q2, n)], [], s, rel);
        break;
      }
    }
    if (acceptable(model)) return model;
  }
}

function buildLevel3(rng: Rng_): Model {
  // La forma si sceglie una volta sola: le estrazioni scartate si ripetono dentro la forma, così
  // le forme che si scartano più spesso (le frazioni) pesano quanto dice l'elenco.
  const shape = rng.pick(["vanish", "vanishFractions", "bothFractions", "bothFractions"] as const);
  for (;;) {
    const rel = rng.pick(RELATIONS);
    let model: Model;
    if (shape === "vanish") {
      // a(x + p) − c(rx + q) ⋛ (a − cr)x + k: i termini con la x si cancellano e resta 0·x ⋛ numero.
      const a = rng.int(2, 6);
      const c = rng.pick([1, 1, 2, 3]);
      const r = rng.int(1, 3);
      const p = rng.intExcept(-5, 5);
      const q = rng.intExcept(-6, 6);
      const free = a * p - c * q;
      const k = free + rng.intExcept(-5, 5);
      if (a - c * r === 0) continue;
      model = { left: [paren(a, 1, p), paren(-c, r, q)], right: [xTerm(a - c * r), constTerm(k)], rel };
    } else if (shape === "vanishFractions") {
      // (px + q)/m − (rx + h)/n ⋛ Ax + k con p/m − r/n = A: i termini con la x si cancellano.
      // A volte k è proprio il numero che resta: 0 ≤ 0 è vera per ogni x, 0 < 0 per nessuno.
      const [m, n] = rng.sample([2, 3, 4, 6], 2) as [number, number];
      const r = rng.pick([1, 1, 2, 3]);
      const a = rng.pick([1, 1, 2]);
      if ((m * (a * n + r)) % n !== 0) continue;
      const p = (m * (a * n + r)) / n;
      const q = rng.intExcept(-7, 7);
      const h = rng.intExcept(-7, 7);
      const free = Rational.of(q, m).sub(Rational.of(h, n));
      const equal = rng.bool(0.3);
      if (free.isZero() || (equal && !free.isInteger())) continue;
      const k = equal ? free.toInteger() : Math.round(free.toNumber()) + rng.intExcept(-3, 3);
      if (!equal && free.eq(k)) continue;
      if (gcd(gcd(p, Math.abs(q)), m) > 1 && gcd(gcd(r, Math.abs(h)), n) > 1) continue;
      model = { left: [fraction(1, p, q, m), fraction(-1, r, h, n)], right: k === 0 ? [xTerm(a)] : [xTerm(a), constTerm(k)], rel, reducible: true };
    } else {
      // (px + q)/m ∓ (x + h)/n ⋛ x/l + k con estremo frazionario (denominatore 2, 3 o 4).
      const [m, n] = rng.sample([2, 3, 4, 6], 2) as [number, number];
      const l = rng.pick([2, 3, 4, 6].filter((value) => value !== m && value !== n));
      const left = [fraction(1, rng.pick([1, 2, 3]), rng.intExcept(-5, 5), m), fraction(rng.pick([-1, 1]), 1, rng.intExcept(-5, 5), n)];
      const right = [fraction(rng.pick([-1, 1]), 1, 0, l)];
      const s = Rational.of(rng.intExcept(-9, 9), rng.pick([2, 3, 4]));
      const missing = at(sideValue(left), s).sub(at(sideValue(right), s));
      if (!missing.isInteger() || missing.abs().cmp(9) > 0) continue;
      model = { left, right: missing.isZero() ? right : [...right, constTerm(missing.toInteger())], rel };
      if (reduce(model).a.isZero()) continue;
    }
    if (acceptable(model)) return model;
  }
}

/** Un modello va bene se i numeri sono piccoli e restano almeno tre risposte sbagliate diverse. */
function acceptable(model: Model): boolean {
  const all = [...model.left, ...model.right];
  if (all.some((t) => Math.abs(t.q) > 30 || (t.paren && t.p === 0))) return false;
  if (!model.reducible && all.some((t) => t.d > 1 && gcd(gcd(Math.abs(t.p), Math.abs(t.q)), t.d) > 1)) return false;
  if (model.right.length === 0 && model.left.length === 0) return false;
  return wrongAnswers(model, answerOf(model)).length >= 3;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

/** A₁x + B₁ ⋛ A₂x + B₂ ridotta: a·x ⋛ b. */
const reduceSides = (left: Linear, right: Linear): Linear => ({ a: left.a.sub(right.a), b: right.b.sub(left.b) });
const reduce = (model: Model): Linear => reduceSides(sideValue(model.left), sideValue(model.right));

/** Le soluzioni di a·x ⋛ b: si divide per a, invertendo il verso se a è negativo (se `keepVerse`, no: è l'errore). */
function solveReduced(r: Linear, rel: SignRelation, keepVerse = false): RealSet {
  if (r.a.isZero()) return constantTruth(r.b, rel);
  const verse = r.a.sign() < 0 && !keepVerse ? flipRelation(rel) : rel;
  return rayOf(verse, r.b.div(r.a));
}

/** Come solveReduced, ma null se l'estremo non è un numero pulito (risposta sbagliata poco credibile). */
function cleanSolve(r: Linear, rel: SignRelation, keepVerse = false): RealSet | null {
  if (!r.a.isZero() && !isClean(r.b.div(r.a), 40, 12)) return null;
  return solveReduced(r, rel, keepVerse);
}

const answerOf = (model: Model): RealSet => solveReduced(reduce(model), model.rel);

const lcmOf = (model: Model): number => [...model.left, ...model.right].reduce((acc, t) => lcm(acc, t.d), 1);
function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}
const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** Dividendo per un coefficiente positivo gira il verso lo stesso. */
function flippedForNothing(model: Model): ExpectedWrong<SolutionSet> | null {
  const reduced = reduce(model);
  const value = reduced.a.sign() > 0 ? solveReduced(reduced, flipRelation(model.rel)) : null;
  return value && {
    error: "DISEQ.VERSO_NON_INVERTITO",
    value,
    note: "Il verso si inverte solo quando si divide per un numero **negativo**. Qui il coefficiente della $x$ è positivo: il verso resta com'è.",
  };
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { rel } = model;
  const left = sideValue(model.left);
  const right = sideValue(model.right);
  const reduced = reduceSides(left, right);

  // Dividendo per un coefficiente negativo, il verso resta.
  const notFlipped = reduced.a.sign() < 0 ? solveReduced(reduced, rel, true) : null;
  // L'estremo incluso o escluso al contrario.
  const endpoints = reduced.a.isZero() ? null : solveReduced(reduced, otherStrictness(rel));

  // Trasporto senza cambiare segno: i termini con la x del secondo membro, (A₁ + A₂)x ⋛ B₂ − B₁.
  const xNotFlipped = cleanSolve({ a: left.a.add(right.a), b: right.b.sub(left.b) }, rel);
  // … oppure i numeri del primo membro: (A₁ − A₂)x ⋛ B₂ + B₁.
  const numberNotFlipped = cleanSolve({ a: left.a.sub(right.a), b: right.b.add(left.b) }, rel);

  // Meno davanti a una parentesi: −c(px + q) diventa −cpx + cq.
  const sloppy = (side: readonly Term[]): readonly Term[] => side.map((t) => (t.paren && t.c < 0 && t.p !== 0 && t.q !== 0 ? { ...t, q: -t.q } : t));
  const hasMinus = [...model.left, ...model.right].some((t) => t.paren && t.c < 0 && t.q !== 0);
  const minus = hasMinus ? cleanSolve(reduceSides(sideValue(sloppy(model.left)), sideValue(sloppy(model.right))), rel) : null;

  // Denominatori tolti senza moltiplicare i termini interi per il mcm (il mcm è positivo: il verso resta).
  const m = lcmOf(model);
  const scaled = (side: readonly Term[]): Linear => sum(side.map((t) => {
    const v = termValue(t);
    const factor = t.d === 1 ? 1 : m;
    return { a: v.a.mul(factor), b: v.b.mul(factor) };
  }));
  const hasWhole = [...model.left, ...model.right].some((t) => t.d === 1);
  const forgotten = m > 1 && hasWhole ? cleanSolve(reduceSides(scaled(model.left), scaled(model.right)), rel) : null;

  // Da ax ⋛ b scrive x ⋛ a/b: il verso dipende dal segno di a, il numero per cui crede di dividere (D03-03).
  const turnedRel = reduced.a.sign() < 0 ? flipRelation(rel) : rel;
  const ratio = reduced.a.isZero() || reduced.b.isZero() ? null : reduced.a.div(reduced.b);
  const inverted = ratio && isClean(ratio, 40, 12) ? rayOf(turnedRel, ratio) : null;
  // Con b = −a, a/b e b/a sono lo stesso numero (−1): l'unico errore che si può vedere è il verso.
  const onlyVerse = reduced.a.add(reduced.b).isZero() ? flippedForNothing(model) : null;
  // Da 0·x ⋛ b scrive x ⋛ b, con il b che resta dopo aver tolto i denominatori (D03-01).
  const zeroDropped = reduced.a.isZero() && isClean(reduced.b.mul(m), 80, 12) ? rayOf(rel, reduced.b.mul(m)) : null;

  return distinctWrongSets(correct, [
    notFlipped && { error: "DISEQ.VERSO_NON_INVERTITO", value: notFlipped },
    zeroDropped && { error: "ALG.ZERO_PER_X", value: zeroDropped },
    xNotFlipped && { error: "CALC.SEGNO_TRASPORTO", value: xNotFlipped },
    minus && { error: "CALC.MENO_PARENTESI", value: minus },
    forgotten && { error: "ALG.TERMINE_SENZA_DENOMINATORE", value: forgotten },
    endpoints && { error: "DISEQ.ESTREMI", value: endpoints },
    numberNotFlipped && { error: "CALC.SEGNO_TRASPORTO", value: numberNotFlipped },
    inverted && { error: "ALG.COEFFICIENTE_INVERTITO", value: inverted },
    onlyVerse,
  ]);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

function linearExpr(p: Rational | number, q: Rational | number): Expr {
  const pieces: Expr[] = [];
  if (!Rational.from(p).isZero()) pieces.push(monomial(p, 1));
  if (!Rational.from(q).isZero() || pieces.length === 0) pieces.push(num(Rational.from(q)));
  return pieces.length === 1 ? (pieces[0] as Expr) : add(...pieces);
}

function termBody(t: Term): Expr {
  const inner = linearExpr(t.p, t.q);
  const size = Math.abs(t.c);
  if (t.d > 1) return div(inner, t.d);
  if (!t.paren) return linearExpr(t.c * t.p, t.c * t.q);
  return size === 1 ? inner : mul(size, inner);
}

function sideExpr(side: readonly Term[]): Expr {
  if (side.length === 0) return num(0);
  const pieces = side.map((t) => {
    const body = termBody(t);
    if (!t.paren) return body;
    return t.c < 0 ? neg(body) : body;
  });
  return pieces.length === 1 ? (pieces[0] as Expr) : add(...pieces);
}

function expandedTerms(side: readonly Term[], factor: number): Rational[][] {
  return side.map((t) => [Rational.of(t.c * t.p * factor, t.d), Rational.of(t.c * t.q * factor, t.d)]);
}

function rawSum(pieces: readonly (readonly [Rational, number])[]): Expr {
  const kept = pieces.filter(([c]) => !c.isZero()).map(([c, deg]) => monomial(c, deg));
  return kept.length === 0 ? num(0) : kept.length === 1 ? (kept[0] as Expr) : add(...kept);
}

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const result: SolutionStep[] = [];
  const rel = REL_LATEX[model.rel];
  const m = lcmOf(model);
  const lhs = expandedTerms(model.left, m);
  const rhs = expandedTerms(model.right, m);
  const asPieces = (terms: Rational[][]): [Rational, number][] => terms.flatMap(([p, q]) => [[p as Rational, 1], [q as Rational, 0]] as [Rational, number][]);

  // Passo 1: parentesi e denominatori.
  const hasParen = [...model.left, ...model.right].some((t) => t.paren);
  if (m > 1) {
    const multiplied = (side: readonly Term[]): Expr => {
      const pieces = side.map((t) => {
        const k = (m / t.d) * t.c;
        if (t.d === 1 && !t.paren) return linearExpr(k * t.p, k * t.q);
        const inner = linearExpr(t.p, t.q);
        return k === 1 ? inner : k === -1 ? neg(inner) : mul(k, inner);
      });
      return pieces.length === 0 ? num(0) : pieces.length === 1 ? (pieces[0] as Expr) : add(...pieces);
    };
    result.push(step(`**Passo 1.** Il minimo comune denominatore è $${m}$, positivo: moltiplica per $${m}$ **ogni** termine dei due membri, anche quelli senza denominatore, e il verso resta. Poi togli le parentesi, cambiando il segno di ogni termine dentro una parentesi preceduta dal meno.`, `${toLatex(multiplied(model.left))} ${rel} ${toLatex(multiplied(model.right))} \\quad\\Longrightarrow\\quad ${toLatex(rawSum(asPieces(lhs)))} ${rel} ${toLatex(rawSum(asPieces(rhs)))}`));
  } else if (hasParen) {
    result.push(step("**Passo 1.** Togli le parentesi: moltiplica il numero davanti per ogni termine dentro. Un meno davanti alla parentesi cambia il segno di **ogni** termine.", `${toLatex(rawSum(asPieces(lhs)))} ${rel} ${toLatex(rawSum(asPieces(rhs)))}`));
  } else {
    result.push(step("**Passo 1.** Non ci sono parentesi né denominatori: si passa subito a separare."));
  }

  // Passo 2: separa.
  const xs: [Rational, number][] = [...lhs.map(([p]) => [p as Rational, 1] as [Rational, number]), ...rhs.map(([p]) => [(p as Rational).neg(), 1] as [Rational, number])];
  const ns: [Rational, number][] = [...rhs.map(([, q]) => [q as Rational, 0] as [Rational, number]), ...lhs.map(([, q]) => [(q as Rational).neg(), 0] as [Rational, number])];
  result.push(step("**Passo 2.** Porta i termini con la $x$ al primo membro e i numeri al secondo: chi passa dall'altra parte cambia segno, il verso resta.", `${toLatex(rawSum(xs))} ${rel} ${toLatex(rawSum(ns))}`));

  // Passo 3: riduci.
  const a = xs.reduce((acc, [c]) => acc.add(c), Rational.ZERO);
  const b = ns.reduce((acc, [c]) => acc.add(c), Rational.ZERO);
  const reducedLatex = a.isZero() ? `0 \\cdot x ${rel} ${toLatex(num(b))}` : `${toLatex(monomial(a, 1))} ${rel} ${toLatex(num(b))}`;
  result.push(step("**Passo 3.** Somma i termini simili.", reducedLatex));

  // Passo 4: dividi guardando il segno.
  const answer = `S = ${setToLatex(correct)}`;
  if (a.isZero()) {
    const truth = setToLatex(correct) === "\\mathbb{R}";
    result.push(step(`**Passo 4.** La $x$ è sparita: non si divide per $0$. Il primo membro vale $0$ per ogni $x$, e $0 ${rel} ${toLatex(num(b))}$ è ${truth ? "vera: va bene ogni numero" : "falsa: nessun numero va bene"}.`, answer));
    return result;
  }
  const value = b.div(a);
  const bound = `${setToInequalityLatex(correct)} \\qquad ${answer}`;
  const division = a.abs().eq(1) ? "" : ` per $${toLatex(num(a))}$`;
  const text = a.eq(1)
    ? "**Passo 4.** Il coefficiente di $x$ è già $1$."
    : a.sign() > 0
      ? `**Passo 4.** Dividi i due membri${division}: è positivo, il verso resta.`
      : a.eq(-1)
        ? "**Passo 4.** Il coefficiente di $x$ è $-1$: moltiplica i due membri per $-1$, che è negativo, e **inverti il verso**."
        : `**Passo 4.** Dividi i due membri${division}: è negativo, quindi **inverti il verso**.`;
  const included = isStrict(model.rel) ? "escluso (verso stretto)" : "incluso (c'è l'uguale)";
  result.push(step(`${text} L'estremo $${toLatex(num(value))}$ è ${included}.`, bound));
  return result;
}

const display = (expr: Expr): string => toLatex(expr).replace(/\\frac/g, "\\dfrac");

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  const m = lcmOf(model);
  return {
    prompt: `Risolvi la disequazione $${display(sideExpr(model.left))} ${REL_LATEX[model.rel]} ${display(sideExpr(model.right))}$.`,
    // Il verso girato per niente si aggiunge qui e non tra quelle che decidono se i numeri vanno bene: gli esercizi già usciti restano quelli.
    answer: { kind: "set", variable: "x", correct, wrong: distinctWrongSets(correct, [...wrongAnswers(model, correct), flippedForNothing(model)]) },
    steps: steps(model, correct),
    hints: [
      "È una disequazione di primo grado: con i principi di equivalenza la riduci alla forma $ax < b$ (o con un altro verso). Quale passaggio può cambiare il verso?",
      m > 1
        ? `Moltiplica tutti e due i membri per il minimo comune denominatore, $${m}$, termine per termine; alla fine, se dividi per un numero negativo, inverti il verso. Se la $x$ sparisce, guarda se la disuguaglianza tra numeri che resta è vera ($S = \\mathbb{R}$) o falsa ($S = \\emptyset$).`
        : "Togli le parentesi, porta i termini con la $x$ a sinistra e i numeri a destra cambiando segno a chi passa; alla fine, se dividi per un numero negativo, inverti il verso. Se la $x$ sparisce, guarda se la disuguaglianza tra numeri che resta è vera ($S = \\mathbb{R}$) o falsa ($S = \\emptyset$).",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A01",
  lesson: "V1.M06.L01",
  title: "Disequazioni di primo grado",
  levels: [1, 2, 3],
  errors: [
    "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "ALG.TERMINE_SENZA_DENOMINATORE",
    "ALG.COEFFICIENTE_INVERTITO", "ALG.ZERO_PER_X",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: la disequazione si prova in tanti punti, con conti esatti.
    return agreesEverywhere(sideExpr(model.left), sideExpr(model.right), model.rel, answer.correct, [Surd.from(0)]);
  },
});
