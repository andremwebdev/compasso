// V1.M07.A03.g1 (sistemi lineari di tre equazioni): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a03-g1";
import { toLatex } from "../../../../src/motore/expr";
import type { Matrix } from "../../../../src/motore/linalg";

/** Le caselle come le riempirebbe Andrea: una per riga, con la frazione scritta a/b. */
const cells = (m: Matrix): string[][] => m.rows.map((row) => row.map((entry) => toLatex(entry).replace(/\\frac\{(\d+)\}\{(\d+)\}/, "$1/$2")));

describe("V1.M07.A03.g1 — sistemi lineari di tre equazioni", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("la soluzione nelle caselle è giusta e gli errori tipici sono riconosciuti", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "matrix") throw new Error("tipo di risposta inatteso");
        const { correct, wrong } = exercise.answer;
        expect(wrong.length, `livello ${level}, seme ${seed}`).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(correct) }).outcome).toBe("correct");
        for (const candidate of wrong) {
          expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(candidate.value) })).toMatchObject({ outcome: "wrong", error: candidate.error });
        }
      }
    }
  }, 30_000);

  it("al livello 1 il sistema è a scala, al livello 3 c'è un meno davanti a una parentesi", () => {
    for (let seed = 0; seed < 40; seed++) {
      expect(generateExercise(generator, 1, seed).steps[0]?.text).toContain("a scala");
      expect(generateExercise(generator, 3, seed).prompt).toContain("- \\left(");
    }
  });
});
