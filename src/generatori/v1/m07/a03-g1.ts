// V1.M07.A03.g1 — Sistemi lineari di tre equazioni in tre incognite (lezione V1.M07.L03).
//
// All'indietro: si sceglie la soluzione (x₀; y₀; z₀) intera, poi i coefficienti; i termini noti si
// calcolano. La risposta è il vettore (x; y; z) nelle caselle. Le risposte sbagliate rifanno il conto:
// - CALC.SEGNO_TRASPORTO: un termine portato dall'altra parte senza cambiare segno (isolando la x,
//   ricavando la y nel sistema a scala, tornando indietro alla x);
// - CALC.MENO_PARENTESI: il meno davanti a una parentesi cambia segno solo al primo termine (livello 3),
//   oppure, sottraendo due equazioni, il termine dell'altra incognita non cambia segno;
// - ALG.COEFFICIENTE_INVERTITO: da K·w = D si scrive w = K/D;
// - LOG.COPPIA_ORDINATA: nel sistema a scala la terna scritta nell'ordine in cui la si trova, (z; y; x).
//
// Livello 1: sistema a scala, dal basso verso l'alto.
// Livello 2: la x ha coefficiente 1 nella prima equazione: la si sostituisce nelle altre due, e il
//   sistema in y e z si risolve per riduzione.
// Livello 3: come il livello 2, con un'equazione da portare in forma normale (un meno davanti a una
//   parentesi) e coefficienti più grandi.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { systemToLatex } from "../../../motore/display";
import { add, mul, neg, num, relation, sym, toLatex, type Expr, type Relation } from "../../../motore/expr";
import { columnVector, type Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import {
  cleanRationals, equationLatex, evaluateLinear, lcm, linearSide, numLatex, paren, solveExact, term, valueAt,
} from "../../comuni/linear-systems";
import { distinctWrongMatrices } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];
type Row = readonly [number, number, number, number];

const LIMITS = { maxInteger: 99, maxDenominator: 40 } as const;
const NAMES = ["x", "y", "z"] as const;
const VARS = NAMES.map((name) => sym(name));
const ORDINAL = ["prima", "seconda", "terza"] as const;

type WrongError = "CALC.SEGNO_TRASPORTO" | "CALC.MENO_PARENTESI" | "ALG.COEFFICIENTE_INVERTITO" | "LOG.COPPIA_ORDINATA";

interface Slip {
  readonly error: WrongError;
  readonly values: readonly Rational[];
}

/** La riduzione del sistema in y e z: quale incognita eliminare, per quanto moltiplicare, se sommare o sottrarre. */
interface Reduction {
  readonly v: 1 | 2;
  readonly m1: number;
  readonly m2: number;
  readonly op: "add" | "sub";
}

interface Model {
  readonly level: number;
  /** Le equazioni in forma normale [a, b, c, d]: a·x + b·y + c·z = d. */
  readonly rows: readonly [Row, Row, Row];
  readonly solution: readonly [number, number, number];
  /** Livello 3: l'equazione mostrata con il meno davanti alla parentesi (−(β·y + γ·z)). */
  readonly bracket: number | null;
  /** Livelli 2 e 3: il sistema in y e z dopo la sostituzione, e come lo si riduce. */
  readonly reduced: readonly [Row, Row] | null;
  readonly reduction: Reduction | null;
  readonly slips: readonly Slip[];
}

const R = (value: number | Rational) => Rational.from(value);
const through = (a: number, b: number, c: number, s: readonly number[]): Row => [a, b, c, a * (s[0] as number) + b * (s[1] as number) + c * (s[2] as number)];

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildModel(level: number, rng: Rng_): Model {
  for (let attempt = 0; attempt < 500; attempt++) {
    const draft = level === 1 ? drawStaircase(rng) : drawFull(rng, level);
    if (!draft) continue;
    const slips = slipsOf(draft);
    if (slips.length >= (level === 1 ? 2 : 3)) return { ...draft, slips };
  }
  throw new Error("V1.M07.A03.g1: nessun sistema adatto trovato.");
}

