// @vitest-environment jsdom
// I livelli 4 «TOL» e 5 «sfida» nelle schermate: Esercizi, ripasso misto, Practice e Oggi. Due abilità di
// V1.M02 prendono il generatore di prova a cinque livelli (test/esercizi/fixtures/levels-generator.ts), A01
// con i livelli 1-5 e A02 con i 2-5 di un esercizio composto. I generatori veri qui si fermano al 3: così i
// conti non dipendono da quali moduli hanno già ricevuto il livello 4.

import { h, render, type ComponentChild } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GeneratorCode, LessonCode, SkillCode } from "../../src/codici";
import type { AttemptRecord } from "../../src/dati";
import type { Level } from "../../src/esercizi";
import { levelLabel } from "../../src/app/difficolta";
import { freshSeed } from "../../src/app/risposta/seeds";
import { Esercizi } from "../../src/app/schermate/Esercizi";
import { knownCheckPlan } from "../../src/app/schermate/checks";
import { Oggi } from "../../src/app/schermate/Oggi";
import { Practice } from "../../src/app/schermate/Practice";
import { newId, attempts, dataLoaded, lessonProgress, screen, today, todaySession, type PracticeItem } from "../../src/app/state";
import { levelsDefinition } from "../esercizi/fixtures/levels-generator";

vi.mock("../../src/generatori", async (original) => {
  const real = await original<typeof import("../../src/generatori")>();
  const { defineGenerator } = await import("../../src/esercizi");
  const fixture = await import("../esercizi/fixtures/levels-generator");
  const make = (skill: SkillCode, lesson: LessonCode, title: string, levels: readonly Level[]) =>
    defineGenerator({ ...fixture.levelsDefinition, code: `${skill}.g1` as GeneratorCode, skill, lesson, title, levels });
  const fakes = [make("V1.M02.A01", "V1.M02.L01", "Cinque livelli", [1, 2, 3, 4, 5]), make("V1.M02.A02", "V1.M02.L02", "Composto", [2, 3, 4, 5])];
  const fake = (code: string) => fakes.find((generator) => generator.code === code);
  const generatorInfos = real.generatorInfos.map((info) => fake(info.code) ?? { ...info, levels: info.levels.filter((level) => level <= 3) });
  return {
    ...real,
    generatorInfos,
    findGeneratorInfo: (code: string) => generatorInfos.find((info) => info.code === code),
    findGenerator: (code: string) => fake(code) ?? real.findGenerator(code),
  };
});

const FIVE: GeneratorCode = "V1.M02.A01.g1";
const COMPOSED: GeneratorCode = "V1.M02.A02.g1";

let container: HTMLElement | null = null;

