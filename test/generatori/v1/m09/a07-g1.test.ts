// V1.M09.A07.g1 (disequazioni esponenziali e logaritmiche): verifica automatica, insiemi scritti come li
// scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a07-g1";
import { setToLatex } from "../../../../src/motore/sets";
import { setText } from "../../scrivi";

describe("V1.M09.A07.g1 — disequazioni esponenziali e logaritmiche", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("senza il sistema con le condizioni la risposta è sbagliata; gli estremi con e si scrivono esatti", () => {
    const exercise = generateExercise(generator, 2, 0);
    expect(exercise.prompt).toBe("Risolvi la disequazione $\\ln\\left(x - 3\\right) \\le 1$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "(3; 3 + e]" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "(-∞; 3 + e]" })).toMatchObject({ outcome: "wrong", error: "COND.LOGARITMO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "(3; 3 + e)" })).toMatchObject({ outcome: "wrong", error: "DISEQ.ESTREMI" });
  });

  it("al livello 3 escono estremi ln t ed eᵗ", () => {
    const prompts = Array.from({ length: 300 }, (_, seed) => generateExercise(generator, 3, seed));
    const latex = prompts.map((exercise) => (exercise.answer.kind === "set" ? setToLatex(exercise.answer.correct) : ""));
    expect(latex.some((text) => text.includes("\\ln"))).toBe(true);
    expect(latex.some((text) => text.includes("e^{"))).toBe(true);
  });
});
