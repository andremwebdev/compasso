// V1.M04.A08.g1 (MCD e mcm di polinomi): verifica automatica e vincolo di forma «scomposta».

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m04/a08-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { expand } from "../../../../src/motore/algebra/expand";
import { toLatex } from "../../../../src/motore/expr";

/** Il LaTeX di un polinomio o di un prodotto, riscritto come lo si scrive con la tastiera. */
const typed = (latex: string): string => latex.replace(/\\left|\\right/g, "").replace(/\^\{(\d+)\}/g, "^$1");

describe("V1.M04.A08.g1 — MCD e mcm di polinomi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("ogni esercizio ha almeno due risposte sbagliate previste, tre dal livello 2", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 400; seed++) {
        const { answer, prompt } = generateExercise(generator, level, seed);
        if (answer.kind !== "expression") throw new Error("tipo di risposta inatteso");
        // Dal livello 2 in su servono tre risposte sbagliate: l'esercizio può diventare una scelta multipla.
        expect(answer.wrong.length, `livello ${level}, seme ${seed}: ${prompt}`).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
      }
    }
  });

  it("la risposta scomposta è giusta, il polinomio sviluppato è un errore di forma, gli errori tipici sono riconosciuti", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 60; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "expression") throw new Error("tipo di risposta inatteso");
        const { correct, wrong } = exercise.answer;
        expect(evaluateResponse(exercise, { kind: "text", text: typed(toLatex(correct)) }).outcome).toBe("correct");
        // Equivalente ma non scomposto: FORMA.NON_RICHIESTA, con il motivo (se sviluppato è davvero diverso:
        // un MCD come x − 2 è già sviluppato).
        if (toLatex(expand(correct)) !== toLatex(correct)) {
          const unfactored = evaluateResponse(exercise, { kind: "text", text: typed(toLatex(expand(correct))) });
          expect(unfactored).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA", cause: "form" });
        }
        for (const candidate of wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: typed(toLatex(candidate.value)) })).toMatchObject({ outcome: "wrong", error: candidate.error });
        }
      }
    }
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore; con gli altri livelli escono tutti i codici dichiarati", () => {
    const errors = expectTolLevel(generator, 300);
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error("tipo di risposta inatteso");
        for (const wrong of answer.wrong) errors.add(wrong.error);
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("gli esempi del TOL: il MCD di tre polinomi, il polinomio che manca", () => {
    expect(tolOptions(generator, 6241)).toEqual({
      prompt: "Il MCD dei polinomi $x^{3} - 4x$, $x^{2} - 4x + 4$ e $x^{4} - 16$ è:",
      options: {
        "x - 2": "giusta",
        "\\left(x - 2\\right)\\left(x + 2\\right)": "ALG.MCD_MCM",
        "\\left(x - 2\\right)^{2}": "ALG.MCD_MCM",
        "x\\left(x - 2\\right)\\left(x + 2\\right)\\left(x^{2} + 4\\right)": "ALG.MCD_MCM",
        "x\\left(x - 2\\right)^{2}\\left(x + 2\\right)\\left(x^{2} + 4\\right)": "ALG.MCD_MCM",
      },
    });
    expect(tolOptions(generator, 32)).toEqual({
      prompt: "Il MCD dei polinomi $A$ e $B$ è $\\left(x - 2\\right)\\left(x - 3\\right)$ e il loro mcm è $x\\left(x - 2\\right)^{2}\\left(x - 3\\right)^{2}$. Se $A = x^{3} - 7x^{2} + 16x - 12$, allora $B$ può essere:",
      options: {
        "x\\left(x - 2\\right)\\left(x - 3\\right)^{2}": "giusta",
        "x\\left(x - 3\\right)": "ALG.MCD_MCM",
        "x\\left(x - 2\\right)^{2}\\left(x - 3\\right)^{2}": "ALG.MCD_MCM",
        "x\\left(x - 2\\right)\\left(x - 3\\right)": "ALG.MCD_MCM",
        "\\left(x - 2\\right)\\left(x - 3\\right)": "ALG.MCD_MCM",
      },
    });
  });
});
