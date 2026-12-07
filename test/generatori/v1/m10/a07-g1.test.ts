// V1.M10.A07.g1 (formule di addizione, duplicazione, bisezione): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a07-g1";
import { plainText } from "../../scrivi";

describe("V1.M10.A07.g1 — formule di addizione, duplicazione, bisezione", () => {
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
        if (answer.kind !== "number") throw new Error(where);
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

  it("sin(α + β) non è sin α + sin β: errore riconosciuto", () => {
    const exercise = generateExercise(generator, 1, 0);
    if (exercise.answer.kind !== "number") throw new Error("tipo");
    const sum = exercise.answer.wrong.find((w) => w.error === "TRIG.SOMMA_ARGOMENTI");
    if (!sum) throw new Error("manca l'errore");
    expect(evaluateResponse(exercise, { kind: "text", text: plainText(sum.value) })).toMatchObject({ outcome: "wrong", error: "TRIG.SOMMA_ARGOMENTI" });
  });
});
