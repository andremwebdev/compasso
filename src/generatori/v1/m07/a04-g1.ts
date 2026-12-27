// V1.M07.A04.g1 — Rette incidenti, parallele, coincidenti: la lettura geometrica di un sistema (lezione V1.M07.L04).
//
// All'indietro: si sceglie prima come stanno le due rette (incidenti in un punto scelto, parallele
// distinte, coincidenti), poi le equazioni che le rappresentano. La risposta è una scelta tra
// affermazioni («Le rette sono incidenti nel punto (2; 1): il sistema è determinato»), e ogni
// affermazione sbagliata nasce da un errore tipico rifatto sui numeri:
// - CALC.SEGNO_TRASPORTO: ricavando la y di una retta, il termine in x passa a destra senza cambiare
//   segno (y = 2x + 4 invece di y = −2x + 4), oppure il numero nell'ultimo conto (livello 3);
// - LOG.COPPIA_ORDINATA: il punto con le coordinate scambiate;
// - ALG.SISTEMA_TERMINI_NOTI: stessa inclinazione, ma parallele e coincidenti scambiate;
// - ALG.ZERO_PER_X: da mx + q = mx + q′ resta 0·x = q′ − q, letto x = q′ − q;
// - ALG.COEFFICIENTE_INVERTITO (livello 3): da ax = c si scrive x = a/c.
//
// Livello 1: b = ±1 nelle due equazioni: le inclinazioni sono intere.
// Livello 2: coefficienti qualunque (b ≠ 0): inclinazioni e punto possono essere frazioni.
// Livello 3: una delle due rette è verticale (ax = c) o orizzontale (by = c).
// Livello 4 «TOL», dalla posizione delle rette ai parametri (il contrario dei livelli 1-3):
//   - `pair`: due parametri, h in un coefficiente e k in un termine noto; quando le rette coincidono, sono
//     parallele e distinte, sono incidenti. La risposta è una condizione su h e una su k;
//   - `explicit`: y = k²x + … e y = (sk + m)x + …: la stessa inclinazione per due valori di k, ma per uno dei due
//     le rette possono coincidere;
//   - `triple`: tre rette per uno stesso punto.
// Solo al livello 4:
// - CALC.REGOLA_SEGNI: il segno perso nella proporzione tra i coefficienti;
// - ALG.PARAMETRO_COEFFICIENTE, ALG.SEGNI_FATTORI, ALG.RADICE_DEL_QUADRATO, ALG.DIVISIONE_PER_INCOGNITA: i valori di
//   k trovati male o nessuno;
// - LOG.NECESSARIA_SUFFICIENTE: per rette incidenti si chiede anche una condizione su k, che non serve;
// - LOG.ALTRA_DOMANDA: la condizione per un'altra posizione delle rette.

