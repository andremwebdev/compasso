// V1.M12.A03.g1 — Rette parallele e perpendicolari, fasci di rette (risposta: il secondo membro
// dell'equazione esplicita y = mx + q, oppure il valore del parametro k di un fascio).
//
// Costruzione all'indietro: si sceglie prima la retta data (m intero, oppure a, b, c interi) e il punto P
// con coordinate intere, poi la retta cercata. Per il fascio si sceglie prima il centro C, poi le due
// generatrici che passano per C e il punto P: il k cercato è −G₁(P)/G₂(P). Formule della lezione V1.M12.L03.
//
// Livello 1: la perpendicolare per P a y = mx + q, con m intero (|m| ≥ 2).
// Livello 2: la parallela o la perpendicolare per P a una retta data in forma implicita ax + by + c = 0.
// Livello 3: nel fascio (a₁x + b₁y + c₁) + k(a₂x + b₂y + c₂) = 0, il k della retta che passa per P.
//
// Errori tipici, rifatti sui numeri:
//   GEO.PERPENDICOLARE_RECIPROCO  la perpendicolare con −m (solo l'opposto) o con 1/m (solo il reciproco);
//   CALC.SEGNO_TRASPORTO          q = y₀ + m·x₀ invece di y₀ − m·x₀; dall'implicita m = a/b senza il meno;
//                                 nel fascio, k = G₁(P)/G₂(P) (il termine passa a destra senza cambiare segno);
//   ALG.COEFFICIENTE_INVERTITO    dall'implicita m = −b/a; nel fascio k = −G₂(P)/G₁(P);
//   LOG.COPPIA_ORDINATA           nel fascio, P sostituito con le coordinate scambiate.
//
// Verifica: per le rette, P si sostituisce nella risposta e il prodotto dei coefficienti angolari (−1) o
// la loro uguaglianza si controllano con due punti della risposta; per il fascio, la retta con il k della
// risposta passa per P (sostituzione esatta) e per il centro.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { explicitLatex, gcdAll, implicitLatex, lineExpr, nl, pl, pointLatex, R } from "../../comuni/analytic";
import { isClean, step } from "../../comuni/equations";
import { rationalAt } from "../../comuni/exact";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M12.A03.g1";
type Rng_ = GeneratorContext["rng"];
type Pt = readonly [Rational, Rational];
type Line = readonly [number, number, number];