function mount(node: ComponentChild): HTMLElement {
  if (container) unmount();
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

beforeEach(() => {
  attempts.value = [];
  lessonProgress.value = {};
  todaySession.value = null;
  dataLoaded.value = true;
  screen.value = { kind: "home" };
});

afterEach(unmount);

const buttonNamed = (root: Element, name: string): HTMLButtonElement => {
  const button = [...root.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  return button;
};
function click(button: HTMLElement): void {
  act(() => button.click());
}
const group = (root: Element, label: string): HTMLElement => {
  const node = root.querySelector<HTMLElement>(`[role="radiogroup"][aria-label="${label}"]`);
  if (!node) throw new Error(`manca la scelta «${label}»`);
  return node;
};
const labels = (node: Element): string[] => [...node.querySelectorAll("button")].map((button) => button.textContent?.trim() ?? "");
const checked = (node: Element): string | undefined => node.querySelector('[aria-checked="true"]')?.textContent?.trim();
function select(root: Element, id: string, value: string): void {
  const node = root.querySelector<HTMLSelectElement>(`#${id}`);
  if (!node) throw new Error(`manca ${id}`);
  act(() => {
    node.value = value;
    node.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
const position = (root: Element): string => root.querySelector(".series-position")?.textContent ?? "";
const planItems = (): readonly PracticeItem[] => (screen.value.kind === "practice" ? screen.value.plan.items : []);
const practice = (items: readonly PracticeItem[]): HTMLElement =>
  mount(h(Practice, { id: newId(), plan: { title: "Prova", items, endless: false, context: "esercizi", lesson: null, check: null } }));

/** Le opzioni di risposta mostrate (0 se la risposta si scrive). */
const optionCount = (root: Element): number => root.querySelectorAll('[aria-label="Risposte possibili"] .option').length;
const hasField = (root: Element): boolean => root.querySelector("input[inputmode='none']") !== null;

/** Sei risposte giuste di livello 3, abbastanza vecchie da essere in scadenza: abilità padroneggiata. */
const mastered = (skill: SkillCode): AttemptRecord[] =>
  Array.from({ length: 6 }, (_, index) => ({
    id: `${skill}-${index}`, at: new Date(Date.now() - 20 * 86_400_000).toISOString(), skill, generator: `${skill}.g1` as GeneratorCode, seed: index, level: 3, lesson: null,
    question: null, outcome: "correct", error: null, distraction: false, hints: 0, millis: 1000, context: "esercizi",
  }));

describe("scelta della difficoltà in Esercizi", () => {
  it("i nomi dei livelli", () => {
    expect(([1, 2, 3, 4, 5] as const).map(levelLabel)).toEqual(["1", "2", "3", "4 · TOL", "5 · sfida"]);
  });

  it("si vedono solo i livelli che l'argomento ha; se quello scelto sparisce si torna ad «Automatica»", () => {
    const root = mount(h(Esercizi, {}));
    select(root, "scelta-modulo", "V1.M02");
    select(root, "scelta-argomento", "V1.M02.A01");
    expect(labels(group(root, "Difficoltà"))).toEqual(["Automatica", "1", "2", "3", "4 · TOL", "5 · sfida"]);
    select(root, "scelta-argomento", "V1.M02.A02");
    expect(labels(group(root, "Difficoltà"))).toEqual(["Automatica", "2", "3", "4 · TOL", "5 · sfida"]);
    click(buttonNamed(group(root, "Difficoltà"), "5 · sfida"));
    expect(checked(group(root, "Difficoltà"))).toBe("5 · sfida");
    select(root, "scelta-argomento", "V1.M02.A03");
    expect(labels(group(root, "Difficoltà"))).toEqual(["Automatica", "1", "2", "3"]);
    expect(checked(group(root, "Difficoltà"))).toBe("Automatica");
  });

  it("tutto il modulo al livello 4: entrano solo le abilità che ce l'hanno", () => {
    const root = mount(h(Esercizi, {}));
    select(root, "scelta-modulo", "V1.M02");
    click(buttonNamed(group(root, "Difficoltà"), "4 · TOL"));
    click(buttonNamed(root, "Inizia"));
    expect(planItems()).toHaveLength(10);
    expect(new Set(planItems().map((item) => item.generator))).toEqual(new Set([FIVE, COMPOSED]));
    expect(planItems().every((item) => item.level === 4)).toBe(true);
  });

  // Prima si potevano scegliere anche i moduli senza il livello, e ne servivano due comunque (difetto DA-02).
  it("ripasso misto al livello 4: restano fuori le abilità senza; se un modulo solo ha il livello, basta quello", () => {
    const root = mount(h(Esercizi, {}));
    const box = (code: string): HTMLInputElement | null | undefined =>
      [...root.querySelectorAll(".check-row")].find((node) => node.textContent?.includes(code))?.querySelector("input");
    click(box("V1.M03") as HTMLInputElement);
    click(box("V1.M04") as HTMLInputElement);
    click(buttonNamed(group(root, "Difficoltà del ripasso misto"), "4 · TOL"));
    expect([box("V1.M03"), box("V1.M04")]).toEqual([undefined, undefined]);
    expect(root.textContent).toContain("basta questo modulo");
    click(buttonNamed(root, "Inizia il ripasso misto"));
    expect(planItems()).toHaveLength(10);
    expect(planItems().every((item) => item.level === 4 && [FIVE, COMPOSED].includes(item.generator))).toBe(true);
  });

  it("«Lo so già» resta ai livelli 2, 2, 2, 3, 3", () => {
    expect(knownCheckPlan("V1.M02").items.map((item) => item.level)).toEqual([2, 2, 2, 3, 3]);
  });
});

describe("una serie ai livelli 4 e 5", () => {
  it("livello 4: cinque opzioni, niente tastiera, tentativo registrato al livello 4", () => {
    const root = practice([{ generator: FIVE, level: 4 }]);
    expect(position(root)).toContain("livello 4 · TOL ·");
    expect(optionCount(root)).toBe(5);
    expect(hasField(root)).toBe(false);
    click(root.querySelector('[aria-label="Risposte possibili"] .option') as HTMLElement);
    click(buttonNamed(root, "Conferma"));
    expect(root.querySelector(".verdict-correct, .verdict-wrong")).not.toBeNull();
    expect(attempts.value).toHaveLength(1);
    expect(attempts.value[0]).toMatchObject({ level: 4, generator: FIVE });
    // Ogni opzione sbagliata è un errore riconosciuto.
    if (attempts.value[0]?.outcome === "wrong") expect(levelsDefinition.errors).toContain(attempts.value[0].error);
    // «Esercizio simile» resta al livello 4 e alle cinque opzioni.
    click(buttonNamed(root, "Esercizio simile"));
    expect(optionCount(root)).toBe(5);
  });

  it("livello 5: si risponde scrivendo, senza opzioni", () => {
    const root = practice([{ generator: FIVE, level: 5 }]);
    expect(position(root)).toContain("livello 5 · sfida ·");
    expect(optionCount(root)).toBe(0);
    expect(hasField(root)).toBe(true);
    click(buttonNamed(root, "Non lo so"));
    expect(attempts.value[0]).toMatchObject({ level: 5, outcome: "skipped" });
  });

  it("i livelli 1-3 si mostrano come prima: risposta scritta", () => {
    for (const level of [1, 2, 3] as const) {
      const root = practice([{ generator: FIVE, level }]);
      expect(position(root)).toContain(`livello ${level} ·`);
      expect(optionCount(root)).toBe(0);
      expect(hasField(root)).toBe(true);
    }
  });

  it("un livello che l'abilità non ha diventa il più vicino", () => {
    expect(position(practice([{ generator: COMPOSED, level: 1 }]))).toContain("livello 2 ·");
    expect(position(practice([{ generator: "V1.M02.A03.g1", level: 5 }]))).toContain("livello 3 ·");
  });

  it("difficoltà automatica: padroneggiata al 4 dove esiste, sennò al 3; un composto nuovo parte da 2", () => {
    attempts.value = [...mastered("V1.M02.A01"), ...mastered("V1.M02.A03")];
    expect(position(practice([{ generator: FIVE, level: "auto" }]))).toContain("livello 4 · TOL (automatico)");
    expect(position(practice([{ generator: "V1.M02.A03.g1", level: "auto" }]))).toContain("livello 3 (automatico)");
    expect(position(practice([{ generator: COMPOSED, level: "auto" }]))).toContain("livello 2 (automatico)");
  });

  it("un seme che non rispetta le regole del livello 4 si salta, e la serie non si blocca", () => {
    const fragile = {
      ...levelsDefinition,
      generate: (context: Parameters<typeof levelsDefinition.generate>[0]) => {
        const draft = levelsDefinition.generate(context);
        const { answer } = draft;
        return context.seed < 3 && answer.kind === "number" ? { ...draft, answer: { ...answer, wrong: answer.wrong.slice(0, 3) } } : draft;
      },
    };
    let next = 0;
    expect(freshSeed(fragile, 4, new Set(), () => next++)).toBe(3);
  });
});

/** Segna una lezione come completata adesso: Oggi propone solo le abilità già spiegate. */
function completed(code: LessonCode): string {
  const at = new Date().toISOString();
  lessonProgress.value = { ...lessonProgress.value, [code]: { code, reached: 9, completed: true, startedAt: at, updatedAt: at, completedAt: at } };
  return at;
}

describe("Oggi", () => {
  it("un'abilità padroneggiata in scadenza si ripassa al livello 4, con cinque opzioni", () => {
    attempts.value = mastered("V1.M02.A01");
    completed("V1.M02.L01");
    const root = mount(h(Oggi, {}));
    click(buttonNamed(root, "Inizia la sessione"));
    expect(todaySession.value?.phase).toBe(0);
    // Prima le flashcard della lezione, poi l'esercizio.
    while (root.querySelector(".flashcard")) {
      click(buttonNamed(root, "Mostra il retro"));
      click(buttonNamed(root, "Subito"));
    }
    expect(position(root)).toContain("livello 4 · TOL (automatico)");
    expect(optionCount(root)).toBe(5);
  });

  it("esercizi sulla lezione: ogni abilità sale dentro i suoi livelli, il composto da 2 a 4", () => {
    const at = completed("V1.M02.L02");
    const root = mount(h(Oggi, {}));
    act(() => {
      todaySession.value = { date: today(), minutes: 40, track: "V1", lesson: "V1.M02.L02", phase: 2, doneInPhase: 0, startedAt: at };
    });
    if (!root.querySelector(".series-position")) click(buttonNamed(root, "Riprendi la sessione"));
    // Le due abilità della lezione a turno: A02 (qui il composto, 2 → 3 → 4) e A03 (1 → 2).
    const seen: string[] = [];
    for (let index = 0; index < 5; index++) {
      seen.push(/livello (.+) · (?:Composto|[^·]+)$/.exec(position(root))?.[1] ?? "?");
      click(buttonNamed(root, "Non lo so"));
      if (index < 4) click(buttonNamed(root, "Avanti"));
    }
    expect(seen).toEqual(["2", "1", "3", "2", "4 · TOL"]);
    expect(attempts.value.map((attempt) => attempt.level)).toEqual([2, 1, 3, 2, 4]);
  });
});
