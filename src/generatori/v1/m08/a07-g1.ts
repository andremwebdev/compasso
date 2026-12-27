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
// Livello 4 «TOL», a cinque opzioni:
//   - quale funzione ha due proprietà insieme (pari con una certa immagine; crescente e biiettiva; dispari e definita
//     in tutto ℝ): ogni sbagliata ne ha una sola;
//   - quale catena di disuguaglianze tra x³, x², √x e 1/x è vera per 0 < x < 1 (o x > 1, o −1 < x < 0);
//   - quale affermazione è vera, tra cinque del catalogo su funzioni diverse.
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
// Solo al livello 4:
//   DISEQ.BASE_MINORE_DI_UNO     l'ordine delle potenze con x > 1 usato per 0 < x < 1 (o il contrario);
//   CALC.PROPRIETA_POTENZE       le due potenze scambiate, il resto giusto;
//   CALC.ESPONENTE_FRAZIONARIO   la radice creduta minore di x per 0 < x < 1, maggiore per x > 1;
//   CALC.CONFRONTO_NUMERI        numeri negativi confrontati come se fossero positivi;
//   CALC.MENO_POTENZA            x² con x negativo creduto negativo;
//   ALG.VALORE_ASSOLUTO_CASO, LOG.DA_UN_ESEMPIO  di |x|, x² o 1/x si guarda solo la parte x > 0;
//   LOG.NEGAZIONE_PER_OGNI       non pari, quindi dispari;
//   COND.DENOMINATORE            1/x creduta definita anche in 0.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { abs, add, div, evaluate, mul, neg, num, pow, root, sqrt, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { rationalAt } from "../../comuni/exact";
import { step } from "../../comuni/equations";
import { tolWrongs, type TolOption } from "../../comuni/tol";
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
  /** −k/x (k > 0) è strettamente crescente (o decrescente) in (0; +∞): solo al livello 4. */
  | { readonly kind: "negativeReciprocal"; readonly k: number; readonly increasing: boolean }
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
    case "negativeReciprocal":
      return claim.increasing;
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
    case "negativeReciprocal":
      return "DISEQ.VERSO_NON_INVERTITO";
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
    { error: "LOG.COPPIA_ORDINATA" as const, value: lineExpr(model.q, model.m), note: "In $y = mx + q$ il numero che **moltiplica** la $x$ è la pendenza $m$; quello da solo è $q$, l'altezza a cui la retta incontra l'asse $y$. Qui i due numeri sono scambiati." },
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
    case "negativeReciprocal": {
      const f = neg(div(claim.k, x));
      const reason = `Se $0 < x_1 < x_2$, allora $\\dfrac{1}{x_1} > \\dfrac{1}{x_2}$, e moltiplicando per $${-claim.k}$, negativo, il verso si inverte: in $(0;\\ +\\infty)$ $f$ è strettamente crescente.`;
      return { f, text: `L'affermazione «$f(x) = ${toLatex(f)}$ è strettamente ${claim.increasing ? "crescente" : "decrescente"} in $(0;\\ +\\infty)$» è vera o falsa?`, reason };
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
    case "negativeReciprocal": {
      const points = xs.filter((v) => v > 0 && v < 500);
      return points.every((v, i) => i === 0 || at(v) > at(points[i - 1] as number) === claim.increasing);
    }
    case "sqrtSquare":
      return xs.every((v) => close(at(v), (claim.asAbs ? Math.abs(v) : v) + claim.c));
    case "lineIntercept":
      return claim.swapped ? close(at(claim.q), 0) : close(at(0), claim.q);
    case "lineMonotone":
      return values.slice(0, -2).every((v, i) => i === 0 || (claim.increasing ? v > (values[i - 1] as number) : v < (values[i - 1] as number)));
  }
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Le due proprietà chieste. */
type Property =
  /** Pari, con immagine [c; +∞) (up) oppure (−∞; c]. */
  | { readonly kind: "evenImage"; readonly c: number; readonly up: boolean }
  /** Strettamente crescente in ℝ e con immagine ℝ. */
  | { readonly kind: "growing" }
  /** Definita per ogni x reale e dispari. */
  | { readonly kind: "oddEverywhere" };

