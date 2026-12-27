// @vitest-environment jsdom
// Che cosa propone Oggi (controllo generale, difetti D09-01 … D09-10): solo cose già spiegate, l'errore da allenare che si
// può fare davvero, la lezione giusta, il ripasso di tutto quello che si è studiato. I conti sulle date e sui livelli sono in
// test/dati/logica.test.ts; il giro completo di sessanta giorni è scripts/controllo-09-studente.mjs.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LessonCode, ModuleCode, SkillCode } from "../../src/codici";
import type { AttemptRecord, KnownCheck, LessonProgress } from "../../src/dati";
import { skillsOfModule } from "../../src/contenuti/programma";
import { findGenerator, generatorInfos } from "../../src/generatori";
import { generateExercise } from "../../src/esercizi";
import { allowsError, seedAllowing } from "../../src/app/risposta/seeds";
import { dueGenerators, lessonState, nextLessonOfTrack, studiedGenerators, trainableErrors } from "../../src/app/programma";
import { dueFlashcards, spareFlashcards } from "../../src/app/schermate/Esercizi";
import { LessonView } from "../../src/app/schermate/LessonView";
import { Oggi } from "../../src/app/schermate/Oggi";
import { attempts, checks, dataLoaded, days, lessonProgress, reviews, today, todaySession } from "../../src/app/state";

const TODAY = "2027-01-20";
const at = (date: string): string => new Date(`${date}T12:00:00`).toISOString();

const progress = (code: LessonCode, date: string | null, reached = 9): LessonProgress =>
  ({ code, reached, completed: date !== null, startedAt: at("2027-01-01"), updatedAt: at(date ?? "2027-01-01"), completedAt: date === null ? null : at(date) });
const finish = (code: LessonCode, date = "2027-01-10"): void => {
  lessonProgress.value = { ...lessonProgress.value, [code]: progress(code, date) };
};
let counter = 0;
const attempt = (skill: SkillCode, date: string, patch: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id: `p${(counter += 1)}`, at: at(date), skill, generator: `${skill}.g1` as AttemptRecord["generator"], seed: counter, level: 2, lesson: null, question: null,
  outcome: "correct", error: null, distraction: false, hints: 0, millis: 1000, context: "oggi", ...patch,
});
const known = (module: ModuleCode, date = "2027-01-10"): KnownCheck => ({ id: `c-${module}`, at: at(date), module, passed: true, skills: skillsOfModule(module), failed: [] });

