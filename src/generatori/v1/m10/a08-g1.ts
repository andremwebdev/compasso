// V1.M10.A08.g1 — Identità goniometriche: riconoscere se un'uguaglianza è un'identità (vero o falso; al
// livello 4, cinque opzioni).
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
// Livello 4 «TOL»: per quali x è vera l'uguaglianza (risposta `choice`). Casi che si assomigliano:
//   - un'identità con un denominatore: per ogni x tranne quelli che lo annullano;
//   - una radice, √(1 − cos²u) = sin u: solo dove il seno non è negativo;
//   - un'equazione travestita da formula, sin 2u = 2 sin u: solo per le sue soluzioni;
//   - √(1 − cos²u) = |sin u|, vera per ogni x, e √(1 − cos²u) = −1, mai vera.
//
// Le affermazioni false e il loro errore (il codice va a chi risponde «vero»):
//   TRIG.SOMMA_ARGOMENTI     sin 2u = 2 sin u, sin(π/2 − u) = 1 − sin u, sin(u + v) = sin u + sin v;
//   TRIG.SEGNO_QUADRANTE     un segno sbagliato negli archi associati (cos(−u) = −cos u);
//   TRIG.SENO_COSENO         seno e coseno scambiati in una formula (cos 2u = 2sin²u − 1);
//   ALG.QUADRATO_BINOMIO     (sin u + cos u)² = 1, senza il doppio prodotto;
//   ALG.RADICE_DEL_QUADRATO  √(1 − cos²u) = sin u;
//   COND.DENOMINATORE        un'uguaglianza con un denominatore detta vera per ogni x reale.
// Le affermazioni vere non hanno codice: chi risponde «falso» non fa un errore del catalogo.
// Solo al livello 4, sugli insiemi di x:
//   TRIG.PERIODICITA              il periodo sbagliato, o non diviso per a;
//   FUNZ.DILATAZIONE_ORIZZONTALE  da 2x = u, x = 2u;
//   ALG.DIVISIONE_PER_INCOGNITA   sin 2u = 2 sin u divisa per sin u: resta solo cos u = 1;
//   COND.SOLUZIONI_ESTRANEE       √(1 − cos²u) = −1 elevata al quadrato senza controllare;
//   LOG.DA_UN_ESEMPIO             un valore in cui è falsa, quindi «nessun x».
//
// Verifica: la verità si ricalcola dalle definizioni, in virgola mobile: i due membri si confrontano in
// molti punti (anche negli angoli notevoli, dove i denominatori si annullano).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { abs, add, cos, div, evaluate, mul, neg, num, pi, pow, sin, sqrt, sub, sym, tan, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { tolWrongs, type TolOption } from "../../comuni/tol";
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un insieme di angoli da mettere in un'opzione, in multipli di π: tutti, nessuno, una famiglia (o tutti tranne quella), archi. */
type Where =
  | { readonly kind: "all" | "none" }
  | { readonly kind: "only" | "except"; readonly base: Angle; readonly period: Rational }
  /** period null: solo l'arco di un giro, senza ripeterlo. */
  | { readonly kind: "arc"; readonly from: Angle; readonly to: Angle; readonly period: Rational | null };

/** Un'uguaglianza in α con l'insieme in cui è vera e gli insiemi che nascono da un errore. */
interface TolCase {
  readonly left: Expr;
  readonly right: Expr;
  readonly where: Where;
  readonly slips: readonly { readonly error: ErrorCode; readonly where: Where }[];
  /** La soluzione, scritta con α al posto dell'argomento. */
  readonly why: readonly string[];
}

interface TolModel {
  readonly caseIndex: number;
  /** α = a·x. */
  readonly a: Rational;
  /** I due membri scambiati nel testo. */
  readonly swapped: boolean;
}

const only = (base: Angle, period: Rational): Where => ({ kind: "only", base, period });
const except = (base: Angle, period: Rational): Where => ({ kind: "except", base, period });
const arc = (from: Angle, to: Angle, period: Rational | null = R(2)): Where => ({ kind: "arc", from, to, period });
const ALL: Where = { kind: "all" };
const NONE: Where = { kind: "none" };
const HALF = R(1, 2);

