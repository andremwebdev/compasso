// V1.M03.A09.g1 — Stime e arrotondamenti senza calcolatrice.
//
// Due forme.
// - Arrotondamento (risposta: un numero decimale). All'indietro: il numero è m · 10^(−p) con m intero; la
//   risposta è m arrotondato alla cifra chiesta (ai decimi, centesimi, millesimi, oppure a s cifre
//   significative). Le sbagliate (CALC.ARROTONDAMENTO): le cifre tolte senza guardarle (troncare), oppure
//   l'ultima cifra aumentata anche con la prima tolta minore di 5; l'arrotondamento fatto a una cifra di
//   troppo; nelle cifre significative, gli zeri iniziali contati come significativi.
// - Stima (scelta multipla scritta a mano: «quale numero è più vicino a…?»). All'indietro: i fattori
//   hanno tre cifre significative; la stima si fa arrotondando ognuno a una cifra significativa. Le
//   opzioni sbagliate sono la stima moltiplicata o divisa per 10 o per 100 (CALC.POTENZA_DI_DIECI:
//   la potenza di 10 sbagliata contando gli zeri o i posti della virgola).
//
// Livello 1: arrotondare ai decimi, ai centesimi o ai millesimi.
// Livello 2: arrotondare a due o tre cifre significative (anche numeri minori di 1); stimare un prodotto
//   tra un numero grande e un decimale piccolo.
// Livello 3: arrotondamenti con il riporto che fa scattare le cifre prima (2,996 → 3,00) o con gli zeri
//   iniziali; stimare un quoziente di un prodotto per un terzo numero.
// Livello 4 «TOL» (scelta multipla, risposta `choice`): tra quali due potenze di 10 consecutive sta un
//   numero. Una potenza con la base a · 10^k (20¹¹ = 2¹¹ · 10¹¹ = 2048 · 10¹¹), anche decimale (0,2¹¹);
//   un prodotto di potenze di 2 e di 5 (2²⁰ · 5¹⁸ = 2² · 10¹⁸); un prodotto diviso per un terzo numero.
//   Le sbagliate sono altri intervalli di potenze di 10, uno per scorciatoia:
//   - CALC.POTENZA_DI_DIECI: contate solo le potenze di 10 (il fattore 2048 dimenticato); contate le
//     cifre o gli zeri al posto dei posti della virgola; la virgola spostata dalla parte sbagliata;
//   - CALC.PROPRIETA_POTENZE: esponenti sommati con basi diverse, sommati invece che sottratti nel
//     quoziente, la base 2 · 10 elevata solo in parte;
//   - CALC.ESPONENTE_NEGATIVO: l'esponente negativo di un decimale preso positivo.
//
// Verifica: l'arrotondamento si rifà con l'aritmetica esatta (confronto tra la parte tolta e metà unità);
// per la stima si calcola il valore esatto e si controlla che l'opzione giusta sia la più vicina (in
// scala logaritmica, cioè per rapporto) e le altre più lontane. Al livello 4 si calcola il numero per
// intero con i razionali esatti e si controlla che stia nell'intervallo giusto e in nessuno degli altri.

import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { decimal, num, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { decLatex } from "../../comuni/percentages";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongExpressions } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

const ROUND: ErrorCode = "CALC.ARROTONDAMENTO";
const TEN: ErrorCode = "CALC.POTENZA_DI_DIECI";
const PROPERTIES: ErrorCode = "CALC.PROPRIETA_POTENZE";
const NEGATIVE: ErrorCode = "CALC.ESPONENTE_NEGATIVO";

/** Un numero M · 10^e (M intero positivo). */
interface Num {
  readonly m: number;
  readonly e: number;
}

type Model =
  /** Arrotondare m·10^(−p) a k decimali (`places`) o a s cifre significative (`sig`). */
  | { readonly kind: "round"; readonly x: Num; readonly by: "places" | "sig"; readonly n: number }
  /** Stimare x·y oppure x·y : z. */
  | { readonly kind: "estimate"; readonly factors: readonly Num[]; readonly divide: boolean; readonly order: readonly number[] };

const pow10 = (n: number): Rational => (n >= 0 ? Rational.of(10n ** BigInt(n)) : Rational.of(1n, 10n ** BigInt(-n)));
const valueOf = (x: Num): Rational => pow10(x.e).mul(x.m);
const digits = (m: number): number => String(m).length;
/** Esponente della notazione scientifica. */
const sciExp = (x: Num): number => x.e + digits(x.m) - 1;

