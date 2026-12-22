// @vitest-environment jsdom
// La simulazione del TOL nelle schermate, nei casi che la prova intera in Chrome (test/build.test.ts) non
// percorre: abbandono, tempo finito ad app chiusa, consegna ripetuta, prova che non si può più riprendere.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../../src/app/App";
import { composeExam } from "../../src/app/simulazione/compose";
import { examAttempts, newExam } from "../../src/app/simulazione/session";
import { attempts, currentSection, dataLoaded, examSession, screen } from "../../src/app/state";
import type { ExamSession } from "../../src/dati";
import { generateExercise } from "../../src/esercizi";
import { findGenerator, generatorInfos } from "../../src/generatori";

const minutes = (n: number): number => n * 60_000;
const picks = composeExam(5, { infos: generatorInfos, find: findGenerator });
/** Una prova cominciata da `ago` minuti, con la prima domanda giusta e la seconda aperta senza risposta. */
function started(ago: number): ExamSession {
  const exam = newExam("vista", Date.now() - minutes(ago), picks);
  return { ...exam, current: 1, questions: exam.questions.map((question, index) => (index === 0 ? { ...question, choice: 0, millis: 5000 } : question)) };
}

let container: HTMLElement;
const text = (): string => container.textContent?.replace(/\s+/g, " ") ?? "";
function press(name: string): void {
  const button = [...container.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  act(() => button.click());
}

beforeEach(() => {
  window.scrollTo = () => undefined;
  attempts.value = [];
  dataLoaded.value = true;
  currentSection.value = "test";
  screen.value = { kind: "home" };
  container = document.createElement("div");
  document.body.append(container);
});

afterEach(() => {
  act(() => render(null, container));
  container.remove();
  examSession.value = null;
  vi.restoreAllMocks();
});

const mount = (): void => {
  act(() => render(h(App, {}), container));
};

describe("simulazione nelle schermate", () => {
  it("si abbandona solo dopo una conferma, e nel registro non resta niente", () => {
    examSession.value = started(10);
    mount();
    expect(text()).toContain("Risposte date: 1 su 25.");
    press("Abbandona");
    press("No, resta");
    expect(examSession.value).not.toBeNull();
    press("Abbandona");
    press("Sì, abbandona");
    expect(examSession.value).toBeNull();
    expect(attempts.value).toEqual([]);
    expect(text()).toContain("Comincia la simulazione");
  });

  it("tempo finito ad app chiusa: si apre l'esito con le risposte date prima", () => {
    examSession.value = started(300);
    mount();
    expect(text()).toContain("Tempo finito");
    press("Vedi il risultato");
    expect(screen.value).toEqual({ kind: "exam-result", id: "vista" });
    expect(examSession.value).toBeNull();
    expect(attempts.value).toHaveLength(25);
    expect(container.querySelector(".exam-points")?.textContent).toBe("1");
    // La seconda era aperta, le altre 23 mai.
    expect(text()).toContain("23 domande non sono mai state aperte");
    expect(Date.parse(attempts.value[0]!.at)).toBeLessThan(Date.now() - minutes(200));
  });

  it("se l'app si era chiusa durante la consegna, riconsegnare non crea doppioni", () => {
    const exam = started(300);
    examSession.value = exam;
    attempts.value = examAttempts(exam, (q) => generateExercise(findGenerator(q.generator)!, q.level, q.seed), Date.now()).slice(0, 7);
    mount();
    press("Vedi il risultato");
    expect(attempts.value).toHaveLength(25);
    expect(new Set(attempts.value.map((attempt) => attempt.id)).size).toBe(25);
  });

  it("nelle altre sezioni un avviso ricorda la prova in corso e la riapre alla stessa domanda", () => {
    examSession.value = started(10);
    currentSection.value = "tu";
    mount();
    expect(text()).toContain("Simulazione in corso");
    press("Riprendi");
    expect(currentSection.value).toBe("test");
    expect(container.querySelector(".exam-bar h1")?.textContent).toBe("Domanda 2 di 25");
    expect(container.querySelector(".tab-bar")).toBeNull();
  });

  it("un quesito che non c'è più non blocca l'app: lo dice", () => {
    const exam = started(10);
    examSession.value = { ...exam, questions: exam.questions.map((q, index) => (index === 3 ? { ...q, generator: "V1.M01.A99.g1" } : q)) };
    screen.value = { kind: "exam" };
    mount();
    expect(text()).toContain("non si può riprendere");
    expect(attempts.value).toEqual([]);
  });
});
