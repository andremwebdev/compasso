// Le deduzioni sui numeri reali di V1.M15.A01.g1 (livello 4): segni, valori assoluti, radici, potenze.
//
// Come per gli interi, ogni funzione sceglie l'ipotesi e propone affermazioni senza dire quali sono vere: lo
// decide `judge` sui punti di `probes` (estremi, dintorni, punti in ogni intervallo, punti lontani). Il codice di
// quelle false è scritto accanto quando nascono da un errore preciso; altrimenti si ricava (LOG.INVERSA se da
// lei segue l'ipotesi, LOG.DA_UN_ESEMPIO se vale per il caso più semplice).

import type { GeneratorContext } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import { abs, add, div, mul, neg, num, pow, sqrt, sub, sym, toLatex, type Expr } from "../../motore/expr";
import { ONE_EXAMPLE, type Judged, type Question, type Shape } from "./deductions";
import { between, eitherReal, probes, readRealTest, realClaimText, realFactText, realPointText, realTest, rel, type RealClaim, type RealPoint, type RealRelation } from "./real-claims";

type Rng_ = GeneratorContext["rng"];

const FLIP = "DISEQ.VERSO_NON_INVERTITO";
const ROOT = "ALG.RADICE_DEL_QUADRATO";
const CASE = "ALG.VALORE_ASSOLUTO_CASO";

/** La spiegazione di ogni errore, dopo il controesempio. */
const NOTES: Partial<Record<ErrorCode, string>> = {
  "LOG.INVERSA": "È la deduzione al contrario: da questa affermazione segue l'ipotesi, non viceversa.",
  [FLIP]: "Moltiplicando o dividendo per un numero negativo il verso si inverte.",
  [ROOT]: "La radice di un quadrato è il valore assoluto, mai negativa.",
  [CASE]: "Manca un caso: il valore assoluto di un numero negativo è il suo opposto.",
  "DISEQ.VALORE_ASSOLUTO": "$|x| < c$ dà un solo intervallo, $|x| > c$ due semirette: qui sono scambiati.",
  "DISEQ.SECONDO_GRADO": "Intervallo interno ed esterni sono scambiati.",
  "CALC.REGOLA_SEGNI": "Segni uguali danno un prodotto positivo, segni diversi un prodotto negativo.",
};

interface Candidate {
  readonly claim: RealClaim;
  readonly shape: Shape;
  /** Se è vera, perché. Senza, l'affermazione può uscire solo tra le sbagliate. */
  readonly why?: string;
  readonly error?: ErrorCode;
  readonly note?: string;
  /** Vero se nasce apposta come deduzione al contrario («x < 3, quindi x < 1»). */
  readonly converse?: boolean;
}

interface Setting {
  readonly letters: readonly string[];
  readonly hypotheses: readonly RealClaim[];
  /** I casi che vengono in mente per primi. */
  readonly simple: readonly RealPoint[];
  /** Gli estremi e i numeri che compaiono nelle affermazioni. */
  readonly special: readonly number[];
}

function judge({ letters, hypotheses, simple, special }: Setting, candidates: readonly Candidate[]): Judged[] {
  const everywhere = probes(letters, special);
  const known = hypotheses.map(realTest);
  const given = (point: RealPoint): boolean => known.every((test) => test(point));
  const cases = everywhere.filter(given);
  const others = everywhere.filter((point) => !given(point));
  return candidates.flatMap(({ claim, shape, why, error, note, converse }): Judged[] => {
    const holds = realTest(claim);
    const text = realClaimText(claim);
    const base = { text, shape, signature: cases.slice(0, 120).map((point) => (holds(point) ? "1" : "0")).join("") };
    const failing = cases.filter((point) => !holds(point));
    // Meglio un controesempio in cui tutti e due i membri esistono.
    const against = failing.find((point) => !realFactText(claim, point).includes("non esiste")) ?? failing[0];
    if (!against) return why === undefined || others.every(holds) ? [] : [{ ...base, error: null, why }];
    const fact = realFactText(claim, against);
    const refuted = `«${text}» è falsa per ${realPointText(against)}${fact === "" ? "" : `: ${fact}`}.`;
    const example = simple.find(holds);
    const isConverse = !others.some(holds) && cases.some(holds);
    const code = error ?? (isConverse && (converse || !example) ? "LOG.INVERSA" : example ? ONE_EXAMPLE : null);
    if (!code) return [];
    const reason = note ?? (code === ONE_EXAMPLE && example ? `Per ${realPointText(example)} era vera, ma un esempio a favore non basta.` : (NOTES[code] ?? ""));
    return [{ ...base, error: code, why: `${refuted} ${reason}`.trim() }];
  });
}

const item = (shape: Shape, claim: RealClaim, extra: Omit<Candidate, "claim" | "shape"> = {}): Candidate => ({ claim, shape, ...extra });

const ASK = "Quale deduzione è corretta?";

// ───────────────────────────── un numero x ─────────────────────────────

const x = sym("x");
const absX = abs(x);
const rootX = sqrt(pow(x, 2));
const squareX = pow(x, 2);
const cubeX = pow(x, 3);
const times = (c: number, e: Expr = x): Expr => (c === 1 ? e : c === -1 ? neg(e) : mul(c, e));

