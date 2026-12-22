// La simulazione del TOL in corso (specifica, sezione 8): cronometro sempre in vista, una domanda alla
// volta con cinque opzioni, segnalino «dubbio», avanti e indietro, elenco delle domande, consegna. Finito
// il tempo si consegna da sola. Niente indizi, esiti o codici dei generatori prima della consegna.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { ExamQuestion, ExamSession } from "../../dati";
import { choiceOptions, generateExercise, type Exercise } from "../../esercizi";
import { findGenerator } from "../../generatori";
import { EngineError } from "../../motore/errors";
import { modulesOf, WithModules } from "../caricamento";
import { BackButton } from "../componenti/Common";
import { OptionList } from "../componenti/OptionList";
import { RichText } from "../componenti/RichText";
import { clockText } from "../simulazione/analysis";
import { addTime, answeredCount, chooseOption, examAttempts, goToQuestion, remainingMillis, screenTime, toggleDoubt } from "../simulazione/session";
import { attempts, currentSection, examSession, open, recordAttempt, replaceScreen, saveExamSession, screen } from "../state";

/** Ogni quanto si salva il tempo passato su una domanda, se Andrea non tocca niente. */
const SAVE_EVERY_MILLIS = 10_000;
/** Da qui in poi il cronometro avvisa. */
const LAST_MINUTES = 5;

/** L'ora, riletta ogni secondo. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Il tempo rimasto, in minuti e secondi. */
export function ExamClock({ exam, now }: { exam: ExamSession; now: number }) {
  const left = remainingMillis(exam, now);
  return (
    <span class={left <= LAST_MINUTES * 60_000 ? "exam-clock exam-clock-last" : "exam-clock"} role="timer" aria-label="Tempo rimasto">
      {clockText(left, Math.ceil)}
    </span>
  );
}

/** Nelle altre schermate, il promemoria che una prova è in corso: il suo tempo sta passando. */
export function ExamBanner() {
  const inTest = currentSection.value === "test" && screen.value.kind === "home";
  if (!examSession.value || screen.value.kind === "exam" || inTest) return null;
  return <RunningBanner />;
}

function RunningBanner() {
  const now = useNow();
  const exam = examSession.value;
  if (!exam) return null;
  return (
    <div class="update-banner">
      <p>
        <strong>{remainingMillis(exam, now) === 0 ? "Il tempo della simulazione è finito." : "Simulazione in corso:"}</strong> <ExamClock exam={exam} now={now} />
      </p>
      <button
        type="button"
        class="button button-primary"
        onClick={() => {
          // Prima la pagina di Test, poi la prova: uscendo (o dopo l'esito) si torna lì, non da dove si era partiti.
          open({ kind: "home" }, "test");
          open({ kind: "exam" });
        }}
      >
        {remainingMillis(exam, now) === 0 ? "Vedi il risultato" : "Riprendi"}
      </button>
    </div>
  );
}

export function ExamScreen() {
  const exam = examSession.value;
  if (!exam) {
    return (
      <section class="section">
        <BackButton label="Test" />
        <p>Nessuna simulazione in corso.</p>
      </section>
    );
  }
  return <WithModules modules={modulesOf(exam.questions.map((question) => question.generator))}>{() => <RunningExamView key={exam.id} exam={exam} />}</WithModules>;
}

/** L'esercizio di una domanda, sempre lo stesso (generatore, livello, seme). */
function exerciseOf(question: ExamQuestion): Exercise {
  const generator = findGenerator(question.generator);
  if (!generator) throw new EngineError(`Il generatore ${question.generator} non c'è.`);
  return generateExercise(generator, question.level, question.seed);
}

/** Gli esercizi della prova; null se uno non si può più creare (l'app è cambiata a metà prova). */
function exercisesOf(exam: ExamSession): Exercise[] | null {
  try {
    return exam.questions.map(exerciseOf);
  } catch (error) {
    if (error instanceof EngineError) return null;
    throw error;
  }
}

/** Vero se il testo dice come scrivere la risposta (generatori di livello 3): nella prova si sceglie soltanto. */
const asksToWrite = (exercise: Exercise): boolean => exercise.answer.kind !== "choice" && /\bscriv/i.test(exercise.prompt);

