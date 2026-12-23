// V1.M10.A11.g1 (disequazioni goniometriche): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a11-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { periodicText } from "../../scrivi";

describe("V1.M10.A11.g1 — disequazioni goniometriche", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2, quattro al 4)", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: periodicText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: periodicText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    // Livello 4 «TOL»: cinque opzioni diverse per ogni seme, ognuna riconosciuta con il suo errore.
    for (const error of expectTolLevel(generator, 300)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("livello 4: dividere per sin x cambia il verso in mezzo giro", () => {
    expect(tolOptions(generator, 1)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\sin 2x \\ge -\\sqrt{3}\\sin x$ in $[0; 2\\pi)$ è:",
      options: {
        "\\left[0; \\frac{5\\pi}{6}\\right] \\cup \\left[\\pi; \\frac{7\\pi}{6}\\right]": "giusta",
        "\\left[0; \\frac{5\\pi}{6}\\right] \\cup \\left[\\frac{7\\pi}{6}; 2\\pi\\right)": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left[0; \\frac{5\\pi}{6}\\right]": "DISEQ.UNIONE_INTERSEZIONE",
        "\\left[0; \\pi\\right]": "TRIG.SOMMA_ARGOMENTI",
        "\\left\\{0\\right\\} \\cup \\left[\\frac{5\\pi}{6}; \\pi\\right] \\cup \\left[\\frac{7\\pi}{6}; 2\\pi\\right)": "CALC.REGOLA_SEGNI",
      },
    });
  });
});
