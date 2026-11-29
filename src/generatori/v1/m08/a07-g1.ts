// V1.M08.A07.g1 — Funzioni elementari: la funzione lineare per due punti (risposta: espressione) e
// un'affermazione sulle proprietà di potenze, radici, 1/x e valore assoluto (risposta: vero o falso).
//
// Costruzione all'indietro. Per la retta: si sceglie prima f(x) = mx + q (m intero o frazione), poi
// due punti del grafico. Per le affermazioni: si sceglie prima se è vera o falsa, poi un'affermazione
// del catalogo della lezione V1.M08.L07 che lo è (dominio, immagine, parità, monotonia, biiettività,
// grafico di √(x²)).
//
// Livello 1: retta con m intero; affermazioni su x² + c, x³ + c, mx + q.
// Livello 2: retta con m frazione; xⁿ con n qualsiasi (immagine, parità, biiettività), √x + c, ∛x + c, |x| + c,
//            1/x + c e x⁻¹ + c, monotonia di 1/x.
// Livello 3: retta con m frazione e punti negativi; √(x²), x⁻¹ + c, ∛x + c, xⁿ + c.
//
// Errori tipici:
//   LOG.COPPIA_ORDINATA          m e q scambiati (retta qx + m); il grafico «passa per (q; 0)»;
//   ALG.COEFFICIENTE_INVERTITO   da Δx·m = Δy si scrive m = Δx/Δy;
//   CALC.SEGNO_TRASPORTO         q = f(a) + m·a invece di f(a) − m·a;
//   ALG.RADICE_DISPARI           potenza (o radice) dispari trattata come pari: immagine [c; +∞),
//                                funzione pari, non biiettiva;
//   COND.RADICE_PARI             √x definita anche per x < 0;
//   CALC.ESPONENTE_NEGATIVO      x⁻¹ letto −x (immagine ℝ);
//   ALG.RADICE_DEL_QUADRATO      √(x²) = x;
//   DISEQ.ESTREMI                immagine di |x| + c con l'estremo escluso;
//   DISEQ.VERSO_NON_INVERTITO    mx + q con m < 0 creduta crescente.
// Per le affermazioni il codice va su quelle a cui risponde il contrario chi fa quell'errore; le
// altre danno NON_CLASSIFICATO.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { abs, add, div, evaluate, mul, neg, num, pow, root, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { rationalAt } from "../../comuni/exact";
import { step } from "../../comuni/equations";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M08.A07.g1";
type Rng_ = GeneratorContext["rng"];
const x = sym("x");

/** Le affermazioni del catalogo. */
type Claim =
  /** Im(xⁿ + c) = [c; +∞) oppure ℝ. */
  | { readonly kind: "powerImage"; readonly n: number; readonly c: number; readonly all: boolean }
  /** xⁿ è pari / dispari. */
  | { readonly kind: "powerParity"; readonly n: number; readonly even: boolean }
  /** xⁿ è biiettiva da ℝ a ℝ. */
  | { readonly kind: "powerBijective"; readonly n: number }
  /** Il dominio di √x + c (o ∛x + c) è ℝ. */
  | { readonly kind: "rootDomain"; readonly cube: boolean; readonly c: number }
  /** Im(√x + c) (o ∛x + c) = [c; +∞). */
  | { readonly kind: "rootImage"; readonly cube: boolean; readonly c: number }
  /** Im(|x| + c) = [c; +∞) (o (c; +∞)). */
  | { readonly kind: "absImage"; readonly c: number; readonly open: boolean }
  /** Im(1/x + c) = ℝ \ {c}, oppure Im(x⁻¹ + c) = ℝ. */
  | { readonly kind: "reciprocalImage"; readonly c: number; readonly negativeExponent: boolean }
  /** k/x (k > 0) è strettamente decrescente in (0; +∞) oppure nel suo dominio. */
  | { readonly kind: "reciprocalMonotone"; readonly k: number; readonly whole: boolean }
  /** Il grafico di √(x²) + c coincide con quello di |x| + c (o con la retta y = x + c). */
  | { readonly kind: "sqrtSquare"; readonly asAbs: boolean; readonly c: number }
  /** Il grafico di mx + q passa per (0; q) (o per (q; 0)). */
  | { readonly kind: "lineIntercept"; readonly m: number; readonly q: number; readonly swapped: boolean }
  /** mx + q è strettamente crescente (o decrescente) in ℝ. */
  | { readonly kind: "lineMonotone"; readonly m: number; readonly q: number; readonly increasing: boolean };

