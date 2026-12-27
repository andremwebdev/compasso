// V1.M15.A10.g1 — Polinomi ed equazioni con un parametro (risposta: un numero o l'insieme dei valori di k; al
// livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A02.g1 (REGOLE.md, «Come scrivere un composto»): ogni domanda sul parametro si
// traduce in una condizione (il resto, il discriminante, i coefficienti proporzionali), e la condizione è
// un'equazione o una disequazione in k. All'indietro: prima il valore o la soglia di k, poi i coefficienti.
//
// Livello 2: il resto della divisione per x + a è dato, oppure il polinomio è divisibile: trova k.
// Livello 3: per quali k un'equazione di secondo grado ha soluzioni reali: Δ di secondo grado in k, oppure k anche
//            nel coefficiente di x².
// Livello 4: la forma del TOL: il polinomio è divisibile per un binomio (da qui k), qual è il resto della divisione per
//            un altro; «divisibile per ogni k, per nessun k, solo per un k»; le soluzioni reali; due rette con un
//            parametro.
// Livello 5: due condizioni insieme: soluzioni distinte tutte positive (o negative); divisibile per due binomi, con
//            due coefficienti incogniti.
//
// Errori tipici, con il pezzo in cui nascono:
//   ALG.RUFFINI_SEGNO, CALC.REGOLA_SEGNI, CALC.MENO_POTENZA (M04.A05)   il numero da sostituire e le sue potenze;
//   CALC.SEGNO_TRASPORTO (M05.A08, M12.A03, M07.A01), ALG.ZERO_PER_X (M05.A08)   l'equazione in k;
//   ALG.PARAMETRO_COEFFICIENTE (M05.A08, M07.A02)   il valore di k che annulla un coefficiente;
//   ALG.QUADRATO_BINOMIO, CALC.MENO_PARENTESI, DISEQ.ESTREMI, DISEQ.VERSO_NON_INVERTITO, ALG.SOMMA_PRODOTTO,
//   DISEQ.UNIONE_INTERSEZIONE (M05.A08)   il discriminante e le condizioni sulle soluzioni;
//   DISEQ.SECONDO_GRADO, ALG.SEGNI_FATTORI, DISEQ.ESTREMI (M06.A02)   la disequazione di secondo grado in k;
//   ALG.COEFFICIENTE_INVERTITO (M12.A03), ALG.SISTEMA_TERMINI_NOTI (M07.A02)   le rette;
//   LOG.ALTRA_DOMANDA   trovato l'altro coefficiente: lettura del testo, senza `part`.
//
// Verifica: si dà a k un valore e si controlla il polinomio, l'equazione o il sistema con i numeri (divisione
// euclidea, segno del discriminante e delle soluzioni, `classify2`), per la risposta e per tanti altri valori.

