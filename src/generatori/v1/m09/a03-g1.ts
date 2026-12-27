// V1.M09.A03.g1 — Calcolare un logaritmo con la definizione (risposta: un numero esatto).
//
// Costruzione all'indietro: base e argomento sono potenze dello stesso numero g (2, 3, 5, 10 o e), con
// esponenti razionali i (base) e j (argomento) scelti prima; il logaritmo vale j/i. Base e argomento si
// scrivono come li scrive la lezione V1.M09.L03: interi, frazioni 1/gⁿ, radici (√g, ∛(g²), g√g),
// decimali (0,01) per la base 10, potenze di e per il logaritmo naturale.
//
// Livello 1: risultato intero: log_a(1/aⁿ), log_(1/p) pⁿ, log_(p^i) p^j con i che divide j (log₄ 64, log₈ 1/64).
// Livello 2: risultato frazionario o con base frazionaria: log₄ 8, log_(1/2) 4, log₉ (1/3), log₅ √5,
//            log₂ (4√2), log₃ ∛9.
// Livello 3: logaritmi decimali e naturali con radici e decimali (log 0,001, ln (1/√e), ln(e²∛e),
//            log ∜1000); base con la radice (log_√3 9); logaritmi annidati log_a(log_b c).
//
// Errori tipici, rifatti sui numeri (c = j/i):
//   ALG.COEFFICIENTE_INVERTITO  da i·c = j scrive c = i/j (come chi scambia base e argomento);
//   CALC.PROPRIETA_POTENZE      (p^i)^c scritta p^(i + c), oppure e²·∛e scritta e^(2·1/3): c = j − i;
//   CALC.ESPONENTE_NEGATIVO     1/pⁿ letto pⁿ (nell'argomento o nella base): il segno sparisce;
//   CALC.ESPONENTE_FRAZIONARIO  ⁿ√(p^m) letto p^(n/m);
//   CALC.DECIMALE_FRAZIONE      0,001 letto 1/100: un esponente di 10 in meno.
//
// Verifica: il logaritmo del testo si calcola con `evaluate` e si confronta con la risposta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { decimal, div, e, evaluate, ln, log, mul, num, pow, root, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M09.A03.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** g è un intero (2, 3, 5, 10) oppure il numero e. */
type G = number | "e";

type Model =
  | { readonly kind: "single"; readonly g: G; readonly i: Rational; readonly j: Rational; readonly decimalArg: boolean }
  | { readonly kind: "nested"; readonly a: number; readonly m: number; readonly q: number; readonly i2: number; readonly j2: number };

// ───────────────────────────── scrittura delle potenze ─────────────────────────────

const gExpr = (g: G): Expr => (g === "e" ? e : num(g));
const gLatex = (g: G): string => (g === "e" ? "e" : String(g));

/** gⁿ con n intero ≥ 0, scritto come numero (o come potenza di e). */
function wholePower(g: G, n: number): Expr {
  if (g === "e") return n === 1 ? e : pow(e, n);
  return num(g ** n);
}

/** g^r scritto a mano: intero, frazione 1/gⁿ, radice, g^k·radice; per la base 10 anche decimale. */
function powerExpr(g: G, r: Rational, asDecimal = false): Expr {
  if (r.sign() < 0) {
    if (asDecimal && g === 10 && r.isInteger()) return decimal(`0,${"0".repeat(-r.toInteger() - 1)}1`);
    const positive = powerExpr(g, r.neg());
    return positive.kind === "num" ? num(positive.value.inv()) : div(1, positive);
  }
  if (r.isInteger()) return wholePower(g, r.toInteger());
  const d = Number(r.d);
  const whole = Math.floor(r.toNumber());
  const rest = Number(r.n) - whole * d;
  const radicand = g === "e" ? (rest === 1 ? e : pow(e, rest)) : num((g as number) ** rest);
  const radical = root(d, radicand);
  return whole === 0 ? radical : mul(wholePower(g, whole), radical);
}

/** Il logaritmo nella sua scrittura: ln per la base e, log senza base per la base 10. */
function logExpr(base: Expr, argument: Expr): Expr {
  if (base.kind === "const") return ln(argument);
  return log(base, argument);
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const p = rng.pick([2, 2, 3, 3, 5, 6, 7, 10, 11]);
    const kind = rng.pick(["fraction", "composite", "composite", "fractionBase"] as const);
    // La base è p^i (i = 1, 2, 3, 4) oppure 1/p, 1/p²; il risultato c è intero.
    const i = kind === "composite" ? rng.int(2, 4) : kind === "fraction" ? 1 : -rng.int(1, 2);
    const c = kind === "fraction" ? -rng.int(2, 5) : rng.pick([-4, -3, -2, -1, 2, 3, 4, 5]);
    const j = i * c;
    if (p ** Math.abs(j) > 10_000 || p ** Math.abs(i) > 100) continue;
    return { kind: "single", g: p, i: R(i), j: R(j), decimalArg: false };
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const p = rng.pick([2, 2, 3, 3, 5, 7]);
    const i = rng.pick([R(1), R(1), R(-1), R(2), R(2), R(3), R(-2), R(4)]);
    // L'argomento: potenza intera, oppure con la radice (esponente n/2 o n/3).
    const j = rng.bool(0.5) ? R(rng.intExcept(-6, 6, [0])) : R(rng.intExcept(-8, 8, [0]), rng.pick([2, 3]));
    const c = j.div(i);
    // Risultato non intero, oppure argomento con la radice.
    if (c.isInteger() && j.isInteger()) continue;
    if (c.d > 6n || c.abs().cmp(6) > 0) continue;
    if (p ** Math.abs(i.toNumber()) > 100 || p ** Math.ceil(Math.abs(j.toNumber())) > 1000) continue;
    return { kind: "single", g: p, i, j, decimalArg: false };
  }
}

