// Le cinque opzioni del livello 4 (src/esercizi/tol-options.ts): si leggono come al TOL, comprendono chi fa due
// errori insieme, e la giusta non si indovina guardando solo com'è scritta (docs/controllo, D01-03, D01-06, D01-08,
// D10-04, D10-06).

import { describe, expect, it } from "vitest";
import { choiceOptions, evaluateResponse, exact, examOptions, generateExercise, type AnswerSpec, type Exercise, type ExpectedWrong, type GeneratorDefinition } from "../../src/esercizi";
import { optionText } from "../../src/esercizi/choices";
import { plainValues, setInWords, tolAnswer } from "../../src/esercizi/tol-options";
import { findGenerator, generatorInfos } from "../../src/generatori";
import { num } from "../../src/motore/expr";
import { Rng } from "../../src/motore/random/rng";
import { allReals, atLeast, atMost, emptySet, greaterThan, interval, lessThan, points, realSet, setComplement, setsEqual, type RealSet } from "../../src/motore/sets";
import { mostAlike } from "../strumenti/setaccio";

const LIMITS = { maxInteger: 100, maxDenominator: 12 };
const setAnswer = (correct: RealSet, wrong: readonly ExpectedWrong<RealSet>[]): AnswerSpec => ({ kind: "set", variable: "x", correct, wrong });
const pick = (answer: AnswerSpec, seed: number): readonly ExpectedWrong<unknown>[] => {
  const chosen = tolAnswer(answer, LIMITS, new Rng(`prova ${seed}`), (spec, value) => optionText(spec, value, 4));
  if (chosen.kind === "truefalse" || chosen.kind === "ordering") throw new Error(chosen.kind);
  return chosen.wrong;
};
const open = (a: number, b: number): RealSet => realSet(interval(a, b, false, false));
const closed = (a: number, b: number): RealSet => realSet(interval(a, b, true, true));
const outside = (a: number, b: number): RealSet => realSet(lessThan(a), greaterThan(b));

describe("gli insiemi scritti come al TOL", () => {
  it("disuguaglianze unite da «oppure», valori esclusi con «e», parole per il vuoto e per tutti i numeri", () => {
    expect(setInWords(outside(2, 5), "x")).toBe("$x < 2$ oppure $x > 5$");
    expect(setInWords(realSet(atMost(0), open(1, 3), points(num(7))), "x")).toBe("$x \\le 0$, $1 < x < 3$ oppure $x = 7$");
    expect(setInWords(setComplement(points(num(3))), "x")).toBe("$x \\ne 3$");
    expect(setInWords(setComplement(points(num(3), num(4))), "k")).toBe("$k \\ne 3$ e $k \\ne 4$");
    expect(setInWords(emptySet, "x")).toBe("nessun valore di $x$");
    expect(setInWords(allReals, "x")).toBe("ogni valore reale di $x$");
  });

  it("nella simulazione anche un esercizio di livello 3 le scrive così; negli altri livelli restano gli intervalli", () => {
    const generator = findGenerator("V1.M06.A02.g1")!;
    for (let seed = 0; seed < 30; seed++) {
      const exercise = generateExercise(generator, 3, seed);
      if (exercise.answer.kind !== "set") throw new Error("non è un insieme");
      for (const { content } of examOptions(exercise) ?? []) expect(content).not.toMatch(/\\cup|\\infty|\\emptyset|\\mathbb/);
      expect((examOptions(exercise) ?? []).map((option) => option.index)).toEqual((choiceOptions(exercise) ?? []).map((option) => option.index));
    }
  });
});

