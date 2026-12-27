// V1.M10.A12.g1 — Risolvere triangoli rettangoli (risposta: un lato, un angolo o l'area, esatti).
//
// Costruzione all'indietro: si sceglie prima il triangolo, cioè l'angolo acuto β (30°, 45°, 60°) e un lato
// noto intero; gli altri lati seguono dal teorema della lezione V1.M10.L12 (b = a sin β, c = a cos β,
// b = c tan β, con a l'ipotenusa, b il cateto opposto a β e c quello adiacente).
//
// Livello 1: dato l'ipotenusa e β, un cateto; oppure dati due lati (notevoli), l'angolo β in gradi.
// Livello 2: dato un cateto e β, l'ipotenusa o l'altro cateto (anche con β in radianti).
// Livello 3: l'area, dati un lato e β (due passi: il lato che manca, poi base per altezza diviso 2).
// Livello 4 «TOL», dove l'angolo non serve o il triangolo rettangolo va trovato:
//   «rapporto»  sin β = 3/5 e un lato: un altro lato, l'area o il perimetro, senza mai calcolare β (terne
//               pitagoriche: la lezione risolve con il teorema e con Pitagora);
//   «altezza»   ipotenusa e un angolo di 30° o 60°: l'altezza relativa all'ipotenusa, o le parti in cui la divide;
//   «isoscele»  lato obliquo e angolo alla base: base, area o perimetro (due triangoli rettangoli uguali).
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO           la funzione sbagliata: il coseno con il cateto opposto (o il seno con
//                              l'adiacente, la tangente al posto dell'una o dell'altra); per l'angolo, il
//                              complementare;
//   ALG.COEFFICIENTE_INVERTITO dividere invece di moltiplicare, o il contrario (b = a / sin β);
//   TRIG.GRADI_RADIANTI        π rimasto nella conversione (30π invece di 30°). Il numero da solo, 30, è giusto:
//                              «in gradi» è già nella domanda.
// Solo al livello 4:
//   GEO.PITAGORA_IPOTENUSA     i quadrati sommati invece che sottratti, o il contrario;
//   ALG.RADICE_SOMMA           √(a² − b²) = a − b;
//   GEO.LATO_ALTEZZA           un lato obliquo preso come altezza;
//   GEO.FORMULA_SOLIDO         l'area senza dividere per 2;
//   GEO.SIMILITUDINE           l'area ingrandita come le lunghezze;
//   LOG.ALTRA_DOMANDA          un'altra lunghezza del problema, o l'area di uno solo dei due triangoli.
//
// Verifica: si ricostruiscono in virgola mobile i tre lati dall'angolo e dal lato noto (con Math.sin,
// Math.cos), si controlla Pitagora e si confronta la grandezza chiesta.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, mul, num, pi, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { angleExpr, exactTrig, smallNumbers, surdExpr, surdLatex, type Angle } from "../../comuni/trig";
import { both } from "../../comuni/tol";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A12.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Side = "a" | "b" | "c";
type Ratio = "sin" | "cos" | "tan";

interface Model {
  /** β come multiplo di π (1/6, 1/4, 1/3). */
  readonly beta: Angle;
  /** Il lato noto e la sua misura (intera). */
  readonly known: Side;
  readonly value: number;
  /** Che cosa si chiede: un lato, l'angolo (dati due lati) o l'area. */
  readonly wanted: Side | "angle" | "area";
  /** Per l'angolo: il secondo lato noto. */
  readonly second: Side;
  readonly inDegrees: boolean;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const BETAS: readonly Angle[] = [R(1, 6), R(1, 4), R(1, 3)];

function buildLevel1(rng: Rng_): Model {
  const beta = rng.pick(BETAS);
  if (rng.bool(0.6)) return { beta, known: "a", value: rng.int(2, 30), wanted: rng.pick(["b", "c"] as const), second: "a", inDegrees: true };
  const [known, second] = rng.pick([["a", "b"], ["a", "c"], ["b", "c"]] as const);
  return { beta, known, value: rng.int(2, 20), wanted: "angle", second, inDegrees: true };
}

function buildLevel2(rng: Rng_): Model {
  const known = rng.pick(["b", "c"] as const);
  const wanted = rng.pick((["a", "b", "c"] as const).filter((side) => side !== known));
  return { beta: rng.pick(BETAS), known, value: rng.int(2, 30), wanted, second: "a", inDegrees: rng.bool(0.7) };
}

function buildLevel3(rng: Rng_): Model {
  return { beta: rng.pick(BETAS), known: rng.pick(["a", "b", "c"] as const), value: rng.int(2, 20), wanted: "area", second: "a", inDegrees: rng.bool(0.7) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongAnswers(model);
    const clean = [correctExpr(model), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 1200));
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const trig = (f: Ratio, beta: Angle): Surd => exactTrig(f, beta) as Surd;

/** Il fattore che porta dall'ipotenusa a ogni lato: a = 1·a, b = sin β·a, c = cos β·a. */
function factor(side: Side, beta: Angle): Surd {
  return side === "a" ? Surd.ONE : side === "b" ? trig("sin", beta) : trig("cos", beta);
}

/** Tutti i lati esatti del triangolo, dal lato noto. */
function sides(model: Model): Record<Side, Surd> {
  const a = Surd.from(R(model.value)).div(factor(model.known, model.beta));
  return { a, b: a.mul(trig("sin", model.beta)), c: a.mul(trig("cos", model.beta)) };
}

function correctValue(model: Model): Surd | null {
  const all = sides(model);
  if (model.wanted === "angle") return null;
  if (model.wanted === "area") return all.b.mul(all.c).div(2);
  return all[model.wanted];
}

/** Il secondo lato noto (per l'angolo) è intero? Si sceglie il triangolo con il primo lato intero. */
function correctExpr(model: Model): Expr {
  if (model.wanted === "angle") return degrees(num(model.beta.mul(180)));
  return surdExpr(correctValue(model) as Surd);
}

/**
 * Il lato «to» ricavato dal lato «from» con una funzione di β, moltiplicando o dividendo: la formula giusta
 * e quelle sbagliate nascono tutte così.
 */
function viaRatio(fromValue: Surd, ratio: Ratio, beta: Angle, multiply: boolean): Surd {
  return multiply ? fromValue.mul(trig(ratio, beta)) : fromValue.div(trig(ratio, beta));
}

/** Le formule (rapporto, moltiplica?) che portano da un lato all'altro: quella giusta. */
function rightFormula(from: Side, to: Side): { ratio: Ratio; multiply: boolean } {
  const key = `${from}${to}`;
  switch (key) {
    case "ab":
      return { ratio: "sin", multiply: true };
    case "ac":
      return { ratio: "cos", multiply: true };
    case "ba":
      return { ratio: "sin", multiply: false };
    case "ca":
      return { ratio: "cos", multiply: false };
    case "cb":
      return { ratio: "tan", multiply: true };
    default:
      return { ratio: "tan", multiply: false };
  }
}

/** I valori sbagliati del lato «to», con il codice: altra funzione, oppure operazione capovolta. */
function sideMistakes(model: Model, to: Side): { error: ErrorCode; value: Surd }[] {
  const from = model.known;
  const given = Surd.from(R(model.value));
  const right = rightFormula(from, to);
  const out: { error: ErrorCode; value: Surd }[] = [{ error: "ALG.COEFFICIENTE_INVERTITO", value: viaRatio(given, right.ratio, model.beta, !right.multiply) }];
  for (const ratio of ["sin", "cos", "tan"] as const) if (ratio !== right.ratio) out.push({ error: "TRIG.SENO_COSENO", value: viaRatio(given, ratio, model.beta, right.multiply) });
  return out;
}

/** Cateto per cateto, senza dividere per 2. */
function withoutHalf(model: Model): ExpectedWrong<Expr> | null {
  const all = sides(model);
  return model.wanted === "area" ? { error: "GEO.FORMULA_SOLIDO", value: surdExpr(all.b.mul(all.c)) } : null;
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const candidates: ExpectedWrong<Expr>[] = [];
  if (model.wanted === "angle") {
    const d = model.beta.mul(180);
    candidates.push({ error: "TRIG.SENO_COSENO", value: degrees(num(R(90).sub(d))) });
    // π/6 · 180 = 30π: il fattore 180/π applicato a metà.
    candidates.push({ error: "TRIG.GRADI_RADIANTI", value: mul(num(d), pi) });
  } else if (model.wanted === "area") {
    const all = sides(model);
    // Il lato che manca sbagliato, poi l'area con quello.
    const missing = (["b", "c"] as const).filter((side) => side !== model.known);
    for (const side of missing) {
      const other = side === "b" ? all.c : all.b;
      for (const mistake of sideMistakes(model, side)) candidates.push({ error: mistake.error, value: surdExpr(mistake.value.mul(other).div(2)) });
    }
    if (model.known === "a") {
      // Dall'ipotenusa servono tutti e due i cateti: lo scambio di seno e coseno nel secondo.
      candidates.push({ error: "TRIG.SENO_COSENO", value: surdExpr(all.b.mul(all.b).div(2)) });
      candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: surdExpr(all.a.div(trig("sin", model.beta)).mul(all.c).div(2)) });
    }
  } else {
    for (const mistake of sideMistakes(model, model.wanted)) candidates.push({ error: mistake.error, value: surdExpr(mistake.value) });
  }
  return distinctWrongExpressions(correctExpr(model), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const NAME: Readonly<Record<Side, string>> = { a: "l'ipotenusa $a$", b: "il cateto $b$, opposto a $\\beta$", c: "il cateto $c$, adiacente a $\\beta$" };
const SHORT: Readonly<Record<Side, string>> = { a: "l'ipotenusa", b: "il cateto opposto a $\\beta$", c: "il cateto adiacente a $\\beta$" };

function sideValueLatex(model: Model, side: Side): string {
  return surdLatex(sides(model)[side]);
}

function promptOf(model: Model): string {
  const intro = "In un triangolo rettangolo $a$ è l'ipotenusa, $b$ il cateto opposto all'angolo acuto $\\beta$ e $c$ il cateto adiacente.";
  const beta = toLatex(angleExpr(model.beta, model.inDegrees));
  if (model.wanted === "angle") return `${intro} Sai che $${model.known} = ${sideValueLatex(model, model.known)}$ e $${model.second} = ${sideValueLatex(model, model.second)}$. Quanto misura $\\beta$ in gradi?`;
  const given = `Sai che $${model.known} = ${model.value}$ e $\\beta = ${beta}$.`;
  if (model.wanted === "area") return `${intro} ${given} Calcola l'area del triangolo, in forma esatta.`;
  return `${intro} ${given} Quanto è lungo ${NAME[model.wanted]}? Scrivi il valore esatto.`;
}

function formulaLatex(from: Side, to: Side, beta: string): string {
  const { ratio, multiply } = rightFormula(from, to);
  return multiply ? `${to} = ${from}\\${ratio} ${beta}` : `${to} = \\frac{${from}}{\\${ratio} ${beta}}`;
}

function stepsOf(model: Model): SolutionStep[] {
  const beta = toLatex(angleExpr(model.beta, model.inDegrees));
  const all = sides(model);
  if (model.wanted === "angle") {
    const pair = `${model.known}${model.second}`;
    const ratio: Ratio = pair === "bc" ? "tan" : pair === "ab" ? "sin" : "cos";
    const fraction = ratio === "tan" ? `\\frac{b}{c}` : ratio === "sin" ? `\\frac{b}{a}` : `\\frac{c}{a}`;
    const value = trig(ratio, model.beta);
    return [
      step(`**Quale funzione.** ${ratio === "tan" ? "Con i due cateti serve la tangente (opposto su adiacente)" : ratio === "sin" ? "Con il cateto opposto e l'ipotenusa serve il seno" : "Con il cateto adiacente e l'ipotenusa serve il coseno"}: $\\${ratio}\\beta = ${fraction} = ${surdLatex(value)}$.`),
      step(`**L'angolo.** $\\beta$ è acuto e il valore è notevole: $\\beta = ${toLatex(degrees(num(model.beta.mul(180))))}$.`),
    ];
  }
  if (model.wanted === "area") {
    const missing = model.known === "a" ? (["b", "c"] as const) : ([model.known === "b" ? "c" : "b"] as const);
    const steps = missing.map((side) => step(`**${side === "b" ? "Il cateto opposto" : "Il cateto adiacente"}.** $${formulaLatex(model.known, side, beta)}$, quindi $${side} = ${surdLatex(all[side])}$.`));
    steps.push(step(`**L'area.** I cateti sono base e altezza.`, `\\text{Area} = \\frac{b \\cdot c}{2} = \\frac{${surdLatex(all.b)} \\cdot ${surdLatex(all.c)}}{2} = ${surdLatex(correctValue(model) as Surd)}`));
    return steps;
  }
  return [
    step(`**Quale formula.** Conosci ${SHORT[model.known]} e cerchi ${SHORT[model.wanted]}: il seno va con il cateto opposto, il coseno con l'adiacente, la tangente tra i cateti.`, formulaLatex(model.known, model.wanted, beta)),
    step(`**Il conto.** Con $\\${rightFormula(model.known, model.wanted).ratio} ${beta} = ${surdLatex(trig(rightFormula(model.known, model.wanted).ratio, model.beta))}$: $${model.wanted} = ${surdLatex(correctValue(model) as Surd)}$.`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    // L'area senza dividere per 2 sta qui e non in wrongAnswers, che decide quali triangoli vanno bene (gli esercizi già
    // usciti restano quelli). È la prima: con 60° lo stesso numero viene anche scambiando seno e coseno (D03-20).
    answer: { kind: "number", correct: correctExpr(model), wrong: distinctWrongExpressions(correctExpr(model), [withoutHalf(model), ...wrongAnswers(model)]), mode: exact, ...(model.wanted === "angle" ? { form: ["degrees" as const], unit: "degrees" as const } : {}) },
    steps: stepsOf(model),
    hints: [
      "Disegna il triangolo: il cateto che ti serve tocca il vertice di $\\beta$ (adiacente) oppure no (opposto)?",
      model.wanted === "angle" ? "Fai il rapporto dei due lati noti: è il seno, il coseno o la tangente di $\\beta$." : "Seno = opposto / ipotenusa, coseno = adiacente / ipotenusa, tangente = opposto / adiacente: ricava il lato che manca.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Tre lati: a l'ipotenusa, b il cateto opposto a β, c quello adiacente. */
type Sides = Readonly<Record<Side, Surd>>;

type TolModel =
  /** Il triangolo è `scale` volte la terna `unit`; il testo dà il rapporto `f` di β e il lato `known`. */
  | { readonly kind: "ratio"; readonly f: Ratio; readonly unit: Readonly<Record<Side, number>>; readonly scale: number; readonly known: Side; readonly wanted: Side | "area" | "perimeter" }
  /** Ipotenusa a e angolo β (30° o 60°); `short`/`long`: la parte più corta e più lunga dell'ipotenusa. */
  | { readonly kind: "altitude"; readonly a: number; readonly beta: Angle; readonly wanted: "altitude" | "short" | "long" }
  /** Isoscele con lato obliquo `side` e angoli alla base β. */
  | { readonly kind: "isosceles"; readonly side: number; readonly beta: Angle; readonly wanted: "base" | "area" | "perimeter" };

const TRIPLES: readonly (readonly [number, number, number])[] = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]];
const N = (value: number): Surd => Surd.from(R(value));

/** I due lati del rapporto (numeratore e denominatore), e il terzo. */
const RATIO_SIDES: Readonly<Record<Ratio, readonly [Side, Side, Side]>> = { sin: ["b", "a", "c"], cos: ["c", "a", "b"], tan: ["b", "c", "a"] };

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["ratio", "ratio", "ratio", "altitude", "isosceles"] as const);
  for (;;) {
    const model = drawTol(rng, kind);
    const { correct, wrong } = tolValues(model);
    // Numeri leggibili: niente numeri oltre 1200, niente frazioni con denominatori grandi.
    const clean = [correct, ...wrong.map((item) => item.value)].every((value) => smallNumbers(value, 1200) && !/\\frac\{[^}]*\}\{(?:1[3-9]|[2-9]\d|\d{3,})\}/.test(toLatex(value)));
    if (clean && wrong.length >= TOL_WRONG) return model;
  }
}

function drawTol(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "ratio": {
      const [b, c, a] = rng.pick(TRIPLES);
      const f = rng.pick(["sin", "cos", "tan"] as const);
      const known = rng.pick(["a", "b", "c"] as const);
      const [first, second, third] = RATIO_SIDES[f];
      // Un lato che il rapporto dà subito sarebbe un esercizio di livello 1.
      const far = known === third ? rng.pick([first, second]) : third;
      return { kind, f, unit: { a, b, c }, scale: rng.int(2, a > 10 ? 4 : 8), known, wanted: rng.pick([far, far, "area", "perimeter"] as const) };
    }
    case "altitude":
      return { kind, a: 2 * rng.int(2, 20), beta: rng.pick([R(1, 6), R(1, 3)]), wanted: rng.pick(["altitude", "altitude", "short", "long"] as const) };
    case "isosceles": {
      // Un multiplo di 3 toglie le frazioni con √3 dalle basi sbagliate; un numero pari dalle aree.
      const wanted = rng.pick(["base", "area", "perimeter"] as const);
      return { kind, side: wanted === "area" ? 2 * rng.int(1, 12) : 3 * rng.int(1, 12), beta: rng.pick([R(1, 6), R(1, 6), R(1, 4)]), wanted };
    }
  }
}

/** I lati veri, dalla terna. */
const realSides = (model: Extract<TolModel, { kind: "ratio" }>): Sides => ({ a: N(model.unit.a * model.scale), b: N(model.unit.b * model.scale), c: N(model.unit.c * model.scale) });

function measure(sides: Sides, wanted: Side | "area" | "perimeter"): Surd {
  if (wanted === "area") return sides.b.mul(sides.c).div(2);
  if (wanted === "perimeter") return sides.a.add(sides.b).add(sides.c);
  return sides[wanted];
}

function tolValues(model: TolModel): { readonly correct: Expr; readonly wrong: ExpectedWrong<Expr>[] } {
  const slips: ExpectedWrong<Surd>[] = [];
  const push = (error: ErrorCode, value: Surd | null, also: ErrorCode = error): void => {
    if (value !== null && value.sign() > 0) slips.push({ ...both(error, also), value });
  };
  let correct: Surd;
  switch (model.kind) {
    case "ratio": {
      const { f, unit, scale, known, wanted } = model;
      const sides = realSides(model);
      const given = sides[known];
      correct = measure(sides, wanted);
      /** Il triangolo simile a `wrongUnit` con il lato noto lungo come nel testo. */
      const scaled = (wrongUnit: Sides): Surd => {
        const ratio = given.div(wrongUnit[known]);
        return measure({ a: wrongUnit.a.mul(ratio), b: wrongUnit.b.mul(ratio), c: wrongUnit.c.mul(ratio) }, wanted);
      };
      const [first, second, third] = RATIO_SIDES[f];
      const exactUnit: Sides = { a: N(unit.a), b: N(unit.b), c: N(unit.c) };
      // Opposto e adiacente scambiati: per la tangente è il rapporto capovolto.
      push("TRIG.SENO_COSENO", scaled({ a: exactUnit.a, b: exactUnit.c, c: exactUnit.b }));
      // Il terzo lato con Pitagora al contrario, e con la radice distribuita.
      const [p, q] = [unit[first], unit[second]];
      const rational = known !== third;
      if (rational) push("ALG.RADICE_SOMMA", scaled({ ...exactUnit, [third]: N(third === "a" ? p + q : q - p) }));
      if (wanted === "area") {
        push("GEO.LATO_ALTEZZA", sides.a.mul(sides[known === "a" ? "b" : known]).div(2));
        push("GEO.FORMULA_SOLIDO", sides.b.mul(sides.c));
        push("GEO.SIMILITUDINE", measure(exactUnit, "area").mul(scale));
      }
      if (rational) push("GEO.PITAGORA_IPOTENUSA", scaled({ ...exactUnit, [third]: Surd.sqrt(third === "a" ? Math.abs(p * p - q * q) : p * p + q * q) }));
      if (wanted === "perimeter") push("LOG.ALTRA_DOMANDA", measure(sides, "area"));
      // Un altro lato del triangolo, trovato lungo la strada.
      else if (wanted !== "area") for (const side of [first, second, third] as const) if (side !== known && side !== wanted) push("LOG.ALTRA_DOMANDA", sides[side]);
      // Diviso per il rapporto invece che moltiplicato, e fermo lì.
      if (wanted !== "area" && wanted !== "perimeter" && rational) push("ALG.COEFFICIENTE_INVERTITO", known === second ? given.mul(R(q, p)) : given.mul(R(p, q)));
      break;
    }
    case "altitude": {
      const a = N(model.a);
      const [longLeg, shortLeg] = [a.mul(Surd.sqrt(3)).div(2), a.div(2)];
      const [altitude, short, long] = [a.mul(Surd.sqrt(3)).div(4), a.div(4), a.mul(R(3, 4))];
      if (model.wanted === "altitude") {
        correct = altitude;
        push("GEO.LATO_ALTEZZA", shortLeg);
        push("TRIG.SENO_COSENO", long);
        push("GEO.LATO_ALTEZZA", longLeg);
        push("LOG.ALTRA_DOMANDA", short);
        slips.push({ error: "GEO.FORMULA_SOLIDO", value: altitude.div(2), note: "L'altezza relativa all'ipotenusa è il **doppio** dell'area diviso l'ipotenusa: $h = \\dfrac{2A}{a}$. Qui l'area è stata divisa per l'ipotenusa senza raddoppiarla." });
      } else {
        correct = model.wanted === "short" ? short : long;
        push("LOG.ALTRA_DOMANDA", model.wanted === "short" ? long : short);
        push("TRIG.SENO_COSENO", altitude);
        push("GEO.LATO_ALTEZZA", model.wanted === "short" ? shortLeg : longLeg);
        push("TRIG.SENO_COSENO", model.wanted === "short" ? longLeg : shortLeg);
        // La parte corta è la misura più piccola del triangolo: senza questa sarebbe sempre il numero minore tra le opzioni.
        if (model.wanted === "short") slips.push({ error: "TRIG.SENO_COSENO", value: altitude.div(2), note: "La parte corta è un cateto del triangolo piccolo, e l'altezza è l'altro cateto: si trova con la **tangente** di $30^{\\circ}$. Con il seno di $30^{\\circ}$ l'altezza è presa per ipotenusa." });
      }
      break;
    }
    case "isosceles": {
      const L = N(model.side);
      const [s, c, t] = [trig("sin", model.beta), trig("cos", model.beta), trig("tan", model.beta)];
      const half = L.mul(c);
      const height = L.mul(s);
      const bases: { error: ErrorCode; also?: ErrorCode; value: Surd }[] = [
        { error: "LOG.ALTRA_DOMANDA", value: half },
        { error: "TRIG.SENO_COSENO", value: height.mul(2) },
        { error: "ALG.COEFFICIENTE_INVERTITO", value: L.div(c).mul(2) },
        { error: "TRIG.SENO_COSENO", value: L.mul(t).mul(2) },
        // Diviso per il seno: due errori insieme, e il risultato è più grande della giusta.
        { ...both("ALG.COEFFICIENTE_INVERTITO", "TRIG.SENO_COSENO"), value: L.div(s).mul(2) },
      ];
      if (model.wanted === "area") {
        correct = half.mul(height);
        push("LOG.ALTRA_DOMANDA", half.mul(height).div(2));
        push("GEO.LATO_ALTEZZA", half.mul(L));
        push("GEO.FORMULA_SOLIDO", half.mul(height).mul(2));
        push("TRIG.SENO_COSENO", half.mul(half));
        push("TRIG.SENO_COSENO", half.mul(L.mul(t)));
      } else {
        const around = model.wanted === "perimeter" ? L.mul(2) : Surd.ZERO;
        correct = half.mul(2).add(around);
        for (const base of bases) push(base.error, base.value.add(around), base.also);
      }
      break;
    }
  }
  const expr = surdExpr(correct);
  return { correct: expr, wrong: distinctWrongExpressions(expr, slips.map((slip) => ({ ...slip, value: surdExpr(slip.value) }))) };
}

const TOL_NAME: Readonly<Record<Side, string>> = { a: "l'ipotenusa", b: "il cateto opposto a $\\beta$", c: "il cateto adiacente a $\\beta$" };
const degreesOf = (beta: Angle): string => toLatex(angleExpr(beta, true));

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "ratio": {
      const { f, unit, scale, known, wanted } = model;
      const [first, second] = RATIO_SIDES[f];
      const ask = wanted === "area" ? "L'area del triangolo è:" : wanted === "perimeter" ? "Il perimetro del triangolo è:" : `${wanted === "a" ? "L'ipotenusa" : known === "a" ? (wanted === "b" ? "Il cateto opposto a $\\beta$" : "Il cateto adiacente a $\\beta$") : "L'altro cateto"} misura:`;
      return `In un triangolo rettangolo un angolo acuto $\\beta$ ha $\\${f}\\beta = \\frac{${unit[first]}}{${unit[second]}}$, e ${TOL_NAME[known]} misura $${unit[known] * scale}$. ${ask}`;
    }
    case "altitude":
      return `In un triangolo rettangolo l'ipotenusa misura $${model.a}$ e un angolo acuto misura $${degreesOf(model.beta)}$. L'altezza relativa all'ipotenusa ${model.wanted === "altitude" ? "misura:" : `la divide in due parti: la più ${model.wanted === "short" ? "corta" : "lunga"} misura:`}`;
    case "isosceles":
      return `In un triangolo isoscele i due lati uguali misurano $${model.side}$ e gli angoli alla base $${degreesOf(model.beta)}$. ${model.wanted === "base" ? "La base misura:" : model.wanted === "area" ? "L'area del triangolo è:" : "Il perimetro del triangolo è:"}`;
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  const answer = toLatex(tolValues(model).correct);
  switch (model.kind) {
    case "ratio": {
      const { f, unit, scale, known, wanted } = model;
      const [first, second, third] = RATIO_SIDES[f];
      const meaning = f === "sin" ? "cateto opposto su ipotenusa" : f === "cos" ? "cateto adiacente su ipotenusa" : "cateto opposto su cateto adiacente";
      const under = third === "a" ? `${unit[first]}^2 + ${unit[second]}^2` : `${unit[second]}^2 - ${unit[first]}^2`;
      const side = (name: Side): number => unit[name] * scale;
      const steps = [
        step(`**Il rapporto.** $\\${f}\\beta$ è ${meaning}: i due lati sono $${unit[first]}t$ e $${unit[second]}t$, con lo stesso $t$. L'angolo non serve.`),
        step(`**Il terzo lato.** Con Pitagora ${third === "a" ? "(si cerca l'ipotenusa: i quadrati si sommano)" : "(si cerca un cateto: i quadrati si sottraggono)"} è $${unit[third]}t$:`, `\\sqrt{${under}} = \\sqrt{${unit[third] ** 2}} = ${unit[third]}`),
        step(`**Il valore di $t$.** ${TOL_NAME[known].replace(/^(l|i)/, (letter) => letter.toUpperCase())} è $${unit[known]}t = ${side(known)}$, quindi $t = ${scale}$.`),
      ];
      if (wanted === "area") steps.push(step("**L'area.** I cateti sono base e altezza.", `\\frac{${side("b")} \\cdot ${side("c")}}{2} = ${answer}`));
      else if (wanted === "perimeter") steps.push(step("**Il perimetro.**", `${side("b")} + ${side("c")} + ${side("a")} = ${answer}`));
      else steps.push(step("**Il lato cercato.**", `${unit[wanted]} \\cdot ${scale} = ${answer}`));
      return steps;
    }
    case "altitude": {
      // Con 30° e 60° il triangolo è lo stesso: si ragiona dal vertice dell'angolo di 60°, dove tocca il cateto più corto.
      const leg = model.a / 2;
      const steps = [
        step(`**Il cateto più corto.** Gli angoli acuti sono $30^\\circ$ e $60^\\circ$. Il cateto opposto all'angolo di $30^\\circ$ è $${model.a}\\sin 30^\\circ = ${leg}$: tocca il vertice dell'angolo di $60^\\circ$.`),
        step("**Un altro triangolo rettangolo.** L'altezza forma, con quel cateto e un pezzo di ipotenusa, un triangolo rettangolo in cui il cateto fa da ipotenusa e l'angolo è di $60^\\circ$."),
      ];
      if (model.wanted === "altitude") return [...steps, step("**L'altezza** è opposta all'angolo di $60^\\circ$: ci vuole il seno.", `${leg}\\sin 60^\\circ = ${leg} \\cdot \\frac{\\sqrt{3}}{2} = ${answer}`)];
      const short = toLatex(surdExpr(N(leg).div(2)));
      const shortStep = step("**La parte più corta** è adiacente all'angolo di $60^\\circ$: ci vuole il coseno.", `${leg}\\cos 60^\\circ = ${leg} \\cdot \\frac{1}{2} = ${short}`);
      return model.wanted === "short" ? [...steps, shortStep] : [...steps, shortStep, step("**La parte più lunga** è il resto dell'ipotenusa.", `${model.a} - ${short} = ${answer}`)];
    }
    case "isosceles": {
      const beta = degreesOf(model.beta);
      const L = N(model.side);
      const half = surdLatex(L.mul(trig("cos", model.beta)));
      const height = surdLatex(L.mul(trig("sin", model.beta)));
      const base = surdLatex(L.mul(trig("cos", model.beta)).mul(2));
      const steps = [
        step(`**Il triangolo rettangolo.** L'altezza sulla base divide il triangolo in due triangoli rettangoli uguali, con ipotenusa $${model.side}$ e un angolo di $${beta}$.`),
        step(`**Mezza base** è il cateto adiacente: $${model.side}\\cos ${beta} = ${half}$. La base è il doppio, $${base}$.`),
      ];
      if (model.wanted === "area") steps.push(step(`**L'altezza** è il cateto opposto: $${model.side}\\sin ${beta} = ${height}$.`), step("**L'area.**", `\\frac{1}{2} \\cdot ${base} \\cdot ${height} = ${answer}`));
      if (model.wanted === "perimeter") steps.push(step("**Il perimetro.**", `2 \\cdot ${model.side} + ${base} = ${answer}`));
      return steps;
    }
  }
}

