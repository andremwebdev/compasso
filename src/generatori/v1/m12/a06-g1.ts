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
// Livello 4 «TOL», tangenti senza trovare i punti di tangenza:
//   - il raggio di una circonferenza con centro nell'origine, dal numero di tangenti comuni con un'altra (tre: si
//     toccano dall'esterno; una: dall'interno; quattro, due, nessuna: la risposta è un intervallo);
//   - i k per cui la retta ax + by + k = 0 è tangente (due casi);
//   - la lunghezza del segmento di tangente da un punto esterno.
//
// Errori tipici, rifatti sui numeri:
//   GEO.CENTRO_RAGGIO             centro senza cambiare segno, o senza dividere per 2; raggio con a² + b² al
//                                 posto di a²/4 + b²/4, o con + c; coefficienti non divisi per k; nella
//                                 tangente, il centro letto con i segni sbagliati;
//   ALG.QUADRATO_BINOMIO          (x − x₀)² sviluppato senza il doppio prodotto;
//   ALG.RADICE_SOMMA              il raggio CP preso come |Δx| + |Δy|;
//   GEO.PERPENDICOLARE_RECIPROCO  la tangente con −m o 1/m del raggio CP, invece dell'antireciproco.
// Solo al livello 4:
//   DISEQ.UNIONE_INTERSEZIONE     una sola delle due condizioni perché le circonferenze si taglino;
//   DISEQ.ESTREMI                 gli estremi inclusi (lì le circonferenze sono tangenti);
//   ALG.VALORE_ASSOLUTO_CASO      una sola delle due rette tangenti;
//   GEO.DISTANZA_PUNTO_RETTA      il denominatore dimenticato nella distanza dal centro;
//   GEO.PITAGORA_IPOTENUSA        il segmento di tangente preso come ipotenusa;
//   LOG.ALTRA_DOMANDA             l'altra posizione tra le circonferenze, la distanza dal centro.
//
// Verifica: il centro e il raggio si ritrovano completando il quadrato in punti della curva (i quattro
// punti C ± (r; 0), C ± (0; r) annullano l'equazione); l'equazione scritta si annulla in P e in tre altri
// punti a distanza r da C; la tangente passa per P e il centro ha da lei distanza r (virgola mobile).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, pow, substitute, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { atLeast, emptySet, greaterThan, interval, open, realSet, setsEqual, type SolutionSet } from "../../../motore/sets";
import { explicitLatex, ex, implicitLatex, lineExpr, linearCombination, nl, pl, pointLatex, pointVector, R, rootForgotten, sl, X, Y } from "../../comuni/analytic";
import { isClean, pointSet, step } from "../../comuni/equations";
import { inSet } from "../../comuni/inequalities";
import { surdExpr } from "../../comuni/trig";
import { both } from "../../comuni/tol";
import { distinctWrongExpressions, distinctWrongMatrices, distinctWrongSets } from "../../comuni/wrong";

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

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (a.kind === "matrix" || model.form === "equation" || model.form === "center") return a;
  if (model.form === "radius") return { ...a, wrong: distinctWrongExpressions(a.right, [rootForgotten(model.r2, "del raggio", "GEO.CENTRO_RAGGIO"), ...a.wrong]) };
  // La retta del raggio al posto della tangente.
  const { C, P } = model;
  const m = P[1].sub(C[1]).div(P[0].sub(C[0]));
  const q = P[1].sub(m.mul(P[0]));
  const radius = isClean(m, 80, 12) && isClean(q, 80, 12)
    ? { error: "GEO.PERPENDICOLARE_RECIPROCO" as const, value: lineExpr(m, q), note: "Questa è la retta del raggio: passa per il centro. La tangente è **perpendicolare** al raggio: il coefficiente si rovescia e cambia segno." }
    : null;
  return { ...a, wrong: distinctWrongExpressions(a.right, [radius, ...a.wrong]) };
}