// ───────────────────────────── arrotondamenti ─────────────────────────────

/** Arrotonda (da 5 in su) o tronca il numero a k decimali; il risultato è un intero r con il valore r·10^(−k). */
function roundTo(x: Num, k: number, mode: "half" | "down" | "up"): number {
  const scaled = valueOf(x).mul(pow10(k));
  const floor = Number(scaled.n / scaled.d);
  const rest = scaled.sub(floor);
  if (mode === "down") return floor;
  if (mode === "up") return rest.isZero() ? floor : floor + 1;
  return rest.cmp(Rational.of(1, 2)) >= 0 ? floor + 1 : floor;
}

/** I decimali da tenere per avere s cifre significative. */
const placesForSig = (x: Num, s: number): number => s - 1 - sciExp(x);

/** Il numero r·10^(−k) scritto con esattamente k decimali (anche gli zeri finali). */
function fixedText(r: number, k: number): string {
  if (k <= 0) return String(r * 10 ** -k);
  const s = String(r).padStart(k + 1, "0");
  return `${s.slice(0, -k)},${s.slice(-k)}`;
}
const fixedExpr = (r: number, k: number): Expr => (k <= 0 ? num(r * 10 ** -k) : decimal(fixedText(r, k)));
const fixedLatex = (r: number, k: number): string => fixedText(r, k).replace(",", "{,}");

function roundPlaces(m: Extract<Model, { kind: "round" }>): number {
  return m.by === "places" ? m.n : placesForSig(m.x, m.n);
}

function roundCorrect(m: Extract<Model, { kind: "round" }>): Expr {
  const k = roundPlaces(m);
  return fixedExpr(roundTo(m.x, k, "half"), k);
}

function roundWrong(m: Extract<Model, { kind: "round" }>): { error: ErrorCode; value: Expr }[] {
  const k = roundPlaces(m);
  const right = roundTo(m.x, k, "half");
  const down = roundTo(m.x, k, "down");
  const out: { error: ErrorCode; value: Expr }[] = [];
  // Troncare, oppure aumentare con la prima cifra tolta minore di 5.
  out.push({ error: ROUND, value: fixedExpr(right === down ? roundTo(m.x, k, "up") : down, k) });
  // Gli zeri iniziali contati come cifre significative (numeri minori di 1).
  if (m.by === "sig" && sciExp(m.x) < 0) out.push({ error: ROUND, value: fixedExpr(roundTo(m.x, m.n, "half"), m.n) });
  // Una cifra di troppo.
  out.push({ error: ROUND, value: fixedExpr(roundTo(m.x, k + 1, "half"), k + 1) });
  return out;
}

// ───────────────────────────── stime ─────────────────────────────

/** Il numero arrotondato a una cifra significativa: d·10^n (d da 1 a 9). */
function oneDigit(x: Num): Num {
  const n = sciExp(x);
  const d = roundTo(x, -n, "half");
  return d === 10 ? { m: 1, e: n + 1 } : { m: d, e: n };
}

function estimateOf(m: Extract<Model, { kind: "estimate" }>): Rational {
  const [x, y, z] = m.factors.map((f) => valueOf(oneDigit(f)));
  const p = (x ?? Rational.of(1)).mul(y ?? Rational.of(1));
  return m.divide && z ? p.div(z) : p;
}

function exactOf(m: Extract<Model, { kind: "estimate" }>): Rational {
  const [x, y, z] = m.factors.map(valueOf);
  const p = (x ?? Rational.of(1)).mul(y ?? Rational.of(1));
  return m.divide && z ? p.div(z) : p;
}

/** Le opzioni: la stima e la stima per 10, 1/10, 100 (o 1/100). */
function estimateOptions(m: Extract<Model, { kind: "estimate" }>): Rational[] {
  const e = estimateOf(m);
  return [e, e.mul(10), e.div(10), m.order.length > 0 && (m.order[0] ?? 0) % 2 === 0 ? e.mul(100) : e.div(100)];
}

/** Distanza «per rapporto» tra due numeri positivi: |log10(a/b)|. */
const ratioDistance = (a: Rational, b: Rational): number => Math.abs(Math.log10(a.div(b).toNumber()));

