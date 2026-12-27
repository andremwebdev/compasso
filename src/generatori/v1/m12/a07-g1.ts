// V1.M12.A07.g1 — La parabola: vertice, fuoco, direttrice; parabola e retta tangente (risposte: le
// coordinate di un punto nelle caselle, oppure un numero).
//
// Costruzione all'indietro: si sceglie prima a e il vertice V (ascissa intera), poi b = −2a·x_V e c; il
// fuoco sta a 1/(4a) dal vertice lungo l'asse e la direttrice dall'altra parte (lezione V1.M12.L06).
// Per la tangente si sceglie la parabola e il coefficiente m della retta, e k viene dal discriminante nullo.
//
// Livello 1: il fuoco o la direttrice di y = ax²; il vertice di y = ax² + bx + c.
// Livello 2: il fuoco o la direttrice di y = ax² + bx + c.
// Livello 3: il valore di k per cui la retta y = mx + k è tangente alla parabola y = ax² + bx + c.
//
// Errori tipici, rifatti sui numeri:
//   GEO.FUOCO_PARABOLA       la distanza dal vertice a/4 o 4a invece di 1/(4a);
//   ALG.FORMULA_RISOLUTIVA   x_V = b/(2a) (il segno di b non cambiato) o x_V = −b/a (il 2 dimenticato),
//                            con tutto il resto calcolato da lì;
//   CALC.SEGNO_TRASPORTO     nel sistema, k (o mx) portato a sinistra senza cambiare segno;
//   ALG.QUADRATO_BINOMIO     nel discriminante (b − m)² = b² + m².
//
// Verifica: il vertice si trova per simmetria (le ascisse 0 e −b/a hanno la stessa ordinata c), poi il
// punto della risposta si controlla con la definizione (punti della parabola equidistanti dal fuoco e
// dalla direttrice); per la tangente, nel punto di contatto la retta e la parabola hanno lo stesso valore
// e la stessa pendenza 2ax + b.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, pow, toLatex, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { explicitLatex, linearCombination, nl, pl, pointLatex, pointVector, R, X } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { distinctWrongExpressions, distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M12.A07.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  /** Fuoco di y = ax² (b = c = 0), vertice, fuoco o direttrice di y = ax² + bx + c. */
  | { readonly form: "focus0" | "vertex" | "focus" | "directrix"; readonly a: Rational; readonly b: Rational; readonly c: Rational }
  /** k della tangente y = mx + k alla parabola. */
  | { readonly form: "tangent"; readonly a: Rational; readonly b: Rational; readonly c: Rational; readonly m: Rational };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Coefficienti a di y = ax² con fuoco e risposte pulite (a = ±1/4 no: 4a = 1/(4a)). */
const A_SIMPLE = [1, 2, 3, 4, 5, 6, Rational.of(1, 2), Rational.of(1, 3), Rational.of(1, 5), Rational.of(1, 6), Rational.of(1, 8), Rational.of(1, 12), Rational.of(3, 2), Rational.of(3, 4)] as const;

