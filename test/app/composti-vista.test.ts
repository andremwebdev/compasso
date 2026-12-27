// @vitest-environment jsdom
// Gli esercizi composti nelle schermate (docs/COMPOSTI.md, sezioni 5 e 6, punto I2): dopo un errore
// riconosciuto il passaggio e la lezione dell'abilità; nelle scelte automatiche (Oggi, ripasso misto,
// «Allenati su questo») il composto entra solo dopo la sua lezione. Per non dipendere dai composti veri,
// qui l'abilità V1.M09.A06 prende il generatore composto di prova, con la lezione V1.M09.L06.

import { h, render, type ComponentChild } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ErrorCode } from "../../src/errori";
import type { GeneratorCode, LessonCode, SkillCode } from "../../src/codici";
import type { AttemptRecord } from "../../src/dati";
import { ExerciseView } from "../../src/app/componenti/ExerciseView";
import { eligibleGenerators, lessonTitle, trainableErrors } from "../../src/app/programma";
import { Esercizi } from "../../src/app/schermate/Esercizi";
import { Oggi } from "../../src/app/schermate/Oggi";
import { DiaryScreen } from "../../src/app/schermate/Tu";
import { attempts, checks, dataLoaded, lessonProgress, screen, today, todaySession, type PracticeItem } from "../../src/app/state";
import { choiceOptions, generateExercise, type Exercise } from "../../src/esercizi";
import { findGenerator, findGeneratorInfo, generatorInfos } from "../../src/generatori";

/** Un errore che qui dichiara solo il composto, e uno che dichiarano il composto e un solo generatore di base (agli altri si toglie). */
const ONLY_COMPOSED: ErrorCode = "CALC.CONFRONTO_NUMERI";
const ONE_BASE: ErrorCode = "FUNZ.ORDINE_COMPOSIZIONE";

vi.mock("../../src/generatori", async (original) => {
  const real = await original<typeof import("../../src/generatori")>();
  const { defineGenerator } = await import("../../src/esercizi");
  const { composedDefinition } = await import("../esercizi/fixtures/composed-generator");
  const fake = defineGenerator({
    ...composedDefinition,
    code: "V1.M09.A06.g1",
    skill: "V1.M09.A06",
    lesson: "V1.M09.L06",
    title: "Composto di prova",
    errors: [...composedDefinition.errors, "CALC.CONFRONTO_NUMERI", "FUNZ.ORDINE_COMPOSIZIONE"],
  });
  return {
    ...real,
    generatorInfos: real.generatorInfos.map((info) =>
      info.code === fake.code
        ? fake
        : { ...info, errors: info.errors.filter((error) => error !== "CALC.CONFRONTO_NUMERI" && (error !== "FUNZ.ORDINE_COMPOSIZIONE" || info.code === "V1.M08.A04.g1")) },
    ),
    findGeneratorInfo: (code: string) => (code === fake.code ? fake : real.findGeneratorInfo(code)),
    findGenerator: (code: string) => (code === fake.code ? fake : real.findGenerator(code)),
  };
});

const COMPOSED: GeneratorCode = "V1.M09.A06.g1";
const LESSON: LessonCode = "V1.M09.L06";

let container: HTMLElement | null = null;

function unmount(): void {
  if (container) act(() => render(null, container as HTMLElement));
  container?.remove();
  container = null;
}

function mount(node: ComponentChild): HTMLElement {
  unmount();
  container = document.createElement("div");
  document.body.append(container);
  act(() => render(node, container as HTMLElement));
  return container;
}

beforeEach(() => {
  attempts.value = [];
  checks.value = [];
  lessonProgress.value = {};
  todaySession.value = null;
  dataLoaded.value = true;
  screen.value = { kind: "home" };
});

afterEach(() => {
  vi.restoreAllMocks();
  unmount();
});

