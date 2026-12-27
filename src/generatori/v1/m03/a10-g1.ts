// V1.M03.A10.g1 — Percentuali, variazioni percentuali, percentuali successive.
//
// Risposta: un numero (euro, oppure una percentuale scritta come numero con il segno). All'indietro: si
// scelgono il valore e le percentuali in modo che ogni risultato sia un decimale con al più due cifre
// dopo la virgola (si calcola con i razionali esatti). Le risposte sbagliate:
// - CALC.PERCENTUALE: p euro al posto del p%; lo sconto al posto del prezzo scontato; la variazione divisa
//   per il valore finale; la differenza in euro presa come percentuale; il rapporto senza ×100; il
//   fattore preso come variazione; la variazione applicata di nuovo invece che tolta;
// - CALC.PERCENTUALI_SUCCESSIVE: percentuali successive sommate; per tornare indietro, la stessa
//   percentuale applicata al valore finale;
// - CALC.REGOLA_SEGNI: variazione con il segno sbagliato (una diminuzione data come aumento).
//
// Livello 1: un aumento o uno sconto su un prezzo; che percentuale è a di b.
// Livello 2: la variazione percentuale da un valore a un altro; la variazione complessiva di due
//   variazioni successive.
// Livello 3: il valore di partenza da quello dopo una variazione; il valore finale dopo tre variazioni.
// Livello 4 «TOL» (scelta multipla, risposta `choice`), senza un prezzo da cui partire: più sconti (o
//   aumenti) equivalgono a uno solo; un aumento e uno sconto con la stessa percentuale; se A supera B del
//   25%, di quanto B è inferiore ad A; il 30% del 20% di un numero è il 10% di quale numero. I problemi con
//   due gruppi e quelli per tornare al valore iniziale dopo due variazioni sono in V1.M15.A04.
//
// Verifica: il risultato si ricontrolla nell'altro verso con i razionali esatti (il valore trovato,
// trasformato con le variazioni del testo, ridà il dato; la percentuale trovata, applicata al valore
// iniziale, ridà il finale). Al livello 4 si parte da 100 (o dal numero del testo), si applicano le
// variazioni una per volta e si prova ogni opzione: solo la giusta deve tornare.

import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { decExpr, decLatex, factorOf, places, productOf, signedPercent } from "../../comuni/percentages";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { byPercent, cap, del, il, numberIn } from "../../comuni/word-problems";
import { distinctWrongExpressions } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

const PERCENT: ErrorCode = "CALC.PERCENTUALE";
const SUCCESSIVE: ErrorCode = "CALC.PERCENTUALI_SUCCESSIVE";
const SIGNS: ErrorCode = "CALC.REGOLA_SEGNI";

type Model =
  /** x aumentato (p > 0) o scontato (p < 0) del |p|%. */
  | { readonly kind: "change"; readonly x: number; readonly p: number }
  /** Che percentuale è a di b. */
  | { readonly kind: "ratio"; readonly a: number; readonly b: number }
  /** Variazione percentuale da vi a vf. */
  | { readonly kind: "variation"; readonly vi: number; readonly vf: number }
  /** Variazione complessiva di più variazioni (percentuali con segno). */
  | { readonly kind: "overall"; readonly ps: readonly number[] }
  /** Il valore di prima: dopo la variazione p vale y. */
  | { readonly kind: "reverse"; readonly y: number; readonly p: number }
  /** Il valore finale di x dopo più variazioni. */
  | { readonly kind: "final"; readonly x: number; readonly ps: readonly number[] };

const R = (p: number, q = 1): Rational => Rational.of(p, q);
// ───────────────────────────── conti ─────────────────────────────

function correctValue(m: Model): Rational {
  switch (m.kind) {
    case "change":
      return factorOf(m.p).mul(m.x);
    case "ratio":
      return R(100 * m.a, m.b);
    case "variation":
      return R(100 * (m.vf - m.vi), m.vi);
    case "overall":
      return productOf(m.ps).sub(1).mul(100);
    case "reverse":
      return R(m.y).div(factorOf(m.p));
    case "final":
      return productOf(m.ps).mul(m.x);
  }
}

