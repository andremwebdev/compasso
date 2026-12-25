// @vitest-environment jsdom
// I termini sottolineati (difetti DA-04, D08-12 e D08-19): in ogni schermata un tocco apre una scheda con il testo
// del termine, della definizione o del teorema; anche dentro la scheda. Esc e «indietro» chiudono la scheda, non
// la schermata.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { findReference, referenceLesson } from "../../src/app/lezione/glossary";
import { attempts, connectHistory, currentSection, dataLoaded, lessonProgress, open, screen, type Screen } from "../../src/app/state";
import type { LessonCode } from "../../src/codici";
import { lessonCodes, lessonSource } from "../../src/contenuti";
import { generateExercise } from "../../src/esercizi";
import { loadedGenerators } from "../../src/generatori";

let root: HTMLElement;
beforeEach(() => {
  attempts.value = [];
  lessonProgress.value = {};
  dataLoaded.value = true;
  currentSection.value = "oggi";
  screen.value = { kind: "home" };
  root = document.createElement("div");
  document.body.append(root);
  act(() => render(h(App, {}), root));
});
afterEach(() => {
  act(() => render(null, root));
  root.remove();
});

const show = (next: Screen): void => {
  act(() => open(next));
};
/** Una lezione già letta tutta: si vede ogni tratto. */
const lesson = (code: LessonCode): void => {
  const at = "2026-12-20T10:00:00.000Z";
  lessonProgress.value = { [code]: { code, reached: 99, completed: true, startedAt: at, updatedAt: at, completedAt: at } };
  show({ kind: "lesson", code });
};
const button = (name: string, within: Element = root): HTMLButtonElement => {
  const found = [...within.querySelectorAll("button")].find((node) => node.textContent?.replace(/\s+/g, " ").trim() === name);
  if (!found) throw new Error(`manca il pulsante «${name}»`);
  return found;
};
const click = (node: HTMLElement | null | undefined): void => {
  if (!node) throw new Error("non c'è niente da toccare");
  act(() => node.click());
};
const ref = (target: string, within: Element = root): HTMLElement | null => within.querySelector<HTMLElement>(`[data-ref="${target}"]`);
const sheet = (): HTMLElement | null => root.querySelector<HTMLElement>('[role="dialog"]');
const title = (): string => sheet()?.querySelector("h2")?.textContent ?? "";

describe("un tocco su un rimando apre il suo testo", () => {
  it("in una lezione: un teorema, anche di un altro modulo, con la strada per la sua lezione", () => {
    lesson("V1.M06.L04");
    click(ref("V1.M06.T01"));
    expect(sheet()?.textContent).toContain("Teorema · V1.M06.T01");
    expect(title()).toBe(findReference("V1.M06.T01")?.name);
    expect(sheet()?.querySelector(".rich")?.textContent?.length).toBeGreaterThan(40);
    lesson("V1.M12.L01");
    expect(sheet(), "cambiando schermata la scheda si chiude").toBeNull();
    click(ref("V1.M11.T07"));
    expect(title()).toMatch(/Pitagora/);
    click(button("Apri la lezione", sheet() as HTMLElement));
    expect(screen.value).toEqual({ kind: "lesson", code: referenceLesson("V1.M11.T07") });
    expect(sheet()).toBeNull();
  });

  it("una definizione con il suo codice", () => {
    lesson("V1.M13.L05");
    click(ref("V1.M13.D13"));
    expect(sheet()?.textContent).toContain("Definizione · V1.M13.D13");
    expect(title()).toBe("Evento contrario");
  });

  it("dentro la scheda del glossario, con il ritorno al termine di prima", () => {
    show({ kind: "glossary" });
    click([...root.querySelectorAll<HTMLElement>(".list-row")].find((row) => row.textContent?.includes("Equazione fratta")));
    expect(title()).toBe("Equazione fratta");
    click(ref("condizione-di-esistenza", sheet() as HTMLElement));
    expect(title()).toBe("Condizione di esistenza");
    click(button("Torna a «Equazione fratta»", sheet() as HTMLElement));
    expect(title()).toBe("Equazione fratta");
    click(button("Chiudi", sheet() as HTMLElement));
    expect(sheet()).toBeNull();
  });

  it("sul retro di una flashcard", () => {
    show({ kind: "flashcards", title: "Prova", cards: ["V1.M06.D01"] });
    click(button("Mostra il retro"));
    const word = root.querySelector<HTMLElement>(".flashcard-back [data-ref]");
    click(word);
    expect(title()).toBe(findReference(word?.dataset.ref ?? "")?.name);
  });

  it("nella soluzione di un esercizio", () => {
    show({ kind: "practice", key: "prova", plan: { title: "Prova", items: [{ generator: "V1.M11.A04.g1", level: 1 }], endless: false, context: "esercizi", lesson: null, check: null } });
    click(button("Non lo so"));
    click(root.querySelector<HTMLElement>("main [data-ref]"));
    expect(sheet()?.textContent).toMatch(/Teorema · V1\.M11\.T\d\d/);
  });

  it("un rimando a una lezione apre la lezione", () => {
    lesson("V1.M04.L07");
    const link = [...root.querySelectorAll<HTMLElement>("[data-ref]")].find((node) => /\.L\d\d$/.test(node.dataset.ref ?? ""));
    click(link);
    expect(screen.value).toEqual({ kind: "lesson", code: link?.dataset.ref });
  });
});

describe("chiudere la scheda", () => {
  it("con Esc; e il fuoco va alla scheda quando si apre, poi torna al termine", () => {
    lesson("V1.M06.L04");
    const word = root.querySelector<HTMLElement>("main [data-ref]");
    word?.focus();
    click(word);
    expect(document.activeElement).toBe(sheet());
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    });
    expect(sheet()).toBeNull();
    expect(document.activeElement).toBe(word);
  });

  it("con «indietro» del telefono: si chiude la scheda e la lezione resta", async () => {
    connectHistory();
    show({ kind: "module", code: "V1.M06" });
    lesson("V1.M06.L04");
    click(ref("V1.M06.T01"));
    expect(sheet()).not.toBeNull();
    const back = async (): Promise<void> => {
      await act(async () => {
        history.back();
        await new Promise((resolve) => setTimeout(resolve, 30));
      });
    };
    await back();
    expect(sheet()).toBeNull();
    expect(screen.value).toEqual({ kind: "lesson", code: "V1.M06.L04" });
    await back();
    expect(screen.value).toEqual({ kind: "module", code: "V1.M06" });
  });
});

describe("nessun rimando è morto", () => {
  const TARGET = /\[\[([^\]|]+)/g;
  const LESSON = /^V\d\.M\d\d\.L\d\d$/;

  it("nelle lezioni", () => {
    const dead = lessonCodes.flatMap((code) =>
      [...(lessonSource(code) ?? "").matchAll(TARGET)].map((match) => match[1] as string).filter((target) => !LESSON.test(target) && !findReference(target)?.body).map((target) => `${code}: ${target}`),
    );
    expect(dead).toEqual([]);
  });

  it("nelle soluzioni degli esercizi", () => {
    const found = new Set<string>();
    for (const generator of loadedGenerators()) {
      for (const level of generator.levels) {
        for (let seed = 0; seed < 12; seed++) {
          for (const match of JSON.stringify(generateExercise(generator, level, seed).steps).matchAll(TARGET)) found.add(match[1] as string);
        }
      }
    }
    expect(found.size).toBeGreaterThan(8);
    expect([...found].filter((target) => !LESSON.test(target) && !findReference(target)?.body)).toEqual([]);
  });
});
