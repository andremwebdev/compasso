// @vitest-environment jsdom
// Il segno sulle formule e sulle tabelle più larghe dello schermo (docs/controllo, D08-11): c'è quando qualcosa resta fuori,
// dice quanta parte si vede e da che punto, e in fondo smette di dire «continua». L'aspetto è in styles.css; il giro di tutte
// le lezioni in un browser vero è in scripts/controllo-08-prove.mjs.

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RichText } from "../../src/app/componenti/RichText";
import { markOverflow } from "../../src/app/testo/overflow";

/** Un riquadro largo `clientWidth` con un contenuto largo `scrollWidth`: jsdom non disegna, le misure si danno a mano. */
function sized(element: HTMLElement, clientWidth: number, scrollWidth: number, scrollLeft = 0): HTMLElement {
  for (const [name, value] of Object.entries({ clientWidth, scrollWidth, scrollLeft })) Object.defineProperty(element, name, { value, configurable: true });
  return element;
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

describe("formule più larghe dello schermo", () => {
  it("una formula che ci sta non ha nessun segno", () => {
    expect(sized(document.createElement("div"), 380, 380).dataset.overflow).toBeUndefined();
    const almost = sized(document.createElement("div"), 380, 383);
    markOverflow(almost);
    expect(almost.dataset.overflow).toBeUndefined();
  });

  it("una formula che continua lo dice, e scorrendo la barra si sposta fino in fondo", () => {
    const formula = sized(document.createElement("div"), 380, 760);
    markOverflow(formula);
    expect(formula.dataset.overflow).toBe("more");
    expect([formula.style.getPropertyValue("--shown"), formula.style.getPropertyValue("--from")]).toEqual(["0.5", "0"]);
    markOverflow(sized(formula, 380, 760, 190));
    expect([formula.dataset.overflow, formula.style.getPropertyValue("--from")]).toEqual(["more", "0.5"]);
    markOverflow(sized(formula, 380, 760, 380));
    expect([formula.dataset.overflow, formula.style.getPropertyValue("--from")]).toEqual(["end", "1"]);
    // Girato il telefono ci sta tutta: il segno se ne va.
    markOverflow(sized(formula, 760, 760));
    expect(formula.dataset.overflow).toBeUndefined();
  });

  it("in un testo si guardano le formule al centro e le tabelle, e basta", () => {
    const watched: string[] = [];
    vi.stubGlobal("ResizeObserver", class {
      observe(element: Element): void {
        watched.push(element.tagName === "TABLE" ? "tabella" : element.className);
      }
      disconnect(): void {
        watched.push("fine");
      }
    });
    const container = document.createElement("div");
    document.body.append(container);
    act(() => render(h(RichText, { text: "Prima $x = 1$ e poi\n\n$$x = \\frac{1}{2}$$\n\n| a | b |\n| - | - |\n| 1 | 2 |\n" }), container));
    expect(watched.filter((name) => name.includes("formula") || name === "tabella")).toEqual(["formula formula-display", "tabella"]);
    act(() => render(null, container));
    expect(watched.at(-1)).toBe("fine");
  });
});
