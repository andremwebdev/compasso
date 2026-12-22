// Il controllo comune del livello 4 «TOL», per i test di ogni generatore che lo riceve (REGOLE.md, «Come
// aggiungere il livello 4 a un generatore»): cinque opzioni diverse per ogni seme, un testo e degli
// indizi che stanno in piedi con le opzioni, ogni opzione sbagliata riconosciuta con il suo errore.

import { expect } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise, type Exercise, type GeneratorDefinition } from "../../src/esercizi";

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
        const { error } = answer.wrong[index - 1] as { error: string };
        errors.add(error);
        expect(result, where).toMatchObject({ outcome: "wrong", error });
      }
    }
    each?.(exercise, where);
  }
  return errors;
}

/** Le cinque opzioni di un seme con il loro errore («giusta» per la prima), nell'ordine del generatore: per fissare un esempio. */
export function tolOptions(generator: GeneratorDefinition, seed: number): { readonly prompt: string; readonly options: Record<string, string> } {
  const exercise = generateExercise(generator, 4, seed);
  const { answer } = exercise;
  if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error(exercise.prompt);
  const sorted = [...(choiceOptions(exercise) ?? [])].sort((a, b) => a.index - b.index);
  const label = (index: number): string => (index === 0 ? "giusta" : (answer.wrong[index - 1] as { error: string }).error);
  return { prompt: exercise.prompt, options: Object.fromEntries(sorted.map((option) => [option.content.replace(/^\$|\$$/g, ""), label(option.index)])) };
}
