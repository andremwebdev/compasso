// L'analisi di una simulazione consegnata (specifica, sezione 8): punteggio vero, aree, tempi, strategia
// della penalità, e ogni domanda da rivedere con l'errore riconosciuto e la soluzione. Tutto si ricava
// dal registro dei tentativi, quindi si può riaprire quando si vuole.

import { useMemo, useRef, useState } from "preact/hooks";
import { neverOpened } from "../../dati";
import { generateExercise } from "../../esercizi";
import { findGenerator, findGeneratorInfo } from "../../generatori";
import { modulesOf, WithModules } from "../caricamento";
import { BackButton, GroupTitle } from "../componenti/Common";
import { ExerciseView } from "../componenti/ExerciseView";
import { isWritten } from "../programma";
import { areaOfSkill } from "../simulazione/areas";
import { clockText, examResult, gainText, pointsText, tolText, type DoubtStrategy, type ExamAttempt, type ExamResult } from "../simulazione/analysis";
import { EXAM_MINUTES } from "../simulazione/session";
import { attempts, open } from "../state";

const OUTCOMES = {
  correct: { mark: "✓", label: "giusta", class: "exam-right" },
  wrong: { mark: "✗", label: "sbagliata", class: "exam-wrong" },
  skipped: { mark: "–", label: "non data", class: "exam-blank" },
} as const;

/** «1 giusta», «3 giuste». */
const amount = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export function ExamResultScreen({ id }: { id: string }) {
  const result = examResult(attempts.value, id);
  return (
    <section class="section">
      <BackButton label="Test" />
      <header class="lesson-header">
        <h1>Esito della simulazione</h1>
      </header>
      {result ? <Result result={result} /> : <p>Questa simulazione non è nel registro.</p>}
    </section>
  );
}

