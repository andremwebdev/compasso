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
//
// Errori tipici, rifatti sui numeri:
//   FUNZ.ORDINATA_SOLUZIONE    gli estremi presi dalle ordinate dei punti di intersezione;
//   DISEQ.SECONDO_GRADO        «sopra» e «sotto» scambiati (dentro e fuori dalle intersezioni);
//   DISEQ.ESTREMI              le ascisse delle intersezioni incluse con < e >, escluse con ≤ e ≥
//                              (per k: k ≥ v al posto di k > v);
//   DISEQ.SEGNO_DENOMINATORE   m²/x > x moltiplicato per x senza guardarne il segno: m² > x²;
//   LOG.COPPIA_ORDINATA        per k, l'ascissa h del vertice al posto dell'ordinata v.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { exprToUPoly, upolyToExpr } from "../../../motore/algebra/expand";
import { upoly } from "../../../motore/algebra/upoly";
import { abs, add, div, neg, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { closed, interval, open, points, realSet, setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { step, surdAt } from "../../comuni/equations";
import { agreesEverywhere, inSet, isStrict, probePoints, RELATIONS, REL_LATEX, type SignRelation } from "../../comuni/inequalities";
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
        { error: "LOG.COPPIA_ORDINATA", value: kSet(count, h, s) },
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
  levels: [1, 2, 3],
  errors: ["FUNZ.ORDINATA_SOLUZIONE", "DISEQ.SECONDO_GRADO", "DISEQ.ESTREMI", "DISEQ.SEGNO_DENOMINATORE", "LOG.COPPIA_ORDINATA"],
  limits: { maxInteger: 40, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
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