function RunningExamView({ exam }: { exam: ExamSession }) {
  // Gli esercizi dipendono solo dalla prova, che ha la sua `key`: si creano una volta.
  const exercises = useMemo(() => exercisesOf(exam), []);
  const [now, setNow] = useState(() => Date.now());
  const [handingIn, setHandingIn] = useState(false);
  // Il tempo sulla domanda aperta non ancora salvato, e l'ultimo battito contato.
  const clock = useRef({ last: Date.now(), pending: 0 });

  /** Conta il tempo fino a adesso (solo se la pagina è in vista). */
  const beat = (): number => {
    const time = Date.now();
    const current = examSession.peek();
    if (current && !document.hidden) clock.current.pending += screenTime(current, clock.current.last, time);
    clock.current.last = time;
    return time;
  };

  /** Salva la prova con il tempo contato finora e, se c'è, una modifica. */
  const save = (change: (exam: ExamSession) => ExamSession = (same) => same): void => {
    beat();
    const current = examSession.peek();
    if (!current) return;
    // La domanda è stata sullo schermo: almeno un millisecondo, anche se l'orologio non è avanzato.
    const next = change(addTime(current, Math.max(clock.current.pending, 1)));
    clock.current.pending = 0;
    saveExamSession(next);
  };

  const handIn = (): void => {
    save();
    const current = examSession.peek();
    if (!current || !exercises) return;
    const byQuestion = new Map(current.questions.map((question, index) => [question, exercises[index] as Exercise]));
    const known = new Set(attempts.peek().map((attempt) => attempt.id));
    for (const attempt of examAttempts(current, (question) => byQuestion.get(question) as Exercise, Date.now())) {
      if (!known.has(attempt.id)) recordAttempt(attempt);
    }
    // Per ultima: se l'app si chiude a metà, la prova c'è ancora e si riconsegna senza doppioni.
    saveExamSession(null);
    replaceScreen({ kind: "exam-result", id: current.id });
  };

  // Gli orologi chiamano sempre le funzioni dell'ultimo disegno.
  const latest = useRef({ beat, save, handIn });
  latest.current = { beat, save, handIn };
  useEffect(() => {
    if (!exercises) return;
    const tick = (): void => {
      const time = latest.current.beat();
      const current = examSession.peek();
      if (!current) return;
      if (remainingMillis(current, time) === 0) latest.current.handIn();
      else if (clock.current.pending >= SAVE_EVERY_MILLIS) latest.current.save();
      setNow(time);
    };
    const onVisibility = (): void => {
      if (document.hidden) {
        // Si salva mentre si va in secondo piano: su iPhone l'app può non tornare più.
        const current = examSession.peek();
        if (current && clock.current.pending > 0) {
          saveExamSession(addTime(current, clock.current.pending));
          clock.current.pending = 0;
        }
      } else {
        clock.current.last = Date.now();
        tick();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      if (examSession.peek()) latest.current.save();
    };
  }, []);

  const question = exam.questions[exam.current];
  const exercise = exercises?.[exam.current];
  const options = useMemo(() => (exercise ? choiceOptions(exercise) : null), [exercise]);
  if (!question || !exercise || !options) {
    return (
      <section class="section">
        <BackButton label="Test" />
        <p class="answer-problem" role="alert">
          Questa simulazione non si può riprendere: un quesito non c'è più in questa versione dell'app. Abbandonala e cominciane un'altra.
        </p>
      </section>
    );
  }

  const goTo = (index: number): void => {
    save((current) => goToQuestion(current, index));
    setHandingIn(false);
    try {
      window.scrollTo(0, 0);
    } catch {
      // Dove lo scorrimento non esiste (prove automatiche) non serve.
    }
  };
  const total = exam.questions.length;
  const blank = total - answeredCount(exam);
  const left = remainingMillis(exam, now);

  return (
    <section class="section exam">
      <header class="exam-bar">
        <BackButton label="Esci" />
        <h1>
          Domanda {exam.current + 1} di {total}
        </h1>
        <ExamClock exam={exam} now={now} />
      </header>
      {left <= LAST_MINUTES * 60_000 && (
        <p class="exam-last" role="status">
          Ultimi {LAST_MINUTES} minuti: a tempo finito la prova si consegna da sola.
        </p>
      )}

      <article class="exercise" key={exam.current}>
        <RichText text={exercise.prompt} class="exercise-prompt" />
        {asksToWrite(exercise) && <p class="muted">Qui non si scrive niente: scegli la risposta tra le cinque.</p>}
        <OptionList options={options} chosen={question.choice} onChoose={(index) => save((current) => chooseOption(current, index))} />
        <div class="exercise-actions">
          <button type="button" class={question.doubt ? "button exam-doubt exam-doubt-on" : "button exam-doubt"} aria-pressed={question.doubt} onClick={() => save(toggleDoubt)}>
            <span aria-hidden="true">{question.doubt ? "✓" : "?"}</span> Dubbio
          </button>
          <button type="button" class="button" disabled={question.choice === null} onClick={() => save((current) => chooseOption(current, null))}>
            Togli la risposta
          </button>
        </div>
      </article>

      <nav class="exam-steps" aria-label="Domanda precedente e successiva">
        <button type="button" class="button" disabled={exam.current === 0} onClick={() => goTo(exam.current - 1)}>
          ‹ Indietro
        </button>
        <button type="button" class="button button-primary" disabled={exam.current === total - 1} onClick={() => goTo(exam.current + 1)}>
          Avanti ›
        </button>
      </nav>

      <nav class="exam-grid" aria-label="Tutte le domande">
        {exam.questions.map((item, index) => (
          <button
            key={index}
            type="button"
            class={`exam-cell${item.choice !== null ? " exam-cell-answered" : ""}${index === exam.current ? " exam-cell-current" : ""}`}
            aria-current={index === exam.current ? "step" : undefined}
            aria-label={`Domanda ${index + 1}, ${item.choice !== null ? "risposta data" : "senza risposta"}${item.doubt ? ", dubbio" : ""}`}
            onClick={() => goTo(index)}
          >
            {index + 1}
            {item.doubt && (
              <span class="exam-cell-doubt" aria-hidden="true">
                ?
              </span>
            )}
          </button>
        ))}
      </nav>
      <p class="muted exam-legend">Piena: risposta data. Vuota: senza risposta. «?»: dubbio.</p>

      {handingIn ? (
        <div class="notice exam-confirm" role="alertdialog" aria-label="Conferma della consegna">
          <p class="notice-title">Consegnare la prova?</p>
          <p class="card-text">
            {blank === 0 ? "Hai risposto a tutte le domande." : blank === 1 ? "Una domanda è senza risposta: vale 0." : `${blank} domande sono senza risposta: valgono 0.`} Dopo la consegna non si cambia più niente.
          </p>
          <div class="exercise-actions">
            <button type="button" class="button button-primary" onClick={handIn}>
              Sì, consegna
            </button>
            <button type="button" class="button" onClick={() => setHandingIn(false)}>
              Continua la prova
            </button>
          </div>
        </div>
      ) : (
        <button type="button" class="button exam-hand-in" onClick={() => setHandingIn(true)}>
          Consegna
        </button>
      )}
    </section>
  );
}