/** Un numero positivo scritto per esteso, con gli spazi sottili ogni tre cifre. */
function plainLatex(r: Rational): string {
  for (let k = 0; k <= 12; k++) {
    const scaled = r.mul(pow10(k));
    if (!scaled.isInteger()) continue;
    const all = scaled.n.toString().padStart(k + 1, "0");
    const int = all.slice(0, all.length - k);
    const dec = all.slice(all.length - k);
    const groupInt = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
    const groupDec = dec.replace(/(\d{3})(?=\d)/g, "$1\\,");
    return k === 0 ? groupInt : `${groupInt}{,}${groupDec}`;
  }
  return r.toString();
}
const numLatex = (x: Num): string => plainLatex(valueOf(x));

/** Un numero positivo arrotondato a tre cifre significative, scritto per esteso (solo per il testo). */
function approxLatex(r: Rational): string {
  const text = String(Number(r.toNumber().toPrecision(3)));
  const [int = "0", dec] = text.split(".");
  const groupedInt = int.replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  return dec === undefined ? groupedInt : `${groupedInt}{,}${dec}`;
}

// ───────────────────────────── costruzione ─────────────────────────────

/** Una mantissa di 3 cifre che non finisce con 0. */
function threeDigits(rng: Rng_): number {
  for (;;) {
    const m = rng.int(101, 999);
    if (m % 10 !== 0) return m;
  }
}

function buildRound(level: Level, rng: Rng_): Model {
  if (level === 1) {
    const k = rng.int(1, 3);
    const p = k + rng.int(1, 2);
    const m = rng.int(10 ** p, 10 ** (p + 2) - 1);
    return { kind: "round", x: { m, e: -p }, by: "places", n: k };
  }
  const s = rng.int(2, 3);
  if (level === 3 && rng.bool()) {
    // Riporto che fa scattare le cifre: …99x con x ≥ 5.
    const lead = rng.int(1, 8);
    const m = Number(`${lead}${"9".repeat(s - 1)}${rng.int(5, 9)}${rng.int(0, 9)}`);
    return { kind: "round", x: { m, e: -(digits(m) - 1) + rng.int(-2, 1) }, by: "sig", n: s };
  }
  const small = level === 3 || rng.bool();
  const m = rng.int(10 ** (s + 1), 10 ** (s + 2) - 1);
  const e = small ? -(digits(m) + rng.int(1, 2)) : -(digits(m) - rng.int(1, 3));
  return { kind: "round", x: { m, e }, by: "sig", n: s };
}

function buildEstimate(level: Level, rng: Rng_): Model {
  const big = { m: threeDigits(rng), e: rng.int(0, 3) };
  const small = { m: threeDigits(rng), e: -(3 + rng.int(1, 3)) };
  const order = [rng.int(0, 9)];
  if (level === 2) return { kind: "estimate", factors: [big, small], divide: false, order };
  // Livello 3: (x · y) : z, con z di cifra iniziale che dà un quoziente limitato.
  const z = { m: threeDigits(rng), e: rng.int(-4, 1) };
  return { kind: "estimate", factors: [big, small, z], divide: true, order };
}

function buildModel(level: Level, rng: Rng_): Model {
  for (;;) {
    const m = level === 1 || rng.bool(0.5) ? buildRound(level, rng) : buildEstimate(level, rng);
    if (m.kind === "round") {
      const k = roundPlaces(m);
      if (roundTo(m.x, k, "half") === 0) continue;
      if (distinctWrongExpressions(roundCorrect(m), roundWrong(m)).length < (level === 1 ? 2 : 3) && level > 1) continue;
      if (distinctWrongExpressions(roundCorrect(m), roundWrong(m)).length < 2) continue;
      return m;
    }
    const z = m.factors[2];
    if (z && ![1, 2, 4, 5].includes(oneDigit(z).m)) continue;
    const options = estimateOptions(m);
    const v = exactOf(m);
    const [best, ...others] = options.map((o) => ratioDistance(o, v));
    if (best === undefined || best > 0.45 || others.some((d) => d <= best)) continue;
    if (options.some((o) => !tidy(o))) continue;
    return m;
  }
}

/** Opzione scrivibile: al più 7 cifre in tutto. */
function tidy(r: Rational): boolean {
  const text = plainLatex(r).replace(/\\,|\{,\}/g, "");
  return text.length <= 8;
}

// ───────────────────────────── testo ─────────────────────────────

const placeName = (k: number): string => (k === 1 ? "ai decimi" : k === 2 ? "ai centesimi" : "ai millesimi");

