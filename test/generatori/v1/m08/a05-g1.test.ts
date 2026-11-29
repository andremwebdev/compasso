// V1.M08.A05.g1 (funzione inversa): verifica automatica, risposte scritte come le scrive Andrea e
// riconoscimento delle risposte sbagliate previste (reciproco, segno nel trasporto, coefficiente).

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a05-g1";
import { plainText } from "../../scrivi";

describe("V1.M08.A05.g1 — funzione inversa", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno tre) sono riconosciute con il loro codice", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "expression") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("un caso a mano: l'inversa di 4x − 1", () => {
    const exercise = generateExercise(generator, 1, 3);
    expect(exercise.prompt).toBe("Trova l'inversa di $f(x) = 4x - 1$ e scrivi $f^{-1}(x)$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "(x+1)/4" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x/4 + 1/4" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "1/(4x-1)" })).toMatchObject({ outcome: "wrong", error: "FUNZ.INVERSA_RECIPROCO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "(x-1)/4" })).toMatchObject({ outcome: "wrong", error: "CALC.SEGNO_TRASPORTO" });
  });
});
