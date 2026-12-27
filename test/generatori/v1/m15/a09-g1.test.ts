// V1.M15.A09.g1 (trigonometria nei problemi): verifica automatica, risposte scritte come le scrive Andrea, errori
// riconosciuti con il loro pezzo e il loro passaggio, le opzioni del livello 4, l'esempio C11 di docs/COMPOSTI.md
// con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a09-g1";
import { asWritten, wrongTexts } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M10.A12": /^\*\*(La funzione giusta|Il conto|La parte in piedi|L'altezza|Le due altezze|La distanza|La parte sopra|La tangente|Il seno|Il coseno|Il lato)\.\*\*/,
  "V1.M10.A13": /^\*\*(Il teorema dei seni|La diagonale)\.\*\*/,
  "V1.M10.A01": /^\*\*L'angolo\.\*\*/,
  "V1.M10.A07": /^\*\*La differenza\.\*\*/,
  "V1.M11.A04": /^\*\*(La parte caduta|L'ipotenusa)\.\*\*/,
  "V1.M03.A11": /^\*\*Il confronto\.\*\*/,
  strategia: /^\*\*Il triangolo\.\*\*/,
};

describe("V1.M15.A09.g1 — trigonometria nei problemi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, ["LOG.RISPOSTA_IMPLAUSIBILE", "LOG.DATI_INSUFFICIENTI"]);
  }, 60_000);

  it("al livello 4 cinque opzioni diverse, con al più una tra «implausibile» e «non si può dire»", () => {
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 4, seed);
      const texts = (choiceOptions(exercise) ?? []).map((option) => option.content);
      expect(new Set(texts).size, exercise.prompt).toBe(5);
      if (exercise.answer.kind !== "choice") throw new Error(exercise.prompt);
      expect(exercise.answer.wrong.filter(({ error }) => error === "LOG.RISPOSTA_IMPLAUSIBILE" || error === "LOG.DATI_INSUFFICIENTI").length, exercise.prompt).toBeLessThanOrEqual(1);
    }
  }, 30_000);

  it("l'esempio C11 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = asWritten(generator, 345);
    expect(exercise.prompt).toBe("L'ombra di un campanile è lunga la metà della sua altezza. Detto $\\alpha$ l'angolo del sole sull'orizzonte, si ha:");
    if (exercise.answer.kind !== "choice") throw new Error("C11 è una scelta multipla");
    expect(exercise.answer.correct).toBe("$\\alpha \\ge 60^{\\circ}$");
    expect(wrongTexts(exercise)).toEqual(expect.arrayContaining([
      ["$30^{\\circ} \\le \\alpha < 45^{\\circ}$", "GEO.PITAGORA_IPOTENUSA"],
      ["$45^{\\circ} \\le \\alpha < 60^{\\circ}$", "CALC.CONFRONTO_NUMERI"],
      ["$\\alpha < 30^{\\circ}$", "TRIG.SENO_COSENO"],
      ["è notte", "LOG.RISPOSTA_IMPLAUSIBILE"],
    ]));
  });
});
