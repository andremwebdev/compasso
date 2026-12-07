// V1.M09.A01.g1 (funzione esponenziale e confronto tra potenze; vero o falso): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a01-g1";

describe("V1.M09.A01.g1 — funzione esponenziale e confronto tra potenze", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta giusta è accettata, il contrario dà il suo errore (o NON_CLASSIFICATO)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "truefalse") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(evaluateResponse(exercise, { kind: "truefalse", value: answer.correct }).outcome, where).toBe("correct");
        const contrary = evaluateResponse(exercise, { kind: "truefalse", value: !answer.correct });
        expect(contrary.outcome === "wrong" ? contrary.error : contrary.outcome, where).toBe(answer.error ?? "NON_CLASSIFICATO");
      }
    }
  }, 30_000);

  it("a ogni livello vere e false sono più o meno metà e metà, ed escono tutti gli errori", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      for (let seed = 0; seed < 400; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "truefalse") continue;
        if (answer.correct) truths += 1;
        if (answer.error) errors.add(answer.error);
      }
      expect(truths, `livello ${level}`).toBeGreaterThan(140);
      expect(truths, `livello ${level}`).toBeLessThan(260);
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("con la base tra 0 e 1 chi tiene l'ordine degli esponenti sbaglia", () => {
    const exercise = generateExercise(generator, 1, 0);
    expect(exercise.prompt).toContain("\\left(\\frac{2}{3}\\right)^{3} > \\left(\\frac{2}{3}\\right)^{0}");
    expect(evaluateResponse(exercise, { kind: "truefalse", value: true })).toMatchObject({ outcome: "wrong", error: "DISEQ.BASE_MINORE_DI_UNO" });
  });
});
