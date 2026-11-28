// V1.M06.A05.g1 — Sistemi di disequazioni (risposta: insieme).
//
// Costruzione all'indietro: per ogni disequazione si scelgono prima gli estremi della sua soluzione
// (il numero oltre cui vale, gli zeri del trinomio, gli zeri di numeratore e denominatore), poi la si
// scrive; la soluzione del sistema è l'intersezione. I passaggi sono i tre della lezione V1.M06.L05:
// ogni disequazione da sola, schema degli estremi in ordine, intersezione con il controllo degli estremi.
//
// Livello 1: due disequazioni di primo grado ax + b ⋛ c (anche con a negativo).
// Livello 2: una disequazione di secondo grado e una di primo grado, oppure tre di primo grado.
// Livello 3: una disequazione fratta e una di primo grado, una doppia disuguaglianza m < ax + b ≤ M,
//            due di secondo grado (anche con Δ < 0), sistemi senza soluzioni.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.UNIONE_INTERSEZIONE   le soluzioni unite invece che intersecate;
//   DISEQ.ESTREMI               gli estremi tutti inclusi (o tutti esclusi) senza controllarli uno per uno;
//   DISEQ.VERSO_NON_INVERTITO   dividendo per un coefficiente negativo il verso resta;
//   DISEQ.SECONDO_GRADO         il segno di un trinomio scambiato tra dentro e fuori;
//   DISEQ.SEGNO_DENOMINATORE    nella fratta si moltiplica per il denominatore: resta «numeratore ⋛ 0»;
//   CALC.SEGNO_TRASPORTO        il numero portato dall'altra parte senza cambiare segno.

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upAdd, upMul, upoly, upScale, upSub, type UPoly } from "../../../motore/algebra/upoly";
import { signTable, solutionFromSigns, systemToLatex } from "../../../motore/display";
import { div, num, relation, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { allReals, setIntersection, setsEqual, setToInequalityLatex, setToLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { step, surdLatex } from "../../comuni/equations";
import {
  discriminant, inequalityHolds, inSet, polySet, probePoints, quadraticZeros, RELATIONS, REL_LATEX, rayOf,
  type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M06.A05.g1";
type Rng_ = GeneratorContext["rng"];

/** Una disequazione del sistema: left ⋛ right tra polinomi, oppure numerator/denominator ⋛ 0. */
interface Ineq {
  readonly left: UPoly;
  readonly right: UPoly;
  readonly rel: SignRelation;
  readonly denominator?: UPoly;
}

interface Model {
  readonly parts: readonly Ineq[];
  /** Doppia disuguaglianza low ⋖ middle ⋖ high, scritta in una riga: parts[0] è middle ⋗ low, parts[1] è middle ⋖ high. */
  readonly chain?: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const linear = (root: number | Rational, scale = 1): UPoly => upoly(Rational.from(root).neg().mul(scale), scale);
const fromRoots = (p: number, q: number): UPoly => upMul(linear(p), linear(q));

/** a·x + q ⋛ a·v + q: la soluzione ha estremo v. */
function firstDegree(rng: Rng_, v: number, rel: SignRelation, slopes: readonly number[] = [-3, -2, -1, 1, 2, 3]): Ineq {
  const a = rng.pick(slopes);
  const q = rng.int(-6, 6);
  return { left: upoly(q, a), right: upoly(a * v + q), rel };
}

function buildLevel1(rng: Rng_): Model {
  const [v, w] = rng.sample([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6], 2) as [number, number];
  return { parts: [firstDegree(rng, v, rng.pick(RELATIONS)), firstDegree(rng, w, rng.pick(RELATIONS))] };
}

function buildLevel2(rng: Rng_): Model {
  const shape = rng.pick(["quadratic", "quadratic", "three"] as const);
  if (shape === "quadratic") {
    const [p, q, v] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 3) as [number, number, number];
    const trinomial: Ineq = { left: fromRoots(Math.min(p, q), Math.max(p, q)), right: upoly(), rel: rng.pick(RELATIONS) };
    const parts = [trinomial, firstDegree(rng, v, rng.pick(RELATIONS))];
    return { parts: rng.bool() ? parts : parts.reverse() };
  }
  const values = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 3);
  return { parts: values.map((v) => firstDegree(rng, v, rng.pick(RELATIONS))) };
}

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["fraction", "fraction", "chain", "chain", "twoQuadratics", "noZeros"] as const);
  switch (shape) {
    case "fraction": {
      // (x − a)/(x − b) ⋛ 0 e una di primo grado.
      const [a, b, v] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 3) as [number, number, number];
      const fraction: Ineq = { left: linear(a), right: upoly(), rel: rng.pick(RELATIONS), denominator: linear(b) };
      return { parts: [fraction, firstDegree(rng, v, rng.pick(RELATIONS))] };
    }
    case "chain": {
      // low ⋖ a·x + q ⋖ high, con estremi v < w (o w < v se a è negativo).
      const [v, w] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 2) as [number, number];
      const a = rng.pick([-3, -2, -1, 2, 3]);
      const q = rng.intExcept(-6, 6);
      const [low, high] = [a * v + q, a * w + q].sort((m, n) => m - n) as [number, number];
      const middle = upoly(q, a);
      const lowRel = rng.pick([">", ">="] as const);
      const highRel = rng.pick(["<", "<="] as const);
      return { parts: [{ left: middle, right: upoly(low), rel: lowRel }, { left: middle, right: upoly(high), rel: highRel }], chain: true };
    }
    case "twoQuadratics": {
      const [p, q, r, s] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 4) as [number, number, number, number];
      return {
        parts: [
          { left: fromRoots(Math.min(p, q), Math.max(p, q)), right: upoly(), rel: rng.pick(RELATIONS) },
          { left: fromRoots(Math.min(r, s), Math.max(r, s)), right: upoly(), rel: rng.pick(RELATIONS) },
        ],
      };
    }
    case "noZeros": {
      // Un trinomio senza zeri (vale sempre o mai) con una di primo grado e un trinomio con due zeri.
      const h = rng.int(-3, 3);
      const m = rng.int(1, 5);
      const always: Ineq = { left: upAdd(fromRoots(h, h), upoly(m)), right: upoly(), rel: rng.pick(RELATIONS) };
      const [p, q, v] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 3) as [number, number, number];
      return {
        parts: rng.shuffle([always, { left: fromRoots(Math.min(p, q), Math.max(p, q)), right: upoly(), rel: rng.pick(RELATIONS) }, firstDegree(rng, v, rng.pick(RELATIONS))]),
      };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model, answerOf(model)).length >= 3) return model;
  }
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

