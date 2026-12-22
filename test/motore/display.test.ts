import { describe, expect, it } from "vitest";
import {
  extrema, realZeros, signStudySteps, signTable, signTableToLatex, solutionFromSigns, systemToLatex, variationTable,
  variationTableToLatex, type SignRelation,
} from "../../src/motore/display";
import { EngineError } from "../../src/motore/errors";
import { evaluate, num, relation, sym, toLatex } from "../../src/motore/expr";
import { Rng } from "../../src/motore/random/rng";
import {
  allReals, atLeast, closed, emptySet, greaterThan, lessThan, open, points, realSet, setContains, setsEqual, setToLatex, type RealSet,
} from "../../src/motore/sets";
import { draws, drawsText, parse } from "./helpers";

describe("zeri reali di un polinomio", () => {
  it("razionali e con radicali, in ordine crescente", () => {
    expect(realZeros(parse("(x-1)(x+2)")).map(toLatex)).toEqual(["-2", "1"]);
    expect(realZeros(parse("x^2-2")).map(toLatex)).toEqual(["-\\sqrt{2}", "\\sqrt{2}"]);
    expect(realZeros(parse("x^2+1"))).toEqual([]);
    expect(realZeros(parse("(2x-1)^2 (x^2-x-1)")).map(toLatex)).toEqual(["\\frac{1 - \\sqrt{5}}{2}", "\\frac{1}{2}", "\\frac{1 + \\sqrt{5}}{2}"]);
    expect(realZeros(parse("7"))).toEqual([]);
    expect(realZeros(parse("t^2-9"), "t").map(toLatex)).toEqual(["-3", "3"]);
    expect(() => realZeros(parse("sin x"))).toThrow(EngineError);
    expect(() => realZeros(parse("x^3-2"))).toThrow(EngineError);
  });
});

