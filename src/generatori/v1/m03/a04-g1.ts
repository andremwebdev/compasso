// V1.M03.A04.g1 — Proprietà delle potenze, esponente zero e negativo.
//
// Risposta: un numero (intero o frazione), il valore dell'espressione. All'indietro: si sceglie la base
// b (2, 3, 5, oppure una frazione a livello 3) e i «pezzi»: ogni pezzo è una potenza c^m, eventualmente
// elevata ancora a n, con c = b^k scritto come numero (4 = 2², 27 = 3³) e posto al numeratore o al
// denominatore. L'esponente finale E = Σ ± k·m·n è piccolo, così il valore b^E è pulito. Le risposte
// sbagliate rifanno il conto degli esponenti con UN errore:
// - CALC.PROPRIETA_POTENZE: nella potenza di una potenza (anche nascosta: 4³ = (2²)³) gli esponenti
//   sommati invece che moltiplicati; nel prodotto con la stessa base gli esponenti moltiplicati invece
//   che sommati; nel quoziente gli esponenti del denominatore sommati invece che sottratti; con basi
//   diverse e lo stesso esponente, 2ⁿ · 3ⁿ preso come 6^(2n);
// - CALC.ESPONENTE_NEGATIVO: b^(−n) preso come −bⁿ nel valore finale.
//
// Livello 1: tre potenze della stessa base (2, 3, 5), in un prodotto e un quoziente, oppure una potenza
//   di una potenza per una potenza; esponenti interi anche negativi o nulli.
// Livello 2: come il primo esempio della lezione: basi da riportare alla stessa (4, 8, 9, 27, 25),
//   frazione con potenze al numeratore e al denominatore.
// Livello 3: base frazionaria con esponenti negativi (la frazione si capovolge), oppure basi diverse con
//   lo stesso esponente (6⁴ : (2³ · 3³)), come nel secondo esempio della lezione.
// Livello 4 «TOL» (scelta multipla, risposta `choice`): esponenti grandi, il risultato resta una potenza.
//   Somme di potenze uguali (2¹⁵ + 2¹⁵); metà, doppio, terza parte… di una potenza, anche con la base
//   frazionaria (la metà di (1/2)⁵⁰); una somma di potenze uguali divisa per un'altra potenza. Le
//   scorciatoie sbagliate: gli esponenti sommati o le basi sommate, l'operazione fatta sull'esponente
//   (2²⁵) o sulla base ((1/4)⁵⁰), l'esponente che si sposta dalla parte sbagliata.
//
// Verifica: l'espressione del testo si ricostruisce con le potenze del motore e si semplifica con i
// razionali esatti; il valore deve coincidere con la risposta. Al livello 4 si fa davvero il conto (la
// somma, la metà) con gli interi grandi e si confronta con il valore di ogni opzione.

import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { simplify } from "../../../motore/algebra/simplify";
import { div, frac, mul, num, pow, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongExpressions } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

const PROPERTIES: ErrorCode = "CALC.PROPRIETA_POTENZE";
const NEGATIVE: ErrorCode = "CALC.ESPONENTE_NEGATIVO";

/** Un pezzo: (c^m)^n con c = base^k; `den` se sta al denominatore. n = 1 vuol dire «nessuna potenza esterna». */
interface Piece {
  readonly k: number;
  readonly m: number;
  readonly n: number;
  readonly den: boolean;
}

type Model =
  /** Una sola base (intera o frazione p/q > 0, mai 1), pezzi in un prodotto o in una frazione. */
  | { readonly kind: "sameBase"; readonly p: number; readonly q: number; readonly pieces: readonly Piece[]; readonly layout: "chain" | "fraction" }
  /** Basi diverse con lo stesso esponente: (a·b)^m : (a^n · b^n). */
  | { readonly kind: "twoBases"; readonly a: number; readonly b: number; readonly m: number; readonly n: number };

/** Tipo di errore sul conto degli esponenti. */
type Fault =
  | { readonly kind: "convert"; readonly at: number }
  | { readonly kind: "nested"; readonly at: number }
  | { readonly kind: "productMultiplied" }
  | { readonly kind: "quotientAdded" }
  | { readonly kind: "negative" };

// ───────────────────────────── conti ─────────────────────────────

const baseOf = (model: Extract<Model, { kind: "sameBase" }>): Rational => Rational.of(model.p, model.q);

