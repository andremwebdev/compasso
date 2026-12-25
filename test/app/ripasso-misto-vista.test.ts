// @vitest-environment jsdom
// Il ripasso misto e il livello 5 «sfida» con i moduli veri (difetto DA-02, trovato da Andrea): a un livello che
// ha un modulo solo basta quel modulo, i moduli senza il livello non si vedono, e il livello 5 si trova anche
// da «Scegli l'argomento».

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Esercizi } from "../../src/app/schermate/Esercizi";
import { attempts, dataLoaded, lessonProgress, screen, type PracticeItem } from "../../src/app/state";
import { findGeneratorInfo, generatorInfos } from "../../src/generatori";

let root: HTMLElement;
beforeEach(() => {
  attempts.value = [];
  lessonProgress.value = {};
  dataLoaded.value = true;
  screen.value = { kind: "home" };
  root = document.createElement("div");
  document.body.append(root);
  act(() => render(h(Esercizi, {}), root));
});
afterEach(() => {
  act(() => render(null, root));
  root.remove();
});

const button = (within: Element, name: string): HTMLButtonElement => {
  const found = [...within.querySelectorAll("button")].find((node) => node.textContent?.trim() === name);
  if (!found) throw new Error(`manca il pulsante «${name}»`);
  return found;
};
const click = (node: HTMLElement): void => {
  act(() => node.click());
};
const difficulty = (label: string): HTMLElement => root.querySelector(`[role="radiogroup"][aria-label="${label}"]`) as HTMLElement;
const rows = (): string[] => [...root.querySelectorAll(".check-row .muted-inline")].map((node) => node.textContent ?? "");
const row = (code: string): HTMLInputElement => {
  const found = [...root.querySelectorAll(".check-row")].find((node) => node.textContent?.includes(code))?.querySelector("input");
  if (!found) throw new Error(`manca il modulo ${code}`);
  return found;
};
const planItems = (): readonly PracticeItem[] => (screen.value.kind === "practice" ? screen.value.plan.items : []);
const modulesWith = (level: 4 | 5): string[] => [...new Set(generatorInfos.filter((info) => info.levels.includes(level)).map((info) => info.code.slice(0, 6)))].sort();

describe("ripasso misto", () => {
  it("con «5 · sfida» basta «Verso il TOL», l'unico modulo che ce l'ha: gli altri non si vedono", () => {
    expect(modulesWith(5)).toEqual(["V1.M15"]);
    click(button(difficulty("Difficoltà del ripasso misto"), "5 · sfida"));
    expect(rows()).toEqual([]);
    expect(root.textContent).toContain("Il livello 5 · sfida c'è solo in «Verso il TOL: esercizi composti»: basta questo modulo.");
    expect(root.textContent).not.toContain("Scegli almeno due moduli.");
    const start = button(root, "Inizia il ripasso misto");
    expect(start.disabled).toBe(false);
    click(start);
    expect(planItems()).toHaveLength(10);
    expect(planItems().every((item) => item.level === 5 && findGeneratorInfo(item.generator)?.levels.includes(5))).toBe(true);
  });

  it("i moduli scelti prima tornano quando si torna a una difficoltà che hanno", () => {
    click(row("V1.M01"));
    click(row("V1.M02"));
    click(button(difficulty("Difficoltà del ripasso misto"), "5 · sfida"));
    click(button(difficulty("Difficoltà del ripasso misto"), "Automatica"));
    expect([row("V1.M01").checked, row("V1.M02").checked, row("V1.M15").checked]).toEqual([true, true, false]);
    expect(button(root, "Inizia il ripasso misto").disabled).toBe(false);
  });

  it("con «4 · TOL», che hanno in tanti, ne servono ancora due", () => {
    expect(modulesWith(4).length).toBeGreaterThan(10);
    click(button(difficulty("Difficoltà del ripasso misto"), "4 · TOL"));
    expect(rows()).toEqual(modulesWith(4));
    click(row("V1.M06"));
    expect(root.textContent).toContain("Scegli almeno due moduli.");
    expect(button(root, "Inizia il ripasso misto").disabled).toBe(true);
    click(row("V1.M08"));
    expect(button(root, "Inizia il ripasso misto").disabled).toBe(false);
  });
});

describe("«Scegli l'argomento»", () => {
  it("dice dove sta il livello 5 e ci porta", () => {
    expect([...difficulty("Difficoltà").querySelectorAll("button")].map((node) => node.textContent)).not.toContain("5 · sfida");
    expect(root.textContent).toContain("Il livello 5 · sfida c'è solo in «Verso il TOL: esercizi composti»");
    click(button(root, "Passa a questo modulo"));
    expect((root.querySelector("#scelta-modulo") as HTMLSelectElement).value).toBe("V1.M15");
    expect(difficulty("Difficoltà").querySelector('[aria-checked="true"]')?.textContent).toBe("5 · sfida");
    click(button(root, "Inizia"));
    expect(planItems().every((item) => item.level === 5)).toBe(true);
  });
});
