// V1.M04.A08.g1 — MCD e mcm di polinomi.
//
// Risposta: un'espressione scomposta (vincolo `factored`), il MCD oppure il mcm (il testo dice quale),
// con il numero davanti positivo. All'indietro: si scelgono i fattori irriducibili (x, x − r, x² + b) e,
// per ogni polinomio, un numero davanti e l'esponente di ogni fattore. Il polinomio del testo è il loro
// prodotto: scritto già scomposto al livello 1, sviluppato ai livelli 2 e 3.
//
// Le risposte sbagliate applicano la regola con UN errore:
// - ALG.MCD_MCM: MCD e mcm scambiati; il mcm come prodotto dei polinomi; i fattori comuni presi con
//   l'esponente sbagliato (maggiore nel MCD, minore nel mcm); nel mcm dimenticati i fattori non comuni;
//   MCD e mcm dei numeri davanti scambiati;
// - ALG.SEGNI_FATTORI (livelli 3 e 4): x − a e a − x presi come due fattori diversi;
// - ALG.QUADRATO_BINOMIO (livello 4): x² − r² scomposto come (x − r)².
//
// Livello 1: due polinomi già scomposti, con fattori x, x − r e una potenza.
// Livello 2: due o tre polinomi sviluppati da scomporre (raccoglimento, differenza di quadrati,
//   quadrato di binomio, trinomio speciale), come il secondo esempio della lezione.
// Livello 4 «TOL»: il MCD (più di rado il mcm) di due o tre polinomi fino al quarto grado, da scomporre con più
//   tecniche (x⁴ − 16, x³ − 8, x³ − 4x² + 4x); oppure il polinomio B, dati A, il MCD e il mcm: si ragiona fattore
//   per fattore, senza trovare niente altro.
// Livello 3: tre polinomi sviluppati, uno con un fattore di segno opposto (2 − x, 4 − x²), numeri davanti.
//
// Verifica: il motore calcola MCD e mcm dei polinomi del testo con l'algoritmo di Euclide (upGcd, upLcm)
// e li confronta con la risposta.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { expand, exprToUPoly, upolyToExpr } from "../../../motore/algebra/expand";
import { upGcd, upLcm, upMul, upoly, upPow, upScale, type UPoly } from "../../../motore/algebra/upoly";
import { equivalent } from "../../../motore/equivalence/equivalence";
import { add, mul, neg, num, pow, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { gcd, lcm } from "../../comuni/primes";
import { both } from "../../comuni/tol";
import { distinctWrong, type WrongCandidate } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

const RULE: ErrorCode = "ALG.MCD_MCM";
const OPPOSITE: ErrorCode = "ALG.SEGNI_FATTORI";
const SQUARE: ErrorCode = "ALG.QUADRATO_BINOMIO";

const x = sym("x");

/** Un polinomio scomposto: un numero davanti e l'esponente di ogni fattore dell'elenco comune. */
interface Item {
  readonly c: number;
  readonly exps: readonly number[];
  /** Livello 3: il fattore di indice `flipped` è scritto con il segno opposto (a − x invece di x − a). */
  readonly flipped?: number;
}

interface Model {
  /** I fattori irriducibili, monici: x, x − r, x² + b. */
  readonly factors: readonly UPoly[];
  readonly items: readonly Item[];
  readonly ask: "MCD" | "mcm";
  /** Vero se i polinomi si mostrano sviluppati (da scomporre). */
  readonly expanded: boolean;
}

/** Un risultato: un numero davanti e gli esponenti (anche il fattore opposto, contato a parte). */
interface Result {
  readonly c: number;
  readonly exps: readonly number[];
  /** Esponente del fattore scritto con il segno opposto, quando lo si tratta come un fattore diverso. */
  readonly extra?: { readonly index: number; readonly exp: number };
}

// ───────────────────────────── conti giusti e sbagliati ─────────────────────────────

const column = (items: readonly Item[], j: number): number[] => items.map((item) => item.exps[j] ?? 0);
/** L'esponente minore tra quelli con cui il fattore compare (0 se non compare mai). */
const minPresent = (exps: readonly number[]): number => (exps.some((e) => e > 0) ? Math.min(...exps.filter((e) => e > 0)) : 0);
const MCD = (items: readonly Item[], factors: number): Result => ({ c: items.map((i) => Math.abs(i.c)).reduce(gcd), exps: Array.from({ length: factors }, (_, j) => Math.min(...column(items, j))) });
const MCM = (items: readonly Item[], factors: number): Result => ({ c: items.map((i) => Math.abs(i.c)).reduce(lcm), exps: Array.from({ length: factors }, (_, j) => Math.max(...column(items, j))) });

function wrongResults(model: Model): WrongCandidate<Result>[] {
  const { items, factors } = model;
  const n = factors.length;
  const right = model.ask === "MCD" ? MCD(items, n) : MCM(items, n);
  const swapped = model.ask === "MCD" ? MCM(items, n) : MCD(items, n);
  const common = (j: number): boolean => column(items, j).every((e) => e > 0);
  const out: WrongCandidate<Result>[] = [{ error: RULE, value: swapped }];
  if (model.ask === "mcm") {
    // Il prodotto dei polinomi (numeri moltiplicati, esponenti sommati).
    out.push({ error: RULE, value: { c: items.reduce((p, i) => p * Math.abs(i.c), 1), exps: Array.from({ length: n }, (_, j) => column(items, j).reduce((s, e) => s + e, 0)) } });
    // Solo i fattori comuni, con l'esponente maggiore.
    out.push({ error: RULE, value: { c: right.c, exps: right.exps.map((e, j) => (common(j) ? e : 0)) } });
    // Tutti i fattori, ma con l'esponente minore tra quelli con cui compaiono.
    out.push({ error: RULE, value: { c: right.c, exps: Array.from({ length: n }, (_, j) => minPresent(column(items, j))) } });
  } else {
    // I fattori comuni con l'esponente maggiore.
    out.push({ error: RULE, value: { c: right.c, exps: Array.from({ length: n }, (_, j) => (common(j) ? Math.max(...column(items, j)) : 0)) } });
    // Anche i fattori non comuni (con l'esponente minore con cui compaiono).
    out.push({ error: RULE, value: { c: right.c, exps: Array.from({ length: n }, (_, j) => minPresent(column(items, j))) } });
  }
  // MCD e mcm dei numeri davanti scambiati.
  out.push({ error: RULE, value: { ...right, c: swapped.c } });
  // Il fattore opposto preso come un fattore diverso.
  const flippedItem = items.findIndex((i) => i.flipped !== undefined);
  if (flippedItem >= 0) {
    const index = (items[flippedItem] as Item).flipped as number;
    const others = items.filter((_, k) => k !== flippedItem);
    const mine = (items[flippedItem] as Item).exps[index] ?? 0;
    const rest = model.ask === "MCD" ? (others.every((i) => (i.exps[index] ?? 0) > 0) ? Math.min(...others.map((i) => i.exps[index] ?? 0)) : 0) : Math.max(...others.map((i) => i.exps[index] ?? 0));
    // Se il fattore compare solo lì (rest = 0) non è un errore: 6x(5 − x) è un mcm giusto quanto 6x(x − 5).
    if (model.ask === "mcm" && rest > 0) out.push({ error: OPPOSITE, value: { c: right.c, exps: right.exps.map((e, j) => (j === index ? rest : e)), extra: { index, exp: mine } } });
    // Nel MCD: il fattore opposto non riconosciuto come comune, quindi escluso.
    else if (model.ask === "MCD") out.push({ error: OPPOSITE, value: { c: right.c, exps: right.exps.map((e, j) => (j === index ? 0 : e)) } });
  }
  return out;
}

// ───────────────────────────── scrittura ─────────────────────────────

const L = (p: UPoly): string => toLatex(upolyToExpr(p));

/** a − x per il fattore x − a (solo primo grado). */
const opposite = (p: UPoly): UPoly => upScale(p, -1);

/** Il polinomio a − x scritto con il numero prima: 2 − x, 4 − x². */
function ascending(p: UPoly): Expr {
  const terms = p.map((c, e) => ({ c, e })).filter((t) => !t.c.isZero());
  return add(...terms.map(({ c, e }) => {
    const power = e === 0 ? null : e === 1 ? x : pow(x, e);
    if (power === null) return num(c);
    return c.eq(1) ? power : c.eq(-1) ? neg(power) : mul(num(c), power);
  }));
}

/** Un prodotto scritto: numero (se diverso da 1), poi i fattori con le potenze. */
function productExpr(c: number, parts: readonly { poly: UPoly; exp: number; ascending?: boolean }[]): Expr {
  const factors: Expr[] = [];
  if (Math.abs(c) !== 1) factors.push(num(Math.abs(c)));
  for (const { poly, exp, ascending: asc } of parts) {
    if (exp === 0) continue;
    const base = asc ? ascending(poly) : upolyToExpr(poly);
    factors.push(exp === 1 ? base : pow(base, exp));
  }
  const product = factors.length === 0 ? num(1) : factors.length === 1 ? (factors[0] as Expr) : mul(...factors);
  return c < 0 ? neg(product) : product;
}

const resultExpr = (model: Model, r: Result): Expr =>
  productExpr(r.c, [
    ...model.factors.map((poly, j) => ({ poly, exp: r.exps[j] ?? 0 })),
    ...(r.extra ? [{ poly: opposite(model.factors[r.extra.index] as UPoly), exp: r.extra.exp, ascending: true }] : []),
  ]);

/** Il polinomio sviluppato di un elemento (con il segno del fattore opposto). */
function itemPoly(model: Model, item: Item): UPoly {
  const product = model.factors.reduce<UPoly>((p, f, j) => upMul(p, upPow(f, item.exps[j] ?? 0)), upoly(item.c));
  return item.flipped !== undefined && (item.exps[item.flipped] ?? 0) % 2 === 1 ? upScale(product, -1) : product;
}

/** Il polinomio come appare nel testo. */
function itemExpr(model: Model, item: Item): Expr {
  if (!model.expanded) return productExpr(item.c, model.factors.map((poly, j) => ({ poly, exp: item.exps[j] ?? 0 })));
  const p = itemPoly(model, item);
  // Con il primo coefficiente negativo si scrive dal termine noto: 4 − x², non −x² + 4.
  return (p[p.length - 1] as Rational).sign() < 0 ? ascending(p) : upolyToExpr(p);
}

/** La scomposizione di un elemento, come la si scrive nei passaggi (con il fattore opposto e il segno). */
function itemFactored(model: Model, item: Item): Expr {
  if (item.flipped === undefined) return productExpr(item.c, model.factors.map((poly, j) => ({ poly, exp: item.exps[j] ?? 0 })));
  const index = item.flipped;
  return productExpr(item.c, model.factors.map((poly, j) => (j === index ? { poly: opposite(poly), exp: item.exps[j] ?? 0, ascending: true } : { poly, exp: item.exps[j] ?? 0 })));
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Fattori: x, due binomi x − r e, a volte, x² + b. */
function chooseFactors(rng: Rng_, withSquareSum: boolean): UPoly[] {
  const [r1, r2] = rng.sample([-4, -3, -2, -1, 1, 2, 3, 4, 5], 2) as [number, number];
  const factors: UPoly[] = [upoly(0, 1), upoly(-r1, 1), upoly(-r2, 1)];
  if (withSquareSum) factors.push(upoly(rng.pick([1, 4, 9]), 0, 1));
  return factors;
}

function buildLevel1(rng: Rng_): Model {
  const factors = chooseFactors(rng, false);
  const c = rng.sample([2, 3, 4, 6, 8, 9, 10, 12], 2) as [number, number];
  // Il binomio x − r1 è comune con esponenti diversi; x è comune; x − r2 solo nel secondo.
  const e1 = rng.int(1, 3);
  const items: Item[] = [
    { c: c[0], exps: [e1, rng.int(1, 2), 0] },
    { c: c[1], exps: [rng.intExcept(1, 3, [e1]), rng.int(1, 3), rng.int(1, 2)] },
  ];
  return { factors, items, ask: rng.pick(["MCD", "mcm", "mcm"] as const), expanded: false };
}

function buildLevel2(rng: Rng_): Model {
  const factors = chooseFactors(rng, false);
  // Polinomi facili da scomporre: un binomio per una costante, un prodotto di due binomi (trinomio
  // speciale o differenza di quadrati), un quadrato di binomio; a volte con x raccolta.
  // Tutti di grado al più 2: si scompongono con le tecniche di V1.M04.L06 e L07 senza Ruffini.
  const shapes: number[][] = [[0, 1, 0], [0, 1, 1], [0, 2, 0], [1, 1, 0], [1, 0, 1], [0, 0, 1], [0, 0, 2]];
  const count = rng.pick([2, 3, 3]);
  const items: Item[] = rng.sample(shapes, count).map((exps) => ({ c: rng.pick([1, 1, 2, 3]), exps }));
  return { factors, items, ask: rng.pick(["MCD", "mcm", "mcm"] as const), expanded: true };
}

function buildLevel3(rng: Rng_): Model {
  const factors = chooseFactors(rng, rng.bool(0.3));
  const n = factors.length;
  const pool: number[][] = [[0, 1, 0], [1, 1, 0], [0, 2, 0], [0, 1, 1], [1, 0, 1], [0, 0, 2], [2, 1, 0]].map((e) => (n === 4 ? [...e, 0] : e));
  if (n === 4) pool.push([0, 1, 0, 1], [1, 0, 0, 1]);
  const items: Item[] = rng.sample(pool, 3).map((exps) => ({ c: rng.pick([1, 2, 3, 4, 6]), exps }));
  // Un polinomio con un fattore x − r (r positivo) scritto r − x: si sceglie un polinomio che lo contiene
  // con esponente 1. Se nessun binomio ha la radice positiva, nessun fattore è scritto al contrario.
  const index = [1, 2].find((j) => ((factors[j] as UPoly)[0] as Rational).sign() < 0 && items.some((item) => item.exps[j] === 1));
  const k = index === undefined ? -1 : items.findIndex((item) => item.exps[index] === 1);
  const flippedItems = items.map((item, j) => (j === k && index !== undefined ? { ...item, flipped: index } : item));
  return { factors, items: flippedItems, ask: rng.pick(["MCD", "mcm", "mcm"] as const), expanded: true };
}

/**
 * Due risultati sono lo stesso polinomio se, riportato il fattore opposto al suo fattore (a − x = −(x − a)),
 * hanno lo stesso numero davanti e gli stessi esponenti: i fattori sono irriducibili e distinti.
 */
function resultsEqual(a: Result, b: Result): boolean {
  const normal = (r: Result): { c: number; exps: number[] } => ({
    c: r.extra && r.extra.exp % 2 === 1 ? -r.c : r.c,
    exps: r.exps.map((e, j) => e + (r.extra && r.extra.index === j ? r.extra.exp : 0)),
  });
  const [p, q] = [normal(a), normal(b)];
  return p.c === q.c && p.exps.length === q.exps.length && p.exps.every((e, j) => e === q.exps[j]);
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const n = model.factors.length;
    const right = model.ask === "MCD" ? MCD(model.items, n) : MCM(model.items, n);
    // Il MCD deve contenere almeno un fattore (non solo un numero), e il polinomio del testo coefficienti piccoli.
    if (right.exps.every((e) => e === 0)) continue;
    if (!model.items.every((item) => itemPoly(model, item).every((c) => c.abs().cmp(80) <= 0))) continue;
    const values = wrongResults(model).flatMap((w) => (w ? [w.value] : []));
    // La risposta scritta vale a meno del segno: due sbagliate che differiscono solo per il segno sono la stessa.
    const same = (a: Result, b: Result): boolean => resultsEqual(a, b) || resultsEqual(a, { ...b, c: -b.c });
    const distinct = values.filter((v, j) => !same(v, right) && values.findIndex((u) => same(u, v)) === j);
    if (distinct.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── testo, passaggi, verifica ─────────────────────────────

const NAMES = ["A", "B", "C"];
const sameUpToSign = (a: Expr, b: Expr): boolean => equivalent(a, b) || equivalent(a, neg(b));

function draftOf(model: Model): ExerciseDraft {
  const n = model.factors.length;
  const right = model.ask === "MCD" ? MCD(model.items, n) : MCM(model.items, n);
  const correct = resultExpr(model, right);
  const candidates = wrongResults(model).map((w) => w && { error: w.error, value: resultExpr(model, w.value) });
  const list = model.items.map((item, j) => `$${NAMES[j]} = ${toLatex(itemExpr(model, item))}$`);
  const listText = list.length === 2 ? `${list[0]} e ${list[1]}` : `${list[0]}, ${list[1]} e ${list[2]}`;
  const flipped = model.items.find((item) => item.flipped !== undefined);
  const steps: string[] = [];
  steps.push(
    model.expanded
      ? `**Passo 1.** Si scompone ogni polinomio. ${model.items.map((item, j) => `$${NAMES[j]} = ${toLatex(itemFactored(model, item))}$`).join("; ")}.`
      : `**Passo 1.** I polinomi sono già scomposti.`,
  );
  if (flipped) {
    const index = flipped.flipped as number;
    const f = model.factors[index] as UPoly;
    steps.push(`**Passo 2.** $${toLatex(ascending(opposite(f)))} = -\\left(${L(f)}\\right)$: è lo stesso fattore $${L(f)}$, con un segno davanti, che non entra in MCD e mcm.`);
  } else {
    steps.push(`**Passo 2.** I segni sono già allineati.`);
  }
  const numbers = model.items.map((item) => Math.abs(item.c));
  steps.push(
    model.ask === "MCD"
      ? `**Passo 3.** Per il MCD solo i fattori comuni a tutti, con l'esponente minore; per i numeri davanti, il MCD di $${numbers.join(", ")}$, cioè $${right.c}$. $$\\mathrm{MCD} = ${toLatex(correct)}$$`
      : `**Passo 3.** Per il mcm tutti i fattori, comuni e non comuni, con l'esponente maggiore; per i numeri davanti, il mcm di $${numbers.join(", ")}$, cioè $${right.c}$. $$\\mathrm{mcm} = ${toLatex(correct)}$$`,
  );
  return {
    prompt: `Trova il ${model.ask} di ${listText}. Scrivilo scomposto in fattori, con il numero davanti positivo.`,
    answer: { kind: "expression", correct, wrong: distinctWrong(correct, candidates, sameUpToSign), form: ["factored"], upToSign: true },
    steps: steps.map((text) => ({ text })),
    hints: [
      model.expanded ? "Prima si scompone ogni polinomio: i fattori irriducibili fanno la parte dei numeri primi." : "Guarda quali fattori compaiono in tutti i polinomi e con quali esponenti.",
      model.ask === "MCD"
        ? "Il MCD prende solo i fattori comuni a tutti, ciascuno con l'esponente **minore**; per i numeri davanti, il loro MCD."
        : "Il mcm prende tutti i fattori, comuni e non comuni, ciascuno con l'esponente **maggiore**; per i numeri davanti, il loro mcm.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  | { readonly kind: "list"; readonly base: Model }
  /** A e B sui fattori comuni; si danno A, il MCD e il mcm. */
  | { readonly kind: "missing"; readonly factors: readonly UPoly[]; readonly a: readonly number[]; readonly b: readonly number[]; readonly expanded: boolean };

/** Gli esponenti sui fattori x, x − r, x + r, x − s, x² + r², x² + rx + r². Tutti contengono x − r. */
const TEMPLATES = {
  difference: [0, 1, 1, 0, 0, 0], // x² − r²
  square: [0, 2, 0, 0, 0, 0], // x² − 2rx + r²
  trinomial: [0, 1, 0, 1, 0, 0], // x² − (r + s)x + rs
  xDifference: [1, 1, 1, 0, 0, 0], // x³ − r²x
  xSquare: [1, 2, 0, 0, 0, 0], // x³ − 2rx² + r²x
  xTrinomial: [1, 1, 0, 1, 0, 0],
  xxDifference: [2, 1, 1, 0, 0, 0], // x⁴ − r²x²
  collected: [2, 1, 0, 0, 0, 0], // x³ − rx²
  fourth: [0, 1, 1, 0, 1, 0], // x⁴ − r⁴
  cube: [0, 1, 0, 0, 0, 1], // x³ − r³
  squareTrinomial: [0, 2, 0, 1, 0, 0],
} as const;
type Template = keyof typeof TEMPLATES;

/** Gruppi di polinomi con un MCD di forma diversa: x − r, x(x − r), (x − r)², x² − r². */
const GROUPS: readonly (readonly Template[])[] = [
  ["difference", "square", "trinomial", "xDifference", "xSquare", "fourth", "cube", "collected"],
  ["xDifference", "xSquare", "xTrinomial", "xxDifference", "collected"],
  ["square", "xSquare", "squareTrinomial"],
  ["difference", "xDifference", "xxDifference", "fourth"],
];

function drawList(rng: Rng_): Model {
  const [r, s] = [rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4]), rng.pick([1, 2, 3, 4, 5, -1, -2, -3, -4])];
  const ask = rng.pick(["MCD", "MCD", "mcm"] as const);
  const group = rng.pick([0, 0, 1, 2, 3].map((i) => GROUPS[i] as readonly Template[]));
  const names = rng.sample(group, ask === "MCD" ? rng.pick([2, 3]) : 2);
  const all: UPoly[] = [upoly(0, 1), upoly(-r, 1), upoly(r, 1), upoly(-s, 1), upoly(r * r, 0, 1), upoly(r * r, r, 1)];
  const flip = r > 0 && rng.bool(0.4) ? rng.int(0, names.length - 1) : -1;
  const items: Item[] = names.map((name, j) => ({
    c: rng.pick([1, 1, 1, 2, 3]),
    exps: TEMPLATES[name],
    ...(j === flip && TEMPLATES[name][1] === 1 ? { flipped: 1 } : {}),
  }));
  return { factors: all, items, ask, expanded: true };
}

/** I fattori presenti in almeno due polinomi, non per forza in tutti. */
const inTwo = (items: readonly Item[], n: number): number[] => Array.from({ length: n }, (_, j) => (column(items, j).filter((e) => e > 0).length > 1 ? minPresent(column(items, j)) : 0));

function listWrongs(model: Model): WrongCandidate<Expr>[] {
  const { items, factors, ask } = model;
  const n = factors.length;
  const right = ask === "MCD" ? MCD(items, n) : MCM(items, n);
  const same: Result[] = [right];
  const out: { readonly error: ErrorCode; readonly also?: ErrorCode; readonly value: Result }[] = [];
  // Il numero davanti sbagliato: da solo dà un multiplo della giusta, e un MCD vale a meno di un numero. Non è un'opzione
  // (D02-25), ma quel numero si mette davanti agli altri errori.
  let front: number | null = null;
  const push = (error: ErrorCode, value: Result, also: ErrorCode = error): void => {
    if (value.exps.every((e, j) => e === right.exps[j])) {
      if (value.c !== right.c) front ??= value.c;
      return;
    }
    if (same.some((other) => resultsEqual(other, value))) return;
    same.push(value);
    out.push({ ...both(error, also), value });
  };
  const base = wrongResults(model).flatMap((w) => (w ? [w] : []));
  const [swapped, ...rules] = base.filter((w) => w.error === RULE);
  for (const w of base) if (w.error === OPPOSITE) push(w.error, w.value);
  // x² − r² letto come (x − r)², in un polinomio alla volta.
  items.forEach((item, j) => {
    if (item.exps[2] !== 1) return;
    const wrong = items.map((other, i) => (i === j ? { ...other, exps: other.exps.map((e, f) => (f === 1 ? e + 1 : f === 2 ? 0 : e)) } : other));
    push(SQUARE, ask === "MCD" ? MCD(wrong, n) : MCM(wrong, n));
  });
  if (ask === "MCD" && items.length > 2) push(RULE, { c: right.c, exps: inTwo(items, n) });
  for (const w of rules) push(w.error, w.value);
  if (swapped) push(swapped.error, swapped.value);
  if (front !== null) for (const w of [...out]) if (w.value.c === right.c) push(w.error, { ...w.value, c: front }, RULE);
  return out.map((w) => ({ ...w, value: resultExpr(model, w.value) }));
}

function drawMissing(rng: Rng_): TolModel {
  const exponents = (): number[] => [rng.int(0, 2), rng.int(0, 3), rng.int(0, 2)];
  return { kind: "missing", factors: chooseFactors(rng, false), a: exponents(), b: exponents(), expanded: rng.bool() };
}

type Missing = Extract<TolModel, { kind: "missing" }>;
const power = (model: Missing, exps: readonly number[]): Expr => productExpr(1, model.factors.map((poly, j) => ({ poly, exp: exps[j] ?? 0 })));
const lower = ({ a, b }: Missing): number[] => a.map((e, j) => Math.min(e, b[j] ?? 0));
const upper = ({ a, b }: Missing): number[] => a.map((e, j) => Math.max(e, b[j] ?? 0));
const degree = (exps: readonly number[]): number => exps.reduce((sum, e) => sum + e, 0);

function missingWrongs(model: Missing): WrongCandidate<Expr>[] {
  const { a, b } = model;
  const [low, high] = [lower(model), upper(model)];
  const candidates: number[][] = [
    // Il mcm preso per il prodotto A·B.
    high.map((e, j) => e - (a[j] ?? 0)),
    high,
    // I fattori di B sono quelli che mancano ad A, più quelli comuni con l'esponente maggiore.
    high.map((e, j) => ((low[j] ?? 0) > 0 || (a[j] ?? 0) === 0 ? e : 0)),
    high.map((e, j) => e - (low[j] ?? 0)),
    low,
    [...a],
  ];
  const seen = [b.join()];
  return candidates.map((exps) => {
    if (degree(exps) === 0 || seen.includes(exps.join())) return null;
    seen.push(exps.join());
    return { error: RULE, value: power(model, exps) };
  });
}

const tolCorrect = (model: TolModel): Expr =>
  model.kind === "missing" ? power(model, model.b) : resultExpr(model.base, model.base.ask === "MCD" ? MCD(model.base.items, model.base.factors.length) : MCM(model.base.items, model.base.factors.length));
const tolWrongs = (model: TolModel): ExpectedWrong<Expr>[] => (model.kind === "missing" ? missingWrongs(model) : listWrongs(model.base)).flatMap((w) => (w ? [w] : []));

function tolClean(model: TolModel): boolean {
  if (model.kind === "missing") {
    const { a, b, factors, expanded } = model;
    if (degree(a) < 2 || degree(a) > 4 || degree(b) < 2 || degree(b) > 5 || degree(lower(model)) === 0) return false;
    return !expanded || factors.reduce<UPoly>((p, f, j) => upMul(p, upPow(f, a[j] ?? 0)), upoly(1)).every((c) => c.abs().cmp(40) <= 0);
  }
  const { base } = model;
  // x − s deve essere un fattore nuovo; i coefficienti restano piccoli.
  const [r, s] = [base.factors[1], base.factors[3]].map((f) => ((f as UPoly)[0] as Rational).toInteger()) as [number, number];
  // x⁴ − r⁴ e x³ − r³ insieme danno un mcm troppo lungo per un'opzione.
  if (base.items.some((item) => item.exps[4]) && base.items.some((item) => item.exps[5])) return false;
  return Math.abs(r) !== Math.abs(s) && base.items.every((item) => itemPoly(base, item).every((c) => c.abs().cmp(81) <= 0));
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["list", "list", "list", "missing"] as const);
  for (;;) {
    const model: TolModel = kind === "list" ? { kind, base: drawList(rng) } : drawMissing(rng);
    if (tolClean(model) && tolWrongs(model).length >= TOL_WRONG) return model;
  }
}

/** Il polinomio A di «missing», com'è scritto nel testo. */
const givenPoly = (model: Missing): UPoly => model.factors.reduce<UPoly>((p, f, j) => upMul(p, upPow(f, model.a[j] ?? 0)), upoly(1));

function tolDraft(model: TolModel): ExerciseDraft {
  const correct = tolCorrect(model);
  const answer = { kind: "expression", correct, wrong: tolWrongs(model), form: ["factored"] } as const;
  if (model.kind === "missing") {
    const { factors, a, b, expanded } = model;
    const [low, high] = [lower(model), upper(model)];
    const given = expanded ? L(givenPoly(model)) : toLatex(power(model, a));
    const lines = factors.flatMap((f, j) => {
      if ((high[j] ?? 0) === 0) return [];
      const [lowest, highest, mine] = [low[j] ?? 0, high[j] ?? 0, a[j] ?? 0];
      const why = lowest === highest ? `esponente $${highest}$ sia nel MCD sia nel mcm: è $${b[j]}$ anche in $B$` : `esponenti $${lowest}$ e $${highest}$ nel MCD e nel mcm, in $A$ è $${mine}$: in $B$ è $${b[j]}$`;
      return [`$${L(f)}$: ${why}`];
    });
    return {
      prompt: `Il MCD dei polinomi $A$ e $B$ è $${toLatex(power(model, low))}$ e il loro mcm è $${toLatex(power(model, high))}$. Se $A = ${given}$, allora $B$ può essere:`,
      answer,
      steps: [
        { text: `**Passo 1.** ${expanded ? `Scomponi $A$: $$${given} = ${toLatex(power(model, a))}$$` : "$A$ è già scomposto."}` },
        { text: "**Passo 2.** Guarda un fattore alla volta. Il MCD prende l'esponente minore, il mcm il maggiore: uno dei due è quello di $A$, l'altro è quello di $B$." },
        { text: `**Passo 3.** ${lines.join("; ")}. $$B = ${toLatex(correct)}$$` },
        { text: `**Controllo.** Il prodotto $A \\cdot B$ è uguale al prodotto del MCD e del mcm: i gradi tornano, $${degree(a)} + ${degree(b)} = ${degree(low)} + ${degree(high)}$.` },
      ],
      hints: ["Il mcm di due polinomi non è il loro prodotto, se hanno fattori in comune.", "Per ogni fattore, gli esponenti nel MCD e nel mcm sono il minore e il maggiore tra quello di $A$ e quello di $B$."],
    };
  }
  const { base } = model;
  const { ask, items } = base;
  const list = items.map((item) => `$${toLatex(itemExpr(base, item))}$`);
  const listText = `${list.slice(0, -1).join(", ")} e ${list[list.length - 1]}`;
  const flipped = items.find((item) => item.flipped !== undefined);
  const root = L(base.factors[1] as UPoly);
  const numbers = items.map((item) => item.c).join(", ");
  const number = (ask === "MCD" ? MCD(items, 0) : MCM(items, 0)).c;
  return {
    prompt: `Il ${ask} dei polinomi ${listText} è:`,
    answer,
    steps: [
      { text: `**Passo 1.** Scomponi ogni polinomio, fino in fondo. ${items.map((item) => `$$${toLatex(itemExpr(base, item))} = ${toLatex(itemFactored(base, item))}$$`).join(" ")}` },
      ...(flipped ? [{ text: `**Segni.** $${toLatex(ascending(opposite(base.factors[1] as UPoly)))} = -\\left(${root}\\right)$: è lo stesso fattore $${root}$, con un segno davanti che non conta.` }] : []),
      {
        text:
          ask === "MCD"
            ? `**Passo 2.** Il MCD prende solo i fattori che stanno in **tutti** i polinomi, con l'esponente minore. Il MCD dei numeri davanti ($${numbers}$) è $${number}$. $$\\mathrm{MCD} = ${toLatex(correct)}$$`
            : `**Passo 2.** Il mcm prende tutti i fattori, con l'esponente maggiore. Il mcm dei numeri davanti ($${numbers}$) è $${number}$. $$\\mathrm{mcm} = ${toLatex(correct)}$$`,
      },
    ],
    hints: [
      "Quale tecnica scompone ogni polinomio? Raccoglimento, prodotti notevoli, trinomi.",
      ask === "MCD" ? "Un fattore entra nel MCD solo se sta in tutti i polinomi, con l'esponente più piccolo. Attenzione ai fattori con il segno opposto." : "Nel mcm entrano tutti i fattori, ciascuno una volta sola con l'esponente più grande: non è il prodotto dei polinomi.",
    ],
  };
}

/** Con l'algoritmo di Euclide sui polinomi del testo, senza guardare i fattori. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (answer.kind !== "expression") return false;
  if (model.kind === "missing") {
    const a = givenPoly(model);
    const [low, high] = [exprToUPoly(expand(power(model, lower(model)))), exprToUPoly(expand(power(model, upper(model))))] as [UPoly, UPoly];
    const fits = (candidate: Expr): boolean => {
      const b = exprToUPoly(expand(candidate)) as UPoly;
      return equivalent(upolyToExpr(upGcd(a, b)), upolyToExpr(low)) && equivalent(upolyToExpr(upLcm(a, b)), upolyToExpr(high));
    };
    return fits(answer.correct) && answer.wrong.every((wrong) => !fits(wrong.value));
  }
  return equivalent(answer.correct, euclid(model.base));
}

/** MCD o mcm dei polinomi del testo calcolati dal motore (monici), per il MCD o il mcm dei numeri davanti. */
function euclid(model: Model): Expr {
  const polys = model.items.map((item) => itemPoly(model, item));
  const contents = model.items.map((item) => Math.abs(item.c));
  const monic = polys.reduce((acc, p) => (model.ask === "MCD" ? upGcd(acc, p) : upLcm(acc, p)));
  const number = model.ask === "MCD" ? contents.reduce(gcd) : contents.reduce(lcm);
  return upolyToExpr(upScale(monic, Rational.of(number)));
}

export default defineGenerator({
  code: "V1.M04.A08.g1",
  skill: "V1.M04.A08",
  lesson: "V1.M04.L08",
  title: "MCD e mcm di polinomi",
  levels: [1, 2, 3, 4],
  errors: [RULE, OPPOSITE, SQUARE],
  limits: { maxInteger: 300, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  // Verifica indipendente: MCD e mcm dei polinomi del testo calcolati dal motore con l'algoritmo di Euclide
  // (monici), per il MCD o il mcm dei numeri davanti.
  verify: (exercise) => {
    const { answer } = exercise;
    if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)));
    if (answer.kind !== "expression") return false;
    return equivalent(answer.correct, euclid(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed))));
  },
});