/** Le affermazioni che dipendono solo dal segno di x: valore assoluto, radice del quadrato, multipli, cubo. */
function signFacts(rng: Rng_, sign: 1 | -1): Candidate[] {
  const negative = sign === -1;
  const absolute = negative ? "$x$ è negativo, quindi $|x| = -x$" : "$x$ è positivo, quindi $|x| = x$";
  const sum = add(x, absX);
  const difference = sub(x, absX);
  const [small, large] = rng.pick([[2, 3], [2, 5], [3, 4], [3, 5], [4, 7]] as const);
  const rooted = add(rootX, x);
  return [
    item("valore assoluto", rel(difference, "<", 0), { why: `${absolute} e $x - |x| = 2x$, negativo` }),
    item("uguaglianza", rel(sum, "=", 0), { why: `${absolute} e $x + |x| = x - x = 0$` }),
    item("uguaglianza", rel(difference, "=", 0), negative ? { error: CASE } : { why: `${absolute} e $x - |x| = x - x = 0$` }),
    item("uguaglianza", rel(sum, "=", times(2)), negative ? { error: CASE } : { why: `${absolute} e $x + |x| = 2x$` }),
    // Per x negativo, con |x| = x la somma sembra 2x, cioè negativa: invece è 0.
    item("valore assoluto", rel(sum, negative ? "<" : ">", 0), negative ? { error: CASE } : { why: `${absolute} e $x + |x| = 2x$, positivo` }),
    item("radice", rel(rootX, "=", neg(x)), { why: `$\\sqrt{x^{2}} = |x|$, e ${absolute}` }),
    item("radice", rel(rootX, "=", x), negative ? { error: ROOT } : { why: `$\\sqrt{x^{2}} = |x|$, e ${absolute}` }),
    item("radice", rel(rooted, "=", 0), { why: `$\\sqrt{x^{2}} = |x|$; ${absolute}, e la somma è $-x + x = 0$` }),
    item("radice", rel(rooted, "=", times(2)), negative ? { error: ROOT } : { why: `$\\sqrt{x^{2}} = |x|$; ${absolute}, e la somma è $2x$` }),
    item("primo grado", rel(times(large), "<", times(small)), { why: `$${small} < ${large}$; moltiplicando per $x$, che è negativo, il verso si inverte` }),
    item("primo grado", rel(times(large), ">", times(small)), negative ? { error: FLIP } : { why: `$${large} > ${small}$; moltiplicando per $x$, che è positivo, il verso resta` }),
    item("potenza", rel(cubeX, "<", 0), { why: "$x^{3} = x^{2} \\cdot x$: un numero positivo per uno negativo" }),
    ...(negative ? [item("potenza", rel(cubeX, ">", 0), { error: "CALC.REGOLA_SEGNI", note: "Un prodotto di tre fattori negativi è negativo." } as const)] : []),
  ];
}

/** Confronti tra potenze e reciproci, decisi dalla posizione di x rispetto a −1, 0 e 1 (`size`: |x| > 1, |x| < 1, non si sa). */
function powerFacts(sign: 1 | -1, size: "large" | "small" | "any"): Candidate[] {
  const positive = sign === 1;
  const large = size === "large";
  const because = (why: string | false): { why?: string } => (size === "any" || why === false ? {} : { why });
  const cubic = because(`${large ? "$x^{2} > 1$" : "$x^{2} < 1$"}; moltiplicando per $x$, ${positive ? "positivo, il verso resta" : "negativo, il verso si inverte"}`);
  const byX = positive ? "dividendo per $x$, positivo, il verso resta" : "dividendo per $x$, negativo, il verso si inverte; poi si cambia segno ai due membri, e si inverte ancora";
  const start = positive ? (large ? "$x > 1$" : "$x < 1$") : large ? "$x < -1$" : "$x > -1$";
  return [
    item("potenza", rel(cubeX, "<", x), cubic),
    item("potenza", rel(cubeX, ">", x), cubic),
    item("potenza", rel(cubeX, "<", squareX), { why: positive ? "$x < 1$; moltiplicando per $x^{2}$, positivo, il verso resta" : "$x^{3}$ è negativo e $x^{2}$ è positivo" }),
    item("potenza", rel(squareX, ">", x), { why: positive ? "$x > 1$; moltiplicando per $x$, positivo, il verso resta" : "$x^{2}$ è positivo e $x$ è negativo" }),
    item("potenza", rel(squareX, "<", x), because(positive && "$x < 1$; moltiplicando per $x$, positivo, il verso resta")),
    item("reciproco", rel(div(1, x), positive === large ? "<" : ">", sign), because(`${start}; ${byX}`)),
    item("reciproco", rel(div(1, x), "<", x), because(large ? positive && "$x > 1$, quindi $\\frac{1}{x} < 1 < x$" : !positive && "$-1 < x < 0$, quindi $\\frac{1}{x} < -1 < x$")),
    item("reciproco", rel(div(1, x), ">", x), because(large ? !positive && "$x < -1$, quindi $x < -1 < \\frac{1}{x}$" : positive && "$0 < x < 1$, quindi $\\frac{1}{x} > 1 > x$")),
  ];
}

