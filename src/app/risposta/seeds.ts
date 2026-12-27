// Semi per gli esercizi nuovi. Un seme scelto a caso può ridare un esercizio appena visto: i generatori
// con pochi esercizi possibili (la scomposizione al livello 3 ne ha meno di duecento) lo fanno spesso.
// «Esercizio simile» e «Avanti» devono proporre un esercizio diverso da quelli della serie in corso.

import type { ErrorCode } from "../../errori";
import { choiceOptions, evaluateResponse, generateExercise, shownAsChoice, type Exercise, type GeneratorDefinition, type Level } from "../../esercizi";
import { EngineError } from "../../motore/errors";

/**
 * Un seme che dà un esercizio non ancora visto in questa serie (si riconosce dal testo). Dopo `tries`
 * tentativi a vuoto si tiene l'ultimo: con un generatore piccolo e una serie lunga può non essercene uno nuovo.
 * Salta anche un seme che viola le regole dello schema (per esempio tre sole risposte sbagliate al livello
 * 4): la verifica prova 2.000 semi, l'app ne può pescare un milione, e la serie non deve bloccarsi.
 */
export function freshSeed(generator: GeneratorDefinition, level: Level, seen: ReadonlySet<string>, random: () => number, tries = 12): number {
  const usable = (seed: number): boolean => {
    try {
      return !seen.has(generateExercise(generator, level, seed).prompt);
    } catch (error) {
      if (error instanceof EngineError) return false;
      throw error;
    }
  };
  let seed = random();
  for (let attempt = 1; attempt < tries && !usable(seed); attempt++) seed = random();
  return seed;
}

/** Vero se in questo esercizio si può fare quell'errore: è tra le sbagliate previste, o tra le opzioni quando si risponde scegliendo. */
export function allowsError(exercise: Exercise, error: ErrorCode): boolean {
  const { answer } = exercise;
  if (answer.kind === "truefalse" || answer.kind === "ordering") return answer.error === error;
  if (!shownAsChoice(exercise)) return answer.wrong.some((wrong) => wrong.error === error);
  return (choiceOptions(exercise) ?? []).some((option) => {
    const evaluation = evaluateResponse(exercise, { kind: "choice", index: option.index });
    return evaluation.outcome === "wrong" && (evaluation.error === error || evaluation.also === error);
  });
}

/**
 * Un esercizio nuovo in cui si può fare un errore preciso («Punti deboli», «Allenati su questo»): un generatore dichiara
 * molti errori, ma in un esercizio qualunque quello da allenare spesso non si può fare. Si cerca al livello chiesto, poi ai
 * livelli più vicini; null se non si trova in `tries` tentativi per livello.
 */
export function seedAllowing(
  generator: GeneratorDefinition,
  level: Level,
  error: ErrorCode,
  seen: ReadonlySet<string>,
  random: () => number,
  tries = 40,
): { readonly level: Level; readonly seed: number } | null {
  const near = [...generator.levels].sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b);
  for (const candidate of near) {
    for (let attempt = 0; attempt < tries; attempt++) {
      const seed = random();
      try {
        const exercise = generateExercise(generator, candidate, seed);
        if (!seen.has(exercise.prompt) && allowsError(exercise, error)) return { level: candidate, seed };
      } catch (problem) {
        if (!(problem instanceof EngineError)) throw problem;
      }
    }
  }
  return null;
}