import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type Level, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upDivMod, upEval, upoly, type UPoly } from "../../../motore/algebra/upoly";
import { mul, num, pow, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { emptySet, greaterThan, lessThan, realSet, setComplement, setIntersection, setToInequalityLatex, setUnion, type RealSet, type SolutionSet } from "../../../motore/sets";
import { implicitLatex, linearCombination, nl, pl } from "../../comuni/analytic";
import { compose, tolWrongsOf, type ChainPart, type Composite } from "../../comuni/composti";
import { isClean } from "../../comuni/equations";
import { inSet, otherStrictness, polySet, probePoints, type SignRelation } from "../../comuni/inequalities";
import { classify2, solveExact } from "../../comuni/linear-systems";
import { distinctWrong, distinctWrongSets } from "../../comuni/wrong";

const CODE = "V1.M15.A10.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const REMAINDER = "V1.M04.A05";
const PARAMETER = "V1.M05.A08";
const QUADRATIC = "V1.M06.A02";
const ELIMINATION = "V1.M07.A01";
const SYSTEMS = "V1.M07.A02";
const LINES = "V1.M12.A03";

const R = (n: number, d = 1): Rational => Rational.of(n, d);
const x = sym("x");
const k = sym("k");
const at = <T>(list: readonly T[], index: number): T => list[index] as T;

/** Un termine del polinomio: (m·k + q)·x^deg. */
interface Term {
  readonly deg: number;
  readonly m: number;
  readonly q: number;
}

/** Che cosa si chiede delle soluzioni reali. */
type Ask = "real" | "distinct" | "none";

type Model =
  /** Il resto della divisione per x − a è r (0: divisibile). */
  | { readonly form: "remainder"; readonly terms: readonly Term[]; readonly a: number; readonly r: number }
  /** P è divisibile per x − a, e da qui si trova k: qual è il resto della divisione per x − b? */
  | { readonly form: "other"; readonly terms: readonly Term[]; readonly a: number; readonly b: number }
  /** Per quali k il polinomio è divisibile per x − a: tutti, nessuno, uno solo. */
  | { readonly form: "divisible"; readonly terms: readonly Term[]; readonly a: number }
  /** x² + (k + p)x + (qk + s) = 0: Δ = (k − r1)(k − r2). */
  | { readonly form: "roots"; readonly p: number; readonly q: number; readonly s: number; readonly ask: Ask }
  /** (k + a)x² + 2(k + b)x + (k + c) = 0 con due soluzioni distinte. */
  | { readonly form: "leading"; readonly a: number; readonly b: number; readonly c: number }
  /** Due rette [a, b, c] con k al posto di un coefficiente (e, se `free`, anche del termine noto della prima). */
  | { readonly form: "lines"; readonly a: number; readonly b: number; readonly m: number; readonly c1: number; readonly c2: number; readonly place: "y" | "x" }
  /** x² − 2(k − h)x + t(k − h) + m = 0 con due soluzioni distinte tutte e due positive (o negative). */
  | { readonly form: "signs"; readonly h: number; readonly t: number; readonly m: number; readonly positive: boolean }
  /** l·x³ + hx² + kx + c divisibile per x − r e per x − s. */
  | { readonly form: "double"; readonly l: number; readonly r: number; readonly s: number; readonly c: number; readonly ask: "h" | "k" };

type Form = Model["form"];

// ───────────────────────────── scrittura ─────────────────────────────

/** m·k + q scritto a mano; con m negativo e q positivo prima il numero: 6 − k. */
const kl = (m: number, q: number): Expr => linearCombination(m < 0 && q > 0 ? [[q, null], [m, k]] : [[m, k], [q, null]]);
/** |m|·k per una potenza di x: kx², 2kx. */
const kTimes = (m: number, power: Expr | null): Expr => (power === null ? (Math.abs(m) === 1 ? k : mul(Math.abs(m), k)) : Math.abs(m) === 1 ? mul(k, power) : mul(Math.abs(m), k, power));
const xPow = (deg: number): Expr | null => (deg === 0 ? null : deg === 1 ? x : pow(x, deg));

/** Il polinomio (o il primo membro) con i coefficienti in k. */
function polynomial(terms: readonly Term[]): Expr {
  return linearCombination(
    terms.flatMap(({ deg, m, q }): (readonly [number, Expr | null])[] => {
      const power = xPow(deg);
      if (m === 0) return [[q, power]];
      if (power === null) return m < 0 && q > 0 ? [[q, null], [m, k]] : [[m, k], [q, null]];
      if (q === 0) return [[Math.sign(m), kTimes(m, power)]];
      return m < 0 ? [[-1, mul(kl(-m, -q), power)]] : [[1, mul(kl(m, q), power)]];
    }),
  );
}
const poly = (terms: readonly Term[]): string => toLatex(polynomial(terms));
/** x − a: il divisore. */
const binomial = (a: number): string => toLatex(linearCombination([[1, x], [-a, null]]));
/** La condizione sui valori di k, come disuguaglianze. */
const kSet = (set: SolutionSet): string => setToInequalityLatex(set, { variable: "k" });
const inK = (p: UPoly): string => toLatex(upolyToExpr(p, "k"));
const REL: Readonly<Record<SignRelation, string>> = { ">": ">", ">=": "\\ge", "<": "<", "<=": "\\le" };

/** P(a) con la sostituzione per esteso: 2·(−1)³ + k·(−1)² − (−1) + 3. */
function substitution(terms: readonly Term[], a: number): string {
  const pieces = terms.map(({ deg, m, q }) => {
    const power = deg === 0 ? "" : deg === 1 ? pl(a) : `${pl(a)}^{${deg}}`;
    const [sign, size] = m === 0 ? [q, `${Math.abs(q)}`] : q === 0 ? [m, `${Math.abs(m) === 1 ? "" : Math.abs(m)}k`] : [m, `\\left(${toLatex(kl(Math.abs(m), m < 0 ? -q : q))}\\right)`];
    return { sign, text: power === "" ? size : m === 0 && Math.abs(q) === 1 ? power : `${size} \\cdot ${power}` };
  });
  return pieces.map(({ sign, text }, i) => (i === 0 ? (sign < 0 ? `-${text}` : text) : sign < 0 ? `- ${text}` : `+ ${text}`)).join(" ");
}

// ───────────────────────────── le catene ─────────────────────────────

type Part<S extends object> = ChainPart<S>;
const part = <S extends object>(skill: Part<S>["skill"], apply: Part<S>["apply"], steps: (before: S, after: S) => string, slips: Part<S>["slips"] = []): Part<S> => ({
  skill,
  apply,
  steps: (before, after): readonly SolutionStep[] => [{ text: steps(before, after) }],
  slips,
});

/** Lo stato del teorema del resto: il numero sostituito, poi P(a) = u·k + v, poi k. */
interface EvalState {
  readonly a: number;
  readonly u: number;
  readonly v: number;
}

/** P(a) = u·k + v. Con `flip` la potenza di quel grado cambia segno: (−1)³ = 1 oppure (−2)² = −4. */
function evaluate(terms: readonly Term[], a: number, flip?: number): { readonly u: number; readonly v: number } {
  const value = (deg: number): number => (deg === flip ? -1 : 1) * a ** deg;
  return { u: terms.reduce((sum, t) => sum + t.m * value(t.deg), 0), v: terms.reduce((sum, t) => sum + t.q * value(t.deg), 0) };
}

/** I primi due pezzi: quale numero si sostituisce, e il conto. Con `minor` gli errori sulle potenze vanno in fondo. */
function remainderParts(terms: readonly Term[], a: number, condition: string, minor = false): Part<EvalState>[] {
  const odd = terms.filter((t) => t.deg % 2 === 1).map((t) => t.deg);
  const even = terms.filter((t) => t.deg % 2 === 0 && t.deg > 0).map((t) => t.deg);
  return [
    part<EvalState>(REMAINDER, (s) => ({ ...s, a }), () => `**Il teorema del resto.** Il divisore $${binomial(a)}$ si annulla per $x = ${a}$: il resto è $P(${a})$. ${condition}`, [
      { error: "ALG.RUFFINI_SEGNO", apply: (s) => ({ ...s, a: -a }) },
    ]),
    part<EvalState>(
      REMAINDER,
      (s) => ({ ...s, ...evaluate(terms, s.a) }),
      (s, after) => {
        const values = toLatex(linearCombination(terms.flatMap(({ deg, m, q }): (readonly [number, Expr | null])[] => [[m * s.a ** deg, k], [q * s.a ** deg, null]])));
        const total = toLatex(kl(after.u, after.v));
        return `**Il conto.**${a < 0 ? " Le potenze pari di un numero negativo sono positive, quelle dispari negative." : ""} $P(${a})$ vale\n\n$$${substitution(terms, s.a)}$$\n\ncioè\n\n$$${values}${values === total ? "" : ` = ${total}`}$$`;
      },
      a < 0
        ? [
            ...odd.map((deg) => ({ error: "CALC.REGOLA_SEGNI" as const, apply: (s: EvalState) => ({ ...s, ...evaluate(terms, s.a, deg) }), minor })),
            ...even.map((deg) => ({ error: "CALC.MENO_POTENZA" as const, apply: (s: EvalState) => ({ ...s, ...evaluate(terms, s.a, deg) }), minor })),
          ]
        : [],
    ),
  ];
}

interface NumberState extends EvalState {
  readonly k: Rational | null;
}

function remainderChain({ terms, a, r }: Extract<Model, { form: "remainder" }>): Part<NumberState>[] {
  const parts = remainderParts(terms, a, r === 0 ? `Divisibile vuol dire resto $0$: $P(${a}) = 0$.` : `Deve essere $P(${a}) = ${r}$.`) as unknown as Part<NumberState>[];
  return [
    ...parts,
    part<NumberState>(
      PARAMETER,
      (s) => ({ ...s, k: s.u === 0 ? null : R(r - s.v, s.u) }),
      (s, after) => {
        const right = s.v === 0 || r === 0 ? `${r - s.v}` : `${r} ${s.v > 0 ? "-" : "+"} ${Math.abs(s.v)} = ${r - s.v}`;
        return s.u === 1 && s.v === 0 ? `**L'equazione in $k$.** Deve essere $k = ${r}$.` : `**L'equazione in $k$.** $${toLatex(kl(s.u, s.v))} = ${r}$, quindi $${toLatex(kl(s.u, 0))} = ${right}$${s.u === 1 ? "" : ` e $k = ${nl(after.k as Rational)}$`}.`;
      },
      [
        { error: "CALC.SEGNO_TRASPORTO", apply: (s) => (s.u === 0 || s.v === 0 ? null : { ...s, k: R(r + s.v, s.u) }) },
        {
          error: "LOG.ALTRA_DOMANDA",
          late: true,
          apply: (s) => (s.u === 0 || r === 0 ? null : { ...s, k: R(-s.v, s.u) }),
          note: `Con questo $k$ il resto è $0$, cioè il polinomio è divisibile. Il testo dà un altro resto: $P(${a})$ va messo uguale a $${r}$.`,
        },
      ],
    ),
  ];
}

interface OtherState extends NumberState {
  readonly out: Rational | null;
}

/** P(value) con il numero trovato al posto di k; con `flip` la potenza di quel grado cambia segno. */
function valueWith(terms: readonly Term[], value: Rational, point: number, flip?: number): Rational {
  const { u, v } = evaluate(terms, point, flip);
  return value.mul(u).add(v);
}

function otherChain({ terms, a, b }: Extract<Model, { form: "other" }>): Part<OtherState>[] {
  const known = remainderChain({ form: "remainder", terms, a, r: 0 }) as unknown as Part<OtherState>[];
  const found = (s: OtherState): readonly Term[] => terms.map(({ deg, m, q }) => ({ deg, m: 0, q: Number((s.k as Rational).mul(m).add(q).n) }));
  return [
    ...known,
    part<OtherState>(
      REMAINDER,
      (s) => ({ ...s, out: s.k && valueWith(terms, s.k, b) }),
      (s, after) => `**L'altro resto.** Con $k = ${nl(s.k as Rational)}$ il polinomio è $P(x) = ${poly(present(found(s)))}$. Il resto della divisione per $${binomial(b)}$ è $P(${b})$:\n\n$$${substitution(present(found(s)), b)} = ${nl(after.out as Rational)}$$`,
      [
        { error: "ALG.RUFFINI_SEGNO", apply: (s) => ({ ...s, out: s.k && valueWith(terms, s.k, -b) }) },
        ...(b < 0 ? [{ error: "CALC.MENO_POTENZA" as const, apply: (s: OtherState) => ({ ...s, out: s.k && valueWith(terms, s.k, b, 2) }) }, { error: "CALC.REGOLA_SEGNI" as const, apply: (s: OtherState) => ({ ...s, out: s.k && valueWith(terms, s.k, b, 3) }) }] : []),
      ],
    ),
    part<OtherState>(null, (s) => s, (s) => `**La domanda.** Il valore di $k$ serviva solo per arrivarci: il testo chiede il secondo resto, $${nl(s.out as Rational)}$.`, [{ error: "LOG.ALTRA_DOMANDA", apply: (s) => ({ ...s, out: s.k }) }]),
  ];
}

/** Quanti valori di k vanno bene: tutti, nessuno, uno. */
type Verdict = "all" | "none" | Rational;
interface VerdictState extends EvalState {
  readonly verdict: Verdict | null;
}
const verdictOf = ({ u, v }: EvalState): Verdict => (u !== 0 ? R(-v, u) : v === 0 ? "all" : "none");
const verdictText = (verdict: Verdict): string => (verdict === "all" ? "per ogni valore di $k$" : verdict === "none" ? "per nessun valore di $k$" : `solo per $k = ${nl(verdict)}$`);
const sameVerdict = (a: Verdict, b: Verdict): boolean => (typeof a === "string" || typeof b === "string" ? a === b : a.eq(b));

function divisibleChain({ terms, a }: Extract<Model, { form: "divisible" }>): Part<VerdictState>[] {
  // Se i termini con k si cancellano, l'errore da vedere è quello su 0·k.
  const parts = remainderParts(terms, a, `Divisibile vuol dire resto $0$: $P(${a}) = 0$.`, evaluate(terms, a).u === 0) as unknown as Part<VerdictState>[];
  return [
    ...parts,
    part<VerdictState>(
      PARAMETER,
      (s) => ({ ...s, verdict: verdictOf(s) }),
      ({ u, v }, { verdict }) =>
        u !== 0
          ? `**L'equazione in $k$.** $${toLatex(kl(u, v))} = 0$ ha una soluzione sola, $k = ${nl(verdict as Rational)}$.`
          : `**L'equazione in $k$.** I termini con $k$ si cancellano: resta ${v === 0 ? "$0 \\cdot k = 0$, vera qualunque sia $k$: ogni valore va bene" : `$0 \\cdot k ${v > 0 ? "+" : "-"} ${Math.abs(v)} = 0$, cioè $${v} = 0$, falsa qualunque sia $k$: nessun valore va bene`}.`,
      [
        { error: "ALG.ZERO_PER_X", apply: (s) => (s.u === 0 ? { ...s, verdict: R(-s.v) } : null) },
        { error: "ALG.ZERO_PER_X", apply: (s) => (s.u === 0 ? { ...s, verdict: s.v === 0 ? "none" : "all" } : null) },
        { error: "CALC.SEGNO_TRASPORTO", apply: (s) => (s.u === 0 || s.v === 0 ? null : { ...s, verdict: R(s.v, s.u) }) },
      ],
    ),
  ];
}

/** Lo stato delle domande sulle soluzioni: Δ in k, il verso, i valori di k. */
interface DeltaState {
  readonly delta: UPoly;
  readonly rel: SignRelation;
  readonly set: SolutionSet;
}
const START_DELTA: DeltaState = { delta: upoly(1), rel: ">", set: emptySet };

const ASK_REL: Readonly<Record<Ask, SignRelation>> = { real: ">=", distinct: ">", none: "<" };
const ASK_TEXT: Readonly<Record<Ask, string>> = { real: "ha soluzioni reali", distinct: "ha due soluzioni reali distinte", none: "non ha soluzioni reali" };

const rootsTerms = ({ p, q, s }: Extract<Model, { form: "roots" }>): Term[] => [{ deg: 2, m: 0, q: 1 }, { deg: 1, m: 1, q: p }, { deg: 0, m: q, q: s }];

/** Δ ⋛ 0 con Δ di secondo grado in k e primo coefficiente 1: fuori o dentro dagli zeri. */
const deltaPiece = <S extends DeltaState>(title: string): Part<S> =>
  part<S>(
    QUADRATIC,
    (s) => ({ ...s, set: polySet(s.delta, s.rel) }),
    (s, after) => {
      const [first, second] = zerosOf(s.delta) as [Rational, Rational];
      return `**${title}** Gli zeri di $${inK(s.delta)}$ sono $${nl(first)}$ e $${nl(second)}$, e il primo coefficiente è positivo: il trinomio è ${s.rel.startsWith(">") ? "positivo fuori dagli zeri" : "negativo tra gli zeri"}. Quindi $${kSet(after.set)}$.`;
    },
    [
      // Dentro al posto di fuori.
      { error: "DISEQ.SECONDO_GRADO", apply: (s) => ({ ...s, set: polySet(s.delta, s.rel === ">" ? "<" : s.rel === ">=" ? "<=" : s.rel === "<" ? ">" : ">=") }) },
      // Gli zeri con il segno dei numeri nei fattori.
      { error: "ALG.SEGNI_FATTORI", apply: (s) => ({ ...s, set: polySet(upoly(...s.delta.map((c, i) => (i === 1 ? c.neg() : c))), s.rel) }) },
    ],
  );

/** I due zeri razionali di un trinomio in k con primo coefficiente 1, in ordine; null se non ci sono. */
function zerosOf(p: UPoly): readonly [Rational, Rational] | null {
  const [c, b] = [p[0] ?? R(0), p[1] ?? R(0)];
  const root = Surd.sqrt(b.mul(b).sub(c.mul(4)).abs());
  if (b.mul(b).sub(c.mul(4)).sign() <= 0 || !root.isRational()) return null;
  const value = root.toRational() as Rational;
  return [b.neg().sub(value).div(2), b.neg().add(value).div(2)];
}

function rootsChain({ p, q, s, ask }: Extract<Model, { form: "roots" }>): Part<DeltaState>[] {
  const [b, c] = [kl(1, p), kl(q, s)];
  const delta = upoly(p * p - 4 * s, 2 * p - 4 * q, 1);
  const square = p === 0 ? "k^{2}" : `\\left(${toLatex(b)}\\right)^{2}`;
  const last = s === 0 ? toLatex(kl(-4 * q, 0)) : `- 4\\left(${toLatex(c)}\\right)`;
  return [
    part<DeltaState>(
      PARAMETER,
      (state) => ({ ...state, delta }),
      () => `**Il discriminante.** Il coefficiente di $x^2$ è $1$, quello di $x$ è $${toLatex(b)}$, il termine noto $${toLatex(c)}$.\n\n$$\\Delta = ${square} ${s === 0 ? (q > 0 ? last : `+ ${last}`) : last}$$\n\n$$\\Delta = ${inK(delta)}$$`,
      [
        { error: "ALG.QUADRATO_BINOMIO", apply: (state) => (p === 0 ? null : { ...state, delta: upoly(p * p - 4 * s, -4 * q, 1) }) },
        { error: "CALC.MENO_PARENTESI", apply: (state) => (s === 0 ? null : { ...state, delta: upoly(p * p + 4 * s, 2 * p - 4 * q, 1) }) },
        { error: "CALC.REGOLA_SEGNI", apply: (state) => ({ ...state, delta: upoly(p * p + 4 * s, 2 * p + 4 * q, 1) }) },
      ],
    ),
    part<DeltaState>(PARAMETER, (state) => ({ ...state, rel: ASK_REL[ask] }), () => `**La condizione.** L'equazione ${ASK_TEXT[ask]} quando $\\Delta ${REL[ASK_REL[ask]]} 0$.${ask === "real" ? " Con $\\Delta = 0$ le soluzioni sono reali e coincidenti: l'uguale si tiene." : ask === "distinct" ? " Con $\\Delta = 0$ le soluzioni coincidono: l'uguale non va bene." : " Con $\\Delta = 0$ una soluzione reale c'è: l'uguale non va bene."}`, [
      { error: "DISEQ.ESTREMI", apply: (state) => ({ ...state, rel: otherStrictness(ASK_REL[ask]) }) },
    ]),
    deltaPiece<DeltaState>("La disequazione in $k$."),
  ];
}

const leadingTerms = ({ a, b, c }: Extract<Model, { form: "leading" }>): Term[] => [{ deg: 2, m: 1, q: a }, { deg: 1, m: 2, q: 2 * b }, { deg: 0, m: 1, q: c }];
const without = (value: number): RealSet => realSet(lessThan(value), greaterThan(value));

interface LeadingState extends DeltaState {
  /** Il valore di k tolto perché annulla il coefficiente di x²; null se non ci si è pensato. */
  readonly excluded: number | null;
}

function leadingChain(model: Extract<Model, { form: "leading" }>): Part<LeadingState>[] {
  const { a, b, c } = model;
  const [slope, constant] = [2 * b - a - c, b * b - a * c];
  const reduced = upoly(constant, slope);
  const product = `${a === 0 ? "k" : `\\left(${toLatex(kl(1, a))}\\right)`}${c === 0 ? " \\cdot k" : `\\left(${toLatex(kl(1, c))}\\right)`}`;
  return [
    part<LeadingState>(
      PARAMETER,
      (s) => ({ ...s, excluded: -a }),
      () => `**Il primo coefficiente.** $k$ è anche nel coefficiente di $x^2$, $${toLatex(kl(1, a))}$, che si annulla per $k = ${-a}$: lì l'equazione è di primo grado e non può avere due soluzioni. Quindi $k \\ne ${-a}$.`,
      [
        { error: "ALG.PARAMETRO_COEFFICIENTE", apply: (s) => ({ ...s, excluded: null }), essential: true },
        { error: "CALC.SEGNO_TRASPORTO", apply: (s) => (a === 0 ? null : { ...s, excluded: a }), minor: true },
      ],
    ),
    part<LeadingState>(
      PARAMETER,
      (s) => ({ ...s, delta: reduced }),
      () => `**Il discriminante.** Il coefficiente di $x$ è $2${b === 0 ? "k" : `\\left(${toLatex(kl(1, b))}\\right)`}$, pari: basta $\\dfrac{\\Delta}{4}$.\n\n$$\\dfrac{\\Delta}{4} = ${b === 0 ? "k^{2}" : `\\left(${toLatex(kl(1, b))}\\right)^{2}`} - ${product} = ${toLatex(kl(slope, constant))}$$\n\nI termini con $k^2$ si cancellano.`,
      [{ error: "ALG.QUADRATO_BINOMIO", apply: (s) => (b === 0 || a + c === 0 ? null : { ...s, delta: upoly(constant, -a - c) }) }],
    ),
    part<LeadingState>(
      PARAMETER,
      (s) => ({ ...s, rel: ">", set: polySet(s.delta, ">") }),
      (_, after) => `**La disequazione in $k$.** Due soluzioni distinte: $${toLatex(kl(slope, constant))} > 0$, cioè $${kSet(after.set)}$.${slope < 0 ? " Si divide per un numero negativo, e il verso si inverte." : ""}`,
      [
        { error: "DISEQ.VERSO_NON_INVERTITO", apply: (s) => (slope < 0 ? { ...s, set: polySet(s.delta, "<") } : null) },
        { error: "DISEQ.ESTREMI", apply: (s) => ({ ...s, set: polySet(s.delta, ">=") }) },
      ],
    ),
    part<LeadingState>(
      null,
      (s) => (s.excluded === null ? s : { ...s, set: setIntersection(s.set, without(s.excluded)) }),
      (s, after) => `**Le due condizioni insieme.** $${kSet(s.set)}$, tolto $k = ${-a}$: $${kSet(after.set)}$.`,
    ),
  ];
}

// ───────────────────────────── le rette ─────────────────────────────

/** Le due rette come [a, b, c], ognuno m·k + q. Con `place` "y": ax + by + k = 0 e max + ky + c2 = 0. */
type Coefficients = readonly [readonly [number, number], readonly [number, number], readonly [number, number]];
function linesOf({ a, b, m, c1, c2, place }: Extract<Model, { form: "lines" }>): readonly [Coefficients, Coefficients] {
  return place === "y" ? [[[0, a], [0, b], [1, 0]], [[0, m * a], [1, 0], [0, c2]]] : [[[1, 0], [0, b], [0, c1]], [[0, a], [0, m * b], [0, c2]]];
}
const lineLatex = (line: Coefficients): string =>
  `${toLatex(
    linearCombination(
      line.map(([m, q], i): readonly [number, Expr | null] => {
        const unknown = at([x, sym("y"), null], i);
        return m === 0 ? [q, unknown] : [Math.sign(m), kTimes(m, unknown)];
      }),
    ),
  )} = 0`;

/** Che cosa succede: per quel valore di k le rette sono parallele distinte o coincidono; oppure mai parallele (null). */
interface LinesVerdict {
  readonly k: Rational;
  readonly coincide: boolean;
}
interface LinesState {
  readonly special: Rational;
  readonly verdict: LinesVerdict | "always" | null;
}
const linesText = (verdict: LinesVerdict | "always"): string =>
  verdict === "always" ? "si incontrano in un punto per ogni valore di $k$" : `per $k = ${nl(verdict.k)}$ ${verdict.coincide ? "coincidono" : "sono parallele e distinte"}, per ogni altro $k$ si incontrano in un punto`;

/** Per quel k i termini noti seguono la proporzione dei coefficienti? */
const constantsAgree = ({ m, c1, c2, place }: Extract<Model, { form: "lines" }>, value: Rational): boolean => (place === "y" ? value.mul(m).eq(c2) : c2 === m * c1);

function linesChain(model: Extract<Model, { form: "lines" }>): Part<LinesState>[] {
  const { a, b, m, c1, c2, place } = model;
  const right = place === "y" ? R(m * b) : R(a, m);
  const inverted = place === "y" ? R(b, m) : R(a * m);
  const cross = place === "y" ? `${pl(a)} \\cdot k - ${pl(m * a)} \\cdot ${pl(b)} = 0` : `k \\cdot ${pl(m * b)} - ${pl(a)} \\cdot ${pl(b)} = 0`;
  return [
    part<LinesState>(LINES, (s) => ({ ...s, special: right }), () => `**Quando sono parallele.** Due rette sono parallele (o coincidono) se i coefficienti di $x$ e di $y$ sono proporzionali, cioè se il prodotto in croce è $0$: $${cross}$, che dà $k = ${nl(right)}$. Per ogni altro $k$ si incontrano in un punto.`, [
      { error: "ALG.COEFFICIENTE_INVERTITO", apply: (s) => ({ ...s, special: inverted }) },
      { error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, special: right.neg() }) },
    ]),
    part<LinesState>(
      SYSTEMS,
      (s) => ({ ...s, verdict: { k: s.special, coincide: constantsAgree(model, s.special) } }),
      (s) => {
        const first = place === "y" ? implicitLatex(a, b, s.special) : implicitLatex(s.special, b, c1);
        const second = place === "y" ? implicitLatex(m * a, s.special, c2) : implicitLatex(a, m * b, c2);
        const known = place === "y" ? s.special : R(c1);
        return `**I termini noti.** Con $k = ${nl(s.special)}$ le rette sono $${first}$ e $${second}$. I coefficienti di $x$ e $y$ della seconda sono quelli della prima per $${m}$; il termine noto della prima per $${m}$ fa $${nl(known.mul(m))}$, e quello della seconda è $${c2}$: ${constantsAgree(model, s.special) ? "è la stessa retta" : "sono parallele e distinte"}.`;
      },
      [
        { error: "ALG.SISTEMA_TERMINI_NOTI", apply: (s) => ({ ...s, verdict: { k: s.special, coincide: !constantsAgree(model, s.special) } }) },
        { error: "ALG.PARAMETRO_COEFFICIENTE", rare: true, apply: (s) => ({ ...s, verdict: "always" }) },
      ],
    ),
  ];
}

