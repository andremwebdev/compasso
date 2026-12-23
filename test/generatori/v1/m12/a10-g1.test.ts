// V1.M12.A10.g1 (coniche, equazioni e sistemi): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a10-g1";
import { tolOptions } from "../../livello4";
import { checkAnswers } from "./helpers";

describe("V1.M12.A10.g1 — coniche, equazioni e sistemi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 180_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (tre dal livello 2; il livello 1 è vero o falso)", () => {
    checkAnswers(generator, [0, 3, 3]);
  }, 90_000);

  it("gli esempi del TOL: un asse e una circonferenza, le soluzioni di un sistema", () => {
    expect(tolOptions(generator, 89)).toEqual({
      prompt: "I punti $(x;\\ y)$ del piano che verificano l'equazione $x^3 + xy^2 = 10x$ formano:",
      options: {
        "l'asse $y$ e la circonferenza con centro nell'origine e raggio $\\sqrt{10}": "giusta",
        "la circonferenza con centro nell'origine e raggio $\\sqrt{10}": "ALG.DIVISIONE_PER_INCOGNITA",
        "l'asse $x$ e la circonferenza con centro nell'origine e raggio $\\sqrt{10}": "LOG.COPPIA_ORDINATA",
        "l'asse $y$ e la circonferenza con centro nell'origine e raggio $10": "GEO.CENTRO_RAGGIO",
        "i due punti dell'asse $y$ a distanza $\\sqrt{10}$ dall'origine": "LOG.UNIONE_INTERSEZIONE",
      },
    });
    expect(tolOptions(generator, 0)).toEqual({
      prompt: "Quante soluzioni $(x;\\ y)$ ha il sistema $\\begin{cases} x^2 + y^2 = 9 \\\\ y = x^{2} - 3 \\end{cases}$?",
      options: {
        "tre: $(\\pm \\sqrt{5};\\ 2)$ e $(0;\\ -3)": "giusta",
        "due: $(\\sqrt{5};\\ 2)$ e $(0;\\ -3)": "ALG.RADICE_DEL_QUADRATO",
        "due: $y = 2$ e $y = -3": "FUNZ.ORDINATA_SOLUZIONE",
        "quattro: $(\\pm 1;\\ -2)$ e $(\\pm \\sqrt{6};\\ 3)": "ALG.FORMULA_RISOLUTIVA",
        "tre: $(2;\\ \\pm \\sqrt{5})$ e $(-3;\\ 0)": "LOG.COPPIA_ORDINATA",
      },
    });
  });
});
