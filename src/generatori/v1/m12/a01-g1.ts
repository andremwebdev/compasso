// V1.M12.A01.g1 — Distanza tra due punti, punto medio, baricentro (risposta: una lunghezza esatta, oppure
// le coordinate di un punto nelle caselle).
//
// Costruzione all'indietro: si scelgono prima i punti con coordinate intere (per il punto medio e il
// baricentro anche il punto cercato), poi il testo chiede la distanza, l'estremo mancante dato il punto
// medio, o il terzo vertice dato il baricentro. Nomi e formule della lezione V1.M12.L01.
//
// Livello 1: distanza tra due punti con coordinate tra 0 e 9, mai sulla stessa orizzontale o verticale.
// Livello 2: distanza con coordinate negative (le differenze vanno scritte con le parentesi), oppure
//            l'estremo B dato A e il punto medio M (x_B = 2x_M − x_A), con A che ha una coordinata negativa.
// Livello 3: il terzo vertice C dato il baricentro G e i vertici A, B (x_C = 3x_G − x_A − x_B), oppure
//            l'estremo B con il punto medio a coordinate frazionarie.
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_SOMMA                √(Δx² + Δy²) = |Δx| + |Δy|, la somma dei cateti;
//   GEO.PITAGORA_IPOTENUSA          √|Δx² − Δy²|: la distanza è l'ipotenusa, i quadrati si sommano;
//   CALC.MENO_PARENTESI             x_B − (−a) scritto x_B − a (in ogni differenza con una coordinata negativa);
//   CALC.SEGNO_TRASPORTO            x_B = 2x_M + x_A (o x_C = 3x_G + x_A + x_B): il termine portato a destra
//                                   non cambia segno;
//   ALG.TERMINE_SENZA_DENOMINATORE  da (x_A + x_B)/2 = x_M si toglie il 2 solo a sinistra: x_B = x_M − x_A.
//
// Verifica: la distanza si misura in virgola mobile (Math.hypot); per i punti si controlla con i razionali che
// il punto medio di A e della risposta sia M, o che la media dei tre vertici sia G.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import type { Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { diffLatex, nl, pl, pointLatex, pointVector, R, rootForgotten, sl } from "../../comuni/analytic";
import { step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions, distinctWrongMatrices } from "../../comuni/wrong";

const CODE = "V1.M12.A01.g1";
type Rng_ = GeneratorContext["rng"];
type Pt = readonly [Rational, Rational];

type Model =
  | { readonly form: "dist"; readonly A: Pt; readonly B: Pt }
  /** L'estremo B, dati A e il punto medio M. */
  | { readonly form: "endpoint"; readonly A: Pt; readonly M: Pt }
  /** Il terzo vertice C, dati A, B e il baricentro G. */
  | { readonly form: "vertex"; readonly A: Pt; readonly B: Pt; readonly G: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pt = (x: number, y: number): Pt => [R(x), R(y)];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) return { form: "dist", A: pt(rng.int(0, 9), rng.int(0, 9)), B: pt(rng.int(0, 9), rng.int(0, 9)) };
  if (level === 2) {
    if (rng.bool()) return { form: "dist", A: pt(rng.intExcept(-8, 8), rng.intExcept(-8, 8)), B: pt(rng.intExcept(-8, 8), rng.intExcept(-8, 8)) };
    // A con una coordinata negativa e una positiva, B scelto prima: M è il punto medio.
    const neg = -rng.int(1, 7);
    const pos = rng.int(1, 7);
    const A = rng.bool() ? pt(neg, pos) : pt(pos, neg);
    const B = pt(rng.intExcept(-8, 8), rng.intExcept(-8, 8));
    return { form: "endpoint", A, M: [A[0].add(B[0]).div(2), A[1].add(B[1]).div(2)] };
  }
  if (rng.bool(0.3)) {
    // Punto medio con coordinate frazionarie: A e B con le coordinate di parità diversa.
    const A = pt(rng.intExcept(-7, 7), rng.intExcept(-7, 7));
    const B: Pt = [A[0].add(2 * rng.int(-4, 4) + 1), A[1].add(2 * rng.int(-4, 4) + 1)];
    return { form: "endpoint", A, M: [A[0].add(B[0]).div(2), A[1].add(B[1]).div(2)] };
  }
  // Il terzo vertice: si sceglie C, poi G = (A + B + C)/3 con coordinate intere.
  for (;;) {
    const A = pt(rng.intExcept(-8, 8), rng.intExcept(-8, 8));
    const B = pt(rng.intExcept(-8, 8), rng.intExcept(-8, 8));
    const C = pt(rng.int(-8, 8), rng.int(-8, 8));
    const G: Pt = [A[0].add(B[0]).add(C[0]).div(3), A[1].add(B[1]).add(C[1]).div(3)];
    if (G[0].isInteger() && G[1].isInteger() && isTriangle(A, B, C)) return { form: "vertex", A, B, G };
  }
}

