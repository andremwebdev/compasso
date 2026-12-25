// @vitest-environment jsdom
// I progressi quando l'archivio del telefono si guasta (controllo generale, D08-01, 02, 03): l'app
// continua, lo dice subito, tiene in memoria quello che non è riuscita a scrivere e lo scrive appena può.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import {
  attempts, currentData, currentSection, dataLoaded, dataProblem, dataStore, days, lessonProgress, loadData, recordAttempt, recordDay, replaceAllData, saveLessonProgress, saveTodaySession,
  screen, todaySession,
} from "../../src/app/state";
import { emptyData, openIndexedDbStore, type AttemptRecord, type StoredData, type TodaySession } from "../../src/dati";
import { faultyArchive, type FaultyArchive } from "../dati/guasti";

const attempt = (id: string): AttemptRecord => ({
  id,
  at: "2026-12-20T10:00:00.000Z",
  skill: "V1.M01.A01",
  generator: "V1.M01.A01.g1",
  seed: 7,
  level: 1,
  lesson: null,
  question: null,
  outcome: "correct",
  error: null,
  distraction: false,
  hints: 0,
  millis: 1000,
  context: "esercizi",
});
const session = (phase: number): TodaySession => ({ date: "2026-12-20", minutes: 40, track: "V1", lesson: null, phase, doneInPhase: 0, startedAt: "2026-12-20T09:00:00.000Z" });

let container: HTMLElement;
let archive: FaultyArchive;
const text = (): string => container.textContent?.replace(/\s+/g, " ") ?? "";
/** Lascia finire le operazioni sull'archivio (anche il secondo tentativo dopo una riapertura). */
const settle = (): Promise<void> => act(async () => new Promise((resolve) => setTimeout(resolve, 60)));
const press = async (name: string): Promise<void> => {
  const button = [...container.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  act(() => button.click());
  await settle();
};
/** Che cosa troverebbe l'app alla prossima apertura. */
const saved = async (): Promise<StoredData> => (await openIndexedDbStore(archive.factory)).exportData();

beforeEach(async () => {
  window.scrollTo = () => undefined;
  window.localStorage.clear();
  archive = faultyArchive();
  Object.defineProperty(window, "indexedDB", { value: archive.factory, configurable: true });
  attempts.value = [];
  lessonProgress.value = {};
  days.value = [];
  todaySession.value = null;
  dataStore.value = null;
  dataProblem.value = null;
  dataLoaded.value = false;
  currentSection.value = "tu";
  screen.value = { kind: "home" };
  container = document.createElement("div");
  document.body.append(container);
  await loadData();
  act(() => render(h(App, {}), container));
  await settle();
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  dataStore.value = null;
  dataProblem.value = null;
});

describe("archivio chiuso dal telefono mentre l'app è aperta", () => {
  it("la risposta si salva lo stesso, senza avvisi", async () => {
    archive.closeConnections();
    recordAttempt(attempt("a"));
    await settle();
    expect(container.querySelector("[role=alert]")).toBeNull();
    expect((await saved()).attempts.map((item) => item.id)).toEqual(["a"]);
  });

  it("se non si riapre: il tocco non si ferma, l'avviso compare subito, «Riprova» salva tutto", async () => {
    archive.closeConnections();
    archive.failOpenings(100);
    expect(() => recordAttempt(attempt("a"))).not.toThrow();
    recordAttempt(attempt("b"));
    recordDay({ date: "2026-12-20", minutes: 40, track: "V1", completedAt: "2026-12-20T10:05:00.000Z" });
    await settle();
    expect(attempts.value).toHaveLength(2);
    expect(container.querySelector("[role=alert]")?.textContent).toContain("Non riesco a salvare");
    // Il backup esportato adesso contiene anche quello che l'archivio non ha.
    expect((await currentData()).attempts).toHaveLength(2);
    await press("Riprova");
    expect(container.querySelector("[role=alert]")).not.toBeNull();
    archive.failOpenings(0);
    await press("Riprova");
    expect(container.querySelector("[role=alert]")).toBeNull();
    expect((await saved()).attempts.map((item) => item.id)).toEqual(["a", "b"]);
    expect((await saved()).days).toHaveLength(1);
  });
});

describe("memoria del telefono piena", () => {
  it("lo dice; quando lo spazio torna, la risposta dopo salva anche quelle rimaste indietro", async () => {
    archive.setFull(true);
    for (const id of ["a", "b", "c"]) recordAttempt(attempt(id));
    saveLessonProgress({ code: "V1.M01.L01", reached: 3, completed: true, startedAt: "2026-12-20T09:00:00.000Z", updatedAt: "2026-12-20T09:30:00.000Z", completedAt: "2026-12-20T09:30:00.000Z" });
    await settle();
    expect(text()).toContain("Lo spazio del dispositivo è finito");
    expect((await saved()).attempts).toEqual([]);
    archive.setFull(false);
    recordAttempt(attempt("d"));
    await settle();
    await settle();
    expect(container.querySelector("[role=alert]")).toBeNull();
    const after = await saved();
    expect(after.attempts.map((item) => item.id).sort()).toEqual(["a", "b", "c", "d"]);
    expect(after.lessons).toHaveLength(1);
  });

  it("una scrittura rimasta indietro non copre quella fatta dopo", async () => {
    archive.setFull(true);
    saveTodaySession(session(1));
    await settle();
    archive.setFull(false);
    saveTodaySession(session(3));
    await settle();
    await settle();
    expect((await saved()).session?.phase).toBe(3);
  });
});

describe("archivio che non si apre all'avvio", () => {
  it("dice che i progressi ci sono ancora, non lascia importare sopra, e riaperto unisce quello fatto nel frattempo", async () => {
    recordAttempt(attempt("a"));
    await settle();
    archive.closeConnections();
    archive.failOpenings(100);
    // La volta dopo: l'app riparte da zero e l'archivio non si apre.
    dataStore.value = null;
    attempts.value = [];
    await act(async () => loadData());
    expect(container.querySelector("[role=alert]")?.textContent).toContain("I tuoi progressi ci sono ancora");
    recordAttempt(attempt("b"));
    await settle();
    await expect(replaceAllData(emptyData())).rejects.toThrow();
    expect(attempts.value.map((item) => item.id)).toEqual(["b"]);

    archive.failOpenings(0);
    await press("Riprova");
    expect(container.querySelector("[role=alert]")).toBeNull();
    expect(attempts.value.map((item) => item.id).sort()).toEqual(["a", "b"]);
    expect((await saved()).attempts.map((item) => item.id).sort()).toEqual(["a", "b"]);
  }, 20_000);
});