const xQuestion = (hypothesis: string, given: string, setting: Omit<Setting, "letters">, candidates: readonly Candidate[]): Question => ({
  prompt: `Sia $x$ un numero reale con ${hypothesis}. ${ASK}`,
  given: `**Passo 1. Che cosa si sa.** ${given}`,
  hints: [
    "Che segno ha $x$? È sicuro o possono esserci tutti e due i casi?",
    "Prova ogni opzione con valori di tipo diverso: un numero grande, una frazione tra $0$ e $1$ o tra $-1$ e $0$, un negativo se l'ipotesi lo permette, l'estremo se è compreso.",
  ],
  options: judge({ ...setting, letters: ["x"] }, candidates),
});

/** x < −c (o ≤), x < 0, −1 < x < 0: tutto negativo. */
function negativeX(rng: Rng_): Question {
  const form = rng.pick(["below", "below", "below", "zero", "unit"] as const);
  const j = rng.int(2, 5);
  if (form === "zero" || form === "unit") {
    const unit = form === "unit";
    const claim = unit ? between(-1, x, 0) : rel(x, "<", 0);
    return xQuestion(realClaimText(claim), unit ? "$x$ è negativo, e il suo valore assoluto è minore di $1$." : "$x$ è negativo: può essere vicino a $0$, come $-\\frac{1}{2}$, oppure lontano, come $-10$.", { hypotheses: [claim], simple: unit ? [{ x: -0.5 }] : [{ x: -1 }, { x: -2 }], special: [1, j] }, [
      ...signFacts(rng, -1),
      ...powerFacts(-1, unit ? "small" : "any"),
      item("primo grado", rel(times(-j), ">", 0), { why: `$x < 0$; moltiplicando per $-${j}$ il verso si inverte` }),
      item("primo grado", rel(times(-j), "<", 0), { error: FLIP }),
      item("potenza", rel(squareX, ">=", neg(x))),
      item("potenza", rel(squareX, "<", neg(x)), unit ? { why: "$x > -1$; moltiplicando per $x$, negativo, il verso si inverte" } : {}),
      ...(unit ? [item("potenza", rel(squareX, ">", neg(x)), { error: FLIP })] : [item("primo grado", rel(x, "<=", -1), { converse: true })]),
    ]);
  }
  const c = rng.int(1, 9);
  const strict = rng.bool();
  const claim = rel(x, strict ? "<" : "<=", -c);
  const same: RealRelation = strict ? "<" : "<=";
  const flipped: RealRelation = strict ? ">" : ">=";
  const further = c + rng.int(1, 3);
  const flips = "moltiplicando per $x$, che è negativo, il verso si inverte";
  return xQuestion(realClaimText(claim), `$x$ è negativo, e $|x| ${strict ? ">" : "\\ge"} ${c}$.`, { hypotheses: [claim], simple: [{ x: strict ? -c - 1 : -c }], special: [c, further, j] }, [
    ...signFacts(rng, -1),
    ...powerFacts(-1, c === 1 && !strict ? "any" : "large"),
    item("primo grado", rel(times(-j), flipped, j * c), { why: `$${toLatex(x)} ${strict ? "<" : "\\le"} -${c}$; moltiplicando per $-${j}$ il verso si inverte` }),
    item("primo grado", rel(times(-j), same, j * c), { error: FLIP }),
    item("potenza", rel(squareX, flipped, times(-c)), { why: `$x ${strict ? "<" : "\\le"} -${c}$; ${flips}` }),
    item("potenza", rel(squareX, same, times(-c)), { error: FLIP }),
    item("potenza", rel(squareX, flipped, c * c), { why: `$|x| ${strict ? ">" : "\\ge"} ${c}$, e i quadrati di due numeri positivi restano nello stesso ordine` }),
    item("potenza", rel(squareX, same, c * c), { error: FLIP, note: "Elevare al quadrato due numeri negativi inverte il verso." }),
    ...(c > 1
      ? [
          item("reciproco", rel(div(1, x), flipped, div(-1, c)), { why: `$x ${strict ? "<" : "\\le"} -${c}$; si divide per $${c}x$, che è negativo, e il verso si inverte: $\\frac{1}{${c}} ${strict ? ">" : "\\ge"} -\\frac{1}{x}$, cioè $\\frac{1}{x} ${strict ? ">" : "\\ge"} -\\frac{1}{${c}}$` }),
          item("reciproco", rel(div(1, x), same, div(-1, c)), { error: FLIP, note: `Dividendo per $${c}x$, che è negativo, il verso si inverte.` }),
        ]
      : []),
    item("primo grado", rel(x, "<", -further), { converse: true }),
    item("valore assoluto", rel(absX, flipped, further), { converse: true }),
    item("valore assoluto", rel(absX, flipped, c), { why: `$x$ è negativo, quindi $|x| = -x$, e da $x ${strict ? "<" : "\\le"} -${c}$ si ha $-x ${strict ? ">" : "\\ge"} ${c}$` }),
    ...(strict ? [item("primo grado", rel(x, "<=", -c - 1), { error: ONE_EXAMPLE, note: `$x$ è un numero reale, non per forza intero: tra $-${c + 1}$ e $-${c}$ ce ne sono infiniti.` })] : []),
  ]);
}

