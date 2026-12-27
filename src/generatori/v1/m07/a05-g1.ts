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
// Livello 4 «TOL», quante soluzioni ha il sistema (il grado, 2 o 4, dice solo quante possono essere al massimo):
//   - quante e quali (risposta `choice`): x² + y² = q con xy = p, che ne ha quattro, o con x + y = s; x² − y² = d con
//     x ± y = s, che ne ha una sola, nessuna o infinite;
//   - per quali k ne ha due, o nessuna, o una sola (risposta `set`): retta e parabola, somma e prodotto, retta e
//     circonferenza.
// Solo al livello 4:
// - ALG.RADICE_DEL_QUADRATO: da (x + y)² = 25 solo x + y = 5: metà delle soluzioni perse;
// - COND.SOLUZIONI_ESTRANEE: i valori delle incognite accoppiati in tutti i modi, senza controllare;
// - ALG.INCOGNITA_AUSILIARIA: i valori di t dati come soluzioni del sistema;
// - ALG.ZERO_PER_X, ALG.SISTEMA_TERMINI_NOTI: 0 = d letta come un'equazione che ha soluzioni, 0 = 0 come una falsa;
// - ALG.DIVISIONE_PER_INCOGNITA: diviso per x + y, che vale 0;
// - CALC.MENO_POTENZA: −(−x)² preso +x²;
// - CALC.PORTARE_FUORI: da k² = 16 si scrive k = ±16;
// - CALC.REGOLA_SEGNI, DISEQ.VERSO_NON_INVERTITO, DISEQ.ESTREMI, LOG.ALTRA_DOMANDA: nella condizione su Δ.

