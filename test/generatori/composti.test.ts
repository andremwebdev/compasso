// Gli strumenti comuni dei composti (src/generatori/comuni/composti.ts) e dei domini (domains.ts):
// la svista iniettata in un pezzo e portata fino in fondo, `part` e `step` ricavati, l'ordine delle
// risposte sbagliate, e la lettura esatta della formula in un punto.

import { describe, expect, it } from "vitest";
import type { ExpectedWrong } from "../../src/esercizi";
import { compose, type ChainPart } from "../../src/generatori/comuni/composti";
import { definedAt, fractionSign, logOf, powerOfBase } from "../../src/generatori/comuni/domains";
import { distinctWrong } from "../../src/generatori/comuni/wrong";
import { add, div, ln, log, num, sqrt, sub, sym } from "../../src/motore/expr";
import { Rational } from "../../src/motore/numbers/rational";
import { Surd } from "../../src/motore/numbers/surd";
import { setToLatex } from "../../src/motore/sets";

interface State {
  readonly value: number;
}

const add5: ChainPart<State> = {
  skill: "V1.M03.A01",
  apply: ({ value }) => ({ value: value + 5 }),
  steps: (before, after) => [{ text: `${before.value} + 5` }, { text: `= ${after.value}` }],
  slips: [
    { error: "CALC.REGOLA_SEGNI", apply: ({ value }) => ({ value: value - 5 }), step: 2, minor: true },
    { error: "CALC.PRECEDENZA", apply: ({ value }) => ({ value: value * 5 }) },
  ],
};
const double: ChainPart<State> = {
  skill: null,
  apply: ({ value }) => ({ value: value * 2 }),
  steps: (before, after) => [{ text: `2 · ${before.value} = ${after.value}` }],
  slips: [{ error: "COND.DENOMINATORE", apply: (state) => state, essential: true }],
};

const distinct = (correct: number, candidates: Parameters<typeof distinctWrong<number>>[1]): ExpectedWrong<number>[] => distinctWrong(correct, candidates, (a, b) => a === b);
const run = (start: number, limit = 1000) => compose({ value: start }, [add5, double], ({ value }) => (value > limit ? null : value), distinct);

describe("compose", () => {
  it("percorre la catena giusta e raccoglie i passaggi", () => {
    const composite = run(3);
    expect(composite?.correct).toBe(16);
    expect(composite?.steps.map((step) => step.text)).toEqual(["3 + 5", "= 8", "2 · 8 = 16"]);
  });

  it("ogni svista prosegue giusta fino in fondo, con il suo pezzo e il suo passaggio; prima COND, in fondo i minor", () => {
    expect(run(3)?.wrong).toEqual([
      { error: "COND.DENOMINATORE", value: 8, step: 3 },
      { error: "CALC.PRECEDENZA", value: 30, part: "V1.M03.A01", step: 1 },
      { error: "CALC.REGOLA_SEGNI", value: -4, part: "V1.M03.A01", step: 2 },
    ]);
  });

  it("una svista che dà una risposta non accettabile si scarta; la giusta non accettabile dà null", () => {
    expect(run(3, 20)?.wrong.map((wrong) => wrong.value)).toEqual([8, -4]);
    expect(run(3, 10)).toBeNull();
  });

  it("una svista essenziale che non cambia la risposta dà null: con quei numeri la condizione è inutile", () => {
    expect(run(-5)).toBeNull();
  });
});

describe("definedAt: la formula esiste in un punto?", () => {
  const x = sym("x");
  const at = (expr: Parameters<typeof definedAt>[0], ...values: (number | Surd)[]) => values.map((value) => definedAt(expr, "x", Surd.from(value)));

  it("radici, logaritmi e denominatori, uno dentro l'altro", () => {
    expect(at(div(sqrt(sub(4, x)), log(5, x)), 0, 1, 2, 4, 5)).toEqual([false, false, true, true, false]);
    expect(at(sqrt(logOf("1/2", sub(x, 1))), 1, 2, 3)).toEqual([false, true, false]);
    expect(at(ln(logOf("1/2", sub(x, 1))), 1, 2)).toEqual([false, false]);
    expect(at(sqrt(sub(2, log(2, x))), 0, 1, 4, 5)).toEqual([false, true, true, false]);
    expect(at(div(1, sqrt(sub(2, log(2, x)))), 4, 3)).toEqual([false, true]);
    expect(at(div(1, add(logOf("1/2", x), 2)), 4, 1)).toEqual([false, true]);
  });

  it("i punti irrazionali si confrontano esatti", () => {
    const f = div(1, ln(sub({ kind: "pow", base: x, exp: num(2) }, 3)));
    expect(at(f, Surd.sqrt(3), Surd.sqrt(3).neg(), 2, -2, Surd.sqrt(5))).toEqual([false, false, false, false, true]);
  });
});

describe("altri strumenti dei domini", () => {
  it("segno di una frazione: lo zero del numeratore solo con l'uguale, quello del denominatore mai", () => {
    expect(setToLatex(fractionSign(1, -2, true))).toBe("\\left(-\\infty; -2\\right) \\cup \\left[1; +\\infty\\right)");
    expect(setToLatex(fractionSign(1, -2, false))).toBe("\\left(-\\infty; -2\\right) \\cup \\left(1; +\\infty\\right)");
  });

  it("potenze esatte della base", () => {
    expect(powerOfBase("1/2", -2)).toEqual(Rational.of(4));
    expect(powerOfBase("e", 0)).toEqual(Rational.ONE);
    expect(() => powerOfBase("e", 1)).toThrow(/non è un numero razionale/);
  });
});
