// I campi dei composti (docs/COMPOSTI.md, sezioni 3.0 e 6, punto I2): `parts` nel generatore e
// nell'indice leggero, `part` e `step` nelle risposte sbagliate previste, controllati dalla verifica e
// restituiti dalla valutazione. Provati con il generatore composto di prova.

import { describe, expect, it } from "vitest";
import { defineGenerator, evaluateResponse, generateExercise, type AnswerSpec, type ExerciseDraft, type GeneratorDefinition, type SetAnswer } from "../../src/esercizi";
import { formatReport, verifyGenerator } from "../../src/esercizi/verify";
import { indexModule } from "../../src/moduli/indicizza";
import { setToLatex, setsEqual } from "../../src/motore/sets";
import composed, { composedDefinition } from "./fixtures/composed-generator";
import levels from "./fixtures/levels-generator";

const setAnswer = (answer: AnswerSpec): SetAnswer => {
  if (answer.kind !== "set") throw new Error("il generatore di prova ha risposte di tipo insieme");
  return answer;
};

/** Il composto di prova con la prima risposta sbagliata cambiata, solo per il seme 41. */
const withFirstWrong = (change: Partial<SetAnswer["wrong"][number]>): GeneratorDefinition => ({
  ...composedDefinition,
  generate: (context): ExerciseDraft => {
    const draft = composedDefinition.generate(context);
    if (context.seed !== 41) return draft;
    const answer = setAnswer(draft.answer);
    return { ...draft, answer: { ...answer, wrong: answer.wrong.map((wrong, index) => (index === 0 ? { ...wrong, ...change } : wrong)) } };
  },
});

describe("composti: la dichiarazione", () => {
  it("parts: abilità con la forma giusta, senza ripetizioni, senza se stesso, mai vuote; livelli da 2 in su", () => {
    expect(composed.parts).toEqual(["V1.M09.A05", "V1.M09.A07", "V1.M06.A04"]);
    const define = (change: Partial<GeneratorDefinition>) => () => defineGenerator({ ...composedDefinition, ...change });
    expect(define({ parts: [] })).toThrow(/almeno un'abilità in parts/);
    expect(define({ parts: ["V1.M06.L04" as never] })).toThrow(/V1\.M06\.L04 in parts non ha la forma/);
    expect(define({ parts: ["V1.M06.A04", "V1.M06.A04"] })).toThrow(/ripetute/);
    expect(define({ parts: [composedDefinition.skill] })).toThrow(/se stesso/);
    expect(define({ levels: [1, 2, 3] })).toThrow(/livelli da 2 a 5/);
  });

  it("l'indice leggero dice le parts dei composti, e non aggiunge niente agli altri", () => {
    const { generators } = indexModule({ code: "V1.M09", lessons: {}, figures: {}, generators: [composed, levels] });
    expect(generators[0]?.parts).toEqual(composed.parts);
    expect(Object.keys(generators[1] ?? {})).toEqual(["code", "skill", "lesson", "title", "levels", "errors"]);
  });
});

describe("composti: la verifica automatica", () => {
  it("il generatore composto di prova la supera", () => {
    const report = verifyGenerator(composed);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
    expect(report.exercises).toBe(8_000);
  }, 120_000);

  it("scopre un'abilità che non è tra le parts e un passaggio che non c'è, con livello e seme", () => {
    const steps = generateExercise(composed, 2, 41).steps.length;
    const cases: [Partial<SetAnswer["wrong"][number]>, RegExp][] = [
      [{ part: "V1.M06.A03" }, /n\. 1 \(COND\.LOGARITMO\) nasce nell'abilità V1\.M06\.A03, che non è tra le parts/],
      [{ step: 0 }, /nasce nel passaggio 0, ma i passaggi della soluzione vanno da 1 a/],
      [{ step: steps + 1 }, new RegExp(`vanno da 1 a ${steps}\\.`)],
      [{ step: 1.5 }, /nasce nel passaggio 1\.5/],
    ];
    for (const [change, message] of cases) {
      const generator = withFirstWrong(change);
      const report = verifyGenerator(generator, { seeds: 50, levels: [2] });
      expect(report.problems.map(({ check, level, seed }) => ({ check, level, seed }))).toEqual([{ check: 1, level: 2, seed: 41 }]);
      expect(report.problems[0]?.message).toMatch(message);
      expect(() => generateExercise(generator, 2, 41)).toThrow(message);
      expect(generateExercise(generator, 2, 40).seed).toBe(40);
    }
  });

  it("i due campi sono facoltativi; il passaggio si può dire anche senza l'abilità, l'abilità solo in un composto", () => {
    expect(generateExercise(withFirstWrong({ part: undefined, step: undefined } as never), 2, 41).seed).toBe(41);
    expect(generateExercise(withFirstWrong({ part: undefined } as never), 2, 41).seed).toBe(41);
    const simple: GeneratorDefinition = { ...composedDefinition, parts: undefined } as never;
    expect(() => generateExercise(simple, 2, 41)).toThrow(/non è tra le parts/);
  });
});

describe("composti: la valutazione", () => {
  it("una risposta sbagliata riconosciuta porta l'abilità e il passaggio, scritta o scelta tra le opzioni", () => {
    for (let seed = 0; seed < 20; seed++) {
      const exercise = generateExercise(composed, 4, seed);
      const answer = setAnswer(exercise.answer);
      answer.wrong.forEach((wrong, index) => {
        const expected = { outcome: "wrong", error: wrong.error, cause: "expected", part: wrong.part, step: wrong.step, ...(wrong.also ? { also: wrong.also } : {}) };
        expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toEqual(expected);
      });
      expect(evaluateResponse(exercise, { kind: "choice", index: 0 })).toEqual({ outcome: "correct" });
    }
    // Scritta: (ln x − p)/(ln x − q) ≥ 0, con lo zero del denominatore incluso.
    const exercise = generateExercise(composed, 5, 3);
    const candidate = setAnswer(exercise.answer).wrong[2];
    const text = setToLatex(candidate!.value).replace(/\\left|\\right/g, "").replace(/\\infty/g, "∞").replace(/\\cup/g, "∪").replace(/\\frac\{1\}\{([^{}]+(?:\{\d\})?)\}/g, "1/$1").replace(/[{}]/g, "");
    expect(evaluateResponse(exercise, { kind: "text", text })).toMatchObject({ error: "COND.DENOMINATORE", part: "V1.M06.A04", step: 4 });
  });

  it("senza i campi la valutazione resta quella di prima, e un errore non previsto non ha un passaggio", () => {
    const simple = generateExercise(levels, 4, 12);
    expect(evaluateResponse(simple, { kind: "choice", index: 1 })).toStrictEqual({ outcome: "wrong", error: "CALC.SEGNO_TRASPORTO", cause: "expected" });
    expect(evaluateResponse(generateExercise(composed, 5, 3), { kind: "text", text: "(100; 200)" })).toStrictEqual({ outcome: "wrong", error: "NON_CLASSIFICATO", cause: "unclassified" });
  });

  it("i passaggi della soluzione arrivano alla stessa risposta giusta, dominio compreso", () => {
    const exercise = generateExercise(composed, 3, 5);
    const answer = setAnswer(exercise.answer);
    expect(exercise.steps[0]?.text).toContain("$$x > 0$$");
    expect(exercise.steps.at(-1)?.text).toContain(`S = ${setToLatex(answer.correct)}`);
    expect(answer.wrong.some((wrong) => setsEqual(wrong.value, answer.correct))).toBe(false);
  });
});
