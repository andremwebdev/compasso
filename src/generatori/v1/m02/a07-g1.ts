// V1.M02.A07.g1 — Riconoscere numeri razionali e irrazionali.
//
// Scelta multipla scritta a mano: «Quale di questi numeri è irrazionale?» oppure «… è razionale?».
// All'indietro: si sceglie prima il tipo della risposta giusta, poi tre numeri dell'altro tipo. I numeri
// sono oggetti con una classe esatta (radice di un naturale, radice di una frazione, periodico,
// frazione, decimale limitato, π, razionale più radice, decimale illimitato con una regola non
// periodica). Le opzioni sbagliate sono quelle che confondono le due classi (CALC.RAZIONALE_IRRAZIONALE):
// - prese per irrazionali: un periodico (infinite cifre, ma si ripetono), la radice di un quadrato
//   (√49 = 7, √(9/4) = 3/2), le approssimazioni di π e di √2 (3,14; 22/7; 1,4142);
// - prese per razionali: una radice di un non quadrato, π, un razionale più una radice.
//
// Livello 1: «irrazionale?»; la giusta è √n o π, le sbagliate un periodico, una radice di un quadrato
//   perfetto, una frazione.
// Livello 2: le due domande; tra le opzioni anche 22/7, 3,14, 1,4142 e le radici di frazioni.
// Livello 3: anche 1 + √2 (irrazionale), 0,1010010001… (cifre senza periodo), √0,36 = 0,6.
// Livello 4 «TOL»: il numero è scritto con un'operazione, e la scrittura inganna: √2 · √8 = 4, √(9 + 16) = 5,
//   √2 + √8 = 3√2, √(8/18) = 2/3. Oppure «x e y sono irrazionali: quale numero è sicuramente irrazionale?»
//   (o «può essere razionale?»), con x + y, x · y, x², 3x, x + 5… Altri due errori:
//   - LOG.DA_UN_ESEMPIO: x + y irrazionale perché lo è √2 + √3 (ma √2 + (3 − √2) = 3);
//   - ALG.RADICE_SOMMA: √(4 + 9) preso come 2 + 3.
//
// Verifica: ogni opzione si riclassifica dai suoi dati con un conto indipendente: una radice √(p/q) è
// razionale se e solo se, ridotta la frazione, p e q sono quadrati perfetti (radice intera esatta). Al
// livello 4: valore numerico dei numeri scritti con un'operazione; per le affermazioni su x e y, prova con
// molti numeri a + b√2 + c√3 + d√6, dove essere razionale si decide in modo esatto.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { div, repeatingDecimal, sqrt, toLatex } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { gcd } from "../../comuni/primes";

type Rng_ = GeneratorContext["rng"];

const CONFUSED = "CALC.RAZIONALE_IRRAZIONALE";

/** Un numero dell'esercizio, con quello che serve a classificarlo. */
type Item =
  /** √(p/q) con la frazione ridotta (q = 1 per la radice di un naturale). */
  | { readonly k: "root"; readonly p: number; readonly q: number }
  /** √ di un decimale limitato: √0,36. `p/q` è il decimale. */
  | { readonly k: "decimalRoot"; readonly p: number; readonly q: number; readonly text: string }
  /** a + √n. */
  | { readonly k: "plusRoot"; readonly a: number; readonly n: number }
  | { readonly k: "pi" }
  /** Periodico, scritto con la lineetta: «0,(12)». */
  | { readonly k: "periodic"; readonly text: string }
  | { readonly k: "fraction"; readonly p: number; readonly q: number }
  /** Decimale limitato: «3,14», «1,4142». */
  | { readonly k: "finite"; readonly text: string }
  /** 0,1010010001…: un 1, poi uno 0 in più ogni volta. */
  | { readonly k: "pattern"; readonly digit: number };

interface Model {
  /** Che cosa chiede il testo. */
  readonly ask: "irrational" | "rational";
  readonly correct: Item;
  readonly wrong: readonly Item[];
}

// ───────────────────────────── classificazione ─────────────────────────────

const isSquare = (n: number): boolean => Number.isInteger(Math.sqrt(n)) && Math.round(Math.sqrt(n)) ** 2 === n;

/** Vero se il numero è razionale (conto diretto, usato anche dalla verifica). */
function isRational(item: Item): boolean {
  switch (item.k) {
    case "root":
    case "decimalRoot": {
      const g = gcd(item.p, item.q);
      return isSquare(item.p / g) && isSquare(item.q / g);
    }
    case "plusRoot":
      return isSquare(item.n);
    case "pi":
    case "pattern":
      return false;
    case "periodic":
    case "fraction":
    case "finite":
      return true;
  }
}

// ───────────────────────────── scrittura ─────────────────────────────

