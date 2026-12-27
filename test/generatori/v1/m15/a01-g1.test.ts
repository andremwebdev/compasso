// V1.M15.A01.g1 (deduzioni sui numeri): verifica automatica, errori riconosciuti con la loro abilità e il loro
// passaggio, forme di frase bilanciate tra giuste e sbagliate, codici degli errori coerenti con il loro nome,
// livello 4 a cinque opzioni, livello 5 a risposta scritta, l'esempio C12 di docs/COMPOSTI.md.

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, generateExercise, type Exercise, type Level } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import { counterexample, holdsAt, isAlwaysTrue, multiple, notMultiple, linear, parity, readClaim, claimText, implies, type Claim } from "../../../../src/generatori/comuni/integer-claims";
import { readRealTest } from "../../../../src/generatori/comuni/real-claims";
import generator from "../../../../src/generatori/v1/m15/a01-g1";
import { expectTolLevel } from "../../livello4";
import { plainText, setText } from "../../scrivi";

const choiceOf = (level: Level, seed: number) => {
  const exercise = generateExercise(generator, level, seed);
  if (exercise.answer.kind !== "choice") throw new Error(exercise.prompt);
  return { exercise, answer: exercise.answer };
};

/** Semi con 3a = 2b che, insieme, mostrano tutte le affermazioni dell'esempio C12. */
const C12_SEEDS = [3537, 12066, 14013];

/** La forma di una frase, ricavata dal testo mostrato: quello che vede chi cerca di indovinare. */
function shapeOf(text: string): string {
  if (text.startsWith("se ")) return "se";
  if (text.includes(" oppure ")) return "oppure";
  if (/ (e|ma non multiplo) (di )?\$/.test(text)) return "e";
  if (text.includes("dà resto")) return "resto";
  if (text.includes("non è multiplo")) return "non multiplo";
  if (text.includes("è multiplo")) return "multiplo";
  if (/è (pari|dispari)$/.test(text)) return "parità";
  if (text.includes("\\sqrt")) return "radice";
  if (text.includes("\\left|")) return "valore assoluto";
  if (text.includes("\\frac{1}{")) return "reciproco";
  if (text.includes("^{")) return "potenza";
  return "confronto";
}