/** x > c con c ≥ 1, oppure 0 < x < 1: tutto positivo. */
function positiveX(rng: Rng_): Question {
  const j = rng.int(2, 5);
  if (rng.int(1, 3) === 1) {
    const claim = between(0, x, 1);
    return xQuestion(realClaimText(claim), "$x$ è positivo e minore di $1$: una frazione come $\\frac{1}{2}$, non un intero.", { hypotheses: [claim], simple: [{ x: 0.5 }], special: [1, j] }, [
      ...signFacts(rng, 1),
      ...powerFacts(1, "small"),
      item("primo grado", rel(times(-j), ">", -j), { why: `$x < 1$; moltiplicando per $-${j}$ il verso si inverte` }),
      item("primo grado", rel(times(-j), "<", -j), { error: FLIP }),
      item("potenza", rel(squareX, "<=", div(1, 4))),
      item("reciproco", rel(div(1, x), ">=", 2)),
      item("intervallo", between(0, squareX, 1), { why: "$0 < x < 1$; moltiplicando per $x$, positivo, si ha $0 < x^{2} < x < 1$" }),
      item("primo grado", rel(x, "<=", div(1, 2)), { converse: true }),
      item("intervallo", between(1, times(2), 2)),
      item("intervallo", between(-1, neg(x), 0), { why: "$0 < x < 1$; moltiplicando per $-1$ i versi si invertono" }),
      item("intervallo", between(0, times(j), 1)),
    ]);
  }
  const c = rng.int(1, 9);
  const claim = rel(x, ">", c);
  const further = c + rng.int(2, 4);
  return xQuestion(realClaimText(claim), `$x$ è positivo e più grande di $${c}$, ma non per forza intero.`, { hypotheses: [claim], simple: [{ x: c + 1 }], special: [c, c + 1, further] }, [
    ...signFacts(rng, 1),
    ...powerFacts(1, "large"),
    item("primo grado", rel(times(-j), "<", -j * c), { why: `$x > ${c}$; moltiplicando per $-${j}$ il verso si inverte` }),
    item("primo grado", rel(times(-j), ">", -j * c), { error: FLIP }),
    item("primo grado", rel(sub(c, x), ">", 0), { error: FLIP, note: `Da $x > ${c}$, moltiplicando per $-1$, si ha $-x < -${c}$: il verso si inverte.` }),
    item("primo grado", rel(sub(c, x), "<", 0), { why: `$x > ${c}$: si toglie $x$ dai due membri` }),
    item("primo grado", rel(x, ">=", c + 1), { error: ONE_EXAMPLE, note: `$x$ è un numero reale, non per forza intero: tra $${c}$ e $${c + 1}$ ce ne sono infiniti.` }),
    item("primo grado", rel(x, ">", further), { converse: true }),
    item("potenza", rel(squareX, ">=", (c + 1) ** 2), { error: ONE_EXAMPLE, note: `Per $x = ${c + 1}$ era vera, ma $x$ può stare tra $${c}$ e $${c + 1}$.` }),
    item("potenza", rel(squareX, ">", c * c), { why: `$x$ e $${c}$ sono positivi, e i quadrati di due numeri positivi restano nello stesso ordine` }),
    item("potenza", rel(squareX, ">=", times(c + 1))),
    item("potenza", rel(squareX, ">", times(c)), { why: `$x > ${c}$; moltiplicando per $x$, positivo, il verso resta` }),
    ...(c > 1 ? [item("reciproco", rel(div(1, x), "<", div(1, c)), { why: `$x > ${c}$; dividendo per $${c}x$, positivo, il verso resta: $\\frac{1}{${c}} > \\frac{1}{x}$` })] : []),
    item("reciproco", rel(div(1, x), "<=", div(1, c + 1))),
    item("valore assoluto", rel(absX, ">", further), { converse: true }),
  ]);
}

