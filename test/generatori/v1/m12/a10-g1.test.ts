// V1.M12.A10.g1 (coniche, equazioni e sistemi): verifica automatica, risposte scritte come le scrive Andrea, riconoscimento delle
// risposte sbagliate previste.

import { describe, expect, it } from "vitest";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m12/a10-g1";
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
});
