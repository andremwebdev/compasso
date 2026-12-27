// V1.M04.A09.g1 (frazioni algebriche: condizioni di esistenza e semplificazione): verifica automatica,
// valutazione delle due forme (insieme ed espressione) e vincolo «ridotta ai minimi termini».

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m04/a09-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { setToLatex, type SolutionSet } from "../../../../src/motore/sets";
import { plainText } from "../../scrivi";
import { evaluate, num } from "../../../../src/motore/expr";
import { substitute } from "../../../../src/motore/expr/walk";
import { parseExpression } from "../../../../src/motore/parser";

/** Un insieme scritto come lo si scrive con la tastiera: unione di intervalli. */
const typedSet = (set: SolutionSet): string =>
  setToLatex(set).replace(/\\left|\\right/g, "").replace(/\\infty/g, "∞").replace(/\\cup/g, "∪").replace(/\\mathbb\{R\}/g, "ℝ").replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, "$1/$2").replace(/\s+/g, " ").trim();

describe("V1.M04.A09.g1 — condizioni di esistenza e semplificazione", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind === "set") {
          expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
          expect(evaluateResponse(exercise, { kind: "text", text: typedSet(answer.correct) }).outcome, where).toBe("correct");
          for (const wrong of answer.wrong) {
            expect(evaluateResponse(exercise, { kind: "text", text: typedSet(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
          }
        } else if (answer.kind === "expression") {
          expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
          for (const wrong of answer.wrong) {
            expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
          }
        } else throw new Error(`tipo di risposta inatteso, ${where}`);
      }
    }
  }, 30_000);

  it("le C.E. scritte con le disuguaglianze («x ≠ 2 e x ≠ 3») sono accettate", () => {
    let checked = 0;
    for (let seed = 0; seed < 100; seed++) {
      const exercise = generateExercise(generator, 1, seed);
      if (exercise.answer.kind !== "set") continue;
      const zeros = /C\.E\.: \$(.*)\$, cioè/.exec(exercise.steps.map((s) => s.text).join(" "))?.[1] ?? "";
      const text = zeros.split(",\\ ").map((piece) => piece.replace("\\ne", "≠").replace(/\\frac\{(\d+)\}\{(\d+)\}/, "$1/$2")).join(" e ");
      expect(evaluateResponse(exercise, { kind: "text", text }).outcome, text).toBe("correct");
      checked += 1;
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("la frazione del testo, giusta ma non semplificata, dà FORMA.NON_RICHIESTA", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 60; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "expression") continue;
        const latex = /\$\\dfrac\{([^$]*)\}\{([^$]*)\}\$\. Scrivi/.exec(exercise.prompt);
        if (!latex) throw new Error(exercise.prompt);
        const typed = (t: string): string => t.replace(/\\left|\\right/g, "").replace(/\^\{(\d+)\}/g, "^$1");
        const text = `(${typed(latex[1] as string)})/(${typed(latex[2] as string)})`;
        expect(evaluateResponse(exercise, { kind: "text", text }), `livello ${level}, seme ${seed}: ${text}`).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA" });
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

  it("gli esempi del TOL: la condizione che la semplificazione nasconde", () => {
    expect(tolOptions(generator, 1312)).toEqual({
      prompt: "La frazione $\\dfrac{x^{2} - 9}{x^{2} - 3x}$, con le sue condizioni di esistenza, è uguale a:",
      options: {
        "\\dfrac{x + 3}{x}$, con $x \\ne 0$ e $x \\ne 3": "giusta",
        "\\dfrac{x + 3}{x}$, con $x \\ne 0": "COND.DENOMINATORE",
        "\\dfrac{x + 3}{x}$, con $x \\ne -3$, $x \\ne 0$ e $x \\ne 3": "COND.DENOMINATORE",
        "\\dfrac{x - 3}{x}$, con $x \\ne 0$ e $x \\ne 3": "ALG.QUADRATO_BINOMIO",
        "\\dfrac{\\left(x + 3\\right)^{2}}{x\\left(x - 3\\right)}$, con $x \\ne 0$ e $x \\ne 3": "ALG.QUADRATO_BINOMIO",
      },
    });
    expect(tolOptions(generator, 156)).toEqual({
      prompt: "L'uguaglianza $\\dfrac{x^{2} - 4}{x^{2} - 2x} = \\dfrac{x + 2}{x}$ è vera per tutti i numeri reali tranne:",
      options: {
        "x = 0$ e $x = 2": "giusta",
        "solo $x = 0": "COND.DENOMINATORE",
        "x = -2$ e $x = 0": "ALG.SEGNI_FATTORI",
        "solo $x = 2": "COND.DENOMINATORE",
        "x = -2$ e $x = 2": "COND.DENOMINATORE",
      },
    });
  });

  it("le condizioni di esistenza scritte nei passaggi sono tutte e sole quelle del denominatore, anche con la y (D02-22)", () => {
    let withY = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 2000; seed < 2400; seed++) {
        const { prompt, steps } = generateExercise(generator, level, seed);
        if (!prompt.startsWith("Semplifica")) continue;
        const where = `livello ${level}, seme ${seed}: ${prompt}`;
        // Il denominatore del testo, tra le ultime graffe della frazione.
        const fraction = /\$\\dfrac\{(.*)\}\$/.exec(prompt)?.[1] ?? "";
        const denominator = parseExpression(fraction.slice(fraction.indexOf("}{") + 2).replace(/\\left|\\right/g, "").replace(/\^\{(\d+)\}/g, "^$1"));
        if (!denominator.ok) throw new Error(where);
        const hasY = prompt.includes("y");
        const at = (x: number): number => evaluate(substitute(denominator.value, { x: num(x), y: num(1) }));
        // Con y = 1 la condizione x ≠ 5y diventa x ≠ 5.
        const zeros = Array.from({ length: 81 }, (_, k) => k - 40).filter((x) => Math.abs(at(x)) < 1e-9);
        const text = steps[1]?.text ?? "";
        const written = [...text.matchAll(/x \\ne (-?)(\d*)(y?)/g)].map(([, sign, digits, y]) => (sign === "-" ? -1 : 1) * (digits === "" ? (y ? 1 : NaN) : Number(digits)));
        if (written.every(Number.isInteger)) expect([...new Set(written)].sort((a, b) => a - b), where).toEqual(zeros);
        if (zeros.length > 0) expect(text, where).not.toContain("non si annulla mai");
        if (hasY) withY += 1;
      }
    }
    expect(withY).toBeGreaterThan(80);
  }, 30_000);
});
