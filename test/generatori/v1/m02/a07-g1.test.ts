// V1.M02.A07.g1 (razionali e irrazionali, scelta multipla): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m02/a07-g1";
import { toLatex } from "../../../../src/motore/expr";
import { expectTolLevel } from "../../livello4";

describe("V1.M02.A07.g1 — razionali e irrazionali", () => {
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

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    const kinds = new Map<string, number>();
    const errors = expectTolLevel(generator, 400, ({ prompt }) => {
      const kind = /\*\*([^*]+)\*\*/.exec(prompt)?.[1] ?? "";
      kinds.set(kind, (kinds.get(kind) ?? 0) + 1);
    });
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...kinds.keys()].sort()).toEqual(["irrazionale", "può", "razionale", "sicuramente"]);
    for (const [kind, count] of kinds) expect(count, kind).toBeGreaterThan(40);
  }, 30_000);

  it("l'indizio parla di un gruppo che si ripete, non delle cifre: con dieci cifre si ripetono per forza (D02-10)", () => {
    let withZeros = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 1000; seed < 1200; seed++) {
        const { hints, answer } = generateExercise(generator, level, seed);
        for (const hint of hints) expect(hint, `livello ${level}, seme ${seed}`).not.toMatch(/non ripetersi mai|non si ripet/);
        // 0,8080080008…: irrazionale, ma con due sole cifre che si ripetono di continuo.
        if (answer.kind === "choice" && /0\{,\}(\d)0\1(?:0|\1)+/.test(answer.correct)) {
          withZeros += 1;
          expect(hints.join(" "), `livello ${level}, seme ${seed}`).toContain("gruppo");
        }
      }
    }
    expect(withZeros).toBeGreaterThan(10);
  });
});
