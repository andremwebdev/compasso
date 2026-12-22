// Le deduzioni sui numeri interi di V1.M15.A01.g1 (livelli 2 e 3): ipotesi e affermazioni possibili.
//
// Ogni funzione sceglie i numeri dell'ipotesi e propone molte affermazioni, senza dire quali sono vere: lo
// decide `judge`, provando i casi (`comuni/integer-claims.ts`). Il codice dell'errore di quelle false si ricava
// allo stesso modo, quando si può:
//   - ALG.COEFFICIENTE_INVERTITO: sarebbe vera con a = pk, b = qk (3a = 2b letto a = 3k, b = 2k);
//   - LOG.INVERSA: da lei segue l'ipotesi, non viceversa;
//   - LOG.DA_UN_ESEMPIO: vale per il caso più semplice.
// Gli altri codici sono scritti accanto alle affermazioni che nascono da quell'errore.

import type { GeneratorContext } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import { ONE_EXAMPLE, type Judged, type Question, type Shape } from "./deductions";
import {
  A, AB, B, both, claimText, counterexample, either, factText, firstCase, gcd, holdsAt, ifThen, implies, isAlwaysTrue, lcm, less, linear,
  multiple, notMultiple, numeratorAt, over, parity, pointText, poly, proofText, properDivisors, quantityLatex, rest,
  type Claim, type IntegerHypothesis, type Parametric, type Quantity,
} from "./integer-claims";

type Rng_ = GeneratorContext["rng"];
type Point = readonly [number, number];

const CONVERSE = "LOG.INVERSA";
const REMAINDER = "CALC.RESTO_DIVISIONE";
const CRITERION = "CALC.CRITERIO_DIVISIBILITA";

/** Un'affermazione da giudicare. */
interface Candidate {
  readonly claim: Claim;
  /** Se è falsa, l'errore da cui nasce e la sua spiegazione; se manca lo ricava `judge`. */
  readonly error?: ErrorCode;
  readonly note?: string;
  /** Se è vera, perché; se manca si dimostra con il parametro k. Vuoto: nessuna spiegazione, quindi mai la giusta. */
  readonly why?: string;
}

interface Setting {
  readonly hypothesis: IntegerHypothesis;
  /** I casi che vengono in mente per primi. */
  readonly simple: readonly Point[];
  /** I numeri scritti con k, quando ne basta uno. */
  readonly family?: Parametric;
}

const shapeOf = (claim: Claim): Shape => {
  switch (claim.k) {
    case "multiple":
      return claim.yes ? "multiplo" : "non multiplo";
    case "parity":
      return "parità";
    case "rest":
      return "resto";
    case "less":
      return "confronto";
    case "both":
      return "e";
    case "either":
      return "oppure";
    case "if":
      return "se";
  }
};

const quoted = (text: string): string => `«${text}»`;
/** La frase sull'errore, dopo il controesempio. */
const CONVERSE_NOTE = "È la deduzione al contrario: da questa affermazione segue l'ipotesi, non viceversa.";

/** I valori nei primi casi, per riconoscere due affermazioni che dicono la stessa cosa. */
function signatureOf(hypothesis: IntegerHypothesis, claim: Claim): string {
  let signature = "";
  firstCase(hypothesis, 60, (a, b) => {
    signature += holdsAt(claim, a, b) ? "1" : "0";
    return signature.length === 40;
  });
  return signature;
}

/** Decide ogni affermazione provando i casi. Quelle ovvie, senza dimostrazione o senza un errore preciso si scartano. */
function judge({ hypothesis, simple, family }: Setting, candidates: readonly Candidate[]): Judged[] {
  const { letters, ratio } = hypothesis;
  return candidates.flatMap(({ claim, error, note, why }): Judged[] => {
    const text = claimText(claim, letters);
    const base = { text, shape: shapeOf(claim), signature: signatureOf(hypothesis, claim) };
    const against = counterexample(hypothesis, claim);
    if (against === null) {
      // «$a < b$» si dimostra solo sulla famiglia a = qk, b = pk.
      if (isAlwaysTrue(letters, claim) || (claim.k === "less" && !ratio)) return [];
      const proof = why ?? (family ? proofText(claim, letters, family) : null);
      return !proof ? [] : [{ ...base, error: null, why: proof }];
    }
    const refuted = `${quoted(text)} è falsa: per ${pointText(letters, against)}, ${factText(claim, letters, against)}.`;
    const wrong = (code: ErrorCode, reason: string): Judged[] => [{ ...base, error: code, why: `${refuted} ${reason}` }];
    if (error) return wrong(error, note ?? "");
    if (ratio && counterexample({ letters, claim: null, ratio: { a: ratio.b, b: ratio.a } }, claim) === null) {
      return wrong("ALG.COEFFICIENTE_INVERTITO", `Sarebbe vera con $a = ${ratio.b}k$ e $b = ${ratio.a}k$, cioè con i coefficienti scambiati.`);
    }
    if (hypothesis.claim && implies(letters, claim, hypothesis.claim)) return wrong(CONVERSE, CONVERSE_NOTE);
    const example = simple.find(([a, b]) => holdsAt(claim, a, b));
    return example ? wrong(ONE_EXAMPLE, `Per ${pointText(letters, example)} era vera, ma un esempio a favore non basta.`) : [];
  });
}