describe("due errori insieme", () => {
  // Giusta 1 < x < 5: verso sbagliato, estremi inclusi, un estremo solo, segno cambiato.
  const wrong: ExpectedWrong<RealSet>[] = [
    { error: "DISEQ.SECONDO_GRADO", value: outside(1, 5) },
    { error: "DISEQ.ESTREMI", value: closed(1, 5) },
    { error: "DISEQ.UNIONE_INTERSEZIONE", value: lessThan(5) },
    { error: "CALC.SEGNO_TRASPORTO", value: open(-5, -1) },
  ];

  /** Le opzioni con due errori che escono in 200 semi, con i loro codici. */
  const doubles = (list: readonly ExpectedWrong<RealSet>[]): Map<string, string> => {
    const seen = new Map<string, string>();
    for (let seed = 0; seed < 200; seed++) for (const item of pick(setAnswer(open(1, 5), list), seed)) if (item.also) seen.set(setInWords(item.value as RealSet, "x"), `${item.error} + ${item.also}`);
    return seen;
  };

  it("le opzioni con due errori si ricavano da quelle con uno, e portano i due codici", () => {
    expect(Object.fromEntries(doubles(wrong))).toEqual({ "$-5 \\le x \\le -1$": "DISEQ.ESTREMI + CALC.SEGNO_TRASPORTO" });
    // Con altre sbagliate: il verso rovesciato insieme agli estremi compresi. Mai la giusta, il vuoto o ℝ.
    const far = doubles([wrong[0]!, wrong[1]!, { error: "DISEQ.VERSO_NON_INVERTITO", value: atLeast(30) }, { error: "ALG.FORMULA_RISOLUTIVA", value: atMost(-20) }]);
    expect(far.get("$x \\le 1$ oppure $x \\ge 5$")).toBe("DISEQ.SECONDO_GRADO + DISEQ.ESTREMI");
    for (const text of [...far.keys(), ...doubles(wrong).keys()]) expect(text).not.toMatch(/valore|^\$1 < x < 5\$$/);
  });

  it("la trappola c'è sempre, le opzioni sono quattro e diverse, e dipendono solo dal seme", () => {
    for (let seed = 0; seed < 200; seed++) {
      const chosen = pick(setAnswer(open(1, 5), wrong), seed);
      expect(chosen).toHaveLength(4);
      expect(chosen[0]?.error).toBe("DISEQ.SECONDO_GRADO");
      const values = [open(1, 5), ...chosen.map((item) => item.value as RealSet)];
      values.forEach((value, i) => values.slice(i + 1).forEach((other) => expect(setsEqual(value, other)).toBe(false)));
      expect(pick(setAnswer(open(1, 5), wrong), seed)).toEqual(chosen);
    }
  });

  it("un numero doppio della giusta raddoppia anche un'altra sbagliata; se il generatore ha già scritto le sue, si usano quelle", () => {
    const numbers = (extra: readonly ExpectedWrong<ReturnType<typeof num>>[]): AnswerSpec => ({
      kind: "number",
      mode: exact,
      correct: num(12),
      wrong: [{ error: "GEO.RAGGIO_DIAMETRO", value: num(24) }, { error: "ALG.RADICE_SOMMA", value: num(17) }, { error: "CALC.PRECEDENZA", value: num(9) }, { error: "GEO.LATO_ALTEZZA", value: num(10) }, ...extra],
    });
    const texts = (answer: AnswerSpec): Set<string> => new Set(Array.from({ length: 200 }, (_, seed) => pick(answer, seed).filter((item) => item.also).map((item) => optionText(answer, item.value, 4))).flat());
    expect([...texts(numbers([]))]).toContain("$34$");
    expect([...texts(numbers([{ error: "ALG.RADICE_SOMMA", also: "GEO.RAGGIO_DIAMETRO", value: num(29) }]))]).toEqual(["$29$"]);
  });

  it("chi sceglie un'opzione con due errori li vede tutti e due", () => {
    let found = 0;
    for (const info of tolInfos()) {
      const exercise = generateExercise(findGenerator(info.code)!, 4, 5);
      if (exercise.answer.kind === "truefalse" || exercise.answer.kind === "ordering") throw new Error(info.code);
      exercise.answer.wrong.forEach((item, i) => {
        if (!item.also) return;
        found += 1;
        expect(evaluateResponse(exercise, { kind: "choice", index: i + 1 })).toMatchObject({ outcome: "wrong", error: item.error, also: item.also });
        expect(item.also, exercise.prompt).not.toBe(item.error);
      });
    }
    expect(found).toBeGreaterThan(10);
  });
});

