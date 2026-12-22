// V1.M09.A04.g1 (espressioni con i logaritmi): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m09/a04-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M09.A04.g1 — espressioni con i logaritmi", () => {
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
    for (const error of expectTolLevel(generator, 200)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("il coefficiente moltiplicato per l'argomento è riconosciuto", () => {
    const exercise = generateExercise(generator, 1, 4);
    expect(exercise.prompt).toBe("Calcola $2 \\log_{2} 6 - \\log_{2} 9$ usando le proprietà dei logaritmi.");
    expect(evaluateResponse(exercise, { kind: "text", text: "2" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "log_2(4/3)" })).toMatchObject({ outcome: "wrong", error: "ALG.LOG_POTENZA" });
    expect(evaluateResponse(exercise, { kind: "text", text: "log_2(27)" })).toMatchObject({ outcome: "wrong", error: "ALG.LOG_SOMMA" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("gli esempi del TOL: la x e la base da riscrivere", () => {
    expect(tolOptions(generator, 258)).toEqual({
      prompt: "Con $x > 0$, l'espressione $7^{2 - 2 \\log_{7} x}$ è uguale a:",
      options: {
        "\\frac{49}{x^{2}}": "giusta",
        "49 - x^{2}": "ALG.ESPONENZIALE_SOMMA",
        "\\frac{1}{x^{4}}": "CALC.PROPRIETA_POTENZE",
        "\\frac{49}{2x}": "ALG.LOG_POTENZA",
        "-49x^{2}": "CALC.ESPONENTE_NEGATIVO",
      },
    });
    expect(tolOptions(generator, 1)).toEqual({
      prompt: "Con $x > 0$, l'espressione $9^{1 + \\log_{3} x}$ è uguale a:",
      options: {
        "9x^{2}": "giusta",
        "9 + x^{2}": "ALG.ESPONENZIALE_SOMMA",
        "x^{2}": "CALC.PROPRIETA_POTENZE",
        "18x": "ALG.LOG_POTENZA",
        "9x": "CALC.PROPRIETA_POTENZE",
      },
    });
  });
});
