// V1.M02.A02.g1 — Criteri di divisibilità, quoziente e resto.
//
// Due forme di esercizio:
// - «Quale di questi numeri è divisibile per d?» (scelta multipla scritta a mano). All'indietro: si
//   sceglie un multiplo di d (la risposta giusta), poi tre numeri NON divisibili per d costruiti apposta
//   perché un criterio usato male li faccia sembrare divisibili (CALC.CRITERIO_DIVISIBILITA): ultima
//   cifra al posto della somma (per 3 e 9), somma multipla di 3 ma non di 9, una cifra al posto di due
//   (per 4), somma delle cifre al posto della differenza (per 11), per un divisore composto un solo
//   criterio o due criteri con fattori non coprimi (12 = 2 · 6, 18 = 3 · 6, 36 = 6 · 6, 45 = 3 · 15).
// - «Qual è il resto della divisione di a per b?» (numero). All'indietro: si scelgono quoziente e resto,
//   e a = q · b + r. Le sbagliate (CALC.RESTO_DIVISIONE): il quoziente al posto del resto, il resto con
//   un quoziente di meno (r + b, non minore di b), quanto manca al multiplo successivo (b − r).
//
// Livello 1: divisibilità per 3 o per 4 con numeri di tre cifre; resto con divisore di una cifra.
// Livello 2: divisibilità per 4, 9, 11 con numeri di quattro cifre; resto con divisore di due cifre.
// Livello 3: divisori composti (6, 12, 15, 18, 36, 45): servono due criteri con fattori coprimi.
// Livello 4 «TOL» (scelta multipla): «quale deduzione è sicuramente corretta?» sapendo che n è divisibile per
//   due numeri con un fattore in comune, che n diviso per a dà resto r, o che n è divisibile per a ma non
//   per a · p. Una sola affermazione vale per ogni n; le altre hanno un controesempio, che la soluzione mostra:
//   - CALC.CRITERIO_DIVISIBILITA: divisibile per 4 e per 6, quindi per 24 (i fattori non sono coprimi);
//   - CALC.RESTO_DIVISIONE: il resto 7 portato sotto un divisore più piccolo di 7, n + r al posto di n − r;
//   - LOG.INVERSA: divisibile per 4, quindi per 8 (vale il contrario);
//   - LOG.DA_UN_ESEMPIO: vera per il primo numero che viene in mente (12 non è divisibile per 8), non per tutti.
//
// Verifica: la divisibilità si controlla con la divisione vera (n mod d), il resto ricostruendo a dal
// testo e dividendo. Al livello 4 ipotesi e opzioni si rileggono dal testo e si provano sui numeri.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level } from "../../../esercizi";
import { num, type Expr } from "../../../motore/expr";
import { Rng } from "../../../motore/random/rng";
import { basicLevel } from "../../comuni/levels";
import { factorize, lcm, powersLatex } from "../../comuni/primes";

type Rng_ = GeneratorContext["rng"];

const CRITERION = "CALC.CRITERIO_DIVISIBILITA";
const REMAINDER = "CALC.RESTO_DIVISIONE";

type Divisor = 3 | 4 | 9 | 11 | 6 | 12 | 15 | 18 | 36 | 45;

type Model =
  | { readonly kind: "divisible"; readonly d: Divisor; readonly correct: number; readonly traps: readonly number[] }
  | { readonly kind: "remainder"; readonly b: number; readonly q: number; readonly r: number };

// ───────────────────────────── cifre ─────────────────────────────

const digits = (n: number): number[] => String(n).split("").map(Number);
const digitSum = (n: number): number => digits(n).reduce((s, d) => s + d, 0);
const lastTwo = (n: number): number => n % 100;
/** Differenza tra la somma delle cifre di posto dispari e quella di posto pari, contando da destra. */
const alternating = (n: number): number => digits(n).reverse().reduce((s, d, i) => s + (i % 2 === 0 ? d : -d), 0);