// ───────────────────────────── due condizioni insieme ─────────────────────────────

/** I coefficienti di x² − 2(k − h)x + t(k − h) + m. */
const signsTerms = ({ h, t, m }: Extract<Model, { form: "signs" }>): Term[] => [{ deg: 2, m: 0, q: 1 }, { deg: 1, m: -2, q: 2 * h }, { deg: 0, m: t, q: m - t * h }];

interface SignsState extends DeltaState {
  /** I k per cui somma e prodotto hanno il segno giusto. */
  readonly sum: SolutionSet;
  readonly product: SolutionSet;
}

function signsChain(model: Extract<Model, { form: "signs" }>): Part<SignsState>[] {
  const { h, t, m, positive } = model;
  const last = m - t * h;
  // Δ/4 = (k − h)² − (tk + last).
  const delta = upoly(h * h - last, -2 * h - t, 1);
  const half_ = h === 0 ? "k^{2}" : `\\left(${toLatex(kl(1, -h))}\\right)^{2}`;
  const c = toLatex(kl(t, last));
  const sum: SignRelation = positive ? ">" : "<";
  const productSet = (rel: SignRelation): SolutionSet => polySet(upoly(last, t), rel);
  return [
    part<SignsState>(
      PARAMETER,
      (s) => ({ ...s, delta }),
      () => `**Il discriminante.** Il coefficiente di $x$ è pari: basta $\\dfrac{\\Delta}{4}$.\n\n$$\\dfrac{\\Delta}{4} = ${half_} - \\left(${c}\\right) = ${inK(delta)}$$`,
      [
        { error: "ALG.QUADRATO_BINOMIO", apply: (s) => (h === 0 ? null : { ...s, delta: upoly(h * h - last, -t, 1) }) },
        { error: "CALC.MENO_PARENTESI", apply: (s) => (last === 0 || t === 0 ? null : { ...s, delta: upoly(h * h + last, -2 * h - t, 1) }) },
      ],
    ),
    part<SignsState>(
      PARAMETER,
      (s) => ({ ...s, rel: ">" }),
      () => "**La prima condizione.** Le soluzioni devono essere distinte: $\\dfrac{\\Delta}{4} > 0$, senza l'uguale.",
      [{ error: "DISEQ.ESTREMI", apply: (s) => ({ ...s, rel: ">=" }) }],
    ),
    deltaPiece<SignsState>("La disequazione in $k$."),
    part<SignsState>(
      PARAMETER,
      (s) => ({ ...s, sum: polySet(upoly(-h, 1), sum), product: productSet(">") }),
      (_, after) =>
        `**Somma e prodotto.** Le soluzioni sono tutte e due ${positive ? "positive" : "negative"} se il prodotto è positivo e la somma è ${positive ? "positiva" : "negativa"}. Prodotto: $${c} > 0$${t === 0 ? ", sempre vero" : `, cioè $${kSet(after.product)}$`}. Somma: $${h === 0 ? "2k" : `2\\left(${toLatex(kl(1, -h))}\\right)`} ${sum} 0$, cioè $${kSet(after.sum)}$.`,
      [
        // La somma presa come b, senza cambiare segno.
        { error: "ALG.SOMMA_PRODOTTO", apply: (s) => ({ ...s, sum: polySet(upoly(-h, 1), positive ? "<" : ">"), product: productSet(">") }) },
        { error: "ALG.SOMMA_PRODOTTO", apply: (s) => ({ ...s, sum: polySet(upoly(-h, 1), sum), product: productSet("<") }) },
      ],
    ),
    part<SignsState>(
      PARAMETER,
      (s) => ({ ...s, set: setIntersection(setIntersection(s.set, s.sum), s.product) }),
      (s, after) => `**Le condizioni insieme.** Devono valere tutte: $${kSet(s.set)}$; $${kSet(s.sum)}$${t === 0 ? "" : `; $${kSet(s.product)}$`}. Restano i valori $${kSet(after.set)}$.`,
      [
        {
          error: "LOG.ALTRA_DOMANDA",
          common: true,
          apply: (s) => ({ ...s, set: setIntersection(s.sum, s.product) }),
          note: "Manca una condizione. Somma e prodotto dicono che segno hanno le soluzioni **se ci sono**: per averne due, reali e distinte, serve anche $\\Delta > 0$.",
        },
        {
          error: "LOG.ALTRA_DOMANDA",
          common: true,
          apply: (s) => s,
          note: `Mancano due condizioni. $\\Delta > 0$ dice che le soluzioni sono reali e distinte, non che segno hanno: servono anche il prodotto positivo e la somma ${positive ? "positiva" : "negativa"}.`,
        },
        { error: "DISEQ.UNIONE_INTERSEZIONE", apply: (s) => ({ ...s, set: setUnion(s.set, setIntersection(s.sum, s.product)) }) },
      ],
    ),
  ];
}

