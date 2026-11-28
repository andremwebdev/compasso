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

import { defineGenerator, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { simplify } from "../../../motore/algebra/simplify";
import { add, num, relation, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { classify2, equationLatex, numLatex, paren, solveExact, term, type Outcome } from "../../comuni/linear-systems";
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

export default defineGenerator({
  code: "V1.M07.A04.g1",
  skill: "V1.M07.A04",
  lesson: "V1.M07.L04",
  title: "Rette incidenti, parallele, coincidenti",
  levels: [1, 2, 3],
  errors: ["CALC.SEGNO_TRASPORTO", "LOG.COPPIA_ORDINATA", "ALG.SISTEMA_TERMINI_NOTI", "ALG.ZERO_PER_X", "ALG.COEFFICIENTE_INVERTITO"],
  limits: { maxInteger: 40, maxDenominator: 30 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  // Verifica indipendente: la posizione si ricava dalle equazioni con il prodotto in croce e la
  // proporzione dei termini noti, il punto con l'eliminazione esatta; il punto deve rendere vere le
  // due equazioni. L'affermazione giusta deve essere quella di questa posizione.
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "choice") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const position = positionOf(model.rows);
    if (position.point) {
      const [x0, y0] = position.point;
      if (!model.rows.every((row) => x0.mul(row[0]).add(y0.mul(row[1])).eq(row[2]))) return false;
    }
    return answer.correct === statement(position) && !answer.wrong.some((wrong) => wrong.value === answer.correct);
  },
});
