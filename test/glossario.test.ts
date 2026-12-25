// I simboli del glossario e la ricerca (difetto DA-03): ogni simbolo usato nelle lezioni e negli esercizi ha la sua
// voce, e la ricerca trova simboli, termini e teoremi anche con altre parole.

import { describe, expect, it } from "vitest";
import { findReference, glossaryEntries, searchGlossary } from "../src/app/lezione/glossary";
import { renderRichText } from "../src/app/testo/render";
import { isLessonCode } from "../src/codici";
import { lessonCodes, lessonSource } from "../src/contenuti";
import { splitInline } from "../src/contenuti/formato";
import { generateExercise } from "../src/esercizi";
import { loadedGenerators } from "../src/generatori";
import { SYMBOL_GROUPS, SYMBOLS } from "../src/glossario/symbols";

/** Comandi LaTeX che non sono simboli: impaginazione, spazi, frazioni, caratteri. */
const LAYOUT = new Set(
  String.raw`\frac \dfrac \tfrac \left \right \big \bigl \bigr \Big \text \mathrm \begin \end \hline \quad \qquad \displaystyle \underbrace \mathbb \operatorname \mathcal \, \; \! \\`
    .split(" ")
    .concat("\\ ", "\\$"),
);

/** I simboli di una formula: i comandi, e per i nomi scritti a lettere il comando con il nome. */
function symbolsIn(latex: string): string[] {
  const named = [...latex.matchAll(/\\(?:mathbb|operatorname|mathcal)\{[^}]*\}/g)].map((match) => match[0]);
  return [...named, ...(latex.match(/\\(?:[a-zA-Z]+|[^a-zA-Z])/g) ?? [])].filter((command) => !LAYOUT.has(command));
}
const mathIn = (text: string): string[] => splitInline(text).flatMap((segment) => (segment.kind === "math" ? [segment.latex] : []));

const explained = new Set(SYMBOLS.flatMap((symbol) => symbol.commands ?? []));

describe("i simboli del glossario", () => {
  it("codici unici, gruppi veri, lezioni che esistono", () => {
    expect(new Set(SYMBOLS.map((symbol) => symbol.code)).size).toBe(SYMBOLS.length);
    for (const symbol of SYMBOLS) {
      expect(symbol.code).toMatch(/^simbolo-[a-z-]+$/);
      expect(Object.keys(SYMBOL_GROUPS)).toContain(symbol.group);
      if (isLessonCode(symbol.lesson)) expect(lessonCodes, symbol.code).toContain(symbol.lesson);
      else expect(["V2", "V3"], symbol.code).toContain(symbol.lesson);
    }
  });

  it("ogni testo si disegna, dice qualcosa e i suoi rimandi si aprono", () => {
    for (const symbol of SYMBOLS) {
      const html = renderRichText(`$${symbol.latex}$\n\n${symbol.body}`);
      expect(html, symbol.code).not.toMatch(/katex-error|@@/);
      expect(symbol.body.length, symbol.code).toBeGreaterThan(50);
      for (const [, target] of symbol.body.matchAll(/\[\[([^\]|]+)/g)) expect(findReference(target as string)?.body, `${symbol.code}: ${target}`).toBeTruthy();
      expect(findReference(symbol.code), symbol.code).toMatchObject({ kind: "simbolo", name: symbol.name });
    }
  });

  it("ogni simbolo delle lezioni ha la sua voce", () => {
    const missing = new Map<string, string>();
    for (const code of lessonCodes) {
      for (const command of mathIn(lessonSource(code) ?? "").flatMap(symbolsIn)) if (!explained.has(command)) missing.set(command, code);
    }
    expect(Object.fromEntries(missing)).toEqual({});
  });

  it("ogni simbolo degli esercizi ha la sua voce", () => {
    const missing = new Map<string, string>();
    for (const generator of loadedGenerators()) {
      for (const level of generator.levels) {
        for (let seed = 0; seed < 10; seed++) {
          const { prompt, steps, hints } = generateExercise(generator, level, seed);
          for (const text of [prompt, ...steps.map((step) => step.text), ...hints]) {
            for (const command of mathIn(text).flatMap(symbolsIn)) if (!explained.has(command)) missing.set(command, generator.code);
          }
        }
      }
    }
    expect(Object.fromEntries(missing)).toEqual({});
  });

  it("nessuna voce per simboli che non compaiono: i comandi dichiarati si usano davvero", () => {
    const used = new Set(SYMBOLS.flatMap((symbol) => mathIn(`$${symbol.latex}$ ${symbol.body}`).flatMap(symbolsIn)));
    expect([...explained].filter((command) => !used.has(command) && ![String.raw`\land`, String.raw`\neq`, String.raw`\leq`, String.raw`\geq`, String.raw`\ldots`, String.raw`\cdots`, String.raw`\Longrightarrow`, String.raw`\binom`].includes(command))).toEqual([]);
  });
});

describe("la ricerca", () => {
  const symbols = (query: string): string[] => searchGlossary(query).symbols.map((symbol) => symbol.code);
  const terms = (query: string): string[] => searchGlossary(query).terms.map((entry) => entry.term);
  const theorems = (query: string): string[] => searchGlossary(query).theorems.map((theorem) => theorem.name);

  it("trova un simbolo dal nome, da un'altra parola o dal carattere", () => {
    expect(symbols("unione")[0]).toBe("simbolo-unione");
    expect(symbols("inclusione")).toEqual(expect.arrayContaining(["simbolo-contenuto", "simbolo-contenuto-proprio"]));
    expect(symbols("⊆")).toEqual(["simbolo-contenuto"]);
    expect(symbols("∉")).toEqual(["simbolo-non-appartiene"]);
    expect(symbols("∈")).toEqual(["simbolo-appartiene"]);
    expect(symbols("≠")).toEqual(["simbolo-diverso"]);
  });

  it("trova un termine senza badare a maiuscole, accenti, trattini e ordine delle parole", () => {
    expect(terms("probabilità")[0]).toMatch(/probabilita/);
    expect(terms("PROBABILITA")).toEqual(terms("probabilità"));
    expect(terms("divisore comune")).toContain("massimo-comune-divisore");
    expect(terms("frazione")[0]).toBe("frazione");
  });

  it("trova un teorema dal nome", () => {
    expect(theorems("pitagora")).toEqual([expect.stringMatching(/Pitagora/)]);
  });

  it("senza testo non dà niente; con una parola che non c'è, neanche", () => {
    for (const query of ["", "   ", "zzz"]) expect(searchGlossary(query)).toEqual({ symbols: [], terms: [], theorems: [] });
    expect(glossaryEntries.length).toBeGreaterThan(290);
  });
});