/** I casi del livello 4, con argomento α = a·x. */
function tolCases(a: Rational): readonly TolCase[] {
  const u = times(a);
  const S = sin(u);
  const C = cos(u);
  const T = tan(u);
  const d = times(a.mul(2));
  // Denominatore cos α: vale tranne dove cos α = 0.
  const cosineBelow = (left: Expr, right: Expr, why: string): TolCase => ({
    left, right, where: except(HALF, R(1)),
    slips: [
      { error: "COND.DENOMINATORE", where: ALL },
      { error: "TRIG.SENO_COSENO", where: except(R(0), R(1)) },
      { error: "TRIG.PERIODICITA", where: except(HALF, R(2)) },
    ],
    why: ["**Le condizioni.** Serve $\\cos\\alpha \\ne 0$, cioè $\\alpha \\ne \\frac{\\pi}{2} + k\\pi$: altrove i due membri esistono.", why],
  });
  // Denominatore sin 2α: vale tranne dove uno tra seno e coseno è zero.
  const doubleBelow = (left: Expr, right: Expr, why: string): TolCase => ({
    left, right, where: except(R(0), HALF),
    slips: [
      { error: "COND.DENOMINATORE", where: ALL },
      { error: "COND.DENOMINATORE", where: except(HALF, R(1)) },
      { error: "TRIG.PERIODICITA", where: except(R(0), R(1)) },
      { error: "FUNZ.DILATAZIONE_ORIZZONTALE", where: except(R(0), R(2)) },
    ],
    why: ["**Le condizioni.** Serve $\\sin 2\\alpha \\ne 0$, cioè $2\\alpha \\ne k\\pi$, cioè $\\alpha \\ne \\frac{k\\pi}{2}$. Così esiste anche $\\tan\\alpha$.", why],
  });
  // √(quadrato di f) = ±f, vera solo dove il secondo membro non è negativo.
  const rootCase = (f: "sin" | "cos", sign: 1 | -1): TolCase => {
    const [own, opposite] = f === "sin" ? [arc(R(0), R(1)), arc(R(1), R(2))] : [arc(R(-1, 2), HALF), arc(HALF, R(3, 2))];
    const swapped = f === "sin" ? [arc(R(-1, 2), HALF), arc(HALF, R(3, 2))] : [arc(R(0), R(1)), arc(R(1), R(2))];
    const right = sign === 1 ? own : opposite;
    const value = f === "sin" ? S : C;
    const name = `\\${f}\\alpha`;
    return {
      left: sqrt(sub(1, sq(f === "sin" ? C : S))),
      right: sign === 1 ? value : neg(value),
      where: right,
      slips: [
        { error: "ALG.RADICE_DEL_QUADRATO", where: ALL },
        { error: "TRIG.SEGNO_QUADRANTE", where: sign === 1 ? opposite : own },
        { error: "TRIG.SENO_COSENO", where: swapped[sign === 1 ? 0 : 1] as Where },
        ...(right.kind === "arc" ? [{ error: "TRIG.PERIODICITA" as const, where: arc(right.from, right.to, null) }] : []),
      ],
      why: [
        `**La radice.** Il radicando è $\\${f}^2\\alpha$, e $\\sqrt{\\${f}^2\\alpha} = |${name}|$: una radice non è mai negativa.`,
        `**Quando sono uguali.** $|${name}| = ${sign === 1 ? "" : "-"}${name}$ vuol dire $${name} ${sign === 1 ? "\\ge" : "\\le"} 0$: i punti della circonferenza ${f === "sin" ? (sign === 1 ? "sopra" : "sotto") : sign === 1 ? "a destra" : "a sinistra"} ${f === "sin" ? "l'asse $x$" : "dell'asse $y$"}, compresi quelli sull'asse.`,
      ],
    };
  };
  // √(quadrato di f) = |f|, vera sempre: le sbagliate credono che la radice sia f.
  const absoluteCase = (f: "sin" | "cos"): TolCase => {
    const wrong = rootCase(f, 1);
    return {
      left: wrong.left, right: abs(f === "sin" ? S : C), where: ALL,
      slips: [{ error: "ALG.RADICE_DEL_QUADRATO", where: wrong.where }, ...wrong.slips.slice(1)],
      why: [
        "**Le condizioni.** Il radicando è un quadrato, mai negativo: i due membri esistono per ogni $x$.",
        `**La radice.** $1 - \\${f === "sin" ? "cos" : "sin"}^2\\alpha = \\${f}^2\\alpha$, e la radice di un quadrato è il valore assoluto: $\\sqrt{\\${f}^2\\alpha} = |\\${f}\\alpha|$, qualunque segno abbia $\\${f}\\alpha$.`,
      ],
    };
  };
  const equation = (left: Expr, right: Expr, where: Where, slips: TolCase["slips"], why: string[]): TolCase => ({ left, right, where, slips: [...slips, { error: "LOG.DA_UN_ESEMPIO", where: NONE }], why: ["**Identità o equazione?** Non è una formula: si risolve come un'equazione.", ...why] });
  // √(quadrato di f) = −1: impossibile. Chi toglie la radice risolve f = −1, chi eleva al quadrato f² = 1.
  const negativeRoot = (f: "sin" | "cos"): TolCase => {
    const g = f === "sin" ? "cos" : "sin";
    const [own, squared, other, otherSquared] = f === "sin" ? [R(3, 2), HALF, R(1), R(0)] : [R(1), R(0), R(3, 2), HALF];
    return {
      left: sqrt(sub(1, sq(f === "sin" ? C : S))), right: neg(num(1)), where: NONE,
      slips: [
        { error: "ALG.RADICE_DEL_QUADRATO", where: only(own, R(2)) },
        { error: "COND.SOLUZIONI_ESTRANEE", where: only(squared, R(1)) },
        { error: "TRIG.SENO_COSENO", where: only(other, R(2)) },
        { error: "TRIG.SENO_COSENO", where: only(otherSquared, R(1)) },
      ],
      why: [
        `**La radice.** Il radicando è $1 - \\${g}^2\\alpha = \\${f}^2\\alpha$, e $\\sqrt{\\${f}^2\\alpha} = |\\${f}\\alpha|$: non è mai negativa, quindi non può valere $-1$.`,
        `**Attenzione.** Dove $\\${f}\\alpha = -1$ la radice vale $1$. Elevando al quadrato si trova $\\${f}^2\\alpha = 1$, ma le sue soluzioni non vanno bene nell'uguaglianza di partenza.`,
      ],
    };
  };
  const binomial = (plus: boolean): TolCase =>
    equation(sq(plus ? add(S, C) : sub(S, C)), num(1), only(R(0), HALF), [
      { error: "ALG.QUADRATO_BINOMIO", where: ALL },
      { error: "ALG.DIVISIONE_PER_INCOGNITA", where: only(HALF, R(1)) },
      { error: "TRIG.PERIODICITA", where: only(R(0), R(1)) },
    ], [
      `**Il quadrato.** Il primo membro è $1 ${plus ? "+" : "-"} 2\\sin\\alpha\\cos\\alpha = 1 ${plus ? "+" : "-"} \\sin 2\\alpha$: vale $1$ solo se $\\sin 2\\alpha = 0$.`,
      "**Le soluzioni.** $2\\alpha = k\\pi$, cioè $\\alpha = \\frac{k\\pi}{2}$: dove è zero il seno oppure il coseno.",
    ]);
  return [
    cosineBelow(div(sub(1, sq(S)), C), C, "**L'uguaglianza.** $1 - \\sin^2\\alpha = \\cos^2\\alpha$, e diviso $\\cos\\alpha$ resta $\\cos\\alpha$: vera ovunque i due membri esistono."),
    cosineBelow(mul(T, C), S, "**L'uguaglianza.** $\\tan\\alpha\\cos\\alpha = \\frac{\\sin\\alpha}{\\cos\\alpha}\\cos\\alpha = \\sin\\alpha$: vera ovunque la tangente esiste."),
    cosineBelow(add(1, sq(T)), div(1, sq(C)), "**L'uguaglianza.** È $\\sin^2\\alpha + \\cos^2\\alpha = 1$ divisa per $\\cos^2\\alpha$: vera ovunque i due membri esistono."),
    doubleBelow(div(sub(1, cos(d)), sin(d)), T, "**L'uguaglianza.** $\\frac{1 - \\cos 2\\alpha}{\\sin 2\\alpha} = \\frac{2\\sin^2\\alpha}{2\\sin\\alpha\\cos\\alpha} = \\tan\\alpha$: vera ovunque i due membri esistono."),
    doubleBelow(add(T, div(1, T)), div(2, sin(d)), "**L'uguaglianza.** $\\frac{\\sin\\alpha}{\\cos\\alpha} + \\frac{\\cos\\alpha}{\\sin\\alpha} = \\frac{1}{\\sin\\alpha\\cos\\alpha} = \\frac{2}{\\sin 2\\alpha}$: vera ovunque i due membri esistono."),
    {
      left: div(sin(d), mul(2, S)), right: C, where: except(R(0), R(1)),
      slips: [
        { error: "COND.DENOMINATORE", where: ALL },
        { error: "TRIG.SENO_COSENO", where: except(HALF, R(1)) },
        { error: "TRIG.PERIODICITA", where: except(R(0), R(2)) },
      ],
      why: ["**Le condizioni.** Serve $\\sin\\alpha \\ne 0$, cioè $\\alpha \\ne k\\pi$.", "**L'uguaglianza.** $\\frac{2\\sin\\alpha\\cos\\alpha}{2\\sin\\alpha} = \\cos\\alpha$: vera ovunque si può dividere."],
    },
    rootCase("sin", 1), rootCase("sin", -1), rootCase("cos", 1), rootCase("cos", -1),
    absoluteCase("sin"), absoluteCase("cos"),
    equation(sin(d), mul(2, S), only(R(0), R(1)), [
      { error: "TRIG.SOMMA_ARGOMENTI", where: ALL },
      { error: "ALG.DIVISIONE_PER_INCOGNITA", where: only(R(0), R(2)) },
      { error: "TRIG.SENO_COSENO", where: only(HALF, R(1)) },
    ], ["**Raccogli.** $\\sin 2\\alpha = 2\\sin\\alpha\\cos\\alpha$, quindi $2\\sin\\alpha\\,(\\cos\\alpha - 1) = 0$.", "**Le soluzioni.** $\\sin\\alpha = 0$, cioè $\\alpha = k\\pi$, oppure $\\cos\\alpha = 1$, cioè $\\alpha = 2k\\pi$, già compreso. Dividendo per $\\sin\\alpha$ si perderebbe il primo caso."]),
    binomial(true), binomial(false),
    equation(cos(sub(pi, u)), C, only(HALF, R(1)), [
      { error: "TRIG.SEGNO_QUADRANTE", where: ALL },
      { error: "TRIG.SENO_COSENO", where: only(R(0), R(1)) },
      { error: "TRIG.PERIODICITA", where: only(HALF, R(2)) },
    ], ["**L'arco associato.** $\\cos(\\pi - \\alpha) = -\\cos\\alpha$: l'uguaglianza diventa $-\\cos\\alpha = \\cos\\alpha$, cioè $\\cos\\alpha = 0$.", "**Le soluzioni.** $\\alpha = \\frac{\\pi}{2} + k\\pi$."]),
    equation(sin(neg(u)), S, only(R(0), R(1)), [
      { error: "TRIG.SEGNO_QUADRANTE", where: ALL },
      { error: "TRIG.SENO_COSENO", where: only(HALF, R(1)) },
      { error: "TRIG.PERIODICITA", where: only(R(0), R(2)) },
    ], ["**L'angolo opposto.** $\\sin(-\\alpha) = -\\sin\\alpha$: l'uguaglianza diventa $-\\sin\\alpha = \\sin\\alpha$, cioè $\\sin\\alpha = 0$.", "**Le soluzioni.** $\\alpha = k\\pi$."]),
    negativeRoot("sin"), negativeRoot("cos"),
  ];
}

