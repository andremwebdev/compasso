// VIS.esponenziale-logaritmo come la usa Andrea: le lezioni vere che la inseriscono (V1.M09.L01, solo
// l'esponenziale; poi V1.M09.L05, con il logaritmo e la simmetria), in Chrome senza finestra, schermo da
// telefono con il tocco, nei due temi, a 414 px (iPhone XR) e a 320 px, senza rete. Si trascina col
// dito il punto P, si muovono i cursori, e si controlla che punti e proprietà si aggiornino, che le aree
// di tocco siano grandi abbastanza, che il disegno stia nello schermo e prenda i colori dal tema. Con
// COMPASSO_FOTO=cartella le fotografie finiscono lì.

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

/** Il LaTeX della prima riga «punti» (P e, se c'è, P') della visualizzazione `index`. */
const pointsLatex = (page: ChromePage, index: number): Promise<string> =>
  page.evaluate<string>(`[...${visAt(index)}.querySelectorAll(".vis-punti")[0].querySelectorAll("annotation")].map((node) => node.textContent).join(" ")`);

/** Il testo dell'elenco delle proprietà nella visualizzazione `index`. */
const properties = (page: ChromePage, index: number): Promise<string> => page.evaluate<string>(`${visAt(index)}.querySelector(".vis-passi").textContent`);

/** Porta il cursore numero `slider` della visualizzazione `index` al valore dato. */
async function setSlider(page: ChromePage, index: number, slider: number, value: number): Promise<void> {
  await page.evaluate(
    `(() => { const input = ${visAt(index)}.querySelectorAll(".vis-cursore input")[${slider}]; input.value = "${value}"; input.dispatchEvent(new Event("input", { bubbles: true })); })()`,
  );
  await pause(50);
}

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

