// Quello che apre un rimando [[…]] toccato: un termine del glossario, una definizione, un teorema o un simbolo.
// I testi di termini, definizioni e teoremi stanno nelle lezioni (blocchi «definizione», «teorema» e
// «glossario»): quale lezione li contiene lo dice l'indice leggero; per leggerli serve il suo modulo caricato
// (la scheda lo carica, se manca). I simboli stanno in src/glossario/symbols.ts. Qui c'è anche la ricerca.

import { isLessonCode, type LessonCode, type TheoremCode } from "../../codici";
import { lessonCodes, loadLesson } from "../../contenuti";
import { SYMBOLS, type SymbolEntry } from "../../glossario/symbols";
import { loadedModules } from "../../moduli/caricamento";
import { contentIndex } from "../../moduli/indice";

export interface ReferenceItem {
  readonly kind: "termine" | "definizione" | "teorema" | "simbolo";
  /** Il termine del glossario, oppure il codice (di una definizione, un teorema, un simbolo). */
  readonly target: string;
  readonly name: string;
  readonly body: string;
}

/** Un termine del glossario con il suo nome, dall'indice (senza il testo). */
export interface GlossaryEntry {
  readonly term: string;
  readonly name: string;
  readonly lesson: LessonCode;
}

/** Un teorema con il suo nome, dall'indice; `proved` se la lezione ne ha la dimostrazione. */
export interface TheoremEntry {
  readonly id: TheoremCode;
  readonly name: string;
  readonly proved: boolean;
  readonly lesson: LessonCode;
}

const lessonInfos = contentIndex.flatMap((module) => module.lessons);

/** I termini definiti dalle lezioni scritte, in ordine alfabetico del nome. */
export const glossaryEntries: readonly GlossaryEntry[] = lessonInfos
  .flatMap((lesson) => lesson.terms.map((item) => ({ term: item.term, name: item.name, lesson: lesson.code })))
  .sort((a, b) => a.name.localeCompare(b.name, "it"));

/** I teoremi delle lezioni scritte, in ordine di programma. */
export const theoremEntries: readonly TheoremEntry[] = lessonInfos.flatMap((lesson) => lesson.theorems.map((theorem) => ({ ...theorem, lesson: lesson.code })));

const symbolsByCode = new Map<string, SymbolEntry>(SYMBOLS.map((symbol) => [symbol.code, symbol]));
export const findSymbol = (code: string): SymbolEntry | undefined => symbolsByCode.get(code);

/** Dove si trova un rimando: la lezione; per un simbolo la lezione che lo spiega, se è scritta. */
const homes = new Map<string, LessonCode | null>([
  ...SYMBOLS.map((symbol) => [symbol.code, isLessonCode(symbol.lesson) ? symbol.lesson : null] as const),
  ...lessonInfos.flatMap((lesson) => lesson.cards.map((id) => [id, lesson.code] as const)),
  ...glossaryEntries.map((entry) => [entry.term, entry.lesson] as const),
]);

export const referenceExists = (target: string): boolean => homes.has(target);
/** La lezione di un termine, di una definizione, di un teorema o di un simbolo; undefined se non c'è. */
export const referenceLesson = (target: string): LessonCode | undefined => homes.get(target) ?? undefined;

let cache: Map<string, ReferenceItem> | null = null;
let cachedModules = -1;

/** Il testo di un rimando, se è un simbolo o se la lezione che lo contiene è in un modulo già caricato. */
export function findReference(target: string): ReferenceItem | undefined {
  const symbol = findSymbol(target);
  if (symbol) return { kind: "simbolo", target, name: symbol.name, body: symbol.body };
  const modules = loadedModules().length;
  if (!cache || cachedModules !== modules) {
    cache = new Map();
    cachedModules = modules;
    for (const code of lessonCodes) {
      for (const block of loadLesson(code)?.blocks ?? []) {
        if (block.kind !== "definition" && block.kind !== "theorem" && block.kind !== "glossary") continue;
        const { name, body } = block;
        if (block.kind === "theorem") cache.set(block.id, { kind: "teorema", target: block.id, name, body });
        if (block.kind === "definition") cache.set(block.id, { kind: "definizione", target: block.id, name, body });
        if (block.kind !== "theorem" && block.term) cache.set(block.term, { kind: "termine", target: block.term, name, body });
      }
    }
  }
  return cache.get(target);
}

// ───────────────────────────── ricerca ─────────────────────────────

/** Minuscole, senza accenti e con gli spazi al posto di trattini e apostrofi. La barra che nega un simbolo (≠, ∉) resta. */
const plain = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u0337\u0339-\u036f]/g, "")
    .replace(/[-'’«»]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * Quanto bene una voce risponde a quello che si è scritto: 0 il nome (o una parola in più) è proprio quello, 1 il
 * nome comincia così, 2 una parola del nome comincia così, 3 le parole ci sono tutte da qualche parte. null se no.
 */
function match(query: string, name: string, more = ""): number | null {
  const title = plain(name);
  const extra = plain(more).split(" ");
  if (title === query || extra.includes(query)) return 0;
  if (title.startsWith(query)) return 1;
  if (` ${title}`.includes(` ${query}`)) return 2;
  // Un carattere solo («e», «∈») vale solo come parola intera: dentro le altre parole c'è quasi sempre.
  if (query.length < 2) return null;
  const all = `${title} ${extra.join(" ")}`;
  return query.split(" ").every((word) => all.includes(word)) ? 3 : null;
}

function matching<T extends { readonly name: string }>(query: string, items: readonly T[], more: (item: T) => string): T[] {
  return items
    .flatMap((item) => {
      const rank = match(query, item.name, more(item));
      return rank === null ? [] : [{ item, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ item }) => item);
}

/** Cerca tra simboli, termini e teoremi. Senza testo non dà niente. */
export function searchGlossary(text: string): { readonly symbols: readonly SymbolEntry[]; readonly terms: readonly GlossaryEntry[]; readonly theorems: readonly TheoremEntry[] } {
  const query = plain(text);
  if (query === "") return { symbols: [], terms: [], theorems: [] };
  return {
    symbols: matching(query, SYMBOLS, (symbol) => symbol.words),
    terms: matching(query, glossaryEntries, (entry) => entry.term),
    theorems: matching(query, theoremEntries, (theorem) => theorem.id),
  };
}
