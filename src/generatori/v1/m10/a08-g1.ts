// V1.M10.A08.g1 — Identità goniometriche: riconoscere se un'uguaglianza è un'identità (vero o falso).
//
// Costruzione all'indietro: si sceglie prima la famiglia (una formula della lezione V1.M10.L08 o delle
// lezioni prima), poi il valore di verità, poi la scrittura: vera, oppure falsa perché nata da un errore
// tipico preciso. L'argomento è u = a·x (x, 2x, 3x, x/2, 2x/3…), così la stessa formula ha molte scritture.
//
// Livello 1: archi associati e duplicazione del seno: sin 2u = 2 sin u cos u, cos(−u) = cos u,
//            sin(π/2 − u) = cos u…
// Livello 2: le tre scritture di cos 2u, (sin u ± cos u)² = 1 ± sin 2u, 1 + tan²u = 1/cos²u, sin(u + v) con
//            v notevole.
// Livello 3: sin⁴u − cos⁴u = −cos 2u, √(1 − cos²u) = |sin u|, e uguaglianze con denominatori dette «per
//            ogni x reale» (false: i due membri non esistono dappertutto) o come identità (vere).
//
// Le affermazioni false e il loro errore (il codice va a chi risponde «vero»):
//   TRIG.SOMMA_ARGOMENTI     sin 2u = 2 sin u, sin(π/2 − u) = 1 − sin u, sin(u + v) = sin u + sin v;
//   TRIG.SEGNO_QUADRANTE     un segno sbagliato negli archi associati (cos(−u) = −cos u);
//   TRIG.SENO_COSENO         seno e coseno scambiati in una formula (cos 2u = 2sin²u − 1);
//   ALG.QUADRATO_BINOMIO     (sin u + cos u)² = 1, senza il doppio prodotto;
//   ALG.RADICE_DEL_QUADRATO  √(1 − cos²u) = sin u;
//   COND.DENOMINATORE        un'uguaglianza con un denominatore detta vera per ogni x reale.
// Le affermazioni vere non hanno codice: chi risponde «falso» non fa un errore del catalogo.
//
// Verifica: la verità si ricalcola dalle definizioni, in virgola mobile: i due membri si confrontano in
// molti punti (anche negli angoli notevoli, dove i denominatori si annullano).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { abs, add, cos, div, evaluate, mul, neg, num, pi, pow, sin, sqrt, sub, sym, tan, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { radians, type Angle } from "../../comuni/trig";

const CODE = "V1.M10.A08.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);
const x = sym("x");

/** L'affermazione: left = right come identità, oppure «per ogni x reale». */
interface Statement {
  readonly left: Expr;
  readonly right: Expr;
  /** Vero se il testo dice «per ogni x reale» invece di «identità». */
  readonly everywhere: boolean;
  /** Il codice di chi risponde «vero» a un'affermazione falsa. */
  readonly error?: ErrorCode;
  /** Perché è vera, o perché è falsa (con il controesempio). */
  readonly why: string;
}

interface Model {
  readonly level: number;
  readonly family: number;
  readonly truth: boolean;
  readonly variant: number;
  /** u = a·x. */
  readonly a: Rational;
  /** L'angolo notevole v (famiglia con sin(u + v)), come multiplo di π. */
  readonly v: Angle;
}

// ───────────────────────────── l'argomento u = a·x ─────────────────────────────

/** a·x scritto a mano: x, 3x, x/2, 2x/3. */
function times(a: Rational): Expr {
  if (a.eq(1)) return x;
  if (a.isInteger()) return mul(a.toInteger(), x);
  return a.n === 1n ? div(x, Number(a.d)) : div(mul(Number(a.n), x), Number(a.d));
}

const ARGUMENTS: readonly Rational[] = [R(1), R(1), R(2), R(3), R(4), R(5), R(1, 2), R(1, 3), R(2, 3), R(3, 2)];

// ───────────────────────────── le famiglie ─────────────────────────────

const sq = (value: Expr): Expr => pow(value, 2);

