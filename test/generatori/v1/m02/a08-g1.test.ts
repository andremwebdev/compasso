// V1.M02.A08.g1 (confronto tra numeri reali, scelta multipla): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m02/a08-g1";
import { toLatex } from "../../../../src/motore/expr";
import { expectTolLevel } from "../../livello4";

describe("V1.M02.A08.g1 — confrontare numeri reali", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (sempre almeno tre)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "number" && answer.kind !== "choice") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(3);
        if (answer.kind === "choice") continue;
        expect(evaluateResponse(exercise, { kind: "text", text: toLatex(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: toLatex(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("livello 4 «TOL»: cinque ordini diversi per ogni seme, ognuno riconosciuto con il suo errore", () => {
    let down = 0;
    const errors = expectTolLevel(generator, 400, ({ answer }, where) => {
      if (answer.kind !== "choice") throw new Error(where);
      if (answer.correct.includes(">")) down++;
      for (const text of [answer.correct, ...answer.wrong.map((w) => w.value)]) expect(text.match(/[p-t]/g)?.sort(), where).toEqual(["p", "q", "r", "s", "t"]);
    });
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect(down).toBeGreaterThan(80);
    expect(down).toBeLessThan(200);
  }, 30_000);
});
