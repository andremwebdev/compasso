// V1.M08.A03.g1 (immagine, iniettività, suriettività; vero o falso): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a03-g1";

describe("V1.M08.A03.g1 — immagine, iniettività e suriettività", () => {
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

  it("a ogni livello le affermazioni vere e quelle false sono più o meno metà e metà, ed escono tutte le affermazioni", () => {
    const kinds = new Set<string>();
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      for (let seed = 0; seed < 400; seed++) {
        const { answer, prompt } = generateExercise(generator, level, seed);
        if (answer.kind !== "truefalse") continue;
        if (answer.correct) truths += 1;
        if (answer.error) errors.add(answer.error);
        for (const word of ["iniettiva", "suriettiva", "biiettiva", "operatorname{Im}"]) if (prompt.includes(word)) kinds.add(word);
      }
      expect(truths, `livello ${level}`).toBeGreaterThan(140);
      expect(truths, `livello ${level}`).toBeLessThan(260);
    }
    expect([...kinds].sort()).toEqual(["biiettiva", "iniettiva", "operatorname{Im}", "suriettiva"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("il dominio ristretto rende iniettiva x²: chi risponde «falsa» ignora il dominio", () => {
    const exercise = Array.from({ length: 300 }, (_, seed) => generateExercise(generator, 2, seed)).find((e) => e.prompt.includes("+\\infty\\right) \\to") && e.prompt.includes("iniettiva"));
    if (exercise?.answer.kind !== "truefalse") throw new Error("esercizio non trovato");
    expect(exercise.answer.correct).toBe(true);
    expect(evaluateResponse(exercise, { kind: "truefalse", value: false })).toMatchObject({ outcome: "wrong", error: "FUNZ.DOMINIO_CODOMINIO" });
  });
});
