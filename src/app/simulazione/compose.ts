// Sceglie i 25 quesiti di una simulazione (specifica, sezione 8). Tutto dipende da un seme e dalla prova
// prima: stesso seme, stessi generatori e stessa prova prima, stessa prova. Regole:
//   - un quesito è al livello 4 del suo generatore; se il generatore non ha il livello 4, al 3, ma solo
//     con un seme che dà almeno quattro risposte sbagliate previste (cinque opzioni, come al TOL);
//   - in ogni area il primo quesito è un composto, se ce n'è uno; gli altri girano tra i moduli
//     dell'area, così nessun modulo si prende tutto lo spazio, e un secondo composto entra solo se
//     mancano;
//   - mai due quesiti della stessa abilità nella stessa prova, né due che fanno la stessa domanda;
//   - i generatori della prova prima tornano solo se in quell'area non c'è altro. Dentro un modulo passano
//     prima quelli di livello 4: uno di livello 3 entra al posto di una ripetizione (docs/controllo,
//     D01-13, D10-01, D10-02).
// La regola di idoneità dei composti (programma.ts) qui non vale: il TOL non guarda le lezioni fatte.

import type { GeneratorInfo } from "../../generatori";
import { examOptions, generateExercise, type Exercise, type GeneratorDefinition, type Level } from "../../esercizi";
import { EngineError } from "../../motore/errors";
import { Rng } from "../../motore/random/rng";
import { EXAM_AREAS, EXAM_QUESTIONS, SAME_QUESTION, type ExamArea } from "./areas";
import { moduleOf } from "../../codici";

/** Le opzioni di ogni quesito. */
export const EXAM_OPTIONS = 5;

/** Un quesito scelto: quello che basta per rigenerarlo. */
export interface ExamPick {
  readonly generator: GeneratorInfo["code"];
  readonly level: Level;
  readonly seed: number;
}

/** Quanti semi si provano per un generatore prima di passare a un altro: quasi tutti riescono al primo o al secondo. */
const SEED_TRIES = 40;
const SEEDS = 1_000_000;

/** Il livello a cui un generatore entra nella prova: 4 se ce l'ha, sennò 3, sennò niente. */
export const examLevel = (levels: readonly Level[]): Level | null => (levels.includes(4) ? 4 : levels.includes(3) ? 3 : null);

/** Un'opzione senza il simbolo del grado: 140° e 140 insieme sarebbero un tranello sulla scrittura, non sulla matematica. */
const withoutUnit = (text: string): string => text.replace(/\^\{\\circ\}/g, "");

/**
 * Vero se l'esercizio si può mostrare con cinque opzioni, tutte diverse da leggere. Un errore di sola forma
 * (16 · 13 al posto di 2⁴ · 13) o di sola unità si può chiedere a chi scrive, non a chi sceglie.
 */
export function fitsExam(exercise: Exercise): boolean {
  const options = examOptions(exercise);
  if (options === null || options.length !== EXAM_OPTIONS || new Set(options.map((option) => withoutUnit(option.content))).size !== EXAM_OPTIONS) return false;
  const { answer } = exercise;
  return "wrong" in answer && answer.wrong.slice(0, EXAM_OPTIONS - 1).every((wrong) => !wrong.error.startsWith("FORMA."));
}

/** Un seme adatto alla prova, oppure null. */
function pickSeed(generator: GeneratorDefinition, level: Level, rng: Rng): number | null {
  for (let attempt = 0; attempt < SEED_TRIES; attempt += 1) {
    const seed = rng.int(0, SEEDS - 1);
    try {
      const exercise = generateExercise(generator, level, seed);
      if (fitsExam(exercise)) return seed;
      // Vero o falso e riordino non hanno mai opzioni: inutile insistere.
      if (exercise.answer.kind === "truefalse" || exercise.answer.kind === "ordering") return null;
    } catch (error) {
      // Un seme che viola le regole dello schema si salta (come in freshSeed).
      if (!(error instanceof EngineError)) throw error;
    }
  }
  return null;
}

/** Da dove si pescano i generatori: nell'app l'indice e i moduli caricati; nei test anche altro. */
export interface ExamSource {
  readonly infos: readonly GeneratorInfo[];
  readonly find: (code: string) => GeneratorDefinition | undefined;
}

/** I quesiti di un'area. */
function composeArea(area: ExamArea, source: ExamSource, recent: ReadonlySet<string>, rng: Rng): ExamPick[] {
  const picks: ExamPick[] = [];
  const repeats = (info: GeneratorInfo | undefined): boolean => info !== undefined && recent.has(info.code);
  const pool = (accept: (info: GeneratorInfo) => boolean): GeneratorInfo[] => {
    const shuffled = rng.shuffle(source.infos.filter((info) => accept(info) && examLevel(info.levels) !== null));
    // Prima i tipi che nella prova prima non c'erano, poi quelli di livello 4 (l'ordinamento non sposta gli altri).
    return shuffled.sort((a, b) => Number(repeats(a)) - Number(repeats(b)) || (examLevel(b.levels) ?? 0) - (examLevel(a.levels) ?? 0));
  };
  const composed = pool((info) => area.composed.includes(info.skill));
  const groups = rng.shuffle(area.modules.map((module) => pool((info) => moduleOf(info.code) === module && !area.composed.includes(info.skill))));
  const used = new Set<string>();

  /** Prende dal gruppo il primo generatore che riesce; false se il gruppo è finito. */
  const takeFrom = (group: GeneratorInfo[]): boolean => {
    for (let info = group.shift(); info; info = group.shift()) {
      const generator = source.find(info.code);
      const level = examLevel(info.levels);
      if (!generator || level === null || used.has(info.skill)) continue;
      const seed = pickSeed(generator, level, rng);
      if (seed === null) continue;
      used.add(info.skill);
      for (const [one, other] of SAME_QUESTION) if (info.skill === one || info.skill === other) used.add(one).add(other);
      picks.push({ generator: info.code, level, seed });
      return true;
    }
    return false;
  };

  takeFrom(composed);
  while (picks.length < area.questions) {
    let progress = false;
    // Un giro dei moduli che hanno ancora un tipo nuovo; se nessuno ce l'ha, uno di quelli già visti.
    const fresh = groups.filter((group) => group.length > 0 && !repeats(group[0]));
    for (const group of fresh.length > 0 ? fresh : groups) {
      if (picks.length < area.questions && takeFrom(group)) progress = true;
    }
    if (!progress && fresh.length === 0) progress = takeFrom(composed);
    if (!progress && fresh.length === 0) throw new EngineError(`Simulazione: nell'area «${area.title}» mancano quesiti con cinque opzioni.`);
  }
  return picks;
}

/**
 * I 25 quesiti di una prova, mescolati tra le aree. `recent`: i generatori della prova prima. Lancia
 * EngineError se un'area non si riempie (un altro seme di solito basta).
 */
export function composeExam(seed: number, source: ExamSource, recent: ReadonlySet<string> = new Set()): ExamPick[] {
  const rng = new Rng(`simulazione|${seed}`);
  const picks = EXAM_AREAS.flatMap((area) => composeArea(area, source, recent, rng.fork(area.id)));
  if (picks.length !== EXAM_QUESTIONS) throw new EngineError("Simulazione: numero di quesiti sbagliato.");
  return rng.fork("ordine").shuffle(picks);
}