describe("tabella dei segni", () => {
  const table = signTable([{ expr: parse("x-1") }, { expr: parse("x+2"), role: "denominator" }]);

  it("i dati: punti, una riga per fattore, riga del risultato", () => {
    expect(table.points.map(toLatex)).toEqual(["-2", "1"]);
    expect(table.rows.map((row) => [row.label, row.cells.join(" ")])).toEqual([
      ["x - 1", "- - - 0 +"],
      ["x + 2", "- 0 + + +"],
    ]);
    expect([table.result.label, table.result.cells.join(" ")]).toEqual(["\\frac{x - 1}{x + 2}", "+ undefined - 0 +"]);
  });

  it("la soluzione della disequazione si legge dall'ultima riga", () => {
    const solutions = (["<", "<=", ">", ">="] as SignRelation[]).map((op) => setToLatex(solutionFromSigns(table, op)));
    expect(solutions).toEqual([
      "\\left(-2; 1\\right)",
      "\\left(-2; 1\\right]",
      "\\left(-\\infty; -2\\right) \\cup \\left(1; +\\infty\\right)",
      "\\left(-\\infty; -2\\right) \\cup \\left[1; +\\infty\\right)",
    ]);
  });

  it("LaTeX e passaggi dello studio del segno", () => {
    expect(signTableToLatex(table)).toBe(
      "\\begin{array}{c|ccccc} x &  & -2 &  & 1 &  \\\\ \\hline x - 1 & - & - & - & 0 & + \\\\ x + 2 & - & 0 & + & + & + \\\\ \\hline \\frac{x - 1}{x + 2} & + & \\nexists & - & 0 & + \\end{array}",
    );
    draws(signTableToLatex(table));
    const study = signStudySteps(table, ">=");
    expect(setToLatex(study.solution)).toBe("\\left(-\\infty; -2\\right) \\cup \\left[1; +\\infty\\right)");
    expect(study.steps.map((step) => step.text.slice(0, 40))).toEqual([
      "Studia il segno di $x - 1$: si annulla p",
      "Studia il segno di $x + 2$: si annulla p",
      "Riporta i segni in una tabella e, colonn",
      "La disequazione chiede dove $\\frac{x - 1",
    ]);
    for (const step of study.steps) {
      drawsText(step.text);
      if (step.formula) draws(step.formula);
    }
  });

  it("zeri doppi, fattori senza zeri, zeri dati dal generatore, punti in più", () => {
    const square = signTable([{ expr: parse("(x-1)^2") }, { expr: parse("x^2+1") }, { expr: parse("x") }]);
    expect(square.result.cells.join(" ")).toBe("- 0 + 0 +");
    expect(setToLatex(solutionFromSigns(square, ">="))).toBe("\\left[0; +\\infty\\right)");
    expect(setToLatex(solutionFromSigns(square, "<="))).toBe("\\left(-\\infty; 0\\right] \\cup \\left\\{1\\right\\}");
    expect(setToLatex(solutionFromSigns(square, ">"))).toBe("\\left(0; 1\\right) \\cup \\left(1; +\\infty\\right)");
    // ln x si annulla in 1 e non esiste per x ≤ 0: lo zero lo indica il generatore, lo 0 è un punto in più.
    const log = signTable([{ expr: parse("ln x"), zeros: [num(1)] }, { expr: parse("x-3") }], { extraPoints: [num(0)] });
    expect(log.points.map(toLatex)).toEqual(["0", "1", "3"]);
    expect(log.result.cells.join(" ")).toBe("undefined undefined + 0 - 0 +");
    expect(setToLatex(solutionFromSigns(log, "<"))).toBe("\\left(1; 3\\right)");
    const never = signTable([{ expr: parse("x^2+1") }]);
    expect([never.points, never.result.cells]).toEqual([[], ["+"]]);
    expect(setToLatex(solutionFromSigns(never, ">"))).toBe("\\mathbb{R}");
    expect(setToLatex(solutionFromSigns(never, "<="))).toBe("\\emptyset");
    expect(signTable([{ expr: parse("t-2") }], { variable: "t", label: "f(t)" }).result.label).toBe("f(t)");
    expect(signTable([{ expr: num(-2) }, { expr: parse("x") }]).result.cells.join(" ")).toBe("+ 0 -");
    for (const t of [square, log, never]) draws(signTableToLatex(t));
    // Uno zero non indicato si nota: meglio un errore del generatore che una tabella sbagliata.
    expect(() => signTable([{ expr: parse("sin x"), zeros: [] }], { extraPoints: [num(0)] })).toThrow(EngineError);
    expect(() => signTable([])).toThrow(EngineError);
  });

  it("a tappeto: la soluzione letta dalla tabella coincide con il segno calcolato punto per punto", () => {
    const rng = new Rng("segni-tappeto");
    const x = sym("x");
    for (let round = 0; round < 200; round++) {
      const factors = Array.from({ length: rng.int(1, 4) }, () => {
        const kind = rng.int(0, 5);
        const expr =
          kind === 0 ? parse(`x^2-${rng.int(1, 6)}`) : kind === 1 ? parse(`x^2+${rng.int(1, 4)}`) : parse(`${rng.intExcept(-3, 3)}x+${rng.int(-6, 6)}`);
        return { expr, role: rng.bool(0.3) ? ("denominator" as const) : ("numerator" as const) };
      });
      const table = signTable(factors);
      draws(signTableToLatex(table));
      const value = (at: number): number =>
        factors.reduce((product, factor) => {
          const v = evaluate(factor.expr, { x: at });
          return factor.role === "denominator" ? (v === 0 ? NaN : product / v) : product * v;
        }, 1);
      for (const op of ["<", "<=", ">", ">="] as SignRelation[]) {
        const solution = solutionFromSigns(table, op);
        // Punti di prova razionali: quarti tra −8 e 8, zeri razionali compresi.
        for (let k = -32; k <= 32; k++) {
          const v = value(k / 4);
          const expected = Number.isNaN(v) ? false : op === "<" ? v < 0 : op === "<=" ? v <= 0 : op === ">" ? v > 0 : v >= 0;
          expect(setContains(solution, parse(`${k}/4`)), `${table.result.label} ${op} 0 in ${k}/4`).toBe(expected);
        }
      }
      expect(x.name).toBe("x");
    }
  });
});

