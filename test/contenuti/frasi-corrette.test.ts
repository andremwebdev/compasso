// Le frasi false trovate dal controllo generale (docs/controllo/RIEPILOGO.md, cause K5, K8 e K10): non devono
// tornare, nemmeno copiate in un'altra lezione. Dove la regola che le sostituisce si può provare con i numeri,
// il test la prova.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { allProofs } from "../../src/app/ripasso/cards";
import { contentIndex } from "../../src/moduli/indice";
import { equivalent } from "../../src/motore/equivalence/equivalence";
import { parseExpression } from "../../src/motore/parser";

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
  "D05-06": [
    "una somma di quadrati $A^2 + B^2$ non si scompone",
    "Una somma di quadrati non si scompone.",
    "ha $AB$ e non $2AB$, e non si scompone",
    "Il secondo fattore (falso quadrato) non si scompone.",
    "il falso quadrato non si scompone.",
  ],
  "D05-07": ["o come valore approssimato. :::esempio", "e si legge l'ordine di grandezza del risultato. :::"],
  "D06-01": ["il prodotto risulta negativo per $x > 3$ e la soluzione diventa $-1 < x < 3$", "come se ci fossero due zeri distinti finisce per scartare dei numeri che vanno bene"],
  "D06-02": ["Un fattore che non si annulla mai, come $x^2 + 1$ ($\\Delta < 0$), ha una riga di soli «$+$»"],
  "D06-04": ["cambia solo un simbolo per sistema"],
  "D06-22": ["nei due casi seno e coseno hanno segni opposti"],
  "D07-04": ["Non ci sono altri criteri. **Tre angoli**", "né due lati con un angolo non compreso. :::", "con l'ipotenusa $OP$ in comune e i cateti $r$ congruenti. :::esempio"],
  "D07-09": ["le medie delle coordinate dei tre vertici, divise per $3$"],
  "D07-11": ["Si comincia dalla tappa con più vincoli, così il numero di possibilità delle altre non dipende dalle scelte fatte."],
  "D06-10": ["Radice al denominatore: radicando $> 0$.", "Con una radice al denominatore la condizione è $> 0$, non $\\ge 0$.", "(strettamente positivi se la radice sta al denominatore)", "Se la radice sta **al denominatore**, le due condizioni si fondono", "- Radice al denominatore o logaritmo di un logaritmo"],
  "D05-10": ["sono infinite e non si ripetono mai"],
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

/** Il testo di una lezione, su una riga sola. */
const lesson = (file: string): string => (everything.find((item) => item.file === file)?.text ?? "").replace(/\s+/g, " ");
const samples = Array.from({ length: 121 }, (_, k) => -15 + k / 4);

describe("il segno di un prodotto (D06-01, D06-02)", () => {
  it("con la riga «− 0 +» al posto di quella del quadrato esce x < −1 ∨ x > 3, come dice il riquadro", () => {
    // (x − 3)² preso con il segno di x − 3.
    const mistaken = samples.filter((x) => Math.sign(x - 3) * Math.sign(x + 1) > 0);
    expect(mistaken).toEqual(samples.filter((x) => x < -1 || x > 3));
    const right = (x: number): boolean => (x - 3) ** 2 * (x + 1) > 0;
    // I due numeri citati: 0 va bene e si perde, −2 non va bene ed entra.
    expect([right(0), mistaken.includes(0), right(-2), mistaken.includes(-2)]).toEqual([true, false, false, true]);
    expect(lesson("m06/l03.md")).toContain("la soluzione diventa $x < -1 \\lor x > 3$");
    expect(lesson("m06/l03.md")).toContain("$9 \\cdot 1 = 9 > 0$");
  });

  it("un fattore sempre negativo non si toglie e basta: si gira il verso", () => {
    // L'esempio della lezione, che è il seme 31 del livello 3 di V1.M06.A03.
    const solution = samples.filter((x) => (-x * x - 3) * (x - 6) * (x - 2) >= 0);
    expect(solution).toEqual(samples.filter((x) => (x - 6) * (x - 2) <= 0));
    expect(solution).not.toEqual(samples.filter((x) => (x - 6) * (x - 2) >= 0));
    expect(lesson("m06/l03.md")).toContain("Un fattore sempre **negativo**");
  });
});

describe("il dominio con una radice al denominatore (D06-10)", () => {
  const exists = (f: (x: number) => number) => (x: number): boolean => Number.isFinite(f(x));

  it("«radicando > 0» vale solo se il denominatore è la radice da sola", () => {
    const alone = exists((x) => 1 / Math.sqrt(x + 4));
    const minusOne = exists((x) => 1 / (Math.sqrt(x + 4) - 1));
    const plusOne = exists((x) => 1 / (Math.sqrt(x + 4) + 1));
    expect(samples.filter(alone)).toEqual(samples.filter((x) => x > -4));
    // Gli altri due domini, scritti nella lezione: [−4; −3) ∪ (−3; +∞) e [−4; +∞).
    expect(samples.filter(minusOne)).toEqual(samples.filter((x) => x >= -4 && x !== -3));
    expect(samples.filter(plusOne)).toEqual(samples.filter((x) => x >= -4));
    expect(lesson("m08/l02.md")).toContain("$D = [-4;\\ -3) \\cup (-3;\\ +\\infty)$");
    expect(lesson("m08/l02.md")).toContain("$D = [-4;\\ +\\infty)$");
  });
});

