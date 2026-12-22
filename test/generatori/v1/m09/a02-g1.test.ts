// V1.M09.A02.g1 (equazioni esponenziali): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, valori di t da scartare.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a02-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { solutionsText } from "../../scrivi";

describe("V1.M09.A02.g1 — equazioni esponenziali", () => {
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
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    for (const error of expectTolLevel(generator, 200)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("al livello 3 escono equazioni impossibili e con soluzioni, e la sostituzione con a^(2x+1)", () => {
    const sizes = new Set<number>();
    let shifted = 0;
    for (let seed = 0; seed < 200; seed++) {
      const { answer, prompt } = generateExercise(generator, 3, seed);
      if (answer.kind === "set" && answer.correct.kind === "realset") sizes.add(answer.correct.pieces.length);
      if (prompt.includes("^{2x + 1}")) shifted += 1;
    }
    expect([...sizes].sort()).toEqual([0, 1]);
    expect(shifted).toBeGreaterThan(20);
  });

  it("nella sostituzione i valori di t non sono le soluzioni", () => {
    const exercise = generateExercise(generator, 2, 2);
    expect(exercise.prompt).toBe("Risolvi l'equazione $2 \\cdot 4^{x} - 12 \\cdot 2^{x} + 16 = 0$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "x = 1 ∨ x = 2" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x = 2 ∨ x = 4" })).toMatchObject({ outcome: "wrong", error: "ALG.INCOGNITA_AUSILIARIA" });
    expect(evaluateResponse(exercise, { kind: "text", text: "∅" })).toMatchObject({ outcome: "wrong", error: "ALG.FORMULA_RISOLUTIVA" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("gli esempi del TOL: T1 di docs/COMPOSTI.md e la potenza con il meno", () => {
    expect(tolOptions(generator, 12)).toEqual({
      prompt: "L'insieme delle soluzioni di $4^{x} - 2^{x + 1} - 8 = 0$ è:",
      options: {
        "\\left\\{2\\right\\}": "giusta",
        "\\left\\{-1; 2\\right\\}": "CALC.ESPONENTE_NEGATIVO",
        "\\left\\{-2; 4\\right\\}": "ALG.INCOGNITA_AUSILIARIA",
        "\\left\\{1\\right\\}": "ALG.FORMULA_RISOLUTIVA",
        "\\left\\{\\log_{2} \\frac{1 + \\sqrt{41}}{2}\\right\\}": "ALG.ESPONENZIALE_SOMMA",
      },
    });
    expect(tolOptions(generator, 85)).toEqual({
      prompt: "L'insieme delle soluzioni di $2^{x} - 2^{3 - x} = 2$ è:",
      options: {
        "\\left\\{2\\right\\}": "giusta",
        "\\left\\{-1; 2\\right\\}": "CALC.ESPONENTE_NEGATIVO",
        "\\left\\{-2; 4\\right\\}": "ALG.INCOGNITA_AUSILIARIA",
        "\\left\\{\\log_{2} 5\\right\\}": "ALG.ESPONENZIALE_SOMMA",
        "\\left\\{\\frac{1}{2} \\log_{2} 10\\right\\}": "ALG.TERMINE_SENZA_DENOMINATORE",
      },
    });
  });
});
