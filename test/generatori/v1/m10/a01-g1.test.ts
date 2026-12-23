// V1.M10.A01.g1 (gradi e radianti): verifica automatica, risposte scritte come le scrive Andrea,
// riconoscimento delle risposte sbagliate previste, vincolo di forma (gradi o radianti).

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m10/a01-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText } from "../../scrivi";

describe("V1.M10.A01.g1 — gradi e radianti", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta scritta è accettata, le sbagliate previste sono riconosciute (almeno due, tre dal livello 2, quattro al 4)", () => {
    const errors = new Set<string>();
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        const { answer } = exercise;
        if (answer.kind !== "number") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level === 1 ? 2 : 3);
        expect(evaluateResponse(exercise, { kind: "text", text: plainText(answer.correct) }).outcome, where).toBe("correct");
        for (const wrong of answer.wrong) {
          errors.add(wrong.error);
          expect(evaluateResponse(exercise, { kind: "text", text: plainText(wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        }
      }
    }
    // Livello 4 «TOL»: cinque opzioni diverse per ogni seme, ognuna riconosciuta con il suo errore.
    for (const error of expectTolLevel(generator, 300)) errors.add(error);
    expect([...errors].sort()).toEqual([...generator.errors].sort());
  }, 60_000);

  it("in gradi serve il simbolo, in radianti la misura senza gradi", () => {
    const exercises = Array.from({ length: 60 }, (_, seed) => generateExercise(generator, 1, seed));
    const toDegrees = exercises.find((e) => e.prompt.includes("\\frac{5\\pi}{4}") || e.prompt.includes("Scrivi in gradi"));
    const toRadians = exercises.find((e) => e.prompt.includes("Scrivi in radianti"));
    if (!toDegrees || !toRadians || toDegrees.answer.kind !== "number" || toRadians.answer.kind !== "number") throw new Error("esercizi non trovati");
    // La stessa misura nell'unità del testo è equivalente, ma non è la forma chiesta.
    expect(evaluateResponse(toRadians, { kind: "text", text: plainText(toRadians.answer.correct) }).outcome).toBe("correct");
    const radiansText = toDegrees.prompt.match(/\$(\\frac\{(\d+)\\pi\}\{(\d+)\})\$/);
    if (!radiansText) throw new Error(toDegrees.prompt);
    expect(evaluateResponse(toDegrees, { kind: "text", text: `${radiansText[2]}pi/${radiansText[3]}` })).toMatchObject({ outcome: "wrong", error: "FORMA.NON_RICHIESTA" });
  });

  it("210° in radianti è 7π/6; 45π e 6π/7 sono gli errori della lezione", () => {
    const exercise = Array.from({ length: 400 }, (_, seed) => generateExercise(generator, 1, seed)).find((e) => e.prompt.includes("$210^{\\circ}$"));
    if (!exercise) throw new Error("esercizio non trovato");
    expect(evaluateResponse(exercise, { kind: "text", text: "7π/6" }).outcome).toBe("correct");
    expect(evaluateResponse(exercise, { kind: "text", text: "210π" })).toMatchObject({ outcome: "wrong", error: "TRIG.GRADI_RADIANTI" });
    expect(evaluateResponse(exercise, { kind: "text", text: "6π/7" })).toMatchObject({ outcome: "wrong", error: "ALG.COEFFICIENTE_INVERTITO" });
  });

  it("livello 4: 7,5 radianti sono circa 430°, non 43°", () => {
    const { prompt, options } = tolOptions(generator, 1);
    expect(prompt).toBe("Un angolo di $7{,}5$ radianti misura circa:");
    expect(options["430^{\\circ}"]).toBe("giusta");
    expect(options["7{,}5^{\\circ}"]).toBe("TRIG.GRADI_RADIANTI");
  });
});
