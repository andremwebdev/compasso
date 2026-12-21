// Generatore di prova con i cinque livelli, 4 «TOL» e 5 «sfida» compresi (non è un contenuto dell'app e
// non sta in src/generatori): «Trova x: x + d(b − c) = a», cioè x = a − d(b − c). Serve finché nessun
// generatore vero ha i livelli nuovi: dal livello 4 ha quattro risposte sbagliate previste per ogni seme.

import { defineGenerator, exact, type GeneratorDefinition, type Level } from "../../../src/esercizi";
import { literalRational, num } from "../../../src/motore/expr";
import { Rng } from "../../../src/motore/random/rng";

/** I numeri dell'esercizio x + d(b − c) = a. */
interface Model {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
}

const solutionOf = ({ a, b, c, d }: Model): number => a - d * (b - c);

/** Le risposte sbagliate, ognuna rifacendo il conto con il suo errore. */
const wrongOf = (model: Model) => {
  const { a, b, c, d } = model;
  return [
    { error: "CALC.SEGNO_TRASPORTO", value: a + d * (b - c) },
    { error: "CALC.MENO_PARENTESI", value: a - d * b - d * c },
    { error: "CALC.PRECEDENZA", value: (a - d) * (b - c) },
    { error: "CALC.REGOLA_SEGNI", value: -solutionOf(model) },
  ] as const;
};

/** Prima i numeri: si estrae finché la soluzione e i quattro errori danno cinque valori diversi. */
function buildModel(level: Level, rng: Rng): Model {
  const top = 6 + 2 * level;
  for (;;) {
    const model = { a: rng.int(-top, top), b: rng.int(2, top), c: rng.int(1, top), d: rng.int(2, 3 + level) };
    if (new Set([solutionOf(model), ...wrongOf(model).map((wrong) => wrong.value)]).size === 5) return model;
  }
}

export const levelsDefinition: GeneratorDefinition = {
  code: "V1.M02.A99.g1",
  skill: "V1.M02.A99",
  lesson: "V1.M02.L01",
  title: "Cinque livelli (generatore di prova)",
  levels: [1, 2, 3, 4, 5],
  errors: ["CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "CALC.PRECEDENZA", "CALC.REGOLA_SEGNI"],
  limits: { maxInteger: 400, maxDenominator: 1 },
  generate: ({ level, rng }) => {
    const model = buildModel(level, rng);
    const { a, b, c, d } = model;
    const wrong = wrongOf(model).map(({ error, value }) => ({ error, value: num(value) }));
    return {
      prompt: `Trova $x$ sapendo che $x + ${d}(${b} - ${c}) = ${a}$.`,
      // Fino al livello 3 bastano tre risposte sbagliate; dal 4 ne servono quattro.
      answer: { kind: "number", mode: exact, correct: num(solutionOf(model)), wrong: level >= 4 ? wrong : wrong.slice(0, 3) },
      steps: [{ text: `Fai la parentesi: $${b} - ${c} = ${b - c}$.` }, { text: `Porta il prodotto a destra cambiando segno: $x = ${solutionOf(model)}$.` }],
      hints: ["Comincia dalla parentesi.", "Poi isola la $x$: il prodotto passa a destra e cambia segno."],
    };
  },
  // Verifica indipendente: la soluzione sostituita nell'equazione.
  verify: (exercise) => {
    const { a, b, c, d } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const value = exercise.answer.kind === "number" ? literalRational(exercise.answer.correct) : null;
    return value !== null && value.add(d * (b - c)).cmp(a) === 0;
  },
};

/** Il generatore di prova, dichiarato come si dichiarano i generatori veri. */
export default defineGenerator(levelsDefinition);
