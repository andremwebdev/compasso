// V1.M09.A06.g1 (equazioni logaritmiche): verifica automatica, soluzioni scritte come le
// scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a06-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { solutionsText } from "../../scrivi";

describe("V1.M09.A06.g1 — equazioni logaritmiche", () => {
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

  it("le soluzioni che violano le condizioni si scartano", () => {
    const exercise = generateExercise(generator, 2, 0);
    expect(exercise.prompt).toBe("Risolvi l'equazione $\\log\\left(x + 2\\right) + \\log\\left(x - 7\\right) = 1$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "x = 8" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x = -3 ∨ x = 8" })).toMatchObject({ outcome: "wrong", error: "COND.LOGARITMO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "x = 15/2" })).toMatchObject({ outcome: "wrong", error: "ALG.LOG_SOMMA" });
  });

  it("al livello 3 escono soluzioni con e (e², 1/e)", () => {
    const withE = Array.from({ length: 200 }, (_, seed) => generateExercise(generator, 3, seed)).filter((exercise) => exercise.prompt.includes("\\ln"));
    expect(withE.length).toBeGreaterThan(30);
    for (const exercise of withE.slice(0, 20)) {
      if (exercise.answer.kind !== "set") continue;
      expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(exercise.answer.correct) }).outcome, exercise.prompt).toBe("correct");
    }
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("gli esempi del TOL: il doppio di un logaritmo, il quadrato e il logaritmo del quadrato", () => {
    expect(tolOptions(generator, 304)).toEqual({
      prompt: "L'insieme delle soluzioni di $2 \\log_{2}\\left(x + 1\\right) = \\log_{2}\\left(22 - 2x\\right)$ è:",
      options: {
        "\\left\\{3\\right\\}": "giusta",
        "\\left\\{-7; 3\\right\\}": "COND.LOGARITMO",
        "\\left\\{5\\right\\}": "ALG.LOG_POTENZA",
        "\\left\\{-1 + \\sqrt{22}\\right\\}": "ALG.QUADRATO_BINOMIO",
        "\\left\\{7\\right\\}": "ALG.FORMULA_RISOLUTIVA",
      },
    });
    expect(tolOptions(generator, 53)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\ln^{2} x = \\ln x^{2}$ è:",
      options: {
        "\\left\\{1; e^{2}\\right\\}": "giusta",
        "\\left\\{e^{2}\\right\\}": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left\\{0; 2\\right\\}": "ALG.INCOGNITA_AUSILIARIA",
        "\\left(0; +\\infty\\right)": "ALG.LOG_POTENZA",
        "\\left\\{\\frac{1}{e^{2}}; 1\\right\\}": "ALG.FORMULA_RISOLUTIVA",
      },
    });
  });
});