/** Una funzione tra le opzioni, con il motivo (che segue i due punti nella soluzione). */
interface Candidate {
  readonly f: Expr;
  readonly reason: string;
}

interface SlippedCandidate extends Candidate {
  readonly error: ErrorCode;
}

/** Una delle quattro funzioni di una catena: x elevata a un numero. */
type ChainItem = { readonly kind: "power"; readonly n: number } | { readonly kind: "root"; readonly index: 2 | 3 } | { readonly kind: "reciprocal" };
type Region = "unit" | "big" | "negative";

type TolModel =
  | { readonly kind: "which"; readonly property: Property; readonly right: Candidate; readonly wrong: readonly SlippedCandidate[] }
  | { readonly kind: "chain"; readonly region: Region; readonly items: readonly ChainItem[] }
  | { readonly kind: "catalog"; readonly right: Claim; readonly wrong: readonly { readonly error: ErrorCode; readonly claim: Claim }[] };

type WhichModel = Extract<TolModel, { kind: "which" }>;
type ChainModel = Extract<TolModel, { kind: "chain" }>;
type CatalogModel = Extract<TolModel, { kind: "catalog" }>;

function buildLevel4(rng: Rng_): TolModel {
  switch (rng.pick(["which", "which", "which", "chain", "chain", "catalog", "catalog"] as const)) {
    case "which":
      return drawWhich(rng);
    case "chain":
      return drawChain(rng);
    case "catalog":
      return drawCatalog(rng);
  }
}

// — Quale funzione ha tutte e due le proprietà —

const EVEN = [2, 4, 6] as const;
const ODD = [3, 5, 7] as const;
/** c − e, scritta come sul quaderno: 3 − x², e −x² − 3 se c è negativo. */
const minusFrom = (c: number, body: Expr): Expr => (c > 0 ? sub(num(c), body) : c === 0 ? neg(body) : sub(neg(body), num(-c)));

