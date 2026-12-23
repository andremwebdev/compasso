// V1.M11.A11.g1 (cilindro, cono, sfera): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a11-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M11.A11.g1 — cilindro, cono, sfera", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 240_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    // I codici del livello 4 si aggiungono a quelli dei primi tre.
    const errors = expectTolLevel(generator, 300);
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
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("gli esempi del TOL: la sfera fusa in un cono, il rettangolo che gira intorno ai due lati", () => {
    expect(tolOptions(generator, 109)).toEqual({
      prompt: "Una sfera di metallo di raggio $3$ viene fusa, e con tutto il metallo si fa un cono con la base di raggio $3$. L'altezza del cono è:",
      options: {
        "12": "giusta",
        "4": "GEO.FORMULA_SOLIDO",
        "36": "GEO.FORMULA_SOLIDO",
        "18": "GEO.FORMULA_SOLIDO",
        "48": "GEO.RAGGIO_DIAMETRO",
      },
    });
    expect(tolOptions(generator, 51)).toEqual({
      prompt: "Un rettangolo di lati $4$ e $6$ fa un giro completo prima intorno al lato lungo $4$, poi intorno a quello lungo $6$. Il rapporto tra il volume del primo solido e quello del secondo è:",
      options: {
        "\\dfrac{3}{2}": "giusta",
        "1": "GEO.FORMULA_SOLIDO",
        "\\dfrac{2}{3}": "GEO.FORMULA_SOLIDO",
        "\\dfrac{9}{4}": "GEO.SIMILITUDINE",
        "\\dfrac{27}{8}": "GEO.SIMILITUDINE",
      },
    });
  });
});
