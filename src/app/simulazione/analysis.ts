// Punteggio e analisi di una simulazione (specifica, sezione 8), ricavati solo dal registro dei
// tentativi: totale, aree, tempi, strategia della penalità. I punteggi si contano in quarti di punto,
// numeri interi: +1 vale 4 quarti, −0,25 ne vale −1. Così non c'è nessun arrotondamento.

import type { AttemptRecord, ExamAnswer } from "../../dati";
import { areaOfSkill, EXAM_AREAS, type ExamArea } from "./areas";

/** Quante risposte giuste, sbagliate e non date, e il punteggio in quarti di punto. */
export interface Tally {
  readonly questions: number;
  readonly correct: number;
  readonly wrong: number;
  readonly skipped: number;
  readonly quarters: number;
}

/** Un tentativo fatto in una simulazione. */
export type ExamAttempt = AttemptRecord & { readonly exam: ExamAnswer };

/** La strategia della penalità: che cosa hanno reso le risposte date con il segnalino «dubbio». */
export interface DoubtStrategy {
  /** Domande con il segnalino a cui Andrea ha risposto: solo queste cambiano il confronto. */
  readonly answered: number;
  readonly correct: number;
  readonly wrong: number;
  /** Punti presi (o persi) con quelle risposte, in quarti. */
  readonly gain: number;
  /** Il punteggio che avrebbe avuto lasciandole in bianco, in quarti. */
  readonly withoutDoubts: number;
  /** Domande con il segnalino lasciate in bianco. */
  readonly left: number;
}

export interface ExamResult {
  readonly id: string;
  /** Data e ora della consegna. */
  readonly at: string;
  /** Le domande, nell'ordine della prova. */
  readonly attempts: readonly ExamAttempt[];
  readonly total: Tally;
  readonly areas: readonly { readonly area: ExamArea; readonly tally: Tally }[];
  /** Tempo passato sulle domande, in millisecondi. */
  readonly millis: number;
  /** Le domande che hanno preso più tempo, dalla più lunga. */
  readonly slowest: readonly ExamAttempt[];
  /** Domande mai aperte. */
  readonly unopened: number;
  readonly strategy: DoubtStrategy;
}

/** Quante domande mostrare tra le più lente. */
export const SLOWEST_SHOWN = 5;

const isExamAttempt = (attempt: AttemptRecord): attempt is ExamAttempt => attempt.context === "simulazione" && attempt.exam !== undefined;

/** Conta giuste, sbagliate e non date, con il punteggio vero del TOL. */
export function tallyOf(attempts: readonly Pick<AttemptRecord, "outcome">[]): Tally {
  const count = (outcome: AttemptRecord["outcome"]): number => attempts.filter((attempt) => attempt.outcome === outcome).length;
  const correct = count("correct");
  const wrong = count("wrong");
  return { questions: attempts.length, correct, wrong, skipped: count("skipped"), quarters: 4 * correct - wrong };
}

/** Il confronto con le domande «dubbio» lasciate in bianco. */
export function doubtStrategy(attempts: readonly ExamAttempt[]): DoubtStrategy {
  const doubts = attempts.filter((attempt) => attempt.exam.doubt);
  const answered = tallyOf(doubts.filter((attempt) => attempt.outcome !== "skipped"));
  return {
    answered: answered.questions,
    correct: answered.correct,
    wrong: answered.wrong,
    gain: answered.quarters,
    withoutDoubts: tallyOf(attempts).quarters - answered.quarters,
    left: doubts.length - answered.questions,
  };
}

/** Il risultato di una prova; null se nel registro non c'è. */
export function examResult(log: readonly AttemptRecord[], id: string): ExamResult | null {
  const attempts = log.filter(isExamAttempt).filter((attempt) => attempt.exam.id === id).sort((a, b) => a.exam.question - b.exam.question);
  const first = attempts[0];
  if (!first) return null;
  return {
    id,
    at: first.at,
    attempts,
    total: tallyOf(attempts),
    areas: EXAM_AREAS.map((area) => ({ area, tally: tallyOf(attempts.filter((attempt) => attempt.skill !== null && areaOfSkill(attempt.skill) === area)) })).filter(({ tally }) => tally.questions > 0),
    millis: attempts.reduce((sum, attempt) => sum + attempt.millis, 0),
    slowest: attempts.filter((attempt) => attempt.millis > 0).sort((a, b) => b.millis - a.millis).slice(0, SLOWEST_SHOWN),
    unopened: attempts.filter((attempt) => attempt.millis === 0).length,
    strategy: doubtStrategy(attempts),
  };
}

/** L'identificatore dell'ultima prova consegnata; null se non ce n'è. */
export function lastExamId(log: readonly AttemptRecord[]): string | null {
  let last: ExamAttempt | null = null;
  for (const attempt of log) if (isExamAttempt(attempt) && (last === null || attempt.at > last.at)) last = attempt;
  return last?.exam.id ?? null;
}

/** I generatori dell'ultima prova consegnata: la prossima li ripete il meno possibile. */
export function lastExamGenerators(log: readonly AttemptRecord[]): ReadonlySet<string> {
  const id = lastExamId(log);
  return new Set(log.filter(isExamAttempt).flatMap((attempt) => (attempt.exam.id === id && attempt.generator !== null ? [attempt.generator] : [])));
}

// ───────────────────────────── scrittura dei numeri ─────────────────────────────

/** Un numero di centesimi, all'italiana: virgola, segno meno tipografico, niente zeri inutili. */
function centsText(cents: number): string {
  const digits = Math.abs(cents);
  const decimals = String(digits % 100).padStart(2, "0").replace(/0+$/, "");
  return `${cents < 0 ? "−" : ""}${Math.floor(digits / 100)}${decimals ? `,${decimals}` : ""}`;
}

/** Un punteggio in quarti di punto: 65 → «16,25». */
export const pointsText = (quarters: number): string => centsText(25 * quarters);

/** Il contributo al totale del TOL: il punteggio × 2,6 (un quarto di punto vale 0,65). */
export const tolText = (quarters: number): string => centsText(65 * quarters);

/** Una differenza di punti, con il segno sempre scritto. */
export const gainText = (quarters: number): string => (quarters > 0 ? `+${pointsText(quarters)}` : pointsText(quarters));

/** Un tempo in minuti e secondi: «4:05». */
export function clockText(millis: number, round: (seconds: number) => number = Math.round): string {
  const seconds = round(millis / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
