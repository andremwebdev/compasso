// VIS.trasformazioni-funzioni come la usa Andrea: la lezione vera V1.M08.L08, con i suoi due blocchi
// (prima solo le traslazioni con y = x², poi tutti e quattro i numeri con le funzioni di V1.M08.L07),
// in Chrome senza finestra, schermo da telefono con il tocco, nei due temi, a 414 px (iPhone XR) e a
// 320 px, senza rete. Si trascina col dito il punto P', si toccano pulsanti e cursori, e si controlla
// che formula e trasformazioni si aggiornino, che le aree di tocco siano grandi abbastanza, che il
// disegno stia nello schermo e prenda i colori dal tema. Con COMPASSO_FOTO=cartella le fotografie
// finiscono lì.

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

/** Il JavaScript che trova la visualizzazione numero `index` della lezione (0 = la prima). */
const visAt = (index: number) => `document.querySelectorAll(".vis")[${index}]`;

/** Il rettangolo del primo elemento che corrisponde al selettore dentro la visualizzazione `index`. */
const box = (page: ChromePage, index: number, selector: string): Promise<Box> =>
  page.evaluate<Box>(
    `(() => { const r = ${visAt(index)}.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`,
  );

/** Il LaTeX della formula della funzione trasformata nella visualizzazione `index`. */
const formula = (page: ChromePage, index: number): Promise<string> =>
  page.evaluate<string>(`${visAt(index)}.querySelector(".vis-formula annotation")?.textContent ?? ""`);

/** Il testo dell'elenco delle trasformazioni nella visualizzazione `index`. */
const steps = (page: ChromePage, index: number): Promise<string> => page.evaluate<string>(`${visAt(index)}.querySelector(".vis-passi").textContent`);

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