const ASK = "Quale deduzione è corretta?";
const TRY_HINT = "Prova ogni opzione su più di un caso: ne basta uno che la smentisce per scartarla. Quella che resta si dimostra.";

// ───────────────────────────── livello 2: un numero n ─────────────────────────────

const N = linear(1);
const square: Quantity = poly([1, 2, 0]);
/** I numeri con abbastanza divisori da dare affermazioni diverse. */
const BASES = [6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25, 26, 27, 28, 30, 33, 35, 36, 40, 42, 45] as const;

/** Le affermazioni su n = base·k + r (r = 0: n è multiplo di base). */
function aboutOne(rng: Rng_, base: number, r: number): Candidate[] {
  const divisors = properDivisors(base);
  const divisor = (): number => rng.pick(divisors);
  // Per «non è multiplo di» e per i resti: né 2 (si dice pari o dispari) né divisori insoliti.
  const visible = divisors.filter((d) => d > 2);
  const strangers = [3, 4, 5, 6, 7, 8, 9, 10].filter((d) => base % d !== 0);
  const first = r === 0 ? base : r;
  const list: Candidate[] = [];
  const add = (...claims: Claim[]): void => void list.push(...claims.map((claim) => ({ claim })));

  // Multipli e non multipli, di n e di quantità costruite con n.
  const c = rng.int(1, 9);
  const d = divisor();
  add(multiple(linear(1, 0, d * rng.int(1, 3) - (r % d === 0 ? 0 : r % d)), d));
  for (const d2 of rng.shuffle(visible).slice(0, 2)) add(notMultiple(linear(1, 0, c), d2), notMultiple(linear(1, 0, rng.int(1, 9)), d2));
  const last = rng.pick([5, 10]);
  const [e1 = 7, e2 = 7] = rng.shuffle(strangers);
  add(notMultiple(N, e1), notMultiple(linear(1, 0, c), e2), rest(N, last, first % last));
  // Un numero che divide n + s per il primo caso, ma non è legato alla base.
  const s = rng.int(1, 9);
  add(...properDivisors(first + s).filter((e) => base % e !== 0 && e > 2 && e <= 12).slice(-1).map((e) => multiple(linear(1, 0, s), e)));
  const times = rng.pick([2, 3]);
  if (r === 0) {
    add(multiple(N, divisor()), multiple(N, 2 * base), multiple(N, 3 * base), multiple(linear(times), times * base));
    const e = divisor();
    add(multiple(square, e * e), multiple(square, base * e), multiple(linear(times), 2 * times * base));
    // Il quoziente: n : e è multiplo di base : e.
    const part = divisor();
    add(multiple(over(N, part), base / part), parity(over(N, part), true), parity(over(N, base), false), parity(over(N, divisor()), false));
  } else {
    const missing = base - r;
    list.push(
      { claim: rest(N, base, r) },
      { claim: rest(N, base, missing), error: REMAINDER, note: `$${missing}$ è quanto manca per arrivare a un multiplo di $${base}$, non quello che avanza.` },
      { claim: multiple(linear(1, 0, -r), base) },
      { claim: rest(N, 2 * base, r) },
      { claim: multiple(linear(times, 0, times * missing), times * base) },
    );
    // n − 5 potrebbe essere negativo: solo se il primo n è abbastanza grande.
    if (r > missing) list.push({ claim: multiple(linear(1, 0, -missing), base), error: REMAINDER, note: `Per arrivare a un multiplo di $${base}$ i $${missing}$ si aggiungono, non si tolgono.` });
    const spare = visible.length > 0 ? rng.pick(visible) : base;
    add(rest(N, spare, r % spare));
    if (r > spare) list.push({ claim: rest(N, spare, r), error: REMAINDER, note: `Un resto è sempre minore del divisore: $${r}$ non può essere il resto della divisione per $${spare}$.` });
    if (r > 2) add(multiple(N, r));
  }
  // Pari e dispari.
  for (const q of [N, linear(1, 0, c), square, linear(3, 0, rng.int(1, 9))]) add(parity(q, true), parity(q, false));
  // Un resto 0 non si dice così: «è multiplo di».
  return list.filter(({ claim }) => claim.k !== "rest" || claim.r !== 0);
}