const TOL_ARGUMENTS: readonly Rational[] = [R(1), R(1), R(2), R(2), R(3), R(4), R(1, 2)];
/** I pesi dei casi: √ = |·| e √ = −1 più spesso, perché «tutti» e «nessuno» siano qualche volta la risposta giusta. */
const CASE_WEIGHTS: readonly number[] = [0, 1, 2, 3, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 14, 15, 16, 17, 17, 18, 18];

function buildLevel4(rng: Rng_): TolModel {
  for (;;) {
    const model: TolModel = { caseIndex: rng.pick(CASE_WEIGHTS), a: rng.pick(TOL_ARGUMENTS), swapped: rng.bool(0.4) };
    if (tolOptionsOf(model).wrong.length >= TOL_WRONG) return model;
  }
}

const caseOf = ({ caseIndex, a }: TolModel): TolCase => {
  const found = tolCases(a)[caseIndex];
  if (!found) throw new Error("caso");
  return found;
};

/** Da α a x = α/a: si dividono la base e il periodo. `mistake`: il periodo lasciato com'era, oppure tutto moltiplicato. */
function toX(where: Where, a: Rational, mistake?: "period" | "stretch"): Where {
  const scale = (value: Rational): Rational => (mistake === "stretch" ? value.mul(a) : value.div(a));
  const scalePeriod = (value: Rational): Rational => (mistake === "period" ? value : scale(value));
  switch (where.kind) {
    case "all":
    case "none":
      return where;
    case "only":
    case "except":
      return { kind: where.kind, base: scale(where.base), period: scalePeriod(where.period) };
    case "arc":
      return { kind: "arc", from: scale(where.from), to: scale(where.to), period: where.period && scalePeriod(where.period) };
  }
}

