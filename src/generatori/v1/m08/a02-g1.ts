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
// Livello 4 «TOL», cinque forme in cui la condizione che conta è nascosta:
//   - due radici, √(x − a)/√(x − b), √(x − a)·√(b − x)…: ogni radicando ha la sua condizione, non basta quella
//     sul prodotto o sul quoziente;
//   - (…)/(√(x + a) ± b): il denominatore si annulla dove √(x + a) = b, oppure mai se c'è +b;
//   - √(k² − x²)/(x − a), con a che a volte sta già fuori;
//   - una radice con sotto un quadrato, √((x − h)²), √(−(x − h)²), anche al denominatore: ℝ, un punto solo, ∅;
//   - ∛(x − a) sopra e una radice quadrata sotto: la radice cubica non chiede niente.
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
// Solo al livello 4:
//   COND.SOLUZIONI_ESTRANEE    √(x + a) = −b elevata al quadrato: si toglie un valore che non annulla niente;
//   DISEQ.ZERO_DOPPIO          (x − h)² trattato come se cambiasse segno in h;
//   ALG.RADICE_DISPARI         la condizione radicando ≥ 0 messa anche alla radice cubica.

import { defineGenerator, TOL_WRONG, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upoly, type UPoly } from "../../../motore/algebra/upoly";
import { add, div, mul, num, root, sqrt, sub, toLatex, type Expr } from "../../../motore/expr";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, emptySet, points, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { allBut, definedAt, fractionSign, inter, linearPoly, polyExpr, quadPoly, unite, without } from "../../comuni/domains";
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

const radicandPoly = (r: Radicand): UPoly => (r.kind === "linear" ? linearPoly(r.p, r.z) : quadPoly(r.s, r.r1, r.r2));
/** Un polinomio di primo grado scritto come sul quaderno: 6 − 2x, non −2x + 6. */
const linearExpr = (p: number, z: number): Expr => inside(p, -p * z);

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
        { error: "COND.DENOMINATORE", value: unite(fractionSign(model.a, model.b, true), points(num(model.b))) },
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un radicando di primo grado p·(x − z). */
interface Linear {
  readonly p: number;
  readonly z: number;
}

type TolModel =
  /** √A e √B: quoziente, prodotto o somma. */
  | { readonly shape: "twoRoots"; readonly how: "quotient" | "product" | "sum"; readonly first: Linear; readonly second: Linear }
  /** (x + t)/(√(x − z) − b) oppure (x + t)/(√(x − z) + b), con b > 0; t = null: numeratore 1. */
  | { readonly shape: "rootMinus"; readonly z: number; readonly b: number; readonly sign: 1 | -1; readonly t: number | null }
  /** √(s(x² − k²))/(x − a). */
  | { readonly shape: "squareHole"; readonly s: 1 | -1; readonly k: number; readonly a: number }
  /** √(s(x − h)²), o il suo reciproco. */
  | { readonly shape: "perfectSquare"; readonly s: 1 | -1; readonly h: number; readonly below: boolean }
  /** ∛(x − a)/√(p(x − z)). */
  | { readonly shape: "cubeRoot"; readonly a: number; readonly under: Linear };

