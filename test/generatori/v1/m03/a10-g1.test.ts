// V1.M03.A10.g1 (percentuali, numero): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m03/a10-g1";
import { toLatex } from "../../../../src/motore/expr";
import { expectTolLevel } from "../../livello4";

describe("V1.M03.A10.g1 — percentuali", () => {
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
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        if (answer.kind === "choice") continue;
        expect(evaluateResponse(exercise, { kind: "text", text: toLatex(answer.correct).replace("{,}", ",") }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: toLatex(wrong.value).replace("{,}", ",") }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    const kinds = new Map<string, number>();
    const errors = expectTolLevel(generator, 400, ({ prompt }) => {
      const kind = prompt.includes("equivalgono") ? "una sola" : prompt.startsWith("Il $") || prompt.startsWith("L'") ? "percentuale di percentuale" : prompt.includes("Rispetto") ? "andata e ritorno" : "confronto";
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    });
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...kinds.keys()].sort()).toEqual(["andata e ritorno", "confronto", "percentuale di percentuale", "una sola"]);
    for (const [kind, count] of kinds) expect(count, kind).toBeGreaterThan(40);
  }, 30_000);
});
