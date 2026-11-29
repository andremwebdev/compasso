// V1.M08.A04.g1 — Funzione composta: il valore (f ∘ g)(a), la formula di f(g(x)), il dominio di f ∘ g
// (risposta: numero, espressione in qualunque forma equivalente, oppure insieme).
//
// Costruzione all'indietro: si scelgono le due funzioni con coefficienti piccoli e, per il dominio,
// gli zeri interi delle condizioni; la risposta si ricava componendo (valore, formula) oppure dalle
// condizioni della lezione V1.M08.L04: condizioni di g, più quelle di f scritte su g(x), a sistema.
//
// Livello 1: (f ∘ g)(a) con a negativo; f(g(x)) con f(x) = x² + c e g di primo grado.
// Livello 2: f(g(x)) con f(x) = ax² + bx + c (b < 0); il dominio di √(g(x)) con g di primo grado
//            (anche con il coefficiente negativo) o g(x) = ±(x² − k²).
// Livello 3: il dominio di c/(t − m²) composta con x²; di √t composta con c/(x − a); di t² composta con
//            √(x − a), da trovare prima di semplificare; e i domini del livello 2.
//
// Errori tipici, rifatti sui numeri:
//   FUNZ.ORDINE_COMPOSIZIONE   g(f(…)) al posto di f(g(…));
//   CALC.MENO_POTENZA          il quadrato di un negativo senza parentesi: (−3)² preso −9;
//   ALG.QUADRATO_BINOMIO       (px + q)² sviluppato p²x² + q²;
//   CALC.MENO_PARENTESI        b(px + q) con b < 0 scritto bpx − bq;
//   COND.DOMINIO_COMPOSTA      il dominio della sola funzione esterna, scritto sulla x (oppure quello
//                              della formula semplificata, (√(x − a))² = x − a);
//   COND.RADICE_PARI           la condizione g(x) ≥ 0 dimenticata;
//   COND.DENOMINATORE          il denominatore dimenticato (anche c/(x − a) ≥ 0 con a incluso);
//   CALC.SEGNO_TRASPORTO       lo zero di x − a preso −a;
//   DISEQ.VERSO_NON_INVERTITO  q − px ≥ 0 risolto x ≥ q/p;
//   DISEQ.ESTREMI              g(x) > 0 al posto di g(x) ≥ 0;
//   DISEQ.SECONDO_GRADO        il segno del trinomio scambiato tra dentro e fuori;
//   DISEQ.SEGNO_DENOMINATORE   c/(x − a) ≥ 0 moltiplicato per il denominatore (resta c ≥ 0: ogni x ≠ a);
//   ALG.RADICE_DEL_QUADRATO    x² ≠ m² letto x ≠ m.

