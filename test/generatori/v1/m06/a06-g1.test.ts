// V1.M06.A06.g1 (disequazioni irrazionali): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a06-g1";
import { setText } from "../../scrivi";

describe("V1.M06.A06.g1 — disequazioni irrazionali", () => {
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
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("escono tutti gli errori tipici, i due schemi e i casi con un numero", () => {
    const errors = new Set<string>();
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "set") continue;
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
        const text = exercise.steps.map((item) => item.text).join(" ");
        if (text.includes("un sistema.")) kinds.add("minore");
        if (text.includes("due sistemi")) kinds.add("maggiore");
        if (text.includes("Isola la radice")) kinds.add("da isolare");
        if (exercise.prompt.includes("x^{2}")) kinds.add("trinomio");
      }
    }
    expect([...kinds].sort()).toEqual(["da isolare", "maggiore", "minore", "trinomio"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("lo schema «minore» ha bisogno di B > 0, lo schema «maggiore» unisce due sistemi", () => {
    const exercise = generateExercise(generator, 2, 3);
    expect(exercise.prompt).toBe("Risolvi la disequazione $\\sqrt{3x + 18} > x$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "[-6; 6)" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x < 6" })).toMatchObject({ outcome: "wrong", error: "COND.RADICE_PARI" });
    expect(evaluateResponse(exercise, { kind: "text", text: "∅" })).toMatchObject({ outcome: "wrong", error: "DISEQ.UNIONE_INTERSEZIONE" });
  });
});