/** Un numero di `size` cifre che rispetta `test`, estratto con `rng`. */
function drawNumber(rng: Rng_, size: number, test: (n: number) => boolean): number {
  const min = 10 ** (size - 1);
  const max = 10 ** size - 1;
  for (;;) {
    const n = rng.int(min, max);
    if (test(n)) return n;
  }
}

/**
 * Le trappole per il divisore d: numeri non divisibili per d che un criterio usato male farebbe
 * sembrare divisibili. Ognuna è una funzione che dice se il numero è una buona trappola.
 */
function trapTests(d: Divisor): ((n: number) => boolean)[] {
  const not = (n: number): boolean => n % d !== 0;
  switch (d) {
    case 3:
      // Ultima cifra multipla di 3 (3, 6, 9), somma delle cifre non multipla di 3.
      return [(n) => not(n) && [3, 6, 9].includes(n % 10)];
    case 9:
      return [
        // Somma multipla di 3 ma non di 9.
        (n) => not(n) && digitSum(n) % 3 === 0,
        // Ultima cifra 9, somma non multipla di 9.
        (n) => not(n) && n % 10 === 9,
      ];
    case 4:
      return [
        // Ultima cifra 4 o 8, ma le ultime due non formano un multiplo di 4.
        (n) => not(n) && [4, 8].includes(n % 10),
        // Pari (ultima cifra 2 o 6), non multiplo di 4.
        (n) => not(n) && [2, 6].includes(n % 10),
      ];
    case 11:
      // La somma delle cifre è multipla di 11, la differenza a segni alterni no.
      return [(n) => not(n) && digitSum(n) % 11 === 0];
    case 6:
      return [(n) => not(n) && n % 3 === 0, (n) => not(n) && n % 2 === 0];
    case 12:
      // 12 = 2 · 6: divisibile per 2 e per 6 non basta; anche solo per 3, o solo per 4.
      return [(n) => not(n) && n % 6 === 0, (n) => not(n) && n % 4 === 0];
    case 15:
      return [(n) => not(n) && n % 5 === 0, (n) => not(n) && n % 3 === 0 && n % 10 === 3];
    case 18:
      // 18 = 3 · 6: divisibile per 3 e per 6 non basta.
      return [(n) => not(n) && n % 6 === 0, (n) => not(n) && n % 9 === 0];
    case 36:
      // 36 = 6 · 6 o 3 · 12: divisibile per 12 (cioè per 3 e per 4) non basta; anche per 9 e per 2.
      return [(n) => not(n) && n % 12 === 0, (n) => not(n) && n % 18 === 0];
    case 45:
      // 45 = 3 · 15: divisibile per 15 (per 3 e per 5) non basta.
      return [(n) => not(n) && n % 15 === 0, (n) => not(n) && n % 9 === 0];
  }
}

function buildDivisible(rng: Rng_, d: Divisor, size: number): Model {
  const correct = drawNumber(rng, size, (n) => n % d === 0 && (d !== 3 || ![3, 6, 9].includes(n % 10)) && (d !== 4 || n % 10 !== 4));
  const tests = trapTests(d);
  const traps: number[] = [];
  for (let i = 0; traps.length < 3; i++) {
    const test = tests[i % tests.length] as (n: number) => boolean;
    const n = drawNumber(rng, size, test);
    if (n !== correct && !traps.includes(n)) traps.push(n);
  }
  return { kind: "divisible", d, correct, traps };
}

function buildRemainder(rng: Rng_, level: Level): Model {
  for (;;) {
    const b = level === 1 ? rng.int(3, 9) : rng.int(11, 25);
    const q = level === 1 ? rng.int(4, 12) : rng.int(12, 45);
    const r = rng.int(1, b - 1);
    // Il quoziente, r + b e b − r devono essere diversi dal resto e tra loro.
    const values = new Set([r, q, r + b, b - r]);
    if (values.size === 4) return { kind: "remainder", b, q, r };
  }
}

