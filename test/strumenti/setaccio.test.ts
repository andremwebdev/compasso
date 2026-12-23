import { describe, expect, it } from "vitest";
import { generateExercise } from "../../src/esercizi";
import { findGenerator } from "../../src/generatori";
import { Rng } from "../../src/motore/random/rng";
import { examReport, mostAlike, sieve } from "./setaccio";

describe("il setaccio dei generatori", () => {
  it("l'opzione più simile alle altre è quella con più pezzi in comune", () => {
    expect(mostAlike(["$(1; 3)$", "$[1; 3)$", "$(1; 3]$", "$(3; 7)$"])).toEqual([0]);
    expect(mostAlike(["$1$", "$2$", "$3$"])).toEqual([0, 1, 2]);
  });

  it("gira su un generatore, dice dove guardare e non cambia gli esercizi", async () => {
    const pick = Rng.prototype.pick;
    const before = generateExercise(findGenerator("V1.M06.A04.g1")!, 4, 1000).prompt;
    const found = await sieve({ codes: ["V1.M06.A04"], seeds: 60, firstSeed: 1000 });
    for (const item of found) expect(item.where).toMatch(/^V1\.M06\.A04\.g1 livello [1-4]$/);
    // L'ascolto delle estrazioni si toglie sempre: gli esercizi restano quelli.
    expect(Rng.prototype.pick).toBe(pick);
    expect(generateExercise(findGenerator("V1.M06.A04.g1")!, 4, 1000).prompt).toBe(before);
  }, 60_000);

  it("il rapporto sulle simulazioni conta aree e ripetizioni", async () => {
    const report = await examReport(3, 1);
    expect(report[0]).toContain("Prove: 3");
    expect(report[1]).toContain("0 prove");
  }, 60_000);
});