function drawWhich(rng: Rng_): WhichModel {
  const kind = rng.pick(["evenImage", "evenImage", "growing", "growing", "oddEverywhere"] as const);
  const c = rng.intExcept(-6, 6, [0]);
  const even = rng.pick(EVEN);
  const odd = rng.pick(ODD);
  const m = rng.int(2, 5);
  const constant = (): number => rng.intExcept(-6, 6, [0]);
  let property: Property;
  let rights: readonly Candidate[];
  let wrongs: readonly SlippedCandidate[];
  switch (kind) {
    case "evenImage": {
      const up = rng.bool(0.6);
      property = { kind, c, up };
      // La stessa funzione di base con ±, più il numero c.
      const make = (body: Expr, value = c): Expr => (up ? plusC(body, value) : minusFrom(value, body));
      const [least, side] = up ? ["minimo", "in su"] : ["massimo", "in giù"];
      const range = up ? ray(c) : `\\left(-\\infty; ${c}\\right]`;
      rights = [
        { f: make(pow(x, even)), reason: `esponente pari, quindi è pari; il valore ${least} è $${c}$, in $x = 0$, e da lì va ${side} senza limiti` },
        { f: make(abs(x)), reason: `$|-x| = |x|$, quindi è pari; il valore ${least} è $${c}$, in $x = 0$, e da lì va ${side} senza limiti` },
        { f: make(sqrt(pow(x, 2))), reason: `$\\sqrt{x^2} = |x|$, quindi è pari, e la sua immagine è $${range}$` },
      ];
      wrongs = [
        { error: "ALG.RADICE_DISPARI", f: make(pow(x, odd)), reason: "l'esponente è dispari: l'immagine è $\\mathbb{R}$, e la funzione non è pari" },
        { error: "COND.RADICE_PARI", f: make(sqrt(x)), reason: "l'immagine è quella giusta, ma il dominio $[0;\\ +\\infty)$ non è simmetrico: non è pari" },
        { error: "DISEQ.VERSO_NON_INVERTITO", f: up ? minusFrom(c, pow(x, even)) : plusC(pow(x, even), c), reason: `è pari, ma $${c}$ è il valore ${up ? "massimo" : "minimo"}: l'immagine sta dall'altra parte` },
        { error: "CALC.SEGNO_TRASPORTO", f: make(rng.bool() ? pow(x, even) : abs(x), 0 - c), reason: `è pari, ma in $x = 0$ vale $${-c}$, non $${c}$` },
        { error: "LOG.COPPIA_ORDINATA", f: up ? pow(plusC(x, c), 2) : neg(pow(plusC(x, c), 2)), reason: `il numero $${c}$ è sommato alla $x$, non al valore: il vertice è in $x = ${-c}$, e la funzione non è pari` },
      ];
      break;
    }
    case "growing": {
      property = { kind };
      const [q1, q2, q3, q4, q5, q6] = [constant(), constant(), constant(), constant(), constant(), constant()];
      rights = [
        { f: plusC(pow(x, odd), q1), reason: "una potenza con esponente dispari sale sempre e prende tutti i valori reali; il numero sommato sposta solo il grafico" },
        { f: plusC(root(3, x), q1), reason: "la radice cubica esiste per ogni $x$, sale sempre e prende tutti i valori reali" },
        { f: lineExpr(Rational.of(1, m), Rational.of(q1)), reason: `è una retta con coefficiente angolare $\\frac{1}{${m}} > 0$` },
      ];
      wrongs = [
        { error: "ALG.RADICE_DEL_QUADRATO", f: plusC(sqrt(pow(x, 2)), q2), reason: "$\\sqrt{x^2} = |x|$, non $x$: per $x < 0$ il grafico scende" },
        { error: "ALG.VALORE_ASSOLUTO_CASO", f: plusC(abs(x), q3), reason: "sale solo per $x \\ge 0$; per $x < 0$ scende" },
        { error: "COND.RADICE_PARI", f: plusC(sqrt(x), q4), reason: "sale, ma esiste solo per $x \\ge 0$" },
        { error: "DISEQ.VERSO_NON_INVERTITO", f: rng.bool() ? minusFrom(q5, pow(x, rng.pick(ODD))) : lineExpr(Rational.of(-m), Rational.of(q5)), reason: "il segno meno inverte il verso: è strettamente decrescente" },
        { error: "LOG.DA_UN_ESEMPIO", f: rng.bool() ? plusC(pow(x, even), q6) : plusC(neg(div(1, x)), q6), reason: "sale in un pezzo soltanto (o in ognuno dei due pezzi), non in tutto $\\mathbb{R}$" },
      ];
      break;
    }
    case "oddEverywhere": {
      property = { kind };
      const k = rng.int(1, 6);
      rights = [
        { f: rng.bool() ? pow(x, odd) : neg(pow(x, odd)), reason: "esponente dispari: $f(-x) = -f(x)$, e il dominio è $\\mathbb{R}$" },
        { f: rng.bool() ? root(3, x) : neg(root(3, x)), reason: "la radice cubica esiste per ogni $x$, e $\\sqrt[3]{-x} = -\\sqrt[3]{x}$" },
        { f: lineExpr(Rational.of(rng.sign() * m), Rational.ZERO), reason: "è una retta per l'origine: $f(-x) = -f(x)$, e il dominio è $\\mathbb{R}$" },
      ];
      wrongs = [
        { error: "LOG.NEGAZIONE_PER_OGNI", f: plusC(rng.pick([pow(x, rng.pick(ODD)), root(3, x), mul(rng.int(2, 5), x)]), c), reason: `non è pari, ma nemmeno dispari: in $x = 0$ vale $${c}$, e una funzione dispari definita in $0$ lì vale $0$` },
        { error: "COND.DENOMINATORE", f: div(k, x), reason: "è dispari, ma non esiste in $x = 0$" },
        { error: "COND.RADICE_PARI", f: sqrt(x), reason: "esiste solo per $x \\ge 0$: il dominio non è simmetrico" },
        { error: "ALG.RADICE_DEL_QUADRATO", f: sqrt(pow(x, 2)), reason: "$\\sqrt{x^2} = |x|$, che è pari" },
        { error: "CALC.MENO_POTENZA", f: rng.bool() ? neg(pow(x, even)) : pow(x, even), reason: "l'esponente è pari: $(-x)^n = x^n$, la funzione è pari" },
      ];
      break;
    }
  }
  return { kind: "which", property, right: rng.pick(rights), wrong: rng.sample(wrongs, TOL_WRONG) };
}

