// Valutazione di una risposta (specifica, sezioni 5 e 7), con il riconoscimento degli errori
// attraverso le risposte sbagliate previste.
//
// Ordine dei controlli per una risposta scritta:
// 1. il testo si legge? Altrimenti «invalid» (non si registra: Andrea lo corregge);
// 2. è equivalente alla risposta giusta? Se sì: decimale dove serve la forma esatta → FORMA.DECIMALE;
//    vincolo di forma non rispettato → FORMA.NON_RICHIESTA; altrimenti giusta;
// 3. è equivalente a una risposta sbagliata prevista? → quell'errore;
// 4. è un decimale che approssima la risposta giusta? → FORMA.DECIMALE;
// 5. altrimenti → NON_CLASSIFICATO.
// Gli insiemi di soluzioni seguono lo stesso ordine, con il confronto per struttura al posto dell'equivalenza.

import { UNCLASSIFIED, type ErrorCode } from "../errori";
import { limitsEqual, parseLimitValue, type LimitValue } from "../motore/calculus/limit";
import { equivalent } from "../motore/equivalence/equivalence";
import { EngineError } from "../motore/errors";
import { evaluate } from "../motore/expr/evaluate";
import { degrees } from "../motore/expr/build";
import type { Expr } from "../motore/expr/types";
import { containsDecimal, isConstant, some } from "../motore/expr/walk";
import { checkFinished, checkForms, type FormConstraint } from "../motore/form/constraints";
import { matrix, matricesEquivalent, matrixSize, type Matrix } from "../motore/linalg/matrix";
import { parseExpression } from "../motore/parser/parse";
import { parseSolutionSet } from "../motore/parser/sets";
import { isCanonicalSet, setHasDecimal, setsEqual, type SolutionSet } from "../motore/sets";
import { checkVerdict, matchesWrong } from "./checks";
import { choiceOptions } from "./choices";
import { expectedWrongs } from "./generate";
import type { Evaluation, ExpectedWrong, Exercise, ExpressionAnswer, ExpressionCheck, NumberAnswer, Response, SetAnswer } from "./schema";

const CORRECT: Evaluation = { outcome: "correct" };
const UNCLASSIFIED_WRONG: Evaluation = { outcome: "wrong", error: UNCLASSIFIED, cause: "unclassified" };
const DECIMAL_WRONG: Evaluation = {
  outcome: "wrong",
  error: "FORMA.DECIMALE",
  cause: "decimal",
  message: "Valore giusto, ma serve la forma esatta.",
};
const INCOMPLETE: Evaluation = { outcome: "invalid", message: "La risposta non è completa." };

const expected = (error: ErrorCode): Evaluation => ({ outcome: "wrong", error, cause: "expected" });

/** Errore riconosciuto da una risposta sbagliata prevista, con quello che lei ne dice: dove nasce (composti), il secondo errore, la spiegazione scritta per il caso. */
const recognized = ({ error, part, step, also, note }: Omit<ExpectedWrong<unknown>, "value">): Evaluation => ({
  outcome: "wrong",
  error,
  cause: "expected",
  ...(part !== undefined ? { part } : {}),
  ...(step !== undefined ? { step } : {}),
  ...(also !== undefined ? { also } : {}),
  ...(note !== undefined ? { note } : {}),
});

/** «1.125»: il motore lo legge 1125, all'italiana; con il punto decimale (il tasto dei numeri a destra sul PC) sarebbe 1,125. */
const POINT_DECIMAL = /(?<![\d.,])([1-9]\d{0,2})\.(?!000)(\d{3})(?![\d.,])/g;

/** La stessa risposta con quei punti letti come decimali; null se non ce ne sono. */
function withPointDecimals(response: Response): Response | null {
  const read = (text: string): string => text.replace(POINT_DECIMAL, "$1,$2");
  if (response.kind === "text") return read(response.text) === response.text ? null : { kind: "text", text: read(response.text) };
  if (response.kind !== "matrix" || response.cells.every((row) => row.every((cell) => read(cell) === cell))) return null;
  return { kind: "matrix", cells: response.cells.map((row) => row.map(read)) };
}

/**
 * Valuta la risposta di Andrea a un esercizio. Un numero come «1.125» si può leggere in due modi: se in
 * uno dei due la risposta è giusta è giusta, e se in uno dei due si riconosce l'errore vale quello.
 */
export function evaluateResponse(exercise: Exercise, response: Response): Evaluation {
  const evaluation = evaluateReading(exercise, response);
  const other = evaluation.outcome === "correct" ? null : withPointDecimals(response);
  if (!other) return evaluation;
  const second = evaluateReading(exercise, other);
  const better = second.outcome === "correct" || (second.outcome === "wrong" && second.cause !== "unclassified" && evaluation.outcome === "wrong" && evaluation.cause === "unclassified");
  return better ? second : evaluation;
}