/** Trascina col dito il punto P' della visualizzazione `index` di (dx, dy) unità del piano, senza far scorrere la pagina. */
async function dragPoint(page: ChromePage, index: number, dx: number, dy: number): Promise<void> {
  await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "center", behavior: "instant" })`);
  await pause(60);
  // Finestra predefinita −6…6 × −4…4: 308 unità del disegno per 12 in x, 228 per 8 in y.
  const drawing = await box(page, index, ".vis-piano .grafico-disegno svg");
  const scale = drawing.width / 320;
  const scrollBefore = await page.evaluate<number>("scrollY");
  const grip = await box(page, index, ".vis-maniglia-punto .vis-maniglia-segno");
  await drag(page, grip.x + grip.width / 2, grip.y + grip.height / 2, dx * scale * (308 / 12), -dy * scale * (228 / 8));
  expect(await page.evaluate<number>("scrollY"), "la pagina non scorre mentre si trascina").toBe(scrollBefore);
}

/** Il colore calcolato di una variabile del tema, nella stessa forma di getComputedStyle. */
const themeColor = (name: string) =>
  `(() => { const probe = document.createElement("i"); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim(); document.body.append(probe); const out = getComputedStyle(probe).color; probe.remove(); return out; })()`;

describe("VIS.trasformazioni-funzioni in Chrome (lezione V1.M08.L08)", () => {
  const executable = findChrome();
  if (!executable && process.env.CI) throw new Error("Chrome non trovato: imposta CHROME_PATH");
  const maybe = executable ? it : it.skip;
  if (!executable) console.warn("Chrome non trovato (CHROME_PATH): prova delle visualizzazioni saltata in locale.");

  let chrome: Chrome | null = null;
  let folder = "";
  let url = "";

  beforeAll(async () => {
    folder = mkdtempSync(path.join(tmpdir(), "compasso-vis-trasf-"));
    const file = path.join(folder, "prova.html");
    writeFileSync(file, await previewPage("test/app/anteprima/visualizzazioni-trasformazioni.tsx"));
    url = pathToFileURL(file).href;
    if (executable) chrome = await Chrome.launch(executable);
  }, 60_000);

  afterAll(async () => {
    await chrome?.close();
    rmSync(folder, { recursive: true, force: true });
  });

  const cases = [414, 320].flatMap((width) => (["light", "dark"] as const).map((theme) => [width, theme] as const));

  maybe.each(cases)(
    "a %i px, tema %s: col dito e con i comandi, dentro lo schermo, colori dal tema",
    async (width, theme) => {
      const page = await chrome!.newPage(width, 896);
      await page.goOffline();
      await page.goto(`${url}#${theme}`);
      await pause(100);

      const layout = await page.evaluate<{
        scroll: number; visCount: number; problems: number; katexErrors: number; external: string[];
        boxes: { base: Box; over: Box; box: Box }[]; grips: number[]; buttons: number[]; sliders: number[][];
        curve: string; blue: string; grip: string; orange: string;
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
          sliders: all.map((vis) => [...vis.querySelectorAll(".vis-cursore input")].map((node) => node.getBoundingClientRect().height)),
          curve: getComputedStyle(document.querySelector(".vis-curva-trasformata")).stroke, blue: ${themeColor("--blu")},
          grip: getComputedStyle(document.querySelector(".vis-maniglia-segno")).fill, orange: ${themeColor("--arancio")},
        };
      })()`);
      expect(layout.visCount).toBe(2);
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
      // Aree di tocco da almeno 44 px. Il primo blocco ha solo i cursori c e d, il secondo tutti e quattro.
      for (const size of [...layout.grips, ...layout.buttons, ...layout.sliders.flat()]) expect(size).toBeGreaterThanOrEqual(43.5);
      expect(layout.sliders.map((list) => list.length)).toEqual([2, 4]);
      expect(layout.buttons).toHaveLength(4); // le quattro funzioni del secondo blocco
      // Colori dal tema.
      expect(layout.curve).toBe(layout.blue);
      expect(layout.grip).toBe(layout.orange);

      // ── Primo blocco: y = x², P' trascinato di 2 unità a destra e 1 in basso.
      expect(await formula(page, 0)).toBe(String.raw`y = x^{2}`);
      await dragPoint(page, 0, 2, -1);
      expect(await formula(page, 0)).toBe(String.raw`y = \left(x - 2\right)^{2} - 1`);
      expect(await steps(page, 0)).toContain("verso destra");

      // ── Secondo blocco: la funzione 1/x (quarto pulsante), poi P' di 3 a destra e 1 in basso.
      await page.evaluate(`${visAt(1)}.querySelectorAll(".vis-pulsante")[3].click()`);
      await pause(50);
      expect(await formula(page, 1)).toBe(String.raw`y = \frac{1}{x}`);
      await dragPoint(page, 1, 3, -1);
      expect(await formula(page, 1)).toBe(String.raw`y = \frac{1}{x - 3} - 1`);
      expect(await page.evaluate<number>(`${visAt(1)}.querySelectorAll(".vis-sopra .vis-asintoto").length`)).toBe(1);
      // Il cursore di a portato a −1: compare la simmetria rispetto all'asse x.
      await page.evaluate(`(() => { const input = ${visAt(1)}.querySelector(".vis-cursore input"); input.value = "-1"; input.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await pause(50);
      expect(await steps(page, 1)).toContain("Simmetria rispetto all'asse");
      expect(await formula(page, 1)).toBe(String.raw`y = -\frac{1}{x - 3} - 1`);

      expect(await page.evaluate<number>("document.documentElement.scrollWidth")).toBeLessThanOrEqual(width);
      if (process.env.COMPASSO_FOTO) {
        mkdirSync(process.env.COMPASSO_FOTO, { recursive: true });
        for (const index of [0, 1]) {
          await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "start", behavior: "instant" })`);
          await pause(60);
          writeFileSync(path.join(process.env.COMPASSO_FOTO, `vis-trasformazioni-${index + 1}-${width}-${theme}.png`), await page.screenshot());
        }
      }
    },
    90_000,
  );
});