function draftOf(model: Model): ExerciseDraft {
  const a = shownAnswers(model);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** La circonferenza di centro C(p; q) e raggio rho, sviluppata, e quella di centro O e raggio r: r per un dato numero di tangenti comuni. */
  | { readonly kind: "common"; readonly p: number; readonly q: number; readonly d: number; readonly rho: number; readonly count: Count }
  /** La retta ax + by + k = 0 tangente alla circonferenza. `skip` cambia una sbagliata. */
  | { readonly kind: "line"; readonly p: number; readonly q: number; readonly rho: number; readonly a: number; readonly b: number; readonly skip: boolean }
  /** Il segmento di tangente da P = C + (u; v). */
  | { readonly kind: "segment"; readonly p: number; readonly q: number; readonly r2: number; readonly u: number; readonly v: number };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

type Count = 0 | 1 | 2 | 3 | 4;

/** Centri con distanza intera dall'origine. */
const CENTERS: readonly (readonly [p: number, q: number, d: number])[] = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [12, 9, 15], [8, 15, 17], [15, 8, 17]];
const LINE_NORMALS: readonly (readonly [number, number])[] = [[3, 4], [4, 3], [3, 4], [4, 3], [5, 12], [12, 5]];

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "common": {
      const [p, q, d] = rng.pick(CENTERS);
      return { kind, p: p * rng.sign(), q: q * rng.sign(), d, rho: rng.int(2, Math.min(9, d - 1)), count: rng.pick([0, 1, 1, 2, 2, 3, 3, 4] as const) };
    }
    case "line": {
      const [a, b] = rng.pick(LINE_NORMALS);
      return { kind, p: rng.int(-6, 6), q: rng.int(-6, 6), rho: rng.int(2, 6), a, b: b * rng.sign(), skip: rng.bool() };
    }
    case "segment":
      return { kind, p: rng.intExcept(-5, 5), q: rng.intExcept(-5, 5), r2: rng.int(2, 36), u: rng.int(-9, 9), v: rng.int(-9, 9) };
  }
}