const findButton = (root: Element, name: string): HTMLButtonElement | undefined => [...root.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
function press(root: Element, name: string): void {
  const button = findButton(root, name);
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  act(() => button.click());
}
const text = (root: Element, selector: string): string => root.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const planItems = (): readonly PracticeItem[] => (screen.value.kind === "practice" ? screen.value.plan.items : []);

function completeLesson(code: LessonCode): void {
  const at = new Date().toISOString();
  lessonProgress.value = { ...lessonProgress.value, [code]: { code, reached: 9, completed: true, startedAt: at, updatedAt: at, completedAt: at } };
}

/** Tentativi sul composto: sbagliati con un errore, oppure giusti e abbastanza vecchi da essere in scadenza. */
const tries = (outcome: "correct" | "wrong", error: ErrorCode | null, daysAgo: number): AttemptRecord[] =>
  Array.from({ length: 6 }, (_, index) => ({
    id: `${error}-${index}`, at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(), skill: "V1.M09.A06" as SkillCode, generator: COMPOSED, seed: index, level: 3,
    lesson: null, question: null, outcome, error, distraction: false, hints: 0, millis: 1000, context: "esercizi",
  }));

describe("dopo una risposta sbagliata in un composto", () => {
  const exercise = (): Exercise => generateExercise(findGenerator(COMPOSED)!, 4, 7);

  /** Sceglie la k-esima risposta sbagliata prevista (0 = la giusta) e conferma. */
  function answer(index: number, shown = exercise()): HTMLElement {
    const root = mount(h(ExerciseView, { exercise: shown, context: "esercizi" }));
    const position = choiceOptions(shown)!.findIndex((option) => option.index === index);
    act(() => (root.querySelectorAll('[aria-label="Risposte possibili"] .option')[position] as HTMLElement).click());
    press(root, "Conferma");
    return root;
  }

  it("dice il passaggio e l'abilità, e il pulsante apre la lezione di quell'abilità", () => {
    const root = answer(1);
    expect(text(root, ".verdict-error")).toBe("Errore riconosciuto: Condizioni del logaritmo dimenticate");
    expect(text(root, ".verdict-wrong")).toContain("L'errore nasce nel passaggio 1 della soluzione: Dominio di funzioni con i logaritmi.");
    press(root, `Rivedi «${lessonTitle("V1.M09.L05")}»`);
    expect(screen.value).toEqual({ kind: "lesson", code: "V1.M09.L05" });
  });

  it("ogni errore porta alla lezione del suo pezzo, non a quella del composto", () => {
    expect(findButton(answer(2), `Rivedi «${lessonTitle("V1.M09.L07")}»`)).toBeDefined();
    for (const index of [3, 4]) expect(findButton(answer(index), `Rivedi «${lessonTitle("V1.M06.L04")}»`)).toBeDefined();
  });

  it("nella soluzione è segnato solo il passaggio in cui nasce l'errore, anche a parole", () => {
    const root = answer(3);
    press(root, "Soluzione passo passo");
    const marked = [...root.querySelectorAll(".steps li")].map((node) => node.classList.contains("step-wrong"));
    expect(marked).toEqual([false, false, false, true, false]);
    expect(text(root, ".step-wrong .step-wrong-label")).toBe("Qui nasce l'errore");
    expect(root.querySelectorAll(".step-wrong-label")).toHaveLength(1);
  });

  it("il registro dei tentativi non cambia: né abilità del pezzo né passaggio", () => {
    answer(1);
    expect(attempts.value).toHaveLength(1);
    expect(attempts.value[0]).toMatchObject({ skill: "V1.M09.A06", generator: COMPOSED, error: "COND.LOGARITMO", outcome: "wrong" });
    expect(Object.keys(attempts.value[0]!).sort()).toEqual(
      ["at", "context", "distraction", "error", "generator", "hints", "id", "lesson", "level", "millis", "outcome", "question", "seed", "skill"],
    );
  });

  it("risposta giusta, «Non lo so» e risposte senza i due campi: nessun passaggio", () => {
    const right = answer(0);
    press(right, "Soluzione passo passo");
    expect(right.textContent).not.toContain("L'errore nasce");
    expect(right.querySelector(".step-wrong")).toBeNull();
    const skipped = mount(h(ExerciseView, { exercise: exercise(), context: "esercizi" }));
    press(skipped, "Non lo so");
    expect(skipped.querySelector(".steps")).not.toBeNull();
    expect(skipped.querySelector(".step-wrong")).toBeNull();
    const plain = exercise();
    if (plain.answer.kind !== "set") throw new Error("risposta di tipo insieme");
    const bare = answer(1, { ...plain, answer: { ...plain.answer, wrong: plain.answer.wrong.map(({ error, value }) => ({ error, value })) } });
    expect(text(bare, ".verdict-error")).toContain("Condizioni del logaritmo");
    expect(bare.textContent).not.toContain("L'errore nasce");
  });

  it("con il solo passaggio o la sola abilità dice quello che sa", () => {
    const base = exercise();
    if (base.answer.kind !== "set") throw new Error("risposta di tipo insieme");
    const { answer: set } = base;
    const onlyStep = answer(1, { ...base, answer: { ...set, wrong: set.wrong.map(({ error, value, step }) => ({ error, value, step: step! })) } });
    expect(text(onlyStep, ".verdict-wrong")).toContain("L'errore nasce nel passaggio 1 della soluzione.");
    expect(onlyStep.querySelector(".verdict-lesson")).toBeNull();
    const onlyPart = answer(1, { ...base, answer: { ...set, wrong: set.wrong.map(({ error, value, part }) => ({ error, value, part: part! })) } });
    expect(text(onlyPart, ".verdict-wrong")).toContain("L'errore nasce in questa abilità: Dominio di funzioni con i logaritmi.");
    expect(onlyPart.querySelector(".verdict-lesson")).not.toBeNull();
  });
});

describe("regola di idoneità", () => {
  const eligibleCodes = (): string[] => eligibleGenerators(generatorInfos).map((generator) => generator.code);

  it("il composto è idoneo con la lezione completata o con «Lo so già»; gli altri sempre", () => {
    // Fuori tutti i composti: quello di prova e quelli veri di V1.M15.
    const simple = generatorInfos.filter((generator) => !generator.parts).map((generator) => generator.code);
    expect(simple).not.toContain(COMPOSED);
    expect(eligibleCodes()).toEqual(simple);
    // Le lezioni delle abilità che combina non bastano, e nemmeno una lezione cominciata.
    for (const code of ["V1.M09.L05", "V1.M09.L07", "V1.M06.L04"] as const) completeLesson(code);
    lessonProgress.value = { ...lessonProgress.value, [LESSON]: { ...lessonProgress.value["V1.M09.L05"]!, code: LESSON, completed: false, completedAt: null } };
    expect(eligibleCodes()).not.toContain(COMPOSED);
    // La lezione di un composto apre quel composto, non gli altri.
    completeLesson(LESSON);
    expect([...eligibleCodes()].sort()).toEqual([...simple, COMPOSED].sort());
    completeLesson("V1.M15.L02");
    expect([...eligibleCodes()].sort()).toEqual([...simple, COMPOSED, "V1.M15.A02.g1", "V1.M15.A03.g1"].sort());
    lessonProgress.value = {};
    checks.value = [{ id: "c", at: new Date().toISOString(), module: "V1.M09", passed: true, skills: [], failed: [] }];
    expect(eligibleCodes()).toContain(COMPOSED);
  });

  /** Il ripasso misto con V1.M08 e V1.M09 scelti. */
  function mixedReview(): HTMLElement {
    const root = mount(h(Esercizi, {}));
    for (const code of ["V1.M08", "V1.M09"]) {
      const row = [...root.querySelectorAll(".check-row")].find((node) => node.textContent?.includes(code));
      act(() => (row?.querySelector("input") as HTMLInputElement).click());
    }
    return root;
  }
  const WAITING = "Gli esercizi composti entrano dopo aver completato la loro lezione";

  it("ripasso misto con «Automatica»: il composto aspetta la lezione, e l'app lo dice", () => {
    // V1.M08 e V1.M09 hanno meno di venti abilità: con venti esercizi escono tutte quelle ammesse.
    expect(generatorInfos.filter((generator) => /^V1\.M0[89]\./.test(generator.code)).length).toBeLessThanOrEqual(20);
    const generatorsOf = (root: HTMLElement): string[] => {
      press(root.querySelector('[aria-label="Quantità del ripasso misto"]')!, "20");
      press(root, "Inizia il ripasso misto");
      return planItems().map((item) => item.generator);
    };
    const before = mixedReview();
    expect(before.textContent).toContain(WAITING);
    const automatic = generatorsOf(before);
    expect(automatic).toContain("V1.M09.A05.g1");
    expect(automatic).not.toContain(COMPOSED);
    completeLesson(LESSON);
    const after = mixedReview();
    expect(after.textContent).not.toContain(WAITING);
    expect(generatorsOf(after)).toContain(COMPOSED);
  });

  it("ripasso misto al livello 4: il composto entra anche senza la lezione", () => {
    const root = mixedReview();
    press(root.querySelector('[aria-label="Difficoltà del ripasso misto"]')!, "4 · TOL");
    expect(root.textContent).not.toContain(WAITING);
    press(root, "Inizia il ripasso misto");
    // Tutti e soli i generatori dei due moduli scelti che hanno il livello 4, il composto compreso.
    const withTol = generatorInfos.filter((generator) => /^V1\.M0[89]\./.test(generator.code) && generator.levels.includes(4)).map((generator) => generator.code);
    expect(withTol).toContain(COMPOSED);
    expect(new Set(planItems().map((item) => item.generator))).toEqual(new Set(withTol));
  });

  it("«Allenati su questo»: il composto solo dopo la lezione", () => {
    expect(generatorInfos.filter((generator) => generator.errors.includes(ONLY_COMPOSED)).map((generator) => generator.code)).toEqual([COMPOSED]);
    attempts.value = tries("wrong", ONLY_COMPOSED, 1);
    expect(findButton(mount(h(DiaryScreen, {})), "Allenati su questo")).toBeUndefined();
    completeLesson(LESSON);
    press(mount(h(DiaryScreen, {})), "Allenati su questo");
    expect(new Set(planItems().map((item) => item.generator))).toEqual(new Set([COMPOSED]));
  });
});

describe("Oggi e i composti", () => {
  /** Apre la sessione di oggi in una fase e dice i titoli degli esercizi della serie (rispondendo «Non lo so»). */
  function titles(phase: number): string[] {
    const root = mount(h(Oggi, {}));
    act(() => {
      todaySession.value = { date: today(), minutes: 40, track: "V1", lesson: null, phase, doneInPhase: 0, startedAt: new Date().toISOString() };
    });
    if (findButton(root, "Riprendi la sessione")) press(root, "Riprendi la sessione");
    const seen: string[] = [];
    for (;;) {
      const [, total, title] = /di (\d+) ·.* · ([^·]+)$/.exec(text(root, ".series-position")) ?? [];
      if (!title) return seen;
      seen.push(title);
      press(root, "Non lo so");
      if (seen.length === Number(total)) return seen;
      press(root, "Avanti");
    }
  }

  it("ripasso: un composto in scadenza aspetta la sua lezione", () => {
    const due = (): string => {
      const root = mount(h(Oggi, {}));
      act(() => {
        todaySession.value = { date: today(), minutes: 40, track: "V1", lesson: null, phase: 0, doneInPhase: 0, startedAt: new Date().toISOString() };
      });
      if (findButton(root, "Riprendi la sessione")) press(root, "Riprendi la sessione");
      return /e (\d+) esercizi in scadenza/.exec(root.textContent ?? "")?.[1] ?? "?";
    };
    attempts.value = tries("correct", null, 20);
    expect(due()).toBe("0");
    completeLesson(LESSON);
    expect(due()).toBe("1");
  });

  it("punti deboli: solo abilità già spiegate; prima un generatore di base, poi anche il composto (D09-01)", () => {
    const declaring = generatorInfos.filter((generator) => generator.errors.includes(ONE_BASE));
    expect(declaring.map((generator) => generator.code)).toEqual(["V1.M08.A04.g1", COMPOSED]);
    const base = declaring[0]!.title;
    // Il caso sceglie sempre l'ultimo dell'elenco: il composto, se è ammesso.
    vi.spyOn(Math, "random").mockReturnValue(0.99);
    // Nessuna delle due lezioni è fatta: la fase è vuota. Prima usciva un'abilità mai spiegata.
    attempts.value = tries("wrong", ONE_BASE, 1);
    expect(trainableErrors(3)).toEqual([]);
    completeLesson(declaring[0]!.lesson);
    expect(titles(3)).toEqual([base, base, base]);
    attempts.value = tries("wrong", ONE_BASE, 1);
    completeLesson(LESSON);
    expect(titles(3)).toEqual([base, "Composto di prova", "Composto di prova"]);
  });

  it("esercizi senza una lezione nuova: solo abilità già spiegate, il composto dopo la sua lezione", () => {
    completeLesson("V1.M09.L05");
    const alone = titles(2);
    expect(new Set(alone)).toEqual(new Set([findGeneratorInfo("V1.M09.A05.g1")!.title]));
    completeLesson(LESSON);
    expect(titles(2)).toContain("Composto di prova");
  });
});