/** |x| < c, |x| > c, x² < c², x² > c²: il segno di x non si conosce. */
function symmetricX(rng: Rng_): Question {
  const c = rng.int(2, 9);
  const j = rng.int(2, 5);
  const squared = rng.bool();
  const outside = rng.bool();
  const side = squared ? squareX : absX;
  const claim = rel(side, outside ? ">" : "<", squared ? c * c : c);
  const bars = `$|x| ${outside ? ">" : "<"} ${c}$`;
  const same: RealRelation = outside ? ">" : "<";
  const flipped: RealRelation = outside ? "<" : ">";
  const swapped: ErrorCode = squared ? "DISEQ.SECONDO_GRADO" : "DISEQ.VALORE_ASSOLUTO";
  const inner = between(-c, x, c);
  const outer = eitherReal(rel(x, "<", -c), rel(x, ">", c));
  // Da |x| < c ricavare −c < x < c è solo riscrivere l'ipotesi: si propone partendo da x² < c².
  const equivalent = squared ? { why: `$\\sqrt{x^{2}} = |x|$, quindi l'ipotesi dice ${bars}` } : {};
  const given = `L'ipotesi ${squared ? `equivale a ${bars}, cioè` : "vuol dire"} ${outside ? realClaimText(outer) : realClaimText(inner)}: $x$ può essere positivo o negativo.`;
  const further = outside ? c + rng.int(1, 3) : Math.max(1, c - rng.int(1, 3));
  return xQuestion(realClaimText(claim), given, { hypotheses: [claim], simple: [{ x: outside ? c + 1 : 1 }, { x: outside ? 2 * c : 0 }], special: [c, further, j] }, [
    item("intervallo", inner, outside ? { error: swapped } : equivalent),
    item("intervallo", outer, outside ? equivalent : { error: swapped }),
    item("primo grado", rel(x, ">", c), outside ? { error: squared ? ROOT : CASE, note: `Va bene anche $x < -${c}$: ${squared ? "$\\sqrt{x^{2}} = |x|$, non $x$" : "il caso negativo è dimenticato"}.` } : {}),
    item("primo grado", rel(x, "<", c), { why: `$x$ sta tra $-${c}$ e $${c}$` }),
    item("primo grado", rel(x, ">", -c), { why: `$x$ sta tra $-${c}$ e $${c}$` }),
    item("primo grado", rel(x, ">", 0)),
    item("primo grado", rel(times(j), ">", x)),
    squared
      ? item("valore assoluto", rel(absX, same, c), { why: `$\\sqrt{x^{2}} = |x|$ e $\\sqrt{${c * c}} = ${c}$` })
      : item("potenza", rel(squareX, same, c * c), { why: `$|x|$ e $${c}$ non sono negativi, e i quadrati restano nello stesso ordine: $x^{2} = |x|^{2}$` }),
    item("valore assoluto", rel(neg(absX), flipped, -c), { why: `${bars}; moltiplicando per $-1$ il verso si inverte` }),
    item("valore assoluto", rel(neg(absX), same, -c), { error: FLIP }),
    item("potenza", rel(neg(squareX), flipped, -c * c), { why: `$x^{2} ${same} ${c * c}$; moltiplicando per $-1$ il verso si inverte` }),
    item("potenza", rel(neg(squareX), same, -c * c), { error: FLIP }),
    item("valore assoluto", rel(absX, same, further), { converse: true }),
    item("valore assoluto", rel(add(x, absX), ">", 0)),
    item("radice", rel(rootX, "=", x), { error: ROOT }),
    item("radice", rel(rootX, same, c), { why: `$\\sqrt{x^{2}} = |x|$, e ${bars}` }),
    item("radice", rel(rootX, same, further), { converse: true }),
    item("potenza", rel(squareX, same, times(c)), outside ? { why: `se $x > ${c}$ si moltiplica per $x$, positivo; se $x < -${c}$ il primo membro è positivo e il secondo negativo` } : {}),
    item("potenza", rel(cubeX, same, c ** 3), outside ? {} : { why: `$x < ${c}$, e il cubo conserva l'ordine anche con i numeri negativi` }),
    item("uguaglianza", rel(absX, "=", x), { error: CASE }),
  ]);
}

/** x < c con c positivo: x può anche essere negativo, e x − c è negativo. */
function belowX(rng: Rng_): Question {
  const c = rng.int(1, 9);
  const j = rng.int(2, 5);
  const claim = rel(x, "<", c);
  const distance = sub(x, c);
  const less = c - rng.int(1, 3);
  const negative = `$x - ${c}$ è negativo`;
  const root = sqrt(pow(distance, 2));
  return xQuestion(realClaimText(claim), `$x - ${c}$ è negativo. Il segno di $x$ invece non si conosce: vanno bene $x = 0$ e $x = -10$.`, { hypotheses: [claim], simple: [{ x: c > 1 ? 1 : 0.5 }, { x: 0 }], special: [c, less, j] }, [
    item("radice", rel(root, "=", sub(c, x)), { why: `$${toLatex(root)} = |x - ${c}|$; ${negative}, quindi il valore assoluto è $-(x - ${c}) = ${c} - x$` }),
    item("radice", rel(root, "=", distance), { error: ROOT }),
    item("radice", rel(rootX, "<", c)),
    item("radice", rel(rootX, "=", x), { error: ROOT }),
    item("uguaglianza", rel(abs(distance), "=", sub(c, x)), { why: `${negative}, quindi $|x - ${c}| = -(x - ${c}) = ${c} - x$` }),
    item("uguaglianza", rel(abs(distance), "=", distance), { error: CASE }),
    item("valore assoluto", rel(absX, "<", c)),
    item("valore assoluto", rel(add(x, num(-c), abs(distance)), "<", 0), { error: CASE, note: `$|x - ${c}| = -(x - ${c})$: la somma è $0$, non $2(x - ${c})$.` }),
    item("valore assoluto", rel(add(x, num(-c), neg(abs(distance))), "<", 0), { why: `${negative}, e gli si toglie un numero positivo` }),
    item("potenza", rel(squareX, "<", c * c)),
    item("potenza", rel(squareX, "<", times(c))),
    item("potenza", rel(cubeX, "<", c ** 3), { why: `$x < ${c}$, e il cubo conserva l'ordine anche con i numeri negativi` }),
    item("potenza", rel(pow(distance, 3), "<", 0), { why: `${negative}, e una potenza dispari conserva il segno` }),
    item("primo grado", rel(times(-j), ">", -j * c), { why: `$x < ${c}$; moltiplicando per $-${j}$ il verso si inverte` }),
    item("primo grado", rel(times(-j), "<", -j * c), { error: FLIP }),
    item("primo grado", rel(times(j), "<", (j + 1) * c), { why: `$${j}x < ${j * c}$, e $${j * c} < ${(j + 1) * c}$` }),
    item("primo grado", rel(x, "<", less), { converse: true }),
    item("reciproco", rel(div(1, distance), "<", 0), { why: `${negative}, e il reciproco ha lo stesso segno` }),
    ...(c > 1 ? [item("reciproco", rel(div(1, x), ">", div(1, c)))] : []),
  ]);
}

