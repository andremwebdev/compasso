// V1.M11.A08.g1 (costruzioni con riga e compasso, riordino): verifica automatica, ordine giusto accettato,
// ordine di partenza e ogni scambio di due passi vicini riconosciuti come errore d'ordine.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise, orderingStart } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a08-g1";

describe("V1.M11.A08.g1 — costruzioni con riga e compasso", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("ordine giusto accettato; ordine di partenza e scambi di passi vicini danno l'errore d'ordine", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "ordering") throw new Error(where);
        const n = answer.items.length;
        // Quanti elementi: 4 al livello 1, 6 al livello 2, 7 al livello 3; il primo fisso, gli altri no.
        expect(n, where).toBe(level === 1 ? 4 : level === 2 ? 6 : 7);
        expect(answer.items.map((item) => item.fixed === true), where).toEqual([true, ...Array.from({ length: n - 1 }, () => false)]);
        expect(new Set(answer.items.map((item) => item.content)).size, where).toBe(n);
        const identity = Array.from({ length: n }, (_, i) => i);
        expect(evaluateResponse(exercise, { kind: "ordering", order: identity }).outcome, where).toBe("correct");
        const start = orderingStart(exercise);
        expect(start[0], where).toBe(0);
        expect(evaluateResponse(exercise, { kind: "ordering", order: start }), where).toMatchObject({ outcome: "wrong", error: "GEO.COSTRUZIONE_ORDINE" });
        for (let i = 1; i + 1 < n; i++) {
          const swapped = [...identity];
          [swapped[i], swapped[i + 1]] = [swapped[i + 1] as number, swapped[i] as number];
          expect(evaluateResponse(exercise, { kind: "ordering", order: swapped }), where).toMatchObject({ outcome: "wrong", error: "GEO.COSTRUZIONE_ORDINE" });
        }
      }
    }
  }, 30_000);
});
