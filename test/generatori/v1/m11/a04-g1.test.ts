// V1.M11.A04.g1 (Pitagora ed Euclide): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a04-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M11.A04.g1 — Pitagora ed Euclide", () => {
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

  it("gli esempi del TOL: l'altezza dai due cateti, le parti dell'ipotenusa come i quadrati dei cateti", () => {
    expect(tolOptions(generator, 12)).toEqual({
      prompt: "Un triangolo $ABC$, rettangolo in $A$, ha i cateti $\\overline{AB} = 80$ e $\\overline{AC} = 60$. L'altezza $AH$ relativa all'ipotenusa è lunga:",
      options: {
        "48": "giusta",
        "40\\sqrt{3}": "GEO.EUCLIDE_SCAMBIO",
        // Prima c'era 20√7, l'ipotenusa trovata sottraendo i quadrati: come altezza non la risponde nessuno (docs/controllo, D04-02).
        "100": "LOG.ALTRA_DOMANDA",
        "64": "GEO.EUCLIDE_SCAMBIO",
        "36": "GEO.EUCLIDE_SCAMBIO",
      },
    });
    expect(tolOptions(generator, 132)).toEqual({
      prompt: "In un triangolo rettangolo un cateto è il triplo dell'altro. L'altezza relativa all'ipotenusa divide l'ipotenusa in due parti. Il rapporto tra la parte maggiore e la minore è:",
      options: {
        "9": "giusta",
        "3": "GEO.EUCLIDE_SCAMBIO",
        "non si può dire: le lunghezze dei cateti non sono date": "LOG.DATI_INSUFFICIENTI",
        "10": "CALC.RAPPORTO_PARTE_TUTTO",
        "\\sqrt{3}": "GEO.EUCLIDE_SCAMBIO",
      },
    });
  });
});