// ───────────────────────────── due numeri a e b ─────────────────────────────

const a = sym("a");
const b = sym("b");
const ab = mul(a, b);

/** Un limite per a e il segno di b: «a < 3 e b ≤ 0». */
function boundsQuestion(rng: Rng_): Question {
  const c = rng.int(2, 9);
  const below = rng.int(1, 3) !== 1;
  const negative = rng.int(1, 3) !== 1;
  const strict = rng.bool();
  const boundA = rel(a, below ? "<" : ">", c);
  const boundB = rel(b, negative ? (strict ? "<" : "<=") : strict ? ">" : ">=", 0);
  const cb = times(c, b);
  // Moltiplicando a ⋛ c per b.
  const kept: RealRelation = below ? (strict ? "<" : "<=") : strict ? ">" : ">=";
  const turned: RealRelation = below ? (strict ? ">" : ">=") : strict ? "<" : "<=";
  const strictly = (relation: RealRelation): RealRelation => (relation === "<=" ? "<" : relation === ">=" ? ">" : relation);
  const signB = `$b$ ${negative ? (strict ? "è negativo" : "è negativo o nullo") : strict ? "è positivo" : "è positivo o nullo"}`;
  const productWhy = `si moltiplica $a ${below ? "<" : ">"} ${c}$ per $b$: ${signB}, quindi il verso ${negative ? "si inverte" : "resta"}${strict ? "" : " (con l'uguale, perché $b$ può essere $0$)"}`;
  const absB = abs(b);
  const rootB = sqrt(pow(b, 2));
  const shifted = mul(b, sub(a, c));
  const positiveProduct = below === negative;
  const j = rng.int(2, 4);
  const point = (va: number, vb: number): RealPoint => ({ a: va, b: vb });
  const simpleA = below ? 1 : c + 1;
  return {
    prompt: `Siano $a$ e $b$ numeri reali con ${realClaimText(boundA)} e ${realClaimText(boundB)}. ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** $a - ${c}$ è ${below ? "negativo" : "positivo"} e ${signB}. ${below ? "Il segno di $a$ non si conosce." : "$a$ è positivo."}`,
    hints: [
      `Che segno ha $b$? E che cosa succede a $a ${below ? "<" : ">"} ${c}$ quando si moltiplica per $b$?`,
      `Prova ogni opzione con più coppie: ${below ? "$a$ positivo e $a$ negativo, " : ""}$b$ vicino a $0$ e lontano${strict ? "" : ", e anche $b = 0$"}.`,
    ],
    options: judge({ letters: ["a", "b"], hypotheses: [boundA, boundB], simple: [point(simpleA, negative ? -1 : 1), point(simpleA, negative ? -2 : 2)], special: [c, j] }, [
      item("prodotto", rel(ab, negative ? turned : kept, cb), { why: productWhy }),
      item("prodotto", rel(ab, negative ? kept : turned, cb), negative ? { error: FLIP } : {}),
      ...(strict ? [] : [item("prodotto", rel(ab, strictly(negative ? turned : kept), cb), { error: ONE_EXAMPLE, note: "Per quasi tutti i valori è vera, ma l'ipotesi ammette anche $b = 0$, e lì i due membri sono uguali." } as const)]),
      item("prodotto", rel(ab, negative ? (strict ? "<" : "<=") : strict ? ">" : ">=", 0), below ? {} : { why: `$a$ è positivo e ${signB}` }),
      item("prodotto", rel(ab, negative ? (strict ? ">" : ">=") : strict ? "<" : "<=", 0), below ? {} : { error: "CALC.REGOLA_SEGNI" }),
      item("prodotto", rel(shifted, positiveProduct ? (strict ? ">" : ">=") : strict ? "<" : "<=", 0), { why: `$a - ${c}$ è ${below ? "negativo" : "positivo"} e ${signB}` }),
      item("prodotto", rel(shifted, positiveProduct ? (strict ? "<" : "<=") : strict ? ">" : ">=", 0), { error: "CALC.REGOLA_SEGNI" }),
      item("primo grado", rel(add(a, b), below ? "<" : ">", c), below === negative ? { why: `ad $a$, che è ${below ? "minore" : "maggiore"} di $${c}$, si aggiunge un numero ${negative ? "non positivo" : "non negativo"}` } : {}),
      item("primo grado", rel(sub(a, b), below ? "<" : ">", c), below !== negative ? { why: `$-b$ è ${negative ? "positivo o nullo" : "negativo o nullo"}, quindi $a - b$ è ancora ${below ? "minore" : "maggiore"} di $${c}$` } : { error: FLIP, note: `Da ${realClaimText(boundB)} segue $-b ${negative ? (strict ? ">" : "\\ge") : strict ? "<" : "\\le"} 0$: cambiando segno il verso si inverte.` }),
      item("primo grado", rel(times(-j, a), below ? ">" : "<", -j * c), { why: `$a ${below ? "<" : ">"} ${c}$; moltiplicando per $-${j}$ il verso si inverte` }),
      item("primo grado", rel(times(-j, a), below ? "<" : ">", -j * c), { error: FLIP }),
      item("primo grado", rel(b, below || negative ? "<" : ">", a), !below && negative ? { why: "$b$ non è positivo e $a$ sì" } : {}),
      ...(below
        ? []
        : [
            item("primo grado", rel(a, ">=", c + 1), { error: ONE_EXAMPLE, note: `$a$ è un numero reale, non per forza intero: tra $${c}$ e $${c + 1}$ ce ne sono infiniti.` } as const),
            item("potenza", rel(pow(a, 2), ">=", (c + 1) ** 2), { error: ONE_EXAMPLE, note: `Per $a = ${c + 1}$ era vera, ma $a$ può stare tra $${c}$ e $${c + 1}$.` } as const),
          ]),
      item("valore assoluto", rel(absB, "=", neg(b)), { why: `${signB}, quindi il valore assoluto è l'opposto` }),
      item("valore assoluto", rel(absB, "=", b), negative ? { error: CASE } : { why: `${signB}, quindi coincide con il suo valore assoluto` }),
      item("radice", rel(rootB, "=", neg(b)), { why: `$\\sqrt{b^{2}} = |b|$, e ${signB}` }),
      item("radice", rel(rootB, "=", b), negative ? { error: ROOT } : { why: `$\\sqrt{b^{2}} = |b|$, e ${signB}` }),
      item("potenza", rel(pow(a, 2), below ? "<" : ">", c * c), below ? {} : { why: `$a$ e $${c}$ sono positivi, e i quadrati restano nello stesso ordine` }),
      item("valore assoluto", rel(abs(a), below ? "<" : ">", c), below ? {} : { why: `$a$ è positivo, quindi $|a| = a$` }),
    ]),
  };
}

