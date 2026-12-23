// V1.M07.A04.g1 (rette incidenti, parallele, coincidenti): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a04-g1";
import { expectTolLevel, tolOptions } from "../../livello4";

describe("V1.M07.A04.g1 — rette incidenti, parallele, coincidenti", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 180_000);

  it("tre affermazioni sbagliate per ogni seme, ognuna con il suo errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        expect(exercise.answer.wrong.length, `livello ${level}, seme ${seed}`).toBe(3);
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("ai livelli 1 e 2 escono le tre posizioni, al livello 3 una retta è parallela a un asse", () => {
    for (const level of [1, 2] as const) {
      const seen = new Set<string>();
      for (let seed = 0; seed < 200; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind === "choice") seen.add(answer.correct.split(": ").pop() ?? "");
      }
      expect(seen.size, `livello ${level}`).toBe(3);
    }
    for (let seed = 0; seed < 40; seed++) {
      expect(generateExercise(generator, 3, seed).steps[0]?.text).toMatch(/verticale|orizzontale/);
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

  it("gli esempi del TOL: due parametri, la stessa inclinazione per due valori di k", () => {
    expect(tolOptions(generator, 37)).toEqual({
      prompt: "Nel sistema\n\n$$\\begin{cases} 7x - 2y = 8 \\\\ hx + 2y = k \\end{cases}$$\n\n$h$ e $k$ sono due numeri reali fissati. Le due rette rappresentate dalle equazioni **coincidono** se e solo se:",
      options: {
        "h = -7$ e $k = -8": "giusta",
        "h = -7$, per ogni valore di $k": "ALG.SISTEMA_TERMINI_NOTI",
        "h = 7$ e $k = -8": "CALC.REGOLA_SEGNI",
        "h = -7$ e $k \\ne -8": "ALG.SISTEMA_TERMINI_NOTI",
        "h \\ne -7$, per ogni valore di $k": "LOG.ALTRA_DOMANDA",
      },
    });
    expect(tolOptions(generator, 3)).toEqual({
      prompt: "Le due equazioni del sistema\n\n$$\\begin{cases} y = k^{2}x + 3k - 10 \\\\ y = \\left(3k + 18\\right)x + k + 2 \\end{cases}$$\n\nsono due rette per ogni valore di $k$. Per quali valori reali di $k$ **coincidono**?",
      options: {
        "solo per $k = 6": "giusta",
        "per $k = -3$ e per $k = 6": "ALG.SISTEMA_TERMINI_NOTI",
        "solo per $k = -6": "ALG.SEGNI_FATTORI",
        "solo per $k = -3": "ALG.SISTEMA_TERMINI_NOTI",
        "per nessun valore di $k": "ALG.PARAMETRO_COEFFICIENTE",
      },
    });
  });
});