describe("tabella dei segni ristretta a un dominio", () => {
  const cells = (table: ReturnType<typeof signTable>): string[] => [...table.rows, table.result].map((row) => row.cells.map((cell) => (cell === "outside" ? "/" : cell)).join(" "));
  const positive = greaterThan(0);

  it("x > 0: gli estremi del dominio sono punti, fuori non c'è nessun segno, gli zeri fuori spariscono", () => {
    const table = signTable([{ expr: parse("x-1") }, { expr: parse("x+3"), role: "denominator" }], { domain: positive });
    expect(table.points.map(toLatex)).toEqual(["0", "1"]);
    expect(cells(table)).toEqual(["/ / - 0 +", "/ / + + +", "/ / - 0 +"]);
    expect(table.domain && setsEqual(table.domain, positive)).toBe(true);
    // Senza il dominio la soluzione di «< 0» arriverebbe fino a −3, e quella di «> 0» avrebbe anche x < −3.
    expect(setToLatex(solutionFromSigns(table, "<"))).toBe("\\left(0; 1\\right)");
    expect(setToLatex(solutionFromSigns(table, ">="))).toBe("\\left[1; +\\infty\\right)");
    expect(signTableToLatex(table)).toBe(
      "\\begin{array}{c|ccccc} x &  & 0 &  & 1 &  \\\\ \\hline x - 1 & / & / & - & 0 & + \\\\ x + 3 & / & / & + & + & + \\\\ \\hline \\frac{x - 1}{x + 3} & / & / & - & 0 & + \\end{array}",
    );
    draws(signTableToLatex(table));
  });

  it("una fratta con ln x (docs/COMPOSTI.md, esempio C4): (ln x − 1)/(ln x + 1) ≥ 0", () => {
    const table = signTable(
      [{ expr: parse("ln x - 1"), zeros: [parse("e")] }, { expr: parse("ln x + 1"), role: "denominator", zeros: [parse("1/e")] }],
      { domain: positive },
    );
    expect(cells(table)).toEqual(["/ / - - - 0 +", "/ / - 0 + + +", "/ / + undefined - 0 +"]);
    const { solution } = signStudySteps(table, ">=");
    expect(setsEqual(solution, realSet(open(0, parse("1/e")), atLeast(parse("e"))))).toBe(true);
  });

  it("i passaggi dicono il dominio per primo e la soluzione resta lì dentro", () => {
    const table = signTable([{ expr: parse("x-1") }, { expr: parse("x+3"), role: "denominator" }], { domain: positive });
    const study = signStudySteps(table, "<");
    expect(setToLatex(study.solution)).toBe("\\left(0; 1\\right)");
    expect(study.steps.map((step) => step.text)).toEqual([
      "Prima il dominio: fuori da questi valori la disequazione non ha senso, quindi il segno si studia solo qui dentro.",
      "Studia il segno di $x - 1$: si annulla per $x = 1$.",
      "Studia il segno di $x + 3$: nel dominio non si annulla mai.",
      "Riporta i segni in una tabella e, colonna per colonna, applica la regola dei segni. Dove si annulla un denominatore il risultato non esiste. Le caselle con $/$ sono fuori dal dominio.",
      "La disequazione chiede dove $\\frac{x - 1}{x + 3}$ è negativo: si leggono gli intervalli dall'ultima riga, senza uscire dal dominio.",
    ]);
    expect(study.steps[0]?.formula).toBe("x > 0");
    expect(study.steps.at(-1)?.formula).toBe("S = \\left(0; 1\\right)");
    for (const step of study.steps) {
      drawsText(step.text);
      if (step.formula) draws(step.formula);
    }
    // La lettera è quella della tabella.
    expect(signStudySteps(signTable([{ expr: parse("t-2") }], { variable: "t", domain: positive }), ">").steps[0]?.formula).toBe("t > 0");
  });

  it("estremi inclusi, domini in più pezzi, punti isolati, zeri sul bordo", () => {
    // L'estremo incluso fa parte della soluzione se lì il segno è quello chiesto.
    const included = signTable([{ expr: parse("x-3") }], { domain: atLeast(0) });
    expect(cells(included)[1]).toBe("/ - - 0 +");
    expect(setToLatex(solutionFromSigns(included, "<"))).toBe("\\left[0; 3\\right)");
    const pieces = signTable([{ expr: parse("x-1") }], { domain: realSet(lessThan(-2), closed(0, 4), points(6)) });
    expect(cells(pieces)[1]).toBe("- / / - - 0 + + / + /");
    expect(setToLatex(solutionFromSigns(pieces, ">="))).toBe("\\left[1; 4\\right] \\cup \\left\\{6\\right\\}");
    expect(setToLatex(solutionFromSigns(pieces, "<"))).toBe("\\left(-\\infty; -2\\right) \\cup \\left[0; 1\\right)");
    // Un solo valore escluso (x ≠ 2) e uno zero che cade sull'estremo escluso.
    const hole = signTable([{ expr: parse("x") }, { expr: parse("x-2") }], { domain: realSet(lessThan(2), greaterThan(2)) });
    expect(cells(hole)[2]).toBe("+ 0 - / +");
    const border = signTable([{ expr: parse("x") }], { domain: positive });
    expect([border.points.map(toLatex), cells(border)[0]]).toEqual([["0"], "/ / +"]);
    expect(setToLatex(solutionFromSigns(border, ">="))).toBe("\\left(0; +\\infty\\right)");
    for (const table of [included, pieces, hole, border]) draws(signTableToLatex(table));
  });

  it("ℝ come dominio non cambia niente; un dominio vuoto è un errore; uno zero non indicato si nota ancora", () => {
    const factors = [{ expr: parse("x-1") }, { expr: parse("x+2"), role: "denominator" as const }];
    expect(signTable(factors, { domain: allReals })).toEqual(signTable(factors));
    expect(() => signTable(factors, { domain: emptySet })).toThrow(EngineError);
    expect(() => signTable([{ expr: parse("ln x"), zeros: [] }], { domain: positive, extraPoints: [num(1)] })).toThrow(EngineError);
  });

  it("un punto in più dove il segno è quello chiesto fa parte della soluzione", () => {
    const table = signTable([{ expr: parse("x-1") }], { extraPoints: [num(3)] });
    expect(setToLatex(solutionFromSigns(table, ">"))).toBe("\\left(1; +\\infty\\right)");
  });

  it("a tappeto: la soluzione è quella senza dominio, intersecata con il dominio, punto per punto", () => {
    const rng = new Rng("segni-dominio");
    const randomDomain = (): RealSet => {
      const a = rng.int(-6, 3);
      const b = a + rng.int(1, 4);
      const pieces = [greaterThan(a), atLeast(a), lessThan(b), open(a, b), closed(a, b), realSet(lessThan(a), greaterThan(b)), realSet(lessThan(a), atLeast(b)), realSet(closed(a, b), points(b + 2))];
      return pieces[rng.int(0, pieces.length - 1)] as RealSet;
    };
    for (let round = 0; round < 120; round++) {
      const factors = Array.from({ length: rng.int(1, 3) }, () => ({
        expr: rng.bool(0.25) ? parse(`x^2-${rng.int(1, 6)}`) : parse(`${rng.intExcept(-3, 3)}x+${rng.int(-6, 6)}`),
        role: rng.bool(0.3) ? ("denominator" as const) : ("numerator" as const),
      }));
      const domain = randomDomain();
      const full = signTable(factors);
      const table = signTable(factors, { domain });
      draws(signTableToLatex(table));
      for (const op of ["<", "<=", ">", ">="] as SignRelation[]) {
        const everywhere = solutionFromSigns(full, op);
        const solution = solutionFromSigns(table, op);
        for (let k = -17; k <= 17; k++) {
          const at = parse(`${k}/2`);
          expect(setContains(solution, at), `${table.result.label} ${op} 0 in ${k}/2, dominio ${setToLatex(domain)}`).toBe(setContains(everywhere, at) && setContains(domain, at));
        }
      }
    }
  }, 30_000);
});