function buildModel(level: Level, rng: Rng_): Model {
  switch (basicLevel(level)) {
    case 1: {
      const form = rng.pick(["three", "four", "remainder"] as const);
      return form === "remainder" ? buildRemainder(rng, 1) : buildDivisible(rng, form === "three" ? 3 : 4, 3);
    }
    case 2: {
      const form = rng.pick([4, 9, 9, 11, 11, "remainder"] as const);
      return form === "remainder" ? buildRemainder(rng, 2) : buildDivisible(rng, form, 4);
    }
    case 3:
      return buildDivisible(rng, rng.pick([6, 12, 12, 15, 18, 18, 36, 45] as const), 4);
  }
}

// ───────────────────────────── testo ─────────────────────────────

/** Perché un numero sembra divisibile per d (la trappola) e perché non lo è. */
function trapReason(d: Divisor, n: number): string {
  switch (d) {
    case 3:
      return `$${n}$ finisce con $${n % 10}$, ma la somma delle cifre è $${digitSum(n)}$, che non è multiplo di $3$`;
    case 9:
      return `la somma delle cifre di $${n}$ è $${digitSum(n)}$, che non è multiplo di $9$`;
    case 4:
      return `$${n}$ finisce con $${n % 10}$, ma le ultime due cifre formano $${lastTwo(n)}$, che non è multiplo di $4$`;
    case 11:
      return `per $${n}$ la differenza a segni alterni è $${alternating(n)}$, che non è multiplo di $11$`;
    case 6:
    case 12:
    case 15:
    case 18:
    case 36:
    case 45: {
      const [a, b] = coprimeFactors(d);
      const fails = n % a !== 0 ? a : b;
      return `$${n}$ non è divisibile per $${fails}$ (${factorCheck(fails, n)})`;
    }
  }
}

/** I due fattori coprimi con cui si controlla un divisore composto. */
function coprimeFactors(d: 6 | 12 | 15 | 18 | 36 | 45): readonly [number, number] {
  switch (d) {
    case 6:
      return [2, 3];
    case 12:
      return [3, 4];
    case 15:
      return [3, 5];
    case 18:
      return [2, 9];
    case 36:
      return [4, 9];
    case 45:
      return [5, 9];
  }
}

/** Che cosa dice il criterio di f (2, 3, 4, 5 o 9) sul numero n. */
function factorCheck(f: number, n: number): string {
  switch (f) {
    case 2:
      return `ultima cifra $${n % 10}$`;
    case 5:
      return `ultima cifra $${n % 10}$`;
    case 4:
      return `ultime due cifre $${lastTwo(n)}$`;
    default:
      return `somma delle cifre $${digitSum(n)}$`;
  }
}

/** Il controllo di un numero divisibile, criterio per criterio. */
function whyDivisible(d: Divisor, n: number): string {
  switch (d) {
    case 3:
      return `la somma delle cifre è $${digitSum(n)}$, multiplo di $3$`;
    case 9:
      return `la somma delle cifre è $${digitSum(n)}$, multiplo di $9$`;
    case 4:
      return `le ultime due cifre formano $${lastTwo(n)}$, multiplo di $4$`;
    case 11:
      return `la differenza a segni alterni è $${alternating(n)}$, multiplo di $11$`;
    default: {
      const [a, b] = coprimeFactors(d);
      return `è divisibile per $${a}$ (${factorCheck(a, n)}) e per $${b}$ (${factorCheck(b, n)})`;
    }
  }
}