const normal = (part: Ineq): UPoly => upSub(part.left, part.right);

/** Le soluzioni di una disequazione del sistema. */
function solvePart(part: Ineq, rel: SignRelation = part.rel): RealSet {
  if (part.denominator) {
    return solutionFromSigns(signTable([{ expr: upolyToExpr(part.left) }, { expr: upolyToExpr(part.denominator), role: "denominator" }]), rel);
  }
  return polySet(normal(part), rel);
}

const intersectAll = (sets: readonly RealSet[]): RealSet => sets.reduce<SolutionSet>((acc, set) => setIntersection(acc, set), allReals) as RealSet;
const uniteAll = (sets: readonly RealSet[]): RealSet => sets.reduce<SolutionSet>((acc, set) => setUnion(acc, set), sets[0] as RealSet) as RealSet;

const answerOf = (model: Model): RealSet => intersectAll(model.parts.map((part) => solvePart(part)));

/** Il sistema con una disequazione risolta in un altro modo (sbagliato). */
const withPart = (model: Model, index: number, set: RealSet): RealSet =>
  intersectAll(model.parts.map((part, other) => (other === index ? set : solvePart(part))));

const nonStrict = (rel: SignRelation): SignRelation => (rel === ">" ? ">=" : rel === "<" ? "<=" : rel);
const strict = (rel: SignRelation): SignRelation => (rel === ">=" ? ">" : rel === "<=" ? "<" : rel);

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const sets = model.parts.map((part) => solvePart(part));
  const union = uniteAll(sets);
  // Estremi tutti inclusi senza controllarli; se lo sono già, tutti esclusi.
  const allIncluded = intersectAll(model.parts.map((part) => solvePart(part, nonStrict(part.rel))));
  const endpoints = setsEqual(allIncluded, correct) ? intersectAll(model.parts.map((part) => solvePart(part, strict(part.rel)))) : allIncluded;

  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [{ error: "DISEQ.UNIONE_INTERSEZIONE", value: union }];
  model.parts.forEach((part, index) => {
    const p = normal(part);
    if (part.denominator) {
      // Moltiplicata per il denominatore: resta numeratore ⋛ 0.
      candidates.push({ error: "DISEQ.SEGNO_DENOMINATORE", value: withPart(model, index, polySet(part.left, part.rel)) });
      return;
    }
    if (p.length === 2 && (p[1] as Rational).sign() < 0) {
      // Divisa per il coefficiente negativo senza invertire il verso.
      candidates.push({ error: "DISEQ.VERSO_NON_INVERTITO", value: withPart(model, index, rayOf(part.rel, (p[0] as Rational).neg().div(p[1] as Rational))) });
    }
    if (p.length === 3 && discriminant(p).sign() > 0) {
      candidates.push({ error: "DISEQ.SECONDO_GRADO", value: withPart(model, index, polySet(upScale(p, -1), part.rel)) });
    }
    if (part.left.length === 2 && part.right.length > 0) {
      // Il termine noto del primo membro passa a destra senza cambiare segno.
      const sloppy = upSub(upoly(0, part.left[1] as Rational), upAdd(part.right, upoly(part.left[0] ?? 0)));
      candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: withPart(model, index, polySet(sloppy, part.rel)) });
    }
  });
  candidates.splice(1, 0, { error: "DISEQ.ESTREMI", value: endpoints });
  return distinctWrongSets(correct, candidates);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const show = (p: UPoly): Expr => upolyToExpr(p);