/** a < b, con o senza il segno dei due numeri. */
function orderQuestion(rng: Rng_): Question {
  const form = rng.pick(["negative", "negative", "positive", "any", "opposite"] as const);
  const j = rng.int(2, 7);
  const order = rel(a, "<", b);
  const texts = {
    negative: { known: "$a < b < 0$", given: "$a$ e $b$ sono negativi, e $a$ è più lontano da $0$." },
    positive: { known: "$0 < a < b$", given: "$a$ e $b$ sono positivi, e $a$ è più vicino a $0$." },
    any: { known: "$a < b$", given: "Si conosce solo l'ordine: i due numeri possono essere positivi, negativi, uno per parte, e uno dei due può essere $0$." },
    opposite: { known: "$a < 0 < b$", given: "$a$ è negativo e $b$ è positivo; quale dei due sia più lontano da $0$ non si sa." },
  }[form];
  const hypotheses = { negative: [order, rel(b, "<", 0)], positive: [rel(a, ">", 0), order], any: [order], opposite: [rel(a, "<", 0), rel(b, ">", 0)] }[form];
  const simple = { negative: [{ a: -2, b: -1 }], positive: [{ a: 1, b: 2 }], any: [{ a: 1, b: 2 }], opposite: [{ a: -1, b: 2 }, { a: -1, b: 1 }] }[form];
  const negative = form === "negative";
  const positive = form === "positive";
  const byB = negative ? "si moltiplica per $b$, negativo, e il verso si inverte" : "si moltiplica per $b$, positivo, e il verso resta";
  const squares: [Expr, Expr] = [pow(a, 2), pow(b, 2)];
  const flip = (when: boolean): { error?: ErrorCode } => (when ? { error: FLIP } : {});
  return {
    prompt: `Siano $a$ e $b$ numeri reali con ${texts.known}. ${ASK}`,
    given: `**Passo 1. Che cosa si sa.** ${texts.given}`,
    hints: ["Che segno hanno $a$ e $b$? Quando moltiplichi o dividi per uno dei due, il verso resta o si inverte?", form === "any" ? "Prova ogni opzione con due positivi, due negativi e due numeri di segno opposto." : "Prova ogni opzione con più coppie: numeri vicini a $0$ e lontani da $0$, anche frazioni."],
    options: judge({ letters: ["a", "b"], hypotheses, simple, special: [j] }, [
      item("potenza", rel(squares[0], ">", squares[1]), { why: "$a$ è più lontano da $0$, quindi il suo quadrato è più grande" }),
      item("potenza", rel(squares[0], "<", squares[1]), positive ? { why: "$a$ e $b$ sono positivi, e i quadrati restano nello stesso ordine" } : { ...flip(negative), ...(negative ? { note: "Elevando al quadrato due numeri negativi il verso si inverte." } : {}) }),
      item("potenza", rel(pow(a, 3), "<", pow(b, 3)), { why: "$a < b$, e il cubo conserva l'ordine anche con i numeri negativi" }),
      item("potenza", rel(pow(a, 3), ">", pow(b, 3)), negative ? { error: "CALC.REGOLA_SEGNI", note: "Il cubo di un numero negativo è negativo: l'ordine non cambia." } : {}),
      item("reciproco", rel(div(1, a), ">", div(1, b)), { why: `si divide $a < b$ per $ab$, che è positivo: $\\frac{1}{b} < \\frac{1}{a}$` }),
      item("reciproco", rel(div(1, a), "<", div(1, b)), form === "opposite" ? { why: "$\\frac{1}{a}$ è negativo e $\\frac{1}{b}$ è positivo" } : {}),
      item("primo grado", rel(times(-j, a), ">", times(-j, b)), { why: `$a < b$; moltiplicando per $-${j}$ il verso si inverte` }),
      item("primo grado", rel(times(-j, a), "<", times(-j, b)), { error: FLIP }),
      item("primo grado", rel(times(j, a), "<", b)),
      item("primo grado", rel(sub(a, b), "<", 0), { why: "si toglie $b$ dai due membri di $a < b$" }),
      item("primo grado", rel(add(a, b), negative ? "<" : ">", 0), negative || positive ? { why: `è la somma di due numeri ${negative ? "negativi" : "positivi"}` } : {}),
      item("primo grado", rel(add(a, b), "<", b), { why: "$a$ è negativo: aggiungerlo a $b$ lo fa diminuire" }),
      item("primo grado", rel(add(a, b), ">", b), negative ? {} : { why: "$a$ è positivo: aggiungerlo a $b$ lo fa aumentare" }),
      item("valore assoluto", rel(abs(a), "<", abs(b)), positive ? { why: "$a$ e $b$ sono positivi, quindi coincidono con i loro valori assoluti" } : { ...flip(negative), ...(negative ? { note: "Per due numeri negativi il valore assoluto è l'opposto, e cambiando segno il verso si inverte." } : {}) }),
      item("valore assoluto", rel(abs(a), ">", abs(b)), { why: "$|a| = -a$ e $|b| = -b$: cambiando segno il verso di $a < b$ si inverte" }),
      item("valore assoluto", rel(abs(sub(a, b)), "=", sub(b, a)), { why: "$a - b$ è negativo, quindi il suo valore assoluto è $-(a - b) = b - a$" }),
      item("valore assoluto", rel(abs(sub(a, b)), "=", sub(a, b)), { error: CASE }),
      item("radice", rel(sqrt(pow(sub(a, b), 2)), "=", sub(b, a)), { why: "$\\sqrt{(a - b)^{2}} = |a - b|$, e $a - b$ è negativo" }),
      item("radice", rel(sqrt(pow(sub(a, b), 2)), "=", sub(a, b)), { error: ROOT }),
      item("prodotto", rel(ab, ">", squares[1]), { why: `$a < b$; ${byB}` }),
      item("prodotto", rel(ab, "<", squares[1]), form === "any" ? {} : negative ? { error: FLIP } : positive ? { why: `$a < b$; ${byB}` } : { why: "$ab$ è negativo e $b^{2}$ è positivo" }),
      item("prodotto", rel(ab, ">", 0), form === "opposite" ? { error: "CALC.REGOLA_SEGNI" } : { why: "$a$ e $b$ hanno lo stesso segno" }),
      item("prodotto", rel(ab, "<", 0), negative ? { error: "CALC.REGOLA_SEGNI" } : { why: "$a$ e $b$ hanno segno opposto" }),
      item("prodotto", rel(ab, ">", a)),
      item("prodotto", rel(div(a, b), negative ? ">" : "<", 1), form === "any" ? {} : { why: negative ? "$a < b$; dividendo per $b$, negativo, il verso si inverte" : "$a < b$; dividendo per $b$, positivo, il verso resta" }),
      item("prodotto", rel(div(a, b), negative ? "<" : ">", 1), flip(negative)),
    ]),
  };
}

