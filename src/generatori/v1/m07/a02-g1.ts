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
// Livello 4 «TOL», con k anche nei termini noti:
//   - per quali k il sistema è impossibile, ha infinite soluzioni, ne ha almeno una: chi annulla il prodotto in
//     croce trova due valori, ma uno può non andare bene. A volte un'equazione ha i due coefficienti uguali a
//     k − a: per k = a diventa 0 = c, e chi divide per k − a perde quel valore;
//   - quale affermazione è vera: la formula x = c/(k + r) dà un numero anche dove il sistema ha infinite soluzioni.
// Solo al livello 4:
// - LOG.ALTRA_DOMANDA: i valori per cui il sistema è determinato, invece di quelli chiesti;
// - LOG.COPPIA_ORDINATA: la soluzione con le coordinate scambiate;
// - CALC.PORTARE_FUORI: da k² = 4 si scrive k = ±4, senza estrarre la radice.

import { defineGenerator, TOL_WRONG, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { simplify } from "../../../motore/algebra/simplify";
import { add, mul, neg, num, pow, relation, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { classify2, numLatex, paren, solveExact, term, type Outcome } from "../../comuni/linear-systems";
import { hasValue, parameterSlips, valuesFor, valuesOption, type ParameterAsk } from "../../comuni/parameter-values";
import { tolWrongs, type TolSlip } from "../../comuni/tol";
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

type WrongError = "CALC.REGOLA_SEGNI" | "ALG.SISTEMA_TERMINI_NOTI" | "ALG.PARAMETRO_COEFFICIENTE" | "ALG.COEFFICIENTE_INVERTITO" | "ALG.RADICE_DEL_QUADRATO" | "ALG.SEGNI_FATTORI";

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

/**
 * Un sistema determinato per ogni k: al livello 1 k è solo in un termine noto, al 2 il prodotto in croce è
 * k² + t², al 3 un trinomio con Δ < 0. Serve perché «determinato per ogni valore di k» è sempre tra le
 * opzioni: qualche volta deve essere la giusta (docs/controllo, D01-06).
 */
function alwaysDetermined(level: number, rng: Rng_): Model {
  for (;;) {
    const [c, c2] = [rng.intExcept(-6, 6), rng.intExcept(-6, 6)];
    if (level === 1) {
      const [a, b, a2, b2] = [rng.intExcept(-5, 5), rng.intExcept(-5, 5), rng.intExcept(-5, 5), rng.intExcept(-5, 5)];
      // Il valore di k che metterebbe i termini noti in proporzione con i coefficienti di x: intero, e non zero.
      if (a * b2 === a2 * b || (c2 * a) % a2 !== 0) continue;
      return { level, rows: [[C(a), C(b), K()], [C(a2), C(b2), C(c2)]], specials: [] };
    }
    if (level === 2) {
      const [m0, n0] = rng.pick([[1, 4], [4, 1], [2, 2], [1, 9], [9, 1], [3, 3], [2, 8], [8, 2], [4, 4]] as const);
      const s = rng.sign();
      return { level, rows: [[K(), C(s * m0), C(c)], [C(-s * n0), K(), C(c2)]], specials: [] };
    }
    const [p, q, m, n] = [rng.intExcept(-4, 4), rng.intExcept(-4, 4), rng.int(1, 6) * rng.sign(), rng.int(1, 6)];
    // (k + p)(k + q) − mn non si annulla mai, ma con il segno di mn sbagliato avrebbe due zeri interi.
    const [below, above] = [(p - q) ** 2 + 4 * m * n, (p - q) ** 2 - 4 * m * n];
    const root = Math.sqrt(above);
    if (below >= 0 || !Number.isInteger(root) || (root - p - q) % 2 !== 0 || Math.abs(root - p - q) > 12 || Math.abs(root + p + q) > 12) continue;
    return { level, rows: [[K(p), C(m), C(c)], [C(n), K(q), C(c2)]], specials: [] };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  const always = rng.fork("sempre determinato");
  if (always.bool(0.15)) return alwaysDetermined(level, always);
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
  return toLatex(relation(add(...terms), "=", row[2][0] === 0 ? num(row[2][1]) : k));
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

/** Perché il prodotto in croce non vale mai zero, e le risposte di chi crede di sì. */
function neverZero({ level, rows }: Model): { readonly why: string; readonly wrong: { readonly error: WrongError; readonly value: string; readonly note?: string }[] } {
  const cross = crossPolynomial(rows);
  const at0 = (values: readonly number[], outcome: Special["outcome"]): string => statement(values.map((value) => ({ k: Rational.of(value), outcome })));
  if (level === 1) {
    const [a, a2, c2] = [rows[0][0][1], rows[1][0][1], rows[1][2][1]];
    const k0 = (c2 * a) / a2;
    const note = `$k$ è solo in un termine noto. Se il sistema è determinato lo dicono i coefficienti di $x$ e di $y$: $ab' - a'b = ${cross[2]}$ non dipende da $k$ e non è zero.`;
    return {
      why: "che non dipende da $k$ ($k$ è solo in un termine noto) e non è zero.",
      wrong: [
        { error: "ALG.SISTEMA_TERMINI_NOTI", value: at0([k0], "impossible"), note },
        { error: "ALG.PARAMETRO_COEFFICIENTE", value: at0([0], "impossible"), note },
        { error: "ALG.SISTEMA_TERMINI_NOTI", value: at0([k0], "indeterminate"), note },
      ],
    };
  }
  if (level === 2) {
    const square = cross[2];
    const t = Math.sqrt(square);
    const note = `$k^2 + ${square}$ non vale mai zero: $k^2$ non è mai negativo, quindi la somma è almeno $${square}$. La scomposizione in due fattori vale per $k^2 - ${square}$.`;
    return {
      why: `che non vale mai $0$: $k^2$ non è mai negativo, quindi la somma è almeno $${square}$.`,
      wrong: [
        { error: "ALG.SEGNI_FATTORI", value: at0([-t, t], "impossible"), note },
        { error: "ALG.RADICE_DEL_QUADRATO", value: at0([-square], "impossible"), note },
        { error: "ALG.SEGNI_FATTORI", value: at0([t], "impossible"), note },
      ],
    };
  }
  const [, b, c] = cross;
  const [p, q] = [rows[0][0][1], rows[1][1][1]];
  const delta = b * b - 4 * c;
  const root = Math.sqrt((p - q) ** 2 + 4 * (c - p * q));
  const zeros = [(-p - q - root) / 2, (-p - q + root) / 2];
  return {
    why: `che non vale mai $0$: il suo discriminante è $\\Delta = ${b < 0 ? `(${b})` : b}^2 - 4 \\cdot ${c < 0 ? `(${c})` : c} = ${delta} < 0$.`,
    wrong: [
      { error: "CALC.REGOLA_SEGNI", value: at0(zeros, "impossible") },
      { error: "ALG.PARAMETRO_COEFFICIENTE", value: at0([...new Set([-p, -q])], "impossible"), note: "Questi sono i valori di $k$ che annullano un coefficiente. Il sistema smette di essere determinato quando si annulla il prodotto in croce, che qui non vale mai zero." },
      { error: "CALC.REGOLA_SEGNI", value: at0(zeros, "indeterminate") },
    ],
  };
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
  if (specials.length === 0) {
    const { why, wrong } = neverZero(model);
    const correct = statement([]);
    steps.push({ text: `**Passo 2.** Prodotto in croce: $ab' - a'b = ${product} = ${polyLatex(cross)}$, ${why}` });
    steps.push({ text: `**Passo 3.** Dove il prodotto in croce non è zero il sistema è **determinato**: qui succede sempre. In conclusione: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}` });
    return { prompt: classifyPrompt(system), answer: { kind: "choice", correct, wrong: distinctWrong(correct, wrong, (s, t) => s === t) }, steps, hints: HINTS };
  }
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
  return { prompt: classifyPrompt(system), answer: { kind: "choice", correct, wrong: distinctWrong(correct, candidates, (s, t) => s === t) }, steps, hints: HINTS };
}

const classifyPrompt = (system: string): string => `Classifica, al variare del parametro reale $k$, il sistema\n\n$$${system}$$\n\nQuale affermazione è vera?`;
const HINTS: readonly [string, string] = [
  "Calcola il prodotto in croce $ab' - a'b$: dove non vale $0$ il sistema è determinato.",
  "Cerca i valori di $k$ che annullano $ab' - a'b$, se ce ne sono, e sostituiscili **uno alla volta** nel sistema: per ognuno guarda se anche i termini noti sono nella stessa proporzione.",
];

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un'affermazione sul sistema: la verità si ricalcola dalle equazioni (`claimHolds`). */
type Claim =
  /** Per questo k: nessuna soluzione, infinite, oppure solo la coppia data. */
  | { readonly kind: "at"; readonly k: number; readonly says: Special["outcome"] | readonly [Rational, Rational] }
  /** Nessuna soluzione per tutti e due i valori. */
  | { readonly kind: "bothImpossible"; readonly values: readonly [number, number] }
  /** Una sola soluzione per ogni k tranne quelli dell'elenco. */
  | { readonly kind: "uniqueExcept"; readonly values: readonly number[] };

type TolModel =
  /** `zeroRow`: il valore di k che annulla i due coefficienti di un'equazione, se c'è. */
  | { readonly kind: "values"; readonly ask: ParameterAsk; readonly rows: readonly [Row, Row]; readonly specials: readonly Special[]; readonly zeroRow: number | null }
  | { readonly kind: "claims"; readonly rows: readonly [Row, Row]; readonly specials: readonly Special[]; readonly right: Claim; readonly wrong: readonly { readonly error: ErrorCode; readonly claim: Claim }[] };

/** Primi membri con il prodotto in croce (k − r₁)(k − r₂), o il suo opposto se le equazioni sono scambiate. */
function drawSides(rng: Rng_, withZeroRow: boolean): { readonly sides: readonly [Row, Row]; readonly zeros: readonly [number, number]; readonly zeroRow: number | null } | null {
  if (withZeroRow) {
    // (k − a)x ± (k − a)y e nx + (k + q)y: il prodotto in croce è (k − a)(k + q ∓ n).
    const a = rng.intExcept(-5, 5);
    const s = rng.sign();
    const n = rng.intExcept(-5, 5);
    const q = rng.int(-4, 4);
    const b = s * n - q;
    if (b === a || Math.abs(b) > 6) return null;
    const zeroSide: Row = [K(-a), [s, -s * a], C(0)];
    return { sides: rng.bool(0.7) ? [zeroSide, [C(n), K(q), C(0)]] : [[C(n), K(q), C(0)], zeroSide], zeros: a < b ? [a, b] : [b, a], zeroRow: a };
  }
  const r1 = rng.int(-5, 4);
  const r2 = rng.int(r1 + 1, 5);
  const p = r1 === -r2 ? rng.pick([0, 0, rng.int(-3, 3)]) : rng.int(-4, 4);
  const q = -(r1 + r2) - p;
  const product = p * q - r1 * r2;
  const divisors = [1, 2, 3, 4, 5, 6].filter((d) => product !== 0 && product % d === 0 && Math.abs(product / d) <= 8);
  if (divisors.length === 0 || Math.abs(q) > 7) return null;
  const m = rng.pick(divisors) * rng.sign();
  return { sides: [[K(p), C(m), C(0)], [C(product / m), K(q), C(0)]], zeros: [r1, r2], zeroRow: null };
}

/** I termini noti, anche con k, perché ai due valori il sistema abbia gli esiti voluti. */
function drawKnown(rng: Rng_, sides: readonly [Row, Row], zeros: readonly [number, number], outcomes: readonly Special["outcome"][], zeroRow: number | null): readonly [Row, Row] | null {
  const slopeOf = (): number => rng.pick([0, 0, 1, 1, -1, 2]);
  // Un'equazione ha il termine noto libero; quello dell'altra si ricava dove il sistema deve essere indeterminato.
  const leading = zeroRow !== null && rowAt(sides[1], zeroRow).every((v) => v.isZero()) ? 1 : 0;
  const zeroFree = zeroRow !== null && outcomes[zeros.indexOf(zeroRow)] === "indeterminate";
  const lambda = rng.pick([1, -1, 2, 3]);
  const first: Coefficient = zeroFree ? [lambda, -lambda * (zeroRow as number)] : [slopeOf(), rng.int(-6, 6)];
  const ordered: readonly [Row, Row] = leading === 0 ? sides : [sides[1], sides[0]];
  const targets = zeros.flatMap((r, i) => (outcomes[i] === "indeterminate" && r !== zeroRow ? [{ r, value: ratioAt(ordered, r).mul(at(first, r)) }] : []));
  let slope = Rational.of(slopeOf());
  if (targets.length === 2) {
    const [t1, t2] = targets as [{ r: number; value: Rational }, { r: number; value: Rational }];
    slope = t2.value.sub(t1.value).div(t2.r - t1.r);
  }
  const target = targets[0];
  const start = target ? target.value.sub(slope.mul(target.r)) : Rational.of(rng.int(-6, 6));
  if (!slope.isInteger() || !start.isInteger() || slope.abs().toNumber() > 3 || start.abs().toNumber() > 12) return null;
  const second: Coefficient = [slope.toInteger(), start.toInteger()];
  if (first[0] === 0 && second[0] === 0) return null;
  const known = leading === 0 ? [first, second] : [second, first];
  const rows: [Row, Row] = [[sides[0][0], sides[0][1], known[0] as Coefficient], [sides[1][0], sides[1][1], known[1] as Coefficient]];
  return zeros.every((r, i) => classify2(rowAt(rows[0], r), rowAt(rows[1], r)) === outcomes[i]) ? rows : null;
}

const smallAt = (rows: readonly [Row, Row], values: readonly number[]): boolean => values.every((k) => rows.every((row) => rowAt(row, k).every((v) => v.abs().toNumber() <= 20)));

function buildLevel4(rng: Rng_): TolModel {
  if (rng.bool(0.3)) {
    for (;;) {
      const model = drawClaims(rng);
      if (model) return model;
    }
  }
  const ask = rng.pick(["impossible", "impossible", "indeterminate", "indeterminate", "solvable"] as const);
  const outcomes = rng.pick([
    ["impossible", "indeterminate"], ["impossible", "indeterminate"], ["indeterminate", "impossible"], ["indeterminate", "impossible"],
    ["impossible", "impossible"], ["impossible", "impossible"], ["indeterminate", "indeterminate"],
  ] as const);
  const withZeroRow = rng.bool(0.4);
  for (;;) {
    const drawn = drawSides(rng, withZeroRow);
    if (!drawn) continue;
    const { sides, zeros, zeroRow } = drawn;
    // Con questi primi membri gli esiti voluti possono non uscire al primo colpo: si riprovano i termini noti.
    for (let attempt = 0; attempt < 20; attempt++) {
      const rows = drawKnown(rng, sides, zeros, outcomes, zeroRow);
      if (!rows || !smallAt(rows, zeros)) continue;
      const model: TolModel = { kind: "values", ask, rows, zeroRow, specials: zeros.map((k, i) => ({ k, outcome: outcomes[i] as Special["outcome"] })) };
      if (valuesWrongs(model).length >= TOL_WRONG) return model;
    }
  }
}

type ValuesModel = Extract<TolModel, { kind: "values" }>;
type ClaimsModel = Extract<TolModel, { kind: "claims" }>;

function valuesWrongs({ ask, specials, zeroRow }: ValuesModel): ExpectedWrong<RichText>[] {
  const [low, high] = specials as [Special, Special];
  const zeroSlip: Parameters<typeof parameterSlips>[2][number] =
    zeroRow !== null
      ? { error: "ALG.PARAMETRO_COEFFICIENTE", specials: specials.filter((special) => special.k !== zeroRow) }
      : low.k === -high.k
        ? { error: "ALG.RADICE_DEL_QUADRATO", specials: [high] }
        : { error: "ALG.SEGNI_FATTORI", specials: specials.map((special) => ({ ...special, k: 0 - special.k })) };
  const slips: TolSlip[] = parameterSlips(ask, specials, [zeroSlip]);
  return tolWrongs(valuesOption(valuesFor(ask, specials)), slips);
}

// — Quale affermazione è vera —

/** Per kx + my = c, nx + ky = c′ e r il valore «indeterminato», la soluzione è (c/(k + r); c′/(k + r)). */
function formulaAt(rows: readonly [Row, Row], r: number, value: number): [Rational, Rational] {
  return [Rational.of(rows[0][2][1], value + r), Rational.of(rows[1][2][1], value + r)];
}

function drawClaims(rng: Rng_): ClaimsModel | null {
  const base = drawLevel2(rng);
  if (!base || !sane(base)) return null;
  const { rows, specials } = base;
  const t = Math.abs((specials[0] as Special).k);
  const free = (specials.find((special) => special.outcome === "indeterminate") as Special).k;
  const none = -free;
  const [c, c2] = [rows[0][2][1], rows[1][2][1]];
  const limit = formulaAt(rows, free, free);
  // Un k qualunque in cui la soluzione ha le coordinate intere.
  const plain = [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5].filter((k0) => Math.abs(k0) !== t && c % (k0 + free) === 0 && c2 % (k0 + free) === 0);
  if (c === c2 || plain.length === 0 || limit.some((v) => v.d > 2n)) return null;
  const k0 = rng.pick(plain);
  const point = formulaAt(rows, free, k0);
  const right = rng.pick<Claim>([
    { kind: "at", k: none, says: "impossible" },
    { kind: "at", k: free, says: "indeterminate" },
    { kind: "at", k: k0, says: point },
    { kind: "at", k: k0, says: point },
    { kind: "uniqueExcept", values: [-t, t] },
  ]);
  const swapped: Claim = { kind: "at", k: k0, says: [point[1], point[0]] };
  const others = rng.shuffle<{ readonly error: ErrorCode; readonly claim: Claim }>([
    { error: "ALG.SISTEMA_TERMINI_NOTI", claim: { kind: "at", k: none, says: "indeterminate" } },
    { error: "ALG.SISTEMA_TERMINI_NOTI", claim: { kind: "at", k: free, says: "impossible" } },
    { error: "ALG.SISTEMA_TERMINI_NOTI", claim: { kind: "bothImpossible", values: [-t, t] } },
    { error: "ALG.PARAMETRO_COEFFICIENTE", claim: { kind: "uniqueExcept", values: [] } },
    { error: "ALG.RADICE_DEL_QUADRATO", claim: { kind: "uniqueExcept", values: [t] } },
    { error: "LOG.COPPIA_ORDINATA", claim: swapped },
    // Da k² = 4 a k = ±4, la radice non estratta: due valori esclusi, come nell'affermazione vera.
    ...(t > 1 ? [{ error: "CALC.PORTARE_FUORI" as const, claim: { kind: "uniqueExcept" as const, values: [-t * t, t * t] } }] : []),
  ]);
  return { kind: "claims", rows, specials, right, wrong: [{ error: "ALG.PARAMETRO_COEFFICIENTE", claim: { kind: "at", k: free, says: limit } }, ...others.slice(0, TOL_WRONG - 1)] };
}

function claimText(claim: Claim): string {
  switch (claim.kind) {
    case "at": {
      const { says } = claim;
      return `Per $k = ${claim.k}$ ${says === "impossible" ? "non ha soluzioni" : says === "indeterminate" ? "ha infinite soluzioni" : `ha una sola soluzione, $(${numLatex(says[0])};\\ ${numLatex(says[1])})$`}.`;
    }
    case "bothImpossible":
      return `Non ha soluzioni né per $k = ${claim.values[0]}$ né per $k = ${claim.values[1]}$.`;
    case "uniqueExcept":
      return `Ha una sola soluzione per ogni $k$${claim.values.length === 0 ? "" : ` diverso da ${claim.values.map((v) => `$${v}$`).join(" e da ")}`}.`;
  }
}

/** La verità di un'affermazione, dalle equazioni: ogni k intero da −30 a 30, e la soluzione con l'eliminazione. */
function claimHolds(claim: Claim, rows: readonly [Row, Row]): boolean {
  const outcomeAt = (value: number): Outcome => classify2(rowAt(rows[0], value), rowAt(rows[1], value));
  switch (claim.kind) {
    case "at": {
      const { says } = claim;
      if (typeof says === "string") return outcomeAt(claim.k) === says;
      const solution = solveExact(rows.map((row) => rowAt(row, claim.k)));
      return solution !== null && says.every((value, i) => value.eq(solution[i] as Rational));
    }
    case "bothImpossible":
      return claim.values.every((value) => outcomeAt(value) === "impossible");
    case "uniqueExcept": {
      for (let value = -30; value <= 30; value++) if (!claim.values.includes(value) && outcomeAt(value) !== "determined") return false;
      return true;
    }
  }
}

// — Testo e passaggi —

/** Un termine con il coefficiente in k: kx, (k − 3)y, −(k − 3)y. */
function tolTerm(c: Coefficient, variable: Expr): Expr | null {
  return c[0] === -1 ? neg(mul(add(k, num(-c[1])), variable)) : coefficientTerm(c, variable);
}

/** α·k + β, scritto a mano. */
const linearLatex = ([alpha, beta]: Coefficient): string => polyLatex([0, alpha, beta]);

const tolRowLatex = (row: Row): string => `${toLatex(add(...[tolTerm(row[0], X), tolTerm(row[1], Y)].filter((t): t is Expr => t !== null)))} = ${linearLatex(row[2])}`;
const tolSystem = (rows: readonly [Row, Row]): string => `\\begin{cases} ${rows.map(tolRowLatex).join(" \\\\ ")} \\end{cases}`;

/** Un'equazione con i numeri: 2x − y = 3, oppure 0 = 3. */
function numericRow(row: readonly Rational[]): string {
  const [a, b, c] = row as [Rational, Rational, Rational];
  const terms = [a.isZero() ? null : term(a, X), b.isZero() ? null : term(b, Y)].filter((t): t is Expr => t !== null);
  return `${terms.length === 0 ? "0" : toLatex(simplify(add(...terms)))} = ${numLatex(c)}`;
}

/** Il sistema per un valore speciale di k, e che cosa se ne conclude. */
function specialStep(rows: readonly [Row, Row], special: Special): SolutionStep {
  const numbers = rows.map((row) => rowAt(row, special.k)) as [Rational[], Rational[]];
  const system = `\\begin{cases} ${numbers.map(numericRow).join(" \\\\ ")} \\end{cases}`;
  const zero = numbers.findIndex((row) => (row[0] as Rational).isZero() && (row[1] as Rational).isZero());
  let why: string;
  if (zero >= 0) {
    const name = zero === 0 ? "La prima" : "La seconda";
    why = special.outcome === "impossible"
      ? `${name} equazione è diventata $${numericRow(numbers[zero] as Rational[])}$, che è falsa: il sistema è **impossibile**.`
      : `${name} equazione è diventata $0 = 0$, sempre vera: resta solo l'altra, e il sistema è **indeterminato**.`;
  } else {
    const rho = ratioAt(rows, special.k);
    const [c, c2] = [numbers[0][2] as Rational, numbers[1][2] as Rational];
    const scaled = rho.mul(c);
    why = `Il primo membro della seconda equazione è quello della prima moltiplicato per $${numLatex(rho)}$, e $${numLatex(rho)} \\cdot ${paren(c)} = ${numLatex(scaled)}$. ` +
      (special.outcome === "indeterminate"
        ? "Il termine noto è proprio questo: le due equazioni dicono la stessa cosa, il sistema è **indeterminato**."
        : `Il termine noto invece è $${numLatex(c2)}$: il sistema è **impossibile**.`);
  }
  return { text: `**Per $k = ${special.k}$** il sistema diventa\n\n$$${system}$$\n\n${why}` };
}

function crossStep(rows: readonly [Row, Row], specials: readonly Special[]): SolutionStep {
  const cross = crossPolynomial(rows);
  const factor = (r: number): string => (r === 0 ? "k" : `\\left(${toLatex(add(k, num(-r)))}\\right)`);
  const [r1, r2] = specials.map((special) => special.k) as [number, number];
  const zeros = r2 === 0 ? [r2, r1] : [r1, r2];
  // Le equazioni scambiate danno il prodotto in croce con il segno opposto.
  const factors = `${cross[0] < 0 ? "-" : ""}${zeros.map(factor).join("")}`;
  return {
    text:
      `**Il prodotto in croce** $ab' - a'b$ è\n\n$$${polyLatex(cross)}$$\n\ne si scompone in\n\n$$${factors}$$\n\n` +
      `Vale $0$ per $k = ${r1}$ **e** per $k = ${r2}$. Per ogni altro $k$ il sistema è determinato; questi due valori si studiano uno alla volta, termini noti compresi.`,
  };
}

const ASK_TEXT: Readonly<Record<ParameterAsk, string>> = { impossible: "è **impossibile**", indeterminate: "ha **infinite** soluzioni", solvable: "ha **almeno una** soluzione" };
const ASK_END: Readonly<Record<ParameterAsk, string>> = {
  impossible: "Si chiede quando è impossibile",
  indeterminate: "Si chiede quando è indeterminato",
  solvable: "«Almeno una» vuol dire una sola oppure infinite: si toglie soltanto dove è impossibile",
};

function tolDraft(model: TolModel): ExerciseDraft {
  const { rows, specials } = model;
  const system = `$$${tolSystem(rows)}$$`;
  const study = [crossStep(rows, specials), ...specials.map((special) => specialStep(rows, special))];
  if (model.kind === "values") {
    const correct = valuesOption(valuesFor(model.ask, specials));
    const divided: SolutionStep[] = model.zeroRow === null ? [] : [{ text: `Attento a $k = ${model.zeroRow}$: dividendo un'equazione per $${toLatex(model.zeroRow === 0 ? k : add(k, num(-model.zeroRow)))}$ quel valore si perde, perché lì si dividerebbe per zero.` }];
    return {
      prompt: `Per quali valori reali di $k$ il sistema\n\n${system}\n\n${ASK_TEXT[model.ask]}?`,
      answer: { kind: "choice", correct: correct.text, wrong: valuesWrongs(model) },
      steps: [...study, ...divided, { text: `${ASK_END[model.ask]}. La risposta è: ${correct.text}.` }],
      hints: [
        "Dove il prodotto in croce $ab' - a'b$ non vale $0$ c'è una sola soluzione. Per quali $k$ vale $0$?",
        "Sostituisci quei valori nel sistema, **uno alla volta**: anche i termini noti cambiano con $k$, e i due casi possono finire in modo diverso.",
      ],
    };
  }
  const free = (specials.find((special) => special.outcome === "indeterminate") as Special).k;
  const bottom = toLatex(add(k, num(free)));
  const [c, c2] = [rows[0][2][1], rows[1][2][1]];
  const fraction = (n: number): string => `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${bottom}}`;
  const generic = model.right.kind === "at" && typeof model.right.says !== "string" ? ` Per $k = ${model.right.k}$ dà proprio $(${numLatex(model.right.says[0])};\\ ${numLatex(model.right.says[1])})$.` : "";
  return {
    prompt: `Quale affermazione sul sistema\n\n${system}\n\nè **vera**?`,
    answer: { kind: "choice", correct: claimText(model.right), wrong: model.wrong.map(({ error, claim }) => ({ error, value: claimText(claim) })) },
    steps: [
      ...study,
      { text: `**Per gli altri $k$** la riduzione dà\n\n$$x = ${fraction(c)}, \\qquad y = ${fraction(c2)}$$\n\nQuesta formula si ottiene dividendo per $${polyLatex(crossPolynomial(rows))}$: per $k = ${free}$ dà ancora due numeri, ma lì **non vale**, e le soluzioni sono infinite.${generic}` },
      { text: `Quindi è vera: «${claimText(model.right)}»` },
    ],
    hints: [
      "Dividi i valori di $k$ in due gruppi: quelli che annullano il prodotto in croce $ab' - a'b$ e tutti gli altri.",
      "I valori che lo annullano si sostituiscono nel sistema, uno alla volta. Una soluzione data si controlla mettendola nelle due equazioni.",
    ],
  };
}

/** La verifica del livello 4: ogni affermazione, o ogni valore di k, provata sulle equazioni del testo. */
function tolHolds(model: TolModel, correct: RichText, wrong: readonly ExpectedWrong<RichText>[]): boolean {
  const { rows } = model;
  if (model.kind === "claims") {
    return correct === claimText(model.right) && claimHolds(model.right, rows) && model.wrong.every(({ claim }) => !claimHolds(claim, rows));
  }
  const answer = valuesFor(model.ask, model.specials);
  if (correct !== valuesOption(answer).text || wrong.some((item) => item.value === correct)) return false;
  // Il prodotto in croce è di secondo grado in k: oltre ai due zeri trovati non ce ne sono altri, nemmeno non interi.
  if (model.specials.length !== 2) return false;
  for (let value = -30; value <= 30; value++) {
    const outcome = classify2(rowAt(rows[0], value), rowAt(rows[1], value));
    const holds = model.ask === "solvable" ? outcome !== "impossible" : outcome === model.ask;
    if (holds !== hasValue(answer, value)) return false;
  }
  return true;
}

export default defineGenerator({
  code: "V1.M07.A02.g1",
  skill: "V1.M07.A02",
  lesson: "V1.M07.L02",
  title: "Sistemi lineari con un parametro",
  levels: [1, 2, 3, 4],
  errors: ["ALG.SISTEMA_TERMINI_NOTI", "ALG.PARAMETRO_COEFFICIENTE", "ALG.COEFFICIENTE_INVERTITO", "ALG.RADICE_DEL_QUADRATO", "ALG.SEGNI_FATTORI", "LOG.ALTRA_DOMANDA", "LOG.COPPIA_ORDINATA", "CALC.PORTARE_FUORI", "CALC.REGOLA_SEGNI"],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  // Verifica indipendente: si classifica il sistema per ogni intero k da −30 a 30 (sostituendo e
  // usando la definizione con i minori), e il prodotto in croce, calcolato in tre punti, non ha altri
  // zeri oltre a quelli trovati. L'affermazione giusta deve descrivere esattamente quei casi.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "choice") return false;
    if (exercise.level === 4) return tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), answer.correct, answer.wrong);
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
    if ((degree === 0 && f0 === 0) || realZeros !== found.length) return false;
    return answer.correct === statement(asRational(found));
  },
});