function drawLevel4(rng: Rng_, shape: TolModel["shape"]): TolModel {
  const linearOf = (): Linear => ({ p: rng.pick([1, 1, -1, 2, -2, 3, -3]), z: rng.intExcept(-7, 7) });
  switch (shape) {
    case "twoRoots":
      return { shape, how: rng.pick(["quotient", "quotient", "product", "sum"] as const), first: linearOf(), second: linearOf() };
    case "rootMinus":
      return { shape, z: rng.intExcept(-8, 8), b: rng.int(1, 4), sign: rng.pick([1, -1, -1] as const), t: rng.pick([null, rng.intExcept(-6, 6)]) };
    case "squareHole":
      return { shape, s: rng.pick([1, -1, -1] as const), k: rng.int(1, 7), a: rng.intExcept(-9, 9) };
    case "perfectSquare":
      return { shape, s: rng.pick([1, 1, -1] as const), h: rng.intExcept(-9, 9), below: rng.bool() };
    case "cubeRoot":
      return { shape, a: rng.intExcept(-7, 7), under: linearOf() };
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const shape = rng.pick(["twoRoots", "twoRoots", "twoRoots", "rootMinus", "rootMinus", "rootMinus", "squareHole", "squareHole", "perfectSquare", "cubeRoot", "cubeRoot"] as const);
  // Con due radici i radicandi sono spesso incompatibili: il dominio vuoto si tiene una volta su dieci.
  const empty = rng.bool(0.1);
  for (;;) {
    const model = drawLevel4(rng, shape);
    if (shape === "twoRoots" && (tolDomain(model).pieces.length === 0) !== empty) continue;
    if (tolClean(model) && tolWrongSets(model).length >= TOL_WRONG) return model;
  }
}

function tolClean(model: TolModel): boolean {
  switch (model.shape) {
    case "twoRoots":
      return model.first.z !== model.second.z && !(model.how !== "quotient" && model.first.p === model.second.p);
    case "rootMinus":
      // I valori esclusi restano piccoli, e il numeratore non si annulla insieme al denominatore.
      return Math.max(Math.abs(model.z + model.b ** 2), Math.abs(-model.z + model.b ** 2)) <= 12 && (model.t === null || -model.t !== model.z + model.b ** 2);
    case "squareHole":
      return Math.abs(model.a) !== model.k;
    case "perfectSquare":
      return true;
    case "cubeRoot":
      return model.a !== model.under.z;
  }
}

const linOf = ({ p, z }: Linear): UPoly => linearPoly(p, z);
const linText = ({ p, z }: Linear): Expr => linearExpr(p, z);
const xPlus = (n: number): Expr => polyExpr(upoly(n, 1));
const squarePoly = (s: number, h: number): UPoly => quadPoly(s, h, h);

function tolFunction(model: TolModel): Expr {
  switch (model.shape) {
    case "twoRoots": {
      const [f, g] = [sqrt(linText(model.first)), sqrt(linText(model.second))];
      return model.how === "quotient" ? div(f, g) : model.how === "product" ? mul(f, g) : add(f, g);
    }
    case "rootMinus": {
      const f = sqrt(xPlus(-model.z));
      return div(model.t === null ? num(1) : xPlus(model.t), model.sign === 1 ? add(f, num(model.b)) : sub(f, num(model.b)));
    }
    case "squareHole":
      return div(sqrt(model.s === 1 ? upolyToExpr(upoly(-model.k * model.k, 0, 1)) : sub(num(model.k * model.k), upolyToExpr(upoly(0, 0, 1)))), xPlus(-model.a));
    case "perfectSquare": {
      const f = sqrt(upolyToExpr(squarePoly(model.s, model.h)));
      return model.below ? div(1, f) : f;
    }
    case "cubeRoot":
      return div(root(3, xPlus(-model.a)), sqrt(linText(model.under)));
  }
}

function tolDomain(model: TolModel): RealSet {
  switch (model.shape) {
    case "twoRoots":
      return inter(polySet(linOf(model.first), ">="), polySet(linOf(model.second), model.how === "quotient" ? ">" : ">="));
    case "rootMinus":
      return model.sign === 1 ? rayOf(">=", model.z) : without(rayOf(">=", model.z), model.z + model.b ** 2);
    case "squareHole":
      return without(polySet(quadPoly(model.s, -model.k, model.k), ">="), model.a);
    case "perfectSquare":
      return model.s === 1 ? (model.below ? allBut(model.h) : allReals) : model.below ? emptySet : (points(num(model.h)) as RealSet);
    case "cubeRoot":
      return polySet(linOf(model.under), ">");
  }
}

function tolWrongSets(model: TolModel): ExpectedWrong<SolutionSet>[] {
  let candidates: WrongCandidate<RealSet>[];
  switch (model.shape) {
    case "twoRoots": {
      const { how, first, second } = model;
      const strict = how === "quotient" ? ">" : ">=";
      const [A, B] = [polySet(linOf(first), ">="), polySet(linOf(second), strict)];
      const swapSign = ({ p, z }: Linear): Linear => ({ p, z: -z });
      // Il segno del solo quoziente (o prodotto): concordi, anche tutti e due negativi.
      const together = unite(inter(A, B), inter(polySet(linOf(first), "<="), polySet(linOf(second), how === "quotient" ? "<" : "<=")));
      candidates = [
        how === "sum" ? null : { error: "COND.RADICE_PARI", value: together },
        how === "quotient" ? { error: "COND.DENOMINATORE", value: inter(A, polySet(linOf(second), ">=")) } : { error: "DISEQ.ESTREMI", value: inter(polySet(linOf(first), ">"), polySet(linOf(second), ">")) },
        second.p < 0 ? { error: "DISEQ.VERSO_NON_INVERTITO", value: inter(A, rayOf(strict, second.z)) } : first.p < 0 ? { error: "DISEQ.VERSO_NON_INVERTITO", value: inter(rayOf(">=", first.z), B) } : null,
        { error: "DISEQ.UNIONE_INTERSEZIONE", value: unite(A, B) },
        // La condizione su un radicando dimenticata.
        { error: "COND.RADICE_PARI", value: how === "quotient" ? without(A, second.z) : A },
        { error: "COND.RADICE_PARI", value: B },
        { error: "CALC.SEGNO_TRASPORTO", value: inter(polySet(linOf(swapSign(first)), ">="), polySet(linOf(swapSign(second)), strict)) },
      ];
      break;
    }
    case "rootMinus": {
      const { z, b, sign } = model;
      const zero = z + b * b;
      candidates = sign === 1
        ? [
            { error: "COND.SOLUZIONI_ESTRANEE", value: without(rayOf(">=", z), zero) },
            { error: "COND.RADICE_PARI", value: allReals },
            { error: "DISEQ.ESTREMI", value: rayOf(">", z) },
            { error: "CALC.SEGNO_TRASPORTO", value: rayOf(">=", -z) },
          ]
        : [
            { error: "COND.DENOMINATORE", value: rayOf(">=", z) },
            { error: "COND.RADICE_PARI", value: allBut(zero) },
            // Il denominatore preso maggiore di zero, come se stesse sotto una radice.
            { error: "DISEQ.ESTREMI", value: rayOf(">", zero) },
            { error: "CALC.SEGNO_TRASPORTO", value: without(rayOf(">=", -z), -z + b * b) },
          ];
      break;
    }
    case "squareHole": {
      const { s, k, a } = model;
      const p = quadPoly(s, -k, k);
      candidates = [
        { error: "COND.DENOMINATORE", value: polySet(p, ">=") },
        { error: "DISEQ.SECONDO_GRADO", value: without(polySet(p, "<="), a) },
        // Da x² ≤ k² solo x ≤ k; da x² ≥ k² solo x ≥ k.
        { error: "ALG.RADICE_DEL_QUADRATO", value: without(rayOf(s === 1 ? ">=" : "<=", k), a) },
        { error: "DISEQ.ESTREMI", value: without(polySet(p, ">"), a) },
        { error: "COND.RADICE_PARI", value: allBut(a) },
      ];
      break;
    }
    case "perfectSquare": {
      const { s, h, below } = model;
      const single = points(num(h)) as RealSet;
      const ray = rayOf(below ? ">" : ">=", h);
      const correctWithout = allBut(h);
      candidates = s === 1
        ? below
          ? [
              // √((x − h)²) = x − h, e poi x − h > 0.
              { error: "ALG.RADICE_DEL_QUADRATO", value: ray },
              { error: "COND.DENOMINATORE", value: allReals },
              { error: "CALC.SEGNO_TRASPORTO", value: allBut(-h) },
              { error: "DISEQ.ZERO_DOPPIO", value: rayOf("<", h) },
            ]
          : [
              { error: "ALG.RADICE_DEL_QUADRATO", value: ray },
              { error: "DISEQ.ESTREMI", value: correctWithout },
              { error: "DISEQ.ZERO_DOPPIO", value: rayOf("<=", h) },
              { error: "DISEQ.SECONDO_GRADO", value: single },
            ]
        : below
          ? [
              { error: "COND.DENOMINATORE", value: single },
              { error: "COND.RADICE_PARI", value: correctWithout },
              { error: "DISEQ.ZERO_DOPPIO", value: rayOf("<", h) },
              { error: "ALG.RADICE_DEL_QUADRATO", value: ray },
            ]
          : [
              { error: "DISEQ.ESTREMI", value: emptySet },
              { error: "COND.RADICE_PARI", value: allReals },
              { error: "DISEQ.ZERO_DOPPIO", value: rayOf("<=", h) },
              { error: "CALC.SEGNO_TRASPORTO", value: points(num(-h)) as RealSet },
            ];
      break;
    }
    case "cubeRoot": {
      const { a, under } = model;
      const B = polySet(linOf(under), ">");
      candidates = [
        { error: "ALG.RADICE_DISPARI", value: inter(rayOf(">=", a), B) },
        { error: "COND.DENOMINATORE", value: polySet(linOf(under), ">=") },
        ...linearSlips(under.p, under.z, ">").reverse(),
        { error: "COND.RADICE_PARI", value: allBut(under.z) },
      ];
      break;
    }
  }
  // Un insieme vuoto che nasce da due condizioni incompatibili si riconosce subito: si tiene solo dove è una risposta credibile.
  const credible = candidates.filter((item) => model.shape === "perfectSquare" || model.shape === "twoRoots" || !item || item.value.pieces.length > 0);
  return distinctWrongSets(tolDomain(model), credible).slice(0, TOL_WRONG);
}

/** «$x - 3 \\ge 0$, cioè $x \\ge 3$», con il verso invertito se serve. */
function linearCondition({ p, z }: Linear, strict: boolean): string {
  const [up, down] = strict ? [">", "<"] : ["\\ge", "\\le"];
  return `$${toLatex(linearExpr(p, z))} ${up} 0$, cioè $x ${p > 0 ? up : down} ${z}$${p < 0 ? " (il coefficiente di $x$ è negativo: il verso si inverte)" : ""}`;
}

function tolSteps(model: TolModel): SolutionStep[] {
  const solution = tolDomain(model);
  const end = d(solution);
  switch (model.shape) {
    case "twoRoots": {
      const { how, first, second } = model;
      const both = how === "quotient" ? "della frazione" : how === "product" ? "del prodotto" : "della somma";
      return [
        step(`**Una condizione per ogni radice.** Ogni radicando deve andare bene da solo: guardare il segno ${both} non basta, perché con due radicandi negativi nessuna delle due radici esiste.`),
        step(`**Prima radice.** ${linearCondition(first, false)}.`),
        step(`**Seconda radice.** ${linearCondition(second, how === "quotient")}.${how === "quotient" ? " Sta al denominatore, quindi il segno è stretto." : ""}`),
        step("**Dominio.** Le condizioni devono valere insieme: si prende la parte comune.", end),
      ];
    }
    case "rootMinus": {
      const { z, b, sign } = model;
      const rad = toLatex(xPlus(-z));
      return [
        step(`**La radice.** ${linearCondition({ p: 1, z }, false)}.`),
        sign === 1
          ? step(`**Il denominatore.** $\\sqrt{${rad}} + ${b} = 0$ vorrebbe dire $\\sqrt{${rad}} = -${b}$: impossibile, perché una radice quadrata non è mai negativa. Il denominatore vale sempre almeno $${b}$ e non toglie niente (elevando al quadrato verrebbe $x = ${z + b * b}$, una soluzione estranea).`)
          : step(`**Il denominatore** si annulla per $\\sqrt{${rad}} = ${b}$. I due membri sono positivi: elevando al quadrato, $${rad} = ${b * b}$, cioè $x = ${z + b * b}$. Questo valore si toglie; gli altri, anche quelli in cui il denominatore è negativo, vanno bene.`),
        step(`**Dominio.** ${sign === 1 ? "Resta solo la condizione della radice." : `Gli $x$ della prima condizione, tranne $${z + b * b}$.`}`, end),
      ];
    }
    case "squareHole": {
      const { s, k, a } = model;
      const inside = s === 1 ? Math.abs(a) > k : Math.abs(a) < k;
      const solved = polySet(quadPoly(s, -k, k), ">=");
      return [
        step(`**La radice.** $${s === 1 ? `x^2 - ${k * k}` : `${k * k} - x^2`} \\ge 0$, cioè $x^2 ${s === 1 ? "\\ge" : "\\le"} ${k * k}$. Gli zeri sono $-${k}$ e $${k}$, e la condizione vale **${s === 1 ? "fuori" : "tra"}** gli zeri, compresi:`, setToLatex(solved)),
        step(`**Il denominatore.** $${toLatex(xPlus(-a))} \\ne 0$, cioè $x \\ne ${a}$. ${inside ? `Il numero $${a}$ sta nell'insieme trovato: va tolto.` : `Il numero $${a}$ non sta nell'insieme trovato: non c'è niente da togliere.`}`),
        // Con tre pezzi la formula non sta in una riga del telefono: nel testo va a capo da sola.
        solution.pieces.length > 2 ? step(`**Dominio.** $${end}$.`) : step("**Dominio.**", end),
      ];
    }
    case "perfectSquare": {
      const { s, h, below } = model;
      const poly = toLatex(upolyToExpr(squarePoly(s, h)));
      const square = `${s === -1 ? "-" : ""}\\left(${toLatex(xPlus(-h))}\\right)^2`;
      const sign = s === 1
        ? `Un quadrato non è mai negativo: vale $0$ per $x = ${h}$ ed è positivo per ogni altro $x$.`
        : `Un quadrato con il meno davanti non è mai positivo: vale $0$ per $x = ${h}$ ed è negativo per ogni altro $x$.`;
      const need = below ? "La radice sta al denominatore: il radicando deve essere **strettamente** positivo." : "Il radicando deve essere maggiore o uguale a zero.";
      const last = s === 1
        ? below ? `Va bene ogni $x$ diverso da $${h}$, anche a sinistra di $${h}$.` : "Va bene ogni $x$."
        : below ? "Nessun $x$ va bene: la formula non dà mai un numero reale." : `Va bene solo $x = ${h}$.`;
      return [
        step(`**Il radicando** è un quadrato${s === -1 ? " con il segno cambiato" : ""}:`, `${poly} = ${square}`),
        step(`**Il suo segno.** ${sign}`),
        step(`**Dominio.** ${need} ${last}`, end),
      ];
    }
    case "cubeRoot": {
      const { under } = model;
      return [
        step("**La radice cubica** ha indice dispari: esiste per ogni radicando, anche negativo. Non dà condizioni."),
        step(`**La radice quadrata al denominatore** chiede un radicando strettamente positivo: ${linearCondition(under, true)}.`),
        step("**Dominio.** Resta solo la seconda condizione.", end),
      ];
    }
  }
}

function tolHints(model: TolModel): [string, string] {
  const first = "Il dominio naturale è l'insieme degli $x$ per cui **ogni** pezzo della formula esiste. Quali pezzi possono non esistere?";
  switch (model.shape) {
    case "twoRoots":
      return [first, "Le radici sono due: scrivi una condizione per ciascuna e mettile a sistema."];
    case "rootMinus":
      return [first, "Oltre alla radice c'è un denominatore: per quali $x$ vale zero? Può succedere davvero?"];
    case "squareHole":
      return [first, "Risolvi la condizione sulla radice, poi controlla se lo zero del denominatore sta in quell'insieme."];
    case "perfectSquare":
      return [first, "Il radicando è un trinomio con $\\Delta = 0$: scrivilo come un quadrato e guarda il suo segno."];
    case "cubeRoot":
      return [first, "Le due radici hanno indici diversi: quale delle due mette una condizione sul radicando?"];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({
  prompt: `Il dominio naturale di $f(x) = ${toLatex(tolFunction(model))}$ è:`,
  answer: { kind: "set", variable: "x", correct: tolDomain(model), wrong: tolWrongSets(model) },
  steps: tolSteps(model),
  hints: tolHints(model),
});

/** I punti di prova del livello 4: gli zeri dei pezzi, e il valore che annulla il denominatore. */
function tolPoints(model: TolModel): number[] {
  switch (model.shape) {
    case "twoRoots":
      return [model.first.z, model.second.z];
    case "rootMinus":
      return [model.z, model.z + model.b ** 2];
    case "squareHole":
      return [model.k, -model.k, model.a];
    case "perfectSquare":
      return [model.h, -model.h];
    case "cubeRoot":
      return [model.a, model.under.z];
  }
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
  levels: [1, 2, 3, 4],
  errors: [
    "COND.DENOMINATORE", "COND.RADICE_PARI", "CALC.SEGNO_TRASPORTO", "ALG.RADICE_DEL_QUADRATO", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO",
    "DISEQ.SECONDO_GRADO", "DISEQ.SEGNO_DENOMINATORE", "DISEQ.UNIONE_INTERSEZIONE",
    "COND.SOLUZIONI_ESTRANEE", "DISEQ.ZERO_DOPPIO", "ALG.RADICE_DISPARI",
  ],
  limits: { maxInteger: 12, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    if (exercise.level === 4) {
      const model = buildLevel4(rng);
      const formula = tolFunction(model);
      const set = answer.correct;
      return probePoints(set, tolPoints(model).map((v) => Surd.from(v))).every((value) => definedAt(formula, "x", value) === inSet(set, value));
    }
    const model = buildModel(exercise.level, rng);
    // Dalla formula del testo: in ogni punto di prova la funzione ha un valore reale se e solo se il punto sta nella risposta.
    const f = functionOf(model);
    const domain = answer.correct;
    return probePoints(domain, specialPoints(model).map((v) => Surd.from(v))).every((value) => (surdAt(f, "x", value) !== null) === inSet(domain, value));
  },
});
