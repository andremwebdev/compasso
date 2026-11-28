// V1.M07.A01.g1 — Sistemi lineari di due equazioni: sostituzione e riduzione (lezione V1.M07.L01).
//
// All'indietro: si sceglie la soluzione (x₀; y₀), poi i coefficienti, e i termini noti si calcolano.
// La risposta è il vettore (x; y) nelle caselle. Le risposte sbagliate rifanno il conto con l'errore:
// - CALC.SEGNO_TRASPORTO: isolando un'incognita (x = 7 + 2y invece di 7 − 2y), tornando indietro
//   (a·v = c + b·w₀), o portando un numero a destra nella forma normale (livello 3);
// - CALC.MENO_PARENTESI: sottraendo le equazioni, il termine dell'altra incognita non cambia segno;
// - LOG.COPPIA_ORDINATA: la coppia scritta al contrario (y; x);
// - ALG.COEFFICIENTE_INVERTITO: da K·w = D si scrive w = K/D;
// - ALG.TERMINE_SENZA_DENOMINATORE: togliendo i denominatori il termine noto non si moltiplica (livello 3).
// Un errore che rende il sistema non determinato o dà numeri fuori dai limiti si scarta.
//
// Livello 1: forma normale, un'incognita con coefficiente 1: sostituzione.
// Livello 2: forma normale, coefficienti non unitari: riduzione (stesso coefficiente da sottrarre,
//   oppure equazioni da moltiplicare prima).
// Livello 3: un'equazione con i denominatori e una con le parentesi: prima la forma normale, poi la riduzione.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { systemToLatex } from "../../../motore/display";
import { add, div, mul, num, relation, sym, toLatex, type Expr, type Relation } from "../../../motore/expr";
import { columnVector, type Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import {
  classify2, cleanRationals, equationLatex, evaluateLinear, lcm, linearSide, numLatex, paren, solveExact, term, valueAt,
} from "../../comuni/linear-systems";
import { distinctWrongMatrices } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];
type Row = readonly [number, number, number];

const LIMITS = { maxInteger: 80, maxDenominator: 30 } as const;
const NAMES = ["x", "y"] as const;
const ORDINAL = ["prima", "seconda"] as const;

type WrongError = "CALC.SEGNO_TRASPORTO" | "CALC.MENO_PARENTESI" | "LOG.COPPIA_ORDINATA" | "ALG.COEFFICIENTE_INVERTITO" | "ALG.TERMINE_SENZA_DENOMINATORE";

interface Slip {
  readonly error: WrongError;
  readonly values: readonly Rational[];
}

/** Come si mostra un'equazione: già in forma normale, con i denominatori, con una parentesi. */
type Shape =
  | { readonly kind: "normal" }
  | { readonly kind: "fractions"; readonly p: number; readonly q: number; readonly sign: 1 | -1; readonly r: number }
  | { readonly kind: "brackets"; readonly inner: 0 | 1; readonly m: number; readonly u: number; readonly n: number; readonly w: number };

/** Il metodo dei passaggi. */
type Plan =
  | { readonly kind: "substitution"; readonly eq: 0 | 1; readonly v: 0 | 1 }
  | { readonly kind: "reduction"; readonly v: 0 | 1; readonly m1: number; readonly m2: number; readonly op: "add" | "sub" };

