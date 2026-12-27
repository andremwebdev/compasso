// I livelli 4 «TOL» e 5 «sfida» nello schema, nella creazione, nella verifica e nella scelta multipla,
// provati con il generatore di prova a cinque livelli (docs/COMPOSTI.md, sezione 2).

import { describe, expect, it } from "vitest";
import {
  choiceOptions, defineGenerator, evaluateResponse, generateExercise, LEVELS, shownAsChoice, type AnswerSpec, type ExerciseDraft, type GeneratorDefinition, type Level,
} from "../../src/esercizi";
import { formatReport, verifyGenerator } from "../../src/esercizi/verify";
import generator, { levelsDefinition } from "./fixtures/levels-generator";

/** Il generatore di prova con la risposta cambiata (senza verifica indipendente: qui si guardano le regole dei livelli). */
const withAnswer = (change: (answer: AnswerSpec, seed: number) => AnswerSpec): GeneratorDefinition => ({
  ...levelsDefinition,
  verify: undefined,
  generate: (context): ExerciseDraft => {
    const draft = levelsDefinition.generate(context);
    return { ...draft, answer: change(draft.answer, context.seed) };
  },
});

const threeWrong = (answer: AnswerSpec): AnswerSpec => (answer.kind === "number" ? { ...answer, wrong: answer.wrong.slice(0, 3) } : answer);

const pureChoice = (): AnswerSpec => ({
  kind: "choice",
  correct: "giusta",
  wrong: levelsDefinition.errors.map((error, index) => ({ error, value: `sbagliata ${index}` })),
});

describe("livelli da 1 a 5: definizione e creazione", () => {
  it("un generatore può avere i livelli da 1 a 5, e nessun altro", () => {
    expect(LEVELS).toEqual([1, 2, 3, 4, 5]);
    expect(generator.levels).toEqual([1, 2, 3, 4, 5]);
    expect(defineGenerator({ ...levelsDefinition, levels: [2, 3, 4, 5] }).levels).toEqual([2, 3, 4, 5]);
    for (const level of [0, 6, 1.5]) expect(() => defineGenerator({ ...levelsDefinition, levels: [1, level as Level] })).toThrow(/da 1 a 5/);
  });

  it("dal livello 4 un esercizio con meno di quattro risposte sbagliate previste non nasce; fino al 3 sì", () => {
    const poor = withAnswer(threeWrong);
    for (const level of [1, 2, 3] as const) expect(generateExercise(poor, level, 7).level).toBe(level);
    for (const level of [4, 5] as const) expect(() => generateExercise(poor, level, 7)).toThrow(new RegExp(`livello ${level}, seme 7: .*almeno 4 risposte sbagliate previste \\(qui sono 3\\)`));
    const trueFalse = withAnswer(() => ({ kind: "truefalse", correct: true }));
    expect(() => generateExercise(trueFalse, 4, 7)).toThrow(/qui sono 0/);
  });

  it("al livello 5 la scelta multipla pura non è ammessa, al 4 sì", () => {
    const choice = withAnswer(pureChoice);
    expect(choiceOptions(generateExercise(choice, 4, 1))).toHaveLength(5);
    expect(() => generateExercise(choice, 5, 1)).toThrow(/si risponde scrivendo/);
  });
});

describe("livelli da 1 a 5: verifica automatica", () => {
  it("il generatore di prova supera la verifica a tutti e cinque i livelli", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.exercises).toBe(10_000);
  }, 60_000);

  it("scopre anche un solo seme con tre risposte sbagliate, e dice livello e seme", () => {
    const report = verifyGenerator(withAnswer((answer, seed) => (seed === 41 ? threeWrong(answer) : answer)), { seeds: 60 });
    expect(report.problems.map(({ check, level, seed }) => ({ check, level, seed }))).toEqual([
      { check: 1, level: 4, seed: 41 },
      { check: 1, level: 5, seed: 41 },
    ]);
    expect(report.problems[0]?.message).toContain("almeno 4 risposte sbagliate previste");
  });
});

describe("livelli da 1 a 5: come si mostra un esercizio", () => {
  it("al livello 4 sempre cinque opzioni, al 5 mai, agli altri solo se lo chiede chi mostra l'esercizio", () => {
    const shown = (preferChoice: boolean): boolean[] => LEVELS.map((level) => shownAsChoice(generateExercise(generator, level, 3), preferChoice));
    expect(shown(false)).toEqual([false, false, false, true, false]);
    expect(shown(true)).toEqual([true, true, true, true, false]);
    for (let seed = 0; seed < 300; seed++) {
      const options = choiceOptions(generateExercise(generator, 4, seed));
      expect(new Set(options?.map((option) => option.content)).size).toBe(5);
    }
  });

  it("ogni opzione sbagliata del livello 4 porta il codice del suo errore", () => {
    const exercise = generateExercise(generator, 4, 12);
    expect(evaluateResponse(exercise, { kind: "choice", index: 0 })).toEqual({ outcome: "correct" });
    // Quali quattro si vedono, e in che ordine, lo decide tol-options.ts: qui conta che ognuna abbia il suo errore.
    const { answer } = exercise;
    if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error("niente opzioni");
    expect(answer.wrong).toHaveLength(4);
    answer.wrong.forEach(({ error }, index) => {
      expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error });
    });
  });
});
