// V1.M04.A05.g1 (Ruffini e teorema del resto): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m04/a05-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M04.A05.g1 — Ruffini e teorema del resto", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "expression" && answer.kind !== "number") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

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

  it("gli esempi del TOL: lo stesso resto per due divisori, esponenti grandi", () => {
    expect(tolOptions(generator, 5)).toEqual({
      prompt: "Dividendo $3x^{3} + kx^{2} - x + 4$ per $x + 1$ e per $x - 3$ si ottiene lo stesso resto. Allora $k$ vale:",
      options: {
        "-10": "giusta",
        "10": "ALG.RUFFINI_SEGNO",
        "\\frac{21}{2}": "CALC.SEGNO_TRASPORTO",
        "-8": "CALC.MENO_POTENZA",
        "-\\frac{37}{4}": "CALC.REGOLA_SEGNI",
      },
    });
    expect(tolOptions(generator, 9)).toEqual({
      prompt: "Il resto della divisione di $kx^{20} - x^{19} - 2x^{13} + 6$ per $x + 1$ è $10$. Allora $k$ vale:",
      options: {
        "1": "giusta",
        "7": "ALG.RUFFINI_SEGNO",
        "-19": "CALC.SEGNO_TRASPORTO",
        "-1": "CALC.MENO_POTENZA",
        "3": "CALC.REGOLA_SEGNI",
      },
    });
  });
});
