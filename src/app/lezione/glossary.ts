// Quello che apre un rimando [[…]] toccato: un termine del glossario, una definizione o un teorema. Il testo
// sta nelle lezioni (blocchi «definizione», «teorema» e «glossario»). Quale lezione lo contiene lo dice
// l'indice leggero; per leggerlo serve il suo modulo caricato (la scheda lo carica, se manca).

import type { LessonCode } from "../../codici";
import { lessonCodes, loadLesson } from "../../contenuti";
import { loadedModules } from "../../moduli/caricamento";
import { contentIndex } from "../../moduli/indice";

export interface ReferenceItem {
  readonly kind: "termine" | "definizione" | "teorema";
  /** Il termine del glossario, oppure il codice della definizione o del teorema: quello che sta tra [[ ]]. */
  readonly target: string;
  readonly name: string;
  readonly body: string;
  readonly lesson: LessonCode;
}

/** Un termine del glossario con il suo nome, dall'indice (senza il testo). */
export interface GlossaryEntry {
  readonly term: string;
  readonly name: string;
  readonly lesson: LessonCode;
}

/** I termini definiti dalle lezioni scritte, in ordine alfabetico del nome. */
export const glossaryEntries: readonly GlossaryEntry[] = contentIndex
  .flatMap((module) => module.lessons.flatMap((lesson) => lesson.terms.map((item) => ({ term: item.term, name: item.name, lesson: lesson.code }))))
  .sort((a, b) => a.name.localeCompare(b.name, "it"));

/** Termine, definizione o teorema → lezione che lo contiene, dall'indice (senza caricare nulla). */
const homes = new Map<string, LessonCode>([
  ...contentIndex.flatMap((module) => module.lessons.flatMap((lesson) => lesson.cards.map((id) => [id, lesson.code] as const))),
  ...glossaryEntries.map((entry) => [entry.term, entry.lesson] as const),
]);

/** La lezione che contiene un termine, una definizione o un teorema; undefined se non esiste. */
export const referenceLesson = (target: string): LessonCode | undefined => homes.get(target);

let cache: Map<string, ReferenceItem> | null = null;
let cachedModules = -1;

/** Il testo di un rimando, se la lezione che lo contiene è in un modulo già caricato. */
export function findReference(target: string): ReferenceItem | undefined {
  const modules = loadedModules().length;
  if (!cache || cachedModules !== modules) {
    cache = new Map();
    cachedModules = modules;
    for (const lesson of lessonCodes) {
      for (const block of loadLesson(lesson)?.blocks ?? []) {
        if (block.kind !== "definition" && block.kind !== "theorem" && block.kind !== "glossary") continue;
        const { name, body } = block;
        if (block.kind === "theorem") cache.set(block.id, { kind: "teorema", target: block.id, name, body, lesson });
        if (block.kind === "definition") cache.set(block.id, { kind: "definizione", target: block.id, name, body, lesson });
        if (block.kind !== "theorem" && block.term) cache.set(block.term, { kind: "termine", target: block.term, name, body, lesson });
      }
    }
  }
  return cache.get(target);
}