describe("radice e ≤ (D03-02, D06-04)", () => {
  it("√A ≤ B vuole B ≥ 0: con B > 0 si perde il punto dove A e B valgono zero insieme", () => {
    const right = (x: number): boolean => Math.sqrt(6 * x + 12) <= x + 2;
    const system = (x: number): boolean => 6 * x + 12 >= 0 && x + 2 >= 0 && 6 * x + 12 <= (x + 2) ** 2;
    const strict = (x: number): boolean => 6 * x + 12 >= 0 && x + 2 > 0 && 6 * x + 12 <= (x + 2) ** 2;
    expect(samples.filter(system)).toEqual(samples.filter(right));
    expect(samples.filter(right)).toEqual(samples.filter((x) => x === -2 || x >= 4));
    expect(samples.filter(strict)).toEqual(samples.filter((x) => x >= 4));
    // La lezione porta proprio questo esempio.
    expect(lesson("m06/l06.md")).toContain("$\\sqrt{6x + 12} \\le x + 2$");
  });
});

describe("somme di quadrati e falsi quadrati (D05-06)", () => {
  const same = (a: string, b: string): boolean => {
    const [first, second] = [parseExpression(a), parseExpression(b)];
    return first.ok && second.ok && equivalent(first.value, second.value);
  };

  it("con A e B di grado più alto si scompongono: gli esempi della lezione sono veri", () => {
    expect(same("x^4 + 4", "(x^2 + 2x + 2)(x^2 - 2x + 2)")).toBe(true);
    expect(same("x^4 + x^2 + 1", "(x^2 + x + 1)(x^2 - x + 1)")).toBe(true);
    expect(same("x^6 - 1", "(x + 1)(x^2 - x + 1)(x - 1)(x^2 + x + 1)")).toBe(true);
    expect(lesson("m04/l07.md")).toContain("$x^4 + 4 = \\left(x^2 + 2x + 2\\right)\\left(x^2 - 2x + 2\\right)$");
    expect(lesson("m04/l07.md")).toContain("$x^6 - 1");
  });

  it("con A = kx e B un numero no: il discriminante è negativo", () => {
    for (const k of [1, 2, 3, 5]) {
      for (const b of [1, 2, 3, 7]) {
        expect(0 - 4 * k * k * b * b).toBeLessThan(0); // (kx)² + b²
        for (const sign of [1, -1]) expect((sign * k * b) ** 2 - 4 * k * k * b * b).toBeLessThan(0); // (kx)² ± kb·x + b²
      }
    }
  });
});

describe("stime con una cifra significativa (D05-07)", () => {
  it("l'ordine di grandezza può essere sbagliato solo quando la stima viene tra 3 e 6, come avvisa la lezione", () => {
    const order = (value: number): number => {
      const exponent = String(value).length - 1;
      return value >= 5 * 10 ** exponent ? exponent + 1 : exponent;
    };
    const doubtful: number[] = [];
    // Le mantisse da 1,00 a 9,99, in centesimi: il conto è tutto tra interi.
    for (let a = 100; a < 1000; a += 3) {
      for (let b = a; b < 1000; b += 1) {
        const estimate = Math.floor((a + 50) / 100) * Math.floor((b + 50) / 100);
        if (order(estimate * 10_000) !== order(a * b)) doubtful.push(estimate / 10 ** (String(estimate).length - 1));
      }
    }
    expect(doubtful.length).toBeGreaterThan(1000);
    expect(Math.min(...doubtful)).toBe(3);
    expect(Math.max(...doubtful)).toBe(6);
    const text = lesson("m03/l07.md");
    expect(text.split("da $3$ a $6$").length - 1).toBeGreaterThanOrEqual(2);
    // L'esempio della lezione, che è il seme 3042 di V1.M03.A08: stima 4, prodotto vero 5,754.
    expect(1370 * 0.0042).toBeCloseTo(5.754, 9);
    expect(text).toContain("$1{,}37 \\cdot 4{,}2 = 5{,}754$");
  });
});

describe("triangoli rettangoli e numeri pari (D07-04, D07-11)", () => {
  it("due lati e un angolo non compreso: con 30° escono due triangoli, con l'angolo retto uno solo", () => {
    // Il terzo lato BC, dati AB, AC e l'angolo in B: AC² = AB² + BC² − 2·AB·BC·cos B.
    const thirdSides = (ab: number, ac: number, b: number): number[] => {
      const half = ab * Math.cos((b * Math.PI) / 180);
      const delta = half * half - (ab * ab - ac * ac);
      return delta < 0 ? [] : [half - Math.sqrt(delta), half + Math.sqrt(delta)].filter((side) => side > 1e-9);
    };
    expect(thirdSides(6, 4, 30)).toHaveLength(2);
    // Angolo retto: AB cateto e AC ipotenusa. Resta un solo valore, quello di Pitagora.
    expect(thirdSides(5, 13, 90)).toHaveLength(1);
    expect(thirdSides(5, 13, 90)[0]).toBeCloseTo(12, 9);
    expect(lesson("m11/l03.md")).toContain("ipotenusa");
  });

  it("i numeri di tre cifre tutte diverse: 320 dispari e 328 pari, contati uno per uno", () => {
    const all = Array.from({ length: 900 }, (_, k) => String(100 + k)).filter((n) => new Set(n).size === 3);
    const even = all.filter((n) => Number(n) % 2 === 0);
    expect([all.length, even.length, all.length - even.length]).toEqual([648, 328, 320]);
    expect([even.filter((n) => n.endsWith("0")).length, even.filter((n) => !n.endsWith("0")).length]).toEqual([1 * 9 * 8, 4 * 8 * 8]);
    expect(lesson("m13/l01.md")).toContain("$72 + 256 = 328$");
  });
});
