// V1.M10.A10.g1 (equazioni goniometriche riconducibili): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a10-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { periodicText } from "../../scrivi";

describe("V1.M10.A10.g1 — equazioni goniometriche riconducibili", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2, quattro al 4)", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: periodicText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: periodicText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    // Livello 4 «TOL»: cinque opzioni diverse per ogni seme, ognuna riconosciuta con il suo errore.
    for (const error of expectTolLevel(generator, 300)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("livello 4: l'esempio T2 di docs/COMPOSTI.md, e il valore impossibile contato lo stesso", () => {
    expect(tolOptions(generator, 8)).toEqual({
      prompt: "La somma delle soluzioni di $2\\sin^{2} x - 3\\sin x + 1 = 0$ in $[0; 2\\pi)$ è:",
      options: {
        "\\frac{3\\pi}{2}": "giusta",
        "\\frac{2\\pi}{3}": "TRIG.SOLUZIONI_PERSE",
        "\\frac{9\\pi}{2}": "ALG.FORMULA_RISOLUTIVA",
        "2\\pi": "TRIG.SENO_COSENO",
        "\\frac{3}{2}": "ALG.INCOGNITA_AUSILIARIA",
      },
    });
    // 2t² + 5t + 2 = 0 con t = sin x: sin x = −1/2 dà 7π/6 e 11π/6, sin x = −2 niente.
    expect(tolOptions(generator, 12)).toEqual({
      prompt: "La somma delle soluzioni di $2\\cos^{2} x - 5\\sin x = 4$ in $[0; 2\\pi)$ è:",
      options: {
        "3\\pi": "giusta",
        "6\\pi": "COND.AUSILIARIA_IMPOSSIBILE",
        "\\frac{11\\pi}{6}": "TRIG.SOLUZIONI_PERSE",
        "\\pi": "ALG.FORMULA_RISOLUTIVA",
        "2\\pi": "TRIG.SENO_COSENO",
      },
    });
  });

  it("con 2x e 3x passaggi e indizi parlano di 2x e 3x, e con la tangente nessun valore si scarta (D03-22, D03-23)", () => {
    const plain = /\\(?:sin|cos|tan)(?:\^\{?2\}?)?\s*x(?![a-z0-9])/;
    let [multiple, tangents] = [0, 0];
    for (const level of [1, 2, 3] as const) {
      for (let seed = 5000; seed < 5300; seed++) {
        const { prompt, steps, hints } = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${prompt}`;
        const texts = [...steps.map((step) => step.text), ...hints];
        const equation = /equazione \$(.*?)\$\./.exec(prompt)?.[1] as string;
        if (/\\(?:sin|cos|tan)(?:\^\{2\})?\s*(?:\\left\()?[23]x/.test(equation)) {
          multiple += 1;
          expect(texts.filter((text) => plain.test(text)), where).toEqual([]);
        }
        if (/^\\tan|^\d?\\tan/.test(equation)) {
          tangents += 1;
          expect(hints.join(" "), where).not.toContain("scarta i valori");
        }
      }
    }
    expect(multiple).toBeGreaterThan(150);
    expect(tangents).toBeGreaterThan(20);
  });
});