/** Trascina col dito la maniglia di P della visualizzazione `index` di `dx` unità del piano, senza far scorrere la pagina. */
async function dragPoint(page: ChromePage, index: number, dx: number): Promise<void> {
  await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "center", behavior: "instant" })`);
  await pause(60);
  // Finestra fissa: x tra −4 e 6, cioè 308 unità del disegno per 10 unità del piano.
  const unit = ((await box(page, index, ".vis-piano .grafico-disegno svg")).width / 320) * (308 / 10);
  const scrollBefore = await page.evaluate<number>("scrollY");
  const grip = await box(page, index, ".vis-maniglia-sonda .vis-maniglia-segno");
  await drag(page, grip.x + grip.width / 2, grip.y + grip.height / 2, dx * unit, 0);
  expect(await page.evaluate<number>("scrollY"), "la pagina non scorre mentre si trascina").toBe(scrollBefore);
}

/** Il colore calcolato di una variabile del tema, nella stessa forma di getComputedStyle. */
const themeColor = (name: string) =>
  `(() => { const probe = document.createElement("i"); probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim(); document.body.append(probe); const out = getComputedStyle(probe).color; probe.remove(); return out; })()`;

/** I blocchi della pagina, nell'ordine: lezione e presenza del logaritmo. */
const BLOCKS = [
  { lesson: "V1.M09.L01", log: false },
  { lesson: "V1.M09.L05", log: true },
] as const;

describe("VIS.esponenziale-logaritmo in Chrome (lezioni di V1.M09)", () => {
  const executable = findChrome();
  if (!executable && process.env.CI) throw new Error("Chrome non trovato: imposta CHROME_PATH");
  const maybe = executable ? it : it.skip;
  if (!executable) console.warn("Chrome non trovato (CHROME_PATH): prova delle visualizzazioni saltata in locale.");

  let chrome: Chrome | null = null;
  let folder = "";
  let url = "";

  beforeAll(async () => {
    folder = mkdtempSync(path.join(tmpdir(), "compasso-vis-esplog-"));
    const file = path.join(folder, "prova.html");
    writeFileSync(file, await previewPage("test/app/anteprima/visualizzazioni-esponenziale.tsx"));
    url = pathToFileURL(file).href;
    if (executable) chrome = await Chrome.launch(executable);
  }, 60_000);

  afterAll(async () => {
    await chrome?.close();
    rmSync(folder, { recursive: true, force: true });
  });

  const cases = [414, 320].flatMap((width) => (["light", "dark"] as const).map((theme) => [width, theme] as const));

  maybe.each(cases)(
    "a %i px, tema %s: col dito e con i cursori, dentro lo schermo, colori dal tema",
    async (width, theme) => {
      const page = await chrome!.newPage(width, 896);
      await page.goOffline();
      await page.goto(`${url}#${theme}`);
      await pause(100);

      const layout = await page.evaluate<{
        scroll: number; visCount: number; problems: number; katexErrors: number; external: string[];
        boxes: { base: Box; over: Box; box: Box }[]; grips: number[]; sliders: number[];
        logCurves: number[]; curve: string; blue: string; grip: string; ink: string;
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
          logCurves: all.map((vis) => vis.querySelectorAll(".graf-curva-2").length),
          curve: getComputedStyle(document.querySelector(".vis .graf-curva-1")).stroke, blue: ${themeColor("--blu")},
          grip: getComputedStyle(document.querySelector(".vis-maniglia-segno")).fill, ink: ${themeColor("--inchiostro")},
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
      // Aree di tocco da almeno 44 px: una maniglia e due cursori (base e punto) per blocco.
      expect(layout.grips).toHaveLength(BLOCKS.length);
      expect(layout.sliders).toHaveLength(2 * BLOCKS.length);
      for (const size of [...layout.grips, ...layout.sliders]) expect(size).toBeGreaterThanOrEqual(43.5);
      // Il logaritmo c'è solo dove la lezione lo chiede.
      expect(layout.logCurves.map((count) => count > 0)).toEqual(BLOCKS.map((block) => block.log));
      // Colori dal tema.
      expect(layout.curve).toBe(layout.blue);
      expect(layout.grip).toBe(layout.ink); // la maniglia di P è una sonda: inchiostro, come in VIS.disequazioni-grafico

      // ── V1.M09.L01: P(1; 2) trascinato di un'unità a sinistra (t = 0); poi base 1/2 col cursore.
      expect(await pointsLatex(page, 0)).toContain(String.raw`P\left(1;\, 2\right)`);
      expect(await properties(page, 0)).toContain("crescente");
      await dragPoint(page, 0, -1);
      expect(await pointsLatex(page, 0)).toContain(String.raw`P\left(0;\, 1\right)`);
      await setSlider(page, 0, 0, 3);
      expect(await properties(page, 0)).toContain("decrescente");

      // ── V1.M09.L05: il logaritmo arancione; P(1; 2) e P'(2; 1); P trascinato a t = 0 dà P'(1; 0); base 1/2.
      const logColor = await page.evaluate<{ log: string; orange: string }>(
        `({ log: getComputedStyle(${visAt(1)}.querySelector(".graf-curva-2")).stroke, orange: ${themeColor("--arancio")} })`,
      );
      expect(logColor.log).toBe(logColor.orange);
      expect(await pointsLatex(page, 1)).toContain(String.raw`P'\left(2;\, 1\right)`);
      await dragPoint(page, 1, -1);
      expect(await pointsLatex(page, 1)).toContain(String.raw`P'\left(1;\, 0\right)`);
      await setSlider(page, 1, 0, 3);
      expect(await properties(page, 1)).toContain("decrescent");

      expect(await page.evaluate<number>("document.documentElement.scrollWidth")).toBeLessThanOrEqual(width);
      if (process.env.COMPASSO_FOTO) {
        mkdirSync(process.env.COMPASSO_FOTO, { recursive: true });
        for (const index of BLOCKS.keys()) {
          await page.evaluate(`${visAt(index)}.scrollIntoView({ block: "start", behavior: "instant" })`);
          await pause(60);
          writeFileSync(path.join(process.env.COMPASSO_FOTO, `vis-esplog-${index + 1}-${width}-${theme}.png`), await page.screenshot());
        }
      }
    },
    90_000,
  );
});
