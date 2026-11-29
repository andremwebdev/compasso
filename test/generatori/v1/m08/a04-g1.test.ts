// V1.M08.A04.g1 (funzione composta): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, i tre compiti (valore, formula, dominio).

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a04-g1";
import { plainText, setText } from "../../scrivi";

describe("V1.M08.A04.g1 — funzione composta", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno due, tre dal livello 2) sono riconosciute con il loro codice", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "number" && answer.kind !== "expression" && answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        if (answer.kind === "set") {
          expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
          for (const wrong of answer.wrong) expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        } else {
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
          for (const wrong of answer.wrong) expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("escono tutti gli errori tipici e i tre compiti", () => {
    const errors = new Set<string>();
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const { answer } = exercise;
        if (answer.kind !== "number" && answer.kind !== "expression" && answer.kind !== "set") continue;
        kinds.add(answer.kind);
        answer.wrong.forEach((wrong) => errors.add(wrong.error));
      }
    }
    expect([...kinds].sort()).toEqual(["expression", "number", "set"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("il dominio si trova prima di semplificare: (√(x − 2))² vale x, ma solo per x ≥ 2", () => {
    const exercise = generateExercise(generator, 3, 6);
    expect(exercise.prompt).toBe("Siano $f(t) = t^{2}$ e $g(x) = \\sqrt{x - 2}$. Trova il dominio di $f \\circ g$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≥ 2" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "ℝ" })).toMatchObject({ outcome: "wrong", error: "COND.DOMINIO_COMPOSTA" });
  });
});
