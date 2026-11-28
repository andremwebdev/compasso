// V1.M06.A05.g1 (sistemi di disequazioni): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a05-g1";
import { setText } from "../../scrivi";

describe("V1.M06.A05.g1 — sistemi di disequazioni", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno tre) sono riconosciute con il loro codice", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("escono tutti gli errori tipici e tutti i casi della lezione", () => {
    const errors = new Set<string>();
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "set") continue;
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
        if (exercise.prompt.includes("doppia disuguaglianza")) kinds.add("doppia");
        if (exercise.prompt.includes("\\frac")) kinds.add("fratta");
        if (exercise.answer.correct.kind === "realset" && exercise.answer.correct.pieces.length === 0) kinds.add("vuoto");
        if (exercise.steps.some((item) => item.text.includes("\\Delta < 0"))) kinds.add("senza zeri");
      }
    }
    expect([...kinds].sort()).toEqual(["doppia", "fratta", "senza zeri", "vuoto"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("le soluzioni si intersecano, e ogni estremo si controlla", () => {
    const exercise = generateExercise(generator, 1, 3);
    expect(exercise.prompt).toBe("Risolvi il sistema $\\begin{cases} x - 4 \\ge -7 \\\\ -3x + 5 \\ge -13 \\end{cases}$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "-3 ≤ x ≤ 6" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "ℝ" })).toMatchObject({ outcome: "wrong", error: "DISEQ.UNIONE_INTERSEZIONE" });
    expect(evaluateResponse(exercise, { kind: "text", text: "(-3; 6)" })).toMatchObject({ outcome: "wrong", error: "DISEQ.ESTREMI" });
  });
});
