import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { skillOf, type SkillCode } from "../../codici";
import { lessonOfSkill, skillText } from "../../contenuti/programma";
import type { AttemptContext, AttemptRecord } from "../../dati";
import { findError, isErrorCode, UNCLASSIFIED } from "../../errori";
import { choiceOptions, evaluateResponse, examOptions, orderingStart, shownAsChoice, type ChoiceOption, type Evaluation, type Exercise, type Response } from "../../esercizi";
import { limitToLatex } from "../../motore/calculus/limit";
import { EngineError } from "../../motore/errors";
import { toLatex } from "../../motore/expr";
import { matrixSize, matrixToLatex } from "../../motore/linalg";
import { setToInequalityLatex, setToLatex } from "../../motore/sets";
import { keyboardFor } from "../risposta/levels";
import { rightPlaces } from "../risposta/ordering";
import { fieldKindOf, previewText } from "../risposta/preview";
import { generatorOfSkill, isWritten, lessonTitle } from "../programma";
import { markDistraction, newId, open, recordAttempt } from "../state";
import { AnswerEditor } from "./AnswerEditor";
import { OptionList } from "./OptionList";
import { ReorderList } from "./ReorderList";
import { RichText } from "./RichText";

interface ExerciseViewProps {
  exercise: Exercise;
  /** Dove viene fatto l'esercizio: finisce nel registro dei tentativi. */
  context: AttemptContext;
  /** Se vero, quando l'esercizio ha le opzioni si mostra come scelta multipla (domande lampo). Il livello 4 lo fa sempre, il 5 mai. */
  preferChoice?: boolean;
  /** «Esercizio simile»: stesso generatore e livello, numeri nuovi. */
  onSimilar?: (() => void) | undefined;
  /** «Torna alla lezione»: assente se la lezione dell'abilità non è ancora scritta. */
  onLesson?: (() => void) | undefined;
  /** «Avanti», dopo la risposta. */
  onNext?: (() => void) | undefined;
  nextLabel?: string | undefined;
  /** Chiamata una volta, quando la risposta è stata data (giusta, sbagliata o «Non lo so»). */
  onAnswered?: ((evaluation: Evaluation) => void) | undefined;
  /**
   * Rivedere una risposta già data (simulazione del TOL): si parte dall'esito, e il registro non cambia
   * (tranne la «distrazione», che si può ancora segnare). Va insieme a `preferChoice`.
   */
  review?: ReviewedAnswer | undefined;
  /** Tiene quello che si sta scrivendo se si esce prima di confermare (serie che si riprendono). */
  keepDraft?: boolean;
}

/** Una risposta già nel registro, da rivedere. */
export interface ReviewedAnswer {
  readonly attemptId: string;
  /** L'opzione scelta; null se la risposta non è stata data. */
  readonly choice: number | null;
  readonly distraction: boolean;
  /** L'esito e l'errore scritti nel registro quel giorno. */
  readonly outcome: AttemptRecord["outcome"];
  readonly error: string | null;
}

/** Quello che si stava preparando per un esercizio: uscendo prima di confermare, anche per sbaglio, lo si ritrova rientrando. */
interface Draft {
  readonly chosen: number | null;
  readonly truth: boolean | null;
  readonly cells: string[][];
  readonly order: number[];
  readonly hints: number;
}

/** Le risposte lasciate a metà da quando l'app è aperta, per esercizio. */
const drafts = new Map<string, Draft>();

/** `changed`: rivedendo, l'esercizio non ha più le opzioni di quel giorno. */
type Done = { readonly evaluation: Evaluation; readonly attemptId: string; readonly given: string | null; readonly changed?: true };

const NAMES = ["x", "y", "z", "t"] as const;

/** La risposta giusta, come testo ricco da mostrare. */
function correctAnswerText(exercise: Exercise): string {
  const { answer } = exercise;
  switch (answer.kind) {
    case "choice":
      return answer.correct;
    case "number":
    case "expression":
      return `$${toLatex(answer.correct)}$`;
    case "set":
      // Per un insieme di numeri reali: prima le disuguaglianze, poi gli intervalli.
      return answer.correct.kind === "realset"
        ? `$${setToInequalityLatex(answer.correct, { variable: answer.variable })}$, cioè $S = ${setToLatex(answer.correct, { variable: answer.variable })}$`
        : `$${setToLatex(answer.correct, { variable: answer.variable })}$`;
    case "limit":
      return `$${limitToLatex(answer.correct)}$`;
    case "matrix":
      return `$${matrixToLatex(answer.correct)}$`;
    case "truefalse":
      return answer.correct ? "Vero" : "Falso";
    case "ordering":
      // L'ordine giusto si mostra come elenco, sotto l'esito.
      return answer.items.map((item, index) => `${index + 1}. ${item.content}`).join(" ");
  }
}