/** kπ, 2kπ, kπ/2, 2kπ/3. */
function periodLatex(period: Rational): string {
  const top = `${period.n === 1n ? "" : period.n}k\\pi`;
  return period.d === 1n ? top : `\\frac{${top}}{${period.d}}`;
}

function familyLatex(base: Angle, period: Rational): string {
  return base.isZero() ? periodLatex(period) : `${toLatex(radians(base))} + ${periodLatex(period)}`;
}

function whereText(where: Where): string {
  switch (where.kind) {
    case "all":
      return "tutti gli $x$ reali";
    case "none":
      return "nessun $x$ reale";
    case "only":
      return `solo gli $x = ${familyLatex(where.base, where.period)}$`;
    case "except":
      return `tutti gli $x \\ne ${familyLatex(where.base, where.period)}$`;
    case "arc": {
      const end = (angle: Angle): string => (where.period ? familyLatex(angle, where.period) : toLatex(radians(angle)));
      return `solo gli $x$ con $${end(where.from)} \\le x \\le ${end(where.to)}$`;
    }
  }
}

/** Vero se l'angolo r·π sta nell'insieme. */
function isIn(where: Where, r: Angle): boolean {
  switch (where.kind) {
    case "all":
      return true;
    case "none":
      return false;
    case "only":
      return r.sub(where.base).div(where.period).isInteger();
    case "except":
      return !r.sub(where.base).div(where.period).isInteger();
    case "arc": {
      const shift = where.period ? where.period.mul(Math.floor(r.sub(where.from).div(where.period).toNumber())) : R(0);
      const reduced = r.sub(shift);
      return reduced.cmp(where.from) >= 0 && reduced.cmp(where.to) <= 0;
    }
  }
}