function draftRound(m: Extract<Model, { kind: "round" }>): ExerciseDraft {
  const k = roundPlaces(m);
  const x = numLatex(m.x);
  const right = roundTo(m.x, k, "half");
  const down = roundTo(m.x, k, "down");
  // La prima cifra tolta.
  const firstDropped = roundTo(m.x, k + 1, "down") % 10;
  const ask = m.by === "places" ? placeName(m.n) : `a ${m.n === 2 ? "due" : "tre"} cifre significative`;
  const steps = [
    m.by === "sig"
      ? `**Passo 1. Le cifre da tenere.** Le cifre significative partono dalla prima diversa da $0$${sciExp(m.x) < 0 ? " (gli zeri iniziali non contano)" : ""}: per tenerne ${m.n === 2 ? "due" : "tre"} si arriva ${k > 0 ? `alla ${k}ª cifra dopo la virgola` : k === 0 ? "alle unità" : `alla cifra delle ${k === -1 ? "decine" : "centinaia"}`}.`
      : `**Passo 1. Le cifre da tenere.** Si tengono le cifre fino ${m.n === 1 ? "ai decimi" : m.n === 2 ? "ai centesimi" : "ai millesimi"}, cioè ${m.n} dopo la virgola.`,
    `**Passo 2. La prima cifra tolta.** È $${firstDropped}$: ${firstDropped >= 5 ? "da $5$ in su, l'ultima cifra tenuta aumenta di $1$" : "da $0$ a $4$, l'ultima cifra tenuta resta com'è"}.`,
    `**Passo 3. Il risultato.** $${x} \\approx ${fixedLatex(right, k)}$${right !== down && String(right).length > String(down).length ? " (il riporto fa scattare anche le cifre prima)" : ""}.`,
  ];
  return {
    prompt: `Arrotonda $${x}$ ${ask}.`,
    answer: { kind: "number", correct: roundCorrect(m), wrong: distinctWrongExpressions(roundCorrect(m), roundWrong(m)), mode: exact },
    steps: steps.map((text) => ({ text })),
    hints: [
      "Guarda la prima cifra che togli: decide se l'ultima cifra tenuta resta com'è o aumenta di $1$.",
      m.by === "sig" ? "Le cifre significative si contano dalla prima cifra diversa da $0$, da sinistra." : "Ai decimi si tiene una cifra dopo la virgola, ai centesimi due, ai millesimi tre.",
    ],
  };
}

function draftEstimate(m: Extract<Model, { kind: "estimate" }>): ExerciseDraft {
  const [x, y, z] = m.factors as [Num, Num, Num | undefined];
  const expr = m.divide && z ? `\\dfrac{${numLatex(x)} \\cdot ${numLatex(y)}}{${numLatex(z)}}` : `${numLatex(x)} \\cdot ${numLatex(y)}`;
  const options = estimateOptions(m);
  const [right, ...wrong] = options;
  const one = m.factors.map(oneDigit);
  const sci = (n: Num): string => `${n.m} \\cdot 10^{${n.e}}`;
  const rounding = m.factors.map((f, i) => `$${numLatex(f)} \\approx ${sci(one[i] ?? f)}$`).join(", ");
  const e = estimateOf(m);
  const digitsPart = one.slice(0, 2).reduce((a, n) => a * n.m, 1);
  const expPart = (one[0]?.e ?? 0) + (one[1]?.e ?? 0) - (m.divide && one[2] ? one[2].e : 0);
  return {
    prompt: `Senza calcolatrice: quale di questi numeri è più vicino a $${expr}$?`,
    answer: {
      kind: "choice",
      correct: `$${plainLatex(right ?? e)}$`,
      wrong: wrong.map((w) => ({ error: TEN, value: `$${plainLatex(w)}$` })),
    },
    steps: [
      { text: `**Passo 1. Arrotonda** ogni numero a una cifra significativa: ${rounding}.` },
      {
        text: `**Passo 2. Calcola** le cifre a parte e le potenze di $10$ con le loro proprietà: cifre $${m.divide && one[2] ? `\\dfrac{${one[0]?.m} \\cdot ${one[1]?.m}}{${one[2].m}}` : `${one[0]?.m} \\cdot ${one[1]?.m}`} = ${plainLatex(Rational.of(digitsPart).div(m.divide && one[2] ? one[2].m : 1))}$, potenza $10^{${expPart}}$.`,
      },
      { text: `**Passo 3. Leggi** il risultato: circa $${plainLatex(e)}$. Il valore esatto è circa $${approxLatex(exactOf(m))}$: l'opzione più vicina è $${plainLatex(e)}$.` },
    ],
    hints: [
      "Arrotonda ogni numero a una sola cifra significativa e scrivilo come cifra per potenza di $10$.",
      "Moltiplica le cifre a parte; per le potenze di $10$ somma gli esponenti nel prodotto e sottraili nel quoziente.",
    ],
  };
}

