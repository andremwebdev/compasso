// V1.M08.A08.g1 (trasformazioni dei grafici): verifica automatica, coordinate scritte nelle caselle
// come le scrive Andrea e riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a08-g1";
import { evaluate, toLatex, type Expr } from "../../../../src/motore/expr";
import type { Matrix } from "../../../../src/motore/linalg";
import { parseExpression } from "../../../../src/motore/parser";

/** Le caselle come le riempirebbe Andrea: una per riga, con la frazione scritta a/b. */
const cells = (m: Matrix): string[][] => m.rows.map((row) => row.map((entry) => toLatex(entry).replace(/\\frac\{(\d+)\}\{(\d+)\}/, "$1/$2")));

/** Un numero scritto nel testo: 8, -3, \frac{1}{2}. */
const parsed = (latex: string): Expr => {
  const result = parseExpression(latex.replace(/\\frac\{(-?\d+)\}\{(\d+)\}/, "$1/$2"));
  if (!result.ok) throw new Error(latex);
  return result.value;
};

describe("V1.M08.A08.g1 — trasformazioni dei grafici", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("il punto nelle caselle è giusto e gli errori tipici sono riconosciuti (almeno due, tre dal livello 2)", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        if (exercise.answer.kind !== "matrix") throw new Error(where);
        const { correct, wrong } = exercise.answer;
        expect(wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(correct) }).outcome, where).toBe("correct");
        for (const candidate of wrong) {
          errors.add(candidate.error);
          expect(evaluateResponse(exercise, { kind: "matrix", cells: cells(candidate.value) }), where).toMatchObject({ outcome: "wrong", error: candidate.error });
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("al livello 3 il testo dice quale trasformazione: la risposta giusta è una sola (D03-08)", () => {
    // 1/(2x − 4) + 3 si può leggere f(2x − 4) + 3 oppure ½·f(x − 2) + 3, e P andrebbe in due punti diversi.
    for (let seed = 0; seed < 400; seed++) {
      const exercise = generateExercise(generator, 3, seed);
      const where = `seme ${seed}: ${exercise.prompt}`;
      const [, start, a, b, sign, k, dSign, d] = /P\((.+?);.*? di \$y = (-?\d*)\\?,?f\((\d)x (?:([+-]) (\d+))\) ([+-]) (\d+)\$, cioè \$y = /.exec(exercise.prompt) ?? [];
      expect(start, where).toBeDefined();
      if (exercise.answer.kind !== "matrix") throw new Error(where);
      const inside = (sign === "-" ? -1 : 1) * Number(k);
      const factor = a === "" ? 1 : a === "-" ? -1 : Number(a);
      const y0 = evaluate(parsed(/;\\ (.+?)\)\$ sta/.exec(exercise.prompt)?.[1] as string));
      const [u, v] = exercise.answer.correct.rows.map((row) => evaluate(row[0] as Expr)) as [number, number];
      // f(bx + k) prende il valore f(x₀) dove bx + k = x₀.
      expect(u, where).toBeCloseTo((Number(start) - inside) / Number(b), 9);
      expect(v, where).toBeCloseTo(factor * y0 + (dSign === "-" ? -1 : 1) * Number(d), 9);
    }
  });

  it("al livello 3 il coefficiente della x va raccolto", () => {
    const exercise = generateExercise(generator, 3, 1);
    expect(exercise.prompt).toContain("\\sqrt{3x + 6} - 1");
    expect(evaluateResponse(exercise, { kind: "matrix", cells: [["1"], ["2"]] }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "matrix", cells: [["-3"], ["2"]] })).toMatchObject({ outcome: "wrong", error: "FUNZ.FATTORE_NON_RACCOLTO" });
    expect(evaluateResponse(exercise, { kind: "matrix", cells: [["25"], ["2"]] })).toMatchObject({ outcome: "wrong", error: "FUNZ.DILATAZIONE_ORIZZONTALE" });
  });
});