/** Angoli di prova in tre giri: i multipli di π/24 (ci stanno tutti gli estremi) e un punto a metà strada dopo ognuno. */
const PROBES: readonly Angle[] = Array.from({ length: 145 }, (_, k) => k - 72).flatMap((k) => [R(k, 24), R(100 * k + 37, 2400)]);
const optionOf = (where: Where): TolOption => ({ text: whereText(where), key: PROBES.map((r) => (isIn(where, r) ? "1" : "0")).join("") });

function tolOptionsOf(model: TolModel) {
  const { where, slips } = caseOf(model);
  const { a } = model;
  const plain = a.eq(1);
  const correct = optionOf(toX(where, a));
  const slip = (error: ErrorCode, wrong: Where) => ({ error, ...optionOf(wrong) });
  const [main, ...others] = slips.map((item) => slip(item.error, toX(item.where, a)));
  const wrong = tolWrongs(correct, [
    main ?? null,
    // Con α = 2x: il periodo non diviso, oppure moltiplicato invece che diviso.
    plain ? null : slip("TRIG.PERIODICITA", toX(where, a, "period")),
    ...others,
    plain ? null : slip("FUNZ.DILATAZIONE_ORIZZONTALE", toX(where, a, "stretch")),
  ]);
  return { correct, wrong };
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { left, right, where, why } = caseOf(model);
  const { correct, wrong } = tolOptionsOf(model);
  const { swapped } = model;
  const u = toLatex(times(model.a));
  const plain = model.a.eq(1);
  const inAlpha = whereText(where).replace(/x/g, "\\alpha");
  return {
    prompt: `Con $k$ intero qualsiasi, quali sono **tutti** gli $x$ reali per cui vale $${swapped ? `${toLatex(right)} = ${toLatex(left)}` : `${toLatex(left)} = ${toLatex(right)}`}$?`,
    answer: { kind: "choice", correct: correct.text, wrong },
    steps: [
      ...(plain ? [] : [step(`**L'argomento.** Chiama $\\alpha = ${u}$ e ragiona su $\\alpha$; alla fine si torna a $x$.`)]),
      ...why.map((text) => step(plain ? text.replace(/(\\(?:sin|cos|tan)(?:\^2)?)\\alpha/g, "$1 x").replace(/\\alpha/g, "x") : text)),
      step(plain || where.kind === "all" || where.kind === "none" ? `**Risposta:** ${correct.text}.` : `**Torna a $x$.** In $\\alpha$: ${inAlpha}. Con $\\alpha = ${u}$ si ${model.a.isInteger() ? `divide tutto per $${model.a.toString()}$` : `moltiplica tutto per $${model.a.inv().toString()}$`}, periodo compreso: ${correct.text}.`),
    ],
    hints: [
      "È una formula che vale sempre, una che vale dove i due membri esistono, oppure un'equazione con le sue soluzioni? Prova con $x = 0$ e con un altro valore.",
      "Prima le condizioni di esistenza (denominatori, tangenti), poi trasforma il membro più complicato e guarda per quali angoli diventa uguale all'altro. Una radice quadrata non è mai negativa.",
    ],
  };
}

