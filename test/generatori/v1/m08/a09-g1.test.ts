// V1.M08.A02.g1 (equazioni e disequazioni con i grafici): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste e tutte le forme di funzione.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a09-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { setText } from "../../scrivi";

describe("V1.M08.A09.g1 — equazioni e disequazioni con i grafici", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste (almeno due, tre dal livello 2) sono riconosciute con il loro codice", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "set") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: setText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          expect(evaluateResponse(exercise, { kind: "text", text: setText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
  }, 60_000);

  it("escono tutti gli errori tipici e tutte le forme", () => {
    // Livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore.
    const errors = expectTolLevel(generator, 400);
    const kinds = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "set") continue;
        exercise.answer.wrong.forEach((wrong) => errors.add(wrong.error));
        const { prompt } = exercise;
        if (prompt.includes("valori di $k$")) kinds.add(prompt.includes("nessuna") ? "k, nessuna" : "k, due");
        else kinds.add(prompt.includes("\\frac") ? "iperbole" : "parabola");
      }
    }
    expect([...kinds].sort()).toEqual(["iperbole", "k, due", "k, nessuna", "parabola"]);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("le soluzioni sono le ascisse delle intersezioni, non le ordinate", () => {
    const exercise = generateExercise(generator, 1, 0);
    expect(exercise.prompt).toBe("Risolvi la disequazione $x^{2} < 6x - 8$ ragionando sui grafici delle due funzioni.");
    expect(evaluateResponse(exercise, { kind: "text", text: "(2; 4)" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "(4; 16)" })).toMatchObject({ outcome: "wrong", error: "FUNZ.ORDINATA_SOLUZIONE" });
  });

  it("per il parametro la risposta si scrive con la k", () => {
    const exercise = generateExercise(generator, 2, 4);
    expect(exercise.prompt).toContain("$x^{2} - 8x + 19 = k$");
    expect(evaluateResponse(exercise, { kind: "text", text: "k > 3" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "k > 4" })).toMatchObject({ outcome: "wrong", error: "LOG.COPPIA_ORDINATA" });
  });

  it("gli esempi del TOL: un'equazione che non si sa risolvere, come quella della lezione; la retta parallela a un ramo della «V»", () => {
    expect(tolOptions(generator, 3)).toEqual({
      prompt: "Quante soluzioni reali ha l'equazione $x^{3} = 4 - x$?",
      options: {
        "una, compresa tra $1$ e $2": "giusta",
        "due, una positiva e una negativa": "ALG.RADICE_DISPARI",
        "non si può dire: l'equazione non si sa risolvere": "LOG.DATI_INSUFFICIENTI",
        "una, compresa tra $-2$ e $-1": "CALC.SEGNO_TRASPORTO",
        "una, compresa tra $2$ e $3": "FUNZ.ORDINATA_SOLUZIONE",
      },
    });
    expect(tolOptions(generator, 25)).toEqual({
      prompt: "Per quali valori reali di $k$ l'equazione $\\left|x - 9\\right| = x + k$ ha **una sola** soluzione?",
      options: {
        "\\left(-9; +\\infty\\right)": "giusta",
        "\\left[-9; +\\infty\\right)": "DISEQ.ESTREMI",
        "\\left(9; +\\infty\\right)": "CALC.SEGNO_TRASPORTO",
        "\\mathbb{R}": "COND.SOLUZIONI_ESTRANEE",
        "\\left(-\\infty; -9\\right)": "DISEQ.SECONDO_GRADO",
      },
    });
  });

  it("l'indizio sulla radice parla del grafico che c'è: con −√x sta sotto l'asse x, non sopra (D03-28)", () => {
    const seen = { sotto: 0, sopra: 0 };
    for (let seed = 5000; seed < 6500; seed++) {
      const { prompt, hints } = generateExercise(generator, 4, seed);
      const found = /equazione \$(-?)\d*\\sqrt\{x\} = /.exec(prompt);
      if (!found) continue;
      // Il segno di y = c√x per x > 0.
      const below = found[1] === "-";
      seen[below ? "sotto" : "sopra"] += 1;
      expect(hints[0], `seme ${seed}: ${prompt}`).toContain(below ? "non va mai sopra l'asse $x$" : "non va mai sotto l'asse $x$");
    }
    expect(seen.sotto).toBeGreaterThan(20);
    expect(seen.sopra).toBeGreaterThan(20);
  });
});
