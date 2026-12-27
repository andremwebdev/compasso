// Le forme di un generatore escono davvero (controllo generale, D01-10 e D02-29). Se una forma ha poche sbagliate diverse e
// si sceglie di nuovo a ogni tentativo, sparisce in silenzio: queste erano scritte nel codice e non uscivano mai, o quasi. E
// dove «impossibile» usciva due volte su tre, si rispondeva senza fare conti.

import { describe, expect, it } from "vitest";

import { generateExercise, type Exercise, type Level } from "../../src/esercizi";
import { moduleOf } from "../../src/codici";
import { loadGenerators } from "../strumenti/esporta";

const SEEDS = 400;

type Shape = (exercise: Exercise) => boolean;
const written = (pattern: RegExp): Shape => ({ prompt }) => pattern.test(prompt);
const impossible: Shape = ({ answer }) => answer.kind === "set" && answer.correct.kind === "realset" && answer.correct.pieces.length === 0;

/** Generatore, livello, forma, e tra quali parti di tutti gli esercizi deve stare. */
const SHAPES: readonly (readonly [string, Level, string, Shape, readonly [number, number]])[] = [
  ["V1.M02.A09.g1", 1, "da base dieci a base due", written(/^Come si scrive/), [0.2, 0.5]],
  ["V1.M03.A05.g1", 3, "prodotto di due radici", written(/\\cdot \\sqrt/), [0.15, 0.6]],
  ["V1.M04.A02.g1", 3, "prodotto di tre binomi", written(/: \$(?:\\left\([^()]*\\right\)){3}\$/), [0.1, 0.5]],
  ["V1.M05.A01.g1", 3, "impossibile", impossible, [0.1, 0.45]],
  ["V1.M05.A02.g1", 1, "equazione pura", written(/\$\d*x\^\{2\} (?:= \d+|- \d+ = 0)\$/), [0.1, 0.4]],
  ["V1.M05.A05.g1", 3, "impossibile", impossible, [0.1, 0.4]],
  ["V1.M05.A06.g1", 3, "impossibile", impossible, [0.1, 0.45]],
  ["V1.M05.A06.g1", 3, "due radici, con una soluzione", (exercise) => written(/\\sqrt.*= \\sqrt/)(exercise) && !impossible(exercise), [0.05, 0.4]],
  ["V1.M05.A07.g1", 2, "|A| + c = d", written(/\\right\| [+-] \d+ = -?\d+\$/), [0.1, 0.5]],
  ["V1.M05.A07.g1", 3, "impossibile", impossible, [0.1, 0.45]],
  ["V1.M08.A01.g1", 3, "funzione di terzo grado", written(/x\^\{3\}/), [0.15, 0.5]],
  ["V1.M09.A03.g1", 3, "logaritmi uno dentro l'altro", written(/\\left\(\\l(?:og|n)/), [0.05, 0.4]],
  ["V1.M10.A10.g1", 3, "omogenea di secondo grado", written(/\\sin \w+\\cos/), [0.15, 0.5]],
  ["V1.M10.A10.g1", 3, "di secondo grado in una sola funzione", (exercise) => written(/\\sin\^\{2\}/)(exercise) && !written(/\\sin \w+\\cos/)(exercise), [0.15, 0.6]],
  ["V1.M11.A05.g1", 3, "dalle aree al lato", written(/hanno aree/), [0.15, 0.6]],
  ["V1.M11.A11.g1", 4, "la sfera nell'acqua", written(/acqua/), [0.1, 0.5]],
];

describe("le forme scritte in un generatore escono tutte", () => {
  it.each(SHAPES)("%s, livello %i: %s", async (code, level, _shape, matches, [least, most]) => {
    const generator = (await loadGenerators([moduleOf(code as "V1.M01.A01.g1")])).find((item) => item.code === code);
    if (!generator) throw new Error(`manca ${code}`);
    let found = 0;
    for (let seed = 0; seed < SEEDS; seed += 1) if (matches(generateExercise(generator, level, seed))) found += 1;
    expect(found / SEEDS).toBeGreaterThanOrEqual(least);
    expect(found / SEEDS).toBeLessThanOrEqual(most);
  });
});
