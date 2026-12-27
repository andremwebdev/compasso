// V1.M15.A03.g1 (disequazioni composte con esponenziali e logaritmi): verifica automatica, insiemi scritti come
// li scrive Andrea, errori riconosciuti con il loro pezzo e il loro passaggio, livello 4 a cinque opzioni, gli
// esempi C4, C5 e C6 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise, type Level } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a03-g1";
import { asWritten, expectTolLevel, tolOptions } from "../../livello4";
import { setText } from "../../scrivi";

const setOf = (level: Level, seed: number) => {
  const exercise = generateExercise(generator, level, seed);
  if (exercise.answer.kind !== "set") throw new Error(exercise.prompt);
  return { exercise, answer: exercise.answer };
};

/** I segni di una tabella: di un fattore di primo grado, di una fratta in t, la tabella e la sua lettura. */
const SIGNS = /^\*\*(La tabella dei segni|La soluzione|La soluzione in \$t\$|I segni|Un membro solo|Il segno di \$[^^\\]*\$)\.\*\*/;
/** Il titolo in grassetto del passaggio in cui può nascere ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M09.A05": /^\*\*Il dominio\.\*\*/,
  "V1.M09.A07": /^\*\*(Il segno di \$.*(\^\{x\}|\\ln|\\log).*\$|Torna alla \$x\$)\.\*\*/,
  "V1.M06.A07": /^\*\*Il valore assoluto\.\*\*/,
  "V1.M06.A03": SIGNS,
  "V1.M06.A04": SIGNS,
};

describe("V1.M15.A03.g1 — disequazioni composte con esponenziali e logaritmi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la soluzione scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    const [errors, parts] = [new Set<string>(), new Set<string>()];
    for (const level of [2, 3, 4, 5] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const { exercise, answer } = setOf(level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level >= 4 ? 4 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
          // Qui ogni errore nasce in un'abilità di base: nessuno è solo di strategia.
          expect(wrong.part, `${where} (${wrong.error})`).toBeDefined();
          parts.add(wrong.part as string);
          expect(exercise.steps[(wrong.step ?? 0) - 1]?.text ?? "", `${where} (${wrong.error})`).toMatch(TITLES[wrong.part as string] as RegExp);
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...parts].sort()).toEqual([...(generator.parts ?? [])].sort());
  }, 60_000);

  it("al livello 4 cinque opzioni diverse, sempre con chi dimentica le condizioni; chi toglie il denominatore è sempre previsto", () => {
    const errors = expectTolLevel(generator, 300, (exercise, where) => {
      if (exercise.answer.kind !== "set") throw new Error(where);
      // La prima è la trappola dell'esercizio e c'è sempre; le altre cambiano, o si riconoscerebbero (D01-03).
      expect(exercise.answer.wrong[0]?.error, where).toMatch(/^COND\.|^DISEQ\.SEGNO_DENOMINATORE$/);
      expect(asWritten(generator, exercise.seed).answer, where).toMatchObject({ wrong: expect.arrayContaining([expect.objectContaining({ error: "DISEQ.SEGNO_DENOMINATORE" })]) as unknown });
    });
    for (const code of ["COND.LOGARITMO", "COND.DENOMINATORE", "ALG.INCOGNITA_AUSILIARIA", "DISEQ.SEGNO_DENOMINATORE"]) expect([...errors]).toContain(code);
  }, 30_000);

  it("la tabella dei segni si ferma al dominio, se c'è un logaritmo della x", () => {
    for (let seed = 0; seed < 100; seed++) {
      const { exercise } = setOf(5, seed);
      const table = exercise.steps.find((step) => step.text.startsWith("**La tabella dei segni.**"))?.text ?? "";
      expect(table, exercise.prompt).toContain("& / & / &");
    }
  }, 30_000);

  it.each<[string, Level, number, string, string, [string, string][]]>([
    ["C4", 4, 204, "\\frac{\\ln x - 1}{\\ln x + 1} \\ge 0", "0 < x < 1/e ∨ x ≥ e", [
      ["x < 1/e ∨ x ≥ e", "COND.LOGARITMO"],
      ["x < -1 ∨ x ≥ 1", "ALG.INCOGNITA_AUSILIARIA"],
      ["0 < x ≤ 1/e ∨ x ≥ e", "COND.DENOMINATORE"],
      ["x ≥ e", "DISEQ.SEGNO_DENOMINATORE"],
    ]],
    ["C5", 3, 788, "2 - \\left|\\log_{3} x\\right| > 0", "(1/9; 9)", [
      ["(0; 9)", "ALG.VALORE_ASSOLUTO_CASO"],
      ["(0; 1/9) ∪ (9; +∞)", "DISEQ.VALORE_ASSOLUTO"],
      ["(-2; 2)", "ALG.INCOGNITA_AUSILIARIA"],
      ["[1/9; 9]", "DISEQ.ESTREMI"],
    ]],
    ["C6", 5, 563, "\\frac{4 - 2^{x}}{\\log_{3} x} \\ge 0", "(1; 2]", [
      ["[1; 2]", "COND.DENOMINATORE"],
      ["(0; 2]", "DISEQ.SEGNO_DENOMINATORE"],
      ["(1; 2)", "DISEQ.ESTREMI"],
    ]],
    // L'esempio del livello 2 nella descrizione dei livelli.
    ["del livello 2", 2, 404, "\\left(2^{x} - 8\\right)\\left(x - 1\\right) \\le 0", "[1; 3]", [
      ["[1; 8]", "ALG.INCOGNITA_AUSILIARIA"],
      ["(-∞; 1]", "DISEQ.UNIONE_INTERSEZIONE"],
      ["(1; 3)", "DISEQ.ESTREMI"],
    ]],
  ])("l'esempio %s di docs/COMPOSTI.md esce, con le sue risposte sbagliate", (_, level, seed, inequality, correct, wrong) => {
    const { exercise } = setOf(level, seed);
    expect(exercise.prompt).toContain(`$${inequality}$`);
    expect(evaluateResponse(exercise, { kind: "text", text: correct }).outcome).toBe("correct");
    for (const [text, error] of wrong) expect(evaluateResponse(exercise, { kind: "text", text }), text).toMatchObject({ outcome: "wrong", error });
    // Al livello 4 le quattro sbagliate dell'esempio sono proprio le opzioni.
    if (level === 4) expect(Object.values(tolOptions(generator, seed).options).sort()).toEqual(["giusta", ...wrong.map(([, error]) => error)].sort());
  });
});