const firstCases = (base: number, r: number): string => `$n = ${[0, 1, 2, 3].map((k) => base * k + r).join(", ")}, \\dots$`;

/** «n è multiplo di 12», «6n è multiplo di 8», «n + 5 è multiplo di 12». */
function oneNumber(rng: Rng_): Question {
  const form = rng.pick(["plain", "scaled", "shifted", "shifted"] as const);
  const ask = (claim: Claim, base: number, r: number, known: string, given: string): Question => ({
    prompt: `${known} ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** ${given}`,
    hints: [`Quali sono i primi tre o quattro numeri $n$ che rispettano l'ipotesi? Non fermarti al primo.`, TRY_HINT],
    options: judge(
      { hypothesis: { letters: "n", claim }, simple: [[r === 0 ? base : r, 0]], family: { a: [base, r], b: [0, 0] } },
      aboutOne(rng, base, r),
    ),
  });
  switch (form) {
    case "plain": {
      const base = rng.pick(BASES);
      return ask(multiple(N, base), base, 0, `Un numero naturale $n$ è multiplo di $${base}$.`, `$n = ${base}k$, con $k$ naturale: ${firstCases(base, 0)}`);
    }
    case "scaled": {
      const base = rng.pick(BASES.filter((b) => b <= 24));
      const common = rng.pick([1, 2, 3, 4]);
      const factor = rng.pick([1, 2, 3, 5, 7].filter((f) => gcd(f, base) === 1 && f * common > 1));
      const [times, whole] = [factor * common, base * common];
      const coprime = (f: number): string => `$${f}$ e $${base}$ non hanno divisori comuni oltre a $1$, quindi è $n$ a essere multiplo di $${base}$`;
      const reduced = factor === 1 ? `$n$ è multiplo di $${base}$` : `$${factor}n$ è multiplo di $${base}$; ${coprime(factor)}`;
      return ask(
        multiple(linear(times), whole), base, 0, `Di un numero naturale $n$ sai che $${times}n$ è multiplo di $${whole}$.`,
        `$${times}n$ è multiplo di $${whole}$${common === 1 ? `; ${coprime(times)}` : `: dividendo per il fattore comune $${common}$, ${reduced}`}. Si scrive $n = ${base}k$, con $k$ naturale: ${firstCases(base, 0)}`,
      );
    }
    case "shifted": {
      const base = rng.pick(BASES.filter((b) => b <= 24));
      const r = rng.int(1, base - 1);
      return ask(
        multiple(linear(1, 0, base - r), base), base, r, `Di un numero naturale $n$ sai che $n + ${base - r}$ è multiplo di $${base}$.`,
        `$n + ${base - r}$ è un multiplo di $${base}$, quindi $n$ supera di $${base} - ${base - r} = ${r}$ il multiplo prima: $n = ${base}k + ${r}$, con $k$ naturale, cioè ${firstCases(base, r)}`,
      );
    }
  }
}

/** Due divisori senza fattori in comune con prodotto m, se ci sono. */
const coprimePairs = (m: number): [number, number][] => properDivisors(m).filter((u) => u < m / u && gcd(u, m / u) === 1).map((u) => [u, m / u]);
/** Due divisori di m con un fattore in comune: insieme non bastano, anche se il prodotto è multiplo di m. */
const sharedPairs = (m: number): [number, number][] =>
  properDivisors(m).flatMap((u) => properDivisors(m).filter((v) => u < v && v % u !== 0 && lcm(u, v) < m && (u * v) % m === 0).map((v): [number, number] => [u, v]));

