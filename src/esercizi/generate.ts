// Dalla definizione di un generatore all'esercizio: controllo della definizione e creazione.

import { isGeneratorCode, isLessonCode, isSkillCode, skillOf } from "../codici";
import { isErrorCode } from "../errori";
import { EngineError } from "../motore/errors";
import { Rng } from "../motore/random/rng";
import { checkErrorCodes } from "./checks";
import { optionText } from "./choices";
import { LEVELS, TOL_LEVEL, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorDefinition, type Level } from "./schema";
import { codesOf, tolAnswer } from "./tol-options";

/**
 * Dichiara un generatore. Controlla subito quello che i tipi non possono garantire del tutto
 * (forma dei codici, abilità coerente con il codice, errori esistenti, livelli validi).
 */
export function defineGenerator(definition: GeneratorDefinition): GeneratorDefinition {
  const { code } = definition;
  const problem = (message: string): never => {
    throw new EngineError(`Generatore ${code}: ${message}`);
  };
  if (!isGeneratorCode(code)) problem("il codice non ha la forma V1.M06.A04.g1.");
  if (definition.skill !== skillOf(code)) problem(`l'abilità deve essere ${skillOf(code)}.`);
  if (!isLessonCode(definition.lesson)) problem("la lezione di riferimento non ha la forma V1.M06.L04.");
  if (definition.title.trim() === "") problem("manca il titolo.");
  if (definition.levels.length === 0 || new Set(definition.levels).size !== definition.levels.length) {
    problem("i livelli devono essere almeno uno e senza ripetizioni.");
  }
  if (definition.levels.some((level) => !LEVELS.includes(level))) problem("i livelli ammessi vanno da 1 a 5.");
  for (const error of definition.errors) {
    if (!isErrorCode(error)) problem(`il codice di errore ${error} non esiste nel catalogo.`);
  }
  if (new Set(definition.errors).size !== definition.errors.length) problem("i codici di errore sono ripetuti.");
  if (!(definition.limits.maxInteger >= 1) || !(definition.limits.maxDenominator >= 1)) problem("i limiti di pulizia non sono validi.");
  if (definition.parts) {
    const { parts } = definition;
    if (parts.length === 0) problem("un esercizio composto dichiara almeno un'abilità in parts.");
    for (const part of parts) {
      if (!isSkillCode(part)) problem(`l'abilità ${part} in parts non ha la forma V1.M06.A04.`);
      if (part === definition.skill) problem("un esercizio composto non può avere se stesso in parts.");
    }
    if (new Set(parts).size !== parts.length) problem("le abilità in parts sono ripetute.");
    if (definition.levels.includes(1)) problem("un esercizio composto ha i livelli da 2 a 5.");
  }
  return Object.freeze({ ...definition });
}

/** Le risposte sbagliate previste di una risposta, nell'ordine del generatore: vero o falso e riordino non ne hanno. */
export function expectedWrongs(answer: AnswerSpec): readonly ExpectedWrong<unknown>[] {
  return answer.kind === "truefalse" || answer.kind === "ordering" ? [] : answer.wrong;
}

/** I codici di errore usati dalle risposte sbagliate previste di una risposta. */
export function errorCodesOf(answer: AnswerSpec): string[] {
  switch (answer.kind) {
    case "expression":
      // Prima le risposte sbagliate previste (l'ordine serve alla scelta multipla), poi i codici
      // che il controllo speciale assegna da solo.
      return [...answer.wrong.flatMap(codesOf), ...(answer.check ? checkErrorCodes(answer.check) : [])];
    case "choice":
    case "number":
    case "set":
    case "limit":
    case "matrix":
      return (answer.wrong as readonly ExpectedWrong<unknown>[]).flatMap(codesOf);
    case "truefalse":
    case "ordering":
      return answer.error ? [answer.error] : [];
  }
}

/** Una regola di base dello schema non rispettata da un esercizio. */
export interface DraftProblem {
  /** Quale parte dell'esercizio riguarda: serve alla verifica automatica per sapere di quale controllo si tratta. */
  readonly rule: "prompt" | "steps" | "hints" | "errors" | "choice" | "tolerance" | "ordering" | "level" | "parts";
  readonly message: string;
}

