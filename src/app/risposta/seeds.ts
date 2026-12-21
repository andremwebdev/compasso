// Semi per gli esercizi nuovi. Un seme scelto a caso può ridare un esercizio appena visto: i generatori
// con pochi esercizi possibili (la scomposizione al livello 3 ne ha meno di duecento) lo fanno spesso.
// «Esercizio simile» e «Avanti» devono proporre un esercizio diverso da quelli della serie in corso.

import { generateExercise, type GeneratorDefinition, type Level } from "../../esercizi";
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