/** La domanda al contrario: quale informazione basta per dedurre che n è multiplo di m? */
function enough(rng: Rng_): Question {
  const m = rng.pick([12, 12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 60] as const);
  const target = multiple(N, m);
  const candidates: Candidate[] = [];
  const add = (claim: Claim, why?: string, error?: ErrorCode, note?: string): void =>
    void candidates.push({ claim, ...(why === undefined ? {} : { why }), ...(error ? { error } : {}), ...(note ? { note } : {}) });
  const j = rng.int(2, 5);
  add(multiple(N, j * m), `$n = ${j * m}k = ${m} \\cdot ${j}k$`);
  const pairs = coprimePairs(m);
  if (pairs.length > 0) {
    const [u, v] = rng.shuffle([...rng.pick(pairs)]) as [number, number];
    add(both(multiple(N, u), multiple(N, v)), `$${u}$ e $${v}$ non hanno divisori comuni oltre a $1$, quindi un multiplo di tutti e due è multiplo del prodotto, $${u} \\cdot ${v} = ${m}$`);
    add(either(multiple(N, u), multiple(N, v)));
  }
  for (const [u, v] of rng.shuffle(sharedPairs(m)).slice(0, 2)) {
    const all = lcm(u, v);
    add(both(multiple(N, u), multiple(N, v)), undefined, CRITERION, `$${u}$ e $${v}$ hanno il divisore comune $${gcd(u, v)}$: insieme garantiscono solo un multiplo del loro mcm, $${all}$, non del prodotto.`);
  }
  // Due multipli di m: basta l'uno o l'altro.
  const [k1, k2] = rng.pick([[2, 3], [2, 5], [3, 4], [3, 5]] as const);
  add(either(multiple(N, k1 * m), multiple(N, k2 * m)), `$${k1 * m} = ${k1} \\cdot ${m}$ e $${k2 * m} = ${k2} \\cdot ${m}$: in tutti e due i casi $n$ è multiplo di $${m}$`);
  for (const d of rng.shuffle(properDivisors(m)).slice(0, 2)) add(multiple(N, d));
  for (const c of rng.shuffle([2, 3, 4, 5, 7]).slice(0, 3)) {
    add(multiple(linear(c), c * m), `da $${c}n = ${c * m}k$, dividendo per $${c}$, si ha $n = ${m}k$`);
    if (c * m <= 200) add(multiple(linear(c), m), `$${c}$ e $${m}$ non hanno divisori comuni oltre a $1$, quindi il fattore $${m}$ sta tutto in $n$`);
  }
  add(multiple(square, m), undefined);
  const shift = rng.pick([1, 2, 3]) * m;
  add(multiple(linear(1, 0, shift), m), `$${shift}$ è multiplo di $${m}$: togliendolo da un multiplo di $${m}$ si ottiene ancora un multiplo di $${m}$`);
  const d = rng.pick(properDivisors(m));
  add(multiple(linear(1, 0, m), d));
  add(multiple(over(N, d), m / d), `$n$ diviso $${d}$ è $${m / d}k$, quindi $n = ${d} \\cdot ${m / d}k = ${m}k$`);

  const options = candidates.flatMap(({ claim, why, error, note }): Judged[] => {
    const text = claimText(claim, "n");
    const against = counterexample({ letters: "n", claim }, target);
    let signature = "";
    for (let n = 1; n <= 240; n++) signature += holdsAt(claim, n, 0) ? "1" : "0";
    const base = { text, shape: shapeOf(claim), signature };
    if (against === null) return why === undefined ? [] : [{ ...base, error: null, why }];
    const refuted = `${quoted(text)} non basta: per ${pointText("n", against)}, ${factText(claim, "n", against)}, ma $n$ non è multiplo di $${m}$.`;
    if (error) return [{ ...base, error, why: `${refuted} ${note ?? ""}`.trim() }];
    return implies("n", target, claim)
      ? [{ ...base, error: "LOG.NECESSARIA_SUFFICIENTE", why: `${refuted} È una condizione necessaria (vale per tutti i multipli di $${m}$), non sufficiente.` }]
      : [];
  });
  return {
    prompt: `Quale di queste informazioni, da sola, basta per dedurre che il numero naturale $n$ è multiplo di $${m}$?`,
    given: `**Passo 1. Che cosa si cerca.** Una condizione **sufficiente**: ogni numero che la rispetta deve essere multiplo di $${m}$. Se un numero la rispetta e non è multiplo di $${m}$, l'informazione non basta.`,
    hints: [
      `Per ogni opzione cerca un numero che la rispetta ma non è multiplo di $${m}$.`,
      `Chiediti in che verso va la deduzione: tutti i multipli di $${m}$ sono così, oppure tutti i numeri fatti così sono multipli di $${m}$?`,
    ],
    options,
  };
}

export const integerQuestion2 = (rng: Rng_): Question => (rng.int(1, 3) === 1 ? enough(rng) : oneNumber(rng));

// ───────────────────────────── livello 3: due numeri a e b ─────────────────────────────

