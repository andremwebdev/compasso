// V1.M12.A06.g1 — La circonferenza: centro e raggio dall'equazione, equazione da centro e punto, tangente in
// un punto (risposte: le coordinate del centro nelle caselle, il raggio esatto, il primo membro
// dell'equazione x² + y² + ax + by + c = 0, il secondo membro della tangente y = mx + q).
//
// Costruzione all'indietro: si sceglie prima il centro C (coordinate intere) e il raggio (o un punto P
// della circonferenza, con CP = (u; v) interi), poi si scrive l'equazione sviluppata: a = −2x₀,
// b = −2y₀, c = x₀² + y₀² − r² (lezione V1.M12.L05).
//
// Livello 1: il centro o il raggio di x² + y² + ax + by + c = 0.
// Livello 2: l'equazione della circonferenza di centro C che passa per P, nella forma sviluppata.
// Livello 3: la tangente nel punto P della circonferenza data in forma sviluppata; oppure il raggio di
//            k(x² + y²) + … = 0, da dividere prima per k.
//
// Errori tipici, rifatti sui numeri:
//   GEO.CENTRO_RAGGIO             centro senza cambiare segno, o senza dividere per 2; raggio con a² + b² al
//                                 posto di a²/4 + b²/4, o con + c; coefficienti non divisi per k; nella
//                                 tangente, il centro letto con i segni sbagliati;
//   ALG.QUADRATO_BINOMIO          (x − x₀)² sviluppato senza il doppio prodotto;
//   ALG.RADICE_SOMMA              il raggio CP preso come |Δx| + |Δy|;
//   GEO.PERPENDICOLARE_RECIPROCO  la tangente con −m o 1/m del raggio CP, invece dell'antireciproco.
//
// Verifica: il centro e il raggio si ritrovano completando il quadrato in punti della curva (i quattro
// punti C ± (r; 0), C ± (0; r) annullano l'equazione); l'equazione scritta si annulla in P e in tre altri
// punti a distanza r da C; la tangente passa per P e il centro ha da lei distanza r (virgola mobile).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, pow, substitute, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { explicitLatex, ex, lineExpr, linearCombination, nl, pl, pointLatex, pointVector, R, sl, X, Y } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions, distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M12.A06.g1";
type Rng_ = GeneratorContext["rng"];
type Pt = readonly [Rational, Rational];

