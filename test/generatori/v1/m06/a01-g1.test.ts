// V1.M06.A01.g1 (disequazioni di primo grado): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a01-g1";
import { setText } from "../../scrivi";

describe("V1.M06.A01.g1 — disequazioni di primo grado", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno tre) sono riconosciute con il loro codice", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("anche scritta come disuguaglianza la risposta è accettata", () => {
    const exercise = generateExercise(generator, 1, 1);
    expect(exercise.prompt).toBe("Risolvi la disequazione $2\\left(x + 1\\right) \\le 4x + 14$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≥ -6" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≤ -6" })).toMatchObject({ outcome: "wrong", error: "DISEQ.VERSO_NON_INVERTITO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "x > -6" })).toMatchObject({ outcome: "wrong", error: "DISEQ.ESTREMI" });
  });

  it("ogni livello ha il verso da invertire; al livello 3 escono anche S = ℝ e S = ∅", () => {
    for (const level of [1, 2, 3] as const) {
      const errors = new Set<string>();
      const kinds = new Set<string>();
      for (let seed = 0; seed < 300; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "set") continue;
        answer.wrong.forEach((wrong) => errors.add(wrong.error));
        const text = setText(answer.correct);
        kinds.add(text === "ℝ" || text === "∅" ? text : "intervallo");
      }
      expect([...errors], `livello ${level}`).toEqual(expect.arrayContaining(["DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "CALC.SEGNO_TRASPORTO"]));
      if (level === 3) {
        expect([...kinds].sort()).toEqual(["intervallo", "ℝ", "∅"].sort());
        expect([...errors]).toContain("ALG.ZERO_PER_X");
      }
    }
  });
});