import { defineGenerator, TOL_WRONG, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { simplify } from "../../../motore/algebra/simplify";
import { add, mul, num, pow, relation, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { classify2, equationLatex, numLatex, paren, solveExact, term, type Outcome } from "../../comuni/linear-systems";
import { hasValue, parameterSlips, valuesFor, valuesOption, type ParameterAsk, type SpecialValue } from "../../comuni/parameter-values";
import { both, numberOption, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrong } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];
type Row = readonly [number, number, number];

type WrongError = "CALC.SEGNO_TRASPORTO" | "LOG.COPPIA_ORDINATA" | "ALG.SISTEMA_TERMINI_NOTI" | "ALG.ZERO_PER_X" | "ALG.COEFFICIENTE_INVERTITO";

/** Come stanno le rette: l'esito del sistema e, se sono incidenti, il punto comune. */
interface Position {
  readonly outcome: Outcome;
  readonly point?: readonly [Rational, Rational];
}

interface Model {
  readonly level: number;
  readonly rows: readonly [Row, Row];
  readonly position: Position;
  /** Livello 3: quale equazione è la retta speciale e com'è (verticale: b = 0; orizzontale: a = 0). */
  readonly special: { readonly index: 0 | 1; readonly kind: "vertical" | "horizontal" } | null;
}

const R = (value: number | Rational) => Rational.from(value);

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildModel(level: number, rng: Rng_): Model {
  // L'esito si sceglie una volta sola, prima delle estrazioni ripetute.
  const outcome: Outcome = level === 3 ? "determined" : rng.pick(["determined", "determined", "impossible", "indeterminate"] as const);
  for (let attempt = 0; attempt < 500; attempt++) {
    const model = level === 3 ? drawSpecial(rng) : drawGeneral(rng, level, outcome);
    if (model && wrongStatements(model).length >= 3) return model;
  }
  throw new Error("V1.M07.A04.g1: nessun sistema adatto trovato.");
}

/** Livelli 1 e 2: due rette con b ≠ 0 nella posizione scelta. */
function drawGeneral(rng: Rng_, level: number, outcome: Outcome): Model | null {
  const yCoefficient = () => (level === 1 ? rng.sign() : rng.pick([-4, -3, -2, -1, 1, 2, 3, 4, 5]));
  const a = rng.intExcept(-5, 5);
  const b = yCoefficient();
  let rows: [Row, Row];
  let point: [Rational, Rational] | undefined;
  if (outcome === "determined") {
    const x0 = rng.int(-5, 5);
    const y0 = rng.int(-5, 5);
    if (x0 === y0) return null;
    const a2 = rng.intExcept(-5, 5);
    const b2 = yCoefficient();
    rows = [[a, b, a * x0 + b * y0], [a2, b2, a2 * x0 + b2 * y0]];
    point = [R(x0), R(y0)];
  } else {
    // La seconda ha il primo membro multiplo della prima (anche di una frazione, al livello 2).
    const [p, q] = level === 1 ? [rng.pick([-3, -2, 2, 3]), 1] : rng.pick([[2, 1], [3, 1], [-2, 1], [-1, 1], [3, 2], [2, 3], [-3, 2], [4, 3]] as const);
    if ((a * p) % q !== 0 || (b * p) % q !== 0) return null;
    const c = rng.int(-8, 8);
    const proportional = R(c).mul(Rational.of(p, q));
    let c2: number;
    if (outcome === "indeterminate") {
      if (!proportional.isInteger()) return null;
      c2 = proportional.toInteger();
    } else {
      c2 = rng.int(-10, 10);
      if (R(c2).eq(proportional)) return null;
    }
    rows = [[a, b, c], [(a * p) / q, (b * p) / q, c2]];
  }
  if (rows.some((row) => Math.abs(row[2]) > 40)) return null;
  if (classify2(rows[0], rows[1]) !== outcome) return null;
  return { level, rows, position: point ? { outcome, point } : { outcome }, special: null };
}

/** Livello 3: una retta verticale (ax = c) o orizzontale (by = c), e una qualunque. */
function drawSpecial(rng: Rng_): Model | null {
  const kind = rng.pick(["vertical", "horizontal"] as const);
  const index = rng.pick([0, 1] as const);
  const x0 = rng.int(-5, 5);
  const y0 = rng.int(-5, 5);
  if (x0 === y0) return null;
  const s = rng.pick([2, 3, 4, -2, -3]);
  const specialRow: Row = kind === "vertical" ? [s, 0, s * x0] : [0, s, s * y0];
  const a2 = rng.intExcept(-5, 5);
  const b2 = rng.intExcept(-5, 5);
  const generalRow: Row = [a2, b2, a2 * x0 + b2 * y0];
  if (specialRow[2] === 0 || Math.abs(generalRow[2]) > 40) return null;
  const rows = (index === 0 ? [specialRow, generalRow] : [generalRow, specialRow]) as [Row, Row];
  return { level: 3, rows, position: { outcome: "determined", point: [R(x0), R(y0)] }, special: { index, kind } };
}

// ───────────────────────────── affermazioni ─────────────────────────────

function statement(position: Position): string {
  switch (position.outcome) {
    case "determined": {
      const [x0, y0] = position.point ?? [Rational.ZERO, Rational.ZERO];
      return `Le rette sono incidenti nel punto $(${numLatex(x0)};\\ ${numLatex(y0)})$: il sistema è determinato.`;
    }
    case "impossible":
      return "Le rette sono parallele e distinte: il sistema è impossibile.";
    case "indeterminate":
      return "Le rette coincidono: il sistema è indeterminato.";
  }
}

/** La posizione di due rette date in forma normale (con un errore già fatto, se le righe sono sbagliate). */
function positionOf(rows: readonly (readonly (number | Rational)[])[]): Position {
  const outcome = classify2(rows[0] as readonly (number | Rational)[], rows[1] as readonly (number | Rational)[]);
  if (outcome !== "determined") return { outcome };
  const solution = solveExact(rows) as Rational[];
  return { outcome, point: [solution[0] as Rational, solution[1] as Rational] };
}

/** La forma esplicita y = m·x + q di una retta con b ≠ 0. */
const explicit = (row: Row): { readonly m: Rational; readonly q: Rational } => ({ m: R(-row[0]).div(row[1]), q: R(row[2]).div(row[1]) });

function wrongStatements(model: Model): ExpectedWrong<string>[] {
  const { rows, position } = model;
  const candidates: ({ error: WrongError; value: string } | null)[] = [];
  const point = position.point;
  if (model.special) {
    const { index, kind } = model.special;
    const special = rows[index];
    const general = rows[1 - index] as Row;
    const known = kind === "vertical" ? 0 : 1;
    const other = 1 - known;
    const value = R(special[2]).div(special[known] as number);
    // Nell'altra equazione: a·x₀ + b·y = c′ con il termine noto portato senza cambiare segno.
    const slipOther = R(general[2]).add(R(general[known] as number).mul(value)).div(general[other] as number);
    const slipPoint = (k: Rational, o: Rational): [Rational, Rational] => (known === 0 ? [k, o] : [o, k]);
    candidates.push(point ? { error: "LOG.COPPIA_ORDINATA", value: statement({ outcome: "determined", point: [point[1], point[0]] }) } : null);
    candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: statement({ outcome: "determined", point: slipPoint(value, slipOther) }) });
    const inverted = R(special[known] as number).div(special[2]);
    const invertedOther = R(general[2]).sub(R(general[known] as number).mul(inverted)).div(general[other] as number);
    candidates.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: statement({ outcome: "determined", point: slipPoint(inverted, invertedOther) }) });
  } else {
    // Il segno del termine in x non cambiato ricavando la y: come se a avesse il segno opposto.
    const flipped = (r: number) => positionOf(rows.map((row, i) => (i === r ? [-row[0], row[1], row[2]] : [...row])));
    if (position.outcome === "determined" && point) {
      candidates.push({ error: "LOG.COPPIA_ORDINATA", value: statement({ outcome: "determined", point: [point[1], point[0]] }) });
      candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: statement(flipped(0)) });
      candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: statement(flipped(1)) });
    } else {
      candidates.push({ error: "ALG.SISTEMA_TERMINI_NOTI", value: statement({ outcome: position.outcome === "impossible" ? "indeterminate" : "impossible" }) });
      const first = explicit(rows[0]);
      const second = explicit(rows[1]);
      // m·x + q = m·x + q′: resta 0·x = q′ − q, letto x = q′ − q; poi y dalla prima retta.
      const x = second.q.sub(first.q);
      candidates.push({ error: "ALG.ZERO_PER_X", value: statement({ outcome: "determined", point: [x, first.m.mul(x).add(first.q)] }) });
      // Con le rette coincidenti, ricavando la x si arriva a 0·y = 0, letto y = 0: il punto della prima retta con y = 0.
      if (position.outcome === "indeterminate") {
        candidates.push({ error: "ALG.ZERO_PER_X", value: statement({ outcome: "determined", point: [R(rows[0][2]).div(rows[0][0]), Rational.ZERO] }) });
      }
      candidates.push({ error: "CALC.SEGNO_TRASPORTO", value: statement(flipped(0)) });
    }
  }
  return distinctWrong(statement(position), candidates, (s, t) => s === t);
}

// ───────────────────────────── scrittura ─────────────────────────────