const draftOf = (m: Model): ExerciseDraft => (m.kind === "round" ? draftRound(m) : draftEstimate(m));

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/**
 * Quali intervalli vicini a quello giusto stanno tra le opzioni: se ci fossero sempre tutti e due, il
 * giusto sarebbe riconoscibile perché sta in mezzo.
 */
type Near = "both" | "below" | "above";

type TolNumber =
  /** (a · 10^k)^n, con a da 2 a 9: 20¹¹, 300⁵, 0,2¹¹. */
  | { readonly kind: "power"; readonly a: number; readonly k: number; readonly n: number }
  /** 2^m · 5^n: con l'esponente comune diventa una potenza di 10. */
  | { readonly kind: "twoFive"; readonly m: number; readonly n: number }
  /** x · y : z, con due cifre significative per numero. */
  | { readonly kind: "quotient"; readonly x: Num; readonly y: Num; readonly z: Num };

type TolModel = TolNumber & { readonly near: Near };

/** L'intervallo tra 10^d e 10^(d + 1), come opzione. */
const decade = (d: number): TolOption => ({ text: `$10^{${d}}$ e $10^{${d + 1}}$`, key: String(d) });

/** L'esponente d con 10^d ≤ r < 10^(d + 1), contando le cifre di numeratore e denominatore. */
function floorLog10(r: Rational): number {
  let d = r.n.toString().length - r.d.toString().length;
  while (pow10(d).cmp(r) > 0) d--;
  while (pow10(d + 1).cmp(r) <= 0) d++;
  return d;
}

/** Il numero del testo, esatto. */
function tolValue(m: TolNumber): Rational {
  switch (m.kind) {
    case "power":
      return pow10(m.k).mul(m.a).pow(m.n);
    case "twoFive":
      return Rational.of(2).pow(m.m).mul(Rational.of(5).pow(m.n));
    case "quotient":
      return valueOf(m.x).mul(valueOf(m.y)).div(valueOf(m.z));
  }
}

/** In 2^m · 5^n: l'esponente comune e il fattore che resta, 2^(m − n) o 5^(n − m). */
const leftover = (m: Extract<TolNumber, { kind: "twoFive" }>): { common: number; base: number; exp: number; value: number } => {
  const common = Math.min(m.m, m.n);
  const base = m.m >= m.n ? 2 : 5;
  const exp = Math.abs(m.m - m.n);
  return { common, base, exp, value: base ** exp };
};

/** Nel quoziente: le tre cifre arrotondate, il conto con le cifre e l'esponente delle potenze di 10. */
function quotientParts(m: Extract<TolNumber, { kind: "quotient" }>): { one: readonly [Num, Num, Num]; digitsPart: Rational; exponent: number } {
  const one = [oneDigit(m.x), oneDigit(m.y), oneDigit(m.z)] as const;
  return { one, digitsPart: Rational.of(one[0].m * one[1].m, one[2].m), exponent: one[0].e + one[1].e - one[2].e };
}

