// V1.M10.A05.g1 (funzioni goniometriche inverse): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a05-g1";
import { plainText } from "../../scrivi";

describe("V1.M10.A05.g1 — funzioni goniometriche inverse", () => {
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

  it("arcsin(−1/2) vale −π/6: 7π/6 è fuori dall'intervallo, π/6 perde il segno", () => {
    const exercise = Array.from({ length: 600 }, (_, seed) => generateExercise(generator, 1, seed)).find((e) => e.prompt === "Calcola $\\arcsin\\left(-\\frac{1}{2}\\right)$ in radianti.");
    if (!exercise) throw new Error("esercizio non trovato");
    expect(evaluateResponse(exercise, { kind: "text", text: "-pi/6" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "7pi/6" })).toMatchObject({ outcome: "wrong", error: "TRIG.INVERSA_INTERVALLO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "pi/6" })).toMatchObject({ outcome: "wrong", error: "TRIG.SEGNO_QUADRANTE" });
    expect(evaluateResponse(exercise, { kind: "text", text: "-30" })).toMatchObject({ outcome: "wrong", error: "TRIG.GRADI_RADIANTI" });
  });
});
