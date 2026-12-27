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
// Livello 4 «TOL», rette con il parametro:
//   - il k per cui due rette sono parallele o perpendicolari (un numero);
//   - i k per cui sono perpendicolari due rette che dipendono tutte e due da k: per k = 0 una è orizzontale e
//     l'altra verticale (va contato), oppure la prima equazione non è più una retta (va scartato);
//   - il punto comune a tutte le rette di un fascio con i termini raccolti (risposta `choice`).
//
// Errori tipici, rifatti sui numeri:
//   GEO.PERPENDICOLARE_RECIPROCO  la perpendicolare con −m (solo l'opposto) o con 1/m (solo il reciproco);
//   CALC.SEGNO_TRASPORTO          q = y₀ + m·x₀ invece di y₀ − m·x₀; dall'implicita m = a/b senza il meno;
//                                 nel fascio, k = G₁(P)/G₂(P) (il termine passa a destra senza cambiare segno);
//   ALG.COEFFICIENTE_INVERTITO    dall'implicita m = −b/a; nel fascio k = −G₂(P)/G₁(P);
//   LOG.COPPIA_ORDINATA           nel fascio, P sostituito con le coordinate scambiate.
// Solo al livello 4:
//   ALG.DIVISIONE_PER_INCOGNITA   k semplificato senza guardare k = 0;
//   ALG.PARAMETRO_COEFFICIENTE    contato il k per cui l'equazione non è più una retta;
//   CALC.MENO_PARENTESI           −(k + c) letto −k + c;
//   LOG.ALTRA_DOMANDA             parallele invece di perpendicolari, o il contrario;
//   LOG.DA_UN_ESEMPIO             un punto che va bene per un solo valore di k.
//
// Verifica: per le rette, P si sostituisce nella risposta e il prodotto dei coefficienti angolari (−1) o
// la loro uguaglianza si controllano con due punti della risposta; per il fascio, la retta con il k della
// risposta passa per P (sostituzione esatta) e per il centro.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, sym, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setsEqual, type SolutionSet } from "../../../motore/sets";
import { ex, explicitLatex, gcdAll, implicitLatex, linearCombination, lineExpr, nl, pl, pointLatex, R } from "../../comuni/analytic";
import { isClean, pointSet, step } from "../../comuni/equations";
import { rationalAt } from "../../comuni/exact";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongExpressions, distinctWrongSets, noted } from "../../comuni/wrong";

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

/** Le risposte da mostrare: quelle di answers, che decide quali numeri vanno bene, più le sviste aggiunte dopo (D04-04). */
function shownAnswers(model: Model): Answers {
  const a = answers(model);
  if (model.form === "pencil") return a;
  const { given } = slopes(model);
  const late = model.form === "perpExplicit" || model.perpendicular
    ? noted(wrongThrough("GEO.PERPENDICOLARE_RECIPROCO", model.P, given), "Questa retta è **parallela** a quella data: ha lo stesso coefficiente angolare. Per la perpendicolare il coefficiente si rovescia e cambia segno, $m' = -\\dfrac{1}{m}$.")
    : noted(wrongThrough("LOG.ALTRA_DOMANDA", model.P, given.inv().neg()), "Questa retta è **perpendicolare** a quella data. La domanda chiede la parallela, che ha lo stesso coefficiente angolare.");
  return { ...a, wrong: distinctWrongExpressions(a.right, [late, ...a.wrong]) };
}