/** Due condizioni di divisibilità: due equazioni in h e k. */
interface DoubleState {
  readonly roots: readonly [number, number];
  /** Ogni riga: h·a² + k·a = right. */
  readonly rows: readonly (readonly [number, number, number])[];
  readonly solution: readonly [Rational, Rational] | null;
  readonly answer: Rational | null;
}

function doubleChain({ l, r, s, c, ask }: Extract<Model, { form: "double" }>): Part<DoubleState>[] {
  const row = (a: number, cube = 1, square = 1): readonly [number, number, number] => [square * a * a, a, -(c + cube * l * a ** 3)];
  const equation = (a: number): string => {
    const [p, q, right] = row(a);
    return `${toLatex(linearCombination([[p, sym("h")], [q, k]]))} = ${right}`;
  };
  const cubic = l === 1 ? "" : `${l} \\cdot `;
  const conditions = (a: number): string => `P(${a}) = ${cubic}${pl(a)}^{3} + h \\cdot ${pl(a)}^{2} + k \\cdot ${pl(a)} ${c < 0 ? "-" : "+"} ${Math.abs(c)} = 0`;
  const solve = (rows: DoubleState["rows"]): DoubleState["solution"] => {
    const found = solveExact(rows);
    return found ? [at(found, 0), at(found, 1)] : null;
  };
  const negative = r < 0 ? 0 : 1;
  const root = negative === 0 ? r : s;
  return [
    part<DoubleState>(REMAINDER, (state) => ({ ...state, roots: [r, s] }), () => `**Il teorema del resto, due volte.** I divisori si annullano per $x = ${r}$ e per $x = ${s}$: deve essere $P(${r}) = 0$ e $P(${s}) = 0$.`, [
      { error: "ALG.RUFFINI_SEGNO", apply: (state) => ({ ...state, roots: [-r, -s] }) },
    ]),
    part<DoubleState>(
      REMAINDER,
      (state) => ({ ...state, rows: state.roots.map((a) => row(a)) }),
      () => `**Le due equazioni.**\n\n$$${conditions(r)}$$\n\n$$${conditions(s)}$$\n\nCon i numeri a destra: $${equation(r)}$ e $${equation(s)}$.`,
      root < 0
        ? [
            { error: "CALC.REGOLA_SEGNI", apply: (state) => ({ ...state, rows: state.roots.map((a, i) => (i === negative ? row(a, -1) : row(a))) }) },
            { error: "CALC.MENO_POTENZA", apply: (state) => ({ ...state, rows: state.roots.map((a, i) => (i === negative ? row(a, 1, -1) : row(a))) }) },
          ]
        : [],
    ),
    part<DoubleState>(
      ELIMINATION,
      (state) => ({ ...state, solution: solve(state.rows) }),
      (state, after) => {
        const simple = state.rows.map(([p, q, right], i) => {
          const a = at(state.roots, i);
          return right % a === 0 ? `$${toLatex(linearCombination([[p / a, sym("h")], [q / a, k]]))} = ${right / a}$` : `$${equation(a)}$`;
        });
        const [h0, k0] = after.solution as readonly [Rational, Rational];
        return `**Il sistema.** Dividendo ogni equazione per il coefficiente di $k$: ${simple.join(" e ")}. Sottraendole, $k$ sparisce: si trova $h = ${nl(h0)}$, e poi $k = ${nl(k0)}$.`;
      },
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (state) => ({ ...state, solution: solve(state.rows.map(([p, q, right]) => [p, q, -right])) }) }],
    ),
    part<DoubleState>(
      null,
      (state) => ({ ...state, answer: state.solution && state.solution[ask === "h" ? 0 : 1] }),
      (state, after) => `**La domanda.** Il testo chiede $${ask}$: $${nl(after.answer as Rational)}$. **Controllo**: $${toLatex(linearCombination([[l, pow(x, 3)], [(state.solution as readonly [Rational, Rational])[0], pow(x, 2)], [(state.solution as readonly [Rational, Rational])[1], x], [c, null]]))}$ si annulla per $x = ${r}$ e per $x = ${s}$.`,
      [
        { error: "LOG.ALTRA_DOMANDA", apply: (state) => ({ ...state, answer: state.solution && state.solution[ask === "h" ? 1 : 0] }) },
        { error: "LOG.ALTRA_DOMANDA", apply: (state) => ({ ...state, answer: state.solution && state.solution[0].add(state.solution[1]) }), minor: true },
      ],
    ),
  ];
}

