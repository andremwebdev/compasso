// V1.M15.A04.g1 (percentuali e proporzioni nei problemi): verifica automatica, risposte scritte come le scrive
// Andrea, errori riconosciuti con il loro pezzo e il loro passaggio, opzioni del livello 4, l'esempio C7 di
// docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a04-g1";
import { asWritten, wrongTexts } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità (null: la lettura del testo). */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M03.A10": /^\*\*(A quale percentuale corrisponde il dato|La percentuale sul totale|La percentuale|I fattori|I fattori noti|Il fattore complessivo|L'equazione|La variazione|La variazione in tutto|In percentuale|Ogni percentuale, riportata al totale|La parte che conosco, riportata al totale)\.\*\*/,
  "V1.M05.A01": /^\*\*(Il rapporto|Il totale|Il fattore cercato|La soluzione)\.\*\*/,
  "V1.M03.A03": /^\*\*La divisione\.\*\*/,
  "V1.M14.A03": /^\*\*(Tutto il gruppo|L'equazione)\.\*\*/,
  strategia: /^\*\*(Il totale|Dal rapporto alle frazioni del totale|Il totale non serve|La traduzione|Che cosa vuol dire)\.\*\*/,
};

describe("V1.M15.A04.g1 — percentuali e proporzioni nei problemi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, ["CALC.RAPPORTO_PARTE_TUTTO", "LOG.DATI_INSUFFICIENTI"]);
  }, 60_000);

  it("al livello 4 cinque opzioni tutte diverse; «non si può dire» al più una volta", () => {
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 4, seed);
      const texts = (choiceOptions(exercise) ?? []).map((option) => option.content);
      expect(new Set(texts).size, exercise.prompt).toBe(5);
      expect(texts.filter((text) => text.startsWith("non si può dire")).length, exercise.prompt).toBeLessThanOrEqual(1);
    }
  }, 30_000);

  it("l'esempio C7 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = asWritten(generator, 199);
    expect(exercise.prompt).toBe("Il prezzo di un articolo aumenta del $25\\%$ e poi diminuisce del $40\\%$. Di quanto per cento deve aumentare per tornare al prezzo iniziale?");
    if (exercise.answer.kind !== "choice") throw new Error("C7 è una scelta multipla");
    expect(exercise.answer.correct).toBe("del $\\dfrac{100}{3}\\%$, cioè circa il $33{,}3\\%$");
    expect(wrongTexts(exercise)).toEqual(expect.arrayContaining([
      ["del $15\\%$", "CALC.PERCENTUALI_SUCCESSIVE"],
      ["del $25\\%$", "CALC.PERCENTUALI_SUCCESSIVE"],
      ["del $40\\%$", "CALC.PERCENTUALE"],
      ["del $75\\%$", "CALC.PERCENTUALE"],
    ]));
    // Scelta l'opzione del 40%: l'errore è nel primo passaggio, i fattori.
    const index = exercise.answer.wrong.findIndex(({ value }) => value === "del $40\\%$") + 1;
    expect(evaluateResponse(exercise, { kind: "choice", index })).toMatchObject({ outcome: "wrong", error: "CALC.PERCENTUALE", part: "V1.M03.A10", step: 1 });
  });
});