/** Gli esponenti frazionari non interi con denominatore 2, 3 o 4 e valore assoluto al più 5. */
const FRACTIONAL: readonly Rational[] = [2, 3, 4].flatMap((d) =>
  Array.from({ length: 10 * d + 1 }, (_, k) => R(k - 5 * d, d)).filter((r) => !r.isInteger() && r.d === BigInt(d)),
);

function buildLevel3(rng: Rng_): Model {
  const kind = rng.pick(["natural", "natural", "decimal", "decimal", "rootBase", "nested"] as const);
  switch (kind) {
    case "natural":
      return { kind: "single", g: "e", i: R(1), j: rng.pick(FRACTIONAL), decimalArg: false };
    case "decimal": {
      const asDecimal = rng.bool(0.15);
      const j = asDecimal ? R(-rng.int(1, 5)) : rng.pick(FRACTIONAL);
      return { kind: "single", g: 10, i: R(1), j, decimalArg: asDecimal };
    }
    case "rootBase": {
      // Base √p o ∛p: (√p)^c = p^j con c = 2j.
      const p = rng.pick([2, 3, 5, 7]);
      const i = rng.pick([R(1, 2), R(1, 3)]);
      const j = R(rng.intExcept(-4, p === 2 ? 6 : 4, [0]));
      return { kind: "single", g: p, i, j, decimalArg: false };
    }
    case "nested": {
      for (;;) {
        // log_a(log_b c): log_b c = aᵐ, con b = qⁱ² e c = q^j², j²/i² = aᵐ.
        const a = rng.pick([2, 2, 3]);
        const m = rng.pick([1, 2, 3]);
        const q = rng.pick([2, 3, 5]);
        const i2 = rng.pick([1, 2, 3]);
        const j2 = i2 * a ** m;
        // Con m = 1 restano solo due sbagliate, e la forma non usciva mai (docs/controllo, D01-10).
        if (m === 1 || q ** j2 > 100_000 || q ** i2 > 100) continue;
        return { kind: "nested", a, m, q, i2, j2 };
      }
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

function valueOf(model: Model): Rational {
  return model.kind === "single" ? model.j.div(model.i) : R(model.m);
}

function promptExpr(model: Model): Expr {
  if (model.kind === "single") return logExpr(powerExpr(model.g, model.i), powerExpr(model.g, model.j, model.decimalArg));
  return log(model.a, log(num(model.q ** model.i2), num(model.q ** model.j2)));
}

/** Chi scambia base e argomento non sta dividendo per un coefficiente (D03-13). */
const SWAPPED = "Il logaritmo è l'**esponente** da dare alla base per ottenere l'argomento: $\\log_2 8 = 3$ perché $2^3 = 8$. Scambiando base e argomento si trova il reciproco, $\\log_8 2 = \\frac{1}{3}$.";

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const correct = num(valueOf(model));
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const add = (error: ErrorCode, value: Rational | null, note?: string): void => {
    candidates.push(value === null || value.d > 12n || value.abs().cmp(60) > 0 ? null : { error, value: num(value), ...(note === undefined ? {} : { note }) });
  };
  if (model.kind === "single") {
    const { i, j } = model;
    add("ALG.COEFFICIENTE_INVERTITO", j.isZero() ? null : i.div(j), SWAPPED);
    if (!i.abs().eq(1)) add("CALC.PROPRIETA_POTENZE", j.sub(i));
    // Base con la radice: ᵈ√p letta p^d.
    if (!i.isInteger()) add("CALC.ESPONENTE_FRAZIONARIO", j.div(i.inv()));
    // e²·∛e (o 4√2 = 2²·√2): esponenti moltiplicati invece che sommati.
    const whole = Math.floor(Math.abs(j.toNumber()));
    if (!j.isInteger() && whole >= 1 && i.abs().eq(1)) {
      const rest = j.abs().sub(whole);
      add("CALC.PROPRIETA_POTENZE", rest.mul(whole).mul(j.sign()).div(i));
    }
    if (j.sign() < 0) add("CALC.ESPONENTE_NEGATIVO", j.neg().div(i));
    else if (i.sign() < 0) add("CALC.ESPONENTE_NEGATIVO", j.div(i.neg()));
    if (!j.isInteger()) {
      // La parte con la radice: ᵈ√(g^n) letta g^(d/n).
      const sign = j.sign();
      const abs = j.abs();
      const w = Math.floor(abs.toNumber());
      const restPart = abs.sub(w);
      add("CALC.ESPONENTE_FRAZIONARIO", R(w).add(restPart.inv()).mul(sign).div(i));
    }
    if (model.decimalArg) add("CALC.DECIMALE_FRAZIONE", j.add(1).div(i));
  } else {
    const { a, m, i2, j2 } = model;
    // Dentro: (q^i₂)^v = q^j₂ con i₂ + v = j₂, oppure v = i₂/j₂.
    const inner = (v: Rational): Rational | null => {
      for (let k = -4; k <= 6; k++) if (R(a).pow(k).eq(v)) return R(k);
      return null;
    };
    add("LOG.ALTRA_DOMANDA", R(a).pow(m), "Questo è il valore del logaritmo **dentro**. Manca l'ultimo passaggio: il logaritmo di fuori di questo numero.");
    add("ALG.COEFFICIENTE_INVERTITO", inner(R(i2, j2)), SWAPPED);
    if (i2 > 1) add("CALC.PROPRIETA_POTENZE", inner(R(j2 - i2)));
    add("ALG.COEFFICIENTE_INVERTITO", m === 1 ? null : R(1, m), SWAPPED);
  }
  return distinctWrongExpressions(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const l = (r: Rational): string => toLatex(num(r));

function stepsOf(model: Model): SolutionStep[] {
  const c = valueOf(model);
  if (model.kind === "nested") {
    const { a, m, q, i2, j2 } = model;
    const b = q ** i2;
    const inner = a ** m;
    return [
      step(`**Prima il logaritmo dentro.** $\\log_{${b}} ${q ** j2} = v$ vuol dire $${b}^v = ${q ** j2}$, cioè $${q}^{${i2 === 1 ? "" : i2}v} = ${q}^{${j2}}$: ${i2 === 1 ? "" : `$${i2}v = ${j2}$, quindi `}$v = ${inner}$.`),
      step(`**Poi quello fuori.** $\\log_{${a}} ${inner} = c$ vuol dire $${a}^c = ${inner} = ${a}^{${m}}$, quindi $c = ${m}$.`),
    ];
  }
  const { g, i, j } = model;
  const base = toLatex(powerExpr(g, i));
  const arg = toLatex(powerExpr(g, j, model.decimalArg));
  const gl = gLatex(g);
  const ic = i.eq(1) ? "c" : i.eq(-1) ? "-c" : i.isInteger() ? `${l(i)}c` : `${l(i)}\\,c`;
  const special = g === "e" ? `**Il simbolo.** $\\ln$ è il logaritmo in base $e$. ` : g === 10 ? `**Il simbolo.** $\\log$ senza base è il logaritmo in base $10$. ` : "";
  return [
    step(`${special}**Definizione.** Poni il logaritmo uguale a $c$: vuol dire che la base elevata a $c$ dà l'argomento.`, `${toLatex(pow(powerExpr(g, i), sym("c")))} = ${arg}`),
    step(`**Stessa base.** Scrivi tutto come potenza di $${gl}$: $${base} = ${gl}^{${l(i)}}$ e $${arg} = ${gl}^{${l(j)}}$${!j.isInteger() ? " (l'indice della radice va al denominatore dell'esponente; nel prodotto gli esponenti si sommano)" : ""}. Nella potenza di una potenza gli esponenti si moltiplicano:`, `${gl}^{${ic}} = ${gl}^{${l(j)}}`),
    step(`**Esponenti uguali.** $${ic} = ${l(j)}$${i.eq(1) ? "" : `, quindi $c = ${l(c)}$`}.`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Calcola $${toLatex(promptExpr(model))}$ usando la definizione di logaritmo. Scrivi il risultato in forma esatta.`,
    answer: { kind: "number", correct: num(valueOf(model)), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: model.kind === "nested"
      ? ["Comincia dal logaritmo più interno: è un numero.", "$\\log_a b = c$ vuol dire $a^c = b$: scrivi base e argomento come potenze dello stesso numero."]
      : ["Il logaritmo è un esponente: a quale esponente va elevata la base per ottenere l'argomento?", "Poni il logaritmo uguale a $c$, scrivi $a^c = b$ e porta base e argomento alla stessa base: poi uguaglia gli esponenti."],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A03",
  lesson: "V1.M09.L03",
  title: "Logaritmi con la definizione",
  levels: [1, 2, 3],
  errors: ["LOG.ALTRA_DOMANDA", "ALG.COEFFICIENTE_INVERTITO", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_NEGATIVO", "CALC.ESPONENTE_FRAZIONARIO", "CALC.DECIMALE_FRAZIONE"],
  limits: { maxInteger: 60, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Il logaritmo del testo, calcolato in virgola mobile, vale la risposta esatta.
    const value = evaluate(promptExpr(model));
    return Math.abs(value - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

