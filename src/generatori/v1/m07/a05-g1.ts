// V1.M07.A05.g1 — Sistemi di secondo grado e sistemi simmetrici (lezione V1.M07.L05).
//
// All'indietro: si scelgono prima le soluzioni (punti a coordinate intere), poi le equazioni che
// passano per loro. La risposta è una matrice nelle caselle: una coppia (x; y) per riga, con la x
// minore nella prima riga (la convenzione è scritta nel testo). Le risposte sbagliate rifanno il conto:
// - CALC.SEGNO_TRASPORTO: isolando l'incognita nell'equazione di primo grado, l'altro termine passa
//   dall'altra parte senza cambiare segno;
// - ALG.FORMULA_RISOLUTIVA: −b dimenticato nella formula: le soluzioni dell'equazione di secondo
//   grado cambiano segno, e l'altra incognita si calcola con quelle;
// - ALG.QUADRATO_BINOMIO: (p + qy)² scritto p² + q²y², senza il doppio prodotto;
// - LOG.COPPIA_ORDINATA: le coordinate scambiate, o (nei simmetrici) la coppia scambiata dimenticata;
// - ALG.SOMMA_PRODOTTO: nei simmetrici t² + st + p = 0 (segno della somma) o t² − pt + s = 0 (scambiati).
// Si tengono solo le risposte sbagliate con numeri razionali entro i limiti.
//
// Livello 1: la parabola y = x² e una retta che la taglia in due punti.
// Livello 2: la circonferenza x² + y² = N e una retta che la taglia in due punti.
// Livello 3: sistemi simmetrici (somma e prodotto, oppure somma dei quadrati) e la retta tangente alla parabola.

