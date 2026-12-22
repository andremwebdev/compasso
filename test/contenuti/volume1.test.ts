// Il Volume 1 è completo: V1.M01-V1.M14 (fase 5) e V1.M15 (fase 5b). Per ogni modulo, partendo dalla
// scaletta (docs/SCALETTE.md, attraverso il programma generato):
//   - ogni lezione prevista esiste come file ed è collegata nel file del suo modulo;
//   - ogni abilità ha almeno un generatore, nell'elenco del modulo, ed è dichiarata
//     nell'intestazione della lezione che la scaletta le assegna;
//   - nessuna lezione ha `abilita: []`, e ogni lezione con abilità ha le domande lampo dei suoi
//     generatori ai due livelli più bassi (1 e 2; nei composti di V1.M15, 2 e 3), non solo domande
//     scritte a mano;
//   - le visualizzazioni della scaletta sono nelle lezioni vere, e la lezione finta non c'è più.
// «Lo so già» di ogni modulo si controlla in test/app/ripasso.test.ts.
//
// V1.M15 «Verso il TOL» (docs/COMPOSTI.md) ha in più un gruppo suo: scaletta approvata, tutti composti.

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
  it("quindici moduli nel programma, tutti controllati qui sotto", () => {
    const codes = Array.from({ length: 15 }, (_, i) => `V1.M${String(i + 1).padStart(2, "0")}`);
    expect(volume.modules.map((m) => m.code)).toEqual(codes);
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

      it("nessuna lezione con `abilita: []`; le domande lampo dei generatori ci sono, ai loro due livelli più bassi", () => {
        for (const lesson of module.lessons) {
          const parsed = loadLesson(lesson.code);
          if (!parsed) throw new Error(`${lesson.code} non letta`);
          expect(parsed.meta.skills.length, `${lesson.code}: abilita vuoto`).toBeGreaterThan(0);
          const questions = generatorQuestions(parsed.blocks);
          const ownGenerators = generators.filter((g) => parsed.meta.skills.includes(g.skill));
          const own = new Set(ownGenerators.map((g) => g.code));
          const fromOwn = questions.filter((q) => own.has(q.generator));
          // 1 e 2 in V1.M01-V1.M14; i composti di V1.M15 partono dal 2.
          const lowest = Math.min(...ownGenerators.flatMap((g) => g.levels));
          expect(lowest, lesson.code).toBe(module.code === "V1.M15" ? 2 : 1);
          for (const level of [lowest, lowest + 1]) expect(fromOwn.some((q) => q.level === level), `${lesson.code}: domanda del generatore di livello ${level}`).toBe(true);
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

describe("V1.M15 «Verso il TOL»", () => {
  const module = volume.modules.find((m) => m.code === "V1.M15");
  if (!module) throw new Error("manca V1.M15 nel programma");
  const own = loadedModule("V1.M15")?.generators ?? [];

  it("la scaletta è quella approvata: sei lezioni, dieci abilità; le lezioni hanno gli stessi prerequisiti", () => {
    expect(module.approved).toBe(true);
    expect(module.lessons.map((l) => l.code)).toEqual(Array.from({ length: 6 }, (_, i) => `V1.M15.L0${i + 1}`));
    expect(module.lessons.map((l) => l.skills.map((s) => s.code.slice(7)))).toEqual([["A01"], ["A02", "A03"], ["A04", "A05", "A06"], ["A07"], ["A08", "A09"], ["A10"]]);
    for (const lesson of module.lessons) expect([...(loadLesson(lesson.code)?.meta.prerequisites ?? [])].sort(), lesson.code).toEqual([...lesson.prerequisites].sort());
  });

  it("sono tutti composti, con i livelli da 2 a 5", () => {
    expect(own).toHaveLength(10);
    for (const g of own) {
      expect(g.levels, g.code).toEqual([2, 3, 4, 5]);
      expect(g.parts?.length ?? 0, g.code).toBeGreaterThan(1);
    }
  });

  it("ogni abilità ha nella sua lezione una domanda per ognuno dei due livelli più bassi", () => {
    for (const lesson of module.lessons) {
      const questions = generatorQuestions(loadLesson(lesson.code)?.blocks ?? []);
      for (const { code } of lesson.skills) {
        for (const level of [2, 3]) expect(questions.some((q) => q.level === level && own.some((g) => g.skill === code && g.code === q.generator)), `${lesson.code}: domanda di ${code}, livello ${level}`).toBe(true);
      }
    }
  });
});