type Model =
  /** La perpendicolare per P a y = mx + q. */
  | { readonly form: "perpExplicit"; readonly m: number; readonly q: number; readonly P: Pt }
  /** La parallela (o la perpendicolare) per P a ax + by + c = 0. */
  | { readonly form: "implicit"; readonly perpendicular: boolean; readonly line: Line; readonly P: Pt }
  /** Nel fascio G₁ + k·G₂ = 0, il k della retta per P (C è il centro). */
  | { readonly form: "pencil"; readonly g1: Line; readonly g2: Line; readonly C: Pt; readonly P: Pt };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const pt = (x: number, y: number): Pt => [R(x), R(y)];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) return { form: "perpExplicit", m: rng.sign() * rng.int(2, 5), q: rng.int(-6, 6), P: pt(rng.int(-6, 6), rng.int(-6, 6)) };
  if (level === 2) {
    const a = rng.intExcept(-6, 6);
    const b = rng.intExcept(-6, 6);
    const c = rng.int(-9, 9);
    // Il primo coefficiente positivo, come sul quaderno.
    const line: Line = a > 0 ? [a, b, c] : [-a, -b, -c];
    return { form: "implicit", perpendicular: rng.bool(), line, P: pt(rng.int(-5, 5), rng.int(-5, 5)) };
  }
  const C = pt(rng.int(-4, 4), rng.int(-4, 4));
  const through = (a: number, b: number): Line => [a, b, -(a * Number(C[0].n) + b * Number(C[1].n))];
  const g1 = through(rng.int(1, 4), rng.intExcept(-3, 3, []));
  const g2 = through(rng.int(-3, 3), rng.intExcept(-3, 3));
  return { form: "pencil", g1, g2, C, P: pt(rng.int(-5, 5), rng.int(-5, 5)) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.form === "implicit") {
      const [a, b, c] = model.line;
      if (Math.abs(a) === Math.abs(b) || gcdAll(a, b, c) !== 1) continue;
    }
    if (model.form === "pencil") {
      const [a1, b1] = model.g1;
      const [a2, b2] = model.g2;
      if (a1 * b2 - a2 * b1 === 0 || gcdAll(...model.g1) !== 1 || gcdAll(...model.g2) !== 1) continue;
      const v1 = valueOf(model.g1, model.P);
      const v2 = valueOf(model.g2, model.P);
      // P fuori dalle generatrici (k esiste e non è 0) e con |G₁(P)| ≠ |G₂(P)| (k ≠ ±1, l'inverso si vede).
      if (v1.isZero() || v2.isZero() || v1.abs().eq(v2.abs()) || !isClean(v1.div(v2), 80, 12)) continue;
    }
    const { wrong } = answers(model);
    if (wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

/** Il valore di ax + by + c in P. */
const valueOf = ([a, b, c]: Line, P: Pt): Rational => P[0].mul(a).add(P[1].mul(b)).add(c);

/** Il coefficiente angolare cercato e quello della retta data. */
function slopes(model: Model & { form: "perpExplicit" | "implicit" }): { given: Rational; wanted: Rational } {
  const given = model.form === "perpExplicit" ? R(model.m) : Rational.of(-model.line[0], model.line[1]);
  const perpendicular = model.form === "perpExplicit" || model.perpendicular;
  return { given, wanted: perpendicular ? given.inv().neg() : given };
}

const through = (P: Pt, m: Rational): Expr => lineExpr(m, P[1].sub(m.mul(P[0])));
const wrongThrough = (error: ErrorCode, P: Pt, m: Rational): { error: ErrorCode; value: Expr } | null =>
  isClean(m, 80, 12) && isClean(P[1].sub(m.mul(P[0])), 80, 12) ? { error, value: through(P, m) } : null;

type Answers = { kind: "number" | "expression"; right: Expr; wrong: ExpectedWrong<Expr>[] };

/** Il k della retta del fascio per il punto Q (null se Q sta sulla seconda generatrice). */
const kFor = (model: Model & { form: "pencil" }, Q: Pt): Rational | null => {
  const v2 = valueOf(model.g2, Q);
  return v2.isZero() ? null : valueOf(model.g1, Q).neg().div(v2);
};

function answers(model: Model): Answers {
  const candidates: ({ error: ErrorCode; value: Expr } | null)[] = [];
  if (model.form === "pencil") {
    const v1 = valueOf(model.g1, model.P);
    const v2 = valueOf(model.g2, model.P);
    const right = num(v1.neg().div(v2));
    candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: num(v1.div(v2)) });
    candidates.push(isClean(v2.div(v1), 80, 12) ? { error: "ALG.COEFFICIENTE_INVERTITO", value: num(v2.neg().div(v1)) } : null);
    const swapped = kFor(model, [model.P[1], model.P[0]]);
    candidates.push(swapped === null || !isClean(swapped, 80, 12) ? null : { error: "LOG.COPPIA_ORDINATA", value: num(swapped) });
    return { kind: "number", right, wrong: distinctWrongExpressions(right, candidates) };
  }
  const { given, wanted } = slopes(model);
  const { P } = model;
  const right = through(P, wanted);
  const perpendicular = model.form === "perpExplicit" || model.perpendicular;
  if (perpendicular) {
    candidates.push(wrongThrough("GEO.PERPENDICOLARE_RECIPROCO", P, given.neg()));
    candidates.push(wrongThrough("GEO.PERPENDICOLARE_RECIPROCO", P, given.inv()));
  } else {
    candidates.push(wrongThrough("CALC.SEGNO_TRASPORTO", P, given.neg()));
    candidates.push(wrongThrough("ALG.COEFFICIENTE_INVERTITO", P, given.inv()));
  }
  const sloppyQ = P[1].add(wanted.mul(P[0]));
  candidates.push(isClean(sloppyQ, 80, 12) ? { error: "CALC.SEGNO_TRASPORTO", value: lineExpr(wanted, sloppyQ) } : null);
  return { kind: "expression", right, wrong: distinctWrongExpressions(right, candidates).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const ASK = "Scrivi la sua equazione esplicita $y = mx + q$: nella casella va solo il secondo membro.";

/** La retta di coefficienti interi in LaTeX, tra parentesi per il fascio. */
const lineLatex = (l: Line): string => implicitLatex(...l).replace(" = 0", "");

function promptOf(model: Model): string {
  switch (model.form) {
    case "perpExplicit":
      return `La retta $s$ passa per $P${pointLatex(model.P)}$ ed è perpendicolare alla retta $${explicitLatex(model.m, model.q)}$. ${ASK}`;
    case "implicit":
      return `La retta $s$ passa per $P${pointLatex(model.P)}$ ed è ${model.perpendicular ? "perpendicolare" : "parallela"} alla retta $${implicitLatex(...model.line)}$. ${ASK}`;
    case "pencil":
      return `Nel fascio di rette $\\left(${lineLatex(model.g1)}\\right) + k\\left(${lineLatex(model.g2)}\\right) = 0$ trova il valore di $k$ per cui la retta passa per $P${pointLatex(model.P)}$. Scrivi il valore esatto.`;
  }
}

function lineSteps(model: Model & { form: "perpExplicit" | "implicit" }): SolutionStep[] {
  const { given, wanted } = slopes(model);
  const { P } = model;
  const perpendicular = model.form === "perpExplicit" || model.perpendicular;
  const q = P[1].sub(wanted.mul(P[0]));
  const first =
    model.form === "perpExplicit"
      ? step(`**La retta data.** $${explicitLatex(model.m, model.q)}$ ha coefficiente angolare $m = ${nl(given)}$.`)
      : step(`**La retta data.** Dall'implicita $m = -\\dfrac{a}{b} = -\\dfrac{${nl(model.line[0])}}{${pl(model.line[1])}} = ${nl(given)}$: $a$ e $c$ passano a destra cambiando segno.`);
  const second = perpendicular
    ? step(`**Perpendicolare.** Il coefficiente si rovescia **e** cambia segno ([[V1.M12.T03]]):`, `m' = -\\frac{1}{m} = ${nl(wanted)} \\qquad ${pl(given)} \\cdot ${pl(wanted)} = -1`)
    : step(`**Parallela.** Le rette parallele hanno lo stesso coefficiente angolare: $m' = ${nl(wanted)}$.`);
  return [
    first,
    second,
    step(`**La retta per $P$.** $y - y_0 = m'(x - x_0)$, e $q = y_0 - m' x_0 = ${nl(P[1])} - ${pl(wanted)} \\cdot ${pl(P[0])} = ${nl(q)}$:`, explicitLatex(wanted, q)),
  ];
}

function pencilSteps(model: Model & { form: "pencil" }): SolutionStep[] {
  const v1 = valueOf(model.g1, model.P);
  const v2 = valueOf(model.g2, model.P);
  const k = v1.neg().div(v2);
  // a·x₀ + b·y₀ + c scritto per esteso, senza i termini con il coefficiente nullo.
  const sub = (l: Line): string => {
    const parts: string[] = [];
    const push = (k: number, body: string): void => {
      if (k === 0) return;
      const text = body === "" ? nl(Math.abs(k)) : `${nl(Math.abs(k))} \\cdot ${body}`;
      parts.push(parts.length === 0 ? (k < 0 ? `-${text}` : text) : `${k < 0 ? "-" : "+"} ${text}`);
    };
    push(l[0], pl(model.P[0]));
    push(l[1], pl(model.P[1]));
    push(l[2], "");
    return parts.join(" ");
  };
  // La retta trovata, con coefficienti interi: (G₁ + k·G₂)·denominatore di k.
  const d = Number(k.d);
  const n = Number(k.n);
  const raw: Line = [model.g1[0] * d + n * model.g2[0], model.g1[1] * d + n * model.g2[1], model.g1[2] * d + n * model.g2[2]];
  const g = gcdAll(...raw) * (raw[0] < 0 || (raw[0] === 0 && raw[1] < 0) ? -1 : 1);
  const line = raw.map((v) => v / g) as unknown as Line;
  return [
    step("**Sostituisci $P$.** La retta del fascio passa per $P$ se le sue coordinate risolvono l'equazione. Le due parentesi valgono:", `${sub(model.g1)} = ${nl(v1)} \\qquad ${sub(model.g2)} = ${nl(v2)}`),
    step(`**Ricava $k$.** $${nl(v1)} ${v2.sign() < 0 ? "-" : "+"} ${v2.abs().eq(1) ? "" : nl(v2.abs())}k = 0$: il termine noto passa a destra cambiando segno, poi si divide per $${nl(v2)}$:`, `k = \\frac{${nl(v1.neg())}}{${nl(v2)}} = ${nl(k)}`),
    step(`**La retta.** Con $k = ${nl(k)}$, sviluppando${d === 1 ? "" : ` (e moltiplicando per $${d}$)`} e semplificando, è $${implicitLatex(...line)}$. Controllo: passa per $P$ e per il centro del fascio $C${pointLatex(model.C)}$, dove si annullano tutte e due le generatrici.`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.form === "pencil")
    return ["La retta del fascio che passa per $P$ è quella le cui coordinate di $P$ rendono vera l'equazione.", "Sostituisci le coordinate di $P$ nelle due parentesi: resta un'equazione di primo grado in $k$."];
  const perpendicular = model.form === "perpExplicit" || model.perpendicular;
  return [
    perpendicular ? "Che relazione c'è tra i coefficienti angolari di due rette perpendicolari?" : "Che relazione c'è tra i coefficienti angolari di due rette parallele?",
    model.form === "implicit"
      ? `Prima $m = -\\dfrac{a}{b}$ della retta data; ${perpendicular ? "poi l'antireciproco, $-\\dfrac{1}{m}$" : "la parallela ha lo stesso $m$"}; poi $y - y_0 = m'(x - x_0)$.`
      : "Il coefficiente della perpendicolare è $-\\dfrac{1}{m}$; poi $y - y_0 = m'(x - x_0)$ con il punto $P$.",
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const { kind, right, wrong } = answers(model);
  const answer = kind === "number" ? { kind, correct: right, wrong, mode: exact } : { kind, correct: right, wrong };
  const steps = model.form === "pencil" ? pencilSteps(model) : lineSteps(model);
  return { prompt: promptOf(model), answer, steps, hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  if (answer.kind !== "number" && answer.kind !== "expression") return false;
  if (model.form === "pencil") {
    const k = rationalAt(answer.correct, "x", R(0));
    if (k === null) return false;
    const on = (Q: Pt): boolean => valueOf(model.g1, Q).add(k.mul(valueOf(model.g2, Q))).isZero();
    return on(model.P) && on(model.C);
  }
  const at = (x: Rational): Rational | null => rationalAt(answer.correct, "x", x);
  const y0 = at(model.P[0]);
  const y1 = at(model.P[0].add(1));
  if (y0 === null || y1 === null || !y0.eq(model.P[1])) return false;
  const slope = y1.sub(y0);
  // Due punti della retta data: per la forma implicita (0; −c/b) e (b; (−c − ab)/b).
  const given =
    model.form === "perpExplicit"
      ? R(model.m)
      : Rational.of(-model.line[2] - model.line[0] * model.line[1], model.line[1]).sub(Rational.of(-model.line[2], model.line[1])).div(model.line[1]);
  const perpendicular = model.form === "perpExplicit" || model.perpendicular;
  return perpendicular ? slope.mul(given).eq(-1) : slope.eq(given);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M12.A03",
  lesson: "V1.M12.L03",
  title: "Parallele, perpendicolari e fasci",
  levels: [1, 2, 3],
  errors: ["GEO.PERPENDICOLARE_RECIPROCO", "CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "LOG.COPPIA_ORDINATA"],
  limits: { maxInteger: 80, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