interface Model {
  readonly level: number;
  /** Le equazioni in forma normale [a, b, c]: a·x + b·y = c. */
  readonly rows: readonly [Row, Row];
  readonly shapes: readonly [Shape, Shape];
  readonly solution: readonly [number, number];
  readonly plan: Plan;
  readonly slips: readonly Slip[];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const rowThrough = (a: number, b: number, s: readonly [number, number]): Row => [a, b, a * s[0] + b * s[1]];

function buildModel(level: number, rng: Rng_): Model {
  // La forma si sceglie una volta sola, prima delle estrazioni ripetute (REGOLE.md, trappole di V1.M06).
  const form = level === 2 ? rng.pick(["subtract", "subtract", "scaled"] as const) : "base";
  for (let attempt = 0; attempt < 500; attempt++) {
    const draft = level === 1 ? drawLevel1(rng) : level === 2 ? drawLevel2(rng, form === "subtract") : drawLevel3(rng);
    if (!draft) continue;
    const slips = slipsOf(draft);
    if (slips.length >= (level === 1 ? 2 : 3)) return { ...draft, slips };
  }
  throw new Error("V1.M07.A01.g1: nessun sistema adatto trovato.");
}

type Draft = Omit<Model, "slips">;

/** Livello 1: un'incognita con coefficiente 1 in una delle due equazioni. */
function drawLevel1(rng: Rng_): Draft | null {
  const solution = [rng.int(-5, 5), rng.int(-5, 5)] as const;
  if (solution[0] === solution[1]) return null;
  const v = rng.pick([0, 1] as const);
  const eq = rng.pick([0, 1] as const);
  const p = rng.intExcept(-4, 4);
  const isolating = rowThrough(v === 0 ? 1 : p, v === 0 ? p : 1, solution);
  const other = rowThrough(rng.intExcept(-5, 5), rng.intExcept(-5, 5), solution);
  // L'altra equazione non ha coefficienti ±1 sull'incognita da isolare: la scelta resta una sola.
  if (Math.abs(other[v]) === 1 || Math.abs(isolating[2]) > 30 || Math.abs(other[2]) > 40) return null;
  const rows = (eq === 0 ? [isolating, other] : [other, isolating]) as [Row, Row];
  if (classify2(rows[0], rows[1]) !== "determined") return null;
  return { level: 1, rows, shapes: [{ kind: "normal" }, { kind: "normal" }], solution, plan: { kind: "substitution", eq, v } };
}

/** Il piano della riduzione: quale incognita eliminare, per quanto moltiplicare, sommare o sottrarre. */
function reductionPlan(rows: readonly [Row, Row], v: 0 | 1): Plan {
  const c1 = rows[0][v];
  const c2 = rows[1][v];
  const l = lcm(c1, c2);
  return { kind: "reduction", v, m1: l / Math.abs(c1), m2: l / Math.abs(c2), op: Math.sign(c1) === Math.sign(c2) ? "sub" : "add" };
}

/** Livello 2: riduzione. Con `same` un'incognita ha lo stesso coefficiente: basta sottrarre. */
function drawLevel2(rng: Rng_, same: boolean): Draft | null {
  const solution = [rng.int(-6, 6), rng.int(-6, 6)] as const;
  if (solution[0] === solution[1]) return null;
  const v = rng.pick([0, 1] as const);
  const coefficient = () => rng.pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const pair = (shared: number): [number, number] => (v === 0 ? [shared, rng.intExcept(-6, 6)] : [rng.intExcept(-6, 6), shared]);
  let rows: [Row, Row];
  if (same) {
    const shared = coefficient();
    const first = pair(shared);
    const second = pair(shared);
    rows = [rowThrough(first[0], first[1], solution), rowThrough(second[0], second[1], solution)];
  } else {
    rows = [rowThrough(coefficient(), coefficient(), solution), rowThrough(coefficient(), coefficient(), solution)];
    // Coefficienti diversi in valore assoluto: serve moltiplicare almeno un'equazione.
    if (Math.abs(rows[0][v]) === Math.abs(rows[1][v])) return null;
  }
  if (rows.some((row) => Math.abs(row[2]) > 45)) return null;
  if (classify2(rows[0], rows[1]) !== "determined") return null;
  const plan = reductionPlan(rows, v);
  if (plan.kind === "reduction" && plan.m1 * plan.m2 > 12) return null;
  return { level: 2, rows, shapes: [{ kind: "normal" }, { kind: "normal" }], solution, plan };
}

/** Livello 3: un'equazione con i denominatori e una con le parentesi. */
function drawLevel3(rng: Rng_): Draft | null {
  const [p, q] = rng.pick([[2, 3], [3, 2], [2, 5], [3, 4], [4, 3], [5, 2], [3, 5]] as const);
  const sign = rng.sign();
  const solution = [p * rng.intExcept(-3, 3), q * rng.intExcept(-3, 3)] as const;
  if (solution[0] === solution[1]) return null;
  const r = solution[0] / p + (sign * solution[1]) / q;
  const fractions: Shape = { kind: "fractions", p, q, sign, r };
  const fractionsRow: Row = [q, sign * p, p * q * r];
  // m(v + u) + n·w = w₀, con la parentesi sull'incognita «inner».
  const inner = rng.pick([0, 1] as const);
  const m = rng.pick([-3, -2, 2, 3, 4]);
  const u = rng.intExcept(-5, 5);
  const n = rng.intExcept(-5, 5);
  const value = m * (solution[inner] + u) + n * (solution[1 - inner] as number);
  const brackets: Shape = { kind: "brackets", inner, m, u, n, w: value };
  const bracketsRow: Row = inner === 0 ? [m, n, value - m * u] : [n, m, value - m * u];
  const fractionsFirst = rng.bool();
  const rows = (fractionsFirst ? [fractionsRow, bracketsRow] : [bracketsRow, fractionsRow]) as [Row, Row];
  const shapes = (fractionsFirst ? [fractions, brackets] : [brackets, fractions]) as [Shape, Shape];
  if (Math.abs(value) > 40 || Math.abs(r) > 12) return null;
  if (classify2(rows[0], rows[1]) !== "determined") return null;
  const plan = reductionPlan(rows, rng.pick([0, 1] as const));
  if (plan.kind === "reduction" && plan.m1 * plan.m2 > 30) return null;
  return { level: 3, rows, shapes, solution, plan };
}

// ───────────────────────────── conti con l'errore ─────────────────────────────

const R = (value: number | Rational) => Rational.from(value);

/** L'equazione in una sola incognita del passo 3: K·w = D (w è l'incognita che resta). */
function reduced(draft: Draft): { readonly w: 0 | 1; readonly k: Rational; readonly d: Rational } {
  const { rows, plan } = draft;
  if (plan.kind === "substitution") {
    const iso = rows[plan.eq];
    const other = rows[1 - plan.eq] as Row;
    const w = (1 - plan.v) as 0 | 1;
    // v = c − p·w; nell'altra: α(c − p·w) + β·w = γ.
    return { w, k: R(other[w] - other[plan.v] * iso[w]), d: R(other[2] - other[plan.v] * iso[2]) };
  }
  const w = (1 - plan.v) as 0 | 1;
  const s = plan.op === "add" ? 1 : -1;
  return { w, k: R(plan.m1 * rows[0][w] + s * plan.m2 * rows[1][w]), d: R(plan.m1 * rows[0][2] + s * plan.m2 * rows[1][2]) };
}

/** La coppia (x; y) a partire dal valore di w, tornando indietro come nei passaggi (con l'errore di segno, se `slip`). */
function backFrom(draft: Draft, wValue: Rational, slip = false): Rational[] | null {
  const { rows, plan } = draft;
  const w = (1 - plan.v) as 0 | 1;
  const v = plan.v;
  const row = plan.kind === "substitution" ? rows[plan.eq] : rows[0];
  const moved = R(row[w]).mul(wValue);
  const vValue = (slip ? R(row[2]).add(moved) : R(row[2]).sub(moved)).div(row[v]);
  const values = [Rational.ZERO, Rational.ZERO];
  values[v] = vValue;
  values[w] = wValue;
  return values;
}

function slipsOf(draft: Draft): Slip[] {
  const { rows, plan, shapes, solution } = draft;
  const { k, d } = reduced(draft);
  const w0 = d.div(k);
  const candidates: (Slip | null)[] = [];
  const solved = (system: readonly Row[], error: WrongError): Slip | null => {
    const values = solveExact(system);
    return values ? { error, values } : null;
  };
  // Livello 3: gli errori nella forma normale.
  shapes.forEach((shape, index) => {
    if (shape.kind === "fractions") {
      const wrongRows = rows.map((row, r) => (r === index ? ([row[0], row[1], shape.r] as Row) : row));
      candidates.push(solved(wrongRows, "ALG.TERMINE_SENZA_DENOMINATORE"));
    }
    if (shape.kind === "brackets") {
      const wrongRows = rows.map((row, r) => (r === index ? ([row[0], row[1], shape.w + shape.m * shape.u] as Row) : row));
      candidates.push(solved(wrongRows, "CALC.SEGNO_TRASPORTO"));
    }
  });
  if (plan.kind === "substitution") {
    // v = c + p·w: come se nell'equazione usata il coefficiente di w avesse il segno opposto.
    const wrongRows = rows.map((row, r) => (r === plan.eq ? (plan.v === 0 ? [row[0], -row[1], row[2]] : [-row[0], row[1], row[2]]) as Row : row));
    candidates.push(solved(wrongRows, "CALC.SEGNO_TRASPORTO"));
  } else if (plan.op === "sub") {
    // Nella sottrazione il termine in w dell'equazione sottratta non cambia segno.
    const w = 1 - plan.v;
    const wrongK = R(plan.m1 * (rows[0][w] as number) + plan.m2 * (rows[1][w] as number));
    candidates.push(wrongK.isZero() ? null : withError(backFrom(draft, d.div(wrongK)), "CALC.MENO_PARENTESI"));
  }
  candidates.push(solution[0] === solution[1] ? null : { error: "LOG.COPPIA_ORDINATA", values: [R(solution[1]), R(solution[0])] });
  candidates.push(d.isZero() || k.eq(d) || k.eq(d.neg()) ? null : withError(backFrom(draft, k.div(d)), "ALG.COEFFICIENTE_INVERTITO"));
  candidates.push(withError(backFrom(draft, w0, true), "CALC.SEGNO_TRASPORTO"));
  const correct = vector(solution.map((value) => R(value)));
  const clean = candidates.filter((slip): slip is Slip => slip !== null && cleanRationals(slip.values, LIMITS.maxInteger, LIMITS.maxDenominator));
  return distinctWrongMatrices(correct, clean.map((slip) => ({ error: slip.error, value: vector(slip.values) }))).map((wrong) => ({
    error: wrong.error as WrongError,
    values: wrong.value.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : Rational.ZERO)),
  }));
}

