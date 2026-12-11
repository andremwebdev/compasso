// V1.M12.A02.g1 — Equazione della retta per due punti o per un punto con coefficiente angolare dato
// (risposta: il secondo membro dell'equazione esplicita y = mx + q; oppure il coefficiente angolare di una
// retta data in forma implicita, un numero).
//
// Costruzione all'indietro: si sceglie prima la retta (m e q, oppure i coefficienti a, b, c interi), poi i
// punti con coordinate intere che stanno su di lei. Formule della lezione V1.M12.L02: y − y₀ = m(x − x₀),
// m = (y_B − y_A)/(x_B − x_A), dall'implicita m = −a/b.
//
// Livello 1: il coefficiente angolare di ax + by + c = 0; la retta per un punto con m intero dato.
// Livello 2: la retta per due punti, con m intero e almeno una coordinata negativa.
// Livello 3: la retta per due punti con m frazionario (non intero), con coordinate negative.
//
// Errori tipici, rifatti sui numeri:
//   CALC.SEGNO_TRASPORTO        m = a/b (i termini passano a destra senza cambiare segno); nella retta per un
//                               punto q = y₀ + m·x₀ invece di y₀ − m·x₀;
//   ALG.COEFFICIENTE_INVERTITO  da by = −ax si divide al contrario: m = −b/a;
//   LOG.COPPIA_ORDINATA         il punto con le coordinate scambiate, (y₀; x₀);
//   GEO.COEFFICIENTE_ANGOLARE   Δx/Δy, oppure le differenze in ordine diverso sopra e sotto (−m);
//   CALC.MENO_PARENTESI         nelle differenze x_B − (−a) scritto x_B − a.
// Le rette sbagliate passano tutte per il primo punto del testo con il coefficiente sbagliato (o per il
// punto giusto con il q sbagliato).
//
// Verifica: i punti del testo si sostituiscono nella risposta (valori esatti con rationalAt); per il
// coefficiente angolare si prendono due punti della retta implicita e se ne fa il rapporto delle differenze.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { diffLatex, explicitLatex, implicitLatex, lineExpr, nl, pl, pointLatex, R } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { rationalAt } from "../../comuni/exact";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M12.A02.g1";
type Rng_ = GeneratorContext["rng"];
type Pt = readonly [Rational, Rational];

type Model =
  /** Il coefficiente angolare di ax + by + c = 0. */
  | { readonly form: "slope"; readonly a: number; readonly b: number; readonly c: number }
  /** La retta per P con coefficiente angolare m. */
  | { readonly form: "pointSlope"; readonly P: Pt; readonly m: Rational }
  /** La retta per A e B. */
  | { readonly form: "twoPoints"; readonly A: Pt; readonly B: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pt = (x: number | Rational, y: number | Rational): Pt => [R(x), R(y)];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    if (rng.bool()) return { form: "slope", a: rng.intExcept(-6, 6), b: rng.intExcept(-6, 6), c: rng.int(-9, 9) };
    return { form: "pointSlope", P: pt(rng.int(-6, 6), rng.int(-6, 6)), m: R(rng.intExcept(-5, 5)) };
  }
  // La retta y = mx + q, poi due ascisse intere che danno ordinate intere.
  const m = level === 2 ? R(rng.intExcept(-4, 4)) : Rational.of(rng.intExcept(-5, 5), rng.int(2, 4));
  const q = R(rng.int(-6, 6));
  const step_ = Number(m.d);
  const xA = step_ * rng.int(-3, 2);
  const xB = xA + step_ * rng.int(1, level === 2 ? 3 : 2) * (rng.bool() ? 1 : -1);
  const on = (x: number): Pt => pt(x, m.mul(x).add(q));
  return { form: "twoPoints", A: on(xA), B: on(xB) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "slope") {
      // a e b con valori assoluti diversi e senza fattori comuni con c, così l'equazione è già ridotta.
      if (Math.abs(model.a) === Math.abs(model.b) || gcd3(model.a, model.b, model.c) !== 1) continue;
    }
    if (model.form === "twoPoints") {
      const negative = [...model.A, ...model.B].some((v) => v.sign() < 0);
      if (!negative || !model.A[0].isInteger() || !model.A[1].isInteger() || !model.B[1].isInteger()) continue;
      if ([...model.A, ...model.B].some((v) => v.abs().toNumber() > 12)) continue;
      if (level === 3 && slopeOf(model.A, model.B).isInteger()) continue;
    }
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