function latexOf(item: Item): string {
  switch (item.k) {
    case "root":
      return item.q === 1 ? toLatex(sqrt(item.p)) : toLatex(sqrt(div(item.p, item.q)));
    case "decimalRoot":
      return `\\sqrt{${item.text}}`;
    case "plusRoot":
      return `${item.a} + ${toLatex(sqrt(item.n))}`;
    case "pi":
      return "\\pi";
    case "periodic":
      return toLatex(repeatingDecimal(item.text));
    case "fraction":
      return toLatex(div(item.p, item.q));
    case "finite":
      return item.text.replace(",", "{,}");
    case "pattern":
      return `0{,}${item.digit}0${item.digit}00${item.digit}000${item.digit}\\ldots`;
  }
}

/** Perché il numero è razionale o irrazionale, in una frase. */
function reasonOf(item: Item): string {
  const shown = `$${latexOf(item)}$`;
  switch (item.k) {
    case "root":
    case "decimalRoot": {
      if (!isRational(item)) {
        const n = item.q === 1 ? item.p : null;
        const below = n === null ? 0 : Math.floor(Math.sqrt(n));
        const bad = isSquare(item.p) ? item.q : item.p;
        return n !== null
          ? `${shown} è irrazionale: $${n}$ non è il quadrato di un naturale ($${below}^2 = ${below ** 2}$, $${below + 1}^2 = ${(below + 1) ** 2}$)`
          : `${shown} è irrazionale: la frazione $${toLatex(div(item.p, item.q))}$ è ridotta e $${bad}$ non è il quadrato di un naturale`;
      }
      const g = gcd(item.p, item.q);
      const root = (x: number): number => Math.round(Math.sqrt(x));
      if (item.k === "decimalRoot") {
        const value = root(item.p / g) / root(item.q / g);
        return `$${latexOf(item)} = ${String(value).replace(".", "{,}")}$ è razionale: $${String(value).replace(".", "{,}")}^2 = ${item.text.replace(",", "{,}")}$`;
      }
      return item.q === 1
        ? `$${latexOf(item)} = ${root(item.p)}$ è razionale`
        : `$${latexOf(item)} = ${toLatex(div(root(item.p / g), root(item.q / g)))}$ è razionale`;
    }
    case "plusRoot":
      return `${shown} è irrazionale: se fosse un razionale $r$, anche $${toLatex(sqrt(item.n))} = r - ${item.a}$ sarebbe razionale`;
    case "pi":
      return "$\\pi$ è irrazionale";
    case "periodic":
      return `${shown} è periodico, quindi razionale`;
    case "fraction":
      return `${shown} è una frazione, quindi razionale${item.p === 22 && item.q === 7 ? " (è solo vicino a $\\pi$)" : ""}`;
    case "finite":
      return `${shown} è un decimale limitato, quindi razionale${item.text === "3,14" ? " (è solo vicino a $\\pi$)" : item.text === "1,4142" ? " (è solo vicino a $\\sqrt{2}$)" : ""}`;
    case "pattern":
      return `${shown} ha infinite cifre e nessun gruppo che si ripete sempre (gli zeri tra un ${item.digit} e l'altro aumentano): è irrazionale`;
  }
}

// ───────────────────────────── costruzione ─────────────────────────────

const NON_SQUARES = [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 28, 29, 30, 32, 40, 45, 48, 50] as const;

function irrational(rng: Rng_, level: Level): Item {
  const forms = level === 1 ? (["root", "root", "root", "pi"] as const) : level === 2 ? (["root", "root", "pi", "fracRoot"] as const) : (["root", "plusRoot", "plusRoot", "pattern", "fracRoot"] as const);
  switch (rng.pick(forms)) {
    case "root":
      return { k: "root", p: rng.pick(NON_SQUARES), q: 1 };
    case "pi":
      return { k: "pi" };
    case "fracRoot": {
      // √(p/q) con p non quadrato: √(2/9), √(8/25).
      for (;;) {
        const p = rng.pick([2, 3, 5, 7, 8, 10, 12] as const);
        const q = rng.pick([4, 9, 16, 25, 49] as const);
        if (gcd(p, q) === 1) return { k: "root", p, q };
      }
    }
    case "plusRoot":
      return { k: "plusRoot", a: rng.int(1, 9), n: rng.pick([2, 3, 5, 7] as const) };
    case "pattern":
      return { k: "pattern", digit: rng.int(1, 9) };
  }
}

