// V1.M12.A05.g1 — Equazione di un luogo geometrico: asse di un segmento, punti a distanza data da una
// retta, bisettrici di due rette (risposta: il secondo membro dell'equazione esplicita y = mx + q).
//
// Costruzione all'indietro: si scelgono prima gli estremi del segmento (coordinate intere), oppure le
// rette con a² + b² quadrato perfetto (così le distanze non hanno radici) e un punto d'incontro intero;
// il luogo si ricava con il metodo della lezione V1.M12.L04 (punto generico, proprietà in coordinate,
// equazione, figura). Quando il luogo è fatto di due rette, il testo dice quale scrivere.
//
// Livello 1: l'asse del segmento AB (PA² = PB²).
// Livello 2: i punti a distanza k dalla retta ax + by + c = 0: due parallele; si chiede quella con
//            l'ordinata all'origine maggiore (o minore).
// Livello 3: le bisettrici degli angoli formati da due rette: si chiede quella con il coefficiente
//            angolare positivo.
//
// Errori tipici, rifatti sui numeri:
//   GEO.PERPENDICOLARE_RECIPROCO  l'asse con −m_AB o con 1/m_AB invece dell'antireciproco;
//   CALC.SEGNO_TRASPORTO          l'asse per il punto medio con q = y_M + m·x_M;
//   ALG.VALORE_ASSOLUTO_CASO      |A| = k (o |A| = |B|) con un caso solo: l'altra retta;
//   ALG.RADICE_SOMMA              √(a² + b²) scritto |a| + |b|;
//   GEO.DISTANZA_PUNTO_RETTA      a² + b² al posto della radice.
//
// Verifica: per l'asse, un punto della risposta è equidistante da A e B e il punto medio ci sta; per le
// altre, due punti della risposta hanno la proprietà del luogo (distanza k dalla retta, distanze uguali
// dalle due rette), con le distanze calcolate in virgola mobile.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { explicitLatex, gcdAll, implicitLatex, lineExpr, nl, pointLatex, R } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { rationalAt } from "../../comuni/exact";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M12.A05.g1";
type Rng_ = GeneratorContext["rng"];
type Pt = readonly [Rational, Rational];
/** Una retta ax + by + c = 0, con coefficienti razionali. */
type Line = readonly [Rational, Rational, Rational];