describe("V1.M15.A01.g1 — deduzioni sui numeri", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("cinque opzioni diverse ai livelli 2-4; ogni errore ha la sua abilità e il passaggio del suo controesempio", () => {
    const [errors, parts] = [new Set<string>(), new Set<string>()];
    for (const level of [2, 3, 4] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { exercise, answer } = choiceOf(level, seed);
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        expect(new Set((choiceOptions(exercise) ?? []).map((o) => o.content)).size, where).toBe(5);
        expect(exercise.steps[1]?.text, where).toContain(answer.correct);
        answer.wrong.forEach((wrong, i) => {
          errors.add(wrong.error);
          if (wrong.part) parts.add(wrong.part);
          // Solo «vale per un esempio» è della strategia, e porta alla lezione L01.
          expect(wrong.part === undefined, `${where} (${wrong.error})`).toBe(wrong.error === "LOG.DA_UN_ESEMPIO");
          expect(exercise.steps[(wrong.step ?? 0) - 1]?.text ?? "", where).toContain(`«${wrong.value}» ${exercise.prompt.startsWith("Quale di queste") ? "non basta" : "è falsa"}`);
          expect(evaluateResponse(exercise, { kind: "choice", index: i + 1 }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        });
        // Non tutte dallo stesso errore «vale per il primo esempio».
        expect(answer.wrong.some((wrong) => wrong.error !== "LOG.DA_UN_ESEMPIO"), where).toBe(true);
      }
    }
    for (let seed = 0; seed < 300; seed++) {
      const { answer } = generateExercise(generator, 5, seed);
      if (answer.kind !== "number" && answer.kind !== "set") throw new Error("risposta non scritta");
      for (const wrong of answer.wrong) {
        errors.add(wrong.error);
        if (wrong.part) parts.add(wrong.part);
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...parts].sort()).toEqual([...(generator.parts ?? [])].sort());
  }, 60_000);

  it.each([2, 3, 4] as const)("livello %i: la giusta non si riconosce dalla forma della frase", (level) => {
    const [right, shown] = [new Map<string, number>(), new Map<string, number>()];
    const seeds = 1500;
    const add = (map: Map<string, number>, key: string): void => void map.set(key, (map.get(key) ?? 0) + 1);
    for (let seed = 0; seed < seeds; seed++) {
      const { answer } = choiceOf(level, seed);
      add(right, shapeOf(answer.correct));
      for (const text of [answer.correct, ...answer.wrong.map((w) => w.value)]) add(shown, shapeOf(text));
    }
    expect(right.size).toBeGreaterThanOrEqual(6);
    for (const [shape, count] of shown) {
      const hits = right.get(shape) ?? 0;
      // Nessuna forma copre quasi tutte le giuste…
      expect(hits / seeds, shape).toBeLessThan(0.45);
      // …e un'opzione di quella forma è giusta circa una volta su cinque: mai (o quasi) sempre, mai mai.
      if (count >= 200) {
        expect(hits / count, shape).toBeGreaterThan(0.08);
        expect(hits / count, shape).toBeLessThan(0.42);
      }
    }
  }, 60_000);

  it("i codici degli errori dicono il vero: l'inversa comporta l'ipotesi, la condizione necessaria vale sempre", () => {
    for (let seed = 0; seed < 400; seed++) {
      const { exercise, answer } = choiceOf(2, seed);
      const enough = /multiplo di \$(\d+)\$\?$/.exec(exercise.prompt);
      const known = /sai che (.+)\. Quale/.exec(exercise.prompt)?.[1] ?? /numero naturale (.+)\. Quale/.exec(exercise.prompt)?.[1] ?? "";
      const hypothesis = enough ? multiple(linear(1), Number(enough[1])) : readClaim(known);
      if (!hypothesis) throw new Error(exercise.prompt);
      for (const { error, value } of answer.wrong) {
        const claim = readClaim(value) as Claim;
        if (error === "LOG.NECESSARIA_SUFFICIENTE") expect(implies("n", hypothesis, claim), `${exercise.prompt} ${value}`).toBe(true);
        if (error === "LOG.INVERSA") expect(implies("n", claim, hypothesis), `${exercise.prompt} ${value}`).toBe(true);
      }
    }
    for (let seed = 0; seed < 600; seed++) {
      const { exercise, answer } = choiceOf(3, seed);
      const ratio = /\$(\d+)a = (\d+)b\$/.exec(exercise.prompt);
      if (!ratio) continue;
      const [p, q] = [Number(ratio[1]), Number(ratio[2])];
      for (const { error, value } of answer.wrong) {
        const claim = readClaim(value) as Claim;
        const at = (a: number, b: number): boolean => Array.from({ length: 60 }, (_, k) => holdsAt(claim, a * (k + 1), b * (k + 1))).every(Boolean);
        if (error === "ALG.COEFFICIENTE_INVERTITO") expect(at(p, q) && !at(q, p), `${exercise.prompt} ${value}`).toBe(true);
        if (error === "LOG.DA_UN_ESEMPIO") expect(holdsAt(claim, q, p), `${exercise.prompt} ${value}`).toBe(true);
      }
    }
  }, 60_000);

  it("al livello 4 cinque opzioni che reggono da sole", () => {
    const errors = expectTolLevel(generator, 300);
    for (const code of ["DISEQ.VERSO_NON_INVERTITO", "ALG.RADICE_DEL_QUADRATO", "LOG.DA_UN_ESEMPIO", "LOG.INVERSA"]) expect([...errors]).toContain(code);
  }, 30_000);

  it("le cinque affermazioni dell'esempio C12 (3a = 2b) escono con la verità e il codice di docs/COMPOSTI.md", () => {
    const expected: Record<string, string> = {
      "$a + b$ è multiplo di $5$": "giusta",
      "$a + b$ è dispari": "LOG.DA_UN_ESEMPIO",
      "$ab$ è pari ma non multiplo di $4$": "LOG.DA_UN_ESEMPIO",
      "$a$ oppure $b$ è dispari": "LOG.DA_UN_ESEMPIO",
      "$a$ è multiplo di $3$": "ALG.COEFFICIENTE_INVERTITO",
    };
    const found: Record<string, string> = {};
    for (const seed of C12_SEEDS) {
      const { exercise, answer } = choiceOf(3, seed);
      expect(exercise.prompt).toBe("Siano $a$ e $b$ interi positivi con $3a = 2b$. Quale deduzione è corretta?");
      for (const [text, error] of [[answer.correct, "giusta"], ...answer.wrong.map((w) => [w.value, w.error])] as [string, string][]) if (text in expected) found[text] = error;
    }
    expect(found).toEqual(expected);
  });

  it("le due deduzioni sui reali di docs/COMPOSTI.md escono come risposta giusta", () => {
    for (const [seed, hypothesis, right] of [[74, "$x < 0$", "$x - \\left|x\\right| < 0$"], [362, "$a < 3$ e $b \\le 0$", "$ab \\ge 3b$"]] as const) {
      const { exercise, answer } = choiceOf(4, seed);
      expect(exercise.prompt).toContain(hypothesis);
      expect(answer.correct).toBe(right);
    }
  });

  it("al livello 5 si scrive un numero o un insieme, con almeno quattro errori riconosciuti", () => {
    const kinds = new Set<string>();
    const text = (exercise: Exercise, value: unknown): string => (exercise.answer.kind === "set" ? setText(value as Parameters<typeof setText>[0]) : plainText(value as Parameters<typeof plainText>[0]));
    for (let seed = 0; seed < 300; seed++) {
      const exercise = generateExercise(generator, 5, seed);
      const { answer } = exercise;
      if (answer.kind !== "number" && answer.kind !== "set") throw new Error(exercise.prompt);
      kinds.add(answer.kind);
      const where = `seme ${seed}: ${exercise.prompt}`;
      expect(answer.wrong.length, where).toBeGreaterThanOrEqual(4);
      expect(evaluateResponse(exercise, { kind: "text", text: text(exercise, answer.correct) }).outcome, where).toBe("correct");
      for (const wrong of answer.wrong) {
        expect(evaluateResponse(exercise, { kind: "text", text: text(exercise, wrong.value) }), where).toMatchObject({ outcome: "wrong", error: wrong.error });
        // Il passaggio indicato esiste: la domanda sui controesempi ne ha cinque, le altre quattro.
        expect(wrong.step, where).toBeLessThanOrEqual(exercise.steps.length);
      }
    }
    expect([...kinds].sort()).toEqual(["number", "set"]);
  }, 30_000);
});

