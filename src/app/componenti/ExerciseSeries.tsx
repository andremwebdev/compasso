// Una serie di esercizi: usata dalla sezione Esercizi, dagli esercizi dopo la lezione, dal controllo
// «Lo so già» e dalle fasi di Oggi. Ogni esercizio è un generatore con un livello fisso oppure con la
// difficoltà automatica (specifica, sezione 3): si parte dal livello che corrisponde alla padronanza,
// si scende di uno dopo due errori di fila, si sale di uno dopo tre risposte giuste di fila.

import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { autoStart, closestLevel, masteryOf, nextAutoLevel, resultsOfSkill, startingLevel, type AttemptContext, type SeriesPoint, type SeriesResult } from "../../dati";
import { generateExercise, type Exercise, type GeneratorDefinition, type Level } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import { findGenerator } from "../../generatori";
import { EngineError } from "../../motore/errors";
import { modulesOf, WithModules } from "../caricamento";
import { levelLabel } from "../difficolta";
import { isWritten } from "../programma";
import { freshSeed, seedAllowing } from "../risposta/seeds";
import { attempts, masteries, open, randomSeed, type PracticeItem } from "../state";
import { ExerciseView } from "./ExerciseView";

interface ExerciseSeriesProps {
  readonly items: readonly PracticeItem[];
  /** L'errore da allenare con ogni esercizio («Punti deboli», «Allenati su questo»): si cerca un esercizio in cui si può fare. */
  readonly targets?: readonly ErrorCode[] | undefined;
  /** Senza fine: finiti gli esercizi previsti, si continua con l'ultimo generatore. */
  readonly endless: boolean;
  readonly context: AttemptContext;
  /** Da dove si riparte (esercizi già fatti, per una sessione di Oggi ripresa). */
  readonly startAt?: number;
  /** Una serie lasciata a metà: si riprende dallo stesso esercizio, con gli esiti di prima. */
  readonly resume?: SeriesPoint | undefined;
  /** Chiamata a ogni esercizio nuovo e a ogni risposta, con il punto da cui riprendere. */
  readonly onPoint?: ((point: SeriesPoint) => void) | undefined;
  /** Chiamata dopo ogni risposta, con quante risposte sono state date nella serie. */
  readonly onAnswered?: (result: SeriesResult, answered: number) => void;
  /** Chiamata alla fine della serie (solo se non è senza fine). */
  readonly onFinished: (results: readonly SeriesResult[]) => void;
  /** Il testo del pulsante dopo l'ultimo esercizio. */
  readonly finishLabel?: string;
}

/** La difficoltà automatica all'inizio: il livello della padronanza, più basso se le ultime due risposte sull'abilità erano sbagliate. */
function startState(generator: GeneratorDefinition): AutoState {
  const { level, recent } = autoStart(startingLevel(masteryOf(masteries.value, generator.skill)), resultsOfSkill(attempts.value, generator.skill), generator.levels);
  return { level, recent: [...recent] };
}

/** La serie, dopo aver caricato i moduli dei suoi generatori (versione telefono: un modulo alla volta). */
export function ExerciseSeries(props: ExerciseSeriesProps) {
  return <WithModules modules={modulesOf(props.items.map((item) => item.generator))}>{() => <Series {...props} />}</WithModules>;
}

type AutoState = { level: Level; recent: boolean[] };
type AutoStates = Map<string, AutoState>;

/** La difficoltà automatica dopo un esito: due errori di fila la abbassano, tre giuste di fila la alzano. */
function countResult(states: AutoStates, result: SeriesResult, levels: readonly Level[]): void {
  const state = states.get(result.generator) ?? { level: result.level, recent: [] };
  const recent = [...state.recent, result.outcome === "correct"];
  const level = nextAutoLevel(state.level, recent, levels);
  states.set(result.generator, { level, recent: level === state.level ? recent : [] });
}

/** L'esercizio di un generatore, un livello e un seme; null se quel seme non ne dà (l'app è cambiata da quando la serie è stata lasciata). */
function exerciseAt(generator: GeneratorDefinition, level: Level, seed: number): Exercise | null {
  try {
    return generateExercise(generator, level, seed);
  } catch (error) {
    if (error instanceof EngineError) return null;
    throw error;
  }
}

