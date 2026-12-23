// V1.M08.A02.g1 (dominio naturale): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste e tutte le forme di funzione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a02-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { setText } from "../../scrivi";

describe("V1.M08.A02.g1 — dominio naturale", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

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

  it("escono tutti gli errori tipici e tutte le forme", () => {
    // Livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore.
    const errors = expectTolLevel(generator, 400);
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "set") continue;
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
        const { prompt } = exercise;
        if (/= \\frac\{\\sqrt/.test(prompt)) kinds.add("radice e frazione");
        else if (/= \\frac\{\d\}\{\\sqrt/.test(prompt)) kinds.add("radice al denominatore");
        else if (prompt.includes("\\sqrt{\\frac")) kinds.add("radice di una frazione");
        else if (prompt.includes("\\sqrt{") && prompt.includes("x^{2}")) kinds.add("radice di un trinomio");
        else if (prompt.includes("\\sqrt{")) kinds.add("radice");
        else kinds.add("frazione");
      }
    }
    expect([...kinds].sort()).toEqual(["frazione", "radice", "radice al denominatore", "radice di un trinomio", "radice di una frazione", "radice e frazione"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("un caso a mano: la radice di una frazione", () => {
    const exercise = generateExercise(generator, 3, 0);
    expect(exercise.prompt).toBe("Trova il dominio naturale di $f(x) = \\sqrt{\\frac{x - 1}{x + 1}}$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "(-∞; -1) ∪ [1; +∞)" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "(-∞; -1] ∪ [1; +∞)" })).toMatchObject({ outcome: "wrong", error: "COND.DENOMINATORE" });
    expect(evaluateResponse(exercise, { kind: "text", text: "[1; +∞)" })).toMatchObject({ outcome: "wrong", error: "DISEQ.SEGNO_DENOMINATORE" });
  });

  it("gli esempi del TOL: un quadrato sotto radice al denominatore, un denominatore che non si annulla mai", () => {
    expect(tolOptions(generator, 7)).toEqual({
      prompt: "Il dominio naturale di $f(x) = \\frac{1}{\\sqrt{x^{2} - 4x + 4}}$ è:",
      options: {
        "\\left(-\\infty; 2\\right) \\cup \\left(2; +\\infty\\right)": "giusta",
        "\\left(2; +\\infty\\right)": "ALG.RADICE_DEL_QUADRATO",
        "\\mathbb{R}": "COND.DENOMINATORE",
        "\\left(-\\infty; -2\\right) \\cup \\left(-2; +\\infty\\right)": "CALC.SEGNO_TRASPORTO",
        "\\left(-\\infty; 2\\right)": "DISEQ.ZERO_DOPPIO",
      },
    });
    expect(tolOptions(generator, 3)).toEqual({
      prompt: "Il dominio naturale di $f(x) = \\frac{x - 2}{\\sqrt{x + 8} + 1}$ è:",
      options: {
        "\\left[-8; +\\infty\\right)": "giusta",
        "\\left[-8; -7\\right) \\cup \\left(-7; +\\infty\\right)": "COND.SOLUZIONI_ESTRANEE",
        "\\mathbb{R}": "COND.RADICE_PARI",
        "\\left(-8; +\\infty\\right)": "DISEQ.ESTREMI",
        "\\left[8; +\\infty\\right)": "CALC.SEGNO_TRASPORTO",
      },
    });
  });
});