function criterionText(d: Divisor): string {
  switch (d) {
    case 3:
    case 9:
      return `Per $${d}$ conta la somma delle cifre.`;
    case 4:
      return "Per $4$ conta il numero formato dalle ultime due cifre.";
    case 11:
      return "Per $11$ conta la differenza tra la somma delle cifre di posto dispari e quella delle cifre di posto pari, contando da destra.";
    default: {
      const [a, b] = coprimeFactors(d);
      return `$${d} = ${a} \\cdot ${b}$, e $${a}$ e $${b}$ non hanno divisori comuni oltre a $1$: un numero è divisibile per $${d}$ se lo è per $${a}$ e per $${b}$.`;
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  if (model.kind === "remainder") {
    const { b, q, r } = model;
    const a = q * b + r;
    const wrong: ExpectedWrong<Expr>[] = [
      { error: REMAINDER, value: num(q) },
      { error: REMAINDER, value: num(r + b) },
      { error: REMAINDER, value: num(b - r) },
    ];
    return {
      prompt: `Qual è il resto della divisione di $${a}$ per $${b}$? Rispondi con un numero naturale.`,
      answer: { kind: "number", correct: num(r), wrong, mode: exact },
      steps: [
        { text: `**Passo 1.** Il multiplo di $${b}$ più grande che non supera $${a}$ è $${q} \\cdot ${b} = ${q * b}$: il successivo, $${q + 1} \\cdot ${b} = ${(q + 1) * b}$, supera $${a}$.` },
        { text: `**Passo 2.** Quindi $${a} = ${q} \\cdot ${b} + ${r}$, con $0 \\le ${r} < ${b}$: il quoziente è $${q}$ e il resto è $${r}$.` },
      ],
      hints: ["Il resto è quello che avanza togliendo da $a$ il multiplo di $b$ più grande possibile, e deve essere minore di $b$.", `Cerca il multiplo di $${b}$ più vicino a $${a}$ senza superarlo.`],
    };
  }
  const { d, correct, traps } = model;
  return {
    prompt: `Quale di questi numeri è divisibile per $${d}$?`,
    answer: { kind: "choice", correct: `$${correct}$`, wrong: traps.map((n) => ({ error: CRITERION, value: `$${n}$` })) },
    steps: [
      { text: `**Passo 1.** ${criterionText(d)}` },
      { text: `**Passo 2.** $${correct}$: ${whyDivisible(d, correct)}. È divisibile per $${d}$: $${correct} = ${correct / d} \\cdot ${d}$.` },
      { text: `**Passo 3.** Gli altri no: ${traps.map((n) => trapReason(d, n)).join("; ")}.` },
    ],
    hints: [
      d <= 11 ? `Quale criterio vale per $${d}$? Guarda la tabella dei criteri.` : `Scrivi $${d}$ come prodotto di due numeri senza divisori comuni oltre a $1$.`,
      d === 3 || d === 9 ? "Somma le cifre: l'ultima cifra da sola non dice niente." : d === 4 ? "Guarda le ultime due cifre, non solo l'ultima." : d === 11 ? "Somma le cifre di posto dispari, poi quelle di posto pari (da destra), e fai la differenza." : "Controlla i due criteri: devono valere tutti e due.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un'affermazione su un naturale n; tutte dipendono solo dal resto di n, quindi si decidono provando i numeri. */
type Claim =
  /** «n è divisibile per d» (o «non è»). */
  | { readonly k: "divisible"; readonly d: number; readonly yes: boolean }
  /** «times · n diviso per d dà resto r». */
  | { readonly k: "remainder"; readonly times: 1 | 2; readonly d: number; readonly r: number }
  /** «n + c è divisibile per d». */
  | { readonly k: "shifted"; readonly c: number; readonly d: number };

interface TolModel {
  /** Quello che si sa di n. */
  readonly given: readonly Claim[];
  readonly right: Claim;
  readonly wrong: readonly { readonly claim: Claim; readonly error: ErrorCode }[];
}

const divisible = (d: number, yes = true): Claim => ({ k: "divisible", d, yes });
const remainder = (d: number, r: number, times: 1 | 2 = 1): Claim => ({ k: "remainder", times, d, r });

function holds(claim: Claim, n: number): boolean {
  switch (claim.k) {
    case "divisible":
      return (n % claim.d === 0) === claim.yes;
    case "remainder":
      return (claim.times * n) % claim.d === claim.r;
    case "shifted":
      return (n + claim.c) % claim.d === 0;
  }
}

/** I numeri che rispettano l'ipotesi, abbastanza da coprire ogni combinazione di resti dei divisori in gioco. */
function examples(given: readonly Claim[], claim: Claim): number[] {
  const period = [...given, claim].reduce((acc, c) => lcm(acc, c.d), 1);
  return Array.from({ length: 2 * period }, (_, i) => i + 1).filter((n) => given.every((g) => holds(g, n)));
}
/** Vera per ogni n che rispetta l'ipotesi. */
const follows = (given: readonly Claim[], claim: Claim): boolean => examples(given, claim).every((n) => holds(claim, n));
/** Il primo n che rispetta l'ipotesi e smentisce l'affermazione. */
const counterexample = (given: readonly Claim[], claim: Claim): number | undefined => examples(given, claim).find((n) => !holds(claim, n));

/** Due divisori con un fattore in comune: il loro prodotto è la trappola. */
const SHARED_PAIRS = [[4, 6], [6, 9], [6, 8], [8, 12], [9, 12], [10, 15], [4, 10], [6, 15], [12, 18], [6, 10], [10, 25], [9, 15], [12, 20], [15, 20], [6, 14], [14, 21], [10, 12]] as const;
/** «Divisibile per a ma non per a · p», con p primo che non divide a. */
const NOT_ALSO = [[4, 3], [4, 5], [6, 5], [8, 3], [9, 2], [10, 3], [12, 5], [5, 3], [15, 2], [14, 3], [6, 7], [9, 5], [8, 5], [3, 5], [7, 2], [12, 7]] as const;

type Slip = TolModel["wrong"][number];

/** Sa che n è divisibile per a e per b. */
function sharedFactors(rng: Rng_): TolModel | null {
  const [a, b] = rng.shuffle([...rng.pick(SHARED_PAIRS)]) as [number, number];
  const all = lcm(a, b);
  // Le deduzioni vere: i divisori di `all` (il mcm) che non dividono già a o b.
  const right = rng.pick(Array.from({ length: all }, (_, i) => i + 1).filter((d) => all % d === 0 && a % d !== 0 && b % d !== 0));
  const multiples = rng.shuffle([2 * a, 2 * b, 3 * a, 3 * b, a * a]).filter((d) => all % d !== 0 && d !== a * b && d <= 60);
  const absent = rng.shuffle([5, 7, 9, 8, 16, 11, 2 * all]).filter((d) => all % d !== 0);
  return assemble(rng, [divisible(a), divisible(b)], divisible(right), [
    { error: CRITERION, claim: divisible(a * b) },
    { error: "LOG.INVERSA", claim: divisible(multiples[0] ?? 2 * a) },
    ...absent.slice(0, 2).map((d): Slip => ({ error: "LOG.DA_UN_ESEMPIO", claim: divisible(d, false) })),
    ...multiples.slice(1).map((d): Slip => ({ error: "LOG.INVERSA", claim: divisible(d) })),
  ]);
}

/** Sa che n diviso per a dà resto r. */
function knownRemainder(rng: Rng_): TolModel | null {
  const a = rng.pick([6, 8, 9, 10, 12, 12, 14, 15, 16, 18, 20, 21, 24, 28, 30] as const);
  const r = rng.int(2, a - 1);
  const divisors = Array.from({ length: a - 1 }, (_, i) => i + 1).filter((d) => d > 1 && a % d === 0);
  // I divisori per cui r non è più un resto: lì sta la domanda.
  const small = rng.shuffle(divisors.filter((d) => d <= r));
  const main = small[0];
  if (main === undefined) return null;
  const truths: Claim[] = [
    r % main === 0 ? divisible(main) : remainder(main, r % main),
    r % main === 0 ? divisible(main) : remainder(main, r % main),
    { k: "shifted", c: a - r, d: a },
    ...(2 * r > a ? [remainder(a, 2 * r - a, 2)] : []),
  ];
  const right = rng.pick(truths);
  const other = small.find((d) => d !== main) ?? main;
  return assemble(rng, [remainder(a, r)], right, [
    // Il resto portato pari pari sotto un divisore più piccolo.
    { error: REMAINDER, claim: remainder(right.k === "divisible" || right.k === "remainder" ? other : main, r) },
    // Quello che avanza preso per quello che manca.
    { error: REMAINDER, claim: { k: "shifted", c: r, d: a } },
    { error: "LOG.INVERSA", claim: remainder(2 * a, r) },
    { error: "LOG.DA_UN_ESEMPIO", claim: divisible(r) },
    { error: REMAINDER, claim: remainder(a, 2 * r, 2) },
    { error: "LOG.INVERSA", claim: remainder(3 * a, r) },
  ]);
}

/** Sa che n è divisibile per a ma non per a · p. */
function notAlso(rng: Rng_): TolModel | null {
  const [a, p] = rng.pick(NOT_ALSO);
  const m = a * p;
  const multiplesOfP = [p, p, 2 * p, 3 * p].filter((d) => a % d !== 0 && d !== m);
  const right = p === 2 && rng.bool() ? remainder(m, a) : divisible(rng.pick(multiplesOfP), false);
  const doubles = rng.shuffle([2 * a, 3 * a, 4 * a]).filter((d) => d % m !== 0);
  const absent = rng.shuffle([2, 3, 5, 7, 8, 9, 11]).filter((d) => a % d !== 0 && d % p !== 0);
  return assemble(rng, [divisible(a), divisible(m, false)], right, [
    // Non per a · p, quindi per nessun altro multiplo di a (vero per n = a).
    { error: "LOG.DA_UN_ESEMPIO", claim: divisible(doubles[0] ?? 2 * a, false) },
    { error: REMAINDER, claim: remainder(m, p === 2 ? 1 : a) },
    { error: "LOG.INVERSA", claim: divisible(doubles[1] ?? 4 * a) },
    ...absent.slice(0, 2).map((d): Slip => ({ error: "LOG.DA_UN_ESEMPIO", claim: divisible(d, false) })),
  ]);
}

/** Tiene le sbagliate davvero false, su divisori diversi tra loro; null se non sono quattro o se la giusta ripete l'ipotesi. */
function assemble(rng: Rng_, given: readonly Claim[], right: Claim, slips: readonly Slip[]): TolModel | null {
  const seen = new Set([claimText(right), ...given.map(claimText)]);
  if (seen.size < given.length + 1 || !follows(given, right)) return null;
  const wrong: Slip[] = [];
  for (const slip of slips) {
    // «n è divisibile per 8» e «n non è divisibile per 8» insieme direbbero che nessuna delle due è sicura.
    const twin = [right, ...wrong.map((w) => w.claim)].some((c) => c.k === "divisible" && slip.claim.k === "divisible" && c.d === slip.claim.d);
    if (twin || seen.has(claimText(slip.claim)) || (slip.claim.k === "remainder" && slip.claim.r === 0) || follows(given, slip.claim)) continue;
    seen.add(claimText(slip.claim));
    wrong.push(slip);
  }
  return wrong.length >= TOL_WRONG ? { given, right, wrong: wrong.slice(0, TOL_WRONG) } : null;
}

function buildLevel4(rng: Rng_): TolModel {
  const form = rng.pick([sharedFactors, sharedFactors, knownRemainder, knownRemainder, knownRemainder, notAlso] as const);
  for (;;) {
    const model = form(rng);
    if (model) return model;
  }
}

function claimText(claim: Claim): string {
  switch (claim.k) {
    case "divisible":
      return `$n$ ${claim.yes ? "" : "non "}è divisibile per $${claim.d}$`;
    case "remainder":
      return `$${claim.times === 1 ? "" : claim.times}n$ diviso per $${claim.d}$ dà resto $${claim.r}$`;
    case "shifted":
      return `$n + ${claim.c}$ è divisibile per $${claim.d}$`;
  }
}

function tolPrompt({ given }: TolModel): string {
  const [first, second] = given as readonly [Claim, Claim | undefined];
  const known = first.k === "remainder"
    ? `Un numero naturale $n$, diviso per $${first.d}$, dà resto $${first.r}$.`
    : second?.k === "divisible" && !second.yes
      ? `Un numero naturale $n$ è divisibile per $${first.d}$ ma non per $${second.d}$.`
      : `Un numero naturale $n$ è divisibile per $${first.d}$ e per $${second?.d ?? 1}$.`;
  return `${known} Quale deduzione è sicuramente corretta?`;
}

/** Che cosa succede all'affermazione per quel numero: «$24$ è divisibile per $8$», «$19$ diviso per $24$ dà resto $19$». */
function factAbout(claim: Claim, n: number): string {
  switch (claim.k) {
    case "divisible":
      return `$${n}$ ${n % claim.d === 0 ? "è" : "non è"} divisibile per $${claim.d}$`;
    case "remainder":
      return `$${claim.times === 1 ? n : `${claim.times} \\cdot ${n} = ${claim.times * n}`}$ diviso per $${claim.d}$ dà resto $${(claim.times * n) % claim.d}$`;
    case "shifted":
      return `$${n} + ${claim.c} = ${n + claim.c}$ non è divisibile per $${claim.d}$`;
  }
}

/** Perché la deduzione giusta vale sempre. */
function whyRight({ given, right }: TolModel): string {
  const [first, second] = given as readonly [Claim, Claim | undefined];
  if (first.k === "remainder") {
    const { d: a, r } = first;
    const start = `$n = q \\cdot ${a} + ${r}$ per qualche naturale $q$.`;
    if (right.k === "shifted") return `${start} Aggiungendo $${right.c}$ si arriva al multiplo successivo: $n + ${right.c} = q \\cdot ${a} + ${a} = (q + 1) \\cdot ${a}$.`;
    if (right.k === "remainder" && right.times === 2) return `${start} Raddoppiando, $2n = 2q \\cdot ${a} + ${2 * r}$; ma $${2 * r}$ non è un resto, perché ci sta ancora un $${a}$: $${2 * r} = ${a} + ${right.r}$.`;
    const rest = r % right.d;
    return `${start} $${a}$ è multiplo di $${right.d}$, quindi $q \\cdot ${a}$ lo è: conta solo $${r} = ${Math.floor(r / right.d)} \\cdot ${right.d}${rest === 0 ? "" : ` + ${rest}`}$${rest === 0 ? ", che è multiplo anche lui" : ""}.`;
  }
  const a = first.d;
  const m = second?.d ?? 1;
  if (second?.k === "divisible" && !second.yes) {
    if (right.k === "remainder") return `I multipli di $${a}$, divisi per $${m} = 2 \\cdot ${a}$, danno resto $0$ oppure $${a}$. Il resto $0$ è escluso, perché $n$ non è divisibile per $${m}$: resta $${a}$.`;
    const p = m / a;
    const absurd = right.d === p ? `insieme alla divisibilità per $${a}$ sarebbe divisibile per $${m}$` : `lo sarebbe anche per $${p}$ e quindi, insieme alla divisibilità per $${a}$, per $${m}$`;
    return `$${m} = ${a} \\cdot ${p}$, e $${a}$ e $${p}$ non hanno divisori comuni oltre a $1$. Se $n$ fosse divisibile per $${right.d}$, ${absurd}: impossibile.`;
  }
  const all = lcm(a, m);
  const primes = (n: number): string => powersLatex(factorize(n));
  const goal = right.d === all ? "" : ` Quindi lo è anche per $${right.d}$, che divide $${all}$: $${all} = ${all / right.d} \\cdot ${right.d}$.`;
  return `$${a} = ${primes(a)}$ e $${m} = ${primes(m)}$: tra i fattori primi di $n$ ci sono quelli di tutti e due i numeri, ma quelli in comune possono essere gli stessi e si contano una volta sola. Di sicuro $n$ è divisibile per $${primes(all)} = ${all}$, non per $${a} \\cdot ${m} = ${a * m}$.${goal}`;
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { given, right, wrong } = model;
  return {
    prompt: tolPrompt(model),
    answer: { kind: "choice", correct: claimText(right), wrong: wrong.map((w) => ({ error: w.error, value: claimText(w.claim) })) },
    steps: [
      { text: "**Passo 1. Che cosa vuol dire «sicuramente».** Una deduzione è corretta se vale per **ogni** $n$ che rispetta l'ipotesi: un esempio non basta per accettarla, ma un controesempio basta per scartarla." },
      { text: `**Passo 2. La deduzione corretta**: ${claimText(right)}. ${whyRight(model)}` },
      ...wrong.map((w, i) => {
        const n = counterexample(given, w.claim) ?? 0;
        return { text: `${i === 0 ? "**Passo 3. I controesempi.** " : ""}«${claimText(w.claim).replace(/^./, (c) => c.toUpperCase())}» è falsa per $n = ${n}$: ${factAbout(w.claim, n)}.` };
      }),
    ],
    hints: [
      given[0]?.k === "remainder" ? `Scrivi $n = q \\cdot ${given[0].d} + ${given[0].r}$ e prova i primi valori: $q = 0$, $q = 1$, $q = 2$.` : "Scrivi i primi tre o quattro numeri che rispettano l'ipotesi, non solo il primo.",
      "Prova ogni opzione su quei numeri: ne basta uno che la smentisce per scartarla. Quella che resta va giustificata.",
    ],
  };
}

/** Rilegge un'affermazione dal testo e la trasforma in una condizione su n. */
function readClaim(text: string): ((n: number) => boolean) | null {
  const div = /^\$n( \+ (\d+))?\$ (non )?è divisibile per \$(\d+)\$$/.exec(text);
  if (div) return (n) => ((n + Number(div[2] ?? 0)) % Number(div[4]) === 0) === (div[3] === undefined);
  const rem = /^\$(\d*)n\$ diviso per \$(\d+)\$ dà resto \$(\d+)\$$/.exec(text);
  if (rem) return (n) => (Number(rem[1] || 1) * n) % Number(rem[2]) === Number(rem[3]);
  return null;
}

/** L'ipotesi e le opzioni si rileggono dal testo mostrato e si provano su tutti i numeri fino a 5.000. */
function checkTol(exercise: Exercise): boolean {
  const { answer, prompt } = exercise;
  const [known = ""] = prompt.split(". ");
  const byRemainder = /diviso per \$(\d+)\$, dà resto \$(\d+)\$/.exec(known);
  const byDivisors = /divisibile per \$(\d+)\$ (e|ma non) per \$(\d+)\$/.exec(known);
  const given = byRemainder
    ? (n: number): boolean => n % Number(byRemainder[1]) === Number(byRemainder[2])
    : byDivisors
      ? (n: number): boolean => n % Number(byDivisors[1]) === 0 && (n % Number(byDivisors[3]) === 0) === (byDivisors[2] === "e")
      : null;
  if (answer.kind !== "choice" || !given) return false;
  const candidates = Array.from({ length: 5001 }, (_, n) => n).filter(given);
  return [answer.correct, ...answer.wrong.map((w) => w.value)].every((text, i) => {
    const claim = readClaim(text);
    return claim !== null && candidates.every(claim) === (i === 0);
  });
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(model: Model, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (model.kind === "remainder") {
    const match = /divisione di \$(\d+)\$ per \$(\d+)\$/.exec(exercise.prompt);
    if (!match || answer.kind !== "number" || answer.correct.kind !== "num") return false;
    const a = Number(match[1]);
    const b = Number(match[2]);
    return answer.correct.value.eq(a % b);
  }
  if (answer.kind !== "choice") return false;
  const value = (text: string): number => Number(text.replace(/\$/g, ""));
  const d = Number(/divisibile per \$(\d+)\$/.exec(exercise.prompt)?.[1]);
  return value(answer.correct) % d === 0 && answer.wrong.every((w) => value(w.value) % d !== 0) && model.d === d;
}

export default defineGenerator({
  code: "V1.M02.A02.g1",
  skill: "V1.M02.A02",
  lesson: "V1.M02.L02",
  title: "Criteri di divisibilità, quoziente e resto",
  levels: [1, 2, 3, 4],
  errors: [CRITERION, REMAINDER, "LOG.INVERSA", "LOG.DA_UN_ESEMPIO"],
  limits: { maxInteger: 10_000, maxDenominator: 1 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
