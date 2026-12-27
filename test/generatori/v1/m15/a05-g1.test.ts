// V1.M15.A05.g1 (medie nei problemi): verifica automatica, risposte scritte come le scrive Andrea, errori
// riconosciuti con il loro pezzo e il loro passaggio, «non si può dire» sempre tra le opzioni del livello 4,
// l'esempio C8 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a05-g1";
import { asWritten, wrongTexts } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M14.A03": /^\*\*(La media ponderata|L'equazione)\.\*\*/,
  "V1.M14.A05": /^\*\*(Il totale che c'è già|Il totale che serve|Il totale di tutti|Il totale degli uomini|Il totale della prima squadra|I totali|I due totali|L'equazione|Chi si sposta|La somma delle età di B|La nuova media di B)\.\*\*/,
  "V1.M05.A01": /^\*\*(L'equazione|La soluzione|Il rapporto)\.\*\*/,
  strategia: /^\*\*(Dal rapporto alle frazioni del totale|La traduzione|Che cosa serve|Controllo)\.\*\*/,
};

describe("V1.M15.A05.g1 — medie nei problemi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, ["CALC.RAPPORTO_PARTE_TUTTO", "LOG.DATI_INSUFFICIENTI"]);
  }, 60_000);

  it("al livello 4 cinque opzioni tutte diverse, al più una «non si può dire»", () => {
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 4, seed);
      const texts = (choiceOptions(exercise) ?? []).map((option) => option.content);
      expect(new Set(texts).size, exercise.prompt).toBe(5);
      expect(texts.filter((text) => text.startsWith("non si può dire")).length, exercise.prompt).toBeLessThanOrEqual(1);
    }
  }, 30_000);

  it("l'esempio C8 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = asWritten(generator, 19516);
    expect(exercise.prompt).toBe("In un gruppo l'età media è $25$ anni; quella degli uomini è $30$ e quella delle donne $22$. Il rapporto tra il numero degli uomini e quello delle donne è:");
    if (exercise.answer.kind !== "choice") throw new Error("C8 è una scelta multipla");
    expect(exercise.answer.correct).toBe("$\\dfrac{3}{5}$");
    expect(wrongTexts(exercise)).toEqual(expect.arrayContaining([
      ["$\\dfrac{3}{8}$", "CALC.RAPPORTO_PARTE_TUTTO"],
      ["$\\dfrac{5}{3}$", "ALG.COEFFICIENTE_INVERTITO"],
      ["$\\dfrac{5}{8}$", "CALC.RAPPORTO_PARTE_TUTTO"],
      ["non si può dire senza sapere quante persone ci sono", "LOG.DATI_INSUFFICIENTI"],
    ]));
  });
});
