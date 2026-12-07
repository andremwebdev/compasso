// V1.M10.A08.g1 (identità goniometriche): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a08-g1";

describe("V1.M10.A08.g1 — identità goniometriche", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("vere e false circa metà e metà, e il codice d'errore sta solo sulle affermazioni che lo hanno", () => {
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      for (let seed = 0; seed < 400; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "truefalse") throw new Error("tipo");
        if (exercise.answer.correct) truths++;
        const wrong = evaluateResponse(exercise, { kind: "truefalse", value: !exercise.answer.correct });
        expect(wrong.outcome).toBe("wrong");
        expect(evaluateResponse(exercise, { kind: "truefalse", value: exercise.answer.correct }).outcome).toBe("correct");
      }
      expect(truths).toBeGreaterThan(140);
      expect(truths).toBeLessThan(260);
    }
  }, 30_000);

  it("chi dice «vero» a un'affermazione nata da un errore riceve il codice di quell'errore", () => {
    const seen = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "truefalse") throw new Error("tipo");
        const { correct, error } = exercise.answer;
        if (correct) {
          expect(error, exercise.prompt).toBeUndefined();
          continue;
        }
        if (!error) throw new Error(`affermazione falsa senza codice: ${exercise.prompt}`);
        seen.add(error);
        expect(evaluateResponse(exercise, { kind: "truefalse", value: true }), exercise.prompt).toMatchObject({ outcome: "wrong", error });
      }
    }
    expect([...seen].sort()).toEqual([...generator.errors].sort());
  }, 30_000);
});
