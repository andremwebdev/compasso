// V1.M07.A02.g1 (sistemi lineari con un parametro): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a02-g1";
import { expectTolLevel, tolOptions } from "../../livello4";

describe("V1.M07.A02.g1 — sistemi lineari con un parametro", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 180_000);

  const ALWAYS = "Determinato per ogni valore di $k$.";

  it("tre affermazioni sbagliate per ogni seme, ognuna con il suo errore (due errori se il sistema è sempre determinato)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        expect(exercise.answer.wrong.length, `livello ${level}, seme ${seed}`).toBe(3);
        expect(new Set(exercise.answer.wrong.map((wrong) => wrong.error)).size).toBe(exercise.answer.correct === ALWAYS ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("«determinato per ogni valore di k» a volte è la risposta giusta, a tutti i livelli (D01-06)", () => {
    for (const level of [1, 2, 3] as const) {
      const right = Array.from({ length: 400 }, (_, seed) => generateExercise(generator, level, seed)).filter(({ answer }) => answer.kind === "choice" && answer.correct === ALWAYS);
      expect(right.length, `livello ${level}`).toBeGreaterThan(35);
      expect(right.length, `livello ${level}`).toBeLessThan(90);
    }
  });

  it("al livello 2, se due valori sono speciali, uno è impossibile e l'altro indeterminato", () => {
    for (let seed = 0; seed < 100; seed++) {
      const { answer } = generateExercise(generator, 2, seed);
      if (answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
      if (answer.correct === ALWAYS) continue;
      expect(answer.correct).toContain("impossibile");
      expect(answer.correct).toContain("indeterminato");
    }
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore; con gli altri livelli escono tutti i codici dichiarati", () => {
    const errors = expectTolLevel(generator, 400);
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind === "truefalse") {
          if (answer.error) errors.add(answer.error);
        } else if (answer.kind !== "ordering") for (const wrong of answer.wrong) errors.add(wrong.error);
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("gli esempi del TOL: la formula che non vale dappertutto, un'equazione che perde le incognite", () => {
    expect(tolOptions(generator, 476)).toEqual({
      prompt: "Quale affermazione sul sistema\n\n$$\\begin{cases} kx + 2y = 4 \\\\ 2x + ky = -4 \\end{cases}$$\n\nè **vera**?",
      options: {
        "Per $k = 2$ non ha soluzioni.": "giusta",
        "Per $k = -2$ ha una sola soluzione, $(-1;\\ 1)$.": "ALG.PARAMETRO_COEFFICIENTE",
        "Non ha soluzioni né per $k = -2$ né per $k = 2$.": "ALG.SISTEMA_TERMINI_NOTI",
        "Per $k = -2$ non ha soluzioni.": "ALG.SISTEMA_TERMINI_NOTI",
        "Ha una sola soluzione per ogni $k$ diverso da $2$.": "ALG.RADICE_DEL_QUADRATO",
      },
    });
    expect(tolOptions(generator, 6)).toEqual({
      prompt: "Per quali valori reali di $k$ il sistema\n\n$$\\begin{cases} -4x + \\left(k - 2\\right)y = k + 6 \\\\ \\left(k + 2\\right)x - \\left(k + 2\\right)y = k + 5 \\end{cases}$$\n\nè **impossibile**?",
      options: {
        "per $k = -2$ e per $k = 6": "giusta",
        "solo per $k = 6": "ALG.PARAMETRO_COEFFICIENTE",
        "per nessun valore di $k": "ALG.SISTEMA_TERMINI_NOTI",
        "solo per $k = -2": "ALG.SISTEMA_TERMINI_NOTI",
        "per ogni $k$ diverso da $-2$ e da $6": "LOG.ALTRA_DOMANDA",
      },
    });
  });
});
