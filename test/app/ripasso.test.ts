// Flashcard ricavate dalle lezioni, le tre modalità delle dimostrazioni interattive, le serie della
// sezione Esercizi e il controllo «Lo so già».

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadLesson } from "../../src/contenuti";
import { parseLesson } from "../../src/contenuti/formato";
import { findVolume, skillsOfModule } from "../../src/contenuti/programma";
import type { LessonCode, ModuleCode } from "../../src/codici";
import { loadedModule } from "../../src/moduli/caricamento";
import { allProofs, cardsOfLesson, proofsOfLesson } from "../../src/app/ripasso/cards";
import { completeTask, isInOrder, moveStep, proofAttempt, shuffledOrder, stepsInPlace, validOrders, wrongTask } from "../../src/app/ripasso/drill";
import { canCheckModule, CHECK_LEVELS, CHECK_PASS, checkRecord, knownCheckPlan } from "../../src/app/schermate/checks";
import { seriesItems } from "../../src/app/schermate/Esercizi";
import { findGenerator } from "../../src/generatori";
import { generateExercise } from "../../src/esercizi";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Un caso fisso e ripetibile al posto di Math.random. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

/** Il teorema di Lagrange di riserva dentro una lezione di prova. */
function lagrange() {
  const text = readFileSync(path.join(root, "src/riserva/v2/m06/t03.md"), "utf8");
  const source = ["---", "codice: V2.M06.L99", "titolo: Prova", "obiettivo: Prova.", "prerequisiti: []", "durata: 10", "abilita: []", "termini: []", "---", "", text, "", ":::riepilogo", "Fine.", ":::", ""].join("\n");
  const lesson = parseLesson(source).lesson;
  if (!lesson) throw new Error("lezione di prova non letta");
  return lesson;
}

describe("flashcard", () => {
  it("ogni definizione e ogni teorema diventano una flashcard, più le manuali, con il loro codice", () => {
    const lesson = loadLesson("V1.M06.L04");
    if (!lesson) throw new Error("manca la lezione");
    const cards = cardsOfLesson(lesson);
    expect(cards.map((card) => card.id)).toEqual(["V1.M06.D02", "V1.M06.D03", "V1.M06.F01", "V1.M06.F02"]);
    expect(cards[0]?.front).toContain("Definisci");
    const theorem = cardsOfLesson(lagrange()).find((card) => card.kind === "teorema");
    expect(theorem?.front).toContain("Enuncia il teorema");
  });
});

