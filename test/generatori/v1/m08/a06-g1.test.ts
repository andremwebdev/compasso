// V1.M08.A03.g1 (monotonia e parità; vero o falso): verifica automatica e valutazione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a06-g1";
import { expectTolLevel, tolOptions } from "../../livello4";

describe("V1.M08.A06.g1 — monotonia e parità", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta giusta è accettata, il contrario dà il suo errore (o NON_CLASSIFICATO)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "truefalse") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(evaluateResponse(exercise, { kind: "truefalse", value: answer.correct }).outcome, where).toBe("correct");
        const contrary = evaluateResponse(exercise, { kind: "truefalse", value: !answer.correct });
        expect(contrary.outcome === "wrong" ? contrary.error : contrary.outcome, where).toBe(answer.error ?? "NON_CLASSIFICATO");
      }
    }
  }, 30_000);

  it("a ogni livello le affermazioni vere e quelle false sono più o meno metà e metà, ed escono tutte le affermazioni", () => {
    const kinds = new Set<string>();
    // Livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore.
    const errors = expectTolLevel(generator, 400);
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      for (let seed = 0; seed < 400; seed++) {
        const { answer, prompt } = generateExercise(generator, level, seed);
        if (answer.kind !== "truefalse") continue;
        if (answer.correct) truths += 1;
        if (answer.error) errors.add(answer.error);
        for (const word of ["pari»", "dispari»", "crescente", "decrescente", "con dominio", "nel suo dominio", "\\sqrt", "\\left|"]) if (prompt.includes(word)) kinds.add(word);
      }
      expect(truths, `livello ${level}`).toBeGreaterThan(140);
      expect(truths, `livello ${level}`).toBeLessThan(260);
    }
    expect(kinds.size).toBe(8);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("una funzione pari: chi sbaglia le parentesi di (−x)ⁿ risponde il contrario", () => {
    const exercise = generateExercise(generator, 1, 6);
    expect(exercise.prompt).toBe("Sia $f(x) = 3x^{6} + 5$. L'affermazione «$f$ è pari» è vera o falsa?");
    expect(evaluateResponse(exercise, { kind: "truefalse", value: true }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "truefalse", value: false })).toMatchObject({ outcome: "wrong", error: "CALC.MENO_POTENZA" });
  });

  it("gli esempi del TOL: un dato che manca davvero, che cosa è sicuro di una funzione crescente", () => {
    expect(tolOptions(generator, 1)).toEqual({
      prompt: "Le funzioni $f$ e $g$ sono definite in tutto $\\mathbb{R}$; $f$ è dispari, $g$ è pari, $f(4) = -1$ e $g(4) = 7$. Il valore di $f(-4) + 3g(-4) + g(0)$ è:",
      options: {
        "non si può dire: $g(0)$ non è dato": "giusta",
        "22": "LOG.DA_UN_ESEMPIO",
        "20": "CALC.REGOLA_SEGNI",
        "-20": "LOG.DA_UN_ESEMPIO",
        "-22": "CALC.MENO_POTENZA",
      },
    });
    expect(tolOptions(generator, 8)).toEqual({
      prompt: "La funzione $f$ è strettamente crescente in $\\mathbb{R}$. Non si sa altro. Quale affermazione è **sicuramente vera**?",
      options: {
        "l'equazione $f(x) = 0$ ha al più una soluzione": "giusta",
        "f(-4) = -f(4)": "LOG.DA_UN_ESEMPIO",
        "-f(1) < -f(3)": "DISEQ.VERSO_NON_INVERTITO",
        "f(4) > 0": "LOG.DA_UN_ESEMPIO",
        "f(-4) > f(-2)": "CALC.CONFRONTO_NUMERI",
      },
    });
  });
});