import { defineGenerator, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { simplify } from "../../../motore/algebra/simplify";
import { add, mul, num, pow, relation, sym, toLatex, type Expr, type Relation } from "../../../motore/expr";
import { matrix, type Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { cleanRationals, equationLatex, numLatex, paren, term, valueAt } from "../../comuni/linear-systems";
import { distinctWrongMatrices } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];
type Pair = readonly [Rational, Rational];

const LIMITS = { maxInteger: 60, maxDenominator: 12 } as const;
const X = sym("x");
const Y = sym("y");
const T = sym("t");
const R = (value: number | Rational) => Rational.from(value);

type WrongError = "CALC.SEGNO_TRASPORTO" | "ALG.FORMULA_RISOLUTIVA" | "ALG.QUADRATO_BINOMIO" | "LOG.COPPIA_ORDINATA" | "ALG.SOMMA_PRODOTTO";

/** Retta e curva: la retta è α·x + β·y = γ con il coefficiente dell'incognita isolata uguale a ±1. */
interface LineCurve {
  readonly kind: "parabola" | "circle" | "tangent";
  readonly line: readonly [number, number, number];
  /** L'incognita che si isola nella retta (0 = x, 1 = y). */
  readonly isolate: 0 | 1;
  /** Per la circonferenza x² + y² = N. */
  readonly n: number;
  /** La retta è la prima equazione mostrata? */
  readonly lineFirst: boolean;
}

/** Sistema simmetrico: x + y = s e xy = p, oppure x² + y² = q e x + y = s. */
interface Symmetric {
  readonly kind: "sum-product" | "squares";
  readonly s: number;
  readonly p: number;
  readonly t: readonly [number, number];
}

type Shape = LineCurve | Symmetric;

interface Model {
  readonly level: number;
  readonly shape: Shape;
  /** Le soluzioni, in ordine di x crescente. */
  readonly solutions: readonly Pair[];
  readonly slips: readonly { readonly error: WrongError; readonly rows: readonly Pair[] }[];
}

// ───────────────────────────── conti esatti ─────────────────────────────

/** Le soluzioni razionali di A·o² + B·o + C = 0 (null se il discriminante non è un quadrato o è negativo). */
function rationalRoots(a: Rational, b: Rational, c: Rational): Rational[] | null {
  if (a.isZero()) return b.isZero() ? null : [c.neg().div(b)];
  const delta = b.mul(b).sub(a.mul(c).mul(4));
  if (delta.sign() < 0) return null;
  // La radice di una frazione: numeratore e denominatore devono essere quadrati.
  const root = (n: bigint): bigint | null => {
    if (n < 0n) return null;
    let r = BigInt(Math.round(Math.sqrt(Number(n))));
    while (r * r > n) r -= 1n;
    while ((r + 1n) * (r + 1n) <= n) r += 1n;
    return r * r === n ? r : null;
  };
  const rn = root(delta.n);
  const rd = root(delta.d);
  if (rn === null || rd === null) return null;
  const sq = Rational.of(rn, rd);
  const roots = [b.neg().sub(sq).div(a.mul(2)), b.neg().add(sq).div(a.mul(2))];
  return delta.isZero() ? [roots[0] as Rational] : roots;
}

/** Ordina le coppie per x crescente (a parità, per y). */
const sorted = (pairs: readonly Pair[]): Pair[] => [...pairs].sort((p, q) => p[0].cmp(q[0]) || p[1].cmp(q[1]));

/** w = P + Q·o: l'incognita isolata dalla retta, con l'errore di segno se `slip`. */
function isolated(line: readonly [number, number, number], isolate: 0 | 1, slip = false): { readonly p: Rational; readonly q: Rational } {
  const cw = line[isolate];
  const co = line[1 - isolate] as number;
  return { p: R(line[2]).div(cw), q: R(slip ? co : -co).div(cw) };
}

/** Le soluzioni di retta e curva, seguendo il metodo con gli errori indicati. */
function lineCurveSolutions(shape: LineCurve, options: { slip?: boolean; formula?: boolean; square?: boolean } = {}): Pair[] | null {
  const { p, q } = isolated(shape.line, shape.isolate, options.slip);
  let a: Rational;
  let b: Rational;
  let c: Rational;
  if (shape.kind === "circle") {
    // (P + Q·o)² + o² = N  →  (Q² + 1)·o² + 2PQ·o + P² − N = 0.
    a = q.mul(q).add(1);
    b = options.square ? Rational.ZERO : p.mul(q).mul(2);
    c = p.mul(p).sub(shape.n);
  } else {
    // y = P + Q·x nella parabola y = x²  →  x² − Q·x − P = 0 (si isola sempre la y).
    a = Rational.ONE;
    b = q.neg();
    c = p.neg();
  }
  const roots = rationalRoots(a, b, c);
  if (!roots) return null;
  const used = options.formula ? roots.map((root) => root.neg()) : roots;
  // L'altra incognita con l'equazione di primo grado (quella giusta, o quella sbagliata se l'errore è nell'isolare).
  const pairs = used.map((o): Pair => {
    const w = p.add(q.mul(o));
    return shape.isolate === 0 ? [w, o] : [o, w];
  });
  return sorted(pairs);
}

function symmetricSolutions(s: Rational, p: Rational): Pair[] | null {
  const roots = rationalRoots(Rational.ONE, s.neg(), p);
  if (!roots) return null;
  if (roots.length === 1) return [[roots[0] as Rational, roots[0] as Rational]];
  const [t1, t2] = roots as [Rational, Rational];
  return sorted([[t1, t2], [t2, t1]]);
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildModel(level: number, rng: Rng_): Model {
  const kind = level === 1 ? "parabola" : level === 2 ? "circle" : rng.pick(["sum-product", "squares", "tangent"] as const);
  for (let attempt = 0; attempt < 800; attempt++) {
    const shape = drawShape(kind, rng);
    if (!shape) continue;
    const solutions = solutionsOf(shape);
    if (!solutions) continue;
    const slips = slipsOf(shape, solutions);
    if (slips.length >= (level === 1 ? 2 : 3)) return { level, shape, solutions, slips };
  }
  throw new Error("V1.M07.A05.g1: nessun sistema adatto trovato.");
}

function drawShape(kind: "parabola" | "circle" | "tangent" | "sum-product" | "squares", rng: Rng_): Shape | null {
  switch (kind) {
    case "parabola": {
      // Le ascisse r₁ < r₂: la retta y = (r₁ + r₂)x − r₁r₂, scritta −mx + y = q oppure mx − y = −q.
      const r1 = rng.int(-4, 3);
      const r2 = rng.int(r1 + 1, 4);
      const m = r1 + r2;
      const q = -r1 * r2;
      if (m === 0) return null;
      const sign = rng.sign();
      return { kind: "parabola", line: [-m * sign, sign, q * sign], isolate: 1, n: 0, lineFirst: rng.bool() };
    }
    case "tangent": {
      const r = rng.intExcept(-5, 5, [0, 1]);
      const sign = rng.sign();
      // y = 2r·x − r²: tocca y = x² solo in (r; r²).
      return { kind: "tangent", line: [-2 * r * sign, sign, -r * r * sign], isolate: 1, n: 0, lineFirst: rng.bool() };
    }
    case "circle": {
      // Un punto P(a; b) e una direzione (u; v): l'altro punto è P − 2(au + bv)/(u² + v²)·(u; v).
      const a = rng.intExcept(-6, 6);
      const b = rng.intExcept(-6, 6);
      const [u, v] = rng.pick([[1, 2], [2, 1], [1, -2], [2, -1], [1, 3], [3, 1], [1, -3], [3, -1], [1, 1], [1, -1]] as const);
      const dot = a * u + b * v;
      if (dot === 0 || (2 * dot) % (u * u + v * v) !== 0) return null;
      // La retta per P con direzione (u; v): v·x − u·y = v·a − u·b; si isola l'incognita con coefficiente ±1.
      const line: [number, number, number] = [v, -u, v * a - u * b];
      const isolate = Math.abs(line[0]) === 1 ? 0 : 1;
      return { kind: "circle", line, isolate, n: a * a + b * b, lineFirst: rng.bool() };
    }
    case "sum-product":
    case "squares": {
      const t1 = rng.int(-6, 6);
      const t2 = rng.int(-6, 7);
      if (t1 >= t2) return null;
      return { kind, s: t1 + t2, p: t1 * t2, t: [t1, t2] };
    }
  }
}

function solutionsOf(shape: Shape): Pair[] | null {
  if (shape.kind === "sum-product" || shape.kind === "squares") return symmetricSolutions(R(shape.s), R(shape.p));
  // Qui la forma è una retta con una curva.
  const line = shape as LineCurve;
  const pairs = lineCurveSolutions(line);
  if (!pairs) return null;
  return shape.kind === "tangent" ? (pairs.length === 1 ? pairs : null) : pairs.length === 2 ? pairs : null;
}

function slipsOf(shape: Shape, solutions: readonly Pair[]): Model["slips"] {
  const candidates: ({ error: WrongError; rows: Pair[] | null })[] = [];
  if (shape.kind === "sum-product" || shape.kind === "squares") {
    const s = R(shape.s);
    const p = R(shape.p);
    candidates.push({ error: "ALG.SOMMA_PRODOTTO", rows: symmetricSolutions(s.neg(), p) });
    // La coppia scambiata dimenticata: resta una coppia sola, l'una o l'altra.
    candidates.push({ error: "LOG.COPPIA_ORDINATA", rows: [[R(shape.t[0]), R(shape.t[1])]] });
    candidates.push({ error: "LOG.COPPIA_ORDINATA", rows: [[R(shape.t[1]), R(shape.t[0])]] });
    if (shape.kind === "squares") {
      // x² + y² = s² − 2p letto come s² − p: il doppio prodotto di (x + y)² preso una volta sola.
      const q = shape.s * shape.s - 2 * shape.p;
      candidates.push({ error: "ALG.QUADRATO_BINOMIO", rows: symmetricSolutions(s, R(shape.s * shape.s - q)) });
    }
    candidates.push({ error: "ALG.SOMMA_PRODOTTO", rows: symmetricSolutions(p, s) });
  } else {
    // Qui la forma è una retta con una curva (le due forme simmetriche sono il ramo sopra).
    const line = shape as LineCurve;
    candidates.push({ error: "CALC.SEGNO_TRASPORTO", rows: lineCurveSolutions(line, { slip: true }) });
    candidates.push({ error: "ALG.FORMULA_RISOLUTIVA", rows: lineCurveSolutions(line, { formula: true }) });
    candidates.push({ error: "LOG.COPPIA_ORDINATA", rows: sorted(solutions.map((pair): Pair => [pair[1], pair[0]])) });
    if (line.kind === "circle") candidates.push({ error: "ALG.QUADRATO_BINOMIO", rows: lineCurveSolutions(line, { square: true }) });
  }
  const correct = toMatrix(solutions);
  const usable = candidates.filter((c): c is { error: WrongError; rows: Pair[] } => c.rows !== null && c.rows.length > 0 && cleanRationals(c.rows.flat(), LIMITS.maxInteger, LIMITS.maxDenominator));
  return distinctWrongMatrices(correct, usable.map((c) => ({ error: c.error, value: toMatrix(c.rows) }))).map((wrong) => ({
    error: wrong.error as WrongError,
    rows: wrong.value.rows.map((row): Pair => [row[0]?.kind === "num" ? row[0].value : Rational.ZERO, row[1]?.kind === "num" ? row[1].value : Rational.ZERO]),
  }));
}

const toMatrix = (pairs: readonly Pair[]): Matrix => matrix(pairs.map((pair) => [num(pair[0]), num(pair[1])]));

// ───────────────────────────── scrittura ─────────────────────────────

/** Le due equazioni come sono mostrate. */
function shownRelations(shape: Shape): [Relation, Relation] {
  switch (shape.kind) {
    case "sum-product":
      return [relation(add(X, Y), "=", num(shape.s)), relation(mul(X, Y), "=", num(shape.p))];
    case "squares":
      return [relation(add(pow(X, 2), pow(Y, 2)), "=", num(shape.s * shape.s - 2 * shape.p)), relation(add(X, Y), "=", num(shape.s))];
    default: {
      const line = relation(simplify(add(...[term(shape.line[0], X), term(shape.line[1], Y)])), "=", num(shape.line[2]));
      const curve = shape.kind === "circle" ? relation(add(pow(X, 2), pow(Y, 2)), "=", num(shape.n)) : relation(Y, "=", pow(X, 2));
      return shape.lineFirst ? [line, curve] : [curve, line];
    }
  }
}

const pairLatex = (pair: Pair): string => `(${numLatex(pair[0])};\\ ${numLatex(pair[1])})`;

/** Il trinomio A·o² + B·o + C in LaTeX. */
function trinomial(a: Rational, b: Rational, c: Rational, o: Expr): string {
  const terms: Expr[] = [term(a, pow(o, 2))];
  if (!b.isZero()) terms.push(term(b, o));
  if (!c.isZero()) terms.push(num(c));
  return toLatex(simplify(add(...terms)));
}

/** Δ e formula risolutiva, scritti per esteso. */
function formulaText(a: Rational, b: Rational, c: Rational, name: string, roots: readonly Rational[]): string {
  const delta = b.mul(b).sub(a.mul(c).mul(4));
  const deltaText = `\\Delta = ${paren(b)}^2 - 4 \\cdot ${paren(a)} \\cdot ${paren(c)} = ${numLatex(delta)}`;
  if (roots.length === 1) return `$${deltaText}$: una sola soluzione, $${name} = \\dfrac{${numLatex(b.neg())}}{${numLatex(a.mul(2))}} = ${numLatex(roots[0] as Rational)}$.`;
  return `$${deltaText}$, quindi $${name} = \\dfrac{${numLatex(b.neg())} \\pm ${numLatex(Rational.of(Math.round(Math.sqrt(delta.toNumber()))))}}{${numLatex(a.mul(2))}}$: $${name} = ${numLatex(roots[0] as Rational)}$ oppure $${name} = ${numLatex(roots[1] as Rational)}$ (davanti alla radice c'è $-b$).`;
}

function lineCurveSteps(shape: LineCurve, solutions: readonly Pair[]): SolutionStep[] {
  const relations = shownRelations(shape);
  const lineRelation = shape.lineFirst ? relations[0] : relations[1];
  const names = ["x", "y"] as const;
  const w = names[shape.isolate];
  const o = names[1 - shape.isolate] as string;
  const oVar = shape.isolate === 0 ? Y : X;
  const { p, q } = isolated(shape.line, shape.isolate);
  const wExpr = simplify(add(...[num(p), term(q, oVar)].filter((part, i) => i > 0 || !p.isZero())));
  const wLatex = toLatex(wExpr);
  const steps: SolutionStep[] = [];
  steps.push({ text: `**Passo 1.** L'equazione di primo grado è $${toLatex(lineRelation)}$; l'altra è di secondo grado.` });
  steps.push({ text: `**Passo 2.** Isola $${w}$ nell'equazione di primo grado, portando l'altro termine a destra **con il segno cambiato**: $${w} = ${wLatex}$.` });
  let a: Rational;
  let b: Rational;
  let c: Rational;
  let substitution: string;
  if (shape.kind === "circle") {
    a = q.mul(q).add(1);
    b = p.mul(q).mul(2);
    c = p.mul(p).sub(shape.n);
    const squared = trinomial(q.mul(q), b, p.mul(p), oVar);
    const left = shape.isolate === 0 ? `\\left(${wLatex}\\right)^2 + ${o}^2` : `${o}^2 + \\left(${wLatex}\\right)^2`;
    substitution =
      `Nella seconda equazione: $${left} = ${shape.n}$. Sviluppa il quadrato del binomio, **con il doppio prodotto**: $\\left(${wLatex}\\right)^2 = ${squared}$. ` +
      `Porta tutto a sinistra e somma i termini simili: $${trinomial(a, b, c, oVar)} = 0$.`;
  } else {
    a = Rational.ONE;
    b = q.neg();
    c = p.neg();
    substitution = `Nell'equazione $y = x^2$: $${wLatex} = x^2$, cioè $${trinomial(a, b, c, X)} = 0$.`;
  }
  const roots = rationalRoots(a, b, c) as Rational[];
  steps.push({ text: `**Passo 3.** ${substitution} ${formulaText(a, b, c, o, roots)}` });
  const backs = roots.map((root) => {
    const value = p.add(q.mul(root));
    const product = `${q.abs().eq(1) ? "" : `${numLatex(q.abs())} \\cdot `}${paren(root)}`;
    const written = p.isZero() ? `${q.sign() < 0 ? "-" : ""}${product}` : `${numLatex(p)} ${q.sign() < 0 ? "-" : "+"} ${product}`;
    return `con $${o} = ${numLatex(root)}$: $${w} = ${written} = ${numLatex(value)}$`;
  });
  steps.push({ text: `**Passo 4.** Calcola $${w}$ con l'equazione di **primo** grado (con quella di secondo grado troveresti coppie in più): ${backs.join("; ")}.` });
  const geometry = shape.kind === "tangent"
    ? " Con $\\Delta = 0$ la retta è **tangente** alla parabola: la tocca in un solo punto."
    : shape.kind === "circle" ? " Sono i due punti in cui la retta taglia la circonferenza." : " Sono i due punti in cui la retta taglia la parabola.";
  steps.push({ text: `**Passo 5.** ${solutions.length === 1 ? "La soluzione è una sola" : "Le soluzioni sono"}: ${solutions.map(pairLatex).map((t) => `$${t}$`).join(" e ")}.${geometry} Nelle caselle una coppia per riga, prima la $x$ e poi la $y$${solutions.length === 2 ? ", con la $x$ minore nella prima riga" : ""}.` });
  return steps;
}

function symmetricSteps(shape: Symmetric, solutions: readonly Pair[]): SolutionStep[] {
  const steps: SolutionStep[] = [];
  if (shape.kind === "squares") {
    const q = shape.s * shape.s - 2 * shape.p;
    steps.push({
      text:
        `**Passo 1.** Il sistema è simmetrico. Con l'identità $x^2 + y^2 = (x + y)^2 - 2xy$ e $x + y = ${shape.s}$: $${paren(shape.s)}^2 - 2xy = ${q}$, cioè $${shape.s * shape.s} - 2xy = ${q}$, ` +
        `quindi $xy = ${shape.p}$. Il sistema diventa somma e prodotto, con $s = ${shape.s}$ e $p = ${shape.p}$.`,
    });
  } else steps.push({ text: `**Passo 1.** È un sistema simmetrico nella forma somma e prodotto: $s = ${shape.s}$, $p = ${shape.p}$.` });
  const a = Rational.ONE;
  const b = R(-shape.s);
  const c = R(shape.p);
  steps.push({ text: `**Passo 2.** L'equazione in $t$ è $t^2 - st + p = 0$, con il **meno** davanti alla somma: $${trinomial(a, b, c, T)} = 0$.` });
  const roots = rationalRoots(a, b, c) as Rational[];
  steps.push({ text: `**Passo 3.** ${formulaText(a, b, c, "t", roots)}` });
  steps.push({ text: `**Passo 4.** Le soluzioni del sistema sono **due coppie**, nei due ordini: ${solutions.map((pair) => `$${pairLatex(pair)}$`).join(" e ")}.` });
  steps.push({ text: `**Passo 5.** Verifica: $${shape.t[0]} + ${paren(shape.t[1])} = ${shape.s}$ e $${paren(shape.t[0])} \\cdot ${paren(shape.t[1])} = ${shape.p}$, e lo stesso scambiando. Nelle caselle una coppia per riga, con la $x$ minore nella prima riga.` });
  return steps;
}

function draftOf(model: Model): ExerciseDraft {
  const { shape, solutions } = model;
  const [first, second] = shownRelations(shape);
  const system = `\\begin{cases} ${toLatex(first)} \\\\ ${toLatex(second)} \\end{cases}`;
  const symmetric = shape.kind === "sum-product" || shape.kind === "squares";
  const how = solutions.length === 1 ? "Scrivi la soluzione nelle caselle: prima la $x$, poi la $y$." : "Scrivi le soluzioni nelle caselle: una coppia $(x;\\ y)$ per riga, con la $x$ minore nella prima riga.";
  return {
    prompt: `Risolvi il sistema\n\n$$${system}$$\n\n${how}`,
    answer: { kind: "matrix", correct: toMatrix(solutions), wrong: model.slips.map((slip) => ({ error: slip.error, value: toMatrix(slip.rows) })) },
    steps: symmetric ? symmetricSteps(shape, solutions) : lineCurveSteps(shape as LineCurve, solutions),
    hints: symmetric
      ? ["Il sistema non cambia scambiando $x$ con $y$: è simmetrico. Riportalo alla forma somma e prodotto.", "Con $x + y = s$ e $xy = p$, i valori di $x$ e $y$ sono le soluzioni di $t^2 - st + p = 0$."]
      : ["Una delle due equazioni è di primo grado: da lì si comincia.", "Isola un'incognita nell'equazione di primo grado e sostituiscila nell'altra: ottieni un'equazione di secondo grado in una sola incognita."],
  };
}

/** Per i test: le equazioni mostrate. */
export const shownSystem = (level: number, seed: number): [Relation, Relation] => shownRelations(buildModel(level, Rng.forExercise("V1.M07.A05.g1", level, seed)).shape);

export default defineGenerator({
  code: "V1.M07.A05.g1",
  skill: "V1.M07.A05",
  lesson: "V1.M07.L05",
  title: "Sistemi di secondo grado",
  levels: [1, 2, 3],
  errors: ["CALC.SEGNO_TRASPORTO", "ALG.FORMULA_RISOLUTIVA", "ALG.QUADRATO_BINOMIO", "LOG.COPPIA_ORDINATA", "ALG.SOMMA_PRODOTTO"],
  limits: LIMITS,
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: ogni coppia rende vere le due equazioni come sono scritte nel testo (conti
  // esatti), le coppie sono in ordine di x crescente, e sono tutte: le x sono le soluzioni dell'equazione
  // che si ottiene eliminando la y (per la retta) o dell'equazione in t (simmetrici), contate con Δ.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "matrix") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const relations = shownRelations(model.shape);
    const rows = answer.correct.rows.map((row) => row.map((entry) => (entry.kind === "num" ? entry.value : null)));
    if (rows.some((row) => row.length !== 2 || row.some((value) => value === null))) return false;
    const pairs = rows as Rational[][];
    const satisfy = pairs.every(([x0, y0]) => relations.every((rel) => {
      const left = valueAt(rel.left, { x: x0 as Rational, y: y0 as Rational });
      const right = valueAt(rel.right, { x: x0 as Rational, y: y0 as Rational });
      return left !== null && right !== null && left.eq(right);
    }));
    const ordered = pairs.every((pair, i) => i === 0 || (pairs[i - 1]?.[0] as Rational).cmp(pair[0] as Rational) < 0);
    // Quante soluzioni devono esserci: con la retta, i punti comuni sono tanti quanti gli zeri del
    // trinomio in una variabile (Δ > 0: 2, Δ = 0: 1); nei simmetrici due coppie distinte.
    const shape = model.shape;
    let expected: number;
    if (shape.kind === "sum-product" || shape.kind === "squares") expected = shape.t[0] === shape.t[1] ? 1 : 2;
    else {
      // Qui la forma è una retta con una curva.
      const line = shape as LineCurve;
      const { p, q } = isolated(line.line, line.isolate);
      const [a, b, c] = line.kind === "circle" ? [q.mul(q).add(1), p.mul(q).mul(2), p.mul(p).sub(line.n)] : [Rational.ONE, q.neg(), p.neg()];
      const delta = b.mul(b).sub(a.mul(c).mul(4));
      expected = delta.sign() > 0 ? 2 : delta.isZero() ? 1 : 0;
    }
    return satisfy && ordered && pairs.length === expected;
  },
});
