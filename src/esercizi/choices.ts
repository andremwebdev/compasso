// Opzioni di scelta multipla e ordine di presentazione dei riordini.
// Qualunque esercizio con almeno tre risposte sbagliate previste si può mostrare come scelta
// multipla (serve alla simulazione TOL): le sbagliate previste diventano le opzioni sbagliate.

import { limitToLatex, type LimitValue } from "../motore/calculus/limit";
import { toLatex } from "../motore/expr/latex";
import type { Expr } from "../motore/expr/types";
import { matrixToLatex, type Matrix } from "../motore/linalg/matrix";
import { Rng } from "../motore/random/rng";
import { setToLatex, type SolutionSet } from "../motore/sets";
import { TOL_LEVEL, type AnswerSpec, type Exercise, type Level, type RichText } from "./schema";
import { setInWords } from "./tol-options";

export interface ChoiceOption {
  /** Indice da rimandare in Response: 0 è la risposta giusta, k ≥ 1 è la k-esima sbagliata prevista. */
  readonly index: number;
  readonly content: RichText;
}

const MIN_WRONG = 3;
const MAX_WRONG = 4;

/**
 * Una risposta (la giusta o una sbagliata di `answer`) scritta come opzione. Gli insiemi sono intervalli ai
 * livelli 1-3, dove la domanda lampo allena quella scrittura; al livello 4 disuguaglianze, come al TOL.
 */
export function optionText(answer: AnswerSpec, value: unknown, level: Level): RichText {
  // `value` viene sempre da `answer`: il suo tipo segue `kind`.
  switch (answer.kind) {
    case "choice":
      return value as RichText;
    case "number":
    case "expression":
      return `$${toLatex(value as Expr)}$`;
    case "limit":
      return `$${limitToLatex(value as LimitValue)}$`;
    case "matrix":
      return `$${matrixToLatex(value as Matrix)}$`;
    case "set":
      return level === TOL_LEVEL ? setInWords(value as SolutionSet, answer.variable) : `$${setToLatex(value as SolutionSet, { variable: answer.variable })}$`;
    case "truefalse":
    case "ordering":
      return String(value);
  }
}

/** I contenuti delle opzioni nell'ordine canonico (giusta, poi sbagliate); null se l'esercizio non ne ha. */
function optionContents({ answer }: Exercise, level: Level): RichText[] | null {
  if (answer.kind === "truefalse" || answer.kind === "ordering") return null;
  return [answer.correct, ...answer.wrong.map((wrong) => wrong.value)].map((value) => optionText(answer, value, level));
}

/**
 * Vero se l'esercizio si mostra con le opzioni e non con la risposta scritta. Al livello 4 «TOL» sempre,
 * al livello 5 «sfida» mai; agli altri livelli decide chi chiama (`preferChoice`: domande lampo). Una
 * scelta multipla «pura» non ha altro modo di mostrarsi.
 */
export function shownAsChoice(exercise: Exercise, preferChoice = false): boolean {
  if (exercise.answer.kind === "choice" || exercise.level === 4) return true;
  return exercise.level !== 5 && preferChoice;
}

/**
 * Le opzioni di scelta multipla dell'esercizio, mescolate in modo deterministico (stesso esercizio,
 * stesso ordine). null se l'esercizio non si può mostrare come scelta multipla. Con `written` si scrivono
 * come a un altro livello: nella simulazione sempre come al 4 (gli insiemi a parole, senza intervalli).
 */
export function choiceOptions(exercise: Exercise, written: Level = exercise.level): ChoiceOption[] | null {
  const contents = optionContents(exercise, written);
  if (!contents || contents.length - 1 < MIN_WRONG) return null;
  const options = contents.slice(0, MAX_WRONG + 1).map((content, index) => ({ index, content }));
  return Rng.forExercise(exercise.generator, exercise.level, exercise.seed).fork("opzioni").shuffle(options);
}

/** Le opzioni di un quesito della simulazione: anche quelli di livello 3 sono scritti come al TOL. */
export const examOptions = (exercise: Exercise): ChoiceOption[] | null => choiceOptions(exercise, TOL_LEVEL);

/**
 * L'ordine iniziale di un riordino: gli elementi fissi restano al loro posto, gli altri sono mescolati
 * (mai nell'ordine giusto). Restituisce gli indici degli elementi nell'ordine in cui mostrarli.
 */
export function orderingStart(exercise: Exercise): number[] {
  const { answer } = exercise;
  if (answer.kind !== "ordering") return [];
  const movable = answer.items.map((item, index) => (item.fixed ? -1 : index)).filter((index) => index >= 0);
  const rng = Rng.forExercise(exercise.generator, exercise.level, exercise.seed).fork("riordino");
  let shuffled = rng.shuffle(movable);
  for (let attempt = 0; attempt < 20 && shuffled.every((value, k) => value === movable[k]); attempt++) {
    shuffled = rng.shuffle(movable);
  }
  // Se dopo venti tentativi è ancora in ordine (può succedere solo con pochissimi elementi), si ruota di un posto.
  if (shuffled.every((value, k) => value === movable[k])) shuffled = [...movable.slice(1), movable[0] as number];
  let next = 0;
  return answer.items.map((item, index) => (item.fixed ? index : (shuffled[next++] as number)));
}