function Result({ result }: { result: ExamResult }) {
  const [opened, setOpened] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const { total } = result;
  const average = (EXAM_MINUTES * 60_000) / total.questions;
  const show = (question: number): void => {
    setOpened(question);
    const row = list.current?.querySelector(`[data-question="${question}"]`);
    // Dove lo scorrimento non esiste (prove automatiche) non serve.
    if (row && "scrollIntoView" in row) row.scrollIntoView({ block: "start" });
  };
  return (
    <>
      <div class="card">
        <div class="stats">
          <div>
            <span class="big-number exam-points">{pointsText(total.quarters)}</span>
            <span class="stat-label">punti su {total.questions}</span>
          </div>
          <div>
            <span class="big-number exam-tol">{tolText(total.quarters)}</span>
            <span class="stat-label">nel totale del TOL (× 2,6), su {tolText(4 * total.questions)}</span>
          </div>
        </div>
        <p class="exam-counts">
          <span class="exam-right">✓ {amount(total.correct, "giusta", "giuste")}</span> · <span class="exam-wrong">✗ {amount(total.wrong, "sbagliata", "sbagliate")}</span> ·{" "}
          <span class="exam-blank">– {amount(total.skipped, "non data", "non date")}</span>
        </p>
      </div>

      <GroupTitle>Area per area</GroupTitle>
      <table class="exam-table">
        <thead>
          <tr>
            <th scope="col">Area</th>
            {Object.entries(OUTCOMES).map(([key, outcome]) => (
              <th key={key} scope="col">
                <span aria-hidden="true">{outcome.mark}</span>
                <span class="visually-hidden">{outcome.label}</span>
              </th>
            ))}
            <th scope="col">Punti</th>
          </tr>
        </thead>
        <tbody>
          {result.areas.map(({ area, tally }) => (
            <tr key={area.id}>
              <th scope="row">{area.title}</th>
              <td>{tally.correct}</td>
              <td>{tally.wrong}</td>
              <td>{tally.skipped}</td>
              <td>
                {pointsText(tally.quarters)} <span class="muted-inline">su {tally.questions}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <GroupTitle>Strategia della penalità</GroupTitle>
      <div class="card exam-strategy">
        <Strategy strategy={result.strategy} real={total.quarters} />
      </div>

      <GroupTitle>Tempo</GroupTitle>
      <div class="card">
        <p class="card-text">
          Sulle domande: <strong>{clockText(result.millis)}</strong> su {EXAM_MINUTES}:00. In media il TOL lascia {clockText(average)} per domanda.
          {result.unopened > 0 && ` ${amount(result.unopened, "domanda non è mai stata aperta: vale 0, ma non conta per la padronanza", "domande non sono mai state aperte: valgono 0, ma non contano per la padronanza")}.`}
        </p>
        {result.slowest.length > 0 && (
          <>
            <p class="exam-slow-title">Le domande più lunghe</p>
            <ol class="plain-list exam-slow">
              {result.slowest.map((attempt) => (
                <li key={attempt.id}>
                  <button type="button" class="link" onClick={() => show(attempt.exam.question)}>
                    Domanda {attempt.exam.question}
                  </button>
                  <span>
                    {clockText(attempt.millis)} · <Outcome attempt={attempt} />
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>

      <GroupTitle>Rivedi le domande</GroupTitle>
      <div class="exam-review" ref={list}>
        {result.attempts.map((attempt) => {
          const { question } = attempt.exam;
          const isOpen = opened === question;
          return (
            <div key={attempt.id} class="exam-review-item" data-question={question}>
              <button type="button" class="list-row" aria-expanded={isOpen} onClick={() => setOpened(isOpen ? null : question)}>
                <span>
                  <span class="eyebrow">
                    {question} · {attempt.skill ? areaOfSkill(attempt.skill)?.title : ""}
                  </span>
                  {attempt.generator ? findGeneratorInfo(attempt.generator)?.title : ""}
                </span>
                <span class="exam-row-end">
                  <Outcome attempt={attempt} />
                  <span class="muted-inline">
                    {neverOpened(attempt) ? "mai aperta" : clockText(attempt.millis)}
                    {attempt.exam.doubt && " · dubbio"}
                  </span>
                </span>
              </button>
              {isOpen && attempt.generator && <WithModules modules={modulesOf([attempt.generator])}>{() => <Review attempt={attempt} />}</WithModules>}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Outcome({ attempt }: { attempt: ExamAttempt }) {
  const outcome = OUTCOMES[attempt.outcome];
  return (
    <span class={outcome.class}>
      <span aria-hidden="true">{outcome.mark}</span> {outcome.label}
    </span>
  );
}

/** Il punteggio vero accanto a quello con le domande «dubbio» lasciate in bianco. */
function Strategy({ strategy, real }: { strategy: DoubtStrategy; real: number }) {
  const { answered, correct, wrong, gain, withoutDoubts, left } = strategy;
  return (
    <>
      {answered === 0 ? (
        <p>{left === 0 ? "Non hai segnato nessuna domanda come «dubbio»: non c'è niente da confrontare." : "Hai lasciato in bianco tutte le domande «dubbio»: non c'è niente da confrontare."}</p>
      ) : (
        <>
          <p>
            Hai risposto a <strong>{amount(answered, "domanda", "domande")}</strong> con il segnalino «dubbio»: {amount(correct, "giusta", "giuste")}, {amount(wrong, "sbagliata", "sbagliate")}.
          </p>
          <div class="stats">
            <div>
              <span class="big-number">{pointsText(real)}</span>
              <span class="stat-label">il tuo punteggio</span>
            </div>
            <div>
              <span class="big-number exam-without">{pointsText(withoutDoubts)}</span>
              <span class="stat-label">lasciandole in bianco</span>
            </div>
          </div>
          <p class="exam-verdict">
            <strong>{gain > 0 ? "Rispondere ti è convenuto" : gain < 0 ? "Rispondere non ti è convenuto" : "Rispondere o no era lo stesso"}</strong>
            {gain !== 0 && `: ${gainText(gain)} ${Math.abs(gain) === 4 ? "punto" : "punti"}`}.
          </p>
        </>
      )}
      <p class="muted">
        Con cinque opzioni, tirare a caso in media non cambia niente: su cinque risposte, una giusta (+1) e quattro sbagliate (−1 in tutto). Se riesci a scartare anche una sola opzione, in media conviene rispondere.
      </p>
    </>
  );
}

/** Una domanda della prova, con la risposta data, l'errore riconosciuto e la soluzione. */
function Review({ attempt }: { attempt: ExamAttempt }) {
  const { generator: code, level, seed } = attempt;
  const generator = code ? findGenerator(code) : undefined;
  const exercise = useMemo(() => (generator && level !== null && seed !== null ? generateExercise(generator, level, seed) : null), [generator, level, seed]);
  if (!generator || !exercise) return <p class="muted">Questo esercizio non c'è più in questa versione dell'app.</p>;
  return (
    <div class="exam-review-body">
      <ExerciseView
        exercise={exercise}
        context="simulazione"
        preferChoice
        review={{ attemptId: attempt.id, choice: attempt.exam.choice, distraction: attempt.distraction, outcome: attempt.outcome, error: attempt.error }}
        onSimilar={() =>
          open(
            { kind: "practice", key: `simile-${attempt.id}`, plan: { title: generator.title, items: [{ generator: generator.code, level: exercise.level }], endless: true, context: "esercizi", lesson: null, check: null } },
            "esercizi",
          )
        }
        onLesson={isWritten(generator.lesson) ? () => open({ kind: "lesson", code: generator.lesson }, "teoria") : undefined}
      />
    </div>
  );
}