function propertyText(property: Property): string {
  switch (property.kind) {
    case "evenImage":
      return `è pari e ha come immagine $${property.up ? ray(property.c) : `\\left(-\\infty; ${property.c}\\right]`}$`;
    case "growing":
      return "è strettamente crescente in $\\mathbb{R}$ e ha come immagine $\\mathbb{R}$";
    case "oddEverywhere":
      return "è dispari e definita per ogni $x$ reale";
  }
}

const functionText = (f: Expr): string => `$f(x) = ${toLatex(f)}$`;

/** Le due proprietà controllate sui valori della funzione, in tanti punti. */
function hasProperty(property: Property, f: Expr): boolean {
  const xs: number[] = [];
  for (let k = -80; k <= 80; k++) xs.push(k / 8);
  const at = (v: number): number => evaluate(f, { x: v });
  const values = xs.map(at);
  const everywhere = values.every((v) => Number.isFinite(v));
  const [low, high] = [at(-1e9), at(1e9)];
  switch (property.kind) {
    case "evenImage": {
      const { c, up } = property;
      if (!everywhere || !xs.every((v) => close(at(v), at(-v)))) return false;
      return up ? close(Math.min(...values), c) && high > 500 : close(Math.max(...values), c) && high < -500;
    }
    case "growing":
      return everywhere && values.every((v, i) => i === 0 || v > (values[i - 1] as number)) && low < -500 && high > 500;
    case "oddEverywhere":
      return everywhere && xs.every((v) => close(at(-v), -at(v)));
  }
}

function whichDraft({ property, right, wrong }: WhichModel): ExerciseDraft {
  return {
    prompt: `Quale delle seguenti funzioni ${propertyText(property)}?`,
    answer: { kind: "choice", correct: functionText(right.f), wrong: wrong.map(({ error, f }) => ({ error, value: functionText(f) })) },
    steps: [
      { text: `**Quella giusta** è ${functionText(right.f)}: ${right.reason}.` },
      { text: `**Le altre** hanno al più una delle due proprietà.\n\n${wrong.map(({ f, reason }) => `- ${functionText(f)}: ${reason}.`).join("\n")}` },
    ],
    hints: [
      "Le proprietà sono **due** e devono valere insieme: controlla prima la più facile e scarta.",
      property.kind === "evenImage" ? "Per l'immagine guarda il valore in $x = 0$ e da che parte vanno gli altri valori." : "Prova con numeri negativi e con $0$: la funzione esiste? Che valori dà?",
    ],
  };
}

// — Una catena di disuguaglianze —

function drawChain(rng: Rng_): ChainModel {
  const region = rng.pick(["unit", "unit", "unit", "big", "negative", "negative"] as const);
  if (region === "negative") {
    // La potenza pari ha l'esponente più piccolo: così chi la crede negativa cambia posto.
    const [even, odd] = rng.pick([[2, 3], [2, 5], [2, 7], [4, 5], [4, 7], [6, 7]] as const);
    return { kind: "chain", region, items: [{ kind: "reciprocal" }, { kind: "root", index: 3 }, { kind: "power", n: odd }, { kind: "power", n: even }] };
  }
  const [m, n] = rng.sample([1, 2, 3, 4, 5, 6], 2).sort((a, b) => a - b) as [number, number];
  return { kind: "chain", region, items: [{ kind: "reciprocal" }, { kind: "root", index: rng.pick([2, 3] as const) }, { kind: "power", n: m }, { kind: "power", n }] };
}

const itemExpr = (item: ChainItem): Expr => (item.kind === "power" ? (item.n === 1 ? x : pow(x, item.n)) : item.kind === "root" ? root(item.index, x) : div(1, x));
/** Un numero nella regione: basta uno, perché l'ordine lì non cambia (lo controlla la verifica su molti). */
const REGION_SAMPLE: Readonly<Record<Region, number>> = { unit: 0.3, big: 3, negative: -0.3 };
const REGION_TEXT: Readonly<Record<Region, string>> = { unit: "0 < x < 1", big: "x > 1", negative: "-1 < x < 0" };

const valueOf = (item: ChainItem, v: number): number => evaluate(itemExpr(item), { x: v });