function evaluateReading(exercise: Exercise, response: Response): Evaluation {
  if (response.kind === "skip") return { outcome: "skipped" };
  const { answer } = exercise;
  const mismatch = (): never => {
    throw new EngineError(`Risposta di tipo «${response.kind}» per un esercizio di tipo «${answer.kind}».`);
  };

  // Scelta multipla: vale per ogni esercizio che ha le opzioni (0 = giusta, k = k-esima sbagliata prevista).
  if (response.kind === "choice") {
    const options = choiceOptions(exercise);
    if (!options || !options.some((option) => option.index === response.index)) return mismatch();
    if (response.index === 0) return CORRECT;
    const chosen = expectedWrongs(answer)[response.index - 1];
    return chosen ? recognized(chosen) : UNCLASSIFIED_WRONG;
  }

  switch (answer.kind) {
    case "choice":
      return mismatch();

    case "number":
    case "expression": {
      if (response.kind !== "text") return mismatch();
      // «Che percentuale…?»: 12% è il numero 12, non 0,12.
      const text = answer.kind === "number" && answer.unit === "percent" ? response.text.replace(/\s*%\s*$/, "") : response.text;
      const parsed = parseExpression(text, { complex: answer.complex ?? false });
      if (!parsed.ok) return { outcome: "invalid", message: parsed.error.message, position: parsed.error.position };
      if (!parsed.complete) return INCOMPLETE;
      if (answer.kind === "number") {
        if (!isConstant(parsed.value)) return { outcome: "invalid", message: "Qui serve un numero, senza lettere." };
        if (answer.mode.kind === "approx") return judgeApproximation(parsed.value, answer, answer.mode.tolerance);
        const given = answer.unit === "degrees" && isPlainMeasure(parsed.value) ? withDegrees(parsed.value) : parsed.value;
        // Dove serve un numero il conto va finito: ricopiare la domanda o fermarsi a metà non è una risposta (D02-09).
        const evaluation = judgeExpression(given, answer.correct, answer.wrong, answer.form ?? [], answer.decimals);
        const finished = evaluation.outcome === "correct" ? checkFinished(given, answer.correct) : null;
        return finished && !finished.ok ? { outcome: "wrong", error: "FORMA.NON_RICHIESTA", cause: "form", message: finished.reason } : evaluation;
      }
      if (answer.upToSign) return judgeUpToSign(parsed.value, answer);
      if (answer.check) return judgeChecked(parsed.value, answer.correct, answer.wrong, answer.check);
      return judgeExpression(parsed.value, answer.correct, answer.wrong, answer.form ?? []);
    }

    case "limit": {
      if (response.kind !== "text") return mismatch();
      const parsed = parseLimitValue(response.text);
      if (!parsed.ok) return { outcome: "invalid", message: parsed.error.message, position: parsed.error.position };
      if (!parsed.complete) return INCOMPLETE;
      return judgeLimit(parsed.value, answer.correct, answer.wrong);
    }

    case "matrix": {
      if (response.kind !== "matrix") return mismatch();
      return judgeMatrix(response.cells, answer.correct, answer.wrong);
    }

    case "set": {
      if (response.kind !== "text") return mismatch();
      const parsed = parseSolutionSet(response.text, { variable: answer.variable });
      if (!parsed.ok) return { outcome: "invalid", message: parsed.error.message, position: parsed.error.position };
      if (!parsed.complete) return INCOMPLETE;
      return judgeSet(parsed.value, answer);
    }

    case "truefalse":
      if (response.kind !== "truefalse") return mismatch();
      if (response.value === answer.correct) return CORRECT;
      return answer.error ? expected(answer.error) : UNCLASSIFIED_WRONG;

    case "ordering": {
      if (response.kind !== "ordering") return mismatch();
      const { order } = response;
      const isPermutation =
        order.length === answer.items.length && [...order].sort((a, b) => a - b).every((value, index) => value === index);
      if (!isPermutation) return mismatch();
      if (order.every((value, index) => value === index)) return CORRECT;
      return answer.error ? expected(answer.error) : UNCLASSIFIED_WRONG;
    }
  }
}

/** Vero per una misura scritta con il solo numero: senza gradi, primi e secondi e senza π. */
export const isPlainMeasure = (expr: Expr): boolean =>
  !some(expr, (node) => (node.kind === "const" && node.name === "pi") || (node.kind === "fn" && (node.name === "deg" || node.name === "arcmin" || node.name === "arcsec")));

/** 30 → 30°, −90 → −90° (il meno resta fuori, come quando il simbolo c'è). */
function withDegrees(expr: Expr): Expr {
  if (expr.kind === "neg") return { kind: "neg", arg: withDegrees(expr.arg) };
  if (expr.kind === "num" && expr.value.sign() < 0) return { kind: "neg", arg: degrees({ ...expr, value: expr.value.neg() }) };
  return degrees(expr);
}

