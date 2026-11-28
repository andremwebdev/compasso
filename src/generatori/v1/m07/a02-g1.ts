// V1.M07.A02.g1 — Classificare un sistema lineare di due equazioni con un parametro (lezione V1.M07.L02).
//
// All'indietro: si scelgono prima i valori di k che annullano il prodotto in croce ab' − a'b e, per
// ognuno, se il sistema lì è impossibile o indeterminato; poi i coefficienti e i termini noti che lo
// realizzano. La risposta è una scelta tra affermazioni («Determinato per k ≠ 2; impossibile per k = 2»),
// e ogni affermazione sbagliata nasce da un errore tipico:
// - ALG.SISTEMA_TERMINI_NOTI: per i valori speciali si guarda solo il prodotto in croce, e
//   impossibile e indeterminato si scambiano (i termini noti non sono stati confrontati);
// - ALG.PARAMETRO_COEFFICIENTE: si divide per ab' − a'b senza studiare dove si annulla:
//   «determinato per ogni k»;
// - ALG.COEFFICIENTE_INVERTITO (livello 1): da λk = μ si scrive k = λ/μ;
// - ALG.RADICE_DEL_QUADRATO (livello 2): da k² = t² si tiene solo k = t;
// - ALG.SEGNI_FATTORI (livello 3): da (k − r₁)(k − r₂) = 0 si scrive k = −r₁, k = −r₂.
//
// Livello 1: k in un solo coefficiente, un valore speciale.
// Livello 2: kx + my = c, nx + ky = c′ con mn = t²: due valori speciali ±t, uno impossibile e uno indeterminato.
// Livello 3: (k + p)x + my = c, nx + (k + q)y = c′: il prodotto in croce è un trinomio con due zeri interi.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { simplify } from "../../../motore/algebra/simplify";
import { add, mul, num, pow, relation, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { classify2, numLatex, paren, term, type Outcome } from "../../comuni/linear-systems";
import { distinctWrong } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

/** Un coefficiente che dipende da k: α·k + β. */
type Coefficient = readonly [alpha: number, beta: number];
/** Un'equazione [a, b, c] con i coefficienti in k. */
type Row = readonly [Coefficient, Coefficient, Coefficient];

type Special = { readonly k: number; readonly outcome: Exclude<Outcome, "determined"> };

interface Model {
  readonly level: number;
  readonly rows: readonly [Row, Row];
  /** I valori di k che annullano il prodotto in croce, in ordine crescente, con l'esito del sistema. */
  readonly specials: readonly Special[];
}

type WrongError = "ALG.SISTEMA_TERMINI_NOTI" | "ALG.PARAMETRO_COEFFICIENTE" | "ALG.COEFFICIENTE_INVERTITO" | "ALG.RADICE_DEL_QUADRATO" | "ALG.SEGNI_FATTORI";

const C = (beta: number): Coefficient => [0, beta];
const K = (beta = 0): Coefficient => [1, beta];
const at = (c: Coefficient, k: number | Rational): Rational => Rational.from(k).mul(c[0]).add(c[1]);
const rowAt = (row: Row, k: number | Rational): Rational[] => row.map((c) => at(c, k));
const other = (outcome: Special["outcome"]): Special["outcome"] => (outcome === "impossible" ? "indeterminate" : "impossible");

/** Il prodotto in croce ab' − a'b come polinomio in k: [coefficiente di k², di k, termine noto]. */
function crossPolynomial(rows: readonly [Row, Row]): [number, number, number] {
  const [a, b] = rows[0];
  const [a2, b2] = rows[1];
  const times = (p: Coefficient, q: Coefficient): [number, number, number] => [p[0] * q[0], p[0] * q[1] + p[1] * q[0], p[1] * q[1]];
  const left = times(a, b2);
  const right = times(a2, b);
  return [left[0] - right[0], left[1] - right[1], left[2] - right[2]];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Il fattore ρ per cui, al valore k, la seconda equazione ha il primo membro ρ volte quello della prima. */
function ratioAt(rows: readonly [Row, Row], k: number): Rational {
  const first = rowAt(rows[0], k);
  const second = rowAt(rows[1], k);
  const index = (first[0] as Rational).isZero() ? 1 : 0;
  return (second[index] as Rational).div(first[index] as Rational);
}

/** Il termine noto c′ della seconda equazione perché al valore k il sistema abbia l'esito voluto. */
function secondKnown(rows: readonly [Row, Row], k: number, c: number, outcome: Special["outcome"], rng: Rng_): number | null {
  const proportional = ratioAt(rows, k).mul(c);
  if (outcome === "indeterminate") return proportional.isInteger() ? proportional.toInteger() : null;
  const value = proportional.isInteger() ? proportional.toInteger() + rng.intExcept(-4, 4) : Math.round(proportional.toNumber()) + rng.intExcept(-2, 2);
  return Rational.of(value).eq(proportional) ? null : value;
}

function withKnown(rows: readonly [Row, Row], c: number, c2: number): [Row, Row] {
  return [[rows[0][0], rows[0][1], C(c)], [rows[1][0], rows[1][1], C(c2)]];
}

function buildModel(level: number, rng: Rng_): Model {
  for (let attempt = 0; attempt < 500; attempt++) {
    const model = level === 1 ? drawLevel1(rng) : level === 2 ? drawLevel2(rng) : drawLevel3(rng);
    if (model && sane(model)) return model;
  }
  throw new Error("V1.M07.A02.g1: nessun sistema adatto trovato.");
}

/** Controlli comuni: ai valori speciali ogni equazione ha ancora un'incognita, e l'esito è quello dichiarato. */
function sane(model: Model): boolean {
  return model.specials.every((special) => {
    const first = rowAt(model.rows[0], special.k);
    const second = rowAt(model.rows[1], special.k);
    if ([first, second].some((row) => (row[0] as Rational).isZero() && (row[1] as Rational).isZero())) return false;
    return classify2(first, second) === special.outcome && model.rows.every((row) => rowAt(row, special.k).every((value) => value.abs().toNumber() <= 40));
  });
}

/** Livello 1: k in un solo coefficiente. */
function drawLevel1(rng: Rng_): Model | null {
  const position = rng.pick([0, 1, 2, 3] as const);
  const values = [rng.intExcept(-5, 5), rng.intExcept(-5, 5), rng.intExcept(-5, 5), rng.intExcept(-5, 5)];
  const coefficients: Coefficient[] = values.map((value, index) => (index === position ? K() : C(value)));
  const base: [Row, Row] = [[coefficients[0] as Coefficient, coefficients[1] as Coefficient, C(0)], [coefficients[2] as Coefficient, coefficients[3] as Coefficient, C(0)]];
  const [, lambda, mu] = crossPolynomial(base);
  // λk + μ = 0: un solo valore speciale, intero, non ±1 e non 0 (così k = λ/μ è un altro numero).
  if (lambda === 0 || mu % lambda !== 0) return null;
  const k = -mu / lambda;
  if (Math.abs(k) < 2 || Math.abs(k) > 8) return null;
  const outcome = rng.pick(["impossible", "indeterminate"] as const);
  const c = rng.intExcept(-6, 6);
  const c2 = secondKnown(base, k, c, outcome, rng);
  if (c2 === null) return null;
  return { level: 1, rows: withKnown(base, c, c2), specials: [{ k, outcome }] };
}

/** Livello 2: kx + my = c, nx + ky = c′ con mn = t². */
function drawLevel2(rng: Rng_): Model | null {
  const [m0, n0, t] = rng.pick([[1, 4, 2], [4, 1, 2], [2, 2, 2], [1, 9, 3], [9, 1, 3], [3, 3, 3], [2, 8, 4], [8, 2, 4], [4, 4, 4], [1, 1, 1], [2, 18, 6]] as const);
  const s = rng.sign();
  const base: [Row, Row] = [[K(), C(s * m0), C(0)], [C(s * n0), K(), C(0)]];
  const indeterminateAt = rng.pick([t, -t]);
  const c = rng.intExcept(-6, 6);
  const c2 = secondKnown(base, indeterminateAt, c, "indeterminate", rng);
  if (c2 === null) return null;
  const specials: Special[] = [-t, t].map((k) => ({ k, outcome: k === indeterminateAt ? "indeterminate" : "impossible" }));
  return { level: 2, rows: withKnown(base, c, c2), specials };
}

/** Livello 3: (k + p)x + my = c, nx + (k + q)y = c′, con il prodotto in croce (k − r₁)(k − r₂). */
function drawLevel3(rng: Rng_): Model | null {
  const r1 = rng.int(-5, 4);
  const r2 = rng.int(r1 + 1, 5);
  if (r1 === -r2) return null;
  const p = rng.intExcept(-4, 4);
  const q = -(r1 + r2) - p;
  if (q === 0) return null;
  const product = p * q - r1 * r2;
  const divisors = [1, 2, 3, 4, 5, 6].filter((d) => product !== 0 && product % d === 0 && Math.abs(product / d) <= 6);
  if (divisors.length === 0) return null;
  const m = rng.pick(divisors) * rng.sign();
  const n = product / m;
  const base: [Row, Row] = [[K(p), C(m), C(0)], [C(n), K(q), C(0)]];
  const pattern = rng.pick(["first", "second", "none"] as const);
  const c = rng.intExcept(-6, 6);
  const indeterminateAt = pattern === "first" ? r1 : pattern === "second" ? r2 : null;
  let c2: number | null;
  if (indeterminateAt === null) {
    c2 = rng.intExcept(-8, 8);
  } else {
    c2 = secondKnown(base, indeterminateAt, c, "indeterminate", rng);
  }
  if (c2 === null) return null;
  const rows = withKnown(base, c, c2);
  const specials: Special[] = [r1, r2].map((k) => ({ k, outcome: classify2(rowAt(rows[0], k), rowAt(rows[1], k)) as Special["outcome"] }));
  if (specials.some((special) => (special.outcome as Outcome) === "determined")) return null;
  // Il modello dice esiti scelti prima: se un valore è indeterminato per caso, la forma «none» non vale.
  if (indeterminateAt === null && specials.some((special) => special.outcome === "indeterminate")) return null;
  return { level: 3, rows, specials };
}

// ───────────────────────────── scrittura ─────────────────────────────

const k = sym("k");
const X = sym("x");
const Y = sym("y");

const OUTCOME_WORD: Record<Special["outcome"], string> = { impossible: "impossibile", indeterminate: "indeterminato" };

/** L'affermazione «Determinato per k ≠ …; impossibile per k = …». */
function statement(specials: readonly { readonly k: Rational; readonly outcome: Special["outcome"] }[]): string {
  if (specials.length === 0) return "Determinato per ogni valore di $k$.";
  const sorted = [...specials].sort((s, t) => s.k.cmp(t.k));
  const excluded = sorted.map((special) => `$k \\ne ${numLatex(special.k)}$`).join(" e ");
  const outcomes = sorted.map((special) => special.outcome);
  const tail = sorted.length === 2 && outcomes[0] === outcomes[1]
    ? `${OUTCOME_WORD[outcomes[0] as Special["outcome"]]} per $k = ${numLatex(sorted[0]?.k ?? 0)}$ e per $k = ${numLatex(sorted[1]?.k ?? 0)}$`
    : sorted.map((special) => `${OUTCOME_WORD[special.outcome]} per $k = ${numLatex(special.k)}$`).join(", ");
  return `Determinato per ${excluded}; ${tail}.`;
}

const asRational = (specials: readonly Special[]) => specials.map((special) => ({ k: Rational.of(special.k), outcome: special.outcome }));

/** Un coefficiente scritto davanti all'incognita: kx, (k − 3)x, 2y, −y. */
function coefficientTerm(c: Coefficient, variable: Expr): Expr | null {
  if (c[0] === 0) return c[1] === 0 ? null : term(c[1], variable);
  const inner = c[1] === 0 ? k : add(k, num(c[1]));
  return mul(inner, variable);
}

function rowLatex(row: Row): string {
  const terms = [coefficientTerm(row[0], X), coefficientTerm(row[1], Y)].filter((t): t is Expr => t !== null);
  return toLatex(relation(add(...terms), "=", num(row[2][1])));
}

/** Un coefficiente in LaTeX, da solo (per «a = k − 3»). */
const coefficientLatex = (c: Coefficient): string => (c[0] === 0 ? String(c[1]) : toLatex(c[1] === 0 ? k : add(k, num(c[1]))));
/** Un coefficiente in un prodotto: tra parentesi se è una somma o un numero negativo. */
const factorLatex = (c: Coefficient): string => (c[0] === 0 ? paren(c[1]) : c[1] === 0 ? "k" : `\\left(${coefficientLatex(c)}\\right)`);

/** Il polinomio in k, scritto ordinato. */
function polyLatex([a2, a1, a0]: readonly number[]): string {
  const terms: Expr[] = [];
  if (a2) terms.push(term(a2 as number, pow(k, 2)));
  if (a1) terms.push(term(a1 as number, k));
  if (a0 || terms.length === 0) terms.push(num(a0 as number));
  return toLatex(simplify(add(...terms)));
}

/** La sostituzione di un valore speciale e la conclusione, come nel passo 3 della lezione. */
function specialText(model: Model, special: Special): string {
  const first = rowAt(model.rows[0], special.k);
  const second = rowAt(model.rows[1], special.k);
  const line = (row: Rational[]) => toLatex(relation(simplify(add(...[term(row[0] as Rational, X), term(row[1] as Rational, Y)].filter((_, i) => !(row[i] as Rational).isZero()))), "=", num(row[2] as Rational)));
  const system = `\\begin{cases} ${line(first)} \\\\ ${line(second)} \\end{cases}`;
  const rho = ratioAt(model.rows, special.k);
  const c = first[2] as Rational;
  const c2 = second[2] as Rational;
  const why = special.outcome === "indeterminate"
    ? `La seconda equazione è la prima moltiplicata per $${numLatex(rho)}$, termine noto compreso ($${paren(rho)} \\cdot ${paren(c)} = ${numLatex(c2)}$): **indeterminato**.`
    : `Il primo membro della seconda è $${numLatex(rho)}$ volte quello della prima, ma il termine noto no: $${paren(rho)} \\cdot ${paren(c)} = ${numLatex(rho.mul(c))} \\ne ${numLatex(c2)}$. **Impossibile**.`;
  return `- $k = ${special.k}$: $${system}$. ${why}`;
}

function draftOf(model: Model): ExerciseDraft {
  const { rows, specials, level } = model;
  const [a, b] = rows[0];
  const [a2, b2] = rows[1];
  const cross = crossPolynomial(rows);
  const system = `\\begin{cases} ${rowLatex(rows[0])} \\\\ ${rowLatex(rows[1])} \\end{cases}`;
  const steps: SolutionStep[] = [];
  steps.push({ text: `**Passo 1.** Il sistema è in forma normale, con $a = ${coefficientLatex(a)}$, $b = ${coefficientLatex(b)}$, $a' = ${coefficientLatex(a2)}$, $b' = ${coefficientLatex(b2)}$.` });
  const product = `${factorLatex(a)} \\cdot ${factorLatex(b2)} - ${factorLatex(a2)} \\cdot ${factorLatex(b)}`;
  const values = specials.map((special) => `$k = ${special.k}$`).join(" e ");
  let zeros: string;
  if (level === 1) {
    const lambda = cross[1];
    const mu = -cross[2];
    zeros = `che vale $0$ quando $${toLatex(term(lambda, k))} = ${mu}$, cioè per $k = ${numLatex(Rational.of(mu, lambda))}$ (si divide per il coefficiente di $k$).`;
  } else if (level === 2) {
    zeros = `che vale $0$ quando $k^2 = ${-cross[2]}$, cioè per $k = ${specials[1]?.k}$ **e** per $k = ${specials[0]?.k}$: un quadrato ha due radici opposte.`;
  } else {
    const [r1, r2] = specials.map((special) => special.k) as [number, number];
    const factor = (r: number) => (r === 0 ? "k" : `\\left(${toLatex(add(k, num(-r)))}\\right)`);
    zeros = `Scomponi: $${polyLatex(cross)} = ${factor(r1)}${factor(r2)}$, che vale $0$ per $k = ${r1}$ e per $k = ${r2}$ (ogni fattore si annulla per il numero **opposto** a quello scritto).`;
  }
  steps.push({ text: `**Passo 2.** Prodotto in croce: $ab' - a'b = ${product} = ${polyLatex(cross)}$${level === 3 ? ". " : ", "}${zeros} Per ${specials.map((special) => `$k \\ne ${special.k}$`).join(" e ")} il sistema è **determinato**.` });
  const study = specials.length === 1 ? `il valore ${values} sostituendolo` : `i valori ${values} **uno alla volta**, sostituendoli`;
  steps.push({ text: `**Passo 3.** Studia ${study} nel sistema:\n\n${specials.map((special) => specialText(model, special)).join("\n")}` });
  const correct = statement(asRational(specials));
  steps.push({ text: `In conclusione: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}` });
  const candidates: ({ error: WrongError; value: string } | null)[] = [
    { error: "ALG.SISTEMA_TERMINI_NOTI", value: statement(specials.map((special) => ({ k: Rational.of(special.k), outcome: other(special.outcome) }))) },
    { error: "ALG.PARAMETRO_COEFFICIENTE", value: statement([]) },
  ];
  if (level === 1) {
    const lambda = cross[1];
    const mu = -cross[2];
    candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: statement([{ k: Rational.of(lambda, mu), outcome: (specials[0] as Special).outcome }]) });
  } else if (level === 2) {
    const positive = specials[1] as Special;
    candidates.push({ error: "ALG.RADICE_DEL_QUADRATO", value: statement([{ k: Rational.of(positive.k), outcome: positive.outcome }]) });
  } else {
    candidates.push({ error: "ALG.SEGNI_FATTORI", value: statement(specials.map((special) => ({ k: Rational.of(-special.k), outcome: special.outcome }))) });
  }
  return {
    prompt: `Classifica, al variare del parametro reale $k$, il sistema\n\n$$${system}$$\n\nQuale affermazione è vera?`,
    answer: { kind: "choice", correct, wrong: distinctWrong(correct, candidates, (s, t) => s === t) },
    steps,
    hints: [
      "Calcola il prodotto in croce $ab' - a'b$: dove non vale $0$ il sistema è determinato.",
      "Trova i valori di $k$ che annullano $ab' - a'b$ e sostituiscili **uno alla volta** nel sistema: per ognuno guarda se anche i termini noti sono nella stessa proporzione.",
    ],
  };
}

