// V1.M05.A07.g1 — Equazioni con il valore assoluto: |A| = k, |A| = |B|, |A| = B (risposta: insieme).
//
// Costruzione all'indietro: si scelgono le soluzioni delle due equazioni A = R e A = −R (R è il numero
// o l'espressione con cui si confronta |A|, dopo averlo isolato), poi si scrivono A e R perché le
// abbiano. Le candidate con R < 0 sono quelle da scartare.
//
// Livello 1: |px + q| = k con k > 0.
// Livello 2: |A| = |B|; |A| = B con una candidata da scartare; |A| + c = d da isolare.
// Livello 3: |A| = k con A di secondo grado; |A| = B con A di secondo grado; |A| + c = d con d − c < 0
//            (impossibile); |A| = B con tutte e due le candidate da scartare.
// Livello 4 «TOL», tre forme in cui le soluzioni possono essere infinite o sparire:
//   - |x − p| = c − |x − q|: con c uguale alla distanza tra p e q è vera in tutto l'intervallo, con c più
//     grande ha due soluzioni, con c più piccolo nessuna;
//   - |A| = A oppure |A| = −A (anche come √(A²) = A, o con un termine spostato): una semiretta;
//   - (x − a)² + b|x − a| + c = 0: di secondo grado in t = |x − a|, con un valore di t negativo.
//
// Errori tipici, rifatti sui numeri:
//   ALG.VALORE_ASSOLUTO_CASO      risolve solo A = R (dimentica A = −R);
//   ALG.VALORE_ASSOLUTO_NEGATIVO  con R numero negativo risolve lo stesso A = ±R;
//   COND.SOLUZIONI_ESTRANEE       in |A| = B tiene anche le candidate con B < 0;
//   CALC.MENO_PARENTESI           in A = −B cambia segno solo al primo termine di B;
//   CALC.SEGNO_TRASPORTO          il numero di A (o quello accanto al valore assoluto) passa senza cambiare segno;
//   ALG.RADICE_DEL_QUADRATO       in |x² − a| = k, da x² = t prende solo la soluzione positiva;
//   ALG.FORMULA_RISOLUTIVA        con A di secondo grado, nelle due equazioni usa b al posto di −b.
// Solo al livello 4:
//   ALG.ZERO_PER_X                le x si cancellano, e scambia «vera per ogni x del caso» con «impossibile»;
//   ALG.INCOGNITA_AUSILIARIA      dà i valori di t = |x − a| come soluzioni;
//   DISEQ.VERSO_NON_INVERTITO     da 3 − x ≥ 0 scrive x ≥ 3;
//   DISEQ.ESTREMI                 toglie dalla semiretta il punto in cui A = 0.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, upScale, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { abs, add, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { closed, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { allReals, cleanSurds, emptySet, pointSet, sameSet, satisfies, solutionsFromCandidates, step, surdLatex, xMinus } from "../../comuni/equations";
import { inSet, rayOf } from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M05.A07.g1";
type Rng_ = GeneratorContext["rng"];

/** Il secondo membro: un numero, un'espressione (con la x fuori dalle barre) o un altro valore assoluto. */
type Right = { readonly kind: "number"; readonly k: number } | { readonly kind: "poly"; readonly B: UPoly } | { readonly kind: "abs"; readonly B: UPoly };