/** Valutazione in forma esatta di un'espressione (o di un numero). */
function judgeExpression(
  given: Expr,
  correct: Expr,
  wrong: readonly ExpectedWrong<Expr>[],
  form: readonly FormConstraint[],
  decimalsAllowed = false,
): Evaluation {
  // Un decimale esatto è ammesso se la risposta giusta stessa è scritta con i decimali, o se il testo lo permette;
  // uno approssimato no, mai.
  const decimalNotAllowed = containsDecimal(given) && !containsDecimal(correct);
  if (equivalent(given, correct)) {
    if (decimalNotAllowed && !decimalsAllowed) return DECIMAL_WRONG;
    const check = checkForms(given, form);
    if (!check.ok) return { outcome: "wrong", error: "FORMA.NON_RICHIESTA", cause: "form", message: check.reason };
    return CORRECT;
  }
  for (const candidate of wrong) {
    if (equivalent(given, candidate.value)) return recognized(candidate);
  }
  if (decimalNotAllowed && approximates(given, correct)) return DECIMAL_WRONG;
  // Un errore tipico che dà un numero brutto (240/7) si scrive arrotondato: 34,29 (docs/controllo, D04-04).
  if (containsDecimal(given)) {
    const rounded = wrong.find((candidate) => !containsDecimal(candidate.value) && approximates(given, candidate.value));
    if (rounded) return recognized(rounded);
  }
  return UNCLASSIFIED_WRONG;
}

const opposite = (expr: Expr): Expr => ({ kind: "neg", arg: expr });

/** Vero se il numero davanti a un prodotto scritto è negativo: −6x(x − 5), −(x − 3). Per 5 − x no: è un fattore. */
function startsNegative(expr: Expr): boolean {
  if (expr.kind === "neg") return !startsNegative(expr.arg);
  if (expr.kind === "num") return expr.value.sign() < 0;
  return expr.kind === "mul" && expr.factors.filter(startsNegative).length % 2 === 1;
}

/** Valutazione a meno del segno: prima come è scritta, poi con tutti i segni cambiati. */
function judgeUpToSign(given: Expr, answer: ExpressionAnswer): Evaluation {
  const form = answer.form ?? [];
  const direct = judgeExpression(given, answer.correct, answer.wrong, form);
  if (direct.outcome !== "wrong" || direct.cause !== "unclassified") return direct;
  const turned = judgeExpression(given, opposite(answer.correct), answer.wrong.map((wrong) => ({ ...wrong, value: opposite(wrong.value) })), form);
  if (turned.outcome === "correct" && startsNegative(given)) {
    return { outcome: "wrong", error: "FORMA.NON_RICHIESTA", cause: "form", message: "È giusto a meno del segno, ma il numero davanti va positivo." };
  }
  return turned;
}

/**
 * Valutazione con un controllo speciale (primitive, equazioni differenziali): decide il controllo,
 * non l'equivalenza con la risposta giusta; le risposte sbagliate previste si riconoscono a meno
 * della costante di integrazione o del nome delle costanti arbitrarie.
 */
function judgeChecked(given: Expr, correct: Expr, wrong: readonly ExpectedWrong<Expr>[], check: ExpressionCheck): Evaluation {
  const verdict = checkVerdict(given, correct, check);
  if (verdict.kind === "correct") return containsDecimal(given) && !containsDecimal(correct) ? DECIMAL_WRONG : CORRECT;
  if (verdict.kind === "error") return expected(verdict.error);
  for (const candidate of wrong) {
    if (matchesWrong(given, candidate.value, check)) return recognized(candidate);
  }
  return UNCLASSIFIED_WRONG;
}

/**
 * Vero se `given` (che contiene decimali) è l'arrotondamento o il troncamento di `correct`
 * alle cifre scritte: 1,41 e 1,414 approssimano √2; 1,5 no.
 */
function approximates(given: Expr, correct: Expr): boolean {
  if (!isConstant(given) || !isConstant(correct)) return false;
  const a = evaluate(given);
  const b = evaluate(correct);
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  let decimals = Infinity;
  some(given, (node) => {
    if (node.kind === "num" && node.decimals !== undefined) decimals = Math.min(decimals, node.decimals);
    return false;
  });
  const unit = 10 ** -decimals;
  const rounded = Math.abs(a - b) <= unit / 2 + 1e-12;
  const truncated = Math.sign(a) === Math.sign(b) && Math.abs(b) - Math.abs(a) >= -1e-12 && Math.abs(b) - Math.abs(a) < unit;
  return rounded || truncated;
}