function Series({ items, targets, endless, context, startAt = 0, resume, onPoint, onAnswered, onFinished, finishLabel = "Fine della serie" }: ExerciseSeriesProps) {
  const isAuto = (index: number): boolean => items[Math.min(index, items.length - 1)]?.level === "auto";
  // Stato della difficoltà automatica per generatore: livello attuale ed esiti dall'ultimo cambio. In una
  // serie ripresa si ricostruisce dagli esiti di prima.
  const auto = useRef<AutoStates | null>(null);
  if (!auto.current) {
    auto.current = new Map();
    for (const result of resume && isAuto(resume.index) ? resume.results : []) countResult(auto.current, result, findGenerator(result.generator)?.levels ?? [result.level]);
  }
  const states = auto.current;
  const levelFor = (item: PracticeItem, generator: GeneratorDefinition): Level => {
    // Anche un livello fisso resta tra quelli che l'abilità ha, da qualunque schermata arrivi la serie.
    if (item.level !== "auto") return closestLevel(item.level, generator.levels);
    const state = states.get(generator.code) ?? startState(generator);
    states.set(generator.code, state);
    return state.level;
  };
  const itemAt = (index: number): PracticeItem | undefined => items[Math.min(index, items.length - 1)];
  // I testi già usciti: «Esercizio simile» e «Avanti» ne danno uno diverso.
  const seen = useRef(new Set<string>());
  /** Livello e seme di un esercizio nuovo; con un errore da allenare, uno in cui quell'errore si può fare. */
  const draw = (index: number, generator: GeneratorDefinition, level: Level): { level: Level; seed: number } => {
    const target = targets?.[Math.min(index, items.length - 1)];
    const focused = target ? seedAllowing(generator, level, target, seen.current, randomSeed) : null;
    return focused ?? { level, seed: freshSeed(generator, level, seen.current, randomSeed) };
  };
  const [current, setCurrent] = useState(() => {
    // Una serie ripresa riapre lo stesso esercizio, se non c'era ancora una risposta; altrimenti il successivo.
    const index = resume ? resume.index + (resume.answered ? 1 : 0) : startAt;
    const item = itemAt(index);
    const generator = item ? findGenerator(item.generator) : undefined;
    if (generator && resume && !resume.answered && generator.levels.includes(resume.level) && exerciseAt(generator, resume.level, resume.seed)) {
      return { index, level: resume.level, seed: resume.seed };
    }
    return item && generator ? { index, ...draw(index, generator, levelFor(item, generator)) } : { index, level: 1 as Level, seed: 0 };
  });
  const [results, setResults] = useState<readonly SeriesResult[]>(resume?.results ?? []);
  // Vero dopo la risposta all'esercizio aperto.
  const [answered, setAnswered] = useState(false);
  useEffect(() => onPoint?.({ ...current, answered, results }), [current, answered, results]);
  const item = itemAt(current.index);
  const generator = item ? findGenerator(item.generator) : undefined;
  const exercise = useMemo(() => (generator ? exerciseAt(generator, current.level, current.seed) : null), [generator, current]);
  if (exercise) seen.current.add(exercise.prompt);

  if (!item || !generator || !exercise) return <p class="muted">Questo esercizio non esiste ancora.</p>;

  const last = !endless && current.index >= items.length - 1;
  const advance = (): void => {
    if (last) {
      onFinished(results);
      return;
    }
    const nextIndex = current.index + 1;
    const nextItem = itemAt(nextIndex);
    const nextGenerator = nextItem ? findGenerator(nextItem.generator) : undefined;
    if (!nextItem || !nextGenerator) {
      onFinished(results);
      return;
    }
    setAnswered(false);
    setCurrent({ index: nextIndex, ...draw(nextIndex, nextGenerator, levelFor(nextItem, nextGenerator)) });
  };

  const remaining = endless ? null : items.length - current.index;
  return (
    <div class="series">
      <p class="eyebrow series-position">
        {endless ? `Esercizio ${current.index + 1}` : `Esercizio ${current.index + 1} di ${items.length}`} · livello {levelLabel(current.level)}
        {item.level === "auto" && " (automatico)"} · {generator.title}
      </p>
      <ExerciseView
        key={`${current.index}-${current.seed}`}
        exercise={exercise}
        context={context}
        keepDraft={onPoint !== undefined}
        onAnswered={(evaluation) => {
          if (evaluation.outcome === "invalid") return;
          const result: SeriesResult = { generator: generator.code, skill: generator.skill, level: current.level, outcome: evaluation.outcome };
          setResults([...results, result]);
          setAnswered(true);
          if (item.level === "auto") countResult(states, result, generator.levels);
          onAnswered?.(result, current.index + 1);
        }}
        // Nel controllo «Lo so già» cinque esercizi sono cinque: con quelli simili si superava sbagliando quanto si voleva.
        onSimilar={
          context === "controllo"
            ? undefined
            : () => {
                setAnswered(false);
                setCurrent({ index: current.index, ...draw(current.index, generator, current.level) });
              }
        }
        onLesson={isWritten(generator.lesson) ? () => open({ kind: "lesson", code: generator.lesson }, "teoria") : undefined}
        onNext={advance}
        nextLabel={last ? finishLabel : remaining === 1 ? finishLabel : "Avanti"}
      />
    </div>
  );
}