function gcd3(a: number, b: number, c: number): number {
  const g = (p: number, q: number): number => (q === 0 ? Math.abs(p) : g(q, p % q));
  return g(g(a, b), c);
}

// ───────────────────────────── i conti esatti ─────────────────────────────

/** Il coefficiente angolare della retta per A e B. */
const slopeOf = (A: Pt, B: Pt): Rational => B[1].sub(A[1]).div(B[0].sub(A[0]));

/** La retta per P con coefficiente m, come secondo membro di y = mx + q. */
const through = (P: Pt, m: Rational): Expr => lineExpr(m, P[1].sub(m.mul(P[0])));

/** La retta sbagliata per P con coefficiente m, solo se i suoi numeri sono puliti. */
const wrongThrough = (error: ErrorCode, P: Pt, m: Rational): { error: ErrorCode; value: Expr } | null =>
  isClean(m, 80, 12) && isClean(P[1].sub(m.mul(P[0])), 80, 12) ? { error, value: through(P, m) } : null;

type Answers = { kind: "number" | "expression"; right: Expr; wrong: ExpectedWrong<Expr>[] };

function answers(model: Model): Answers {
  const candidates: ({ error: ErrorCode; value: Expr } | null)[] = [];
  let right: Expr;
  if (model.form === "slope") {
    const m = Rational.of(-model.a, model.b);
    right = num(m);
    candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: num(m.neg()) });
    candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: num(Rational.of(-model.b, model.a)) });
    return { kind: "number", right, wrong: distinctWrongExpressions(right, candidates) };
  }
  if (model.form === "pointSlope") {
    const { P, m } = model;
    right = through(P, m);
    candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: lineExpr(m, P[1].add(m.mul(P[0]))) });
    candidates.push(P[0].eq(P[1]) ? null : { error: "LOG.COPPIA_ORDINATA", value: through([P[1], P[0]], m) });
    return { kind: "expression", right, wrong: distinctWrongExpressions(right, candidates) };
  }
  const { A, B } = model;
  const m = slopeOf(A, B);
  right = through(A, m);
  const dx = B[0].sub(A[0]);
  const dy = B[1].sub(A[1]);
  const sloppy = (b: Rational, a: Rational): Rational => (a.sign() < 0 ? b.add(a) : b.sub(a));
  const sdx = sloppy(B[0], A[0]);
  const sdy = sloppy(B[1], A[1]);
  candidates.push(dy.isZero() ? null : wrongThrough("GEO.COEFFICIENTE_ANGOLARE", A, dx.div(dy)));
  candidates.push(wrongThrough("GEO.COEFFICIENTE_ANGOLARE", A, m.neg()));
  candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: lineExpr(m, A[1].add(m.mul(A[0]))) });
  candidates.push(sdx.isZero() || (sdx.eq(dx) && sdy.eq(dy)) ? null : wrongThrough("CALC.MENO_PARENTESI", A, sdy.div(sdx)));
  return { kind: "expression", right, wrong: distinctWrongExpressions(right, candidates).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ASK = "Scrivi la sua equazione esplicita $y = mx + q$: nella casella va solo il secondo membro.";

/** «y − y₀» o «x − x₀» scritto a mano: y + 1, x − 3, x. */
function shifted(letter: string, v: Rational): string {
  if (v.isZero()) return letter;
  return v.sign() > 0 ? `${letter} - ${nl(v)}` : `${letter} + ${nl(v.neg())}`;
}

/** m davanti a una parentesi: niente per 1, il meno per −1. */
const coefficient = (m: Rational): string => (m.eq(1) ? "" : m.eq(-1) ? "-" : nl(m));

/** y − y₀ = m(x − x₀) per P, in LaTeX. */
const pointSlopeLatex = (P: Pt, m: Rational): string => `${shifted("y", P[1])} = ${coefficient(m)}\\left(${shifted("x", P[0])}\\right)`;

function promptOf(model: Model): string {
  switch (model.form) {
    case "slope":
      return `Qual è il coefficiente angolare della retta $${implicitLatex(model.a, model.b, model.c)}$? Scrivi il valore esatto.`;
    case "pointSlope":
      return `La retta passa per il punto $P${pointLatex(model.P)}$ e ha coefficiente angolare $m = ${nl(model.m)}$. ${ASK}`;
    case "twoPoints":
      return `La retta passa per i punti $A${pointLatex(model.A)}$ e $B${pointLatex(model.B)}$. ${ASK}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "slope") {
    const { a, b, c } = model;
    const right = implicitLatex(-a, 0, -c).replace(" = 0", "");
    return [
      step(`**Ricava la $y$.** Tutto tranne il termine con la $y$ passa a destra, cambiando segno:`, `${nl(b)}y = ${right}`),
      step(`**Dividi per $${nl(b)}$.** Il coefficiente di $x$ diventa $-\\dfrac{a}{b}$:`, `m = -\\frac{${nl(a)}}{${pl(b)}} = ${nl(Rational.of(-a, b))}`),
    ];
  }
  if (model.form === "pointSlope") {
    const { P, m } = model;
    const q = P[1].sub(m.mul(P[0]));
    return [
      step("**La formula del punto.** La retta per $P(x_0;\\ y_0)$ con coefficiente $m$ è $y - y_0 = m(x - x_0)$:", pointSlopeLatex(P, m)),
      step(`**Sviluppa.** $q = y_0 - m x_0 = ${nl(P[1])} - ${pl(m)} \\cdot ${pl(P[0])} = ${nl(q)}$:`, explicitLatex(m, q)),
      step(`**Controllo.** Con $x = ${nl(P[0])}$ viene $${nl(m)} \\cdot ${pl(P[0])} ${q.sign() < 0 ? "-" : "+"} ${nl(q.abs())} = ${nl(P[1])}$: la retta passa per $P$.`),
    ];
  }
  const { A, B } = model;
  const m = slopeOf(A, B);
  const q = A[1].sub(m.mul(A[0]));
  return [
    step("**Il coefficiente angolare.** Ordinate sopra, ascisse sotto, tutte e due $B$ meno $A$:", `m = \\frac{${diffLatex(B[1], A[1])}}{${diffLatex(B[0], A[0])}} = \\frac{${nl(B[1].sub(A[1]))}}{${nl(B[0].sub(A[0]))}} = ${nl(m)}`),
    step("**La formula del punto, con $A$.**", pointSlopeLatex(A, m)),
    step(`**Sviluppa.** $q = y_A - m x_A = ${nl(A[1])} - ${pl(m)} \\cdot ${pl(A[0])} = ${nl(q)}$:`, explicitLatex(m, q)),
    step(`**Controllo con $B$.** $${nl(m)} \\cdot ${pl(B[0])} ${q.sign() < 0 ? "-" : "+"} ${nl(q.abs())} = ${nl(B[1])}$: la retta passa anche per $B$.`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "slope":
      return ["Il coefficiente angolare è quello della $x$ nell'equazione esplicita: come ricavi la $y$?", "Porta a destra tutto tranne il termine con la $y$, cambiando i segni, poi dividi per il coefficiente della $y$: $m = -\\dfrac{a}{b}$."];
    case "pointSlope":
      return ["Quale formula dà la retta per un punto con il coefficiente angolare noto?", "Scrivi $y - y_0 = m(x - x_0)$ con i numeri del testo, poi sviluppa e ricava la $y$."];
    case "twoPoints":
      return ["Prima il coefficiente angolare, con i due punti; poi la retta per uno dei due.", "$m = \\dfrac{y_B - y_A}{x_B - x_A}$ (parentesi attorno ai negativi), poi $y - y_A = m(x - x_A)$."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { kind, right, wrong } = answers(model);
  const answer = kind === "number" ? { kind, correct: right, wrong, mode: exact } : { kind, correct: right, wrong };
  return { prompt: promptOf(model), answer, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  if (answer.kind !== "number" && answer.kind !== "expression") return false;
  const at = (x: Rational): Rational | null => rationalAt(answer.correct, "x", x);
  if (model.form === "slope") {
    // Due punti della retta implicita: con x = 0 e x = b, y = (−c − a·x)/b.
    const y = (x: number): Rational => Rational.of(-model.c - model.a * x, model.b);
    const m = y(model.b).sub(y(0)).div(R(model.b));
    return answer.kind === "number" && at(R(0))?.eq(m) === true;
  }
  const points = model.form === "pointSlope" ? [model.P] : [model.A, model.B];
  const passes = points.every((P) => at(P[0])?.eq(P[1]) === true);
  if (model.form === "pointSlope") {
    // E il coefficiente angolare è quello dato: un altro punto, un passo più in là.
    const next = at(model.P[0].add(1));
    return passes && next !== null && next.sub(model.P[1]).eq(model.m);
  }
  return passes;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A02",
  lesson: "V1.M12.L02",
  title: "Equazione della retta",
  levels: [1, 2, 3],
  errors: ["CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "LOG.COPPIA_ORDINATA", "GEO.COEFFICIENTE_ANGOLARE", "CALC.MENO_PARENTESI"],
  limits: { maxInteger: 80, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
