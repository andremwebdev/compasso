// Passaggi e indizi di tutti i generatori, riletti dal testo mostrato (controllo generale, D01-15). La risposta giusta la
// controllano già la verifica e i test di ogni generatore: qui si guarda quello che Andrea legge dopo. In una prova con
// errori messi apposta (un segno perso in un passaggio, una formula sbagliata, il risultato dentro un indizio) nessun test
// se ne accorgeva; questi sì.

import { describe, expect, it } from "vitest";

import { moduleCodes } from "../../src/moduli/index";
import { generateExercise, type Exercise, type Level } from "../../src/esercizi";
import { toLatex, type Expr } from "../../src/motore/expr";
import { loadGenerators } from "../strumenti/esporta";
import { equationsWithout, falseIdentities, falseIn, falseOnGraph, numericValue, valuesIn } from "./uguaglianze";

const SEEDS = 30;

/** I generatori che trasformano un'espressione: ogni uguaglianza dei passaggi vale per ogni valore delle lettere. */
const IDENTITIES: ReadonlySet<string> = new Set([
  "V1.M03.A07.g1",
  "V1.M04.A01.g1",
  "V1.M04.A02.g1",
  "V1.M04.A03.g1",
  "V1.M04.A04.g1",
  "V1.M04.A06.g1",
  "V1.M04.A08.g1",
  "V1.M04.A10.g1",
  "V1.M08.A01.g1",
  "V1.M09.A04.g1",
]);

/** Qui si ricava la x da y = f(x). */
const INVERSES: ReadonlySet<string> = new Set(["V1.M08.A05.g1"]);

/** Qui i passaggi spezzano l'equazione in casi, e un caso può non avere le soluzioni dell'altro. */
const BY_CASES: ReadonlySet<string> = new Set(["V1.M05.A07.g1", "V1.M12.A03.g1"]);

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));

/** I numeri della risposta giusta (il valore, gli estremi e i punti di un insieme); per una soluzione fatta di punti, anche le soluzioni. */
function numbersOf({ answer }: Exercise): { readonly wanted: readonly number[]; readonly points: readonly number[] } {
  const value = (end: Expr | string | null): number | null => (end === null || typeof end === "string" ? null : numericValue(toLatex(end)));
  const known = (values: readonly (number | null)[]): number[] => values.filter((item): item is number => item !== null);
  if (answer.kind === "number") return { wanted: known([value(answer.correct)]), points: [] };
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return { wanted: [], points: [] };
  const ends = answer.correct.pieces.map(({ lower, upper }) => [value(lower), value(upper)] as const);
  const isolated = ends.every(([lower, upper]) => lower !== null && upper !== null && near(lower, upper));
  return { wanted: known(ends.flat()), points: isolated ? known(ends.map(([lower]) => lower)) : [] };
}

describe("passaggi e indizi, riletti dal testo", () => {
  it.each(moduleCodes)("%s: i conti scritti sono veri e il risultato sta nei passaggi, non negli indizi", async (module) => {
    const problems: string[] = [];
    for (const generator of await loadGenerators([module])) {
      for (const level of generator.levels as readonly Level[]) {
        let revealed = 0;
        let judged = 0;
        for (let seed = 0; seed < SEEDS; seed += 1) {
          const exercise = generateExercise(generator, level, seed);
          const where = `${generator.code}, livello ${level}, seme ${seed}`;
          const steps = exercise.steps.map((step) => step.text);
          for (const text of [...steps, ...exercise.hints]) {
            for (const equality of falseIn(text)) problems.push(`${where}: non è vero che ${equality}`);
          }
          if (IDENTITIES.has(generator.code)) {
            for (const equality of steps.flatMap(falseIdentities)) problems.push(`${where}: non vale per ogni valore ${equality}`);
          }

          if (INVERSES.has(generator.code)) {
            for (const equality of falseOnGraph(steps.join("\n"))) problems.push(`${where}: non vale sui punti del grafico ${equality}`);
          }

          const { wanted, points } = numbersOf(exercise);
          if (points.length > 0 && !BY_CASES.has(generator.code)) {
            for (const equation of steps.flatMap((text) => equationsWithout(text, points))) problems.push(`${where}: nessuna soluzione verifica ${equation}`);
          }
          if (wanted.length === 0) continue;
          judged += 1;
          // Una percentuale si legge come 12 o come 12%; il numero di Nepero da solo non si riconosce.
          const inSteps = valuesIn(steps.join("\n"));
          const missing = wanted.filter((number) => !near(number, Math.E) && !inSteps.some((read) => near(read, number) || near(100 * read, number)));
          if (missing.length > 0) problems.push(`${where}: nei passaggi non si arriva a ${missing.join(" e ")}`);
          const [inHints, inPrompt] = [valuesIn(exercise.hints.join("\n")), valuesIn(exercise.prompt)];
          if (wanted.every((number) => inHints.some((read) => near(read, number)) && !inPrompt.some((read) => near(read, number)))) revealed += 1;
        }
        // Un numero dell'indizio può coincidere per caso con il risultato; se succede quasi sempre, l'indizio lo svela.
        if (judged > 0 && revealed > 0.6 * judged) problems.push(`${generator.code}, livello ${level}: gli indizi dicono il risultato in ${revealed} esercizi su ${judged}`);
      }
    }
    expect(problems).toEqual([]);
  });

  it("gli errori messi apposta si vedono", () => {
    expect(falseIn("$P = \\frac{1}{2} + \\frac{1}{3} + \\frac{1}{6} = \\frac{2}{3}$")).toHaveLength(1);
    expect(falseIn("$$S = \\pi \\cdot 3 \\cdot (3 + 5) = 48\\pi$$")).toHaveLength(1);
    expect(falseIn("$\\sin^{2}\\alpha = 1 + \\left(\\frac{3}{5}\\right)^{2} = \\frac{16}{25}$")).toHaveLength(1);
    expect(falseIn("$8\\,000 = 8 \\cdot 10^{3}$, $\\sqrt{50} = 5\\sqrt{2}$, $\\log_{2} 8 = 3$, $-3^{2} = -9$, $0{,}1\\overline{6} = \\frac{1}{6}$")).toEqual([]);
    expect(falseIn("Resta $0 = 3$: è impossibile.")).toEqual([]);
    expect(falseIdentities("$(x + 3)^{2} = x^{2} + 9$")).toHaveLength(1);
    expect(falseIdentities("$(x + 3)^{2} = x^{2} + 6x + 9$")).toEqual([]);
    expect(equationsWithout("Porta il $3$ di là: $2x = 7 + 3$.", [2])).toHaveLength(1);
    expect(equationsWithout("Porta il $3$ di là: $2x = 7 - 3$, quindi $x = 2$.", [2])).toEqual([]);
    expect(falseOnGraph("$y = 4x + 3$. Porta $3$ dall'altra parte: $4x = y + 3$.")).toHaveLength(1);
    expect(falseOnGraph("$y = 4x + 3$. Porta $3$ dall'altra parte: $4x = y - 3$, $x = \\dfrac{y - 3}{4}$.")).toEqual([]);
    expect(valuesIn("$$S = \\left(-\\infty; -2\\right) \\cup \\left[\\frac{1}{2}; 3\\right]$$")).toEqual([-2, 0.5, 3]);
  });
});