/** Le funzioni in ordine crescente secondo i valori dati. */
function chainOption(items: readonly ChainItem[], values: readonly number[]): TolOption {
  const order = items.map((_, i) => i).sort((i, j) => (values[i] as number) - (values[j] as number));
  const text = `$${order.map((i) => toLatex(itemExpr(items[i] as ChainItem)).replace(/\\frac/, "\\dfrac")).join(" < ")}$`;
  return { text, key: order.join("") };
}

function chainAnswer({ region, items }: ChainModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const v = REGION_SAMPLE[region];
  const values = items.map((item) => valueOf(item, v));
  const [reciprocal, rootValue, first, second] = values as [number, number, number, number];
  const slip = (error: ErrorCode, changed: readonly number[]): TolOption & { readonly error: ErrorCode } => ({ ...chainOption(items, changed), error });
  const correct = chainOption(items, values);
  const slips = region === "negative"
    ? [
        slip("CALC.CONFRONTO_NUMERI", values.map(Math.abs)),
        slip("CALC.MENO_POTENZA", [reciprocal, rootValue, first, -second]),
        // 1/x letto −x: positivo, e più grande di x².
        slip("CALC.ESPONENTE_NEGATIVO", [-v, rootValue, first, second]),
        slip("CALC.ESPONENTE_FRAZIONARIO", [reciprocal, first, rootValue, second]),
      ]
    : [
        slip("DISEQ.BASE_MINORE_DI_UNO", values.map((value) => -value)),
        // 1/x letto −x per 0 < x < 1; per x > 1 il reciproco creduto più grande.
        region === "unit" ? slip("CALC.ESPONENTE_NEGATIVO", [-v, rootValue, first, second]) : slip("CALC.CONFRONTO_NUMERI", [second + 1, rootValue, first, second]),
        slip("CALC.ESPONENTE_FRAZIONARIO", [reciprocal, first, rootValue, second]),
        slip("CALC.PROPRIETA_POTENZE", [reciprocal, rootValue, second, first]),
      ];
  return { correct, wrong: tolWrongs(correct, slips) };
}

function chainDraft(model: ChainModel): ExerciseDraft {
  const { region, items } = model;
  const { correct, wrong } = chainAnswer(model);
  const [, rootItem, first, second] = items as readonly [ChainItem, ChainItem, ChainItem, ChainItem];
  const l = (item: ChainItem): string => toLatex(itemExpr(item));
  const index = rootItem.kind === "root" ? rootItem.index : 2;
  // Un numero comodo: la radice viene esatta.
  const base = index === 2 ? 4 : 8;
  const sample = region === "big" ? `${base}` : `${region === "negative" ? "-" : ""}\\frac{1}{${base}}`;
  const rootOf = region === "big" ? "2" : `${region === "negative" ? "-" : ""}\\frac{1}{2}`;
  const reciprocalOf = region === "big" ? `\\frac{1}{${base}}` : `${region === "negative" ? "-" : ""}${base}`;
  const steps: SolutionStep[] = region === "negative"
    ? [
        step(`**Il segno.** Con $x$ negativo $${l(second)}$ è l'unica positiva (esponente pari), quindi è la **maggiore**. Le altre tre sono negative.`),
        step(`**Le tre negative.** Tra $0$ e $1$, in valore assoluto, più alto è l'esponente più il numero è piccolo; la radice lo ingrandisce e il reciproco supera $1$. Con i numeri negativi l'ordine si **rovescia**: $\\frac{1}{x}$ è la minore, poi $${l(rootItem)}$, poi $${l(first)}$.`),
      ]
    : region === "unit"
      ? [
          step(`**Le potenze.** Tra $0$ e $1$ moltiplicare per $x$ rimpicciolisce: più alto è l'esponente, più il numero è piccolo. Quindi $${l(second)} < ${l(first)}$.`),
          step(`**Radice e reciproco.** La radice fa il contrario della potenza: $${l(rootItem)} > x$. Il reciproco di un numero minore di $1$ è maggiore di $1$: $\\frac{1}{x}$ è la più grande.`),
        ]
      : [
          step(`**Le potenze.** Oltre $1$ moltiplicare per $x$ ingrandisce: più alto è l'esponente, più il numero è grande. Quindi $${l(first)} < ${l(second)}$.`),
          step(`**Radice e reciproco.** La radice rimpicciolisce ma resta sopra $1$: $1 < ${l(rootItem)} < x$. Il reciproco è minore di $1$: è la più piccola.`),
        ];
  return {
    prompt: `Sia $${REGION_TEXT[region]}$. Quale catena di disuguaglianze è **vera**?`,
    answer: { kind: "choice", correct: correct.text, wrong },
    steps: [
      ...steps,
      step(`**Controllo con un numero.** Con $x = ${sample}$: $${l(rootItem)} = ${rootOf}$ e $\\frac{1}{x} = ${reciprocalOf}$. L'ordine è:`, correct.text.slice(1, -1)),
    ],
    hints: [
      "Pensa ai grafici di queste funzioni nell'intervallo dato: quale sta più in alto?",
      region === "negative" ? "Prima guarda i segni. Poi ricorda che tra due numeri negativi il maggiore è quello più vicino a $0$." : "Se non ricordi l'ordine, prova con un numero comodo dell'intervallo, di cui sai calcolare la radice.",
    ],
  };
}

