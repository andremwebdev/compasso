// V1.M07.A04.g1 (rette incidenti, parallele, coincidenti): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a04-g1";

describe("V1.M07.A04.g1 — rette incidenti, parallele, coincidenti", () => {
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
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("ai livelli 1 e 2 escono le tre posizioni, al livello 3 una retta è parallela a un asse", () => {
    for (const level of [1, 2] as const) {
      const seen = new Set<string>();
      for (let seed = 0; seed < 200; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind === "choice") seen.add(answer.correct.split(": ").pop() ?? "");
      }
      expect(seen.size, `livello ${level}`).toBe(3);
    }
    for (let seed = 0; seed < 40; seed++) {
      expect(generateExercise(generator, 3, seed).steps[0]?.text).toMatch(/verticale|orizzontale/);
    }
  });
});