let container: HTMLElement | null = null;
function mount(node: Parameters<typeof render>[0]): HTMLElement {
  unmount();
  container = document.createElement("div");
  document.body.append(container);
  act(() => render(node, container as HTMLElement));
  return container;
}
function unmount(): void {
  if (container) act(() => render(null, container as HTMLElement));
  container?.remove();
  container = null;
}
const press = (root: HTMLElement, name: string): void => {
  const button = [...root.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  act(() => button.click());
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T18:00:00`));
  window.scrollTo = () => undefined;
  dataLoaded.value = true;
  attempts.value = [];
  checks.value = [];
  days.value = [];
  reviews.value = [];
  lessonProgress.value = {};
  todaySession.value = null;
});
afterEach(() => {
  unmount();
  vi.useRealTimers();
});

describe("solo cose già spiegate (D09-01, D09-05)", () => {
  it("un errore nel diario non porta su abilità mai spiegate, nemmeno in un altro volume", () => {
    attempts.value = [attempt("V1.M02.A01", "2027-01-19", { outcome: "wrong", error: "CALC.MENO_PARENTESI" })];
    expect(trainableErrors(3)).toEqual([]);
    finish("V1.M02.L01");
    const [first] = trainableErrors(3);
    expect(first?.code).toBe("CALC.MENO_PARENTESI");
    expect(first?.pool.map((generator) => generator.code)).toEqual(["V1.M02.A01.g1"]);
  });

  it("il ripasso aspetta la lezione, anche se l'abilità è già uscita in una simulazione", () => {
    attempts.value = [attempt("V1.M09.A05", "2027-01-10", { context: "simulazione" })];
    expect(dueGenerators(TODAY)).toEqual([]);
    finish("V1.M09.L05");
    expect(dueGenerators(TODAY).map((generator) => generator.skill)).toEqual(["V1.M09.A05"]);
  });

  it("il primo giorno, con la lezione a metà, «Esercizi sulla lezione» si salta", () => {
    lessonProgress.value = { "V1.M01.L01": progress("V1.M01.L01", null, 2) };
    todaySession.value = { date: today(), minutes: 40, track: "V1", lesson: "V1.M01.L01", phase: 1, doneInPhase: 0, startedAt: new Date().toISOString() };
    const root = mount(h(Oggi, {}));
    if (root.textContent?.includes("Riprendi la sessione")) press(root, "Riprendi la sessione");
    press(root, "Salta questa fase");
    expect(root.textContent).toContain("Sessione completata");
  });
});

describe("la lezione da fare (D09-04)", () => {
  it("aprire una lezione per guardarla non la mette davanti alle altre", () => {
    const first = nextLessonOfTrack("V1");
    mount(h(LessonView, { code: "V1.M12.L05" }));
    expect(lessonProgress.value["V1.M12.L05"]).toBeUndefined();
    expect(lessonState("V1.M12.L05")).toBe("da iniziare");
    expect(nextLessonOfTrack("V1")).toBe(first);
  });

  it("si riprende quella interrotta, se i prerequisiti ci sono; una letta in anticipo aspetta il suo turno", () => {
    lessonProgress.value = { "V1.M12.L05": progress("V1.M12.L05", null, 3) };
    expect(lessonState("V1.M12.L05")).toBe("in corso");
    expect(nextLessonOfTrack("V1")).toBe("V1.M01.L01");
    finish("V1.M01.L01");
    lessonProgress.value = { ...lessonProgress.value, "V1.M01.L04": progress("V1.M01.L04", null, 3) };
    // V1.M01.L04 non ha prerequisiti: è cominciata, e passa davanti a V1.M01.L02.
    expect(nextLessonOfTrack("V1")).toBe("V1.M01.L04");
  });
});

describe("tutto quello che si è studiato torna (D09-03, D09-09, D09-10)", () => {
  it("una lezione finita senza fare gli esercizi: le sue abilità tornano dal giorno dopo", () => {
    finish("V1.M01.L02", TODAY);
    expect(dueGenerators(TODAY)).toEqual([]);
    expect(dueGenerators("2027-01-21").map((generator) => generator.lesson)).toContain("V1.M01.L02");
    // Fatto il primo esercizio, la scadenza è quella del ripasso.
    attempts.value = generatorInfos.filter((generator) => generator.lesson === "V1.M01.L02").map((generator) => attempt(generator.skill, TODAY, { outcome: "wrong" }));
    expect(dueGenerators("2027-01-21").length).toBe(attempts.value.length);
    expect(dueGenerators(TODAY)).toEqual([]);
  });

  it("finite le lezioni, gli esercizi partono dalle abilità ferme da più tempo", () => {
    checks.value = (["V1.M01", "V1.M02"] as const).map((module) => known(module, "2027-01-01"));
    const all = studiedGenerators(generatorInfos).map((generator) => generator.skill);
    // Le prime venti sono state fatte ieri: oggi tocca alle altre.
    const yesterday = all.slice(0, all.length - 4);
    attempts.value = yesterday.map((skill) => attempt(skill, "2027-01-19"));
    todaySession.value = { date: today(), minutes: 20, track: "V1", lesson: null, phase: 2, doneInPhase: 0, startedAt: new Date().toISOString() };
    const root = mount(h(Oggi, {}));
    if (root.textContent?.includes("Riprendi la sessione")) press(root, "Riprendi la sessione");
    press(root, "Non lo so");
    expect(yesterday).not.toContain(attempts.value.at(-1)?.skill);
  });

  it("«Lo so già» su sette moduli: le flashcard mai viste non passano davanti a quelle delle lezioni", () => {
    checks.value = (["V1.M01", "V1.M02", "V1.M03", "V1.M04", "V1.M05", "V1.M06", "V1.M07"] as const).map((module) => known(module, TODAY));
    expect(dueFlashcards()).toEqual([]);
    expect(spareFlashcards().length).toBeGreaterThan(100);
    finish("V1.M08.L01", TODAY);
    expect(dueFlashcards().length).toBeGreaterThan(0);
    expect(dueFlashcards().every((card) => card.startsWith("V1.M08."))).toBe(true);
    // Una vista una volta torna quando scade, come le altre.
    const seen = spareFlashcards()[0] as string;
    reviews.value = [{ id: "r", at: at("2027-01-19"), card: seen, grade: 0 }];
    expect(dueFlashcards()[0]).toBe(seen);
  });
});

describe("l'errore da allenare si può fare (D09-06)", () => {
  it("il meno davanti alla parentesi: ogni esercizio proposto lo prevede", () => {
    const random = (() => {
      let state = 17;
      return () => (state = (state * 48_271) % 2_147_483_647) % 1_000_000;
    })();
    for (const info of generatorInfos.filter((generator) => generator.errors.includes("CALC.MENO_PARENTESI")).slice(0, 12)) {
      const generator = findGenerator(info.code)!;
      const found = seedAllowing(generator, generator.levels[0]!, "CALC.MENO_PARENTESI", new Set(), random);
      expect(found, info.code).not.toBeNull();
      expect(allowsError(generateExercise(generator, found!.level, found!.seed), "CALC.MENO_PARENTESI"), info.code).toBe(true);
    }
  });
});