/** pa = qb: a = qk, b = pk. */
function ratioQuestion(rng: Rng_): Question {
  const [p, q] = rng.pick(RATIOS);
  const family: Parametric = { a: [q, 0], b: [p, 0] };
  const quantities: Quantity[] = [
    linear(1, 1), AB, linear(2, 1), linear(1, 2), linear(1, 3), linear(3, 1), poly([1, 2, 0], [1, 0, 2]), poly([1, 2, 1]), poly([1, 1, 2]), linear(q < p ? -1 : 1, q < p ? 1 : -1),
  ].map((quantity) => (quantity.terms[0]?.c === -1 ? { ...quantity, terms: [...quantity.terms].reverse() } : quantity));
  const candidates: Candidate[] = [];
  const add = (...claims: Claim[]): void => void candidates.push(...claims.map((claim) => ({ claim })));
  add(multiple(A, q), multiple(B, p), multiple(A, p), multiple(B, q));
  for (const quantity of rng.shuffle(quantities).slice(0, 6)) {
    const [value, swapped] = [Math.abs(numeratorAt(quantity, q, p)), Math.abs(numeratorAt(quantity, p, q))];
    if (value > 1 && value <= 100) add(multiple(quantity, value));
    if (swapped > 1 && swapped <= 100) add(multiple(quantity, swapped));
    add(parity(quantity, true), parity(quantity, false));
    if (value % 4 === 2) add(both(parity(quantity, true), notMultiple(quantity, 4)));
  }
  add(parity(A, q % 2 === 0), parity(B, p % 2 === 0));
  add(either(parity(A, true), parity(B, true)), either(parity(A, false), parity(B, false)));
  add(both(multiple(A, q), multiple(B, p)), both(multiple(A, p), multiple(B, q)));
  add(less(A, B), less(B, A));
  const c = rng.int(2, 3);
  add(less(linear(c), B), less(B, linear(c)), less(A, linear(0, c)), less(linear(0, c), A));
  return {
    prompt: `Siano $a$ e $b$ interi positivi con $${p}a = ${q}b$. ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** $${q}b$ è multiplo di $${p}$, e $${p}$ e $${q}$ non hanno divisori comuni oltre a $1$: quindi $b$ è multiplo di $${p}$, $b = ${p}k$. Allora $${p}a = ${q} \\cdot ${p}k$, cioè $a = ${q}k$, con $k$ intero positivo.`,
    hints: ["Quali coppie rispettano l'ipotesi? Trova la più piccola, poi almeno altre due.", `Scrivi $a$ e $b$ con un solo numero $k$: qual è multiplo di $${p}$ e quale di $${q}$? Poi sostituisci in ogni opzione.`],
    options: judge({ hypothesis: { letters: "ab", claim: null, ratio: { a: q, b: p } }, simple: [[q, p]], family }, candidates),
  };
}
const RATIOS: readonly (readonly [number, number])[] = [2, 3, 4, 5, 6, 7, 8, 9].flatMap((p) => [2, 3, 4, 5, 6, 7, 8, 9].filter((q) => gcd(p, q) === 1).map((q): readonly [number, number] => [p, q]));

