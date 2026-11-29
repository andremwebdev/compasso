// V1.M08.A02.g1 — Dominio naturale di una funzione con frazioni e radici quadrate (risposta: insieme).
//
// Costruzione all'indietro: si scelgono prima gli zeri (interi) dei denominatori e dei radicandi,
// poi la funzione intorno. Il dominio si ricava dalle condizioni della lezione V1.M08.L02:
// denominatore ≠ 0, radicando ≥ 0, radice al denominatore > 0, tutte a sistema.
//
// Livello 1: una frazione con denominatore x − a o x² − k²; una radice √(px + q).
// Livello 2: una radice di un trinomio (zeri interi); una radice al numeratore e una frazione,
//            √(px + q)/(x − a); √(px + q) con p < 0 (verso da invertire).
// Livello 3: una radice al denominatore, c/√A (A di primo o di secondo grado); una radice di una
//            frazione, √((x − a)/(x − b)), con la tabella dei segni.
//
// Errori tipici, rifatti sui numeri:
//   COND.DENOMINATORE          la condizione sul denominatore dimenticata (con la radice al denominatore:
//                              A ≥ 0 al posto di A > 0; nella radice di una frazione, lo zero del
//                              denominatore preso nel dominio);
//   COND.RADICE_PARI           la condizione sul radicando dimenticata;
//   CALC.SEGNO_TRASPORTO       lo zero del radicando o del denominatore con il segno sbagliato (x ≠ −a);
//   ALG.RADICE_DEL_QUADRATO    x² ≠ k² letto x ≠ k (il −k perso);
//   DISEQ.ESTREMI              radicando > 0 al posto di ≥ 0;
//   DISEQ.VERSO_NON_INVERTITO  q − px ≥ 0 risolto x ≥ q/p;
//   DISEQ.SECONDO_GRADO        il segno del trinomio sotto radice scambiato tra dentro e fuori;
//   DISEQ.SEGNO_DENOMINATORE   (x − a)/(x − b) ≥ 0 moltiplicato per il denominatore: x − a ≥ 0;
//   DISEQ.UNIONE_INTERSEZIONE  (x − a)/(x − b) ≥ 0 come sistema x − a ≥ 0, x − b > 0: solo una parte.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upMul, upoly, type UPoly } from "../../../motore/algebra/upoly";
import { div, num, sqrt, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, points, setComplement, setIntersection, setToLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { step, surdAt } from "../../comuni/equations";
import { inSet, polySet, probePoints, rayOf } from "../../comuni/inequalities";
import { inside } from "../../comuni/writing";
import { distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M08.A02.g1";
type Rng_ = GeneratorContext["rng"];

type Model =
  /** (x + b)/(x − a). */
  | { readonly shape: "frac"; readonly a: number; readonly b: number }
  /** (x + b)/(x² − k²). */
  | { readonly shape: "fracSquare"; readonly k: number; readonly b: number }
  /** √(px + q), con zero z = −q/p intero. */
  | { readonly shape: "sqrt"; readonly p: number; readonly z: number }
  /** √(s·(x − r₁)(x − r₂)). */
  | { readonly shape: "sqrtQuad"; readonly s: number; readonly r1: number; readonly r2: number }
  /** √(px + q)/(x − a). */
  | { readonly shape: "sqrtFrac"; readonly p: number; readonly z: number; readonly a: number }
  /** c/√A, con A = px + q oppure s·(x − r₁)(x − r₂). */
  | { readonly shape: "rootDen"; readonly c: number; readonly radicand: Radicand }
  /** √((x − a)/(x − b)). */
  | { readonly shape: "sqrtOfFrac"; readonly a: number; readonly b: number };

type Radicand = { readonly kind: "linear"; readonly p: number; readonly z: number } | { readonly kind: "quadratic"; readonly s: number; readonly r1: number; readonly r2: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const zeroRange = (rng: Rng_): number => rng.int(-6, 6);
const twoRoots = (rng: Rng_): [number, number] => {
  const [r1, r2] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
  return r1 < r2 ? [r1, r2] : [r2, r1];
};
const slope = (rng: Rng_, negative: boolean): number => (negative ? -rng.pick([1, 2, 3]) : rng.pick([1, 1, 2, 3]));

function buildLevel1(rng: Rng_): Model {
  switch (rng.pick(["frac", "fracSquare", "sqrt", "sqrt"] as const)) {
    case "frac":
      return { shape: "frac", a: rng.intExcept(-7, 7, [0]), b: rng.intExcept(-6, 6, [0]) };
    case "fracSquare":
      return { shape: "fracSquare", k: rng.int(1, 6), b: rng.intExcept(-6, 6, [0]) };
    case "sqrt":
      return { shape: "sqrt", p: slope(rng, false), z: rng.intExcept(-6, 6, [0]) };
  }
}

function buildLevel2(rng: Rng_): Model {
  switch (rng.pick(["sqrtQuad", "sqrtFrac", "sqrtFrac", "sqrtNegative"] as const)) {
    case "sqrtQuad": {
      const [r1, r2] = twoRoots(rng);
      return { shape: "sqrtQuad", s: rng.pick([1, -1]), r1, r2 };
    }
    case "sqrtFrac": {
      const p = slope(rng, rng.bool(0.4));
      const z = rng.intExcept(-6, 6, [0]);
      // Lo zero del denominatore sta dentro la semiretta del radicando: così tutte e due le condizioni contano.
      const a = p > 0 ? z + rng.int(1, 5) : z - rng.int(1, 5);
      return { shape: "sqrtFrac", p, z, a };
    }
    case "sqrtNegative":
      return { shape: "sqrt", p: slope(rng, true), z: zeroRange(rng) };
  }
}

function buildLevel3(rng: Rng_): Model {
  switch (rng.pick(["rootLinear", "rootQuad", "sqrtOfFrac", "sqrtOfFrac"] as const)) {
    case "rootLinear":
      return { shape: "rootDen", c: rng.pick([1, 2, 3, 5]), radicand: { kind: "linear", p: slope(rng, rng.bool()), z: rng.intExcept(-6, 6, [0]) } };
    case "rootQuad": {
      const [r1, r2] = twoRoots(rng);
      return { shape: "rootDen", c: rng.pick([1, 2, 3, 5]), radicand: { kind: "quadratic", s: rng.pick([1, -1]), r1, r2 } };
    }
    case "sqrtOfFrac": {
      const [a, b] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
      return { shape: "sqrtOfFrac", a, b };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i pezzi della formula ─────────────────────────────

const linearPoly = (p: number, z: number): UPoly => upoly(-p * z, p);
const quadPoly = (s: number, r1: number, r2: number): UPoly => upMul(upoly(s), upMul(upoly(-r1, 1), upoly(-r2, 1)));
const radicandPoly = (r: Radicand): UPoly => (r.kind === "linear" ? linearPoly(r.p, r.z) : quadPoly(r.s, r.r1, r.r2));
/** Un polinomio di primo grado scritto come sul quaderno: 6 − 2x, non −2x + 6. */
const linearExpr = (p: number, z: number): Expr => inside(p, -p * z);
const polyExpr = (p: UPoly): Expr => (p.length === 2 ? inside(Number((p[1] as Rational).n), Number((p[0] as Rational).n)) : upolyToExpr(p));

function functionOf(model: Model): Expr {
  switch (model.shape) {
    case "frac":
      return div(polyExpr(upoly(model.b, 1)), polyExpr(upoly(-model.a, 1)));
    case "fracSquare":
      return div(polyExpr(upoly(model.b, 1)), upolyToExpr(upoly(-model.k * model.k, 0, 1)));
    case "sqrt":
      return sqrt(linearExpr(model.p, model.z));
    case "sqrtQuad":
      return sqrt(upolyToExpr(quadPoly(model.s, model.r1, model.r2)));
    case "sqrtFrac":
      return div(sqrt(linearExpr(model.p, model.z)), polyExpr(upoly(-model.a, 1)));
    case "rootDen":
      return div(num(model.c), sqrt(polyExpr(radicandPoly(model.radicand))));
    case "sqrtOfFrac":
      return sqrt(div(polyExpr(upoly(-model.a, 1)), polyExpr(upoly(-model.b, 1))));
  }
}

// ───────────────────────────── dominio giusto e sbagliati ─────────────────────────────

const real = (set: SolutionSet): RealSet => set as RealSet;
const without = (set: RealSet, ...values: number[]): RealSet => real(setIntersection(set, setComplement(points(...values.map((v) => num(v))))));
const allBut = (...values: number[]): RealSet => without(allReals, ...values);
const inter = (a: RealSet, b: RealSet): RealSet => real(setIntersection(a, b));
const unite = (a: RealSet, b: RealSet): RealSet => real(setUnion(a, b));

/** (x − a)/(x − b) ⋛ 0 dalla tabella dei segni: a incluso se il verso ha l'uguale, b mai. */
function fractionSign(a: number, b: number, withEqual: boolean): RealSet {
  const numerator = polySet(upoly(-a, 1), withEqual ? ">=" : ">");
  const numeratorNegative = polySet(upoly(-a, 1), withEqual ? "<=" : "<");
  return unite(inter(numerator, polySet(upoly(-b, 1), ">")), inter(numeratorNegative, polySet(upoly(-b, 1), "<")));
}

function correctOf(model: Model): RealSet {
  switch (model.shape) {
    case "frac":
      return allBut(model.a);
    case "fracSquare":
      return allBut(-model.k, model.k);
    case "sqrt":
      return polySet(linearPoly(model.p, model.z), ">=");
    case "sqrtQuad":
      return polySet(quadPoly(model.s, model.r1, model.r2), ">=");
    case "sqrtFrac":
      return without(polySet(linearPoly(model.p, model.z), ">="), model.a);
    case "rootDen":
      return polySet(radicandPoly(model.radicand), ">");
    case "sqrtOfFrac":
      return fractionSign(model.a, model.b, true);
  }
}

/** I due errori sul radicando di primo grado: lo zero col segno sbagliato, il verso non invertito. */
function linearSlips(p: number, z: number, rel: ">=" | ">"): WrongCandidate<RealSet>[] {
  return [
    z === 0 ? null : { error: "CALC.SEGNO_TRASPORTO", value: polySet(linearPoly(p, -z), rel) },
    p < 0 ? { error: "DISEQ.VERSO_NON_INVERTITO", value: rayOf(rel, z) } : null,
  ];
}

function wrongAnswers(model: Model): ExpectedWrong<SolutionSet>[] {
  const correct = correctOf(model);
  let candidates: WrongCandidate<RealSet>[];
  switch (model.shape) {
    case "frac":
      candidates = [{ error: "COND.DENOMINATORE", value: allReals }, { error: "CALC.SEGNO_TRASPORTO", value: allBut(-model.a) }];
      break;
    case "fracSquare":
      candidates = [{ error: "COND.DENOMINATORE", value: allReals }, { error: "ALG.RADICE_DEL_QUADRATO", value: allBut(model.k) }];
      break;
    case "sqrt": {
      const p = linearPoly(model.p, model.z);
      candidates = [{ error: "COND.RADICE_PARI", value: allReals }, ...linearSlips(model.p, model.z, ">="), { error: "DISEQ.ESTREMI", value: polySet(p, ">") }];
      break;
    }
    case "sqrtQuad": {
      const p = quadPoly(model.s, model.r1, model.r2);
      candidates = [
        { error: "COND.RADICE_PARI", value: allReals },
        { error: "DISEQ.SECONDO_GRADO", value: polySet(p, "<=") },
        { error: "DISEQ.ESTREMI", value: polySet(p, ">") },
      ];
      break;
    }
    case "sqrtFrac": {
      const p = linearPoly(model.p, model.z);
      candidates = [
        { error: "COND.DENOMINATORE", value: polySet(p, ">=") },
        { error: "COND.RADICE_PARI", value: allBut(model.a) },
        ...linearSlips(model.p, model.z, ">=").map((item) => item && { ...item, value: without(item.value, model.a) }),
        { error: "DISEQ.ESTREMI", value: without(polySet(p, ">"), model.a) },
      ];
      break;
    }
    case "rootDen": {
      const r = model.radicand;
      const p = radicandPoly(r);
      const zeros = r.kind === "linear" ? [r.z] : [r.r1, r.r2];
      candidates = [
        { error: "COND.DENOMINATORE", value: polySet(p, ">=") },
        { error: "COND.RADICE_PARI", value: allBut(...zeros) },
        ...(r.kind === "linear" ? linearSlips(r.p, r.z, ">") : [{ error: "DISEQ.SECONDO_GRADO" as const, value: polySet(p, "<") }]),
      ];
      break;
    }
    case "sqrtOfFrac":
      candidates = [
        { error: "COND.DENOMINATORE", value: unite(fractionSign(model.a, model.b, true), real(points(num(model.b)))) },
        { error: "DISEQ.SEGNO_DENOMINATORE", value: rayOf(">=", model.a) },
        { error: "DISEQ.ESTREMI", value: fractionSign(model.a, model.b, false) },
        { error: "DISEQ.UNIONE_INTERSEZIONE", value: inter(rayOf(">=", model.a), rayOf(">", model.b)) },
      ];
      break;
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const d = (set: RealSet): string => `D = ${setToLatex(set)}`;
const latexOf = (p: UPoly): string => toLatex(polyExpr(p));

function stepsOf(model: Model): SolutionStep[] {
  const correct = correctOf(model);
  switch (model.shape) {
    case "frac": {
      const den = latexOf(upoly(-model.a, 1));
      return [
        step(`**Condizione.** C'è una frazione: il denominatore non deve annullarsi, $${den} \\ne 0$, cioè $x \\ne ${model.a}$ (il numero passa dall'altra parte cambiando segno).`),
        step("**Dominio.** Tutti i reali tranne quello. Il numeratore non conta.", d(correct)),
      ];
    }
    case "fracSquare": {
      const k = model.k;
      return [
        step(`**Condizione.** Il denominatore non deve annullarsi: $x^{2} - ${k * k} \\ne 0$. Gli zeri di $x^{2} - ${k * k} = (x - ${k})(x + ${k})$ sono **due**, $x = ${k}$ e $x = -${k}$: serve $x \\ne ${k}$ e $x \\ne -${k}$.`),
        step("**Dominio.** Tutti i reali tranne i due zeri del denominatore.", d(correct)),
      ];
    }
    case "sqrt": {
      const rad = toLatex(linearExpr(model.p, model.z));
      return [
        step(`**Condizione.** La radice è quadrata, di indice pari: il radicando deve essere maggiore o uguale a zero, $${rad} \\ge 0$.`),
        step(`**Risolvi.** ${model.p < 0 ? `Il coefficiente di $x$ è negativo: dividendo per $${model.p}$ il verso si inverte, e viene $x \\le ${model.z}$.` : `Viene $x \\ge ${model.z}$.`} Lo zero del radicando è incluso: lì la radice vale $0$.`),
        step("**Dominio.**", d(correct)),
      ];
    }
    case "sqrtQuad": {
      const p = quadPoly(model.s, model.r1, model.r2);
      const outside = model.s > 0;
      return [
        step(`**Condizione.** Radice quadrata: $${latexOf(p)} \\ge 0$.`),
        step(`**Risolvi.** Gli zeri del trinomio sono $${model.r1}$ e $${model.r2}$. ${outside ? "Il coefficiente di $x^2$ è positivo: il trinomio è positivo **fuori** dagli zeri." : "Il coefficiente di $x^2$ è negativo: il trinomio è positivo **tra** gli zeri."} Gli zeri sono inclusi (lì la radice vale $0$).`),
        step("**Dominio.**", d(correct)),
      ];
    }
    case "sqrtFrac": {
      const rad = toLatex(linearExpr(model.p, model.z));
      const ray = polySet(linearPoly(model.p, model.z), ">=");
      return [
        step(`**Condizioni.** C'è una radice quadrata, quindi $${rad} \\ge 0$; c'è una frazione, quindi $${latexOf(upoly(-model.a, 1))} \\ne 0$. Devono valere insieme.`),
        step(`**Risolvi.** La prima dà $${setToLatex(ray)}$${model.p < 0 ? " (il coefficiente di $x$ è negativo: il verso si inverte)" : ""}; la seconda $x \\ne ${model.a}$, e $${model.a}$ sta proprio in quell'intervallo.`),
        step(`**Dominio.** Gli $x$ della prima condizione, tranne $${model.a}$.`, d(correct)),
      ];
    }
    case "rootDen": {
      const p = radicandPoly(model.radicand);
      const r = model.radicand;
      const solve = r.kind === "linear"
        ? `$${latexOf(p)} > 0$ dà $x ${r.p > 0 ? ">" : "<"} ${r.z}$${r.p < 0 ? " (il coefficiente di $x$ è negativo: il verso si inverte)" : ""}.`
        : `Gli zeri di $${latexOf(p)}$ sono $${r.r1}$ e $${r.r2}$; ${r.s > 0 ? "il trinomio è positivo **fuori** dagli zeri" : "il trinomio è positivo **tra** gli zeri"}, esclusi.`;
      return [
        step(`**Condizioni.** La radice chiede $${latexOf(p)} \\ge 0$; sta al denominatore, quindi non deve valere zero: $${latexOf(p)} \\ne 0$. Insieme: radicando **strettamente** positivo, $${latexOf(p)} > 0$.`),
        step(`**Risolvi.** ${solve}`),
        step("**Dominio.**", d(correct)),
      ];
    }
    case "sqrtOfFrac": {
      const top = latexOf(upoly(-model.a, 1));
      const bottom = latexOf(upoly(-model.b, 1));
      return [
        step(`**Condizioni.** Sotto la radice c'è una frazione: deve esistere ($${bottom} \\ne 0$) ed essere maggiore o uguale a zero, $\\dfrac{${top}}{${bottom}} \\ge 0$. La disequazione fratta contiene già la prima condizione.`),
        step(`**Risolvi** con la tabella dei segni: il numeratore è positivo per $x > ${model.a}$ e nullo in $${model.a}$, il denominatore è positivo per $x > ${model.b}$ e nullo in $${model.b}$. La frazione è positiva dove hanno lo stesso segno; vale $0$ in $${model.a}$ (incluso) e non esiste in $${model.b}$ (escluso).`),
        step("**Dominio.**", d(correct)),
      ];
    }
  }
}

function hintsOf(model: Model): [string, string] {
  const first = "Il dominio naturale è l'insieme degli $x$ per cui la formula dà un numero reale. Quali pezzi della formula possono non esistere?";
  switch (model.shape) {
    case "frac":
    case "fracSquare":
      return [first, "C'è una frazione: scrivi denominatore $\\ne 0$ e trova **tutti** gli zeri del denominatore."];
    case "sqrt":
    case "sqrtQuad":
      return [first, "C'è una radice quadrata: scrivi radicando $\\ge 0$ e risolvi la disequazione."];
    case "sqrtFrac":
      return [first, "Ci sono una radice e una frazione: radicando $\\ge 0$ e denominatore $\\ne 0$, a sistema."];
    case "rootDen":
      return [first, "La radice sta al denominatore: deve esistere ($\\ge 0$) e non valere zero ($\\ne 0$). Insieme, che condizione dà?"];
    case "sqrtOfFrac":
      return [first, "Sotto la radice c'è una frazione: serve frazione $\\ge 0$, una disequazione fratta da risolvere con la tabella dei segni."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const correct = correctOf(model);
  return {
    prompt: `Trova il dominio naturale di $f(x) = ${toLatex(functionOf(model))}$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Gli zeri interi che contano nella formula (per i punti di prova). */
function specialPoints(model: Model): number[] {
  switch (model.shape) {
    case "frac":
      return [model.a, -model.a];
    case "fracSquare":
      return [model.k, -model.k];
    case "sqrt":
      return [model.z, -model.z];
    case "sqrtQuad":
      return [model.r1, model.r2];
    case "sqrtFrac":
      return [model.z, model.a];
    case "rootDen":
      return model.radicand.kind === "linear" ? [model.radicand.z] : [model.radicand.r1, model.radicand.r2];
    case "sqrtOfFrac":
      return [model.a, model.b];
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A02",
  lesson: "V1.M08.L02",
  title: "Dominio di una funzione",
  levels: [1, 2, 3],
  errors: [
    "COND.DENOMINATORE", "COND.RADICE_PARI", "CALC.SEGNO_TRASPORTO", "ALG.RADICE_DEL_QUADRATO", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO",
    "DISEQ.SECONDO_GRADO", "DISEQ.SEGNO_DENOMINATORE", "DISEQ.UNIONE_INTERSEZIONE",
  ],
  limits: { maxInteger: 12, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dalla formula del testo: in ogni punto di prova la funzione ha un valore reale se e solo se il punto sta nella risposta.
    const f = functionOf(model);
    const domain = answer.correct;
    return probePoints(domain, specialPoints(model).map((v) => Surd.from(v))).every((value) => (surdAt(f, "x", value) !== null) === inSet(domain, value));
  },
});
