// V1.M03.A11.g1 — Confrontare espressioni numeriche (radicali, potenze, frazioni) senza calcolatrice.
//
// Scelta multipla scritta a mano: «Quale di questi numeri è il maggiore?». All'indietro: si sceglie il
// numero giusto, poi tre numeri più piccoli costruiti apposta perché un errore di confronto li faccia
// sembrare più grandi:
// - CALC.CONFRONTO_NUMERI: il numero davanti alla radice più grande (3√2 contro 2√3); il radicando più
//   grande con un indice più grande (∛11 contro √5); nelle potenze, l'esponente più grande con la base più
//   piccola (2⁶⁰ contro 3⁴⁰) o la base più grande con l'esponente più piccolo; un intero che «sembra»
//   più grande di una radice;
// - DISEQ.VERSO_NON_INVERTITO: tra numeri negativi, il più lontano dallo 0, scelto da chi confronta senza
//   segno.
//
// Livello 1: radici quadrate con un numero davanti e interi, tutti tra 2 e 10 (si confrontano i quadrati).
// Livello 2: radici di indice diverso (2, 3, 4) con valori vicini (si eleva al mcm degli indici).
// Livello 3: potenze con esponenti grandi (si riscrivono con lo stesso esponente), oppure numeri negativi
//   con radici (il maggiore è il più vicino allo 0).
// Livello 4 «TOL»: cinque potenze con esponenti molto grandi (2³⁰⁰, 3²⁰⁰, 5¹⁰⁰…), «qual è il maggiore» o
//   «il minore», anche con il meno davanti: chi guarda solo gli esponenti o solo le basi, e chi con i
//   negativi non rovescia l'ordine, trova un'opzione pronta. Oppure cinque disuguaglianze (radici con un
//   numero davanti, radici con indici diversi, potenze, numeri negativi), «quale è vera» o «quale è
//   falsa»: in ognuna l'occhio dice il contrario del vero.
//
// Verifica: i numeri si confrontano in modo esatto con gli interi grandi: le radici si elevano alla 60ª
// potenza (multiplo di tutti gli indici), le potenze si calcolano per intero. Al livello 4 così si
// ricalcola la verità di ogni opzione.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { Rng } from "../../../motore/random/rng";
import { gcd, lcm } from "../../comuni/primes";

type Rng_ = GeneratorContext["rng"];

const COMPARE: ErrorCode = "CALC.CONFRONTO_NUMERI";
const SIGN: ErrorCode = "DISEQ.VERSO_NON_INVERTITO";

/** c·ⁿ√r (n = 1 per un intero), eventualmente negativo; oppure bᵉ (con il meno davanti solo al livello 4). */
type Item = { readonly k: "root"; readonly c: number; readonly n: number; readonly r: number; readonly neg: boolean } | { readonly k: "pow"; readonly b: number; readonly e: number; readonly neg?: boolean };

interface Model {
  readonly correct: Item;
  readonly traps: readonly { readonly item: Item; readonly error: ErrorCode }[];
  readonly order: readonly number[];
}

const root = (c: number, n: number, r: number, neg = false): Item => ({ k: "root", c, n, r, neg });

// ───────────────────────────── confronto esatto ─────────────────────────────

