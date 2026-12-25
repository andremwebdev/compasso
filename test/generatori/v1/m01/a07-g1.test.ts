// V1.M01.A07.g1 (negare quantificatori e connettivi, scelta multipla): verifica automatica e opzioni.

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m01/a07-g1";
import { expectTolLevel } from "../../livello4";

describe("V1.M01.A07.g1 — negare quantificatori e connettivi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("ogni esercizio ha almeno tre opzioni sbagliate, e ognuna è riconosciuta con il suo errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "choice") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(3);
        const options = choiceOptions(exercise) ?? [];
        expect(options.length, where).toBe(answer.wrong.length + 1);
        for (const option of options) {
          const result = evaluateResponse(exercise, { kind: "choice", index: option.index });
          if (option.index === 0) expect(result.outcome, where).toBe("correct");
          else expect(result.outcome === "wrong" ? result.error : result.outcome, where).toBe(answer.wrong[option.index - 1]?.error);
        }
      }
    }
  }, 30_000);

  it("la negazione di «x > a» scritta «x < a» è riconosciuta", () => {
    const exercise = Array.from({ length: 200 }, (_, seed) => generateExercise(generator, 1, seed)).find((e) => e.prompt.includes("x > "));
    if (exercise?.answer.kind !== "choice") throw new Error("esercizio non trovato");
    const index = exercise.answer.wrong.findIndex((wrong) => wrong.error === "LOG.NEGAZIONE_DISUGUAGLIANZA");
    expect(exercise.answer.wrong[index]?.value).toContain("x < ");
    expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: "LOG.NEGAZIONE_DISUGUAGLIANZA" });
  });

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore, e tutte le forme escono", () => {
    const forms: readonly (readonly [RegExp, string])[] = [
      [/«(In ogni|C.è almeno un[ao]? .+ in cui (tutt|nessun|almeno))/, "due quantificatori"],
      [/ in cui /, "tutti i giorni in cui"],
      [/(almeno|più di|al più|meno di) \$/, "un numero"],
      [/ (e|o|né|sia) /, "due cose"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(25);
  }, 60_000);

  it("con «nessuno» il resto della frase non si nega: i passaggi portano alla risposta giusta (D02-02)", () => {
    let seen = 0;
    for (let seed = 0; seed < 1500; seed++) {
      const { answer, steps, prompt } = generateExercise(generator, 4, seed);
      if (answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
      const text = steps.map((step) => step.text).join(" ");
      expect(text, `seme ${seed}`).not.toContain("se poi si nega");
      if (!/^La negazione della frase «C'è almeno/.test(prompt) || !/^Nessun/.test(answer.correct)) continue;
      seen += 1;
      // «Ogni… né A né B» e «nessuno… A o B» dicono la stessa cosa: il passaggio dal primo al secondo è scritto.
      expect(text, `seme ${seed}: ${prompt}`).toContain("«C'è almeno un» diventa «ogni»");
      expect(text, `seme ${seed}: ${prompt}`).toContain("con «nessuno» il resto **non** si nega");
    }
    expect(seen).toBeGreaterThan(80);
  });
});
