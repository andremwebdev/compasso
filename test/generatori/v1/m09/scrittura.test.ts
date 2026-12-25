// Come sono scritti logaritmi e potenze nei passaggi di V1.M09 (controllo generale, D03-12): log₂(x − 4)(x − 7)
// si legge log₂(x − 4) moltiplicato per (x − 7), e 3/2ˣ tre mezzi soltanto nel denominatore.

import { describe, expect, it } from "vitest";
import { generateExercise } from "../../../../src/esercizi";
import { loadedGenerators } from "../../../../src/generatori";
import { formulasOf } from "../../uguaglianze";

/** Un logaritmo con due argomenti accostati: log(…)(…), log x(…). */
const LOG_OF_PRODUCT = /\\(?:log(?:_\{[^{}]*\}|_\w)?|ln)\s*(?:(?:\\left|\\big)?\([^()]*(?:\\right|\\big)?\)|[a-z])\s*(?:\\left|\\big)?\(/;
/** Una frazione con l'esponente fuori, senza parentesi: \frac{3}{2}^x. */
const BARE_FRACTION_POWER = /\\[dt]?frac\{[^{}]*\}\{[^{}]*\}\^/;

describe("V1.M09 — logaritmi e potenze scritti senza ambiguità", () => {
  it("il lettore riconosce le scritture ambigue e non quelle giuste", () => {
    for (const wrong of ["\\log_{2}\\big(x - 4\\big)\\big(x - 7\\big) = 2", "\\log_{2} x\\big(x - 4\\big)", "\\ln(x)(x + 1)"]) expect(wrong).toMatch(LOG_OF_PRODUCT);
    for (const right of ["\\log_{2}\\big((x - 4)(x - 7)\\big) = 2", "\\log_{2}\\left(x\\left(x - 4\\right)\\right)", "\\log_{2} x + \\log_{2}\\left(x - 4\\right)"]) expect(right).not.toMatch(LOG_OF_PRODUCT);
    expect("y = \\frac{3}{2}^x").toMatch(BARE_FRACTION_POWER);
    expect("y = \\left(\\frac{3}{2}\\right)^{x}").not.toMatch(BARE_FRACTION_POWER);
  });

  it("in tutti i generatori del modulo", () => {
    const found: string[] = [];
    for (const generator of loadedGenerators().filter((item) => item.code.startsWith("V1.M09."))) {
      for (const level of generator.levels) {
        for (let seed = 5000; seed < 5150; seed++) {
          const exercise = generateExercise(generator, level, seed);
          for (const text of [exercise.prompt, ...exercise.hints, ...exercise.steps.map((step) => step.text)]) {
            for (const formula of formulasOf(text)) if (LOG_OF_PRODUCT.test(formula) || BARE_FRACTION_POWER.test(formula)) found.push(`${generator.code} livello ${level} seme ${seed}: ${formula}`);
          }
        }
      }
    }
    expect(found.slice(0, 5)).toEqual([]);
  }, 60_000);
});
