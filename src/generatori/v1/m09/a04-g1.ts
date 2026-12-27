// V1.M09.A04.g1 — Espressioni con i logaritmi: riunire più logaritmi con le proprietà e calcolare
// (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie la base a e il risultato k; si scelgono i termini ±n·log_a b
// (n coefficiente, b argomento) tranne l'ultimo argomento, che si ricava perché il prodotto
// Π b^(±n) valga a^k. Le proprietà sono quelle della lezione V1.M09.L04 (prodotto, quoziente, potenza).
//
// Livello 1: n·log_a b ± log_a c (2 log 5 + log 4).
// Livello 2: n·log_a b − log_a c − log_a d, tre termini e due sottrazioni.
// Livello 3: tre termini con un coefficiente 1/2 (la radice), 2 o 3, segni misti, anche in base 10
//            (log senza base); risultato anche negativo.
// Livello 4 «TOL»: una potenza con il logaritmo all'esponente, B^(n + m·log_a X) con B = a^k, dove X è la
//            lettera x (risposta: un'espressione) oppure un numero. Serve a^(log_a X) = X (lezione
//            V1.M09.L03) insieme alle proprietà delle potenze: il risultato è a^(kn)·X^(km). Si scelgono
//            a, k, n, m perché gli errori diano quattro risposte diverse: con k = 1, n e m di segno opposto.
//
// Errori tipici, rifatti sui numeri:
//   ALG.LOG_SOMMA        log_a(bⁿ ± c ± d): la somma dei logaritmi presa come logaritmo della somma;
//   ALG.LOG_POTENZA      n·log_a b presa come log_a(n·b);
//   CALC.MENO_PARENTESI  − log_a c − log_a d riunita come −(log_a c − log_a d): d finisce al numeratore;
//   ALG.ESPONENZIALE_SOMMA    (livello 4) B^(n + u) scritto Bⁿ + Bᵘ;
//   CALC.PROPRIETA_POTENZE    (livello 4) gli esponenti moltiplicati invece che sommati, o il contrario;
//   CALC.ESPONENTE_NEGATIVO   (livello 4) a^(−n) scritto −aⁿ.
// Un risultato sbagliato che non è una potenza di a resta scritto come logaritmo (log₂ 12).
//
// Verifica: l'espressione del testo si calcola con `evaluate` e si confronta con la risposta (al livello
// 4, se c'è la x, in tanti valori positivi).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { add, div, e, evaluate, ln, log, mul, neg, num, pow, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { both } from "../../comuni/tol";
import { distinctWrongExpressions } from "../../comuni/wrong";
import { powerOf as raised, sum as plus, times } from "../../comuni/writing";

const CODE = "V1.M09.A04.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

/** Un termine ±n·log_a b. */
interface Term {
  readonly sign: 1 | -1;
  readonly n: Rational;
  readonly b: Rational;
}

interface Model {
  /** La base: un intero oppure e (ln). */
  readonly a: number | "e";
  readonly terms: readonly Term[];
  readonly k: number;
}

// ───────────────────────────── scrittura ─────────────────────────────

const logOf = (a: number | "e", arg: Expr): Expr => (a === "e" ? ln(arg) : log(a, arg));
const aValue = (a: number | "e"): Rational | null => (a === "e" ? null : R(a));

/** Il termine senza segno: log_a b, n·log_a b. */
function termBody(a: number | "e", term: Term): Expr {
  const body = logOf(a, num(term.b));
  return term.n.eq(1) ? body : mul(num(term.n), body);
}

function expressionOf(model: Model): Expr {
  const [first, ...rest] = model.terms;
  if (!first) return num(0);
  const head = first.sign > 0 ? termBody(model.a, first) : neg(termBody(model.a, first));
  return rest.length === 0 ? head : add(head, ...rest.map((term) => (term.sign > 0 ? termBody(model.a, term) : neg(termBody(model.a, term)))));
}

/** b^n con n intero o 1/2 (radice quadrata esatta). */
function powerOf(b: Rational, n: Rational): Rational | null {
  if (n.isInteger()) return b.pow(n.toInteger());
  if (n.eq(R(1, 2))) {
    const [p, q] = [Math.round(Math.sqrt(Number(b.n))), Math.round(Math.sqrt(Number(b.d)))];
    return R(p * p, q * q).eq(b) ? R(p, q) : null;
  }
  return null;
}

