// V1.M05.A07.g1 (equazioni con il valore assoluto): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, valore assoluto.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m05/a07-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { solutionsText } from "../../scrivi";

describe("V1.M05.A07.g1 — equazioni con il valore assoluto", () => {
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

  it("al livello 3 escono equazioni impossibili e con soluzioni", () => {
    const kinds = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const { answer } = generateExercise(generator, 3, seed);
      if (answer.kind === "set" && answer.correct.kind === "realset") kinds.add(Math.min(answer.correct.pieces.length, 1));
    }
    expect([...kinds].sort()).toEqual([0, 1]);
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

  it("gli esempi del TOL: infinite soluzioni con due valori assoluti e con |A| = -A", () => {
    expect(tolOptions(generator, 286)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\left|x - 1\\right| = 1 - \\left|x\\right|$ è:",
      options: {
        "\\left[0; 1\\right]": "giusta",
        "\\left\\{0; 1\\right\\}": "ALG.VALORE_ASSOLUTO_CASO",
        "\\emptyset": "ALG.ZERO_PER_X",
        "\\mathbb{R}": "COND.SOLUZIONI_ESTRANEE",
        "\\left\\{1\\right\\}": "ALG.VALORE_ASSOLUTO_CASO",
      },
    });
    expect(tolOptions(generator, 1166)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\left|x - 3\\right| = 3 - x$ è:",
      options: {
        "\\left(-\\infty; 3\\right]": "giusta",
        "\\mathbb{R}": "COND.SOLUZIONI_ESTRANEE",
        "\\left\\{3\\right\\}": "ALG.VALORE_ASSOLUTO_CASO",
        "\\emptyset": "ALG.VALORE_ASSOLUTO_NEGATIVO",
        "\\left(-\\infty; 3\\right)": "DISEQ.ESTREMI",
      },
    });
  });
});
