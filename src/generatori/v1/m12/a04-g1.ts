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
// Livello 4 «TOL», la distanza è data oppure va preparata:
//   - i k per cui la retta ax + by + k = 0 ha una distanza data da P, e i punti di un asse a distanza data da
//     una retta: il valore assoluto dà sempre due casi (risposta `set`);
//   - la distanza tra due parallele scritte con coefficienti proporzionali ma diversi, o l'area del quadrato
//     con due lati su di loro.
//
// Errori tipici, rifatti sui numeri:
//   ALG.RADICE_SOMMA          al denominatore |a| + |b| invece di √(a² + b²);
//   GEO.DISTANZA_PUNTO_RETTA  al denominatore a² + b² senza la radice; il numeratore senza valore assoluto
//                             (una distanza negativa);
//   CALC.SEGNO_TRASPORTO      y = mx + q riscritta mx − y − q = 0: q cambia segno nel passaggio.
// Solo al livello 4:
//   GEO.DISTANZA_PUNTO_RETTA  anche: il denominatore dimenticato, i termini noti sottratti senza rendere uguali i coefficienti;
//   ALG.VALORE_ASSOLUTO_CASO  un caso solo del valore assoluto;
//   LOG.COPPIA_ORDINATA       i punti dell'altro asse;
//   LOG.ALTRA_DOMANDA         il lato del quadrato invece dell'area.
//
// Verifica: si trova il piede H della perpendicolare per P intersecando le due rette con i razionali, e si
// misura PH in virgola mobile (Math.hypot); per le parallele, il punto della prima con ascissa 0.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setsEqual, type SolutionSet } from "../../../motore/sets";
import { chain, explicitLatex, gcdAll, implicitLatex, nl, pl, pointLatex, R, sl } from "../../comuni/analytic";
import { pointSet, step } from "../../comuni/equations";
import { smallNumbers, surdExpr } from "../../comuni/trig";
import { distinctWrongExpressions, distinctWrongSets } from "../../comuni/wrong";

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
    steps.push(step(`**Forma implicita.** $${explicitLatex(m, q)}$: la $y$ passa a destra e cambia segno, gli altri termini restano dove sono, con il loro segno. Poi si scambiano i due membri:`, implicitLatex(a, b, c)));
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Le rette ax + by + k = 0 a distanza d da P: i due valori di k. */
  | { readonly kind: "offset"; readonly a: number; readonly b: number; readonly x0: number; readonly y0: number; readonly d: number }
  /** I punti di un asse a distanza d dalla retta. `skip` cambia una sbagliata. */
  | { readonly kind: "axis"; readonly line: Line; readonly d: number; readonly axis: "x" | "y"; readonly skip: boolean }
  /** Le parallele ax + by + c1 = 0 e t(ax + by + c2) = 0: la distanza, o l'area del quadrato con due lati su di loro. */
  | { readonly kind: "aligned"; readonly a: number; readonly b: number; readonly c1: number; readonly c2: number; readonly t: number; readonly ask: "distance" | "square" };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

/** Normali con a² + b² = 25 o 169: la distanza è razionale. */
const TOL_NORMALS: readonly (readonly [number, number])[] = [[3, 4], [4, 3], [3, 4], [4, 3], [5, 12], [12, 5]];
/** Normali con a² + b² = 2, 5, 10, 13: per l'area del quadrato, che toglie la radice. */
const PLAIN_NORMALS: readonly (readonly [number, number])[] = [[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [3, 4], [4, 3]];

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "offset": {
      const [a, q] = rng.pick(TOL_NORMALS);
      return { kind, a, b: q * rng.sign(), x0: rng.int(-5, 5), y0: rng.int(-5, 5), d: rng.int(1, 4) };
    }
    case "axis": {
      const [a, q] = rng.pick(TOL_NORMALS);
      return { kind, line: [a, q * rng.sign(), rng.intExcept(-20, 20)], d: rng.int(1, 4), axis: rng.pick(["x", "y"] as const), skip: rng.bool() };
    }
    case "aligned": {
      const ask = rng.pick(["distance", "square"] as const);
      const [a, q] = rng.pick(ask === "distance" ? TOL_NORMALS : PLAIN_NORMALS);
      return { kind, a, b: q * rng.sign(), c1: rng.intExcept(-12, 12), c2: rng.intExcept(-12, 12), t: rng.pick([2, 3, 2, -1, -2]), ask };
    }
  }
}

