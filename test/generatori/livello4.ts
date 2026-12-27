// Il controllo comune del livello 4 «TOL», per i test di ogni generatore che lo riceve (REGOLE.md, «Come
// aggiungere il livello 4 a un generatore»): cinque opzioni diverse per ogni seme, un testo e degli
// indizi che stanno in piedi con le opzioni, ogni opzione sbagliata riconosciuta con il suo errore.

import { expect } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise, type Exercise, type GeneratorDefinition } from "../../src/esercizi";
import { optionText } from "../../src/esercizi/choices";
import { codesOf } from "../../src/esercizi/tol-options";
import { Rng } from "../../src/motore/random/rng";

/** Frasi che parlano di una risposta scritta: al livello 4 si sceglie tra cinque opzioni. */
const WRITTEN_ANSWER = /\b[Ss]criv\w* (la risposta|il risultato|le soluzioni|così)|[Ss]i scriv\w*|[Rr]ispondi con|forma esatta/;

/** Prova `seeds` semi del livello 4 e restituisce i codici usciti nelle quattro opzioni sbagliate. `each` aggiunge i controlli del generatore. */
export function expectTolLevel(generator: GeneratorDefinition, seeds: number, each?: (exercise: Exercise, where: string) => void): Set<string> {
  const errors = new Set<string>();
  for (let seed = 0; seed < seeds; seed++) {
    const exercise = generateExercise(generator, 4, seed);
    const where = `livello 4, seme ${seed}: ${exercise.prompt}`;
    const { answer } = exercise;
    if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error(`niente opzioni, ${where}`);

    const options = choiceOptions(exercise) ?? [];
    expect(options, where).toHaveLength(5);
    expect(new Set(options.map((option) => option.content)).size, where).toBe(5);
    expect(exercise.prompt, where).toMatch(/[:?]$/);
    for (const text of [exercise.prompt, ...exercise.hints]) expect(text, where).not.toMatch(WRITTEN_ANSWER);

    for (const { index } of options) {
      const result = evaluateResponse(exercise, { kind: "choice", index });
      if (index === 0) expect(result.outcome, where).toBe("correct");
      else {
        const wrong = answer.wrong[index - 1] as Parameters<typeof codesOf>[0];
        for (const code of codesOf(wrong)) errors.add(code);
        expect(result, where).toMatchObject({ outcome: "wrong", error: wrong.error });
      }
    }
    each?.(exercise, where);
  }
  return errors;
}

/**
 * La giusta e le quattro sbagliate più importanti di un seme, con il loro errore, come le scrive il **generatore**
 * (gli insiemi sono intervalli): per fissare un esempio. Le quattro che si vedono le sceglie tol-options.ts tra
 * queste, le altre del generatore e quelle con due errori insieme; lo prova test/esercizi/opzioni-tol.test.ts.
 */
export function tolOptions(generator: GeneratorDefinition, seed: number): { readonly prompt: string; readonly options: Record<string, string> } {
  const { prompt, answer } = generator.generate({ level: 4, seed, rng: Rng.forExercise(generator.code, 4, seed) });
  if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error(prompt);
  expect(generateExercise(generator, 4, seed)).toMatchObject({ prompt, answer: { correct: answer.correct } });
  const label = (index: number): string => (index === 0 ? "giusta" : codesOf(answer.wrong[index - 1] as Parameters<typeof codesOf>[0]).join(" + "));
  const values: readonly unknown[] = [answer.correct, ...answer.wrong.slice(0, 4).map((wrong) => wrong.value)];
  return { prompt, options: Object.fromEntries(values.map((value, index) => [optionText(answer, value, 3).replace(/^\$|\$$/g, ""), label(index)])) };
}

/**
 * Un esercizio di livello 4 con la risposta com'è scritta dal generatore: tutte le sbagliate previste, prima che
 * `tolAnswer` scelga le quattro da mostrare. Serve per gli esempi del TOL, dove contano gli errori previsti e non
 * quali quattro escono con quel seme.
 */
export function asWritten(generator: GeneratorDefinition, seed: number): Exercise {
  const exercise = generateExercise(generator, 4, seed);
  const { prompt, answer } = generator.generate({ level: 4, seed, rng: Rng.forExercise(generator.code, 4, seed) });
  expect(prompt).toBe(exercise.prompt);
  return { ...exercise, answer };
}

/** Le sbagliate previste di una scelta multipla scritta come testo: [testo, errore]. */
export function wrongTexts(exercise: Exercise): [string, string][] {
  if (exercise.answer.kind !== "choice") throw new Error(`${exercise.prompt}: non è una scelta multipla`);
  return exercise.answer.wrong.map(({ value, error }) => [value, error]);
}