// ───────────────────────────── dalla catena alla risposta ─────────────────────────────

/** Risposta e passaggi di un modello, qualunque sia il tipo della risposta. */
interface Solved {
  /** Le sbagliate previste dipendono dal livello. */
  readonly answer: (level: Level) => AnswerSpec;
  readonly count: number;
  readonly steps: readonly SolutionStep[];
}

const LIMITS = { maxInteger: 60, maxDenominator: 12 } as const;
const cleanNumber = (value: Rational | null): Rational | null => (value !== null && isClean(value, 40, 6) ? value : null);
/** Estremi razionali e puliti, niente insiemi vuoti e niente ℝ: come opzioni si scarterebbero da soli. */
function cleanSet(set: SolutionSet): SolutionSet | null {
  if (set.kind !== "realset" || set.pieces.length === 0) return null;
  const ends = set.pieces.flatMap(({ lower, upper }) => [lower, upper]).filter((e): e is Expr => typeof e !== "string");
  return ends.length > 0 && ends.every((e) => e.kind === "num" && isClean(e.value, 30, 6)) ? set : null;
}

/** Le sbagliate che servono al livello: al 4 anche quelle con due sviste. */
const wrongsOf = <V>(level: Level, composite: Composite<V>): readonly ExpectedWrong<V>[] => (level === 4 ? tolWrongsOf(composite) : composite.wrong);