type Model =
  /** Centro o raggio di x² + y² + ax + by + c = 0 (moltiplicata per k ≠ 1 al livello 3). */
  | { readonly form: "center"; readonly C: Pt; readonly r2: number; readonly k: number }
  | { readonly form: "radius"; readonly C: Pt; readonly r2: number; readonly k: number }
  /** L'equazione di centro C per P. */
  | { readonly form: "equation"; readonly C: Pt; readonly P: Pt }
  /** La tangente in P alla circonferenza di centro C per P. */
  | { readonly form: "tangent"; readonly C: Pt; readonly P: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pt = (x: number, y: number): Pt => [R(x), R(y)];

function buildLevel(level: number, rng: Rng_): Model {
  const C = pt(rng.intExcept(-5, 5), rng.intExcept(-5, 5));
  if (level === 1) return rng.bool() ? { form: "center", C, r2: rng.int(1, 40), k: 1 } : { form: "radius", C, r2: rng.int(1, 40), k: 1 };
  const u = rng.intExcept(-4, 4);
  const v = rng.intExcept(-4, 4);
  const P: Pt = [C[0].add(u), C[1].add(v)];
  if (level === 2) return { form: "equation", C, P };
  if (rng.bool(0.3)) return { form: "radius", C, r2: rng.int(1, 30), k: rng.pick([2, 3, 4] as const) };
  return { form: "tangent", C, P };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "center" || model.form === "radius") {
      // Il termine noto non nullo e diverso da r², così «+ c» e «− c» non coincidono.
      if (constantOf(model.C, model.r2).isZero()) continue;
    } else {
      const u = model.P[0].sub(model.C[0]);
      const v = model.P[1].sub(model.C[1]);
      if (model.form === "tangent" && u.abs().eq(v.abs())) continue;
    }
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

/** c = x₀² + y₀² − r². */
const constantOf = (C: Pt, r2: number | Rational): Rational => C[0].mul(C[0]).add(C[1].mul(C[1])).sub(r2);

/** Il primo membro x² + y² + ax + by + c, moltiplicato per k. */
function firstMember(C: Pt, r2: number | Rational, k = 1): Expr {
  return linearCombination([
    [k, pow(X, 2)],
    [k, pow(Y, 2)],
    [C[0].mul(-2 * k), X],
    [C[1].mul(-2 * k), Y],
    [constantOf(C, r2).mul(k), null],
  ]);
}

const squared = (P: Pt, C: Pt): Rational => P[0].sub(C[0]).pow(2).add(P[1].sub(C[1]).pow(2));

type Answers =
  | { kind: "matrix"; right: Matrix; wrong: ExpectedWrong<Matrix>[] }
  | { kind: "number" | "expression"; right: Expr; wrong: ExpectedWrong<Expr>[] };

function answers(model: Model): Answers {
  if (model.form === "center") {
    const { C } = model;
    const right = pointVector(C);
    const wrong = distinctWrongMatrices(right, [
      { error: "GEO.CENTRO_RAGGIO", value: pointVector([C[0].neg(), C[1].neg()]) },
      { error: "GEO.CENTRO_RAGGIO", value: pointVector([C[0].mul(2), C[1].mul(2)]) },
    ]);
    return { kind: "matrix", right, wrong };
  }
  if (model.form === "radius") {
    const { C, r2, k } = model;
    const a = C[0].mul(-2);
    const b = C[1].mul(-2);
    const c = constantOf(C, r2);
    const root = (v: Rational): Expr | null => (v.sign() > 0 ? surdExpr(Surd.sqrt(v)) : null);
    const candidates: ({ error: ErrorCode; value: Expr | null })[] = [
      { error: "GEO.CENTRO_RAGGIO", value: root(a.mul(a).add(b.mul(b)).sub(c)) },
      { error: "GEO.CENTRO_RAGGIO", value: root(a.mul(a).div(4).add(b.mul(b).div(4)).add(c)) },
    ];
    // Senza dividere per k: i coefficienti ka, kb, kc nelle formule.
    if (k !== 1) candidates.push({ error: "GEO.CENTRO_RAGGIO", value: root(a.mul(k).pow(2).div(4).add(b.mul(k).pow(2).div(4)).sub(c.mul(k))) });
    const right = surdExpr(Surd.sqrt(r2));
    const wrong = distinctWrongExpressions(right, candidates.map((cand) => (cand.value === null ? null : { error: cand.error, value: cand.value })));
    return { kind: "number", right, wrong };
  }
  const { C, P } = model;
  const r2 = squared(P, C);
  if (model.form === "equation") {
    const dx = P[0].sub(C[0]).abs();
    const dy = P[1].sub(C[1]).abs();
    const right = firstMember(C, r2);
    const noDouble = linearCombination([[1, pow(X, 2)], [1, pow(Y, 2)], [constantOf(C, r2), null]]);
    const wrong = distinctWrongExpressions(right, [
      { error: "ALG.QUADRATO_BINOMIO", value: noDouble },
      { error: "GEO.CENTRO_RAGGIO", value: firstMember([C[0].neg(), C[1].neg()], r2) },
      { error: "ALG.RADICE_SOMMA", value: firstMember(C, dx.add(dy).pow(2)) },
    ]);
    return { kind: "expression", right, wrong };
  }
  // La tangente: perpendicolare al raggio CP, per P.
  const mCP = P[1].sub(C[1]).div(P[0].sub(C[0]));
  const through = (m: Rational): Expr | null => {
    const q = P[1].sub(m.mul(P[0]));
    return isClean(m, 80, 12) && isClean(q, 80, 12) ? lineExpr(m, q) : null;
  };
  const m = mCP.inv().neg();
  const right = lineExpr(m, P[1].sub(m.mul(P[0])));
  // Il centro letto con i segni sbagliati: C' = −C, e la tangente perpendicolare a C'P.
  const dxWrong = P[0].add(C[0]);
  const wrongRadius = dxWrong.isZero() ? null : P[1].add(C[1]).div(dxWrong);
  const candidates: ({ error: ErrorCode; value: Expr | null })[] = [
    { error: "GEO.PERPENDICOLARE_RECIPROCO", value: through(mCP.neg()) },
    { error: "GEO.PERPENDICOLARE_RECIPROCO", value: through(mCP.inv()) },
    { error: "GEO.CENTRO_RAGGIO", value: wrongRadius === null || wrongRadius.isZero() ? null : through(wrongRadius.inv().neg()) },
  ];
  const wrong = distinctWrongExpressions(right, candidates.map((cand) => (cand.value === null ? null : { error: cand.error, value: cand.value })));
  return { kind: "expression", right, wrong };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const equationLatex = (C: Pt, r2: number | Rational, k = 1): string => `${ex(firstMember(C, r2, k))} = 0`;

function promptOf(model: Model): string {
  switch (model.form) {
    case "center":
      return `Qual è il centro della circonferenza $${equationLatex(model.C, model.r2)}$? Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$.`;
    case "radius":
      return `Quanto vale il raggio della circonferenza $${equationLatex(model.C, model.r2, model.k)}$? Scrivi il valore esatto.`;
    case "equation":
      return `Scrivi l'equazione della circonferenza di centro $C${pointLatex(model.C)}$ che passa per $P${pointLatex(model.P)}$, nella forma $x^2 + y^2 + ax + by + c = 0$: nella casella va solo il primo membro, sviluppato.`;
    case "tangent":
      return `Il punto $P${pointLatex(model.P)}$ sta sulla circonferenza $${equationLatex(model.C, squared(model.P, model.C))}$. Trova la retta tangente in $P$. Scrivi la sua equazione esplicita $y = mx + q$: nella casella va solo il secondo membro.`;
  }
}

/** Centro e raggio letti dall'equazione: i passaggi comuni. */
function readSteps(C: Pt, r2: Rational): SolutionStep[] {
  const a = C[0].mul(-2);
  const b = C[1].mul(-2);
  const c = constantOf(C, r2);
  return [
    step(`**Il centro.** $a = ${nl(a)}$, $b = ${nl(b)}$: le coordinate sono le metà, con il segno cambiato:`, `C\\left(-\\frac{${nl(a)}}{2};\\ -\\frac{${nl(b)}}{2}\\right) = ${pointLatex(C)}`),
    step(`**Il raggio.** $r^2 = \\dfrac{a^2}{4} + \\dfrac{b^2}{4} - c$, con $c = ${nl(c)}$:`, `r^2 = ${pl(C[0])}^2 + ${pl(C[1])}^2 - ${pl(c)} = ${nl(r2)} \\qquad r = ${sl(Surd.sqrt(r2))}`),
  ];
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "center" || model.form === "radius") {
    const steps = readSteps(model.C, R(model.r2));
    if (model.k !== 1) steps.unshift(step(`**Coefficiente 1.** $x^2$ e $y^2$ devono avere coefficiente $1$: si dividono i due membri per $${model.k}$:`, equationLatex(model.C, model.r2)));
    return model.form === "center" ? steps.slice(0, 1) : steps;
  }
  const { C, P } = model;
  const r2 = squared(P, C);
  const shifted = (letter: string, v: Rational): string => (v.isZero() ? letter : `\\left(${letter} ${v.sign() > 0 ? "-" : "+"} ${nl(v.abs())}\\right)`);
  if (model.form === "equation") {
    return [
      step(`**Il raggio.** È la distanza tra $C$ e $P$: $r^2 = \\overline{CP}^{\\,2} = ${pl(P[0].sub(C[0]))}^2 + ${pl(P[1].sub(C[1]))}^2 = ${nl(r2)}$.`),
      step("**L'equazione.** $(x - x_0)^2 + (y - y_0)^2 = r^2$:", `${shifted("x", C[0])}^2 + ${shifted("y", C[1])}^2 = ${nl(r2)}`),
      step("**Sviluppa**, con il doppio prodotto, e porta tutto a sinistra:", equationLatex(C, r2)),
    ];
  }
  const mCP = P[1].sub(C[1]).div(P[0].sub(C[0]));
  const m = mCP.inv().neg();
  const q = P[1].sub(m.mul(P[0]));
  return [
    readSteps(C, r2)[0] as SolutionStep,
    step(`**Il raggio $CP$.** $m_{CP} = \\dfrac{${nl(P[1])} - ${pl(C[1])}}{${nl(P[0])} - ${pl(C[0])}} = ${nl(mCP)}$.`),
    step(`**La tangente è perpendicolare al raggio.** $m = -\\dfrac{1}{m_{CP}} = ${nl(m)}$ ([[V1.M12.T03]]); per $P$, $q = ${nl(P[1])} - ${pl(m)} \\cdot ${pl(P[0])} = ${nl(q)}$:`, explicitLatex(m, q)),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "center":
      return ["Il centro si legge dai coefficienti di $x$ e di $y$: con quale regola?", "$C\\left(-\\dfrac{a}{2};\\ -\\dfrac{b}{2}\\right)$: metà dei coefficienti, con il segno cambiato."];
    case "radius":
      return [
        model.k === 1 ? "Prima il centro, poi il raggio: che cosa entra nella formula del raggio?" : "Controlla i coefficienti di $x^2$ e $y^2$: per leggere centro e raggio devono valere $1$.",
        "$r = \\sqrt{\\dfrac{a^2}{4} + \\dfrac{b^2}{4} - c}$: i quadrati delle metà, e il termine noto con il segno cambiato.",
      ];
    case "equation":
      return ["Per scrivere l'equazione servono centro e raggio: il raggio quanto vale?", "Il raggio è la distanza $\\overline{CP}$; poi $(x - x_0)^2 + (y - y_0)^2 = r^2$, da sviluppare con il doppio prodotto."];
    case "tangent":
      return ["La tangente in un punto è perpendicolare al raggio che arriva in quel punto: ti serve il centro.", "Centro $\\left(-\\dfrac{a}{2};\\ -\\dfrac{b}{2}\\right)$, poi il coefficiente angolare di $CP$, poi l'antireciproco, poi la retta per $P$."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const a = answers(model);
  const answer =
    a.kind === "matrix"
      ? { kind: "matrix" as const, correct: a.right, wrong: a.wrong }
      : a.kind === "number"
        ? { kind: "number" as const, correct: a.right, wrong: a.wrong, mode: exact }
        : model.form === "equation"
          ? { kind: "expression" as const, correct: a.right, wrong: a.wrong, form: ["expanded"] as const }
          : { kind: "expression" as const, correct: a.right, wrong: a.wrong };
  return { prompt: promptOf(model), answer, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il valore del primo membro in (x; y), in virgola mobile. */
const valueAt = (e: Expr, x: number, y: number): number => evaluate(substitute(e, { x: num(Rational.of(Math.round(x * 1e6), 1e6)), y: num(Rational.of(Math.round(y * 1e6), 1e6)) }));

function verify(exercise: Exercise): boolean {
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  const [cx, cy] = [model.C[0].toNumber(), model.C[1].toNumber()];
  const close = (u: number, v: number, eps = 1e-9): boolean => Math.abs(u - v) < eps;
  if (model.form === "center" || model.form === "radius") {
    // L'equazione del testo si annulla nei quattro punti C ± (r; 0), C ± (0; r) del centro e del raggio della risposta.
    const shown = firstMember(model.C, model.r2, model.k);
    let center: [number, number] = [cx, cy];
    let r = Math.sqrt(model.r2);
    if (answer.kind === "matrix") center = answer.correct.rows.map((row) => evaluate(row[0] as Expr)) as [number, number];
    else if (answer.kind === "number") r = evaluate(answer.correct);
    else return false;
    const points: [number, number][] = [[center[0] + r, center[1]], [center[0] - r, center[1]], [center[0], center[1] + r], [center[0], center[1] - r]];
    return points.every(([x, y]) => close(valueAt(shown, x, y), 0, 1e-4));
  }
  if (answer.kind !== "expression") return false;
  const r = Math.sqrt(squared(model.P, model.C).toNumber());
  if (model.form === "equation") {
    // Si annulla in P e nei punti a distanza r da C su un giro, e non nel centro.
    const angles = [0.3, 1.7, 2.9, 4.4];
    const onCircle = angles.every((t) => close(valueAt(answer.correct, cx + r * Math.cos(t), cy + r * Math.sin(t)), 0, 1e-4));
    return onCircle && close(valueAt(answer.correct, model.P[0].toNumber(), model.P[1].toNumber()), 0) && !close(valueAt(answer.correct, cx, cy), 0);
  }
  // Tangente: passa per P e dista r dal centro.
  const f = (x: number): number => evaluate(substitute(answer.correct, { x: num(Rational.of(Math.round(x * 1e6), 1e6)) }));
  const [px, py] = [model.P[0].toNumber(), model.P[1].toNumber()];
  const m = f(1) - f(0);
  const q = f(0);
  const d = Math.abs(m * cx - cy + q) / Math.hypot(m, 1);
  return close(f(px), py, 1e-6) && close(d, r, 1e-6);
}



export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A06",
  lesson: "V1.M12.L05",
  title: "La circonferenza",
  levels: [1, 2, 3],
  errors: ["GEO.CENTRO_RAGGIO", "ALG.QUADRATO_BINOMIO", "ALG.RADICE_SOMMA", "GEO.PERPENDICOLARE_RECIPROCO"],
  limits: { maxInteger: 400, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
