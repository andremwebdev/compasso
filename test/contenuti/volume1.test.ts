// Chiusura della fase 5: i moduli V1.M01-V1.M14 sono completi. Per ognuno, partendo dalla
// scaletta (docs/SCALETTE.md, attraverso il programma generato):
//   - ogni lezione prevista esiste come file ed è collegata nel file del suo modulo;
//   - ogni abilità ha almeno un generatore, nell'elenco del modulo, ed è dichiarata
//     nell'intestazione della lezione che la scaletta le assegna;
//   - nessuna lezione ha `abilita: []`, e ogni lezione con abilità ha le domande lampo dei suoi
//     generatori (livello 1 e livello 2, REGOLE.md), non solo domande scritte a mano;
//   - le visualizzazioni della scaletta sono nelle lezioni vere, e la lezione finta non c'è più.
// «Lo so già» di ogni modulo si controlla in test/app/ripasso.test.ts.
//
// V1.M15 «Verso il TOL» (fase 5b, docs/COMPOSTI.md) si scrive una lezione alla volta: finché non è
// completo si controlla a parte, solo su quello che c'è già.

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

/** I moduli del Volume 1 ancora in costruzione, controllati a parte. Quando uno è completo si toglie da qui. */
const inProgress: readonly string[] = ["V1.M15"];
const completeModules = volume.modules.filter((m) => !inProgress.includes(m.code));

type QuestionBlock = Extract<LessonBlock, { kind: "question" }>;
const generatorQuestions = (blocks: readonly LessonBlock[]) =>
  blocks.filter((b): b is QuestionBlock => b.kind === "question" && b.source.type === "generator").map((b) => b.source as Extract<QuestionBlock["source"], { type: "generator" }>);

describe("Volume 1 completo", () => {
  it("quindici moduli nel programma: M01-M14 completi, M15 in costruzione", () => {
    const codes = Array.from({ length: 15 }, (_, i) => `V1.M${String(i + 1).padStart(2, "0")}`);
    expect(volume.modules.map((m) => m.code)).toEqual(codes);
    expect(completeModules.map((m) => m.code)).toEqual(codes.slice(0, 14));
  });

  for (const module of completeModules) {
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

describe("V1.M15 in costruzione", () => {
  const module = volume.modules.find((m) => m.code === "V1.M15");
  if (!module) throw new Error("manca V1.M15 nel programma");
  const content = loadedModule("V1.M15");
  const written = module.lessons.filter((lesson) => content?.lessons[lesson.code] !== undefined);

  it("la scaletta è quella approvata: sei lezioni, dieci abilità", () => {
    expect(module.approved).toBe(true);
    expect(module.lessons.map((l) => l.code)).toEqual(Array.from({ length: 6 }, (_, i) => `V1.M15.L0${i + 1}`));
    expect(module.lessons.map((l) => l.skills.map((s) => s.code.slice(7)))).toEqual([["A01"], ["A02", "A03"], ["A04", "A05", "A06"], ["A07"], ["A08", "A09"], ["A10"]]);
  });

  it("le lezioni scritte sono della scaletta, con gli stessi prerequisiti; c'è almeno L01", () => {
    expect(written.map((l) => l.code)).toContain("V1.M15.L01");
    expect(Object.keys(content?.lessons ?? {}).sort()).toEqual(written.map((l) => l.code).sort());
    for (const lesson of written) expect([...(loadLesson(lesson.code)?.meta.prerequisites ?? [])].sort(), lesson.code).toEqual([...lesson.prerequisites].sort());
  });

  it("ogni generatore è di un'abilità della scaletta, con i livelli dei composti", () => {
    const planned = new Set(module.lessons.flatMap((l) => l.skills.map((s) => s.code)));
    for (const g of content?.generators ?? []) {
      expect(planned.has(g.skill), `${g.code}: abilità fuori scaletta`).toBe(true);
      expect(Math.min(...g.levels), `${g.code}: un composto parte dal livello 2`).toBe(2);
    }
  });

  it("un'abilità è dichiarata solo dalla sua lezione, e lì ha le domande lampo dei suoi due livelli più bassi", () => {
    for (const lesson of written) {
      const parsed = loadLesson(lesson.code);
      const questions = generatorQuestions(parsed?.blocks ?? []);
      for (const skill of parsed?.meta.skills ?? []) {
        expect(lesson.skills.map((s) => s.code), `${lesson.code} dichiara ${skill}`).toContain(skill);
        const own = (content?.generators ?? []).filter((g) => g.skill === skill);
        expect(own.length, `${skill}: nessun generatore`).toBeGreaterThan(0);
        for (const level of [2, 3]) {
          expect(questions.some((q) => q.level === level && own.some((g) => g.code === q.generator)), `${lesson.code}: domanda di ${skill}, livello ${level}`).toBe(true);
        }
      }
    }
  });

  it("non è ancora completo (quando lo è, si toglie da `inProgress` e si controlla come gli altri)", () => {
    const generated = new Set((content?.generators ?? []).map((g) => g.skill));
    const complete = written.length === module.lessons.length && module.lessons.every((l) => l.skills.every((s) => generated.has(s.code)));
    expect(complete, "V1.M15 è completo: togli il codice da `inProgress` e questo gruppo di test").toBe(false);
  });
});