describe("dimostrazioni interattive", () => {
  const proof = proofsOfLesson(lagrange())[0];
  if (!proof) throw new Error("manca la dimostrazione");
  const steps = proof.steps;

  it("riordina: i passaggi fissi restano al loro posto, l'ordine mescolato non è già giusto", () => {
    for (let seed = 1; seed < 50; seed += 1) {
      const order = shuffledOrder(steps, seeded(seed));
      expect([...order].sort((a, b) => a - b)).toEqual(steps.map((_, i) => i));
      steps.forEach((step, index) => {
        if (step.fixed) expect(order[index]).toBe(index);
      });
      expect(isInOrder(order, steps)).toBe(false);
    }
  });

  it("riordina: ogni ordine giusto è accettato, dove due passaggi non dipendono l'uno dall'altro (D05-01, D06-25, D07-01)", () => {
    // Gli ordini giusti, scritti a mano (i numeri sono quelli dei passaggi nella lezione).
    const orders: Record<string, string[]> = {
      "V1.M02.L03 V1.M02.T03": ["12345", "12435", "14235"],
      "V1.M04.L05 V1.M04.T02": ["12345", "12435", "14235"],
      "V1.M05.L04 V1.M05.T04": ["123456", "123546", "124356", "124536", "125346", "125436"],
      "V1.M08.L05 V1.M08.T02": ["123456", "124356"],
      "V1.M11.L07 V1.M11.T15": ["1234567", "1324567", "1342567", "1345267"],
      "V1.M13.L07 V1.M13.T09": ["12345", "12435"],
    };
    for (const [codes, expected] of Object.entries(orders)) {
      const [code, theorem] = codes.split(" ") as [LessonCode, string];
      const lesson = loadLesson(code);
      const found = lesson && proofsOfLesson(lesson).find((entry) => entry.theorem === theorem);
      if (!found) throw new Error(`manca ${codes}`);
      const orderOf = (text: string): number[] => [...text].map((digit) => Number(digit) - 1);
      expect(validOrders(found.steps).map((order) => order.map((index) => index + 1).join("")).sort(), codes).toEqual([...expected].sort());
      for (const text of expected) expect(isInOrder(orderOf(text), found.steps), `${codes} ${text}`).toBe(true);
      // Tutti gli altri ordini restano sbagliati, e l'ordine di partenza non è mai già giusto.
      const steps = found.steps.map((_, index) => index + 1).join("");
      expect(isInOrder(orderOf([...steps].reverse().join("")), found.steps), codes).toBe(false);
      for (let seed = 1; seed < 40; seed += 1) expect(isInOrder(shuffledOrder(found.steps, seeded(seed)), found.steps), codes).toBe(false);
    }
    // I passaggi al posto giusto si contano rispetto all'ordine giusto più vicino.
    const product = proofsOfLesson(loadLesson("V1.M05.L04")!).find((entry) => entry.theorem === "V1.M05.T04")!;
    expect(stepsInPlace([0, 1, 4, 3, 2, 5], product.steps)).toBe(6);
    expect(stepsInPlace([0, 4, 1, 3, 2, 5], product.steps)).toBe(4);
  });

  it("riordina: tutte le altre dimostrazioni hanno un ordine solo", () => {
    const several = allProofs().filter((entry) => validOrders(entry.steps).length > 1).map((entry) => entry.theorem);
    expect(several.sort()).toEqual(["V1.M02.T03", "V1.M04.T02", "V1.M05.T04", "V1.M08.T02", "V1.M11.T15", "V1.M13.T09"]);
  });

  it("riordina: le frecce scambiano due passaggi e saltano quelli fissi", () => {
    const order = steps.map((_, i) => i);
    const firstFree = steps.findIndex((step) => !step.fixed);
    const moved = moveStep(order, steps, firstFree, 1);
    expect(moved).not.toEqual(order);
    expect(moveStep(moved, steps, firstFree, 1).length).toBe(steps.length);
    const fixed = steps.findIndex((step) => step.fixed);
    if (fixed >= 0) expect(moveStep(order, steps, fixed, 1)).toEqual(order);
  });

  it("trova lo sbagliato e completa usano solo passaggi con versioni sbagliate", () => {
    for (let seed = 1; seed < 30; seed += 1) {
      const wrong = wrongTask(steps, seeded(seed));
      expect(wrong && steps[wrong.index]?.wrong).toContainEqual(wrong?.wrong);
      const complete = completeTask(steps, seeded(seed));
      expect(complete?.options.filter((option) => option.correct).length).toBe(1);
      expect(complete?.options.length).toBe((steps[complete?.index ?? 0]?.wrong.length ?? 0) + 1);
    }
  });

  it("il tentativo registrato: contesto «dimostrazione», teorema e modalità, nessuna abilità", () => {
    const base = { id: "x", at: "2026-11-22T10:00:00.000Z", lesson: "V2.M06.L99", theorem: "V2.M06.T03", mode: "completa", millis: 1234.6 } as const;
    expect(proofAttempt({ ...base, correct: true })).toEqual({
      id: "x", at: base.at, skill: null, generator: null, seed: null, level: null, lesson: "V2.M06.L99", question: null, outcome: "correct", error: null,
      distraction: false, hints: 0, millis: 1235, context: "dimostrazione", proof: { theorem: "V2.M06.T03", mode: "completa" },
    });
    expect(proofAttempt({ ...base, correct: false })).toMatchObject({ outcome: "wrong", error: "NON_CLASSIFICATO" });
  });
});