function tolIsClean(model: TolModel): boolean {
  switch (model.kind) {
    case "common":
      // Il termine noto non nullo, e diverso da quello che si ottiene con il segno sbagliato.
      return model.d * model.d !== model.rho * model.rho;
    case "line":
      return model.a * model.p + model.b * model.q !== 0;
    case "segment": {
      const t2 = model.u ** 2 + model.v ** 2 - model.r2;
      const P = [model.p + model.u, model.q + model.v] as const;
      return t2 > 0 && !(P[0] === 0 && P[1] === 0) && model.p ** 2 + model.q ** 2 !== model.r2;
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["common", "common", "line", "segment"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    if (tolIsClean(model) && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

const setOf = (...values: number[]): SolutionSet => pointSet(values.map((v) => Surd.from(R(v))));

type TolAnswer = Extract<AnswerSpec, { kind: "number" | "set" }>;

function commonAnswer({ p, q, d, rho, count }: Of<"common">): TolAnswer {
  const sum = Math.abs(p) + Math.abs(q);
  if (count === 0 || count === 4) {
    // Quattro: tutte e due fuori, 0 < r < d − ρ. Nessuna: la prima dentro la seconda, r > d + ρ.
    const set = (distance: number, radius: number, included = false): SolutionSet => {
      const end = count === 4 ? distance - radius : distance + radius;
      if (count === 4) return end <= 0 ? emptySet : realSet(interval(0, end, false, included));
      return included ? atLeast(end) : greaterThan(end);
    };
    const correct = set(d, rho);
    const wrong = distinctWrongSets(correct, [
      { error: "LOG.ALTRA_DOMANDA", value: count === 4 ? greaterThan(d + rho) : open(0, d - rho) },
      { error: "DISEQ.ESTREMI", value: set(d, rho, true) },
      { error: "ALG.RADICE_SOMMA", value: set(sum, rho) },
      { error: "GEO.CENTRO_RAGGIO", value: set(2 * d, rho) },
      // Due errori insieme.
      { ...both("LOG.ALTRA_DOMANDA", "ALG.RADICE_SOMMA"), value: count === 4 ? greaterThan(sum + rho) : open(0, sum - rho) },
      { ...both("DISEQ.ESTREMI", "ALG.RADICE_SOMMA"), value: set(sum, rho, true) },
      { ...both("DISEQ.ESTREMI", "GEO.CENTRO_RAGGIO"), value: set(2 * d, rho, true) },
    ]);
    return { kind: "set", variable: "r", correct, wrong };
  }
  if (count === 2) {
    const correct = open(d - rho, d + rho);
    const wrong = distinctWrongSets(correct, [
      // Solo la condizione d < r + ρ: restano dentro anche le circonferenze una interna all'altra.
      { error: "DISEQ.UNIONE_INTERSEZIONE", value: greaterThan(d - rho) },
      { error: "DISEQ.ESTREMI", value: realSet(interval(d - rho, d + rho, true, true)) },
      { error: "ALG.RADICE_SOMMA", value: open(sum - rho, sum + rho) },
      { error: "GEO.CENTRO_RAGGIO", value: open(2 * d - rho, 2 * d + rho) },
      // Due errori insieme.
      { ...both("DISEQ.UNIONE_INTERSEZIONE", "ALG.RADICE_SOMMA"), value: greaterThan(sum - rho) },
      { ...both("DISEQ.ESTREMI", "ALG.RADICE_SOMMA"), value: realSet(interval(sum - rho, sum + rho, true, true)) },
      { ...both("DISEQ.UNIONE_INTERSEZIONE", "GEO.CENTRO_RAGGIO"), value: greaterThan(2 * d - rho) },
      { ...both("DISEQ.ESTREMI", "GEO.CENTRO_RAGGIO"), value: realSet(interval(2 * d - rho, 2 * d + rho, true, true)) },
    ]);
    return { kind: "set", variable: "r", correct, wrong };
  }
  // Tre tangenti comuni: tangenti esternamente, r + ρ = d. Una sola: tangenti internamente, r − ρ = d.
  const sign = count === 3 ? -1 : 1;
  const correct = num(d + sign * rho);
  const slip = (error: ErrorCode, value: number, also: ErrorCode = error): ExpectedWrong<Expr> | null => (value > 0 && value <= 400 ? { ...both(error, also), value: num(value) } : null);
  const wrong = distinctWrongExpressions(correct, [
    slip("LOG.ALTRA_DOMANDA", d - sign * rho),
    slip("ALG.RADICE_SOMMA", sum + sign * rho),
    // r² letto come raggio; il centro letto senza dividere per 2.
    slip("GEO.CENTRO_RAGGIO", d + sign * rho * rho),
    slip("GEO.CENTRO_RAGGIO", 2 * d + sign * rho),
    // Due errori insieme.
    slip("LOG.ALTRA_DOMANDA", sum - sign * rho, "ALG.RADICE_SOMMA"),
    slip("LOG.ALTRA_DOMANDA", 2 * d - sign * rho, "GEO.CENTRO_RAGGIO"),
    slip("LOG.ALTRA_DOMANDA", d - sign * rho * rho, "GEO.CENTRO_RAGGIO"),
  ]);
  return { kind: "number", correct, wrong, mode: exact };
}

/** k = −(ap + bq) ± reach. */
const lineValues = (sum: number, reach: number): SolutionSet => setOf(-sum - reach, -sum + reach);

function lineAnswer({ p, q, rho, a, b, skip }: Of<"line">): TolAnswer {
  const s = a * p + b * q;
  const n = Math.sqrt(a * a + b * b);
  const correct = lineValues(s, rho * n);
  const wrong = distinctWrongSets(correct, [
    { error: "ALG.VALORE_ASSOLUTO_CASO", value: setOf(-s + rho * n) },
    { error: "GEO.CENTRO_RAGGIO", value: lineValues(-s, rho * n) },
    // r² letto come raggio (se i numeri restano piccoli).
    skip || Math.abs(s) + rho * rho * n > 200 ? null : { error: "GEO.CENTRO_RAGGIO", value: lineValues(s, rho * rho * n) },
    { error: "ALG.RADICE_SOMMA", value: lineValues(s, rho * (Math.abs(a) + Math.abs(b))) },
    { error: "GEO.DISTANZA_PUNTO_RETTA", value: lineValues(s, rho) },
    // Due errori insieme.
    { ...both("ALG.VALORE_ASSOLUTO_CASO", "GEO.CENTRO_RAGGIO"), value: setOf(s + rho * n) },
    { ...both("GEO.CENTRO_RAGGIO", "ALG.RADICE_SOMMA"), value: lineValues(-s, rho * (Math.abs(a) + Math.abs(b))) },
    { ...both("GEO.CENTRO_RAGGIO", "GEO.DISTANZA_PUNTO_RETTA"), value: lineValues(-s, rho) },
    { ...both("ALG.VALORE_ASSOLUTO_CASO", "ALG.RADICE_SOMMA"), value: setOf(-s + rho * (Math.abs(a) + Math.abs(b))) },
  ]);
  return { kind: "set", variable: "k", correct, wrong };
}

function segmentAnswer({ p, q, r2, u, v }: Of<"segment">): TolAnswer {
  const cp2 = u * u + v * v;
  const root = (value: number): Expr | null => (value > 0 && value <= 400 ? surdExpr(Surd.sqrt(value)) : null);
  const correct = surdExpr(Surd.sqrt(cp2 - r2));
  // Il centro letto con i segni sbagliati: la distanza di P da (−p; −q).
  const wrongCp2 = (2 * p + u) ** 2 + (2 * q + v) ** 2;
  const [cp, r] = [Surd.sqrt(cp2), Surd.sqrt(r2)];
  const difference = cp.sub(r);
  const candidates: { error: ErrorCode; also?: ErrorCode; value: Expr | null }[] = [
    { error: "GEO.PITAGORA_IPOTENUSA", value: root(cp2 + r2) },
    { error: "LOG.ALTRA_DOMANDA", value: root(cp2) },
    { error: "ALG.RADICE_SOMMA", value: difference.isRational() ? surdExpr(difference) : null },
    { error: "GEO.CENTRO_RAGGIO", value: root(wrongCp2 - r2) },
    { error: "GEO.CENTRO_RAGGIO", value: root(cp2 - r2 * r2) },
    { error: "ALG.RADICE_SOMMA", value: root((Math.abs(u) + Math.abs(v)) ** 2 - r2) },
    // Due errori insieme.
    { ...both("GEO.PITAGORA_IPOTENUSA", "GEO.CENTRO_RAGGIO"), value: root(wrongCp2 + r2) },
    { ...both("LOG.ALTRA_DOMANDA", "GEO.CENTRO_RAGGIO"), value: root(wrongCp2) },
  ];
  const wrong = distinctWrongExpressions(correct, candidates.map((c) => (c.value === null ? null : { ...c, value: c.value })));
  return { kind: "number", correct, wrong, mode: exact };
}

const tolAnswer = (model: TolModel): TolAnswer => (model.kind === "common" ? commonAnswer(model) : model.kind === "line" ? lineAnswer(model) : segmentAnswer(model));

const tolCircle = (model: TolModel): { C: Pt; r2: number } => ({ C: pt(model.p, model.q), r2: model.kind === "segment" ? model.r2 : model.rho ** 2 });

const COUNT_TEXT: Readonly<Record<Count, string>> = { 0: "nessuna retta tangente", 1: "una sola retta tangente", 2: "esattamente due rette tangenti", 3: "esattamente tre rette tangenti", 4: "quattro rette tangenti" };

function tolPrompt(model: TolModel): string {
  const { C, r2 } = tolCircle(model);
  const equation = `$${equationLatex(C, r2)}$`;
  switch (model.kind) {
    case "common":
      return `La circonferenza di equazione ${equation} e la circonferenza con centro nell'origine e raggio $r$ ${model.count === 0 ? "non hanno" : "hanno"} ${COUNT_TEXT[model.count]} in comune. ${model.count === 1 || model.count === 3 ? "Il raggio $r$ è:" : "L'insieme dei valori possibili di $r$ è:"}`;
    case "line":
      return `La retta $${implicitLatex(model.a, model.b, 0).replace(" = 0", "")} + k = 0$ è tangente alla circonferenza ${equation}. L'insieme dei valori possibili di $k$ è:`;
    case "segment":
      return `Dal punto $P${pointLatex([model.p + model.u, model.q + model.v])}$ si traccia una retta tangente alla circonferenza ${equation}, che la tocca nel punto $T$. Il segmento $PT$ è lungo:`;
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  const { C, r2 } = tolCircle(model);
  const reading = readSteps(C, R(r2));
  switch (model.kind) {
    case "common": {
      const { p, q, d, rho, count } = model;
      return [
        ...reading,
        step("**La distanza tra i centri.** Dall'origine a $C$:", `d = \\sqrt{${pl(p)}^2 + ${pl(q)}^2} = ${d}`),
        step(
          `**Quante tangenti comuni.** Dipende da come stanno le due circonferenze, cioè da $d$ e dai raggi $r$ e $${rho}$. Sono **quattro** se stanno una fuori dall'altra ($d > r + ${rho}$), **tre** se si toccano dall'esterno ($d = r + ${rho}$), **due** se si tagliano, **una** se si toccano dall'interno ($d$ è la differenza dei raggi), **nessuna** se una sta dentro l'altra.`,
        ),
        count === 4
          ? step("**Quattro tangenti comuni.** Le circonferenze stanno una fuori dall'altra, e il raggio è positivo:", `r + ${rho} < ${d} \\quad\\Longrightarrow\\quad 0 < r < ${d - rho}`)
          : count === 0
          ? step(`**Nessuna.** Una circonferenza sta dentro l'altra. Non può essere quella con centro nell'origine a stare dentro, perché l'origine è fuori dalla prima ($${d} > ${rho}$): la grande è lei.`, `r - ${rho} > ${d} \\quad\\Longrightarrow\\quad r > ${d + rho}`)
          : count === 3
          ? step("**Tre tangenti comuni.** Le circonferenze si toccano dall'esterno:", `r + ${rho} = ${d} \\quad\\Longrightarrow\\quad r = ${d - rho}`)
          : count === 1
            ? step(`**Una sola.** Una circonferenza tocca l'altra dall'interno. Non può essere quella con centro nell'origine a stare dentro, perché l'origine è fuori dalla prima ($${d} > ${rho}$): la grande è lei.`, `r - ${rho} = ${d} \\quad\\Longrightarrow\\quad r = ${d + rho}`)
            : step(`**Due tangenti comuni.** Le circonferenze si tagliano: $r$ sta tra il valore che le fa toccare dall'esterno, $${d} - ${rho}$, e quello che le fa toccare dall'interno, $${d} + ${rho}$. Nei due estremi le tangenti comuni sono tre e una, quindi gli estremi sono esclusi.`, `${d - rho} < r < ${d + rho}`),
      ];
    }
    case "line": {
      const { p, q, rho, a, b } = model;
      const s = a * p + b * q;
      const n = Math.sqrt(a * a + b * b);
      return [
        ...reading,
        step(`**Tangente.** La distanza del centro dalla retta è uguale al raggio. Con $${nl(a)} \\cdot ${pl(p)} ${b < 0 ? "-" : "+"} ${Math.abs(b)} \\cdot ${pl(q)} = ${s}$:`, `\\frac{|k ${s < 0 ? "-" : "+"} ${Math.abs(s)}|}{\\sqrt{${a * a + b * b}}} = ${rho} \\quad\\Longrightarrow\\quad |k ${s < 0 ? "-" : "+"} ${Math.abs(s)}| = ${rho * n}`),
        step("**Due casi.** Le rette con quella direzione tangenti alla circonferenza sono due, una per parte:", `k = ${-s + rho * n} \\qquad k = ${-s - rho * n}`),
      ];
    }
    case "segment": {
      const { u, v } = model;
      const cp2 = u * u + v * v;
      const t = Surd.sqrt(cp2 - r2);
      const root = `\\sqrt{${cp2} - ${r2}}`;
      return [
        reading[0] as SolutionStep,
        step(`**Il raggio al quadrato.** Serve solo $r^2$, la radice non va calcolata: $r^2 = ${pl(C[0])}^2 + ${pl(C[1])}^2 - ${pl(constantOf(C, r2))} = ${r2}$.`),
        step("**Il triangolo rettangolo.** Il raggio $CT$ è perpendicolare alla tangente: in $CTP$ l'angolo retto è in $T$, e l'ipotenusa è $CP$, non $PT$.", `\\overline{CP}^{\\,2} = ${pl(u)}^2 + ${pl(v)}^2 = ${cp2}`),
        step("**Pitagora.** $PT$ è un cateto, quindi i quadrati si sottraggono:", `\\overline{PT} = ${root} = ${sl(t)}`),
        step(`**Controllo.** $${cp2 - r2}$ è anche il valore del primo membro dell'equazione nel punto $P$.`),
      ];
    }
  }
}

const COUNT_HINT: Readonly<Record<Count, string>> = {
  0: "Senza tangenti comuni una circonferenza sta dentro l'altra.",
  1: "Con una sola tangente comune una circonferenza tocca l'altra dall'interno.",
  2: "Con due tangenti comuni le circonferenze si tagliano in due punti.",
  3: "Con tre tangenti comuni le circonferenze si toccano dall'esterno.",
  4: "Con quattro tangenti comuni ogni circonferenza è fuori dall'altra.",
};

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "common":
      return ["Il numero di tangenti comuni dipende da come stanno le due circonferenze: fai un disegno per ogni caso.", `Trova la distanza tra i centri. ${COUNT_HINT[model.count]}`];
    case "line":
      return ["Quando una retta è tangente, quanto dista dal centro?", "Trova centro e raggio, poi uguaglia al raggio la distanza del centro dalla retta: attento al valore assoluto."];
    case "segment":
      return ["Disegna anche il raggio che arriva nel punto di tangenza: che angolo forma con la tangente?", "Nel triangolo con vertici il centro, il punto di tangenza e $P$ l'ipotenusa è la distanza di $P$ dal centro."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/**
 * Quante rette sono tangenti a tutte e due le circonferenze, contate girando: la retta con normale (cos t; sin t)
 * tangente alla prima è cos t·x + sin t·y = m₁(t), con m₁ = p·cos t + q·sin t ± ρ; è tangente anche alla seconda
 * quando m₁(t) = ± r. Ogni retta si trova una volta sola con t in [0; π) e i quattro segni.
 */
function commonTangents(p: number, q: number, rho: number, r: number): number {
  let count = 0;
  const n = 3600;
  for (const s1 of [1, -1]) {
    for (const s2 of [1, -1]) {
      const f = (t: number): number => p * Math.cos(t) + q * Math.sin(t) + s1 * rho - s2 * r;
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [((i + 0.37) * Math.PI) / n, ((i + 1.37) * Math.PI) / n];
        if (f(t0) * f(t1) < 0) count += 1;
        else {
          // Zero doppio: la funzione tocca lo zero senza cambiare segno (circonferenze tangenti).
          const middle = extremum(f, t0, t1);
          if (middle !== null && Math.abs(f(middle)) < 1e-7) count += 1;
        }
      }
    }
  }
  return count;
}
/** Il punto di massimo o di minimo dentro (t0; t1), se c'è, per bisezione sulla derivata numerica. */
function extremum(f: (t: number) => number, t0: number, t1: number): number | null {
  const slope = (t: number): number => (f(t + 1e-5) - f(t - 1e-5)) / 2e-5;
  let [a, b] = [t0, t1];
  if (slope(a) * slope(b) > 0) return null;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (slope(a) * slope(m) <= 0) b = m;
    else a = m;
  }
  return (a + b) / 2;
}

function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  const close = (x: number, y: number, eps = 1e-6): boolean => Math.abs(x - y) < eps;
  // Centro e raggio del modello: l'equazione del testo si annulla nei quattro punti estremi della circonferenza.
  const { C, r2 } = tolCircle(model);
  const [cx, cy, rho] = [C[0].toNumber(), C[1].toNumber(), Math.sqrt(r2)];
  const shown = firstMember(C, r2);
  if (![[rho, 0], [-rho, 0], [0, rho], [0, -rho]].every(([x, y]) => close(valueAt(shown, cx + (x as number), cy + (y as number)), 0, 1e-4))) return false;
  switch (model.kind) {
    case "common": {
      const tangents = (r: number): number => commonTangents(cx, cy, rho, r);
      if (model.count === 1 || model.count === 3) return answer.kind === "number" && tangents(evaluate(answer.correct)) === model.count;
      if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
      const set = answer.correct;
      return [0.5, model.d - model.rho - 0.25, model.d - model.rho, model.d - model.rho + 0.25, model.d, model.d + model.rho - 0.25, model.d + model.rho, model.d + model.rho + 0.25, 40]
        .filter((r) => r > 0)
        .every((r) => inSet(set, Surd.from(Rational.of(Math.round(r * 4), 4))) === (tangents(r) === model.count));
    }
    case "line": {
      if (answer.kind !== "set") return false;
      // Quanti punti comuni, dal sistema: la retta x = x₀ + b·t, y = y₀ − a·t nell'equazione della circonferenza, Δ/4.
      const quarterDelta = (k: number): number => {
        const [a, b] = [model.a, model.b];
        const N = a * a + b * b;
        const [x0, y0] = [(-k * a) / N - cx, (-k * b) / N - cy];
        return (x0 * b - y0 * a) ** 2 - N * (x0 * x0 + y0 * y0 - r2);
      };
      const found = Array.from({ length: 601 }, (_, i) => i - 300).filter((k) => close(quarterDelta(k), 0));
      return found.length === 2 && setsEqual(answer.correct, setOf(...found));
    }
    case "segment": {
      if (answer.kind !== "number") return false;
      // Il punto di tangenza: quello in cui il raggio e la retta per P sono perpendicolari, cercato girando sulla circonferenza.
      const [px, py] = [cx + model.u, cy + model.v];
      const dot = (t: number): number => rho * (Math.cos(t) * (px - cx - rho * Math.cos(t)) + Math.sin(t) * (py - cy - rho * Math.sin(t)));
      let a = Math.atan2(model.v, model.u);
      let b = a + Math.PI;
      for (let i = 0; i < 80; i++) {
        const m = (a + b) / 2;
        if (dot(a) * dot(m) <= 0) b = m;
        else a = m;
      }
      return close(Math.hypot(px - cx - rho * Math.cos(a), py - cy - rho * Math.sin(a)), evaluate(answer.correct));
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il valore del primo membro in (x; y), in virgola mobile. */
const valueAt = (e: Expr, x: number, y: number): number => evaluate(substitute(e, { x: num(Rational.of(Math.round(x * 1e6), 1e6)), y: num(Rational.of(Math.round(y * 1e6), 1e6)) }));

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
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
  levels: [1, 2, 3, 4],
  errors: ["GEO.CENTRO_RAGGIO", "ALG.QUADRATO_BINOMIO", "ALG.RADICE_SOMMA", "GEO.PERPENDICOLARE_RECIPROCO", "LOG.ALTRA_DOMANDA", "DISEQ.UNIONE_INTERSEZIONE", "DISEQ.ESTREMI", "ALG.VALORE_ASSOLUTO_CASO", "GEO.DISTANZA_PUNTO_RETTA", "GEO.PITAGORA_IPOTENUSA"],
  limits: { maxInteger: 400, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
