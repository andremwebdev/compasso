// V1.M05.A04.g1 (equazioni di grado superiore): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, binomie, biquadratiche, trinomie e Ruffini.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m05/a04-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { solutionsText } from "../../scrivi";

describe("V1.M05.A04.g1 — equazioni di grado superiore", () => {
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

  it("al livello 3 ci sono biquadratiche con un t negativo, trinomie o binomie dispari e Ruffini", () => {
    const shapes = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const { prompt } = generateExercise(generator, 3, seed);
      shapes.add(prompt.includes("x^{6}") ? "trinomia" : prompt.includes("x^{4}") ? "biquadratica" : prompt.includes("x^{3} +") && !prompt.includes("x^{2}") ? "binomia" : "ruffini");
    }
    expect([...shapes].sort()).toEqual(["binomia", "biquadratica", "ruffini", "trinomia"]);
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

  it("gli esempi del TOL: quante soluzioni e di che segno, il fattore comune ai due membri", () => {
    expect(tolOptions(generator, 86)).toEqual({
      prompt: "L'equazione $x^{4} - 6x^{2} + 3 = 0$ ha:",
      options: {
        "quattro soluzioni reali, due positive e due negative": "giusta",
        "due soluzioni reali, tutte e due positive": "ALG.INCOGNITA_AUSILIARIA",
        "due soluzioni reali, una positiva e una negativa": "ALG.SOMMA_PRODOTTO",
        "nessuna soluzione reale": "ALG.FORMULA_RISOLUTIVA",
        "quattro soluzioni reali, una positiva e tre negative": "LOG.RISPOSTA_IMPLAUSIBILE",
      },
    });
    expect(tolOptions(generator, 1063)).toEqual({
      prompt: "L'insieme delle soluzioni di $x^{3}\\left(x + 2\\right) = 9x\\left(x + 2\\right)$ è:",
      options: {
        "\\left\\{-3; -2; 0; 3\\right\\}": "giusta",
        "\\left\\{-3; 3\\right\\}": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left\\{-3; -2; 3\\right\\}": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left\\{-2; 0; 3\\right\\}": "ALG.RADICE_DEL_QUADRATO",
        "\\left\\{-3; 0; 2; 3\\right\\}": "ALG.SEGNI_FATTORI",
      },
    });
  });
});