/** Tre vertici diversi e non allineati: con C uguale a B, o sulla retta AB, il triangolo non c'è (docs/controllo, D04-10). */
const isTriangle = (A: Pt, B: Pt, C: Pt): boolean => !B[0].sub(A[0]).mul(C[1].sub(A[1])).eq(B[1].sub(A[1]).mul(C[0].sub(A[0])));

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "dist") {
      const [dx, dy] = deltas(model);
      if (dx.isZero() || dy.isZero() || dx.abs().eq(dy.abs())) continue;
      // Al livello 2 almeno una differenza con una coordinata negativa da sottrarre.
      if (level === 2 && model.A[0].sign() >= 0 && model.A[1].sign() >= 0) continue;
    }
    if (model.form === "endpoint" && (model.M[0].isZero() && model.M[1].isZero())) continue;
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const deltas = (model: Model & { form: "dist" }): [Rational, Rational] => [model.B[0].sub(model.A[0]), model.B[1].sub(model.A[1])];

const distance = (dx: Rational, dy: Rational): Surd => Surd.sqrt(dx.mul(dx).add(dy.mul(dy)));

/** L'estremo o il vertice cercato. */
function target(model: Model & { form: "endpoint" | "vertex" }): Pt {
  if (model.form === "endpoint") return [model.M[0].mul(2).sub(model.A[0]), model.M[1].mul(2).sub(model.A[1])];
  return [model.G[0].mul(3).sub(model.A[0]).sub(model.B[0]), model.G[1].mul(3).sub(model.A[1]).sub(model.B[1])];
}

type Answers = { kind: "number"; right: Expr; wrong: ExpectedWrong<Expr>[] } | { kind: "matrix"; right: Matrix; wrong: ExpectedWrong<Matrix>[] };

