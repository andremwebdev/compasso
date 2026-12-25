// @vitest-environment jsdom
// Il glossario (difetto DA-03): linguette «Termini» e «Simboli», barra di ricerca, e la scheda di un simbolo.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App } from "../../src/app/App";
import { currentSection, dataLoaded, open, screen } from "../../src/app/state";

let root: HTMLElement;
beforeEach(() => {
  dataLoaded.value = true;
  currentSection.value = "teoria";
  screen.value = { kind: "home" };
  root = document.createElement("div");
  document.body.append(root);
  act(() => render(h(App, {}), root));
  act(() => open({ kind: "glossary" }));
});
afterEach(() => {
  type("");
  act(() => render(null, root));
  root.remove();
});

const search = (): HTMLInputElement => root.querySelector('input[type="search"]') as HTMLInputElement;
const type = (text: string): void => {
  const field = search();
  if (!field) return;
  act(() => {
    field.value = text;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const rows = (): HTMLElement[] => [...root.querySelectorAll<HTMLElement>("main .list-row")];
const click = (node: HTMLElement | undefined): void => {
  if (!node) throw new Error("non c'è niente da toccare");
  act(() => node.click());
};
const tab = (name: string): HTMLElement | undefined => [...root.querySelectorAll<HTMLElement>('[role="tab"]')].find((node) => node.textContent === name);
const sheet = (): HTMLElement | null => root.querySelector<HTMLElement>('[role="dialog"]');

describe("glossario", () => {
  it("la linguetta «Simboli» elenca i simboli per argomento; un tocco apre la spiegazione", () => {
    click(tab("Simboli"));
    expect([...root.querySelectorAll("main .group-title")].map((node) => node.textContent)).toContain("Insiemi");
    const union = rows().find((row) => row.textContent?.includes("Unione"));
    expect(union?.querySelector(".katex")).not.toBeNull();
    click(union);
    expect(sheet()?.textContent).toContain("Simbolo · V1.M01.L02");
    expect(sheet()?.textContent).toContain("si legge");
    // Dalla scheda del simbolo si passa alla definizione completa.
    click(sheet()?.querySelector<HTMLElement>('[data-ref="unione"]') ?? undefined);
    expect(sheet()?.querySelector("h2")?.textContent).toBe("Unione");
    expect(sheet()?.textContent).toContain("Glossario · V1.M01.L02");
    click(tab("Termini"));
  });

  it("un simbolo di un volume non scritto lo dice e non offre una lezione", () => {
    type("integrale");
    click(rows().find((row) => row.textContent?.includes("Integrale")));
    expect(sheet()?.textContent).toContain("Simbolo · si studia nel Volume 2");
    expect(sheet()?.textContent).not.toContain("Apri la lezione");
  });

  it("la ricerca cerca insieme tra simboli, termini e teoremi, da qualunque linguetta", () => {
    const all = rows().length;
    expect(all).toBeGreaterThan(290);
    type("intersezione");
    expect(rows().length).toBeLessThan(10);
    expect([...root.querySelectorAll("main .group-title")].map((node) => node.textContent)).toEqual(expect.arrayContaining(["Simboli", "Termini"]));
    expect(root.querySelector('[role="tab"]')).toBeNull();
    type("pitagora");
    expect([...root.querySelectorAll("main .group-title")].map((node) => node.textContent)).toEqual(["Teoremi"]);
    type("");
    expect(rows()).toHaveLength(all);
  });

  it("se non trova niente lo dice", () => {
    type("zzz");
    expect(rows()).toHaveLength(0);
    expect(root.querySelector('main [role="status"]')?.textContent).toContain("Niente per «zzz»");
  });

  it("tornando al glossario la ricerca c'è ancora", () => {
    type("parabola");
    const found = rows().length;
    click(rows()[0]);
    click([...(sheet()?.querySelectorAll("button") ?? [])].find((node) => node.textContent === "Apri la lezione"));
    act(() => open({ kind: "glossary" }));
    expect(search().value).toBe("parabola");
    expect(rows()).toHaveLength(found);
  });
});