/** ab è multiplo di m = p·q, con p e q primi diversi. */
function productQuestion(rng: Rng_): Question {
  const [p, q] = rng.shuffle([...rng.pick([[2, 3], [2, 5], [2, 7], [3, 5], [3, 7], [2, 11]] as const)]) as [number, number];
  const m = p * q;
  const prime = (d: number): string => `$${d}$ è un numero primo e divide il prodotto $ab$, quindi divide almeno uno dei due fattori`;
  const [first, second] = rng.shuffle([A, B]) as [Quantity, Quantity];
  const name = (quantity: Quantity): string => `$${quantityLatex(quantity, "ab")}$`;
  const c = rng.int(1, 9);
  const j = rng.int(2, 3);
  const stranger = rng.pick([3, 4, 5, 7, 9].filter((d) => m % d !== 0));
  const evenWhy = `$${m}$ è pari, quindi lo è ogni suo multiplo`;
  const shifted = linear(0, 0, c);
  const plus: Quantity = { terms: [...AB.terms, ...shifted.terms], den: 1 };
  const candidates: Candidate[] = [
    { claim: either(multiple(A, p), multiple(B, p)), why: prime(p) },
    { claim: either(multiple(A, m), multiple(B, m)) },
    { claim: ifThen(notMultiple(first, p), multiple(second, p)), why: `${prime(p)}: se non è ${name(first)}, è ${name(second)}` },
    {
      claim: ifThen(multiple(first, p), notMultiple(second, p)), error: "LOG.O_ESCLUSIVO",
      note: `Almeno uno dei due è multiplo di $${p}$, ma «almeno uno» non esclude che lo siano tutti e due.`,
    },
    { claim: ifThen(multiple(first, p), multiple(second, q)) },
    { claim: ifThen(multiple(first, q), notMultiple(second, p)) },
    // Periodo m²: con m grande sarebbero troppe coppie da provare.
    ...(m > 10 ? [] : [{ claim: multiple(poly([1, 2, 2]), m * m), why: `$ab = ${m}k$, quindi $a^{2}b^{2} = (ab)^{2} = ${m * m}k^{2}$` }]),
    { claim: multiple(poly([j, 1, 1]), j * m), why: `$ab = ${m}k$, quindi $${j}ab = ${j * m}k$` },
    { claim: multiple(AB, j * m) },
    { claim: multiple({ terms: [...AB.terms, ...linear(0, 0, j * m).terms], den: 1 }, m), why: `$ab$ e $${j * m}$ sono tutti e due multipli di $${m}$, quindi lo è la loro somma` },
    { claim: notMultiple(plus, p), why: `$ab$ è multiplo di $${p}$, quindi $ab + ${c}$ diviso per $${p}$ dà resto $${c % p}$` },
    { claim: notMultiple(plus, stranger) },
    { claim: notMultiple(AB, stranger) },
    { claim: parity(AB, true), why: evenWhy },
    { claim: parity(AB, false) },
    { claim: parity(plus, c % 2 === 0), why: `${evenWhy}; $ab$ è pari e $${c}$ è ${c % 2 === 0 ? "pari" : "dispari"}` },
    { claim: parity(plus, c % 2 === 1) },
    { claim: parity(linear(1, 1), false) },
    { claim: parity(linear(1, 1), true) },
    { claim: both(multiple(first, p), multiple(second, q)) },
    { claim: both(multiple(AB, p), multiple(AB, q)), why: `$ab = ${m}k$, e $${m}$ è multiplo di $${p}$ e di $${q}$` },
    { claim: multiple(first, p) },
    { claim: multiple(second, q) },
    { claim: multiple(linear(1, 1), p + q) },
  ];
  return {
    prompt: `Siano $a$ e $b$ interi positivi con $ab$ multiplo di $${m}$. ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** $ab = ${m}k = ${Math.min(p, q)} \\cdot ${Math.max(p, q)} \\cdot k$. I fattori $${Math.min(p, q)}$ e $${Math.max(p, q)}$ possono stare tutti e due nello stesso numero ($a = 1$, $b = ${m}$) oppure uno per parte ($a = ${p}$, $b = ${q}$), e possono anche ripetersi ($a = b = ${m}$).`,
    hints: [`In quanti modi si possono dividere tra $a$ e $b$ i fattori primi di $${m}$? Prova un caso per ogni modo.`, TRY_HINT],
    options: judge({ hypothesis: { letters: "ab", claim: multiple(AB, m) }, simple: [[p, q], [q, p], [1, m], [m, 1]] }, candidates),
  };
}

