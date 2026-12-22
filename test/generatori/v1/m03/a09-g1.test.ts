// V1.M03.A09.g1 (stime e arrotondamenti, numero decimale e scelta multipla): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m03/a09-g1";
import { toLatex } from "../../../../src/motore/expr";
import { expectTolLevel } from "../../livello4";

describe("V1.M03.A09.g1 — stime e arrotondamenti", () => {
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
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(answer.kind === "number" ? 2 : 3);
        if (answer.kind === "choice") continue;
        expect(evaluateResponse(exercise, { kind: "text", text: toLatex(answer.correct).replace("{,}", ",") }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: toLatex(wrong.value).replace("{,}", ",") }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("livello 4 «TOL»: cinque intervalli di potenze di 10 per ogni seme, ognuno riconosciuto con il suo errore", () => {
    const kinds = new Map<string, number>();
    let between = 0;
    const errors = expectTolLevel(generator, 400, ({ prompt, answer }, where) => {
      if (answer.kind !== "choice") throw new Error(where);
      const kind = prompt.includes("\\dfrac") ? "quoziente" : prompt.includes("5^{") && prompt.includes("2^{") ? "due e cinque" : "potenza";
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
      const exponent = (text: string): number => Number(/10\^\{(-?\d+)\}/.exec(text)?.[1]);
      const others = answer.wrong.map((w) => exponent(w.value));
      if (others.includes(exponent(answer.correct) + 1) && others.includes(exponent(answer.correct) - 1)) between++;
    });
    // Gli errori dei livelli 1-3 sono solo i due sugli arrotondamenti e sulle potenze di 10.
    expect([...errors, "CALC.ARROTONDAMENTO"].sort()).toEqual([...generator.errors].sort());
    expect([...kinds.keys()].sort()).toEqual(["due e cinque", "potenza", "quoziente"]);
    for (const [kind, count] of kinds) expect(count, kind).toBeGreaterThan(50);
    // La giusta non si riconosce perché sta sempre in mezzo a due intervalli vicini.
    expect(between).toBeLessThan(200);
  }, 30_000);
});