function draftOf(model: Model): ExerciseDraft {
  const { kind, right, wrong } = shownAnswers(model);
  const answer = kind === "number" ? { kind, correct: right, wrong, mode: exact } : { kind, correct: right, wrong };
  const steps = model.form === "pencil" ? pencilSteps(model) : lineSteps(model);
  return { prompt: promptOf(model), answer, steps, hints: hintsOf(model) };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** u·k + v: un coefficiente (o il termine noto) di una retta con il parametro. */
type InK = readonly [u: number, v: number];
type LineK = readonly [x: InK, y: InK, c: InK];

type TolModel =
  /** r ha il parametro in un coefficiente solo, (k + a)x + b·y + c = 0 oppure b·x + (k + a)y + c = 0; s ha coefficiente angolare n. */
  | { readonly kind: "slope"; readonly at: "x" | "y"; readonly a: number; readonly b: number; readonly c: number; readonly s: Line; readonly explicit: boolean; readonly perpendicular: boolean }
  /** r: kx + (k + c)y + e = 0 e s: dx + ky + f = 0 (`zero`: k = 0 è una soluzione); oppure r: kx + (k² + ck)y + e = 0 e s: dx + y + f = 0 (k = 0 non dà una retta). */
  | { readonly kind: "both"; readonly zero: boolean; readonly c: number; readonly d: number; readonly e: number; readonly f: number }
  /** Le rette G₁ + k·G₂ = 0, con i termini raccolti: il punto comune C. */
  | { readonly kind: "center"; readonly g1: Line; readonly g2: Line; readonly C: readonly [number, number]; readonly skip: boolean };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "slope": {
      const s: Line = [rng.int(1, 4), rng.intExcept(-4, 4), rng.intExcept(-9, 9)];
      return { kind, at: rng.pick(["x", "x", "y"] as const), a: rng.intExcept(-6, 6), b: rng.intExcept(-6, 6), c: rng.intExcept(-9, 9), s, explicit: rng.bool(0.4), perpendicular: rng.bool(0.6) };
    }
    case "both":
      return { kind, zero: rng.bool(0.6), c: rng.intExcept(-6, 6), d: rng.intExcept(-6, 6), e: rng.intExcept(-9, 9), f: rng.intExcept(-9, 9) };
    case "center": {
      const C = [rng.int(-5, 5), rng.int(-5, 5)] as const;
      const through = (a: number, b: number): Line => [a, b, -(a * C[0] + b * C[1])];
      return { kind, g1: through(rng.int(-4, 4), rng.int(-4, 4)), g2: through(rng.int(1, 2), rng.pick([-2, -1, 0, 1, 2])), C, skip: rng.bool() };
    }
  }
}

