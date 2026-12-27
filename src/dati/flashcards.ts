// Ripasso a intervalli delle flashcard (specifica, sezione 9): Andrea si autovaluta con tre pulsanti.
// «Subito» sale di un gradino se la flashcard era in scadenza, «a fatica» resta sul gradino, «non la sapevo»
// riparte da capo. Gli intervalli e la regola sono gli stessi delle abilità (REVIEW_STEPS, afterCorrect).

import { addDays, dateOf } from "./dates";
import { afterCorrect, afterWrong, REVIEW_STEPS, type ReviewPoint } from "./mastery";
import type { FlashcardReview } from "./types";

export const GRADE_LABELS = ["Non la sapevo", "A fatica", "Subito"] as const;

export interface CardSchedule {
  readonly card: string;
  /** Quando la flashcard torna nel ripasso. */
  readonly due: string;
  readonly reviews: number;
  readonly lastGrade: 0 | 1 | 2;
}

/** La scadenza di ogni flashcard già ripassata almeno una volta. */
export function cardSchedules(reviews: readonly FlashcardReview[]): Map<string, CardSchedule> {
  const byCard = new Map<string, FlashcardReview[]>();
  for (const review of reviews) {
    const list = byCard.get(review.card);
    if (list) list.push(review);
    else byCard.set(review.card, [review]);
  }
  const out = new Map<string, CardSchedule>();
  for (const [card, list] of byCard) {
    list.sort((a, b) => a.at.localeCompare(b.at));
    let point: ReviewPoint | null = null;
    let grade: 0 | 1 | 2 = 0;
    for (const review of list) {
      const date = dateOf(review.at);
      grade = review.grade;
      if (grade === 0) point = afterWrong(date);
      else if (grade === 2) point = afterCorrect(point, date);
      else {
        const step: number = Math.max(point?.step ?? -1, 0);
        point = { step, due: addDays(date, REVIEW_STEPS[step] ?? 1) };
      }
    }
    if (point) out.set(card, { card, due: point.due, reviews: list.length, lastGrade: grade });
  }
  return out;
}

/**
 * Le flashcard da ripassare oggi tra quelle date (di solito: quelle delle lezioni completate). Prima quelle che l'ultima
 * volta non sapeva, che tornano il giorno dopo; poi le mai viste; poi le altre scadute, dalla più in ritardo. Con le mai
 * viste davanti a tutte, una «Non la sapevo» tornava dopo tre settimane; con le scadute davanti, le nuove non arrivavano mai.
 */
export function dueCards(cards: readonly string[], schedules: ReadonlyMap<string, CardSchedule>, today: string): string[] {
  const unseen = cards.filter((card) => !schedules.has(card));
  const due = cards.flatMap((card) => {
    const schedule = schedules.get(card);
    return schedule !== undefined && schedule.due <= today ? [schedule] : [];
  });
  due.sort((a, b) => a.due.localeCompare(b.due));
  const codes = (failed: boolean): string[] => due.filter((schedule) => (schedule.lastGrade === 0) === failed).map((schedule) => schedule.card);
  return [...codes(true), ...unseen, ...codes(false)];
}