interface Model {
  /** Dentro le barre. */
  readonly A: UPoly;
  /** Il numero accanto al valore assoluto nel primo membro (0 se è già solo). */
  readonly c: number;
  readonly right: Right;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const RANGE = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
const lin = (r: number): UPoly => upoly(-r, 1);

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const p = rng.pick([1, 1, 2, 3]);
    const k = rng.int(1, 8);
    if ((2 * k) % p !== 0) continue;
    const s1 = rng.int(-5, 5);
    const model: Model = { A: upoly(k - p * s1, p), c: 0, right: { kind: "number", k } };
    if (acceptable(model, 2)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const shape = rng.pick(["abs", "poly", "poly", "isolate"] as const);
    let model: Model;
    switch (shape) {
      case "abs": {
        // |px + q| = |mx + n|: due rette, con le soluzioni di A = B e A = −B intere o mezzi.
        const [p, m] = rng.sample([1, 2, 3, -1, -2], 2) as [number, number];
        model = { A: upoly(rng.intExcept(-6, 6), p), c: 0, right: { kind: "abs", B: upoly(rng.intExcept(-6, 6), m) } };
        break;
      }
      case "poly":
        model = outside(rng, rng.pick([1, 1, 2]), false);
        break;
      case "isolate": {
        const drawn = isolate(rng);
        if (!drawn) continue;
        model = drawn;
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

/** |px + q| + c = k con soluzioni: |x| + 1 = 3 non è impossibile solo perché c'è un numero accanto alle barre. */
function isolate(rng: Rng_): Model | null {
  const p = rng.pick([1, 2]);
  const k = rng.int(1, 7);
  if ((2 * k) % p !== 0) return null;
  const c = rng.intExcept(-5, 5);
  return { A: upoly(k - p * rng.int(-5, 5), p), c, right: { kind: "number", k: k + c } };
}

function buildLevel3(rng: Rng_): Model {
  // La forma si sceglie una volta sola. Prima si sceglieva di nuovo a ogni estrazione scartata, e uscivano soprattutto quelle
  // facili da accettare: l'equazione era impossibile quasi una volta su due (docs/controllo, D02-29).
  const drawn = rng.pick(["quadraticNumber", "quadraticPoly", "quadraticPoly", "negative", "noneGood", "withNumber"] as const);
  // |x² − a| = k ha pochi esercizi possibili: tre volte su quattro diventa un'altra forma, perché nessuno esca troppo spesso.
  const shape = drawn === "quadraticNumber" && rng.bool(0.75) ? "quadraticPoly" : drawn;
  for (;;) {
    let model: Model | null;
    switch (shape) {
      case "withNumber":
        model = isolate(rng);
        break;
      case "quadraticNumber": {
        // |x² − a| = k con a − k e a + k quadrati: soluzioni ±√(a + k) e ±√(a − k).
        const [u, v] = rng.sample([0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
        const [low, high] = [Math.min(u, v) ** 2, Math.max(u, v) ** 2];
        if ((high - low) % 2 !== 0) continue;
        model = { A: upoly(-(high + low) / 2, 0, 1), c: 0, right: { kind: "number", k: (high - low) / 2 } };
        break;
      }
      case "quadraticPoly": {
        // |A| = B con A − B = (x − r1)(x − r2) e A + B = (x − r3)(x − r4): A e B sono la semisomma e la semidifferenza.
        const [r1, r2, r3, r4] = rng.sample(RANGE, 4) as [number, number, number, number];
        const twiceB = upSub(upMul(lin(r3), lin(r4)), upMul(lin(r1), lin(r2)));
        const twiceA = upAdd(upMul(lin(r3), lin(r4)), upMul(lin(r1), lin(r2)));
        if ([...twiceA, ...twiceB].some((c) => !c.div(2).isInteger())) continue;
        const B = upScale(twiceB, Rational.of(1, 2));
        // Da ogni equazione almeno una candidata buona, e almeno una candidata da scartare in tutto.
        const ok = (r: number): boolean => at(B, Surd.from(r)).sign() >= 0;
        if (!(ok(r1) || ok(r2)) || !(ok(r3) || ok(r4)) || [r1, r2, r3, r4].every(ok)) continue;
        model = { A: upScale(twiceA, Rational.of(1, 2)), c: 0, right: { kind: "poly", B } };
        break;
      }
      case "negative": {
        const c = rng.int(2, 6);
        model = { A: upoly(rng.intExcept(-6, 6), rng.pick([1, 2, 3])), c, right: { kind: "number", k: c - rng.int(1, 5) } };
        break;
      }
      case "noneGood":
        // Fino a 5: con 2 e 3 soli questa forma ha otto esercizi possibili, e uno usciva 87 volte su 2000.
        model = outside(rng, rng.pick([2, 3, 4, 5]), true);
        break;
    }
    if (model && acceptable(model, 3)) return model;
  }
}

/** |px + q| = mx + n con candidate s1 (da A = B) e s2 (da A = −B); con none vero tutte e due da scartare. */
function outside(rng: Rng_, p: number, none: boolean): Model {
  for (;;) {
    const m = rng.pick([1, 2, 3, -1, -2]);
    if (m === p || m === -p) continue;
    // Una retta più ripida di quella dentro le barre incontra sempre il grafico di |A| sopra l'asse:
    // per avere tutte e due le candidate da scartare serve |m| < |p|.
    if (none && Math.abs(m) >= Math.abs(p)) continue;
    const [s1, s2] = rng.sample(RANGE, 2) as [number, number];
    // A = B in s1 e A = −B in s2: p·s1 + q = m·s1 + n e p·s2 + q = −m·s2 − n.
    // Sommando: q = ((m − p)·s1 − (m + p)·s2)/2, poi n = (p − m)·s1 + q.
    const twice = (m - p) * s1 - (m + p) * s2;
    if (twice % 2 !== 0) continue;
    const q = twice / 2;
    const n = (p - m) * s1 + q;
    const B = upoly(n, m);
    const value = (s: number): number => m * s + n;
    const goodCount = [s1, s2].filter((s) => value(s) >= 0).length;
    if (none ? goodCount !== 0 : goodCount !== 1) continue;
    return { A: upoly(q, p), c: 0, right: { kind: "poly", B } };
  }
}

function acceptable(model: Model, minimumWrong: number): boolean {
  const all = [...model.A, ...(model.right.kind === "number" ? [Rational.of(model.right.k)] : model.right.B)];
  if (all.some((value) => value.abs().cmp(30) > 0)) return false;
  if (model.right.kind !== "number" && model.right.B.length < 2) return false;
  return wrongAnswers(model, answerOf(model)).length >= minimumWrong;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── soluzioni giuste e sbagliate ─────────────────────────────

function zerosOf(p: UPoly): Surd[] {
  if (p.length === 2) return [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))];
  if (p.length !== 3) return [];
  const [c, b, a] = p as [Rational, Rational, Rational];
  const delta = b.mul(b).sub(a.mul(c).mul(4));
  if (delta.sign() < 0) return [];
  const center = Surd.from(b.neg().div(a.mul(2)));
  const offset = Surd.sqrt(delta).div(a.mul(2).abs());
  return [center.sub(offset), center.add(offset)];
}

const at = (p: UPoly, v: Surd): Surd => p.reduceRight<Surd>((acc, coefficient) => acc.mul(v).add(coefficient), Surd.ZERO);

/** Il secondo membro dopo aver isolato il valore assoluto, come polinomio (un numero è un polinomio costante). */
function isolatedRight(model: Model, cSign = -1): UPoly {
  const R = model.right.kind === "number" ? upoly(model.right.k) : model.right.B;
  return upAdd(R, upoly(cSign * model.c));
}

interface Solve {
  readonly A: UPoly;
  readonly R: UPoly;
  /** La seconda equazione è A = minusR (giusto: −R). */
  readonly minusR?: UPoly;
  /** Quale caso considerare. */
  readonly onlyFirst?: boolean;
  /** Se scartare le candidate con R < 0 (o, per un numero, se fermarsi quando è negativo). */
  readonly filter: boolean;
}

/** Le soluzioni di |A| = R (o |A| = |B|) con le scelte date, giuste o sbagliate. */
function solveWith(model: Model, options: Solve): Surd[] {
  const { A, R } = options;
  const isAbs = model.right.kind === "abs";
  const isNumber = model.right.kind === "number";
  if (isNumber && options.filter && (R[0] ?? Rational.ZERO).sign() < 0) return [];
  const first = zerosOf(upSub(A, R));
  const second = options.onlyFirst ? [] : zerosOf(upSub(A, options.minusR ?? upScale(R, -1)));
  const all = [...first, ...second];
  if (isAbs || isNumber || !options.filter) return all;
  return all.filter((v) => at(R, v).sign() >= 0);
}

const answerOf = (model: Model): RealSet => pointSet(solveWith(model, { A: model.A, R: isolatedRight(model), filter: true }));

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const add = (error: ExpectedWrong<SolutionSet>["error"], values: readonly Surd[]): void => {
    candidates.push(cleanSurds(values, 40, 12) ? { error, value: pointSet(values) } : null);
  };
  const R = isolatedRight(model);
  const base = { A: model.A, R, filter: true };
  add("ALG.VALORE_ASSOLUTO_CASO", solveWith(model, { ...base, onlyFirst: true }));
  if (model.right.kind === "number" && (R[0] ?? Rational.ZERO).sign() < 0) {
    // k negativo trattato come un numero qualsiasi: A = ±k, oppure il solo A = k.
    add("ALG.VALORE_ASSOLUTO_NEGATIVO", solveWith(model, { ...base, filter: false }));
    add("ALG.VALORE_ASSOLUTO_NEGATIVO", solveWith(model, { ...base, filter: false, onlyFirst: true }));
  }
  if (model.right.kind === "poly") add("COND.SOLUZIONI_ESTRANEE", solveWith(model, { ...base, filter: false }));
  if (model.right.kind !== "number" && R.length === 2 && !(R[0] as Rational).isZero()) {
    // −(mx + n) scritto −mx + n.
    const [n, m] = R as [Rational, Rational];
    add("CALC.MENO_PARENTESI", solveWith(model, { ...base, minusR: upoly(n, m.neg()) }));
  }
  if (model.A.length === 3 && !(model.A[1] as Rational).isZero()) {
    // Le due equazioni di secondo grado risolte con b al posto di −b: soluzioni cambiate di segno.
    const negated = solveWith(model, { ...base, filter: false }).map((v) => v.neg());
    add("ALG.FORMULA_RISOLUTIVA", model.right.kind === "poly" ? negated.filter((v) => at(R, v).sign() >= 0) : negated);
  }
  if (model.c !== 0) {
    // Isolando: |A| = R + c invece di R − c.
    add("CALC.SEGNO_TRASPORTO", solveWith(model, { ...base, R: isolatedRight(model, 1) }));
    // |px + q| + c = k: poi, in px + q = ±R, il numero q passa senza cambiare segno. Senza, la forma non usciva mai (D01-10).
    const [q, p] = model.A as [Rational, Rational];
    if (model.A.length === 2 && !q.isZero()) add("CALC.SEGNO_TRASPORTO", solveWith(model, { ...base, A: upoly(q.neg(), p) }));
  } else if (model.A.length === 3 && (model.A[1] as Rational).isZero() && model.right.kind === "number") {
    // |x² − a| = k: da x² = t solo la radice positiva, oppure a che passa senza cambiare segno.
    const positiveRoot = (t: Rational): Surd[] => (t.sign() < 0 ? [] : t.isZero() ? [Surd.ZERO] : [Surd.sqrt(t)]);
    const [a0] = model.A as [Rational];
    const k = R[0] as Rational;
    add("ALG.RADICE_DEL_QUADRATO", [...positiveRoot(k.sub(a0)), ...positiveRoot(k.neg().sub(a0))]);
    add("CALC.SEGNO_TRASPORTO", solveWith(model, { ...base, A: upoly(a0.neg(), 0, 1) }));
  } else if (model.A.length === 2 && !(model.A[0] as Rational).isZero()) {
    // Risolvendo px + q = ±R, il numero q passa senza cambiare segno: come se fosse px − q.
    const [q, p] = model.A as [Rational, Rational];
    add("CALC.SEGNO_TRASPORTO", solveWith(model, { ...base, A: upoly(q.neg(), p) }));
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const poly = (p: UPoly): Expr => upolyToExpr(p);

function sides(model: Model): { left: Expr; right: Expr } {
  const inner = abs(poly(model.A));
  const left = model.c === 0 ? inner : add(inner, num(model.c));
  const right = model.right.kind === "number" ? num(model.right.k) : model.right.kind === "poly" ? poly(model.right.B) : abs(poly(model.right.B));
  return { left, right };
}

function stepsOf(model: Model, correct: RealSet): SolutionStep[] {
  const final = `S = ${setToLatex(correct)}`;
  const R = isolatedRight(model);
  const A = poly(model.A);
  const result: SolutionStep[] = [];
  if (model.c !== 0) {
    result.push(step(`**Passo 1.** Isola il valore assoluto: porta $${model.c}$ al secondo membro, cambiando segno.`, `${toLatex(abs(A))} = ${toLatex(poly(R))}`));
  }
  const n = model.c !== 0 ? 2 : 1;
  const k = R[0] ?? Rational.ZERO;
  if (model.right.kind === "number" && k.sign() < 0) {
    result.push(step(`**Passo ${n}.** È del tipo $|A| = k$ con $k = ${toLatex(num(k))} < 0$: un valore assoluto non è mai negativo, quindi l'equazione è impossibile, senza fare conti.`, final));
    return result;
  }
  const typeText =
    model.right.kind === "number"
      ? `È del tipo $|A| = k$ con $k = ${toLatex(num(k))} > 0$: $A = k$ oppure $A = -k$.`
      : model.right.kind === "abs"
        ? "È del tipo $|A| = |B|$: le espressioni dentro le barre sono uguali oppure opposte, $A = B$ oppure $A = -B$."
        : "È del tipo $|A| = B$ con la $x$ anche fuori: si risolvono $A = B$ e $A = -B$, poi si scartano le candidate con $B < 0$.";
  const Rexpr = poly(R);
  const minus = R.length === 1 ? num((R[0] as Rational).neg()) : mul(-1, Rexpr);
  const minusLatex = R.length === 1 ? toLatex(minus) : `-\\left(${toLatex(Rexpr)}\\right)`;
  result.push(step(`**Passo ${n}.** ${typeText}`, `${toLatex(A)} = ${toLatex(Rexpr)} \\qquad \\text{oppure} \\qquad ${toLatex(A)} = ${minusLatex}`));
  const first = zerosOf(upSub(model.A, R));
  const second = zerosOf(upAdd(model.A, R));
  const list = (vs: Surd[]): string => {
    const distinct = vs.filter((v, i) => vs.findIndex((w) => w.eq(v)) === i);
    return distinct.length === 0 ? "nessuna soluzione" : distinct.map((v) => `$x = ${surdLatex(v)}$`).join(" e ");
  };
  result.push(
    step(
      `**Passo ${n + 1}.** Dalla prima: ${list(first)}. Dalla seconda (con il meno davanti a tutto il secondo membro): ${list(second)}.`,
      `${toLatex(poly(upSub(model.A, R)))} = 0 \\qquad ${toLatex(poly(upAdd(model.A, R)))} = 0`,
    ),
  );
  if (model.right.kind === "poly") {
    const checks = [...first, ...second].map((v) => {
      const b = at(R, v);
      return b.sign() >= 0 ? `con $x = ${surdLatex(v)}$ il secondo membro vale $${surdLatex(b)} \\ge 0$: va bene` : `con $x = ${surdLatex(v)}$ il secondo membro vale $${surdLatex(b)} < 0$: si scarta`;
    });
    result.push(step(`**Passo ${n + 2}.** Verifica: un valore assoluto non può valere un numero negativo; ${checks.join("; ")}.`, final));
  } else {
    result.push(step(`**Passo ${n + 2}.** Controllo: sostituisci le soluzioni nell'equazione di partenza; i due membri sono uguali.`, final));
  }
  return result;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  const { left, right } = sides(model);
  return {
    prompt: `Risolvi l'equazione $${toLatex(left)} = ${toLatex(right)}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: stepsOf(model, correct),
    hints: [
      "C'è un valore assoluto: di che tipo è l'equazione, $|A| = k$, $|A| = |B|$ o $|A| = B$? Se serve, isola prima il valore assoluto.",
      "Due numeri hanno lo stesso valore assoluto se sono uguali oppure opposti: risolvi $A = R$ e $A = -R$. Un valore assoluto non è mai negativo: se non resta niente, $S = \\emptyset$. Più soluzioni si scrivono $x = 1 \\vee x = -3$.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** |x − p| + |x − q| = c; con `moved` il secondo valore assoluto sta a destra. */
  | { readonly kind: "distances"; readonly p: number; readonly q: number; readonly c: number; readonly moved: boolean }
  /** |A| = side·A con A = m(x − z). `look`: com'è scritta. */
  | { readonly kind: "self"; readonly m: number; readonly z: number; readonly side: 1 | -1; readonly look: "plain" | "moved" | "root" }
  /** |m(x − z)| = |m(z − x)|, a volte con il numero |m| fuori dalle barre: vera per ogni x. */
  | { readonly kind: "same"; readonly m: number; readonly z: number; readonly outside: boolean }
  /** |x − p| = |x − q|: una soluzione sola, a metà tra p e q. */
  | { readonly kind: "middle"; readonly p: number; readonly q: number }
  /** t² − (t1 + t2)t + t1·t2 = 0 con t = |x − a|, t1 > 0 > t2. */
  | { readonly kind: "square"; readonly a: number; readonly t1: number; readonly t2: number };

type TolShape = "segment" | "farther" | "closer" | "self" | "same" | "middle" | "square";

function drawLevel4(rng: Rng_, shape: TolShape): TolModel {
  switch (shape) {
    case "segment":
    case "farther":
    case "closer": {
      const p = rng.int(-6, 6);
      const q = rng.pick([0, rng.int(-6, 6)]);
      const distance = Math.abs(p - q);
      const c = shape === "segment" ? distance : shape === "farther" ? distance + rng.int(1, 6) : distance - rng.int(1, 5);
      return { kind: "distances", p, q, c, moved: rng.bool(0.6) };
    }
    case "self": {
      const look = rng.pick(["plain", "plain", "moved", "root"] as const);
      const m = look === "plain" ? rng.pick([1, 2, 3, -1, -1, -2]) : look === "moved" ? rng.pick([1, -1]) : 1;
      return { kind: "self", m, z: rng.intExcept(-9, 9), side: rng.sign(), look };
    }
    case "same": {
      const m = rng.pick([1, 2, 3, -1, -2]);
      return { kind: "same", m, z: rng.intExcept(-9, 9), outside: Math.abs(m) > 1 && rng.bool() };
    }
    case "middle":
      return { kind: "middle", p: rng.int(-9, 9), q: rng.int(-9, 9) };
    case "square":
      return { kind: "square", a: rng.pick([0, 0, rng.int(-5, 5)]), t1: rng.int(1, 7), t2: -rng.int(1, 7) };
  }
}

function tolClean(model: TolModel): boolean {
  if (model.kind === "distances") return model.p !== model.q && model.c > 0;
  if (model.kind === "middle") return model.p !== model.q && model.p + model.q !== 0;
  return model.kind !== "square" || (model.t1 !== -model.t2 && model.t1 + model.t2 !== 0);
}

function buildLevel4(rng: Rng_): TolModel {
  const drawn = rng.pick(["segment", "segment", "segment", "farther", "farther", "closer", "closer", "self", "self", "self", "same", "same", "square", "square", "square"] as const);
  // Un valore solo è quasi sempre la risposta di chi guarda un caso su due: ogni tanto deve essere la giusta (docs/controllo, D01-06).
  const shape: TolShape = (drawn === "same" || drawn === "segment") && rng.fork("una sola").bool(0.4) ? "middle" : drawn;
  for (;;) {
    const model = drawLevel4(rng, shape);
    if (tolClean(model) && tolWrongs(model).length >= TOL_WRONG) return model;
  }
}

const S = (n: number, d = 1): Surd => Surd.from(Rational.of(n, d));
const inOrder = ({ p, q }: { readonly p: number; readonly q: number }): [number, number] => [Math.min(p, q), Math.max(p, q)];

function tolCorrect(model: TolModel): RealSet {
  switch (model.kind) {
    case "distances": {
      const { p, q, c } = model;
      const [low, high] = inOrder(model);
      if (c === high - low) return closed(low, high);
      return c > high - low ? pointSet([S(p + q - c, 2), S(p + q + c, 2)]) : emptySet;
    }
    case "self":
      // side·A ≥ 0, cioè side·m·(x − z) ≥ 0.
      return rayOf(model.side * model.m > 0 ? ">=" : "<=", model.z);
    case "same":
      return allReals;
    case "middle":
      return pointSet([S(model.p + model.q, 2)]);
    case "square":
      return pointSet([S(model.a - model.t1), S(model.a + model.t1)]);
  }
}

function tolWrongs(model: TolModel): ExpectedWrong<SolutionSet>[] {
  const correct = tolCorrect(model);
  const wrong = (error: ExpectedWrong<SolutionSet>["error"], value: SolutionSet): ExpectedWrong<SolutionSet> => ({ error, value });
  switch (model.kind) {
    case "distances": {
      const { p, q, c } = model;
      const [low, high] = inOrder(model);
      const [left, right] = [S(p + q - c, 2), S(p + q + c, 2)];
      if (c === high - low) {
        return distinctWrongSets(correct, [
          // Guardati solo i casi esterni, o solo quello con le barre tolte.
          wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([left, right])),
          wrong("ALG.ZERO_PER_X", emptySet),
          // L'uguaglianza vera nel caso centrale presa per vera dappertutto.
          wrong("COND.SOLUZIONI_ESTRANEE", allReals),
          wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([right])),
        ]);
      }
      const moved = wrong("CALC.SEGNO_TRASPORTO", pointSet([left.neg(), right.neg()]));
      return c > high - low
        ? distinctWrongSets(correct, [
            wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([right])),
            // Nel caso centrale le x si cancellano: letto come «sempre vera», oppure come «tutta l'equazione è impossibile».
            wrong("ALG.ZERO_PER_X", closed(low, high)),
            wrong("ALG.ZERO_PER_X", emptySet),
            moved,
            wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([left])),
          ])
        : distinctWrongSets(correct, [
            wrong("COND.SOLUZIONI_ESTRANEE", pointSet([left, right])),
            wrong("ALG.ZERO_PER_X", closed(low, high)),
            wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([right])),
            moved,
            wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([left])),
          ]);
    }
    case "self": {
      const { m, z, side, look } = model;
      const ray = side * m > 0 ? (">=" as const) : ("<=" as const);
      return distinctWrongSets(correct, [
        // Tolte le barre resta A = A, vera per ogni x (con la radice: √(A²) = A).
        wrong(look === "root" ? "ALG.RADICE_DEL_QUADRATO" : "COND.SOLUZIONI_ESTRANEE", allReals),
        m < 0 ? wrong("DISEQ.VERSO_NON_INVERTITO", rayOf(ray === ">=" ? "<=" : ">=", z)) : null,
        wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([S(z)])),
        // −A «è negativo», quindi impossibile; oppure 0·x = 0 letto come impossibile.
        wrong(side < 0 && look !== "root" ? "ALG.VALORE_ASSOLUTO_NEGATIVO" : "ALG.ZERO_PER_X", emptySet),
        wrong("DISEQ.ESTREMI", rayOf(ray === ">=" ? ">" : "<", z)),
      ]);
    }
    case "same":
      return distinctWrongSets(correct, [
        // Risolta solo A = B; l'altra, A = −B, diventa 0·x = 0 e vale sempre.
        wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([S(model.z)])),
        wrong("ALG.ZERO_PER_X", emptySet),
        // Le barre tolte solo dove l'espressione è positiva (o solo dove è negativa).
        wrong("ALG.VALORE_ASSOLUTO_CASO", rayOf(">=", model.z)),
        wrong("ALG.VALORE_ASSOLUTO_CASO", rayOf("<=", model.z)),
      ]);
    case "middle": {
      const { p, q } = model;
      return distinctWrongSets(correct, [
        // Solo A = B: le x si cancellano e resta un'uguaglianza falsa.
        wrong("ALG.VALORE_ASSOLUTO_CASO", emptySet),
        wrong("ALG.ZERO_PER_X", allReals),
        // −(x − q) scritto −x − q.
        wrong("CALC.MENO_PARENTESI", pointSet([S(p - q, 2)])),
        wrong("CALC.SEGNO_TRASPORTO", pointSet([S(-(p + q), 2)])),
      ]);
    }
    case "square": {
      const { a, t1, t2 } = model;
      return distinctWrongSets(correct, [
        wrong("ALG.VALORE_ASSOLUTO_NEGATIVO", pointSet([S(a - t1), S(a + t1), S(a - t2), S(a + t2)])),
        wrong("ALG.INCOGNITA_AUSILIARIA", pointSet([S(t1), S(t2)])),
        wrong("ALG.VALORE_ASSOLUTO_CASO", pointSet([S(a + t1)])),
        wrong("ALG.FORMULA_RISOLUTIVA", pointSet([S(a - t2), S(a + t2)])),
      ]);
    }
  }
}

/** m(x − z) scritto a mano: 2x − 6, oppure 6 − 2x se il coefficiente è negativo e il numero positivo. */
function linear(m: number, z: number): Expr {
  const p = upoly(-m * z, m);
  const written = poly(p);
  return m < 0 && -m * z > 0 && written.kind === "add" ? add(...[...written.terms].reverse()) : written;
}

const x = sym("x");
const distance = (r: number): Expr => abs(xMinus(r));

function tolSides(model: TolModel): { readonly left: Expr; readonly right: Expr } {
  switch (model.kind) {
    case "distances": {
      const { p, q, c, moved } = model;
      return moved ? { left: distance(p), right: add(num(c), neg(distance(q))) } : { left: add(distance(p), distance(q)), right: num(c) };
    }
    case "self": {
      const { m, z, side, look } = model;
      if (look === "root") return { left: sqrt(poly(upMul(lin(z), lin(z)))), right: linear(side, z) };
      // |A| = A con il numero portato a sinistra: |x − 3| + 3 = x.
      if (look === "moved") return { left: add(abs(linear(m, z)), num(side * m * z)), right: side * m > 0 ? x : neg(x) };
      return { left: abs(linear(m, z)), right: linear(side * m, z) };
    }
    case "same": {
      const { m, z, outside } = model;
      const right = outside ? mul(Math.abs(m), abs(linear(-Math.sign(m), z))) : abs(linear(-m, z));
      return { left: abs(linear(m, z)), right };
    }
    case "middle":
      return { left: distance(model.p), right: distance(model.q) };
    case "square": {
      const { a, t1, t2 } = model;
      const b = -(t1 + t2);
      const bars = Math.abs(b) === 1 ? distance(a) : mul(Math.abs(b), distance(a));
      return { left: add(pow(xMinus(a), 2), b < 0 ? neg(bars) : bars, num(t1 * t2)), right: num(0) };
    }
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  const final = `S = ${setToLatex(tolCorrect(model))}`;
  switch (model.kind) {
    case "distances": {
      const { p, q, c, moved } = model;
      const [low, high] = inOrder(model);
      const d = high - low;
      const [left, right] = [S(p + q - c, 2), S(p + q + c, 2)];
      const verdict = (good: boolean): string => (good ? "va bene" : "non sta in questo caso, si scarta");
      const start = moved ? `Porta i valori assoluti dalla stessa parte: $${toLatex(add(distance(p), distance(q)))} = ${c}$. ` : "";
      const middle =
        c === d
          ? `le $x$ si cancellano e resta $${d} = ${c}$, vera: vanno bene **tutti** i numeri di questo caso.`
          : `le $x$ si cancellano e resta $${d} = ${c}$, falsa: nessuna soluzione in questo caso.`;
      const twice = (r: Surd, sign: string): string => `${sign}2x ${p + q === 0 ? "" : `${(sign === "-" ? p + q : -(p + q)) < 0 ? "-" : "+"} ${Math.abs(p + q)} `}= ${c} \\quad\\Longrightarrow\\quad x = ${surdLatex(r)}`;
      return [
        step(`**Passo 1.** ${start}Le espressioni dentro le barre cambiano segno in $${low}$ e in $${high}$: i casi sono tre.`),
        step(`**Passo 2.** Per $x \\le ${low}$ sono tutte e due negative o nulle, e cambiano segno. $x = ${surdLatex(left)}$ ${verdict(left.cmp(S(low)) <= 0)}.`, twice(left, "-")),
        step(`**Passo 3.** Per $${low} \\le x \\le ${high}$ hanno segno diverso: ${middle}`, `${low === 0 ? "x" : `\\left(${toLatex(xMinus(low))}\\right)`} - ${high === 0 ? "x" : `\\left(${toLatex(xMinus(high))}\\right)`} = ${c}`),
        step(`**Passo 4.** Per $x \\ge ${high}$ le barre si tolgono e basta. $x = ${surdLatex(right)}$ ${verdict(right.cmp(S(high)) >= 0)}.`, twice(right, "")),
        step(
          `**Passo 5.** Si uniscono i tre casi. Si vede anche sulla retta: $${toLatex(distance(low))}$ è la distanza tra $x$ e $${low}$, e la somma delle distanze da $${low}$ e da $${high}$ vale $${d}$ per i numeri in mezzo e di più per quelli fuori.`,
          final,
        ),
      ];
    }
    case "self": {
      const { m, z, side, look } = model;
      const A = toLatex(linear(m, z));
      const minus = toLatex(linear(-m, z));
      const first =
        look === "root"
          ? `**Passo 1.** Sotto la radice c'è un quadrato, e $\\sqrt{A^2} = |A|$: è $|${A}| = ${side > 0 ? A : minus}$.`
          : look === "moved"
            ? `**Passo 1.** Isola il valore assoluto: $|${A}| = ${side > 0 ? A : minus}$.`
            : `**Passo 1.** Il secondo membro è $${side > 0 ? "A" : "-A"}$, con $A = ${A}$ l'espressione dentro le barre.`;
      const needed = side > 0 ? "\\ge" : "\\le";
      return [
        step(first),
        step(`**Passo 2.** Per definizione $|A| = A$ quando $A \\ge 0$ e $|A| = -A$ quando $A \\le 0$. Quindi l'uguaglianza vale per **tutti** i numeri con $${A} ${needed} 0$, e solo per quelli.`),
        step(
          `**Passo 3.** Risolvi $${A} ${needed} 0$${m < 0 ? ": dividendo per un numero negativo il verso si inverte" : ""}. In $x = ${z}$ i due membri valgono zero: va compreso.`,
          `x ${side * m > 0 ? "\\ge" : "\\le"} ${z} \\qquad ${final}`,
        ),
      ];
    }
    case "same": {
      const { m, z, outside } = model;
      const [A, B] = [toLatex(linear(m, z)), toLatex(linear(-m, z))];
      return [
        step(
          outside
            ? `**Passo 1.** Porta il numero $${Math.abs(m)}$ dentro le barre: è positivo, quindi $${toLatex(tolSides(model).right)} = |${B}|$. L'equazione è $|${A}| = |${B}|$, del tipo $|A| = |B|$: $A = B$ oppure $A = -B$.`
            : "**Passo 1.** È del tipo $|A| = |B|$: $A = B$ oppure $A = -B$.",
        ),
        step(`**Passo 2.** $${A} = ${B}$ dà solo $x = ${z}$. Ma $${B}$ è proprio l'opposto di $${A}$, quindi la seconda equazione è sempre vera.`, `${A} = -\\left(${B}\\right) \\quad\\Longrightarrow\\quad 0 \\cdot x = 0`),
        step("**Passo 3.** Due espressioni opposte hanno lo stesso valore assoluto per ogni $x$: ogni numero reale è una soluzione.", final),
      ];
    }
    case "middle": {
      const { p, q } = model;
      const [A, B] = [toLatex(xMinus(p)), toLatex(xMinus(q))];
      const inBrackets = q === 0 ? "-x" : `-\\left(${B}\\right)`;
      return [
        step("**Passo 1.** È del tipo $|A| = |B|$: $A = B$ oppure $A = -B$. I casi sono due."),
        step(`**Passo 2.** In $${A} = ${B}$ le $x$ si cancellano e resta $${-p} = ${-q}$, falsa: da questo caso non arriva nessuna soluzione. Resta l'altro.`),
        step("**Passo 3.** Il secondo caso:", `${A} = ${inBrackets} \\quad\\Longrightarrow\\quad 2x = ${p + q} \\quad\\Longrightarrow\\quad x = ${surdLatex(S(p + q, 2))}`),
        step(`**Controllo.** $${toLatex(distance(p))}$ è la distanza tra $x$ e $${p}$, $${toLatex(distance(q))}$ quella tra $x$ e $${q}$: sono uguali solo nel punto a metà tra i due.`, final),
      ];
    }
    case "square": {
      const { a, t1, t2 } = model;
      const inside = toLatex(xMinus(a));
      return [
        step(`**Passo 1.** $${a === 0 ? "x^2" : `\\left(${inside}\\right)^2`} = |${inside}|^2$: con $t = |${inside}|$ l'equazione è di secondo grado in $t$.`, `${toLatex(upolyToExpr(upoly(t1 * t2, -(t1 + t2), 1), "t"))} = 0`),
        step(`**Passo 2.** Le soluzioni in $t$ hanno somma $${t1 + t2}$ e prodotto $${t1 * t2}$: $t = ${t1}$ e $t = ${t2}$. Un valore assoluto non è mai negativo: $|${inside}| = ${t2}$ è impossibile.`),
        step(`**Passo 3.** Resta $|${inside}| = ${t1}$, cioè $${inside} = ${t1}$ oppure $${inside} = ${-t1}$.`, final),
      ];
    }
  }
}

const TOL_HINTS: Readonly<Record<TolModel["kind"], readonly [string, string]>> = {
  distances: ["In quali numeri le due espressioni dentro le barre cambiano segno? Quanti casi ci sono?", "Studia i casi uno alla volta. Se le $x$ si cancellano, guarda se l'uguaglianza che resta è vera o falsa: vale solo dentro quel caso."],
  self: ["Confronta il secondo membro con l'espressione dentro le barre: è uguale o opposta?", "Quando vale $|A| = A$? E quando $|A| = -A$? Usa la definizione di valore assoluto."],
  same: ["Confronta le espressioni dentro le due barre: che cosa cambia dall'una all'altra?", "Due numeri uguali oppure opposti hanno lo stesso valore assoluto. Risolvi tutti e due i casi e guarda che cosa resta quando le $x$ si cancellano."],
  middle: ["Quando due numeri hanno lo stesso valore assoluto? I casi sono due.", "$|A| = |B|$ vuol dire $A = B$ oppure $A = -B$. Se in un caso le $x$ si cancellano, guarda se l'uguaglianza che resta è vera o falsa, poi risolvi l'altro."],
  square: ["Il quadrato di un numero è uguale al quadrato del suo valore assoluto: quale sostituzione conviene?", "Chiama $t$ il valore assoluto e risolvi in $t$. Poi torna alla $x$: tutti i valori di $t$ sono possibili?"],
};

function tolDraft(model: TolModel): ExerciseDraft {
  const { left, right } = tolSides(model);
  return {
    prompt: `L'insieme delle soluzioni di $${toLatex(left)} = ${toLatex(right)}$ è:`,
    answer: { kind: "set", variable: "x", correct: tolCorrect(model), wrong: tolWrongs(model) },
    steps: tolSteps(model),
    hints: TOL_HINTS[model.kind],
  };
}

/** L'equazione del testo provata a passi di un quarto tra −30 e 30: tra due punti in cui cambia andamento è lineare (o di secondo grado con zeri interi). */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const set = answer.correct;
  const { left, right } = tolSides(model);
  for (let i = -120; i <= 120; i++) if (satisfies(left, right, S(i, 4)) !== inSet(set, S(i, 4))) return false;
  return true;
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M05.A07",
  lesson: "V1.M05.L07",
  title: "Equazioni con il valore assoluto",
  levels: [1, 2, 3, 4],
  errors: ["ALG.VALORE_ASSOLUTO_CASO", "ALG.VALORE_ASSOLUTO_NEGATIVO", "COND.SOLUZIONI_ESTRANEE", "CALC.MENO_PARENTESI", "CALC.SEGNO_TRASPORTO", "ALG.RADICE_DEL_QUADRATO", "ALG.FORMULA_RISOLUTIVA", "ALG.ZERO_PER_X", "ALG.INCOGNITA_AUSILIARIA", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI"],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise) => {
    if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)));
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: se |A| + c = R allora A² = (R − c)², un polinomio che il motore scompone; delle sue
    // soluzioni restano quelle che rendono vera l'equazione scritta (con il valore assoluto).
    const { left, right } = sides(model);
    const inside = poly(model.A);
    const other = model.right.kind === "abs" ? poly(model.right.B) : sub(right, num(model.c));
    const candidate = sub(mul(inside, inside), mul(other, other));
    const found = solutionsFromCandidates([candidate], (value) => satisfies(left, right, value));
    return found !== null && sameSet(found, answer.correct);
  },
});
