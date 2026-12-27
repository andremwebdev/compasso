// V1.M12.A09.g1 — L'iperbole: semidistanza focale ed eccentricità dall'equazione canonica; centro della
// funzione omografica (risposte: un numero esatto, oppure le coordinate del centro nelle caselle).
//
// Costruzione all'indietro: per l'iperbole si scelgono i semiassi a e b interi (c² = a² + b²) e il secondo
// membro, +1 (fuochi sull'asse x, e = c/a) o −1 (fuochi sull'asse y, e = c/b); per la funzione omografica
// si sceglie prima il centro (−d/c; a/c), poi i coefficienti con ad − bc ≠ 0 (lezione V1.M12.L08).
//
// Livello 1: c di x²/a² − y²/b² = ±1.
// Livello 2: l'eccentricità di x²/a² − y²/b² = ±1.
// Livello 3: il centro di simmetria della funzione omografica y = (ax + b)/(cx + d), punto d'incontro dei
//            due asintoti.
//
// Errori tipici, rifatti sui numeri:
//   GEO.FUOCHI_CONICA           c² = |a² − b²| (la relazione dell'ellisse), oppure c = a + b (i semiassi al
//                               posto dei quadrati);
//   ALG.COEFFICIENTE_INVERTITO  l'eccentricità rovesciata (semiasse / c); nell'omografica x = −c/d;
//   CALC.SEGNO_TRASPORTO        da cx + d = 0, x = d/c;
//   LOG.COPPIA_ORDINATA         le coordinate del centro scambiate.
//
// Verifica: per l'iperbole, i fuochi ±c sull'asse giusto danno la stessa differenza delle distanze (in
// valore assoluto) per vari punti della curva; per l'omografica, la funzione esplode vicino all'ascissa del
// centro e si avvicina all'ordinata per x grande (valori numerici).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, toLatex, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { chain, linearCombination, nl, pl, pointLatex, pointVector, rootForgotten, sl, X } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions, distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M12.A09.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  | { readonly form: "c"; readonly a: number; readonly b: number; readonly right: 1 | -1 }
  | { readonly form: "e"; readonly a: number; readonly b: number; readonly right: 1 | -1 }
  | { readonly form: "homographic"; readonly p: number; readonly q: number; readonly r: number; readonly s: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel(level: number, rng: Rng_): Model {
  if (level <= 2) {
    const [a, b, right] = [rng.int(1, 12), rng.int(1, 12), rng.bool(0.7) ? 1 : -1] as const;
    return level === 1 ? { form: "c", a, b, right } : { form: "e", a, b, right };
  }
  // y = (px + q)/(rx + s): centro (−s/r; p/r).
  const r = rng.int(1, 3);
  const s = rng.intExcept(-9, 9);
  const p = rng.intExcept(-9, 9);
  const q = rng.int(-9, 9);
  return { form: "homographic", p, q, r, s };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "homographic") {
      const { p, q, r, s } = model;
      if (p * s - q * r === 0) continue;
    }
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const cOf = (m: { a: number; b: number }): Surd => Surd.sqrt(m.a * m.a + m.b * m.b);
/** Il semiasse sull'asse dei fuochi: a con +1, b con −1. */
const focalAxis = (m: { a: number; b: number; right: 1 | -1 }): number => (m.right === 1 ? m.a : m.b);
const center = (m: Model & { form: "homographic" }): [Rational, Rational] => [Rational.of(-m.s, m.r), Rational.of(m.p, m.r)];

type Answers = { kind: "number"; right: Expr; wrong: ExpectedWrong<Expr>[] } | { kind: "matrix"; right: Matrix; wrong: ExpectedWrong<Matrix>[] };

function answers(model: Model): Answers {
  if (model.form === "homographic") {
    const [cx, cy] = center(model);
    const right = pointVector([cx, cy]);
    const candidates: { error: ErrorCode; value: Matrix; note?: string }[] = [{ error: "CALC.SEGNO_TRASPORTO", value: pointVector([cx.neg(), cy]) }];
    const inverted = Rational.of(-model.r, model.s);
    if (isClean(inverted, 40, 12)) candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: pointVector([inverted, cy]) });
    candidates.push({ error: "LOG.COPPIA_ORDINATA", value: pointVector([cy, cx]) });
    return { kind: "matrix", right, wrong: distinctWrongMatrices(right, candidates) };
  }
  const { a, b } = model;
  const c = cOf(model);
  const diff = Math.abs(a * a - b * b);
  const ellipse = diff === 0 ? null : Surd.sqrt(diff);
  const sum = Surd.from(Rational.of(a + b));
  const axis = Surd.from(Rational.of(focalAxis(model)));
  const candidates: ({ error: ErrorCode; value: Surd | null; note?: string })[] =
    model.form === "c"
      ? [
          { error: "GEO.FUOCHI_CONICA", value: ellipse },
          { error: "GEO.FUOCHI_CONICA", value: sum },
        ]
      : [
          { error: "GEO.FUOCHI_CONICA", value: ellipse === null ? null : ellipse.div(axis) },
          { error: "GEO.FUOCHI_CONICA", value: sum.div(axis) },
          { error: "ALG.COEFFICIENTE_INVERTITO", value: axis.div(c), note: "L'eccentricità è $c$ diviso il semiasse, con la distanza del fuoco **sopra**. Nell'iperbole i fuochi stanno oltre i vertici, quindi $c$ è maggiore del semiasse ed $e$ è sempre maggiore di $1$: un numero minore di $1$ non può andare bene." },
        ];
  const right = surdExpr(model.form === "c" ? c : c.div(axis));
  return {
    kind: "number",
    right,
    wrong: distinctWrongExpressions(right, candidates.map((cand) => (cand.value === null ? null : { ...cand, value: surdExpr(cand.value) }))),
  };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const over = (letter: string, d: number): string => (d === 1 ? `${letter}^2` : `\\frac{${letter}^2}{${d}}`);
