// @vitest-environment jsdom
// Le dimostrazioni complete da rileggere (difetto DA-05): una sezione in Teoria, sotto il glossario, con tutti i
// teoremi dimostrati; ogni dimostrazione con enunciato, passaggi e giustificazioni.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { allProofs } from "../../src/app/ripasso/cards";
import { attempts, currentSection, dataLoaded, open, screen, type Screen } from "../../src/app/state";

let root: HTMLElement;
beforeEach(() => {
  attempts.value = [];
  dataLoaded.value = true;
  currentSection.value = "teoria";
  screen.value = { kind: "home" };
  root = document.createElement("div");
  document.body.append(root);
  act(() => render(h(App, {}), root));
});
afterEach(() => {
  act(() => render(null, root));
  root.remove();
});

const click = (node: HTMLElement | null | undefined): void => {
  if (!node) throw new Error("non c'è niente da toccare");
  act(() => node.click());
};
const button = (text: string, within: Element = root): HTMLElement | undefined => [...within.querySelectorAll<HTMLElement>("button")].find((node) => node.textContent?.includes(text));
const show = (next: Screen): void => {
  act(() => open(next));
};
const rows = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>("main .list-row")];
const proofs = allProofs();

describe("le dimostrazioni complete", () => {
  it("in Teoria c'è una scheda, sotto il glossario, con tutti i teoremi dimostrati divisi per modulo", () => {
    const cards = [...root.querySelectorAll<HTMLElement>("main .card-link")].map((card) => card.querySelector(".eyebrow")?.textContent);
    expect(cards.slice(-2)).toEqual(["Glossario", "Dimostrazioni"]);
    click([...root.querySelectorAll<HTMLElement>("main .card-link")].at(-1));
    expect(screen.value).toEqual({ kind: "proofs" });
    expect(proofs.length).toBeGreaterThan(60);
    expect(rows()).toHaveLength(proofs.length);
    expect([...root.querySelectorAll("main .group-title")].map((node) => node.textContent)).toContain("Geometria euclidea");
  });

  it("si cerca una dimostrazione dal nome del teorema", () => {
    show({ kind: "proofs" });
    const field = root.querySelector('input[type="search"]') as HTMLInputElement;
    const type = (text: string): void => {
      act(() => {
        field.value = text;
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
    };
    type("pitagora");
    expect(rows()).toHaveLength(1);
    click(rows()[0]);
    expect(root.querySelector("main h1")?.textContent).toMatch(/Pitagora/);
    show({ kind: "proofs" });
    type("");
    expect(rows()).toHaveLength(proofs.length);
  });

  it("ogni dimostrazione ha l'enunciato e tutti i passaggi in ordine, ciascuno con il suo perché", () => {
    for (const proof of proofs) {
      show({ kind: "proof-text", theorem: proof.theorem });
      expect(root.querySelector("main h1")?.textContent, proof.theorem).toBe(proof.name);
      expect(root.querySelector(".box-theorem .rich"), proof.theorem).not.toBeNull();
      const steps = [...root.querySelectorAll(".box-proof ol.steps > li")];
      expect(steps, proof.theorem).toHaveLength(proof.steps.length);
      for (const step of steps) expect(step.querySelector(".proof-reason")?.textContent?.trim(), proof.theorem).toBeTruthy();
      expect(root.innerHTML, proof.theorem).not.toContain("katex-error");
    }
  });

  it("da lì si va agli esercizi sulla stessa dimostrazione e alla lezione; leggere non registra tentativi", () => {
    const proof = proofs.find((entry) => entry.theorem === "V1.M06.T01") ?? proofs[0]!;
    show({ kind: "proof-text", theorem: proof.theorem });
    click(button("Allenati su questa dimostrazione"));
    expect(screen.value).toEqual({ kind: "proof", lesson: proof.lesson, theorem: proof.theorem });
    expect(currentSection.value).toBe("esercizi");
    click(button("Leggila completa"));
    expect(screen.value).toEqual({ kind: "proof-text", theorem: proof.theorem });
    click(button("Apri la lezione"));
    expect(screen.value).toEqual({ kind: "lesson", code: proof.lesson });
    expect(attempts.value).toHaveLength(0);
  });

  it("la scheda di un teorema dimostrato porta alla sua dimostrazione", () => {
    show({ kind: "proof-text", theorem: "V1.M11.T08" });
    click(root.querySelector<HTMLElement>('main [data-ref^="V1.M11.T"]'));
    const target = root.querySelector<HTMLElement>('[role="dialog"] .eyebrow')?.textContent?.split(" · ")[1];
    click(button("Leggi la dimostrazione", root.querySelector('[role="dialog"]') as HTMLElement));
    expect(screen.value).toEqual({ kind: "proof-text", theorem: target });
    expect(root.querySelector('[role="dialog"]')).toBeNull();
  });
});