/**
 * Chi non sapeva rispondere vede subito la soluzione. Lo stesso per una risposta sbagliata in cui non si
 * riconosce un errore tipico: non c'è una spiegazione da dare, resta la soluzione (specifica, sezione 3).
 */
const needsSolution = (evaluation: Evaluation): boolean => evaluation.outcome === "skipped" || (evaluation.outcome === "wrong" && evaluation.error === UNCLASSIFIED);

/**
 * L'esito di una risposta già data, rivalutata sullo stesso esercizio. Se non torna con il registro, le
 * opzioni sono cambiate con un aggiornamento dell'app: vale il registro, e la risposta di allora non si mostra.
 */
function reviewedAnswer(exercise: Exercise, review: ReviewedAnswer, options: readonly ChoiceOption[] | null): Done {
  const evaluation = evaluateResponse(exercise, review.choice === null ? { kind: "skip" } : { kind: "choice", index: review.choice });
  const same = evaluation.outcome === review.outcome && (evaluation.outcome !== "wrong" || evaluation.error === review.error);
  if (same) return { evaluation, attemptId: review.attemptId, given: options?.find((option) => option.index === review.choice)?.content ?? null };
  const error = review.error !== null && isErrorCode(review.error) ? review.error : UNCLASSIFIED;
  return { evaluation: review.outcome === "wrong" ? { outcome: "wrong", error, cause: error === UNCLASSIFIED ? "unclassified" : "expected" } : { outcome: review.outcome }, attemptId: review.attemptId, given: null, changed: true };
}

/**
 * La schermata di un esercizio (specifica, sezione 3): testo, risposta con anteprima, «Non lo so»,
 * indizi, esito con l'errore riconosciuto, soluzione passo passo, esercizio simile, ritorno alla
 * lezione, «segna come distrazione». Ogni risposta data finisce nel registro dei tentativi.
 */
