// V1.M15.A02.g1 (domini composti, riferimento dei composti): verifica automatica, insiemi scritti come li
// scrive Andrea, errori riconosciuti con il loro pezzo e il loro passaggio, gli esempi C1, C2 e C3 di
// docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise, type Level } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a02-g1";
import { asWritten } from "../../livello4";
import { setText } from "../../scrivi";

const setOf = (level: Level, seed: number) => {
  const exercise = generateExercise(generator, level, seed);
  if (exercise.answer.kind !== "set") throw new Error(exercise.prompt);
  return { exercise, answer: exercise.answer };
};

/** Il titolo in grassetto del passaggio in cui può nascere ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M08.A02": /^\*\*(La radice|La radice al denominatore|Il denominatore)\.\*\*/,
  "V1.M09.A05": /^\*\*(Il logaritmo|Il logaritmo interno|Il logaritmo esterno)\.\*\*/,
  "V1.M06.A02": /^\*\*Il segno del trinomio\.\*\*/,
  "V1.M06.A04": /^\*\*Il segno della frazione\.\*\*/,
  "V1.M09.A07": /^\*\*La disequazione con il logaritmo\.\*\*/,
};

describe("V1.M15.A02.g1 — domini composti", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("il dominio scritto è accettato, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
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
          const title = exercise.steps[(wrong.step ?? 0) - 1]?.text ?? "";
          if (wrong.part === undefined) {
            // L'unico errore di strategia: nasce nell'ultimo passaggio.
            expect(wrong.error, where).toBe("DISEQ.UNIONE_INTERSEZIONE");
            expect(wrong.step, where).toBe(exercise.steps.length);
          } else {
            parts.add(wrong.part);
            expect(title, `${where} (${wrong.error})`).toMatch(TITLES[wrong.part] as RegExp);
          }
        }
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...parts].sort()).toEqual([...(generator.parts ?? [])].sort());
  }, 60_000);

  it("al livello 4 cinque opzioni, con la condizione dimenticata sempre tra le quattro sbagliate", () => {
    for (let seed = 0; seed < 200; seed++) {
      const { exercise, answer } = setOf(4, seed);
      expect(choiceOptions(exercise), exercise.prompt).toHaveLength(5);
      expect(answer.wrong.slice(0, 4).some((wrong) => wrong.error.startsWith("COND.")), exercise.prompt).toBe(true);
    }
  }, 30_000);

  it.each<[string, Level, number, string, string, [string, string][]]>([
    ["C1", 3, 2794, "\\frac{\\sqrt{4 - x}}{\\log_{5} x}", "(0; 1) ∪ (1; 4]", [
      ["(0; 4]", "COND.DENOMINATORE"],
      ["(-∞; 1) ∪ (1; 4]", "COND.LOGARITMO"],
      ["(0; 1) ∪ (1; +∞)", "COND.RADICE_PARI"],
      ["(0; 1) ∪ (1; 4)", "DISEQ.ESTREMI"],
    ]],
    ["C2", 4, 1388, "\\sqrt{\\log_{\\frac{1}{2}}\\left(x - 1\\right)}", "1 < x ≤ 2", [
      ["x ≥ 2", "DISEQ.BASE_MINORE_DI_UNO"],
      ["x > 1", "COND.RADICE_PARI"],
      ["1 < x < 2", "DISEQ.ESTREMI"],
      ["1 ≤ x ≤ 2", "COND.LOGARITMO"],
    ]],
    ["C3", 5, 12907, "\\frac{\\sqrt{3 - x}}{\\ln\\left(x^{2} - 3\\right)}", "(-∞; -2) ∪ (-2; -√3) ∪ (√3; 2) ∪ (2; 3]", [
      ["(-∞; -√3) ∪ (√3; 3]", "COND.DENOMINATORE"],
      ["(-√3; √3)", "DISEQ.SECONDO_GRADO"],
      ["(√3; 2) ∪ (2; 3]", "ALG.RADICE_DEL_QUADRATO"],
      ["(-∞; -2) ∪ (-2; -√3) ∪ (√3; 2) ∪ (2; +∞)", "COND.RADICE_PARI"],
    ]],
  ])("l'esempio %s di docs/COMPOSTI.md esce, con le sue risposte sbagliate", (_, level, seed, formula, correct, wrong) => {
    // Al livello 4 contano le sbagliate previste dal generatore, non le quattro che escono con questo seme.
    const exercise = level === 4 ? asWritten(generator, seed) : setOf(level, seed).exercise;
    const { answer } = exercise;
    if (answer.kind !== "set") throw new Error(exercise.prompt);
    expect(exercise.prompt).toContain(`$f(x) = ${formula}$`);
    expect(evaluateResponse(exercise, { kind: "text", text: correct }).outcome).toBe("correct");
    for (const [text, error] of wrong) expect(evaluateResponse(exercise, { kind: "text", text }), text).toMatchObject({ outcome: "wrong", error });
    // Al livello 4 le quattro sbagliate dell'esempio sono le prime quattro del generatore.
    if (level === 4) expect(answer.wrong.slice(0, 4).map((item) => item.error).sort()).toEqual(wrong.map(([, error]) => error).sort());
  });
});
