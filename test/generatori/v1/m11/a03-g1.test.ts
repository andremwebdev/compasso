// V1.M11.A03.g1 (criteri di congruenza): verifica automatica, opzioni sbagliate riconosciute, varietà delle
// risposte giuste.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m11/a03-g1";

/** I tre lati (in ordine) dei due triangoli del testo, costruiti dai dati scritti; null se i dati non ne decidono uno solo. */
function trianglesOf(prompt: string): (number[] | null)[] {
  return [...prompt.matchAll(/Nel triangolo \$([^$]+)\$ sono noti (.*?)\. /g)].map(([, name, data]) => {
    const letters = (name as string).match(/[A-Z]'?/g) as string[];
    const sides = new Map<number, number>(); // vertice opposto → lunghezza
    const angles = new Map<number, number>();
    for (const [, item, value] of (data as string).matchAll(/\$(.+?) = (\d+)(?:\^\{\\circ\})?\$/g)) {
      const vertices = ((item as string).replace(/\\hat\{|\}/g, "").match(/[A-Z]'?/g) as string[]).map((letter) => letters.indexOf(letter));
      if (vertices.length === 1) angles.set(vertices[0] as number, (Number(value) * Math.PI) / 180);
      else sides.set(3 - (vertices[0] as number) - (vertices[1] as number), Number(value));
    }
    if (angles.size === 2) {
      const missing = [0, 1, 2].find((v) => !angles.has(v)) as number;
      angles.set(missing, Math.PI - [...angles.values()].reduce((sum, a) => sum + a, 0));
    }
    if (angles.size === 3 && sides.size === 1) {
      const [vertex, length] = [...sides][0] as [number, number];
      const ratio = length / Math.sin(angles.get(vertex) as number);
      return [0, 1, 2].map((v) => ratio * Math.sin(angles.get(v) as number)).sort((a, b) => a - b);
    }
    if (sides.size === 3) return [...sides.values()].sort((a, b) => a - b);
    const [corner, angle] = [...angles][0] ?? [];
    // Due lati e l'angolo tra loro (davanti a quel vertice sta il lato che manca): il terzo con il teorema del coseno.
    if (sides.size === 2 && angles.size === 1 && corner !== undefined && !sides.has(corner)) {
      const [a, b] = [...sides.values()] as [number, number];
      return [a, b, Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(angle as number))].sort((p, q) => p - q);
    }
    return null;
  });
}

describe("V1.M11.A03.g1 — criteri di congruenza dei triangoli", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 120_000);

  it("la risposta è quella dei triangoli costruiti con i dati: congruenti, di sicuro no, oppure non si può dire (D04-01, D01-16)", () => {
    const answers = new Map<string, number>();
    for (let seed = 1000; seed < 6000; seed++) {
      const exercise = generateExercise(generator, 3, seed);
      if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
      const verdict = exercise.answer.correct.split(/[ :,]/)[0] as string;
      const [first, second] = trianglesOf(exercise.prompt);
      // Con due lati e un angolo non compreso il triangolo non è uno solo: lì «non necessariamente».
      const expected = !first || !second ? "Non" : first.every((side, k) => Math.abs(side - (second[k] as number)) < 1e-6) ? "Sì" : "No";
      expect(verdict, `seme ${seed}: ${exercise.prompt}`).toBe(expected);
      answers.set(verdict, (answers.get(verdict) ?? 0) + 1);
    }
    for (const verdict of ["Sì", "No", "Non"]) expect(answers.get(verdict), verdict).toBeGreaterThan(300);
  }, 60_000);

  it("tre opzioni sbagliate per ogni seme (quattro al livello 3), riconosciute con il loro errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        if (exercise.answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        expect(exercise.answer.wrong.length, `livello ${level}, seme ${seed}`).toBe(level === 3 ? 4 : 3);
        expect(evaluateResponse(exercise, { kind: "choice", index: 0 }).outcome).toBe("correct");
        exercise.answer.wrong.forEach((wrong, index) => {
          expect(evaluateResponse(exercise, { kind: "choice", index: index + 1 })).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
      }
    }
  }, 30_000);

  it("ogni opzione di un livello a volte è quella giusta (D01-06)", () => {
    for (const level of [1, 2, 3] as const) {
      const counts = new Map<string, number>();
      for (let seed = 0; seed < 600; seed++) {
        const { answer } = generateExercise(generator, level, seed);
        if (answer.kind !== "choice") throw new Error("tipo di risposta inatteso");
        for (const text of [answer.correct, ...answer.wrong.map((wrong) => wrong.value)]) counts.set(text, counts.get(text) ?? 0);
        counts.set(answer.correct, (counts.get(answer.correct) as number) + 1);
      }
      expect(counts.size).toBe(level === 3 ? 5 : 4);
      for (const [text, count] of counts) expect(count, `livello ${level}: ${text}`).toBeGreaterThan(40);
    }
  });
});
