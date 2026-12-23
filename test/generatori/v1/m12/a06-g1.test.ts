// V1.M12.A06.g1 (la circonferenza): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a06-g1";
import { tolOptions } from "../../livello4";
import { checkAnswers } from "./helpers";

describe("V1.M12.A06.g1 — la circonferenza", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    checkAnswers(generator, [2, 3, 3]);
  }, 90_000);

  it("l'equazione va scritta sviluppata: la forma con i quadrati è giusta ma non nella forma richiesta", () => {
    const exercise = generateExercise(generator, 2, 0);
    expect(exercise.prompt).toContain("C\\left(4;\\ -1\\right)");
    expect(evaluateResponse(exercise, { kind: "text", text: "x^2+y^2-8x+2y+12" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "(x-4)^2+(y+1)^2-5" })).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA" });
  });

  it("gli esempi del TOL: le tangenti comuni a due circonferenze, la retta tangente con il parametro", () => {
    expect(tolOptions(generator, 0)).toEqual({
      prompt: "La circonferenza di equazione $x^{2} + y^{2} - 6x - 8y + 16 = 0$ e la circonferenza con centro nell'origine e raggio $r$ hanno esattamente due rette tangenti in comune. L'insieme dei valori possibili di $r$ è:",
      options: {
        "\\left(2; 8\\right)": "giusta",
        "\\left(2; +\\infty\\right)": "DISEQ.UNIONE_INTERSEZIONE",
        "\\left[2; 8\\right]": "DISEQ.ESTREMI",
        "\\left(4; 10\\right)": "ALG.RADICE_SOMMA",
        "\\left(7; 13\\right)": "GEO.CENTRO_RAGGIO",
      },
    });
    expect(tolOptions(generator, 2)).toEqual({
      prompt: "La retta $4x + 3y + k = 0$ è tangente alla circonferenza $x^{2} + y^{2} - 10x - 2y + 10 = 0$. L'insieme dei valori possibili di $k$ è:",
      options: {
        "\\left\\{-43; -3\\right\\}": "giusta",
        "\\left\\{-3\\right\\}": "ALG.VALORE_ASSOLUTO_CASO",
        "\\left\\{3; 43\\right\\}": "GEO.CENTRO_RAGGIO",
        "\\left\\{-51; 5\\right\\}": "ALG.RADICE_SOMMA",
        "\\left\\{-27; -19\\right\\}": "GEO.DISTANZA_PUNTO_RETTA",
      },
    });
  });
});
