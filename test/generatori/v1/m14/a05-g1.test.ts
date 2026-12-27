// V1.M14.A05.g1 (come cambiano gli indici): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m14/a05-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M14.A05.g1 — come cambiano media e varianza", () => {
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
    // I codici che escono solo al livello 4 si aggiungono ai suoi.
    for (const error of expectTolLevel(generator, 300)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore, e tutte le forme escono", () => {
    const forms: readonly (readonly [RegExp, string])[] = [
      [/(Ne arrivano altre|Dopo altre|Se ne caricano)/, "gruppo che arriva"],
      [/(se ne vanno|Senza contare|Se ne scaricano)/, "gruppo che se ne va"],
      [/(arrivate|successivi|aggiunti) sono:/, "quanti sono"],
      [/nell.ordine:/, "media e deviazione standard"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(50);
  }, 60_000);

  it("l'esempio T4 di docs/COMPOSTI.md esce con le stesse opzioni e gli stessi errori", () => {
    const { prompt, options } = tolOptions(generator, 110416);
    expect(prompt).toBe("$12$ persone hanno età media $25$ anni. Ne arrivano altre $3$ e l'età media diventa $27$. L'età media delle $3$ nuove è:");
    // Prima c'erano anche 105 e 135, i totali al posto della media: come età si scartano a occhio (docs/controllo, D04-22).
    expect(options).toEqual({ "35": "giusta", "29": "STAT.MEDIA_PONDERATA", "8": "STAT.MEDIA_AGGIORNATA", "33": "STAT.MEDIA_AGGIORNATA", "19": "STAT.MEDIA_AGGIORNATA" });
  });
});
