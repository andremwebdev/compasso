// V1.M15.A06.g1 (problemi che diventano equazioni o sistemi): verifica automatica, risposte scritte come le scrive
// Andrea, errori riconosciuti con il loro pezzo e il loro passaggio, «non si può dire» al livello 4 a volte giusta e
// più spesso no, l'esempio C13 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import { toLatex } from "../../../../src/motore/expr";
import generator from "../../../../src/generatori/v1/m15/a06-g1";
import { factHolds, knowledgeOf, possibleAges, type AgeFact } from "../../../../src/generatori/comuni/ages";
import { expectTolLevel } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M07.A06": /^\*\*(Le equazioni|Il confronto|Il controllo sul testo)\.\*\*/,
  "V1.M05.A01": /^\*\*(L'equazione|L'altro prezzo)\.\*\*/,
  "V1.M05.A02": /^\*\*L'equazione di secondo grado\.\*\*/,
  strategia: /^\*\*(Le incognite\.|La domanda\.|Bastano i dati\?|Che cosa si deduce\.)\*\*/,
};
const REFUSAL = /^non si può dire/;

describe("V1.M15.A06.g1 — problemi che diventano equazioni o sistemi", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, ["LOG.ALTRA_DOMANDA", "LOG.DATI_INSUFFICIENTI", "LOG.DA_UN_ESEMPIO"]);
  }, 60_000);

  // Prima c'era sempre: chi la scartava a occhio aveva ragione tre volte su quattro (D01-05). Ora, quando non è la
  // giusta, si vede poche volte.
  it("al livello 4 «non si può dire» c'è al più una volta, ed è giusta tra una volta su cinque e due su cinque", () => {
    let right = 0;
    expectTolLevel(generator, 1000, (exercise, where) => {
      if (exercise.answer.kind !== "choice") throw new Error(where);
      const { correct, wrong } = exercise.answer;
      expect([correct, ...wrong.map((w) => w.value)].filter((text) => REFUSAL.test(text)).length, where).toBeLessThanOrEqual(1);
      if (REFUSAL.test(correct)) {
        right++;
        // Chi sceglie un numero si è fermato a un caso che funziona.
        expect(wrong.every((w) => w.error === "LOG.DA_UN_ESEMPIO"), where).toBe(true);
      } else expect(wrong.find((w) => REFUSAL.test(w.value))?.error ?? "LOG.DATI_INSUFFICIENTI", where).toBe("LOG.DATI_INSUFFICIENTI");
    });
    expect(right).toBeGreaterThan(200);
    expect(right).toBeLessThan(400);
  }, 60_000);

  it("al livello 4 i cinque verdetti sulle età sono tutti, a turno, quello giusto", () => {
    const counts = new Map<string, number>();
    for (let seed = 0; seed < 1000; seed++) {
      const { prompt, answer } = generateExercise(generator, 4, seed);
      if (prompt.includes("Che cosa si può dedurre") && answer.kind === "choice") counts.set(answer.correct, (counts.get(answer.correct) ?? 0) + 1);
    }
    expect(counts.size).toBe(5);
    for (const [text, n] of counts) expect(n, text).toBeGreaterThan(30);
  }, 30_000);

  it("al livello 5 la soluzione vietata dal testo è sempre tra le sbagliate", () => {
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 5, seed);
      if (exercise.answer.kind !== "number") throw new Error(exercise.prompt);
      expect(exercise.answer.wrong.map((w) => w.error), exercise.prompt).toContain("COND.SOLUZIONI_ESTRANEE");
    }
  }, 30_000);

  it("l'elenco dei casi possibili dice che cosa si deduce", () => {
    const known = (...facts: AgeFact[]) => knowledgeOf(possibleAges(facts));
    // Tra 3 anni la somma è 40, 2 anni fa era 30: la stessa equazione, a + b = 34.
    expect(known({ kind: "sum", when: 3, total: 40 }, { kind: "sum", when: -2, total: 30 })).toEqual({ ages: false, sum: true, difference: false, older: false });
    expect(known({ kind: "sum", when: 3, total: 40 }, { kind: "ratio", when: -2, k: 2 })).toEqual({ ages: true, sum: true, difference: true, older: true });
    expect(known({ kind: "sumWith", who: "A", total: 30 }, { kind: "sumWith", who: "B", total: 25 })).toEqual({ ages: false, sum: false, difference: true, older: true });
    expect(known({ kind: "ratioWith", who: "A", k: 2 }, { kind: "ratioOf", k: 3 })).toEqual({ ages: false, sum: false, difference: false, older: true });
    expect(known({ kind: "older", first: "A", second: "C" }, { kind: "older", first: "B", second: "C" })).toEqual({ ages: false, sum: false, difference: false, older: false });
    expect(factHolds({ kind: "ratio", when: 2, k: 3 }, 16, 4, 0)).toBe(true);
  });

  it("l'esempio C13 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = generateExercise(generator, 3, 1407);
    expect(exercise.prompt).toBe("Oggi Marco ha il quadruplo degli anni di Luca; tra $2$ anni ne avrà il triplo. Quanti anni ha Luca oggi? Scrivi solo il numero.");
    if (exercise.answer.kind !== "number") throw new Error("C13 è un numero");
    expect(toLatex(exercise.answer.correct)).toBe("4");
    expect(exercise.answer.wrong.map(({ value, error }) => [toLatex(value), error])).toEqual([
      ["8", "CALC.SEGNO_TRASPORTO"],
      ["16", "LOG.ALTRA_DOMANDA"],
      ["6", "LOG.ALTRA_DOMANDA"],
      ["18", "LOG.ALTRA_DOMANDA"],
    ]);
  });
});
