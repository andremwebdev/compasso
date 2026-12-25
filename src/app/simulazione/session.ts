// La simulazione in corso (specifica, sezione 8): cronometro, risposte, segnalini, tempo per domanda e
// consegna. Funzioni pure: ricevono l'ora da chi chiama, così i test non aspettano 65 minuti.
//
// Il cronometro è l'ora di inizio più 65 minuti: corre anche ad app chiusa, come al TOL. Il tempo per
// domanda invece conta solo quando la domanda è davvero sullo schermo.

import { skillOf } from "../../codici";
import { examRowId, type AttemptRecord, type ExamQuestion, type ExamSession } from "../../dati";
import { evaluateResponse, type Exercise } from "../../esercizi";
import type { ExamPick } from "./compose";

export const EXAM_MINUTES = 65;
const EXAM_MILLIS = EXAM_MINUTES * 60_000;

/** Un intervallo più lungo di così tra due battiti del cronometro vuol dire che l'app era sospesa: non è tempo sulla domanda. */
const SUSPENDED_MILLIS = 5_000;

export function newExam(id: string, now: number, picks: readonly ExamPick[]): ExamSession {
  return { id, startedAt: new Date(now).toISOString(), current: 0, questions: picks.map((pick) => ({ ...pick, choice: null, doubt: false, millis: 0 })) };
}

/** L'istante in cui il tempo finisce. */
export const examDeadline = (exam: ExamSession): number => Date.parse(exam.startedAt) + EXAM_MILLIS;

/** Il tempo che resta, in millisecondi (mai negativo, mai più di 65 minuti se l'orologio del dispositivo torna indietro). */
export const remainingMillis = (exam: ExamSession, now: number): number => Math.min(Math.max(examDeadline(exam) - now, 0), EXAM_MILLIS);

/** Quanto tempo sulla domanda aggiungere tra due battiti del cronometro. */
export function screenTime(exam: ExamSession, from: number, to: number): number {
  const elapsed = Math.min(to, examDeadline(exam)) - from;
  return elapsed > 0 && elapsed <= SUSPENDED_MILLIS ? elapsed : 0;
}

const updateCurrent = (exam: ExamSession, change: (question: ExamQuestion) => ExamQuestion): ExamSession => ({
  ...exam,
  questions: exam.questions.map((question, index) => (index === exam.current ? change(question) : question)),
});

/** Segna la risposta della domanda aperta; null la toglie (domanda non data). */
export const chooseOption = (exam: ExamSession, choice: number | null): ExamSession => updateCurrent(exam, (question) => ({ ...question, choice }));

/** Mette o toglie il segnalino «dubbio» alla domanda aperta. */
export const toggleDoubt = (exam: ExamSession): ExamSession => updateCurrent(exam, (question) => ({ ...question, doubt: !question.doubt }));

/** Aggiunge tempo alla domanda aperta. */
export const addTime = (exam: ExamSession, millis: number): ExamSession => (millis > 0 ? updateCurrent(exam, (question) => ({ ...question, millis: question.millis + millis })) : exam);

/** Passa a un'altra domanda (fuori dai limiti resta alla prima o all'ultima). */
export const goToQuestion = (exam: ExamSession, index: number): ExamSession => ({ ...exam, current: Math.min(Math.max(index, 0), exam.questions.length - 1) });

/** Quante domande hanno una risposta. */
export const answeredCount = (exam: ExamSession): number => exam.questions.filter((question) => question.choice !== null).length;

/**
 * Le righe del registro alla consegna, una per domanda (anche quelle non date). Gli identificatori
 * dipendono solo dalla prova: consegnare due volte, dopo una chiusura improvvisa, non crea doppioni.
 */
export function examAttempts(exam: ExamSession, exerciseOf: (question: ExamQuestion) => Exercise, now: number): AttemptRecord[] {
  const at = new Date(Math.min(now, examDeadline(exam))).toISOString();
  return exam.questions.map((question, index) => {
    const evaluation = question.choice === null ? null : evaluateResponse(exerciseOf(question), { kind: "choice", index: question.choice });
    const outcome = evaluation?.outcome === "correct" || evaluation?.outcome === "wrong" ? evaluation.outcome : "skipped";
    return {
      id: examRowId(exam.id, index + 1),
      at,
      skill: skillOf(question.generator),
      generator: question.generator,
      seed: question.seed,
      level: question.level,
      lesson: null,
      question: null,
      outcome,
      error: evaluation?.outcome === "wrong" ? evaluation.error : null,
      distraction: false,
      hints: 0,
      // Una domanda aperta ha sempre almeno un millisecondo: 0 vuol dire «mai aperta».
      millis: question.millis > 0 ? Math.max(Math.round(question.millis), 1) : 0,
      context: "simulazione",
      exam: { id: exam.id, question: index + 1, choice: outcome === "skipped" ? null : question.choice, doubt: question.doubt },
    };
  });
}