/** L'esponente finale, con l'errore indicato (null se non si può fare o non cambia niente). */
function exponentOf(model: Extract<Model, { kind: "sameBase" }>, fault?: Fault): number | null {
  let total = 0;
  let changed = fault === undefined;
  const num = model.pieces.filter((p) => !p.den);
  model.pieces.forEach((piece, i) => {
    let km = piece.k * piece.m;
    if (fault?.kind === "convert" && fault.at === i && piece.k > 1 && piece.k + piece.m !== km) {
      km = piece.k + piece.m;
      changed = true;
    }
    let e = km * piece.n;
    if (fault?.kind === "nested" && fault.at === i && piece.n !== 1 && km + piece.n !== e) {
      e = km + piece.n;
      changed = true;
    }
    total += piece.den && fault?.kind !== "quotientAdded" ? -e : e;
    if (piece.den && fault?.kind === "quotientAdded" && e !== 0) changed = true;
  });
  if (fault?.kind === "productMultiplied") {
    // Nel prodotto dei pezzi al numeratore (almeno due, esponenti non 0 e non 1) gli esponenti si moltiplicano.
    const exps = num.map((p) => p.k * p.m * p.n);
    if (exps.length < 2 || exps.some((e) => e === 0)) return null;
    const product = exps.reduce((a, b) => a * b, 1);
    const sum = exps.reduce((a, b) => a + b, 0);
    if (product === sum) return null;
    return total - sum + product;
  }
  return changed ? total : null;
}

/** Il valore di b^E, con il meno davanti se l'errore è «esponente negativo preso come opposto». */
function valueWith(model: Model, fault?: Fault): Rational | null {
  if (model.kind === "twoBases") {
    // (ab)^m : (a^n b^n) = (ab)^(m − n); errori: esponenti sommati nel quoziente, a^n·b^n = (ab)^(2n).
    const c = Rational.of(model.a * model.b);
    if (fault === undefined) return c.pow(model.m - model.n);
    if (fault.kind === "quotientAdded") return c.pow(model.m + model.n);
    if (fault.kind === "productMultiplied") return c.pow(model.m - 2 * model.n);
    if (fault.kind === "negative" && model.m - model.n < 0) return c.pow(model.n - model.m).neg();
    return null;
  }
  if (fault?.kind === "negative") {
    const e = exponentOf(model);
    return e !== null && e < 0 ? baseOf(model).pow(-e).neg() : null;
  }
  const e = exponentOf(model, fault);
  return e === null ? null : baseOf(model).pow(e);
}

const allFaults = (model: Model): { error: ErrorCode; fault: Fault }[] => {
  const pieces = model.kind === "sameBase" ? model.pieces : [];
  return [
    ...pieces.map((_, at) => ({ error: PROPERTIES, fault: { kind: "nested", at } as Fault })),
    ...pieces.map((_, at) => ({ error: PROPERTIES, fault: { kind: "convert", at } as Fault })),
    { error: PROPERTIES, fault: { kind: "quotientAdded" } },
    { error: PROPERTIES, fault: { kind: "productMultiplied" } },
    { error: NEGATIVE, fault: { kind: "negative" } },
  ];
};

/** Valore «pulito»: numeratore e denominatore entro il limite. */
const tidy = (r: Rational, max = 1000): boolean => Number(r.n < 0n ? -r.n : r.n) <= max && Number(r.d) <= max;

function wrongValues(model: Model): { error: ErrorCode; value: Rational }[] {
  const correct = valueWith(model);
  const out: { error: ErrorCode; value: Rational }[] = [];
  if (correct === null) return out;
  // Prima l'esponente negativo (se c'è), poi le proprietà.
  const faults = allFaults(model);
  for (const { error, fault } of [...faults.filter((f) => f.error === NEGATIVE), ...faults.filter((f) => f.error !== NEGATIVE)]) {
    const v = valueWith(model, fault);
    if (v === null || v.eq(correct) || !tidy(v) || out.some((w) => w.value.eq(v))) continue;
    out.push({ error, value: v });
  }
  return out.slice(0, 4);
}

// ───────────────────────────── costruzione ─────────────────────────────

const PRIMES = [2, 3, 5] as const;
/** Massimo k tale che base^k resti un numero comodo da scrivere. */
const maxK = (b: number): number => (b === 2 ? 3 : 2);