type Draft = Omit<Model, "slips">;

/** Livello 1: x + b·y + c·z = d, y + e·z = f, g·z = h. */
function drawStaircase(rng: Rng_): Draft | null {
  const solution = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)] as const;
  if (new Set(solution).size < 2 || solution[0] === solution[2]) return null;
  const rows: [Row, Row, Row] = [
    through(1, rng.intExcept(-3, 3), rng.intExcept(-3, 3), solution),
    through(0, 1, rng.intExcept(-3, 3), solution),
    through(0, 0, rng.pick([1, 2, 3, -1, -2]), solution),
  ];
  if (rows.some((row) => Math.abs(row[3]) > 30)) return null;
  return { level: 1, rows, solution, bracket: null, reduced: null, reduction: null };
}

/** Il sistema in y e z che resta sostituendo x = d − b·y − c·z nella seconda e nella terza equazione. */
function substituted(rows: readonly [Row, Row, Row]): [Row, Row] {
  const [, b, c, d] = rows[0];
  const reduce = (row: Row): Row => [0, row[1] - row[0] * b, row[2] - row[0] * c, row[3] - row[0] * d];
  return [reduce(rows[1]), reduce(rows[2])];
}

function reductionOf(pair: readonly [Row, Row], v: 1 | 2): Reduction {
  const c1 = pair[0][v];
  const c2 = pair[1][v];
  const l = lcm(c1, c2);
  return { v, m1: l / Math.abs(c1), m2: l / Math.abs(c2), op: Math.sign(c1) === Math.sign(c2) ? "sub" : "add" };
}

/** Livelli 2 e 3: la x con coefficiente 1 nella prima equazione. */
function drawFull(rng: Rng_, level: number): Draft | null {
  const big = level === 3 ? 4 : 3;
  const solution = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)] as const;
  if (new Set(solution).size < 2) return null;
  const rows: [Row, Row, Row] = [
    through(1, rng.intExcept(-3, 3), rng.intExcept(-3, 3), solution),
    through(rng.intExcept(-big, big), rng.intExcept(-big, big), rng.intExcept(-big, big), solution),
    through(rng.intExcept(-big, big), rng.intExcept(-big, big), rng.intExcept(-big, big), solution),
  ];
  // Almeno una delle altre due equazioni non ha la x con coefficiente ±1: la strada naturale è la prima.
  if (Math.abs(rows[1][0]) === 1 && Math.abs(rows[2][0]) === 1) return null;
  if (rows.some((row) => Math.abs(row[3]) > 40)) return null;
  const pair = substituted(rows);
  if (pair.some((row) => row[1] === 0 || row[2] === 0 || Math.abs(row[1]) > 12 || Math.abs(row[2]) > 12)) return null;
  if (pair[0][1] * pair[1][2] - pair[1][1] * pair[0][2] === 0) return null;
  const reduction = reductionOf(pair, rng.pick([1, 2] as const));
  if (reduction.m1 * reduction.m2 > 16) return null;
  // Livello 3: la seconda o la terza equazione si mostra come a·x − (β·y + γ·z) = d.
  const bracket = level === 3 ? rng.pick([1, 2]) : null;
  return { level, rows, solution, bracket, reduced: pair, reduction };
}

// ───────────────────────────── conti con l'errore ─────────────────────────────

/** Il passo 3 su un sistema in y e z: K·w = D, dove w è l'incognita che resta. */
function eliminated(pair: readonly [Row, Row], reduction: Reduction): { readonly w: 1 | 2; readonly k: Rational; readonly d: Rational } {
  const w = (3 - reduction.v) as 1 | 2;
  const s = reduction.op === "add" ? 1 : -1;
  return { w, k: R(reduction.m1 * pair[0][w] + s * reduction.m2 * pair[1][w]), d: R(reduction.m1 * pair[0][3] + s * reduction.m2 * pair[1][3]) };
}

