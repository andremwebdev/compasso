// V1.M12.A11.g1 — Coordinate nello spazio: distanza tra due punti, centro e raggio della sfera, sezione
// con un piano orizzontale (risposte: un numero esatto, oppure le coordinate del centro nelle caselle).
//
// Costruzione all'indietro: si scelgono prima i punti a coordinate intere, o il centro C e il raggio della
// sfera (r² intero), poi l'equazione sviluppata x² + y² + z² + ax + by + cz + d = 0 con a = −2x₀,
// b = −2y₀, c = −2z₀, d = x₀² + y₀² + z₀² − r² (lezione V1.M12.L10).
//
// Livello 1: la distanza tra due punti (uno con una coordinata negativa); il raggio di una sfera.
// Livello 2: il centro di una sfera a cui manca un termine di primo grado (una coordinata del centro è 0).
// Livello 3: il raggio della circonferenza in cui il piano z = k taglia la sfera, √(r² − h²) con h la
//            distanza del piano dal centro.
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_SOMMA         la radice della somma spezzata: |Δx| + |Δy| + |Δz|, oppure r − h;
//   CALC.MENO_PARENTESI      x_B − (−a) scritto x_B − a;
//   GEO.CENTRO_RAGGIO        centro senza cambiare segno o senza dividere per 2; raggio con a² + b² + c²
//                            o con + d; nella sezione, la quota del centro letta con il segno sbagliato;
//   LOG.COPPIA_ORDINATA      manca un termine e le coordinate del centro scivolano di un posto;
//   GEO.PITAGORA_IPOTENUSA   nella sezione √(r² + h²): il raggio della sfera è l'ipotenusa.
//
// Verifica: distanze e raggi in virgola mobile (Math.hypot); il centro e il raggio della risposta si
// controllano annullando l'equazione del testo in sei punti C ± r sugli assi; la sezione con punti del
// piano z = k a distanza ρ dalla verticale del centro, che devono stare sulla sfera.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, pow, toLatex, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { chain, diffLatex, linearCombination, nl, pl, pointLatex, pointVector, R, rootForgotten, sl, X, Y, Z } from "../../comuni/analytic";
import { step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions, distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M12.A11.g1";
type Rng_ = GeneratorContext["rng"];
type P3 = readonly [number, number, number];

type Model =
  | { readonly form: "dist"; readonly A: P3; readonly B: P3 }
  | { readonly form: "radius"; readonly C: P3; readonly r2: number }
  | { readonly form: "center"; readonly C: P3; readonly r2: number }
  | { readonly form: "section"; readonly C: P3; readonly r2: number; readonly k: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel(level: number, rng: Rng_): Model {
  const C: P3 = [rng.intExcept(-5, 5), rng.intExcept(-5, 5), rng.intExcept(-5, 5)];
  if (level === 1) {
    if (rng.bool()) return { form: "radius", C, r2: rng.int(1, 50) };
    const A: P3 = [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)];
    return { form: "dist", A, B: [rng.int(-6, 6), rng.int(-6, 6), rng.int(-6, 6)] };
  }
  if (level === 2) {
    // Una coordinata del centro nulla: manca quel termine di primo grado.
    const zero = rng.int(0, 2);
    return { form: "center", C: C.map((v, i) => (i === zero ? 0 : v)) as unknown as P3, r2: rng.int(1, 50) };
  }
  const r = rng.int(3, 9);
  // Il piano a distanza h < r dal centro, sopra o sotto.
  const h = rng.int(1, r - 1);
  return { form: "section", C, r2: r * r, k: C[2] + rng.sign() * h };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "dist") {
      const d = model.B.map((b, i) => b - (model.A[i] as number));
      if (d.some((v) => v === 0) || !model.A.some((v) => v < 0)) continue;
    }
    if (model.form !== "dist" && constant(model.C, model.r2) === 0) continue;
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const constant = (C: P3, r2: number): number => C[0] ** 2 + C[1] ** 2 + C[2] ** 2 - r2;
const root = (v: number): Surd | null => (v > 0 ? Surd.sqrt(v) : null);

type Answers = { kind: "number"; right: Expr; wrong: ExpectedWrong<Expr>[] } | { kind: "matrix"; right: Matrix; wrong: ExpectedWrong<Matrix>[] };

function numberAnswers(right: Surd, candidates: { error: ErrorCode; value: Surd | null }[]): Answers {
  const r = surdExpr(right);
  return { kind: "number", right: r, wrong: distinctWrongExpressions(r, candidates.map((c) => (c.value === null || c.value.isZero() ? null : { error: c.error, value: surdExpr(c.value) }))) };
}

function answers(model: Model): Answers {
  if (model.form === "dist") {
    const d = model.B.map((b, i) => b - (model.A[i] as number));
    const sloppy = model.B.map((b, i) => ((model.A[i] as number) < 0 ? b + (model.A[i] as number) : b - (model.A[i] as number)));
    const sq = (v: number[]): number => v.reduce((s, x) => s + x * x, 0);
    return numberAnswers(Surd.sqrt(sq(d)), [
      { error: "ALG.RADICE_SOMMA", value: Surd.from(R(d.reduce((s, x) => s + Math.abs(x), 0))) },
      { error: "CALC.MENO_PARENTESI", value: Surd.sqrt(sq(sloppy)) },
    ]);
  }
  const { C, r2 } = model;
  const coeffs = C.map((v) => -2 * v);
  const d = constant(C, r2);
  if (model.form === "radius") {
    const squares = coeffs.reduce((s, v) => s + v * v, 0);
    return numberAnswers(Surd.sqrt(r2), [
      { error: "GEO.CENTRO_RAGGIO", value: root(squares - d) },
      { error: "GEO.CENTRO_RAGGIO", value: root(squares / 4 + d) },
    ]);
  }
  if (model.form === "center") {
    const right = pointVector(C);
    const nonZero = C.filter((v) => v !== 0);
    const slid = [...nonZero, 0];
    return {
      kind: "matrix",
      right,
      wrong: distinctWrongMatrices(right, [
        { error: "GEO.CENTRO_RAGGIO", value: pointVector(C.map((v) => -v)) },
        { error: "GEO.CENTRO_RAGGIO", value: pointVector(C.map((v) => 2 * v)) },
        { error: "LOG.COPPIA_ORDINATA", value: pointVector(slid) },
      ]),
    };
  }
  const h = Math.abs(model.k - C[2]);
  const hWrong = Math.abs(model.k + C[2]);
  const r = Math.sqrt(r2);
  return numberAnswers(Surd.sqrt(r2 - h * h), [
    { error: "ALG.RADICE_SOMMA", value: Surd.from(R(r - h)) },
    { error: "GEO.PITAGORA_IPOTENUSA", value: Surd.sqrt(r2 + h * h) },
    { error: "GEO.CENTRO_RAGGIO", value: root(r2 - hWrong * hWrong) },
  ]);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const sphereLatex = (C: P3, r2: number): string =>
  `${toLatex(linearCombination([[1, pow(X, 2)], [1, pow(Y, 2)], [1, pow(Z, 2)], [-2 * C[0], X], [-2 * C[1], Y], [-2 * C[2], Z], [constant(C, r2), null]]))} = 0`;

function promptOf(model: Model): string {
  switch (model.form) {
    case "dist":
      return `Quanto dista il punto $A${pointLatex(model.A)}$ dal punto $B${pointLatex(model.B)}$? Scrivi il valore esatto.`;
    case "radius":
      return `Quanto vale il raggio della sfera $${sphereLatex(model.C, model.r2)}$? Scrivi il valore esatto.`;
    case "center":
      return `Qual è il centro della sfera $${sphereLatex(model.C, model.r2)}$? Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$, $z$.`;
    case "section":
      return `Il piano $z = ${model.k}$ taglia la sfera $${sphereLatex(model.C, model.r2)}$ in una circonferenza. Quanto vale il raggio della circonferenza? Scrivi il valore esatto.`;
  }
}

function readSteps(C: P3, r2: number, withRadius: boolean): SolutionStep[] {
  const coeffs = C.map((v) => -2 * v);
  const d = constant(C, r2);
  const steps = [
    step("**Il centro.** Le coordinate sono le metà dei coefficienti di $x$, $y$, $z$, con il segno cambiato (dove manca un termine, la coordinata è $0$):", `C\\left(-\\frac{${nl(coeffs[0] as number)}}{2};\\ -\\frac{${nl(coeffs[1] as number)}}{2};\\ -\\frac{${nl(coeffs[2] as number)}}{2}\\right) = ${pointLatex(C)}`),
  ];
  if (withRadius)
    steps.push(step(`**Il raggio.** I quadrati delle coordinate del centro, meno il termine noto $d = ${nl(d)}$:`, chain(`r = \\sqrt{${C.map((v) => `${pl(v)}^2`).join(" + ")} - ${pl(d)}}`, `\\sqrt{${r2}}`, sl(Surd.sqrt(r2)))));
  return steps;
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "dist") {
    const names = ["x", "y", "z"];
    const d = model.B.map((b, i) => b - (model.A[i] as number));
    const sum = d.reduce((s, x) => s + x * x, 0);
    return [
      step("**Le differenze**, sempre $B$ meno $A$, con le parentesi attorno ai numeri negativi:", names.map((n, i) => `${n}_B - ${n}_A = ${diffLatex(model.B[i] as number, model.A[i] as number)} = ${d[i]}`).join(" \\qquad ")),
      step("**Pitagora due volte**: la radice della somma dei tre quadrati.", chain(`\\overline{AB} = \\sqrt{${d.map((v) => `${pl(v)}^2`).join(" + ")}}`, `\\sqrt{${sum}}`, sl(Surd.sqrt(sum)))),
    ];
  }
  if (model.form === "radius" || model.form === "center") return readSteps(model.C, model.r2, model.form === "radius");
  const h = Math.abs(model.k - model.C[2]);
  const rho = Surd.sqrt(model.r2 - h * h);
  return [
    ...readSteps(model.C, model.r2, true),
    step(`**La distanza del piano dal centro.** Il piano $z = ${model.k}$ è orizzontale: dista dal centro la differenza delle quote, $h = |${diffLatex(model.k, model.C[2])}| = ${h}$, minore del raggio.`),
    step("**Pitagora.** Il raggio della sfera va dal centro a un punto della circonferenza: è l'**ipotenusa**; un cateto è $h$, l'altro il raggio cercato.", chain(`\\rho = \\sqrt{r^2 - h^2}`, `\\sqrt{${model.r2} - ${h * h}}`, `\\sqrt{${model.r2 - h * h}}`, sl(rho))),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "dist":
      return ["Come nel piano, ma con una coordinata in più: che cosa ci fai con le tre differenze?", "$\\overline{AB} = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2 + (z_B - z_A)^2}$, con le parentesi attorno ai negativi."];
    case "radius":
      return ["Prima il centro, come per la circonferenza; poi il raggio.", "$r = \\sqrt{\\dfrac{a^2}{4} + \\dfrac{b^2}{4} + \\dfrac{c^2}{4} - d}$: i quadrati delle coordinate del centro, meno il termine noto."];
    case "center":
      return ["Il centro si legge dai coefficienti di $x$, $y$, $z$: con quale regola? E se un termine manca?", "Metà dei coefficienti, con il segno cambiato; se manca il termine in una lettera, quella coordinata è $0$ e resta al suo posto."];
    case "section":
      return ["Centro e raggio della sfera, poi: a che distanza dal centro passa il piano?", "Con $h$ la distanza del piano dal centro, il raggio della circonferenza è $\\sqrt{r^2 - h^2}$: il raggio della sfera è l'ipotenusa."];
  }
}

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (a.kind === "matrix" || model.form === "center") return a;
  const late = model.form === "dist"
    ? rootForgotten(model.B.reduce((sum, b, i) => sum + (b - (model.A[i] as number)) ** 2, 0), "della distanza")
    : model.form === "radius"
      ? rootForgotten(model.r2, "del raggio", "GEO.CENTRO_RAGGIO")
      : rootForgotten(model.r2 - (model.k - model.C[2]) ** 2, "del raggio");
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
  const close = (u: number, v: number, eps = 1e-9): boolean => Math.abs(u - v) < eps;
  if (model.form === "dist") {
    if (answer.kind !== "number") return false;
    return close(evaluate(answer.correct), Math.hypot(...model.B.map((b, i) => b - (model.A[i] as number))));
  }
  const { C, r2 } = model;
  // Il primo membro dell'equazione del testo, in virgola mobile.
  const g = (x: number, y: number, z: number): number => x * x + y * y + z * z - 2 * C[0] * x - 2 * C[1] * y - 2 * C[2] * z + constant(C, r2);
  const onSphere = (center: readonly number[], r: number): boolean =>
    [0, 1, 2].every((axis) => [r, -r].every((s) => close(g(...(center.map((v, i) => (i === axis ? v + s : v)) as [number, number, number])), 0, 1e-6)));
  if (model.form === "center") {
    if (answer.kind !== "matrix") return false;
    const center = answer.correct.rows.map((row) => evaluate(row[0] as Expr));
    return onSphere(center, Math.sqrt(r2));
  }
  if (answer.kind !== "number") return false;
  const value = evaluate(answer.correct);
  if (model.form === "radius") return onSphere(C, value);
  // Sezione: i punti del piano z = k a distanza ρ dalla verticale del centro stanno sulla sfera.
  return [0, 1.1, 2.5, 4].every((t) => close(g(C[0] + value * Math.cos(t), C[1] + value * Math.sin(t), model.k), 0, 1e-6));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A11",
  lesson: "V1.M12.L10",
  title: "Coordinate nello spazio",
  levels: [1, 2, 3],
  errors: ["ALG.RADICE_SOMMA", "CALC.MENO_PARENTESI", "GEO.CENTRO_RAGGIO", "LOG.COPPIA_ORDINATA", "GEO.PITAGORA_IPOTENUSA", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 400, maxDenominator: 2 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});