import { defineGenerator, exact, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, type UPoly } from "../../../motore/algebra/upoly";
import { div, num, pow, sqrt, sub, substitute, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, points, setComplement, setIntersection, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { rationalAt } from "../../comuni/exact";
import { step, surdAt } from "../../comuni/equations";
import { inSet, polySet, probePoints, rayOf } from "../../comuni/inequalities";
import { inside } from "../../comuni/writing";
import { distinctWrongExpressions, distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M08.A04.g1";
type Rng_ = GeneratorContext["rng"];
const t = sym("t");

type Model =
  /** (f ∘ g)(a): f e g polinomi di grado al più 2 (coefficienti dal termine noto in su). */
  | { readonly task: "value"; readonly f: readonly number[]; readonly g: readonly number[]; readonly at: number }
  /** f(g(x)) con f(x) = ax² + bx + c e g(x) = px + q. */
  | { readonly task: "formula"; readonly f: readonly [number, number, number]; readonly p: number; readonly q: number }
  /** Dominio di √(g(x)), g(x) = px + q con zero z. */
  | { readonly task: "sqrtLinear"; readonly p: number; readonly z: number }
  /** Dominio di √(g(x)), g(x) = s·(x² − k²). */
  | { readonly task: "sqrtQuad"; readonly s: 1 | -1; readonly k: number }
  /** Dominio di f(g(x)) con f(t) = c/(t − m²), g(x) = x². */
  | { readonly task: "recipSquare"; readonly c: number; readonly m: number }
  /** Dominio di f(g(x)) con f(t) = √t, g(x) = c/(x − a), c > 0. */
  | { readonly task: "sqrtRecip"; readonly c: number; readonly a: number }
  /** Dominio di f(g(x)) con f(t) = t², g(x) = √(x − a). */
  | { readonly task: "squareOfSqrt"; readonly a: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function valueModel(rng: Rng_): Model {
  // Una delle due è un quadrato (x² + c), l'altra di primo grado; a negativo, e il quadrato riceve un negativo.
  const square = [rng.int(-5, 5), 0, 1];
  const linear = [rng.int(-5, 5), rng.intExcept(-3, 3, [0])];
  const outerSquare = rng.bool();
  return { task: "value", f: outerSquare ? square : linear, g: outerSquare ? linear : square, at: -rng.int(1, 4) };
}

function formulaModel(rng: Rng_, level: number): Model {
  const f: [number, number, number] = level === 1 ? [rng.intExcept(-5, 5, [0]), 0, 1] : [rng.int(-5, 5), -rng.int(1, 5), rng.pick([1, 2, -1, 3])];
  return { task: "formula", f, p: rng.intExcept(-3, 3, [0]), q: rng.intExcept(-4, 4, [0]) };
}

function domainModel(rng: Rng_, level: number): Model {
  const forms = level === 2 ? (["sqrtLinear", "sqrtLinear", "sqrtQuad"] as const) : (["recipSquare", "sqrtRecip", "squareOfSqrt", "sqrtQuad", "sqrtLinear"] as const);
  switch (rng.pick(forms)) {
    case "sqrtLinear":
      return { task: "sqrtLinear", p: rng.intExcept(-3, 3, [0]), z: rng.intExcept(-6, 6, [0]) };
    case "sqrtQuad":
      return { task: "sqrtQuad", s: rng.bool() ? 1 : -1, k: rng.int(1, 6) };
    case "recipSquare":
      return { task: "recipSquare", c: rng.pick([1, 2, 3, 4, 5]), m: rng.int(1, 5) };
    case "sqrtRecip":
      return { task: "sqrtRecip", c: rng.pick([1, 2, 3, 5]), a: rng.intExcept(-6, 6, [0]) };
    case "squareOfSqrt":
      return { task: "squareOfSqrt", a: rng.intExcept(-6, 6, [0]) };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  const form = level === 1 ? rng.pick(["value", "value", "formula"] as const) : level === 2 ? rng.pick(["formula", "domain", "domain"] as const) : "domain";
  for (;;) {
    const model = form === "value" ? valueModel(rng) : form === "formula" ? formulaModel(rng, level) : domainModel(rng, level);
    if (wrongCount(model) >= (level === 1 ? 2 : 3) && smallNumbers(model)) return model;
  }
}

// ───────────────────────────── i pezzi ─────────────────────────────

const poly = (coefficients: readonly number[]): UPoly => upoly(...coefficients);
const showPoly = (coefficients: readonly number[], variable = "x"): Expr => upolyToExpr(poly(coefficients), variable);

/** p(v) con i quadrati dei negativi presi negativi quando `sloppy` (l'errore delle parentesi). */
function evaluate(coefficients: readonly number[], v: number, sloppy: boolean): number {
  return coefficients.reduce((total, c, d) => total + c * (sloppy && d % 2 === 0 && d > 0 && v < 0 ? -(Math.abs(v) ** d) : v ** d), 0);
}

const linearPoly = (p: number, z: number): UPoly => upoly(-p * z, p);
const sqPoly = (s: number, k: number): UPoly => upoly(-s * k * k, 0, s);

/** Le due funzioni come si scrivono nel testo dei domini: f(t) e g(x). */
function functionsOf(model: Model): { f: Expr; g: Expr } {
  switch (model.task) {
    case "value":
      return { f: showPoly(model.f), g: showPoly(model.g) };
    case "formula":
      return { f: showPoly(model.f), g: inside(model.p, model.q) };
    case "sqrtLinear":
      return { f: sqrt(t), g: inside(model.p, -model.p * model.z) };
    case "sqrtQuad":
      return { f: sqrt(t), g: model.s > 0 ? upolyToExpr(sqPoly(1, model.k)) : sub(num(model.k * model.k), pow(sym("x"), 2)) };
    case "recipSquare":
      return { f: div(num(model.c), upolyToExpr(upoly(-model.m * model.m, 1), "t")), g: pow(sym("x"), 2) };
    case "sqrtRecip":
      return { f: sqrt(t), g: div(num(model.c), inside(1, -model.a)) };
    case "squareOfSqrt":
      return { f: pow(t, 2), g: sqrt(inside(1, -model.a)) };
  }
}

/** f(g(x)) come si scrive prima di semplificare. */
function composed(model: Model): Expr {
  const { f, g } = functionsOf(model);
  return model.task === "value" || model.task === "formula" ? substitute(f, { x: g }) : substitute(f, { t: g });
}

// ───────────────────────────── risposte ─────────────────────────────

const real = (set: SolutionSet): RealSet => set as RealSet;
const allBut = (...values: number[]): RealSet => real(setIntersection(allReals, setComplement(points(...values.map((v) => num(v))))));

function domainOf(model: Model): RealSet {
  switch (model.task) {
    case "sqrtLinear":
      return polySet(linearPoly(model.p, model.z), ">=");
    case "sqrtQuad":
      return polySet(sqPoly(model.s, model.k), ">=");
    case "recipSquare":
      return allBut(-model.m, model.m);
    case "sqrtRecip":
      return rayOf(">", model.a);
    case "squareOfSqrt":
      return rayOf(">=", model.a);
    case "value":
    case "formula":
      return allReals;
  }
}

/** La formula di f(g(x)) sviluppata (risposta giusta del compito «formula»). */
function formulaOf(f: readonly [number, number, number], p: number, q: number, slips: { square?: boolean; minus?: boolean } = {}): Expr {
  const [c, b, a] = f;
  const g = upoly(q, p);
  const square = slips.square ? upoly(q * q, 0, p * p) : upMul(g, g);
  const middle = slips.minus ? upoly(-b * q, b * p) : upMul(upoly(b), g);
  return upolyToExpr(upAdd(upAdd(upMul(upoly(a), square), middle), upoly(c)));
}

function wrongSets(model: Model): ExpectedWrong<SolutionSet>[] {
  let candidates: WrongCandidate<RealSet>[] = [];
  switch (model.task) {
    case "sqrtLinear": {
      const p = linearPoly(model.p, model.z);
      candidates = [
        { error: "COND.DOMINIO_COMPOSTA", value: rayOf(">=", 0) },
        { error: "COND.RADICE_PARI", value: allReals },
        model.p < 0 ? { error: "DISEQ.VERSO_NON_INVERTITO", value: rayOf(">=", model.z) } : null,
        { error: "DISEQ.ESTREMI", value: polySet(p, ">") },
        { error: "CALC.SEGNO_TRASPORTO", value: polySet(linearPoly(model.p, -model.z), ">=") },
      ];
      break;
    }
    case "sqrtQuad": {
      const p = sqPoly(model.s, model.k);
      candidates = [
        { error: "COND.DOMINIO_COMPOSTA", value: rayOf(">=", 0) },
        { error: "DISEQ.SECONDO_GRADO", value: polySet(p, "<=") },
        { error: "DISEQ.ESTREMI", value: polySet(p, ">") },
      ];
      break;
    }
    case "recipSquare":
      candidates = [
        { error: "COND.DOMINIO_COMPOSTA", value: allBut(model.m * model.m) },
        { error: "ALG.RADICE_DEL_QUADRATO", value: allBut(model.m) },
        { error: "COND.DENOMINATORE", value: allReals },
      ];
      break;
    case "sqrtRecip":
      candidates = [
        { error: "COND.DOMINIO_COMPOSTA", value: rayOf(">=", 0) },
        { error: "COND.DENOMINATORE", value: rayOf(">=", model.a) },
        { error: "DISEQ.SEGNO_DENOMINATORE", value: allBut(model.a) },
        { error: "CALC.SEGNO_TRASPORTO", value: rayOf(">", -model.a) },
      ];
      break;
    case "squareOfSqrt":
      candidates = [
        { error: "COND.DOMINIO_COMPOSTA", value: allReals },
        { error: "CALC.SEGNO_TRASPORTO", value: rayOf(">=", -model.a) },
        { error: "DISEQ.ESTREMI", value: rayOf(">", model.a) },
      ];
      break;
    case "value":
    case "formula":
      break;
  }
  return distinctWrongSets(domainOf(model), candidates);
}

function correctNumber(model: Model & { task: "value" }): number {
  return evaluate(model.f, evaluate(model.g, model.at, false), false);
}

function wrongExpressions(model: Model): ExpectedWrong<Expr>[] {
  if (model.task === "value") {
    const correct = num(correctNumber(model));
    return distinctWrongExpressions(correct, [
      { error: "FUNZ.ORDINE_COMPOSIZIONE", value: num(evaluate(model.g, evaluate(model.f, model.at, false), false)) },
      { error: "CALC.MENO_POTENZA", value: num(evaluate(model.f, evaluate(model.g, model.at, true), true)) },
    ]);
  }
  if (model.task !== "formula") return [];
  const { f, p, q } = model;
  const correct = formulaOf(f, p, q);
  // g(f(x)) = p·f(x) + q.
  const [c, b, a] = f;
  const swapped = upolyToExpr(upoly(p * c + q, p * b, p * a));
  return distinctWrongExpressions(correct, [
    { error: "FUNZ.ORDINE_COMPOSIZIONE", value: swapped },
    { error: "ALG.QUADRATO_BINOMIO", value: formulaOf(f, p, q, { square: true }) },
    b < 0 ? { error: "CALC.MENO_PARENTESI", value: formulaOf(f, p, q, { minus: true }) } : null,
  ]);
}

/** Nel compito «valore» la risposta giusta e le sbagliate restano numeri piccoli (al più 150 senza segno). */
function smallNumbers(model: Model): boolean {
  if (model.task !== "value") return true;
  const values = [num(correctNumber(model)), ...wrongExpressions(model).map((wrong) => wrong.value)];
  return values.every((value) => value.kind === "num" && value.value.abs().cmp(150) <= 0);
}

const wrongCount = (model: Model): number => (model.task === "value" || model.task === "formula" ? wrongExpressions(model).length : wrongSets(model).length);

// ───────────────────────────── testo e passaggi ─────────────────────────────

const words = (set: RealSet): string => `$${setToLatex(set)}$`;

function domainSteps(model: Model): SolutionStep[] {
  const D = domainOf(model);
  const comp = toLatex(composed(model));
  const final = step("**A sistema.** Le condizioni devono valere insieme.", `D_{f \\circ g} = ${setToLatex(D)}`);
  switch (model.task) {
    case "sqrtLinear": {
      const g = toLatex(inside(model.p, -model.p * model.z));
      return [
        step(`**Composta.** $f\\big(g(x)\\big) = ${comp}$.`),
        step("**Condizione di $g$.** $g$ è un polinomio: nessuna condizione."),
        step(`**Condizione di $f$ su $g(x)$.** $f(t) = \\sqrt{t}$ vuole $t \\ge 0$, quindi $${g} \\ge 0$${model.p < 0 ? ": il coefficiente di $x$ è negativo, dividendo il verso si inverte" : ""}. Viene ${words(D)}.`),
        final,
      ];
    }
    case "sqrtQuad": {
      const g = toLatex(functionsOf(model).g);
      return [
        step(`**Composta.** $f\\big(g(x)\\big) = ${comp}$.`),
        step("**Condizione di $g$.** $g$ è un polinomio: nessuna condizione."),
        step(`**Condizione di $f$ su $g(x)$.** Serve $${g} \\ge 0$. Gli zeri sono $-${model.k}$ e $${model.k}$; ${model.s > 0 ? "il trinomio è positivo **fuori** dagli zeri" : "il trinomio è positivo **tra** gli zeri"}, zeri compresi: ${words(D)}.`),
        final,
      ];
    }
    case "recipSquare": {
      const m2 = model.m * model.m;
      return [
        step(`**Composta.** $f\\big(g(x)\\big) = ${comp}$.`),
        step("**Condizione di $g$.** $g(x) = x^2$ è un polinomio: nessuna condizione."),
        step(`**Condizione di $f$ su $g(x)$.** $f$ vuole $t \\ne ${m2}$, quindi $x^2 \\ne ${m2}$: gli $x$ con $x^2 = ${m2}$ sono **due**, $${model.m}$ e $-${model.m}$.`),
        final,
      ];
    }
    case "sqrtRecip":
      return [
        step(`**Composta.** $f\\big(g(x)\\big) = ${comp}$.`),
        step(`**Condizione di $g$.** Il denominatore: $x \\ne ${model.a}$.`),
        step(`**Condizione di $f$ su $g(x)$.** $${toLatex(functionsOf(model).g)} \\ge 0$. Il numeratore $${model.c}$ è positivo e non si annulla mai: la frazione è positiva quando il denominatore è positivo, $x > ${model.a}$.`),
        final,
      ];
    case "squareOfSqrt": {
      const inner = toLatex(inside(1, -model.a));
      return [
        step(`**Composta.** $f\\big(g(x)\\big) = ${comp}$, che per gli $x$ del dominio vale $${inner}$: ma il dominio si trova **prima** di semplificare.`),
        step(`**Condizione di $g$.** La radice: $${inner} \\ge 0$, cioè $x \\ge ${model.a}$.`),
        step("**Condizione di $f$ su $g(x)$.** $f(t) = t^2$ è un polinomio: nessuna condizione."),
        final,
      ];
    }
    case "value":
    case "formula":
      return [];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { f, g } = functionsOf(model);
  if (model.task === "value") {
    const inner = evaluate(model.g, model.at, false);
    const value = correctNumber(model);
    const a = toLatex(num(model.at));
    return {
      prompt: `Siano $f(x) = ${toLatex(f)}$ e $g(x) = ${toLatex(g)}$. Calcola $(f \\circ g)(${a})$.`,
      answer: { kind: "number", correct: num(value), wrong: wrongExpressions(model), mode: exact },
      steps: [
        step(`**Passo 1.** Prima $g$, perché $(f \\circ g)(${a}) = f\\big(g(${a})\\big)$:`, `g(${a}) = ${toLatex(substitute(g, { x: num(model.at) }))} = ${inner}`),
        step(`**Passo 2.** Poi $f$ sul risultato, con il numero tra parentesi:`, `f(${inner}) = ${toLatex(substitute(f, { x: num(inner) }))} = ${value}`),
      ],
      hints: [
        "In $f \\circ g$ si applica prima la funzione scritta più vicino alla variabile: quale delle due lavora per prima?",
        `Calcola $g(${a})$, poi metti il risultato, tra parentesi, al posto della $x$ di $f$.`,
      ],
    };
  }
  if (model.task === "formula") {
    const comp = composed(model);
    return {
      prompt: `Siano $f(x) = ${toLatex(f)}$ e $g(x) = ${toLatex(g)}$. Scrivi la formula di $(f \\circ g)(x)$.`,
      answer: { kind: "expression", correct: formulaOf(model.f, model.p, model.q), wrong: wrongExpressions(model) },
      steps: [
        step("**Passo 1.** $(f \\circ g)(x) = f\\big(g(x)\\big)$: nella formula di $f$ metti **tutta** $g(x)$, tra parentesi, al posto della $x$.", `f\\big(g(x)\\big) = ${toLatex(comp)}`),
        step("**Passo 2.** Sviluppa (il quadrato del binomio con il doppio prodotto, i coefficienti distribuiti su tutti i termini) e somma i termini simili.", `(f \\circ g)(x) = ${toLatex(formulaOf(model.f, model.p, model.q))}`),
      ],
      hints: [
        "In $f \\circ g$ si applica prima $g$, poi $f$ al risultato: quale formula fa da «contenitore»?",
        "Prendi la formula di $f$ e sostituisci ogni $x$ con $g(x)$ tra parentesi. Poi sviluppa.",
      ],
    };
  }
  const D = domainOf(model);
  return {
    prompt: `Siano $f(t) = ${toLatex(f)}$ e $g(x) = ${toLatex(g)}$. Trova il dominio di $f \\circ g$.`,
    answer: { kind: "set", variable: "x", correct: D, wrong: wrongSets(model) },
    steps: domainSteps(model),
    hints: [
      "Il dominio della composta non è quello della sola funzione esterna: che cosa serve perché $f\\big(g(x)\\big)$ esista?",
      "Scrivi le condizioni di $g$, poi quelle di $f$ scritte su $g(x)$ (al posto di $t$ va $g(x)$), e mettile a sistema. Non semplificare prima.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A04",
  lesson: "V1.M08.L04",
  title: "Funzione composta",
  levels: [1, 2, 3],
  errors: [
    "FUNZ.ORDINE_COMPOSIZIONE", "CALC.MENO_POTENZA", "ALG.QUADRATO_BINOMIO", "CALC.MENO_PARENTESI", "COND.DOMINIO_COMPOSTA", "COND.RADICE_PARI",
    "COND.DENOMINATORE", "CALC.SEGNO_TRASPORTO", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "DISEQ.SECONDO_GRADO", "DISEQ.SEGNO_DENOMINATORE",
    "ALG.RADICE_DEL_QUADRATO",
  ],
  limits: { maxInteger: 200, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const { answer } = exercise;
    const { f, g } = functionsOf(model);
    if (model.task === "value") {
      // Si calcola g(a), poi f in quel numero, con le formule del testo.
      if (answer.kind !== "number") return false;
      const inner = rationalAt(g, "x", Rational.of(model.at));
      const outer = inner && rationalAt(f, "x", inner);
      const given = rationalAt(answer.correct, "x", Rational.ZERO);
      return !!outer && !!given && outer.eq(given);
    }
    if (model.task === "formula") {
      if (answer.kind !== "expression") return false;
      for (let k = -6; k <= 6; k++) {
        const v = Rational.of(k, 2);
        const inner = rationalAt(g, "x", v);
        const outer = inner && rationalAt(f, "x", inner);
        const given = rationalAt(answer.correct, "x", v);
        if (!outer || !given || !outer.eq(given)) return false;
      }
      return true;
    }
    // Dominio: x sta nella risposta se e solo se g(x) esiste e f(g(x)) esiste (senza semplificare).
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const domain = answer.correct;
    const exists = (value: Surd): boolean => {
      const inner = surdAt(g, "x", value);
      return inner !== null && surdAt(f, "t", inner) !== null;
    };
    const extra = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6].map((v) => Surd.from(v));
    return probePoints(domain, extra).every((value) => exists(value) === inSet(domain, value));
  },
});