/** Il valore di log_a v scritto come numero se v è una potenza di a, altrimenti come logaritmo. */
function logValue(a: number | "e", v: Rational): Expr | null {
  if (v.sign() <= 0 || v.d > 200n || v.n > 2000n) return null;
  if (v.eq(1)) return num(0);
  const base = aValue(a);
  if (base) for (let j = -8; j <= 12; j++) if (base.pow(j).eq(v)) return num(j);
  return logOf(a, num(v));
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Argomenti «belli»: interi piccoli e qualche frazione. */
const ARGS: readonly Rational[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 16, 18, 20, 25, 27, 32].map((v) => R(v)).concat([R(1, 2), R(1, 3), R(2, 3), R(3, 2), R(4, 3), R(5, 2)]);

function draw(level: number, rng: Rng_): Model | null {
  const a: number | "e" = level === 3 ? rng.pick([2, 3, 5, 10, 10, 6]) : rng.pick([2, 2, 3, 3, 5, 6, 10]);
  const base = aValue(a) as Rational;
  const k = level === 3 ? rng.intExcept(-2, 3, [0]) : rng.int(1, 4);
  let terms: Term[];
  if (level === 1) {
    const n = R(rng.pick([2, 2, 3]));
    terms = [{ sign: 1, n, b: rng.pick(ARGS.slice(0, 10)) }, { sign: rng.pick([1, -1]), n: R(1), b: R(0) }];
  } else if (level === 2) {
    const n = R(rng.pick([2, 3]));
    const order = rng.int(0, 1);
    const pair: Term[] = [{ sign: -1, n: R(1), b: rng.pick(ARGS) }, { sign: -1, n: R(1), b: R(0) }];
    terms = [{ sign: 1, n, b: rng.pick(ARGS.slice(0, 12)) }, ...(order === 0 ? pair : [pair[1] as Term, pair[0] as Term])];
  } else {
    const n = rng.pick([R(1, 2), R(1, 2), R(3), R(2)]);
    const signs = rng.pick([[1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, 1]] as const);
    const square = n.eq(R(1, 2)) ? rng.pick([R(4), R(9), R(16), R(25), R(36), R(49), R(64), R(81), R(100), R(4, 9), R(9, 4)]) : rng.pick(ARGS.slice(0, 10));
    terms = [{ sign: signs[0], n, b: square }, { sign: signs[1], n: R(1), b: rng.pick(ARGS) }, { sign: signs[2], n: R(1), b: R(0) }];
    if (rng.bool()) terms = [terms[1] as Term, terms[0] as Term, terms[2] as Term];
  }
  // L'argomento mancante: Π b^(±n) = a^k.
  const missingIndex = terms.findIndex((term) => term.b.isZero());
  let product = Rational.ONE;
  for (const term of terms) {
    if (term.b.isZero()) continue;
    const p = powerOf(term.b, term.n);
    if (!p) return null;
    product = term.sign > 0 ? product.mul(p) : product.div(p);
  }
  const target = base.pow(k);
  const missing = terms[missingIndex] as Term;
  // ±1·log b = k − resto: b = (a^k / product)^(±1).
  const b = missing.sign > 0 ? target.div(product) : product.div(target);
  const [maxN, maxD] = level === 3 ? [200n, 30n] : [100n, 9n];
  if (b.sign() <= 0 || b.eq(1) || b.n > maxN || b.d > maxD) return null;
  terms[missingIndex] = { ...missing, b };
  if (terms.some((term, index) => terms.some((other, j) => j < index && other.b.eq(term.b)))) return null;
  // I termini non si calcolano da soli (altrimenti le proprietà non servono): al livello 3 al più uno.
  const loneValues = terms.filter((term) => logValue(a, term.b)?.kind === "num").length;
  if (loneValues > (level === 3 ? 1 : 0)) return null;
  return { a, terms, k };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = draw(level, rng);
    if (model && wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposte sbagliate ─────────────────────────────

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const { a, terms, k } = model;
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const addCandidate = (error: ErrorCode, value: Expr | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  // La somma degli argomenti (con i coefficienti già portati all'esponente).
  let sum = Rational.ZERO;
  let sumOk = true;
  for (const term of terms) {
    const p = powerOf(term.b, term.n);
    if (!p) sumOk = false;
    else sum = term.sign > 0 ? sum.add(p) : sum.sub(p);
  }
  addCandidate("ALG.LOG_SOMMA", sumOk ? logValue(a, sum) : null);
  // Il coefficiente che moltiplica l'argomento.
  if (terms.some((term) => !term.n.eq(1))) {
    let product = Rational.ONE;
    for (const term of terms) {
      const factor = term.b.mul(term.n);
      product = term.sign > 0 ? product.mul(factor) : product.div(factor);
    }
    addCandidate("ALG.LOG_POTENZA", logValue(a, product));
  }
  // Due sottrazioni di seguito: − log c − log d letto −(log c − log d).
  const minusIndices = terms.map((term, index) => (term.sign < 0 ? index : -1)).filter((index) => index >= 0);
  const second = minusIndices[1];
  if (minusIndices.length === 2 && second !== undefined && second === (minusIndices[0] as number) + 1) {
    let product = Rational.ONE;
    terms.forEach((term, index) => {
      const p = powerOf(term.b, term.n) as Rational;
      product = term.sign > 0 || index === second ? product.mul(p) : product.div(p);
    });
    addCandidate("CALC.MENO_PARENTESI", logValue(a, product));
  }
  return distinctWrongExpressions(num(k), candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const l = (r: Rational | number): string => toLatex(num(r));

function stepsOf(model: Model): SolutionStep[] {
  const { a, terms, k } = model;
  const al = a === "e" ? "e" : String(a);
  const logLatex = (arg: string): string => (a === "e" ? `\\ln ${arg}` : a === 10 ? `\\log ${arg}` : `\\log_{${a}} ${arg}`);
  const withPowers = terms.map((term, index) => {
    const p = powerOf(term.b, term.n) as Rational;
    const sign = term.sign > 0 ? (index === 0 ? "" : "+ ") : "- ";
    return `${sign}${logLatex(l(p))}`;
  });
  let value = Rational.ONE;
  for (const term of terms) {
    const p = powerOf(term.b, term.n) as Rational;
    value = term.sign > 0 ? value.mul(p) : value.div(p);
  }
  // L'argomento riunito: i fattori con il più moltiplicano, quelli con il meno dividono (scritti con «:»).
  const chain = terms
    .map((term, index) => {
      const p = l(powerOf(term.b, term.n) as Rational);
      return index === 0 ? (term.sign > 0 ? p : `1 : ${p}`) : `${term.sign > 0 ? "\\cdot" : ":"} ${p}`;
    })
    .join(" ");
  const coefficients = terms.filter((term) => !term.n.eq(1));
  const coefficientStep = coefficients.length === 0
    ? null
    : step(`**Coefficienti all'esponente.** $n \\log_a b = \\log_a b^n$: ${coefficients.map((term) => `$${toLatex(termBody(a, term))} = ${logLatex(`${toLatex(num(term.b)).startsWith("\\frac") ? `\\left(${l(term.b)}\\right)` : l(term.b)}^{${l(term.n)}}`)} = ${logLatex(l(powerOf(term.b, term.n) as Rational))}$`).join(", ")}${coefficients.some((term) => term.n.eq(R(1, 2))) ? " (l'esponente $\\frac{1}{2}$ è la radice quadrata)" : ""}. Il coefficiente diventa l'esponente dell'argomento, non un suo fattore.`, withPowers.join(" "));
  return [
    ...(coefficientStep ? [coefficientStep] : []),
    step(`**Riunisci.** I logaritmi con il più diventano fattori dell'argomento, quelli con il meno divisori (somma → prodotto, differenza → quoziente; ogni meno vale solo per il suo termine):`, `${a === "e" ? "\\ln" : a === 10 ? "\\log" : `\\log_{${a}}`}\\left(${chain}\\right) = ${logLatex(l(value))}`),
    step(`**Calcola.** $${l(value)} = ${al}^{${k}}$, quindi il risultato è $${k}$.`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: `Calcola $${toLatex(expressionOf(model))}$ usando le proprietà dei logaritmi.`,
    answer: { kind: "number", correct: num(model.k), wrong: wrongAnswers(model), mode: exact },
    steps: stepsOf(model),
    hints: [
      "Da soli i logaritmi non si calcolano: riuniscili in un solo logaritmo con le proprietà.",
      "Prima porta ogni coefficiente all'esponente dell'argomento ($n\\log_a b = \\log_a b^n$), poi somme e differenze diventano prodotti e quozienti.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL»: il logaritmo all'esponente ─────────────────────────────

const LIMITS = { maxInteger: 2000, maxDenominator: 200 };

/** Vero se tutti i numeri scritti nel risultato (una frazione, un monomio, una somma) stanno nei limiti. */
function tidy(value: Expr): boolean {
  switch (value.kind) {
    case "num":
      return value.value.abs().n <= BigInt(LIMITS.maxInteger) && value.value.d <= BigInt(LIMITS.maxDenominator);
    case "neg":
      return tidy(value.arg);
    case "add":
      return value.terms.every(tidy);
    case "mul":
      return value.factors.every(tidy);
    case "div":
      return tidy(value.num) && tidy(value.den);
    default:
      return true;
  }
}

/** (a^k)^(n + m·log_a X): vale a^(kn)·X^(km). */
interface PowerModel {
  readonly a: number | "e";
  readonly k: number;
  readonly n: number;
  readonly m: number;
  /** L'argomento del logaritmo: un numero, oppure null per la lettera x. */
  readonly b: number | null;
}

const x = sym("x");

function drawPower(rng: Rng_): PowerModel {
  const form = rng.pick(["minusLog", "minusNumber", "powerBase", "powerBase"] as const);
  const letter = rng.bool(0.6);
  for (;;) {
    const a = form === "powerBase" ? rng.pick([2, 2, 3, 5]) : rng.pick([2, 3, 5, 7, 10, "e"] as const);
    const k = form === "powerBase" ? (a === 2 ? rng.pick([2, 3]) : 2) : 1;
    const small = rng.int(1, a === 2 ? 5 : a === 3 ? 3 : 2);
    const factor = rng.pick(form === "powerBase" ? [1, 1, 2, -1] : [2, 2, 3]);
    const model: PowerModel = {
      a, k, b: letter ? null : rng.pick([2, 3, 5, 6, 7, 10]),
      n: form === "minusNumber" ? -small : form === "powerBase" ? rng.pick([1, 1, 2, -1]) : small,
      m: form === "minusLog" ? -factor : factor,
    };
    // log_a b deve restare un vero logaritmo, e a^(kn)·b^(km) un numero da fare a mente.
    if (model.b !== null && (model.b === a || (a !== "e" && logValue(a, R(model.b))?.kind === "num"))) continue;
    const size = (a === "e" ? 1 : a ** Math.abs(k * model.n)) * (model.b ?? 1) ** Math.abs(k * model.m);
    if (size > 600 || Math.abs(k * model.m) > 6) continue;
    if (tidy(powerCorrect(model)) && powerWrongs(model).length >= TOL_WRONG) return model;
  }
}

/** c·a^p·X^q scritto a mano: 49x², x²/49, 1/x⁴. */
function productValue(model: PowerModel, p: number, q: number, c: Rational = R(1)): Expr {
  const { a, b } = model;
  if (b !== null && a !== "e") return num(R(a).pow(p).mul(R(b).pow(q)).mul(c));
  // Il numero (a^p·c, o b^q·c con la base e) e la parte che resta potenza.
  const number = a === "e" ? R(b ?? 1).pow(b === null ? 0 : q).mul(c) : R(a).pow(p).mul(c);
  const [symbol, exponent] = a === "e" && b !== null ? [e, p] : [x, q];
  const more = a === "e" && b === null ? p : 0;
  const top = [num(Rational.of(number.n)), ...(more > 0 ? [raised(e, more)] : []), ...(exponent > 0 ? [raised(symbol, exponent)] : [])];
  const bottom = [num(Rational.of(number.d)), ...(more < 0 ? [raised(e, -more)] : []), ...(exponent < 0 ? [raised(symbol, -exponent)] : [])];
  const join = (factors: readonly Expr[]): Expr => {
    const kept = factors.filter((factor) => !(factor.kind === "num" && factor.value.eq(1)));
    return kept.length === 0 ? num(1) : kept.length === 1 ? (kept[0] as Expr) : mul(...kept);
  };
  const [above, below] = [join(top), join(bottom)];
  return below.kind === "num" && below.value.eq(1) ? above : div(above, below);
}

const powerCorrect = (model: PowerModel): Expr => productValue(model, model.k * model.n, model.k * model.m);

function powerWrongs(model: PowerModel): ExpectedWrong<Expr>[] {
  const { k, n, m, b } = model;
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const addCandidate = (error: ErrorCode, value: Expr | null): void => {
    candidates.push(value ? { error, value } : null);
  };
  // B^(n + u) = Bⁿ + Bᵘ; con un meno, la differenza (B^(n − u) = Bⁿ − Bᵘ).
  const [numberPart, logPart] = [productValue(model, k * Math.abs(n), 0), productValue(model, 0, k * Math.abs(m))];
  const [head, tail] = n > 0 ? [numberPart, logPart] : [logPart, numberPart];
  const minus = n < 0 || m < 0;
  addCandidate("ALG.ESPONENZIALE_SOMMA", n < 0 && m < 0 ? null : head.kind === "num" && tail.kind === "num" ? num(minus ? head.value.sub(tail.value) : head.value.add(tail.value)) : plus(head, minus ? neg(tail) : tail));
  // B^(n + u) = (Bⁿ)ᵘ: gli esponenti si moltiplicano.
  addCandidate("CALC.PROPRIETA_POTENZE", Math.abs(k * n * m) <= 6 ? productValue(model, 0, k * n * m) : null);
  // m·log_a X = log_a(m·X); con m = ±1 e B = a^k il coefficiente che si sbaglia è k.
  const coefficient = Math.abs(m) > 1 ? Math.abs(m) : k;
  const left = Math.sign(m) * (Math.abs(m) > 1 ? k : 1);
  addCandidate("ALG.LOG_POTENZA", coefficient > 1 ? productValue(model, k * n, left, R(coefficient).pow(left)) : null);
  if (n < 0) addCandidate("CALC.ESPONENTE_NEGATIVO", neg(productValue(model, -k * n, k * m)));
  if (m < 0) addCandidate("CALC.ESPONENTE_NEGATIVO", neg(productValue(model, k * n, -k * m)));
  if (k > 1) {
    // (a^k)^(n + u): k moltiplica solo il primo termine, oppure si somma all'esponente.
    addCandidate("CALC.PROPRIETA_POTENZE", productValue(model, k * n, m));
    addCandidate("CALC.PROPRIETA_POTENZE", productValue(model, k + n, m));
  }
  // Il meno dell'esponente perso: sono risposte scritte come quella giusta, un prodotto o una frazione sola.
  if (n < 0) addCandidate("CALC.ESPONENTE_NEGATIVO", productValue(model, -k * n, k * m));
  if (m < 0) addCandidate("CALC.ESPONENTE_NEGATIVO", productValue(model, k * n, -k * m));
  // aᵖ calcolata come a·p: 7² = 14.
  const p = k * n;
  if (model.a !== "e" && Math.abs(p) > 1) addCandidate("CALC.PROPRIETA_POTENZE", productValue(model, 0, k * m, R(model.a * Math.abs(p)).pow(Math.sign(p))));
  // Due errori insieme: il coefficiente del logaritmo come fattore, e il meno perso.
  if (n < 0 && coefficient > 1) candidates.push({ ...both("ALG.LOG_POTENZA", "CALC.ESPONENTE_NEGATIVO"), value: productValue(model, -k * n, left, R(coefficient).pow(left)) });
  return distinctWrongExpressions(powerCorrect(model), candidates.map((candidate) => (candidate && tidy(candidate.value) ? candidate : null)));
}

/** q + m·log_a X com'è scritto all'esponente: 2 − 3·log₇ x, 3·log₇ x − 2. */
function exponentExpr(model: PowerModel, q: number, m: number): Expr {
  const u = logOf(model.a, model.b === null ? x : num(model.b));
  return q > 0 ? plus(num(q), times(m, u)) : plus(times(m, u), num(q));
}

const powerExpr = (model: PowerModel): Expr => pow(model.a === "e" ? e : num(model.a ** model.k), exponentExpr(model, model.n, model.m));

function powerDraft(model: PowerModel): ExerciseDraft {
  const { a, k, n, m, b } = model;
  const [p, q] = [k * n, k * m];
  const base = a === "e" ? e : num(a);
  const X = b === null ? x : num(b);
  const u = logOf(a, X);
  const shown = toLatex(powerExpr(model));
  // La base scritta nel testo (con e è sempre k = 1).
  const written = a === "e" ? "e" : String(a ** k);
  const correct = powerCorrect(model);
  const wrong = powerWrongs(model);
  const split = `${toLatex(pow(base, num(p)))} \\cdot ${toLatex(pow(base, times(q, u)))}`;
  const steps: SolutionStep[] = [
    ...(k > 1 ? [step(`**Stessa base del logaritmo.** $${written} = ${a}^{${k}}$, e nella potenza di una potenza l'esponente si moltiplica **tutto**:`, `${shown} = ${toLatex(pow(base, exponentExpr(model, p, q)))}`)] : []),
    step("**Somma all'esponente, prodotto di potenze** ($a^{r + s} = a^r \\cdot a^s$, non $a^r + a^s$):", `${toLatex(pow(base, exponentExpr(model, p, q)))} = ${split}`),
    step(`**Potenza e logaritmo si annullano.** ${q === 1 ? "" : `Il coefficiente diventa l'esponente dell'argomento, $${toLatex(times(q, u))} = ${toLatex(logOf(a, pow(X, num(q))))}$. Poi `}${q === 1 ? "P" : "p"}er la definizione di logaritmo $a^{\\log_a c} = c$:`, `${toLatex(pow(base, times(q, u)))} = ${q === 1 ? toLatex(X) : toLatex(pow(X, num(q)))}`),
    step("**Risultato.**", `${shown} = ${toLatex(pow(base, num(p)))}${q === 1 ? ` \\cdot ${toLatex(X)}` : ` \\cdot ${toLatex(pow(X, num(q)))}`} = ${toLatex(correct)}`),
  ];
  return {
    prompt: b === null ? `Con $x > 0$, l'espressione $${shown}$ è uguale a:` : `Il numero $${shown}$ è uguale a:`,
    answer: b === null ? { kind: "expression", correct, wrong } : { kind: "number", correct, wrong, mode: exact },
    steps,
    hints: [
      "Il logaritmo sta all'esponente di una potenza: quando la base è la stessa, potenza e logaritmo si annullano ($a^{\\log_a c} = c$).",
      `${k > 1 ? `Scrivi $${written}$ come potenza di $${a}$. ` : ""}Una somma all'esponente è un prodotto di potenze; il coefficiente davanti al logaritmo diventa l'esponente dell'argomento.`,
    ],
  };
}

/** Il testo e la risposta hanno lo stesso valore (con la x, in tanti punti positivi). */
function checksPower(model: PowerModel, correct: Expr): boolean {
  const shown = powerExpr(model);
  return [0.3, 0.7, 1, 1.9, 2.6, 5.1].every((value) => {
    const [l, r] = [evaluate(shown, { x: value }), evaluate(correct, { x: value })];
    return Number.isFinite(l) && Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(r));
  });
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M09.A04",
  lesson: "V1.M09.L04",
  title: "Espressioni con i logaritmi",
  levels: [1, 2, 3, 4],
  errors: ["ALG.LOG_SOMMA", "ALG.LOG_POTENZA", "CALC.MENO_PARENTESI", "ALG.ESPONENZIALE_SOMMA", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_NEGATIVO"],
  limits: LIMITS,
  generate: ({ level, rng }) => (level === 4 ? powerDraft(drawPower(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise: Exercise) => {
    const { answer } = exercise;
    const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed);
    if (exercise.level === 4) return (answer.kind === "number" || answer.kind === "expression") && checksPower(drawPower(rng), answer.correct);
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, rng);
    return Math.abs(evaluate(expressionOf(model)) - evaluate(exercise.answer.correct)) < 1e-9;
  },
});