const numberSpec = (composite: Composite<Rational>): Solved => ({
  answer: (level) => ({ kind: "number", mode: exact, correct: num(composite.correct), wrong: wrongsOf(level, composite).map((w) => ({ ...w, value: num(w.value) })) }),
  count: composite.count,
  steps: composite.steps,
});
const setSpec = (composite: Composite<SolutionSet>): Solved => ({ answer: (level) => ({ kind: "set", variable: "k", correct: composite.correct, wrong: wrongsOf(level, composite) }), count: composite.count, steps: composite.steps });
const choiceSpec = <V>(composite: Composite<V>, text: (value: V) => string): Solved => ({
  answer: (level) => ({ kind: "choice", correct: text(composite.correct), wrong: wrongsOf(level, composite).map((w) => ({ ...w, value: text(w.value) })) }),
  count: composite.count,
  steps: composite.steps,
});

function solve(model: Model): Solved | null {
  const evaluation: EvalState = { a: 0, u: 0, v: 0 };
  switch (model.form) {
    case "remainder": {
      const found = compose<NumberState, Rational>({ ...evaluation, k: null }, remainderChain(model), (s) => cleanNumber(s.k), (correct, list) => distinctWrong(correct, list, (a, b) => a.eq(b)));
      return found && numberSpec(found);
    }
    case "other": {
      const found = compose<OtherState, Rational>({ ...evaluation, k: null, out: null }, otherChain(model), (s) => cleanNumber(s.out), (correct, list) => distinctWrong(correct, list, (a, b) => a.eq(b)));
      return found && numberSpec(found);
    }
    case "divisible": {
      const found = compose<VerdictState, Verdict>(
        { ...evaluation, verdict: null },
        divisibleChain(model),
        ({ verdict }) => (verdict === null || typeof verdict === "string" ? verdict : cleanNumber(verdict)),
        (correct, list) => distinctWrong(correct, list, sameVerdict),
      );
      return found && choiceSpec(found, verdictText);
    }
    case "roots": {
      const found = compose<DeltaState, SolutionSet>(START_DELTA, rootsChain(model), (s) => cleanSet(s.set), distinctWrongSets);
      return found && setSpec(found);
    }
    case "leading": {
      const found = compose<LeadingState, SolutionSet>({ ...START_DELTA, excluded: null }, leadingChain(model), (s) => cleanSet(s.set), distinctWrongSets);
      return found && setSpec(found);
    }
    case "lines": {
      const same = (a: LinesVerdict | "always", b: LinesVerdict | "always"): boolean => linesText(a) === linesText(b);
      const found = compose<LinesState, LinesVerdict | "always">(
        { special: R(0), verdict: null },
        linesChain(model),
        ({ verdict }) => (verdict === null || verdict === "always" ? verdict : cleanNumber(verdict.k) && verdict),
        (correct, list) => distinctWrong(correct, list, same),
      );
      return found && choiceSpec(found, linesText);
    }
    case "signs": {
      const found = compose<SignsState, SolutionSet>({ ...START_DELTA, sum: emptySet, product: emptySet }, signsChain(model), (s) => cleanSet(s.set), distinctWrongSets);
      return found && setSpec(found);
    }
    case "double": {
      const found = compose<DoubleState, Rational>(
        { roots: [0, 0], rows: [], solution: null, answer: null },
        doubleChain(model),
        (s) => cleanNumber(s.answer),
        (correct, list) => distinctWrong(correct, list, (a, b) => a.eq(b)),
      );
      return found && numberSpec(found);
    }
  }
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["remainder"],
  3: ["roots", "leading"],
  4: ["other", "other", "divisible", "divisible", "divisible", "roots", "leading", "lines", "lines"],
  5: ["signs", "signs", "double"],
};
type Plan = { readonly form: Form; readonly verdict: "all" | "none" | "one" };

/** Un termine con il solo numero, oppure con k. */
const plain = (deg: number, q: number): Term => ({ deg, m: 0, q });
const withK = (deg: number, m: number, q = 0): Term => ({ deg, m, q });
const present = (terms: readonly Term[]): Term[] => terms.filter((t) => t.m !== 0 || t.q !== 0);

