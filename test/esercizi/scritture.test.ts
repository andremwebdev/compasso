// I modi normali di scrivere una risposta giusta (controllo generale, causa K4): valgono, oppure l'app
// chiede di riscriverla senza contare un errore. Mai «sbagliato» a chi ha fatto il conto giusto.

import { describe, expect, it } from "vitest";
import { previewText } from "../../src/app/risposta/preview";
import { approx, evaluateResponse, exact, generateExercise, type AnswerSpec, type Evaluation, type Exercise } from "../../src/esercizi";
import { findGenerator } from "../../src/generatori";
import { decimal, frac, num, sqrt, sym, type Expr } from "../../src/motore/expr";
import { matrix } from "../../src/motore/linalg";

const exerciseWith = (answer: AnswerSpec): Exercise => ({ generator: "V1.M02.A01.g1", level: 1, seed: 0, prompt: "Prova", answer, steps: [{ text: "…" }], hints: ["a", "b"] });
const number = (correct: Expr, patch: Partial<Extract<AnswerSpec, { kind: "number" }>> = {}): Exercise => exerciseWith({ kind: "number", correct, wrong: [], mode: exact, ...patch });
const judge = (exercise: Exercise, text: string): Evaluation => evaluateResponse(exercise, { kind: "text", text });
/** L'esito in una parola: «correct», «invalid», oppure il codice dell'errore. */
const verdict = (evaluation: Evaluation): string => (evaluation.outcome === "wrong" ? evaluation.error : evaluation.outcome);
const real = (code: string, level: 1 | 2 | 3 | 4 | 5, seed: number): Exercise => generateExercise(findGenerator(code)!, level, seed);

describe("numeri sopra il mille (D03-05)", () => {
  it("il punto delle migliaia, all'italiana, e lo spazio, come li scrive l'app", () => {
    for (const text of ["12000", "12.000", "12 000", "12\u00a0000", "+12.000"]) expect(verdict(judge(number(num(12000)), text)), text).toBe("correct");
    expect(verdict(judge(number(num(1234567)), "1.234.567"))).toBe("correct");
    expect(verdict(judge(number(decimal("1234,5")), "1.234,5"))).toBe("correct");
    expect(verdict(judge(number(num(-6528)), "-6.528"))).toBe("correct");
    // Non vale più per il dodici.
    expect(verdict(judge(number(num(12)), "12.000"))).not.toBe("correct");
  });

  it("chi usa il punto per i decimali è capito lo stesso", () => {
    expect(verdict(judge(number(decimal("0,125")), "0.125"))).toBe("correct");
    expect(verdict(judge(number(decimal("1,125")), "1.125"))).toBe("correct");
    expect(verdict(judge(number(decimal("1,5")), "1.5"))).toBe("correct");
    expect(verdict(judge(number(sqrt(5), { mode: approx(0.0005) }), "2.236"))).toBe("correct");
    // Un decimale dove serve la forma esatta resta un errore di forma, non «non classificato».
    expect(verdict(judge(number(frac(9, 8)), "1.125"))).toBe("FORMA.DECIMALE");
    expect(verdict(judge(number(sqrt(2)), "1.414"))).toBe("FORMA.DECIMALE");
  });

  it("nell'anteprima si vede come è stato letto", () => {
    const latex = (text: string): string | null => {
      const preview = previewText({ kind: "expression", complex: false }, text);
      return preview.kind === "ok" ? preview.latex : null;
    };
    expect(latex("12.000")).toBe("12000");
    expect(latex("160 000")).toBe("160000");
    expect(latex("0.125")).toBe("0{,}125");
    expect(latex("1.5")).toBe("1{,}5");
  });

  it("l'esercizio della parte 3: 12.000 e 11.000 nelle caselle, e «12000 euro» non è un errore", () => {
    const exercise = real("V1.M07.A06.g1", 2, 2001);
    const cells = (a: string, b: string): Evaluation => evaluateResponse(exercise, { kind: "matrix", cells: [[a], [b]] });
    expect(verdict(cells("12000", "11000"))).toBe("correct");
    expect(verdict(cells("12.000", "11.000"))).toBe("correct");
    expect(verdict(cells("12000 euro", "11000 euro"))).toBe("invalid");
    // Dove la risposta giusta ha delle lettere, le lettere si possono scrivere.
    const letters = exerciseWith({ kind: "matrix", correct: matrix([[sym("k")], [num(1)]]), wrong: [] });
    expect(verdict(evaluateResponse(letters, { kind: "matrix", cells: [["k"], ["1"]] }))).toBe("correct");
  });
});
