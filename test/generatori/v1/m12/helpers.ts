// Aiuti comuni ai test dei generatori di V1.M12: la risposta giusta scritta come la scrive Andrea è
// accettata, ogni risposta sbagliata prevista è riconosciuta con il suo codice, e i codici prodotti sono
// tutti e soli quelli dichiarati.

import { expect } from "vitest";
import { evaluateResponse, generateExercise, type AnswerSpec, type GeneratorDefinition, type Level, type Response } from "../../../../src/esercizi";
import { toLatex } from "../../../../src/motore/expr";
import type { Matrix } from "../../../../src/motore/linalg";
import { expectTolLevel } from "../../livello4";
import { plainText, solutionsText } from "../../scrivi";

/** Le caselle di un vettore come le scrive Andrea: -13/2, 4, sqrt(5). */
export const cells = (m: Matrix): string[][] =>
  m.rows.map((row) => row.map((entry) => (entry.kind === "num" ? plainText(entry) : toLatex(entry).replace(/\\frac\{(\d+)\}\{(\d+)\}/g, "$1/$2"))));

/** Quello che scrive Andrea per un valore della risposta (giusta o sbagliata). */
function written(answer: AnswerSpec, value: unknown): Response {
  switch (answer.kind) {
    case "number":
    case "expression":
      return { kind: "text", text: plainText(value as Parameters<typeof plainText>[0]) };
    case "matrix":
      return { kind: "matrix", cells: cells(value as Matrix) };
    case "set":
      return { kind: "text", text: solutionsText(value as Parameters<typeof solutionsText>[0], answer.variable) };
    default:
      throw new Error(`tipo di risposta non previsto: ${answer.kind}`);
  }
}

/**
 * Per ogni livello e seme: almeno `minWrong[livello − 1]` risposte sbagliate previste, la giusta accettata,
 * ogni sbagliata riconosciuta con il suo codice. Se c'è il livello 4 «TOL», cinque opzioni per ogni seme.
 * Alla fine i codici visti sono quelli dichiarati.
 */
export function checkAnswers(generator: GeneratorDefinition, minWrong: readonly [number, number, number], seeds = 300): void {
  const errors = generator.levels.includes(4) ? expectTolLevel(generator, seeds) : new Set<string>();
  for (const level of [1, 2, 3] as const satisfies readonly Level[]) {
    for (let seed = 0; seed < seeds; seed++) {
      const exercise = generateExercise(generator, level, seed);
      const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
      const { answer } = exercise;
      if (answer.kind === "truefalse") {
        expect(evaluateResponse(exercise, { kind: "truefalse", value: answer.correct }).outcome, where).toBe("correct");
        const opposite = evaluateResponse(exercise, { kind: "truefalse", value: !answer.correct });
        if (answer.error) {
          errors.add(answer.error);
          expect(opposite, where).toMatchObject({ outcome: "wrong", error: answer.error });
        } else expect(opposite.outcome, where).toBe("wrong");
        continue;
      }
      if (answer.kind !== "number" && answer.kind !== "expression" && answer.kind !== "matrix" && answer.kind !== "set") throw new Error(where);
      expect(answer.wrong.length, where).toBeGreaterThanOrEqual(minWrong[level - 1] as number);
      expect(evaluateResponse(exercise, written(answer, answer.correct)).outcome, where).toBe("correct");
      for (const wrong of answer.wrong) {
        errors.add(wrong.error);
        expect(evaluateResponse(exercise, written(answer, wrong.value)), where).toMatchObject({ outcome: "wrong", error: wrong.error });
      }
    }
  }
  expect([...errors].sort()).toEqual([...generator.errors].sort());
}