describe("affermazioni sugli interi e sui reali", () => {
  it("ogni frase si rilegge dal testo e dice la stessa cosa", () => {
    for (const level of [2, 3] as const) {
      for (let seed = 0; seed < 200; seed++) {
        const { exercise, answer } = choiceOf(level, seed);
        const letters = exercise.prompt.includes("$n$") ? "n" : "ab";
        for (const text of [answer.correct, ...answer.wrong.map((w) => w.value)]) {
          const claim = readClaim(text);
          expect(claim && claimText(claim, letters), text).toBe(text);
        }
      }
    }
    expect(readClaim("$n$ è simpatico")).toBeNull();
    expect(readRealTest("$x$ è simpatico")).toBeNull();
  }, 30_000);

  it("la verità si decide su un periodo intero: vere, false con il caso più piccolo, ovvie", () => {
    const n = linear(1);
    const hypothesis = { letters: "n", claim: multiple(n, 6) } as const;
    expect(counterexample(hypothesis, multiple(n, 3))).toBeNull();
    expect(counterexample(hypothesis, notMultiple(n, 35))).toEqual([210, 0]);
    expect(counterexample(hypothesis, parity(linear(1, 0, 1), true))).toEqual([6, 0]);
    // «3a = 2b»: a = 2k, b = 3k.
    const ratio = { letters: "ab", claim: null, ratio: { a: 2, b: 3 } } as const;
    expect(counterexample(ratio, multiple(linear(1, 1), 5))).toBeNull();
    expect(counterexample(ratio, parity(linear(1, 1), false))).toEqual([4, 6]);
    expect(isAlwaysTrue("n", multiple(linear(6), 3))).toBe(true);
  });
});