function tolSlips(m: TolModel): TolSlip[] {
  const right = floorLog10(tolValue(m));
  const slip = (d: number, error: ErrorCode = TEN): TolSlip => ({ ...decade(d), error });
  const above = m.near === "below" ? null : slip(right + 1);
  switch (m.kind) {
    case "power": {
      const { k, n } = m;
      const size = digits(m.a ** n) - 1;
      return [
        // Solo le potenze di 10: il fattore a^n dimenticato.
        slip(k * n),
        // Le cifre di a^n contate al posto dei posti della virgola: 2048 ne ha 4, ma è 2,048 · 10³.
        above,
        k < 0
          ? // 0,02 = 2 · 10⁻¹: contati gli zeri dopo la virgola.
            k < -1 ? slip((k + 1) * n + size) : null
          : // 20 ha due cifre: contate le cifre della base.
            slip((k + 1) * n),
        // La virgola spostata dalla parte sbagliata: 2048 · 10⁻¹¹ = 2,048 · 10⁻¹⁴.
        slip(k * n - size),
        k < 0 ? slip(-k * n + size, NEGATIVE) : null,
        // (2 · 10)ⁿ: un esponente aggiunto anche al 10.
        slip(k + n + size, PROPERTIES),
        slip(right - 1),
      ];
    }
    case "twoFive": {
      const { common } = leftover(m);
      return [
        // 2^m · 5^n preso come 10^(m + n), oppure con l'esponente maggiore.
        slip(m.m + m.n, PROPERTIES),
        slip(Math.max(m.m, m.n), PROPERTIES),
        // Il fattore che resta dimenticato, oppure le sue cifre contate invece dei posti.
        slip(common),
        above,
        // Spezzata la potenza sbagliata: 10^max per il fattore che resta.
        slip(Math.max(m.m, m.n) + right - common, PROPERTIES),
        slip(right - 1),
      ];
    }
    case "quotient": {
      const { one, exponent } = quotientParts(m);
      return [
        // Nel quoziente gli esponenti si sottraggono: qui sommati.
        slip(right + 2 * one[2].e, PROPERTIES),
        // 12 · 10³ letto come se 12 avesse una cifra sola.
        m.near === "above" ? null : slip(exponent),
        // 0,00032 = 3,2 · 10⁻³: contati gli zeri dopo la virgola.
        above,
        slip(right - 2 * one[1].e, NEGATIVE),
        // La potenza di 10 del divisore dimenticata.
        slip(right + one[2].e),
      ];
    }
  }
}

const tolWrong = (m: TolModel) => tolWrongs(decade(floorLog10(tolValue(m))), tolSlips(m));

/** Vero se il numero non sta vicino a una potenza di 10: la stima decide l'intervallo senza dubbi. */
function wellInside(r: Rational): boolean {
  const mantissa = r.div(pow10(floorLog10(r))).toNumber();
  return mantissa >= 1.4 && mantissa <= 7.5;
}

/** Per ogni cifra a, gli esponenti per cui aⁿ si calcola a mano e ha almeno due cifre. */
const HAND_POWERS: Readonly<Record<number, readonly [number, number]>> = { 2: [5, 13], 3: [4, 8], 4: [3, 6], 5: [3, 6], 6: [3, 5], 7: [3, 4], 8: [3, 4], 9: [3, 4] };

