// Generatore composto di prova (non è un contenuto dell'app e non sta in src/generatori): la fratta in
// ln x dell'esempio C4 di docs/COMPOSTI.md, (ln x − p)/(ln x − q) ≥ 0 oppure > 0. Combina il dominio di un
// logaritmo, le disequazioni logaritmiche e le fratte: ogni risposta sbagliata è un errore in un solo
// pezzo, con la sua abilità (`part`) e il suo passaggio (`step`). Serve finché non c'è un composto vero.

import { defineGenerator, type ExpectedWrong, type GeneratorDefinition, type Level } from "../../../src/esercizi";
import { signStudySteps, signTable, type SignRelation } from "../../../src/motore/display";
import { add, div, e, evaluate, frac, ln, num, pow, sub, sym, toLatex, type Expr } from "../../../src/motore/expr";
import { Rng } from "../../../src/motore/random/rng";
import { greaterThan, realSet, setContains, type Endpoint, type Interval, type SolutionSet } from "../../../src/motore/sets";
import { stepText } from "../../../src/motore/steps";

/** I numeri dell'esercizio: (ln x − p)/(ln x − q) `relation` 0, con p e q interi diversi e non nulli. */
interface Model {
  readonly p: number;
  readonly q: number;
  readonly relation: Extract<SignRelation, ">" | ">=">;
}

const x = sym("x");

/** e^n scritto come a mano: e, e², 1/e, 1/e². */
const power = (n: number): Expr => {
  const positive = Math.abs(n) === 1 ? e : pow(e, Math.abs(n));
  return n > 0 ? positive : div(1, positive);
};

/** ln x − k, con il segno già a posto. */
const factor = (k: number): Expr => (k > 0 ? sub(ln(x), k) : add(ln(x), -k));

function buildModel(level: Level, rng: Rng): Model {
  const top = 3 + level;
  const p = rng.intExcept(-top, top);
  return { p, q: rng.intExcept(-top, top, [0, p]), relation: rng.bool() ? ">=" : ">" };
}

/** Fuori dall'intervallo tra lo zero del numeratore e quello del denominatore, a partire da `from`. */
function outside(numerator: Expr, denominator: Expr, includeNumerator: boolean, includeDenominator: boolean, from: Endpoint): SolutionSet {
  const numeratorFirst = evaluate(numerator) < evaluate(denominator);
  const [low, high] = numeratorFirst ? [numerator, denominator] : [denominator, numerator];
  const [lowClosed, highClosed] = numeratorFirst ? [includeNumerator, includeDenominator] : [includeDenominator, includeNumerator];
  const pieces: Interval[] = [
    { lower: from, upper: low, lowerClosed: false, upperClosed: lowClosed },
    { lower: high, upper: "+inf", lowerClosed: highClosed, upperClosed: false },
  ];
  return realSet(...pieces);
}

/** Le risposte sbagliate: un errore in un pezzo solo, poi la catena prosegue giusta. */
function wrongOf({ p, q, relation }: Model): ExpectedWrong<SolutionSet>[] {
  const closed = relation === ">=";
  return [
    // Il dominio x > 0 dimenticato.
    { error: "COND.LOGARITMO", value: outside(power(p), power(q), closed, false, "-inf"), part: "V1.M09.A05", step: 1 },
    // Gli estremi di t = ln x presi per estremi di x.
    { error: "ALG.INCOGNITA_AUSILIARIA", value: outside(num(p), num(q), closed, false, "-inf"), part: "V1.M09.A07", step: 2 },
    // Lo zero del denominatore incluso.
    { error: "COND.DENOMINATORE", value: outside(power(p), power(q), closed, true, num(0)), part: "V1.M06.A04", step: 4 },
    // Moltiplicato per il denominatore: resta ln x ≥ p.
    { error: "DISEQ.SEGNO_DENOMINATORE", value: realSet({ lower: power(p), upper: "+inf", lowerClosed: closed, upperClosed: false }), part: "V1.M06.A04", step: 3 },
  ];
}

export const composedDefinition: GeneratorDefinition = {
  code: "V1.M09.A99.g1",
  skill: "V1.M09.A99",
  lesson: "V1.M09.L07",
  title: "Fratte con un logaritmo (composto di prova)",
  levels: [2, 3, 4, 5],
  parts: ["V1.M09.A05", "V1.M09.A07", "V1.M06.A04"],
  errors: ["COND.LOGARITMO", "ALG.INCOGNITA_AUSILIARIA", "COND.DENOMINATORE", "DISEQ.SEGNO_DENOMINATORE"],
  limits: { maxInteger: 8, maxDenominator: 1 },
  generate: ({ level, rng }) => {
    const model = buildModel(level, rng);
    const { p, q, relation } = model;
    const table = signTable(
      [
        { expr: factor(p), zeros: [power(p)] },
        { expr: factor(q), role: "denominator", zeros: [power(q)] },
      ],
      { domain: greaterThan(0) },
    );
    const { steps } = signStudySteps(table, relation);
    return {
      prompt: `Risolvi $${toLatex(div(factor(p), factor(q)))} ${relation === ">=" ? "\\ge" : ">"} 0$.`,
      answer: { kind: "set", variable: "x", correct: outside(power(p), power(q), relation === ">=", false, num(0)), wrong: wrongOf(model) },
      steps: steps.map((step) => ({ text: stepText(step) })),
      hints: ["Prima di tutto: per quali $x$ esiste $\\ln x$?", "Poi studia il segno del numeratore e del denominatore, e usa la regola dei segni."],
    };
  },
  // Verifica indipendente: la disequazione del testo, provata sugli zeri, tra uno zero e l'altro e dove ln x non esiste.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set") return false;
    const { p, q, relation } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const holds = (t: number): boolean => t !== q && (relation === ">=" ? (t - p) / (t - q) >= 0 : (t - p) / (t - q) > 0);
    // t = ln x: gli zeri p e q, un valore a metà tra i due e uno da ogni parte, tutti esatti (x = e^t).
    const [low, high] = [Math.min(p, q), Math.max(p, q)];
    const halves = [2 * p, 2 * q, 2 * low - 1, low + high, 2 * high + 1];
    return halves.every((k) => setContains(answer.correct, pow(e, frac(k, 2))) === holds(k / 2)) && [-3, 0].every((value) => !setContains(answer.correct, num(value)));
  },
};

/** Il generatore di prova, dichiarato come si dichiarano i generatori veri. */
export default defineGenerator(composedDefinition);
