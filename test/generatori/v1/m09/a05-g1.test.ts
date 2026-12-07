// V1.M09.A05.g1 (dominio di funzioni con i logaritmi): verifica automatica, insiemi scritti come li
// scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a05-g1";
import { setText } from "../../scrivi";

describe("V1.M09.A05.g1 — dominio di funzioni con i logaritmi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("il dominio scritto è accettato, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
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

  it("gli estremi inclusi sono l'errore del logaritmo di zero", () => {
    const exercise = generateExercise(generator, 2, 0);
    expect(exercise.prompt).toBe("Trova il dominio della funzione $y = \\ln\\left(x - 4\\right) + \\ln\\left(7 - x\\right)$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "(4; 7)" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "[4; 7]" })).toMatchObject({ outcome: "wrong", error: "COND.LOGARITMO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "ℝ" })).toMatchObject({ outcome: "wrong", error: "DISEQ.UNIONE_INTERSEZIONE" });
  });
});