type Model =
  | { readonly form: "axis"; readonly A: Pt; readonly B: Pt }
  /** I punti a distanza k dalla retta; `upper`: si chiede la retta con l'ordinata all'origine maggiore. */
  | { readonly form: "distance"; readonly line: readonly [number, number, number]; readonly k: number; readonly upper: boolean }
  /** Le bisettrici delle rette r₁ e r₂ (che si incontrano in C); si chiede quella con m > 0. */
  | { readonly form: "bisector"; readonly r1: readonly [number, number, number]; readonly r2: readonly [number, number, number]; readonly C: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pt = (x: number, y: number): Pt => [R(x), R(y)];
/** Coppie (a, b) con a² + b² quadrato perfetto, più gli assi (0, 1) e (1, 0). */
const NORMALS: readonly (readonly [number, number])[] = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]];
const AXES: readonly (readonly [number, number])[] = [[0, 1], [1, 0]];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) return { form: "axis", A: pt(rng.int(-6, 6), rng.int(-6, 6)), B: pt(rng.int(-6, 6), rng.int(-6, 6)) };
  if (level === 2) {
    const [a, b] = rng.pick(NORMALS);
    return { form: "distance", line: [a, rng.sign() * b, rng.int(-12, 12)], k: rng.int(1, 4), upper: rng.bool() };
  }
  const C = pt(rng.int(-3, 3), rng.int(-3, 3));
  const through = ([a, b]: readonly [number, number]): [number, number, number] => [a, b, -(a * Number(C[0].n) + b * Number(C[1].n))];
  const n1 = rng.pick([...NORMALS, ...AXES]);
  const n2 = rng.pick(NORMALS);
  return { form: "bisector", r1: through([n1[0], rng.sign() * n1[1]]), r2: through([n2[0], rng.sign() * n2[1]]), C };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "axis") {
      const dx = model.B[0].sub(model.A[0]);
      const dy = model.B[1].sub(model.A[1]);
      if (dx.isZero() || dy.isZero() || dx.abs().eq(dy.abs())) continue;
    }
    if (model.form === "distance" && gcdAll(...model.line) !== 1) continue;
    if (model.form === "bisector") {
      const [a1, b1] = model.r1;
      const [a2, b2] = model.r2;
      if (a1 * b2 - a2 * b1 === 0 || gcdAll(...model.r1) !== 1 || gcdAll(...model.r2) !== 1) continue;
      const [first, second] = bisectors(model);
      // Due bisettrici non verticali e non orizzontali: una sale, l'altra scende.
      if ([first, second].some((l) => l[1].isZero() || l[0].isZero())) continue;
    }
    const { right, wrong } = answers(model);
    if (right !== null && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const L = (a: number | Rational, b: number | Rational, c: number | Rational): Line => [R(a), R(b), R(c)];
/** Il coefficiente angolare e l'ordinata all'origine di una retta non verticale. */
const slopeOf = (l: Line): Rational => l[0].neg().div(l[1]);
const interceptOf = (l: Line): Rational => l[2].neg().div(l[1]);
const exprOf = (l: Line): Expr => lineExpr(slopeOf(l), interceptOf(l));
const cleanLine = (l: Line): boolean => !l[1].isZero() && isClean(slopeOf(l), 80, 15) && isClean(interceptOf(l), 80, 15);

/** L'asse di AB: 2(x_B − x_A)x + 2(y_B − y_A)y + (x_A² + y_A² − x_B² − y_B²) = 0. */
function axisLine(model: Model & { form: "axis" }): Line {
  const { A, B } = model;
  return L(B[0].sub(A[0]).mul(2), B[1].sub(A[1]).mul(2), A[0].mul(A[0]).add(A[1].mul(A[1])).sub(B[0].mul(B[0])).sub(B[1].mul(B[1])));
}

/** Le due rette a distanza k: ax + by + c = k·n e ax + by + c = −k·n, con n la «norma» usata. */
function shifted(model: Model & { form: "distance" }, norm: number): [plus: Line, minus: Line] {
  const [a, b, c] = model.line;
  return [L(a, b, c - model.k * norm), L(a, b, c + model.k * norm)];
}

/** Le due bisettrici: n₂·r₁ = n₁·r₂ e n₂·r₁ = −n₁·r₂, con le norme date. */
function bisectorsWith(model: Model & { form: "bisector" }, n1: number, n2: number): [same: Line, opposite: Line] {
  const [a1, b1, c1] = model.r1;
  const [a2, b2, c2] = model.r2;
  return [L(n2 * a1 - n1 * a2, n2 * b1 - n1 * b2, n2 * c1 - n1 * c2), L(n2 * a1 + n1 * a2, n2 * b1 + n1 * b2, n2 * c1 + n1 * c2)];
}

const norm = (a: number, b: number): number => Math.round(Math.sqrt(a * a + b * b));
const bisectors = (model: Model & { form: "bisector" }): [Line, Line] => bisectorsWith(model, norm(model.r1[0], model.r1[1]), norm(model.r2[0], model.r2[1]));

/** La retta chiesta e, nello stesso caso, quella ottenuta con la norma sbagliata. */
function pick(model: Model & { form: "distance" | "bisector" }, normOf: (a: number, b: number) => number): { asked: Line; other: Line } | null {
  if (model.form === "distance") {
    const [a, b] = model.line;
    // Si chiede la retta del caso «−k» (quella che perde chi scrive solo A = k), descritta con la sua posizione.
    const [plus, minus] = shifted(model, normOf(a, b));
    return { asked: minus, other: plus };
  }
  const [same, opposite] = bisectorsWith(model, normOf(model.r1[0], model.r1[1]), normOf(model.r2[0], model.r2[1]));
  // Il caso chiesto è quello in cui la bisettrice giusta ha m > 0; con la norma sbagliata si resta nello stesso caso.
  const useSame = slopeOf(bisectors(model)[0]).sign() > 0;
  return useSame ? { asked: same, other: opposite } : { asked: opposite, other: same };
}

/** Vero se la retta del caso «−k» ha l'ordinata all'origine maggiore dell'altra. */
const minusIsUpper = (model: Model & { form: "distance" }): boolean => {
  const [plus, minus] = shifted(model, norm(model.line[0], model.line[1]));
  return interceptOf(minus).cmp(interceptOf(plus)) > 0;
};

function answers(model: Model): { right: Expr | null; wrong: ExpectedWrong<Expr>[] } {
  const candidates: ({ error: ErrorCode; value: Expr } | null)[] = [];
  const add = (error: ErrorCode, l: Line | null): void => {
    candidates.push(l !== null && cleanLine(l) ? { error, value: exprOf(l) } : null);
  };
  if (model.form === "axis") {
    const l = axisLine(model);
    const M: Pt = [model.A[0].add(model.B[0]).div(2), model.A[1].add(model.B[1]).div(2)];
    const mAB = model.B[1].sub(model.A[1]).div(model.B[0].sub(model.A[0]));
    const through = (m: Rational, q: Rational): Line => L(m.neg(), 1, q.neg());
    add("GEO.PERPENDICOLARE_RECIPROCO", through(mAB.neg(), M[1].add(mAB.mul(M[0]))));
    add("GEO.PERPENDICOLARE_RECIPROCO", through(mAB.inv(), M[1].sub(mAB.inv().mul(M[0]))));
    add("CALC.SEGNO_TRASPORTO", through(slopeOf(l), M[1].add(slopeOf(l).mul(M[0]))));
    const right = cleanLine(l) ? exprOf(l) : null;
    return { right, wrong: right === null ? [] : distinctWrongExpressions(right, candidates) };
  }
  const exact = pick(model, norm);
  if (exact === null || !cleanLine(exact.asked)) return { right: null, wrong: [] };
  add("ALG.VALORE_ASSOLUTO_CASO", exact.other);
  add("ALG.RADICE_SOMMA", pick(model, (a, b) => Math.abs(a) + Math.abs(b))?.asked ?? null);
  add("GEO.DISTANZA_PUNTO_RETTA", pick(model, (a, b) => a * a + b * b)?.asked ?? null);
  const right = exprOf(exact.asked);
  if (model.form === "distance" && minusIsUpper(model) !== model.upper) return { right: null, wrong: [] };
  return { right, wrong: distinctWrongExpressions(right, candidates) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ASK = "Scrivi la sua equazione esplicita $y = mx + q$: nella casella va solo il secondo membro.";
const lineOf = (l: readonly [number, number, number]): string => implicitLatex(...l);

function promptOf(model: Model): string {
  switch (model.form) {
    case "axis":
      return `Trova l'asse del segmento con estremi $A${pointLatex(model.A)}$ e $B${pointLatex(model.B)}$, come luogo dei punti equidistanti da $A$ e da $B$. ${ASK}`;
    case "distance":
      return `Il luogo dei punti che distano $${model.k}$ dalla retta $${lineOf(model.line)}$ è formato da due rette. Trova quella con l'ordinata all'origine ${model.upper ? "maggiore" : "minore"}. ${ASK}`;
    case "bisector":
      return `Il luogo dei punti equidistanti dalle rette $${lineOf(model.r1)}$ e $${lineOf(model.r2)}$ è formato da due rette, le bisettrici. Trova quella con il coefficiente angolare positivo. ${ASK}`;
  }
}

/** La retta a coefficienti razionali in forma implicita a coefficienti interi primi tra loro. */
function integerLine(l: Line): [number, number, number] {
  const den = [l[0], l[1], l[2]].reduce((acc, r) => (acc * Number(r.d)) / gcdAll(acc, Number(r.d)), 1);
  const ints = l.map((r) => Number(r.mul(den).n)) as [number, number, number];
  const g = gcdAll(...ints) * (ints[0] < 0 || (ints[0] === 0 && ints[1] < 0) ? -1 : 1);
  return ints.map((v) => v / g) as [number, number, number];
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "axis") {
    const { A, B } = model;
    const l = axisLine(model);
    const sq = (v: Rational, letter: string): string => (v.isZero() ? `${letter}^2` : `\\left(${letter} ${v.sign() > 0 ? "-" : "+"} ${nl(v.abs())}\\right)^2`);
    const M: Pt = [A[0].add(B[0]).div(2), A[1].add(B[1]).div(2)];
    return [
      step("**Passo 1 e 2.** $P(x;\\ y)$ sta sull'asse se e solo se $\\overline{PA}^{\\,2} = \\overline{PB}^{\\,2}$:", `${sq(A[0], "x")} + ${sq(A[1], "y")} = ${sq(B[0], "x")} + ${sq(B[1], "y")}`),
      step("**Passo 3.** Si sviluppano i quadrati, con il doppio prodotto: $x^2$ e $y^2$ si cancellano e resta un'equazione di primo grado:", `${implicitLatex(...integerLine(l))}`),
      step("**Passo 4.** È una retta; ricavando la $y$:", explicitLatex(slopeOf(l), interceptOf(l))),
      step(`**Controllo.** Passa per il punto medio $M${pointLatex(M)}$ di $AB$ ed è perpendicolare ad $AB$: il prodotto dei coefficienti angolari è $-1$ ([[V1.M12.T03]]).`),
    ];
  }
  const exact = pick(model, norm);
  if (exact === null) return [];
  if (model.form === "distance") {
    const [a, b, c] = model.line;
    const n = norm(a, b);
    const [plus, minus] = shifted(model, n);
    return [
      step(`**Passo 1 e 2.** $P(x;\\ y)$ dista $${model.k}$ dalla retta se $\\dfrac{|${lineOf(model.line).replace(" = 0", "")}|}{\\sqrt{${a * a} + ${b * b}}} = ${model.k}$, cioè:`, `\\left|${lineOf(model.line).replace(" = 0", "")}\\right| = ${model.k * n}`),
      step("**Passo 3.** Un valore assoluto vale un numero positivo quando l'espressione dentro vale quel numero **oppure** il suo opposto:", `${implicitLatex(...integerLine(plus))} \\qquad \\text{oppure} \\qquad ${implicitLatex(...integerLine(minus))}`),
      step(`**Passo 4.** Due rette parallele a quella data, una per parte. In forma esplicita sono $${explicitLatex(slopeOf(plus), interceptOf(plus))}$ e $${explicitLatex(slopeOf(minus), interceptOf(minus))}$: quella con l'ordinata all'origine ${model.upper ? "maggiore" : "minore"} è $${explicitLatex(slopeOf(exact.asked), interceptOf(exact.asked))}$.`),
    ];
  }
  const n1 = norm(model.r1[0], model.r1[1]);
  const n2 = norm(model.r2[0], model.r2[1]);
  const [same, opposite] = bisectors(model);
  const e1 = lineOf(model.r1).replace(" = 0", "");
  const e2 = lineOf(model.r2).replace(" = 0", "");
  return [
    step(`**Passo 1 e 2.** $P(x;\\ y)$ è equidistante dalle due rette se $\\dfrac{|${e1}|}{${n1}} = \\dfrac{|${e2}|}{${n2}}$ (i denominatori sono $\\sqrt{a^2 + b^2}$), cioè:`, `${n2 === 1 ? "" : n2}\\left|${e1}\\right| = ${n1 === 1 ? "" : n1}\\left|${e2}\\right|`),
    step("**Passo 3.** Due valori assoluti sono uguali quando le espressioni dentro sono uguali **oppure** opposte:", `${implicitLatex(...integerLine(same))} \\qquad \\text{oppure} \\qquad ${implicitLatex(...integerLine(opposite))}`),
    step(`**Passo 4.** In forma esplicita sono $${explicitLatex(slopeOf(same), interceptOf(same))}$ e $${explicitLatex(slopeOf(opposite), interceptOf(opposite))}$, perpendicolari tra loro e passanti per il punto d'incontro $${pointLatex(model.C)}$. Quella che sale è $${explicitLatex(slopeOf(exact.asked), interceptOf(exact.asked))}$.`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "axis":
      return ["Prendi un punto generico $P(x;\\ y)$: che cosa vuol dire che sta sull'asse di $AB$?", "Scrivi $\\overline{PA}^{\\,2} = \\overline{PB}^{\\,2}$ e sviluppa i quadrati con il doppio prodotto: i termini $x^2$ e $y^2$ si cancellano."];
    case "distance":
      return ["La distanza di $P(x;\\ y)$ dalla retta si scrive con la formula della distanza punto-retta: che cosa ottieni uguagliandola al numero dato?", "Viene $|ax + by + c| = k\\sqrt{a^2 + b^2}$: considera tutti e due i casi, $+$ e $-$, e confronta le ordinate all'origine."];
    case "bisector":
      return ["Un punto è equidistante dalle due rette se le due distanze punto-retta sono uguali: scrivile con $P(x;\\ y)$ generico.", "Da $\\dfrac{|A|}{\\sqrt{a_1^2 + b_1^2}} = \\dfrac{|B|}{\\sqrt{a_2^2 + b_2^2}}$ vengono due casi, con le espressioni uguali oppure opposte: due rette."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  if (right === null) throw new Error("A05: modello senza risposta");
  return { prompt: promptOf(model), answer: { kind: "expression", correct: right, wrong }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "expression") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { correct } = exercise.answer;
  const pointAt = (x: number): [number, number] | null => {
    const y = rationalAt(correct, "x", R(x));
    return y === null ? null : [x, y.toNumber()];
  };
  const P = [pointAt(-3), pointAt(5)];
  if (P.some((p) => p === null)) return false;
  const pts = P as [number, number][];
  const dist = ([a, b, c]: readonly [number, number, number], [x, y]: [number, number]): number => Math.abs(a * x + b * y + c) / Math.hypot(a, b);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9;
  if (model.form === "axis") {
    const d = (p: [number, number], Q: Pt): number => Math.hypot(p[0] - Q[0].toNumber(), p[1] - Q[1].toNumber());
    return pts.every((p) => close(d(p, model.A), d(p, model.B)));
  }
  if (model.form === "distance") {
    // Distanza k da tutti e due i punti, e dalla parte giusta: l'ordinata all'origine confrontata con quella della retta data.
    const q = (rationalAt(correct, "x", R(0)) as Rational).toNumber();
    const qGiven = -model.line[2] / model.line[1];
    return pts.every((p) => close(dist(model.line, p), model.k)) && (model.upper ? q > qGiven : q < qGiven);
  }
  const [first, second] = pts as [[number, number], [number, number]];
  const slope = (second[1] - first[1]) / 8;
  return pts.every((p) => close(dist(model.r1, p), dist(model.r2, p))) && slope > 0;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A05",
  lesson: "V1.M12.L04",
  title: "Luoghi geometrici",
  levels: [1, 2, 3],
  errors: ["GEO.PERPENDICOLARE_RECIPROCO", "CALC.SEGNO_TRASPORTO", "ALG.VALORE_ASSOLUTO_CASO", "ALG.RADICE_SOMMA", "GEO.DISTANZA_PUNTO_RETTA"],
  limits: { maxInteger: 80, maxDenominator: 15 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