const withError = (values: Rational[] | null, error: WrongError): Slip | null => (values ? { error, values } : null);
const vector = (values: readonly Rational[]): Matrix => columnVector(values.map((value) => num(value)));

// ───────────────────────────── scrittura ─────────────────────────────

const X = sym("x");
const Y = sym("y");
const VARS = [X, Y] as const;

/** L'equazione come è mostrata nel testo. */
function shownRelation(row: Row, shape: Shape): Relation {
  switch (shape.kind) {
    case "normal":
      return relation(linearSide([row[0], row[1]]), "=", num(row[2]));
    case "fractions":
      return relation(add(div(X, num(shape.p)), term(shape.sign, div(Y, num(shape.q)))), "=", num(shape.r));
    case "brackets": {
      const bracket = mul(num(shape.m), add(VARS[shape.inner], num(shape.u)));
      return relation(add(bracket, term(shape.n, VARS[1 - shape.inner] as Expr)), "=", num(shape.w));
    }
  }
}

/** Il passaggio alla forma normale di un'equazione (livello 3). */
function normalFormText(row: Row, shape: Shape, index: number): string {
  const which = `Nella ${ORDINAL[index]} equazione`;
  switch (shape.kind) {
    case "normal":
      return `La ${ORDINAL[index]} equazione è già in forma normale.`;
    case "fractions": {
      const l = shape.p * shape.q;
      const plain = term(shape.sign * shape.p, Y);
      const multiplied = relation(add(term(shape.q, X), plain), "=", num(l * shape.r));
      return `${which} moltiplica **tutti** i termini per $${l}$, il minimo comune denominatore, anche il termine noto: $${l} \\cdot ${paren(shape.r)} = ${l * shape.r}$. Viene $${toLatex(multiplied)}$.`;
    }
    case "brackets": {
      const expanded = add(term(shape.m, VARS[shape.inner]), num(shape.m * shape.u), term(shape.n, VARS[1 - shape.inner] as Expr));
      const moved = shape.m * shape.u;
      return (
        `${which} togli la parentesi: $${toLatex(relation(expanded, "=", num(shape.w)))}$. ` +
        `Porta il numero $${numLatex(moved)}$ a destra **cambiandogli il segno**: $${shape.w} ${moved < 0 ? "+" : "-"} ${Math.abs(moved)} = ${row[2]}$, ` +
        `quindi $${equationLatex([row[0], row[1]], row[2])}$.`
      );
    }
  }
}