describe("tabella di variazione", () => {
  it("una cubica: massimo, minimo, andamento", () => {
    const table = variationTable(parse("x^3-3x"));
    expect(table.points.map((point) => [toLatex(point.x), point.derivative, toLatex(point.value!), point.nature])).toEqual([
      ["-1", "0", "2", "max"],
      ["1", "0", "-2", "min"],
    ]);
    expect(table.derivativeSigns).toEqual(["+", "-", "+"]);
    expect(table.trends).toEqual(["increasing", "decreasing", "increasing"]);
    expect(variationTableToLatex(table)).toBe(
      "\\begin{array}{c|ccccc} x &  & -1 &  & 1 &  \\\\ \\hline f'(x) & + & 0 & - & 0 & + \\\\ \\hline f(x) & \\nearrow & 2 & \\searrow & -2 & \\nearrow \\end{array}",
    );
    draws(variationTableToLatex(table));
    expect(extrema(table).map((item) => [toLatex(item.x), toLatex(item.value), item.nature])).toEqual([["-1", "2", "max"], ["1", "-2", "min"]]);
  });

  it("flesso a tangente orizzontale, punti fuori dal dominio, spigoli, funzione costante", () => {
    const cube = variationTable(parse("x^3"));
    expect(cube.points.map((point) => point.nature)).toEqual(["flex"]);
    expect(extrema(cube)).toEqual([]);
    // 1/x: lo zero è fuori dal dominio; lo indica il generatore.
    const reciprocal = variationTable(parse("x + 1/x"), { points: [num(-1), num(0), num(1)] });
    expect(reciprocal.points.map((point) => point.nature)).toEqual(["max", "undefined", "min"]);
    expect(reciprocal.points[1]?.value).toBeNull();
    expect(reciprocal.trends).toEqual(["increasing", "decreasing", "decreasing", "increasing"]);
    draws(variationTableToLatex(reciprocal, "g"));
    expect(variationTableToLatex(reciprocal, "g")).toContain("g'(x)");
    const absolute = variationTable(parse("|x|"), { points: [num(0)] });
    expect(absolute.points.map((point) => [point.derivative, point.nature, toLatex(point.value!)])).toEqual([["undefined", "min", "0"]]);
    const log = variationTable(parse("x ln x"), { points: [num(0), parse("1/e")] });
    expect(log.trends).toEqual(["undefined", "decreasing", "increasing"]);
    expect(log.points.map((point) => point.nature)).toEqual(["undefined", "min"]);
    expect(toLatex(log.points[1]!.value!)).toBe("-\\frac{1}{e}");
    draws(variationTableToLatex(log));
    const constant = variationTable(parse("5"));
    expect([constant.points, constant.trends]).toEqual([[], ["constant"]]);
    expect(variationTable(parse("t^2"), { variable: "t" }).points[0]?.nature).toBe("min");
    // Uno zero della derivata dimenticato tra i punti si nota.
    expect(() => variationTable(parse("sin x"), { points: [] })).not.toThrow();
    expect(() => variationTable(parse("(x-1)^2"), { points: [num(3)] })).not.toThrow();
  });

  it("a tappeto: massimi e minimi trovati sono davvero tali", () => {
    const rng = new Rng("variazione-tappeto");
    for (let round = 0; round < 100; round++) {
      const [a, b] = [rng.int(-4, 4), rng.int(-4, 4)];
      // Derivata 3(x − a)(x − b): la funzione è costruita all'indietro.
      const f = parse(`x^3 - ${3 * (a + b)}/2 x^2 + ${3 * a * b} x + ${rng.int(-3, 3)}`);
      const table = variationTable(f);
      expect(table.points.map((point) => evaluate(point.x))).toEqual([...new Set([a, b])].sort((p, q) => p - q));
      for (const point of table.points) {
        const at = evaluate(point.x);
        const [left, here, right] = [at - 0.01, at, at + 0.01].map((value) => evaluate(f, { x: value })) as [number, number, number];
        expect(evaluate(point.value!)).toBeCloseTo(here, 9);
        if (point.nature === "max") expect(here > left && here > right).toBe(true);
        else if (point.nature === "min") expect(here < left && here < right).toBe(true);
        else expect(point.nature).toBe("flex");
      }
      draws(variationTableToLatex(table));
    }
  });
});

describe("sistemi con la graffa", () => {
  it("equazioni, disequazioni e LaTeX già pronto", () => {
    const latex = systemToLatex([relation(parse("2x+y"), "=", 5), relation(parse("x-y"), "<=", 1), "x \\in \\mathbb{N}"]);
    expect(latex).toBe("\\begin{cases} 2x + y = 5 \\\\ x - y \\le 1 \\\\ x \\in \\mathbb{N} \\end{cases}");
    draws(latex);
  });
});