const X = sym("x");
const Y = sym("y");

/** La retta y = m·x + q scritta a mano. */
function explicitLatex(m: Rational, q: Rational): string {
  const terms: Expr[] = [];
  if (!m.isZero()) terms.push(term(m, X));
  if (!q.isZero() || terms.length === 0) terms.push(num(q));
  return toLatex(relation(Y, "=", simplify(add(...terms))));
}

/** Da a·x + b·y = c a y = m·x + q, con il passaggio intermedio se b ≠ 1. */
function explicitText(row: Row): string {
  const { m, q } = explicit(row);
  const moved = toLatex(relation(term(row[1], Y), "=", simplify(add(...[num(row[2]), term(-row[0], X)].filter((t, i) => i > 0 || row[2] !== 0)))));
  return row[1] === 1 ? `$${explicitLatex(m, q)}$` : `$${moved}$, cioè $${explicitLatex(m, q)}$`;
}

function generalSteps(model: Model): SolutionStep[] {
  const { rows, position } = model;
  const first = explicit(rows[0]);
  const second = explicit(rows[1]);
  const steps: SolutionStep[] = [
    {
      text:
        `Ricava la $y$ da ogni equazione: il termine in $x$ passa a destra **cambiando segno**. ` +
        `Dalla prima, ${explicitText(rows[0])}; dalla seconda, ${explicitText(rows[1])}.`,
    },
  ];
  if (position.outcome === "determined" && position.point) {
    const [x0, y0] = position.point;
    const dm = first.m.sub(second.m);
    const dq = second.q.sub(first.q);
    steps.push({ text: `Le inclinazioni (i numeri davanti alla $x$) sono $${numLatex(first.m)}$ e $${numLatex(second.m)}$: sono diverse, quindi le rette sono **incidenti** e il sistema è determinato.` });
    steps.push({
      text:
        `Il punto comune ha la stessa $y$ sulle due rette: $${toLatex(simplify(add(term(first.m, X), num(first.q))))} = ${toLatex(simplify(add(term(second.m, X), num(second.q))))}$, ` +
        `cioè $${toLatex(term(dm, X))} = ${numLatex(dq)}$${dm.eq(1) ? "" : `, quindi $x = ${numLatex(x0)}$`}. Poi, nella prima retta, $y = ${first.m.eq(1) ? "" : first.m.eq(-1) ? "-" : `${numLatex(first.m)} \\cdot `}${paren(x0)}${first.q.isZero() ? "" : ` ${first.q.sign() < 0 ? "-" : "+"} ${numLatex(first.q.abs())}`} = ${numLatex(y0)}$.`,
    });
    steps.push({ text: `Le coordinate si scrivono nell'ordine $(x;\\ y)$: il punto è $(${numLatex(x0)};\\ ${numLatex(y0)})$. Controlla nella seconda equazione: $${rows[1][0] === 1 ? "" : rows[1][0] === -1 ? "-" : `${rows[1][0]} \\cdot `}${paren(x0)} ${rows[1][1] < 0 ? "-" : "+"} ${Math.abs(rows[1][1]) === 1 ? "" : `${Math.abs(rows[1][1])} \\cdot `}${paren(y0)} = ${rows[1][2]}$.` });
  } else {
    const same = position.outcome === "indeterminate";
    steps.push({
      text:
        `Le due rette hanno la stessa inclinazione, $${numLatex(first.m)}$: sono parallele oppure coincidono, e decidono i termini noti. ` +
        (same
          ? `Anche il numero da solo è lo stesso, $${numLatex(first.q)}$: è **la stessa retta**. Uguagliando le due $y$ resta $0 \\cdot x = 0$, vera per ogni $x$: le rette **coincidono** e il sistema è indeterminato.`
          : `I numeri da soli sono diversi, $${numLatex(first.q)}$ e $${numLatex(second.q)}$: le rette incontrano l'asse $y$ in due punti diversi. Uguagliando le due $y$ resta $0 \\cdot x = ${numLatex(second.q.sub(first.q))}$, che non è vera per nessun $x$ (non vuol dire $x = ${numLatex(second.q.sub(first.q))}$): le rette sono **parallele e distinte** e il sistema è impossibile.`),
    });
  }
  return steps;
}

function specialSteps(model: Model): SolutionStep[] {
  const special = model.special as NonNullable<Model["special"]>;
  const { rows } = model;
  const [x0, y0] = model.position.point as readonly [Rational, Rational];
  const line = rows[special.index];
  const general = rows[1 - special.index] as Row;
  const known = special.kind === "vertical" ? 0 : 1;
  const other = 1 - known;
  const knownName = known === 0 ? "x" : "y";
  const otherName = known === 0 ? "y" : "x";
  const value = known === 0 ? x0 : y0;
  const otherValue = known === 0 ? y0 : x0;
  const moved = R(general[known] as number).mul(value);
  const plugged = known === 0
    ? `${general[0]} \\cdot ${paren(value)} ${general[1] < 0 ? "-" : "+"} ${toLatex(term(Math.abs(general[1]), Y))} = ${general[2]}`
    : `${toLatex(term(general[0], X))} ${general[1] < 0 ? "-" : "+"} ${Math.abs(general[1]) === 1 ? "" : `${Math.abs(general[1])} \\cdot `}${paren(value)} = ${general[2]}`;
  return [
    {
      text:
        `La ${special.index === 0 ? "prima" : "seconda"} equazione, $${equationLatex([line[0], line[1]], line[2])}$, non ha la $${otherName}$: dà subito $${knownName} = \\dfrac{${line[2]}}{${line[known]}} = ${numLatex(value)}$ ` +
        `(si divide per il coefficiente). ${special.kind === "vertical" ? "È una retta **verticale**, parallela all'asse $y$" : "È una retta **orizzontale**, parallela all'asse $x$"}. ` +
        `L'altra retta non le è parallela: sono **incidenti** e il sistema è determinato.`,
    },
    {
      text:
        `Metti $${knownName} = ${numLatex(value)}$ nell'altra equazione: $${plugged}$. Porta $${numLatex(moved)}$ a destra **cambiandogli il segno**: ` +
        `$${toLatex(term(general[other] as number, other === 0 ? X : Y))} = ${numLatex(R(general[2]).sub(moved))}$${general[other] === 1 ? "" : `, quindi $${otherName} = ${numLatex(otherValue)}$`}.`,
    },
    { text: `Il punto comune, con le coordinate nell'ordine $(x;\\ y)$, è $(${numLatex(x0)};\\ ${numLatex(y0)})$.` },
  ];
}

