// Le lezioni vere dell'app (src/contenuti/**.md): verifica dei contenuti su tutte, contro l'elenco
// dei generatori veri. Una lezione entra nell'app solo se qui non ci sono problemi né avvisi.

import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { moduleOf } from "../../src/codici";
import { lessonCodes, lessonInfo, lessonSource, loadLesson } from "../../src/contenuti";
import { loadedModules } from "../../src/moduli/caricamento";
import { blockTexts, formatContentReport, lessonPath, splitInline, verifyContents, type ContentFile } from "../../src/contenuti/formato";
import { findGenerator, generatorLevels } from "../../src/generatori";
import { checkVisualizationParams, visualizationCodes } from "../../src/visualizzazioni";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const folder = path.join(root, "src", "contenuti");

function filesEndingWith(extension: string, dir = folder): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === "formato" ? [] : filesEndingWith(extension, full);
    return name.endsWith(extension) ? [full] : [];
  });
}

const files: ContentFile[] = filesEndingWith(".md").map((file) => ({ path: path.relative(root, file).split(path.sep).join("/"), text: readFileSync(file, "utf8") }));
/** Le figure accanto alle lezioni: percorso relativo a src/contenuti → testo. */
const figures: Record<string, string> = Object.fromEntries(
  filesEndingWith(".svg").map((file) => [path.relative(folder, file).split(path.sep).join("/"), readFileSync(file, "utf8")]),
);

describe("lezioni dell'app", () => {
  it("superano la verifica dei contenuti, senza problemi e senza avvisi", () => {
    const report = verifyContents(files, { generators: generatorLevels(), visualizations: visualizationCodes, visualizationParams: checkVisualizationParams, figures });
    expect(report.problems, formatContentReport(report)).toEqual([]);
    expect(report.warnings, formatContentReport(report)).toEqual([]);
    expect(report.lessons).toBe(files.length);
  });

  it("ogni file è nell'elenco del suo modulo (src/moduli/vN/mNN.ts), con lo stesso testo", () => {
    expect(files.map((file) => file.path).sort()).toEqual(lessonCodes.map((code) => `src/contenuti/${lessonPath(code)}`).sort());
    for (const module of loadedModules()) {
      for (const code of Object.keys(module.lessons)) expect(moduleOf(code as never), `${code} nell'elenco di ${module.code}`).toBe(module.code);
    }
    for (const code of lessonCodes) {
      const file = files.find((item) => item.path.endsWith(lessonPath(code)));
      expect(lessonSource(code)).toBe(file?.text);
      expect(lessonInfo(code)?.title).toBe(loadLesson(code)?.meta.title);
      expect(loadLesson(code)?.meta.code).toBe(code);
    }
    expect(loadLesson("V9.M99.L99")).toBeNull();
  });

  it("ogni figura è nell'elenco del suo modulo («figures»), con lo stesso testo", () => {
    const listed: Record<string, string> = Object.assign({}, ...loadedModules().map((module) => module.figures));
    expect(Object.keys(listed).sort()).toEqual(Object.keys(figures).sort());
    for (const [file, text] of Object.entries(figures)) expect(listed[file], file).toBe(text);
    for (const module of loadedModules()) {
      for (const file of Object.keys(module.figures)) expect(file.startsWith(`${module.code.toLowerCase().replace(".", "/")}/`), `${file} nell'elenco di ${module.code}`).toBe(true);
    }
  });

  it("ogni formula si disegna con KaTeX in modalità rigorosa", () => {
    for (const code of lessonCodes) {
      const lesson = loadLesson(code);
      if (!lesson) throw new Error(`lezione ${code} non letta`);
      for (const block of lesson.blocks) {
        for (const text of blockTexts(block)) {
          for (const segment of splitInline(text)) {
            if (segment.kind !== "math") continue;
            expect(() => katex.renderToString(segment.latex, { throwOnError: true, strict: "error", displayMode: segment.display }), `${code}, riga ${block.line}: ${segment.latex}`).not.toThrow();
          }
        }
      }
    }
  });

  it("ogni lezione rispetta la struttura minima: definizione, esempio svolto, domanda lampo, attenzione, riepilogo", () => {
    for (const code of lessonCodes) {
      const kinds = new Set(loadLesson(code)?.blocks.map((block) => block.kind));
      for (const kind of ["definition", "example", "question", "warning", "summary"]) expect(kinds.has(kind as never), `${code}: manca un blocco «${kind}»`).toBe(true);
    }
  });

  // L'app non mostra i blocchi «glossario» dentro la lezione (decisione 127): chi legge li vede solo nella
  // pagina del glossario. Quindi ogni termine definito così va spiegato anche nel testo, in grassetto, nella
  // stessa lezione o in una prima (D05-02, D06-12, D07-02: ventuno termini usati senza averli spiegati).
  it("ogni termine definito in un blocco «glossario» è spiegato anche nel testo che si vede", () => {
    const generic = new Set(["insieme", "triangolo", "poligono", "della", "delle", "dello", "una", "di"]);
    const stem = (word: string): string => word.replace(/[aeiouàèéìòù]+$/u, "");
    const plain = (text: string): string => text.replace(/\$[^$]*\$/gu, " ").toLowerCase();
    const bold: string[] = [];
    const missing: string[] = [];
    for (const code of [...lessonCodes].sort()) {
      const blocks = loadLesson(code)?.blocks ?? [];
      for (const block of blocks) {
        // Il riepilogo e le flashcard ripetono: non sono il posto dove si impara una parola nuova.
        if (block.kind === "glossary" || block.kind === "summary" || block.kind === "flashcard") continue;
        if (block.kind === "definition" || block.kind === "theorem") bold.push(plain(block.name));
        for (const text of blockTexts(block)) for (const span of text.matchAll(/\*\*(.+?)\*\*/gu)) bold.push(plain(span[1] ?? ""));
      }
      for (const block of blocks) {
        if (block.kind !== "glossary") continue;
        const words = plain(block.name).split(/[^\p{L}]+/u).filter((word) => word.length > 3 && !generic.has(word));
        for (const word of words) if (!bold.some((text) => text.includes(stem(word)))) missing.push(`${code}: «${block.name}» (manca «${word}» in grassetto nel testo)`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("le abilità di una lezione hanno almeno un generatore, che rimanda a quella lezione", () => {
    for (const code of lessonCodes) {
      const lesson = loadLesson(code);
      for (const skill of lesson?.meta.skills ?? []) {
        const generator = findGenerator(`${skill}.g1`);
        expect(generator, `${skill} non ha il generatore ${skill}.g1`).toBeDefined();
        expect(generator?.lesson).toBe(code);
      }
    }
  });
});