// — Cinque affermazioni del catalogo —

function drawCatalog(rng: Rng_): CatalogModel {
  const anyOdd = (): number => rng.pick(ODD);
  const wrong: readonly { readonly error: ErrorCode; readonly claim: Claim }[] = [
    { error: "ALG.RADICE_DISPARI", claim: rng.bool() ? { kind: "powerImage", n: anyOdd(), c: shift(rng), all: false } : { kind: "rootImage", cube: true, c: shift(rng) } },
    { error: "COND.RADICE_PARI", claim: { kind: "rootDomain", cube: false, c: shift(rng) } },
    { error: "CALC.ESPONENTE_NEGATIVO", claim: { kind: "reciprocalImage", c: shift(rng), negativeExponent: true } },
    { error: "ALG.RADICE_DEL_QUADRATO", claim: { kind: "sqrtSquare", asAbs: false, c: shift(rng) } },
    { error: "DISEQ.ESTREMI", claim: { kind: "absImage", c: shift(rng), open: true } },
    { error: "LOG.DA_UN_ESEMPIO", claim: { kind: "reciprocalMonotone", k: rng.int(1, 6), whole: true } },
    { error: "DISEQ.VERSO_NON_INVERTITO", claim: { kind: "negativeReciprocal", k: rng.int(1, 6), increasing: false } },
  ];
  const right = rng.pick<Claim>([
    { kind: "powerImage", n: anyOdd(), c: shift(rng), all: true },
    { kind: "powerImage", n: rng.pick(EVEN), c: shift(rng), all: false },
    { kind: "rootDomain", cube: true, c: shift(rng) },
    { kind: "reciprocalImage", c: shift(rng), negativeExponent: false },
    { kind: "sqrtSquare", asAbs: true, c: shift(rng) },
    { kind: "absImage", c: shift(rng), open: false },
    { kind: "rootImage", cube: false, c: shift(rng) },
    { kind: "reciprocalMonotone", k: rng.int(1, 6), whole: false },
    { kind: "negativeReciprocal", k: rng.int(1, 6), increasing: true },
  ]);
  // Due opzioni con la stessa funzione direbbero cose opposte sulla stessa cosa: si riconoscerebbero.
  const chosen = rng.sample(wrong, TOL_WRONG);
  const shown = [right, ...chosen.map((item) => item.claim)].map((claim) => toLatex(claimParts(claim).f));
  return new Set(shown).size === shown.length ? { kind: "catalog", right, wrong: chosen } : drawCatalog(rng);
}