export const realQuestion = (rng: Rng_): Question =>
  rng.pick([negativeX, negativeX, positiveX, symmetricX, symmetricX, belowX, belowX, boundsQuestion, boundsQuestion, boundsQuestion, orderQuestion, orderQuestion] as const)(rng);

// ───────────────────────────── verifica ─────────────────────────────

/** I valori della verifica: ottavi tra −12 e 12 per una lettera, mezzi tra −11 e 11 per due, e numeri lontani. */
const LINE = [...Array.from({ length: 193 }, (_, i) => (i - 96) / 8), -50, 50, -1 / 256, 1 / 256];
const PLANE = [...Array.from({ length: 45 }, (_, i) => (i - 22) / 2), -60, -0.125, 0.125, 60];

/** Rilegge ipotesi e opzioni dal testo mostrato e le prova: la prima deve valere sempre, le altre no. */
export function checkRealTexts(prompt: string, options: readonly string[]): boolean {
  const hypothesis = readRealTest(/ con (.+)\. Quale/.exec(prompt)?.[1] ?? "");
  const tests = options.map(readRealTest);
  if (!hypothesis) return false;
  const one = prompt.includes("Sia $x$");
  const points: RealPoint[] = one ? LINE.map((v) => ({ x: v })) : PLANE.flatMap((v) => PLANE.map((w) => ({ a: v, b: w })));
  const cases = points.filter(hypothesis);
  return cases.length > 0 && tests.every((test, i) => test !== null && cases.every(test) === (i === 0));
}
