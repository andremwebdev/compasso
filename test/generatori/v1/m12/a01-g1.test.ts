// V1.M12.A01.g1 (distanza, punto medio, baricentro): verifica automatica, risposte scritte come le scrive
// Andrea, riconoscimento delle risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a01-g1";
import { evaluate, type Expr } from "../../../../src/motore/expr";
import { checkAnswers } from "./helpers";

describe("V1.M12.A01.g1 — distanza, punto medio, baricentro", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    checkAnswers(generator, [2, 3, 3]);
  }, 60_000);

  it("livello 3: il triangolo esiste, C non è uno degli altri vertici né sta sulla retta AB (docs/controllo, D04-10)", () => {
    let seen = 0;
    for (let seed = 0; seed < 1200; seed++) {
      const { prompt, answer } = generateExercise(generator, 3, seed);
      if (!prompt.includes("baricentro") || answer.kind !== "matrix") continue;
      seen++;
      const [A, B] = [...prompt.matchAll(/\\left\((-?\d+);\\ (-?\d+)\\right\)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      const [Cx = 0, Cy = 0] = answer.correct.rows.map((row) => evaluate(row[0] as Expr));
      if (!A || !B) throw new Error(prompt);
      expect((B[0] - A[0]) * (Cy - A[1]) - (B[1] - A[1]) * (Cx - A[0]), `${prompt} (seme ${seed})`).not.toBe(0);
    }
    expect(seen).toBeGreaterThan(500);
  });

  it("l'estremo dal punto medio: 2M − A giusto, 2M + A è il segno nel trasporto", () => {
    for (let seed = 0; seed < 40; seed++) {
      const exercise = generateExercise(generator, 2, seed);
      if (exercise.answer.kind !== "matrix") continue;
      const wrong = exercise.answer.wrong.find((w) => w.error === "CALC.SEGNO_TRASPORTO");
      expect(wrong, exercise.prompt).toBeDefined();
      return;
    }
    throw new Error("nessun esercizio sul punto medio nei primi semi");
  });
});
