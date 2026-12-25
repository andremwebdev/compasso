// V1.M06.A03.g1 (disequazioni prodotto): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a03-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { setText } from "../../scrivi";

describe("V1.M06.A03.g1 — disequazioni prodotto", () => {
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
        if (text.includes("è un quadrato")) kinds.add("quadrato");
        if (text.includes("non si annulla mai")) kinds.add("senza zeri");
        if (text.includes("Raccoglimento a gruppi")) kinds.add("gruppi");
        if (text.includes("raccoglimento totale")) kinds.add("totale");
        if (text.includes("il verso si inverte")) kinds.add("k − x");
      }
    }
    expect([...kinds].sort()).toEqual(["gruppi", "k − x", "quadrato", "senza zeri", "totale"]);
    for (const error of expectTolLevel(generator, 200)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("un prodotto non è un sistema: la tabella dei segni", () => {
    const exercise = generateExercise(generator, 1, 1);
    expect(exercise.prompt).toBe("Risolvi la disequazione $\\left(x - 4\\right)\\left(x + 2\\right)\\left(x + 5\\right) \\ge 0$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "-5 ≤ x ≤ -2 ∨ x ≥ 4" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x ≥ 4" })).toMatchObject({ outcome: "wrong", error: "DISEQ.UNIONE_INTERSEZIONE" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("l'esempio di docs/COMPOSTI.md: x³ ≤ x⁴", () => {
    expect(tolOptions(generator, 169)).toEqual({
      prompt: "L'insieme delle soluzioni di $x^{3} \\le x^{4}$ è:",
      options: {
        "\\left(-\\infty; 0\\right] \\cup \\left[1; +\\infty\\right)": "giusta",
        "\\left[1; +\\infty\\right)": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left\\{0\\right\\} \\cup \\left[1; +\\infty\\right)": "ALG.RADICE_DISPARI",
        "\\left(-\\infty; 0\\right) \\cup \\left(1; +\\infty\\right)": "DISEQ.ESTREMI",
        "\\left[0; 1\\right]": "CALC.REGOLA_SEGNI",
      },
    });
  });

  it("potenze con la stessa base: l'indizio chiede prima di tutto se il divisore può valere zero (D03-02)", () => {
    let seen = 0;
    for (let seed = 5000; seed < 5400; seed++) {
      const { prompt, hints } = generateExercise(generator, 4, seed);
      if (!hints[0].includes("viene voglia di dividere")) continue;
      expect(hints[0], `seme ${seed}: ${prompt}`).toContain("può valere zero");
      seen += 1;
    }
    expect(seen).toBeGreaterThan(20);
  });
});
