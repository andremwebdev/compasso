// V1.M12.A06.g1 (la circonferenza): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a06-g1";
import { checkAnswers } from "./helpers";

describe("V1.M12.A06.g1 — la circonferenza", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    checkAnswers(generator, [2, 3, 3]);
  }, 90_000);

  it("l'equazione va scritta sviluppata: la forma con i quadrati è giusta ma non nella forma richiesta", () => {
    const exercise = generateExercise(generator, 2, 0);
    expect(exercise.prompt).toContain("C\\left(4;\\ -1\\right)");
    expect(evaluateResponse(exercise, { kind: "text", text: "x^2+y^2-8x+2y+12" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "(x-4)^2+(y+1)^2-5" })).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA" });
  });
});
