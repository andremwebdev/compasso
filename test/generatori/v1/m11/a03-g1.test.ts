// V1.M11.A03.g1 (criteri di congruenza): verifica automatica, opzioni sbagliate riconosciute, varietà delle
// risposte giuste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a03-g1";

describe("V1.M11.A03.g1 — criteri di congruenza dei triangoli", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("tre opzioni sbagliate per ogni seme, riconosciute con il loro errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        expect(exercise.answer.wrong.length, `livello ${level}, seme ${seed}`).toBe(3);
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("dal livello 2 la risposta giusta è a volte «non necessariamente», a volte un criterio", () => {
    for (const level of [2, 3] as const) {
      const answers = new Set<string>();
      for (let seed = 0; seed < 100; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        answers.add(answer.correct.startsWith("Non") ? "nessuno" : "criterio");
      }
      expect([...answers].sort()).toEqual(["criterio", "nessuno"]);
    }
  });
});
