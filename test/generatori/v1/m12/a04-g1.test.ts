// V1.M12.A04.g1 (distanza punto-retta): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a04-g1";
import { tolOptions } from "../../livello4";
import { checkAnswers } from "./helpers";

describe("V1.M12.A04.g1 — distanza punto-retta", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    checkAnswers(generator, [2, 3, 3]);
  }, 90_000);

  it("gli esempi del TOL: le parallele con i coefficienti da allineare, le due rette a distanza data", () => {
    expect(tolOptions(generator, 7)).toEqual({
      prompt: "La distanza tra le rette parallele $3x + 4y + 5 = 0$ e $-6x - 8y - 6 = 0$ è:",
      options: {
        "\\frac{2}{5}": "giusta",
        "\\frac{11}{5}": "GEO.DISTANZA_PUNTO_RETTA",
        "\\frac{11}{10}": "GEO.DISTANZA_PUNTO_RETTA",
        "\\frac{2}{7}": "ALG.RADICE_SOMMA",
        "\\frac{8}{5}": "CALC.SEGNO_TRASPORTO",
      },
    });
    expect(tolOptions(generator, 6)).toEqual({
      prompt: "La retta $3x - 4y + k = 0$ ha distanza $1$ dal punto $P\\left(0;\\ -3\\right)$. L'insieme dei valori possibili di $k$ è:",
      options: {
        "\\left\\{-17; -7\\right\\}": "giusta",
        "\\left\\{-7\\right\\}": "ALG.VALORE_ASSOLUTO_CASO",
        "\\left\\{-19; -5\\right\\}": "ALG.RADICE_SOMMA",
        "\\left\\{7; 17\\right\\}": "CALC.SEGNO_TRASPORTO",
        "\\left\\{-13; -11\\right\\}": "GEO.DISTANZA_PUNTO_RETTA",
      },
    });
  });
});
