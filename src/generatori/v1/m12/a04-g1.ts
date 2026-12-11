// V1.M12.A04.g1 — Distanza di un punto da una retta, e tra due rette parallele (risposta: una lunghezza
// esatta, razionale o con un radicale).
//
// Costruzione all'indietro: si sceglie prima la retta (coefficienti a, b con a² + b² quadrato perfetto, o
// y = mx + q con m intero) e il punto con coordinate intere fuori da lei; la distanza è
// |ax₀ + by₀ + c| / √(a² + b²) ([[V1.M12.T04]], lezione V1.M12.L03).
//
// Livello 1: P e una retta ax + by + c = 0 con a² + b² quadrato (3, 4, 5…): la distanza è razionale.
// Livello 2: P e una retta data in forma esplicita y = mx + q (va riscritta in forma implicita): la
//            distanza ha un radicale al denominatore, da razionalizzare.
// Livello 3: la distanza tra due rette parallele y = mx + q₁ e y = mx + q₂ (un punto della prima, la
//            distanza dalla seconda).
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_SOMMA          al denominatore |a| + |b| invece di √(a² + b²);
//   GEO.DISTANZA_PUNTO_RETTA  al denominatore a² + b² senza la radice; il numeratore senza valore assoluto
//                             (una distanza negativa);
//   CALC.SEGNO_TRASPORTO      y = mx + q riscritta mx − y − q = 0: q cambia segno nel passaggio.
//
// Verifica: si trova il piede H della perpendicolare per P intersecando le due rette con i razionali, e si
// misura PH in virgola mobile (Math.hypot); per le parallele, il punto della prima con ascissa 0.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { explicitLatex, gcdAll, implicitLatex, nl, pl, pointLatex, R, sl } from "../../comuni/analytic";
import { step } from "../../comuni/equations";
import { surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M12.A04.g1";
type Rng_ = GeneratorContext["rng"];
type Line = readonly [number, number, number];

type Model =
  /** Il punto (x0; y0) e la retta ax + by + c = 0 (scritta implicita) o y = mx + q (scritta esplicita, b = −1). */
  | { readonly form: "point"; readonly explicit: boolean; readonly line: Line; readonly x0: number; readonly y0: number }
  /** Le parallele y = mx + q1 e y = mx + q2. */
  | { readonly form: "parallel"; readonly m: number; readonly q1: number; readonly q2: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Coppie (a, b) con a² + b² quadrato perfetto. */
const NORMALS: readonly (readonly [number, number])[] = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [8, 15], [15, 8]];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    const [p, q] = rng.pick(NORMALS);
    return { form: "point", explicit: false, line: [p, rng.sign() * q, rng.int(-20, 20)], x0: rng.int(-6, 6), y0: rng.int(-6, 6) };
  }
  if (level === 2) {
    // y = mx + q diventa mx − y + q = 0.
    return { form: "point", explicit: true, line: [rng.intExcept(-4, 4), -1, rng.intExcept(-6, 6)], x0: rng.int(-5, 5), y0: rng.int(-5, 5) };
  }
  const q1 = rng.intExcept(-8, 8);
  return { form: "parallel", m: rng.intExcept(-4, 4), q1, q2: rng.intExcept(-8, 8, [0, q1]) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "point") {
      if (numerator(model) === 0) continue;
      if (!model.explicit && gcdAll(...model.line) !== 1) continue;
    }
    const wrong = answers(model).wrong;
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

/** La retta su cui si misura, in forma implicita, e il punto. */
function setup(model: Model): { line: Line; x0: number; y0: number } {
  if (model.form === "point") return model;
  // Il punto (0; q1) della prima retta e la seconda in forma implicita mx − y + q2 = 0.
  return { line: [model.m, -1, model.q2], x0: 0, y0: model.q1 };
}

const numerator = (model: Model): number => {
  const { line, x0, y0 } = setup(model);
  return line[0] * x0 + line[1] * y0 + line[2];
};

const squares = (model: Model): number => {
  const [a, b] = setup(model).line;
  return a * a + b * b;
};

/** |N| / √(a² + b²), come radicale esatto. */
const distanceOf = (top: number, sq: number): Surd => Surd.from(R(Math.abs(top))).div(Surd.sqrt(sq));

function answers(model: Model): { right: Expr; wrong: ReturnType<typeof distinctWrongExpressions> } {
  const { line, x0, y0 } = setup(model);
  const [a, b, c] = line;
  const N = numerator(model);
  const sq = squares(model);
  const right = surdExpr(distanceOf(N, sq));
  const candidates: ({ error: ErrorCode; value: Surd } | null)[] = [
    { error: "ALG.RADICE_SOMMA", value: Surd.from(Rational.of(Math.abs(N), Math.abs(a) + Math.abs(b))) },
    { error: "GEO.DISTANZA_PUNTO_RETTA", value: Surd.from(Rational.of(Math.abs(N), sq)) },
  ];
  // Retta esplicita riscritta con q dal segno sbagliato: mx − y − q = 0.
  if (model.form === "parallel" || model.explicit) candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: distanceOf(a * x0 + b * y0 - c, sq) });
  if (N < 0) candidates.push({ error: "GEO.DISTANZA_PUNTO_RETTA", value: distanceOf(N, sq).neg() });
  const wrong = distinctWrongExpressions(
    right,
    candidates.map((cand) => (cand && !cand.value.isZero() ? { error: cand.error, value: surdExpr(cand.value) } : null)),
  ).slice(0, 4);
  return { right, wrong };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

