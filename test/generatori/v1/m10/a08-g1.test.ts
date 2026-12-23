// V1.M10.A08.g1 (identità goniometriche): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a08-g1";
import { expectTolLevel, tolOptions } from "../../livello4";

describe("V1.M10.A08.g1 — identità goniometriche", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("vere e false circa metà e metà, e il codice d'errore sta solo sulle affermazioni che lo hanno", () => {
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      for (let seed = 0; seed < 400; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "truefalse") throw new Error("tipo");
        if (exercise.answer.correct) truths++;
        const wrong = evaluateResponse(exercise, { kind: "truefalse", value: !exercise.answer.correct });
        expect(wrong.outcome).toBe("wrong");
        expect(evaluateResponse(exercise, { kind: "truefalse", value: exercise.answer.correct }).outcome).toBe("correct");
      }
      expect(truths).toBeGreaterThan(140);
      expect(truths).toBeLessThan(260);
    }
  }, 30_000);

  it("chi dice «vero» a un'affermazione nata da un errore riceve il codice di quell'errore", () => {
    const seen = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "truefalse") throw new Error("tipo");
        const { correct, error } = exercise.answer;
        if (correct) {
          expect(error, exercise.prompt).toBeUndefined();
          continue;
        }
        if (!error) throw new Error(`affermazione falsa senza codice: ${exercise.prompt}`);
        seen.add(error);
        expect(evaluateResponse(exercise, { kind: "truefalse", value: true }), exercise.prompt).toMatchObject({ outcome: "wrong", error });
      }
    }
    // Livello 4 «TOL»: cinque opzioni diverse per ogni seme, ognuna riconosciuta con il suo errore.
    for (const error of expectTolLevel(generator, 300)) seen.add(error);
    expect([...seen].sort()).toEqual([...generator.errors].sort());
  }, 30_000);

  it("livello 4: una radice non è mai negativa, e un denominatore va escluso anche se si semplifica", () => {
    expect(tolOptions(generator, 2)).toEqual({
      prompt: "Con $k$ intero qualsiasi, quali sono **tutti** gli $x$ reali per cui vale $\\sqrt{1 - \\sin^{2} x} = -1$?",
      options: {
        "nessun $x$ reale": "giusta",
        "solo gli $x = \\pi + 2k\\pi": "ALG.RADICE_DEL_QUADRATO",
        "solo gli $x = k\\pi": "COND.SOLUZIONI_ESTRANEE",
        "solo gli $x = \\frac{3\\pi}{2} + 2k\\pi": "TRIG.SENO_COSENO",
        "solo gli $x = \\frac{\\pi}{2} + k\\pi": "TRIG.SENO_COSENO",
      },
    });
    expect(tolOptions(generator, 49)).toEqual({
      prompt: "Con $k$ intero qualsiasi, quali sono **tutti** gli $x$ reali per cui vale $\\frac{1 - \\cos 2x}{\\sin 2x} = \\tan x$?",
      options: {
        "tutti gli $x \\ne \\frac{k\\pi}{2}": "giusta",
        "tutti gli $x$ reali": "COND.DENOMINATORE",
        "tutti gli $x \\ne \\frac{\\pi}{2} + k\\pi": "COND.DENOMINATORE",
        "tutti gli $x \\ne k\\pi": "TRIG.PERIODICITA",
        "tutti gli $x \\ne 2k\\pi": "FUNZ.DILATAZIONE_ORIZZONTALE",
      },
    });
  });
});