function drawTol(kind: TolNumber["kind"], rng: Rng_): TolNumber {
  switch (kind) {
    case "power": {
      const a = rng.pick([2, 2, 2, 3, 3, 4, 5, 6, 7, 8, 9] as const);
      const [low, high] = HAND_POWERS[a] ?? [3, 4];
      return { kind, a, k: rng.pick([1, 1, 2, 3, -1, -1, -2, -3] as const), n: rng.int(low, high) };
    }
    case "twoFive": {
      const common = rng.int(8, 30);
      const extra = rng.int(2, 8);
      return rng.bool(0.6) ? { kind, m: common + extra, n: common } : { kind, m: common, n: common + Math.min(extra, 5) };
    }
    case "quotient": {
      const two = (): number => rng.intExcept(11, 98, [20, 30, 40, 50, 60, 70, 80, 90]);
      return { kind, x: { m: two(), e: rng.int(1, 5) }, y: { m: two(), e: -rng.int(3, 6) }, z: { m: two(), e: rng.pick([-5, -4, -3, 1, 2, 3] as const) } };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["power", "power", "power", "twoFive", "twoFive", "quotient", "quotient"] as const);
  const near = rng.pick(["both", "below", "above"] as const);
  for (;;) {
    const model: TolModel = { ...drawTol(kind, rng), near };
    const value = tolValue(model);
    // Tra 0,1 e 1 si risponde senza conti.
    if (!wellInside(value) || floorLog10(value) === -1) continue;
    if (model.kind === "quotient") {
      // La stima con una cifra per numero cade nello stesso intervallo del valore, lontano dai bordi.
      const { digitsPart, exponent } = quotientParts(model);
      const estimate = digitsPart.mul(pow10(exponent));
      if (!wellInside(estimate) || floorLog10(estimate) !== floorLog10(value) || digitsPart.cmp(10) < 0 || !digitsPart.mul(2).isInteger()) continue;
    }
    if (tolWrong(model).length >= TOL_WRONG) return model;
  }
}

/** (a · 10^k) scritto per esteso: 20, 300, 0,02. */
const tolBase = (m: Extract<TolNumber, { kind: "power" }>): string => numLatex({ m: m.a, e: m.k });

function tolExpression(m: TolModel): string {
  switch (m.kind) {
    case "power":
      return m.k < 0 ? `(${tolBase(m)})^{${m.n}}` : `${tolBase(m)}^{${m.n}}`;
    case "twoFive":
      return `2^{${m.m}} \\cdot 5^{${m.n}}`;
    case "quotient":
      return `\\dfrac{${numLatex(m.x)} \\cdot ${numLatex(m.y)}}{${numLatex(m.z)}}`;
  }
}

/** Un numero positivo in notazione scientifica, con la mantissa arrotondata a due cifre: «2{,}0 \cdot 10^{3}». */
const sciLatex = (r: Rational): string => {
  const d = floorLog10(r);
  const mantissa = r.div(pow10(d));
  const text = mantissa.mul(10).isInteger() || mantissa.isInteger() ? decLatex(mantissa) : decLatex(Rational.of(Math.round(mantissa.toNumber() * 10), 10));
  return `${text} \\cdot 10^{${d}}`;
};
const isExact = (r: Rational): boolean => r.div(pow10(floorLog10(r))).mul(10).isInteger();
/** «a − b» o «a + b» con il segno giusto. */
const sumLatex = (a: number, b: number): string => `${a} ${b < 0 ? "-" : "+"} ${Math.abs(b)}`;

function tolSteps(m: TolModel): string[] {
  const value = tolValue(m);
  const d = floorLog10(value);
  const last = (n: number): string => `**Passo ${n}. L'intervallo.** Il numero davanti alla potenza di $10$ è tra $1$ e $10$, quindi il risultato sta tra $10^{${d}}$ e $10^{${d + 1}}$.`;
  /** «2048 · 10¹¹ ≈ 2,0 · 10³ · 10¹¹ = 2,0 · 10¹⁴». */
  const joined = (factor: Rational, exponent: number): string => {
    const size = floorLog10(factor);
    const rounded = sciLatex(factor);
    return `$${decLatex(factor)} \\cdot 10^{${exponent}} ${isExact(factor) ? "=" : "\\approx"} ${rounded} \\cdot 10^{${exponent}} = ${rounded.replace(/\\cdot 10.*/, "")}\\cdot 10^{${sumLatex(size, exponent)}} = ${rounded.replace(/\\cdot 10.*/, "")}\\cdot 10^{${size + exponent}}$`;
  };
  switch (m.kind) {
    case "power": {
      const factor = m.a ** m.n;
      return [
        `**Passo 1. Separa la potenza di $10$.** $${tolBase(m)} = ${m.a} \\cdot 10${m.k === 1 ? "" : `^{${m.k}}`}$. L'esponente va a **tutti e due** i fattori: $${tolExpression(m)} = ${m.a}^{${m.n}} \\cdot 10^{${m.k * m.n}}$.`,
        `**Passo 2. Il fattore che resta.** $${m.a}^{${m.n}} = ${factor}$: non è trascurabile, sposta la virgola di $${digits(factor) - 1}$ ${digits(factor) === 2 ? "posto" : "posti"}.`,
        `**Passo 3. Notazione scientifica.** ${joined(Rational.of(factor), m.k * m.n)}.`,
        last(4),
      ];
    }
    case "twoFive": {
      const { common, base, exp, value: factor } = leftover(m);
      const big = base === 2 ? m.m : m.n;
      return [
        `**Passo 1. Stesso esponente.** Le basi sono diverse: gli esponenti non si sommano. Ma $2 \\cdot 5 = 10$, quindi si cerca lo stesso esponente: $${base}^{${big}} = ${base}^{${exp}} \\cdot ${base}^{${common}}$.`,
        `**Passo 2. La potenza di $10$.** $2^{${common}} \\cdot 5^{${common}} = (2 \\cdot 5)^{${common}} = 10^{${common}}$, quindi il numero è $${base}^{${exp}} \\cdot 10^{${common}} = ${factor} \\cdot 10^{${common}}$.`,
        ...(factor < 10 ? [] : [`**Passo 3. Notazione scientifica.** ${joined(Rational.of(factor), common)}.`]),
        last(factor < 10 ? 3 : 4),
      ];
    }
    case "quotient": {
      const { one, digitsPart, exponent } = quotientParts(m);
      const sci = (n: Num): string => `${n.m} \\cdot 10^{${n.e}}`;
      return [
        `**Passo 1. Arrotonda** ogni numero a una cifra significativa: $${numLatex(m.x)} \\approx ${sci(one[0])}$, $${numLatex(m.y)} \\approx ${sci(one[1])}$, $${numLatex(m.z)} \\approx ${sci(one[2])}$.`,
        `**Passo 2. Le cifre e le potenze, a parte.** Cifre: $\\dfrac{${one[0].m} \\cdot ${one[1].m}}{${one[2].m}} = ${decLatex(digitsPart)}$. Potenze: nel prodotto gli esponenti si sommano, nel quoziente si sottraggono, $10^{${sumLatex(one[0].e, one[1].e)} - ${one[2].e < 0 ? `(${one[2].e})` : one[2].e}} = 10^{${exponent}}$.`,
        `**Passo 3. Notazione scientifica.** ${joined(digitsPart, exponent)}.`,
        last(4),
      ];
    }
  }
}

function tolHints(m: TolModel): [string, string] {
  switch (m.kind) {
    case "power":
      return ["Non serve il valore esatto: scrivi la base come una cifra per una potenza di $10$.", `Eleva tutti e due i fattori. Quanto vale $${m.a}^{${m.n}}$, più o meno? Anche lui sposta la virgola.`];
    case "twoFive":
      return ["Quanto fa $2 \\cdot 5$? E con lo stesso esponente?", "Spezza la potenza con l'esponente maggiore, in modo che $2$ e $5$ abbiano lo stesso esponente. Il fattore che resta conta."];
    case "quotient":
      return ["Basta una stima: arrotonda ogni numero a una cifra significativa e scrivilo in notazione scientifica.", "Fai i conti con le cifre a parte. Se il loro risultato è $10$ o più, sposta ancora la virgola."];
  }
}

const tolPrompt = (m: TolModel): string => `Senza calcolatrice: il numero $${tolExpression(m)}$ è compreso tra:`;

const tolDraft = (m: TolModel): ExerciseDraft => ({
  prompt: tolPrompt(m),
  answer: { kind: "choice", correct: decade(floorLog10(tolValue(m))).text, wrong: tolWrong(m) },
  steps: tolSteps(m).map((text) => ({ text })),
  hints: tolHints(m),
});

/** Gli estremi si rileggono dalle opzioni: il numero sta tra i primi due e fuori dagli altri. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice" || exercise.prompt !== tolPrompt(m)) return false;
  const value = tolValue(m);
  return [exercise.answer.correct, ...exercise.answer.wrong.map((w) => w.value)].every((text, i) => {
    const [low, high] = [...text.matchAll(/10\^\{(-?\d+)\}/g)].map((match) => pow10(Number(match[1])));
    return low !== undefined && high !== undefined && low.cmp(high) < 0 && (low.cmp(value) < 0 && value.cmp(high) < 0) === (i === 0);
  });
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(m: Model, exercise: Exercise): boolean {
  if (m.kind === "round") {
    if (exercise.answer.kind !== "number" || exercise.answer.correct.kind !== "num") return false;
    const answer = exercise.answer.correct.value;
    const k = roundPlaces(m);
    const unit = pow10(-k);
    // La risposta è un multiplo dell'unità e la differenza con il numero è al più mezza unità,
    // con il caso di mezzo arrotondato per eccesso.
    if (!answer.div(unit).isInteger()) return false;
    const diff = valueOf(m.x).sub(answer);
    const half = unit.div(2);
    return diff.cmp(half.neg()) >= 0 && diff.cmp(half) < 0;
  }
  if (exercise.answer.kind !== "choice") return false;
  const v = exactOf(m);
  const options = estimateOptions(m);
  const [best, ...others] = options.map((o) => ratioDistance(o, v));
  return best !== undefined && others.every((d) => d > best) && exercise.answer.correct === `$${plainLatex(options[0] ?? v)}$`;
}

export default defineGenerator({
  code: "V1.M03.A09.g1",
  skill: "V1.M03.A09",
  lesson: "V1.M03.L07",
  title: "Stime e arrotondamenti",
  levels: [1, 2, 3, 4],
  errors: [ROUND, TEN, PROPERTIES, NEGATIVE],
  limits: { maxInteger: 10 ** 9, maxDenominator: 10 ** 9 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
