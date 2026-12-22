// V1.M05.A05.g1 (equazioni fratte): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, soluzioni scartate e equazioni impossibili.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m05/a05-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { solutionsText } from "../../scrivi";

describe("V1.M05.A05.g1 — equazioni fratte", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("al livello 3 escono equazioni impossibili e con una o due soluzioni", () => {
    const kinds = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const { answer } = generateExercise(generator, 3, seed);
      if (answer.kind === "set" && answer.correct.kind === "realset") kinds.add(answer.correct.pieces.length);
    }
    expect([...kinds].sort()).toEqual([0, 1, 2]);
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore; con gli altri livelli escono tutti i codici dichiarati", () => {
    const errors = expectTolLevel(generator, 300);
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error("tipo di risposta inatteso");
        for (const wrong of answer.wrong) errors.add(wrong.error);
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("gli esempi del TOL: la soluzione esclusa, l'equazione vera per ogni x diverso da 1", () => {
    expect(tolOptions(generator, 26)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\dfrac{x^{2} - 9}{x - 3} = 3x - 3$ è:",
      options: {
        "\\emptyset": "giusta",
        "\\left\\{3\\right\\}": "COND.DENOMINATORE",
        "\\left\\{0\\right\\}": "ALG.SEGNI_FATTORI",
        "\\left\\{-3\\right\\}": "ALG.FORMULA_RISOLUTIVA",
        "\\left\\{-\\frac{3}{2}\\right\\}": "CALC.SEGNO_TRASPORTO",
      },
    });
    expect(tolOptions(generator, 818)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\dfrac{x + 2}{x - 1} = 1 + \\dfrac{3}{x - 1}$ è:",
      options: {
        "\\left(-\\infty; 1\\right) \\cup \\left(1; +\\infty\\right)": "giusta",
        "\\mathbb{R}": "COND.DENOMINATORE",
        "\\emptyset": "ALG.ZERO_PER_X",
        "\\left\\{0\\right\\}": "ALG.ZERO_PER_X",
        "\\left\\{2\\right\\}": "ALG.TERMINE_SENZA_DENOMINATORE",
      },
    });
  });
});