function substitutionSteps(model: Model, plan: Extract<Plan, { kind: "substitution" }>): SolutionStep[] {
  const { rows } = model;
  const v = plan.v;
  const w = (1 - v) as 0 | 1;
  const iso = rows[plan.eq];
  const other = rows[1 - plan.eq] as Row;
  const vName = NAMES[v];
  const wName = NAMES[w];
  // v = c − p·w, con il termine noto per primo (se c'è).
  const isolated = iso[2] === 0 ? term(-iso[w], VARS[w]) : add(num(iso[2]), term(-iso[w], VARS[w]));
  const isolatedLatex = toLatex(isolated);
  const alpha = other[v];
  const beta = other[w];
  const parts: Expr[] = [];
  const replaced = alpha === 1 ? isolated : mul(num(alpha), isolated);
  for (const index of [0, 1] as const) parts.push(index === v ? replaced : term(other[index], VARS[index]));
  const substituted = toLatex(relation(add(...parts), "=", num(other[2])));
  const expandedParts: Expr[] = [];
  const constant = alpha * iso[2];
  const fromBracket = term(-alpha * iso[w], VARS[w]);
  for (const index of [0, 1] as const) {
    if (index === v) {
      if (constant !== 0) expandedParts.push(num(constant));
      expandedParts.push(fromBracket);
    } else expandedParts.push(term(beta, VARS[index]));
  }
  const expanded = toLatex(relation(add(...expandedParts), "=", num(other[2])));
  const { k, d } = reduced(model);
  const w0 = d.div(k);
  const collected = `${toLatex(term(k, VARS[w]))} = ${numLatex(d)}`;
  const gather = constant === 0
    ? `Somma i termini in $${wName}$: $${collected}$`
    : `Somma i termini in $${wName}$ e porta $${numLatex(constant)}$ a destra **cambiandogli il segno**: $${collected}$`;
  const result = k.eq(1) ? "" : `, quindi $${wName} = ${numLatex(w0)}$`;
  const back = R(iso[2]).sub(R(iso[w]).mul(w0));
  return [
    { text: `**Passo 2.** Nella ${ORDINAL[plan.eq]} equazione $${vName}$ ha coefficiente $1$. Isola $${vName}$, portando a destra il termine in $${wName}$ **con il segno cambiato**: $${vName} = ${isolatedLatex}$.` },
    {
      text:
        `**Passo 3.** Nella ${ORDINAL[1 - plan.eq]} equazione metti $${isolatedLatex}$ al posto di $${vName}$, tra parentesi:\n\n$$${substituted}$$\n\n` +
        `Moltiplica ogni termine della parentesi: $${expanded}$. ${gather}${result}.`,
    },
    { text: `**Passo 4.** Torna all'espressione del passo 2: $${vName} = ${toLatex(num(iso[2]))} ${-iso[w] < 0 ? "-" : "+"} ${Math.abs(iso[w]) === 1 ? "" : `${Math.abs(iso[w])} \\cdot `}${paren(w0)} = ${numLatex(back)}$.` },
  ];
}