const sideOf = (p: UPoly): Expr => (p.length === 0 ? num(0) : show(p));

function partLatex(part: Ineq): string {
  const left = part.denominator ? div(show(part.left), show(part.denominator)) : sideOf(part.left);
  return toLatex(relation(left, part.rel, sideOf(part.right)));
}

/** Come si risolve una disequazione del sistema, in una frase. */
function partText(part: Ineq, set: RealSet, index: number): string {
  const name = ["Prima", "Seconda", "Terza"][index] ?? "Poi";
  const solution = `$${setToInequalityLatex(set)}$`;
  const p = normal(part);
  if (part.denominator) {
    const top = toLatex(show(part.left));
    const bottom = toLatex(show(part.denominator));
    return `${name}: è fratta. Il numeratore $${top}$ e il denominatore $${bottom}$ si studiano con la tabella dei segni (il denominatore non si annulla, gli zeri del numeratore entrano solo con l'uguale): ${solution}.`;
  }
  if (p.length === 3) {
    const zeros = quadraticZeros(p);
    if (zeros.length === 0) return `${name}: il trinomio $${toLatex(show(p))}$ ha $\\Delta < 0$ e $a > 0$, quindi è positivo per ogni $x$: ${solution}.`;
    return `${name}: il trinomio $${toLatex(show(p))}$ ha zeri $${zeros.map(surdLatex).join("$ e $")}$ e $a > 0$, quindi è positivo fuori dagli zeri e negativo tra gli zeri: ${solution}.`;
  }
  const a = p[1] as Rational;
  const b = (p[0] ?? Rational.ZERO).neg();
  const reduced = `${toLatex(relation(show(upoly(0, a)), part.rel, num(b)))}`;
  const verse = a.sign() < 0 ? ", e dividendo per un numero negativo il verso si inverte" : "";
  return `${name}: $${reduced}$${verse}, cioè ${solution}.`;
}

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const sets = model.parts.map((part) => solvePart(part));
  const result: SolutionStep[] = [];
  if (model.chain) {
    const [low, high] = model.parts as [Ineq, Ineq];
    result.push(step(
      `**Passo 1.** La doppia disuguaglianza è un sistema: $${partLatex(low)}$ **e** $${partLatex(high)}$. Risolvi ciascuna. ${model.parts.map((part, index) => partText(part, sets[index] as RealSet, index)).join(" ")}`,
    ));
  } else {
    result.push(step(`**Passo 1.** Risolvi ogni disequazione da sola. ${model.parts.map((part, index) => partText(part, sets[index] as RealSet, index)).join(" ")}`));
  }
  const ends = new Map<string, Surd>();
  for (const set of sets) {
    for (const piece of set.pieces) {
      for (const end of [piece.lower, piece.upper]) {
        if (typeof end === "string" || end.kind !== "num") continue;
        ends.set(end.value.toString(), Surd.from(end.value));
      }
    }
  }
  const ordered = [...ends.values()].sort((a, b) => a.cmp(b));
  result.push(step(
    ordered.length === 0
      ? "**Passo 2.** Nessuna disequazione ha estremi: ciascuna vale per ogni $x$ o per nessuno."
      : `**Passo 2.** Metti in ordine sulla retta gli estremi trovati: $${ordered.map(surdLatex).join("$, $")}$. Per ogni disequazione segna dove vale.`,
  ));
  const check = ordered.length === 0
    ? ""
    : ` Controlla gli estremi uno per uno: ${ordered.map((value) => `$${surdLatex(value)}$ ${inSet(correct, value) ? "entra (soddisfa ogni disequazione)" : "resta fuori"}`).join("; ")}.`;
  const empty = correct.pieces.length === 0 ? " Non c'è nessun numero comune a tutte: il sistema non ha soluzioni." : "";
  result.push(step(`**Passo 3.** Tieni solo dove valgono **tutte** (intersezione).${check}${empty}`, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

function promptOf(model: Model): string {
  if (model.chain) {
    const [low, high] = model.parts as [Ineq, Ineq];
    const lowRel = low.rel === ">" ? "<" : "\\le";
    return `Risolvi la doppia disuguaglianza $${toLatex(show(low.right))} ${lowRel} ${toLatex(show(low.left))} ${REL_LATEX[high.rel]} ${toLatex(show(high.right))}$.`;
  }
  return `Risolvi il sistema $${systemToLatex(model.parts.map(partLatex))}$.`;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  return {
    prompt: promptOf(model),
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: steps(model, correct),
    hints: [
      model.chain
        ? "Una doppia disuguaglianza è un sistema di due disequazioni che devono valere insieme. Che cosa si fa con le loro soluzioni?"
        : "In un sistema ogni numero deve soddisfare tutte le disequazioni insieme. Che cosa si fa con le loro soluzioni: unione o intersezione?",
      "Risolvi ogni disequazione da sola, metti in ordine gli estremi sulla retta e tieni solo dove valgono tutte. Controlla ogni estremo: entra solo se soddisfa ogni disequazione.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A05",
  lesson: "V1.M06.L05",
  title: "Sistemi di disequazioni",
  levels: [1, 2, 3],
  errors: ["DISEQ.UNIONE_INTERSEZIONE", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO", "DISEQ.SEGNO_DENOMINATORE", "CALC.SEGNO_TRASPORTO"],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: in ogni punto di prova valgono tutte le disequazioni se e solo se il punto sta nella risposta.
    const extra = model.parts.flatMap((part) => [...quadOrLinearZeros(part.left), ...(part.denominator ? quadOrLinearZeros(part.denominator) : []), ...quadOrLinearZeros(normal(part))]);
    const set = answer.correct;
    return probePoints(set, extra).every((value) => model.parts.every((part) => holds(part, value)) === inSet(set, value));
  },
});

/** Vero se la disequazione vale in x = value (conti esatti; falso dove la frazione non esiste). */
function holds(part: Ineq, value: Surd): boolean {
  const left = part.denominator ? div(show(part.left), show(part.denominator)) : sideOf(part.left);
  return inequalityHolds(left, sideOf(part.right), part.rel, value);
}

/** Gli zeri di un polinomio di grado 1 o 2 (punti di prova in più). */
function quadOrLinearZeros(p: UPoly): Surd[] {
  if (p.length === 2) return [Surd.from((p[0] as Rational).neg().div(p[1] as Rational))];
  if (p.length === 3) return quadraticZeros(p);
  return [];
}
