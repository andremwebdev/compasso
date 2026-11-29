// V1.M08.A01.g1 (valori di una funzione): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste e vincolo di forma su f(x + k).

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a01-g1";
import { plainText } from "../../scrivi";

describe("V1.M08.A01.g1 — valori di una funzione", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno due, tre dal livello 2) sono riconosciute con il loro codice", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "number" && answer.kind !== "expression") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("escono tutti gli errori tipici e le due forme", () => {
    const errors = new Set<string>();
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "number" && exercise.answer.kind !== "expression") continue;
        kinds.add(exercise.answer.kind);
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
      }
    }
    expect([...kinds].sort()).toEqual(["expression", "number"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("f(x + k) va sviluppata: la forma con le parentesi dà FORMA.NON_RICHIESTA", () => {
    const exercise = Array.from({ length: 50 }, (_, seed) => generateExercise(generator, 3, seed)).find((item) => item.answer.kind === "expression");
    if (!exercise) throw new Error("nessun f(x + k)");
    const substituted = exercise.steps[0]?.text.split("= ")[1]?.replace("$$", "") ?? "";
    expect(substituted).toContain("\\left(x");
    const plain = substituted.replace(/\\left\(/g, "(").replace(/\\right\)/g, ")").replace(/\^\{2\}/g, "^2");
    expect(evaluateResponse(exercise, { kind: "text", text: plain })).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA" });
  });

  it("un caso a mano: f(−3) con f(x) = 3x² + 4x + 3", () => {
    const exercise = generateExercise(generator, 1, 0);
    expect(exercise.prompt).toBe("Sia $f(x) = 3x^{2} + 4x + 3$. Calcola $f\\left(-3\\right)$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "18" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "-36" })).toMatchObject({ outcome: "wrong", error: "CALC.MENO_POTENZA" });
  });
});