/** a + b è multiplo di m (con m = 2: «è pari»), oppure a + b è dispari. */
function sumQuestion(rng: Rng_): Question {
  const odd = rng.int(1, 4) === 1;
  const m = odd ? 2 : rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const sum = linear(1, 1);
  const hypothesis = m === 2 ? parity(sum, !odd) : multiple(sum, m);
  const [first, second] = rng.shuffle([A, B]) as [Quantity, Quantity];
  const c = rng.int(1, 9);
  const j = rng.int(2, 5);
  const product: Quantity = poly([1, 2, 0], [1, 1, 1]);
  const squares: Quantity = poly([1, 2, 0], [1, 0, 2]);
  const candidates: Candidate[] = [];
  if (m === 2) {
    const opposite = odd ? "uno dei due è pari e l'altro dispari" : "$a$ e $b$ sono tutti e due pari o tutti e due dispari";
    const pick = (claim: Claim, why: string): void => void candidates.push({ claim, why });
    const odds = 2 * rng.int(0, 2) + 1;
    pick(parity(squares, !odd), `${opposite}, e il quadrato di un numero è pari o dispari come il numero`);
    pick(parity(squares, odd), "");
    pick(parity(linear(odds, odds + 2), !odd), `${opposite}, e moltiplicare per un dispari non cambia pari in dispari`);
    pick(parity(linear(1, 2 * j), odd), "");
    pick(parity(linear(1, 2 * j), !odd), "");
    pick(parity(linear(1, 1, c), (c % 2 === 0) !== odd), `$a + b$ è ${odd ? "dispari" : "pari"} e $${c}$ è ${c % 2 === 0 ? "pari" : "dispari"}`);
    pick(parity(AB, true), `${opposite}: con un fattore pari il prodotto è pari`);
    pick(parity(AB, false), "");
    pick(either(parity(A, true), parity(B, true)), opposite);
    pick(ifThen(parity(first, true), parity(second, !odd)), opposite);
    pick(ifThen(parity(first, false), parity(second, odd)), opposite);
    pick(ifThen(parity(first, true), parity(AB, false)), "");
    pick(both(parity(first, true), parity(second, !odd)), "");
    pick(both(parity(first, false), parity(second, odd)), "");
    pick(multiple(sum, 4), "");
    pick(notMultiple(AB, 4), "");
    pick(notMultiple(sum, 4), `$a + b$ è dispari, quindi non è multiplo di nessun numero pari`);
    pick(notMultiple(sum, rng.pick([3, 5, 7])), "");
    pick(multiple(linear(j, j), 2 * j), `$${j}a + ${j}b = ${j}(a + b)$, e $a + b$ è pari`);
    pick(parity(first, false), "");
    pick(less(A, B), "");
  } else {
    const together = `$a + b = ${m}k$`;
    candidates.push(
      { claim: multiple(linear(1, m + 1), m), why: `$a + ${m + 1}b = (a + b) + ${m}b$, somma di due multipli di $${m}$` },
      { claim: multiple(linear(j, j), j * m), why: `$${j}a + ${j}b = ${j}(a + b)$ e ${together}` },
      { claim: multiple(product, m), why: `$a^{2} + ab = a(a + b)$ e ${together}` },
      { claim: multiple(sum, 2 * m) },
      { claim: notMultiple(linear(1, 1, c), m), why: `${together}, quindi $a + b + ${c}$ diviso per $${m}$ dà resto $${c % m}$` },
      { claim: ifThen(multiple(first, m), multiple(second, m)), why: `un numero è la somma meno l'altro: differenza di due multipli di $${m}$` },
      { claim: ifThen(notMultiple(first, m), notMultiple(second, m)), why: `se il secondo fosse multiplo di $${m}$, lo sarebbe anche il primo, che è la somma meno il secondo` },
      { claim: both(multiple(A, m), multiple(B, m)) },
      { claim: notMultiple(first, m) },
      { claim: multiple(AB, m - 1) },
      { claim: multiple(linear(1, 2), 2 * m - 1) },
      { claim: multiple(linear(2, 1), m + 1) },
      { claim: parity(sum, true), why: `$${m}$ è pari, quindi lo è ogni suo multiplo` },
      { claim: parity(sum, false) },
      { claim: parity(AB, true) },
      { claim: parity(AB, false) },
      { claim: ifThen(parity(first, false), parity(second, false)), why: `$a + b$ è multiplo di $${m}$, quindi pari: $a$ e $b$ sono tutti e due pari o tutti e due dispari` },
      { claim: ifThen(parity(first, false), parity(second, true)) },
      { claim: rest(linear(1, 1, c), m, c % m), why: `${together}, quindi $a + b + ${c}$ supera di $${c}$ un multiplo di $${m}$` },
      { claim: rest(linear(1, 1, c), m, (m - (c % m)) % m), error: REMAINDER, note: `$${(m - (c % m)) % m}$ è quanto manca per arrivare a un multiplo di $${m}$, non quello che avanza.` },
    );
  }
  return {
    prompt: `Siano $a$ e $b$ interi positivi con $a + b$ ${m === 2 ? (odd ? "dispari" : "pari") : `multiplo di $${m}$`}. ${ASK}`,
    given: m === 2
      ? `**Passo 1. Che cosa si sa.** ${odd ? "La somma è dispari: uno dei due numeri è pari e l'altro dispari, ma non si sa quale." : "La somma è pari: $a$ e $b$ sono tutti e due pari oppure tutti e due dispari."}`
      : `**Passo 1. Che cosa si sa.** $a + b = ${m}k$. Di $a$ e $b$ presi da soli non si sa niente: vanno bene $a = 1$ e $b = ${m - 1}$, ma anche $a = b = ${m}$.`,
    hints: ["Quali coppie rispettano l'ipotesi? Provane di tipi diversi: due numeri uguali, due diversi, un multiplo e un non multiplo.", TRY_HINT],
    options: judge(
      { hypothesis: { letters: "ab", claim: hypothesis }, simple: odd ? [[1, 2]] : m === 2 ? [[1, 1], [1, 3]] : [[1, m - 1], [m - 1, 1]] },
      candidates.filter(({ claim }) => claim.k !== "rest" || claim.r !== 0),
    ),
  };
}