function answers(model: Model): Answers {
  if (model.form === "dist") {
    const [dx, dy] = deltas(model);
    // Con le parentesi dimenticate: x_B − (−a) diventa x_B − a, cioè x_B + x_A.
    const sloppy = (b: Rational, a: Rational): Rational => (a.sign() < 0 ? b.add(a) : b.sub(a));
    const sx = sloppy(model.B[0], model.A[0]);
    const sy = sloppy(model.B[1], model.A[1]);
    const squares = dx.mul(dx).sub(dy.mul(dy)).abs();
    const candidates: ({ error: ErrorCode; value: Surd } | null)[] = [
      { error: "ALG.RADICE_SOMMA", value: Surd.from(dx.abs().add(dy.abs())) },
      squares.isZero() ? null : { error: "GEO.PITAGORA_IPOTENUSA", value: Surd.sqrt(squares) },
      sx.eq(dx) && sy.eq(dy) ? null : { error: "CALC.MENO_PARENTESI", value: distance(sx, sy) },
    ];
    const right = surdExpr(distance(dx, dy));
    return { kind: "number", right, wrong: distinctWrongExpressions(right, candidates.map((c) => (c ? { error: c.error, value: surdExpr(c.value) } : null))) };
  }
  const goal = target(model);
  const coords = (f: (i: 0 | 1) => Rational): Matrix => pointVector([f(0), f(1)]);
  const candidates: ({ error: ErrorCode; value: Matrix } | null)[] =
    model.form === "endpoint"
      ? [
          { error: "CALC.SEGNO_TRASPORTO", value: coords((i) => model.M[i].mul(2).add(model.A[i])) },
          { error: "ALG.TERMINE_SENZA_DENOMINATORE", value: coords((i) => model.M[i].sub(model.A[i])) },
          { error: "CALC.MENO_PARENTESI", value: coords((i) => model.M[i].mul(2).sub(model.A[i].abs())) },
        ]
      : [
          { error: "CALC.SEGNO_TRASPORTO", value: coords((i) => model.G[i].mul(3).add(model.A[i]).add(model.B[i])) },
          { error: "ALG.TERMINE_SENZA_DENOMINATORE", value: coords((i) => model.G[i].sub(model.A[i]).sub(model.B[i])) },
          { error: "CALC.MENO_PARENTESI", value: coords((i) => model.G[i].mul(3).sub(model.A[i].abs()).sub(model.B[i].abs())) },
        ];
  const right = pointVector(goal);
  return { kind: "matrix", right, wrong: distinctWrongMatrices(right, candidates).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const FILL = "Scrivi le coordinate nelle caselle, nell'ordine $x$, $y$.";

function promptOf(model: Model): string {
  switch (model.form) {
    case "dist":
      return `Quanto dista il punto $A${pointLatex(model.A)}$ dal punto $B${pointLatex(model.B)}$? Scrivi il valore esatto.`;
    case "endpoint":
      return `Il segmento $AB$ ha l'estremo $A${pointLatex(model.A)}$ e il punto medio $M${pointLatex(model.M)}$. Quali sono le coordinate di $B$? ${FILL}`;
    case "vertex":
      return `Il triangolo $ABC$ ha i vertici $A${pointLatex(model.A)}$ e $B${pointLatex(model.B)}$, e il baricentro $G${pointLatex(model.G)}$. Quali sono le coordinate di $C$? ${FILL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  if (model.form === "dist") {
    const [dx, dy] = deltas(model);
    const sum = dx.mul(dx).add(dy.mul(dy));
    return [
      step("**Le differenze.** Prima le ascisse, poi le ordinate, sempre $B$ meno $A$, con le parentesi attorno ai numeri negativi:", `x_B - x_A = ${diffLatex(model.B[0], model.A[0])} = ${nl(dx)} \\qquad y_B - y_A = ${diffLatex(model.B[1], model.A[1])} = ${nl(dy)}`),
      step("**Pitagora.** Le differenze sono i cateti del triangolo rettangolo che ha $AB$ come ipotenusa ([[V1.M12.T01]]): si sommano i quadrati, poi la radice.", `\\overline{AB} = \\sqrt{${pl(dx)}^2 + ${pl(dy)}^2} = \\sqrt{${nl(dx.mul(dx))} + ${nl(dy.mul(dy))}} = \\sqrt{${nl(sum)}} = ${sl(distance(dx, dy))}`),
    ];
  }
  const goal = target(model);
  if (model.form === "endpoint") {
    const line = (i: 0 | 1, name: string): string => `${name}_B = 2 \\cdot ${pl(model.M[i])} - ${pl(model.A[i])} = ${nl(model.M[i].mul(2))} - ${pl(model.A[i])} = ${nl(goal[i])}`;
    return [
      step(`**La formula, al contrario.** Da $\\dfrac{x_A + x_B}{2} = x_M$ si moltiplicano **i due membri** per $2$, $x_A + x_B = 2x_M$, e $x_A$ passa a destra cambiando segno: $x_B = 2x_M - x_A$. Lo stesso per le ordinate.`),
      step("**I conti.**", `${line(0, "x")} \\qquad ${line(1, "y")}`),
      step(`**Controllo.** Il punto medio di $A${pointLatex(model.A)}$ e $B${pointLatex(goal)}$ è $\\left(\\dfrac{${nl(model.A[0])} + ${pl(goal[0])}}{2};\\ \\dfrac{${nl(model.A[1])} + ${pl(goal[1])}}{2}\\right) = ${pointLatex(model.M)}$.`),
    ];
  }
  const line = (i: 0 | 1, name: string): string => `${name}_C = 3 \\cdot ${pl(model.G[i])} - ${pl(model.A[i])} - ${pl(model.B[i])} = ${nl(goal[i])}`;
  return [
    step(`**La formula, al contrario.** Da $\\dfrac{x_A + x_B + x_C}{3} = x_G$ si moltiplicano **i due membri** per $3$, $x_A + x_B + x_C = 3x_G$, e $x_A$, $x_B$ passano a destra cambiando segno: $x_C = 3x_G - x_A - x_B$. Lo stesso per le ordinate.`),
    step("**I conti**, con le parentesi attorno ai numeri negativi. Le ascisse:", line(0, "x")),
    step("Le ordinate:", line(1, "y")),
    step(`**Controllo.** $\\dfrac{${nl(model.A[0])} + ${pl(model.B[0])} + ${pl(goal[0])}}{3} = ${nl(model.G[0])}$ e $\\dfrac{${nl(model.A[1])} + ${pl(model.B[1])} + ${pl(goal[1])}}{3} = ${nl(model.G[1])}$: è il baricentro del testo.`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "dist":
      return [
        "Le differenze delle coordinate sono i cateti di un triangolo rettangolo: che cosa è $AB$ in quel triangolo?",
        "$\\overline{AB} = \\sqrt{(x_B - x_A)^2 + (y_B - y_A)^2}$: con le coordinate negative scrivi le parentesi, e non spezzare la radice.",
      ];
    case "endpoint":
      return [
        "Le coordinate di $M$ sono le medie di quelle di $A$ e $B$: scrivi l'equazione per l'ascissa, con $x_B$ incognita.",
        "Da $\\dfrac{x_A + x_B}{2} = x_M$ viene $x_B = 2x_M - x_A$; lo stesso per le ordinate.",
      ];
    case "vertex":
      return [
        "Le coordinate di $G$ sono le medie di quelle dei tre vertici: scrivi l'equazione per l'ascissa, con $x_C$ incognita.",
        "Da $\\dfrac{x_A + x_B + x_C}{3} = x_G$ viene $x_C = 3x_G - x_A - x_B$; lo stesso per le ordinate.",
      ];
  }
}

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (a.kind !== "number" || model.form !== "dist") return a;
  const [dx, dy] = deltas(model);
  return { ...a, wrong: distinctWrongExpressions(a.right, [rootForgotten(dx.mul(dx).add(dy.mul(dy)), "della distanza"), ...a.wrong]) };
}

function draftOf(model: Model): ExerciseDraft {
  const a = shownAnswers(model);
  const answer = a.kind === "number" ? { kind: "number" as const, correct: a.right, wrong: a.wrong, mode: exact } : { kind: "matrix" as const, correct: a.right, wrong: a.wrong };
  return { prompt: promptOf(model), answer, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Le due coordinate di un vettore colonna di numeri, se lo sono. */
function vectorCoords(m: Matrix): [Rational, Rational] | null {
  const [u, v] = m.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : null));
  return u && v ? [u, v] : null;
}

function verify(exercise: Exercise): boolean {
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  if (model.form === "dist") {
    if (answer.kind !== "number") return false;
    const d = Math.hypot(model.B[0].toNumber() - model.A[0].toNumber(), model.B[1].toNumber() - model.A[1].toNumber());
    return Math.abs(evaluate(answer.correct) - d) < 1e-9;
  }
  if (answer.kind !== "matrix") return false;
  const P = vectorCoords(answer.correct);
  if (!P) return false;
  if (model.form === "endpoint") return [0, 1].every((i) => model.A[i as 0 | 1].add(P[i as 0 | 1]).div(2).eq(model.M[i as 0 | 1]));
  return [0, 1].every((i) => model.A[i as 0 | 1].add(model.B[i as 0 | 1]).add(P[i as 0 | 1]).div(3).eq(model.G[i as 0 | 1]));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A01",
  lesson: "V1.M12.L01",
  title: "Distanza, punto medio, baricentro",
  levels: [1, 2, 3],
  errors: ["ALG.RADICE_SOMMA", "GEO.PITAGORA_IPOTENUSA", "CALC.MENO_PARENTESI", "CALC.SEGNO_TRASPORTO", "ALG.TERMINE_SENZA_DENOMINATORE", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 600, maxDenominator: 2 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
