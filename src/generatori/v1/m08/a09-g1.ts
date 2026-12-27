// V1.M08.A09.g1 — Equazioni e disequazioni lette sui grafici: f(x) ⋛ g(x) con le intersezioni dei
// grafici, e i valori di k per cui f(x) = k ha due, una o nessuna soluzione (risposta: insieme).
//
// Costruzione all'indietro. Disequazioni: si scelgono prima le ascisse r₁ < r₂ delle intersezioni, poi
// la retta che passa per i due punti della parabola y = x² (y = (r₁ + r₂)x − r₁r₂), oppure l'iperbole
// y = m²/x e la retta y = x (intersezioni in ±m). La soluzione si legge da sopra e sotto, come nella
// lezione V1.M08.L09. Parametro: si sceglie il vertice (h; v) di (x − h)² + v (o di |x − h| + v, o della
// parabola rovesciata); la retta y = k incontra il grafico due volte, una o nessuna secondo k e v.
//
// Livello 1: x² ⋛ retta per due punti della parabola.
// Livello 2: lo stesso; i k per cui x² + bx + c = k ha due soluzioni (vertice da trovare).
// Livello 3: m²/x ⋛ x (la funzione non esiste in 0); k con due o nessuna soluzione per la parabola
//            rovesciata o per il valore assoluto.
// Livello 4 «TOL», quante soluzioni ha un'equazione, e quali (o tra quali interi), guardando due grafici:
//   - xⁿ = c − mx, anche scritta xⁿ + mx − c = 0: non si sa risolvere. Con n dispari una curva sale e l'altra scende (una
//     soluzione); con n pari e c > 0 la retta passa sopra il punto più basso della curva (due, di segno opposto);
//   - x³ = 4x, x⁴ = 8x…: due potenze, con lo zero che si perde dividendo;
//   - s√x = x + p: elevando al quadrato compare un'intersezione che non c'è;
//   - a|x − h| = mx + q: la «V» e una retta, che può tagliare un ramo solo, anche parallela all'altro;
//   - |x − h| = x + k (o k − x): per quali k ha una soluzione, o nessuna (risposta: insieme).
//
// Errori tipici, rifatti sui numeri:
//   FUNZ.ORDINATA_SOLUZIONE    gli estremi presi dalle ordinate dei punti di intersezione;
//   DISEQ.SECONDO_GRADO        «sopra» e «sotto» scambiati (dentro e fuori dalle intersezioni);
//   DISEQ.ESTREMI              le ascisse delle intersezioni incluse con < e >, escluse con ≤ e ≥
//                              (per k: k ≥ v al posto di k > v);
//   DISEQ.SEGNO_DENOMINATORE   m²/x > x moltiplicato per x senza guardarne il segno: m² > x²;
//   LOG.COPPIA_ORDINATA        per k, l'ascissa h del vertice al posto dell'ordinata v.
// Solo al livello 4:
//   ALG.DIVISIONE_PER_INCOGNITA  x³ = 4x divisa per x: lo zero perso;
//   ALG.RADICE_DEL_QUADRATO      da x² = 4 solo x = 2;
//   ALG.RADICE_DISPARI           da x³ = 8 anche x = −2; xⁿ con n dispari disegnata come una parabola;
//   CALC.PORTARE_FUORI           da x² = 9 si scrive x = ±9;
//   COND.SOLUZIONI_ESTRANEE      tenute anche le soluzioni nate dal quadrato, o da un ramo della «V» che lì non c'è;
//   ALG.INCOGNITA_AUSILIARIA     i valori di √x dati come valori di x;
//   ALG.SOMMA_PRODOTTO           i segni delle soluzioni dell'equazione in √x scambiati;
//   CALC.PROPRIETA_POTENZE       da √x = 3 si scrive x = 6;
//   ALG.VALORE_ASSOLUTO_CASO, ALG.ZERO_PER_X, CALC.MENO_PARENTESI  nei due rami del valore assoluto;
//   CALC.SEGNO_TRASPORTO         la retta letta con il segno di c, o di k, sbagliato;
//   LOG.DA_UN_ESEMPIO            di xⁿ con n pari si guarda solo la parte x > 0, dove sale;
//   LOG.DATI_INSUFFICIENTI       «non si sa risolvere, quindi non si può dire».

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { exprToUPoly, upolyToExpr } from "../../../motore/algebra/expand";
import { upoly } from "../../../motore/algebra/upoly";
import { abs, add, div, evaluate, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, atLeast, atMost, closed, emptySet, greaterThan, interval, lessThan, open, points, realSet, setToInequalityLatex, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { countedOption } from "../../comuni/counted";
import { step, surdAt } from "../../comuni/equations";
import { agreesEverywhere, inSet, isStrict, probePoints, RELATIONS, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
import { missingData, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M08.A09.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

type Count = 2 | 1 | 0;

type Model =
  /** x² ⋛ (r₁ + r₂)x − r₁r₂. */
  | { readonly task: "parabola"; readonly r1: number; readonly r2: number; readonly rel: SignRelation }
  /** m²/x ⋛ x. */
  | { readonly task: "hyperbola"; readonly m: number; readonly rel: SignRelation }
  /** I k per cui f(x) = k ha `count` soluzioni; f = s(x − h)² + v (scritta sviluppata) o s|x − h| + v. */
  | { readonly task: "parameter"; readonly shape: "square" | "abs"; readonly s: 1 | -1; readonly h: number; readonly v: number; readonly count: Count };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function parabolaModel(rng: Rng_): Model {
  for (;;) {
    const [r1, r2] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 2).sort((a, b) => a - b) as [number, number];
    // Le ordinate devono essere diverse dalle ascisse (altrimenti l'errore sulle ordinate non si vede).
    if (r1 * r1 === r1 || r2 * r2 === r2) continue;
    return { task: "parabola", r1, r2, rel: rng.pick(RELATIONS) };
  }
}

function parameterModel(rng: Rng_, level: number): Model {
  for (;;) {
    const shape = level === 2 ? "square" : rng.pick(["square", "abs"] as const);
    const s: 1 | -1 = level === 2 ? 1 : rng.bool() ? 1 : -1;
    const h = rng.intExcept(-4, 4, [0]);
    const v = rng.intExcept(-6, 6, [0]);
    if (h === v) continue;
    const count: Count = level === 2 ? 2 : rng.pick([2, 2, 0] as const);
    return { task: "parameter", shape, s, h, v, count };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    let model: Model;
    if (level === 1) model = parabolaModel(rng);
    else if (level === 2) model = rng.bool(0.55) ? parabolaModel(rng) : parameterModel(rng, 2);
    else model = rng.bool() ? { task: "hyperbola", m: rng.int(1, 6), rel: rng.pick(RELATIONS) } : parameterModel(rng, 3);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── le due funzioni del testo ─────────────────────────────

function sides(model: Model): [Expr, Expr] {
  switch (model.task) {
    case "parabola":
      return [pow(x, 2), upolyToExpr(upoly(-model.r1 * model.r2, model.r1 + model.r2))];
    case "hyperbola":
      return [div(model.m * model.m, x), x];
    case "parameter":
      return [functionOf(model), sym("k")];
  }
}

function functionOf(model: Model & { task: "parameter" }): Expr {
  if (model.shape === "square") return upolyToExpr(upoly(model.s * model.h * model.h + model.v, -2 * model.s * model.h, model.s));
  const inner = model.h > 0 ? sub(x, num(model.h)) : add(x, num(-model.h));
  const body = model.s > 0 ? abs(inner) : neg(abs(inner));
  return model.v > 0 ? add(body, num(model.v)) : sub(body, num(-model.v));
}

// ───────────────────────────── soluzioni ─────────────────────────────

const real = (set: SolutionSet): RealSet => set as RealSet;
const above = (rel: SignRelation): boolean => rel === ">" || rel === ">=";

/** Dentro (a; b) o fuori, con gli estremi inclusi o no. */
function between(a: number, b: number, inside: boolean, withEnds: boolean): RealSet {
  if (inside) return withEnds ? closed(num(a), num(b)) : open(num(a), num(b));
  return realSet(interval("-inf", num(a), false, withEnds), interval(num(b), "+inf", withEnds, false));
}

/** m²/x ⋛ x: sopra per x < −m e per 0 < x < m; lo zero mai incluso. */
function hyperbolaSet(m: number, rel: SignRelation, swapped = false): RealSet {
  const up = above(rel) !== swapped;
  const ends = !isStrict(rel);
  return up
    ? realSet(interval("-inf", num(-m), false, ends), interval(num(0), num(m), false, ends))
    : realSet(interval(num(-m), num(0), ends, false), interval(num(m), "+inf", ends, false));
}

/** I k per cui la retta y = k incontra il grafico `count` volte, con il valore estremo w e l'apertura s. */
function kSet(count: Count, w: number, s: number, strictEnd = true): RealSet {
  switch (count) {
    case 2:
      return s > 0 ? (strictEnd ? open(num(w), "+inf") : closed(num(w), "+inf")) : strictEnd ? open("-inf", num(w)) : closed("-inf", num(w));
    case 1:
      return real(points(num(w)));
    case 0:
      return s > 0 ? (strictEnd ? open("-inf", num(w)) : closed("-inf", num(w))) : strictEnd ? open(num(w), "+inf") : closed(num(w), "+inf");
  }
}

function correctOf(model: Model): RealSet {
  switch (model.task) {
    case "parabola":
      // La parabola sta sopra la retta fuori dalle intersezioni.
      return between(model.r1, model.r2, !above(model.rel), !isStrict(model.rel));
    case "hyperbola":
      return hyperbolaSet(model.m, model.rel);
    case "parameter":
      return kSet(model.count, model.v, model.s);
  }
}

function wrongAnswers(model: Model) {
  const correct = correctOf(model);
  let candidates: WrongCandidate<RealSet>[];
  switch (model.task) {
    case "parabola": {
      const { r1, r2, rel } = model;
      const [y1, y2] = [r1 * r1, r2 * r2].sort((a, b) => a - b) as [number, number];
      candidates = [
        y1 === y2 ? null : { error: "FUNZ.ORDINATA_SOLUZIONE", value: between(y1, y2, !above(rel), !isStrict(rel)) },
        { error: "DISEQ.SECONDO_GRADO", value: between(r1, r2, above(rel), !isStrict(rel)) },
        { error: "DISEQ.ESTREMI", value: between(r1, r2, !above(rel), isStrict(rel)) },
      ];
      break;
    }
    case "hyperbola": {
      const { m, rel } = model;
      const ends = !isStrict(rel);
      // m² ⋛ x² (moltiplicato per x senza guardarne il segno): tra −m e m sopra, fuori sotto.
      const multiplied = above(rel) ? between(-m, m, true, ends) : between(-m, m, false, ends);
      const flipEnds = hyperbolaSet(m, isStrict(rel) ? (rel === ">" ? ">=" : "<=") : rel === ">=" ? ">" : "<");
      candidates = [
        { error: "DISEQ.SEGNO_DENOMINATORE", value: multiplied },
        { error: "DISEQ.SECONDO_GRADO", value: hyperbolaSet(m, rel, true) },
        { error: "DISEQ.ESTREMI", value: flipEnds },
      ];
      break;
    }
    case "parameter": {
      const { count, v, h, s } = model;
      candidates = [
        { error: "LOG.COPPIA_ORDINATA", value: kSet(count, h, s), note: "La retta $y = k$ è orizzontale: conta a che **altezza** sta rispetto al vertice, cioè l'ordinata del vertice, non la sua ascissa." },
        count === 1 ? null : { error: "DISEQ.ESTREMI", value: kSet(count, v, s, false) },
        // «Due» e «nessuna» scambiati: la parte sopra e quella sotto il vertice confuse.
        count === 1 ? null : { error: "DISEQ.SECONDO_GRADO", value: kSet(count === 2 ? 0 : 2, v, s) },
      ];
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const countWords: Readonly<Record<Count, string>> = { 2: "due soluzioni", 1: "una sola soluzione", 0: "nessuna soluzione" };

function stepsOf(model: Model): SolutionStep[] {
  const correct = correctOf(model);
  const [left, right] = sides(model);
  switch (model.task) {
    case "parabola": {
      const { r1, r2, rel } = model;
      return [
        step(`**I grafici.** $y = x^2$ è la parabola nota; $y = ${toLatex(right)}$ è una retta.`),
        step(`**Le intersezioni.** $x^2 = ${toLatex(right)}$ per $x = ${r1}$ e $x = ${r2}$: infatti $(${r1})^2 = ${r1 * r1}$ e la retta vale $${r1 * r1}$ in $${r1}$; $(${r2})^2 = ${r2 * r2}$ e la retta vale $${r2 * r2}$ in $${r2}$. I punti sono $(${r1};\\ ${r1 * r1})$ e $(${r2};\\ ${r2 * r2})$: le soluzioni sono le loro **ascisse**.`),
        step(`**Sopra o sotto.** Fuori dalle due ascisse la parabola sta sopra la retta, tra le due sotto. Il verso $${REL_LATEX[rel]}$ chiede dove la parabola sta ${above(rel) ? "sopra" : "sotto"}; ${isStrict(rel) ? "le ascisse delle intersezioni non entrano" : "le ascisse delle intersezioni entrano"}.`, `S = ${setToLatex(correct)}`),
      ];
    }
    case "hyperbola": {
      const { m, rel } = model;
      return [
        step(`**I grafici.** L'iperbole $y = ${toLatex(left)}$, definita per $x \\ne 0$, e la retta $y = x$.`),
        step(`**Le intersezioni.** $${toLatex(left)} = x$ dà $x^2 = ${m * m}$, con $x \\ne 0$: $x = -${m}$ oppure $x = ${m}$.`),
        step(`**Sopra o sotto.** Il ramo di sinistra sta sopra la retta per $x < -${m}$ e sotto tra $-${m}$ e $0$; il ramo di destra sta sopra tra $0$ e $${m}$ e sotto per $x > ${m}$. In $x = 0$ l'iperbole non esiste: lo zero non entra mai.`, `S = ${setToLatex(correct)}`),
      ];
    }
    case "parameter": {
      const { shape, s, h, v, count } = model;
      const f = toLatex(left);
      const form = shape === "square" ? `${s < 0 ? "-" : ""}\\left(x ${h > 0 ? "-" : "+"} ${Math.abs(h)}\\right)^2 ${v > 0 ? "+" : "-"} ${Math.abs(v)}` : f;
      const what = shape === "square" ? (s > 0 ? "una parabola aperta verso l'alto" : "una parabola aperta verso il basso") : s > 0 ? "una «V»" : "una «V» rovesciata";
      return [
        step(`**Il grafico.** ${shape === "square" ? `$${f} = ${form}$: è` : `$y = ${f}$ è`} ${what} con il vertice in $(${h};\\ ${v})$.`),
        step(`**La retta $y = k$.** ${s > 0 ? `Sotto il vertice ($k < ${v}$) non incontra il grafico; per $k = ${v}$ lo tocca solo nel vertice; sopra ($k > ${v}$) lo taglia in due punti.` : `Sopra il vertice ($k > ${v}$) non incontra il grafico; per $k = ${v}$ lo tocca solo nel vertice; sotto ($k < ${v}$) lo taglia in due punti.`} Conta l'**ordinata** del vertice, $${v}$, non l'ascissa.`),
        step(`**Risposta.** ${countWords[count][0]?.toUpperCase()}${countWords[count].slice(1)} per:`, `k \\in ${setToLatex(correct)}`),
      ];
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  const [left, right] = sides(model);
  const correct = correctOf(model);
  if (model.task === "parameter") {
    return {
      prompt: `Per quali valori di $k$ l'equazione $${toLatex(left)} = k$ ha ${countWords[model.count]}? Ragiona sul grafico di $y = ${toLatex(left)}$ e sulla retta $y = k$.`,
      answer: { kind: "set", variable: "k", correct, wrong: wrongAnswers(model) },
      steps: stepsOf(model),
      hints: [
        "Le soluzioni di $f(x) = k$ sono le intersezioni del grafico con la retta orizzontale $y = k$. Che grafico è, e dove ha il vertice?",
        "Trova il vertice (completando il quadrato, o dal valore assoluto). Poi alza e abbassa la retta $y = k$ e conta le intersezioni.",
      ],
    };
  }
  return {
    prompt: `Risolvi la disequazione $${toLatex(left)} ${REL_LATEX[model.rel]} ${toLatex(right)}$ ragionando sui grafici delle due funzioni.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model) },
    steps: stepsOf(model),
    hints: [
      "Disegna i due grafici: le soluzioni di $f(x) = g(x)$ sono le ascisse dei punti di intersezione. Dove si incontrano?",
      "Trova le ascisse delle intersezioni (e controllale con i conti), poi guarda dove il primo grafico sta sopra o sotto il secondo.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Le equazioni di cui si contano le soluzioni. */
type CountModel =
  /** xⁿ = c − mx, con m > 0 (e c > 0 se n è pari); `zero`: scritta xⁿ + mx − c = 0. */
  | { readonly shape: "crossing"; readonly n: 3 | 4 | 5 | 6; readonly m: number; readonly c: number; readonly zero: boolean }
  /** x^(m + d) = aᵈ·x^m: le soluzioni sono 0 e a (e −a se d è pari). */
  | { readonly shape: "powers"; readonly m: number; readonly d: 2 | 3 | 4; readonly a: number }
  /** (a + b)√x = x + ab: con t = √x le radici sono a e b. */
  | { readonly shape: "root"; readonly a: number; readonly b: number }
  /** a|x − h| = mx + q. */
  | { readonly shape: "vee"; readonly a: number; readonly h: number; readonly m: number; readonly q: number };

/** |x − h| = k + σx: per quali k ha una sola soluzione, o nessuna. */
interface SlidingModel {
  readonly h: number;
  readonly sigma: 1 | -1;
  readonly ask: "one" | "none";
}

type TolModel = { readonly kind: "count"; readonly model: CountModel } | { readonly kind: "sliding"; readonly model: SlidingModel };

type Shape<S extends CountModel["shape"]> = Extract<CountModel, { shape: S }>;

const R = (value: number | Rational): Rational => Rational.from(value);
const lx = (value: number | Rational): string => toLatex(num(R(value)));

/** Un coefficiente davanti a un'espressione: e, −e, 3e. */
const timesOf = (k: number, e: Expr): Expr => (k === 1 ? e : k === -1 ? neg(e) : mul(k, e));
/** m·x + q scritto a mano (0 se sono tutti e due nulli). */
const lineOf = (m: number, q: number): Expr => upolyToExpr(upoly(q, m));

function drawCount(rng: Rng_, shape: CountModel["shape"]): CountModel {
  switch (shape) {
    case "crossing":
      return { shape, n: rng.pick([3, 3, 5, 4, 6] as const), m: rng.int(1, 6), c: rng.intExcept(-20, 20, [0]), zero: rng.bool() };
    case "powers": {
      const d = rng.pick([2, 2, 2, 3, 3, 4] as const);
      return { shape, m: rng.int(1, 3), d, a: d === 2 ? rng.int(2, 7) : d === 3 ? rng.pick([2, 3, -2, -3]) : rng.pick([2, 3]) };
    }
    case "root":
      return { shape, a: rng.int(1, 6), b: rng.intExcept(-6, 6, [0]) };
    case "vee": {
      const a = rng.pick([1, 1, 2, 3]);
      return { shape, a, h: rng.intExcept(-6, 6, [0]), m: rng.pick([1, -1, 2, -2, 3, -3]), q: rng.int(-9, 9) };
    }
  }
}

const drawSliding = (rng: Rng_): SlidingModel => ({ h: rng.intExcept(-9, 9, [0]), sigma: rng.sign() as 1 | -1, ask: rng.pick(["one", "none"] as const) });

/** I due membri dell'equazione, uno per grafico. */
function countSides(model: CountModel): [Expr, Expr] {
  switch (model.shape) {
    case "crossing":
      return [pow(x, model.n), sub(num(model.c), timesOf(model.m, x))];
    case "powers":
      return [pow(x, model.m + model.d), timesOf(model.a ** model.d, model.m === 1 ? x : pow(x, model.m))];
    case "root":
      return [timesOf(model.a + model.b, sqrt(x)), lineOf(1, model.a * model.b)];
    case "vee":
      return [timesOf(model.a, abs(lineOf(1, -model.h))), lineOf(model.m, model.q)];
  }
}

/** L'equazione come è scritta nel testo. */
function countEquation(model: CountModel): string {
  if (model.shape === "crossing" && model.zero) {
    return `${toLatex(add(pow(x, model.n), timesOf(model.m, x), num(-model.c)))} = 0`;
  }
  const [left, right] = countSides(model);
  return `${toLatex(left)} = ${toLatex(right)}`;
}

/** Una soluzione dell'opzione: un numero, oppure «compresa tra j e j + 1». */
const solution = (value: number | Rational): { readonly text: string; readonly key: string } => ({ text: `$x = ${lx(value)}$`, key: R(value).toString() });
const listed = (values: readonly (number | Rational)[]): TolOption => countedOption([...values].map(R).sort((p, q) => p.cmp(q)).map(solution));
const between1 = (low: number): TolOption => ({ text: `una, compresa tra $${low}$ e $${low + 1}$`, key: `tra ${low}` });

/** L'intero j per cui la soluzione di xⁿ + mx = c (quella positiva, se n è pari) sta tra j e j + 1; null se è un intero. */
function crossingFloor({ n, m, c }: Shape<"crossing">): number | null {
  const at = (v: number): number => v ** n + m * v - c;
  for (let j = -21; j <= 21; j++) {
    if (at(j) === 0) return null;
    if (at(j) < 0 && at(j + 1) > 0) return j;
  }
  return null;
}
/** Lo stesso per la soluzione negativa, che c'è se n è pari. */
function negativeFloor({ n, m, c }: Shape<"crossing">): number | null {
  const at = (v: number): number => v ** n + m * v - c;
  for (let j = -21; j < 0; j++) if (at(j) > 0 && at(j + 1) < 0) return j;
  return null;
}

/** I due rami della «V»: a(x − h) = mx + q per x ≥ h, a(h − x) = mx + q per x ≤ h; null se il ramo è parallelo alla retta. */
function veeBranches({ a, h, m, q }: Shape<"vee">): { readonly right: Rational | null; readonly left: Rational | null } {
  return { right: a === m ? null : Rational.of(q + a * h, a - m), left: a === -m ? null : Rational.of(a * h - q, a + m) };
}
/** Le candidate che stanno davvero sulla «V»: lì la retta non è negativa. */
const veeValid = ({ m, q }: Shape<"vee">, value: Rational): boolean => value.mul(m).add(q).sign() >= 0;

function countSolutions(model: Exclude<CountModel, { shape: "crossing" }>): Rational[] {
  switch (model.shape) {
    case "powers":
      return (model.d % 2 === 0 ? [-model.a, 0, model.a] : [0, model.a]).map(R);
    case "root":
      return [...new Set([model.a, model.b].filter((t) => t >= 0).map((t) => t * t))].map(R);
    case "vee": {
      const { right, left } = veeBranches(model);
      return [right, left].filter((v): v is Rational => v !== null && veeValid(model, v));
    }
  }
}

function countAnswer(model: CountModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const slip = (error: ErrorCode, option: TolOption | null): TolSlip => option && { ...option, error };
  if (model.shape === "crossing") {
    const floor = crossingFloor(model) as number;
    // L'altezza del punto di intersezione, c − mx, tra i suoi due interi.
    const height = crossingHeight(model);
    if (model.n % 2 === 0) {
      // Con −c al posto di c la retta può passare sotto la curva: nessuna intersezione.
      const missed = lowestGap(model) > 0;
      const negative = negativeFloor(model);
      return {
        correct: OPPOSITE_PAIR,
        wrong: tolWrongs(OPPOSITE_PAIR, [
          slip("LOG.DA_UN_ESEMPIO", between1(floor)),
          // Le ordinate dei due punti sono tutte e due positive.
          slip("FUNZ.ORDINATA_SOLUZIONE", { text: "due, tutte e due positive", key: "due positive" }),
          missingData("l'equazione non si sa risolvere"),
          missed ? slip("CALC.SEGNO_TRASPORTO", listed([])) : null,
          negative === null ? null : slip("LOG.DA_UN_ESEMPIO", between1(negative)),
        ]),
      };
    }
    const correct = between1(floor);
    return {
      correct,
      wrong: tolWrongs(correct, [
        slip("ALG.RADICE_DISPARI", OPPOSITE_PAIR),
        missingData("l'equazione non si sa risolvere"),
        // c con il segno sbagliato: il disegno si ribalta rispetto all'origine.
        slip("CALC.SEGNO_TRASPORTO", between1(-floor - 1)),
        height === null ? null : slip("FUNZ.ORDINATA_SOLUZIONE", between1(height)),
      ]),
    };
  }
  const found = countSolutions(model);
  const correct = listed(found);
  let slips: TolSlip[];
  switch (model.shape) {
    case "powers": {
      const { m, d, a } = model;
      const A = a ** d;
      const height = (v: number): number => A * v ** m;
      const small = (values: readonly number[]): TolOption | null => (values.every((v) => Math.abs(v) <= 200) ? listed(values) : null);
      slips = d % 2 === 0
        ? [
            slip("ALG.DIVISIONE_PER_INCOGNITA", listed([-a, a])),
            slip("ALG.RADICE_DEL_QUADRATO", listed([0, a])),
            slip("CALC.PORTARE_FUORI", small([-A, 0, A])),
            slip("FUNZ.ORDINATA_SOLUZIONE", small([0, height(a), height(-a)])),
            slip("ALG.RADICE_DISPARI", listed([a])),
          ]
        : [
            slip("ALG.DIVISIONE_PER_INCOGNITA", listed([a])),
            slip("ALG.RADICE_DISPARI", listed([-a, 0, a])),
            slip("CALC.PORTARE_FUORI", small([0, A])),
            slip("FUNZ.ORDINATA_SOLUZIONE", small([0, height(a)])),
          ];
      break;
    }
    case "root": {
      const { a, b } = model;
      const kept = (values: readonly number[]): number[] => values.filter((t) => t >= 0).map((t) => t * t);
      slips = [
        slip("COND.SOLUZIONI_ESTRANEE", listed([a * a, b * b])),
        slip("ALG.INCOGNITA_AUSILIARIA", listed([a, b])),
        slip("ALG.SOMMA_PRODOTTO", listed(kept([-a, -b]))),
        slip("FUNZ.ORDINATA_SOLUZIONE", listed([a, b].filter((t) => t >= 0).map((t) => (a + b) * t))),
        // Da √x = 3 si scrive x = 6: il quadrato preso come il doppio.
        slip("CALC.PROPRIETA_POTENZE", listed([a, b].filter((t) => t >= 0).map((t) => 2 * t))),
      ];
      break;
    }
    case "vee": {
      const { a, h, m, q } = model;
      const { right, left } = veeBranches(model);
      const candidates = [right, left].filter((v): v is Rational => v !== null);
      const clean = (values: readonly (Rational | null)[]): TolOption | null =>
        values.some((v) => v === null || v.d > 6n || v.abs().toNumber() > 40) ? null : listed(values as readonly Rational[]);
      // a(h − x) scritto −ax − ah: il meno cambia segno solo al primo termine.
      const halfMinus = a === -m ? null : Rational.of(-a * h - q, a + m);
      // Il ramo parallelo alla retta: resta 0·x = q ± ah, letto come una soluzione.
      const parallel = right === null ? R(q + a * h) : left === null ? R(a * h - q) : null;
      slips = [
        candidates.length > found.length ? slip("COND.SOLUZIONI_ESTRANEE", clean(candidates)) : null,
        parallel ? slip("ALG.ZERO_PER_X", clean([...candidates, parallel])) : null,
        // Solo il ramo x − h: a volte, controllando, non resta niente. Se non c'è nessuna soluzione, è chi non controlla.
        slip("ALG.VALORE_ASSOLUTO_CASO", right && (found.length === 0 || veeValid(model, right)) ? clean([right]) : listed([])),
        found.length > 0 ? slip("FUNZ.ORDINATA_SOLUZIONE", clean(found.map((v) => v.mul(m).add(q)))) : null,
        halfMinus ? slip("CALC.MENO_PARENTESI", clean([...found.filter((v) => !left || !v.eq(left)), halfMinus])) : null,
        found.length === 2 && left ? slip("ALG.VALORE_ASSOLUTO_CASO", clean([left])) : null,
        found.length === 0 && left ? slip("COND.SOLUZIONI_ESTRANEE", clean([left])) : null,
        // −ah portato a destra senza cambiare segno, nel ramo destro.
        right && veeValid(model, right) ? slip("CALC.SEGNO_TRASPORTO", clean([...found.filter((v) => !v.eq(right)), Rational.of(q - a * h, a - m)])) : null,
      ];
      break;
    }
  }
  return { correct, wrong: tolWrongs(correct, slips) };
}

const OPPOSITE_PAIR: TolOption = { text: "due, una positiva e una negativa", key: "due di segno opposto" };

/** Il valore più piccolo di xⁿ + mx + |c| (n pari): se è positivo, la retta y = −|c| − mx non incontra la curva. */
function lowestGap({ n, m, c }: Shape<"crossing">): number {
  const lowest = -((m / n) ** (1 / (n - 1)));
  return lowest ** n + m * lowest + Math.abs(c);
}

/** L'intero sotto l'ordinata del punto comune ai due grafici (null se l'ordinata è vicina a un intero). */
function crossingHeight(model: Shape<"crossing">): number | null {
  let [low, high] = [crossingFloor(model) as number, (crossingFloor(model) as number) + 1];
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (middle ** model.n + model.m * middle < model.c) low = middle;
    else high = middle;
  }
  const y = low ** model.n;
  return Math.abs(y - Math.round(y)) < 0.02 ? null : Math.floor(y);
}

function countClean(model: CountModel): boolean {
  switch (model.shape) {
    case "crossing": {
      const floor = crossingFloor(model);
      return floor !== null && Math.abs(floor) <= 4 && (model.n % 2 === 1 || model.c > 0);
    }
    case "powers":
      return Math.abs(model.a ** model.d) <= 125;
    case "root":
      return model.a + model.b !== 0 && model.a !== Math.abs(model.b);
    case "vee": {
      const { right, left } = veeBranches(model);
      const values = [right, left].filter((v): v is Rational => v !== null);
      // Il vertice non sta sulla retta, e le candidate sono numeri comodi.
      return model.m * model.h + model.q !== 0 && values.every((v) => v.d <= 3n && v.abs().toNumber() <= 20);
    }
  }
}

// — La «V» e una retta parallela a un ramo —

/** I k dalla parte di v: a destra se `side` > 0. */
const beyond = (v: number, side: number, closedEnd = false): RealSet => (side > 0 ? (closedEnd ? atLeast(v) : greaterThan(v)) : closedEnd ? atMost(v) : lessThan(v));

function slidingAnswer({ h, sigma, ask }: SlidingModel): { readonly correct: RealSet; readonly wrong: ExpectedWrong<SolutionSet>[] } {
  // La retta passa per il vertice (h; 0) quando k + σh = 0.
  const limit = 0 - sigma * h;
  const side = ask === "one" ? 1 : -1;
  const correct = beyond(limit, side);
  const wrong = distinctWrongSets(correct, [
    { error: "DISEQ.ESTREMI", value: beyond(limit, side, true) },
    { error: "CALC.SEGNO_TRASPORTO", value: beyond(-limit, side) },
    // L'equazione del ramo che non è parallelo ha sempre una soluzione: tenuta senza controllare dove sta.
    { error: "COND.SOLUZIONI_ESTRANEE", value: ask === "one" ? allReals : emptySet },
    { error: "DISEQ.SECONDO_GRADO", value: beyond(limit, -side) },
  ]);
  return { correct, wrong };
}

const slidingRight = ({ sigma }: SlidingModel): Expr => (sigma === 1 ? add(x, sym("k")) : sub(sym("k"), x));

function buildLevel4(rng: Rng_): TolModel {
  const shape = rng.pick(["crossing", "crossing", "crossing", "powers", "powers", "root", "root", "vee", "vee", "vee", "sliding", "sliding"] as const);
  if (shape === "sliding") return { kind: "sliding", model: drawSliding(rng) };
  // Il numero di soluzioni si sceglie prima: altrimenti la «V» e la retta si tagliano quasi sempre una volta.
  const wanted = shape === "vee" ? rng.pick([0, 1, 1, 2]) : shape === "root" ? rng.pick([1, 1, 2]) : null;
  for (;;) {
    const model = drawCount(rng, shape);
    if (!countClean(model) || (wanted !== null && model.shape !== "crossing" && countSolutions(model).length !== wanted)) continue;
    if (countAnswer(model).wrong.length >= TOL_WRONG) return { kind: "count", model };
  }
}

// — Passaggi —

function countSteps(model: CountModel): SolutionStep[] {
  const { correct } = countAnswer(model);
  const [left, right] = countSides(model);
  const [l, g] = [toLatex(left), toLatex(right)];
  const end = step(`**In tutto**, ${correct.text}.`);
  switch (model.shape) {
    case "crossing": {
      const { n, m, c } = model;
      const low = crossingFloor(model) as number;
      const inParens = (v: number): string => (v < 0 ? `(${v})` : `${v}`);
      const compared = (v: number): string => `$x^${n} = ${v ** n}$ e $${g.replace(/x$/, m === 1 ? inParens(v) : ` \\cdot ${inParens(v)}`)} = ${c - m * v}$`;
      const graphs = step(`**Due grafici.** ${model.zero ? "Separa la potenza dal resto: l'equazione" : "L'equazione"} chiede dove si incontrano`, `y = ${l} \\quad\\text{e}\\quad y = ${g}`);
      if (n % 2 === 0) {
        return [
          graphs,
          step(`**La curva.** $y = ${l}$ ha esponente pari: ha la forma di una parabola, con il punto più basso nell'origine. Scende per $x < 0$ e sale per $x > 0$, sempre più in fretta di una retta.`),
          step(`**La retta** in $x = 0$ vale $${c}$, quindi passa **sopra** l'origine: taglia un ramo a destra e uno a sinistra. A destra, per esempio, per $x = ${low}$: ${compared(low)}; per $x = ${low + 1}$: ${compared(low + 1)}, e la curva è passata sopra.`),
          step(`**In tutto**, ${correct.text}. Per contarle non serve saperle calcolare.`),
        ];
      }
      return [
        graphs,
        step(`**Al più una.** $y = ${l}$ è strettamente crescente (esponente dispari), $y = ${g}$ è una retta strettamente decrescente: una sale e l'altra scende, quindi si incontrano al più una volta.`),
        step(`**Almeno una.** Per $x = ${low}$: ${compared(low)}, la curva sta sotto la retta. Per $x = ${low + 1}$: ${compared(low + 1)}, la curva sta sopra. Nessuna delle due ha interruzioni: in mezzo si incontrano.`),
        step(`**In tutto**, ${correct.text}. Per contarla non serve saperla calcolare.`),
      ];
    }
    case "powers": {
      const { m, d, a } = model;
      const A = a ** d;
      const common = m === 1 ? "x" : `x^${m}`;
      const inner = `x^${d} ${A > 0 ? "-" : "+"} ${Math.abs(A)}`;
      return [
        step(`**I grafici** di $y = ${l}$ e di $y = ${g}$ passano tutti e due per l'origine: $x = 0$ è una soluzione. Dividendo per $${common}$ si perderebbe.`),
        step("**Le intersezioni.** Porta tutto a sinistra e raccogli:", `${common}\\left(${inner}\\right) = 0`),
        step(
          d % 2 === 0
            ? `**Le altre.** $x^${d} = ${A}$ ha esponente pari: due soluzioni opposte, $x = -${a}$ e $x = ${a}$. Le soluzioni sono le ascisse, non le altezze dei punti.`
            : `**Le altre.** $x^${d} = ${A}$ ha esponente dispari: una soluzione sola, $x = ${a}$, perché $(${-a})^${d} = ${-A}$. Le soluzioni sono le ascisse, non le altezze dei punti.`,
        ),
        end,
      ];
    }
    case "root": {
      const { a, b } = model;
      const s = a + b;
      const p = a * b;
      const roots = [a, b].sort((u, v) => u - v);
      const trinomial = toLatex(upolyToExpr(upoly(p, -s, 1), "t"));
      return [
        step(`**I grafici.** $y = ${l}$ esiste solo per $x \\ge 0$; $y = ${g}$ è una retta. Poni $t = \\sqrt{x}$, con $t \\ge 0$ e $x = t^2$:`, `${trinomial} = 0`),
        step(`**I valori di $t$** sono $${roots[0]}$ e $${roots[1]}$. ${b < 0 ? `$t = ${b}$ si scarta: una radice quadrata non è mai negativa. (Elevando al quadrato comparirebbe anche $x = ${b * b}$, dove la retta incontra $y = ${toLatex(timesOf(-s, sqrt(x)))}$.)` : "Vanno bene tutti e due, perché non sono negativi."}`),
        step(`**Torna alla $x$** con $x = t^2$: ${countSolutions(model).map((v) => `$x = ${lx(v)}$`).join(" e ")}.`),
        end,
      ];
    }
    case "vee": {
      const { a, h, m, q } = model;
      const { right: r1, left: r2 } = veeBranches(model);
      const branch = (side: 1 | -1, value: Rational | null): string => {
        const formula = `${toLatex(lineOf(side * a, -side * a * h))} = ${g}`;
        const where = side === 1 ? "destro" : "sinistro";
        if (value === null) return `- Ramo ${where}: $${formula}$. Le $x$ si cancellano e resta un'uguaglianza falsa: la retta è **parallela** a questo ramo.`;
        const height = value.mul(m).add(q);
        const verdict = veeValid(model, value)
          ? `lì la retta vale $${lx(height)} \\ge 0$: è un punto della «V»`
          : `lì la retta vale $${lx(height)} < 0$, ma la «V» non va mai sotto l'asse $x$: si scarta`;
        return `- Ramo ${where}: $${formula}$ dà $x = ${lx(value)}$; ${verdict}.`;
      };
      return [
        step(`**I grafici.** $y = ${l}$ è una «V» con il vertice in $(${h};\\ 0)$ e i rami con pendenza $${a}$ e $-${a}$; $y = ${g}$ è una retta con pendenza $${m}$.`),
        step(`**I due rami**, uno alla volta:\n\n${branch(1, r1)}\n${branch(-1, r2)}`),
        end,
      ];
    }
  }
}

function slidingSteps(model: SlidingModel): SolutionStep[] {
  const { h, sigma, ask } = model;
  const { correct } = slidingAnswer(model);
  const limit = 0 - sigma * h;
  const line = toLatex(slidingRight(model));
  const [parallelSide, otherSide] = sigma === 1 ? ["destro", "sinistro"] : ["sinistro", "destro"];
  return [
    step(`**I grafici.** $y = ${toLatex(abs(lineOf(1, -h)))}$ è una «V» con il vertice in $(${h};\\ 0)$; $y = ${line}$ è una retta con pendenza $${sigma}$, **parallela** al ramo ${parallelSide}. Cambiando $k$ si sposta in verticale.`),
    step(`**Il caso di confine.** La retta passa per il vertice quando in $x = ${h}$ vale $0$: $k = ${limit}$. Allora copre tutto il ramo ${parallelSide}: le soluzioni sono infinite.`),
    step(`**Gli altri casi.** Se $k > ${limit}$ la retta sta sopra il ramo parallelo e taglia il ramo ${otherSide} una volta: una soluzione. Se $k < ${limit}$ passa sotto la «V» e non la incontra mai.`),
    step(`**Risposta.** ${ask === "one" ? "Una sola soluzione" : "Nessuna soluzione"} per:`, setToInequalityLatex(correct, { variable: "k" })),
  ];
}

function tolDraft(tol: TolModel): ExerciseDraft {
  if (tol.kind === "sliding") {
    const { model } = tol;
    const { correct, wrong } = slidingAnswer(model);
    return {
      prompt: `Per quali valori reali di $k$ l'equazione $${toLatex(abs(lineOf(1, -model.h)))} = ${toLatex(slidingRight(model))}$ ${model.ask === "one" ? "ha **una sola** soluzione" : "**non** ha soluzioni"}?`,
      answer: { kind: "set", variable: "k", correct, wrong },
      steps: slidingSteps(model),
      hints: [
        "Disegna la «V» del primo membro e la retta del secondo: che pendenza ha la retta, rispetto ai due rami?",
        "Fai scorrere la retta in verticale: quando passa per il vertice? Che cosa succede un po' sopra, e un po' sotto?",
      ],
    };
  }
  const { model } = tol;
  const { correct, wrong } = countAnswer(model);
  const hints: Record<CountModel["shape"], [string, string]> = {
    crossing: ["Non provare a risolverla: scrivila come uguaglianza tra due funzioni di cui conosci il grafico.", "L'esponente è pari o dispari? Dove sta la retta quando $x = 0$? Poi confronta i due valori in qualche numero intero."],
    powers: ["Disegna i due grafici: ce n'è un punto comune che si vede subito?", "Porta tutto a sinistra e raccogli, senza dividere per la $x$. Le soluzioni sono le ascisse dei punti comuni."],
    root: [
      // (a + b)√x: con il coefficiente negativo il grafico da disegnare è quello sotto l'asse x.
      model.shape === "root" && model.a + model.b < 0
        ? "Il grafico del primo membro esiste solo per $x \\ge 0$ e, con il meno davanti alla radice, non va mai sopra l'asse $x$. Dove lo taglia la retta?"
        : "Il grafico della radice esiste solo per $x \\ge 0$ e non va mai sotto l'asse $x$. Dove lo taglia la retta?", "Chiama $t$ la radice: resta un'equazione di secondo grado, ma $t$ non può essere negativo.",
    ],
    vee: ["Il primo membro è una «V» con il vertice sull'asse $x$. Quanto è inclinata la retta, rispetto ai rami?", "Cerca le intersezioni con un ramo alla volta, e controlla che nel punto trovato la retta non sia negativa."],
  };
  return {
    prompt: `Quante soluzioni reali ha l'equazione $${countEquation(model)}$?`,
    answer: { kind: "choice", correct: correct.text, wrong },
    steps: countSteps(model),
    hints: hints[model.shape],
  };
}

/** Le soluzioni cercate sui due grafici: i cambi di segno della differenza su una griglia fitta, e gli zeri esatti. */
function sampledSolutions(model: CountModel): number[] {
  const [left, right] = countSides(model);
  const at = (v: number): number => evaluate(left, { x: v }) - evaluate(right, { x: v });
  const found: number[] = [];
  const add1 = (v: number): void => {
    if (!found.some((other) => Math.abs(other - v) < 1e-4)) found.push(v);
  };
  // Il passo 1/12 passa per tutti i numeri con denominatore 1, 2, 3, 4 e 6.
  for (let k = -12 * 60; k < 12 * 60; k++) {
    const [u, v] = [k / 12, (k + 1) / 12];
    const [fu, fv] = [at(u), at(v)];
    if (Math.abs(fu) < 1e-9) add1(u);
    else if (Math.abs(fv) > 1e-9 && fu * fv < 0) {
      let [low, high] = [u, v];
      for (let i = 0; i < 50; i++) {
        const middle = (low + high) / 2;
        if (at(middle) * fu > 0) low = middle;
        else high = middle;
      }
      add1(low);
    }
  }
  return found;
}

function tolHolds(tol: TolModel, { answer }: Exercise): boolean {
  if (tol.kind === "sliding") {
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const { h, sigma, ask } = tol.model;
    const set = answer.correct;
    return probePoints(set, [Surd.from(h), Surd.from(-h)]).every((value) => {
      // |x − h| − σx = k: a sinistra o a destra del vertice il primo membro è costante, −σh; dall'altra parte prende
      // una volta sola ogni valore maggiore.
      const order = value.toRational().cmp(0 - sigma * h);
      return (ask === "one" ? order > 0 : order < 0) === inSet(set, value);
    });
  }
  const { model } = tol;
  if (answer.kind !== "choice" || answer.correct !== countAnswer(model).correct.text) return false;
  const found = sampledSolutions(model);
  if (model.shape === "crossing") {
    const floor = crossingFloor(model) as number;
    if (model.n % 2 === 0) return found.length === 2 && (found[0] as number) < 0 && (found[1] as number) > floor && (found[1] as number) < floor + 1;
    return found.length === 1 && (found[0] as number) > floor && (found[0] as number) < floor + 1;
  }
  const expected = countSolutions(model).map((v) => v.toNumber());
  return found.length === expected.length && expected.every((v) => found.some((other) => Math.abs(other - v) < 1e-4));
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Quante soluzioni ha f(x) = k, contate con i conti esatti sulla formula del testo. */
function solutionCount(model: Model & { task: "parameter" }, k: Rational): number {
  const f = functionOf(model);
  if (model.shape === "square") {
    const p = exprToUPoly(sub(f, num(k)));
    if (!p || p.length !== 3) return -1;
    const [c, b, a] = p as [Rational, Rational, Rational];
    const delta = b.mul(b).sub(a.mul(c).mul(4));
    return delta.sign() > 0 ? 2 : delta.isZero() ? 1 : 0;
  }
  // Valore assoluto: le candidate sono h ± |k − v|; si tengono quelle che rendono vera l'equazione.
  const t = k.sub(model.v).abs();
  const candidates = [Rational.of(model.h).add(t), Rational.of(model.h).sub(t)];
  const good = candidates.filter((value) => surdAt(f, "x", Surd.from(value))?.eq(Surd.from(k)) === true);
  return new Set(good.map((value) => value.toString())).size;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A09",
  lesson: "V1.M08.L09",
  title: "Equazioni e disequazioni con i grafici",
  levels: [1, 2, 3, 4],
  errors: [
    "FUNZ.ORDINATA_SOLUZIONE", "DISEQ.SECONDO_GRADO", "DISEQ.ESTREMI", "DISEQ.SEGNO_DENOMINATORE", "LOG.COPPIA_ORDINATA",
    "ALG.DIVISIONE_PER_INCOGNITA", "ALG.RADICE_DEL_QUADRATO", "ALG.RADICE_DISPARI", "CALC.PORTARE_FUORI", "COND.SOLUZIONI_ESTRANEE", "ALG.INCOGNITA_AUSILIARIA", "ALG.SOMMA_PRODOTTO", "CALC.PROPRIETA_POTENZE",
    "ALG.VALORE_ASSOLUTO_CASO", "ALG.ZERO_PER_X", "CALC.MENO_PARENTESI", "CALC.SEGNO_TRASPORTO", "LOG.DA_UN_ESEMPIO", "LOG.DATI_INSUFFICIENTI",
  ],
  limits: { maxInteger: 40, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise) => {
    const { answer } = exercise;
    if (exercise.level === 4) return tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const set = answer.correct;
    if (model.task === "parameter") {
      // Per ogni k di prova: k sta nella risposta se e solo se f(x) = k ha il numero di soluzioni chiesto.
      return probePoints(set, [Surd.from(model.v), Surd.from(model.h)]).every((value) => (solutionCount(model, value.toRational()) === model.count) === inSet(set, value));
    }
    // La disequazione del testo, provata punto per punto (lo zero dell'iperbole compreso).
    const [left, right] = sides(model);
    return agreesEverywhere(left, right, model.rel, set, [Surd.ZERO]);
  },
});