function buildLevel1(rng: Rng_): Model {
  const b = rng.pick(PRIMES);
  const exp = (): number => rng.intExcept(-4, 6, [1]);
  if (rng.bool(0.6)) {
    // b^m · b^n : b^j
    return { kind: "sameBase", p: b, q: 1, layout: "chain", pieces: [{ k: 1, m: exp(), n: 1, den: false }, { k: 1, m: exp(), n: 1, den: false }, { k: 1, m: exp(), n: 1, den: true }] };
  }
  // (b^m)^n · b^j
  return { kind: "sameBase", p: b, q: 1, layout: "chain", pieces: [{ k: 1, m: rng.intExcept(-3, 4, [0, 1]), n: rng.intExcept(-2, 3, [0, 1]), den: false }, { k: 1, m: exp(), n: 1, den: false }] };
}

function buildLevel2(rng: Rng_): Model {
  const b = rng.pick(PRIMES);
  const piece = (den: boolean, allowK1: boolean): Piece => ({ k: rng.int(allowK1 ? 1 : 2, maxK(b)), m: rng.intExcept(-5, 5, [0, 1]), n: 1, den });
  const withNested = rng.bool(0.4);
  const pieces: Piece[] = [piece(false, false), piece(false, true), piece(true, false)];
  if (withNested) {
    const first = pieces[0];
    if (first) pieces[0] = { ...first, m: rng.intExcept(-3, 3, [0, 1]), n: rng.intExcept(-2, 3, [0, 1]) };
  }
  return { kind: "sameBase", p: b, q: 1, layout: "fraction", pieces };
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.55)) {
    // Base frazionaria: (p/q)^m · (q/p)^n : (p/q)^j, con k = ±1 (k = −1 è la frazione capovolta).
    const [p, q] = rng.pick([[2, 3], [3, 2], [1, 2], [2, 5], [3, 4], [5, 2], [4, 3], [1, 3]] as const);
    const pieces: Piece[] = [
      { k: 1, m: rng.intExcept(-4, 4, [0, 1]), n: 1, den: false },
      { k: -1, m: rng.intExcept(-4, 4, [0, 1, -1]), n: 1, den: false },
      { k: 1, m: rng.intExcept(-3, 3, [0, 1]), n: rng.intExcept(-2, 2, [0, 1]), den: true },
    ];
    return { kind: "sameBase", p, q, layout: "chain", pieces };
  }
  // Basi diverse, stesso esponente: (a·b)^m : (a^n · b^n).
  const [a, b] = rng.pick([[2, 3], [2, 5], [3, 5], [2, 7]] as const);
  return { kind: "twoBases", a, b, m: rng.intExcept(-2, 6, [0, 1]), n: rng.intExcept(-3, 6, [0, 1]) };
}

