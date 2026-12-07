// VIS.circonferenza-goniometrica come la usa Andrea: le lezioni vere che la inseriscono (V1.M10.L02,
// seno e coseno senza la tangente; poi V1.M10.L03, con la tangente), in Chrome senza finestra, schermo da
// telefono con il tocco, nei due temi, a 414 px (iPhone XR) e a 320 px, senza rete. Si trascina col dito
// il punto P e si controlla che angolo, valori e quadrante si aggiornino, che la tangente ci sia solo
// dove la lezione la chiede, che le aree di tocco siano grandi abbastanza, che il disegno stia nello
// schermo e prenda i colori dal tema. Con COMPASSO_FOTO=cartella le fotografie finiscono lì.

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

/** Trascina col dito P della visualizzazione `index` dall'angolo `from` all'angolo `to` (in gradi), senza far scorrere la pagina. */
async function dragAngle(page: ChromePage, index: number, from: number, to: number): Promise<void> {
  await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "center", behavior: "instant" })`);
  await pause(60);
  // Finestra fissa con le unità uguali: 308 unità del disegno per 3,7 unità del piano.
  const unit = ((await box(page, index, ".vis-piano .grafico-disegno svg")).width / 320) * (308 / 3.7);
  const [a, b] = [(from * Math.PI) / 180, (to * Math.PI) / 180];
  const scrollBefore = await page.evaluate<number>("scrollY");
  const grip = await box(page, index, ".vis-maniglia-angolo .vis-maniglia-segno");
  await drag(page, grip.x + grip.width / 2, grip.y + grip.height / 2, (Math.cos(b) - Math.cos(a)) * unit, -(Math.sin(b) - Math.sin(a)) * unit);
  expect(await page.evaluate<number>("scrollY"), "la pagina non scorre mentre si trascina").toBe(scrollBefore);
}

/** Il colore calcolato di una variabile del tema, nella stessa forma di getComputedStyle. */
const themeColor = (name: string) =>
  `(() => { const probe = document.createElement("i"); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim(); document.body.append(probe); const out = getComputedStyle(probe).color; probe.remove(); return out; })()`;

/** I blocchi della pagina, nell'ordine: lezione e presenza della tangente. */
const BLOCKS = [
  { lesson: "V1.M10.L02", tangent: false },
  { lesson: "V1.M10.L03", tangent: true },
] as const;

describe("VIS.circonferenza-goniometrica in Chrome (lezioni di V1.M10)", () => {
  const executable = findChrome();
  if (!executable && process.env.CI) throw new Error("Chrome non trovato: imposta CHROME_PATH");
  const maybe = executable ? it : it.skip;
  if (!executable) console.warn("Chrome non trovato (CHROME_PATH): prova delle visualizzazioni saltata in locale.");

  let chrome: Chrome | null = null;
  let folder = "";
  let url = "";

  beforeAll(async () => {
    folder = mkdtempSync(path.join(tmpdir(), "compasso-vis-circ-"));
    const file = path.join(folder, "prova.html");
    writeFileSync(file, await previewPage("test/app/anteprima/visualizzazioni-circonferenza.tsx"));
    url = pathToFileURL(file).href;
    if (executable) chrome = await Chrome.launch(executable);
  }, 60_000);

  afterAll(async () => {
    await chrome?.close();
    rmSync(folder, { recursive: true, force: true });
  });

  const cases = [414, 320].flatMap((width) => (["light", "dark"] as const).map((theme) => [width, theme] as const));

  maybe.each(cases)(
    "a %i px, tema %s: col dito, tangente solo dove serve, dentro lo schermo, colori dal tema",
    async (width, theme) => {
      const page = await chrome!.newPage(width, 896);
      await page.goOffline();
      await page.goto(`${url}#${theme}`);
      await pause(100);

      const layout = await page.evaluate<{
        scroll: number; visCount: number; problems: number; katexErrors: number; external: string[];
        boxes: { base: Box; over: Box; box: Box }[]; grips: number[]; sliders: number[]; tangents: number[];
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
          sliders: [...document.querySelectorAll(".vis-cursore input")].map((node) => node.getBoundingClientRect().height),
          tangents: all.map((vis) => vis.querySelectorAll(".vis-retta-tangente").length),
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
      // Aree di tocco da almeno 44 px: una maniglia e un cursore (l'angolo) per blocco.
      expect(layout.grips).toHaveLength(BLOCKS.length);
      expect(layout.sliders).toHaveLength(BLOCKS.length);
      for (const size of [...layout.grips, ...layout.sliders]) expect(size).toBeGreaterThanOrEqual(43.5);
      // La tangente c'è solo dove la lezione la chiede.
      expect(layout.tangents.map((count) => count > 0)).toEqual(BLOCKS.map((block) => block.tangent));

      // ── V1.M10.L02: P a 30°, seno 1/2, coseno blu e seno verde; trascinato a circa 150° si aggancia lì (II quadrante).
      expect(await latex(page, 0, ".vis-valore-sin")).toBe(String.raw`\sin\alpha = \frac{1}{2}`);
      expect(await latex(page, 0, ".vis-valore-tan")).toBe("");
      const colors = await page.evaluate<{ cos: string; blue: string; sin: string; green: string }>(`({
        cos: getComputedStyle(${visAt(0)}.querySelector(".vis-seg-cos")).stroke, blue: ${themeColor("--blu")},
        sin: getComputedStyle(${visAt(0)}.querySelector(".vis-seg-sin")).stroke, green: ${themeColor("--ese")},
      })`);
      expect(colors.cos).toBe(colors.blue);
      expect(colors.sin).toBe(colors.green);
      await dragAngle(page, 0, 30, 151);
      expect(await latex(page, 0, ".vis-cursore-valore")).toBe(String.raw`\alpha = 150^\circ = \frac{5\pi}{6}`);
      expect(await latex(page, 0, ".vis-valore-sin")).toBe(String.raw`\sin\alpha = \frac{1}{2}`);
      expect(await page.evaluate<string>(`${visAt(0)}.querySelector(".vis-quadrante-testo").textContent`)).toContain("II quadrante");

      // ── V1.M10.L03: P a 60°, tangente √3 in arancione; trascinato a circa 120° la tangente diventa −√3.
      expect(await latex(page, 1, ".vis-valore-tan")).toBe(String.raw`\tan\alpha = \sqrt{3}`);
      const tanColor = await page.evaluate<{ tan: string; orange: string }>(
        `({ tan: getComputedStyle(${visAt(1)}.querySelector(".vis-seg-tan")).stroke, orange: ${themeColor("--arancio")} })`,
      );
      expect(tanColor.tan).toBe(tanColor.orange);
      await dragAngle(page, 1, 60, 121);
      expect(await latex(page, 1, ".vis-cursore-valore")).toBe(String.raw`\alpha = 120^\circ = \frac{2\pi}{3}`);
      expect(await latex(page, 1, ".vis-valore-tan")).toBe(String.raw`\tan\alpha = -\sqrt{3}`);

      expect(await page.evaluate<number>("document.documentElement.scrollWidth")).toBeLessThanOrEqual(width);
      if (process.env.COMPASSO_FOTO) {
        mkdirSync(process.env.COMPASSO_FOTO, { recursive: true });
        for (const index of BLOCKS.keys()) {
          await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "start", behavior: "instant" })`);
          await pause(60);
          writeFileSync(path.join(process.env.COMPASSO_FOTO, `vis-circ-${index + 1}-${width}-${theme}.png`), await page.screenshot());
        }
      }
    },
    90_000,
  );
});
