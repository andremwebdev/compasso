// Le frasi false trovate dal controllo generale (docs/controllo/RIEPILOGO.md, cause K5, K8 e K10): non devono
// tornare, nemmeno copiate in un'altra lezione. Dove la regola che le sostituisce si può provare con i numeri,
// il test la prova.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { allProofs } from "../../src/app/ripasso/cards";
import { contentIndex } from "../../src/moduli/indice";

/** Il testo di tutte le lezioni del Volume 1, come sta nei file. */
const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../src/contenuti/v1");
const everything = readdirSync(folder, { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".md"))
  .map((file) => ({ file, text: readFileSync(path.join(folder, file), "utf8") }));

/** Difetto → le frasi (senza badare agli spazi) che non devono più esserci in nessuna lezione. */
const GONE: Readonly<Record<string, readonly string[]>> = {
  "D05-08": [
    "Il numero $M - 1$ è un numero naturale.",
    "Ma $1 \\le 0$ è falsa: quindi $M$ non è un numero naturale.",
    "il numero $N$ dà resto $0$, perché $p$ divide il prodotto",
  ],
  "D06-26": [
    "Se $f$ è strettamente crescente, $f(x_1) \\le f(x_2)$",
    "Per ogni $x \\in A$ esiste uno e un solo $y \\in B$ con $f(x) = y$.",
  ],
  // Domande lampo con più di una risposta vera.
  "D05-09": ["Quale di questi numeri **non** può essere uno zero", "- [ ] Ha grado minore di $5$."],
};

describe("frasi false corrette", () => {
  it("le lezioni ci sono tutte", () => {
    expect(everything.length).toBeGreaterThanOrEqual(contentIndex.filter((module) => module.code.startsWith("V1")).reduce((sum, module) => sum + module.lessons.length, 0));
  });

  for (const [defect, phrases] of Object.entries(GONE)) {
    it(`${defect}: la frase falsa non c'è più`, () => {
      const flat = (text: string): string => text.replace(/\s+/g, " ");
      const found = phrases.flatMap((phrase) => everything.filter(({ text }) => flat(text).includes(flat(phrase))).map(({ file }) => `${file}: ${phrase}`));
      expect(found).toEqual([]);
    });
  }
});

describe("versioni sbagliate delle dimostrazioni (D05-08, D06-26)", () => {
  /** I passaggi (da 1) di una dimostrazione. */
  const stepOf = (theorem: string, number: number) => {
    const step = allProofs().find((entry) => entry.theorem === theorem)?.steps[number - 1];
    if (!step) throw new Error(`manca il passaggio ${number} di ${theorem}`);
    return step;
  };

  it("i cinque passaggi hanno ancora una versione sbagliata, diversa da quella vera", () => {
    for (const [theorem, number] of [["V1.M01.T04", 2], ["V1.M01.T04", 5], ["V1.M02.T01", 5], ["V1.M08.T03", 3], ["V1.M08.T01", 5]] as const) {
      const step = stepOf(theorem, number);
      expect(step.wrong.length, `${theorem}, passaggio ${number}`).toBeGreaterThanOrEqual(1);
      for (const wrong of step.wrong) expect(wrong.text).not.toBe(step.text);
    }
  });

  it("dividendo p per N (e non N per p) il resto è p, mai 1: la versione sbagliata è falsa davvero", () => {
    const primes = [2, 3, 5, 7, 11, 13];
    for (let k = 1; k <= primes.length; k += 1) {
      const product = primes.slice(0, k).reduce((a, b) => a * b, 1) + 1;
      for (let p = 2; p < product && p < 60; p += 1) expect(p % product).toBe(p);
    }
  });
});
