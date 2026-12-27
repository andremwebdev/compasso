// V1.M06.A06.g1 (disequazioni irrazionali): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste, verso invertito e casi in cui la x sparisce.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m06/a06-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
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
    for (const error of expectTolLevel(generator, 200)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  });

  it("lo schema «minore» ha bisogno di B > 0, lo schema «maggiore» unisce due sistemi", () => {
    const exercise = generateExercise(generator, 2, 3);
    expect(exercise.prompt).toBe("Risolvi la disequazione $\\sqrt{3x + 18} > x$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "[-6; 6)" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "x < 6" })).toMatchObject({ outcome: "wrong", error: "COND.RADICE_PARI" });
    expect(evaluateResponse(exercise, { kind: "text", text: "∅" })).toMatchObject({ outcome: "wrong", error: "DISEQ.UNIONE_INTERSEZIONE" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore", () => {
    expect(expectTolLevel(generator, 300).size).toBeGreaterThanOrEqual(4);
  }, 60_000);

  it("gli esempi del TOL: la radice di una differenza di quadrati e il quadrato nascosto", () => {
    expect(tolOptions(generator, 1022)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\sqrt{x^{2} - 4} \\le x + 2$ è:",
      options: {
        "\\left\\{-2\\right\\} \\cup \\left[2; +\\infty\\right)": "giusta",
        "\\left(-\\infty; -2\\right] \\cup \\left[2; +\\infty\\right)": "ALG.RADICE_SOMMA",
        "\\left[-2; +\\infty\\right)": "COND.RADICE_PARI",
        "\\left[2; +\\infty\\right)": "DISEQ.ESTREMI",
        "\\left(2; +\\infty\\right)": "DISEQ.ESTREMI",
      },
    });
    expect(tolOptions(generator, 95)).toEqual({
      prompt: "L'insieme delle soluzioni di $\\sqrt{x^{2} - 6x + 9} < -2x - 6$ è:",
      options: {
        "\\left(-\\infty; -9\\right)": "giusta",
        "\\left(-\\infty; -1\\right)": "ALG.RADICE_DEL_QUADRATO",
        "\\left(-\\infty; -9\\right) \\cup \\left(-1; +\\infty\\right)": "COND.SOLUZIONI_ESTRANEE",
        "\\left(-\\infty; -3\\right)": "ALG.QUADRATO_BINOMIO",
        "\\left(-9; -3\\right)": "DISEQ.SECONDO_GRADO",
      },
    });
  });

  it("lo schema dell'indizio ha gli uguali dell'esercizio: con ≤ e ≥ serve B ≥ 0 (D03-02)", () => {
    const seen = { stretto: 0, largo: 0 };
    for (const level of [2, 3, 4] as const) {
      for (let seed = 5000; seed < 5160; seed++) {
        const { prompt, hints } = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${prompt}`;
        const wide = /\\[lg]e(?![a-z])/.test(prompt);
        const text = hints.join(" ");
        // A destra c'è un numero: il suo segno si vede, e gli schemi con B(x) non servono (D06-03).
        if (/(?:<|>|\\[lg]e) -?\d+\$/.test(prompt)) {
          expect(text, where).toContain("il numero che resta dall'altra parte");
          continue;
        }
        seen[wide ? "largo" : "stretto"] += 1;
        expect(text, where).toContain(wide ? "$A \\ge 0$, $B \\ge 0$, $A \\le B^2$" : "$A \\ge 0$, $B > 0$, $A < B^2$");
        expect(text, where).toContain(wide ? "\\{B \\ge 0,\\ A \\ge B^2\\}" : "\\{B \\ge 0,\\ A > B^2\\}");
      }
    }
    expect(seen.stretto).toBeGreaterThan(100);
    expect(seen.largo).toBeGreaterThan(100);
  });

  // Al livello 1 a destra c'è un numero, e la domanda arriva prima del teorema: niente B(x), niente due sistemi (D06-03).
  it("al livello 1 la soluzione guarda il segno del numero, senza gli schemi del teorema", () => {
    for (let seed = 0; seed < 300; seed++) {
      const { prompt, hints, steps } = generateExercise(generator, 1, seed);
      const text = [...hints, ...steps.map((step) => step.text)].join(" ");
      expect(text, prompt).not.toMatch(/\bB\b|sistemi/);
      expect(text, prompt).toContain("non è mai negativa");
    }
  });
});