/** Controlla le regole di base dello schema su quello che un generatore ha restituito per un livello. */
export function draftProblems(definition: GeneratorDefinition, draft: ExerciseDraft, level: Level): DraftProblem[] {
  const problems: DraftProblem[] = [];
  if (typeof draft.prompt !== "string" || draft.prompt.trim() === "") problems.push({ rule: "prompt", message: "il testo dell'esercizio è vuoto." });
  if (!Array.isArray(draft.steps) || draft.steps.length === 0 || draft.steps.some((step) => step.text.trim() === "")) {
    problems.push({ rule: "steps", message: "mancano i passaggi della soluzione." });
  }
  if (!Array.isArray(draft.hints) || draft.hints.length !== 2 || draft.hints.some((hint) => hint.trim() === "")) {
    problems.push({ rule: "hints", message: "servono due indizi." });
  }
  for (const error of errorCodesOf(draft.answer)) {
    if (!definition.errors.includes(error as never)) {
      problems.push({ rule: "errors", message: `il codice di errore ${error} non è tra quelli dichiarati dal generatore.` });
    }
  }
  const { answer } = draft;
  if (answer.kind === "choice" && (answer.wrong.length < 3 || answer.wrong.length > 4)) {
    problems.push({ rule: "choice", message: "una scelta multipla ha 3 o 4 opzioni sbagliate." });
  }
  // Livelli 4 e 5 (docs/COMPOSTI.md, sezione 2): cinque opzioni al 4, risposta scritta al 5.
  const wrongs = expectedWrongs(answer);
  if (level >= TOL_LEVEL && wrongs.length < TOL_WRONG) {
    problems.push({ rule: "level", message: `al livello ${level} servono almeno ${TOL_WRONG} risposte sbagliate previste (qui sono ${wrongs.length}).` });
  }
  // Campi dei composti (docs/COMPOSTI.md, sezione 3.0): l'abilità tra quelle dichiarate, il passaggio tra quelli della soluzione.
  const lastStep = Array.isArray(draft.steps) ? draft.steps.length : 0;
  wrongs.forEach(({ error, part, step }, index) => {
    const which = `la risposta sbagliata prevista n. ${index + 1} (${error})`;
    if (part !== undefined && !definition.parts?.includes(part)) {
      problems.push({ rule: "parts", message: `${which} nasce nell'abilità ${part}, che non è tra le parts del generatore.` });
    }
    if (step !== undefined && !(Number.isInteger(step) && step >= 1 && step <= lastStep)) {
      problems.push({ rule: "parts", message: `${which} nasce nel passaggio ${step}, ma i passaggi della soluzione vanno da 1 a ${lastStep}.` });
    }
  });
  if (level === 5 && answer.kind === "choice") {
    problems.push({ rule: "level", message: "al livello 5 si risponde scrivendo: la scelta multipla non è ammessa." });
  }
  if (answer.kind === "number" && answer.mode.kind === "approx" && !(answer.mode.tolerance > 0)) {
    problems.push({ rule: "tolerance", message: "la tolleranza dell'approssimazione deve essere positiva." });
  }
  if (answer.kind === "ordering" && answer.items.filter((item) => !item.fixed).length < 2) {
    problems.push({ rule: "ordering", message: "in un riordino servono almeno due elementi da spostare." });
  }
  return problems;
}

/**
 * La bozza di un generatore. Al livello 4 qui si scelgono le quattro sbagliate da mostrare tra tutte quelle
 * previste (tol-options.ts), con un generatore casuale a parte: le estrazioni dell'esercizio non cambiano.
 */
export function draftOf(definition: GeneratorDefinition, level: Level, seed: number): ExerciseDraft {
  const rng = Rng.forExercise(definition.code, level, seed);
  const draft = definition.generate({ level, seed, rng });
  if (level !== TOL_LEVEL) return draft;
  return { ...draft, answer: tolAnswer(draft.answer, definition.limits, Rng.forExercise(definition.code, level, seed).fork("sbagliate"), (answer, value) => optionText(answer, value, level)) };
}

/**
 * Crea un esercizio: stesso generatore, stesso livello e stesso seme danno sempre lo stesso esercizio.
 * Controlla le regole di base dello schema; un generatore che le viola lancia un errore che dice
 * generatore, livello e seme.
 */
export function generateExercise(definition: GeneratorDefinition, level: Level, seed: number): Exercise {
  const where = `${definition.code}, livello ${level}, seme ${seed}`;
  const problem = (message: string): never => {
    throw new EngineError(`${where}: ${message}`);
  };
  if (!definition.levels.includes(level)) problem("livello non supportato dal generatore.");
  if (!Number.isSafeInteger(seed) || seed < 0) problem("il seme deve essere un intero non negativo.");

  const draft = draftOf(definition, level, seed);
  const [first] = draftProblems(definition, draft, level);
  if (first) problem(first.message);
  return { ...draft, generator: definition.code, level, seed };
}
