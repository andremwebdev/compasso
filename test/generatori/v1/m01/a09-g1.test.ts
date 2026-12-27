// V1.M01.A09.g1 (logica nel linguaggio comune, scelta multipla): verifica automatica e opzioni.

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m01/a09-g1";
import { expectTolLevel } from "../../livello4";

describe("V1.M01.A09.g1 — la logica nel linguaggio comune", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings).toEqual([]);
  }, 120_000);

  it("ogni esercizio ha almeno tre opzioni sbagliate, e ognuna è riconosciuta con il suo errore", () => {
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const where = `livello ${level}, seme ${seed}`;
        const { answer } = exercise;
        if (answer.kind !== "choice") throw new Error(`tipo di risposta inatteso, ${where}`);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(3);
        const options = choiceOptions(exercise) ?? [];
        expect(options.length, where).toBe(answer.wrong.length + 1);
        for (const option of options) {
          const result = evaluateResponse(exercise, { kind: "choice", index: option.index });
          if (option.index === 0) expect(result.outcome, where).toBe("correct");
          else expect(result.outcome === "wrong" ? result.error : result.outcome, where).toBe(answer.wrong[option.index - 1]?.error);
        }
      }
    }
  }, 30_000);

  it("«solo se» letto al contrario è riconosciuto come necessaria e sufficiente scambiate", () => {
    const exercise = Array.from({ length: 200 }, (_, seed) => generateExercise(generator, 1, seed)).find((e) => e.prompt.includes(" solo se "));
    if (exercise?.answer.kind !== "choice") throw new Error("esercizio non trovato");
    expect(exercise.answer.wrong[0]?.error).toBe("LOG.NECESSARIA_SUFFICIENTE");
    expect(evaluateResponse(exercise, { kind: "choice", index: 1 })).toMatchObject({ outcome: "wrong", error: "LOG.NECESSARIA_SUFFICIENTE" });
  });

  // Il testo si rilegge da capo, senza passare dal generatore: prima «n è multiplo di 10» era «sufficiente» per «n è dispari».
  it("le frasi sui numeri sono vere, a tutti i livelli (docs/controllo, D02-01)", () => {
    const prime = (n: number): boolean => n > 1 && Array.from({ length: n - 2 }, (_, i) => i + 2).every((d) => n % d !== 0);
    const readers: readonly (readonly [RegExp, (n: number, k: number) => boolean])[] = [
      [/^\$n\$ è multiplo di \$(\d+)\$$/, (n, k) => n % k === 0],
      [/^\$n > (\d+)\$$/, (n, k) => n > k],
      [/^\$n\$ è maggiore di \$(\d+)\$$/, (n, k) => n > k],
      [/^\$n\$ è minore di \$(\d+)\$$/, (n, k) => n < k],
      [/^\$n\$ è pari$/, (n) => n % 2 === 0],
      [/^\$n\$ è dispari$/, (n) => n % 2 === 1],
      [/^\$n\$ è un numero primo$/, prime],
      [/^\$n\$ è un quadrato perfetto$/, (n) => Number.isInteger(Math.sqrt(n))],
      [/^l'ultima cifra di \$n\$ è \$(\d)\$$/, (n, k) => n % 10 === k],
      [/^le ultime due cifre di \$n\$ sono \$00\$$/, (n) => n % 100 === 0],
    ];
    const read = (text: string): ((n: number) => boolean) => {
      const negated = / non /.test(text);
      const plain = text.replace(" non ", " ").replace(/^L/, "l");
      const found = readers.map(([shape, holds]) => ({ match: shape.exec(plain), holds })).find(({ match }) => match);
      if (!found) throw new Error(`condizione mai vista: ${text}`);
      const k = Number(found.match?.[1] ?? 0);
      return (n) => found.holds(n, k) !== negated;
    };
    let seen = 0;
    for (const level of [1, 2, 3] as const) {
      for (let seed = 0; seed < 500; seed++) {
        const sentence = generateExercise(generator, level, seed).prompt.replace(/\. Quale di queste.*$/, "");
        if (!sentence.includes("$n")) continue;
        seen++;
        // [ipotesi, tesi]: «B è sufficiente per A», «B è necessaria per A», «A solo se B», «A se B».
        const named = /^La condizione «(.+)» è (sufficiente|necessaria) per «(.+)»$/.exec(sentence);
        const [ante = "", cons = ""] = named
          ? named[2] === "sufficiente" ? [named[1], named[3]] : [named[3], named[1]]
          : sentence.includes(" solo se ") ? sentence.split(" solo se ") : sentence.split(" se ").reverse();
        const [p, q] = [read(ante), read(cons)];
        const against = Array.from({ length: 400 }, (_, i) => i + 1).find((n) => p(n) && !q(n));
        expect(against, `${sentence} (livello ${level}, seme ${seed})`).toBeUndefined();
      }
    }
    expect(seen).toBeGreaterThan(300);
  }, 60_000);

  it("livello 4 «TOL»: cinque opzioni per ogni seme, ognuna riconosciuta con il suo errore, e tutte le forme escono", () => {
    const forms: readonly (readonly [RegExp, string])[] = [
      [/dice la stessa cosa\?$/, "stessa cosa"],
      [/Allora di sicuro \w+:$/, "deduzione"],
    ];
    const seen = new Map<string, number>();
    expectTolLevel(generator, 400, ({ prompt }, where) => {
      const form = forms.find(([test]) => test.test(prompt))?.[1];
      if (!form) throw new Error(where);
      seen.set(form, (seen.get(form) ?? 0) + 1);
    });
    for (const [, form] of forms) expect(seen.get(form) ?? 0, form).toBeGreaterThan(150);
  }, 60_000);

  it("livello 4: quando il regolamento non dice niente di una persona, la giusta è «può … qualunque…»", () => {
    const exercise = Array.from({ length: 2000 }, (_, seed) => generateExercise(generator, 4, seed)).find(({ prompt }) => /candidato passa alla prova orale solo se ha almeno .+ \w+ non passa alla prova orale\. Allora/.test(prompt));
    if (exercise?.answer.kind !== "choice") throw new Error("esercizio non trovato");
    expect(exercise.answer.correct).toBe("può avere qualunque punteggio");
    expect(exercise.answer.wrong[0]?.error).toBe("LOG.INVERSA");
  });
});
