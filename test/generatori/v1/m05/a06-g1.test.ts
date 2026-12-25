// V1.M05.A06.g1 (equazioni irrazionali): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, soluzioni estranee.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m05/a06-g1";
import { solutionsText } from "../../scrivi";
import { evaluate } from "../../../../src/motore/expr";
import { parseExpression } from "../../../../src/motore/parser";

describe("V1.M05.A06.g1 — equazioni irrazionali", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: solutionsText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 30_000);

  it("al livello 3 escono equazioni impossibili e con soluzioni", () => {
    const kinds = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const { answer } = generateExercise(generator, 3, seed);
      if (answer.kind === "set" && answer.correct.kind === "realset") kinds.add(Math.min(answer.correct.pieces.length, 1));
    }
    expect([...kinds].sort()).toEqual([0, 1]);
  });

  it("la verifica dice in quale equazione si sostituisce, e lì il secondo membro vale davvero quello scritto (D02-27)", () => {
    const read = (latex: string) => {
      const parsed = parseExpression(latex.replace(/\\left|\\right/g, "").replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)").replace(/\^\{(\d+)\}/g, "^$1"));
      if (!parsed.ok) throw new Error(latex);
      return parsed.value;
    };
    let checked = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 2000; seed < 2300; seed++) {
        const { prompt, steps } = generateExercise(generator, level, seed);
        const last = steps[steps.length - 1]?.text ?? "";
        const claims = [...last.matchAll(/con \$x = (-?\d+)\$ il secondo membro vale \$(-?\d+)/g)];
        if (claims.length === 0) continue;
        const where = `livello ${level}, seme ${seed}: ${prompt}`;
        const given = /equazione \$(.*)\$/.exec(prompt)?.[1] as string;
        const isolated = /\$\$(.*)\$\$/s.exec(steps[0]?.text ?? "")?.[1];
        const equation = last.includes("nell'equazione di partenza:") ? given : isolated;
        const right = read((equation as string).split("=")[1] as string);
        for (const [, x, value] of claims) {
          expect(evaluate(right, { x: Number(x) }), where).toBeCloseTo(Number(value), 9);
          checked += 1;
        }
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
});