const hyperbola = (m: { a: number; b: number; right: 1 | -1 }): string => `${over("x", m.a * m.a)} - ${over("y", m.b * m.b)} = ${m.right}`;
const homographic = (m: Model & { form: "homographic" }): string =>
  `y = \\dfrac{${toLatex(linearCombination([[m.p, X], [m.q, null]]))}}{${toLatex(linearCombination([[m.r, X], [m.s, null]]))}}`;

function promptOf(model: Model): string {
  if (model.form === "homographic")
    return `Il grafico di $${homographic(model)}$ è un'iperbole equilatera. Qual è il suo centro, il punto in cui si incontrano gli asintoti? Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$.`;
  if (model.form === "c") return `I fuochi dell'iperbole $${hyperbola(model)}$ stanno su uno degli assi, a distanza $c$ dal centro. Quanto vale $c$? Scrivi il valore esatto.`;
  return `Qual è l'eccentricità dell'iperbole $${hyperbola(model)}$? Scrivi il valore esatto.`;
}


function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "homographic") {
    const [cx, cy] = center(model);
    return [
      step(`**L'asintoto verticale.** Dove si annulla il denominatore: $${toLatex(linearCombination([[model.r, X], [model.s, null]]))} = 0$, e $${nl(model.s)}$ passa a destra cambiando segno, poi si divide per $${model.r}$:`, chain(`x = -\\frac{d}{c}`, `-\\frac{${nl(model.s)}}{${pl(model.r)}}`, nl(cx))),
      step("**L'asintoto orizzontale.** Il rapporto dei coefficienti di $x$:", chain(`y = \\frac{a}{c}`, `\\frac{${nl(model.p)}}{${pl(model.r)}}`, nl(cy))),
      step(`**Il centro** è il punto d'incontro dei due asintoti, prima l'ascissa e poi l'ordinata: $${pointLatex([cx, cy])}$. Le condizioni ci sono: $c = ${model.r} \\ne 0$ e $ad - bc = ${model.p * model.s - model.q * model.r} \\ne 0$.`),
    ];
  }
  const c = cOf(model);
  const s = focalAxis(model);
  const steps: SolutionStep[] = [
    step(`**I semiassi.** Sono le radici dei denominatori: $a = ${model.a}$, $b = ${model.b}$. Il secondo membro è $${model.right}$: i fuochi sono sull'asse $${model.right === 1 ? "x" : "y"}$.`),
    step("**I fuochi.** Nell'iperbole $c^2 = a^2 + b^2$, con il **più**: i fuochi stanno oltre i vertici.", chain(`c = \\sqrt{${model.a * model.a} + ${model.b * model.b}}`, `\\sqrt{${model.a * model.a + model.b * model.b}}`, sl(c))),
  ];
  if (model.form === "e")
    steps.push(step(`**L'eccentricità** è $c$ diviso il semiasse sull'asse dei fuochi, $${model.right === 1 ? "a" : "b"} = ${s}$: è maggiore di $1$.`, chain(`e = \\frac{${sl(c)}}{${s}}`, sl(c.div(Surd.from(Rational.of(s)))))));
  return steps;
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.form === "homographic")
    return ["Gli asintoti di una funzione omografica sono paralleli agli assi: dove si annulla il denominatore, e quale valore si avvicina $y$ per $x$ grande?", "Asintoti $x = -\\dfrac{d}{c}$ e $y = \\dfrac{a}{c}$, con $a$, $b$, $c$, $d$ i coefficienti di $\\dfrac{ax + b}{cx + d}$; il centro li ha come coordinate."];
  return [
    "Nell'iperbole, quale relazione lega $a$, $b$ e $c$? È diversa da quella dell'ellisse.",
    model.form === "c" ? "$c^2 = a^2 + b^2$: i quadrati dei semiassi, sommati." : "$c^2 = a^2 + b^2$; poi $e = \\dfrac{c}{a}$ con $+1$ al secondo membro, $e = \\dfrac{c}{b}$ con $-1$.",
  ];
}

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (a.kind === "matrix" || model.form === "homographic") return a;
  const { b, right } = model;
  const late = model.form === "c"
    ? rootForgotten(model.a ** 2 + b ** 2, "della semidistanza focale")
    : {
        error: "GEO.FUOCHI_CONICA" as const,
        value: surdExpr(cOf(model).div(Surd.from(Rational.of(right === 1 ? b : model.a)))),
        note: `La distanza del fuoco è giusta, il semiasse no: si divide per quello **dell'asse su cui stanno i fuochi**. ${right === 1 ? "Con $1$ a destra è l'asse $x$, e il semiasse è $a$." : "Con $-1$ a destra è l'asse $y$, e il semiasse è $b$."}`,
      };
  return { ...a, wrong: distinctWrongExpressions(a.right, [late, ...a.wrong]) };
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
  if (model.form === "homographic") {
    if (answer.kind !== "matrix") return false;
    const [u, v] = answer.correct.rows.map((row) => evaluate(row[0] as Expr)) as [number, number];
    const g = (x: number): number => (model.p * x + model.q) / (model.r * x + model.s);
    return Math.abs(g(u + 1e-7)) > 1e5 && Math.abs(g(1e9) - v) < 1e-6 && Math.abs(g(-1e9) - v) < 1e-6;
  }
  if (answer.kind !== "number") return false;
  const value = evaluate(answer.correct);
  // c dalla risposta: per l'eccentricità, c = e · semiasse dei fuochi.
  const c = model.form === "c" ? value : value * focalAxis(model);
  const onX = model.right === 1;
  // Punti dei rami: con +1, (±a·cosh t; b·sinh t); con −1, (a·sinh t; ±b·cosh t).
  const points = [-1.3, -0.4, 0, 0.7, 1.9].map((t) => (onX ? [model.a * Math.cosh(t), model.b * Math.sinh(t)] : [model.a * Math.sinh(t), model.b * Math.cosh(t)]) as [number, number]);
  const F1: [number, number] = onX ? [c, 0] : [0, c];
  const F2: [number, number] = onX ? [-c, 0] : [0, -c];
  const differences = points.map(([x, y]) => Math.abs(Math.hypot(x - F1[0], y - F1[1]) - Math.hypot(x - F2[0], y - F2[1])));
  // La differenza deve valere 2 · (semiasse dei fuochi) per tutti i punti.
  return differences.every((d) => Math.abs(d - 2 * focalAxis(model)) < 1e-6);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A09",
  lesson: "V1.M12.L08",
  title: "L'iperbole",
  levels: [1, 2, 3],
  errors: ["GEO.FUOCHI_CONICA", "ALG.COEFFICIENTE_INVERTITO", "CALC.SEGNO_TRASPORTO", "LOG.COPPIA_ORDINATA", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 300, maxDenominator: 300 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