function buildLevel(level: number, rng: Rng_): Model {
  const sign = rng.sign();
  if (level === 1 && rng.bool()) return { form: rng.bool(0.6) ? "focus0" : "directrix", a: R(rng.pick(A_SIMPLE)).mul(sign), b: R(0), c: R(0) };
  if (level === 3) {
    const a = R(rng.pick([1, 2] as const) * sign);
    return { form: "tangent", a, b: R(rng.intExcept(-6, 6)), c: R(rng.int(-6, 6)), m: R(rng.intExcept(-6, 6)) };
  }
  // Vertice con ascissa intera: b = −2a·x_V.
  const a = R(level === 1 ? rng.pick([1, 2, 3] as const) : rng.pick([1, 2, Rational.of(1, 2)] as const)).mul(sign);
  const xV = rng.intExcept(-3, 3);
  const b = a.mul(-2 * xV);
  const form = level === 1 ? "vertex" : rng.pick(["focus", "directrix"] as const);
  return { form, a, b, c: R(rng.int(-6, 6)) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "tangent" && (model.b.eq(model.m) || !isClean(tangentK(model), 60, 8))) continue;
    if (model.form !== "tangent") {
      const { focus, directrix } = focusAndDirectrix(model, xVertex(model), model.a.mul(4).inv());
      if (![...focus, directrix].every((v) => isClean(v, 200, 48))) continue;
    }
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const f = (model: Model, x: Rational): Rational => model.a.mul(x).mul(x).add(model.b.mul(x)).add(model.c);

/** Il vertice con l'ascissa data (giusta o sbagliata): (x; f(x)). */
const vertexAt = (model: Model, x: Rational): [Rational, Rational] => [x, f(model, x)];
const xVertex = (model: Model): Rational => model.b.neg().div(model.a.mul(2));

/** Il fuoco e la direttrice a distanza p dal vertice (p = 1/(4a), o quella sbagliata). */
function focusAndDirectrix(model: Model, x: Rational, p: Rational): { focus: [Rational, Rational]; directrix: Rational } {
  const [vx, vy] = vertexAt(model, x);
  return { focus: [vx, vy.add(p)], directrix: vy.sub(p) };
}

/** k = c − (b − m)²/(4a). */
const tangentK = (model: Model & { form: "tangent" }, b = model.b.sub(model.m).pow(2)): Rational => model.c.sub(b.div(model.a.mul(4)));

type Answers = { kind: "matrix"; right: Matrix; wrong: ExpectedWrong<Matrix>[] } | { kind: "number"; right: Expr; wrong: ExpectedWrong<Expr>[] };

function answers(model: Model): Answers {
  if (model.form === "tangent") {
    const right = num(tangentK(model));
    const k = tangentK(model);
    const candidates: { error: ErrorCode; value: Expr }[] = [
      { error: "CALC.SEGNO_TRASPORTO", value: num(k.neg()) },
      { error: "CALC.SEGNO_TRASPORTO", value: num(tangentK(model, model.b.add(model.m).pow(2))) },
      { error: "ALG.QUADRATO_BINOMIO", value: num(tangentK(model, model.b.pow(2).add(model.m.pow(2)))) },
    ];
    return { kind: "number", right, wrong: distinctWrongExpressions(right, candidates.filter((c) => c.value.kind === "num" && isClean(c.value.value, 60, 8))) };
  }
  const p = model.a.mul(4).inv();
  const xs: { error: ErrorCode; x: Rational; p: Rational }[] = [
    { error: "GEO.FUOCO_PARABOLA", x: xVertex(model), p: model.a.div(4) },
    { error: "GEO.FUOCO_PARABOLA", x: xVertex(model), p: model.a.mul(4) },
  ];
  if (!model.b.isZero()) {
    xs.push({ error: "ALG.FORMULA_RISOLUTIVA", x: xVertex(model).neg(), p });
    if (model.form === "vertex") xs.push({ error: "ALG.FORMULA_RISOLUTIVA", x: xVertex(model).mul(2), p });
  }
  if (model.form === "directrix") {
    const right = num(focusAndDirectrix(model, xVertex(model), p).directrix);
    const candidates = xs.map(({ error, x, p: q }) => ({ error, value: num(focusAndDirectrix(model, x, q).directrix) })).filter((c) => c.value.kind === "num" && isClean(c.value.value, 200, 48));
    return { kind: "number", right, wrong: distinctWrongExpressions(right, candidates) };
  }
  if (model.form === "vertex") {
    const right = pointVector(vertexAt(model, xVertex(model)));
    const candidates = xs.filter((c) => c.error === "ALG.FORMULA_RISOLUTIVA").map(({ error, x }) => ({ error, value: pointVector(vertexAt(model, x)) }));
    return { kind: "matrix", right, wrong: distinctWrongMatrices(right, candidates) };
  }
  const right = pointVector(focusAndDirectrix(model, xVertex(model), p).focus);
  const candidates = xs
    .map(({ error, x, p: q }) => ({ error, focus: focusAndDirectrix(model, x, q).focus }))
    .filter(({ focus }) => focus.every((v) => isClean(v, 200, 48)))
    .map(({ error, focus }) => ({ error, value: pointVector(focus) }));
  return { kind: "matrix", right, wrong: distinctWrongMatrices(right, candidates) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const parabola = (model: Model): string => `y = ${toLatex(linearCombination([[model.a, pow(X, 2)], [model.b, X], [model.c, null]]))}`;
const FILL = "Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$.";

function promptOf(model: Model): string {
  switch (model.form) {
    case "focus0":
    case "focus":
      return `Qual è il fuoco della parabola $${parabola(model)}$? ${FILL}`;
    case "vertex":
      return `Qual è il vertice della parabola $${parabola(model)}$? ${FILL}`;
    case "directrix":
      return `La direttrice della parabola $${parabola(model)}$ è la retta $y = k$. Quanto vale $k$? Scrivi il valore esatto.`;
    case "tangent":
      return `Per quale valore di $k$ la retta $y = ${toLatex(linearCombination([[model.m, X]]))} + k$ è tangente alla parabola $${parabola(model)}$? Scrivi il valore esatto.`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "tangent") {
    const { a, b, c, m } = model;
    const k = tangentK(model);
    const bm = b.sub(m);
    const x0 = bm.neg().div(a.mul(2));
    return [
      step("**Il sistema.** Si uguagliano le due $y$ e si porta tutto a sinistra: $mx$ e $k$ cambiano segno.", `${toLatex(linearCombination([[a, pow(X, 2)], [b, X], [c, null]]))} = ${toLatex(linearCombination([[m, X]]))} + k \\quad\\Longrightarrow\\quad ${toLatex(linearCombination([[a, pow(X, 2)], [bm, X], [c, null]]))} - k = 0`),
      step("**Tangente: discriminante nullo.** Una sola soluzione, contata due volte:", `\\Delta = ${pl(bm)}^2 - 4 \\cdot ${pl(a)} \\cdot \\left(${nl(c)} - k\\right) = 0`),
      step(`**Ricava $k$.** $${nl(bm.pow(2))} ${a.sign() > 0 ? "-" : "+"} ${nl(a.mul(4).abs())}\\left(${nl(c)} - k\\right) = 0$, quindi $${nl(c)} - k = ${nl(bm.pow(2).div(a.mul(4)))}$:`, `k = ${nl(k)}`),
      step(`**Controllo.** Con $k = ${nl(k)}$ l'equazione ha la soluzione doppia $x = -\\dfrac{${nl(bm)}}{2 \\cdot ${pl(a)}} = ${nl(x0)}$: la retta tocca la parabola nel punto $${pointLatex([x0, f(model, x0)])}$.`),
    ];
  }
  const p = model.a.mul(4).inv();
  const xV = xVertex(model);
  const [vx, vy] = vertexAt(model, xV);
  const steps: SolutionStep[] = [];
  if (model.form === "focus0") {
    steps.push(step(`**Il vertice è l'origine.** Per $y = ax^2$ il fuoco è $\\left(0;\\ \\dfrac{1}{4a}\\right)$, con $a = ${nl(model.a)}$ al **denominatore**:`, `\\frac{1}{4a} = \\frac{1}{4 \\cdot ${pl(model.a)}} = ${nl(p)} \\qquad F${pointLatex([0, p])}`));
    return steps;
  }
  if (model.b.isZero() && model.c.isZero()) steps.push(step("**Il vertice è l'origine**: la parabola è $y = ax^2$, con $V(0;\\ 0)$."));
  else steps.push(step(`**Il vertice.** $x_V = -\\dfrac{b}{2a} = -\\dfrac{${nl(model.b)}}{2 \\cdot ${pl(model.a)}} = ${nl(xV)}$, e l'ordinata si trova sostituendo:`, `y_V = ${nl(model.a)} \\cdot ${pl(xV)}^2 ${model.b.sign() < 0 ? "-" : "+"} ${nl(model.b.abs())} \\cdot ${pl(xV)}${model.c.isZero() ? "" : ` ${model.c.sign() < 0 ? "-" : "+"} ${nl(model.c.abs())}`} = ${nl(vy)} \\qquad V${pointLatex([vx, vy])}`));
  if (model.form === "vertex") return steps;
  steps.push(step(`**Dal vertice al fuoco.** $\\dfrac{1}{4a} = \\dfrac{1}{4 \\cdot ${pl(model.a)}} = ${nl(p)}$${p.sign() < 0 ? `, cioè una distanza di $${nl(p.abs())}$ verso il basso` : ""}: ${model.a.sign() > 0 ? "con $a > 0$ il fuoco sta sopra il vertice e la direttrice sotto" : "con $a < 0$ il fuoco sta sotto il vertice e la direttrice sopra"}.`));
  if (model.form === "focus") steps.push(step("**Il fuoco**, sull'asse, a quota $y_V + \\dfrac{1}{4a}$:", `F\\left(${nl(vx)};\\ ${nl(vy)} ${p.sign() < 0 ? "-" : "+"} ${nl(p.abs())}\\right) = ${pointLatex([vx, vy.add(p)])}`));
  else steps.push(step("**La direttrice**, a quota $y_V - \\dfrac{1}{4a}$:", `y = ${nl(vy)} ${p.sign() < 0 ? "+" : "-"} ${nl(p.abs())} = ${nl(vy.sub(p))}`));
  return steps;
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "focus0":
      return ["Il vertice è l'origine: a che distanza da lui sta il fuoco?", "Per $y = ax^2$ il fuoco è $\\left(0;\\ \\dfrac{1}{4a}\\right)$: $a$ va al denominatore."];
    case "vertex":
      return ["L'ascissa del vertice si legge da $a$ e $b$: con quale formula?", "$x_V = -\\dfrac{b}{2a}$, con il segno di $b$ cambiato e $2a$ sotto; poi sostituisci $x_V$ nell'equazione."];
    case "focus":
    case "directrix":
      return ["Prima il vertice: fuoco e direttrice stanno sull'asse, alla stessa distanza da lui.", "$V\\left(-\\dfrac{b}{2a};\\ y_V\\right)$; la distanza è $\\dfrac{1}{4|a|}$: il fuoco sta dentro la concavità, la direttrice dall'altra parte."];
    case "tangent":
      return ["I punti comuni a retta e parabola sono le soluzioni del sistema: quando la retta è tangente?", "Uguaglia le due $y$, porta tutto a sinistra (cambiando i segni) e imponi che il discriminante sia nullo."];
  }
}

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (model.form === "tangent" || model.form === "vertex") return a;
  // Fuoco e direttrice scambiati di posto, uno sopra e l'altra sotto il vertice.
  const swapped = focusAndDirectrix(model, xVertex(model), model.a.mul(4).inv().neg());
  const error = "GEO.FUOCO_PARABOLA" as const;
  const note = `La distanza dal vertice è giusta, il lato no: il **fuoco** sta dalla parte verso cui la parabola si apre, la direttrice dalla parte opposta. Qui $a$ è ${model.a.sign() > 0 ? "positivo e la parabola si apre verso l'alto" : "negativo e la parabola si apre verso il basso"}.`;
  return a.kind === "matrix"
    ? { ...a, wrong: distinctWrongMatrices(a.right, [{ error, value: pointVector(swapped.focus), note }, ...a.wrong]) }
    : { ...a, wrong: distinctWrongExpressions(a.right, [{ error, value: num(swapped.directrix), note }, ...a.wrong]) };
}

function draftOf(model: Model): ExerciseDraft {
  const a = shownAnswers(model);
  const answer = a.kind === "matrix" ? { kind: "matrix" as const, correct: a.right, wrong: a.wrong } : { kind: "number" as const, correct: a.right, wrong: a.wrong, mode: exact };
  return { prompt: promptOf(model), answer, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  const fx = (x: number): number => model.a.toNumber() * x * x + model.b.toNumber() * x + model.c.toNumber();
  if (model.form === "tangent") {
    if (answer.kind !== "number") return false;
    const k = evaluate(answer.correct);
    const m = model.m.toNumber();
    // Punto di contatto dove la pendenza della parabola, 2ax + b, vale m: lì i due valori coincidono.
    const x0 = (m - model.b.toNumber()) / (2 * model.a.toNumber());
    return Math.abs(fx(x0) - (m * x0 + k)) < 1e-9;
  }
  // Vertice per simmetria: le ascisse 0 e −b/a hanno la stessa ordinata c.
  const xV = -model.b.toNumber() / model.a.toNumber() / 2;
  const yV = fx(xV);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9;
  if (answer.kind === "matrix") {
    const [u, v] = answer.correct.rows.map((row) => evaluate(row[0] as Expr)) as [number, number];
    if (model.form === "vertex") return close(u, xV) && close(v, yV) && [1, 2, 3].every((t) => close(fx(xV + t), fx(xV - t)));
    // Fuoco (u; v) e direttrice simmetrica rispetto al vertice: ogni punto della parabola è equidistante.
    const d = 2 * yV - v;
    return [-3, -1, 0, 2, 5].every((x) => close(Math.hypot(x - u, fx(x) - v), Math.abs(fx(x) - d)));
  }
  if (answer.kind !== "number") return false;
  const d = evaluate(answer.correct);
  const focusY = 2 * yV - d;
  return [-3, -1, 0, 2, 5].every((x) => close(Math.hypot(x - xV, fx(x) - focusY), Math.abs(fx(x) - d)));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A07",
  lesson: "V1.M12.L06",
  title: "La parabola",
  levels: [1, 2, 3],
  errors: ["GEO.FUOCO_PARABOLA", "ALG.FORMULA_RISOLUTIVA", "CALC.SEGNO_TRASPORTO", "ALG.QUADRATO_BINOMIO"],
  limits: { maxInteger: 200, maxDenominator: 48 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