const L = 60n;
/** |valore|^60 per le radici, valore esatto per le potenze (con il segno: i negativi sono negativi). */
function key(it: Item): bigint {
  if (it.k === "pow") return BigInt(it.b) ** BigInt(it.e) * (it.neg ? -1n : 1n);
  const inside = BigInt(it.c) ** BigInt(it.n) * BigInt(it.r);
  const abs = inside ** (L / BigInt(it.n));
  return it.neg ? -abs : abs;
}
/** Confronto: negativo se a < b. Tra negativi la potenza pari rovescerebbe l'ordine: si confrontano gli opposti. */
function cmp(a: Item, b: Item): number {
  const ka = key(a);
  const kb = key(b);
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

// ───────────────────────────── costruzione ─────────────────────────────

const SQUAREFREE = [2, 3, 5, 6, 7, 10, 11, 13] as const;

/** Un intero o una radice quadrata c√r tra 2 e 10. */
function smallItem(rng: Rng_): Item {
  if (rng.bool(0.25)) return root(rng.int(2, 9), 1, 1);
  for (;;) {
    const c = rng.int(1, 4);
    const r = rng.pick(SQUAREFREE);
    if (c * c * r >= 4 && c * c * r <= 100) return root(c, 2, r);
  }
}

/** Una radice di indice 2, 3 o 4 con valore tra 1,5 e 4. */
function indexItem(rng: Rng_): Item {
  for (;;) {
    const n = rng.pick([2, 3, 4] as const);
    const r = rng.int(3, 80);
    const low = 1.5 ** n;
    const high = 4 ** n;
    if (r < low || r > high || Number.isInteger(r ** (1 / n))) continue;
    return root(1, n, r);
  }
}

/** Una potenza bᵉ con e multiplo di un g comune. */
function powItem(rng: Rng_, g: number): Item {
  for (;;) {
    const b = rng.pick([2, 3, 5, 6, 7, 10, 11] as const);
    const k = rng.int(1, 6);
    // Basi riscritte (b^k) tra 8 e 130: i confronti restano vicini e non si vedono a occhio.
    if (b ** k < 8 || b ** k > 130) continue;
    return { k: "pow", b, e: g * k };
  }
}

/** Prova a trovare tre trappole con le proprietà date. */
function trapsFor(rng: Rng_, correct: Item, draw: () => Item, rules: readonly { error: ErrorCode; ok: (t: Item) => boolean }[]): Model["traps"] | null {
  const traps: { item: Item; error: ErrorCode }[] = [];
  for (const rule of rules) {
    let found: Item | null = null;
    for (let i = 0; i < 80 && !found; i++) {
      const t = draw();
      if (cmp(t, correct) >= 0) continue;
      if ([correct, ...traps.map((x) => x.item)].some((x) => cmp(x, t) === 0)) continue;
      if (!rule.ok(t)) continue;
      found = t;
    }
    if (!found) return null;
    traps.push({ item: found, error: rule.error });
  }
  return traps;
}

const outside = (it: Item): number => (it.k === "root" ? it.c : it.b);
const inner = (it: Item): number => (it.k === "root" ? it.r : it.e);
const index = (it: Item): number => (it.k === "root" ? it.n : 1);

function buildLevel(level: Level, rng: Rng_): Model | null {
  if (level === 1) {
    const correct = smallItem(rng);
    const traps = trapsFor(rng, correct, () => smallItem(rng), [
      // Numero davanti più grande, valore più piccolo.
      { error: COMPARE, ok: (t) => outside(t) > outside(correct) && index(t) === 2 && index(correct) === 2 },
      // Radicando più grande, valore più piccolo.
      { error: COMPARE, ok: (t) => inner(t) > inner(correct) && index(t) === 2 },
      { error: COMPARE, ok: () => true },
    ]);
    return traps && { correct, traps, order: rng.shuffle([0, 1, 2, 3]) };
  }
  if (level === 2) {
    const correct = indexItem(rng);
    const traps = trapsFor(rng, correct, () => indexItem(rng), [
      // Radicando più grande con un indice più grande.
      { error: COMPARE, ok: (t) => t.k === "root" && correct.k === "root" && t.r > correct.r && t.n > correct.n },
      { error: COMPARE, ok: (t) => t.k === "root" && correct.k === "root" && t.r > correct.r },
      { error: COMPARE, ok: (t) => t.k === "root" && correct.k === "root" && t.n !== correct.n },
    ]);
    return traps && { correct, traps, order: rng.shuffle([0, 1, 2, 3]) };
  }
  if (rng.bool()) {
    const g = rng.pick([10, 12, 20] as const);
    const correct = powItem(rng, g);
    const traps = trapsFor(rng, correct, () => powItem(rng, g), [
      // Esponente più grande, valore più piccolo.
      { error: COMPARE, ok: (t) => inner(t) > inner(correct) },
      // Base più grande, valore più piccolo.
      { error: COMPARE, ok: (t) => outside(t) > outside(correct) },
      { error: COMPARE, ok: () => true },
    ]);
    if (traps && [correct, ...traps.map((t) => t.item)].some((it) => it.k === "pow" && it.e > 80)) return null;
    return traps && { correct, traps, order: rng.shuffle([0, 1, 2, 3]) };
  }
  // Negativi: il maggiore è il più vicino allo 0.
  const negItem = (): Item => {
    const it = rng.bool(0.5) ? smallItem(rng) : indexItem(rng);
    return it.k === "root" ? { ...it, neg: true } : it;
  };
  const correct = negItem();
  const traps = trapsFor(rng, correct, negItem, [
    // Il più lontano dallo 0: chi confronta senza segno lo prende per il maggiore.
    { error: SIGN, ok: () => true },
    { error: COMPARE, ok: (t) => inner(t) < inner(correct) },
    { error: COMPARE, ok: () => true },
  ]);
  if (!traps) return null;
  const sign = traps[0]?.item;
  if (sign && traps.slice(1).some((t) => cmp(t.item, sign) <= 0)) return null;
  return { correct, traps, order: rng.shuffle([0, 1, 2, 3]) };
}

function buildModel(level: Level, rng: Rng_): Model {
  for (;;) {
    const m = buildLevel(level, rng);
    if (m) return m;
  }
}

// ───────────────────────────── testo ─────────────────────────────

function itemLatex(it: Item): string {
  if (it.k === "pow") return `${it.neg ? "-" : ""}${it.b}^{${it.e}}`;
  const sign = it.neg ? "-" : "";
  if (it.n === 1) return `${sign}${it.c}`;
  const rad = it.n === 2 ? `\\sqrt{${it.r}}` : `\\sqrt[${it.n}]{${it.r}}`;
  return `${sign}${it.c === 1 ? "" : it.c}${rad}`;
}
const itemText = (it: Item): string => `$${itemLatex(it)}$`;
/** Un intero grande con lo spazio sottile ogni tre cifre (da cinque cifre in su). */
const bigLatex = (v: bigint): string => (v.toString().length < 5 ? v.toString() : v.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\\,"));
const listOf = (items: readonly string[]): string => `${items.slice(0, -1).join(", ")} e ${items[items.length - 1] ?? ""}`;

function stepsOf(m: Model, ordered: readonly Item[]): string[] {
  const sorted = [...ordered].sort(cmp);
  const chain = sorted.map(itemLatex).join(" < ");
  const first = ordered[0];
  if (first?.k === "pow") {
    const g = ordered.reduce((acc, it) => gcd(acc, it.k === "pow" ? it.e : acc), first.e);
    const rewritten = ordered.map((it) => (it.k === "pow" ? `$${it.b}^{${it.e}} = \\left(${it.b}^{${it.e / g}}\\right)^{${g}} = ${bigLatex(BigInt(it.b) ** BigInt(it.e / g))}^{${g}}$` : "")).join(", ");
    return [
      `**Passo 1. Stesso esponente.** Gli esponenti sono multipli di $${g}$: ${rewritten}.`,
      `**Passo 2. Confronta le basi.** Con lo stesso esponente, tra numeri positivi, è maggiore la potenza con la base maggiore: $${chain}$.`,
      `**Passo 3. Il maggiore** è $${itemLatex(m.correct)}$.`,
    ];
  }
  const negative = ordered.some((it) => it.k === "root" && it.neg);
  const n = ordered.reduce((acc, it) => lcm(acc, index(it)), 1);
  const powered = ordered
    .map((it) => {
      if (it.k !== "root") return "";
      const abs = { ...it, neg: false };
      const value = (BigInt(it.c) ** BigInt(it.n) * BigInt(it.r)) ** BigInt(n / it.n);
      return `$\\left(${itemLatex(abs)}\\right)^{${n}} = ${bigLatex(value)}$`;
    })
    .join(", ");
  return [
    negative
      ? "**Passo 1. Segni.** Sono tutti negativi: si confrontano gli opposti e alla fine si inverte il verso. Il maggiore è il più vicino allo $0$."
      : "**Passo 1. Segni.** Sono tutti positivi.",
    `**Passo 2. Potenza comune.** ${n === 1 ? "Sono interi." : `Si eleva ${negative ? "ogni opposto" : "ogni numero"} alla $${n}$ (${n === 2 ? "il quadrato" : "il mcm degli indici"}), che fa sparire le radici: ${powered}.`}`,
    `**Passo 3. Confronta.** ${negative ? "Gli opposti con la potenza maggiore sono i più lontani dallo $0$; invertendo il verso" : "L'ordine delle potenze è l'ordine dei numeri"}: $${chain}$. Il maggiore è $${itemLatex(m.correct)}$.`,
  ];
}

function draftOf(m: Model): ExerciseDraft {
  const all = [m.correct, ...m.traps.map((t) => t.item)];
  const ordered = m.order.map((i) => all[i] ?? m.correct);
  return {
    prompt: `Senza calcolatrice: quale di questi numeri è il maggiore? ${listOf(ordered.map(itemText))}.`,
    answer: { kind: "choice", correct: itemText(m.correct), wrong: m.traps.map((t) => ({ error: t.error, value: itemText(t.item) })) },
    steps: stepsOf(m, ordered).map((text) => ({ text })),
    hints: [
      "Non si confrontano i radicandi, i numeri davanti o gli esponenti da soli: servono numeri scritti nello stesso modo.",
      ordered[0]?.k === "pow"
        ? "Riscrivi le potenze con lo stesso esponente, $a^{mk} = \\left(a^m\\right)^k$, e confronta le basi."
        : "Eleva tutti i numeri (positivi) alla stessa potenza, multiplo degli indici delle radici: l'ordine non cambia. Con i negativi confronta gli opposti e inverti il verso.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type Pow = Extract<Item, { k: "pow" }>;
type Root = Extract<Item, { k: "root" }>;

/** Una disuguaglianza tra due numeri, vera o falsa; chi si fida dell'occhio risponde il contrario. */
interface Claim {
  readonly left: Item;
  readonly right: Item;
  readonly rel: "<" | ">";
  readonly truth: boolean;
  readonly error: ErrorCode;
}

type TolModel =
  /** Cinque potenze b^(g·k): la giusta è la maggiore o la minore. */
  | { readonly kind: "extreme"; readonly ask: "maggiore" | "minore"; readonly g: number; readonly right: Pow; readonly wrong: readonly { readonly item: Pow; readonly error: ErrorCode }[]; readonly order: readonly number[] }
  /** Cinque disuguaglianze: una vera, o una falsa. */
  | { readonly kind: "which"; readonly ask: "vera" | "falsa"; readonly right: Claim; readonly wrong: readonly Claim[] };

const TOL_BASES = [2, 3, 5, 6, 7, 10, 11] as const;
/** Le basi riscritte b^k stanno in una di queste finestre: vicine tra loro, ma calcolabili a mano. */
const WINDOWS = [[20, 130], [100, 1100]] as const;

/** I k per cui b^k sta nella finestra. */
const exponentsIn = (b: number, [low, high]: readonly [number, number]): number[] => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((k) => b ** k >= low && b ** k <= high);

/** Senza il segno. */
const absolute = <T extends Item>(it: T): T => ({ ...it, neg: false });

function extremeForm(rng: Rng_): TolModel {
  const ask = rng.pick(["maggiore", "maggiore", "minore"] as const);
  const neg = rng.bool(0.35);
  const g = rng.pick([10, 20, 50, 100] as const);
  const window = rng.pick(WINDOWS);
  for (;;) {
    const bases = rng.sample(TOL_BASES.filter((b) => exponentsIn(b, window).length > 0), 5);
    const items = bases.map((b): Pow => ({ k: "pow", b, e: g * rng.pick(exponentsIn(b, window)), neg }));
    // Tutti in fila per valore: il primo è la risposta. Senza segno, il primo è il più grande (`big`) o il più piccolo.
    const big = (ask === "maggiore") !== neg;
    const sorted = [...items].sort((a, b) => cmp(b, a) * (ask === "maggiore" ? 1 : -1));
    const [right, ...others] = sorted as [Pow, ...Pow[]];
    const last = others[others.length - 1] as Pow;
    const top = (value: (it: Pow) => number): Pow => [...items].sort((a, b) => (value(b) - value(a)) * (big ? 1 : -1))[0] as Pow;
    const byExponent = top((it) => it.e);
    const byBase = top((it) => it.b);
    // Né l'esponente né la base, da soli, danno la risposta; esponenti che si ripetono si confronterebbero a occhio.
    if (byExponent === right || byBase === right || byExponent === byBase) continue;
    if (new Set(items.map((it) => it.e)).size < 4 || new Set(items.map((it) => it.b ** (it.e / g))).size < 5) continue;
    if (items.reduce((acc, it) => gcd(acc, it.e), 0) !== g) continue;
    // Con i negativi il più lontano dalla risposta è quello che sceglie chi non rovescia l'ordine: viene per primo.
    const ordered = [...(neg ? [last] : []), byExponent, byBase, ...others].filter((it, i, all) => all.indexOf(it) === i);
    return { kind: "extreme", ask, g, right, wrong: ordered.slice(0, TOL_WRONG).map((item) => ({ item, error: neg && item === last ? SIGN : COMPARE })), order: rng.shuffle([0, 1, 2, 3, 4]) };
  }
}

/** I quattro tipi di disuguaglianza del livello 4. */
const CLAIM_KINDS = ["powers", "indices", "coefficients", "negatives"] as const;
type ClaimKind = (typeof CLAIM_KINDS)[number];

/** Due numeri in cui quello che sembra più grande è il più piccolo: [il maggiore vero, il minore vero]. */
function misleadingPair(rng: Rng_, kind: ClaimKind): [Item, Item] {
  for (;;) {
    switch (kind) {
      case "powers": {
        const g = rng.pick([10, 20, 50, 100] as const);
        const window = rng.pick(WINDOWS);
        const [a, b] = rng.sample(TOL_BASES.filter((base) => exponentsIn(base, window).length > 0), 2).map((base): Pow => ({ k: "pow", b: base, e: g * rng.pick(exponentsIn(base, window)) })) as [Pow, Pow];
        const [high, low] = cmp(a, b) > 0 ? [a, b] : [b, a];
        // Il minore ha l'esponente più grande (molto) oppure la base più grande: l'occhio lo sceglie.
        const ratio = Number(high.b) ** (high.e / g) / low.b ** (low.e / g);
        if (cmp(a, b) === 0 || gcd(a.e, b.e) !== g || ratio > 3 || (low.e < high.e && low.b < 2 * high.b)) continue;
        return [high, low];
      }
      case "indices": {
        const [a, b] = [indexItem(rng), indexItem(rng)] as [Root, Root];
        const [high, low] = cmp(a, b) > 0 ? [a, b] : [b, a];
        if (a.n === b.n || cmp(a, b) === 0 || low.r <= high.r || low.r > 40 || lcm(a.n, b.n) > 6 && low.r > 30) continue;
        return [high, low];
      }
      case "coefficients": {
        const [a, b] = [smallItem(rng), smallItem(rng)] as [Root, Root];
        const [high, low] = cmp(a, b) > 0 ? [a, b] : [b, a];
        if (a.n !== 2 || b.n !== 2 || cmp(a, b) === 0 || low.c <= high.c) continue;
        return [high, low];
      }
      case "negatives": {
        // Con il meno davanti, chi confronta senza segno rovescia l'ordine.
        const [high, low] = rng.bool() ? misleadingPair(rng, "coefficients") : rng.bool() ? misleadingPair(rng, "indices") : misleadingPair(rng, "powers");
        return [{ ...low, neg: true }, { ...high, neg: true }];
      }
    }
  }
}

/** Una disuguaglianza di quel tipo, vera o falsa, con i membri in un ordine qualsiasi. */
function claimOf(rng: Rng_, kind: ClaimKind, truth: boolean): Claim {
  const [high, low] = misleadingPair(rng, kind);
  const highFirst = rng.bool();
  return { left: highFirst ? high : low, right: highFirst ? low : high, rel: highFirst === truth ? ">" : "<", truth, error: kind === "negatives" ? SIGN : COMPARE };
}

const claimLatex = (c: Claim): string => `$${itemLatex(c.left)} ${c.rel} ${itemLatex(c.right)}$`;
/** Gli stessi due numeri, in qualunque ordine e con qualunque segno. */
const pairKey = (c: Claim): string => [itemLatex(absolute(c.left)), itemLatex(absolute(c.right))].sort().join("|");

function whichForm(rng: Rng_): TolModel {
  const ask = rng.pick(["vera", "vera", "falsa"] as const);
  const kind = rng.pick(CLAIM_KINDS);
  for (;;) {
    const right = claimOf(rng, kind, ask === "vera");
    const wrong = rng.shuffle([...CLAIM_KINDS]).map((other) => claimOf(rng, other, ask !== "vera"));
    if (new Set([right, ...wrong].map(pairKey)).size === 5) return { kind: "which", ask, right, wrong };
  }
}

const buildLevel4 = (rng: Rng_): TolModel => (rng.bool(0.55) ? extremeForm(rng) : whichForm(rng));

/** Il confronto di una coppia, in una frase: i due numeri (senza segno) portati alla stessa scrittura. */
function claimReason(c: Claim): string {
  const [high, low] = cmp(c.left, c.right) > 0 ? [c.left, c.right] : [c.right, c.left];
  const negative = high.neg === true;
  const [a, b] = negative ? [absolute(low), absolute(high)] : [high, low];
  let compared: string;
  if (a.k === "pow" && b.k === "pow") {
    const g = gcd(a.e, b.e);
    const base = (it: Pow): string => bigLatex(BigInt(it.b) ** BigInt(it.e / g));
    compared = `$${itemLatex(a)} = ${base(a)}^{${g}}$ e $${itemLatex(b)} = ${base(b)}^{${g}}$`;
  } else {
    const n = lcm(index(a), index(b));
    const powered = (it: Item): string => (it.k === "root" ? `$\\left(${itemLatex(it)}\\right)^{${n}} = ${bigLatex((BigInt(it.c) ** BigInt(it.n) * BigInt(it.r)) ** BigInt(n / it.n))}$` : "");
    compared = `${powered(a)} e ${powered(b)}`;
  }
  const order = negative ? `$${itemLatex(a)} > ${itemLatex(b)}$, e con il meno davanti il verso si inverte: $${itemLatex(low)} < ${itemLatex(high)}$` : `$${itemLatex(high)} > ${itemLatex(low)}$`;
  return `${claimLatex(c)} è **${c.truth ? "vera" : "falsa"}**: ${negative ? "senza segno, " : ""}${compared}, quindi ${order}.`;
}

function tolDraft(m: TolModel): ExerciseDraft {
  if (m.kind === "which") {
    return {
      prompt: `Senza calcolatrice: quale delle seguenti disuguaglianze è **${m.ask}**?`,
      answer: { kind: "choice", correct: claimLatex(m.right), wrong: m.wrong.map((c) => ({ error: c.error, value: claimLatex(c) })) },
      steps: [...[...m.wrong, m.right].map((c) => ({ text: claimReason(c) })), { text: `**Conclusione.** L'unica disuguaglianza ${m.ask} è ${claimLatex(m.right)}.` }],
      hints: [
        "Nessuna si decide a occhio: porta ogni coppia di numeri alla stessa scrittura.",
        "Potenze: stesso esponente, poi si confrontano le basi. Radici: si elevano i due numeri alla stessa potenza. Con il meno davanti il verso si inverte.",
      ],
    };
  }
  const { right, wrong, order, ask, g } = m;
  const all = [right, ...wrong.map((w) => w.item)];
  const shown = order.map((i) => all[i] ?? right);
  const negative = right.neg === true;
  const rewritten = shown.map((it) => `$${itemLatex(absolute(it))} = \\left(${it.b}^{${it.e / g}}\\right)^{${g}} = ${bigLatex(BigInt(it.b) ** BigInt(it.e / g))}^{${g}}$`).join("; ");
  const chain = [...shown].map((it) => absolute(it)).sort(cmp).map(itemLatex).join(" < ");
  return {
    prompt: `Senza calcolatrice: qual è il **${ask}** tra i numeri ${listOf(shown.map(itemText))}?`,
    answer: { kind: "choice", correct: itemText(right), wrong: wrong.map((w) => ({ error: w.error, value: itemText(w.item) })) },
    steps: [
      { text: `**Passo 1. Stesso esponente.** ${negative ? "Lascia da parte il meno. " : ""}Gli esponenti sono multipli di $${g}$: ${rewritten}.` },
      { text: `**Passo 2. Confronta le basi.** Con lo stesso esponente, tra numeri positivi, è maggiore la potenza con la base maggiore: $${chain}$.` },
      {
        text: negative
          ? `**Passo 3. Rimetti il meno.** Il verso si inverte: il ${ask} è quello che senza il segno è il ${ask === "maggiore" ? "più piccolo" : "più grande"}, cioè $${itemLatex(right)}$.`
          : `**Passo 3. La risposta.** Il ${ask} è $${itemLatex(right)}$: né l'esponente da solo né la base da sola bastano per decidere.`,
      },
    ],
    hints: [
      negative ? "Sono tutti negativi: decidi prima l'ordine dei numeri senza il segno, poi rovescialo." : "L'esponente più grande non vince per forza, e nemmeno la base più grande: servono potenze scritte nello stesso modo.",
      `Gli esponenti hanno un divisore comune grande: riscrivi ogni potenza come $(\\ldots)^{${g}}$ e confronta le basi.`,
    ],
  };
}

/** La verità di ogni opzione, ricalcolata con gli interi grandi. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const { answer, prompt } = exercise;
  if (answer.kind !== "choice") return false;
  const texts = [answer.correct, ...answer.wrong.map((w) => w.value)];
  if (m.kind === "which") {
    return [m.right, ...m.wrong].every((c, i) => {
      const holds = c.rel === "<" ? cmp(c.left, c.right) < 0 : cmp(c.left, c.right) > 0;
      return claimLatex(c) === texts[i] && holds === (i === 0 ? m.ask === "vera" : m.ask !== "vera");
    });
  }
  const items = [m.right, ...m.wrong.map((w) => w.item)];
  return items.every((it, i) => itemText(it) === texts[i] && prompt.includes(itemText(it)) && (i === 0 || cmp(m.right, it) * (m.ask === "maggiore" ? 1 : -1) > 0));
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(m: Model, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice" || exercise.answer.correct !== itemText(m.correct)) return false;
  // Ogni trappola è strettamente minore della giusta (confronto esatto con gli interi grandi).
  return m.traps.every((t) => cmp(t.item, m.correct) < 0) && [m.correct, ...m.traps.map((t) => t.item)].every((it) => exercise.prompt.includes(itemText(it)));
}

export default defineGenerator({
  code: "V1.M03.A11.g1",
  skill: "V1.M03.A11",
  lesson: "V1.M03.L09",
  title: "Confrontare numeri senza calcolatrice",
  levels: [1, 2, 3, 4],
  errors: [COMPARE, SIGN],
  limits: { maxInteger: 1000, maxDenominator: 1 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