export function ExerciseView({ exercise, context, preferChoice = false, onSimilar, onLesson, onNext, nextLabel, onAnswered, review, keepDraft = false }: ExerciseViewProps) {
  const { answer } = exercise;
  const draftKey = `${exercise.generator} ${exercise.level} ${exercise.seed}`;
  const [draft] = useState(() => (keepDraft ? drafts.get(draftKey) : undefined));
  // Nella simulazione, e quando la si rivede, le opzioni sono scritte come al TOL anche al livello 3.
  const options = useMemo(() => (context === "simulazione" ? examOptions(exercise) : shownAsChoice(exercise, preferChoice) ? choiceOptions(exercise) : null), [exercise, context, preferChoice]);
  const field = fieldKindOf(answer);
  const size = answer.kind === "matrix" ? matrixSize(answer.correct) : { rows: 1, cols: 1 };

  const [cells, setCells] = useState<string[][]>(() => draft?.cells ?? Array.from({ length: size.rows }, () => Array.from({ length: size.cols }, () => "")));
  const [chosen, setChosen] = useState<number | null>(draft?.chosen ?? null);
  const [truth, setTruth] = useState<boolean | null>(draft?.truth ?? null);
  // Riordino: si parte dall'ordine mescolato (deterministico: stesso esercizio, stesso ordine di partenza).
  const [order, setOrder] = useState<number[]>(() => draft?.order ?? orderingStart(exercise));
  const [hints, setHints] = useState(draft?.hints ?? 0);
  const [problem, setProblem] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(() => (review ? reviewedAnswer(exercise, review, options) : null));
  const [distraction, setDistraction] = useState(review?.distraction ?? false);
  const [showSteps, setShowSteps] = useState(done !== null && needsSolution(done.evaluation));
  const startedAt = useRef(performance.now());
  useEffect(() => {
    if (!keepDraft) return;
    if (done) drafts.delete(draftKey);
    else drafts.set(draftKey, { chosen, truth, cells, order, hints });
  }, [done, chosen, truth, cells, order, hints]);

  /** Quello che Andrea ha preparato, come risposta da valutare; null se non c'è ancora niente. */
  const currentResponse = (): Response | null => {
    if (options) return chosen === null ? null : { kind: "choice", index: chosen };
    switch (answer.kind) {
      case "truefalse":
        return truth === null ? null : { kind: "truefalse", value: truth };
      case "matrix":
        return { kind: "matrix", cells };
      case "number":
      case "expression":
      case "set":
      case "limit":
        return (cells[0]?.[0] ?? "").trim() === "" ? null : { kind: "text", text: cells[0]?.[0] ?? "" };
      case "ordering":
        // L'ordine di partenza non è una risposta (non è mai quello giusto): un doppio tocco su «Avanti» cade su «Conferma»
        // dell'esercizio dopo, e segnava come sbagliato un esercizio mai guardato (docs/controllo, D08-15).
        return orderingStart(exercise).every((item, index) => item === order[index]) ? null : { kind: "ordering", order };
      case "choice":
        return null;
    }
  };

  /** Come mostrare la risposta data, dopo la valutazione. */
  const givenText = (response: Response): string | null => {
    switch (response.kind) {
      case "text": {
        const preview = field ? previewText(field, response.text) : null;
        return preview?.kind === "ok" ? `$${preview.latex}$` : null;
      }
      case "choice":
        return options?.find((option) => option.index === response.index)?.content ?? null;
      case "matrix":
        return response.cells.flat().every((cell) => previewText({ kind: "expression", complex: false }, cell).kind === "ok")
          ? `$\\begin{pmatrix} ${response.cells.map((row) => row.map((cell) => { const preview = previewText({ kind: "expression", complex: false }, cell); return preview.kind === "ok" ? preview.latex : ""; }).join(" & ")).join(" \\\\ ")} \\end{pmatrix}$`
          : null;
      case "truefalse":
        return response.value ? "Vero" : "Falso";
      case "ordering":
      case "skip":
        return null;
    }
  };

  const finish = (response: Response): void => {
    let evaluation: Evaluation;
    try {
      evaluation = evaluateResponse(exercise, response);
    } catch (error) {
      if (!(error instanceof EngineError)) throw error;
      evaluation = { outcome: "invalid", message: error.message };
    }
    if (evaluation.outcome === "invalid") {
      // Testo che non si legge o incompleto: non è un tentativo, si corregge e si riprova.
      setProblem(evaluation.message);
      return;
    }
    const attemptId = newId();
    recordAttempt({
      id: attemptId,
      at: new Date().toISOString(),
      skill: skillOf(exercise.generator),
      generator: exercise.generator,
      seed: exercise.seed,
      level: exercise.level,
      lesson: null,
      question: null,
      outcome: evaluation.outcome,
      error: evaluation.outcome === "wrong" ? evaluation.error : null,
      distraction: false,
      hints,
      millis: Math.round(performance.now() - startedAt.current),
      context,
    });
    setProblem(null);
    setDone({ evaluation, attemptId, given: givenText(response) });
    if (needsSolution(evaluation)) setShowSteps(true);
    onAnswered?.(evaluation);
  };

  const confirm = (): void => {
    const response = currentResponse();
    if (!response) {
      setProblem(
        options || answer.kind === "truefalse"
          ? "Scegli una risposta, oppure tocca «Non lo so»."
          : answer.kind === "ordering"
            ? "Questo è l'ordine di partenza: sposta gli elementi con le frecce, oppure tocca «Non lo so»."
            : "Scrivi la risposta, oppure tocca «Non lo so».",
      );
      return;
    }
    finish(response);
  };

  // Indizi e pulsanti: con una risposta scritta stanno sopra la tastiera, altrimenti in fondo.
  const writing = !options && answer.kind !== "truefalse" && field !== null;
  const controls = (
    <>
      {hints > 0 && (
        <ol class="hints" aria-label="Indizi">
          {exercise.hints.slice(0, hints).map((hint, index) => (
            <li key={index}>
              <RichText text={hint} />
            </li>
          ))}
        </ol>
      )}

      <div class="exercise-actions">
        <button type="button" class="button button-primary" onClick={confirm}>
          Conferma
        </button>
        <button type="button" class="button" disabled={hints >= exercise.hints.length} onClick={() => setHints(hints + 1)}>
          {hints >= exercise.hints.length ? "Indizi finiti" : `Indizio ${hints + 1} di ${exercise.hints.length}`}
        </button>
        <button type="button" class="button" onClick={() => finish({ kind: "skip" })}>
          Non lo so
        </button>
      </div>
    </>
  );

  return (
    <article class="exercise">
      <RichText text={exercise.prompt} class="exercise-prompt" />

      {!done && (
        <>
          {options ? (
            <OptionList
              options={options}
              chosen={chosen}
              onChoose={(index) => {
                setChosen(index);
                setProblem(null);
              }}
            />
          ) : answer.kind === "truefalse" ? (
            <div class="options options-two" role="radiogroup" aria-label="Vero o falso">
              {[true, false].map((value) => (
                <button key={String(value)} type="button" role="radio" aria-checked={truth === value} class={truth === value ? "option option-chosen" : "option"} onClick={() => setTruth(value)}>
                  <span class="option-mark" aria-hidden="true" />
                  {value ? "Vero" : "Falso"}
                </button>
              ))}
            </div>
          ) : field ? (
            <AnswerEditor
              field={field}
              keyboard={keyboardFor(answer)}
              cells={cells}
              rowLabels={answer.kind === "matrix" && size.cols === 1 ? NAMES.slice(0, size.rows) : undefined}
              onChange={(next) => {
                setCells(next);
                setProblem(null);
              }}
              onConfirm={confirm}
              problem={problem}
            >
              {controls}
            </AnswerEditor>
          ) : answer.kind === "ordering" ? (
            <>
              <p class="muted">
                Rimetti in ordine con le frecce ↑ e ↓{answer.items.some((item) => item.fixed) ? "; quelli tratteggiati sono fissi" : ""}, poi conferma.
              </p>
              <ReorderList
                items={answer.items}
                order={order}
                onChange={(next) => {
                  setOrder(next);
                  setProblem(null);
                }}
                label="Elementi da riordinare"
              />
            </>
          ) : null}
          {(options || answer.kind === "truefalse" || answer.kind === "ordering") && problem && (
            <p class="answer-problem" role="alert">
              <RichText text={problem} inline untrusted />
            </p>
          )}

          {!writing && controls}
        </>
      )}

      {done && (
        <>
          {done.changed && <p class="muted">Da quel giorno le opzioni di questa domanda sono cambiate: l'esito è quello di allora, ma la tua risposta non si può più mostrare.</p>}
          <Verdict evaluation={done.evaluation} />
          {done.given && done.evaluation.outcome === "wrong" && (
            <p class="answer-line">
              <span class="answer-line-label">La tua risposta</span> <RichText text={done.given} inline />
            </p>
          )}
          {answer.kind === "ordering" ? (
            <>
              {done.evaluation.outcome === "wrong" && (
                <>
                  <p class="answer-line">
                    <span class="answer-line-label">Il tuo ordine</span> al posto giusto {rightPlaces(order)} su {order.length}
                  </p>
                  <ReorderList items={answer.items} order={order} marks label="Il tuo ordine" />
                </>
              )}
              <p class="answer-line">
                <span class="answer-line-label">Ordine giusto</span>
              </p>
              <ReorderList items={answer.items} order={answer.items.map((_, index) => index)} label="Ordine giusto" />
            </>
          ) : (
            <p class="answer-line">
              <span class="answer-line-label">Risposta giusta</span> <RichText text={correctAnswerText(exercise)} inline />
            </p>
          )}

          {done.evaluation.outcome === "wrong" && (
            <label class="distraction">
              <input
                type="checkbox"
                checked={distraction}
                onChange={(event) => {
                  setDistraction(event.currentTarget.checked);
                  markDistraction(done.attemptId, event.currentTarget.checked);
                }}
              />
              <span>
                Segna come distrazione <span class="muted-inline">(sapevo farlo: resta un errore, ma nel diario va tra le distrazioni)</span>
              </span>
            </label>
          )}

          <div class="exercise-actions">
            {onNext && (
              <button type="button" class="button button-primary" onClick={onNext}>
                {nextLabel ?? "Avanti"}
              </button>
            )}
            <button type="button" class="button" aria-expanded={showSteps} onClick={() => setShowSteps(!showSteps)}>
              {showSteps ? "Nascondi la soluzione" : "Soluzione passo passo"}
            </button>
            {onSimilar && (
              <button type="button" class="button" onClick={onSimilar}>
                Esercizio simile
              </button>
            )}
            {onLesson && (
              <button type="button" class="button" onClick={onLesson}>
                Torna alla lezione
              </button>
            )}
          </div>

          {showSteps && (
            <ol class="steps" aria-label="Soluzione passo passo">
              {exercise.steps.map((step, index) => {
                const wrongHere = done.evaluation.outcome === "wrong" && done.evaluation.step === index + 1;
                return (
                  <li key={index} class={wrongHere ? "step-wrong" : undefined}>
                    {wrongHere && <span class="step-wrong-label">Qui nasce l'errore</span>}
                    <RichText text={step.text} />
                  </li>
                );
              })}
            </ol>
          )}
        </>
      )}

      <p class="exercise-code">
        {exercise.generator} · livello {exercise.level} · seme {exercise.seed}
      </p>
    </article>
  );
}

/**
 * In un esercizio composto: il passaggio in cui è nato l'errore e l'abilità a cui appartiene (specifica,
 * sezione 5). Niente se la risposta sbagliata prevista non lo dice.
 */
function WrongPlace({ part, step }: { part: SkillCode | undefined; step: number | undefined }) {
  if (part === undefined && step === undefined) return null;
  const skill = part ? (generatorOfSkill(part)?.title ?? skillText(part) ?? part) : null;
  return (
    <p>
      L'errore nasce {step === undefined ? "in questa abilità" : `nel passaggio ${step} della soluzione`}
      {skill && (
        <>
          : <strong>{skill}</strong>
        </>
      )}
      .
    </p>
  );
}

/** Il rimando alla lezione dell'abilità in cui è nato l'errore. */
function PartLesson({ part }: { part: SkillCode | undefined }) {
  const lesson = part ? (lessonOfSkill(part)?.code ?? generatorOfSkill(part)?.lesson) : undefined;
  if (!lesson) return null;
  if (!isWritten(lesson)) return <p class="muted">La lezione «{lessonTitle(lesson)}» è in arrivo.</p>;
  return (
    <button type="button" class="button verdict-lesson" onClick={() => open({ kind: "lesson", code: lesson }, "teoria")}>
      Rivedi «{lessonTitle(lesson)}»
    </button>
  );
}

/** L'esito: sempre un'icona e una parola, mai solo il colore. Per un errore riconosciuto, il suo nome e la spiegazione. */
function Verdict({ evaluation }: { evaluation: Evaluation }) {
  switch (evaluation.outcome) {
    case "correct":
      return (
        <div class="verdict verdict-correct" role="status">
          <p class="verdict-title">
            <span aria-hidden="true">✓</span> Giusta
          </p>
        </div>
      );
    case "skipped":
      return (
        <div class="verdict verdict-skipped" role="status">
          <p class="verdict-title">
            <span aria-hidden="true">–</span> Non data
          </p>
          <p>Va bene così: guarda la soluzione qui sotto, poi prova un esercizio simile.</p>
        </div>
      );
    case "wrong": {
      const entry = evaluation.error === UNCLASSIFIED ? undefined : findError(evaluation.error);
      const second = evaluation.also && findError(evaluation.also);
      return (
        <div class="verdict verdict-wrong" role="status">
          <p class="verdict-title">
            <span aria-hidden="true">✗</span> Sbagliata
          </p>
          {evaluation.message && <RichText text={evaluation.message} untrusted />}
          {entry ? (
            <>
              <p class="verdict-error">
                {second ? "Primo dei due errori riconosciuti" : "Errore riconosciuto"}: {entry.name}
              </p>
              <WrongPlace part={evaluation.part} step={evaluation.step} />
              {/* La spiegazione scritta per questo caso sta al posto di quella generale, che parlerebbe d'altro. */}
              <RichText text={evaluation.note ?? entry.explanation} />
              {!evaluation.note && !second && <RichText text={`Esempio: ${entry.example}`} class="verdict-example" />}
              {second && (
                <>
                  <p class="verdict-error">Il secondo: {second.name}</p>
                  <RichText text={second.explanation} />
                </>
              )}
              <PartLesson part={evaluation.part} />
            </>
          ) : (
            <p>Non riconosco un errore tipico in questa risposta: confrontala con la soluzione passo passo qui sotto.</p>
          )}
        </div>
      );
    }
    case "invalid":
      return null;
  }
}
