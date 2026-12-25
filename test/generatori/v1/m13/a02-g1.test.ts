// V1.M13.A02.g1 (disposizioni e permutazioni): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m13/a02-g1";
import { expectTolLevel } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M13.A02.g1 — disposizioni e permutazioni", () => {
  it("auto e pulmini: il testo dice che chi ha la patente sta al volante (D04-18)", () => {
    let seen = 0;
    for (let seed = 0; seed < 1200; seed++) {
      const { prompt } = generateExercise(generator, 4, seed);
      if (!/un'auto con|un pulmino con/.test(prompt)) continue;
      seen += 1;
      // «Con qualcuno che possa guidare» si può leggere «in macchina c'è qualcuno con la patente»: sempre vero.
      expect(prompt, `seme ${seed}`).toMatch(/al volante/);
    }
    expect(seen).toBeGreaterThan(30);
  });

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
      [/quell[ei] dello stesso colore/, "bandierine"],
      [/^Gli anagrammi/, "anagrammi"],
      [/(segnali|sigle|codici) possibili/, "segnali di più lunghezze"],
      [/^I numeri/, "cifre"],
      [/alternat[ei]:/, "alternati"],
      [/(patente|guidarlo|al primo posto a sinistra|deve essere allegro)/, "un posto riservato"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(15);
  }, 60_000);
});
