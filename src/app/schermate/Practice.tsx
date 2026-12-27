// La schermata di una serie di esercizi aperta da Teoria o da Esercizi: dopo una lezione, scelta
// libera, ripasso misto, «Allenati su questo» del diario, controllo «Lo so già». La serie in corso è
// salvata a ogni passo: uscendo, anche per sbaglio, si riprende dalla sezione Esercizi (o tornando qui).

import { useEffect, useState } from "preact/hooks";
import type { KnownCheck, SeriesPoint, SeriesResult, SeriesSession } from "../../dati";
import type { ErrorCode } from "../../errori";
import { lessonOfSkill, skillText } from "../../contenuti/programma";
import { BackButton } from "../componenti/Common";
import { ExerciseSeries } from "../componenti/ExerciseSeries";
import { isWritten, lessonTitle } from "../programma";
import { goBack, newId, open, recordCheck, saveSeries, seriesSession, type PracticePlan } from "../state";
import { CHECK_PASS, checkRecord } from "./checks";

/** Una serie finita, con l'esito del controllo se lo era. */
interface FinishedSeries {
  readonly results: readonly SeriesResult[];
  readonly check: KnownCheck | null;
}

/** Le serie finite da quando l'app è aperta: tornando indietro a una di queste si rivede l'esito, non ne comincia un'altra. */
const finishedSeries = new Map<string, FinishedSeries>();

/** Vero se dell'ultimo esercizio è già stata data la risposta: resta solo l'esito da guardare. */
const isOver = (series: SeriesSession): boolean => series.answered && !series.plan.endless && series.index >= series.plan.items.length - 1;

/** Il numero dell'esercizio da cui si riprende una serie, da 1. */
export const nextPosition = (series: SeriesSession): number => Math.min(series.index + (series.answered ? 2 : 1), series.plan.endless ? Infinity : series.plan.items.length);

/**
 * `id` distingue questa serie dalle altre: rientrando in una schermata già aperta si ritrova la sua. `focus`: l'errore da
 * allenare; non fa parte della serie salvata, e riprendendola dopo aver chiuso l'app gli esercizi che mancano sono normali.
 */
export function Practice({ plan, id, focus }: { plan: PracticePlan; id: string; focus?: ErrorCode | undefined }) {
  const [round, setRound] = useState(0);
  const seriesId = round === 0 ? id : `${id}#${round}`;
  const [finished, setFinished] = useState<FinishedSeries | null>(() => finishedSeries.get(id) ?? null);
  // La serie lasciata a metà si legge una volta, all'apertura: poi è questa schermata a scriverla.
  const [left] = useState(() => (seriesSession.peek()?.id === id ? seriesSession.peek() : null));
  const [startedAt, setStartedAt] = useState(() => left?.startedAt ?? new Date().toISOString());
  const backLabel = plan.lesson ? "Lezione" : "Indietro";

  const finish = (results: readonly SeriesResult[]): void => {
    const check = plan.check ? checkRecord(plan.check, results, newId(), new Date().toISOString()) : null;
    if (check) recordCheck(check);
    saveSeries(null);
    finishedSeries.set(seriesId, { results, check });
    setFinished({ results, check });
  };
  const savePoint = (point: SeriesPoint): void => saveSeries({ id: seriesId, startedAt, plan, ...point });

  // Si era usciti dopo l'ultima risposta: la serie è finita, manca solo l'esito.
  useEffect(() => {
    if (left && isOver(left)) finish(left.results);
  }, []);
  if (!finished && left && isOver(left)) return null;

  return (
    <section class="section">
      <BackButton label={backLabel} />
      <header class="lesson-header">
        <h1>{plan.title}</h1>
      </header>
      {finished ? (
        <div class="card card-done">
          {finished.check ? <CheckOutcome check={finished.check} correct={finished.results.filter((r) => r.outcome === "correct").length} total={finished.results.length} /> : (
            <>
              <p class="verdict-title">Serie finita</p>
              <p>
                Risposte giuste: <strong>{finished.results.filter((r) => r.outcome === "correct").length}</strong> su {finished.results.length}.
              </p>
            </>
          )}
          <div class="exercise-actions">
            {!plan.check && (
              <button
                type="button"
                class="button button-primary"
                onClick={() => {
                  setFinished(null);
                  setStartedAt(new Date().toISOString());
                  setRound(round + 1);
                }}
              >
                Un'altra serie
              </button>
            )}
            <button type="button" class="button" onClick={() => goBack()}>
              Torna indietro
            </button>
          </div>
        </div>
      ) : (
        <ExerciseSeries key={round} items={plan.items} targets={focus && plan.items.map(() => focus)} endless={plan.endless} context={plan.context} resume={round === 0 ? (left ?? undefined) : undefined} onPoint={savePoint} onFinished={finish} />
      )}
    </section>
  );
}

/** L'esito del controllo «Lo so già»: superato, oppure le abilità da rivedere con le loro lezioni. */
function CheckOutcome({ check, correct, total }: { check: KnownCheck; correct: number; total: number }) {
  if (check.passed) {
    return (
      <>
        <p class="verdict-title">
          <span aria-hidden="true">✓</span> Controllo superato
        </p>
        <p>
          Giuste {correct} su {total}. Le abilità del modulo partono da «consolidato» ed entrano nel ripasso; Oggi salta le sue lezioni.
        </p>
      </>
    );
  }
  return (
    <>
      <p class="verdict-title">
        <span aria-hidden="true">✗</span> Controllo non superato
      </p>
      <p>
        Giuste {correct} su {total}: ne servivano almeno {CHECK_PASS}. Da rivedere:
      </p>
      <ul class="plain-list">
        {check.failed.map((skill) => {
          const lesson = lessonOfSkill(skill);
          return (
            <li key={skill}>
              {skillText(skill) ?? skill}{" "}
              {lesson &&
                (isWritten(lesson.code) ? (
                  <button type="button" class="link" onClick={() => open({ kind: "lesson", code: lesson.code }, "teoria")}>
                    {lessonTitle(lesson.code)}
                  </button>
                ) : (
                  <span class="muted-inline">({lessonTitle(lesson.code)}, in arrivo)</span>
                ))}
            </li>
          );
        })}
      </ul>
    </>
  );
}