function wrongValues(m: Model): { error: ErrorCode; value: Rational }[] {
  switch (m.kind) {
    case "change":
      return [
        { error: PERCENT, value: R(m.x + m.p) },
        { error: PERCENT, value: R(Math.abs(m.p) * m.x, 100) },
      ];
    case "ratio":
      return [
        { error: PERCENT, value: R(100 * m.b, m.a) },
        { error: PERCENT, value: R(m.a, m.b) },
      ];
    case "variation":
      return [
        { error: PERCENT, value: R(100 * (m.vf - m.vi), m.vf) },
        { error: PERCENT, value: R(m.vf - m.vi) },
        { error: SIGNS, value: correctValue(m).neg() },
      ];
    case "overall":
      return [
        { error: SUCCESSIVE, value: R(m.ps.reduce((a, b) => a + b, 0)) },
        { error: PERCENT, value: productOf(m.ps).mul(100) },
        { error: SIGNS, value: correctValue(m).neg() },
      ];
    case "reverse":
      return [
        { error: SUCCESSIVE, value: factorOf(-m.p).mul(m.y) },
        { error: PERCENT, value: R(m.y - m.p) },
        { error: PERCENT, value: factorOf(m.p).mul(m.y) },
      ];
    case "final": {
      const sum = m.ps.reduce((a, b) => a + b, 0);
      // Uno sconto applicato come aumento (o viceversa).
      const flipped = m.ps.map((p, i) => (i === m.ps.findIndex((q) => q < 0) ? -p : p));
      return [
        { error: SUCCESSIVE, value: factorOf(sum).mul(m.x) },
        { error: PERCENT, value: R(m.x + sum) },
        { error: SIGNS, value: productOf(flipped).mul(m.x) },
      ];
    }
  }
}

const clean = (r: Rational): boolean => places(r) !== null && r.abs().cmp(100000) < 0;

function wrongOf(m: Model) {
  const kept = wrongValues(m).filter((w) => clean(w.value) || places(w.value, 4) !== null);
  return distinctWrongExpressions(decExpr(correctValue(m)), kept.map((w) => ({ error: w.error, value: decExpr(w.value) })));
}

// ───────────────────────────── costruzione ─────────────────────────────

const PERCENTS = [5, 10, 12, 15, 20, 25, 30, 35, 40, 50, 60, 75] as const;

function buildLevel1(rng: Rng_): Model {
  if (rng.bool(0.6)) {
    const p = rng.pick(PERCENTS) * rng.pick([1, -1, -1] as const);
    return { kind: "change", x: rng.int(2, 60) * rng.pick([5, 10] as const), p };
  }
  // a su b, con il risultato intero o con un decimale.
  const b = rng.pick([20, 25, 40, 50, 60, 75, 80, 120, 150, 200, 250, 400] as const);
  return { kind: "ratio", a: rng.int(1, b - 1), b };
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool()) {
    const vi = rng.int(2, 40) * rng.pick([5, 10] as const);
    const p = rng.intExcept(-60, 80, [0]);
    const vf = (vi * (100 + p)) / 100;
    return { kind: "variation", vi, vf: Number.isInteger(vf) ? vf : vi + rng.intExcept(-vi + 1, vi, [0]) };
  }
  return { kind: "overall", ps: [rng.pick(PERCENTS) * rng.sign(), rng.pick(PERCENTS) * rng.sign()] };
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool()) {
    // Dopo la variazione p vale y: si sceglie il valore di prima x e si ricava y.
    const p = rng.pick(PERCENTS) * rng.pick([1, -1] as const);
    const x = rng.int(4, 80) * rng.pick([5, 10] as const);
    const y = factorOf(p).mul(x);
    return { kind: "reverse", y: y.isInteger() ? Number(y.n) : x, p };
  }
  return { kind: "final", x: rng.int(2, 50) * rng.pick([10, 20] as const), ps: [rng.pick(PERCENTS), -rng.pick(PERCENTS), rng.pick([5, 10, 20] as const) * rng.sign()] };
}

function buildModel(level: Level, rng: Rng_): Model {
  for (;;) {
    const m = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const v = correctValue(m);
    if (!clean(v) || v.isZero()) continue;
    if (m.kind === "variation" && (m.vf <= 0 || m.vf === m.vi)) continue;
    if (m.kind === "reverse" && !R(m.y).div(factorOf(m.p)).isInteger() && places(R(m.y).div(factorOf(m.p))) === null) continue;
    if (m.kind === "overall" && m.ps[0] === -(m.ps[1] ?? 0) && rng.bool(0.5)) continue;
    if (wrongOf(m).length >= (level === 1 ? 2 : 3)) return m;
  }
}

