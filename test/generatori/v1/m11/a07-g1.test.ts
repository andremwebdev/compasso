// V1.M11.A07.g1 (aree di poligoni e settori): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a07-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M11.A07.g1 — aree di poligoni e settori", () => {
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

  it("gli esempi del TOL: il vialetto intorno all'aiuola, la corona tripla del cerchio interno", () => {
    expect(tolOptions(generator, 9)).toEqual({
      prompt: "Intorno a un'aiuola circolare di diametro $12$ c'è un vialetto largo $2$, che la circonda tutta. L'area del vialetto è:",
      options: {
        "28\\pi": "giusta",
        "52\\pi": "GEO.RAGGIO_DIAMETRO",
        "4\\pi": "ALG.QUADRATO_BINOMIO",
        "13\\pi": "GEO.RAGGIO_DIAMETRO",
        "64\\pi": "LOG.ALTRA_DOMANDA",
      },
    });
    expect(tolOptions(generator, 849)).toEqual({
      prompt: "Una circonferenza con lo stesso centro divide un cerchio di raggio $6$ in un cerchio più piccolo e una corona circolare. L'area della corona è il triplo di quella del cerchio più piccolo. Il raggio del cerchio più piccolo è:",
      options: {
        "3": "giusta",
        "\\frac{3}{2}": "GEO.SIMILITUDINE",
        "2\\sqrt{3}": "CALC.RAPPORTO_PARTE_TUTTO",
        "3\\sqrt{3}": "LOG.ALTRA_DOMANDA",
        "6": "GEO.RAGGIO_DIAMETRO",
      },
    });
  });
});