function rational(rng: Rng_, level: Level, form: "periodic" | "squareRoot" | "fraction" | "approxPi" | "approxRoot" | "fracRoot" | "decimalRoot"): Item {
  switch (form) {
    case "periodic": {
      const period = String(rng.int(1, 98)).padStart(2, "0");
      const whole = level === 1 ? 0 : rng.int(0, 3);
      const text = period[0] === period[1] ? `${whole},(${period[0]})` : `${whole},(${period})`;
      return { k: "periodic", text };
    }
    case "squareRoot":
      return { k: "root", p: rng.int(2, level === 1 ? 10 : 15) ** 2, q: 1 };
    case "fraction": {
      for (;;) {
        const q = rng.int(3, 12);
        const p = rng.int(1, 30);
        if (gcd(p, q) === 1 && p % q !== 0) return { k: "fraction", p, q };
      }
    }
    case "approxPi":
      return rng.bool() ? { k: "fraction", p: 22, q: 7 } : { k: "finite", text: "3,14" };
    case "approxRoot":
      return { k: "finite", text: "1,4142" };
    case "fracRoot": {
      for (;;) {
        const a = rng.int(1, 7);
        const b = rng.int(2, 9);
        if (gcd(a, b) === 1) return { k: "root", p: a * a, q: b * b };
      }
    }
    case "decimalRoot": {
      const a = rng.int(1, 9);
      return { k: "decimalRoot", p: a * a, q: 100, text: `0,${String(a * a).padStart(2, "0")}` };
    }
  }
}

const key = (item: Item): string => latexOf(item);

function buildModel(level: Level, rng: Rng_): Model {
  const ask = level === 1 ? "irrational" : rng.pick(["irrational", "irrational", "rational"] as const);
  if (ask === "irrational") {
    const correct = irrational(rng, level);
    const forms =
      level === 1
        ? (["periodic", "squareRoot", "fraction"] as const)
        : level === 2
          ? rng.sample(["periodic", "squareRoot", "approxPi", "fracRoot", "approxRoot"] as const, 3)
          : rng.sample(["periodic", "squareRoot", "approxPi", "fracRoot", "decimalRoot"] as const, 3);
    return { ask, correct, wrong: forms.map((f) => rational(rng, level, f)) };
  }
  // «Quale è razionale?»: la giusta è una trappola razionale, le sbagliate irrazionali diverse.
  const correct = rational(rng, level, rng.pick(level === 2 ? (["periodic", "squareRoot", "fracRoot", "approxPi"] as const) : (["squareRoot", "fracRoot", "decimalRoot", "periodic"] as const)));
  const wrong: Item[] = [];
  while (wrong.length < 3) {
    const item = irrational(rng, level);
    if (!wrong.some((w) => key(w) === key(item))) wrong.push(item);
  }
  return { ask, correct, wrong };
}

// ───────────────────────────── testo ─────────────────────────────