// ───────────────────────────── testo ─────────────────────────────

const changeWord = (p: number): string => (p > 0 ? `aumenta del $${p}\\%$` : `diminuisce del $${-p}\\%$`);
const factorLatex = (p: number): string => decLatex(factorOf(p));
const PERCENT_ANSWER = "Scrivi la percentuale come numero con il segno, senza il simbolo $\\%$ (per esempio $-12{,}5$).";

/** Vero se si chiede una percentuale: il numero vale con o senza il simbolo. */
const isPercentage = (m: Model): boolean => m.kind === "ratio" || m.kind === "variation" || m.kind === "overall";

function promptOf(m: Model): string {
  switch (m.kind) {
    case "change":
      return `Un prezzo di $${m.x}$ euro ${m.p > 0 ? `aumenta del $${m.p}\\%$` : `viene scontato del $${-m.p}\\%$`}. Quanti euro costa dopo? Scrivi solo il numero.`;
    case "ratio":
      return `Che percentuale di $${m.b}$ è $${m.a}$? Scrivi solo il numero, senza il simbolo $\\%$.`;
    case "variation":
      return `Una quantità passa da $${m.vi}$ a $${m.vf}$. Qual è la sua variazione percentuale? ${PERCENT_ANSWER}`;
    case "overall":
      return `Un prezzo ${changeWord(m.ps[0] ?? 0)} e poi ${changeWord(m.ps[1] ?? 0)}. Qual è la variazione percentuale complessiva? ${PERCENT_ANSWER}`;
    case "reverse":
      return `Dopo ${m.p > 0 ? `un aumento del $${m.p}\\%$` : `uno sconto del $${-m.p}\\%$`} un oggetto costa $${m.y}$ euro. Quanti euro costava prima? Scrivi solo il numero.`;
    case "final":
      return `Un titolo vale $${m.x}$ euro. ${m.ps.map((p, i) => `${i === 0 ? "Prima" : i === 1 ? "poi" : "infine"} ${p > 0 ? `sale del $${p}\\%$` : `scende del $${-p}\\%$`}`).join(", ")}. Quanti euro vale alla fine? Scrivi solo il numero.`;
  }
}

function stepsOf(m: Model): string[] {
  const v = correctValue(m);
  switch (m.kind) {
    case "change":
      return [
        `**Passo 1. Il fattore.** ${m.p > 0 ? `Un aumento del $${m.p}\\%$ è «per $1 + ${decLatex(R(m.p, 100))} = ${factorLatex(m.p)}$»` : `Uno sconto del $${-m.p}\\%$ è «per $1 - ${decLatex(R(-m.p, 100))} = ${factorLatex(m.p)}$»`}.`,
        `**Passo 2. Il conto.** $${m.x} \\cdot ${factorLatex(m.p)} = ${decLatex(v)}$ euro.`,
      ];
    case "ratio":
      return [
        `**Passo 1. Il rapporto.** La parte diviso il totale: $\\dfrac{${m.a}}{${m.b}} = ${decLatex(R(m.a, m.b))}$.`,
        `**Passo 2. In percentuale.** Si moltiplica per $100$: $${decLatex(R(m.a, m.b))} \\cdot 100 = ${decLatex(v)}$, cioè il $${decLatex(v)}\\%$.`,
      ];
    case "variation":
      return [
        `**Passo 1. La differenza.** $${m.vf} - ${m.vi} = ${m.vf - m.vi}$.`,
        `**Passo 2. Il rapporto con il valore iniziale.** $\\dfrac{${m.vf - m.vi}}{${m.vi}} = ${decLatex(R(m.vf - m.vi, m.vi))}$, cioè $${signedPercent(v)}$.`,
      ];
    case "overall": {
      const f = productOf(m.ps);
      return [
        `**Passo 1. I fattori.** ${m.ps.map((p) => `$${factorLatex(p)}$`).join(" e ")}.`,
        `**Passo 2. Il prodotto dei fattori.** $${m.ps.map(factorLatex).join(" \\cdot ")} = ${decLatex(f)}$: le percentuali successive si moltiplicano come fattori, non si sommano.`,
        `**Passo 3. La variazione.** $${decLatex(f)} - 1 = ${decLatex(f.sub(1))}$, cioè $${signedPercent(v)}$.`,
      ];
    }
    case "reverse":
      return [
        `**Passo 1. Il fattore.** ${m.p > 0 ? "L'aumento" : "Lo sconto"} è «per $${factorLatex(m.p)}$»: il prezzo di prima, moltiplicato per $${factorLatex(m.p)}$, dà $${m.y}$.`,
        `**Passo 2. Torna indietro.** Si divide per il fattore: $${m.y} : ${factorLatex(m.p)} = ${decLatex(v)}$ euro.`,
        `**Passo 3. Controllo.** $${decLatex(v)} \\cdot ${factorLatex(m.p)} = ${m.y}$.`,
      ];
    case "final": {
      const f = productOf(m.ps);
      return [
        `**Passo 1. I fattori.** ${m.ps.map((p) => `$${factorLatex(p)}$`).join(", ")}.`,
        `**Passo 2. Il prodotto dei fattori.** $${m.ps.map(factorLatex).join(" \\cdot ")} = ${decLatex(f)}$.`,
        `**Passo 3. Il risultato.** $${m.x} \\cdot ${decLatex(f)} = ${decLatex(v)}$ euro.`,
      ];
    }
  }
}

