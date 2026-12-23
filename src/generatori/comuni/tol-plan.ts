// Il livello 4 «TOL» dei problemi con un testo (V1.M13, V1.M14, V1.M01): un «piano» dice testo, opzione
// giusta, errori in ordine di importanza, passaggi e indizi; da qui nascono l'esercizio, l'estrazione
// ripetuta finché ci sono quattro sbagliate diverse, e la prova che solo la prima opzione sia vera.

import { TOL_WRONG, type Exercise, type ExerciseDraft, type RichText } from "../../esercizi";
import { EngineError } from "../../motore/errors";
import type { Rational } from "../../motore/numbers/rational";
import { statLatex } from "./statistics";
import { tolWrongs, type TolOption, type TolSlip } from "./tol";

/** Tutto quello che si vede di un esercizio del livello 4, ricavato dal suo modello. */
export interface TolPlan {
  readonly prompt: RichText;
  readonly correct: TolOption;
  /** Gli errori, i più importanti per primi: diventano opzioni i primi quattro con un valore diverso. */
  readonly slips: readonly TolSlip[];
  readonly steps: readonly RichText[];
  readonly hints: readonly [RichText, RichText];
}

/** L'esercizio, dal piano. */
export const planDraft = ({ prompt, correct, slips, steps, hints }: TolPlan): ExerciseDraft => ({
  prompt,
  answer: { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, slips) },
  steps: steps.map((text) => ({ text })),
  hints,
});

const MAX_DRAWS = 5_000;

/**
 * Estrae i numeri (dentro una forma già scelta) finché il piano ha quattro sbagliate diverse. `draw` dà null
 * per i numeri da scartare. Una forma che non ci riesce mai lancia un errore, invece di bloccare la pagina.
 */
export function drawPlanned<M>(draw: () => M | null, planOf: (model: M) => TolPlan): M {
  for (let i = 0; i < MAX_DRAWS; i++) {
    const model = draw();
    if (model === null) continue;
    const { correct, slips } = planOf(model);
    if (tolWrongs(correct, slips).length >= TOL_WRONG) return model;
  }
  throw new EngineError("Livello 4: nessun esercizio con quattro risposte sbagliate diverse.");
}

/** Un numero come opzione: intero, decimale finito o frazione. */
export const plainOption = (value: Rational | number): TolOption => {
  const text = statLatex(value).replace(/\\frac/g, "\\dfrac");
  return { text: `$${text}$`, key: text };
};

/** Una percentuale come opzione: $33\%$. */
export const percentOption = (value: Rational | number): TolOption => {
  const { key } = plainOption(value);
  return { text: `$${key}\\%$`, key };
};

/** Vero se l'esercizio è quello del piano e, tra le opzioni, solo la giusta supera la prova. */
export function onlyCorrectHolds(exercise: Exercise, plan: TolPlan, holds: (option: RichText) => boolean): boolean {
  if (exercise.answer.kind !== "choice" || exercise.prompt !== plan.prompt) return false;
  const { correct, wrong } = exercise.answer;
  return wrong.length === TOL_WRONG && [correct, ...wrong.map((item) => item.value)].every((option, i) => holds(option) === (i === 0));
}
