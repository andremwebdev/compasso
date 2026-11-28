// V1.M07.A02.g1 (sistemi lineari con un parametro): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a02-g1";

describe("V1.M07.A02.g1 — sistemi lineari con un parametro", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("tre affermazioni sbagliate per ogni seme, ognuna con il suo errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        expect(exercise.answer.wrong.length, `livello ${level}, seme ${seed}`).toBe(3);
        expect(new Set(exercise.answer.wrong.map((wrong) => wrong.error)).size).toBe(3);
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("al livello 2 un valore è impossibile e l'altro indeterminato", () => {
    for (let seed = 0; seed < 100; seed++) {
      const { answer } = generateExercise(generator, 2, seed);
      if (answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
      expect(answer.correct).toContain("impossibile");
      expect(answer.correct).toContain("indeterminato");
    }
  });
});
