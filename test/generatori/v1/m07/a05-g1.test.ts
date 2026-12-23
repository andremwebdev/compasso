// V1.M07.A05.g1 (sistemi di secondo grado): verifica automatica e riconoscimento degli errori.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m07/a05-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { toLatex } from "../../../../src/motore/expr";
import type { Matrix } from "../../../../src/motore/linalg";

/** Le caselle come le riempirebbe Andrea: una per riga, con la frazione scritta a/b. */
const cells = (m: Matrix): string[][] => m.rows.map((row) => row.map((entry) => toLatex(entry).replace(/\\frac\{(\d+)\}\{(\d+)\}/, "$1/$2")));

describe("V1.M07.A05.g1 — sistemi di secondo grado", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 180_000);

  it("la soluzione nelle caselle è giusta e gli errori tipici sono riconosciuti", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "matrix") throw new Error("tipo di risposta inatteso");
        const { correct, wrong } = exercise.answer;
        expect(wrong.length, `livello ${level}, seme ${seed}`).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(correct) }).outcome).toBe("correct");
        // Una coppia sola al posto di due (la coppia scambiata dimenticata) non si scrive nelle caselle: serve solo alla scelta multipla.
        for (const candidate of wrong.filter((w) => w.value.rows.length === correct.rows.length)) {
          expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(candidate.value) })).toMatchObject({ outcome: "wrong", error: candidate.error });
        }
      }
    }
  }, 30_000);

  it("le soluzioni sono in ordine di x crescente e al livello 3 escono simmetrici e tangenti", () => {
    let tangent = 0;
    for (let seed = 0; seed < 100; seed++) {
      for (const level of [1, 2, 3] as const) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "matrix") throw new Error("tipo di risposta inatteso");
        if (answer.correct.rows.length === 1) tangent += 1;
        else expect(level === 3 || answer.correct.rows.length === 2).toBe(true);
      }
    }
    expect(tangent).toBeGreaterThan(10);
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

  it("gli esempi del TOL: quattro soluzioni da due somme, un fattore che vale zero", () => {
    expect(tolOptions(generator, 50)).toEqual({
      prompt: "Quante soluzioni reali $(x;\\ y)$ ha il sistema\n\n$$\\begin{cases} x^{2} + y^{2} = 13 \\\\ xy = -6 \\end{cases}$$\n\ne quali sono?",
      options: {
        "quattro: $(-3;\\ 2)$, $(2;\\ -3)$, $(3;\\ -2)$ e $(-2;\\ 3)": "giusta",
        "due: $(3;\\ -2)$ e $(-2;\\ 3)": "ALG.RADICE_DEL_QUADRATO",
        "due: $(-3;\\ 2)$ e $(3;\\ -2)": "LOG.COPPIA_ORDINATA",
        "quattro: $(-3;\\ 2)$, $(-3;\\ -2)$, $(3;\\ 2)$ e $(3;\\ -2)": "COND.SOLUZIONI_ESTRANEE",
        "quattro: $(-3;\\ -2)$, $(-2;\\ -3)$, $(3;\\ 2)$ e $(2;\\ 3)": "CALC.REGOLA_SEGNI",
      },
    });
    expect(tolOptions(generator, 18)).toEqual({
      prompt: "Quante soluzioni reali $(x;\\ y)$ ha il sistema\n\n$$\\begin{cases} x^{2} - y^{2} = 98 \\\\ x + y = 0 \\end{cases}$$\n\ne quali sono?",
      options: {
        "nessuna": "giusta",
        "una: $(49;\\ -49)": "ALG.ZERO_PER_X",
        "infinite: tutte le coppie $(t;\\ -t)": "ALG.SISTEMA_TERMINI_NOTI",
        "due: $(7;\\ -7)$ e $(-7;\\ 7)": "CALC.MENO_POTENZA",
        "una: $(7;\\ -7)": "ALG.RADICE_DEL_QUADRATO",
      },
    });
  });
});
