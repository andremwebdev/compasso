// V1.M01.A03.g1 (contare con i diagrammi di Venn, numero intero): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m01/a03-g1";
import { toLatex } from "../../../../src/motore/expr";
import { expectTolLevel, tolOptions } from "../../livello4";

describe("V1.M01.A03.g1 — contare con i diagrammi di Venn", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno tre dal livello 2)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "number") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: toLatex(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: toLatex(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("i numeri delle risposte, giuste e sbagliate, non sono mai negativi", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "number") continue;
        for (const value of [answer.correct, ...answer.wrong.map((wrong) => wrong.value)]) expect(toLatex(value).startsWith("-"), `livello ${level}, seme ${seed}`).toBe(false);
      }
    }
  }, 30_000);

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore, e tutte le forme escono", () => {
    const forms: readonly (readonly [RegExp, string])[] = [
      [/non .+ (nessuno dei tre|nessuna delle tre|nessun giornale)/, "nessuno"],
      [/(uno solo dei|una sola delle) tre/, "uno solo"],
      [/almeno due d/, "almeno due"],
      [/almeno .+ ma non/, "i primi due senza il terzo"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(60);
  }, 60_000);

  it("l'esempio T3 di docs/COMPOSTI.md esce con le stesse opzioni e gli stessi errori", () => {
    const { prompt, options } = tolOptions(generator, 125805);
    expect(prompt).toBe(
      "In una città il $45\\%$ legge il giornale A, il $30\\%$ il B, il $15\\%$ il C; il $12\\%$ legge A e B, l'$8\\%$ A e C, il $6\\%$ B e C, il $3\\%$ tutti e tre. Che percentuale non legge nessun giornale?",
    );
    expect(options).toEqual({ "33\\%": "giusta", "36\\%": "LOG.INCLUSIONE_ESCLUSIONE", "39\\%": "LOG.INCLUSIONE_ESCLUSIONE", "10\\%": "STAT.EVENTI_NON_DISGIUNTI", "67\\%": "LOG.COMPLEMENTARE" });
  });
});
