// @vitest-environment jsdom
// La sessione di Oggi e il passare dei giorni (controllo generale, D08-04 e D08-07): la sessione che passa
// la mezzanotte si finisce e vale per il giorno in cui è cominciata; l'app lasciata aperta fino al giorno
// dopo comincia la sessione giusta.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { connectDay, currentSection, dataLoaded, days, lessonProgress, screen, todaySession } from "../../src/app/state";
import type { LessonProgress } from "../../src/dati";

const at = (when: string): Date => new Date(`2027-01-${when}:00`);
const lesson: LessonProgress = {
  code: "V1.M01.L01",
  reached: 99,
  completed: true,
  startedAt: at("11T10:00").toISOString(),
  updatedAt: at("11T10:20").toISOString(),
  completedAt: at("11T10:20").toISOString(),
};

let container: HTMLElement;
const text = (): string => container.textContent?.replace(/\s+/g, " ") ?? "";
function press(name: string): void {
  const button = [...container.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}» in: ${text().slice(0, 200)}`);
  act(() => button.click());
}

connectDay();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  window.scrollTo = () => undefined;
  dataLoaded.value = true;
  days.value = [];
  todaySession.value = null;
  lessonProgress.value = { "V1.M01.L01": lesson };
  currentSection.value = "oggi";
  screen.value = { kind: "home" };
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  todaySession.value = null;
  days.value = [];
  lessonProgress.value = {};
  vi.useRealTimers();
});

const mount = (): void => {
  act(() => render(h(App, {}), container));
};

describe("la sessione che passa la mezzanotte", () => {
  it("continua, si completa, e conta per il giorno in cui è cominciata", () => {
    vi.setSystemTime(at("12T23:50"));
    mount();
    press("Inizia la sessione");
    vi.setSystemTime(at("13T00:05"));
    for (let i = 0; i < 4 && !text().includes("Sessione completata"); i += 1) press("Salta questa fase");
    expect(text()).toContain("Sessione completata");
    expect(days.value.map((day) => day.date)).toEqual(["2027-01-12"]);
    // La giornata nuova è lì che aspetta: niente obbligo di aspettare la mattina.
    press("Comincia la sessione di oggi");
    expect(text()).toContain("Quanto tempo hai oggi?");
    press("Inizia la sessione");
    expect(todaySession.value?.date).toBe("2027-01-13");
  });

  it("chiusa e riaperta poco dopo la mezzanotte si riprende; la mattina dopo è una giornata nuova", () => {
    vi.setSystemTime(at("12T22:30"));
    mount();
    press("Inizia la sessione");
    press("Esci e riprendi dopo");
    vi.setSystemTime(at("13T00:40"));
    act(() => render(null, container));
    mount();
    press("Riprendi la sessione");
    expect(todaySession.value?.date).toBe("2027-01-12");
    press("Esci e riprendi dopo");
    vi.setSystemTime(at("13T08:00"));
    act(() => render(null, container));
    mount();
    expect(text()).toContain("Quanto tempo hai oggi?");
    expect(days.value).toEqual([]);
  });
});

describe("l'app lasciata aperta fino al giorno dopo", () => {
  it("«Inizia la sessione» comincia quella di oggi, non di ieri", () => {
    vi.setSystemTime(at("12T22:00"));
    mount();
    vi.setSystemTime(at("13T08:00"));
    press("Inizia la sessione");
    expect(todaySession.value?.date).toBe("2027-01-13");
    expect(text()).not.toContain("Quanto tempo hai oggi?");
  });

  it("tornando in primo piano la mattina, la sessione finita ieri lascia il posto a quella nuova", () => {
    vi.setSystemTime(at("12T21:00"));
    mount();
    press("Inizia la sessione");
    for (let i = 0; i < 4 && !text().includes("Sessione completata"); i += 1) press("Salta questa fase");
    expect(days.value.map((day) => day.date)).toEqual(["2027-01-12"]);
    vi.setSystemTime(at("13T08:00"));
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(text()).toContain("Quanto tempo hai oggi?");
    expect(text()).toContain("Serie in corso: 1");
  });
});
