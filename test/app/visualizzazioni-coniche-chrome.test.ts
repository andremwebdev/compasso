// VIS.coniche-parametri come la usa Andrea: le lezioni vere che la inseriscono (V1.M12.L06, solo la
// parabola; poi V1.M12.L08, le quattro coniche a partire dall'iperbole), in Chrome senza finestra,
// schermo da telefono con il tocco, nei due temi, a 414 px (iPhone XR) e a 320 px, senza rete. Si
// cambia un coefficiente della parabola con il cursore, si passa all'ellisse e se ne trascina col dito
// un vertice; si controlla che equazioni ed elementi si aggiornino, che le aree di tocco siano grandi
// abbastanza, che il disegno stia nello schermo e prenda i colori dal tema.
// Con COMPASSO_FOTO=cartella le fotografie finiscono lì.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Chrome, findChrome, type ChromePage } from "../chrome";
import { previewPage } from "./anteprima/pagina";

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Il JavaScript che trova la visualizzazione numero `index` della pagina (0 = la prima). */
const visAt = (index: number) => `document.querySelectorAll(".vis")[${index}]`;

/** Il rettangolo del primo elemento che corrisponde al selettore dentro la visualizzazione `index`. */
const box = (page: ChromePage, index: number, selector: string): Promise<Box> =>
  page.evaluate<Box>(
    `(() => { const r = ${visAt(index)}.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
  );

/** Il LaTeX della prima formula che corrisponde al selettore dentro la visualizzazione `index` ("" se manca). */
const latex = (page: ChromePage, index: number, selector: string): Promise<string> =>
  page.evaluate<string>(`${visAt(index)}.querySelector(${JSON.stringify(selector)} + " annotation")?.textContent ?? ""`);

/** Il testo del primo elemento che corrisponde al selettore dentro la visualizzazione `index`. */
const text = (page: ChromePage, index: number, selector: string): Promise<string> =>
  page.evaluate<string>(`${visAt(index)}.querySelector(${JSON.stringify(selector)})?.textContent ?? ""`);

/** Trascina col dito da (x, y) di (dx, dy) pixel, a piccoli passi. */
async function drag(page: ChromePage, x: number, y: number, dx: number, dy: number): Promise<void> {
  await page.touch("start", x, y);
  for (let step = 1; step <= 8; step++) {
    await page.touch("move", x + (dx * step) / 8, y + (dy * step) / 8);
    await pause(20);
  }
  await page.touch("end", x + dx, y + dy);
  await pause(80);
}

/** Trascina col dito il centro della maniglia (il suo segno visibile) e controlla che la pagina non scorra. */
async function dragHandle(page: ChromePage, index: number, selector: string, dx: number, dy: number): Promise<void> {
  await page.evaluate(`${visAt(index)}.querySelector(${JSON.stringify(selector)}).scrollIntoView({ block: "center", behavior: "instant" })`);
  await pause(60);
  const scrollBefore = await page.evaluate<number>("scrollY");
  const grip = await box(page, index, selector);
  await drag(page, grip.x + grip.width / 2, grip.y + grip.height / 2, dx, dy);
  expect(await page.evaluate<number>("scrollY"), "la pagina non scorre mentre si trascina").toBe(scrollBefore);
}

/** Il colore calcolato di una variabile del tema, nella stessa forma di getComputedStyle. */
const themeColor = (name: string) =>
  `(() => { const probe = document.createElement("i"); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim(); document.body.append(probe); const out = getComputedStyle(probe).color; probe.remove(); return out; })()`;

/** I blocchi della pagina, nell'ordine: lezione e numero di coniche tra cui scegliere. */
const BLOCKS = [
  { lesson: "V1.M12.L06", conics: 1 },
  { lesson: "V1.M12.L08", conics: 4 },
] as const;

describe("VIS.coniche-parametri in Chrome (lezioni di V1.M12)", () => {
  const executable = findChrome();
  if (!executable && process.env.CI) throw new Error("Chrome non trovato: imposta CHROME_PATH");
  const maybe = executable ? it : it.skip;
  if (!executable) console.warn("Chrome non trovato (CHROME_PATH): prova delle visualizzazioni saltata in locale.");

  let chrome: Chrome | null = null;
  let folder = "";
  let url = "";

  beforeAll(async () => {
    folder = mkdtempSync(path.join(tmpdir(), "compasso-vis-coniche-"));
    const file = path.join(folder, "prova.html");
    writeFileSync(file, await previewPage("test/app/anteprima/visualizzazioni-coniche.tsx"));
    url = pathToFileURL(file).href;
    if (executable) chrome = await Chrome.launch(executable);
  }, 60_000);

  afterAll(async () => {
    await chrome?.close();
    rmSync(folder, { recursive: true, force: true });
  });

  const cases = [414, 320].flatMap((width) => (["light", "dark"] as const).map((theme) => [width, theme] as const));

  maybe.each(cases)(
    "a %i px, tema %s: cursore, pulsanti e col dito, dentro lo schermo, colori dal tema",
    async (width, theme) => {
      const page = await chrome!.newPage(width, 896);
      await page.goOffline();
      await page.goto(`${url}#${theme}`);
      await pause(100);

      const layout = await page.evaluate<{
        scroll: number; visCount: number; problems: number; katexErrors: number; external: string[];
        boxes: { base: Box; over: Box; box: Box }[]; grips: number[]; buttons: number[]; sliders: number[]; choices: number[];
      }>(`(() => {
        const rect = (node) => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
        const all = [...document.querySelectorAll(".vis")];
        return {
          scroll: document.documentElement.scrollWidth,
          visCount: all.length,
          problems: document.querySelectorAll("[role=alert]").length,
          katexErrors: document.querySelectorAll(".katex-error").length,
          external: performance.getEntriesByType("resource").map((e) => e.name).filter((name) => !name.startsWith("data:") && !name.startsWith("file:")),
          boxes: all.map((vis) => ({ base: rect(vis.querySelector(".vis-piano .grafico-disegno svg")), over: rect(vis.querySelector(".vis-sopra")), box: rect(vis) })),
          grips: [...document.querySelectorAll(".vis-presa")].map((node) => node.getBoundingClientRect().width),
          buttons: [...document.querySelectorAll(".vis-pulsante")].map((node) => node.getBoundingClientRect().height),
          sliders: [...document.querySelectorAll(".vis-cursore input")].map((node) => node.getBoundingClientRect().height),
          choices: all.map((vis) => vis.querySelectorAll(".vis-coniche > .vis-scelta .vis-pulsante").length),
        };
      })()`);
      expect(layout.visCount).toBe(BLOCKS.length);
      expect(layout.problems).toBe(0);
      expect(layout.katexErrors).toBe(0);
      expect(layout.external).toEqual([]);
      expect(layout.scroll, "scorrimento orizzontale").toBeLessThanOrEqual(width);
      for (const { base, over, box: frame } of layout.boxes) {
        // Il disegno che si muove sta esattamente sopra quello di base, dentro il riquadro.
        expect(Math.abs(over.x - base.x)).toBeLessThan(0.5);
        expect(Math.abs(over.width - base.width)).toBeLessThan(0.5);
        expect(Math.abs(over.height - base.height)).toBeLessThan(0.5);
        expect(base.x + base.width).toBeLessThanOrEqual(frame.x + frame.width + 0.5);
      }
      for (const size of [...layout.grips, ...layout.buttons, ...layout.sliders]) expect(size).toBeGreaterThanOrEqual(43.5);
      // Pulsanti di scelta della conica solo dove la lezione ne lascia più di una.
      expect(layout.choices.map((count) => count > 0)).toEqual(BLOCKS.map((block) => block.conics > 1));

      // ── V1.M12.L06: la parabola dell'esempio; con a = −1 la concavità va verso il basso.
      expect(await latex(page, 0, ".vis-formula")).toBe("y = x^{2} - 4x + 3");
      expect(await page.evaluate<number>(`${visAt(0)}.querySelectorAll(".vis-linea-direttrice").length`)).toBe(1);
      const colors = await page.evaluate<{ conic: string; blue: string; focus: string; orange: string }>(`({
        conic: getComputedStyle(${visAt(0)}.querySelector(".vis-conica")).stroke, blue: ${themeColor("--blu")},
        focus: getComputedStyle(${visAt(0)}.querySelector(".vis-fuoco")).fill, orange: ${themeColor("--arancio")},
      })`);
      expect(colors.conic).toBe(colors.blue);
      expect(colors.focus).toBe(colors.orange);
      await page.evaluate(`(() => { const input = ${visAt(0)}.querySelectorAll(".vis-cursore input")[0]; input.value = "-1"; input.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await pause(50);
      expect(await latex(page, 0, ".vis-formula")).toBe("y = -x^{2} - 4x + 3");
      expect(await text(page, 0, ".vis-passi")).toContain("il basso");

      // ── V1.M12.L08: parte dall'iperbole dell'esempio; poi l'ellisse, col vertice trascinato da a = 4 ad a = 5.
      expect(await latex(page, 1, ".vis-formula")).toBe(String.raw`\frac{x^{2}}{16} - \frac{y^{2}}{9} = 1`);
      expect(await page.evaluate<number>(`${visAt(1)}.querySelectorAll(".vis-linea-asintoto").length`)).toBe(2);
      await page.evaluate(`${visAt(1)}.querySelectorAll(".vis-coniche > .vis-scelta .vis-pulsante")[2].click()`);
      await pause(50);
      expect(await latex(page, 1, ".vis-formula")).toBe(String.raw`\frac{x^{2}}{16} + \frac{y^{2}}{4} = 1`);
      const unit = ((await box(page, 1, ".vis-piano .grafico-disegno svg")).width / 320) * (308 / 14);
      await dragHandle(page, 1, ".vis-maniglia-a .vis-maniglia-segno", unit, 0);
      expect(await latex(page, 1, ".vis-formula")).toBe(String.raw`\frac{x^{2}}{25} + \frac{y^{2}}{4} = 1`);
      expect(await text(page, 1, ".vis-passi")).toContain("Fuochi");

      expect(await page.evaluate<number>("document.documentElement.scrollWidth")).toBeLessThanOrEqual(width);
      if (process.env.COMPASSO_FOTO) {
        mkdirSync(process.env.COMPASSO_FOTO, { recursive: true });
        for (const index of BLOCKS.keys()) {
          await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "start", behavior: "instant" })`);
          await pause(60);
          writeFileSync(path.join(process.env.COMPASSO_FOTO, `vis-coniche-${index + 1}-${width}-${theme}.png`), await page.screenshot());
        }
      }
    },
    90_000,
  );
});