/** La verità dell'uguaglianza ricalcolata in tutti gli angoli di prova: coincide con la giusta e con nessuna sbagliata. */
function tolVerify(model: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice") return false;
  const { left, right } = caseOf(model);
  const truth = PROBES.map((r) => {
    const at = r.toNumber() * Math.PI;
    const [p, q] = [valueAt(left, at), valueAt(right, at)];
    return p !== null && q !== null && Math.abs(p - q) < 1e-7 ? "1" : "0";
  }).join("");
  const { correct } = tolOptionsOf(model);
  return truth === correct.key && exercise.answer.correct === correct.text;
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
  levels: [1, 2, 3, 4],
  errors: ["TRIG.SOMMA_ARGOMENTI", "TRIG.SEGNO_QUADRANTE", "TRIG.SENO_COSENO", "ALG.QUADRATO_BINOMIO", "ALG.RADICE_DEL_QUADRATO", "COND.DENOMINATORE", "TRIG.PERIODICITA", "FUNZ.DILATAZIONE_ORIZZONTALE", "ALG.DIVISIONE_PER_INCOGNITA", "COND.SOLUZIONI_ESTRANEE", "LOG.DA_UN_ESEMPIO"],
  limits: { maxInteger: 20, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise: Exercise) => {
    if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    if (exercise.answer.kind !== "truefalse") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    return truthOf(statementOf(model)) === exercise.answer.correct;
  },
});