function promptOf(model: Model): string {
  if (model.form === "parallel")
    return `Le rette $r\\colon ${explicitLatex(model.m, model.q1)}$ e $s\\colon ${explicitLatex(model.m, model.q2)}$ sono parallele. Quanto distano l'una dall'altra? Scrivi il valore esatto.`;
  const line = model.explicit ? explicitLatex(model.line[0], model.line[2]) : implicitLatex(...model.line);
  return `Quanto dista il punto $P${pointLatex([model.x0, model.y0])}$ dalla retta $${line}$? Scrivi il valore esatto.`;
}

function stepsOf(model: Model): SolutionStep[] {
  const { line, x0, y0 } = setup(model);
  const [a, b, c] = line;
  const N = numerator(model);
  const sq = squares(model);
  const d = distanceOf(N, sq);
  const steps: SolutionStep[] = [];
  if (model.form === "parallel") {
    steps.push(step(`**Un punto della prima.** Con $x = 0$ la retta $r$ dà $y = ${nl(model.q1)}$: il punto $P${pointLatex([0, model.q1])}$. La distanza tra le parallele è la distanza di $P$ da $s$.`));
  }
  if (model.form === "parallel" || model.explicit) {
    const q = model.form === "parallel" ? model.q2 : c;
    const m = a;
    steps.push(step(`**Forma implicita.** $${explicitLatex(m, q)}$: si porta tutto a sinistra, $y$ cambia segno e $q$ resta com'è:`, implicitLatex(a, b, c)));
  }
  const term = (k: number, v: number, first: boolean): string => {
    const body = `${Math.abs(k) === 1 && v !== 0 ? "" : `${nl(Math.abs(k))} \\cdot `}${pl(v)}`;
    return first ? `${k < 0 ? "-" : ""}${body}` : `${k < 0 ? "-" : "+"} ${body}`;
  };
  const top = `${term(a, x0, true)} ${term(b, y0, false)}${c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${nl(Math.abs(c))}`}`;
  steps.push(
    step(
      `**La formula.** $d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$ ([[V1.M12.T04]]), con $a = ${nl(a)}$, $b = ${nl(b)}$, $c = ${nl(c)}$ e il punto $${pointLatex([x0, y0])}$:`,
      `d = \\frac{\\left|${top}\\right|}{\\sqrt{${pl(a)}^2 + ${pl(b)}^2}} = \\frac{\\left|${nl(N)}\\right|}{\\sqrt{${sq}}}`,
    ),
  );
  const root = Surd.sqrt(sq);
  steps.push(
    step(
      root.isRational() ? "**Il risultato.** Il valore assoluto toglie il segno, e la radice è esatta:" : "**Il risultato.** Il valore assoluto toglie il segno; poi si razionalizza:",
      root.isRational() ? `d = ${sl(d)}` : `d = \\frac{${Math.abs(N)}}{${sl(root)}} = ${sl(d)}`,
    ),
  );
  return steps;
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.form === "parallel")
    return ["Le due rette sono parallele: ogni punto della prima ha la stessa distanza dalla seconda. Quale punto è comodo?", "Prendi il punto della prima con $x = 0$, scrivi la seconda in forma implicita e usa $d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$."];
  return [
    model.explicit ? "La formula della distanza vuole la retta in una forma precisa: quale?" : "Quale formula dà la distanza di un punto da una retta $ax + by + c = 0$?",
    model.explicit
      ? "Scrivi la retta come $mx - y + q = 0$, poi $d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$, con il valore assoluto al numeratore."
      : "$d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$: sostituisci le coordinate di $P$ al numeratore, con il valore assoluto.",
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  // Il punto e la retta presi dal modello: per le parallele, il punto (0; q1) della prima e la seconda.
  const [px, py] = model.form === "point" ? [R(model.x0), R(model.y0)] : [R(0), R(model.q1)];
  const [a, b, c] = model.form === "point" ? model.line : ([model.m, -1, model.q2] as const);
  // La perpendicolare per P: b·x − a·y = b·px − a·py. Con la retta a·x + b·y = −c, per riduzione:
  // (a² + b²)·x = a·e1 + b·e2 e (a² + b²)·y = b·e1 − a·e2.
  const det = R(a * a + b * b);
  const e1 = R(-c);
  const e2 = px.mul(b).sub(py.mul(a));
  const hx = e1.mul(a).add(e2.mul(b)).div(det);
  const hy = e1.mul(b).sub(e2.mul(a)).div(det);
  // Controllo che H stia davvero sulla retta, poi la distanza PH.
  const onLine = hx.mul(a).add(hy.mul(b)).add(c).isZero();
  const dist = Math.hypot(px.toNumber() - hx.toNumber(), py.toNumber() - hy.toNumber());
  return onLine && Math.abs(evaluate(exercise.answer.correct) - dist) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A04",
  lesson: "V1.M12.L03",
  title: "Distanza punto-retta",
  levels: [1, 2, 3],
  errors: ["ALG.RADICE_SOMMA", "GEO.DISTANZA_PUNTO_RETTA", "CALC.SEGNO_TRASPORTO"],
  limits: { maxInteger: 300, maxDenominator: 300 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