/** a e b, divisi per m, danno resto r e s. */
function remaindersQuestion(rng: Rng_): Question {
  const m = rng.int(5, 12);
  const r = rng.int(1, m - 1);
  const s = rng.intExcept(1, m - 1, [r]);
  const c = rng.int(2, 5);
  const [sum, product] = [r + s, r * s];
  const reduce = (value: number): string => (value < m ? "" : value % m === 0 ? `, e $${value} = ${value / m} \\cdot ${m}$` : `, e $${value} = ${Math.floor(value / m)} \\cdot ${m} + ${value % m}$`);
  const large = (value: number): string => `Un resto è sempre minore del divisore: in $${value}$ ci sta ancora un $${m}$.`;
  const sumWhy = `$a + b$ supera di $${r} + ${s} = ${sum}$ un multiplo di $${m}$${reduce(sum)}`;
  const productWhy = `$ab = (${m}h + ${r})(${m}k + ${s})$: tutti i termini del prodotto sono multipli di $${m}$, tranne $${r} \\cdot ${s} = ${product}$${reduce(product)}`;
  const about = (quantity: Quantity, value: number, why: string): Candidate[] => [
    value % m === 0 ? { claim: multiple(quantity, m), why } : { claim: rest(quantity, m, value % m), why },
    { claim: notMultiple(quantity, m), why },
    ...(value >= m ? [{ claim: rest(quantity, m, value), error: REMAINDER, note: large(value) } as const] : []),
  ];
  const part = rng.pick(properDivisors(m).filter((d) => r % d !== 0 && s % d !== 0).concat(0));
  const double = both(rest(A, 2 * m, r), rest(B, 2 * m, s));
  const missing = m - r;
  const combined = r + 2 * s;
  const candidates: Candidate[] = [
    ...about(linear(1, 1), sum, sumWhy),
    ...about(AB, product, productWhy),
    ...about(linear(c), c * r, `$${c}a$ supera di $${c} \\cdot ${r} = ${c * r}$ un multiplo di $${m}$${reduce(c * r)}`),
    ...about(linear(1, 2), combined, `$a + 2b$ supera di $${r} + 2 \\cdot ${s} = ${combined}$ un multiplo di $${m}$${reduce(combined)}`),
    { claim: multiple(linear(1, 0, missing), m), why: `$a = ${m}h + ${r}$, e aggiungendo $${missing}$ si arriva al multiplo successivo` },
    { claim: multiple(linear(1, 0, r), m), error: REMAINDER, note: `$${r}$ è quello che avanza: per arrivare a un multiplo di $${m}$ si toglie, non si aggiunge.` },
    { claim: multiple(linear(0, 1, s), m), error: REMAINDER, note: `$${s}$ è quello che avanza: per arrivare a un multiplo di $${m}$ si toglie, non si aggiunge.` },
    { claim: double },
    ...(part === 0 ? [] : [{ claim: both(rest(A, part, r % part), rest(B, part, s % part)), why: `$${m}$ è multiplo di $${part}$, quindi contano solo $${r}$ e $${s}$ divisi per $${part}$` }]),
    ...[linear(1, 1), AB].flatMap((quantity): Candidate[] => {
      const value = numeratorAt(quantity, r, s);
      const why = `$${m}$ è pari, quindi $a$ e $b$ sono pari o dispari come $${r}$ e $${s}$`;
      return [{ claim: parity(quantity, value % 2 === 0), why }, { claim: parity(quantity, value % 2 === 1) }];
    }),
    { claim: multiple(linear(1, 1), sum) },
    { claim: multiple(AB, product) },
    { claim: notMultiple(AB, rng.pick([2, 3, 5, 7])) },
    { claim: notMultiple(linear(1, 1), rng.pick([2, 3, 5, 7])) },
    { claim: r < s ? less(A, B) : less(B, A) },
  ];
  return {
    prompt: `Due numeri naturali $a$ e $b$, divisi per $${m}$, danno resto $${r}$ e $${s}$ (nell'ordine). ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** $a = ${m}h + ${r}$ e $b = ${m}k + ${s}$, con $h$ e $k$ naturali. I due quozienti $h$ e $k$ non sono legati tra loro.`,
    hints: [`Scrivi $a = ${m}h + ${r}$ e $b = ${m}k + ${s}$: in ogni opzione che cosa avanza dopo aver tolto i multipli di $${m}$?`, `Se quello che avanza è $${m}$ o più, non è ancora il resto. Per le opzioni che non parlano della divisione per $${m}$, prova altre coppie oltre a $a = ${r}$, $b = ${s}$.`],
    options: judge(
      { hypothesis: { letters: "ab", claim: both(rest(A, m, r), rest(B, m, s)) }, simple: [[r, s]] },
      candidates.filter(({ claim }) => claim.k !== "rest" || claim.r !== 0),
    ),
  };
}

export const integerQuestion3 = (rng: Rng_): Question => rng.pick([ratioQuestion, ratioQuestion, ratioQuestion, productQuestion, productQuestion, sumQuestion, sumQuestion, remaindersQuestion, remaindersQuestion] as const)(rng);
