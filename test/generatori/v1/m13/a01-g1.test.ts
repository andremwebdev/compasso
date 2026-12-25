// V1.M13.A01.g1 (principio fondamentale e fattoriale): verifica automatica, risposte
// scritte come le scrive Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m13/a01-g1";
import { plainText } from "../../scrivi";

describe("V1.M13.A01.g1 — principio fondamentale e fattoriale", () => {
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
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("cifre tutte diverse con la prima non nulla: la seconda ha ancora 9 possibilità, e il passaggio lo dice (D04-17)", () => {
    let seen = 0;
    for (let seed = 5000; seed < 5400; seed++) {
      const { prompt, steps } = generateExercise(generator, 3, seed);
      const text = steps.map((step) => step.text).find((item) => item.includes("la prima cifra non è $0$"));
      if (!text) continue;
      const product = /In tutto \$9 \\cdot 9((?: \\cdot \d)*) = (\d+)\$/.exec(text);
      const where = `seme ${seed}: ${prompt}\n${text}`;
      expect(product, where).not.toBeNull();
      expect(text, where).toContain("la seconda ne ha ancora $9$");
      expect(text, where).not.toContain("poi ogni cifra ha una possibilità in meno");
      seen += 1;
    }
    expect(seen).toBeGreaterThan(100);
  });
});
