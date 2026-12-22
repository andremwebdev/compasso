// Gli elenchi dei generatori (uno per modulo, in src/moduli/vN/mNN.ts): completi, senza doppioni,
// ogni file al suo posto e ogni generatore nel file del suo modulo.

import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { moduleOf } from "../../src/codici";
import { lessonOfSkill } from "../../src/contenuti/programma";
import { findGenerator, findGeneratorInfo, generatorInfos, generatorLevels, loadedGenerators } from "../../src/generatori";
import { loadedModules } from "../../src/moduli/caricamento";

// Tutti i generatori: test/setup.ts carica tutti i moduli prima di ogni file di test.
const generators = loadedGenerators();

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const folder = path.join(root, "src", "generatori");

/** I file dei generatori: tutti i .ts sotto src/generatori/v*, con il percorso relativo. */
function generatorFiles(dir = folder): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return dir === folder && !/^v\d+$/.test(name) ? [] : generatorFiles(full);
    return dir !== folder && name.endsWith(".ts") ? [path.relative(folder, full).split(path.sep).join("/")] : [];
  });
}

/** Dove deve stare un generatore: V1.M06.A04.g1 → v1/m06/a04-g1.ts. */
const fileOf = (code: string): string => {
  const [volume, module, skill, variant] = code.toLowerCase().split(".");
  return `${volume}/${module}/${skill}-${variant}.ts`;
};

describe("elenco dei generatori", () => {
  it("i codici sono unici e si ritrovano", () => {
    const codes = generators.map((generator) => generator.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const generator of generators) expect(findGenerator(generator.code)).toBe(generator);
    // L'indice leggero ha gli stessi generatori, nello stesso ordine.
    expect(generatorInfos.map((info) => info.code)).toEqual(codes);
    for (const generator of generators) expect(findGeneratorInfo(generator.code)?.levels).toEqual(generator.levels);
    expect(findGenerator("V9.M99.A99.g9")).toBeUndefined();
    expect(Object.keys(generatorLevels()).sort()).toEqual([...codes].sort());
  });

  it("ogni generatore è nell'elenco del suo modulo", () => {
    for (const module of loadedModules()) {
      for (const generator of module.generators) expect(moduleOf(generator.code), `${generator.code} in src/moduli per ${module.code}`).toBe(module.code);
    }
  });

  it("un composto combina abilità di base che esistono nel programma e hanno una lezione", () => {
    const composed = new Set(generators.filter((generator) => generator.parts).map((generator) => generator.skill));
    for (const generator of generators) {
      expect(findGeneratorInfo(generator.code)?.parts).toEqual(generator.parts);
      for (const part of generator.parts ?? []) {
        expect(lessonOfSkill(part), `${generator.code}: ${part} non è nel programma`).toBeDefined();
        expect(composed.has(part), `${generator.code}: ${part} è a sua volta un composto`).toBe(false);
      }
    }
  });

  it("ogni file di src/generatori è in elenco, nel posto che corrisponde al suo codice", () => {
    expect(generatorFiles().sort()).toEqual(generators.map((generator) => fileOf(generator.code)).sort());
  });

  it("ogni generatore ha il suo test, che chiama la verifica automatica", () => {
    for (const generator of generators) {
      const test = path.join(root, "test", "generatori", fileOf(generator.code).replace(/\.ts$/, ".test.ts"));
      expect(statSync(test).isFile(), `manca ${test}`).toBe(true);
    }
  });
});