import { defineGenerator, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { simplify } from "../../../motore/algebra/simplify";
import { add, mul, neg, num, pow, relation, sub, sym, toLatex, type Expr, type Relation } from "../../../motore/expr";
import { matrix, type Matrix } from "../../../motore/linalg";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { atLeast, atMost, greaterThan, lessThan, open, setToInequalityLatex, type RealSet, type SolutionSet } from "../../../motore/sets";
import { countedOption } from "../../comuni/counted";
import { pointSet, surdLatex } from "../../comuni/equations";
import { inSet, probePoints } from "../../comuni/inequalities";
import { cleanRationals, equationLatex, numLatex, paren, term, valueAt } from "../../comuni/linear-systems";
import { surdExpr } from "../../comuni/trig";
import { both as together, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongMatrices, distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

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
  // Il coefficiente di w è 1 oppure −1. Con il −1 le mosse sono due: il trasporto, poi il cambio di segno in tutti e due i membri.
  const moved = toLatex(simplify(add(...[num(R(shape.line[2])), term(R(-(shape.line[1 - shape.isolate] as number)), oVar)].filter((part, i) => i > 0 || shape.line[2] !== 0))));
  steps.push({
    text:
      shape.line[shape.isolate] === 1
        ? `**Passo 2.** Isola $${w}$ nell'equazione di primo grado, portando l'altro termine a destra **con il segno cambiato**: $${w} = ${wLatex}$.`
        : `**Passo 2.** Isola $${w}$ nell'equazione di primo grado. Porta l'altro termine a destra **con il segno cambiato**, $-${w} = ${moved}$, poi cambia segno a tutti e due i membri: $${w} = ${wLatex}$.`,
  });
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

// ───────────────────────────── livello 4 «TOL»: quante e quali soluzioni ─────────────────────────────

type CountModel =
  /** x² + y² = a² + b² e xy = ab. */
  | { readonly shape: "product"; readonly a: number; readonly b: number }
  /** x² + y² = a² + b² e x + y = a + b. */
  | { readonly shape: "sum"; readonly a: number; readonly b: number }
  /** x² − y² = a² − b² e x + σy = a + σb: il secondo fattore non si annulla mai, la soluzione è una. */
  | { readonly shape: "difference"; readonly a: number; readonly b: number; readonly sigma: 1 | -1 }
  /** x² − y² = d e x + σy = 0, con d diverso da zero: nessuna soluzione. */
  | { readonly shape: "opposite"; readonly d: number; readonly sigma: 1 | -1 }
  /** x² − y² = m(x + σy) e x + σy = 0: tutte le coppie della retta. */
  | { readonly shape: "common"; readonly m: number; readonly sigma: 1 | -1 };

type SPair = readonly [Surd, Surd];
/** Le soluzioni: un numero finito di coppie, oppure tutte le coppie (t; ±t). */
type Found = readonly SPair[] | "t;-t" | "t;t";

const sq = (value: number | Rational | Surd): Surd => (value instanceof Surd ? value : Surd.from(value));
const spair = (u: number | Rational | Surd, v: number | Rational | Surd): SPair => [sq(u), sq(v)];
const spairLatex = ([u, v]: SPair): string => `$(${surdLatex(u)};\\ ${surdLatex(v)})$`;

function foundOption(found: Found): TolOption {
  if (typeof found === "string") return { text: `infinite: tutte le coppie $(t;\\ ${found === "t;t" ? "t" : "-t"})$`, key: found };
  return countedOption(found.map((pair) => ({ text: spairLatex(pair), key: pair.map(String).join(";") })));
}

function drawCount(rng: Rng_, shape: CountModel["shape"], equal: boolean): CountModel {
  const a = rng.intExcept(-7, 7);
  const sigma = rng.sign() as 1 | -1;
  switch (shape) {
    case "product":
      return { shape, a, b: equal ? a * rng.sign() : rng.intExcept(-7, 7) };
    case "sum":
      return { shape, a, b: equal ? a : rng.intExcept(-7, 7) };
    case "difference":
      return { shape, a, b: rng.intExcept(-7, 7), sigma };
    case "opposite":
      // d è il doppio di un quadrato: chi sbaglia il segno di (−x)² trova due coppie di interi.
      return { shape, d: 2 * rng.int(1, 7) ** 2, sigma };
    case "common":
      return { shape, m: rng.intExcept(-9, 9), sigma };
  }
}

function countFound(model: CountModel): Found {
  switch (model.shape) {
    case "product": {
      const { a, b } = model;
      return Math.abs(a) === Math.abs(b) ? [spair(a, b), spair(-a, -b)] : [spair(a, b), spair(b, a), spair(-a, -b), spair(-b, -a)];
    }
    case "sum":
      return model.a === model.b ? [spair(model.a, model.a)] : [spair(model.a, model.b), spair(model.b, model.a)];
    case "difference":
      return [spair(model.a, model.b)];
    case "opposite":
      return [];
    case "common":
      return model.sigma === 1 ? "t;-t" : "t;t";
  }
}

function countSlips(model: CountModel): TolSlip[] {
  const slip = (error: ErrorCode, found: Found): TolSlip => ({ ...foundOption(found), error });
  /** Due errori insieme. */
  const twice = (error: ErrorCode, also: ErrorCode, found: Found): TolSlip => ({ ...foundOption(found), ...together(error, also) });
  switch (model.shape) {
    case "product": {
      const { a, b } = model;
      if (Math.abs(a) === Math.abs(b)) {
        return [
          // Da (x + y)² = 4a² (o da (x − y)² = 4a²) una sola radice.
          slip("ALG.RADICE_DEL_QUADRATO", [spair(Math.abs(a), Math.abs(a) * Math.sign(a * b))]),
          slip("COND.SOLUZIONI_ESTRANEE", [spair(a, a), spair(a, -a), spair(-a, a), spair(-a, -a)]),
          // x² + y² letto (x + y)²: con xy = p viene Δ < 0.
          a * b > 0 ? slip("ALG.QUADRATO_BINOMIO", []) : null,
          slip("CALC.REGOLA_SEGNI", [spair(a, -b), spair(-a, b)]),
          slip("LOG.COPPIA_ORDINATA", [spair(-Math.abs(a), -Math.abs(a) * Math.sign(a * b))]),
          twice("ALG.RADICE_DEL_QUADRATO", "CALC.REGOLA_SEGNI", [spair(Math.abs(a), -Math.abs(a) * Math.sign(a * b))]),
          twice("LOG.COPPIA_ORDINATA", "CALC.REGOLA_SEGNI", [spair(-Math.abs(a), Math.abs(a) * Math.sign(a * b))]),
        ];
      }
      // La coppia con somma positiva è quella che resta a chi tiene una radice sola.
      const s = a + b > 0 ? 1 : -1;
      return [
        slip("ALG.RADICE_DEL_QUADRATO", [spair(s * a, s * b), spair(s * b, s * a)]),
        slip("LOG.COPPIA_ORDINATA", [spair(a, b), spair(-a, -b)]),
        slip("COND.SOLUZIONI_ESTRANEE", [spair(a, b), spair(a, -b), spair(-a, b), spair(-a, -b)]),
        slip("CALC.REGOLA_SEGNI", [spair(a, -b), spair(-b, a), spair(-a, b), spair(b, -a)]),
        twice("ALG.RADICE_DEL_QUADRATO", "CALC.REGOLA_SEGNI", [spair(s * a, -s * b), spair(-s * b, s * a)]),
        twice("LOG.COPPIA_ORDINATA", "CALC.REGOLA_SEGNI", [spair(a, -b), spair(-a, b)]),
        twice("ALG.RADICE_DEL_QUADRATO", "LOG.COPPIA_ORDINATA", [spair(s * a, s * b)]),
      ];
    }
    case "sum": {
      const { a, b } = model;
      if (a === b) {
        return [
          slip("ALG.QUADRATO_BINOMIO", []),
          slip("COND.SOLUZIONI_ESTRANEE", [spair(a, a), spair(-a, -a)]),
          slip("ALG.SOMMA_PRODOTTO", [spair(-a, -a)]),
          slip("COND.SOLUZIONI_ESTRANEE", [spair(a, a), spair(a, -a), spair(-a, a), spair(-a, -a)]),
          { ...countedOption([{ text: `$t = ${-a}$`, key: `t${-a}` }]), ...together("ALG.SOMMA_PRODOTTO", "ALG.INCOGNITA_AUSILIARIA") },
        ];
      }
      const numbers = [a, b].sort((u, v) => u - v).map((value) => ({ text: `$t = ${value}$`, key: `t${value}` }));
      // (s − x)² = s² − x² senza il doppio prodotto e con il meno sul quadrato: s² = q, falsa.
      return [
        slip("LOG.COPPIA_ORDINATA", [spair(a, b)]),
        slip("ALG.SOMMA_PRODOTTO", [spair(-a, -b), spair(-b, -a)]),
        a * b > 0 ? slip("ALG.QUADRATO_BINOMIO", []) : null,
        slip("COND.SOLUZIONI_ESTRANEE", [spair(a, b), spair(b, a), spair(-a, -b), spair(-b, -a)]),
        { ...countedOption(numbers), error: "ALG.INCOGNITA_AUSILIARIA" },
        twice("LOG.COPPIA_ORDINATA", "ALG.SOMMA_PRODOTTO", [spair(-a, -b)]),
        twice("LOG.COPPIA_ORDINATA", "COND.SOLUZIONI_ESTRANEE", [spair(a, b), spair(-a, -b)]),
        { ...countedOption([a, b].sort((u, v) => v - u).map((value) => ({ text: `$t = ${-value}$`, key: `t${-value}` }))), ...together("ALG.SOMMA_PRODOTTO", "ALG.INCOGNITA_AUSILIARIA") },
      ];
    }
    case "difference": {
      const { a, b, sigma } = model;
      return [
        // Il sistema non è simmetrico: scambiando le incognite cambia la prima equazione.
        slip("LOG.COPPIA_ORDINATA", [spair(a, b), spair(b, a)]),
        slip("COND.SOLUZIONI_ESTRANEE", [spair(a, b), spair(-a, -b)]),
        // x = s − σy scritta x = s + σy: la y esce con il segno opposto.
        slip("CALC.SEGNO_TRASPORTO", [spair(a, -b)]),
        // (s − σy)² = s² + y², poi s² = d: falsa.
        (a + sigma * b) ** 2 !== a * a - b * b ? slip("ALG.QUADRATO_BINOMIO", []) : null,
        slip("LOG.COPPIA_ORDINATA", [spair(b, a)]),
        twice("CALC.SEGNO_TRASPORTO", "LOG.COPPIA_ORDINATA", [spair(a, -b), spair(-b, a)]),
        twice("CALC.SEGNO_TRASPORTO", "COND.SOLUZIONI_ESTRANEE", [spair(a, -b), spair(-a, b)]),
        twice("CALC.SEGNO_TRASPORTO", "LOG.COPPIA_ORDINATA", [spair(-b, a)]),
      ];
    }
    case "opposite": {
      const { d, sigma } = model;
      const half = Rational.of(d, 2);
      const root = Surd.sqrt(half);
      const both = (u: Surd): SPair[] => [[u, sigma === 1 ? u.neg() : u], [u.neg(), sigma === 1 ? u : u.neg()]];
      return [
        // x² − y² = (x + y)(x − y): l'altro fattore preso uguale a d, come se il primo valesse 1.
        slip("ALG.ZERO_PER_X", [spair(half, sigma === 1 ? half.neg() : half)]),
        slip("ALG.SISTEMA_TERMINI_NOTI", sigma === 1 ? "t;-t" : "t;t"),
        slip(sigma === 1 ? "CALC.MENO_POTENZA" : "CALC.REGOLA_SEGNI", both(root)),
        slip("ALG.RADICE_DEL_QUADRATO", [both(root)[0] as SPair]),
        twice("ALG.ZERO_PER_X", "CALC.SEGNO_TRASPORTO", [spair(half, sigma === 1 ? half : half.neg())]),
        twice("ALG.SISTEMA_TERMINI_NOTI", "CALC.SEGNO_TRASPORTO", sigma === 1 ? "t;t" : "t;-t"),
      ];
    }
    case "common": {
      const { m, sigma } = model;
      const half = Rational.of(m, 2);
      return [
        slip("ALG.DIVISIONE_PER_INCOGNITA", [spair(half, sigma === 1 ? half.neg() : half)]),
        slip("ALG.SISTEMA_TERMINI_NOTI", []),
        slip(sigma === 1 ? "CALC.MENO_POTENZA" : "CALC.REGOLA_SEGNI", [spair(0, 0)]),
        slip("CALC.SEGNO_TRASPORTO", sigma === 1 ? "t;t" : "t;-t"),
        twice("ALG.DIVISIONE_PER_INCOGNITA", "CALC.SEGNO_TRASPORTO", [spair(half, sigma === 1 ? half : half.neg())]),
      ];
    }
  }
}

const signed = (sigma: 1 | -1, left: Expr, right: Expr): Expr => (sigma === 1 ? add(left, right) : sub(left, right));

/** Le due equazioni del testo. */
function countRelations(model: CountModel): [Relation, Relation] {
  const squares = (sigma: 1 | -1): Expr => signed(sigma, pow(X, 2), pow(Y, 2));
  switch (model.shape) {
    case "product":
      return [relation(squares(1), "=", num(model.a ** 2 + model.b ** 2)), relation(mul(X, Y), "=", num(model.a * model.b))];
    case "sum":
      return [relation(squares(1), "=", num(model.a ** 2 + model.b ** 2)), relation(add(X, Y), "=", num(model.a + model.b))];
    case "difference":
      return [relation(squares(-1), "=", num(model.a ** 2 - model.b ** 2)), relation(signed(model.sigma, X, Y), "=", num(model.a + model.sigma * model.b))];
    case "opposite":
      return [relation(squares(-1), "=", num(model.d)), relation(signed(model.sigma, X, Y), "=", num(0))];
    case "common":
      return [relation(squares(-1), "=", simplify(add(term(model.m, X), term(model.m * model.sigma, Y)))), relation(signed(model.sigma, X, Y), "=", num(0))];
  }
}

const solvedText = (found: readonly SPair[]): string => found.map(spairLatex).join(found.length === 2 ? " e " : ", ");

function countSteps(model: CountModel): SolutionStep[] {
  const correct = foundOption(countFound(model)).text;
  const end: SolutionStep = { text: `In tutto, ${correct}.` };
  switch (model.shape) {
    case "product": {
      const { a, b } = model;
      const [q, p] = [a * a + b * b, a * b];
      const s = Math.abs(a + b);
      const doubled = `${q} ${p < 0 ? "-" : "+"} ${Math.abs(2 * p)}`;
      const pairs = (value: number): string => (value === a + b ? solvedText(a === b ? [spair(a, a)] : [spair(a, b), spair(b, a)]) : solvedText(a === b ? [spair(-a, -a)] : [spair(-a, -b), spair(-b, -a)]));
      return [
        { text: `**La somma.** Il sistema è simmetrico. Conosci $x^2 + y^2$ e $xy$: da $(x + y)^2 = x^2 + y^2 + 2xy$ trovi il quadrato della somma.\n\n$$(x + y)^2 = ${doubled} = ${s * s}$$` },
        s === 0
          ? { text: `**Una somma sola.** $(x + y)^2 = 0$ dà $x + y = 0$, cioè $y = -x$. Con $xy = ${p}$ viene $-x^2 = ${p}$, quindi $x = \\pm ${Math.abs(a)}$: le coppie sono ${solvedText([spair(Math.abs(a), -Math.abs(a)), spair(-Math.abs(a), Math.abs(a))])}.` }
          : {
              text:
                `**Due somme possibili.** Da $(x + y)^2 = ${s * s}$ viene $x + y = ${s}$ **oppure** $x + y = -${s}$, sempre con $xy = ${p}$. Ogni somma dà la sua equazione in $t$:\n\n` +
                `- $${trinomial(Rational.ONE, R(-s), R(p), T)} = 0$: ${pairs(s)};\n- $${trinomial(Rational.ONE, R(s), R(p), T)} = 0$: ${pairs(-s)}.`,
            },
        end,
      ];
    }
    case "sum": {
      const { a, b } = model;
      const [q, s, p] = [a * a + b * b, a + b, a * b];
      return [
        { text: `**Somma e prodotto.** Con $x + y = ${s}$ e il doppio prodotto, $x^2 + y^2 = (x + y)^2 - 2xy$ diventa\n\n$$${q} = ${s * s} - 2xy$$\n\ncioè $xy = ${p}$.` },
        { text: `**L'equazione in $t$** è $${trinomial(Rational.ONE, R(-s), R(p), T)} = 0$. ${formulaText(Rational.ONE, R(-s), R(p), "t", a === b ? [R(a)] : [a, b].sort((u, v) => u - v).map(R))}` },
        { text: a === b ? "**Le coppie.** Con un solo valore di $t$ c'è una coppia sola: la retta è tangente alla circonferenza." : "**Le coppie.** I valori di $t$ sono i due numeri; le soluzioni del sistema sono le coppie, nei due ordini. Le altre combinazioni non hanno la somma giusta." },
        end,
      ];
    }
    case "difference":
    case "opposite":
    case "common": {
      const { sigma } = model;
      const [first, second] = countRelations(model);
      const known = toLatex(second.left);
      const otherFactor = toLatex(signed((0 - sigma) as 1 | -1, X, Y));
      const factored: SolutionStep = {
        text: `**Scomponi.** Il primo membro è una differenza di quadrati, e uno dei due fattori è proprio $${known}$:\n\n$$x^2 - y^2 = (${known})(${otherFactor})$$`,
      };
      if (model.shape === "difference") {
        const { a, b } = model;
        const s = a + sigma * b;
        const u = a - sigma * b;
        return [
          factored,
          { text: `**Abbassa il grado.** Con $${known} = ${s}$ la prima equazione diventa $${toLatex(term(s, sym("u")))} = ${a * a - b * b}$, dove $u = ${otherFactor}$: quindi $${otherFactor} = ${u}$. Resta un sistema di **primo** grado:\n\n$$\\begin{cases} ${known} = ${s} \\\\ ${otherFactor} = ${u} \\end{cases}$$` },
          { text: `**Risolvi.** Sommando, $2x = ${s + u}$: $x = ${a}$, e poi $y = ${b}$. Il sistema non è simmetrico: ${spairLatex(spair(b, a))} non va bene, perché cambia il segno di $x^2 - y^2$.` },
          end,
        ];
      }
      if (model.shape === "opposite") {
        return [
          factored,
          { text: `**Il fattore vale zero.** Con $${known} = 0$ il prodotto vale $0$ qualunque sia l'altro fattore, e la prima equazione diventa\n\n$$0 = ${model.d}$$\n\nche è falsa: nessuna coppia risolve tutte e due le equazioni.` },
          { text: `**Controllo per sostituzione.** Con $y = ${sigma === 1 ? "-x" : "x"}$: $x^2 - ${sigma === 1 ? "(-x)^2 = x^2 - x^2" : "x^2"} = 0$, che non è mai $${model.d}$.` },
          end,
        ];
      }
      return [
        factored,
        { text: `**Non dividere** la prima equazione per $${known}$: la seconda dice che vale $0$. Il secondo membro è $${toLatex(first.right)} = ${model.m === 1 ? "" : model.m === -1 ? "-" : model.m}(${known})$: con $${known} = 0$ la prima equazione diventa\n\n$$0 = 0$$` },
        { text: `**Resta una sola equazione.** Ogni coppia con $${known} = 0$, cioè $y = ${sigma === 1 ? "-x" : "x"}$, risolve il sistema.` },
        end,
      ];
    }
  }
}

// ───────────────────────────── livello 4 «TOL»: per quali k ─────────────────────────────

/** Una retta che dipende da k e una curva: le due soluzioni dell'equazione in una incognita si contano con Δ. */
type ParameterModel =
  /** y = x² e y = 2px + σk: Δ/4 = p² + σk. */
  | { readonly shape: "parabola"; readonly p: number; readonly sigma: 1 | -1; readonly ask: "two" | "none" }
  /** x + y = 2m e xy = k + c: Δ/4 = m² − c − k. */
  | { readonly shape: "sumProduct"; readonly m: number; readonly c: number; readonly ask: "two" | "none" }
  /** x² + y² = 2m² e x + σy = k: una soluzione sola se k² = 4m². */
  | { readonly shape: "circle"; readonly m2: number; readonly sigma: 1 | -1 };

const K = sym("k");

function drawParameter(rng: Rng_, shape: ParameterModel["shape"], ask: "two" | "none"): ParameterModel {
  switch (shape) {
    case "parabola":
      return { shape, p: rng.intExcept(-6, 6), sigma: rng.sign() as 1 | -1, ask };
    case "sumProduct":
      return { shape, m: rng.intExcept(-6, 6), c: rng.pick([0, 0, rng.int(-5, 5)]), ask };
    case "circle":
      return { shape, m2: rng.pick([2, 2, 4, 6, 8, 8, 10, 12, 14, 16, 18, 18, 20, 24, 28]), sigma: rng.sign() as 1 | -1 };
  }
}

const parameterRelations = (model: ParameterModel): [Relation, Relation] => {
  switch (model.shape) {
    case "parabola":
      return [relation(Y, "=", pow(X, 2)), relation(Y, "=", add(term(2 * model.p, X), model.sigma === 1 ? K : neg(K)))];
    case "sumProduct":
      return [relation(add(X, Y), "=", num(2 * model.m)), relation(mul(X, Y), "=", model.c === 0 ? K : add(K, num(model.c)))];
    case "circle":
      return [relation(add(pow(X, 2), pow(Y, 2)), "=", num(model.m2)), relation(signed(model.sigma, X, Y), "=", K)];
  }
};

/** I k dalla parte di v: a destra se `side` > 0. */
const beyond = (v: number, side: number, closed = false): RealSet => (side > 0 ? (closed ? atLeast(v) : greaterThan(v)) : closed ? atMost(v) : lessThan(v));

/** La soglia di k e il segno del coefficiente di k in Δ, per le due forme di primo grado in k. */
function thresholdOf(model: Exclude<ParameterModel, { shape: "circle" }>): { readonly value: number; readonly side: 1 | -1 } {
  return model.shape === "parabola" ? { value: -model.sigma * model.p * model.p, side: model.sigma } : { value: model.m * model.m - model.c, side: -1 };
}

function parameterAnswer(model: ParameterModel): { readonly correct: RealSet; readonly wrong: { readonly error: ErrorCode; readonly value: SolutionSet }[] } {
  if (model.shape === "circle") {
    // Un solo punto in comune: 2N − k² = 0.
    const root = Surd.sqrt(2 * model.m2);
    const single = Surd.sqrt(model.m2);
    const correct = pointSet([root, root.neg()]);
    const candidates: WrongCandidate<SolutionSet>[] = [
      { error: "ALG.RADICE_DEL_QUADRATO", value: pointSet([root]) },
      // (k − y)² = k² + y²: resta 2y² = N − k², con una sola soluzione per k² = N.
      { error: "ALG.QUADRATO_BINOMIO", value: pointSet([single, single.neg()]) },
      { error: "LOG.ALTRA_DOMANDA", value: open(num2(root.neg()), num2(root)) },
      // La radice non estratta: da k² = 16 si scrive k = ±16.
      { error: "CALC.PORTARE_FUORI", value: pointSet([Surd.from(2 * model.m2), Surd.from(-2 * model.m2)]) },
    ];
    return { correct, wrong: distinctWrongSets(correct, candidates) };
  }
  const { value, side } = thresholdOf(model);
  const want = model.ask === "two" ? side : -side;
  const correct = beyond(value, want);
  // Il termine noto del trinomio con il segno sbagliato: in Δ cambia il segno di tutto ciò che dipende da k.
  const mirrored = model.shape === "parabola" ? -value : -(model.m * model.m) - model.c;
  const candidates: WrongCandidate<SolutionSet>[] = [
    { error: "CALC.REGOLA_SEGNI", value: beyond(mirrored, -want) },
    { error: "DISEQ.VERSO_NON_INVERTITO", value: beyond(value, -want) },
    { error: "DISEQ.ESTREMI", value: beyond(value, want, true) },
    { error: "LOG.ALTRA_DOMANDA", value: pointSet([Surd.from(value)]) },
  ];
  return { correct, wrong: distinctWrongSets(correct, candidates) };
}

const num2 = (value: Surd): Expr => surdExpr(value);

const PARAMETER_ASK = { two: "ha **due** soluzioni", none: "**non** ha soluzioni" } as const;

function parameterSteps(model: ParameterModel): SolutionStep[] {
  const { correct } = parameterAnswer(model);
  const answer = setToInequalityLatex(correct, { variable: "k" });
  if (model.shape === "circle") {
    const isolatedX = model.sigma === 1 ? "k - y" : "k + y";
    const middle = model.sigma === 1 ? "- 2ky" : "+ 2ky";
    return [
      { text: `**Sostituisci.** Dalla seconda equazione $x = ${isolatedX}$; nella prima, con il doppio prodotto:\n\n$$2y^2 ${middle} + k^2 - ${model.m2} = 0$$` },
      { text: `**Il discriminante** dice quanti sono i punti in comune tra la retta e la circonferenza:\n\n$$\\frac{\\Delta}{4} = k^2 - 2\\left(k^2 - ${model.m2}\\right)$$\n\ncioè $${2 * model.m2} - k^2$.` },
      { text: `**Una soluzione sola**, cioè retta tangente, quando $\\Delta = 0$: $k^2 = ${2 * model.m2}$, che ha **due** radici opposte.\n\n$$${answer}$$` },
    ];
  }
  const goal = model.ask === "two" ? "\\Delta > 0" : "\\Delta < 0";
  const rel = model.ask === "two" ? ">" : "<";
  if (model.shape === "parabola") {
    const { p, sigma } = model;
    const left = `x^2 ${p > 0 ? "-" : "+"} ${Math.abs(2 * p)}x ${sigma === 1 ? "-" : "+"} k`;
    return [
      { text: `**Uguaglia le due $y$** e porta tutto a sinistra: $${left} = 0$. Ogni soluzione $x$ dà una sola $y$, quindi le soluzioni del sistema sono tante quante quelle di questa equazione.` },
      { text: `**Il discriminante.** Il termine noto è $${sigma === 1 ? "-k" : "k"}$:\n\n$$\\frac{\\Delta}{4} = ${p * p} ${sigma === 1 ? "+" : "-"} k$$` },
      { text: `**La condizione.** Il sistema ${PARAMETER_ASK[model.ask]} quando $${goal}$, con il segno stretto: per $\\Delta = 0$ la retta è tangente e la soluzione è una.\n\n$$${p * p} ${sigma === 1 ? "+" : "-"} k ${rel} 0 \\quad\\Longrightarrow\\quad ${answer}$$` },
    ];
  }
  const { m, c } = model;
  const product = c === 0 ? "k" : `\\left(k ${c < 0 ? "-" : "+"} ${Math.abs(c)}\\right)`;
  const reduced = `${m * m - c} - k`;
  return [
    { text: `**L'equazione in $t$.** Il sistema è simmetrico, con somma $${2 * m}$ e prodotto $${toLatex(parameterRelations(model)[1].right)}$: $x$ e $y$ sono le soluzioni di\n\n$$t^2 ${m > 0 ? "-" : "+"} ${Math.abs(2 * m)}t + ${product} = 0$$` },
    { text: `**Il discriminante.**\n\n$$\\frac{\\Delta}{4} = ${m * m} - ${product}${c === 0 ? "" : ` = ${reduced}`}$$` },
    { text: `**La condizione.** Con $\\Delta > 0$ le coppie sono due, nei due ordini; con $\\Delta = 0$ una sola; con $\\Delta < 0$ nessuna. Qui serve $${goal}$:\n\n$$${reduced} ${rel} 0 \\quad\\Longrightarrow\\quad ${answer}$$` },
  ];
}

// ───────────────────────────── livello 4 «TOL»: esercizio e verifica ─────────────────────────────

type TolModel = { readonly kind: "count"; readonly model: CountModel } | { readonly kind: "parameter"; readonly model: ParameterModel };

function countAccepted(model: CountModel, equal: boolean): boolean {
  if ("b" in model && !equal && Math.abs(model.a) === Math.abs(model.b)) return false;
  return tolWrongs(foundOption(countFound(model)), countSlips(model)).length >= TOL_WRONG;
}

function buildLevel4(rng: Rng_): TolModel {
  if (rng.bool(0.3)) {
    const shape = rng.pick(["parabola", "sumProduct", "circle"] as const);
    const ask = rng.pick(["two", "two", "none"] as const);
    for (;;) {
      const model = drawParameter(rng, shape, ask);
      if (parameterAnswer(model).wrong.length >= TOL_WRONG) return { kind: "parameter", model };
    }
  }
  const [shape, equal] = rng.pick([
    ["product", false], ["product", false], ["product", true], ["sum", false], ["sum", false], ["sum", true],
    ["difference", false], ["difference", false], ["difference", false], ["opposite", false], ["common", false],
  ] as const);
  for (;;) {
    const model = drawCount(rng, shape, equal);
    if (countAccepted(model, equal)) return { kind: "count", model };
  }
}

const systemLatex = ([first, second]: readonly [Relation, Relation]): string => `$$\\begin{cases} ${toLatex(first)} \\\\ ${toLatex(second)} \\end{cases}$$`;

function tolDraft(tol: TolModel): ExerciseDraft {
  if (tol.kind === "parameter") {
    const { model } = tol;
    const { correct, wrong } = parameterAnswer(model);
    return {
      prompt: `Per quali valori reali di $k$ il sistema\n\n${systemLatex(parameterRelations(model))}\n\n${model.shape === "circle" ? "ha **una sola** soluzione" : PARAMETER_ASK[model.ask]}?`,
      answer: { kind: "set", variable: "k", correct, wrong },
      steps: parameterSteps(model),
      hints: [
        model.shape === "sumProduct" ? "Il sistema è simmetrico: scrivi l'equazione in $t$, con somma e prodotto." : "Sostituisci l'equazione di primo grado nell'altra: resta un'equazione di secondo grado con $k$ nei coefficienti.",
        "Quante soluzioni ha quell'equazione lo dice il discriminante: calcolalo in funzione di $k$.",
      ],
    };
  }
  const { model } = tol;
  const correct = foundOption(countFound(model));
  const symmetric = model.shape === "product" || model.shape === "sum";
  return {
    prompt: `Quante soluzioni reali $(x;\\ y)$ ha il sistema\n\n${systemLatex(countRelations(model))}\n\ne quali sono?`,
    answer: { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, countSlips(model)) },
    steps: countSteps(model),
    hints: symmetric
      ? ["Il sistema è simmetrico: conviene trovare la somma e il prodotto di $x$ e $y$.", "Usa l'identità $x^2 + y^2 = (x + y)^2 - 2xy$. Se trovi il quadrato di una somma, quante somme sono possibili?"]
      : ["Il primo membro della prima equazione è una differenza di quadrati: si scompone.", "Uno dei due fattori lo conosci già dalla seconda equazione: sostituiscilo, e attento se vale $0$."],
  };
}

/** Quante soluzioni reali ha il sistema, contate senza la strada della soluzione (null se sono infinite). */
function countedByElimination(model: CountModel): number | null {
  if (model.shape === "product") {
    // y = p/x nella prima equazione: x⁴ − qx² + p² = 0, con p ≠ 0. Le x si contano dai valori positivi di x².
    const [q, p] = [model.a ** 2 + model.b ** 2, model.a * model.b];
    const delta = q * q - 4 * p * p;
    return delta < 0 || q <= 0 ? 0 : delta === 0 ? 2 : 4;
  }
  const [first, second] = countRelations(model);
  // Dalla seconda y = ±(s − x): il primo membro meno il secondo è un polinomio di grado al più 2, che si legge da tre valori.
  const s = second.right.kind === "num" ? second.right.value : Rational.ZERO;
  const sigma = model.shape === "sum" ? 1 : model.sigma;
  const at = (x0: number): Rational => {
    const values = { x: R(x0), y: s.sub(x0).mul(sigma) };
    return (valueAt(first.left, values) as Rational).sub(valueAt(first.right, values) as Rational);
  };
  const [f0, f1, fm] = [at(0), at(1), at(-1)];
  const a = f1.add(fm).div(2).sub(f0);
  const b = f1.sub(fm).div(2);
  if (a.isZero()) return b.isZero() ? (f0.isZero() ? null : 0) : 1;
  const delta = b.mul(b).sub(a.mul(f0).mul(4));
  return delta.sign() > 0 ? 2 : delta.isZero() ? 1 : 0;
}

function countHolds(model: CountModel): boolean {
  const found = countFound(model);
  const relations = countRelations(model);
  const solves = (x0: Rational, y0: Rational): boolean => relations.every((rel) => (valueAt(rel.left, { x: x0, y: y0 }) as Rational).eq(valueAt(rel.right, { x: x0, y: y0 }) as Rational));
  if (typeof found === "string") return countedByElimination(model) === null && [-3, -1, 0, 2, 5].every((t) => solves(R(t), R(found === "t;t" ? t : -t)));
  return countedByElimination(model) === found.length && found.every(([u, v]) => solves(u.toRational(), v.toRational()));
}

/** Quante soluzioni per k = value, dalla posizione della retta rispetto alla curva (massimo, minimo, distanza dal centro). */
function solutionsFor(model: ParameterModel, value: Surd): number {
  // Il valore che la quantità in x e y assume nel punto della curva più lontano o più vicino alla retta.
  const order =
    model.shape === "parabola"
      ? // x² − 2px ha il minimo in x = p: la retta la taglia in due punti se σk sta sopra il minimo.
        value.mul(Surd.from(model.sigma)).cmp(Surd.from(model.p ** 2 - 2 * model.p * model.p))
      : model.shape === "sumProduct"
        ? // Con la somma fissata il prodotto è massimo quando i due numeri sono uguali.
          Surd.from(model.m * model.m).cmp(value.add(Surd.from(model.c)))
        : // x ± y sulla circonferenza va da −√(2N) a √(2N): distanza dal centro contro raggio.
          Surd.from(2 * model.m2).cmp(value.mul(value));
  return order > 0 ? 2 : order === 0 ? 1 : 0;
}

function tolHolds(tol: TolModel, exercise: Exercise): boolean {
  const answer: AnswerSpec = exercise.answer;
  if (tol.kind === "count") return answer.kind === "choice" && answer.correct === foundOption(countFound(tol.model)).text && countHolds(tol.model);
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const { model } = tol;
  const set = answer.correct;
  const wanted = model.shape === "circle" ? 1 : model.ask === "two" ? 2 : 0;
  return probePoints(set).every((value) => (solutionsFor(model, value) === wanted) === inSet(set, value));
}

/** Per i test: le equazioni mostrate. */
export const shownSystem = (level: number, seed: number): [Relation, Relation] => shownRelations(buildModel(level, Rng.forExercise("V1.M07.A05.g1", level, seed)).shape);

export default defineGenerator({
  code: "V1.M07.A05.g1",
  skill: "V1.M07.A05",
  lesson: "V1.M07.L05",
  title: "Sistemi di secondo grado",
  levels: [1, 2, 3, 4],
  errors: [
    "CALC.SEGNO_TRASPORTO", "ALG.FORMULA_RISOLUTIVA", "ALG.QUADRATO_BINOMIO", "LOG.COPPIA_ORDINATA", "ALG.SOMMA_PRODOTTO",
    "ALG.RADICE_DEL_QUADRATO", "COND.SOLUZIONI_ESTRANEE", "ALG.INCOGNITA_AUSILIARIA", "ALG.ZERO_PER_X", "ALG.SISTEMA_TERMINI_NOTI", "ALG.DIVISIONE_PER_INCOGNITA", "CALC.MENO_POTENZA",
    "CALC.REGOLA_SEGNI", "CALC.PORTARE_FUORI", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.ESTREMI", "LOG.ALTRA_DOMANDA",
  ],
  limits: LIMITS,
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  // Verifica indipendente: ogni coppia rende vere le due equazioni come sono scritte nel testo (conti
  // esatti), le coppie sono in ordine di x crescente, e sono tutte: le x sono le soluzioni dell'equazione
  // che si ottiene eliminando la y (per la retta) o dell'equazione in t (simmetrici), contate con Δ.
  verify: (exercise) => {
    const { answer } = exercise;
    if (exercise.level === 4) return tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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
