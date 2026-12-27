// V1.M02.A08.g1 — Confrontare numeri reali scritti in modi diversi (decimali, frazioni, radici).
//
// Scelta multipla scritta a mano: «Quale di questi numeri è il maggiore?» (o il minore). Quattro numeri
// vicini, uno per tipo, che un errore di confronto mette nell'ordine sbagliato:
// - CALC.CONFRONTO_NUMERI: un decimale con più cifre dopo la virgola (0,7 contro 0,689: «689 > 7»);
//   una frazione con numeratore e denominatore grandi (13/20 contro 0,7: «13 > 7»); una radice con il
//   radicando maggiore di c (√10 contro 3,2: «10 > 3,2»);
// - DISEQ.VERSO_NON_INVERTITO (numeri negativi): un numero più lontano dallo 0, scelto da chi confronta
//   i numeri senza segno (−0,75 contro −0,7: «0,75 > 0,7»).
//
// Domanda e tipo della risposta si scelgono prima, con la stessa probabilità: fino a dicembre 2026 si chiedeva
// sempre il maggiore ed era sempre il decimale più corto (docs/controllo, D01-09). Quel caso resta com'era.
//
// Livello 1: decimali e frazioni positivi minori di 1.
// Livello 2: anche radici quadrate, numeri tra 2 e 5.
// Livello 3: tutti negativi (anche −√n): il maggiore è il più vicino allo 0.
// Livello 4 «TOL»: cinque numeri p, q, r, s, t (due negativi, tre positivi vicini tra loro) da mettere in
//   ordine. Ogni opzione sbagliata è l'ordine che trova chi legge male un solo tipo di numero: i negativi
//   senza rovesciare l'ordine, la radice come il suo radicando, la frazione dal numeratore, il decimale dal
//   numero di cifre; oppure chi ignora del tutto il segno.
//
// Verifica: confronto esatto a due a due. Un numero è ±r (r razionale) o ±√n; due numeri si confrontano
// col segno e, a parità di segno, con i quadrati (razionali esatti): niente virgola mobile. Al livello 4 si
// riprova così ogni coppia vicina di ogni opzione.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { decimal, div, neg, sqrt, toLatex } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { basicLevel } from "../../comuni/levels";
import { gcd } from "../../comuni/primes";
import { both, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";

type Rng_ = GeneratorContext["rng"];

const COMPARE = "CALC.CONFRONTO_NUMERI";
const SIGN = "DISEQ.VERSO_NON_INVERTITO";

/** Un numero dell'esercizio: `negative` lo rende negativo. */
type Item =
  | { readonly k: "decimal"; readonly text: string; readonly negative: boolean }
  | { readonly k: "fraction"; readonly p: number; readonly q: number; readonly negative: boolean }
  | { readonly k: "root"; readonly n: number; readonly negative: boolean };

type Trap = { readonly item: Item; readonly error: typeof COMPARE | typeof SIGN; readonly why: "digits" | "numerator" | "radicand" | "sign" };

type Ask = "maggiore" | "minore";

interface Model {
  readonly ask: Ask;
  readonly correct: Item;
  readonly traps: readonly Trap[];
}

/** Vero se il numero giusto è più grande (o più piccolo, secondo la domanda) dell'altro. */
const beats = (ask: Ask, a: Item, b: Item): boolean => compare(a, b) * (ask === "maggiore" ? 1 : -1) > 0;

// ───────────────────────────── valori esatti ─────────────────────────────

const decimalValue = (text: string): Rational => {
  const [whole, frac = ""] = text.split(",");
  return Rational.of(BigInt(`${whole}${frac}`), 10n ** BigInt(frac.length));
};

/** Il quadrato del valore assoluto (esatto) e il segno. */
function squareAndSign(item: Item): { square: Rational; sign: -1 | 1 } {
  const sign = item.negative ? -1 : 1;
  switch (item.k) {
    case "decimal": {
      const v = decimalValue(item.text);
      return { square: v.mul(v), sign };
    }
    case "fraction": {
      const v = Rational.of(item.p, item.q);
      return { square: v.mul(v), sign };
    }
    case "root":
      return { square: Rational.of(item.n), sign };
  }
}

/** −1, 0, 1 come a < b, a = b, a > b: segno, poi quadrati (rovesciati per i negativi). */
function compare(a: Item, b: Item): number {
  const x = squareAndSign(a);
  const y = squareAndSign(b);
  if (x.sign !== y.sign) return x.sign;
  return x.sign * x.square.cmp(y.square);
}

const latexOf = (item: Item): string => {
  const abs = item.k === "decimal" ? decimal(item.text) : item.k === "fraction" ? div(item.p, item.q) : sqrt(item.n);
  return toLatex(item.negative ? neg(abs) : abs);
};

// ───────────────────────────── costruzione ─────────────────────────────

const decimalText = (value: number, places: number): string => (value / 10 ** places).toFixed(places).replace(".", ",");

/** Un decimale con più cifre, poco più piccolo (in valore assoluto) di c = cTenths / 10. */
function digitsTrap(rng: Rng_, cTenths: number, negative: boolean): Item {
  // c − (da 0,001 a 0,099), con tre cifre: 0,7 → 0,689.
  const value = cTenths * 100 - rng.int(1, 99);
  return { k: "decimal", text: decimalText(value, 3), negative };
}

/** Una frazione con numeratore e denominatore di due cifre, di poco più piccola di c. */
function numeratorTrap(rng: Rng_, c: Rational, negative: boolean): Item {
  for (;;) {
    const q = rng.int(11, 40);
    const p = rng.int(10, 6 * q);
    if (gcd(p, q) !== 1) continue;
    const v = Rational.of(p, q);
    // Sotto c, ma non di molto (entro 0,15), e con il numeratore più grande delle cifre di c.
    if (v.cmp(c) < 0 && c.sub(v).cmp(Rational.of(15, 100)) <= 0) return { k: "fraction", p, q, negative };
  }
}

/** I quattro numeri di un livello, uno per tipo. */
type Kind = "short" | "middle" | "long" | "fraction" | "root";
const KINDS: Readonly<Record<1 | 2 | 3, readonly Kind[]>> = {
  1: ["short", "middle", "long", "fraction"],
  2: ["short", "long", "fraction", "root"],
  3: ["short", "long", "fraction", "root"],
};

function buildModel(level: Level, rng: Rng_): Model {
  const basic = basicLevel(level);
  // La domanda e il tipo della risposta: otto casi con la stessa probabilità.
  const plan = rng.fork("domanda");
  const ask = plan.pick(["maggiore", "minore"] as const);
  const kind = plan.pick(KINDS[basic]);
  for (;;) {
    const model = ask === "maggiore" && kind === "short" ? draw(basic, rng) : drawMixed(basic, ask, kind, plan);
    const all = [model.correct, ...model.traps.map((t) => t.item)];
    const distinct = new Set(all.map(latexOf)).size === all.length;
    // Il maggiore (o il minore) è uno solo e nessun altro numero è uguale a un altro.
    const unique = all.every((a, i) => all.every((b, j) => i === j || compare(a, b) !== 0));
    if (distinct && unique && model.traps.every((t) => beats(ask, model.correct, t.item))) return model;
  }
}

/** Un numero di quel tipo che, senza segno, è vicino a c = tenths / 10. */
function near(rng: Rng_, level: 1 | 2 | 3, kind: Kind, tenths: number): Item {
  const negative = level === 3;
  const c = Rational.of(tenths, 10);
  /** Un decimale con quelle cifre, scostato da c, senza zeri in fondo. */
  const moved = (places: number, most: number): Item => {
    for (;;) {
      const value = tenths * 10 ** (places - 1) + rng.intExcept(-most, most, [0]);
      if (value % 10 !== 0) return { k: "decimal", text: decimalText(value, places), negative };
    }
  };
  switch (kind) {
    case "short":
      return { k: "decimal", text: decimalText(tenths, 1), negative };
    case "middle":
      return moved(2, 9);
    case "long":
      return moved(3, 99);
    case "fraction":
      for (;;) {
        // Al livello 1 numeratore e denominatore di due cifre, che sembrano grandi; dove ci sono le radici, numeri da elevare al quadrato a mano.
        const q = level === 1 ? rng.int(11, 40) : rng.int(3, 12);
        const p = rng.int(2, level === 1 ? q - 1 : 6 * q);
        if (gcd(p, q) === 1 && Rational.of(p, q).sub(c).abs().cmp(Rational.of(15, 100)) <= 0) return { k: "fraction", p, q, negative };
      }
    case "root": {
      const room = Rational.of(35, 100);
      const roots = Array.from({ length: 28 }, (_, i) => i + 2).filter((n) => !Number.isInteger(Math.sqrt(n)) && Rational.of(n).cmp(c.sub(room).pow(2)) > 0 && Rational.of(n).cmp(c.add(room).pow(2)) < 0);
      return { k: "root", n: rng.pick(roots), negative };
    }
  }
}

/** Quattro numeri vicini, uno per tipo, in cui il maggiore (o il minore) è del tipo scelto. */
function drawMixed(level: 1 | 2 | 3, ask: Ask, kind: Kind, rng: Rng_): Model {
  for (;;) {
    const tenths = level === 1 ? rng.int(3, 9) : level === 2 ? rng.pick(TENTHS[2]) : rng.pick(TENTHS[3]);
    const items = KINDS[level].map((k) => near(rng, level, k, tenths));
    const correct = items[KINDS[level].indexOf(kind)] as Item;
    const others = items.filter((item) => item !== correct);
    if (!others.every((item) => beats(ask, correct, item))) continue;
    // Tra i negativi, chi non guarda il segno sceglie il numero all'estremo opposto; gli altri due sono errori di confronto.
    const opposite = others.find((item) => others.every((other) => other === item || beats(ask, other, item)));
    const why = { short: "digits", middle: "digits", long: "digits", fraction: "numerator", root: "radicand" } as const;
    return {
      ask,
      correct,
      traps: others.map((item): Trap => ({ item, error: item.negative && item === opposite ? SIGN : COMPARE, why: item.negative ? "sign" : why[KINDS[level][items.indexOf(item)] as Kind] })),
    };
  }
}

/** Da quale numero si parte, in decimi: mai un intero. */
const TENTHS = {
  2: Array.from({ length: 25 }, (_, i) => 25 + i).filter((t) => t % 10 !== 0),
  3: Array.from({ length: 19 }, (_, i) => 11 + i).filter((t) => t % 10 !== 0),
} as const;

/** «Quale è il maggiore?» con il decimale corto come risposta. */
function draw(level: 1 | 2 | 3, rng: Rng_): Model {
  const ask = "maggiore";
  switch (level) {
    case 1: {
      const tenths = rng.int(3, 9);
      const c = Rational.of(tenths, 10);
      const correct: Item = { k: "decimal", text: decimalText(tenths, 1), negative: false };
      // Un secondo decimale con due cifre, sotto c: 0,7 → 0,65.
      const second: Item = { k: "decimal", text: decimalText(tenths * 10 - rng.int(1, 9), 2), negative: false };
      return {
        ask,
        correct,
        traps: [
          { item: digitsTrap(rng, tenths, false), error: COMPARE, why: "digits" },
          { item: numeratorTrap(rng, c, false), error: COMPARE, why: "numerator" },
          { item: second, error: COMPARE, why: "digits" },
        ],
      };
    }
    case 2: {
      const tenths = rng.pick(TENTHS[2]);
      const c = Rational.of(tenths, 10);
      const correct: Item = { k: "decimal", text: decimalText(tenths, 1), negative: false };
      // √n con c < n < c²: il radicando supera c, la radice no.
      const radicands = [5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23].filter((n) => Rational.of(n).cmp(c) > 0 && Rational.of(n).cmp(c.mul(c)) < 0);
      return {
        ask,
        correct,
        traps: [
          { item: { k: "root", n: rng.pick(radicands), negative: false }, error: COMPARE, why: "radicand" },
          { item: digitsTrap(rng, tenths, false), error: COMPARE, why: "digits" },
          { item: numeratorTrap(rng, c, false), error: COMPARE, why: "numerator" },
        ],
      };
    }
    case 3: {
      // Tutti negativi: il maggiore è il più vicino allo 0.
      const tenths = rng.pick(TENTHS[3]);
      const c = Rational.of(tenths, 10);
      const correct: Item = rng.bool() ? { k: "decimal", text: decimalText(tenths, 1), negative: true } : rootNear(rng, c);
      const cv = squareAndSign(correct).square;
      // Numeri più lontani dallo 0: un decimale, una frazione, una radice.
      const farDecimal: Item = { k: "decimal", text: decimalText(tenths * 100 + rng.int(1, 99), 3), negative: true };
      const farFraction = (): Item => {
        for (;;) {
          const q = rng.int(3, 12);
          const p = rng.int(q + 1, 4 * q);
          const v = Rational.of(p, q);
          if (gcd(p, q) === 1 && v.mul(v).cmp(cv) > 0 && v.mul(v).cmp(cv.mul(4)) < 0) return { k: "fraction", p, q, negative: true };
        }
      };
      const farRoot = (): Item => {
        for (;;) {
          const n = rng.int(2, 24);
          if (!Number.isInteger(Math.sqrt(n)) && Rational.of(n).cmp(cv) > 0 && Rational.of(n).cmp(cv.mul(4)) < 0) return { k: "root", n, negative: true };
        }
      };
      return {
        ask,
        correct,
        traps: [
          { item: farDecimal, error: SIGN, why: "sign" },
          { item: farFraction(), error: SIGN, why: "sign" },
          { item: correct.k === "root" ? farDecimalRoot(rng, cv) : farRoot(), error: SIGN, why: "sign" },
        ],
      };
    }
  }
}

/** −√n con √n vicino a c (tra c e c + 0,5). */
function rootNear(rng: Rng_, c: Rational): Item {
  const candidates = [2, 3, 5, 6, 7, 8].filter((n) => Rational.of(n).cmp(c.mul(c)) >= 0 && Rational.of(n).cmp(c.add(Rational.of(1, 2)).pow(2)) < 0);
  return candidates.length > 0 ? { k: "root", n: rng.pick(candidates), negative: true } : { k: "root", n: 3, negative: true };
}

/** Un decimale negativo con una cifra, più lontano dallo 0 di √(cv). */
function farDecimalRoot(rng: Rng_, cv: Rational): Item {
  for (;;) {
    const tenths = rng.int(11, 40);
    const v = Rational.of(tenths, 10);
    if (v.mul(v).cmp(cv) > 0 && v.mul(v).cmp(cv.mul(4)) < 0) return { k: "decimal", text: decimalText(tenths, 1), negative: true };
  }
}

// ───────────────────────────── testo ─────────────────────────────

/** Il numero senza segno. */
const absOf = (item: Item): Item => ({ ...item, negative: false });

/** La frazione di un decimale già ridotta, con l'uguaglianza da scrivere: senza, i numeri «in croce» spuntano dal nulla (D02-11). */
function asFraction(item: Item): { readonly p: number; readonly q: number; readonly text: string } {
  if (item.k === "fraction") return { p: item.p, q: item.q, text: "" };
  const value = item.k === "decimal" ? decimalValue(item.text) : Rational.of(0);
  const [p, q] = [Number(value.n), Number(value.d)];
  return { p, q, text: `$${latexOf(absOf(item))} = ${toLatex(div(p, q))}$` };
}

/** Il decimale troncato (o arrotondato per eccesso) a quelle cifre, come testo. */
function cut(value: Rational, places: number, up = false): string {
  const scaled = value.mul(10 ** places);
  const floor = scaled.n / scaled.d;
  const digits = up && !scaled.isInteger() ? floor + 1n : floor;
  return places === 0 ? String(digits) : decimalText(Number(digits), places);
}

/** Un decimale contro √n: basta il quadrato del numero più corto che decide, «2,847 è più di 2,8, e già 2,8² = 7,84 supera 7». */
function againstRoot(text: string, n: number, decimalIsBig: boolean): string {
  const value = decimalValue(text);
  const places = (text.split(",")[1] ?? "").length;
  for (let k = 0; ; k++) {
    const short = cut(value, k, !decimalIsBig);
    const square = decimalValue(short).pow(2);
    if (k < places && (decimalIsBig ? square.cmp(n) <= 0 : square.cmp(n) >= 0)) continue;
    const shown = (t: string): string => (t.includes(",") ? toLatex(decimal(t)) : t);
    const written = `${shown(short)}^2 = ${square.isInteger() ? String(square.n) : toLatex(decimal(squareText(short)))}`;
    if (k >= places) return decimalIsBig ? `$${written}$ supera $${n}$` : `$${written}$ non arriva a $${n}$`;
    return decimalIsBig
      ? `$${shown(text)}$ è più di $${shown(short)}$, e già $${written}$ supera $${n}$`
      : `$${shown(text)}$ è meno di $${shown(short)}$, e anche $${written}$ non arriva a $${n}$`;
  }
}

/** Una frazione contro un decimale lungo: si divide finché le cifre decidono, «131/29 = 4,5…». */
function byDivision(fraction: Item & { k: "fraction" }, text: string, fractionIsBig: boolean): string {
  const [value, other] = [Rational.of(fraction.p, fraction.q), decimalValue(text)];
  for (let k = 1; ; k++) {
    const digits = cut(value, k);
    const low = decimalValue(digits);
    if (fractionIsBig ? low.cmp(other) < 0 : low.add(Rational.of(1, 10n ** BigInt(k))).cmp(other) > 0) continue;
    const exact = low.eq(value);
    return `dividendo, $${latexOf(absOf(fraction))} = ${toLatex(decimal(digits))}${exact ? "" : "\\ldots"}$, ${fractionIsBig ? "più" : "meno"} di $${toLatex(decimal(text))}$`;
  }
}

/** Perché |big| > |small| (numeri positivi), con il conto che si fa a mano. */
function absReason(big: Item, small: Item): string {
  if (big.k === "decimal" && small.k === "decimal") {
    const places = Math.max((big.text.split(",")[1] ?? "").length, (small.text.split(",")[1] ?? "").length);
    const pad = (t: string): string => toLatex(decimal(t.padEnd(t.indexOf(",") + 1 + places, "0")));
    return `con lo stesso numero di cifre, $${pad(small.text)} < ${pad(big.text)}$`;
  }
  if (big.k === "root" && small.k === "root") return `$${small.n} < ${big.n}$, e la radice cresce con il numero che c'è dentro`;
  if (big.k === "root" && small.k === "decimal") return againstRoot(small.text, big.n, false);
  if (big.k === "decimal" && small.k === "root") return againstRoot(big.text, small.n, true);
  if (big.k === "root" || small.k === "root") {
    // Il quadrato della frazione e il radicando, con lo stesso denominatore.
    const [fraction, n] = big.k === "root" ? [asFraction(small), big.n] : [asFraction(big), (small as Item & { k: "root" }).n];
    const { p, q } = fraction;
    return `i quadrati sono $\\frac{${p * p}}{${q * q}}$ e $${n} = \\frac{${n * q * q}}{${q * q}}$`;
  }
  if (big.k === "fraction" && small.k === "decimal" && decimalValue(small.text).d > 100n) return byDivision(big, small.text, true);
  if (small.k === "fraction" && big.k === "decimal" && decimalValue(big.text).d > 100n) return byDivision(small, big.text, false);
  const [{ p, q, text: bigText }, { p: r, q: t, text: smallText }] = [asFraction(big), asFraction(small)];
  const written = [smallText, bigText].filter((text) => text !== "").join(" e ");
  return `${written === "" ? "" : `${written}; `}in croce, $${r} \\cdot ${q} = ${r * q}$ è minore di $${t} \\cdot ${p} = ${t * p}$`;
}

/** Perché la trappola è più piccola del maggiore, o più grande del minore. */
function whyNot(trap: Trap, correct: Item, ask: Ask): string {
  const [t, c] = [latexOf(trap.item), latexOf(correct)];
  const without = latexOf(absOf(trap.item));
  if (ask === "minore") {
    if (trap.why === "sign") return `$${t} > ${c}$: senza segno $${without}$ è più piccolo (${absReason(correct, trap.item)}), quindi con il meno sta più a destra`;
    return `$${t} > ${c}$: ${absReason(trap.item, correct)}`;
  }
  if (trap.why === "sign") return `$${t} < ${c}$: senza segno $${without}$ è più grande (${absReason(trap.item, correct)}), quindi con il meno sta più a sinistra`;
  return `$${t} < ${c}$: ${absReason(correct, trap.item)}`;
}

/** Il quadrato di un decimale, scritto con la virgola: «3,2» → «10,24». */
function squareText(text: string): string {
  const places = (text.split(",")[1] ?? "").length;
  const digits = Number(text.replace(",", ""));
  return decimalText(digits * digits, 2 * places);
}

function draftOf(model: Model): ExerciseDraft {
  const options = [model.correct, ...model.traps.map((t) => t.item)];
  const negative = model.correct.negative;
  const { ask } = model;
  const most = ask === "maggiore";
  return {
    prompt: `Quale di questi numeri è il ${ask}: ${options
      .map((item) => `$${latexOf(item)}$`)
      .sort()
      .join(", ")}?`,
    answer: {
      kind: "choice",
      correct: `$${latexOf(model.correct)}$`,
      wrong: model.traps.map((t) => ({ error: t.error, value: `$${latexOf(t.item)}$` })),
    },
    steps: [
      {
        text: negative
          ? `**Passo 1.** Sono tutti negativi: il ${ask} è quello più ${most ? "vicino allo" : "lontano dallo"} $0$, cioè quello che senza il segno è il più ${most ? "piccolo" : "grande"}.`
          : `**Passo 1.** Si confronta il candidato ${ask} con ciascuno degli altri: i decimali cifra per cifra, le frazioni in croce, le radici con i quadrati.`,
      },
      ...model.traps.map((t, i) => ({ text: `**Passo ${i + 2}.** ${whyNot(t, model.correct, ask)}.` })),
      { text: `**Passo ${model.traps.length + 2}.** Il ${ask} è $${latexOf(model.correct)}$.` },
    ],
    hints: [
      negative ? "Con i negativi l'ordine si rovescia: è maggiore quello più vicino allo $0$." : "Quante cifre ci sono dopo la virgola non dice se un numero è grande o piccolo, e un numeratore grande non basta.",
      "Per confrontare una radice con un numero positivo confronta i quadrati; per una frazione e un decimale, scrivi il decimale come frazione e moltiplica in croce.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Cinque numeri con un nome, da mettere in ordine: due negativi e tre positivi, vicini tra loro. */
interface TolModel {
  readonly direction: "crescente" | "decrescente";
  /** Nell'ordine in cui si leggono: p, q, r, s, t. */
  readonly items: readonly Item[];
}

/** I nomi dei numeri (niente «e», che è il numero di Nepero). */
const NAMES = ["p", "q", "r", "s", "t"] as const;

/** Un modo sbagliato di leggere un numero: il valore che gli dà chi fa quell'errore. */
type Misread = (item: Item) => number;

const signOf = (item: Item): number => (item.negative ? -1 : 1);
const size = (item: Item): number => Math.sqrt(squareAndSign(item).square.toNumber());
const trueValue: Misread = (item) => signOf(item) * size(item);

/** Gli errori, dal più naturale: ognuno rilegge i numeri a modo suo e poi ordina giusto. */
const MISREADS: readonly { readonly error: typeof COMPARE | typeof SIGN; readonly read: Misread }[] = [
  // I negativi in ordine di grandezza senza segno: −0,7 prima di −0,75. Restano prima dei positivi.
  { error: SIGN, read: (item) => (item.negative ? size(item) - 100 : size(item)) },
  // La radice letta come il suo radicando: √5 come 5.
  { error: COMPARE, read: (item) => (item.k === "root" ? signOf(item) * item.n : trueValue(item)) },
  // La frazione giudicata dal numeratore.
  { error: COMPARE, read: (item) => (item.k === "fraction" ? signOf(item) * item.p : trueValue(item)) },
  // I decimali giudicati da quante cifre hanno dopo la virgola: 1,409 più di 1,41 («409 > 41»).
  {
    error: COMPARE,
    read: (item) => {
      if (item.k !== "decimal") return trueValue(item);
      const [whole = "0", places = "0"] = item.text.split(",");
      return signOf(item) * (Number(whole) + Number(places) / 1000);
    },
  },
  // Il segno ignorato del tutto.
  { error: SIGN, read: size },
];

/** Due errori insieme: i negativi letti con il primo errore, i positivi con uno dei tre dopo. */
const DOUBLED = MISREADS.slice(1, 4).map(({ error, read }) => ({ ...both(SIGN, error), read: ((item) => (item.negative ? (MISREADS[0] as (typeof MISREADS)[number]).read(item) : read(item))) as Misread }));

/** L'ordine scritto, «p < r < s»; null se con quella lettura due numeri sono uguali. */
function chainOf(model: TolModel, read: Misread): string | null {
  const down = model.direction === "decrescente";
  const valued = model.items.map((item, i) => ({ name: NAMES[i] ?? "", value: read(item) })).sort((u, v) => (down ? v.value - u.value : u.value - v.value));
  if (valued.some((entry, i) => i > 0 && Math.abs(entry.value - (valued[i - 1]?.value ?? 0)) < 1e-9)) return null;
  return `$${valued.map((entry) => entry.name).join(down ? " > " : " < ")}$`;
}

const chainOption = (text: string): TolOption => ({ text, key: text });

function tolWrong(model: TolModel) {
  const slips = [...MISREADS, ...DOUBLED].map(({ read, ...codes }): TolSlip => {
    const text = chainOf(model, read);
    return text === null ? null : { ...chainOption(text), ...codes };
  });
  return tolWrongs(chainOption(chainOf(model, trueValue) ?? ""), slips);
}

/** Una frazione con valore assoluto tra low e high (in millesimi), da confrontare a mano. */
function fractionBetween(rng: Rng_, low: number, high: number, negative: boolean): Item {
  for (;;) {
    const q = rng.int(3, 9);
    const p = rng.int(Math.max(1, Math.floor((low * q) / 1000)), Math.ceil((high * q) / 1000));
    if (gcd(p, q) !== 1 || p * 1000 <= low * q || p * 1000 >= high * q) continue;
    return { k: "fraction", p, q, negative };
  }
}

/** Un decimale tra low e high (in millesimi), senza zeri finali; con tre cifre solo se è minore di 1 (niente quadrati lunghi). */
function decimalBetween(rng: Rng_, low: number, high: number, negative: boolean): Item {
  for (;;) {
    const places = rng.pick(high < 1000 ? [1, 2, 2, 3] : [1, 2, 2]);
    const unit = 10 ** (3 - places);
    const value = rng.int(Math.ceil(low / unit), Math.floor(high / unit));
    if (value % 10 === 0 || value * unit <= low || value * unit >= high) continue;
    return { k: "decimal", text: decimalText(value, places), negative };
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const direction = rng.pick(["crescente", "crescente", "decrescente"] as const);
  for (;;) {
    // I positivi stanno intorno a una radice, i negativi intorno a un altro valore (o alla stessa radice).
    const n = rng.pick([2, 3, 5, 6, 7, 8, 10, 11] as const);
    const center = Math.round(Math.sqrt(n) * 1000);
    const root: Item = { k: "root", n, negative: false };
    const around = 130;
    const positives = [root, fractionBetween(rng, center - around, center + around, false), decimalBetween(rng, center - around, center + around, false)];
    // I negativi: una radice con un decimale o una frazione, oppure un decimale e una frazione minori di 1.
    const m = rng.pick([2, 3, 5, 6, 7] as const);
    const other = Math.round(Math.sqrt(m) * 1000);
    const near = rng.int(250, 900);
    const negatives = rng.bool()
      ? [{ k: "root", n: m, negative: true } as const, rng.bool() ? decimalBetween(rng, other - around, other + around, true) : fractionBetween(rng, other - around, other + around, true)]
      : [decimalBetween(rng, near - 90, near + 90, true), fractionBetween(rng, near - 90, near + 90, true)];
    const model: TolModel = { direction, items: rng.shuffle([...positives, ...negatives]) };
    const sorted = [...model.items].sort(compare);
    // Vicini, ma non al punto di richiedere tre cifre esatte in ogni quadrato.
    if (sorted.some((item, i) => i > 0 && trueValue(item) - trueValue(sorted[i - 1] as Item) < 0.008)) continue;
    if (tolWrong(model).length >= TOL_WRONG) return model;
  }
}

/** Il confronto di due vicini nell'ordine giusto, in una frase. */
function neighbours(small: Item, big: Item): string {
  const shown = `$${latexOf(small)} < ${latexOf(big)}$`;
  if (small.negative !== big.negative) return `${shown}: un negativo è sempre minore di un positivo`;
  if (small.negative) return `${shown}: senza segno $${latexOf(absOf(small))}$ è più grande (${absReason(absOf(small), absOf(big))}), quindi con il meno viene prima`;
  return `${shown}: ${absReason(big, small)}`;
}

const tolPrompt = (m: TolModel): string => {
  const named = m.items.map((item, i) => `$${NAMES[i] ?? ""} = ${latexOf(item)}$`);
  return `Siano ${named.slice(0, -1).join(", ")} e ${named[named.length - 1] ?? ""}. Quale ordine è corretto?`;
};

function tolDraft(m: TolModel): ExerciseDraft {
  const sorted = [...m.items].sort(compare);
  const names = (negative: boolean): string => m.items.map((item, i) => (item.negative === negative ? `$${NAMES[i] ?? ""}$` : "")).filter((text) => text !== "").join(", ").replace(/, ([^,]*)$/, " e $1");
  const pairs = sorted.slice(1).map((big, i) => [sorted[i] as Item, big] as const).filter(([small, big]) => small.negative === big.negative);
  return {
    prompt: tolPrompt(m),
    answer: { kind: "choice", correct: chainOf(m, trueValue) ?? "", wrong: tolWrong(m) },
    steps: [
      { text: `**Passo 1. Negativi e positivi.** I negativi sono ${names(true)}, i positivi ${names(false)}: tutti i negativi sono minori di tutti i positivi.` },
      ...pairs.map(([small, big], i) => ({ text: `${small.negative ? "**Passo 2. I negativi.** " : i === 1 ? "**Passo 3. I positivi.** " : ""}${neighbours(small, big)}.` })),
      { text: `**Passo 4. L'ordine ${m.direction}.** ${chainOf(m, trueValue) ?? ""}.` },
    ],
    hints: [
      "Separa subito i negativi dai positivi: poi restano due confronti piccoli invece di uno grande.",
      "Radici: confronta i quadrati. Frazioni e decimali: in croce. Tra i negativi viene prima quello più lontano dallo $0$.",
    ],
  };
}

/** L'ordine di ogni opzione si riprova coppia per coppia con il confronto esatto: solo la giusta deve reggere. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice" || exercise.prompt !== tolPrompt(m)) return false;
  const holds = (text: string): boolean => {
    const names = text.replace(/\$/g, "").split(m.direction === "crescente" ? " < " : " > ");
    const items = names.map((name) => m.items[NAMES.findIndex((other) => other === name)]);
    return names.length === 5 && items.every((item, i) => {
      const previous = items[i - 1];
      return item !== undefined && (i === 0 || (previous !== undefined && compare(previous, item) * (m.direction === "crescente" ? 1 : -1) < 0));
    });
  };
  return [answer.correct, ...answer.wrong.map((w) => w.value)].every((text, i) => holds(text) === (i === 0));
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(model: Model, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice") return false;
  const others = model.traps.map((t) => t.item);
  // Il maggiore (o il minore, se il testo chiede quello) batte tutti gli altri nel confronto esatto, e il testo li mostra tutti.
  const order = exercise.prompt.includes("è il minore") ? -1 : 1;
  return others.every((item) => compare(model.correct, item) * order > 0) && [model.correct, ...others].every((item) => exercise.prompt.includes(`$${latexOf(item)}$`)) && answer.correct === `$${latexOf(model.correct)}$`;
}

export default defineGenerator({
  code: "V1.M02.A08.g1",
  skill: "V1.M02.A08",
  lesson: "V1.M02.L07",
  title: "Confrontare numeri reali",
  levels: [1, 2, 3, 4],
  errors: [COMPARE, SIGN],
  limits: { maxInteger: 1000, maxDenominator: 1000 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