export default defineGenerator({
  code: "V1.M07.A02.g1",
  skill: "V1.M07.A02",
  lesson: "V1.M07.L02",
  title: "Sistemi lineari con un parametro",
  levels: [1, 2, 3],
  errors: ["ALG.SISTEMA_TERMINI_NOTI", "ALG.PARAMETRO_COEFFICIENTE", "ALG.COEFFICIENTE_INVERTITO", "ALG.RADICE_DEL_QUADRATO", "ALG.SEGNI_FATTORI"],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: si classifica il sistema per ogni intero k da −30 a 30 (sostituendo e
  // usando la definizione con i minori), e il prodotto in croce, calcolato in tre punti, non ha altri
  // zeri oltre a quelli trovati. L'affermazione giusta deve descrivere esattamente quei casi.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "choice") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const found: Special[] = [];
    for (let value = -30; value <= 30; value++) {
      const outcome = classify2(rowAt(model.rows[0], value), rowAt(model.rows[1], value));
      if (outcome !== "determined") found.push({ k: value, outcome });
    }
    // ab' − a'b in k = 0, 1, −1: un polinomio di grado al più 2 con al più found.length zeri.
    const crossAt = (value: number) => {
      const r1 = rowAt(model.rows[0], value);
      const r2 = rowAt(model.rows[1], value);
      return (r1[0] as Rational).mul(r2[1] as Rational).sub((r2[0] as Rational).mul(r1[1] as Rational)).toNumber();
    };
    const [f0, f1, fm] = [crossAt(0), crossAt(1), crossAt(-1)];
    const a2 = (f1 + fm) / 2 - f0;
    const a1 = (f1 - fm) / 2;
    const degree = a2 !== 0 ? 2 : a1 !== 0 ? 1 : 0;
    const realZeros = degree === 2 ? (a1 * a1 - 4 * a2 * f0 > 0 ? 2 : a1 * a1 - 4 * a2 * f0 === 0 ? 1 : 0) : degree;
    if (degree === 0 || realZeros !== found.length) return false;
    return answer.correct === statement(asRational(found));
  },
});
