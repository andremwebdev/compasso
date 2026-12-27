// V1.M15.A07.g1 (probabilità e conteggi da un testo): verifica automatica (contando su una popolazione costruita
// regione per regione, o su tutte le file), errori riconosciuti con il loro pezzo e il loro passaggio, opzioni del
// livello 4, l'esempio C9 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a07-g1";
import { asWritten, wrongTexts } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M13.A01": /^\*\*Il prodotto\.\*\*/,
  "V1.M13.A02": /^\*\*(I due estremi|La coppia|Il vincolo|Gli altri)\.\*\*/,
  "V1.M13.A03": /^\*\*(I posti liberi|Le combinazioni|Le posizioni)\.\*\*/,
  "V1.M13.A04": /^\*\*I casi\.\*\*/,
  "V1.M13.A05": /^\*\*(Il contrario|L'unione|La somma delle regioni|La differenza)\.\*\*/,
  "V1.M13.A06": /^\*\*(La parte comune|I percorsi|La condizionata)\.\*\*/,
  "V1.M13.A07": /^\*\*(La somma|La formula di Bayes)\.\*\*/,
  "V1.M01.A03": /^\*\*Le regioni\.\*\*/,
  "V1.M03.A10": /^\*\*Il nuovo totale\.\*\*/,
  strategia: /^\*\*La domanda\.\*\*/,
};
const NOT_ENOUGH = "non è possibile rispondere con i dati assegnati";

describe("V1.M15.A07.g1 — probabilità e conteggi da un testo", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, ["LOG.DATI_INSUFFICIENTI", "LOG.DA_UN_ESEMPIO"]);
  }, 60_000);

  it("al livello 4 cinque opzioni tutte diverse, al più una «non è possibile rispondere»", () => {
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 4, seed);
      const texts = (choiceOptions(exercise) ?? []).map((option) => option.content);
      expect(new Set(texts).size, exercise.prompt).toBe(5);
      // Nei conteggi non c'è: lì i dati bastano in modo evidente.
      expect(texts.filter((text) => text === NOT_ENOUGH).length, exercise.prompt).toBeLessThanOrEqual(texts.some((text) => text.includes("\\%")) ? 1 : 0);
    }
  }, 30_000);

  it("ogni probabilità sta tra 0 e 1 e ogni percentuale tra 0 e 100, anche tra le sbagliate", () => {
    for (const level of [3, 5] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { answer, prompt } = generateExercise(generator, level, seed);
        if (answer.kind !== "number") throw new Error(prompt);
        const top = /percentuale/.test(prompt) ? 100 : 1;
        for (const value of [answer.correct, ...answer.wrong.map((wrong) => wrong.value)]) {
          if (value.kind !== "num") throw new Error(prompt);
          expect(value.value.sign() > 0 && value.value.cmp(top) < 0, prompt).toBe(true);
        }
      }
    }
  }, 30_000);

  it("l'esempio C9 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = asWritten(generator, 6003);
    expect(exercise.prompt).toBe("Un bullone è difettoso se ha il peso o le dimensioni sbagliate. Il $7\\%$ dei bulloni ha il peso sbagliato, il $4\\%$ le dimensioni sbagliate, il $3\\%$ entrambi. Che percentuale dei bulloni è difettosa?");
    if (exercise.answer.kind !== "choice") throw new Error("C9 è una scelta multipla");
    expect(exercise.answer.correct).toBe("$8\\%$");
    expect(wrongTexts(exercise)).toEqual(expect.arrayContaining([
      ["$10{,}72\\%$", "STAT.INDIPENDENZA"],
      ["$11\\%$", "STAT.EVENTI_NON_DISGIUNTI"],
      ["$5\\%$", "LOG.INCLUSIONE_ESCLUSIONE"],
      [NOT_ENOUGH, "LOG.DATI_INSUFFICIENTI"],
    ]));
  });
});
