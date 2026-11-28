// V1.M06.A02.g1 (disequazioni di secondo grado): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a02-g1";
import { setText } from "../../scrivi";

describe("V1.M06.A02.g1 — disequazioni di secondo grado", () => {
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

  it("ogni caso del discriminante esce, con i suoi errori tipici", () => {
    const errors = new Set<string>();
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "set") continue;
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
        const text = exercise.steps.map((item) => item.text).join(" ");
        if (text.includes("Il discriminante è negativo")) kinds.add("negativo");
        if (text.includes("Il discriminante è nullo")) kinds.add("nullo");
        if (text.includes("\\sqrt{")) kinds.add("irrazionale");
      }
    }
    expect([...kinds].sort()).toEqual(["irrazionale", "negativo", "nullo"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("i casi della lezione: dentro e fuori, verso, zero doppio, radice del quadrato", () => {
    const exercise = generateExercise(generator, 1, 2);
    expect(exercise.prompt).toBe("Risolvi la disequazione $x^{2} - 3x - 4 < 0$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "-1 < x < 4" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x < -1 ∨ x > 4" })).toMatchObject({ outcome: "wrong", error: "DISEQ.SECONDO_GRADO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "[-1; 4]" })).toMatchObject({ outcome: "wrong", error: "DISEQ.ESTREMI" });
    const square = generateExercise(generator, 3, 4);
    expect(square.prompt).toBe("Risolvi la disequazione $-2x^{2} - 8x - 8 \\ge 0$.");
    expect(evaluateResponse(square, { kind: "text", text: "{-2}" }).outcome).toBe("correct");
    expect(evaluateResponse(square, { kind: "text", text: "x ≤ -2" })).toMatchObject({ outcome: "wrong", error: "DISEQ.ZERO_DOPPIO" });
    expect(evaluateResponse(square, { kind: "text", text: "ℝ" })).toMatchObject({ outcome: "wrong", error: "DISEQ.VERSO_NON_INVERTITO" });
  });
});
