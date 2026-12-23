// V1.M08.A07.g1 (funzioni elementari): verifica automatica, la retta per due punti scritta come la
// scrive Andrea, le risposte sbagliate previste e le affermazioni vere o false.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m08/a07-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M08.A07.g1 — funzioni elementari", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("retta: la risposta scritta è accettata e le sbagliate (almeno due, tre dal livello 2) hanno il loro codice; affermazioni: il contrario dà il suo errore", () => {
    // Livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore.
    const errors = expectTolLevel(generator, 400);
    for (const level of [1, 2, 3] as const) {
      let truths = 0;
      let claims = 0;
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind === "expression") {
          expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
          for (const wrong of answer.wrong) {
            errors.add(wrong.error);
            expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
          }
        } else if (answer.kind === "truefalse") {
          claims += 1;
          if (answer.correct) truths += 1;
          if (answer.error) errors.add(answer.error);
          expect(evaluateResponse(exercise, { kind: "truefalse", value: answer.correct }).outcome, where).toBe("correct");
          const contrary = evaluateResponse(exercise, { kind: "truefalse", value: !answer.correct });
          expect(contrary.outcome === "wrong" ? contrary.error : contrary.outcome, where).toBe(answer.error ?? "NON_CLASSIFICATO");
        } else throw new Error(where);
      }
      expect(truths / claims, `livello ${level}`).toBeGreaterThan(0.35);
      expect(truths / claims, `livello ${level}`).toBeLessThan(0.65);
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("un caso a mano: la retta per due punti", () => {
    const exercise = generateExercise(generator, 1, 0);
    expect(exercise.prompt).toBe("Trova la funzione lineare $f(x) = mx + q$ con $f(0) = -4$ e $f(4) = -12$.");
    expect(evaluateResponse(exercise, { kind: "text", text: "-2x-4" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "-4x-2" })).toMatchObject({ outcome: "wrong", error: "LOG.COPPIA_ORDINATA" });
  });

  it("gli esempi del TOL: una catena tra 0 e 1, una funzione con due proprietà", () => {
    expect(tolOptions(generator, 2)).toEqual({
      prompt: "Sia $0 < x < 1$. Quale catena di disuguaglianze è **vera**?",
      options: {
        "x^{6} < x^{4} < \\sqrt[3]{x} < \\dfrac{1}{x}": "giusta",
        "\\dfrac{1}{x} < \\sqrt[3]{x} < x^{4} < x^{6}": "DISEQ.BASE_MINORE_DI_UNO",
        "\\dfrac{1}{x} < x^{6} < x^{4} < \\sqrt[3]{x}": "CALC.ESPONENTE_NEGATIVO",
        "x^{6} < \\sqrt[3]{x} < x^{4} < \\dfrac{1}{x}": "CALC.ESPONENTE_FRAZIONARIO",
        "x^{4} < x^{6} < \\sqrt[3]{x} < \\dfrac{1}{x}": "CALC.PROPRIETA_POTENZE",
      },
    });
    expect(tolOptions(generator, 1)).toEqual({
      prompt: "Quale delle seguenti funzioni è pari e ha come immagine $\\left[-2; +\\infty\\right)$?",
      options: {
        "f(x) = x^{2} - 2": "giusta",
        "f(x) = \\sqrt{x} - 2": "COND.RADICE_PARI",
        "f(x) = -x^{2} - 2": "DISEQ.VERSO_NON_INVERTITO",
        "f(x) = \\left(x - 2\\right)^{2}": "LOG.COPPIA_ORDINATA",
        "f(x) = x^{5} - 2": "ALG.RADICE_DISPARI",
      },
    });
  });
});
