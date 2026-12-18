// Chiusura della fase 5: il Volume 1 è completo. Per ogni modulo V1.M01-V1.M14, partendo dalla
// scaletta (docs/SCALETTE.md, attraverso il programma generato):
//   - ogni lezione prevista esiste come file ed è collegata nel file del suo modulo;
//   - ogni abilità ha almeno un generatore, nell'elenco del modulo, ed è dichiarata
//     nell'intestazione della lezione che la scaletta le assegna;
//   - nessuna lezione ha `abilita: []`, e ogni lezione con abilità ha le domande lampo dei suoi
//     generatori (livello 1 e livello 2, REGOLE.md), non solo domande scritte a mano;
//   - le visualizzazioni della scaletta sono nelle lezioni vere, e la lezione finta non c'è più.
// «Lo so già» di ogni modulo si controlla in test/app/ripasso.test.ts.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import type { ModuleCode } from "../../src/codici";
import { loadLesson } from "../../src/contenuti";
import type { LessonBlock } from "../../src/contenuti/formato";
import { findVolume } from "../../src/contenuti/programma";
import { loadedGenerators } from "../../src/generatori";
import { loadedModule } from "../../src/moduli/caricamento";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const volume = findVolume("V1");
if (!volume) throw new Error("manca il Volume 1 nel programma");
const generators = loadedGenerators();

/** Le visualizzazioni che la scaletta mette in ogni lezione del Volume 1 (righe «- Visualizzazione: VIS.…»). */
function plannedVisualizations(): Map<string, string[]> {
  const result = new Map<string, string[]>();
  let lesson: string | null = null;
  for (const line of readFileSync(path.join(root, "docs/SCALETTE.md"), "utf8").split("\n")) {
    const heading = /^#### (V\d\.M\d\d\.L\d\d) /.exec(line);
    if (heading) lesson = heading[1] ?? null;
    else if (line.startsWith("#")) lesson = null;
    const vis = /^- Visualizzazione: (VIS\.[a-z-]+)/.exec(line);
    if (vis && lesson?.startsWith("V1.")) result.set(lesson, [...(result.get(lesson) ?? []), vis[1] ?? ""]);
  }
  return result;
}

type QuestionBlock = Extract<LessonBlock, { kind: "question" }>;
const generatorQuestions = (blocks: readonly LessonBlock[]) =>
  blocks.filter((b): b is QuestionBlock => b.kind === "question" && b.source.type === "generator").map((b) => b.source as Extract<QuestionBlock["source"], { type: "generator" }>);

describe("Volume 1 completo", () => {
  it("quattordici moduli nel programma", () => {
    expect(volume.modules.map((m) => m.code)).toEqual(Array.from({ length: 14 }, (_, i) => `V1.M${String(i + 1).padStart(2, "0")}`));
  });

  for (const module of volume.modules) {
    describe(module.code, () => {
      const content = loadedModule(module.code as ModuleCode);

      it("ogni lezione della scaletta esiste ed è collegata nel file del modulo", () => {
        expect(content, `src/moduli/v1/${module.code.slice(3).toLowerCase()}.ts`).toBeDefined();
        for (const lesson of module.lessons) {
          const file = path.join(root, "src/contenuti/v1", module.code.slice(3).toLowerCase(), `${lesson.code.slice(7).toLowerCase()}.md`);
          expect(existsSync(file), file).toBe(true);
          expect(content?.lessons[lesson.code], `${lesson.code} nel file del modulo`).toBeDefined();
          expect(loadLesson(lesson.code)?.meta.code, lesson.code).toBe(lesson.code);
        }
        // Nessuna lezione in più, fuori dalla scaletta.
        expect(Object.keys(content?.lessons ?? {}).sort()).toEqual(module.lessons.map((l) => l.code).sort());
      });

      it("ogni abilità ha un generatore nell'elenco del modulo ed è dichiarata dalla sua lezione", () => {
        const listed = new Set((content?.generators ?? []).map((g) => g.code));
        for (const lesson of module.lessons) {
          const meta = loadLesson(lesson.code)?.meta;
          for (const skill of lesson.skills) {
            const own = generators.filter((g) => g.skill === skill.code);
            expect(own.length, `${skill.code}: nessun generatore`).toBeGreaterThan(0);
            for (const g of own) expect(listed.has(g.code), `${g.code} nel file del modulo`).toBe(true);
            expect(meta?.skills, `${lesson.code} dichiara ${skill.code}`).toContain(skill.code);
          }
        }
        // E nessun generatore del modulo per un'abilità che la scaletta non prevede.
        const planned = new Set(module.lessons.flatMap((l) => l.skills.map((s) => s.code)));
        for (const g of content?.generators ?? []) expect(planned.has(g.skill), `${g.code}: abilità fuori scaletta`).toBe(true);
      });

      it("nessuna lezione con `abilita: []`; le domande lampo dei generatori ci sono (livelli 1 e 2)", () => {
        for (const lesson of module.lessons) {
          const parsed = loadLesson(lesson.code);
          if (!parsed) throw new Error(`${lesson.code} non letta`);
          expect(parsed.meta.skills.length, `${lesson.code}: abilita vuoto`).toBeGreaterThan(0);
          const questions = generatorQuestions(parsed.blocks);
          const own = new Set(generators.filter((g) => parsed.meta.skills.includes(g.skill)).map((g) => g.code));
          const fromOwn = questions.filter((q) => own.has(q.generator));
          expect(fromOwn.some((q) => q.level === 1), `${lesson.code}: domanda del generatore di livello 1`).toBe(true);
          expect(fromOwn.some((q) => q.level === 2), `${lesson.code}: domanda del generatore di livello 2`).toBe(true);
          for (const skill of parsed.meta.skills) {
            expect(fromOwn.some((q) => generators.find((g) => g.code === q.generator)?.skill === skill), `${lesson.code}: domanda per ${skill}`).toBe(true);
          }
        }
      });
    });
  }

  it("le visualizzazioni della scaletta sono nelle lezioni vere; la lezione finta non c'è più", () => {
    const planned = plannedVisualizations();
    expect(new Set([...planned.values()].flat()).size).toBe(5);
    for (const [lesson, codes] of planned) {
      const blocks = loadLesson(lesson)?.blocks ?? [];
      const present = blocks.filter((b) => b.kind === "visualization").map((b) => (b as Extract<LessonBlock, { kind: "visualization" }>).id);
      for (const code of codes) expect(present, `${code} in ${lesson}`).toContain(code);
    }
    expect(existsSync(path.join(root, "test/app/anteprima/visualizzazioni-prova.md"))).toBe(false);
    expect(existsSync(path.join(root, "test/app/visualizzazioni-prova-chrome.test.ts"))).toBe(false);
  });
});
