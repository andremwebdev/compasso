// Controllo comune ai problemi con testo di V1.M15 (A04, A05): non è un file di test, lo usano i loro test.

import { expect } from "vitest";
import type { ErrorCode } from "../../../../src/errori";
import { evaluateResponse, generateExercise, type GeneratorDefinition } from "../../../../src/esercizi";
import { plainText } from "../../scrivi";

/**
 * Su 200 semi per livello: abbastanza sbagliate; la risposta giusta (scritta, oppure scelta al livello 4) è
 * accettata; ogni sbagliata è riconosciuta con il suo codice, nasce in un passaggio il cui titolo è della sua
 * abilità, e resta senza abilità solo se è un errore di lettura del testo (`strategy`). Alla fine sono usciti
 * tutti gli errori dichiarati e tutte le abilità combinate.
 */
export function checkRecognition(generator: GeneratorDefinition, titles: Readonly<Record<string, RegExp>>, strategy: readonly ErrorCode[]): void {
  const [errors, parts] = [new Set<string>(), new Set<string>()];
  for (const level of generator.levels) {
    for (let seed = 0; seed < 200; seed++) {
      const exercise = generateExercise(generator, level, seed);
      const { answer } = exercise;
      const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
      if (answer.kind !== "number" && answer.kind !== "choice") throw new Error(where);
      expect(answer.kind, where).toBe(level === 4 ? "choice" : "number");
      expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level >= 4 ? 4 : 3);
      // Indice 0: la giusta; k: la k-esima sbagliata.
      const respond = (index: number) =>
        evaluateResponse(exercise, answer.kind === "choice" ? { kind: "choice", index } : { kind: "text", text: plainText(index === 0 ? answer.correct : (answer.wrong[index - 1]?.value ?? answer.correct)) });
      expect(respond(0).outcome, where).toBe("correct");
      answer.wrong.forEach((wrong, k) => {
        errors.add(wrong.error);
        if (wrong.part !== undefined) parts.add(wrong.part);
        const { part, step } = wrong;
        expect(respond(k + 1), `${where} (${wrong.error})`).toMatchObject({ outcome: "wrong", error: wrong.error, step, ...(part === undefined ? {} : { part }) });
        expect(part === undefined, `${where} (${wrong.error})`).toBe(strategy.includes(wrong.error));
        expect(exercise.steps[(step ?? 0) - 1]?.text ?? "", `${where} (${wrong.error})`).toMatch(titles[part ?? "strategia"] as RegExp);
      });
    }
  }
  expect([...errors].sort()).toEqual([...generator.errors].sort());
  expect([...parts].sort()).toEqual([...(generator.parts ?? [])].sort());
}
