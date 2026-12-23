// V1.M11.A05.g1 (figure simili): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a05-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M11.A05.g1 — figure simili", () => {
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

  it("gli esempi del TOL: raggio raddoppiato e altezza dimezzata, il cono tagliato a metà altezza", () => {
    expect(tolOptions(generator, 8)).toEqual({
      prompt: "Il raggio di base di un cilindro raddoppia e l'altezza si dimezza. Il volume:",
      options: {
        "raddoppia": "giusta",
        "resta uguale": "GEO.SIMILITUDINE",
        "si dimezza": "GEO.FORMULA_SOLIDO",
        "diventa $8$ volte quello iniziale": "GEO.SIMILITUDINE",
        "non si può dire: dipende dalle misure iniziali": "LOG.DATI_INSUFFICIENTI",
      },
    });
    expect(tolOptions(generator, 0)).toEqual({
      prompt: "Un cono è tagliato da un piano parallelo alla base, a metà dell'altezza. Il rapporto tra il volume della parte che resta sotto e quello del cono intero è:",
      options: {
        "\\dfrac{7}{8}": "giusta",
        "\\dfrac{1}{2}": "GEO.SIMILITUDINE",
        "\\dfrac{1}{8}": "LOG.ALTRA_DOMANDA",
        "\\dfrac{3}{4}": "GEO.SIMILITUDINE",
        "\\dfrac{1}{7}": "CALC.RAPPORTO_PARTE_TUTTO",
      },
    });
  });
});