function tolIsClean(model: TolModel): boolean {
  switch (model.kind) {
    case "offset":
      return model.a * model.x0 + model.b * model.y0 !== 0;
    case "axis": {
      if (gcdAll(...model.line) !== 1) return false;
      return axisValues(model, axisReach(model)).every((v) => v.d <= 2n);
    }
    case "aligned": {
      const { a, b, c1, c2, ask } = model;
      if (c1 === c2 || gcdAll(a, b, c1) !== 1 || !smallNumbers(surdExpr(alignedAnswer(model).right), 100)) return false;
      const N = a * a + b * b;
      return ask === "distance" ? (c1 - c2) % Math.sqrt(N) === 0 || Math.abs(c1 - c2) < Math.sqrt(N) : (c1 - c2) ** 2 % N === 0 || ((c1 - c2) ** 2 * 2) % N === 0;
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["offset", "offset", "axis", "aligned", "aligned"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    if (tolIsClean(model) && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

const norm2 = (a: number, b: number): number => a * a + b * b;
const root = (a: number, b: number): number => Math.sqrt(norm2(a, b));

const rationals = (...values: Rational[]): SolutionSet => pointSet(values.map((v) => Surd.from(v)));

// — Le rette a distanza data —

const atPoint = ({ a, b, x0, y0 }: Of<"offset">): number => a * x0 + b * y0;

/** k = −(ax₀ + by₀) ± reach. */
const offsetValues = (sum: number, reach: number): Rational[] => [R(-sum - reach), R(-sum + reach)];

function offsetWrongs(model: Of<"offset">, correct: SolutionSet): ExpectedWrong<SolutionSet>[] {
  const { a, b, d } = model;
  const s = atPoint(model);
  const reach = d * root(a, b);
  return distinctWrongSets(correct, [
    // Tolto il valore assoluto con un caso solo.
    { error: "ALG.VALORE_ASSOLUTO_CASO", value: rationals(R(-s + reach)) },
    { error: "ALG.RADICE_SOMMA", value: rationals(...offsetValues(s, d * (Math.abs(a) + Math.abs(b)))) },
    { error: "CALC.SEGNO_TRASPORTO", value: rationals(...offsetValues(-s, reach)) },
    // Il denominatore dimenticato: |s + k| = d.
    { error: "GEO.DISTANZA_PUNTO_RETTA", value: rationals(...offsetValues(s, d)) },
  ]);
}

// — I punti di un asse —

const axisReach = ({ line, d }: Of<"axis">): number => d * root(line[0], line[1]);
/** Le coordinate t con |p·t + c| = reach, dove p è il coefficiente della lettera dell'asse. */
function axisValues({ line, axis }: Of<"axis">, reach: number, c = line[2]): Rational[] {
  const p = axis === "x" ? line[0] : line[1];
  return [Rational.of(-c - reach, p), Rational.of(-c + reach, p)];
}

function axisWrongs(model: Of<"axis">, correct: SolutionSet): ExpectedWrong<SolutionSet>[] {
  const { line, d } = model;
  const [a, b, c] = line;
  const reach = axisReach(model);
  const other: Of<"axis"> = { ...model, axis: model.axis === "x" ? "y" : "x" };
  return distinctWrongSets(correct, [
    { error: "ALG.VALORE_ASSOLUTO_CASO", value: rationals(axisValues(model, reach)[1] as Rational) },
    { error: "CALC.SEGNO_TRASPORTO", value: rationals(...axisValues(model, reach, -c)) },
    // I punti dell'altro asse.
    model.skip ? { error: "LOG.COPPIA_ORDINATA", value: rationals(...axisValues(other, reach)) } : null,
    { error: "GEO.DISTANZA_PUNTO_RETTA", value: rationals(...axisValues(model, d)) },
    { error: "ALG.RADICE_SOMMA", value: rationals(...axisValues(model, d * (Math.abs(a) + Math.abs(b)))) },
  ]);
}

// — Le parallele con i coefficienti da allineare —

/** Il valore cercato con numeratore `top` e a² + b² = `sq`: la distanza top/√sq o l'area top²/sq. */
const alignedValue = (ask: "distance" | "square", top: Rational, sq: number): Surd => (ask === "distance" ? Surd.from(top.abs()).div(Surd.sqrt(sq)) : Surd.from(top.mul(top).div(sq)));

function alignedAnswer({ a, b, c1, c2, t, ask }: Of<"aligned">): { right: Surd; wrong: ExpectedWrong<Expr>[] } {
  const sq = norm2(a, b);
  const right = alignedValue(ask, R(c1 - c2), sq);
  const slip = (error: ErrorCode, value: Surd): { error: ErrorCode; value: Expr } | null => (value.isZero() || !smallNumbers(surdExpr(value), 300) ? null : { error, value: surdExpr(value) });
  const sum = Math.abs(a) + Math.abs(b);
  const wrong = distinctWrongExpressions(surdExpr(right), [
    // I termini noti sottratti senza dividere la seconda equazione per t.
    slip("GEO.DISTANZA_PUNTO_RETTA", alignedValue(ask, R(c1 - t * c2), sq)),
    ask === "square" ? slip("LOG.ALTRA_DOMANDA", alignedValue("distance", R(c1 - c2), sq)) : null,
    slip("GEO.DISTANZA_PUNTO_RETTA", alignedValue(ask, Rational.of(c1 - t * c2, t), sq)),
    slip("ALG.RADICE_SOMMA", alignedValue(ask, R(c1 - c2), sum * sum)),
    slip("CALC.SEGNO_TRASPORTO", alignedValue(ask, R(c1 + c2), sq)),
    slip("GEO.DISTANZA_PUNTO_RETTA", alignedValue(ask, R(c1 - c2), sq * sq)),
  ]);
  return { right, wrong };
}

function tolAnswer(model: TolModel): Extract<AnswerSpec, { kind: "number" | "set" }> {
  if (model.kind === "aligned") {
    const { right, wrong } = alignedAnswer(model);
    return { kind: "number", correct: surdExpr(right), wrong: wrong.slice(0, TOL_WRONG), mode: exact };
  }
  const correct = model.kind === "offset" ? rationals(...offsetValues(atPoint(model), model.d * root(model.a, model.b))) : rationals(...axisValues(model, axisReach(model)));
  const wrong = model.kind === "offset" ? offsetWrongs(model, correct) : axisWrongs(model, correct);
  return { kind: "set", variable: model.kind === "offset" ? "k" : model.axis, correct, wrong: wrong.slice(0, TOL_WRONG) };
}

/** ax + by, senza termine noto. */
const headLatex = (a: number, b: number): string => implicitLatex(a, b, 0).replace(" = 0", "");
const signedTail = (n: number): string => `${n < 0 ? "-" : "+"} ${Math.abs(n)}`;

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "offset":
      return `La retta $${headLatex(model.a, model.b)} + k = 0$ ha distanza $${model.d}$ dal punto $P${pointLatex([model.x0, model.y0])}$. L'insieme dei valori possibili di $k$ è:`;
    case "axis":
      return `L'insieme delle ${model.axis === "x" ? "ascisse" : "ordinate"} dei punti dell'asse $${model.axis}$ che hanno distanza $${model.d}$ dalla retta $${implicitLatex(...model.line)}$ è:`;
    case "aligned": {
      const { a, b, c1, c2, t, ask } = model;
      const [r, s] = [implicitLatex(a, b, c1), implicitLatex(t * a, t * b, t * c2)];
      return ask === "distance" ? `La distanza tra le rette parallele $${r}$ e $${s}$ è:` : `Due lati opposti di un quadrato stanno sulle rette $${r}$ e $${s}$. L'area del quadrato è:`;
    }
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  switch (model.kind) {
    case "offset": {
      const { a, b, x0, y0, d } = model;
      const s = atPoint(model);
      const n = root(a, b);
      const [low, high] = offsetValues(s, d * n) as [Rational, Rational];
      return [
        step(`**La formula.** $d = \\dfrac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$ ([[V1.M12.T04]]), con $c = k$ e $P${pointLatex([x0, y0])}$: $${nl(a)} \\cdot ${pl(x0)} ${b < 0 ? "-" : "+"} ${Math.abs(b)} \\cdot ${pl(y0)} = ${s}$, e la radice è $\\sqrt{${norm2(a, b)}} = ${n}$.`, `\\frac{|k ${signedTail(s)}|}{${n}} = ${d} \\quad\\Longrightarrow\\quad |k ${signedTail(s)}| = ${d * n}`),
        step("**Due casi.** Quello che sta nel valore assoluto può essere positivo **o** negativo:", `k ${signedTail(s)} = ${d * n} \\qquad k ${signedTail(s)} = -${d * n}`),
        step("**I valori.**", `k = ${nl(high)} \\qquad k = ${nl(low)}`),
        step("**Sul piano.** Sono due rette parallele, una da una parte e una dall'altra di $P$: per questo i valori sono due."),
      ];
    }
    case "axis": {
      const { line, d, axis } = model;
      const [a, b, c] = line;
      const p = axis === "x" ? a : b;
      const n = root(a, b);
      const inside = `${p === 1 ? "" : p === -1 ? "-" : p}t ${signedTail(c)}`;
      const [minus, plus] = axisValues(model, axisReach(model)) as [Rational, Rational];
      return [
        step(`**Il punto.** Un punto dell'asse $${axis}$ ha l'altra coordinata uguale a $0$: è $${axis === "x" ? "(t;\\ 0)" : "(0;\\ t)"}$.`),
        step(`**La distanza.** Con $\\sqrt{a^2 + b^2} = \\sqrt{${norm2(a, b)}} = ${n}$ ([[V1.M12.T04]]):`, `\\frac{|${inside}|}{${n}} = ${d}`),
        step(`**Due casi.** $|${inside}| = ${d * n}$: il valore assoluto ne dà due, uno per ogni parte della retta.`, `${inside} = ${d * n} \\qquad ${inside} = -${d * n}`),
        step("**I valori.**", `${axis} = ${nl(plus)} \\qquad ${axis} = ${nl(minus)}`),
      ];
    }
    case "aligned": {
      const { a, b, c1, c2, t, ask } = model;
      const sq = norm2(a, b);
      const { right } = alignedAnswer(model);
      const D = Math.abs(c1 - c2);
      const distance = alignedValue("distance", R(D), sq);
      const n = sl(Surd.sqrt(sq));
      return [
        step(`**Stessi coefficienti.** Le due equazioni si confrontano solo se $x$ e $y$ hanno gli stessi coefficienti: la seconda si divide per $${t}$ (tutta, anche il termine noto).`, implicitLatex(a, b, c2)),
        step(`**Un punto della prima.** Se $P(x_0;\\ y_0)$ sta sulla prima retta, $${headLatex(a, b).replace("x", "x_0").replace("y", "y_0")} = ${-c1}$. Nella formula della distanza dalla seconda ([[V1.M12.T04]]) restano i termini noti:`, chain(`d = \\frac{|${-c1} ${signedTail(c2)}|}{\\sqrt{${sq}}}`, `\\frac{${D}}{${n}}`, sl(distance))),
        ...(ask === "square" ? [step("**Il quadrato.** I due lati opposti sono paralleli, quindi la loro distanza è il lato: l'area è il suo quadrato, e la radice se ne va.", `d^2 = ${chain(`\\frac{${D * D}}{${sq}}`, sl(right))}`)] : []),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "offset":
      return ["Scrivi la distanza di $P$ dalla retta lasciando $k$ nella formula.", "Resta un'equazione con il valore assoluto: quanti casi ha?"];
    case "axis":
      return ["Un punto di un asse ha una coordinata nulla: chiama $t$ l'altra.", "Scrivi la distanza con $t$: resta un'equazione con il valore assoluto, che ha due casi."];
    case "aligned":
      return ["Le due equazioni hanno gli stessi coefficienti di $x$ e di $y$?", "Dividi la seconda equazione in modo che i coefficienti coincidano, poi calcola la distanza di un punto della prima dalla seconda."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/** Distanza di un punto da una retta senza la formula: si trova il piede H intersecando la perpendicolare, e si misura PH. */
function measuredDistance([px, py]: readonly [number, number], [a, b, c]: Line): number {
  const det = a * a + b * b;
  const e = b * px - a * py;
  const H = [(-c * a + e * b) / det, (-c * b - e * a) / det] as const;
  if (Math.abs(a * H[0] + b * H[1] + c) > 1e-9) throw new Error("A04: il piede non sta sulla retta");
  return Math.hypot(px - H[0], py - H[1]);
}

function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9 * Math.max(1, Math.abs(v));
  if (model.kind === "aligned") {
    const { a, b, c1, c2, t, ask } = model;
    // Due punti qualsiasi della prima retta: la stessa distanza dalla seconda, scritta com'è nel testo.
    const distances = [0, 7].map((s) => measuredDistance([(-c1 * a) / norm2(a, b) + s * b, (-c1 * b) / norm2(a, b) - s * a], [t * a, t * b, t * c2]));
    return answer.kind === "number" && distances.every((d) => close(evaluate(answer.correct), ask === "distance" ? d : d * d));
  }
  if (answer.kind !== "set") return false;
  const far = (v: number): boolean =>
    model.kind === "offset" ? close(measuredDistance([model.x0, model.y0], [model.a, model.b, v]), model.d) : close(measuredDistance(model.axis === "x" ? [v, 0] : [0, v], model.line), model.d);
  // Tutti i valori sulla griglia dei mezzi tra −150 e 150 che danno la distanza chiesta.
  const found = Array.from({ length: 601 }, (_, i) => R(i - 300).div(2)).filter((v) => far(v.toNumber()));
  return found.length === 2 && setsEqual(answer.correct, rationals(...found));
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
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
  levels: [1, 2, 3, 4],
  errors: ["ALG.RADICE_SOMMA", "GEO.DISTANZA_PUNTO_RETTA", "CALC.SEGNO_TRASPORTO", "ALG.VALORE_ASSOLUTO_CASO", "LOG.COPPIA_ORDINATA", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 300, maxDenominator: 300 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