function reductionSteps(model: Model, plan: Extract<Plan, { kind: "reduction" }>): SolutionStep[] {
  const { rows } = model;
  const v = plan.v;
  const w = (1 - v) as 0 | 1;
  const vName = NAMES[v];
  const wName = NAMES[w];
  const scaled = rows.map((row, r) => {
    const m = r === 0 ? plan.m1 : plan.m2;
    return [row[0] * m, row[1] * m, row[2] * m] as Row;
  });
  const steps: SolutionStep[] = [];
  const scaledText = plan.m1 === 1 && plan.m2 === 1
    ? `**Passo 2.** Elimini la $${vName}$: ${plan.op === "sub" ? `ha lo stesso coefficiente, $${rows[0][v]}$, nelle due equazioni` : `ha coefficienti opposti, $${rows[0][v]}$ e $${rows[1][v]}$`}.`
    : `**Passo 2.** Elimini la $${vName}$: ${[plan.m1, plan.m2].map((m, r) => (m === 1 ? "" : `moltiplica la ${ORDINAL[r]} equazione per $${m}$`)).filter(Boolean).join(" e ")}, **tutti** i termini compreso il termine noto. ` +
      `I coefficienti di $${vName}$ diventano ${plan.op === "sub" ? "uguali" : "opposti"}:\n\n$$${systemToLatex(scaled.map((row) => equationLatex([row[0], row[1]], row[2])))}$$`;
  steps.push({ text: scaledText });
  const { k, d } = reduced(model);
  const w0 = d.div(k);
  const sides = scaled.map((row) => toLatex(linearSide([row[0], row[1]])));
  const operation = plan.op === "sub"
    ? `$$\\left(${sides[0]}\\right) - \\left(${sides[1]}\\right) = ${scaled[0]?.[2]} - ${paren(scaled[1]?.[2] ?? 0)}$$\n\nOgni termine della seconda cambia segno: resta $${toLatex(term(k, VARS[w]))} = ${numLatex(d)}$`
    : `$$\\left(${sides[0]}\\right) + \\left(${sides[1]}\\right) = ${scaled[0]?.[2]} + ${paren(scaled[1]?.[2] ?? 0)}$$\n\nResta $${toLatex(term(k, VARS[w]))} = ${numLatex(d)}$`;
  steps.push({ text: `**Passo 3.** ${plan.op === "sub" ? "Sottrai la seconda equazione dalla prima" : "Somma membro a membro"}: la $${vName}$ sparisce.\n\n${operation}${k.eq(1) ? "" : `, quindi $${wName} = ${numLatex(w0)}$`}.` });
  const row = rows[0];
  const moved = R(row[w]).mul(w0);
  const vValue = R(row[2]).sub(moved).div(row[v]);
  const vTerm = toLatex(term(row[v], VARS[v]));
  const known = `${Math.abs(row[w]) === 1 ? "" : `${Math.abs(row[w])} \\cdot `}${paren(w0)}`;
  // I due termini nell'ordine dell'equazione: prima quello in x.
  const plugged = v === 0
    ? `${vTerm} ${row[w] < 0 ? "-" : "+"} ${known} = ${row[2]}`
    : `${row[w] < 0 ? "-" : ""}${known} ${row[v] < 0 ? "-" : "+"} ${toLatex(term(Math.abs(row[v]), VARS[v]))} = ${row[2]}`;
  steps.push({
    text:
      `**Passo 4.** Nella prima equazione in forma normale metti $${wName} = ${numLatex(w0)}$: $${plugged}$. ` +
      `Porta $${numLatex(moved)}$ a destra **cambiandogli il segno**: $${vTerm} = ${numLatex(R(row[2]).sub(moved))}$${row[v] === 1 ? "" : `, quindi $${vName} = ${numLatex(vValue)}$`}.`,
  });
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const { rows, shapes, solution, plan, level } = model;
  const shown = rows.map((row, r) => toLatex(shownRelation(row, shapes[r] as Shape)));
  const system = `\\begin{cases} ${shown.join(" \\\\ ")} \\end{cases}`;
  const method = level === 1 ? "con il metodo di sostituzione" : "con il metodo di riduzione";
  const steps: SolutionStep[] = [];
  steps.push({
    text: level === 3
      ? `**Passo 1.** Forma normale. ${shapes.map((shape, r) => normalFormText(rows[r] as Row, shape, r)).join(" ")}\n\n$$${systemToLatex(rows.map((row) => equationLatex([row[0], row[1]], row[2])))}$$`
      : "**Passo 1.** Le equazioni sono già in forma normale, $ax + by = c$.",
  });
  steps.push(...(plan.kind === "substitution" ? substitutionSteps(model, plan) : reductionSteps(model, plan)));
  const checks = rows.map((row) => `${row[0] === 1 ? "" : row[0] === -1 ? "-" : `${row[0]} \\cdot `}${paren(solution[0])} ${row[1] < 0 ? "-" : "+"} ${Math.abs(row[1]) === 1 ? "" : `${Math.abs(row[1])} \\cdot `}${paren(solution[1])} = ${row[2]}`);
  steps.push({
    text: `**Passo 5.** Verifica nelle due equazioni in forma normale: $${checks[0]}$ e $${checks[1]}$, tutte e due vere. La soluzione è la coppia $(${solution[0]};\\ ${solution[1]})$: nelle caselle prima la $x$, poi la $y$.`,
  });
  const firstHint = level === 3
    ? "Prima di tutto porta le due equazioni in forma normale $ax + by = c$: togli i denominatori moltiplicando **ogni** termine per il minimo comune denominatore, e togli la parentesi."
    : level === 1
      ? "Cerca un'incognita con coefficiente $1$: isolarla è il modo più rapido per sostituire."
      : "Con il metodo di riduzione rendi uguali o opposti i coefficienti di un'incognita, poi sottrai o somma le equazioni membro a membro.";
  const secondHint = plan.kind === "substitution"
    ? `Ricava $${NAMES[plan.v]}$ dalla ${ORDINAL[plan.eq]} equazione e mettila, tra parentesi, nell'altra.`
    : plan.m1 === 1 && plan.m2 === 1
      ? `La $${NAMES[plan.v]}$ ha coefficienti ${plan.op === "sub" ? "uguali" : "opposti"}: ${plan.op === "sub" ? "sottrai le due equazioni, cambiando segno a **ogni** termine della seconda" : "somma le due equazioni"}.`
      : `Per eliminare la $${NAMES[plan.v]}$ moltiplica ${[plan.m1, plan.m2].map((m, r) => (m === 1 ? "" : `la ${ORDINAL[r]} equazione per $${m}$`)).filter(Boolean).join(" e ")}, termine noto compreso.`;
  const correct = vector(solution.map((value) => R(value)));
  return {
    prompt: `Risolvi il sistema ${method}:\n\n$$${system}$$\n\nScrivi la soluzione nelle caselle, nell'ordine $x$, $y$.`,
    answer: { kind: "matrix", correct, wrong: model.slips.map((slip) => ({ error: slip.error, value: vector(slip.values) })) },
    steps,
    hints: [firstHint, secondHint],
  };
}