function tolHints(model: TolModel): [string, string] {
  switch (model.kind) {
    case "ratio":
      return ["Il rapporto dice quanto valgono due lati, a meno di un fattore: quali due?", "Chiama $t$ il fattore, trova il terzo lato con Pitagora e ricava $t$ dal lato che conosci. L'angolo $\\beta$ non serve."];
    case "altitude":
      return ["Disegna il triangolo appoggiato sull'ipotenusa: quanti triangoli rettangoli vedi?", "Trova prima il cateto più corto, poi usa il triangolo rettangolo in cui quel cateto fa da ipotenusa."];
    case "isosceles":
      return ["Dove si nasconde un triangolo rettangolo?", "Traccia l'altezza sulla base: il lato obliquo diventa l'ipotenusa, mezza base e altezza i cateti."];
  }
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { correct, wrong } = tolValues(model);
  return { prompt: tolPrompt(model), answer: { kind: "number", correct, wrong, mode: exact }, steps: tolSteps(model), hints: tolHints(model) };
}

/** Il ricalcolo con le coordinate: l'angolo dal rapporto (atan2), i vertici, le distanze. */
function tolVerify(model: TolModel, answer: number): boolean {
  const close = (value: number): boolean => Math.abs(value - answer) < 1e-9 * Math.max(1, value);
  switch (model.kind) {
    case "ratio": {
      const { f, unit, scale, known, wanted } = model;
      const [first, second] = RATIO_SIDES[f];
      const ratio = unit[first] / unit[second];
      const t = f === "sin" ? Math.asin(ratio) : f === "cos" ? Math.acos(ratio) : Math.atan(ratio);
      const a = (unit[known] * scale) / (known === "a" ? 1 : known === "b" ? Math.sin(t) : Math.cos(t));
      const [b, c] = [a * Math.sin(t), a * Math.cos(t)];
      return close(wanted === "area" ? (b * c) / 2 : wanted === "perimeter" ? a + b + c : { a, b, c }[wanted]);
    }
    case "altitude": {
      // Ipotenusa sull'asse x da (0; 0) ad (a; 0), vertice retto sulla semicirconferenza.
      const t = model.beta.toNumber() * Math.PI;
      const leg = model.a * Math.cos(t);
      const [foot, height] = [leg * Math.cos(t), leg * Math.sin(t)];
      return close(model.wanted === "altitude" ? height : model.wanted === "short" ? Math.min(foot, model.a - foot) : Math.max(foot, model.a - foot));
    }
    case "isosceles": {
      const t = model.beta.toNumber() * Math.PI;
      const [x, y] = [model.side * Math.cos(t), model.side * Math.sin(t)];
      return close(model.wanted === "base" ? 2 * x : model.wanted === "area" ? x * y : 2 * x + 2 * Math.hypot(x, y));
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), evaluate(exercise.answer.correct));
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const t = model.beta.toNumber() * Math.PI;
  const k = model.known === "a" ? 1 : model.known === "b" ? Math.sin(t) : Math.cos(t);
  const a = model.value / k;
  const b = a * Math.sin(t);
  const c = a * Math.cos(t);
  if (Math.abs(a * a - b * b - c * c) > 1e-9) return false;
  const answer = evaluate(exercise.answer.correct);
  // L'angolo: il motore vale 30° = π/6; dai due lati noti si ricava con l'arcotangente.
  if (model.wanted === "angle") return Math.abs(answer - Math.atan2(b, c)) < 1e-9;
  const expected = model.wanted === "area" ? (b * c) / 2 : model.wanted === "a" ? a : model.wanted === "b" ? b : c;
  return Math.abs(answer - expected) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A12",
  lesson: "V1.M10.L12",
  title: "Triangoli rettangoli",
  levels: [1, 2, 3, 4],
  errors: [
    "TRIG.SENO_COSENO", "ALG.COEFFICIENTE_INVERTITO", "TRIG.GRADI_RADIANTI", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.LATO_ALTEZZA",
    "GEO.FORMULA_SOLIDO", "GEO.SIMILITUDINE", "LOG.ALTRA_DOMANDA",
  ],
  limits: { maxInteger: 1200, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
