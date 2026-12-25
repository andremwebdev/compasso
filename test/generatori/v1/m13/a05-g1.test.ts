// V1.M13.A05.g1 (evento contrario e unione): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m13/a05-g1";
import { expectTolLevel } from "../../livello4";
import { plainText } from "../../scrivi";
import { falseEqualities, falseSteps } from "../../uguaglianze";

describe("V1.M13.A05.g1 — evento contrario e unione", () => {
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
      [/^Di due eventi/, "due eventi"],
      [/almeno due/, "almeno due uguali"],
      [/(più grande|più piccolo|prodotto)/, "«almeno uno» nascosto"],
      [/ma non di tutti e due/, "uno solo dei due"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(50);
  }, 60_000);

  it("le uguaglianze scritte nei passaggi sono vere, membro per membro (D01-02)", () => {
    for (const level of [1, 2, 3, 4] as const) {
      for (let seed = 1000; seed < 1500; seed++) {
        const exercise = generateExercise(generator, level, seed);
        expect(falseSteps(exercise), `livello ${level}, seme ${seed}: ${exercise.prompt}`).toEqual([]);
      }
    }
    // Il lettore di formule vede davvero una catena falsa, e non inventa errori.
    expect(falseEqualities("P(A \\cup B) = \\dfrac{10}{40} = \\frac{1}{4} + \\dfrac{4}{40} = \\frac{1}{10} - \\frac{1}{40} = \\frac{13}{40}")).toHaveLength(3);
    expect(falseEqualities("P = 1 - \\frac{1}{4} = \\frac{3}{4} = 0{,}75")).toEqual([]);
  });
});