describe("serie di esercizi e «Lo so già»", () => {
  it("le serie alternano i generatori e rispettano i livelli che ciascuno offre", () => {
    const pool = ["V2.M09.A01.g1", "V2.M09.A02.g1"].map((code) => findGenerator(code)).filter((g) => g !== undefined);
    const items = seriesItems(pool, 10, 3);
    expect(items.length).toBe(10);
    expect(new Set(items.map((item) => item.generator)).size).toBe(2);
    expect(items.every((item) => item.level === 3)).toBe(true);
    expect(seriesItems(pool, 4, "auto").every((item) => item.level === "auto")).toBe(true);
  });

  it("il controllo ha 5 esercizi; superato con 4 giuste, le abilità del modulo partono da consolidato", () => {
    const plan = knownCheckPlan("V1.M06");
    expect(plan.items.map((item) => item.level)).toEqual([2, 2, 2, 3, 3]);
    // I generatori del modulo, uno per abilità, a turno (i primi cinque: vedi STATO.md, «Problemi noti»).
    expect(plan.items.map((item) => item.generator)).toEqual(["V1.M06.A01.g1", "V1.M06.A02.g1", "V1.M06.A03.g1", "V1.M06.A04.g1", "V1.M06.A05.g1"]);
    expect(plan.check).toBe("V1.M06");
    const result = (outcome: "correct" | "wrong") => ({ generator: "V1.M06.A04.g1", skill: "V1.M06.A04", level: 2, outcome }) as const;
    const passed = checkRecord("V1.M06", [result("correct"), result("correct"), result("wrong"), result("correct"), result("correct")], "id", "2026-11-20T10:00:00.000Z");
    expect(CHECK_PASS).toBe(4);
    expect(passed).toMatchObject({ passed: true, skills: skillsOfModule("V1.M06"), failed: ["V1.M06.A04"] });
    const failed = checkRecord("V1.M06", [result("wrong"), result("wrong"), result("correct"), result("correct"), result("correct")], "id", "2026-11-20T10:00:00.000Z");
    expect(failed).toMatchObject({ passed: false, skills: ["V1.M06.A04"], failed: ["V1.M06.A04"] });
  });

  it("«Lo so già» si propone solo quando le prime cinque abilità hanno un generatore: in tutto il Volume 1, non nei moduli da scrivere", () => {
    const modules = findVolume("V1")?.modules ?? [];
    expect(modules).toHaveLength(15);
    for (const module of modules) expect(canCheckModule(module.code as ModuleCode), module.code).toBe(true);
    // Un modulo di cui esiste un solo generatore (V2.M06.A03) e uno senza generatori.
    expect(canCheckModule("V2.M06")).toBe(false);
    expect(canCheckModule("V3.M01")).toBe(false);
  });

  it("«Lo so già» di ogni modulo del Volume 1 usa i generatori del modulo, e i loro esercizi si generano", () => {
    for (const module of findVolume("V1")?.modules ?? []) {
      const code = module.code as ModuleCode;
      const plan = knownCheckPlan(code);
      const skills = skillsOfModule(code);
      expect(plan.check, code).toBe(code);
      expect(plan.items.map((item) => item.level), code).toEqual([...CHECK_LEVELS]);
      // I generatori del modulo, uno per abilità, a turno (i primi cinque: vedi STATO.md, «Problemi noti»).
      const expected = skills.slice(0, 5).map((skill) => loadedModule(code)?.generators.find((g) => g.skill === skill)?.code);
      expect(plan.items.map((item) => item.generator), code).toEqual(expected);
      for (const item of plan.items) {
        const generator = findGenerator(item.generator);
        expect(generator, item.generator).toBeDefined();
        expect(skills, item.generator).toContain(generator?.skill);
        if (generator && item.level !== "auto") {
          for (const seed of [7, 4821]) expect(generateExercise(generator, item.level, seed).steps.length, `${item.generator} ${item.level} ${seed}`).toBeGreaterThan(0);
        }
      }
    }
  });
});
