// V1.M12.A03.g1 (parallele, perpendicolari e fasci): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a03-g1";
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
});