function buildForm(level: Level, { form, verdict }: Plan, rng: Rng_): Model | null {
  switch (form) {
    case "remainder": {
      const a = rng.pick([-1, -2, -3, -1, -2]);
      const l = rng.pick([1, 1, 2, -1, 3]);
      const c = rng.intExcept(-9, 9, [0]);
      const n = rng.intExcept(-6, 6, []);
      // k è davanti a x² o a x.
      const place = rng.pick(["square", "linear"] as const);
      const terms = present(place === "square" ? [plain(3, l), withK(2, 1), plain(1, n), plain(0, c)] : [plain(3, l), plain(2, n), withK(1, 1), plain(0, c)]);
      const { u, v } = evaluate(terms, a);
      const value = rng.int(-9, 9);
      const r = rng.bool() ? 0 : u * value + v;
      return u !== 0 && Math.abs(r) <= 20 && (r - v) % u === 0 ? { form, terms, a, r } : null;
    }
    case "other": {
      const [a, b] = rng.sample([-1, -1, -2, 1, 2, -3, 3], 2) as [number, number];
      const l = rng.pick([1, 1, 2, -1, 3]);
      const c = rng.intExcept(-9, 9, [0]);
      const n = rng.intExcept(-6, 6, [0]);
      // k è davanti a una potenza, in un binomio, oppure in due termini.
      const place = rng.pick(["square", "linear", "binomial", "twice"] as const);
      const terms = present(
        place === "square"
          ? [plain(3, l), withK(2, 1), plain(1, n), plain(0, c)]
          : place === "linear"
            ? [plain(3, l), plain(2, n), withK(1, 1), plain(0, c)]
            : place === "binomial"
              ? [plain(3, l), withK(2, 1, rng.intExcept(-4, 4, [0])), plain(1, n), plain(0, c)]
              : [plain(3, l), withK(2, 1), withK(1, rng.pick([-1, 2, -2])), plain(0, c)],
      );
      const { u, v } = evaluate(terms, a);
      const value = u === 0 || v % u !== 0 ? null : -v / u;
      return a !== b && value !== null && value !== 0 && Math.abs(value) <= 9 && Math.abs(valueWith(terms, R(value), b).toNumber()) <= 40 ? { form, terms, a, b } : null;
    }
    case "divisible": {
      const a = rng.pick([-1, -1, -2, -2, -3, 1, 2]);
      const l = rng.pick([1, 1, 2, -1]);
      // Con k(x² − ax) i termini con k si annullano in a; con k(x² + ax) si annullano in −a: lì sbaglia chi cambia segno.
      const same = verdict === "one" ? 1 : -1;
      const n = rng.int(-6, 6);
      const c = verdict === "all" ? -(l * a ** 3 + n * a) : rng.intExcept(-12, 12, [0]);
      const terms = present([plain(3, l), withK(2, 1), withK(1, same * a, n), plain(0, c)]);
      const { u, v } = evaluate(terms, a);
      const fits = verdict === "one" ? u !== 0 && v % u === 0 : u === 0 && (v === 0) === (verdict === "all");
      return fits && c !== 0 ? { form, terms, a } : null;
    }
    case "roots": {
      const [r1, r2] = [rng.int(-9, 8), rng.int(-9, 9)];
      const q = rng.pick([1, 1, 2, -1]);
      const p = 2 * q - (r1 + r2) / 2;
      const s = (p * p - r1 * r2) / 4;
      return r1 < r2 && Number.isInteger(p) && Number.isInteger(s) && Math.abs(p) <= 8 && Math.abs(s) <= 20 ? { form, p, q, s, ask: rng.pick(["real", "distinct", "none"] as const) } : null;
    }
    case "leading": {
      const [a, b, c] = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-6, 6)];
      const slope = 2 * b - a - c;
      return slope !== 0 && Math.abs(slope) <= 6 && a !== b && a !== c ? { form, a, b, c } : null;
    }
    case "lines": {
      const place = rng.pick(["y", "x"] as const);
      const [m, b] = [rng.pick([2, 3, -2, 4, -3]), rng.intExcept(-6, 6, [0, 1, -1])];
      const a = place === "y" ? rng.intExcept(-5, 5, [0]) : m * rng.intExcept(-5, 5, [0]);
      const c1 = rng.intExcept(-6, 6, [0]);
      const follow = place === "y" ? m * m * b : m * c1;
      const c2 = rng.bool() ? follow : rng.pick([follow, m, 2 * m, 3 * m, -m, 5, 7, -5]);
      return Math.abs(c2) <= 60 && c2 !== 0 && Math.abs(b) !== Math.abs(a) ? { form, a, b, m, c1, c2, place } : null;
    }
    case "signs": {
      // Gli zeri di Δ/4 in k − h: r1 + r2 = t, r1·r2 = −m.
      const [h, r1, r2] = [rng.int(-3, 3), rng.int(-6, 5), rng.int(-5, 6)];
      return r1 < r2 ? { form, h, t: r1 + r2, m: -r1 * r2, positive: rng.bool() } : null;
    }
    case "double": {
      const [r, s, t] = [rng.intExcept(-3, 3, [0]), rng.intExcept(-3, 3, [0]), rng.intExcept(-4, 4, [0])];
      const l = rng.pick([1, 1, 2]);
      return r * s < 0 && r !== s ? { form, l, r, s, c: -l * r * s * t, ask: rng.pick(["h", "k"] as const) } : null;
    }
  }
}

/** Forma e verdetto si scelgono una volta sola: le estrazioni si ripetono dentro, così i pesi restano quelli. */
function buildModel(level: Level, rng: Rng_): { readonly model: Model; readonly solved: Solved } {
  const plan: Plan = { form: rng.pick(FORMS[level as 2 | 3 | 4 | 5]), verdict: rng.pick(["all", "none", "one"] as const) };
  for (;;) {
    const model = buildForm(level, plan, rng);
    const solved = model && solve(model);
    if (model && solved && solved.count >= (level >= 4 ? TOL_WRONG : 3)) return { model, solved };
  }
}

// ───────────────────────────── testo e indizi ─────────────────────────────

function promptOf(level: Level, model: Model): string {
  switch (model.form) {
    case "remainder": {
      const { terms, a, r } = model;
      const given = r === 0 ? `Il polinomio $P(x) = ${poly(terms)}$ è divisibile per $${binomial(a)}$.` : `Il resto della divisione di $P(x) = ${poly(terms)}$ per $${binomial(a)}$ è $${r}$.`;
      return `${given} Trova il valore di $k$.`;
    }
    case "other":
      return `Il polinomio $P(x) = ${poly(model.terms)}$ è divisibile per $${binomial(model.a)}$. Il resto della divisione di $P(x)$ per $${binomial(model.b)}$ è:`;
    case "divisible":
      return `Il polinomio $P(x) = ${poly(model.terms)}$ è divisibile per $${binomial(model.a)}$:`;
    case "roots": {
      const equation = `$${poly(rootsTerms(model))} = 0$`;
      return level === 4 ? `L'equazione ${equation} ${ASK_TEXT[model.ask]} per:` : `Per quali valori di $k$ l'equazione ${equation} ${ASK_TEXT[model.ask]}?`;
    }
    case "leading": {
      const equation = `$${poly(leadingTerms(model))} = 0$`;
      return level === 4 ? `L'equazione ${equation} ha due soluzioni reali distinte per:` : `Per quali valori di $k$ l'equazione ${equation} ha due soluzioni reali distinte?`;
    }
    case "lines": {
      const [first, second] = linesOf(model);
      return `Al variare di $k$, le rette $${lineLatex(first)}$ e $${lineLatex(second)}$:`;
    }
    case "signs":
      return `Per quali valori di $k$ l'equazione $${poly(signsTerms(model))} = 0$ ha due soluzioni reali distinte, tutte e due ${model.positive ? "positive" : "negative"}?`;
    case "double": {
      const { l, r, s, c, ask } = model;
      return `Il polinomio $P(x) = ${toLatex(linearCombination([[l, pow(x, 3)], [1, mul(sym("h"), pow(x, 2))], [1, mul(k, x)], [c, null]]))}$ è divisibile sia per $${binomial(r)}$ sia per $${binomial(s)}$. Quanto vale $${ask}$?`;
    }
  }
}

/** Come si scrive un insieme di valori di k; al livello 4 si sceglie, non serve. */
const setHint = (level: Level): string => (level === 4 ? "" : " Scrivi la risposta come $k < -3 \\lor k > 1$, oppure con gli intervalli.");