function tolIsClean(model: TolModel): boolean {
  switch (model.kind) {
    case "slope": {
      const [p, q, t] = model.s;
      if (Math.abs(p) === Math.abs(q) || gcdAll(p, q, t) !== 1) return false;
      // La s esplicita ha m e q interi; il k giusto è un intero o un mezzo.
      if (model.explicit && (p % q !== 0 || t % q !== 0)) return false;
      const k = tolK(model, "right");
      return k.d <= 2n && k.abs().cmp(20) <= 0;
    }
    case "both":
      return Math.abs(model.c) !== Math.abs(model.d) && (model.zero || model.c !== 0);
    case "center": {
      const { g1, g2, C } = model;
      if (g1[0] * g2[1] - g1[1] * g2[0] === 0) return false;
      return C[0] !== C[1] && !(C[0] === 0 && C[1] === 0) && [0, 1, 2].every((i) => Math.abs(g1[i] as number) <= 12 && Math.abs(g2[i] as number) <= 12);
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["slope", "slope", "both", "both", "center"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    if (tolIsClean(model) && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

/** Il k per cui r ha coefficiente angolare `target`: −(k + a)/b = target oppure −b/(k + a) = target. */
const kForSlope = ({ at, a, b }: Of<"slope">, target: Rational): Rational => (at === "x" ? target.mul(-b) : R(-b).div(target)).sub(a);

/** Il valore di k giusto, o quello di un errore: il coefficiente angolare cercato cambia. */
function tolK(model: Of<"slope">, which: "right" | "same" | "opposite" | "inverse" | "antiInverse"): Rational {
  const n = Rational.of(-model.s[0], model.s[1]);
  const target = which === "right" ? (model.perpendicular ? "antiInverse" : "same") : which;
  return kForSlope(model, target === "same" ? n : target === "opposite" ? n.neg() : target === "inverse" ? n.inv() : n.inv().neg());
}

const numberSet = (...values: number[]): SolutionSet => pointSet([...new Set(values)].map((v) => Surd.from(R(v))));

type TolAnswer = Extract<AnswerSpec, { kind: "number" | "set" | "choice" }>;

function tolAnswer(model: TolModel): TolAnswer {
  switch (model.kind) {
    case "slope": {
      const { a, perpendicular } = model;
      const right = tolK(model, "right");
      const slip = (error: ErrorCode, k: Rational): ExpectedWrong<Expr> | null => (isClean(k, 80, 12) ? { error, value: num(k) } : null);
      // Il trasporto di a senza cambiare segno: k + a = t dà k = t + a.
      const moved = slip("CALC.SEGNO_TRASPORTO", right.add(2 * a));
      const wrong = perpendicular
        ? [
            slip("GEO.PERPENDICOLARE_RECIPROCO", tolK(model, "opposite")),
            slip("GEO.PERPENDICOLARE_RECIPROCO", tolK(model, "inverse")),
            slip("LOG.ALTRA_DOMANDA", tolK(model, "same")),
            moved,
          ]
        : [
            // m = a/b senza il meno, in una retta sola; m = −b/a; la perpendicolare.
            slip("CALC.SEGNO_TRASPORTO", tolK(model, "opposite")),
            slip("ALG.COEFFICIENTE_INVERTITO", tolK(model, "inverse")),
            slip("LOG.ALTRA_DOMANDA", tolK(model, "antiInverse")),
            moved,
          ];
      return { kind: "number", correct: num(right), wrong: distinctWrongExpressions(num(right), wrong), mode: exact };
    }
    case "both": {
      const { zero, c, d } = model;
      // d/(k + c) = −1 dà k = −c − d; lo zero comune ai due termini si guarda a parte.
      const withZero = (k: number): SolutionSet => (zero ? numberSet(0, k) : numberSet(k));
      const right = withZero(-c - d);
      const wrong = distinctWrongSets(right, [
        zero ? { error: "ALG.DIVISIONE_PER_INCOGNITA", value: numberSet(-c - d) } : { error: "ALG.PARAMETRO_COEFFICIENTE", value: numberSet(0, -c - d) },
        // Il prodotto dei coefficienti angolari uguale a 1; d = −(k + c) letto d = −k + c; il segno perso alla fine.
        { error: "GEO.PERPENDICOLARE_RECIPROCO", value: withZero(d - c) },
        { error: "CALC.MENO_PARENTESI", value: withZero(c - d) },
        { error: "CALC.SEGNO_TRASPORTO", value: withZero(c + d) },
      ]);
      return { kind: "set", variable: "k", correct: right, wrong };
    }
    case "center": {
      const { g1, g2, C, skip } = model;
      const slip = (error: ErrorCode, P: readonly [number, number] | null): TolSlip => P && { ...pointOption(P), error };
      const at1: Line = [g1[0] + g2[0], g1[1] + g2[1], g1[2] + g2[2]];
      const correct = pointOption(C);
      const slips = [
        slip("LOG.COPPIA_ORDINATA", [C[1], C[0]]),
        // Un punto della retta con k = 0 (o k = 1), che le altre non hanno.
        slip("LOG.DA_UN_ESEMPIO", otherPoint(g1, C)),
        slip("CALC.SEGNO_TRASPORTO", [-C[0], -C[1]]),
        skip ? slip("LOG.DA_UN_ESEMPIO", otherPoint(at1, C)) : slip("CALC.SEGNO_TRASPORTO", [C[0], -C[1]]),
        slip("CALC.SEGNO_TRASPORTO", [-C[0], C[1]]),
      ];
      return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, slips) };
    }
  }
}

const pointOption = (P: readonly [number, number]): TolOption => ({ text: `$${pointLatex(P)}$`, key: P.join("/") });

/** Un punto a coordinate intere piccole della retta, diverso da C: prima quelli sugli assi. Null se non ce ne sono. */
function otherPoint([a, b, c]: Line, C: readonly [number, number]): readonly [number, number] | null {
  let best: readonly [number, number] | null = null;
  const weight = ([x, y]: readonly [number, number]): number => Math.abs(x) + Math.abs(y) + (x === 0 || y === 0 ? 0 : 20);
  for (let x = -9; x <= 9; x++) {
    for (let y = -9; y <= 9; y++) {
      if (a * x + b * y + c !== 0 || (x === C[0] && y === C[1]) || (x === 0 && y === 0)) continue;
      if (best === null || weight([x, y]) < weight(best)) best = [x, y];
    }
  }
  return best;
}

// — Scrittura delle rette con il parametro —

/** u·k + v, senza parentesi: k, 2k − 1, −k + 3. */
const inK = ([u, v]: InK): string => ex(linearCombination([[u, sym("k")], [v, null]]));

/** Un termine con segno: il coefficiente (tra parentesi se ha due pezzi) per la lettera. */
function termK([u, v]: InK, letter: string, first: boolean): string {
  if (u === 0 && v === 0) return "";
  const signed = (value: number, body: string): string => {
    const size = Math.abs(value) === 1 && body !== "" ? "" : String(Math.abs(value));
    return `${value < 0 ? (first ? "-" : " - ") : first ? "" : " + "}${size}${body}`;
  };
  if (u === 0) return signed(v, letter);
  if (v === 0) return signed(u, `k${letter}`);
  return letter === "" ? `${signed(u, "k")} ${v < 0 ? "-" : "+"} ${Math.abs(v)}` : `${first ? "" : " + "}\\left(${inK([u, v])}\\right)${letter}`;
}

/** L'equazione della retta con il parametro: (k + 2)x + (k − 1)y − 3k = 0. */
function lineKLatex([x, y, c]: LineK): string {
  const head = termK(x, "x", true);
  const middle = termK(y, "y", head === "");
  return `${head}${middle}${termK(c, "", false)} = 0`;
}

function parametricLine(model: Of<"slope"> | Of<"center">): LineK {
  if (model.kind === "center") {
    const { g1, g2 } = model;
    return [[g2[0], g1[0]], [g2[1], g1[1]], [g2[2], g1[2]]];
  }
  const { at, a, b, c } = model;
  return at === "x" ? [[1, a], [0, b], [0, c]] : [[0, b], [1, a], [0, c]];
}

/** Le due rette della forma «both», in LaTeX. */
function bothLatex({ zero, c, d, e, f }: Of<"both">): readonly [string, string] {
  if (zero) return [lineKLatex([[1, 0], [1, c], [0, e]]), lineKLatex([[0, d], [1, 0], [0, f]])];
  const square = `\\left(k^2 ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 ? "" : Math.abs(c)}k\\right)y`;
  return [`kx + ${square} ${e < 0 ? "-" : "+"} ${Math.abs(e)} = 0`, lineKLatex([[0, d], [0, 1], [0, f]])];
}

const givenLine = ({ s, explicit }: Of<"slope">): string => (explicit ? explicitLatex(-s[0] / s[1], -s[2] / s[1]) : implicitLatex(...s));

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "slope":
      return `Le rette $${lineKLatex(parametricLine(model))}$ e $${givenLine(model)}$ sono ${model.perpendicular ? "perpendicolari" : "parallele"} per $k$ uguale a:`;
    case "both": {
      const [r, s] = bothLatex(model);
      return `Per quali valori di $k$ le equazioni $${r}$ e $${s}$ rappresentano due rette perpendicolari?`;
    }
    case "center":
      return `Al variare di $k$, le rette $${lineKLatex(parametricLine(model))}$ passano tutte per uno stesso punto. Quale?`;
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  switch (model.kind) {
    case "slope": {
      const { at, a, b, s, perpendicular } = model;
      const n = Rational.of(-s[0], s[1]);
      const target = perpendicular ? n.inv().neg() : n;
      const k = tolK(model, "right");
      const top = inK([1, a]);
      const slope = at === "x" ? `-\\frac{${top}}{${b}}` : `-\\frac{${b}}{${top}}`;
      const value = k.add(a);
      return [
        step(`**La retta senza parametro.** ${model.explicit ? `Il suo coefficiente angolare si legge subito: $${nl(n)}$.` : `Dall'implicita $m = -\\dfrac{a}{b} = ${nl(n)}$.`}`),
        perpendicular
          ? step(`**Perpendicolari.** L'altra deve avere l'antireciproco ([[V1.M12.T03]]), rovesciato **e** cambiato di segno: $${nl(target)}$.`)
          : step(`**Parallele.** L'altra deve avere lo stesso coefficiente angolare, $${nl(target)}$.`),
        step("**La retta con il parametro.** Anche qui $m = -\\dfrac{a}{b}$:", `${slope} = ${nl(target)} \\quad\\Longrightarrow\\quad ${top} = ${nl(value)}`),
        step("**Il valore di $k$.**", `k = ${nl(k)}`),
      ];
    }
    case "both": {
      const { zero, c, d, e, f } = model;
      const k = -c - d;
      const sum = inK([1, c]);
      if (zero) {
        const [r0, s0] = [implicitLatex(0, c, e), implicitLatex(d, 0, f)];
        return [
          step("**Il caso a parte.** La regola $m \\cdot m' = -1$ vale solo se nessuna delle due rette è verticale. Per $k = 0$ la seconda lo è:", `${r0} \\qquad ${s0}`),
          step("**Si guarda a occhio.** La prima è orizzontale e la seconda è verticale: sono perpendicolari, quindi $k = 0$ **va bene**."),
          step(`**Gli altri valori.** Per $k = ${-c}$ la prima è verticale, ma la seconda non è orizzontale: no. Per gli altri valori di $k$ si usano i coefficienti angolari ([[V1.M12.T03]]), e $k$ si semplifica perché non è $0$:`, `-\\frac{k}{${sum}} \\cdot \\left(-\\frac{${d}}{k}\\right) = \\frac{${d}}{${sum}} = -1`),
          step("**L'equazione.** Attento alle parentesi:", `${d} = -\\left(${sum}\\right) \\quad\\Longrightarrow\\quad k = ${k}`),
          step(`**La risposta.** I valori sono due: $k = 0$ e $k = ${k}$.`),
        ];
      }
      return [
        step("**Il caso a parte.** Per $k = 0$ i due coefficienti della prima equazione si annullano tutti e due, e resta un'uguaglianza falsa: **non è una retta**. Quindi $k = 0$ si scarta.", `${e} = 0`),
        step(`**La prima retta.** Con $k \\ne 0$ si raccoglie $k$ e si semplifica (per $k = ${-c}$ la retta è verticale, e la seconda non è orizzontale: no):`, `m = -\\frac{k}{k\\left(${sum}\\right)} = -\\frac{1}{${sum}}`),
        step(`**Perpendicolari.** La seconda ha $m' = ${nl(-d)}$, e il prodotto deve essere $-1$ ([[V1.M12.T03]]):`, `\\frac{${d}}{${sum}} = -1`),
        step("**L'equazione.** Attento alle parentesi:", `${d} = -\\left(${sum}\\right) \\quad\\Longrightarrow\\quad k = ${k}`),
      ];
    }
    case "center": {
      const { g1, g2, C } = model;
      return [
        step("**Raccogli $k$.** Da una parte i termini senza $k$, dall'altra quelli con $k$:", `\\left(${lineLatex(g1)}\\right) + k\\left(${lineLatex(g2)}\\right) = 0`),
        step("**Il punto comune.** L'uguaglianza vale per **ogni** $k$ solo dove si annullano tutte e due le parentesi: è il centro del fascio.", `\\begin{cases} ${implicitLatex(...g1)} \\\\ ${implicitLatex(...g2)} \\end{cases}`),
        step("**Il sistema.**", `x = ${C[0]} \\qquad y = ${C[1]}`),
        step(`**Controllo.** Un punto che sta sulla retta di un solo valore di $k$ non basta: in $${pointLatex(C)}$ le due parentesi valgono $0$, quindi l'equazione è vera qualunque sia $k$.`),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "slope":
      return [`Che relazione c'è tra i coefficienti angolari di due rette ${model.perpendicular ? "perpendicolari" : "parallele"}?`, "Trova il coefficiente angolare della retta senza parametro, poi quello che deve avere l'altra, poi l'equazione in $k$."];
    case "both":
      return [model.zero ? "Per qualche valore di $k$ una delle due rette è verticale: lì i coefficienti angolari non bastano." : "Per ogni valore di $k$ la prima equazione rappresenta davvero una retta?", "Guarda a parte $k = 0$. Per gli altri valori il prodotto dei coefficienti angolari deve essere $-1$."];
    case "center":
      return ["Il punto deve andare bene per ogni valore di $k$: basta che vada bene per due valori diversi.", "Raccogli $k$: l'equazione diventa una parte senza $k$ più $k$ per un'altra parte. Devono annullarsi tutte e due."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/** Le due rette (coefficienti di x, y e termine noto) per un valore di k. */
function linesAt(model: Of<"slope"> | Of<"both">, k: number): readonly [Line, Line] {
  if (model.kind === "both") {
    const { zero, c, d, e, f } = model;
    return zero ? [[k, k + c, e], [d, k, f]] : [[k, k * k + c * k, e], [d, 1, f]];
  }
  const at = ([u, v]: InK): number => u * k + v;
  const [x, y, c] = parametricLine(model);
  return [[at(x), at(y), at(c)], model.s];
}

/** Con due punti di ogni retta (non con i coefficienti angolari): le direzioni PQ si confrontano con il prodotto scalare o in croce. */
function directionOf([a, b, c]: Line): readonly [number, number] | null {
  if (a === 0 && b === 0) return null;
  // Un punto della retta e quello raggiunto spostandosi lungo di lei; controllo che stiano tutti e due sulla retta.
  const P = b !== 0 ? [0, -c / b] : [-c / a, 0];
  const Q = [(P[0] as number) + b, (P[1] as number) - a];
  const on = ([x, y]: number[]): boolean => Math.abs(a * (x as number) + b * (y as number) + c) < 1e-9;
  if (!on(P) || !on(Q)) throw new Error("A03: punto fuori dalla retta");
  return [(Q[0] as number) - (P[0] as number), (Q[1] as number) - (P[1] as number)];
}

function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (model.kind === "center") {
    const [x, y, c] = parametricLine(model);
    const value = (k: number, P: readonly [number, number]): number => (x[0] * k + x[1]) * P[0] + (y[0] * k + y[1]) * P[1] + c[0] * k + c[1];
    // L'intersezione delle rette con k = 2 e k = −3, con la regola di Cramer; poi si prova con altri valori.
    const line = (k: number): Line => [x[0] * k + x[1], y[0] * k + y[1], c[0] * k + c[1]];
    const [[a1, b1, c1], [a2, b2, c2]] = [line(2), line(-3)];
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return false;
    const P = [(b1 * c2 - b2 * c1) / det, (c1 * a2 - c2 * a1) / det] as const;
    return answer.kind === "choice" && answer.correct === pointOption(P).text && [-7, -1, 0, 1, 4, 11].every((k) => Math.abs(value(k, P)) < 1e-9);
  }
  // I valori di k per cui le due rette sono come chiede il testo, su una griglia di dodicesimi e nella risposta.
  const holds = (k: number): boolean => {
    const [u, v] = linesAt(model, k).map(directionOf);
    if (!u || !v) return false;
    const test = model.kind === "slope" && !model.perpendicular ? u[0] * v[1] - u[1] * v[0] : u[0] * v[0] + u[1] * v[1];
    return Math.abs(test) < 1e-9;
  };
  const found = Array.from({ length: 721 }, (_, i) => (i - 360) / 12).filter(holds);
  if (model.kind === "slope") return answer.kind === "number" && found.length === 1 && Math.abs(evaluate(answer.correct) - (found[0] as number)) < 1e-9;
  return answer.kind === "set" && setsEqual(answer.correct, numberSet(...found.map((k) => Math.round(k)))) && found.every((k) => Number.isInteger(k));
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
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
  levels: [1, 2, 3, 4],
  errors: ["GEO.PERPENDICOLARE_RECIPROCO", "CALC.SEGNO_TRASPORTO", "ALG.COEFFICIENTE_INVERTITO", "LOG.COPPIA_ORDINATA", "ALG.DIVISIONE_PER_INCOGNITA", "ALG.PARAMETRO_COEFFICIENTE", "CALC.MENO_PARENTESI", "LOG.ALTRA_DOMANDA", "LOG.DA_UN_ESEMPIO"],
  limits: { maxInteger: 80, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
