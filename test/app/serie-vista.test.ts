// @vitest-environment jsdom
// La serie di esercizi lasciata a metà (difetto trovato da Andrea, DA-01): toccando un'altra sezione,
// tornando indietro o chiudendo l'app non si perde. Si riprende dallo stesso esercizio.

import { IDBFactory } from "fake-indexeddb";
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { attempts, checks, currentSection, dataLoaded, dataProblem, dataStore, loadData, open, screen, seriesSession, type PracticePlan } from "../../src/app/state";
import { generatorInfos } from "../../src/generatori";
import { openIndexedDbStore } from "../../src/dati";

let container: HTMLElement;
const text = (): string => container.textContent?.replace(/\s+/g, " ") ?? "";
const prompt = (): string => container.querySelector(".exercise-prompt")?.textContent ?? "";
const settle = (): Promise<void> => act(async () => new Promise((resolve) => setTimeout(resolve, 40)));
const buttons = (): HTMLButtonElement[] => [...container.querySelectorAll("button")];
function press(name: string): void {
  const button = buttons().find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}» in: ${text().slice(0, 300)}`);
  act(() => button.click());
}
const mount = (): void => {
  act(() => render(h(App, {}), container));
};

const plan: PracticePlan = {
  title: "Prova",
  items: ["V1.M02.A01.g1", "V1.M04.A02.g1", "V1.M05.A02.g1", "V1.M06.A01.g1"].map((generator) => ({ generator: generator as "V1.M02.A01.g1", level: 2 })),
  endless: false,
  context: "esercizi",
  lesson: null,
  check: null,
};
/** Ogni serie ha la sua chiave, come nell'app. */
let started = 0;
const start = (next: PracticePlan = plan): void => {
  started += 1;
  act(() => open({ kind: "practice", plan: next, key: `serie-${started}` }, "esercizi"));
};

beforeEach(async () => {
  window.scrollTo = () => undefined;
  window.localStorage.clear();
  Object.defineProperty(window, "indexedDB", { value: new IDBFactory(), configurable: true });
  dataStore.value = null;
  attempts.value = [];
  checks.value = [];
  seriesSession.value = null;
  currentSection.value = "esercizi";
  screen.value = { kind: "home" };
  container = document.createElement("div");
  document.body.append(container);
  await loadData();
  mount();
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  dataStore.value = null;
  dataProblem.value = null;
  dataLoaded.value = false;
  seriesSession.value = null;
});

describe("serie di esercizi lasciata a metà", () => {
  it("toccando un'altra sezione resta in corso, e si riprende dallo stesso esercizio", () => {
    start();
    press("Non lo so");
    press("Avanti");
    press("Non lo so");
    press("Avanti");
    const left = prompt();
    expect(text()).toContain("Esercizio 3 di 4");
    press("Teoria");
    press("Esercizi");
    expect(text()).toContain("Serie in corso");
    expect(text()).toContain("Prova: esercizio 3 di 4");
    press("Riprendi");
    expect(prompt()).toBe(left);
    press("Non lo so");
    press("Avanti");
    expect(text()).toContain("Esercizio 4 di 4");
  });

  it("alla fine contano anche le risposte date prima di uscire, e la serie non è più in corso", () => {
    start();
    for (let i = 0; i < 3; i += 1) {
      press("Non lo so");
      press("Avanti");
    }
    press("Oggi");
    press("Esercizi");
    press("Riprendi");
    press("Non lo so");
    press("Fine della serie");
    expect(text()).toContain("Risposte giuste: 0 su 4");
    expect(attempts.value).toHaveLength(4);
    press("Esercizi");
    expect(text()).not.toContain("Serie in corso");
  });

  it("anche quello che si stava scrivendo resta lì", () => {
    start();
    const input = (): HTMLInputElement => container.querySelector<HTMLInputElement>(".exercise input[type=text], .exercise input:not([type])")!;
    act(() => {
      input().value = "12+3";
      input().dispatchEvent(new Event("input", { bubbles: true }));
    });
    press("Indizio 1 di 2");
    press("Tu");
    press("Esercizi");
    press("Riprendi");
    expect(input().value).toBe("12+3");
    expect(buttons().some((node) => node.textContent?.trim() === "Indizio 2 di 2")).toBe(true);
  });

  it("se si esce dopo aver risposto si riprende dal successivo; il tasto indietro del telefono fa lo stesso", () => {
    start();
    const practice = screen.value;
    press("Non lo so");
    press("Teoria");
    act(() => void (screen.value = practice));
    expect(text()).toContain("Esercizio 2 di 4");
    expect(attempts.value).toHaveLength(1);
  });

  it("chiusa e riaperta l'app, la serie è ancora lì", async () => {
    start();
    press("Non lo so");
    press("Avanti");
    const left = prompt();
    await settle();
    // L'app riparte da zero: tornano solo i dati dell'archivio.
    act(() => render(null, container));
    dataStore.value = null;
    attempts.value = [];
    seriesSession.value = null;
    screen.value = { kind: "home" };
    await loadData();
    mount();
    press("Riprendi");
    expect(prompt()).toBe(left);
    expect(text()).toContain("Esercizio 2 di 4");
  });

  it("«Chiudi la serie» la toglie; il controllo «Lo so già» ripreso conta tutte le risposte", async () => {
    start();
    press("Esercizi");
    press("Chiudi la serie");
    expect(text()).not.toContain("Serie in corso");
    await settle();
    expect((await (await openIndexedDbStore(window.indexedDB)).exportData()).series).toBeNull();
    start({ ...plan, title: "Lo so già", context: "controllo", check: "V1.M02" });
    press("Non lo so");
    press("Avanti");
    press("Oggi");
    press("Esercizi");
    press("Riprendi");
    for (const name of ["Avanti", "Avanti", "Fine della serie"]) {
      press("Non lo so");
      press(name);
    }
    expect(checks.value).toHaveLength(1);
    expect(checks.value[0]?.failed).toHaveLength(4);
  });

  it("una serie salvata con un generatore che non c'è più non blocca niente: sparisce", () => {
    const known = new Set<string>(generatorInfos.map((info) => info.code));
    expect(known.has("V1.M01.A99.g1")).toBe(false);
    seriesSession.value = { id: "vecchia", startedAt: "2026-12-20T10:00:00.000Z", plan: { ...plan, items: [{ generator: "V1.M01.A99.g1", level: "auto" }] }, index: 0, level: 1, seed: 3, answered: false, results: [] };
    press("Teoria");
    press("Esercizi");
    expect(text()).not.toContain("Serie in corso");
  });
});