function draftOf(model: Model): ExerciseDraft {
  const { rows } = model;
  const system = `\\begin{cases} ${rows.map((row) => equationLatex([row[0], row[1]], row[2])).join(" \\\\ ")} \\end{cases}`;
  const correct = statement(model.position);
  return {
    prompt: `Le due equazioni del sistema\n\n$$${system}$$\n\nsono due rette del piano cartesiano. Quale affermazione è vera?`,
    answer: { kind: "choice", correct, wrong: wrongStatements(model) },
    steps: [...(model.special ? specialSteps(model) : generalSteps(model)), { text: `Quindi: ${correct.charAt(0).toLowerCase()}${correct.slice(1)}` }],
    hints: model.special
      ? ["Un'equazione con una sola incognita è una retta parallela a un asse: quale?", "Da quell'equazione ricavi subito un'incognita; mettila nell'altra equazione per trovare l'altra coordinata."]
      : [
        "Scrivi le due rette nella forma $y = mx + q$ e confronta le inclinazioni, cioè i numeri davanti alla $x$.",
        "Inclinazioni diverse: rette incidenti, e il punto comune si trova uguagliando le due $y$. Inclinazioni uguali: confronta i numeri da soli.",
      ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** La posizione chiesta con due parametri. */
type PairAsk = "same" | "parallel" | "incident";

type TolModel =
  /**
   * Due rette con i primi membri proporzionali per h = `h` e tutte e tre le parti proporzionali anche per k = `known`.
   * `rows` ha i valori veri; `hidden` dice quale coefficiente è h (riga e colonna) e in quale riga il termine noto è k.
   */
  | { readonly kind: "pair"; readonly ask: PairAsk; readonly rows: readonly [Row, Row]; readonly hidden: { readonly row: 0 | 1; readonly column: 0 | 1; readonly known: 0 | 1 }; readonly skip: boolean }
  /** y = k²x + αk + β e y = (sk − p)x + γk + δ: k² = sk − p per i due valori speciali. */
  | { readonly kind: "explicit"; readonly ask: ParameterAsk; readonly s: number; readonly p: number; readonly q1: readonly [number, number]; readonly q2: readonly [number, number]; readonly specials: readonly SpecialValue[] }
  /** Tre rette per il punto comune delle prime due: k è un coefficiente della terza. */
  | { readonly kind: "triple"; readonly rows: readonly [Row, Row]; readonly point: readonly [number, number]; readonly column: 0 | 1; readonly other: number; readonly right: number };

type PairModel = Extract<TolModel, { kind: "pair" }>;
type ExplicitModel = Extract<TolModel, { kind: "explicit" }>;
type TripleModel = Extract<TolModel, { kind: "triple" }>;

function drawPair(rng: Rng_, ask: PairAsk): PairModel | null {
  const [p, q] = rng.pick([[2, 1], [-2, 1], [3, 1], [-3, 1], [3, 2], [-3, 2], [3, 2], [-3, 2], [2, 3], [-2, 3], [4, 3], [-1, 2], [1, 2], [-1, 1]] as const);
  const first: Row = [rng.intExcept(-9, 9), rng.intExcept(-9, 9), rng.intExcept(-12, 12)];
  if (first.some((value) => (value * p) % q !== 0)) return null;
  const second = first.map((value) => (value * p) / q) as unknown as Row;
  if (second.some((value) => Math.abs(value) > 18) || Math.abs(first[0]) === Math.abs(first[1])) return null;
  return { kind: "pair", ask, rows: [first, second], hidden: { row: rng.pick([0, 1] as const), column: rng.pick([0, 1] as const), known: rng.pick([0, 1] as const) }, skip: rng.bool() };
}

function drawExplicit(rng: Rng_, ask: ParameterAsk): ExplicitModel | null {
  const r1 = rng.int(-5, 4);
  const r2 = rng.int(r1 + 1, 6);
  // La differenza dei termini noti, λ(k − z), si annulla in uno dei due valori, oppure in un altro numero o mai.
  const zero = rng.pick([r1, r2, r1, r2, null]);
  const q2: [number, number] = [rng.pick([0, 0, 1, -1]), rng.intExcept(-6, 6)];
  const lambda = rng.pick([1, 1, 2, -1, -2]);
  const gap: [number, number] = zero === null ? [0, rng.intExcept(-6, 6)] : [lambda, -lambda * zero];
  const q1: [number, number] = [q2[0] + gap[0], q2[1] + gap[1]];
  if (Math.abs(q1[1]) > 12) return null;
  const specials = [r1, r2].map((k): SpecialValue => ({ k, outcome: k === zero ? "indeterminate" : "impossible" }));
  return { kind: "explicit", ask, s: r1 + r2, p: r1 * r2, q1, q2, specials };
}

function drawTriple(rng: Rng_): TripleModel | null {
  const [x0, y0] = [rng.intExcept(-5, 5), rng.intExcept(-5, 5)];
  const line = (): Row => {
    const [a, b] = [rng.pick([1, 1, 2, 3, -1, -2]), rng.pick([1, -1, 2, -2, 3])];
    return [a, b, a * x0 + b * y0];
  };
  const rows: [Row, Row] = [line(), line()];
  const column = rng.pick([0, 1] as const);
  const [other, right] = [rng.intExcept(-5, 5), rng.int(-9, 9)];
  if (Math.abs(x0) === Math.abs(y0) || classify2(rows[0], rows[1]) !== "determined" || rows.some((row) => Math.abs(row[2]) > 15)) return null;
  const model: TripleModel = { kind: "triple", rows, point: [x0, y0], column, other, right };
  const value = tripleValue(model, [x0, y0]);
  return value && value.d <= 5n && !value.isZero() && value.abs().toNumber() <= 12 ? model : null;
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["pair", "pair", "pair", "explicit", "explicit", "explicit", "triple", "triple"] as const);
  const pairAsk = rng.pick(["same", "parallel", "parallel", "incident"] as const);
  const ask = rng.pick(["impossible", "impossible", "indeterminate", "solvable"] as const);
  for (;;) {
    const model = kind === "pair" ? drawPair(rng, pairAsk) : kind === "explicit" ? drawExplicit(rng, ask) : drawTriple(rng);
    if (model && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

/** α·k + β in LaTeX. */
const inK = (alpha: number, beta: number): string => toLatex(simplify(add(...[...(alpha === 0 ? [] : [term(alpha, sym("k"))]), ...(beta === 0 && alpha !== 0 ? [] : [num(beta)])])));

// — Due parametri —

/** Una condizione su h e una su k: h uguale o diverso da un valore; k uguale, diverso, o qualunque (null). */
interface PairCondition {
  readonly h: Rational;
  readonly hEqual: boolean;
  readonly k: Rational | null;
  readonly kEqual: boolean;
}

function pairOption({ h, hEqual, k, kEqual }: PairCondition): TolOption {
  const first = `$h ${hEqual ? "=" : "\\ne"} ${numLatex(h)}$`;
  return {
    text: k === null ? `${first}, per ogni valore di $k$` : `${first} e $k ${kEqual ? "=" : "\\ne"} ${numLatex(k)}$`,
    key: `${hEqual} ${h.toString()} ${k === null ? "ogni" : `${kEqual} ${k.toString()}`}`,
  };
}

interface PairNumbers {
  readonly h: Rational;
  readonly k: Rational;
  /** Gli stessi due numeri con la proporzione rovesciata. */
  readonly invertedH: Rational;
  readonly invertedK: Rational;
}

/** I valori di h e k dalla proporzione tra le due righe, e quelli con la proporzione rovesciata. */
function pairNumbers({ rows, hidden }: PairModel): PairNumbers {
  const [rowH, rowOther] = [rows[hidden.row], rows[1 - hidden.row] as Row];
  // Quanto vale la riga di h rispetto all'altra, letto sull'incognita senza parametro.
  const ratio = R(rowH[1 - hidden.column] as number).div(rowOther[1 - hidden.column] as number);
  const ratioK = hidden.known === hidden.row ? ratio : ratio.inv();
  const knownOther = rows[1 - hidden.known]?.[2] as number;
  return {
    h: ratio.mul(rowOther[hidden.column]),
    k: ratioK.mul(knownOther),
    invertedH: R(rowOther[hidden.column]).div(ratio),
    invertedK: R(knownOther).div(ratioK),
  };
}

function pairAnswer(model: PairModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const { h, k, invertedH, invertedK } = pairNumbers(model);
  const option = (hValue: Rational, hEqual: boolean, kValue: Rational | null, kEqual = true): TolOption => pairOption({ h: hValue, hEqual, k: kValue, kEqual });
  const slip = (error: ErrorCode, value: TolOption): TolSlip => ({ ...value, error });
  const twice = (error: ErrorCode, also: ErrorCode, value: TolOption): TolSlip => ({ ...value, ...both(error, also) });
  const other = slip("LOG.ALTRA_DOMANDA", option(h, false, null));
  let correct: TolOption;
  let slips: TolSlip[];
  switch (model.ask) {
    case "same":
      correct = option(h, true, k);
      slips = [
        slip("ALG.SISTEMA_TERMINI_NOTI", option(h, true, null)),
        model.skip ? null : slip("ALG.COEFFICIENTE_INVERTITO", option(h, true, invertedK)),
        slip("CALC.REGOLA_SEGNI", option(h.neg(), true, k)),
        slip("ALG.SISTEMA_TERMINI_NOTI", option(h, true, k, false)),
        slip("ALG.COEFFICIENTE_INVERTITO", option(invertedH, true, invertedK)),
        other,
        twice("CALC.REGOLA_SEGNI", "ALG.SISTEMA_TERMINI_NOTI", option(h.neg(), true, null)),
        twice("CALC.REGOLA_SEGNI", "ALG.SISTEMA_TERMINI_NOTI", option(h.neg(), true, k, false)),
        twice("ALG.COEFFICIENTE_INVERTITO", "ALG.SISTEMA_TERMINI_NOTI", option(invertedH, true, null)),
        model.skip ? null : twice("CALC.REGOLA_SEGNI", "ALG.COEFFICIENTE_INVERTITO", option(h.neg(), true, invertedK)),
      ];
      break;
    case "parallel":
      correct = option(h, true, k, false);
      slips = [
        slip("ALG.SISTEMA_TERMINI_NOTI", option(h, true, null)),
        slip("ALG.SISTEMA_TERMINI_NOTI", option(h, true, k)),
        model.skip ? null : slip("ALG.COEFFICIENTE_INVERTITO", option(invertedH, true, k, false)),
        slip("CALC.REGOLA_SEGNI", option(h.neg(), true, k, false)),
        slip("ALG.COEFFICIENTE_INVERTITO", option(h, true, invertedK, false)),
        other,
        twice("CALC.REGOLA_SEGNI", "ALG.SISTEMA_TERMINI_NOTI", option(h.neg(), true, null)),
        twice("CALC.REGOLA_SEGNI", "ALG.SISTEMA_TERMINI_NOTI", option(h.neg(), true, k)),
        model.skip ? null : twice("ALG.COEFFICIENTE_INVERTITO", "ALG.SISTEMA_TERMINI_NOTI", option(invertedH, true, null)),
        model.skip ? null : twice("ALG.COEFFICIENTE_INVERTITO", "ALG.SISTEMA_TERMINI_NOTI", option(invertedH, true, k)),
      ];
      break;
    case "incident":
      correct = option(h, false, null);
      slips = [
        slip("LOG.NECESSARIA_SUFFICIENTE", option(h, false, k, false)),
        model.skip ? null : slip("CALC.REGOLA_SEGNI", option(h.neg(), false, null)),
        slip("ALG.COEFFICIENTE_INVERTITO", option(invertedH, false, null)),
        slip("LOG.ALTRA_DOMANDA", option(h, true, k, false)),
        slip("LOG.ALTRA_DOMANDA", option(h, true, null)),
        twice("LOG.NECESSARIA_SUFFICIENTE", "CALC.REGOLA_SEGNI", option(h.neg(), false, k, false)),
        twice("LOG.NECESSARIA_SUFFICIENTE", "ALG.COEFFICIENTE_INVERTITO", option(invertedH, false, k, false)),
        model.skip ? null : twice("CALC.REGOLA_SEGNI", "LOG.ALTRA_DOMANDA", option(h.neg(), true, null)),
      ];
      break;
  }
  return { correct, wrong: tolWrongs(correct, slips) };
}

/** Le due equazioni del testo, con h e k al loro posto. */
function pairSystem({ rows, hidden }: PairModel): string {
  const lines = rows.map((row, r) => {
    const coefficient = (c: 0 | 1): Expr => (hidden.row === r && hidden.column === c ? mul(sym("h"), c === 0 ? X : Y) : term(row[c], c === 0 ? X : Y));
    return toLatex(relation(add(coefficient(0), coefficient(1)), "=", hidden.known === r ? sym("k") : num(row[2])));
  });
  return `\\begin{cases} ${lines.join(" \\\\ ")} \\end{cases}`;
}

const PAIR_ASK: Readonly<Record<PairAsk, string>> = { same: "**coincidono**", parallel: "sono **parallele e distinte**", incident: "si incontrano in **un solo punto**" };

function pairSteps(model: PairModel, correct: TolOption): SolutionStep[] {
  const { rows, hidden } = model;
  const { h, k } = pairNumbers(model);
  const [rowH, rowOther] = [rows[hidden.row], rows[1 - hidden.row] as Row];
  const other = 1 - hidden.column;
  // Il prodotto in croce: h per il coefficiente dell'altra riga nell'altra colonna.
  const factor = rowOther[other] as number;
  const product = (rowOther[hidden.column] as number) * (rowH[other] as number);
  const ratio = R(rowH[other] as number).div(factor);
  const names = ["prima", "seconda"] as const;
  const knownOther = rows[1 - hidden.known]?.[2] as number;
  const ratioK = hidden.known === hidden.row ? ratio : ratio.inv();
  const ends: Record<PairAsk, string> = {
    same: "Coincidono se sono proporzionali anche i termini noti: servono **tutte e due** le condizioni.",
    parallel: "Parallele e distinte vuol dire stessa inclinazione ma termini noti **non** proporzionali.",
    incident: "Con inclinazioni diverse le rette si incontrano sempre, qualunque sia $k$: il termine noto sposta la retta, non la inclina.",
  };
  return [
    {
      text:
        `**L'inclinazione.** Le rette hanno la stessa inclinazione quando $ab' - a'b = 0$, cioè quando i prodotti in croce sono uguali:\n\n` +
        `$$${toLatex(term(factor, sym("h")))} = ${paren(rowOther[hidden.column] as number)} \\cdot ${paren(rowH[other] as number)} = ${product}$$\n\n${factor === 1 ? "" : `Quindi $h = ${numLatex(h)}$. `}Per ogni altro $h$ sono incidenti.`,
    },
    {
      text:
        `**I termini noti.** Per $h = ${numLatex(h)}$ il primo membro della ${names[hidden.known]} equazione è quello della ${names[1 - hidden.known]} moltiplicato per $${numLatex(ratioK)}$. ` +
        `Le rette sono la stessa retta se lo è anche il termine noto:\n\n$$k = ${numLatex(ratioK)} \\cdot ${paren(knownOther)} = ${numLatex(k)}$$\n\nPer ogni altro $k$ sono parallele e distinte.`,
    },
    { text: `${ends[model.ask]} La risposta è: ${correct.text}.` },
  ];
}

// — Le rette in forma esplicita —

const EXPLICIT_ASK: Readonly<Record<ParameterAsk, string>> = {
  impossible: "sono **parallele e distinte**",
  indeterminate: "**coincidono**",
  solvable: "hanno **almeno un punto in comune**",
};

function explicitAnswer({ ask, s, specials }: ExplicitModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const [low, high] = specials as [SpecialValue, SpecialValue];
  const zeroSlip: Parameters<typeof parameterSlips>[2][number] =
    s === 0
      ? { error: "ALG.RADICE_DEL_QUADRATO", specials: [high] }
      : low.k === 0 || high.k === 0
        ? { error: "ALG.DIVISIONE_PER_INCOGNITA", specials: specials.filter((special) => special.k !== 0) }
        : { error: "ALG.SEGNI_FATTORI", specials: specials.map((special) => ({ ...special, k: 0 - special.k })) };
  const correct = valuesOption(valuesFor(ask, specials));
  return { correct, wrong: tolWrongs(correct, parameterSlips(ask, specials, [zeroSlip])) };
}

/** y = (coefficiente)x + (termine noto), con i coefficienti in k. */
function explicitRow(slope: Expr, [alpha, beta]: readonly [number, number]): string {
  const known = [...(alpha === 0 ? [] : [term(alpha, sym("k"))]), ...(beta === 0 ? [] : [num(beta)])];
  const first = slope.kind === "num" ? term(slope.value, X) : mul(slope, X);
  return toLatex(relation(Y, "=", slope.kind === "num" && slope.value.isZero() ? (known.length === 0 ? num(0) : add(...known)) : add(first, ...known)));
}

const secondSlope = ({ s, p }: ExplicitModel): Expr => (s === 0 ? num(-p) : p === 0 ? term(s, sym("k")) : add(term(s, sym("k")), num(-p)));
const explicitSystem = (model: ExplicitModel): string =>
  `\\begin{cases} ${explicitRow(pow(sym("k"), 2), model.q1)} \\\\ ${explicitRow(secondSlope(model), model.q2)} \\end{cases}`;

function explicitSteps(model: ExplicitModel, correct: TolOption): SolutionStep[] {
  const { s, p, q1, q2, specials } = model;
  const [r1, r2] = specials.map((special) => special.k) as [number, number];
  const at = ([alpha, beta]: readonly [number, number], k: number): number => alpha * k + beta;
  const factors = (r: number): string => (r === 0 ? "k" : `\\left(${inK(1, -r)}\\right)`);
  const solved = s === 0
    ? `k^2 = ${-p}$$\n\ncioè per $k = ${r1}$ **e** per $k = ${r2}$`
    : `k^2 ${s < 0 ? "+" : "-"} ${Math.abs(s) === 1 ? "" : Math.abs(s)}k${p === 0 ? "" : ` ${p < 0 ? "-" : "+"} ${Math.abs(p)}`} = 0$$\n\nIl trinomio si scompone:\n\n$$${(r2 === 0 ? [r2, r1] : [r1, r2]).map(factors).join("")} = 0$$\n\nQuesto succede per $k = ${r1}$ **e** per $k = ${r2}$`;
  return [
    { text: `**La stessa inclinazione.** I numeri davanti alla $x$ sono uguali quando${s === 0 ? "" : ` $k^2 = ${toLatex(secondSlope(model))}$, cioè`}\n\n$$${solved}. Per ogni altro $k$ le rette sono incidenti.` },
    {
      text: `**I termini noti** dicono se le rette sono distinte.\n\n${specials
        .map(({ k, outcome }) => {
          const line = (q: readonly [number, number]): string => explicitLatex(R(k * k), R(at(q, k)));
          return outcome === "indeterminate"
            ? `- $k = ${k}$: tutte e due sono $${line(q1)}$. Le rette **coincidono**.`
            : `- $k = ${k}$: $${line(q1)}$ e $${line(q2)}$. Le rette sono **parallele e distinte**.`;
        })
        .join("\n")}`,
    },
    { text: `${model.ask === "solvable" ? "Un punto in comune c'è sia con le rette incidenti sia con le rette coincidenti: si toglie solo dove sono parallele e distinte." : `Si chiede quando ${EXPLICIT_ASK[model.ask]}.`} La risposta è: ${correct.text}.` },
  ];
}

// — Tre rette per un punto —

/** Il valore di k per cui la terza retta passa per il punto dato (null se non dipende da k). */
function tripleValue({ column, other, right }: TripleModel, point: readonly (number | Rational)[], sign: 1 | -1 = 1): Rational | null {
  const coordinate = R(point[column] as number | Rational);
  if (coordinate.isZero()) return null;
  return R(right).sub(R(other).mul(point[1 - column] as number | Rational).mul(sign)).div(coordinate);
}

function tripleAnswer(model: TripleModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const { rows, point, column, other } = model;
  const value = tripleValue(model, point) as Rational;
  const option = (v: Rational): TolOption => ({ text: `$k = ${numLatex(v)}$`, key: v.toString() });
  const slip = (error: ErrorCode, v: Rational | null | undefined): TolSlip => (v && v.d <= 12n && v.abs().toNumber() <= 40 ? { ...option(v), error } : null);
  // Il punto trovato male: il termine in x portato a destra senza cambiare segno, in una delle due rette.
  const flipped = (r: number): Rational | null => {
    const solution = solveExact(rows.map((row, i) => (i === r ? [-row[0], row[1], row[2]] : [...row])));
    return solution && tripleValue(model, solution);
  };
  // La terza retta parallela alla prima, invece che per il punto comune.
  const [a, b] = rows[0];
  const parallel = column === 0 ? R(a * other).div(b) : R(b * other).div(a);
  const slips = [
    slip("LOG.COPPIA_ORDINATA", tripleValue(model, [point[1], point[0]])),
    slip("CALC.SEGNO_TRASPORTO", tripleValue(model, point, -1)),
    slip("CALC.SEGNO_TRASPORTO", flipped(0)),
    slip("ALG.COEFFICIENTE_INVERTITO", value.isZero() ? null : value.inv()),
    slip("LOG.ALTRA_DOMANDA", parallel),
  ];
  return { correct: option(value), wrong: tolWrongs(option(value), slips) };
}

const thirdLine = ({ column, other, right }: TripleModel): string =>
  toLatex(relation(column === 0 ? add(mul(sym("k"), X), term(other, Y)) : add(term(other, X), mul(sym("k"), Y)), "=", num(right)));
const rowText = (row: Row): string => equationLatex([row[0], row[1]], row[2]);

function tripleSteps(model: TripleModel): SolutionStep[] {
  const { rows, point, column, other, right } = model;
  const value = tripleValue(model, point) as Rational;
  const fixed = other * (point[1 - column] as number);
  const known = point[column] as number;
  const pointText = `(${point[0]};\\ ${point[1]})`;
  const check = rows.map((row) => `${row[0] === 1 ? "" : row[0] === -1 ? "-" : `${row[0]} \\cdot `}${paren(point[0])} ${row[1] < 0 ? "-" : "+"} ${Math.abs(row[1]) === 1 ? "" : `${Math.abs(row[1])} \\cdot `}${paren(point[1])} = ${row[2]}`);
  return [
    { text: `**Il punto comune alle prime due rette** è la soluzione del sistema delle loro equazioni:\n\n$$\\begin{cases} ${rows.map(rowText).join(" \\\\ ")} \\end{cases}$$\n\nSi risolve per sostituzione o per riduzione, e viene $${pointText}$. Controllo: $${check[0]}$ e $${check[1]}$.` },
    {
      text:
        `**La terza retta passa per quel punto** se le sue coordinate rendono vera l'equazione $${thirdLine(model)}$. Con $x = ${point[0]}$ e $y = ${point[1]}$:\n\n` +
        `$$${toLatex(relation(simplify(add(term(known, sym("k")), num(fixed))), "=", num(right)))}$$\n\nQuindi $${toLatex(term(known, sym("k")))} = ${right - fixed}$${known === 1 ? "" : ` e $k = ${numLatex(value)}$`}.`,
    },
    { text: `La risposta è $k = ${numLatex(value)}$.` },
  ];
}

// — Testo —

function tolAnswer(model: TolModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  return model.kind === "pair" ? pairAnswer(model) : model.kind === "explicit" ? explicitAnswer(model) : tripleAnswer(model);
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { correct, wrong } = tolAnswer(model);
  const answer: ExerciseDraft["answer"] = { kind: "choice", correct: correct.text, wrong };
  switch (model.kind) {
    case "pair":
      return {
        prompt: `Nel sistema\n\n$$${pairSystem(model)}$$\n\n$h$ e $k$ sono due numeri reali fissati. Le due rette rappresentate dalle equazioni ${PAIR_ASK[model.ask]} se e solo se:`,
        answer,
        steps: pairSteps(model, correct),
        hints: [
          "L'inclinazione delle rette dipende solo dai coefficienti di $x$ e $y$. Per quale $h$ è la stessa?",
          "Con la stessa inclinazione, le equazioni hanno i primi membri proporzionali: guarda se sono nella stessa proporzione anche i termini noti.",
        ],
      };
    case "explicit":
      return {
        prompt: `Le due equazioni del sistema\n\n$$${explicitSystem(model)}$$\n\nsono due rette per ogni valore di $k$. Per quali valori reali di $k$ ${EXPLICIT_ASK[model.ask]}?`,
        answer,
        steps: explicitSteps(model, correct),
        hints: [
          "Le equazioni hanno già la forma $y = mx + q$: quando i due numeri davanti alla $x$ sono uguali?",
          "Trova **tutti** i valori di $k$ che danno la stessa inclinazione, poi mettili nelle equazioni uno alla volta e confronta i termini noti.",
        ],
      };
    case "triple":
      return {
        prompt: `Le rette $${rowText(model.rows[0])}$, $${rowText(model.rows[1])}$ e $${thirdLine(model)}$ passano per uno stesso punto per:`,
        answer,
        steps: tripleSteps(model),
        hints: ["Le prime due equazioni non hanno parametri: in quale punto si incontrano le loro rette?", "Un punto sta su una retta quando le sue coordinate risolvono l'equazione della retta."],
      };
  }
}

/** La verifica del livello 4: si mettono dei numeri al posto dei parametri e si classifica il sistema che ne esce. */
function tolHolds(model: TolModel, correct: RichText, wrong: readonly ExpectedWrong<RichText>[]): boolean {
  if (correct !== tolAnswer(model).correct.text || wrong.some((item) => item.value === correct)) return false;
  switch (model.kind) {
    case "pair": {
      const { rows, hidden, ask } = model;
      const { h, k } = pairNumbers(model);
      const outcomeFor = (hValue: Rational, kValue: Rational): Outcome => {
        const filled = rows.map((row, r) => row.map((value, c) => (hidden.row === r && hidden.column === c ? hValue : c === 2 && hidden.known === r ? kValue : R(value))));
        return classify2(filled[0] as Rational[], filled[1] as Rational[]);
      };
      const expected: Record<PairAsk, Outcome> = { same: "indeterminate", parallel: "impossible", incident: "determined" };
      const shifts = [0, 1, -1, 5];
      return shifts.every((u) => shifts.every((v) => {
        const holds = ask === "incident" ? u !== 0 : u === 0 && (ask === "same") === (v === 0);
        return (outcomeFor(h.add(u), k.add(v)) === expected[ask]) === holds;
      }));
    }
    case "explicit": {
      const { ask, s, p, q1, q2, specials } = model;
      const answer = valuesFor(ask, specials);
      // k² − sk + p è di secondo grado in k: ha al più i due zeri trovati.
      if (specials.length !== 2) return false;
      for (let k = -30; k <= 30; k++) {
        const outcome = classify2([k * k, -1, -(q1[0] * k + q1[1])], [s * k - p, -1, -(q2[0] * k + q2[1])]);
        if ((ask === "solvable" ? outcome !== "impossible" : outcome === ask) !== hasValue(answer, k)) return false;
      }
      return true;
    }
    case "triple": {
      const { rows, column, other, right } = model;
      const solution = solveExact(rows);
      const value = tripleValue(model, model.point);
      if (!solution || !value) return false;
      const third = column === 0 ? [value, R(other)] : [R(other), value];
      return third.reduce((total, c, i) => total.add(c.mul(solution[i] as Rational)), Rational.ZERO).eq(right);
    }
  }
}

export default defineGenerator({
  code: "V1.M07.A04.g1",
  skill: "V1.M07.A04",
  lesson: "V1.M07.L04",
  title: "Rette incidenti, parallele, coincidenti",
  levels: [1, 2, 3, 4],
  errors: [
    "CALC.SEGNO_TRASPORTO", "LOG.COPPIA_ORDINATA", "ALG.SISTEMA_TERMINI_NOTI", "ALG.ZERO_PER_X", "ALG.COEFFICIENTE_INVERTITO",
    "CALC.REGOLA_SEGNI", "ALG.PARAMETRO_COEFFICIENTE", "ALG.SEGNI_FATTORI", "ALG.RADICE_DEL_QUADRATO", "ALG.DIVISIONE_PER_INCOGNITA", "LOG.NECESSARIA_SUFFICIENTE", "LOG.ALTRA_DOMANDA",
  ],
  limits: { maxInteger: 40, maxDenominator: 30 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  // Verifica indipendente: la posizione si ricava dalle equazioni con il prodotto in croce e la
  // proporzione dei termini noti, il punto con l'eliminazione esatta; il punto deve rendere vere le
  // due equazioni. L'affermazione giusta deve essere quella di questa posizione.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "choice") return false;
    if (exercise.level === 4) return tolHolds(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), answer.correct, answer.wrong);
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const position = positionOf(model.rows);
    if (position.point) {
      const [x0, y0] = position.point;
      if (!model.rows.every((row) => x0.mul(row[0]).add(y0.mul(row[1])).eq(row[2]))) return false;
    }
    return answer.correct === statement(position) && !answer.wrong.some((wrong) => wrong.value === answer.correct);
  },
});