function hintsOf(level: Level, model: Model): readonly [string, string] {
  switch (model.form) {
    case "remainder":
      return ["Per trovare il resto non serve dividere: basta il valore del polinomio in un punto.", "Quale numero annulla il divisore? Sostituiscilo a $x$, attento ai segni delle potenze, e risolvi in $k$."];
    case "other":
      return ["Le domande sono due, una dopo l'altra: prima quanto vale $k$, poi il secondo resto. In quale punto serve il valore di $P$ ogni volta?", "Divisibile vuol dire $P(a) = 0$, dove $a$ annulla il divisore: è un'equazione in $k$. Trovato $k$, il secondo resto è il valore di $P$ nel numero che annulla l'altro divisore."];
    case "divisible":
      return ["Divisibile vuol dire resto $0$, e il resto è il valore del polinomio in un punto.", "Sostituisci e raccogli i termini con $k$: che cosa succede se si cancellano?"];
    case "roots":
      return ["La domanda sulle soluzioni è una domanda sul discriminante.", "Scrivi $\\Delta$ in funzione di $k$: viene un trinomio in $k$, e serve il suo segno." + setHint(level)];
    case "leading":
      return ["Il parametro è anche nel coefficiente di $x^2$: per quale $k$ l'equazione non è più di secondo grado?", "Calcola $\\dfrac{\\Delta}{4}$ in funzione di $k$, e alla fine togli il valore trovato all'inizio." + setHint(level)];
    case "lines":
      return ["Due rette sono parallele quando i coefficienti di $x$ e di $y$ sono proporzionali.", "Trova il $k$ che annulla il prodotto in croce, sostituiscilo e confronta i termini noti."];
    case "signs":
      return ["Le condizioni sono tre: soluzioni distinte, segno del prodotto, segno della somma.", "Scrivi $\\dfrac{\\Delta}{4} > 0$, prodotto $\\dfrac{c}{a}$ e somma $-\\dfrac{b}{a}$ in funzione di $k$, e tieni i valori di $k$ che vanno bene a tutte e tre." + setHint(level)];
    case "double":
      return ["Due divisori danno due condizioni: quante sono le incognite?", "Scrivi $P = 0$ nei due numeri che annullano i divisori: è un sistema in $h$ e $k$."];
  }
}

const draftOf = (level: Level, { model, solved }: ReturnType<typeof buildModel>): ExerciseDraft => ({
  prompt: promptOf(level, model),
  answer: solved.answer(level),
  steps: solved.steps,
  hints: hintsOf(level, model),
});

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il polinomio con un numero al posto di k. */
function withValue(terms: readonly Term[], value: Rational): UPoly {
  const coefficients = Array.from({ length: 4 }, () => R(0));
  for (const { deg, m, q } of terms) coefficients[deg] = value.mul(m).add(q);
  return upoly(...coefficients);
}
/** Il resto della divisione per x − a, dividendo davvero. */
const remainderOf = (p: UPoly, a: number): Rational => upDivMod(p, upoly(-a, 1)).remainder[0] ?? R(0);

/** Quante soluzioni reali distinte ha l'equazione, e sono tutte del segno chiesto? */
function realRoots(p: UPoly): { readonly count: number; readonly signs: readonly number[] } {
  const [c, b, a] = [p[0] ?? R(0), p[1] ?? R(0), p[2] ?? R(0)];
  if (a.isZero()) return b.isZero() ? { count: 0, signs: [] } : { count: 1, signs: [-(c.sign() * b.sign())] };
  // Il vertice, e il segno del polinomio lì: due zeri solo se è opposto a quello di a.
  const vertex = b.neg().div(a.mul(2));
  const height = upEval(p, vertex).sign() * a.sign();
  if (height > 0) return { count: 0, signs: [] };
  if (height === 0) return { count: 1, signs: [vertex.sign()] };
  const [lo, hi] = [vertex.toNumber() - Math.sqrt(b.mul(b).sub(a.mul(c).mul(4)).toNumber()) / Math.abs(2 * a.toNumber()), vertex.toNumber() + Math.sqrt(b.mul(b).sub(a.mul(c).mul(4)).toNumber()) / Math.abs(2 * a.toNumber())];
  return { count: 2, signs: c.isZero() ? [Math.min(0, vertex.sign()), Math.max(0, vertex.sign())] : [Math.sign(lo), Math.sign(hi)] };
}

/** In ogni k di prova la condizione vale se e solo se k sta nella risposta. */
function agrees(answer: AnswerSpec, holds: (value: Rational) => boolean): boolean {
  if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
  const set = answer.correct;
  return probePoints(set).every((point) => point.isRational() && holds(point.toRational() as Rational) === inSet(set, point));
}

const KS = Array.from({ length: 241 }, (_, i) => R(i - 120, 2));

function checks(exercise: Exercise): boolean {
  const { level, answer } = exercise;
  const { model } = buildModel(level, Rng.forExercise(exercise.generator, level, exercise.seed));
  const shown = answer.kind === "number" && answer.correct.kind === "num" ? answer.correct.value : null;
  switch (model.form) {
    case "remainder":
      return shown !== null && remainderOf(withValue(model.terms, shown), model.a).eq(model.r) && !remainderOf(withValue(model.terms, shown.add(1)), model.a).eq(model.r);
    case "other": {
      // Il solo k di prova con resto zero, e il secondo resto dividendo davvero.
      const good = KS.filter((value) => remainderOf(withValue(model.terms, value), model.a).isZero());
      return good.length === 1 && shown !== null && remainderOf(withValue(model.terms, at(good, 0)), model.b).eq(shown);
    }
    case "divisible": {
      const good = KS.filter((value) => remainderOf(withValue(model.terms, value), model.a).isZero());
      const verdict = good.length === KS.length ? "all" : good.length === 0 ? "none" : good.length === 1 ? at(good, 0) : null;
      return verdict !== null && answer.kind === "choice" && answer.correct === verdictText(verdict);
    }
    case "roots":
      return agrees(answer, (value) => {
        const { count } = realRoots(withValue(rootsTerms(model), value));
        return model.ask === "real" ? count > 0 : model.ask === "distinct" ? count === 2 : count === 0;
      });
    case "leading":
      return agrees(answer, (value) => realRoots(withValue(leadingTerms(model), value)).count === 2);
    case "signs":
      return agrees(answer, (value) => {
        const { count, signs } = realRoots(withValue(signsTerms(model), value));
        return count === 2 && signs.every((sign) => sign === (model.positive ? 1 : -1));
      });
    case "lines": {
      const [first, second] = linesOf(model);
      const special = KS.map((value) => {
        const row = (line: Coefficients): Rational[] => line.map(([m, q], i) => (i === 2 ? value.mul(m).add(q).neg() : value.mul(m).add(q)));
        return { value, outcome: classify2(row(first), row(second)) };
      }).filter(({ outcome }) => outcome !== "determined");
      const only = special[0];
      return special.length === 1 && only !== undefined && answer.kind === "choice" && answer.correct === linesText({ k: only.value, coincide: only.outcome === "indeterminate" });
    }
    case "double": {
      // Il terzo zero viene dal termine noto; il polinomio si ricostruisce moltiplicando i tre fattori.
      const { l, r, s, c, ask } = model;
      const t = R(-c, l * r * s);
      const h = R(r + s).add(t).mul(-l);
      const kValue = R(r * s).add(t.mul(r + s)).mul(l);
      const p = upoly(c, kValue, h, l);
      return shown !== null && shown.eq(ask === "h" ? h : kValue) && [r, s].every((a) => remainderOf(p, a).isZero());
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A10",
  lesson: "V1.M15.L06",
  title: "Polinomi ed equazioni con un parametro",
  levels: [2, 3, 4, 5],
  parts: [REMAINDER, PARAMETER, QUADRATIC, ELIMINATION, SYSTEMS, LINES],
  errors: [
    "ALG.RUFFINI_SEGNO", "CALC.REGOLA_SEGNI", "CALC.MENO_POTENZA", "CALC.SEGNO_TRASPORTO", "ALG.ZERO_PER_X", "ALG.PARAMETRO_COEFFICIENTE", "ALG.QUADRATO_BINOMIO", "CALC.MENO_PARENTESI",
    "DISEQ.ESTREMI", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO", "ALG.SEGNI_FATTORI", "ALG.SOMMA_PRODOTTO", "DISEQ.UNIONE_INTERSEZIONE", "ALG.COEFFICIENTE_INVERTITO",
    "ALG.SISTEMA_TERMINI_NOTI", "LOG.ALTRA_DOMANDA",
  ],
  limits: LIMITS,
  generate: ({ level, rng }) => draftOf(level, buildModel(level, rng)),
  verify: checks,
});
