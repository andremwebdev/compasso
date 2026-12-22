// V1.M06.A07.g1 (disequazioni con valore assoluto): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a07-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { setText } from "../../scrivi";

describe("V1.M06.A07.g1 — disequazioni con valore assoluto", () => {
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
        const text = exercise.steps.map((item) => item.text).join(" ");
        if (text.includes("si **intersecano**")) kinds.add("minore");
        if (text.includes("si **uniscono**")) kinds.add("maggiore");
        if (text.includes("non è positivo")) kinds.add("numero non positivo");
        if (text.includes("Isola il valore assoluto")) kinds.add("da isolare");
        if (text.includes("B(x)")) kinds.add("x fuori");
        if (exercise.prompt.includes("x^{2}")) kinds.add("trinomio");
      }
    }
    expect([...kinds].sort()).toEqual(["da isolare", "maggiore", "minore", "numero non positivo", "trinomio", "x fuori"]);
    for (const error of expectTolLevel(generator, 200)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("minore: un sistema; maggiore: due pezzi da unire", () => {
    const exercise = generateExercise(generator, 1, 2);
    expect(exercise.prompt).toBe("Risolvi la disequazione $\\left|2x - 4\\right| \\le 2$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "1 ≤ x ≤ 3" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≤ 1 ∨ x ≥ 3" })).toMatchObject({ outcome: "wrong", error: "DISEQ.VALORE_ASSOLUTO" });
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≤ 3" })).toMatchObject({ outcome: "wrong", error: "DISEQ.VALORE_ASSOLUTO" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("gli esempi del TOL: due valori assoluti", () => {
    expect(tolOptions(generator, 23)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\left|2x - 1\\right| > \\left|x + 2\\right|$ è:",
      options: {
        "\\left(-\\infty; -\\frac{1}{3}\\right) \\cup \\left(3; +\\infty\\right)": "giusta",
        "\\left(3; +\\infty\\right)": "ALG.VALORE_ASSOLUTO_CASO",
        "\\left(-\\frac{1}{3}; +\\infty\\right)": "DISEQ.UNIONE_INTERSEZIONE",
        "\\left(-\\frac{1}{3}; 3\\right)": "DISEQ.SECONDO_GRADO",
        "\\left(-\\infty; -1\\right) \\cup \\left(1; +\\infty\\right)": "ALG.QUADRATO_BINOMIO",
      },
    });
  });
});
