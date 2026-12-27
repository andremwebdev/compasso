// V1.M12.A08.g1 — L'ellisse: semidistanza focale ed eccentricità dall'equazione (risposta: un numero esatto,
// intero, frazione o radicale).
//
// Costruzione all'indietro: si scelgono prima i semiassi a e b interi e diversi; l'equazione canonica ha i
// loro quadrati ai denominatori. Il semiasse maggiore indica l'asse dei fuochi, c² = maggiore² − minore²,
// e = c / maggiore (lezione V1.M12.L07).
//
// Livello 1: c dall'equazione canonica x²/a² + y²/b² = 1 (fuochi sull'uno o sull'altro asse).
// Livello 2: l'eccentricità dall'equazione canonica.
// Livello 3: l'eccentricità da un'equazione px² + qy² = r, da portare prima in forma canonica.
//
// Errori tipici, rifatti sui numeri:
//   GEO.FUOCHI_CONICA           c² = a² + b² (la relazione dell'iperbole), oppure c = a − b (i semiassi al
//                               posto dei loro quadrati);
//   ALG.COEFFICIENTE_INVERTITO  l'eccentricità rovesciata, maggiore / c.
//
// Verifica: si cercano numericamente i fuochi come i due punti sull'asse maggiore per cui la somma delle
// distanze dai punti della curva è costante (ricerca su una griglia fine, poi confronto con la risposta).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { chain, rootForgotten, sl } from "../../comuni/analytic";
import { step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M12.A08.g1";
type Rng_ = GeneratorContext["rng"];

interface Model {
  readonly ask: "c" | "e";
  /** I semiassi: a sotto x², b sotto y². */
  readonly a: number;
  readonly b: number;
  /** Vero se l'equazione è scritta come px² + qy² = r (da dividere per r). */
  readonly expanded: boolean;
  /** Il fattore comune di p, q, r nella forma px² + qy² = r. */
  readonly s: number;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel(level: number, rng: Rng_): Model {
  const a = rng.int(1, level === 3 ? 9 : 13);
  const b = rng.int(1, level === 3 ? 9 : 13);
  return { ask: level === 1 ? "c" : "e", a, b, expanded: level === 3, s: level === 3 ? rng.int(1, 4) : 1 };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.a === model.b) continue;
    if (model.expanded && model.s * model.a * model.a * model.b * model.b > 2500) continue;
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const major = (m: Model): number => Math.max(m.a, m.b);
const minor = (m: Model): number => Math.min(m.a, m.b);
const cOf = (m: Model): Surd => Surd.sqrt(major(m) ** 2 - minor(m) ** 2);

function answers(model: Model): { right: Expr; wrong: ReturnType<typeof distinctWrongExpressions> } {
  const M = major(model);
  const n = minor(model);
  const c = cOf(model);
  const sumC = Surd.sqrt(M * M + n * n);
  const diffC = Surd.from(Rational.of(M - n));
  const candidates: { error: ErrorCode; value: Surd; note?: string }[] =
    model.ask === "c"
      ? [
          { error: "GEO.FUOCHI_CONICA", value: sumC },
          { error: "GEO.FUOCHI_CONICA", value: diffC },
        ]
      : [
          { error: "GEO.FUOCHI_CONICA", value: sumC.div(Surd.from(Rational.of(M))) },
          { error: "GEO.FUOCHI_CONICA", value: diffC.div(Surd.from(Rational.of(M))) },
          { error: "ALG.COEFFICIENTE_INVERTITO", value: Surd.from(Rational.of(M)).div(c), note: "L'eccentricità è $e = \\dfrac{c}{a}$, con la distanza del fuoco **sopra**. Nell'ellisse i fuochi stanno dentro la curva, quindi $c$ è minore del semiasse maggiore ed $e$ è sempre minore di $1$: un numero maggiore di $1$ non può andare bene." },
        ];
  const right = model.ask === "c" ? c : c.div(Surd.from(Rational.of(M)));
  return { right: surdExpr(right), wrong: distinctWrongExpressions(surdExpr(right), candidates.map((cand) => ({ ...cand, value: surdExpr(cand.value) }))) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** x²/a² scritto a mano: x² se a = 1. */
const over = (letter: string, d: number): string => (d === 1 ? `${letter}^2` : `\\frac{${letter}^2}{${d}}`);
const canonical = (m: Model): string => `${over("x", m.a * m.a)} + ${over("y", m.b * m.b)} = 1`;
/** px² + qy² = r con p = s·b², q = s·a², r = s·a²b². */
const expandedLatex = (m: Model): string => {
  const [p, q] = [m.s * m.b * m.b, m.s * m.a * m.a];
  return `${p === 1 ? "" : p}x^2 + ${q === 1 ? "" : q}y^2 = ${m.s * m.a * m.a * m.b * m.b}`;
};

function promptOf(model: Model): string {
  const equation = model.expanded ? expandedLatex(model) : canonical(model);
  if (model.ask === "c") return `I fuochi dell'ellisse $${equation}$ stanno su uno degli assi, a distanza $c$ dal centro. Quanto vale $c$? Scrivi il valore esatto.`;
  return `Qual è l'eccentricità dell'ellisse $${equation}$? Scrivi il valore esatto.`;
}


function stepsOf(model: Model): SolutionStep[] {
  const M = major(model);
  const n = minor(model);
  const c = cOf(model);
  const steps: SolutionStep[] = [];
  if (model.expanded) steps.push(step(`**Forma canonica.** Si dividono i due membri per $${model.s * model.a * model.a * model.b * model.b}$:`, canonical(model)));
  const axis = model.a > model.b ? "$x$" : "$y$";
  steps.push(step(`**I semiassi.** Sono le radici dei denominatori: $a = ${model.a}$, $b = ${model.b}$. Il maggiore, $${M}$, sta sotto $${model.a > model.b ? "x" : "y"}^2$: i fuochi sono sull'asse ${axis}.`));
  steps.push(step("**I fuochi.** Nell'ellisse $c^2$ è il quadrato del semiasse maggiore **meno** quello del minore:", chain(`c = \\sqrt{${M * M} - ${n * n}}`, `\\sqrt{${M * M - n * n}}`, sl(c))));
  if (model.ask === "e") steps.push(step("**L'eccentricità** è $c$ diviso il semiasse maggiore:", chain(`e = \\frac{${sl(c)}}{${M}}`, sl(c.div(Surd.from(Rational.of(M)))))));
  return steps;
}

function hintsOf(model: Model): readonly [string, string] {
  return [
    model.expanded ? "Prima la forma canonica: dividi i due membri per il termine noto. Poi, quale semiasse è il maggiore?" : "I semiassi sono le radici dei denominatori: quale è il maggiore, e su che asse stanno i fuochi?",
    model.ask === "c" ? "$c^2$ = (semiasse maggiore)² − (semiasse minore)²: con il meno, perché i fuochi stanno dentro l'ellisse." : "$c^2$ = (maggiore)² − (minore)², poi $e = \\dfrac{c}{\\text{semiasse maggiore}}$: un numero tra $0$ e $1$.",
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  // La radice dimenticata sta qui e non in answers, che decide quali numeri vanno bene (D04-04).
  const late = model.ask === "c" ? rootForgotten(major(model) ** 2 - minor(model) ** 2, "della semidistanza focale") : null;
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong: distinctWrongExpressions(right, [late, ...wrong]), mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const value = evaluate(exercise.answer.correct);
  // I punti della curva, parametrizzati: (a cos t; b sin t). Sull'asse maggiore si cerca f tale che
  // |P − F1| + |P − F2| sia la stessa per tutti i punti (con F1, F2 = ±f): f si trova bisecando.
  const M = Math.max(model.a, model.b);
  const alongX = model.a > model.b;
  const spread = (f: number): number => {
    const sums = [0.2, 0.9, 1.7, 2.6, 4.0].map((t) => {
      const [px, py] = [model.a * Math.cos(t), model.b * Math.sin(t)];
      const [F1, F2] = alongX ? [[f, 0], [-f, 0]] : [[0, f], [0, -f]];
      return Math.hypot(px - (F1 as number[])[0]!, py - (F1 as number[])[1]!) + Math.hypot(px - (F2 as number[])[0]!, py - (F2 as number[])[1]!);
    });
    return Math.max(...sums) - Math.min(...sums);
  };
  // La somma costante vale 2·M; per f < c la somma «varia» con un segno, per f > c con l'altro: si usa la
  // somma nel vertice sull'asse minore, 2√(f² + minore²), confrontata con 2M.
  let lo = 0;
  let hi = M;
  const minorAxis = Math.min(model.a, model.b);
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (2 * Math.hypot(mid, minorAxis) < 2 * M) lo = mid;
    else hi = mid;
  }
  const f = (lo + hi) / 2;
  if (spread(f) > 1e-6) return false;
  return Math.abs(value - (model.ask === "c" ? f : f / M)) < 1e-6;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A08",
  lesson: "V1.M12.L07",
  title: "L'ellisse",
  levels: [1, 2, 3],
  errors: ["GEO.FUOCHI_CONICA", "ALG.COEFFICIENTE_INVERTITO", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 400, maxDenominator: 400 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});

