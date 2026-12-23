// V1.M12.A03.g1 (parallele, perpendicolari e fasci): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a03-g1";
import { tolOptions } from "../../livello4";
import { checkAnswers } from "./helpers";

describe("V1.M12.A03.g1 — parallele, perpendicolari e fasci", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2)", () => {
    checkAnswers(generator, [2, 3, 3]);
  }, 90_000);

  it("gli esempi del TOL: il valore di k in cui una retta è verticale, il punto comune a tutte le rette", () => {
    expect(tolOptions(generator, 4)).toEqual({
      prompt: "Per quali valori di $k$ le equazioni $kx + \\left(k - 4\\right)y + 8 = 0$ e $-3x + ky - 4 = 0$ rappresentano due rette perpendicolari?",
      options: {
        "\\left\\{0; 7\\right\\}": "giusta",
        "\\left\\{7\\right\\}": "ALG.DIVISIONE_PER_INCOGNITA",
        "\\left\\{0; 1\\right\\}": "GEO.PERPENDICOLARE_RECIPROCO",
        "\\left\\{-1; 0\\right\\}": "CALC.MENO_PARENTESI",
        "\\left\\{-7; 0\\right\\}": "CALC.SEGNO_TRASPORTO",
      },
    });
    expect(tolOptions(generator, 0)).toEqual({
      prompt: "Al variare di $k$, le rette $\\left(k + 1\\right)x + 2ky + 11k + 5 = 0$ passano tutte per uno stesso punto. Quale?",
      options: {
        "\\left(-5;\\ -3\\right)": "giusta",
        "\\left(-3;\\ -5\\right)": "LOG.COPPIA_ORDINATA",
        "\\left(-5;\\ 0\\right)": "LOG.DA_UN_ESEMPIO",
        "\\left(5;\\ 3\\right)": "CALC.SEGNO_TRASPORTO",
        "\\left(-5;\\ 3\\right)": "CALC.SEGNO_TRASPORTO",
      },
    });
  });
});