/** Per i test e per la verifica: il sistema mostrato, come relazioni. */
export function shownSystem(level: number, seed: number): Relation[] {
  const model = buildModel(level, Rng.forExercise("V1.M07.A01.g1", level, seed));
  return model.rows.map((row, r) => shownRelation(row, model.shapes[r] as Shape));
}

export default defineGenerator({
  code: "V1.M07.A01.g1",
  skill: "V1.M07.A01",
  lesson: "V1.M07.L01",
  title: "Sistemi lineari di due equazioni",
  levels: [1, 2, 3],
  errors: ["CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "LOG.COPPIA_ORDINATA", "ALG.COEFFICIENTE_INVERTITO", "ALG.TERMINE_SENZA_DENOMINATORE"],
  limits: LIMITS,
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: la coppia, messa nelle equazioni come sono scritte nel testo, le rende vere
  // (conti esatti), e il sistema in forma normale è determinato.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "matrix") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const values = answer.correct.rows.map((row) => (row[0]?.kind === "num" ? row[0].value : null));
    if (values.length !== 2 || values.some((value) => value === null)) return false;
    const point = { x: values[0] as Rational, y: values[1] as Rational };
    const holds = model.rows.every((row, r) => {
      const shown = shownRelation(row, model.shapes[r] as Shape);
      const left = valueAt(shown.left, point);
      const right = valueAt(shown.right, point);
      return left !== null && right !== null && left.eq(right) && evaluateLinear([row[0], row[1]], [point.x, point.y]).eq(row[2]);
    });
    return holds && classify2(model.rows[0], model.rows[1]) === "determined";
  },
});