/**
 * Le famiglie di un livello: per ogni famiglia, le affermazioni vere e quelle false (con il loro errore).
 * u è l'argomento, d = 2u, v l'angolo notevole.
 */
function familiesOf(level: number, a: Rational, vAngle: Angle): readonly { readonly yes: readonly Statement[]; readonly no: readonly Statement[] }[] {
  const u = times(a);
  const d = times(a.mul(2));
  const S = sin(u);
  const C = cos(u);
  const identity = (left: Expr, right: Expr, why: string): Statement => ({ left, right, everywhere: false, why });
  const wrong = (left: Expr, right: Expr, error: ErrorCode, why: string): Statement => ({ left, right, everywhere: false, error, why });
  const uL = toLatex(u);
  switch (level) {
    case 1:
      return [
        {
          yes: [identity(sin(d), mul(2, S, C), "È la formula di duplicazione del seno.")],
          no: [wrong(sin(d), mul(2, S), "TRIG.SOMMA_ARGOMENTI", `Il seno non si distribuisce: $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$, non $2\\sin\\alpha$. Con $${uL} = \\frac{\\pi}{2}$ il primo membro vale $\\sin\\pi = 0$, il secondo $2$.`)],
        },
        {
          yes: [identity(cos(neg(u)), C, "Il coseno è pari: $-\\alpha$ ha il punto simmetrico rispetto all'asse $x$, con la stessa ascissa."), identity(sin(neg(u)), neg(S), "Il seno è dispari: $-\\alpha$ ha il punto simmetrico rispetto all'asse $x$, con l'ordinata opposta.")],
          no: [
            wrong(cos(neg(u)), neg(C), "TRIG.SEGNO_QUADRANTE", `Il coseno è pari, $\\cos(-\\alpha) = \\cos\\alpha$. Con $${uL} = 0$: $\\cos 0 = 1$, ma $-\\cos 0 = -1$.`),
            wrong(sin(neg(u)), S, "TRIG.SEGNO_QUADRANTE", `Il seno è dispari, $\\sin(-\\alpha) = -\\sin\\alpha$. Con $${uL} = \\frac{\\pi}{2}$: $\\sin\\left(-\\frac{\\pi}{2}\\right) = -1$, ma $\\sin\\frac{\\pi}{2} = 1$.`),
          ],
        },
        {
          yes: [identity(sin(sub(pi, u)), S, "Angolo supplementare: il punto è simmetrico rispetto all'asse $y$, stessa ordinata."), identity(cos(sub(pi, u)), neg(C), "Angolo supplementare: il punto è simmetrico rispetto all'asse $y$, ascissa opposta.")],
          no: [
            wrong(sin(sub(pi, u)), neg(S), "TRIG.SEGNO_QUADRANTE", `$\\sin(\\pi - \\alpha) = \\sin\\alpha$: la simmetria rispetto all'asse $y$ non cambia l'ordinata. Con $${uL} = \\frac{\\pi}{2}$ il primo membro vale $1$, il secondo $-1$.`),
            wrong(cos(sub(pi, u)), C, "TRIG.SEGNO_QUADRANTE", `$\\cos(\\pi - \\alpha) = -\\cos\\alpha$: la simmetria rispetto all'asse $y$ cambia il segno dell'ascissa. Con $${uL} = 0$ il primo membro vale $-1$, il secondo $1$.`),
          ],
        },
        {
          yes: [identity(sin(sub(div(pi, 2), u)), C, "Angolo complementare: la simmetria rispetto alla retta $y = x$ scambia seno e coseno."), identity(cos(add(div(pi, 2), u)), neg(S), "$\\cos\\left(\\frac{\\pi}{2} + \\alpha\\right) = \\sin(-\\alpha) = -\\sin\\alpha$.")],
          no: [
            wrong(sin(sub(div(pi, 2), u)), S, "TRIG.SENO_COSENO", `Il complementare scambia seno e coseno: $\\sin\\left(\\frac{\\pi}{2} - \\alpha\\right) = \\cos\\alpha$. Con $${uL} = 0$ il primo membro vale $1$, il secondo $0$.`),
            wrong(sin(sub(div(pi, 2), u)), sub(1, S), "TRIG.SOMMA_ARGOMENTI", `Il seno non si distribuisce sulla differenza. Con $${uL} = \\frac{\\pi}{2}$ il primo membro vale $\\sin 0 = 0$, il secondo $1 - 1 = 0$; ma con $${uL} = \\pi$ valgono $-1$ e $1$.`),
            wrong(cos(add(div(pi, 2), u)), neg(C), "TRIG.SENO_COSENO", `$\\cos\\left(\\frac{\\pi}{2} + \\alpha\\right) = -\\sin\\alpha$: con $\\frac{\\pi}{2}$ seno e coseno si scambiano. Con $${uL} = 0$ il primo membro vale $0$, il secondo $-1$.`),
          ],
        },
      ];
    case 2: {
      const sv = Math.sin(vAngle.toNumber() * Math.PI);
      const cv = Math.cos(vAngle.toNumber() * Math.PI);
      const value = (n: number): Expr => (Math.abs(n - 0.5) < 1e-12 ? div(1, 2) : Math.abs(n - Math.SQRT1_2) < 1e-12 ? div(sqrt(2), 2) : div(sqrt(3), 2));
      const vE = radians(vAngle);
      return [
        {
          yes: [identity(cos(d), sub(1, mul(2, sq(S))), "È una delle scritture della duplicazione: $\\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha = 1 - 2\\sin^2\\alpha$."), identity(cos(d), sub(mul(2, sq(C)), 1), "È una delle scritture della duplicazione: $\\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha = 2\\cos^2\\alpha - 1$."), identity(cos(d), sub(sq(C), sq(S)), "È la duplicazione del coseno.")],
          no: [
            wrong(cos(d), sub(mul(2, sq(S)), 1), "TRIG.SENO_COSENO", `Seno e coseno sono scambiati: $\\cos 2\\alpha = 2\\cos^2\\alpha - 1 = 1 - 2\\sin^2\\alpha$. Con $${uL} = 0$ il primo membro vale $1$, il secondo $-1$.`),
            wrong(cos(d), sub(1, mul(2, sq(C))), "TRIG.SENO_COSENO", `Seno e coseno sono scambiati: $\\cos 2\\alpha = 1 - 2\\sin^2\\alpha$. Con $${uL} = 0$ il primo membro vale $1$, il secondo $-1$.`),
            wrong(cos(d), sub(sq(S), sq(C)), "TRIG.SENO_COSENO", `$\\cos 2\\alpha = \\cos^2\\alpha - \\sin^2\\alpha$, non il contrario. Con $${uL} = 0$ il primo membro vale $1$, il secondo $-1$.`),
            wrong(cos(d), mul(2, C), "TRIG.SOMMA_ARGOMENTI", `Il coseno non si distribuisce: $\\cos 2\\alpha \\ne 2\\cos\\alpha$. Con $${uL} = 0$ il primo membro vale $1$, il secondo $2$.`),
          ],
        },
        {
          yes: [identity(sq(add(S, C)), add(1, sin(d)), "Sviluppa il quadrato: $\\sin^2\\alpha + 2\\sin\\alpha\\cos\\alpha + \\cos^2\\alpha = 1 + \\sin 2\\alpha$."), identity(sq(sub(S, C)), sub(1, sin(d)), "Sviluppa il quadrato: $\\sin^2\\alpha - 2\\sin\\alpha\\cos\\alpha + \\cos^2\\alpha = 1 - \\sin 2\\alpha$.")],
          no: [
            wrong(sq(add(S, C)), num(1), "ALG.QUADRATO_BINOMIO", `Il quadrato di un binomio ha il doppio prodotto: $(\\sin\\alpha + \\cos\\alpha)^2 = 1 + \\sin 2\\alpha$. Con $${uL} = \\frac{\\pi}{4}$ il primo membro vale $(\\sqrt2)^2 = 2$.`),
            wrong(sq(sub(S, C)), num(1), "ALG.QUADRATO_BINOMIO", `Il quadrato di un binomio ha il doppio prodotto: $(\\sin\\alpha - \\cos\\alpha)^2 = 1 - \\sin 2\\alpha$. Con $${uL} = \\frac{\\pi}{4}$ il primo membro vale $0$.`),
          ],
        },
        {
          yes: [identity(add(1, sq(tan(u))), div(1, sq(C)), "Dividi $\\sin^2\\alpha + \\cos^2\\alpha = 1$ per $\\cos^2\\alpha$.")],
          no: [wrong(add(1, sq(tan(u))), div(1, sq(S)), "TRIG.SENO_COSENO", `Dividendo la relazione fondamentale per $\\cos^2\\alpha$ si ottiene $\\frac{1}{\\cos^2\\alpha}$. Con $${uL} = \\frac{\\pi}{4}$ i due membri valgono $2$ e $2$, ma con $${uL} = \\frac{\\pi}{6}$ valgono $\\frac43$ e $4$.`)],
        },
        {
          yes: [identity(sin(add(u, vE)), add(mul(value(cv), S), mul(value(sv), C)), "È la formula di addizione del seno, con i valori dell'angolo notevole.")],
          no: [
            wrong(sin(add(u, vE)), add(S, value(sv)), "TRIG.SOMMA_ARGOMENTI", `Il seno non si distribuisce sulla somma: serve la formula di addizione. Con $${uL} = 0$ il primo membro vale $${toLatex(value(sv))}$, il secondo pure; ma con $${uL} = \\frac{\\pi}{2}$ il primo vale $${toLatex(value(cv))}$ e il secondo è più di $1$.`),
            ...(Math.abs(sv - cv) > 1e-9 ? [wrong(sin(add(u, vE)), add(mul(value(sv), S), mul(value(cv), C)), "TRIG.SENO_COSENO", `Nella formula $\\sin(\\alpha + \\beta) = \\sin\\alpha\\cos\\beta + \\cos\\alpha\\sin\\beta$ i valori di $\\sin\\beta$ e $\\cos\\beta$ sono scambiati. Con $${uL} = 0$ il primo membro vale $${toLatex(value(sv))}$, il secondo $${toLatex(value(cv))}$.`)] : []),
          ],
        },
      ];
    }
    default: {
      const everywhere = (left: Expr, right: Expr, why: string): Statement => ({ left, right, everywhere: true, why });
      const wrongEverywhere = (left: Expr, right: Expr, why: string): Statement => ({ left, right, everywhere: true, error: "COND.DENOMINATORE", why });
      return [
        {
          yes: [identity(sub(pow(S, 4), pow(C, 4)), neg(cos(d)), "Differenza di quadrati: $(\\sin^2\\alpha - \\cos^2\\alpha)(\\sin^2\\alpha + \\cos^2\\alpha) = \\sin^2\\alpha - \\cos^2\\alpha = -\\cos 2\\alpha$.")],
          no: [wrong(sub(pow(S, 4), pow(C, 4)), cos(d), "TRIG.SENO_COSENO", `Dalla differenza di quadrati resta $\\sin^2\\alpha - \\cos^2\\alpha$, che è $-\\cos 2\\alpha$. Con $${uL} = 0$ il primo membro vale $-1$, il secondo $1$.`)],
        },
        {
          yes: [everywhere(sqrt(sub(1, sq(C))), abs(S), "$1 - \\cos^2\\alpha = \\sin^2\\alpha$ e $\\sqrt{\\sin^2\\alpha} = |\\sin\\alpha|$: vale per ogni $x$.")],
          no: [
            wrong(sqrt(sub(1, sq(C))), S, "ALG.RADICE_DEL_QUADRATO", `$\\sqrt{\\sin^2\\alpha} = |\\sin\\alpha|$, non $\\sin\\alpha$. Con $${uL} = -\\frac{\\pi}{2}$ il primo membro vale $1$, il secondo $-1$.`),
            wrong(sqrt(sub(1, sq(S))), C, "ALG.RADICE_DEL_QUADRATO", `$\\sqrt{\\cos^2\\alpha} = |\\cos\\alpha|$, non $\\cos\\alpha$. Con $${uL} = \\pi$ il primo membro vale $1$, il secondo $-1$.`),
          ],
        },
        {
          yes: [
            identity(div(sub(1, sq(S)), C), C, "$1 - \\sin^2\\alpha = \\cos^2\\alpha$, e si divide per $\\cos\\alpha$ dove non è zero: l'identità vale dove il primo membro esiste."),
            identity(div(sub(1, cos(d)), sin(d)), tan(u), "$\\frac{1 - \\cos 2\\alpha}{\\sin 2\\alpha} = \\frac{2\\sin^2\\alpha}{2\\sin\\alpha\\cos\\alpha} = \\tan\\alpha$, dove i due membri esistono."),
            identity(mul(tan(u), C), S, "$\\tan\\alpha \\cdot \\cos\\alpha = \\frac{\\sin\\alpha}{\\cos\\alpha}\\cos\\alpha = \\sin\\alpha$, dove la tangente esiste."),
          ],
          no: [
            wrongEverywhere(div(sub(1, sq(S)), C), C, `Il primo membro non esiste dove $\\cos ${uL} = 0$ (per esempio per $${uL} = \\frac{\\pi}{2}$), il secondo sì: l'uguaglianza vale solo dove $\\cos ${uL} \\ne 0$, non per ogni $x$ reale.`),
            wrongEverywhere(div(sub(1, cos(d)), sin(d)), tan(u), `Per $${uL} = 0$ il primo membro è $\\frac{0}{0}$ e non esiste: l'uguaglianza vale solo dove $\\sin ${toLatex(d)} \\ne 0$, non per ogni $x$ reale.`),
            wrongEverywhere(mul(tan(u), C), S, `Per $${uL} = \\frac{\\pi}{2}$ la tangente non esiste, mentre $\\sin ${uL}$ vale $1$: l'uguaglianza non vale per ogni $x$ reale.`),
          ],
        },
        {
          yes: [everywhere(sub(sq(add(S, C)), 1), sin(d), "Sviluppa il quadrato: $1 + 2\\sin\\alpha\\cos\\alpha - 1 = \\sin 2\\alpha$, e i due membri esistono per ogni $x$.")],
          no: [wrongEverywhere(div(sin(d), mul(2, S)), C, `Per $${uL} = 0$ il primo membro è $\\frac{0}{0}$ e non esiste, mentre $\\cos 0 = 1$: l'uguaglianza vale solo dove $\\sin ${uL} \\ne 0$.`)],
        },
      ];
    }
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildModel(level: number, rng: Rng_): Model {
  const a = rng.pick(ARGUMENTS);
  const v = rng.pick([R(1, 6), R(1, 4), R(1, 3)]);
  const families = familiesOf(level, a, v);
  // Prima la famiglia, poi la verità, poi la scrittura.
  const family = rng.int(0, families.length - 1);
  const truth = rng.bool();
  const options = truth ? (families[family] as { yes: readonly Statement[] }).yes : (families[family] as { no: readonly Statement[] }).no;
  return { level, family, truth, variant: rng.int(0, options.length - 1), a, v };
}

function statementOf(model: Model): Statement {
  const family = familiesOf(model.level, model.a, model.v)[model.family];
  if (!family) throw new Error("famiglia");
  const statement = (model.truth ? family.yes : family.no)[model.variant];
  if (!statement) throw new Error("affermazione");
  return statement;
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

function promptOf(statement: Statement): string {
  const equation = `${toLatex(statement.left)} = ${toLatex(statement.right)}`;
  return statement.everywhere
    ? `Vero o falso? $${equation}$ per ogni $x$ reale (i due membri esistono e sono uguali per ogni $x$).`
    : `Vero o falso? L'uguaglianza $${equation}$ è un'identità, cioè vale per ogni $x$ in cui i due membri esistono.`;
}

function stepsOf(model: Model, statement: Statement): SolutionStep[] {
  const u = toLatex(times(model.a));
  return [
    step(`**L'argomento.** Qui l'angolo è $\\alpha = ${u}$: le formule valgono per qualunque angolo, quindi anche per $${u}$.`),
    step(`**${model.truth ? "Vero" : "Falso"}.** ${statement.why}`),
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const statement = statementOf(model);
  return {
    prompt: promptOf(statement),
    answer: statement.error ? { kind: "truefalse", correct: model.truth, error: statement.error } : { kind: "truefalse", correct: model.truth },
    steps: stepsOf(model, statement),
    hints: [
      statement.everywhere ? "I due membri esistono per ogni $x$? Guarda i denominatori e le tangenti." : "Quale formula conosci che lega i due membri? Prova a trasformare quello più complicato.",
      "Per dire «falso» basta un valore di $x$ in cui i due membri sono diversi (o uno solo esiste): prova con valori dell'argomento come $0$, $\\frac{\\pi}{4}$, $\\frac{\\pi}{2}$.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Vero se ogni denominatore dell'espressione è diverso da zero in x (con un margine per la virgola mobile). */
function denominatorsNonZero(expr: Expr, at: number): boolean {
  switch (expr.kind) {
    case "num":
    case "sym":
    case "const":
      return true;
    case "add":
      return expr.terms.every((term) => denominatorsNonZero(term, at));
    case "mul":
      return expr.factors.every((factor) => denominatorsNonZero(factor, at));
    case "div":
      return Math.abs(evaluate(expr.den, { x: at })) > 1e-9 && denominatorsNonZero(expr.num, at) && denominatorsNonZero(expr.den, at);
    case "pow":
      return denominatorsNonZero(expr.base, at) && denominatorsNonZero(expr.exp, at);
    case "fn":
      // La tangente non esiste dove il coseno si annulla.
      return (expr.name !== "tan" || Math.abs(Math.cos(evaluate(expr.arg, { x: at }))) > 1e-9) && denominatorsNonZero(expr.arg, at);
    case "root":
    case "abs":
    case "neg":
      return denominatorsNonZero(expr.arg, at);
    case "log":
      return denominatorsNonZero(expr.base, at) && denominatorsNonZero(expr.arg, at);
  }
}

/** Il valore di un membro in x, oppure null se lì non esiste. */
function valueAt(expr: Expr, at: number): number | null {
  if (!denominatorsNonZero(expr, at)) return null;
  const value = evaluate(expr, { x: at });
  return Number.isFinite(value) ? value : null;
}

/** La verità dell'affermazione, ricalcolata in molti punti (notevoli e sparsi). */
function truthOf(statement: Statement): boolean {
  const points: number[] = [];
  for (let k = -48; k <= 48; k++) points.push((k * Math.PI) / 24);
  for (let k = 0; k < 60; k++) points.push(-7.3 + 0.2473 * k);
  for (const at of points) {
    const left = valueAt(statement.left, at);
    const right = valueAt(statement.right, at);
    if (left === null || right === null) {
      if (statement.everywhere) return false;
      continue;
    }
    if (Math.abs(left - right) > 1e-6) return false;
  }
  return true;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A08",
  lesson: "V1.M10.L08",
  title: "Identità goniometriche",
  levels: [1, 2, 3],
  errors: ["TRIG.SOMMA_ARGOMENTI", "TRIG.SEGNO_QUADRANTE", "TRIG.SENO_COSENO", "ALG.QUADRATO_BINOMIO", "ALG.RADICE_DEL_QUADRATO", "COND.DENOMINATORE"],
  limits: { maxInteger: 20, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise: Exercise) => {
    if (exercise.answer.kind !== "truefalse") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return truthOf(statementOf(model)) === exercise.answer.correct;
  },
});

