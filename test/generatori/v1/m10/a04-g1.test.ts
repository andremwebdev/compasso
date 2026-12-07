// V1.M10.A04.g1 (periodo delle funzioni goniometriche): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a04-g1";
import { plainText } from "../../scrivi";

describe("V1.M10.A04.g1 — periodo delle funzioni goniometriche", () => {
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

  it("il periodo si divide per b: sin(2x) ha periodo π, non 4π", () => {
    const exercise = Array.from({ length: 600 }, (_, seed) => generateExercise(generator, 1, seed)).find((e) => e.prompt.includes("\\sin\\left(2x\\right)$"));
    if (!exercise) throw new Error("esercizio non trovato");
    expect(evaluateResponse(exercise, { kind: "text", text: "pi" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "4pi" })).toMatchObject({ outcome: "wrong", error: "FUNZ.DILATAZIONE_ORIZZONTALE" });
    expect(evaluateResponse(exercise, { kind: "text", text: "pi/2" })).toMatchObject({ outcome: "wrong", error: "TRIG.PERIODICITA" });
  });
});