function buildModel(level: Level, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const v = valueWith(model);
    if (v === null || !tidy(v, level === 1 ? 200 : 500) || v.eq(1)) continue;
    // Numeri scritti comodi: nessuna base scritta oltre 27 e nessun esponente esterno banale.
    if (model.kind === "sameBase" && model.pieces.some((p) => p.k > 1 && model.p ** p.k > 27)) continue;
    if (model.kind === "twoBases" && model.m === model.n) continue;
    // Pezzi tutti diversi: due pezzi uguali al numeratore e al denominatore si annullerebbero senza conti.
    if (model.kind === "sameBase" && new Set(model.pieces.map((p) => `${p.k},${p.m},${p.n}`)).size < model.pieces.length) continue;
    if (wrongValues(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── testo ─────────────────────────────

/** La base scritta di un pezzo: base^k come numero o frazione. */
function writtenBase(model: Extract<Model, { kind: "sameBase" }>, k: number): Rational {
  return baseOf(model).pow(k);
}

function ratLatex(r: Rational): string {
  const p = Number(r.n);
  const q = Number(r.d);
  const body = q === 1 ? String(Math.abs(p)) : `\\dfrac{${Math.abs(p)}}{${q}}`;
  return p < 0 ? `-${body}` : body;
}

/** c^m con c scritto (tra parentesi se è una frazione). */
function powLatex(c: Rational, m: number): string {
  const base = c.isInteger() ? ratLatex(c) : `\\left(${ratLatex(c)}\\right)`;
  return `${base}^{${m}}`;
}

function pieceLatex(model: Extract<Model, { kind: "sameBase" }>, piece: Piece): string {
  const inner = powLatex(writtenBase(model, piece.k), piece.m);
  return piece.n === 1 ? inner : `\\left(${inner}\\right)^{${piece.n}}`;
}

function expressionLatex(model: Model): string {
  if (model.kind === "twoBases") {
    return `${model.a * model.b}^{${model.m}} : \\left(${model.a}^{${model.n}} \\cdot ${model.b}^{${model.n}}\\right)`;
  }
  const top = model.pieces.filter((p) => !p.den).map((p) => pieceLatex(model, p));
  const bottom = model.pieces.filter((p) => p.den).map((p) => pieceLatex(model, p));
  if (model.layout === "fraction") return `\\dfrac{${top.join(" \\cdot ")}}{${bottom.join(" \\cdot ")}}`;
  return `${top.join(" \\cdot ")}${bottom.map((b) => ` : ${b}`).join("")}`;
}

/** b^e scritto con la base del modello. */
const baseLatex = (model: Extract<Model, { kind: "sameBase" }>, e: number): string => powLatex(baseOf(model), e);
const signed = (e: number): string => (e < 0 ? `\\left(${e}\\right)` : String(e));

function stepsSameBase(model: Extract<Model, { kind: "sameBase" }>): string[] {
  const steps: string[] = [];
  const b = baseOf(model);
  const conversions = model.pieces
    .filter((p) => p.k !== 1)
    .map((p) => {
      const c = writtenBase(model, p.k);
      const km = p.k * p.m;
      const how = p.k === -1 ? `la frazione capovolta è la base con esponente $-1$, quindi $${powLatex(c, p.m)} = ${powLatex(b, -p.m)}$` : `$${powLatex(c, p.m)} = \\left(${powLatex(b, p.k)}\\right)^{${p.m}} = ${powLatex(b, km)}$`;
      return how;
    });
  steps.push(
    conversions.length === 0
      ? `**Passo 1. Stessa base.** Tutte le potenze hanno già la base $${ratLatex(b)}$.`
      : `**Passo 1. Stessa base.** Scrivi tutto in base $${ratLatex(b)}$${model.pieces.some((p) => p.k > 1) ? " (potenza di una potenza: gli esponenti si moltiplicano)" : ""}: ${conversions.join("; ")}.`,
  );
  const nested = model.pieces.filter((p) => p.n !== 1);
  const parts: string[] = [];
  for (const p of nested) {
    const km = p.k * p.m;
    parts.push(`potenza di una potenza, gli esponenti si moltiplicano: $\\left(${baseLatex(model, km)}\\right)^{${p.n}} = ${baseLatex(model, km * p.n)}$`);
  }
  const exps = model.pieces.map((p) => p.k * p.m * p.n);
  const top = model.pieces.map((p, i) => [p, exps[i] ?? 0] as const).filter(([p]) => !p.den).map(([, e]) => e);
  const bottom = model.pieces.map((p, i) => [p, exps[i] ?? 0] as const).filter(([p]) => p.den).map(([, e]) => e);
  const topSum = top.reduce((a, c) => a + c, 0);
  const E = exponentOf(model) ?? 0;
  if (top.length > 1) parts.push(`prodotto con la stessa base, gli esponenti si sommano: $${top.map((e, i) => (i === 0 ? String(e) : signed(e))).join(" + ")} = ${topSum}$`);
  if (bottom.length > 0) parts.push(`quoziente, si sottrae l'esponente del divisore: $${topSum} - ${signed(bottom[0] ?? 0)} = ${E}$`);
  steps.push(`**Passo 2. Proprietà.** ${parts.map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(". ")}. Resta $${baseLatex(model, E)}$.`);
  const value = b.pow(E);
  steps.push(
    E < 0
      ? `**Passo 3. Valore.** L'esponente negativo indica il reciproco: $${baseLatex(model, E)} = ${E === -1 ? "" : `${powLatex(b.inv(), -E)} = `}${ratLatex(value)}$.`
      : `**Passo 3. Valore.** $${baseLatex(model, E)} = ${ratLatex(value)}$.`,
  );
  return steps;
}

function stepsTwoBases(model: Extract<Model, { kind: "twoBases" }>): string[] {
  const c = model.a * model.b;
  const e = model.m - model.n;
  const value = Rational.of(c).pow(e);
  return [
    `**Passo 1. Stessa base.** Le basi $${model.a}$ e $${model.b}$ hanno lo stesso esponente: per la potenza di un prodotto, $${model.a}^{${model.n}} \\cdot ${model.b}^{${model.n}} = (${model.a} \\cdot ${model.b})^{${model.n}} = ${c}^{${model.n}}$.`,
    `**Passo 2. Proprietà.** Quoziente con la stessa base: $${c}^{${model.m}} : ${c}^{${model.n}} = ${c}^{${model.m} - ${signed(model.n)}} = ${c}^{${e}}$.`,
    e < 0
      ? `**Passo 3. Valore.** L'esponente negativo indica il reciproco: $${c}^{${e}} = \\dfrac{1}{${c}^{${-e}}} = ${ratLatex(value)}$.`
      : `**Passo 3. Valore.** $${c}^{${e}} = ${ratLatex(value)}$.`,
  ];
}

const answerExpr = (r: Rational): Expr => frac(r.n, r.d);

function draftOf(model: Model): ExerciseDraft {
  const correct = valueWith(model) ?? Rational.of(1);
  return {
    prompt: `Usa le proprietà delle potenze per calcolare il valore di $${expressionLatex(model)}$. Scrivi il risultato come numero intero o frazione.`,
    answer: {
      kind: "number",
      correct: answerExpr(correct),
      wrong: distinctWrongExpressions(
        answerExpr(correct),
        wrongValues(model).map((w) => ({ error: w.error, value: answerExpr(w.value) })),
      ),
      mode: exact,
    },
    steps: (model.kind === "sameBase" ? stepsSameBase(model) : stepsTwoBases(model)).map((text) => ({ text })),
    hints: model.kind === "twoBases" ? [
      `$${model.a}$ e $${model.b}$ non si possono portare alla stessa base. Però nella parentesi hanno lo stesso **esponente**: quale proprietà lo usa?`,
      `$a^n \\cdot b^n = (a \\cdot b)^n$: la parentesi diventa una potenza di $${model.a * model.b}$, e nel quoziente con la stessa base gli esponenti si sottraggono. Un esponente negativo indica il reciproco.`,
    ] : [
      "Porta tutte le potenze alla stessa base (per esempio $4 = 2^2$, $\\dfrac{3}{2} = \\left(\\dfrac{2}{3}\\right)^{-1}$), poi lavora solo sugli esponenti.",
      "Nel prodotto gli esponenti si sommano, nel quoziente si sottraggono, nella potenza di una potenza si moltiplicano. Un esponente negativo indica il reciproco, non un numero negativo.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/**
 * Tutto è una potenza del primo p (2 o 3): le basi scritte sono p^k (k = −1 è 1/p, k = 2 è p²), i numeri di
 * copie e i fattori «metà», «triplo» sono p^j.
 */
type TolModel =
  /** p^j addendi uguali a (p^k)^n. `basesFirst`: a parità di valore si mostra la somma delle basi (4¹⁵) e non quella degli esponenti (2³⁰). */
  | { readonly kind: "sum"; readonly p: number; readonly k: number; readonly n: number; readonly j: number; readonly basesFirst: boolean }
  /** p^j volte (p^k)^n, detto a parole: la metà, il triplo… */
  | { readonly kind: "part"; readonly p: number; readonly k: number; readonly n: number; readonly j: number }
  /** p^j addendi uguali a (p^k)^n, divisi per (p^h)^r. */
  | { readonly kind: "sumQuotient"; readonly p: number; readonly k: number; readonly n: number; readonly j: number; readonly h: number; readonly r: number };

/** La potenza (p^k)^m come opzione; la chiave è l'esponente in base p. */
const tolPower = (p: number, k: number, m: number): TolOption => ({ text: `$${powLatex(Rational.of(p).pow(k), m)}$`, key: `${p}^${k * m}` });
/** −p^m: l'esponente negativo preso come un segno meno. */
const tolOpposite = (p: number, m: number): TolOption => ({ text: `$-${m === 1 ? p : `${p}^{${m}}`}$`, key: `-${p}^${m}` });

/** L'esponente giusto, in base p. */
const tolExponent = (m: TolModel): number => m.k * m.n + m.j - (m.kind === "sumQuotient" ? m.h * m.r : 0);

/** La risposta giusta: con la base del testo se l'esponente resta intero (4¹¹), sennò con 1/p o p. */
function tolCorrect(m: TolModel): TolOption {
  const E = tolExponent(m);
  if (m.kind === "sumQuotient") return tolPower(m.p, 1, E);
  if (E % m.k === 0) return tolPower(m.p, m.k, E / m.k);
  return tolPower(m.p, Math.sign(m.k), Math.abs(E) * Math.sign(E * m.k));
}

/** L'esponente in base p se 4¹⁰ = (2²)¹⁰ diventa 2^(2 + 10): potenza di una potenza con gli esponenti sommati. */
const summedConversion = (k: number, n: number): number => Math.sign(k) * (Math.abs(k) + n);

function tolSlips(m: TolModel): TolSlip[] {
  const { p, k, n, j } = m;
  const slip = (option: TolOption, error: ErrorCode = PROPERTIES): TolSlip => ({ ...option, error });
  switch (m.kind) {
    case "sum": {
      const copies = p ** j;
      const exponents = slip(tolPower(p, k, copies * n));
      const bases = slip(tolPower(p, k + j, n));
      return [
        ...(m.basesFirst ? [bases, exponents] : [exponents, bases]),
        Math.abs(k) > 1 ? slip(tolPower(p, Math.sign(k), Math.sign(k) * (summedConversion(k, n) + j))) : null,
        // 2 · 4¹⁰ letto 4¹¹: il numero di addendi aggiunto come se la base fosse quella.
        slip(tolPower(p, k, n + j)),
        // Il numero di addendi sommato all'esponente: 2 · 2¹⁵ letto 2^(15 + 2).
        slip(tolPower(p, k, n + copies)),
        // Sommati le basi e gli esponenti.
        slip(tolPower(p, k + j, copies * n)),
        // Esponenti moltiplicati.
        slip(tolPower(p, k, n * n)),
      ];
    }
    case "part": {
      const factor = p ** Math.abs(j);
      const exponent = j < 0 ? n / factor : n * factor;
      const whole = Number.isInteger(exponent);
      const E = tolExponent(m);
      return [
        // L'operazione fatta sull'esponente, poi sulla base.
        whole ? slip(tolPower(p, k, exponent)) : null,
        slip(tolPower(p, k + j, n)),
        Math.abs(k) > 1 && n > 0 ? slip(tolPower(p, Math.sign(k), Math.sign(k) * (summedConversion(k, n) + j))) : null,
        E < 0 && k > 0 ? slip(tolOpposite(p, -E), NEGATIVE) : null,
        // La metà di (1/2)⁵⁰ letta (1/2)⁴⁹; la metà di 4¹⁰ letta 4⁹.
        slip(tolPower(p, k, n + j)),
        // Il 2 di «metà» tolto dall'esponente, quello di «doppio» aggiunto.
        slip(tolPower(p, k, n + Math.sign(j) * factor)),
        whole ? slip(tolPower(p, k + j, exponent)) : null,
      ];
    }
    case "sumQuotient": {
      const { h, r } = m;
      const E = tolExponent(m);
      const of = (exponent: number): TolSlip => slip(tolPower(p, 1, exponent));
      return [
        // Nella somma: esponenti sommati, basi sommate, somma presa come un addendo solo della base scritta.
        of(p ** j * k * n - h * r),
        of((k + j) * n - h * r),
        E < 0 ? slip(tolOpposite(p, -E), NEGATIVE) : null,
        // Nella potenza di una potenza, esponenti sommati: al denominatore, poi al numeratore.
        h > 1 ? of(k * n + j - (h + r)) : null,
        k > 1 ? of(k + n + j - h * r) : null,
        k > 1 ? of(k * (n + j) - h * r) : null,
        of(k * n + j + h * r),
      ];
    }
  }
}

const tolWrong = (m: TolModel) => tolWrongs(tolCorrect(m), tolSlips(m));

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["sum", "sum", "sum", "part", "part", "part", "part", "sumQuotient", "sumQuotient"] as const);
  for (;;) {
    const p = rng.pick([2, 2, 3] as const);
    const model = drawTol(kind, p, rng);
    if (tolWrong(model).length >= TOL_WRONG && Math.abs(tolExponent(model)) > 1) return model;
  }
}

function drawTol(kind: TolModel["kind"], p: 2 | 3, rng: Rng_): TolModel {
  switch (kind) {
    case "sum": {
      const k = rng.pick(p === 2 ? [1, 1, 1, 2, 3, -1, -2] : [1, 1, 2, -1]);
      const j = p === 2 ? rng.int(1, 2) : 1;
      // Con 2ⁿ + 2ⁿ una delle sbagliate è 2^(n · n): n resta piccolo.
      return { kind, p, k, n: rng.int(7, k * j * p === 2 ? 16 : 40), j, basesFirst: rng.bool() };
    }
    case "part": {
      const k = rng.pick(p === 2 ? [1, 1, -1, -1, -1, 2, -2] : [1, 1, -1, -1, 2]);
      // Gli esponenti multipli di 2 o di 3 invitano a dividerli; con una base intera anche negativi.
      const n = rng.int(3, 25) * rng.pick(p === 2 ? [2, 2, 4] : [3]);
      return { kind, p, k, n: k > 0 && rng.bool(0.3) ? -n : n, j: rng.pick(p === 2 ? [-1, -1, 1, -2, 2] : [-1, 1]) };
    }
    case "sumQuotient": {
      const k = rng.int(1, maxK(p));
      const h = rng.int(1, maxK(p));
      return { kind, p, k, n: rng.int(5, 15), j: p === 2 ? rng.int(1, 2) : 1, h, r: rng.int(4, 20) };
    }
  }
}

/** Il testo di un esercizio con una somma: gli addendi scritti uno per uno. */
const tolAddends = (m: TolModel): string => Array.from({ length: m.p ** m.j }, () => powLatex(Rational.of(m.p).pow(m.k), m.n)).join(" + ");

const PART_WORDS: Readonly<Record<string, string>> = { "2,-1": "La metà", "2,1": "Il doppio", "2,-2": "La quarta parte", "2,2": "Il quadruplo", "3,-1": "La terza parte", "3,1": "Il triplo" };

function tolPrompt(m: TolModel): string {
  switch (m.kind) {
    case "sum":
      return `La somma $${tolAddends(m)}$ è uguale a:`;
    case "part":
      return `${PART_WORDS[`${m.p},${m.j}`] ?? ""} di $${powLatex(Rational.of(m.p).pow(m.k), m.n)}$ è uguale a:`;
    case "sumQuotient":
      return `Il numero $\\dfrac{${tolAddends(m)}}{${powLatex(Rational.of(m.p ** m.h), m.r)}}$ è uguale a:`;
  }
}

/** «a + b» con il segno giusto: 40 + 1, −20 − 1. */
const plusLatex = (a: number, b: number): string => `${a} ${b < 0 ? "-" : "+"} ${Math.abs(b)}`;

function tolSteps(m: TolModel): string[] {
  const { p, k, n, j } = m;
  const base = Rational.of(p);
  const written = powLatex(base.pow(k), n);
  const inBase = k === 1 ? null : `$${written} = \\left(${powLatex(base, k)}\\right)^{${n}} = ${p}^{${k * n}}$`;
  const factor = p ** Math.abs(j);
  const asPower = j === 1 ? "" : `$${j > 0 ? factor : `\\dfrac{1}{${factor}}`} = ${p}^{${j}}$, quindi `;
  const joined = `$${j > 0 ? factor : `\\dfrac{1}{${factor}}`} \\cdot ${p}^{${k * n}} = ${p}^{${plusLatex(k * n, j)}} = ${p}^{${k * n + j}}$`;
  const back = m.kind !== "sumQuotient" && k !== 1 && !tolCorrect(m).text.startsWith(`$${p}^`) ? ` Con la base del testo: $${p}^{${k * n + j}} = ${tolCorrect(m).text.slice(1)}.` : "";
  const first = m.kind === "part"
    ? `**Passo 1. Traduci.** ${PART_WORDS[`${p},${j}`]?.replace(/^./, (c) => c.toUpperCase()) ?? ""} di un numero è il numero moltiplicato per $${j > 0 ? factor : `\\dfrac{1}{${factor}}`}$. L'operazione riguarda **tutta** la potenza: non si fa sull'esponente e non si fa sulla base.`
    : `**Passo 1. La somma.** Per la somma di potenze non c'è nessuna proprietà: non si sommano né gli esponenti né le basi. Ma gli addendi sono $${factor}$ numeri uguali, quindi la somma è $${factor} \\cdot ${written}$.`;
  const steps = [
    first,
    `**Passo 2. Stessa base.** ${inBase ? `${inBase} (potenza di una potenza: gli esponenti si moltiplicano). ` : ""}${asPower.replace(/^./, (c) => c.toUpperCase())}${asPower ? "" : inBase ? "Poi " : "Ora è un prodotto con la stessa base: "}${joined}.${m.kind === "sumQuotient" ? "" : back}`,
  ];
  if (m.kind === "sumQuotient") {
    const { h, r } = m;
    const E = tolExponent(m);
    const down = h === 1 ? "" : `$${p ** h}^{${r}} = \\left(${p}^{${h}}\\right)^{${r}} = ${p}^{${h * r}}$. `;
    steps.push(`**Passo 3. Il quoziente.** ${down}Con la stessa base si sottrae l'esponente del divisore: $${p}^{${k * n + j}} : ${p}^{${h * r}} = ${p}^{${k * n + j} - ${h * r}} = ${p}^{${E}}$${E < 0 ? ` (è il reciproco di $${p}^{${-E}}$, un numero positivo)` : ""}.`);
  } else {
    steps.push(`**Passo 3. Il risultato** è ${tolCorrect(m).text}.${m.kind === "part" && k < 0 ? ` ${j < 0 ? "Un numero più piccolo" : "Un numero più grande"}: con una base minore di $1$ l'esponente ${j < 0 ? "cresce" : "diminuisce"}.` : ""}`);
  }
  return steps;
}

function tolDraft(m: TolModel): ExerciseDraft {
  return {
    prompt: tolPrompt(m),
    answer: { kind: "choice", correct: tolCorrect(m).text, wrong: tolWrong(m) },
    steps: tolSteps(m).map((text) => ({ text })),
    hints: [
      m.kind === "part"
        ? "Prova con un esponente piccolo: la metà di $2^3$ è $4$. Che cosa è successo alla base, e all'esponente?"
        : "Per la somma di potenze non c'è una proprietà. Ma gli addendi sono tutti uguali: quanti sono?",
      m.kind === "part"
        ? `Scrivi l'operazione come una moltiplicazione e il numero per cui moltiplichi come potenza di $${m.p}$: poi è un prodotto con la stessa base.`
        : `Una somma di numeri uguali è una moltiplicazione. Scrivi anche il numero degli addendi come potenza di $${m.p}$.`,
    ],
  };
}

/** Il valore di un'opzione riletto dal suo testo: (base)^{esponente}, con un eventuale meno davanti. */
function shownPower(text: string): Rational | null {
  const match = /^\$(-?)(?:(\d+)|\\left\(\\dfrac\{(\d+)\}\{(\d+)\}\\right\))\^\{(-?\d+)\}\$$/.exec(text);
  if (!match) return null;
  const base = match[2] === undefined ? Rational.of(Number(match[3]), Number(match[4])) : Rational.of(Number(match[2]));
  const value = base.pow(Number(match[5]));
  return match[1] === "-" ? value.neg() : value;
}

/** Il conto fatto davvero, sommando gli addendi o dividendo il numero: solo l'opzione giusta deve dare quel valore. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice" || exercise.prompt !== tolPrompt(m)) return false;
  const addend = Rational.of(m.p).pow(m.k).pow(m.n);
  let value = addend;
  if (m.kind === "part") value = m.j < 0 ? addend.div(m.p ** -m.j) : addend.mul(m.p ** m.j);
  else for (let i = 1; i < m.p ** m.j; i++) value = value.add(addend);
  if (m.kind === "sumQuotient") value = value.div(Rational.of(m.p ** m.h).pow(m.r));
  const shown = [exercise.answer.correct, ...exercise.answer.wrong.map((w) => w.value)].map(shownPower);
  return shown.every((v, i) => v !== null && v.eq(value) === (i === 0));
}

// ───────────────────────────── verifica ─────────────────────────────

function toExpr(model: Model): Expr {
  if (model.kind === "twoBases") {
    return div(pow(num(model.a * model.b), num(model.m)), mul(pow(num(model.a), num(model.n)), pow(num(model.b), num(model.n))));
  }
  const pieceExpr = (p: Piece): Expr => {
    const c = writtenBase(model, p.k);
    const inner = pow(c.isInteger() ? num(c) : frac(c.n, c.d), num(p.m));
    return p.n === 1 ? inner : pow(inner, num(p.n));
  };
  const top = model.pieces.filter((p) => !p.den).map(pieceExpr);
  const bottom = model.pieces.filter((p) => p.den).map(pieceExpr);
  let e: Expr = top.length === 1 && top[0] ? top[0] : mul(...top);
  for (const b of bottom) e = div(e, b);
  return e;
}

function verifyModel(model: Model, exercise: Exercise): boolean {
  const v = simplify(toExpr(model));
  if (v.kind !== "num") return false;
  if (!exercise.prompt.includes(expressionLatex(model))) return false;
  return exercise.answer.kind === "number" && exercise.answer.correct.kind === "num" && exercise.answer.correct.value.eq(v.value);
}

export default defineGenerator({
  code: "V1.M03.A04.g1",
  skill: "V1.M03.A04",
  lesson: "V1.M03.L04",
  title: "Proprietà delle potenze",
  levels: [1, 2, 3, 4],
  errors: [PROPERTIES, NEGATIVE],
  limits: { maxInteger: 1000, maxDenominator: 1000 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