describe("un'opzione che non è mai giusta", () => {
  it("si vede ogni tanto, e solo quando ne restano altre quattro", () => {
    const rare: ExpectedWrong<RealSet> = { error: "DISEQ.UNIONE_INTERSEZIONE", value: emptySet, rare: true };
    const few: ExpectedWrong<RealSet>[] = [
      { error: "DISEQ.SECONDO_GRADO", value: outside(1, 5) },
      { error: "DISEQ.ESTREMI", value: closed(1, 5) },
      { error: "DISEQ.VERSO_NON_INVERTITO", value: atLeast(9) },
      { error: "CALC.SEGNO_TRASPORTO", value: open(-5, -1) },
    ];
    const shown = Array.from({ length: 400 }, (_, seed) => pick(setAnswer(open(1, 5), [...few, rare]), seed)).filter((items) => items.some((item) => item.rare)).length;
    expect(shown).toBeLessThan(80);
    // Se senza di lei le altre sono tre (e non se ne ricavano altre), resta.
    const needed: ExpectedWrong<RealSet>[] = [{ error: "DISEQ.VERSO_NON_INVERTITO", value: atLeast(4) }, { error: "DISEQ.ESTREMI", value: atLeast(3) }, { error: "DISEQ.UNIONE_INTERSEZIONE", value: atLeast(2) }, rare];
    for (let seed = 0; seed < 50; seed++) expect(pick(setAnswer(open(1, 5), needed), seed)).toHaveLength(4);
  });
});

// ───────────────────────────── i generatori veri ─────────────────────────────

const SEEDS = 250;
function tolInfos(): readonly (typeof generatorInfos)[number][] {
  return generatorInfos.filter((info) => info.code.startsWith("V1.") && info.levels.includes(4));
}

interface Shown {
  readonly exercise: Exercise;
  /** I testi nell'ordine in cui si vedono, e il posto della giusta. */
  readonly texts: readonly string[];
  readonly right: number;
}
const cache = new Map<string, readonly Shown[]>();
function shownBy(generator: GeneratorDefinition): readonly Shown[] {
  const known = cache.get(generator.code);
  if (known) return known;
  const rows = Array.from({ length: SEEDS }, (_, seed) => {
    const exercise = generateExercise(generator, 4, 60_000 + seed);
    const options = choiceOptions(exercise) ?? [];
    return { exercise, texts: options.map((option) => option.content), right: options.findIndex((option) => option.index === 0) };
  });
  cache.set(generator.code, rows);
  return rows;
}

describe("nei generatori del Volume 1 la giusta non si indovina dalle opzioni", () => {
  it("quella che somiglia di più alle altre è giusta poco più che a caso", () => {
    const shares = tolInfos().map(({ code }) => {
      const rows = shownBy(findGenerator(code)!);
      const share = rows.reduce((sum, { texts, right }) => {
        const best = mostAlike(texts);
        return sum + (best.includes(right) ? 1 / best.length : 0);
      }, 0) / rows.length;
      expect(share, `${code}: la più simile alle altre è giusta il ${Math.round(100 * share)}% delle volte`).toBeLessThan(0.45);
      return share;
    });
    // A caso sarebbe 20%. Prima della correzione era il 36%.
    expect(shares.reduce((sum, share) => sum + share, 0) / shares.length).toBeLessThan(0.27);
  }, 300_000);

  it("«nessun valore», «ogni valore reale», «non si può dire»: se si vedono spesso, a volte sono giuste", () => {
    const KINDS = [/^nessun valore di/, /^ogni valore reale di/, /^non (si può|è possibile)/, /^nessun[ao]?$/] as const;
    for (const { code } of tolInfos()) {
      const rows = shownBy(findGenerator(code)!);
      for (const kind of KINDS) {
        const present = rows.filter(({ texts }) => texts.some((text) => kind.test(text)));
        const right = present.filter(({ texts, right: index }) => kind.test(texts[index] as string)).length;
        // Fino a un esercizio su quattro può restare sbagliata: non è un indizio che si impara.
        if (present.length > 0.25 * rows.length) expect(right, `${code}: ${kind.source} si vede in ${present.length} esercizi su ${rows.length} e non è mai giusta`).toBeGreaterThan(0);
      }
    }
  }, 300_000);

  it("tra i numeri in ordine, la giusta non sta quasi sempre allo stesso posto", () => {
    for (const { code } of tolInfos()) {
      const places = [0, 0, 0, 0, 0];
      for (const { texts, right } of shownBy(findGenerator(code)!)) {
        const values = plainValues(texts);
        if (values === null || new Set(values).size < values.length) continue;
        const place = values.filter((value) => value < (values[right] as number)).length;
        places[place] = (places[place] as number) + 1;
      }
      const total = places.reduce((sum, count) => sum + count, 0);
      if (total < 60) continue;
      expect(Math.max(...places) / total, `${code}: posti ${places.join(" ")}`).toBeLessThan(0.75);
    }
  }, 300_000);
});