/** Dal valore di w: l'altra incognita del sistema in y e z (dalla sua prima equazione), poi la x dalla prima. */
function backFrom(draft: Draft, wValue: Rational, slipOnX = false): Rational[] {
  const pair = draft.reduced as readonly [Row, Row];
  const reduction = draft.reduction as Reduction;
  const w = 3 - reduction.v;
  const v = reduction.v;
  const first = pair[0];
  const values = [Rational.ZERO, Rational.ZERO, Rational.ZERO];
  values[w] = wValue;
  values[v] = R(first[3]).sub(R(first[w] as number).mul(wValue)).div(first[v]);
  const [, b, c, d] = draft.rows[0];
  const moved = R(b).mul(values[1] as Rational).add(R(c).mul(values[2] as Rational));
  values[0] = slipOnX ? R(d).add(moved) : R(d).sub(moved);
  return values;
}

/** Sistema a scala risolto dal basso, con gli errori possibili. */
function staircase(rows: readonly [Row, Row, Row], options: { slipY?: boolean; slipX?: boolean; invertZ?: boolean } = {}): Rational[] | null {
  const [, b, c, d] = rows[0];
  const [, , e, f] = rows[1];
  const [, , g, h] = rows[2];
  if (options.invertZ && h === 0) return null;
  const z = options.invertZ ? R(g).div(h) : R(h).div(g);
  const y = options.slipY ? R(f).add(R(e).mul(z)) : R(f).sub(R(e).mul(z));
  const moved = R(b).mul(y).add(R(c).mul(z));
  const x = options.slipX ? R(d).add(moved) : R(d).sub(moved);
  return [x, y, z];
}

/** La forma normale sbagliata dell'equazione con la parentesi: −(β·y + γ·z) scritto −β·y + γ·z. */
const bracketSlip = (row: Row): Row => [row[0], row[1], -row[2], row[3]];

function slipsOf(draft: Draft): Slip[] {
  const { rows, solution, level } = draft;
  const candidates: (Slip | null)[] = [];
  const add = (error: WrongError, values: Rational[] | null) => candidates.push(values ? { error, values } : null);
  if (level === 1) {
    add("CALC.SEGNO_TRASPORTO", staircase(rows, { slipY: true }));
    add("LOG.COPPIA_ORDINATA", [R(solution[2]), R(solution[1]), R(solution[0])]);
    add("CALC.SEGNO_TRASPORTO", staircase(rows, { slipX: true }));
    if (Math.abs(rows[2][2]) !== 1) add("ALG.COEFFICIENTE_INVERTITO", staircase(rows, { invertZ: true }));
  } else {
    const pair = draft.reduced as readonly [Row, Row];
    const reduction = draft.reduction as Reduction;
    if (draft.bracket !== null) {
      add("CALC.MENO_PARENTESI", solveExact(rows.map((row, r) => (r === draft.bracket ? bracketSlip(row) : row)).map((row) => [...row])));
    }
    // x = d + b·y + c·z: come se nella prima equazione y e z avessero il segno opposto.
    add("CALC.SEGNO_TRASPORTO", solveExact(rows.map((row, r) => (r === 0 ? [row[0], -row[1], -row[2], row[3]] : [...row]))));
    const { k, d, w } = eliminated(pair, reduction);
    if (reduction.op === "sub") {
      const wrongK = R(reduction.m1 * pair[0][w] + reduction.m2 * pair[1][w]);
      if (!wrongK.isZero()) add("CALC.MENO_PARENTESI", backFrom(draft, d.div(wrongK)));
    }
    if (!d.isZero() && !k.eq(d) && !k.eq(d.neg())) add("ALG.COEFFICIENTE_INVERTITO", backFrom(draft, k.div(d)));
    add("CALC.SEGNO_TRASPORTO", backFrom(draft, d.div(k), true));
  }
  const correct = vector(solution.map((value) => R(value)));
  const clean = candidates.filter((slip): slip is Slip => slip !== null && cleanRationals(slip.values, LIMITS.maxInteger, LIMITS.maxDenominator));
  return distinctWrongMatrices(correct, clean.map((slip) => ({ error: slip.error, value: vector(slip.values) }))).map((wrong) => ({
    error: wrong.error as WrongError,
    values: wrong.value.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : Rational.ZERO)),
  }));
}