/** L'affermazione scritta come opzione, senza «è vera o falsa?». */
function claimOption(claim: Claim): string {
  const f = toLatex(claimParts(claim).f);
  switch (claim.kind) {
    case "powerImage":
      return `l'immagine di $f(x) = ${f}$ è $${claim.all ? "\\mathbb{R}" : ray(claim.c)}$`;
    case "rootImage":
      return `l'immagine di $f(x) = ${f}$ è $${ray(claim.c)}$`;
    case "absImage":
      return `l'immagine di $f(x) = ${f}$ è $${ray(claim.c, claim.open)}$`;
    case "reciprocalImage":
      return `l'immagine di $f(x) = ${f}$ è $${claim.negativeExponent ? "\\mathbb{R}" : `\\mathbb{R} \\setminus \\{${claim.c}\\}`}$`;
    case "rootDomain":
      return `il dominio di $f(x) = ${f}$ è $\\mathbb{R}$`;
    case "sqrtSquare":
      return `il grafico di $f(x) = ${f}$ è ${claim.asAbs ? `quello di $y = ${toLatex(plusC(abs(x), claim.c))}$` : `la retta $y = ${toLatex(plusC(x, claim.c))}$`}`;
    case "reciprocalMonotone":
      return `$f(x) = ${f}$ è strettamente decrescente ${claim.whole ? "nel suo dominio" : "in $\\left(0; +\\infty\\right)$"}`;
    case "negativeReciprocal":
      return `$f(x) = ${f}$ è strettamente ${claim.increasing ? "crescente" : "decrescente"} in $\\left(0; +\\infty\\right)$`;
    case "powerParity":
    case "powerBijective":
    case "lineIntercept":
    case "lineMonotone":
      throw new Error(`${CODE}: affermazione non prevista al livello 4 (${claim.kind}).`);
  }
}

/** Con la minuscola, dopo i due punti. */
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function catalogDraft({ right, wrong }: CatalogModel): ExerciseDraft {
  return {
    prompt: "Quale delle seguenti affermazioni è **vera**?",
    answer: { kind: "choice", correct: claimOption(right), wrong: wrong.map(({ error, claim }) => ({ error, value: claimOption(claim) })) },
    steps: [
      { text: `**Quella vera:** ${claimOption(right)}. ${claimParts(right).reason}` },
      { text: `**Le altre sono false.**\n\n${wrong.map(({ claim }) => `- $f(x) = ${toLatex(claimParts(claim).f)}$: ${lowerFirst(claimParts(claim).reason)}`).join("\n")}` },
    ],
    hints: [
      "Sono tutte funzioni elementari spostate in verticale: di ognuna ricorda il grafico, il dominio e l'immagine.",
      "Prova con numeri negativi e con $0$: per esempio $x = -2$, $x = 0$. Quali valori **non** si raggiungono mai?",
    ],
  };
}

// — Verifica —

function tolDraft(model: TolModel): ExerciseDraft {
  return model.kind === "which" ? whichDraft(model) : model.kind === "chain" ? chainDraft(model) : catalogDraft(model);
}

function tolHolds(model: TolModel, correct: RichText): boolean {
  switch (model.kind) {
    case "which":
      return correct === functionText(model.right.f) && hasProperty(model.property, model.right.f) && model.wrong.every(({ f }) => !hasProperty(model.property, f));
    case "chain": {
      // L'ordine ricalcolato in molti numeri della regione: è sempre lo stesso, quello della risposta.
      const inside = Array.from({ length: 40 }, (_, i) => (model.region === "big" ? 1 + (i + 1) / 4 : ((i + 1) / 41) * (model.region === "negative" ? -1 : 1)));
      return inside.every((v) => chainOption(model.items, model.items.map((item) => valueOf(item, v))).text === correct);
    }
    case "catalog":
      return correct === claimOption(model.right) && sampledTruth(model.right) && model.wrong.every(({ claim }) => !sampledTruth(claim) && !truthOf(claim));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M08.A07",
  lesson: "V1.M08.L07",
  title: "Funzioni elementari",
  levels: [1, 2, 3, 4],
  errors: [
    "LOG.COPPIA_ORDINATA", "ALG.COEFFICIENTE_INVERTITO", "CALC.SEGNO_TRASPORTO", "ALG.RADICE_DISPARI", "COND.RADICE_PARI", "CALC.ESPONENTE_NEGATIVO",
    "ALG.RADICE_DEL_QUADRATO", "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO",
    "DISEQ.BASE_MINORE_DI_UNO", "CALC.PROPRIETA_POTENZE", "CALC.ESPONENTE_FRAZIONARIO", "CALC.CONFRONTO_NUMERI", "CALC.MENO_POTENZA", "ALG.VALORE_ASSOLUTO_CASO",
    "LOG.DA_UN_ESEMPIO", "LOG.NEGAZIONE_PER_OGNI", "COND.DENOMINATORE",
  ],
  limits: { maxInteger: 100, maxDenominator: 16 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify(exercise: Exercise) {
    if (exercise.level === 4) return exercise.answer.kind === "choice" && tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise.answer.correct);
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