function draftOf(m: Model): ExerciseDraft {
  return {
    prompt: promptOf(m),
    answer: { kind: "number", correct: decExpr(correctValue(m)), wrong: wrongOf(m), mode: exact, ...(isPercentage(m) ? { unit: "percent" as const } : {}) },
    steps: stepsOf(m).map((text) => ({ text })),
    hints: [
      "Trasforma ogni variazione in un fattore: un aumento del $p\\%$ è «per $1 + \\dfrac{p}{100}$», una diminuzione «per $1 - \\dfrac{p}{100}$».",
      m.kind === "variation" || m.kind === "ratio"
        ? "Dividi per la quantità di riferimento (il totale, o il valore iniziale) e moltiplica per $100$."
        : "Più variazioni in fila si combinano moltiplicando i fattori; per tornare al valore di prima si divide per il fattore.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Più variazioni dello stesso segno: a quale sola variazione equivalgono? */
  | { readonly kind: "single"; readonly ps: readonly number[] }
  /** +p e poi −p (o al contrario): com'è il prezzo finale rispetto a quello iniziale? */
  | { readonly kind: "backAndForth"; readonly ctx: number; readonly p: number; readonly upFirst: boolean }
  /** A supera B del p% (o ne è inferiore): di quanto B è inferiore (o superiore) ad A? */
  | { readonly kind: "swap"; readonly ctx: number; readonly p: number }
  /** L'a% del b% di x è uguale al c% di quale numero? */
  | { readonly kind: "chain"; readonly a: number; readonly b: number; readonly x: number; readonly c: number };

/** Di che cosa si parla nei testi: il soggetto, com'era all'inizio, com'è alla fine e l'accordo di «diminuito». */
const CHANGING = [
  { subject: "Il prezzo di un articolo", start: "al prezzo iniziale", end: "il prezzo finale", ending: "o" },
  { subject: "Il numero degli iscritti a un corso", start: "al numero iniziale", end: "il numero finale", ending: "o" },
  { subject: "La popolazione di un paese", start: "alla popolazione iniziale", end: "la popolazione finale", ending: "a" },
  { subject: "Il valore di un titolo", start: "al valore iniziale", end: "il valore finale", ending: "o" },
] as const;

/** Due quantità a confronto: «Lo stipendio di Anna supera del 25% quello di Bruno». `a` e `b` con l'articolo, `toA` e `toB` con «a». */
const PAIRS = [
  { a: "lo stipendio di Anna", b: "lo stipendio di Bruno", thisB: "quello di Bruno", thisA: "quello di Anna", toB: "a quello di Bruno", toA: "a quello di Anna" },
  { a: "il prezzo del modello A", b: "il prezzo del modello B", thisB: "quello del modello B", thisA: "quello del modello A", toB: "a quello del modello B", toA: "a quello del modello A" },
  { a: "il peso del pacco rosso", b: "il peso del pacco blu", thisB: "quello del pacco blu", thisA: "quello del pacco rosso", toB: "a quello del pacco blu", toA: "a quello del pacco rosso" },
  { a: "il numero $a$", b: "il numero $b$", thisB: "il numero $b$", thisA: "il numero $a$", toB: "al numero $b$", toA: "al numero $a$" },
] as const;

/** La variazione complessiva, in percentuale con il segno. */
const overall = (ps: readonly number[]): Rational => productOf(ps).sub(1).mul(100);
/** Il valore di prima di una variazione del p%, visto da dopo: la variazione che riporta indietro. */
const inverse = (p: number): Rational => factorOf(p).inv().sub(1).mul(100);
/** La somma delle percentuali. */
const sumOf = (ps: readonly number[]): number => ps.reduce((a, b) => a + b, 0);

/** Il valore che la risposta deve avere: una variazione con il segno, oppure un numero (`chain`). */
function tolValue(m: TolModel): Rational {
  switch (m.kind) {
    case "single":
      return overall(m.ps);
    case "backAndForth":
      return overall([m.p, -m.p]);
    case "swap":
      return inverse(m.p);
    case "chain":
      return R(m.x).mul(m.a).mul(m.b).div(100 * m.c);
  }
}

/** Un valore come opzione, con le parole della sua domanda. */
function tolOption(m: TolModel, value: Rational): TolOption {
  const key = value.toString();
  const size = value.abs();
  switch (m.kind) {
    case "single":
    case "swap":
      // Il verso è già nella domanda («a un unico sconto», «è inferiore»).
      return { text: byPercent(size), key };
    case "backAndForth":
      return { text: value.isZero() ? "è uguale" : `è ${value.sign() < 0 ? "diminuit" : "aumentat"}${CHANGING[m.ctx]?.ending ?? "o"} ${byPercent(size)}`, key };
    case "chain":
      return { text: `$${decLatex(value)}$`, key };
  }
}

function tolSlips(m: TolModel): TolSlip[] {
  const slip = (value: Rational | number, error: ErrorCode = PERCENT): TolSlip => ({ ...tolOption(m, Rational.from(value)), error });
  switch (m.kind) {
    case "single": {
      const sign = Math.sign(m.ps[0] ?? 1);
      const factor = productOf(m.ps).mul(100);
      return [
        // Percentuali sommate (uno sconto del 100% o più non esiste).
        Math.abs(sumOf(m.ps)) < 100 || sign > 0 ? slip(sumOf(m.ps), SUCCESSIVE) : null,
        // Quello che resta (il fattore) preso per lo sconto o per l'aumento.
        slip(factor.mul(sign)),
        // Le percentuali moltiplicate tra loro: il 30% del 20%.
        slip(m.ps.reduce((acc, p) => acc.mul(R(Math.abs(p), 100)), R(1)).mul(100 * sign)),
        // Solo l'ultima variazione; la prima; la media.
        slip(m.ps[m.ps.length - 1] ?? 0),
        slip(m.ps[0] ?? 0),
        // Sommate, e poi quello che resta.
        sign < 0 && Math.abs(sumOf(m.ps)) < 100 ? slip(-(100 + sumOf(m.ps)), SUCCESSIVE) : null,
        // Sommate, e il risultato letto come quello che si paga in tutto: una sbagliata più grande della giusta.
        sign > 0 ? slip(sumOf(m.ps) + 100, SUCCESSIVE) : null,
      ];
    }
    case "backAndForth": {
      const change = tolValue(m);
      return [
        slip(0, SUCCESSIVE),
        slip(change.neg(), SIGNS),
        // Solo l'ultima variazione.
        slip(m.upFirst ? -m.p : m.p),
        // Il fattore preso per la variazione: 0,96 letto «diminuito del 96%».
        slip(change.add(100).neg()),
        slip(m.upFirst ? m.p : -m.p),
      ];
    }
    case "swap": {
      const sign = -Math.sign(m.p);
      const f = factorOf(m.p);
      return [
        // La stessa percentuale nell'altro verso.
        slip(-m.p, SUCCESSIVE),
        // Il rapporto preso per la variazione: B è l'80% di A, letto «inferiore dell'80%».
        slip(f.inv().mul(100 * sign)),
        // 100 − 25: quello che manca al 100%.
        slip(sign * Math.abs(100 - Math.abs(m.p))),
        // La percentuale applicata due volte: 25% del 25% in più o in meno.
        slip(sign < 0 ? R(-m.p).add(R(m.p * m.p, 100)) : R(-m.p).sub(R(m.p * m.p, 100))),
        slip(R(m.p, 2).neg()),
      ];
    }
    case "chain": {
      const { a, b, x, c } = m;
      const part = R(x * a * b, 10000);
      return [
        // Percentuali sommate: il 30% del 20% preso come il 50%.
        slip(R(x * (a + b)).div(c), SUCCESSIVE),
        // Diviso per 10 invece che per 100: il 60%.
        slip(R(x * a * b, 10).div(c)),
        // Il risultato di mezzo, e il c% di quel risultato.
        slip(part),
        slip(part.mul(R(c, 100))),
        slip(R(x * Math.abs(a - b)).div(c), SUCCESSIVE),
      ];
    }
  }
}

const tolWrong = (m: TolModel) => tolWrongs(tolOption(m, tolValue(m)), tolSlips(m));

const ROUND_PERCENTS = [10, 20, 30, 40, 50, 60] as const;
/** Le variazioni che tornano indietro con una percentuale scrivibile. */
const SWAPS = [25, 60, 20, 50, -20, -50, -60, -75, -80, -40, -10, -25] as const;

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel {
  switch (kind) {
    case "single": {
      const down = rng.bool(0.7);
      if (rng.bool(0.3)) {
        const p = rng.pick(down ? [10, 20, 30, 40, 50] : [10, 20, 50, 100]);
        return { kind, ps: Array.from({ length: 3 }, () => (down ? -p : p)) };
      }
      const [p, q] = [rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 70] as const), rng.pick([5, 10, 20, 30, 40, 50] as const)];
      return { kind, ps: down ? [-p, -q] : [p, q] };
    }
    case "backAndForth":
      return { kind, ctx: rng.int(0, CHANGING.length - 1), p: rng.pick([10, 20, 30, 40, 50, 60, 70, 80] as const), upFirst: rng.bool() };
    case "swap":
      return { kind, ctx: rng.int(0, PAIRS.length - 1), p: rng.pick(SWAPS) };
    case "chain":
      return { kind, a: rng.pick(ROUND_PERCENTS), b: rng.pick(ROUND_PERCENTS), x: rng.int(1, 12) * rng.pick([50, 100] as const), c: rng.pick([5, 10, 15, 20, 25, 30, 40] as const) };
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["single", "single", "single", "backAndForth", "backAndForth", "swap", "swap", "chain", "chain", "chain"] as const);
  for (;;) {
    const model = drawTol(kind, rng);
    if (model.kind === "chain") {
      // Numeri interi, e una domanda che non si riduce a «lo stesso numero».
      const values = [tolValue(model), R(model.x * model.a * model.b, 10000), R(model.x * (model.a + model.b)).div(model.c)];
      if (values.some((v) => !v.isInteger()) || values[0]?.eq(model.x) || model.a === model.c || model.b === model.c) continue;
    }
    if (tolWrong(model).length >= TOL_WRONG) return model;
  }
}

const upDown = (p: number): string => `${p > 0 ? "aumenta" : "diminuisce"} ${del(Math.abs(p))}`;
/** «del $20\%$, del $20\%$ e del $20\%$». */
const listOf = (items: readonly string[]): string => `${items.slice(0, -1).join(", ")} e ${items[items.length - 1] ?? ""}`;

function tolPrompt(m: TolModel): string {
  switch (m.kind) {
    case "single": {
      const down = (m.ps[0] ?? 0) < 0;
      return `${m.ps.length === 2 ? "Due" : "Tre"} ${down ? "sconti" : "aumenti"} uno dopo l'altro, ${listOf(m.ps.map((p) => del(Math.abs(p))))}, equivalgono a un unico ${down ? "sconto" : "aumento"}:`;
    }
    case "backAndForth": {
      const { subject, start, end } = CHANGING[m.ctx] as (typeof CHANGING)[number];
      const [first, second] = m.upFirst ? [m.p, -m.p] : [-m.p, m.p];
      return `${subject} ${upDown(first)} e poi ${upDown(second)}. Rispetto ${start}, ${end}:`;
    }
    case "swap": {
      const { a, b, thisA, thisB, toA, toB } = PAIRS[m.ctx] as (typeof PAIRS)[number];
      return m.p > 0 ? `${cap(a)} supera ${del(m.p)} ${thisB}. ${cap(b)} è inferiore ${toA}:` : `${cap(a)} è inferiore ${del(-m.p)} ${toB}. ${cap(b)} supera ${thisA}:`;
    }
    case "chain":
      return `${cap(il(m.a))} ${del(m.b)} di $${m.x}$ è uguale ${il(m.c).replace(/^il /, "al ").replace(/^l'/, "all'")} di:`;
  }
}

function tolSteps(m: TolModel): string[] {
  const value = tolValue(m);
  switch (m.kind) {
    case "single": {
      const f = productOf(m.ps);
      const down = value.sign() < 0;
      return [
        `**Passo 1. I fattori.** ${down ? "Ogni sconto si calcola sul prezzo già scontato" : "Ogni aumento si calcola sul valore già aumentato"}: le percentuali non si sommano, si moltiplicano i fattori ${listOf(m.ps.map((p) => `$${factorLatex(p)}$`))}.`,
        `**Passo 2. Il prodotto.** $${m.ps.map(factorLatex).join(" \\cdot ")} = ${decLatex(f)}$.`,
        `**Passo 3. La variazione.** ${down ? `Resta ${il(f.mul(100))} del prezzo: lo sconto è $1 - ${decLatex(f)} = ${decLatex(R(1).sub(f))}$, cioè ${il(value.abs())}` : `L'aumento è $${decLatex(f)} - 1 = ${decLatex(f.sub(1))}$, cioè ${il(value)}`}.`,
      ];
    }
    case "backAndForth": {
      const [first, second] = m.upFirst ? [m.p, -m.p] : [-m.p, m.p];
      const middle = factorOf(first).mul(100);
      return [
        `**Passo 1. I fattori.** Le due percentuali sono uguali ma si applicano a quantità diverse: la seconda si calcola sul valore già cambiato. I fattori sono $${factorLatex(first)}$ e $${factorLatex(second)}$.`,
        `**Passo 2. Il prodotto.** $${factorLatex(first)} \\cdot ${factorLatex(second)} = ${decLatex(productOf([first, second]))}$. Con $100$: prima $${decLatex(middle)}$, poi ${second > 0 ? "si aggiunge" : "si toglie"} ${il(m.p)} di $${decLatex(middle)}$, cioè $${decLatex(middle.mul(R(m.p, 100)))}$, e si arriva a $${decLatex(value.add(100))}$.`,
        `**Passo 3. La variazione.** $${decLatex(productOf([first, second]))} - 1 = ${decLatex(value.div(100))}$: una diminuzione ${del(value.abs())}. Aumento e diminuzione uguali non si annullano mai, in qualunque ordine.`,
      ];
    }
    case "swap": {
      const f = factorOf(m.p);
      const inv = f.inv();
      const finite = places(inv, 6) !== null;
      const { a, b, thisA, toA } = PAIRS[m.ctx] as (typeof PAIRS)[number];
      // «del $\dfrac{100}{3}\%$, cioè circa il $33{,}3\%$,»: l'inciso va chiuso.
      const shown = `${byPercent(value.abs())}${finite ? "" : ","}`;
      return [
        `**Passo 1. Scegli un numero comodo.** Metti ${b} uguale a $100$: allora ${a} è $${decLatex(f.mul(100))}$.`,
        `**Passo 2. Cambia il riferimento.** La domanda confronta ${b} con ${a}, che ora è il valore di riferimento: $\\dfrac{100 - ${decLatex(f.mul(100))}}{${decLatex(f.mul(100))}} ${finite ? "=" : "\\approx"} ${finite ? decLatex(inv.sub(1)) : `${inv.sign() < 0 || inv.cmp(1) < 0 ? "-" : ""}${inv.sub(1).abs().add(R(1, 2000)).toDecimalString(3).replace(",", "{,}")}`}$. Si divide per $${decLatex(f.mul(100))}$, non per $100$.`,
        `**Passo 3. In percentuale.** ${cap(b)} ${m.p > 0 ? `è inferiore ${shown} ${toA}` : `supera ${shown} ${thisA}`}. Non è la percentuale del testo, perché è cambiato il valore di riferimento.`,
      ];
    }
    case "chain": {
      const { a, b, x, c } = m;
      const part = R(x * a * b, 10000);
      return [
        `**Passo 1. Una percentuale di una percentuale.** Si moltiplicano le frazioni: $${decLatex(R(a, 100))} \\cdot ${decLatex(R(b, 100))} = ${decLatex(R(a * b, 10000))}$, cioè ${il(R(a * b, 100))}, non ${il(a + b)}.`,
        `**Passo 2. Il valore.** $${decLatex(R(a * b, 10000))} \\cdot ${x} = ${decLatex(part)}$.`,
        `**Passo 3. Di quale numero è ${il(c)}?** Si divide: $${decLatex(part)} : ${decLatex(R(c, 100))} = ${decLatex(value)}$.`,
      ];
    }
  }
}

function tolHints(m: TolModel): [string, string] {
  switch (m.kind) {
    case "single":
      return ["Se il prezzo fosse di $100$ euro, quanto costerebbe dopo la prima variazione? E la seconda su quale numero si calcola?", "Trasforma ogni variazione in un fattore e moltiplica i fattori."];
    case "backAndForth":
      return ["Le percentuali sono uguali, ma si calcolano sullo stesso numero?", "Prova partendo da $100$: applica la prima variazione, poi la seconda al risultato."];
    case "swap":
      return ["Una percentuale si riferisce sempre a una quantità precisa: qui, nella domanda, quale delle due è il totale?", "Metti uguale a $100$ la quantità che nella prima frase fa da riferimento, trova l'altra e poi scambia i ruoli."];
    case "chain":
      return ["Una percentuale di una percentuale: si sommano o si moltiplicano?", "Trova prima il valore della parte a sinistra; poi chiediti di quale numero è la percentuale indicata."];
  }
}

function tolDraft(m: TolModel): ExerciseDraft {
  return {
    prompt: tolPrompt(m),
    answer: { kind: "choice", correct: tolOption(m, tolValue(m)).text, wrong: tolWrong(m) },
    steps: tolSteps(m).map((text) => ({ text })),
    hints: tolHints(m),
  };
}

/** Prova un'opzione, riletta dal testo: applicata ai numeri dell'esercizio deve far tornare i conti. */
function optionHolds(m: TolModel, text: string): boolean {
  const shown = text.startsWith("è uguale") ? R(0) : numberIn(text);
  if (shown === null) return false;
  const vary = (value: Rational, p: Rational | number): Rational => value.add(value.mul(p).div(100));
  switch (m.kind) {
    case "single":
      return m.ps.reduce(vary, R(100)).eq(vary(R(100), (m.ps[0] ?? 0) < 0 ? shown.neg() : shown));
    case "backAndForth":
      return vary(vary(R(100), m.p), -m.p).eq(vary(R(100), text.includes("diminuit") ? shown.neg() : shown));
    case "swap":
      // Dalla seconda (100) alla prima, e con l'opzione si deve tornare a 100.
      return vary(vary(R(100), m.p), m.p > 0 ? shown.neg() : shown).eq(100);
    case "chain":
      return shown.mul(m.c).div(100).eq(R(m.x).mul(m.b).div(100).mul(m.a).div(100));
  }
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice" || exercise.prompt !== tolPrompt(m)) return false;
  return [exercise.answer.correct, ...exercise.answer.wrong.map((w) => w.value)].every((text, i) => optionHolds(m, text) === (i === 0));
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(m: Model, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number" || exercise.answer.correct.kind !== "num") return false;
  const a = exercise.answer.correct.value;
  if (!exercise.prompt.includes(String(m.kind === "reverse" ? m.y : m.kind === "variation" ? m.vf : m.kind === "ratio" ? m.a : m.kind === "overall" ? Math.abs(m.ps[0] ?? 0) : m.x))) return false;
  switch (m.kind) {
    case "change":
      // Il prezzo nuovo meno quello vecchio è il p% del vecchio.
      return a.sub(m.x).eq(R(m.p * m.x, 100));
    case "ratio":
      return a.mul(m.b).div(100).eq(m.a);
    case "variation":
      return R(m.vi).add(R(m.vi).mul(a).div(100)).eq(m.vf);
    case "overall": {
      // Partendo da 100: le variazioni una per volta (sommando la parte), e la variazione trovata.
      let value = R(100);
      for (const p of m.ps) value = value.add(value.mul(p).div(100));
      return value.sub(100).eq(a);
    }
    case "reverse":
      return a.add(a.mul(m.p).div(100)).eq(m.y);
    case "final": {
      let value = R(m.x);
      for (const p of m.ps) value = value.add(value.mul(p).div(100));
      return value.eq(a);
    }
  }
}

export default defineGenerator({
  code: "V1.M03.A10.g1",
  skill: "V1.M03.A10",
  lesson: "V1.M03.L08",
  title: "Percentuali e variazioni percentuali",
  levels: [1, 2, 3, 4],
  errors: [PERCENT, SUCCESSIVE, SIGNS],
  limits: { maxInteger: 100000, maxDenominator: 10000 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