const vector = (values: readonly Rational[]): Matrix => columnVector(values.map((value) => num(value)));

// ───────────────────────────── scrittura ─────────────────────────────

/** L'equazione come è mostrata nel testo. */
function shownRelation(model: Pick<Model, "rows" | "bracket">, index: number): Relation {
  const row = model.rows[index] as Row;
  if (model.bracket !== index) return relation(linearSide(row.slice(0, 3)), "=", num(row[3]));
  // a·x − (β·y + γ·z) = d, con β = −b e γ = −c.
  const inside = linearSide([0, -row[1], -row[2]]);
  return relation(add(term(row[0], VARS[0] as Expr), neg(inside)), "=", num(row[3]));
}

/** Un'equazione in y e z. */
const yzLatex = (row: Row): string => equationLatex([row[1], row[2]], row[3], ["y", "z"]);

function staircaseSteps(model: Model): SolutionStep[] {
  const [first, second, third] = model.rows;
  const [x0, y0, z0] = model.solution;
  const steps: SolutionStep[] = [];
  const g = third[2];
  steps.push({ text: `Il sistema è a scala: ogni equazione ha un'incognita in meno della precedente. Si parte dal basso. Dalla terza: $${toLatex(term(g, VARS[2] as Expr))} = ${third[3]}$${g === 1 ? "" : `, quindi $z = ${z0}$`}.` });
  const e = second[2];
  const moved = e * z0;
  steps.push({
    text:
      `Nella seconda metti $z = ${z0}$: $y ${e < 0 ? "-" : "+"} ${Math.abs(e) === 1 ? "" : `${Math.abs(e)} \\cdot `}${paren(z0)} = ${second[3]}$. ` +
      `Porta $${moved}$ a destra **cambiandogli il segno**: $y = ${second[3]} ${moved < 0 ? "+" : "-"} ${Math.abs(moved)} = ${y0}$.`,
  });
  const [, b, c, d] = first;
  const known = b * y0 + c * z0;
  const piece = (coefficient: number, value: number) => `${coefficient < 0 ? "-" : "+"} ${Math.abs(coefficient) === 1 ? "" : `${Math.abs(coefficient)} \\cdot `}${paren(value)}`;
  steps.push({
    text:
      `Nella prima metti $y = ${y0}$ e $z = ${z0}$: $x ${piece(b, y0)} ${piece(c, z0)} = ${d}$, cioè $x ${known < 0 ? "-" : "+"} ${Math.abs(known)} = ${d}$. ` +
      `Porta il numero a destra **cambiandogli il segno**: $x = ${d} ${known < 0 ? "+" : "-"} ${Math.abs(known)} = ${x0}$.`,
  });
  steps.push({ text: `La soluzione è la terna $(${x0};\\ ${y0};\\ ${z0})$: l'hai trovata dalla $z$ alla $x$, ma si scrive nell'ordine $x$, $y$, $z$.` });
  return steps;
}

