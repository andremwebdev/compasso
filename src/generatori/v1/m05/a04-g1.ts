// V1.M05.A04.g1 — Equazioni di grado superiore: legge di annullamento del prodotto, raccoglimento,
// binomie, biquadratiche, trinomie, Ruffini (risposta: insieme).
//
// Costruzione all'indietro: si scelgono prima le soluzioni (o i valori dell'incognita ausiliaria t),
// poi il polinomio che le ha, sviluppato oppure già scritto a fattori.
//
// Livello 1: un prodotto di fattori di primo grado uguale a zero, (x − a)(bx + c) = 0 o x(x − a)(x + b) = 0.
// Livello 2: raccoglimento ax³ + bx² + cx = 0; binomia pari x⁴ − k = 0; biquadratica con quattro soluzioni.
// Livello 3: biquadratica con un valore di t negativo; binomia o trinomia con esponente dispari
//            (x³ + k = 0, x⁶ + bx³ + c = 0); terzo grado da scomporre con Ruffini.
// Livello 4 «TOL», due domande:
//   - quante soluzioni reali e di che segno (risposta `choice`): ax⁴ + bx² + c = 0 e ax⁶ + bx³ + c = 0 con
//     valori di t irrazionali, da decidere con Δ, somma e prodotto senza risolvere; ax⁴ = bx² e ax⁶ + bx³ = 0;
//   - un fattore comune ai due membri, che invita a dividere: (x − a)(x² + bx + c) = m(x − a) e
//     x³(x + a) = k²x(x + a) (risposta: insieme).
//
// Errori tipici, rifatti sui numeri:
//   ALG.SEGNI_FATTORI           da x − a = 0 scrive x = −a (tutti i fattori, o solo quello con il coefficiente);
//   ALG.COEFFICIENTE_INVERTITO  da bx + c = 0 scrive x = −b/c;
//   ALG.DIVISIONE_PER_INCOGNITA divide per x (o per il fattore trovato con Ruffini) e perde quella soluzione;
//   ALG.FORMULA_RISOLUTIVA      nell'equazione in t (o nel trinomio dopo Ruffini) usa b al posto di −b;
//   ALG.INCOGNITA_AUSILIARIA    dà i valori di t come soluzioni;
//   ALG.RADICE_DEL_QUADRATO     da x² = t (o x⁴ = k) prende solo la soluzione positiva;
//   COND.RADICE_PARI            da x² = t con t < 0 scrive x = ±√(−t);
//   ALG.RADICE_DISPARI          con esponente dispari mette il ± o scarta i valori negativi;
//   CALC.SEGNO_TRASPORTO        da xⁿ + c = 0 scrive xⁿ = c.
// Solo al livello 4:
//   ALG.SOMMA_PRODOTTO          legge il segno del prodotto dei due valori di t al contrario;
//   CALC.REGOLA_SEGNI           nel discriminante −4ac con il segno sbagliato: Δ < 0, nessuna soluzione;
//   LOG.RISPOSTA_IMPLAUSIBILE   un numero diverso di soluzioni positive e negative con sole potenze pari.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upMul, upoly, type UPoly } from "../../../motore/algebra/upoly";
import { add, mul, neg, num, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setToLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { ruffini, ruffiniTableToLatex } from "../../../motore/steps";
import { cleanSurds, monomial, pointSet, sameSet, satisfies, solutionsFromCandidates, step, surdLatex } from "../../comuni/equations";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M05.A04.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

/** Un fattore px + q, con zero −q/p. */
interface Linear {
  readonly p: number;
  readonly q: number;
}

type Model =
  | { readonly kind: "product"; readonly factors: readonly Linear[] }
  | { readonly kind: "collect"; readonly a: number; readonly r1: number; readonly r2: number }
  | { readonly kind: "evenBinomial"; readonly a: number; readonly k: number }
  | { readonly kind: "biquadratic"; readonly t1: Rational; readonly t2: Rational }
  | { readonly kind: "oddBinomial"; readonly k: number }
  | { readonly kind: "trinomial"; readonly k1: number; readonly k2: number }
  | { readonly kind: "ruffini"; readonly roots: readonly [number, number, number] };

/** Quante soluzioni positive, negative e nulle. */
interface Count {
  readonly pos: number;
  readonly neg: number;
  readonly zero: number;
}

/** Il livello 4. */
type TolModel =
  /** a·x²ⁿ + b·xⁿ + c = 0: quante soluzioni e di che segno. `odd` è l'opzione che la simmetria scarta (n = 2). */
  | { readonly kind: "count"; readonly n: 2 | 3; readonly a: number; readonly b: number; readonly c: number; readonly odd: Count }
  /** (x − a)(x² + bx + c) = m(x − a), con soluzioni a, r1, r2. */
  | { readonly kind: "shared"; readonly a: number; readonly r1: number; readonly r2: number; readonly m: number }
  /** x³(x + a) = k²x(x + a). */
  | { readonly kind: "powers"; readonly a: number; readonly k: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel1(rng: Rng_): Model {
  for (;;) {
    const shape = rng.pick(["two", "two", "withX"] as const);
    const roots = rng.sample([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2) as [number, number];
    let model: Model;
    if (shape === "two") {
      // (x − a)(bx + c) = 0 con b che divide c: il secondo zero è −c/b, intero.
      const b = rng.pick([2, 3, 4]);
      model = { kind: "product", factors: [{ p: 1, q: -roots[0] }, { p: b, q: -b * roots[1] }] };
    } else {
      model = { kind: "product", factors: [{ p: 1, q: 0 }, { p: 1, q: -roots[0] }, { p: 1, q: -roots[1] }] };
    }
    if (acceptable(model, 2)) return model;
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const shape = rng.pick(["collect", "collect", "evenBinomial", "biquadratic", "biquadratic"] as const);
    let model: Model;
    switch (shape) {
      case "collect": {
        const [r1, r2] = rng.sample([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], 2) as [number, number];
        model = { kind: "collect", a: rng.pick([1, 1, 2]), r1, r2 };
        break;
      }
      case "evenBinomial":
        model = { kind: "evenBinomial", a: rng.int(1, 6), k: rng.int(2, 5) };
        break;
      case "biquadratic": {
        const [u, v] = rng.sample([1, 2, 3, 4, 5, 6, 7], 2) as [number, number];
        if (u * u + v * v > 60) continue;
        // Con valori di t quadrati perfetti, oppure (più di rado) non quadrati: x = ±√2, ±√3.
        model = rng.bool(0.65)
          ? { kind: "biquadratic", t1: Rational.of(u * u), t2: Rational.of(v * v) }
          : { kind: "biquadratic", t1: Rational.of(rng.pick([2, 3, 5])), t2: Rational.of(v * v) };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

function buildLevel3(rng: Rng_): Model {
  for (;;) {
    const shape = rng.pick(["negativeT", "negativeT", "odd", "odd", "ruffini", "ruffini"] as const);
    let model: Model;
    switch (shape) {
      case "negativeT": {
        const u = rng.int(1, 5);
        model = { kind: "biquadratic", t1: Rational.of(u * u), t2: Rational.of(-rng.int(1, 9)) };
        break;
      }
      case "odd": {
        if (rng.bool(0.4)) {
          model = { kind: "oddBinomial", k: rng.intExcept(-6, 6, [0, 1, -1]) };
        } else {
          const [k1, k2] = rng.sample([-3, -2, -1, 1, 2, 3], 2) as [number, number];
          model = { kind: "trinomial", k1, k2 };
        }
        break;
      }
      case "ruffini": {
        const roots = rng.sample([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5], 3) as [number, number, number];
        // Almeno una soluzione piccola, da trovare per tentativi tra i divisori del termine noto.
        if (!roots.some((value) => Math.abs(value) <= 2)) continue;
        model = { kind: "ruffini", roots };
        break;
      }
    }
    if (acceptable(model, 3)) return model;
  }
}

const RANGE = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const ODD_COUNTS: readonly Count[] = [
  { pos: 1, neg: 3, zero: 0 }, { pos: 3, neg: 1, zero: 0 }, { pos: 2, neg: 1, zero: 0 }, { pos: 1, neg: 2, zero: 0 },
];

/** Le domande sul numero di soluzioni: esponente e segni di b e c (nessun segno per b dove non conta). */
const COUNT_SHAPES = {
  evenBoth: { n: 2, b: -1, c: 1 },
  evenOne: { n: 2, b: 0, c: -1 },
  evenNone: { n: 2, b: 1, c: 1 },
  oddOne: { n: 3, b: 0, c: -1 },
  oddNegative: { n: 3, b: 1, c: 1 },
  oddPositive: { n: 3, b: -1, c: 1 },
} as const;

type TolShape = keyof typeof COUNT_SHAPES | "zero" | "shared" | "powers";

function drawLevel4(rng: Rng_, shape: TolShape): TolModel | null {
  switch (shape) {
    case "evenBoth":
    case "evenOne":
    case "evenNone":
    case "oddOne":
    case "oddNegative":
    case "oddPositive": {
      const signs = COUNT_SHAPES[shape];
      const [a, b, c] = [rng.pick([1, 1, 2, 3]), rng.int(1, 9) * (signs.b || rng.sign()), rng.int(1, 9) * signs.c];
      const delta = b * b - 4 * a * c;
      // Valori di t irrazionali: si ragiona sui segni, non si risolve.
      if (delta <= 0 || Number.isInteger(Math.sqrt(delta)) || gcd(gcd(a, b), c) !== 1) return null;
      return { kind: "count", n: signs.n, a, b, c, odd: rng.pick(ODD_COUNTS) };
    }
    case "zero": {
      const [a, b] = [rng.int(1, 5), rng.int(1, 9)];
      if (gcd(a, b) !== 1) return null;
      // ax⁴ = bx², oppure ax⁶ + bx³ = 0 (t negativo: con l'esponente dispari dà comunque una soluzione).
      return rng.bool(0.75) ? { kind: "count", n: 2, a, b: -b, c: 0, odd: rng.pick(ODD_COUNTS.slice(2)) } : { kind: "count", n: 3, a, b, c: 0, odd: ODD_COUNTS[2] as Count };
    }
    case "shared": {
      const [a, r1, r2] = rng.sample(RANGE, 3) as [number, number, number];
      const m = rng.intExcept(-9, 9);
      return r1 * r2 + m === 0 || Math.abs(r1 * r2 + m) > 30 ? null : { kind: "shared", a, r1, r2, m };
    }
    case "powers": {
      const [a, k] = [rng.pick(RANGE), rng.int(1, 7)];
      return Math.abs(a) === k ? null : { kind: "powers", a, k };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const drawn = rng.pick(["evenBoth", "evenBoth", "evenBoth", "evenOne", "evenNone", "evenNone", "oddOne", "oddNegative", "zero", "shared", "shared", "shared", "shared", "powers"] as const);
  // «Tutte e due positive» è la trappola dell'esponente pari: con l'esponente 6 a volte è la giusta (docs/controllo, D01-06).
  const shape: TolShape = (drawn === "evenBoth" || drawn === "oddNegative") && rng.fork("positive").bool(0.4) ? "oddPositive" : drawn;
  for (;;) {
    const model = drawLevel4(rng, shape);
    if (model && tolWrongCount(model) >= TOL_WRONG) return model;
  }
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

function acceptable(model: Model, minimumWrong: number): boolean {
  const p = polynomialOf(model);
  if (p.some((c) => c.abs().cmp(model.kind === "evenBinomial" ? 1000 : 80) > 0)) return false;
  return wrongAnswers(model, answerOf(model)).length >= minimumWrong;
}

function buildModel(level: number, rng: Rng_): Model {
  return level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
}

// ───────────────────────────── polinomio, soluzioni giuste e sbagliate ─────────────────────────────

const fromRoots = (roots: readonly number[]): UPoly => roots.reduce<UPoly>((acc, r) => upMul(acc, upoly(-r, 1)), upoly(1));

/** Il polinomio (sviluppato) del primo membro. */
function polynomialOf(model: Model): UPoly {
  switch (model.kind) {
    case "product":
      return model.factors.reduce<UPoly>((acc, f) => upMul(acc, upoly(f.q, f.p)), upoly(1));
    case "collect":
      return upMul(upoly(0, model.a), fromRoots([model.r1, model.r2]));
    case "evenBinomial":
      return upoly(-model.a * model.k ** 4, 0, 0, 0, model.a);
    case "biquadratic": {
      const { t1, t2 } = model;
      return upoly(t1.mul(t2), 0, t1.add(t2).neg(), 0, 1);
    }
    case "oddBinomial":
      return upoly(model.k ** 3, 0, 0, 1);
    case "trinomial": {
      const t1 = model.k1 ** 3;
      const t2 = model.k2 ** 3;
      return upoly(t1 * t2, 0, 0, -(t1 + t2), 0, 0, 1);
    }
    case "ruffini":
      return fromRoots(model.roots);
  }
}

/** Le soluzioni di x² = t: due opposte, una o nessuna. */
const squareRoots = (t: Rational): Surd[] => (t.sign() < 0 ? [] : t.isZero() ? [Surd.ZERO] : [Surd.sqrt(t).neg(), Surd.sqrt(t)]);
const s = (value: number | Rational): Surd => Surd.from(value);

function answerOf(model: Model): RealSet {
  switch (model.kind) {
    case "product":
      return pointSet(model.factors.map((f) => s(Rational.of(-f.q, f.p))));
    case "collect":
      return pointSet([Surd.ZERO, s(model.r1), s(model.r2)]);
    case "evenBinomial":
      return pointSet([s(-model.k), s(model.k)]);
    case "biquadratic":
      return pointSet([...squareRoots(model.t1), ...squareRoots(model.t2)]);
    case "oddBinomial":
      return pointSet([s(-model.k)]);
    case "trinomial":
      return pointSet([s(model.k1), s(model.k2)]);
    case "ruffini":
      return pointSet(model.roots.map(s));
  }
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const add = (error: ExpectedWrong<SolutionSet>["error"], values: readonly Surd[]): void => {
    candidates.push(cleanSurds(values, 60, 12) ? { error, value: pointSet(values) } : null);
  };
  switch (model.kind) {
    case "product": {
      const zero = (f: Linear): Rational => Rational.of(-f.q, f.p);
      add("ALG.SEGNI_FATTORI", model.factors.map((f) => s(zero(f).neg())));
      if (model.factors.some((f) => f.q === 0 && f.p === 1)) add("ALG.DIVISIONE_PER_INCOGNITA", model.factors.filter((f) => f.q !== 0).map((f) => s(zero(f))));
      const scaled = model.factors.findIndex((f) => f.p !== 1);
      if (scaled >= 0) {
        add("ALG.SEGNI_FATTORI", model.factors.map((f, i) => s(i === scaled ? zero(f).neg() : zero(f))));
        const f = model.factors[scaled] as Linear;
        if (f.q !== 0) add("ALG.COEFFICIENTE_INVERTITO", model.factors.map((g, i) => s(i === scaled ? Rational.of(-f.p, f.q) : zero(g))));
      }
      break;
    }
    case "collect": {
      const { r1, r2 } = model;
      add("ALG.DIVISIONE_PER_INCOGNITA", [s(r1), s(r2)]);
      add("ALG.FORMULA_RISOLUTIVA", [Surd.ZERO, s(-r1), s(-r2)]);
      add("ALG.SEGNI_FATTORI", [s(-r1), s(-r2)]);
      break;
    }
    case "evenBinomial": {
      const { k } = model;
      add("ALG.RADICE_DEL_QUADRATO", [s(k)]);
      add("CALC.SEGNO_TRASPORTO", []);
      // Con t = x²: t = ±k² presi per soluzioni.
      add("ALG.INCOGNITA_AUSILIARIA", [s(-k * k), s(k * k)]);
      break;
    }
    case "biquadratic": {
      const { t1, t2 } = model;
      add("ALG.INCOGNITA_AUSILIARIA", [s(t1), s(t2)]);
      const positive = (t: Rational): Surd[] => (t.sign() > 0 ? [Surd.sqrt(t)] : []);
      add("ALG.RADICE_DEL_QUADRATO", [...positive(t1), ...positive(t2)]);
      if (t1.sign() < 0 || t2.sign() < 0) add("COND.RADICE_PARI", [...squareRoots(t1.abs()), ...squareRoots(t2.abs())]);
      add("ALG.FORMULA_RISOLUTIVA", [...squareRoots(t1.neg()), ...squareRoots(t2.neg())]);
      break;
    }
    case "oddBinomial": {
      const { k } = model;
      // x³ + k³ = 0: trasporto senza cambiare segno, ± come per le potenze pari, «impossibile» se il numero è negativo.
      add("CALC.SEGNO_TRASPORTO", [s(k)]);
      add("ALG.RADICE_DISPARI", [s(-k), s(k)]);
      if (-k < 0) add("ALG.RADICE_DISPARI", []);
      break;
    }
    case "trinomial": {
      const { k1, k2 } = model;
      add("ALG.INCOGNITA_AUSILIARIA", [s(k1 ** 3), s(k2 ** 3)]);
      add("ALG.FORMULA_RISOLUTIVA", [s(-k1), s(-k2)]);
      // Come se l'esponente fosse pari: il ±, e niente soluzioni dai valori di t negativi.
      add("ALG.RADICE_DISPARI", [k1, k2].filter((k) => k > 0).flatMap((k) => [s(-k), s(k)]));
      break;
    }
    case "ruffini": {
      const [first, second, third] = rootsInOrder(model);
      add("ALG.SEGNI_FATTORI", model.roots.map((r) => s(-r)));
      add("ALG.DIVISIONE_PER_INCOGNITA", [s(second), s(third)]);
      add("ALG.FORMULA_RISOLUTIVA", [s(first), s(-second), s(-third)]);
      break;
    }
  }
  return distinctWrongSets(correct, candidates);
}

/** Per Ruffini: la prima soluzione è quella che si trova per tentativi (la più piccola in valore assoluto, la positiva a parità). */
function rootsInOrder(model: Extract<Model, { kind: "ruffini" }>): [number, number, number] {
  const sorted = [...model.roots].sort((a, b) => Math.abs(a) - Math.abs(b) || b - a);
  return sorted as [number, number, number];
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const display = (expr: Expr): string => toLatex(expr).replace(/\\frac/g, "\\dfrac");

/** px + q scritto a mano. */
const linearExpr = (f: Linear): Expr => (f.q === 0 ? monomial(f.p, 1) : add(monomial(f.p, 1), num(f.q)));

function leftOf(model: Model): Expr {
  if (model.kind === "product") return { kind: "mul", factors: model.factors.map(linearExpr) };
  return upolyToExpr(polynomialOf(model));
}

function stepsOf(model: Model, correct: RealSet): SolutionStep[] {
  const final = `S = ${setToLatex(correct)}`;
  const tPoly = (t1: Rational | number, t2: Rational | number): Expr => upolyToExpr(upoly(Rational.from(t1).mul(t2), Rational.from(t1).add(t2).neg(), 1), "t");
  switch (model.kind) {
    case "product": {
      const zeros = model.factors.map((f) =>
        f.q === 0 && f.p === 1 ? "il fattore $x$ dà $x = 0$" : `$${toLatex(linearExpr(f))} = 0$ dà $x = ${toLatex(num(Rational.of(-f.q, f.p)))}$`,
      );
      return [
        step("**Passo 1.** Il primo membro è già un prodotto e il secondo è zero: si usa la legge di annullamento del prodotto, un fattore alla volta."),
        step(`**Passo 2.** ${capitalize(zeros.join("; "))}. Ogni zero ha il segno opposto al numero nel fattore, diviso per il coefficiente della $x$.`, final),
      ];
    }
    case "collect": {
      const { a, r1, r2 } = model;
      const quadratic = upolyToExpr(upMul(upoly(a), fromRoots([r1, r2])));
      return [
        step("**Passo 1.** Tutti i termini contengono la $x$: raccoglila (non dividere per $x$, che può valere zero).", `x\\left(${toLatex(quadratic)}\\right) = 0`),
        step(
          `**Passo 2.** Legge di annullamento del prodotto: $x = 0$ oppure $${toLatex(quadratic)} = 0$. Il trinomio ha soluzioni con somma $${r1 + r2}$ e prodotto $${r1 * r2}$: $${Math.min(r1, r2)}$ e $${Math.max(r1, r2)}$.`,
          `${toLatex(leftOf(model))} = ${a === 1 ? "" : a}x\\left(${toLatex(xMinus(r1))}\\right)\\left(${toLatex(xMinus(r2))}\\right)`,
        ),
        step("**Passo 3.** Le soluzioni sono tre.", final),
      ];
    }
    case "evenBinomial": {
      const { a, k } = model;
      return [
        step(`**Passo 1.** È una binomia: isola la potenza${a === 1 ? "" : `, dividendo per $${a}$`}, $x^{4} = ${k ** 4}$. L'esponente è pari e il numero è positivo, quindi ci sono due soluzioni opposte.`),
        step(`**Passo 2.** $x = \\pm\\sqrt[4]{${k ** 4}} = \\pm ${k}$. Infatti $x^{4} - ${k ** 4} = \\left(x^{2} - ${k * k}\\right)\\left(x^{2} + ${k * k}\\right)$ e $x^{2} + ${k * k}$ non si annulla mai.`, final),
      ];
    }
    case "biquadratic": {
      const { t1, t2 } = model;
      const back = [t1, t2].map((value) =>
        value.sign() < 0
          ? `$x^{2} = ${toLatex(num(value))}$ non ha soluzioni (un quadrato non è mai negativo)`
          : `$x^{2} = ${toLatex(num(value))}$ dà $x = \\pm ${surdLatex(Surd.sqrt(value))}$`,
      );
      return [
        step("**Passo 1.** È una biquadratica: poni $t = x^2$ e ottieni un'equazione di secondo grado in $t$.", `${toLatex(tPoly(t1, t2))} = 0`),
        step(`**Passo 2.** Le soluzioni in $t$ hanno somma $${toLatex(num(t1.add(t2)))}$ e prodotto $${toLatex(num(t1.mul(t2)))}$: $t = ${toLatex(num(t1.cmp(t2) < 0 ? t1 : t2))}$ e $t = ${toLatex(num(t1.cmp(t2) < 0 ? t2 : t1))}$. Non sono ancora le soluzioni: si torna alla $x$.`),
        step(`**Passo 3.** ${back.join("; ")}.`, final),
      ];
    }
    case "oddBinomial": {
      const { k } = model;
      return [
        step(`**Passo 1.** È una binomia: $x^{3} = ${toLatex(num(-(k ** 3)))}$. L'esponente è dispari: c'è sempre una sola soluzione, anche se il numero è negativo.`),
        step(`**Passo 2.** $x = \\sqrt[3]{${toLatex(num(-(k ** 3)))}} = ${-k}$, perché $(${-k})^{3} = ${-(k ** 3)}$.`, final),
      ];
    }
    case "trinomial": {
      const { k1, k2 } = model;
      const [t1, t2] = [k1 ** 3, k2 ** 3].sort((a, b) => a - b) as [number, number];
      return [
        step("**Passo 1.** È una trinomia: poni $t = x^3$ e ottieni un'equazione di secondo grado in $t$.", `${toLatex(tPoly(t1, t2))} = 0`),
        step(`**Passo 2.** Le soluzioni in $t$ hanno somma $${t1 + t2}$ e prodotto $${t1 * t2}$: $t = ${t1}$ e $t = ${t2}$. Si torna alla $x$.`),
        step(
          `**Passo 3.** $x^{3} = ${t1}$ dà $x = ${Math.cbrt(t1)}$ e $x^{3} = ${t2}$ dà $x = ${Math.cbrt(t2)}$: con l'esponente dispari ogni $t$, anche negativo, dà una sola $x$.`,
          final,
        ),
      ];
    }
    case "ruffini": {
      const [first] = rootsInOrder(model);
      const p = polynomialOf(model);
      const division = ruffini(p, first);
      const quotient = upolyToExpr(division.quotient);
      const [, second, third] = rootsInOrder(model);
      const c0 = (p[0] as Rational).toInteger();
      return [
        step(`**Passo 1.** Non si raccoglie niente: cerca uno zero tra i divisori di $${Math.abs(c0)}$. Con $x = ${first}$ il polinomio vale $0$: dividi per $${toLatex(xMinus(first))}$ con la regola di Ruffini.`, ruffiniTableToLatex(division)),
        step(
          `**Passo 2.** Il polinomio è $\\left(${toLatex(xMinus(first))}\\right)\\left(${toLatex(quotient)}\\right)$. Il trinomio ha soluzioni con somma $${second + third}$ e prodotto $${second * third}$: $${Math.min(second, third)}$ e $${Math.max(second, third)}$.`,
        ),
        step(`**Passo 3.** Per la legge di annullamento del prodotto le soluzioni sono tre, compresa $x = ${first}$ trovata con Ruffini.`, final),
      ];
    }
  }
}

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** x − r scritto a mano. */
const xMinus = (r: number): Expr => (r === 0 ? x : add(x, num(-r)));

function hintsOf(model: Model): [string, string] {
  const write = "Più soluzioni si scrivono $x = 1 \\vee x = -2$.";
  switch (model.kind) {
    case "product":
      return ["Il primo membro è un prodotto e il secondo è zero: quale legge usi?", `Poni uguale a zero un fattore alla volta e risolvi. ${write}`];
    case "collect":
      return ["Tutti i termini hanno la $x$: puoi scomporre il primo membro. Puoi dividere per $x$?", `Raccogli la $x$, poi usa la legge di annullamento del prodotto. ${write}`];
    case "evenBinomial":
    case "oddBinomial":
      return ["C'è solo una potenza di $x$ e un numero: è una binomia. L'esponente è pari o dispari?", `Isola la potenza: $x^n = k$. Con $n$ pari e $k > 0$ due soluzioni opposte, con $n$ dispari una sola. ${write}`];
    case "biquadratic":
    case "trinomial":
      return [
        "Compaiono solo due potenze di $x$, una doppia dell'altra, e un numero: quale sostituzione la riduce al secondo grado?",
        `Poni $t = x^${model.kind === "biquadratic" ? 2 : 3}$, risolvi in $t$ e poi torna alla $x$ per ogni valore trovato. ${write}`,
      ];
    case "ruffini":
      return ["È di terzo grado e non si raccoglie niente: come trovi un primo fattore?", `Prova i divisori del termine noto: quando il polinomio vale $0$, dividi con Ruffini. ${write}`];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  return {
    prompt: `Risolvi l'equazione $${display(leftOf(model))} = 0$.`,
    answer: { kind: "set", variable: "x", correct, wrong: wrongAnswers(model, correct) },
    steps: stepsOf(model, correct),
    hints: hintsOf(model),
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Quanti valori di t positivi e negativi ha at² + bt + c = 0, da Δ, somma e prodotto (c ≠ 0). */
function tSigns(a: number, b: number, c: number): { readonly pos: number; readonly neg: number } {
  if (c * a < 0) return { pos: 1, neg: 1 };
  return -b * a > 0 ? { pos: 2, neg: 0 } : { pos: 0, neg: 2 };
}

/** Dai segni di t a quelli di x: xⁿ = t. */
const backToX = (n: 2 | 3, t: { readonly pos: number; readonly neg: number }): Count => (n === 2 ? { pos: t.pos, neg: t.pos, zero: 0 } : { ...t, zero: 0 });

type CountModel = Extract<TolModel, { kind: "count" }>;

function rightCount(model: CountModel): Count {
  const { n, a, b, c } = model;
  if (c !== 0) return backToX(n, tSigns(a, b, c));
  // xⁿ(axⁿ + b) = 0: lo zero, e xⁿ = −b/a.
  return { ...backToX(n, b < 0 ? { pos: 1, neg: 0 } : { pos: 0, neg: 1 }), zero: 1 };
}

function wrongCounts(model: CountModel): (Count & { readonly error: ExpectedWrong<string>["error"] } | null)[] {
  const { n, a, b, c, odd } = model;
  if (c === 0) {
    const right = rightCount(model);
    const only = (pos: number, neg: number, zero: number): Count => ({ pos, neg, zero });
    return n === 2
      ? [
          { error: "ALG.DIVISIONE_PER_INCOGNITA", ...right, zero: 0 },
          { error: "ALG.INCOGNITA_AUSILIARIA", ...only(1, 0, 1) },
          { error: "CALC.SEGNO_TRASPORTO", ...only(0, 0, 1) },
          { error: "LOG.RISPOSTA_IMPLAUSIBILE", ...odd },
        ]
      : [
          { error: "ALG.DIVISIONE_PER_INCOGNITA", ...right, zero: 0 },
          { error: "ALG.RADICE_DISPARI", ...only(0, 0, 1) },
          { error: "ALG.RADICE_DISPARI", ...only(1, 1, 1) },
          { error: "CALC.SEGNO_TRASPORTO", ...only(1, 0, 1) },
        ];
  }
  const t = tSigns(a, b, c);
  const wrongDelta = b * b + 4 * a * c < 0 ? ({ error: "CALC.REGOLA_SEGNI", pos: 0, neg: 0, zero: 0 } as const) : null;
  const product = { error: "ALG.SOMMA_PRODOTTO", ...backToX(n, tSigns(a, b, -c)) } as const;
  const formula = { error: "ALG.FORMULA_RISOLUTIVA", ...backToX(n, tSigns(a, -b, c)) } as const;
  if (n === 2) {
    return [
      { error: "ALG.INCOGNITA_AUSILIARIA", ...t, zero: 0 },
      t.neg > 0 ? { error: "COND.RADICE_PARI", pos: 2, neg: 2, zero: 0 } : null,
      { error: "ALG.RADICE_DEL_QUADRATO", pos: t.pos, neg: 0, zero: 0 },
      product,
      formula,
      wrongDelta,
      { error: "LOG.RISPOSTA_IMPLAUSIBILE", ...odd },
    ];
  }
  return [
    // Come se l'esponente fosse pari: i t negativi non danno niente, oppure ogni t dà due soluzioni.
    { error: "ALG.RADICE_DISPARI", pos: t.pos, neg: 0, zero: 0 },
    { error: "ALG.RADICE_DISPARI", pos: 2, neg: 2, zero: 0 },
    product,
    formula,
    wrongDelta,
    // Con x negativo i tre addendi sono positivi: soluzioni negative non ce ne sono.
    t.pos === 2 ? { error: "LOG.RISPOSTA_IMPLAUSIBILE", pos: 2, neg: 1, zero: 0 } : null,
  ];
}

const NUMBER_WORDS = ["nessuna", "una", "due", "tre", "quattro"];

/** «due soluzioni reali, una positiva e una negativa». */
function countText({ pos, neg, zero }: Count): string {
  const total = pos + neg + zero;
  if (total === 0) return "nessuna soluzione reale";
  if (total === 1) return `una sola soluzione reale, ${zero ? "lo zero" : pos ? "positiva" : "negativa"}`;
  const some = (count: number, one: string, many: string): string[] => (count === 0 ? [] : [`${NUMBER_WORDS[count]} ${count === 1 ? one : many}`]);
  const parts = [...(zero ? ["lo zero"] : []), ...some(pos, "positiva", "positive"), ...some(neg, "negativa", "negative")];
  const head = `${NUMBER_WORDS[total]} soluzioni reali`;
  if (parts.length === 1) return `${head}, tutte e ${NUMBER_WORDS[total]} ${pos ? "positive" : "negative"}`;
  return `${head}, ${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`;
}

const countOption = (count: Count): TolOption => ({ text: countText(count), key: `${count.pos}/${count.neg}/${count.zero}` });
const countSlips = (model: CountModel): TolSlip[] => wrongCounts(model).map((slip) => slip && { ...countOption(slip), error: slip.error });

/** I due membri del testo. */
function tolSides(model: TolModel): { readonly left: Expr; readonly right: Expr } {
  switch (model.kind) {
    case "count": {
      const { n, a, b, c } = model;
      if (c === 0 && n === 2) return { left: monomial(a, 4), right: monomial(-b, 2) };
      const p = Array.from({ length: 2 * n + 1 }, (_, e) => (e === 0 ? c : e === n ? b : e === 2 * n ? a : 0));
      return { left: upolyToExpr(upoly(...p)), right: num(0) };
    }
    case "shared": {
      const { a, r1, r2, m } = model;
      const factor = xMinus(a);
      return { left: mul(factor, upolyToExpr(upoly(r1 * r2 + m, -(r1 + r2), 1))), right: Math.abs(m) === 1 ? (m === 1 ? factor : neg(factor)) : mul(m, factor) };
    }
    case "powers": {
      const { a, k } = model;
      const factor = xMinus(-a);
      return { left: mul(monomial(1, 3), factor), right: mul(...(k === 1 ? [] : [num(k * k)]), x, factor) };
    }
  }
}

type SetModel = Exclude<TolModel, { kind: "count" }>;
const tolSet = (model: SetModel): RealSet => pointSet((model.kind === "shared" ? [model.a, model.r1, model.r2] : [0, -model.a, model.k, -model.k]).map(s));

function tolWrongSets(model: SetModel): ExpectedWrong<SolutionSet>[] {
  const candidates: (ExpectedWrong<SolutionSet> | null)[] = [];
  const push = (error: ExpectedWrong<SolutionSet>["error"], values: readonly number[] | null): void => {
    candidates.push(values && { error, value: pointSet(values.map(s)) });
  };
  if (model.kind === "shared") {
    const { a, r1, r2, m } = model;
    push("ALG.DIVISIONE_PER_INCOGNITA", [r1, r2]);
    if (r1 === -r2) push("ALG.RADICE_DEL_QUADRATO", [a, Math.abs(r1)]);
    push("ALG.SEGNI_FATTORI", [-a, r1, r2]);
    // m passa a sinistra senza cambiare segno: x² + bx + c + m = 0.
    push("CALC.SEGNO_TRASPORTO", integerZeros(-(r1 + r2), r1 * r2 + 2 * m, a));
    push("ALG.FORMULA_RISOLUTIVA", [a, -r1, -r2]);
  } else {
    const { a, k } = model;
    push("ALG.DIVISIONE_PER_INCOGNITA", [k, -k]);
    push("ALG.DIVISIONE_PER_INCOGNITA", [-a, k, -k]);
    push("ALG.RADICE_DEL_QUADRATO", [0, -a, k]);
    push("ALG.SEGNI_FATTORI", [0, a, k, -k]);
  }
  return distinctWrongSets(tolSet(model), candidates);
}

/** a e gli zeri di x² + bx + c, se sono interi (solo a se non ce ne sono); null se sono irrazionali. */
function integerZeros(b: number, c: number, a: number): number[] | null {
  const delta = b * b - 4 * c;
  if (delta < 0) return [a];
  const root = Math.sqrt(delta);
  return Number.isInteger(root) ? [a, (-b - root) / 2, (-b + root) / 2] : null;
}

const tolWrongCount = (model: TolModel): number => (model.kind === "count" ? tolWrongs(countOption(rightCount(model)), countSlips(model)).length : tolWrongSets(model).length);

function countSteps(model: CountModel): SolutionStep[] {
  const { n, a, b, c } = model;
  const right = rightCount(model);
  const end = `Quindi l'equazione ha ${countText(right)}.`;
  if (c === 0) {
    const t = Rational.of(-b, a);
    const inside = toLatex(upolyToExpr(n === 2 ? upoly(b, 0, a) : upoly(b, 0, 0, a)));
    return [
      step(`**Passo 1.** Non dividere per $x^{${n}}$: può valere zero, e si perderebbe una soluzione. ${n === 2 ? "Porta tutto a sinistra e raccogli" : "Raccogli"}.`, `x^{${n}}\\left(${inside}\\right) = 0`),
      step(`**Passo 2.** Legge di annullamento del prodotto: $x = 0$ oppure $x^{${n}} = ${toLatex(num(t))}$.`),
      step(
        n === 2
          ? `**Passo 3.** Il secondo membro è positivo e l'esponente è pari: due soluzioni opposte. ${end}`
          : `**Passo 3.** L'esponente è dispari: c'è una sola soluzione, con lo stesso segno del secondo membro: è negativa. ${end}`,
      ),
    ];
  }
  const t = tSigns(a, b, c);
  const sum = Rational.of(-b, a);
  const product = Rational.of(c, a);
  const signs = product.sign() < 0 ? "hanno segno opposto, uno positivo e uno negativo" : `hanno lo stesso segno, e sono ${sum.sign() > 0 ? "positivi" : "negativi"}`;
  const meaning =
    n === 2
      ? t.neg === 0
        ? "Ogni valore positivo di $t$ dà due soluzioni opposte."
        : t.pos === 0
          ? "Un quadrato non è mai negativo: nessuno dei due valori di $t$ dà soluzioni."
          : "Il valore positivo di $t$ dà due soluzioni opposte, quello negativo nessuna."
      : "L'esponente è dispari: ogni valore di $t$, anche negativo, dà una sola $x$, con lo stesso segno di $t$.";
  const deltaLatex = `\\Delta = ${b < 0 ? `(${b})` : b}^2 - 4 \\cdot ${a} \\cdot ${c < 0 ? `(${c})` : c} = ${b * b - 4 * a * c}`;
  const steps = [
    step(`**Passo 1.** Compaiono solo $x^{${2 * n}}$, $x^{${n}}$ e un numero: poni $t = x^{${n}}$.`, `${toLatex(upolyToExpr(upoly(c, b, a), "t"))} = 0`),
    step(`**Passo 2.** Per contare le soluzioni non serve trovarle. Il discriminante è positivo, quindi i valori di $t$ sono due; il loro prodotto è $${toLatex(num(product))}$ e la loro somma $${toLatex(num(sum))}$: ${signs}.`, deltaLatex),
    step(`**Passo 3.** Si torna alla $x$ con $x^{${n}} = t$. ${meaning} ${end}`),
  ];
  if (n === 2) steps.push(step("**Controllo.** Con sole potenze pari, se un numero è soluzione lo è anche il suo opposto: le positive sono tante quante le negative. Le opzioni che non lo rispettano si scartano senza fare conti."));
  else if (c > 0) steps.push(step(`**Controllo.** Se $x$ è ${b > 0 ? "positivo" : "negativo"} i tre addendi sono tutti positivi, e la somma non può fare zero: le opzioni con soluzioni ${b > 0 ? "positive" : "negative"} si scartano senza fare conti.`));
  return steps;
}

function setSteps(model: SetModel): SolutionStep[] {
  const final = `S = ${setToLatex(tolSet(model))}`;
  if (model.kind === "powers") {
    const { a, k } = model;
    const factor = toLatex(xMinus(-a));
    return [
      step(`**Passo 1.** Ai due membri ci sono i fattori $x$ e $${factor}$. Non dividere: possono valere zero, e si perderebbero $x = 0$ e $x = ${-a}$. Porta tutto a sinistra e raccogli.`, `x\\left(${factor}\\right)\\left(x^{2} - ${k * k}\\right) = 0`),
      step(`**Passo 2.** Un fattore alla volta: $x = 0$; $${factor} = 0$ dà $x = ${-a}$; $x^{2} = ${k * k}$ dà $x = \\pm ${k}$.`, final),
    ];
  }
  const { a, r1, r2, m } = model;
  const factor = toLatex(xMinus(a));
  const trinomial = toLatex(upolyToExpr(upoly(r1 * r2, -(r1 + r2), 1)));
  return [
    step(`**Passo 1.** Il fattore $${factor}$ compare ai due membri. Non dividere: può valere zero, e si perderebbe $x = ${a}$. Porta tutto a sinistra e raccogli.`, `\\left(${factor}\\right)\\left(${toLatex(upolyToExpr(upoly(r1 * r2 + m, -(r1 + r2), 1)))} ${m < 0 ? "+" : "-"} ${Math.abs(m)}\\right) = 0`),
    step(
      `**Passo 2.** Legge di annullamento del prodotto: $${factor} = 0$ dà $x = ${a}$; $${trinomial} = 0$ ${r1 === -r2 ? `dà $x = \\pm ${Math.abs(r1)}$` : `ha soluzioni con somma $${r1 + r2}$ e prodotto $${r1 * r2}$: $${Math.min(r1, r2)}$ e $${Math.max(r1, r2)}$`}.`,
      final,
    ),
  ];
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { left, right } = tolSides(model);
  const equation = `$${display(left)} = ${display(right)}$`;
  if (model.kind === "count") {
    const correct = countOption(rightCount(model));
    return {
      prompt: `L'equazione ${equation} ha:`,
      answer: { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, countSlips(model)) },
      steps: countSteps(model),
      hints:
        model.c === 0
          ? [`Puoi dividere per $x^{${model.n}}$? Che cosa succede se $x$ vale zero?`, `Raccogli $x^{${model.n}}$ e usa la legge di annullamento del prodotto; poi guarda se l'esponente è pari o dispari.`]
          : [`Quale sostituzione porta l'equazione al secondo grado? Serve sapere quanto valgono le soluzioni, o basta il loro segno?`, `Con $t = x^{${model.n}}$ usa il discriminante, la somma e il prodotto per sapere quanti valori di $t$ sono positivi e quanti negativi. Poi torna alla $x$.`],
    };
  }
  return {
    prompt: `L'insieme delle soluzioni di ${equation} è:`,
    answer: { kind: "set", variable: "x", correct: tolSet(model), wrong: tolWrongSets(model) },
    steps: setSteps(model),
    hints: ["Ai due membri c'è un fattore uguale. Puoi dividere per quel fattore?", "Porta tutto al primo membro, raccogli i fattori comuni e usa la legge di annullamento del prodotto."],
  };
}

/**
 * Conta gli zeri di ax²ⁿ + bxⁿ + c senza passare da t: tra un punto e l'altro di quelli in cui la
 * funzione cambia andamento (0 e ±ⁿ√(−b/2a)) lo zero c'è solo se i valori agli estremi hanno segno diverso.
 */
function recount({ n, a, b, c }: CountModel): Count {
  const f = (v: number): number => a * v ** (2 * n) + b * v ** n + c;
  const turn = n === 3 ? Math.cbrt(-b / (2 * a)) : Math.sqrt(Math.max(0, -b / (2 * a)));
  const changes = (points: readonly number[]): number => points.slice(1).filter((v, i) => f(v) * f(points[i] as number) < 0).length;
  const zero = c === 0 ? 1 : 0;
  // Con c = 0 si parte da un punto vicinissimo allo zero, da una parte e dall'altra.
  const start = c === 0 ? 1e-3 : 0;
  const half = (sign: 1 | -1): number => {
    const inner = turn * sign > start ? [turn] : n === 2 && turn > start ? [turn * sign] : [];
    return changes([start * sign, ...inner, 100 * sign]);
  };
  return { pos: half(1), neg: half(-1), zero };
}

function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (model.kind === "count") {
    const truth = countText(recount(model));
    return answer.kind === "choice" && answer.correct === truth && answer.wrong.every((wrong) => wrong.value !== truth);
  }
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const { left, right } = tolSides(model);
  const found = solutionsFromCandidates([sub(left, right)], (value) => satisfies(left, right, value));
  return found !== null && sameSet(found, answer.correct);
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M05.A04",
  lesson: "V1.M05.L04",
  title: "Equazioni di grado superiore",
  levels: [1, 2, 3, 4],
  errors: [
    "ALG.SEGNI_FATTORI", "ALG.COEFFICIENTE_INVERTITO", "ALG.DIVISIONE_PER_INCOGNITA", "ALG.FORMULA_RISOLUTIVA", "ALG.INCOGNITA_AUSILIARIA",
    "ALG.RADICE_DEL_QUADRATO", "COND.RADICE_PARI", "ALG.RADICE_DISPARI", "CALC.SEGNO_TRASPORTO",
    "ALG.SOMMA_PRODOTTO", "CALC.REGOLA_SEGNI", "LOG.RISPOSTA_IMPLAUSIBILE",
  ],
  limits: { maxInteger: 60, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise) => {
    if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)));
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal primo membro del testo: il motore lo sviluppa e ne cerca gli zeri scomponendolo.
    const left = leftOf(model);
    const found = solutionsFromCandidates([left], (value) => satisfies(left, num(0), value));
    return found !== null && sameSet(found, answer.correct);
  },
});
