// V1.M14.A02.g1 (torta e istogrammi): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m14/a02-g1";
import type { Expr } from "../../../../src/motore/expr";
import { plainText } from "../../scrivi";

/** Un angolo come lo scrive Andrea: il numero tra parentesi se è una frazione, poi il simbolo del grado. */
const written = (value: Expr): string => (value.kind === "fn" && value.name === "deg" ? `(${plainText(value.arg)})°` : plainText(value));

describe("V1.M14.A02.g1 — diagrammi a torta e istogrammi", () => {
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
        expect(evaluateResponse(exercise, { kind: "text", text: written(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: written(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    // L'angolo scritto senza parentesi, come sulla tastiera, è accettato.
    const angle = generateExercise(generator, 1, 1);
    if (angle.answer.kind === "number" && angle.answer.correct.kind === "fn") {
      expect(evaluateResponse(angle, { kind: "text", text: `${plainText(angle.answer.correct.arg)}°` }).outcome).toBe("correct");
    }
  }, 60_000);
});