function fullSteps(model: Model): SolutionStep[] {
  const { rows, solution } = model;
  const pair = model.reduced as readonly [Row, Row];
  const reduction = model.reduction as Reduction;
  const steps: SolutionStep[] = [];
  if (model.bracket !== null) {
    const row = rows[model.bracket] as Row;
    steps.push({
      text:
        `**Passo 1.** Forma normale. Nella ${ORDINAL[model.bracket]} equazione il meno davanti alla parentesi cambia il segno di **ogni** termine: ` +
        `$${toLatex(shownRelation(model, model.bracket))}$ diventa $${equationLatex(row.slice(0, 3), row[3])}$. Le altre sono già in forma normale.`,
    });
  } else steps.push({ text: "**Passo 1.** Le equazioni sono già in forma normale." });
  const [, b, c, d] = rows[0];
  const isolated = add(...[num(d), term(-b, VARS[1] as Expr), term(-c, VARS[2] as Expr)].filter((_, i) => i > 0 || d !== 0));
  const isoLatex = toLatex(isolated);
  const lines = [1, 2].map((index) => {
    const row = rows[index] as Row;
    const alpha = row[0];
    const replaced = alpha === 1 ? isolated : alpha === -1 ? neg(isolated) : mul(num(alpha), isolated);
    const left = add(replaced, ...[1, 2].filter((k) => row[k] !== 0).map((k) => term(row[k] as number, VARS[k] as Expr)));
    const expanded = add(...[alpha * d === 0 ? null : num(alpha * d), term(-alpha * b, VARS[1] as Expr), term(-alpha * c, VARS[2] as Expr), ...[1, 2].map((k) => (row[k] === 0 ? null : term(row[k] as number, VARS[k] as Expr)))].filter((t): t is Expr => t !== null));
    const target = pair[index - 1] as Row;
    return `$$${toLatex(relation(left, "=", num(row[3])))} \\quad\\Longrightarrow\\quad ${toLatex(relation(expanded, "=", num(row[3])))}$$\n\nSommando i termini simili e portando il numero a destra con il segno cambiato: $${yzLatex(target)}$.`;
  });
  steps.push({ text: `**Passo 2.** Dalla prima equazione, portando a destra i termini in $y$ e $z$ **con il segno cambiato**: $x = ${isoLatex}$. Sostituisci nella seconda e nella terza:\n\n${lines.join("\n\n")}` });
  const { w, k, d: dd } = eliminated(pair, reduction);
  const v = reduction.v;
  const scaled = pair.map((row, r) => {
    const m = r === 0 ? reduction.m1 : reduction.m2;
    return [0, row[1] * m, row[2] * m, row[3] * m] as Row;
  });
  const multiply = [reduction.m1, reduction.m2].map((m, r) => (m === 1 ? "" : `la ${r === 0 ? "prima" : "seconda"} per $${m}$`)).filter(Boolean).join(" e ");
  const sides = scaled.map((row) => toLatex(linearSide([row[1], row[2]], ["y", "z"])));
  const combined = reduction.op === "sub"
    ? `$$\\left(${sides[0]}\\right) - \\left(${sides[1]}\\right) = ${scaled[0]?.[3]} - ${paren(scaled[1]?.[3] ?? 0)}$$`
    : `$$\\left(${sides[0]}\\right) + \\left(${sides[1]}\\right) = ${scaled[0]?.[3]} + ${paren(scaled[1]?.[3] ?? 0)}$$`;
  const w0 = dd.div(k);
  steps.push({
    text:
      `**Passo 3.** Risolvi il sistema $${systemToLatex(pair.map(yzLatex))}$ per riduzione: elimini la $${NAMES[v]}$` +
      `${multiply ? ` moltiplicando ${multiply} (termine noto compreso)` : ""} e ${reduction.op === "sub" ? "sottraendo la seconda equazione dalla prima, con **ogni** suo termine cambiato di segno" : "sommando membro a membro"}:\n\n${combined}\n\n` +
      `Resta $${toLatex(term(k, VARS[w] as Expr))} = ${numLatex(dd)}$${k.eq(1) ? "" : `, quindi $${NAMES[w]} = ${numLatex(w0)}$`}. ` +
      `Nella prima equazione del sistema in $y$ e $z$, $${yzLatex(pair[0])}$, metti $${NAMES[w]} = ${numLatex(w0)}$ e porta il numero a destra con il segno cambiato: ` +
      `$${toLatex(term(pair[0][v], VARS[v] as Expr))} = ${pair[0][3]} ${R(pair[0][w]).mul(w0).sign() < 0 ? "+" : "-"} ${numLatex(R(pair[0][w]).mul(w0).abs())} = ${pair[0][v] * (solution[v] as number)}$` +
      `${pair[0][v] === 1 ? "" : `, quindi $${NAMES[v]} = ${solution[v]}$`}.`,
  });
  const known = b * solution[1] + c * solution[2];
  steps.push({ text: `**Passo 4.** Torna alla $x$: $x = ${isoLatex}$ con $y = ${solution[1]}$ e $z = ${solution[2]}$ dà $x = ${d} ${known < 0 ? "+" : "-"} ${Math.abs(known)} = ${solution[0]}$.` });
  steps.push({ text: `**Passo 5.** Verifica la terna $(${solution.join(";\\ ")})$ in **tutte e tre** le equazioni: ${rows.map((row) => `$${row.slice(0, 3).map((coefficient, k) => (coefficient === 0 ? "" : `${coefficient === 1 ? "" : coefficient === -1 ? "-" : `${coefficient} \\cdot `}${paren(solution[k] as number)}`)).filter(Boolean).join(" + ").replace(/\+ -/g, "- ")} = ${row[3]}$`).join(", ")}.` });
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const shown = [0, 1, 2].map((index) => toLatex(shownRelation(model, index)));
  const correct = vector(model.solution.map((value) => R(value)));
  return {
    prompt: `Risolvi il sistema:\n\n$$\\begin{cases} ${shown.join(" \\\\ ")} \\end{cases}$$\n\nScrivi la soluzione nelle caselle, nell'ordine $x$, $y$, $z$.`,
    answer: { kind: "matrix", correct, wrong: model.slips.map((slip) => ({ error: slip.error, value: vector(slip.values) })) },
    steps: model.level === 1 ? staircaseSteps(model) : fullSteps(model),
    hints: model.level === 1
      ? ["Guarda le equazioni: ogni riga ha un'incognita in meno della precedente. Da quale equazione si ricava subito un valore?", "Parti dalla terza equazione, trova $z$, poi mettila nella seconda per trovare $y$, e infine nella prima."]
      : [
        "Togli un'incognita da due equazioni, così resta un sistema di due equazioni in due incognite.",
        `Nella prima equazione la $x$ ha coefficiente $1$: ricavala e sostituiscila${model.bracket !== null ? ` (dopo aver tolto la parentesi nella ${ORDINAL[model.bracket]} equazione)` : ""} nelle altre due.`,
      ],
  };
}

export default defineGenerator({
  code: "V1.M07.A03.g1",
  skill: "V1.M07.A03",
  lesson: "V1.M07.L03",
  title: "Sistemi lineari di tre equazioni",
  levels: [1, 2, 3],
  errors: ["CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "ALG.COEFFICIENTE_INVERTITO", "LOG.COPPIA_ORDINATA"],
  limits: LIMITS,
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: la terna, messa nelle equazioni come sono scritte nel testo, le rende vere
  // (conti esatti), e il sistema in forma normale ha una sola soluzione (l'eliminazione non si blocca).
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "matrix") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const values = answer.correct.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : null));
    if (values.length !== 3 || values.some((value) => value === null)) return false;
    const point = { x: values[0] as Rational, y: values[1] as Rational, z: values[2] as Rational };
    const holds = [0, 1, 2].every((index) => {
      const shown = shownRelation(model, index);
      const left = valueAt(shown.left, point);
      const right = valueAt(shown.right, point);
      const row = model.rows[index] as Row;
      return left !== null && right !== null && left.eq(right) && evaluateLinear(row.slice(0, 3), [point.x, point.y, point.z]).eq(row[3]);
    });
    return holds && solveExact(model.rows.map((row) => [...row])) !== null;
  },
});