/** Valutazione per approssimazione: conta solo il valore, entro la tolleranza dichiarata. */
function judgeApproximation(given: Expr, answer: NumberAnswer, tolerance: number): Evaluation {
  const value = evaluate(given);
  if (Number.isNaN(value)) return { outcome: "invalid", message: "Questo numero non esiste tra i reali." };
  const near = (target: Expr): boolean => Math.abs(value - evaluate(target)) <= tolerance + 1e-12;
  if (near(answer.correct)) return CORRECT;
  for (const candidate of answer.wrong) {
    if (near(candidate.value)) return recognized(candidate);
  }
  return UNCLASSIFIED_WRONG;
}

function judgeLimit(given: LimitValue, correct: LimitValue, wrong: readonly ExpectedWrong<LimitValue>[]): Evaluation {
  if (given.kind === "finite" && correct.kind === "finite") {
    const finiteWrong = wrong.flatMap((candidate) =>
      candidate.value.kind === "finite" ? [{ ...candidate, value: candidate.value.value }] : [],
    );
    return judgeExpression(given.value, correct.value, finiteWrong, []);
  }
  if (given.kind === correct.kind) return CORRECT;
  for (const candidate of wrong) {
    if (limitsEqual(given, candidate.value)) return recognized(candidate);
  }
  return UNCLASSIFIED_WRONG;
}

function judgeMatrix(cells: readonly (readonly string[])[], correct: Matrix, wrong: readonly ExpectedWrong<Matrix>[]): Evaluation {
  const rows: Expr[][] = [];
  const onlyNumbers = correct.rows.every((row) => row.every(isConstant));
  for (const row of cells) {
    const parsedRow: Expr[] = [];
    for (const cell of row) {
      if (cell.trim() === "") return { outcome: "invalid", message: "Riempi tutte le caselle." };
      const parsed = parseExpression(cell);
      if (!parsed.ok) return { outcome: "invalid", message: parsed.error.message, position: parsed.error.position };
      if (!parsed.complete) return INCOMPLETE;
      if (onlyNumbers && !isConstant(parsed.value)) return { outcome: "invalid", message: "Nelle caselle servono solo numeri, senza lettere né unità di misura." };
      parsedRow.push(parsed.value);
    }
    rows.push(parsedRow);
  }
  let given: Matrix;
  try {
    given = matrix(rows);
  } catch {
    return { outcome: "invalid", message: "Riempi tutte le caselle." };
  }
  if (matricesEquivalent(given, correct)) {
    const decimal = given.rows.some((row, r) => row.some((entry, c) => containsDecimal(entry) && !containsDecimal(correct.rows[r]?.[c] as Expr)));
    return decimal ? DECIMAL_WRONG : CORRECT;
  }
  for (const candidate of wrong) {
    if (matricesEquivalent(given, candidate.value)) return recognized(candidate);
  }
  // Stesse dimensioni e ogni elemento è il decimale approssimato di quello giusto: errore di forma.
  const size = matrixSize(given);
  const correctSize = matrixSize(correct);
  if (size.rows === correctSize.rows && size.cols === correctSize.cols) {
    const pairs = given.rows.flatMap((row, r) => row.map((entry, c) => [entry, correct.rows[r]?.[c] as Expr] as const));
    const allClose = pairs.every(([entry, target]) => equivalent(entry, target) || (containsDecimal(entry) && approximates(entry, target)));
    if (allClose) return DECIMAL_WRONG;
  }
  return UNCLASSIFIED_WRONG;
}

/** Valutazione di un insieme di soluzioni: confronto per struttura (estremi, estremi inclusi, periodo). */
function judgeSet(given: SolutionSet, answer: SetAnswer): Evaluation {
  let equal: (other: SolutionSet) => boolean;
  try {
    // Un confronto che non si riesce a fare (periodi senza multiplo comune…) vale come «diversi».
    equal = (other) => {
      try {
        return setsEqual(given, other);
      } catch (error) {
        if (error instanceof EngineError) return false;
        throw error;
      }
    };
    if (equal(answer.correct)) {
      if (setHasDecimal(given) && !setHasDecimal(answer.correct)) return DECIMAL_WRONG;
      if (answer.canonicalForm && !isCanonicalSet(given)) {
        return {
          outcome: "wrong",
          error: "FORMA.NON_RICHIESTA",
          cause: "form",
          message: "L'insieme è giusto, ma va scritto in forma canonica: intervalli in ordine, separati, e uniti dove si toccano.",
        };
      }
      return CORRECT;
    }
  } catch (error) {
    if (error instanceof EngineError) return { outcome: "invalid", message: "Non riesco a leggere questo insieme: controlla gli estremi." };
    throw error;
  }
  for (const candidate of answer.wrong) {
    if (equal(candidate.value)) return recognized(candidate);
  }
  return UNCLASSIFIED_WRONG;
}