function draftOf(model: Model): ExerciseDraft {
  const all = [model.correct, ...model.wrong];
  return {
    prompt: `Quale di questi numeri è ${model.ask === "irrational" ? "irrazionale" : "razionale"}?`,
    answer: {
      kind: "choice",
      correct: `$${latexOf(model.correct)}$`,
      wrong: model.wrong.map((item) => ({ error: CONFUSED, value: `$${latexOf(item)}$` })),
    },
    steps: [
      { text: "**Passo 1.** Un numero è razionale se si scrive come frazione: lo sono i decimali limitati, i periodici e le radici di quadrati. È irrazionale se ha infinite cifre senza periodo, come $\\sqrt{n}$ quando $n$ non è un quadrato, e $\\pi$." },
      ...all.map((item, i) => ({ text: `**Passo ${i + 2}.** ${reasonOf(item).replace(/^./, (c) => c.toUpperCase())}.` })),
    ],
    hints: [
      model.ask === "irrational" ? "Infinite cifre non bastano: non ci deve essere nemmeno un gruppo di cifre che da un certo punto in poi si ripete sempre uguale." : "Una radice può essere razionale: prova a calcolarla.",
      "Per una radice, chiediti se il numero sotto la radice è il quadrato di un intero (o di una frazione).",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un numero scritto con un'operazione: per sapere se è razionale bisogna farla (o guardare il quadrato). */
type Made =
  /** √a · √b. */
  | { readonly k: "product"; readonly a: number; readonly b: number }
  /** √a / √b. */
  | { readonly k: "quotient"; readonly a: number; readonly b: number }
  /** √(a + b), con a e b quadrati. */
  | { readonly k: "rootOfSum"; readonly a: number; readonly b: number }
  /** √a + √b, con a · b quadrato: il quadrato si calcola. */
  | { readonly k: "sumOfRoots"; readonly a: number; readonly b: number }
  /** √n + (c − √n). */
  | { readonly k: "cancel"; readonly c: number; readonly n: number }
  /** c√n. */
  | { readonly k: "multiple"; readonly c: number; readonly n: number }
  /** Due periodici sommati, 0,(a) + 0,(b) con a e b di una cifra. */
  | { readonly k: "periodicSum"; readonly a: number; readonly b: number }
  /** √ di una frazione da ridurre: √(8/18) = 2/3. */
  | { readonly k: "reducible"; readonly p: number; readonly q: number };

/** Un numero costruito da x e y irrazionali, o da x irrazionale e r razionale, qualunque siano. */
interface Built {
  readonly latex: string;
  /** Il valore, con x e y (o x e r) presi in `Field`; null se per quei valori non esiste. */
  readonly value: (u: Field, v: Field) => Field | null;
  /** Perché è sempre irrazionale, oppure i valori per cui è razionale. */
  readonly why: string;
}

type TolModel =
  | { readonly kind: "made"; readonly ask: "irrational" | "rational"; readonly right: Made; readonly wrong: readonly Made[] }
  /** `pair`: x e y irrazionali, oppure x irrazionale e r razionale. */
  | { readonly kind: "always"; readonly pair: "xy" | "xr"; readonly ask: "always" | "canBeRational"; readonly right: Built; readonly wrong: readonly Built[] };

// I numeri a + b√2 + c√3 + d√6, con a, b, c, d razionali: bastano per provare le affermazioni su x e y.
type Field = readonly [Rational, Rational, Rational, Rational];
const field = (a: number, b = 0, c = 0, d = 0): Field => [Rational.of(a), Rational.of(b), Rational.of(c), Rational.of(d)];
const plus = (u: Field, v: Field): Field => [u[0].add(v[0]), u[1].add(v[1]), u[2].add(v[2]), u[3].add(v[3])];
const scale = (u: Field, k: Rational | number): Field => [u[0].mul(k), u[1].mul(k), u[2].mul(k), u[3].mul(k)];
const minus = (u: Field, v: Field): Field => plus(u, scale(v, -1));
const times = (u: Field, v: Field): Field => {
  const [a, b, c, d] = u;
  const [e, f, g, h] = v;
  return [
    a.mul(e).add(b.mul(f).mul(2)).add(c.mul(g).mul(3)).add(d.mul(h).mul(6)),
    a.mul(f).add(b.mul(e)).add(c.mul(h).mul(3)).add(d.mul(g).mul(3)),
    a.mul(g).add(c.mul(e)).add(b.mul(h).mul(2)).add(d.mul(f).mul(2)),
    a.mul(h).add(d.mul(e)).add(b.mul(g)).add(c.mul(f)),
  ];
};
/** Razionale: nessuna delle tre radici. */
const isRationalField = (u: Field): boolean => u[1].isZero() && u[2].isZero() && u[3].isZero();
/** 1/v: si moltiplica per i numeri con una radice cambiata di segno, finché resta un razionale. */
function inverse(v: Field): Field | null {
  const [a, b, c, d] = v;
  const other: Field = times(times([a, b.neg(), c, d.neg()], [a, b, c.neg(), d.neg()]), [a, b.neg(), c.neg(), d]);
  const norm = times(v, other);
  return isRationalField(norm) && !norm[0].isZero() ? scale(other, norm[0].inv()) : null;
}
const over = (u: Field, v: Field): Field | null => {
  const inv = inverse(v);
  return inv && times(u, inv);
};

/** Irrazionali di prova: anche opposti, reciproci e uno somma o prodotto dell'altro. */
const IRRATIONALS: readonly Field[] = [field(0, 1), field(0, -1), field(0, 2), field(3, -1), field(1, 1), field(-1, 1), field(1, -1), field(0, 0, 1), field(2, 0, 1), field(2, 0, -1), field(0, 0, -3), field(0, 1, 1), field(0, 0, 0, 1), field(5, 0, 0, -2)];
const RATIONALS: readonly Field[] = [field(0), field(1), field(-1), field(2), field(-3), [Rational.of(1, 2), Rational.of(0), Rational.of(0), Rational.of(0)]];

/** Le combinazioni che danno sempre un irrazionale, con un numero k da 2 a 9. */
function alwaysIrrational(pair: "xy" | "xr", k: number): Built[] {
  const undo = (what: string, back: string): string => `se $${what}$ fosse un razionale $s$, anche $x = ${back}$ sarebbe razionale`;
  const K = field(k);
  const common: Built[] = [
    { latex: `${k}x`, value: (x) => scale(x, k), why: undo(`${k}x`, `\\frac{s}{${k}}`) },
    { latex: `\\dfrac{x}{${k}}`, value: (x) => over(x, K), why: undo(`\\frac{x}{${k}}`, `${k}s`) },
    { latex: `${k} - x`, value: (x) => minus(K, x), why: undo(`${k} - x`, `${k} - s`) },
    { latex: `\\dfrac{1}{x}`, value: (x) => over(field(1), x), why: undo("\\frac{1}{x}", "\\frac{1}{s}") },
    { latex: `\\dfrac{x + 1}{${k}}`, value: (x) => over(plus(x, field(1)), K), why: undo(`\\frac{x + 1}{${k}}`, `${k}s - 1`) },
  ];
  if (pair === "xy") return [...common, { latex: `x + ${k}`, value: (x) => plus(x, K), why: undo(`x + ${k}`, `s - ${k}`) }];
  return [
    ...common,
    { latex: "x + r", value: (x, r) => plus(x, r), why: undo("x + r", "s - r") },
    { latex: "r - x", value: (x, r) => minus(r, x), why: undo("r - x", "r - s") },
    { latex: `${k}x + r`, value: (x, r) => plus(scale(x, k), r), why: undo(`${k}x + r`, `\\frac{s - r}{${k}}`) },
  ];
}

/** Le combinazioni che a volte danno un razionale, con i valori che lo mostrano. */
function sometimesRational(pair: "xy" | "xr", k: number): Built[] {
  const squares: Built[] = [
    { latex: "x^2", value: (x) => times(x, x), why: "con $x = \\sqrt{2}$ vale $2$" },
    { latex: `x^2 + ${k}`, value: (x) => plus(times(x, x), field(k)), why: `con $x = \\sqrt{2}$ vale $${2 + k}$` },
    { latex: "(x + 1)(x - 1)", value: (x) => times(plus(x, field(1)), minus(x, field(1))), why: "con $x = \\sqrt{2}$ si ha $x^2 - 1$, cioè $1$" },
  ];
  if (pair === "xy") {
    return [
      { latex: "x + y", value: plus, why: `con $x = \\sqrt{2}$ e $y = ${k} - \\sqrt{2}$ vale $${k}$` },
      { latex: "x \\cdot y", value: times, why: "con $x = \\sqrt{2}$ e $y = \\sqrt{8}$ vale $\\sqrt{16} = 4$" },
      { latex: "\\dfrac{x}{y}", value: over, why: "con $x = \\sqrt{8}$ e $y = \\sqrt{2}$ vale $2$" },
      { latex: "x - y", value: minus, why: `con $x = ${k} + \\sqrt{2}$ e $y = \\sqrt{2}$ vale $${k}$` },
      ...squares,
      { latex: "x^2 \\cdot y^2", value: (x, y) => times(times(x, x), times(y, y)), why: "con $x = \\sqrt{2}$ e $y = \\sqrt{3}$ vale $6$" },
    ];
  }
  return [
    { latex: "r \\cdot x", value: (x, r) => times(r, x), why: "con $r = 0$ vale $0$" },
    { latex: "\\dfrac{r}{x}", value: (x, r) => over(r, x), why: "con $r = 0$ vale $0$" },
    ...squares,
    { latex: "x^2 + r", value: (x, r) => plus(times(x, x), r), why: "con $x = \\sqrt{2}$ e $r = 1$ vale $3$" },
    { latex: "x(x + r)", value: (x, r) => times(x, plus(x, r)), why: "con $x = \\sqrt{2}$ e $r = 0$ vale $2$" },
  ];
}

function alwaysForm(rng: Rng_): TolModel {
  const pair = rng.pick(["xy", "xy", "xr"] as const);
  const ask = rng.pick(["always", "always", "canBeRational"] as const);
  const sure = alwaysIrrational(pair, rng.int(2, 9));
  const unsure = sometimesRational(pair, rng.int(2, 9));
  if (ask === "canBeRational") return { kind: "always", pair, ask, right: rng.pick(unsure), wrong: rng.sample(sure, 4) };
  // La prima sbagliata è una delle due più naturali: somma o prodotto (oppure r · x).
  const first = unsure[pair === "xy" ? rng.int(0, 1) : 0] as Built;
  return { kind: "always", pair, ask, right: rng.pick(sure), wrong: [first, ...rng.sample(unsure.filter((u) => u !== first), 3)] };
}

const madeRational = (m: Made): boolean => {
  switch (m.k) {
    case "product":
      return isSquare(m.a * m.b);
    case "quotient":
    case "reducible": {
      const [p, q] = m.k === "quotient" ? [m.a, m.b] : [m.p, m.q];
      const g = gcd(p, q);
      return isSquare(p / g) && isSquare(q / g);
    }
    case "rootOfSum":
      return isSquare(m.a + m.b);
    case "sumOfRoots":
      // (√a + √b)² = a + b + 2√(ab): qui ab è un quadrato, quindi conta se il risultato lo è.
      return isSquare(m.a + m.b + 2 * Math.round(Math.sqrt(m.a * m.b)));
    case "multiple":
      return isSquare(m.n);
    case "cancel":
    case "periodicSum":
      return true;
  }
};

/** Numeri che non sono quadrati e non hanno quadrati tra i divisori. */
const PLAIN = [2, 3, 5, 6, 7, 10] as const;
const TRIPLES = [[9, 16], [36, 64], [25, 144], [81, 144], [64, 225]] as const;

function madeNumber(rng: Rng_, rational: boolean, form: Made["k"]): Made {
  for (;;) {
    const n = rng.pick(PLAIN);
    const s = rng.int(2, 4);
    let made: Made;
    switch (form) {
      case "product":
        made = rational ? { k: form, a: n, b: n * s * s } : { k: form, a: n, b: rng.pick(PLAIN) * rng.pick([1, 4] as const) };
        break;
      case "quotient":
        made = rational ? { k: form, a: n * s * s, b: n } : { k: form, a: n * s, b: rng.pick(PLAIN) };
        break;
      case "rootOfSum": {
        const [a, b] = rational ? rng.pick(TRIPLES) : [rng.int(1, 6) ** 2, rng.int(1, 6) ** 2];
        made = { k: form, a, b };
        break;
      }
      case "sumOfRoots":
        made = { k: form, a: n, b: n * s * s };
        break;
      case "cancel":
        made = { k: form, c: rng.int(2, 9), n };
        break;
      case "multiple":
        made = { k: form, c: rng.int(2, 6), n };
        break;
      case "periodicSum": {
        const a = rng.int(1, 8);
        made = { k: form, a, b: rng.int(1, 9 - a) };
        break;
      }
      case "reducible": {
        const [u, v] = [rng.int(1, 5), rng.int(2, 7)];
        const p = rational ? u * u : u;
        const q = rational ? v * v : v;
        if (gcd(p, q) !== 1 || p >= q) continue;
        made = { k: form, p: p * n, q: q * n };
        break;
      }
    }
    // Sotto le due radici mai lo stesso numero, e niente numeri troppo grandi da trattare a mano.
    if ((made.k === "product" || made.k === "quotient" || made.k === "rootOfSum") && (made.a === made.b || made.a > 250)) continue;
    // √9 si riconosce subito: sotto radici separate non ci sono quadrati.
    if ((made.k === "product" || made.k === "quotient") && (isSquare(made.a) || isSquare(made.b))) continue;
    if (madeRational(made) === rational) return made;
  }
}

const RATIONAL_FORMS = ["product", "quotient", "rootOfSum", "cancel", "periodicSum", "reducible"] as const;
const IRRATIONAL_FORMS = ["product", "quotient", "rootOfSum", "sumOfRoots", "multiple", "reducible"] as const;

function madeForm(rng: Rng_): TolModel {
  const ask = rng.pick(["irrational", "rational"] as const);
  const wantRational = ask === "rational";
  for (;;) {
    const right = madeNumber(rng, wantRational, rng.pick(wantRational ? RATIONAL_FORMS : IRRATIONAL_FORMS));
    const wrong = rng.sample(wantRational ? IRRATIONAL_FORMS : RATIONAL_FORMS, 4).map((form) => madeNumber(rng, !wantRational, form));
    if (new Set([right, ...wrong].map(madeLatex)).size === 5) return { kind: "made", ask, right, wrong };
  }
}

const buildLevel4 = (rng: Rng_): TolModel => (rng.bool(0.5) ? alwaysForm(rng) : madeForm(rng));

const rootLatex = (n: number): string => toLatex(sqrt(n));
const madeLatex = (m: Made): string => {
  switch (m.k) {
    case "product":
      return `${rootLatex(m.a)} \\cdot ${rootLatex(m.b)}`;
    case "quotient":
      return `\\dfrac{${rootLatex(m.a)}}{${rootLatex(m.b)}}`;
    case "rootOfSum":
      return `\\sqrt{${m.a} + ${m.b}}`;
    case "sumOfRoots":
      return `${rootLatex(m.a)} + ${rootLatex(m.b)}`;
    case "cancel":
      return `${rootLatex(m.n)} + (${m.c} - ${rootLatex(m.n)})`;
    case "multiple":
      return `${m.c}${rootLatex(m.n)}`;
    case "periodicSum":
      return `${toLatex(repeatingDecimal(`0,(${m.a})`))} + ${toLatex(repeatingDecimal(`0,(${m.b})`))}`;
    case "reducible":
      return `\\sqrt{${toLatex(div(m.p, m.q))}}`;
  }
};

/** «è razionale: …», con il conto che lo mostra (il quadrato, quasi sempre). */
function madeReason(m: Made): string {
  const shown = `$${madeLatex(m)}$`;
  const verdict = madeRational(m) ? "razionale" : "irrazionale";
  const root = (n: number): number => Math.round(Math.sqrt(n));
  /** Un numero positivo con quadrato p/q ridotto. */
  const bySquare = (p: number, q: number): string => {
    const value = q === 1 ? `${p}` : toLatex(div(p, q));
    if (isSquare(p) && isSquare(q)) return `il suo quadrato è $${value}$, quindi vale $${q === 1 ? root(p) : toLatex(div(root(p), root(q)))}$`;
    return q === 1 ? `il suo quadrato è $${value}$, che non è il quadrato di un naturale` : `il suo quadrato è $${value}$, frazione ridotta in cui numeratore e denominatore non sono tutti e due quadrati`;
  };
  switch (m.k) {
    case "product":
      return `${shown} è ${verdict}: ${bySquare(m.a * m.b, 1).replace("quadrato è $", `quadrato è $${m.a} \\cdot ${m.b} = `)}`;
    case "quotient": {
      const g = gcd(m.a, m.b);
      return `${shown} è ${verdict}: ${bySquare(m.a / g, m.b / g)}`;
    }
    case "reducible": {
      const g = gcd(m.p, m.q);
      return `${shown} è ${verdict}: ridotta la frazione, ${bySquare(m.p / g, m.q / g)}`;
    }
    case "rootOfSum":
      return madeRational(m)
        ? `$${madeLatex(m)} = \\sqrt{${m.a + m.b}} = ${root(m.a + m.b)}$ è razionale`
        : `$${madeLatex(m)} = \\sqrt{${m.a + m.b}}$ è irrazionale: $${m.a + m.b}$ non è un quadrato, e la radice di una somma non è la somma delle radici ($${root(m.a)} + ${root(m.b)}$)`;
    case "sumOfRoots": {
      const s = root(m.b / m.a);
      return `${shown} è irrazionale: $${m.b} = ${s}^2 \\cdot ${m.a}$, quindi $${rootLatex(m.b)} = ${s}${rootLatex(m.a)}$ e la somma è $${s + 1}${rootLatex(m.a)}$; se fosse razionale, dividendo per $${s + 1}$ lo sarebbe anche $${rootLatex(m.a)}$`;
    }
    case "cancel":
      return `$${madeLatex(m)} = ${m.c}$ è razionale: le due radici si cancellano`;
    case "multiple":
      return `${shown} è irrazionale: se fosse razionale, dividendo per $${m.c}$ lo sarebbe anche $${rootLatex(m.n)}$`;
    case "periodicSum": {
      const total = m.a + m.b;
      return `${shown} è razionale: è la somma di due frazioni, $${toLatex(div(m.a, 9))} + ${toLatex(div(m.b, 9))} = ${total === 9 ? "1" : toLatex(div(total, 9))}$`;
    }
  }
}

function tolPrompt(m: TolModel): string {
  if (m.kind === "made") return `Quale dei seguenti numeri è **${m.ask === "irrational" ? "irrazionale" : "razionale"}**?`;
  const known = m.pair === "xy" ? "Siano $x$ e $y$ due numeri irrazionali." : "Siano $x$ un numero irrazionale e $r$ un numero razionale.";
  return `${known} Quale dei seguenti numeri ${m.ask === "always" ? "è **sicuramente** irrazionale" : "**può** essere razionale"}?`;
}

const upper = (text: string): string => text.replace(/^./, (c) => c.toUpperCase());

function tolDraft(m: TolModel): ExerciseDraft {
  if (m.kind === "made") {
    // Con la radice di una somma presa come somma delle radici, √(4 + 9) sembra 2 + 3.
    const errorFor = (item: Made): ErrorCode => (item.k === "rootOfSum" && m.ask === "rational" ? "ALG.RADICE_SOMMA" : CONFUSED);
    return {
      prompt: tolPrompt(m),
      answer: { kind: "choice", correct: `$${madeLatex(m.right)}$`, wrong: m.wrong.map((item) => ({ error: errorFor(item), value: `$${madeLatex(item)}$` })) },
      steps: [
        { text: "**Passo 1. Il metodo.** Una radice nella scrittura non dice niente: prima si fa il conto. Per un prodotto o un quoziente di radici si guarda il quadrato del numero." },
        ...m.wrong.map((item) => ({ text: `${upper(madeReason(item))}.` })),
        { text: `**La risposta.** ${upper(madeReason(m.right))}.` },
      ],
      hints: [
        "Non fermarti alla scrittura: prova a semplificare ogni numero, o a calcolarne il quadrato.",
        "$\\left(\\sqrt{a} \\cdot \\sqrt{b}\\right)^2 = a \\cdot b$: se è il quadrato di un naturale, il prodotto è razionale. Per la radice di una somma, fai prima la somma.",
      ],
    };
  }
  const always = m.ask === "always";
  const wrongError: ErrorCode = always ? "LOG.DA_UN_ESEMPIO" : CONFUSED;
  const line = (b: Built, sure: boolean): string => `$${b.latex}$ ${sure ? "è sempre irrazionale" : "può essere razionale"}: ${b.why}.`;
  return {
    prompt: tolPrompt(m),
    answer: { kind: "choice", correct: `$${m.right.latex}$`, wrong: m.wrong.map((b) => ({ error: wrongError, value: `$${b.latex}$` })) },
    steps: [
      {
        text: always
          ? "**Passo 1. Il metodo.** «Sicuramente» vuol dire per qualunque scelta dei numeri: basta una scelta che dà un razionale per scartare un'opzione. Provare solo con $\\sqrt{2}$ e $\\sqrt{3}$ inganna."
          : "**Passo 1. Il metodo.** «Può» vuol dire che basta una scelta dei numeri che dà un razionale. Negli altri casi si ragiona per assurdo: se il risultato fosse razionale, lo sarebbe anche $x$.",
      },
      ...m.wrong.map((b) => ({ text: line(b, !always) })),
      { text: `**La risposta.** ${line(m.right, always)}` },
    ],
    hints: [
      m.pair === "xy" ? "Il testo non dice che $x$ e $y$ sono «scollegati»: prova anche $y = -x$, $y = \\frac{1}{x}$, $y = 3 - x$." : "Tra i razionali c'è anche un numero speciale: provalo al posto di $r$.",
      "Per ogni opzione chiediti: se il risultato fosse razionale, potrei ricavarne $x$ con sole operazioni tra razionali?",
    ],
  };
}

/** Ogni numero si riclassifica: i conti con i quadrati, oppure la prova su molti valori di x, y e r. */
function checkTol(m: TolModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice" || exercise.prompt !== tolPrompt(m)) return false;
  const texts = [answer.correct, ...answer.wrong.map((w) => w.value)];
  if (m.kind === "made") {
    // Un numero con una sola radice semplice è razionale se il suo valore, per 60 (o 9), è intero: controllo numerico.
    const approx = (item: Made): number => {
      switch (item.k) {
        case "product": return Math.sqrt(item.a) * Math.sqrt(item.b);
        case "quotient": return Math.sqrt(item.a) / Math.sqrt(item.b);
        case "rootOfSum": return Math.sqrt(item.a + item.b);
        case "sumOfRoots": return Math.sqrt(item.a) + Math.sqrt(item.b);
        case "cancel": return Math.sqrt(item.n) + (item.c - Math.sqrt(item.n));
        case "multiple": return item.c * Math.sqrt(item.n);
        case "periodicSum": return item.a / 9 + item.b / 9;
        case "reducible": return Math.sqrt(item.p / item.q);
      }
    };
    // I denominatori possibili sono al più 9: 2520 è multiplo di tutti i numeri fino a 10.
    const looksRational = (item: Made): boolean => Math.abs(approx(item) * 2520 - Math.round(approx(item) * 2520)) < 1e-6;
    return [m.right, ...m.wrong].every((item, i) => texts[i] === `$${madeLatex(item)}$` && looksRational(item) === ((m.ask === "rational") === (i === 0)));
  }
  const seconds = m.pair === "xy" ? IRRATIONALS : RATIONALS;
  const canBeRational = (b: Built): boolean => IRRATIONALS.some((x) => seconds.some((v) => {
    const value = b.value(x, v);
    return value !== null && isRationalField(value);
  }));
  return [m.right, ...m.wrong].every((b, i) => texts[i] === `$${b.latex}$` && canBeRational(b) === ((m.ask === "canBeRational") === (i === 0)));
}

// ───────────────────────────── verifica ─────────────────────────────

function verifyModel(model: Model, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice") return false;
  const wantRational = model.ask === "rational";
  if (isRational(model.correct) !== wantRational) return false;
  if (model.wrong.some((item) => isRational(item) === wantRational)) return false;
  const texts = [answer.correct, ...answer.wrong.map((w) => w.value)];
  return new Set(texts).size === 4 && texts[0] === `$${latexOf(model.correct)}$`;
}

export default defineGenerator({
  code: "V1.M02.A07.g1",
  skill: "V1.M02.A07",
  lesson: "V1.M02.L06",
  title: "Razionali e irrazionali",
  levels: [1, 2, 3, 4],
  errors: [CONFUSED, "LOG.DA_UN_ESEMPIO", "ALG.RADICE_SOMMA"],
  limits: { maxInteger: 1000, maxDenominator: 100 },
  generate({ level, rng }) {
    return level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng));
  },
  verify(exercise: Exercise) {
    if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    return verifyModel(buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  },
});