type Model =
  | { readonly task: "line"; readonly m: Rational; readonly q: Rational; readonly a: number; readonly b: number }
  | { readonly task: "claim"; readonly claim: Claim; readonly truth: boolean };

// ───────────────────────────── teoria ─────────────────────────────

function truthOf(claim: Claim): boolean {
  switch (claim.kind) {
    case "powerImage":
      return claim.all === (claim.n % 2 === 1);
    case "powerParity":
      return claim.even === (claim.n % 2 === 0);
    case "powerBijective":
      return claim.n % 2 === 1;
    case "rootDomain":
      return claim.cube;
    case "rootImage":
      return !claim.cube;
    case "absImage":
      return !claim.open;
    case "reciprocalImage":
      return !claim.negativeExponent;
    case "reciprocalMonotone":
      return !claim.whole;
    case "sqrtSquare":
      return claim.asAbs;
    case "lineIntercept":
      return !claim.swapped;
    case "lineMonotone":
      return claim.increasing === claim.m > 0;
  }
}

function errorOf(claim: Claim): ErrorCode | null {
  switch (claim.kind) {
    case "powerImage":
    case "powerBijective":
      return claim.n % 2 === 1 ? "ALG.RADICE_DISPARI" : null;
    case "powerParity":
      return claim.n % 2 === 1 ? "ALG.RADICE_DISPARI" : null;
    case "rootDomain":
      return claim.cube ? null : "COND.RADICE_PARI";
    case "rootImage":
      return claim.cube ? "ALG.RADICE_DISPARI" : null;
    case "absImage":
      return claim.open ? "DISEQ.ESTREMI" : null;
    case "reciprocalImage":
      return claim.negativeExponent ? "CALC.ESPONENTE_NEGATIVO" : null;
    case "reciprocalMonotone":
      return null;
    case "sqrtSquare":
      return "ALG.RADICE_DEL_QUADRATO";
    case "lineIntercept":
      return claim.swapped ? "LOG.COPPIA_ORDINATA" : null;
    case "lineMonotone":
      return claim.m < 0 ? "DISEQ.VERSO_NON_INVERTITO" : null;
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const shift = (rng: Rng_): number => rng.intExcept(-6, 6, [0]);

/** Tutte le affermazioni del livello (le estrazioni dei numeri sono dentro ogni ramo). */
function claimOf(level: number, rng: Rng_): Claim {
  const even = (): number => rng.pick([2, 4, 6]);
  const odd = (): number => rng.pick([3, 5, 7]);
  const anyN = (): number => rng.pick([2, 3, 4, 5, 6, 7]);
  // m ≠ −1: con m = −1 il punto (q; 0) sta davvero sul grafico.
  const line = (): [number, number] => [rng.intExcept(-5, 5, [-1, 0]), rng.intExcept(-7, 7, [0])];
  if (level === 1) {
    switch (rng.pick(["powerImage", "powerParity", "lineIntercept", "lineMonotone"] as const)) {
      case "powerImage":
        return { kind: "powerImage", n: rng.pick([2, 3]), c: shift(rng), all: rng.bool() };
      case "powerParity":
        return { kind: "powerParity", n: rng.pick([2, 3]), even: rng.bool() };
      case "lineIntercept": {
        const [m, q] = line();
        return { kind: "lineIntercept", m, q, swapped: rng.bool() };
      }
      case "lineMonotone": {
        const [m, q] = line();
        return { kind: "lineMonotone", m, q, increasing: rng.bool() };
      }
    }
  }
  if (level === 2) {
    switch (rng.pick(["powerImage", "powerParity", "powerBijective", "rootImage", "rootDomain", "absImage", "reciprocalImage", "reciprocalMonotone"] as const)) {
      case "powerImage":
        return { kind: "powerImage", n: anyN(), c: shift(rng), all: rng.bool() };
      case "powerParity":
        return { kind: "powerParity", n: anyN(), even: rng.bool() };
      case "powerBijective":
        return { kind: "powerBijective", n: rng.bool() ? even() : odd() };
      case "rootImage":
        return { kind: "rootImage", cube: rng.bool(), c: shift(rng) };
      case "rootDomain":
        return { kind: "rootDomain", cube: rng.bool(), c: rng.int(-6, 6) };
      case "absImage":
        return { kind: "absImage", c: shift(rng), open: rng.bool() };
      case "reciprocalImage":
        return { kind: "reciprocalImage", c: shift(rng), negativeExponent: rng.bool() };
      case "reciprocalMonotone":
        return { kind: "reciprocalMonotone", k: rng.int(1, 6), whole: rng.bool() };
    }
  }
  switch (rng.pick(["sqrtSquare", "reciprocalImage", "rootImage", "powerImage", "powerBijective"] as const)) {
    case "sqrtSquare":
      return { kind: "sqrtSquare", asAbs: rng.bool(), c: rng.int(-6, 6) };
    case "reciprocalImage":
      return { kind: "reciprocalImage", c: shift(rng), negativeExponent: rng.bool() };
    case "rootImage":
      return { kind: "rootImage", cube: rng.bool(), c: shift(rng) };
    case "powerImage":
      return { kind: "powerImage", n: anyN(), c: shift(rng), all: rng.bool() };
    case "powerBijective":
      return { kind: "powerBijective", n: anyN() };
  }
}

function lineModel(level: number, rng: Rng_): Model {
  for (;;) {
    // m = p/r; i due punti hanno ascisse a e b multiple di r, così le ordinate sono intere.
    const r = level === 1 ? 1 : rng.pick([2, 3]);
    const p = rng.intExcept(-4, 4, [0]);
    if (r === 1 && Math.abs(p) === 1) continue;
    const m = Rational.of(p, r);
    if (!m.isInteger() && m.d !== BigInt(r)) continue;
    const q = Rational.of(rng.intExcept(-6, 6, [0]));
    const low = level === 3 ? -4 : 0;
    const steps = r === 1 ? [0, 1, 2, 3, 4, 5] : [0, 1, 2, 3];
    const [a, b] = rng.sample(steps.map((k) => (low + k) * r), 2).sort((u, v) => u - v) as [number, number];
    const model: Model = { task: "line", m, q, a, b };
    if (lineWrong(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

function buildModel(level: number, rng: Rng_): Model {
  if (rng.bool(0.4)) return lineModel(level, rng);
  const truth = rng.bool();
  for (;;) {
    const claim = claimOf(level, rng);
    if (truthOf(claim) === truth) return { task: "claim", claim, truth };
  }
}

// ───────────────────────────── la retta per due punti ─────────────────────────────

const lineExpr = (m: Rational, q: Rational): Expr => {
  const mx = m.eq(1) ? x : m.eq(-1) ? neg(x) : mul(num(m), x);
  const body = m.isInteger() || m.sign() > 0 ? mx : neg(mul(num(m.neg()), x));
  return q.isZero() ? body : q.sign() > 0 ? add(body, num(q)) : sub(body, num(q.neg()));
};
const valueAt = (model: Model & { task: "line" }, at: number): Rational => model.m.mul(at).add(model.q);

function lineWrong(model: Model & { task: "line" }) {
  const correct = lineExpr(model.m, model.q);
  const fa = valueAt(model, model.a);
  const dx = Rational.of(model.b - model.a);
  const dy = valueAt(model, model.b).sub(fa);
  const candidates = [
    { error: "LOG.COPPIA_ORDINATA" as const, value: lineExpr(model.q, model.m) },
    dy.isZero() ? null : (() => {
      const inverted = dx.div(dy);
      return { error: "ALG.COEFFICIENTE_INVERTITO" as const, value: lineExpr(inverted, fa.sub(inverted.mul(model.a))) };
    })(),
    model.a === 0 ? null : { error: "CALC.SEGNO_TRASPORTO" as const, value: lineExpr(model.m, fa.add(model.m.mul(model.a))) },
  ];
  return distinctWrongExpressions(correct, candidates);
}

function lineDraft(model: Model & { task: "line" }): ExerciseDraft {
  const { a, b, m, q } = model;
  const fa = valueAt(model, a);
  const fb = valueAt(model, b);
  const l = (value: Rational): string => toLatex(num(value));
  const steps: SolutionStep[] = [
    step(`**Il coefficiente angolare.** Da $x = ${a}$ a $x = ${b}$ la $x$ aumenta di $${b - a}$ e $f(x)$ cambia di $${l(fb)} - ${fa.sign() < 0 ? `(${l(fa)})` : l(fa)} = ${l(fb.sub(fa))}$. Ogni unità di $x$ porta $m$ in più, quindi $${b - a}m = ${l(fb.sub(fa))}$ e $m = ${l(m)}$.`),
    step(`**L'ordinata all'origine.** $f(${a}) = ${l(m)} \\cdot ${a < 0 ? `(${a})` : a} + q = ${l(fa)}$: porta il primo termine dall'altra parte, cambiando segno, e viene $q = ${l(q)}$.`),
    step(`**Risultato.** $f(x) = ${toLatex(lineExpr(m, q))}$. Controllo: $f(${b}) = ${l(fb)}$.`),
  ];
  return {
    prompt: `Trova la funzione lineare $f(x) = mx + q$ con $f(${a}) = ${l(fa)}$ e $f(${b}) = ${l(fb)}$.`,
    answer: { kind: "expression", correct: lineExpr(m, q), wrong: lineWrong(model) },
    steps,
    hints: [
      "Una funzione lineare cambia sempre della stessa quantità $m$ per ogni unità di $x$: quanto cambia $f$ tra i due punti, e di quante unità cambia $x$?",
      "Dividi la variazione di $f(x)$ per la variazione di $x$: è $m$. Poi ricava $q$ sostituendo uno dei due punti.",
    ],
  };
}

// ───────────────────────────── le affermazioni ─────────────────────────────

const plusC = (body: Expr, c: number): Expr => (c === 0 ? body : c > 0 ? add(body, num(c)) : sub(body, num(-c)));
const ray = (c: number, open = false): string => `${open ? "\\left(" : "\\left["}${c}; +\\infty\\right)`;

/** La funzione dell'affermazione (per la verifica) e il testo. */
function claimParts(claim: Claim): { f: Expr; text: string; reason: string } {
  switch (claim.kind) {
    case "powerImage": {
      const f = plusC(pow(x, claim.n), claim.c);
      const reason = claim.n % 2 === 0
        ? `Con $n = ${claim.n}$ pari, $x^{${claim.n}}$ prende tutti i valori maggiori o uguali a $0$: $f$ prende quelli maggiori o uguali a $${claim.c}$, quindi $\\operatorname{Im} f = ${ray(claim.c)}$.`
        : `Con $n = ${claim.n}$ dispari, $x^{${claim.n}}$ ha lo stesso segno della base e prende tutti i valori reali: $\\operatorname{Im} f = \\mathbb{R}$.`;
      return { f, text: `Sia $f(x) = ${toLatex(f)}$. L'affermazione $\\operatorname{Im} f = ${claim.all ? "\\mathbb{R}" : ray(claim.c)}$ è vera o falsa?`, reason };
    }
    case "powerParity": {
      const f = pow(x, claim.n);
      const reason = claim.n % 2 === 0 ? `$(-x)^{${claim.n}} = x^{${claim.n}}$: esponente pari, funzione pari.` : `$(-x)^{${claim.n}} = -x^{${claim.n}}$: esponente dispari, funzione dispari.`;
      return { f, text: `L'affermazione «$f(x) = ${toLatex(f)}$ è una funzione ${claim.even ? "pari" : "dispari"}» è vera o falsa?`, reason };
    }
    case "powerBijective": {
      const f = pow(x, claim.n);
      const reason = claim.n % 2 === 1
        ? `Con $n = ${claim.n}$ dispari, $x^{${claim.n}}$ è strettamente crescente (iniettiva) e ha immagine $\\mathbb{R}$ (suriettiva): è biiettiva.`
        : `Con $n = ${claim.n}$ pari, $(-1)^{${claim.n}} = 1^{${claim.n}}$ (non iniettiva) e i negativi non sono raggiunti (non suriettiva).`;
      return { f, text: `L'affermazione «$f(x) = ${toLatex(f)}$ è biiettiva da $\\mathbb{R}$ a $\\mathbb{R}$» è vera o falsa?`, reason };
    }
    case "rootDomain": {
      const f = plusC(claim.cube ? root(3, x) : sqrt(x), claim.c);
      const reason = claim.cube ? "La radice cubica ha indice dispari: $\\sqrt[3]{-8} = -2$, è definita per ogni $x$ reale." : "La radice quadrata ha indice pari: esiste solo per $x \\ge 0$, e il dominio è $[0;\\ +\\infty)$.";
      return { f, text: `L'affermazione «il dominio di $f(x) = ${toLatex(f)}$ è $\\mathbb{R}$» è vera o falsa?`, reason };
    }
    case "rootImage": {
      const f = plusC(claim.cube ? root(3, x) : sqrt(x), claim.c);
      const reason = claim.cube
        ? "La radice cubica prende tutti i valori reali, anche i negativi ($\\sqrt[3]{-8} = -2$): $\\operatorname{Im} f = \\mathbb{R}$."
        : `La radice quadrata prende tutti i valori maggiori o uguali a $0$ (il valore $0$ in $x = 0$): $\\operatorname{Im} f = ${ray(claim.c)}$.`;
      return { f, text: `Sia $f(x) = ${toLatex(f)}$. L'affermazione $\\operatorname{Im} f = ${ray(claim.c)}$ è vera o falsa?`, reason };
    }
    case "absImage": {
      const f = plusC(abs(x), claim.c);
      const reason = `$|x|$ prende tutti i valori maggiori o uguali a $0$, e il valore $0$ in $x = 0$: $\\operatorname{Im} f = ${ray(claim.c)}$, con l'estremo $${claim.c} = f(0)$ raggiunto.`;
      return { f, text: `Sia $f(x) = ${toLatex(f)}$. L'affermazione $\\operatorname{Im} f = ${ray(claim.c, claim.open)}$ è vera o falsa?`, reason };
    }
    case "reciprocalImage": {
      const f = plusC(claim.negativeExponent ? pow(x, -1) : div(1, x), claim.c);
      const reason = `${claim.negativeExponent ? "$x^{-1}$ è il reciproco $\\dfrac{1}{x}$, non $-x$. " : ""}$\\dfrac{1}{x}$ prende tutti i valori diversi da $0$: $\\operatorname{Im} f = \\mathbb{R} \\setminus \\{${claim.c}\\}$.`;
      return { f, text: `Sia $f(x) = ${toLatex(f)}$. L'affermazione $\\operatorname{Im} f = ${claim.negativeExponent ? "\\mathbb{R}" : `\\mathbb{R} \\setminus \\{${claim.c}\\}`}$ è vera o falsa?`, reason };
    }
    case "reciprocalMonotone": {
      const f = div(claim.k, x);
      const k = claim.k;
      const reason = claim.whole
        ? `$f$ è strettamente decrescente in $(-\\infty;\\ 0)$ e in $(0;\\ +\\infty)$, come $\\dfrac{1}{x}$, ma non nel dominio: $-1 < 1$ e $f(-1) = ${-k} < ${k} = f(1)$.`
        : `Se $0 < x_1 < x_2$, allora $\\dfrac{1}{x_1} > \\dfrac{1}{x_2}$, e moltiplicando per $${k} > 0$ il verso resta: in $(0;\\ +\\infty)$ $f$ è strettamente decrescente.`;
      return { f, text: `L'affermazione «$f(x) = ${toLatex(f)}$ è strettamente decrescente ${claim.whole ? "nel suo dominio" : "in $(0;\\ +\\infty)$"}» è vera o falsa?`, reason };
    }
    case "sqrtSquare": {
      const f = plusC(sqrt(pow(x, 2)), claim.c);
      const reason = `$\\sqrt{x^2} = |x|$: con $x = -3$ vale $\\sqrt{9} = 3$, non $-3$. Il grafico di $f$ è quello di $${toLatex(plusC(abs(x), claim.c))}$, non la retta $y = ${toLatex(plusC(x, claim.c))}$.`;
      return { f, text: `L'affermazione «il grafico di $f(x) = ${toLatex(f)}$ coincide con ${claim.asAbs ? `quello di $y = ${toLatex(plusC(abs(x), claim.c))}$` : `la retta $y = ${toLatex(plusC(x, claim.c))}$`}» è vera o falsa?`, reason };
    }
    case "lineIntercept": {
      const f = lineExpr(Rational.of(claim.m), Rational.of(claim.q));
      const reason = `$f(0) = ${claim.q}$: il grafico passa per $(0;\\ ${claim.q})$. Nel punto prima viene la $x$, poi $f(x)$.`;
      const point = claim.swapped ? `(${claim.q};\\ 0)` : `(0;\\ ${claim.q})`;
      return { f, text: `L'affermazione «il grafico di $f(x) = ${toLatex(f)}$ passa per $${point}$» è vera o falsa?`, reason };
    }
    case "lineMonotone": {
      const f = lineExpr(Rational.of(claim.m), Rational.of(claim.q));
      const reason = claim.m > 0 ? `$m = ${claim.m} > 0$: la retta sale, $f$ è strettamente crescente.` : `$m = ${claim.m} < 0$: moltiplicando $x_1 < x_2$ per $${claim.m}$ il verso si inverte, la retta scende e $f$ è strettamente decrescente.`;
      return { f, text: `L'affermazione «$f(x) = ${toLatex(f)}$ è strettamente ${claim.increasing ? "crescente" : "decrescente"} in $\\mathbb{R}$» è vera o falsa?`, reason };
    }
  }
}

function claimDraft(model: Model & { task: "claim" }): ExerciseDraft {
  const { text, reason } = claimParts(model.claim);
  const error = errorOf(model.claim);
  return {
    prompt: text,
    answer: error ? { kind: "truefalse", correct: model.truth, error } : { kind: "truefalse", correct: model.truth },
    steps: [{ text: reason }, { text: `Quindi l'affermazione è ${model.truth ? "vera" : "falsa"}.` }],
    hints: [
      "È una delle funzioni elementari della lezione: quali sono il suo dominio, la sua immagine, la sua parità, la sua monotonia?",
      "Prova con qualche numero, anche negativo: per esempio $x = -2$, $x = 0$, $x = 2$. Se la funzione ha un $+c$, sposta tutti i valori di $c$.",
    ],
  };
}

const draftOf = (model: Model): ExerciseDraft => (model.task === "line" ? lineDraft(model) : claimDraft(model));

// ───────────────────────────── verifica indipendente ─────────────────────────────

const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9;

/** La verità ricontrollata con i valori della funzione del testo in una griglia fitta. */
function sampledTruth(claim: Claim): boolean {
  const { f } = claimParts(claim);
  const xs: number[] = [];
  for (let k = -160; k <= 160; k++) xs.push(k / 8);
  xs.push(-1000, 1000);
  const at = (v: number): number => evaluate(f, { x: v });
  const values = xs.map(at);
  const defined = values.filter((v) => !Number.isNaN(v));
  const min = Math.min(...defined);
  const reaches = (v: number): boolean => defined.some((value) => close(value, v));
  const unbounded = defined.some((v) => v < -500) && defined.some((v) => v > 500);
  switch (claim.kind) {
    case "powerImage":
      return claim.all ? unbounded : close(min, claim.c) && !defined.some((v) => v < claim.c - 1e-9);
    case "rootImage":
    case "absImage":
      return claim.kind === "absImage" && claim.open ? defined.every((v) => v > claim.c + 1e-9) : close(min, claim.c) && !unbounded;
    case "powerParity":
      return xs.every((v) => close(at(-v), claim.even ? at(v) : -at(v)));
    case "powerBijective":
      return unbounded && values.every((v, i) => i === 0 || i >= values.length - 2 || v > (values[i - 1] as number));
    case "rootDomain":
      return values.every((v) => !Number.isNaN(v));
    case "reciprocalImage":
      return claim.negativeExponent ? unbounded && reaches(claim.c) : !reaches(claim.c) && defined.some((v) => Math.abs(v - claim.c) < 0.2);
    case "reciprocalMonotone": {
      const points = xs.filter((v) => v !== 0 && (claim.whole || v > 0) && Math.abs(v) < 500);
      return points.every((v, i) => i === 0 || at(v) < at(points[i - 1] as number));
    }
    case "sqrtSquare":
      return xs.every((v) => close(at(v), (claim.asAbs ? Math.abs(v) : v) + claim.c));
    case "lineIntercept":
      return claim.swapped ? close(at(claim.q), 0) : close(at(0), claim.q);
    case "lineMonotone":
      return values.slice(0, -2).every((v, i) => i === 0 || (claim.increasing ? v > (values[i - 1] as number) : v < (values[i - 1] as number)));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A07",
  lesson: "V1.M08.L07",
  title: "Funzioni elementari",
  levels: [1, 2, 3],
  errors: [
    "LOG.COPPIA_ORDINATA", "ALG.COEFFICIENTE_INVERTITO", "CALC.SEGNO_TRASPORTO", "ALG.RADICE_DISPARI", "COND.RADICE_PARI", "CALC.ESPONENTE_NEGATIVO",
    "ALG.RADICE_DEL_QUADRATO", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO",
  ],
  limits: { maxInteger: 100, maxDenominator: 16 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify(exercise: Exercise) {
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const { answer } = exercise;
    if (model.task === "claim") return answer.kind === "truefalse" && answer.correct === model.truth && sampledTruth(model.claim) === model.truth;
    // La retta della risposta passa per i due punti del testo.
    if (answer.kind !== "expression") return false;
    return [model.a, model.b].every((v) => {
      const value = rationalAt(answer.correct, "x", Rational.of(v));
      return value !== null && value.eq(valueAt(model, v));
    });
  },
});
