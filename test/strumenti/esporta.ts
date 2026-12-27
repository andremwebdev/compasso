// Esporta gli esercizi come li vede Andrea, in testo o in JSON: testo, opzioni mescolate, risposta
// giusta, sbagliate previste con il loro errore, passaggi, indizi. Alla cieca (`blind`) restano solo il
// testo e le opzioni: chi controlla risolve prima, e guarda la versione completa dopo. Le opzioni hanno
// le stesse lettere nelle due versioni, perché l'ordine dipende solo dal seme.
//
// È uno strumento del controllo generale (docs/CONTROLLO.md): l'app non lo usa. Si lancia con
// `npm run esporta` (scripts/esporta-esercizi.mjs); qui c'è tutto quello che non è riga di comando.

import { composeExam } from "../../src/app/simulazione/compose";
import { isGeneratorCode, isModuleCode, isSkillCode, moduleOf, type ModuleCode } from "../../src/codici";
import { findError } from "../../src/errori";
import { choiceOptions, generateExercise, orderingStart, shownAsChoice, type AnswerSpec, type Exercise, type GeneratorDefinition, type Level } from "../../src/esercizi";
import { limitToLatex, type LimitValue } from "../../src/motore/calculus/limit";
import { toLatex, type Expr } from "../../src/motore/expr";
import { matrixSize, matrixToLatex, type Matrix } from "../../src/motore/linalg";
import { setToInequalityLatex, setToLatex, type SolutionSet } from "../../src/motore/sets";
import { moduleCodes, moduleLoaders } from "../../src/moduli/index";

/** Una risposta sbagliata prevista, con l'errore che la produce. */
export interface ExportedWrong {
  readonly testo: string;
  readonly errore: string;
  readonly nome: string;
  readonly spiegazione: string;
  /** Il secondo errore, nelle opzioni di chi ne fa due insieme (livello 4). */
  readonly ancheErrore?: string;
  /** Nei composti: l'abilità e il passaggio (da 1) in cui nasce l'errore. */
  readonly abilita?: string;
  readonly passaggio?: number;
}

export interface ExportedOption {
  readonly lettera: string;
  readonly testo: string;
}

/** Quello che si vede prima di rispondere: tutto quello che c'è nella versione alla cieca. */
export interface BlindExercise {
  /** Il codice che Andrea vede in fondo all'esercizio, oppure «Quesito 7» in una simulazione. */
  readonly id: string;
  readonly testo: string;
  /** Come si risponde: scelta tra opzioni, vero o falso, riordino, risposta scritta (e di che tipo). */
  readonly risposta: string;
  /** Le opzioni nell'ordine mostrato; per un riordino gli elementi nell'ordine di partenza. */
  readonly opzioni: readonly ExportedOption[];
}

export interface ExportedExercise extends BlindExercise {
  readonly generatore: string;
  readonly livello: Level;
  readonly seme: number;
  readonly titolo: string;
  readonly giusta: string;
  /** La lettera della giusta; per un riordino le lettere nell'ordine giusto. null se si risponde scrivendo. */
  readonly letteraGiusta: string | null;
  /** Tutte le sbagliate previste, nell'ordine del generatore (le opzioni sono le prime quattro). */
  readonly sbagliate: readonly (ExportedWrong & { readonly lettera: string | null })[];
  readonly passaggi: readonly string[];
  readonly indizi: readonly string[];
}

const LETTERS = "ABCDEFGHIJKLMNOP";
const letter = (index: number): string => LETTERS[index] ?? String(index + 1);

/** Un valore di risposta come lo mostra l'app; per gli insiemi solo gli intervalli, come nelle opzioni. */
function valueText(answer: AnswerSpec, value: unknown): string {
  // `value` viene sempre da `answer` (la giusta o una sbagliata), quindi il suo tipo segue `kind`.
  switch (answer.kind) {
    case "choice":
      return value as string;
    case "number":
    case "expression":
      return `$${toLatex(value as Expr)}$`;
    case "set":
      return `$${setToLatex(value as SolutionSet, { variable: answer.variable })}$`;
    case "limit":
      return `$${limitToLatex(value as LimitValue)}$`;
    case "matrix":
      return `$${matrixToLatex(value as Matrix)}$`;
    case "truefalse":
      return value ? "Vero" : "Falso";
    case "ordering":
      return String(value);
  }
}

/** La risposta giusta come l'app la mostra dopo aver risposto (ExerciseView): degli insiemi anche le disuguaglianze. */
function correctText(answer: AnswerSpec): string {
  if (answer.kind === "ordering") return answer.items.map((item, index) => `${index + 1}. ${item.content}`).join(" ");
  if (answer.kind === "set" && answer.correct.kind === "realset") {
    return `$${setToInequalityLatex(answer.correct, { variable: answer.variable })}$, cioè $S = ${setToLatex(answer.correct, { variable: answer.variable })}$`;
  }
  return valueText(answer, answer.correct);
}

/** Come si risponde, detto senza svelare niente che sullo schermo non si veda già. */
function answerMode(answer: AnswerSpec, asChoice: boolean): string {
  if (asChoice) return "scelta tra le opzioni";
  switch (answer.kind) {
    case "truefalse":
      return "vero o falso";
    case "ordering":
      return "riordino degli elementi";
    case "matrix": {
      const { rows, cols } = matrixSize(answer.correct);
      return `scritta, in una griglia di caselle (righe ${rows}, colonne ${cols})`;
    }
    case "set":
      return `scritta, un insieme di valori di ${answer.variable}`;
    case "number":
      return "scritta, un numero";
    case "expression":
      return "scritta, un'espressione";
    case "limit":
      return "scritta, il valore di un limite";
    case "choice":
      return "scelta tra le opzioni";
  }
}

export interface ExportSettings {
  /** Mostra le opzioni anche ai livelli 1-3, dove Andrea di solito scrive (domande lampo e simulazione lo fanno). */
  readonly preferChoice?: boolean;
  /** L'etichetta al posto del codice (le simulazioni non mostrano i codici). */
  readonly id?: string;
}

/** Un esercizio completo, pronto da scrivere. */
export function exportExercise(generator: GeneratorDefinition, level: Level, seed: number, settings: ExportSettings = {}): ExportedExercise {
  const exercise: Exercise = generateExercise(generator, level, seed);
  const { answer } = exercise;
  const options = shownAsChoice(exercise, settings.preferChoice) ? choiceOptions(exercise) : null;
  const letterOf = new Map<number, string>(options?.map((option, position) => [option.index, letter(position)]) ?? []);
  // Un'opzione si scrive come la vede Andrea: al livello 4 un insieme è fatto di disuguaglianze (docs/controllo, D10-06).
  const shownText = new Map<number, string>(options?.map((option) => [option.index, option.content]) ?? []);
  const start = orderingStart(exercise);
  const items = answer.kind === "ordering" ? start.map((index, position) => ({ lettera: letter(position), testo: `${answer.items[index]?.content ?? ""}${answer.items[index]?.fixed ? " (fisso)" : ""}` })) : [];
  const wrong = answer.kind === "truefalse" || answer.kind === "ordering" ? [] : answer.wrong;
  const base = {
    id: settings.id ?? `${generator.code} · livello ${level} · seme ${seed}`,
    testo: exercise.prompt,
    risposta: answerMode(answer, options !== null),
    opzioni: options?.map((option, position) => ({ lettera: letter(position), testo: option.content })) ?? items,
  };
  const otherwise = (answer.kind === "truefalse" || answer.kind === "ordering") && answer.error ? [{ testo: answer.kind === "truefalse" ? valueText(answer, !answer.correct) : "ogni altro ordine", error: answer.error }] : [];
  return {
    ...base,
    generatore: generator.code,
    livello: level,
    seme: seed,
    titolo: generator.title,
    giusta: correctText(answer),
    letteraGiusta: answer.kind === "ordering" ? answer.items.map((_, index) => letter(start.indexOf(index))).join("") : (letterOf.get(0) ?? null),
    sbagliate: [
      ...wrong.map((item, index) => ({ ...describeError(item.error), ...(item.note ? { spiegazione: item.note } : {}), testo: shownText.get(index + 1) ?? valueText(answer, item.value), lettera: letterOf.get(index + 1) ?? null, ...(item.also ? { ancheErrore: item.also } : {}), ...(item.part ? { abilita: item.part } : {}), ...(item.step ? { passaggio: item.step } : {}) })),
      ...otherwise.map(({ testo, error }) => ({ ...describeError(error), testo, lettera: null })),
    ],
    passaggi: exercise.steps.map((step) => step.text),
    indizi: [...exercise.hints],
  };
}

function describeError(code: string): Pick<ExportedWrong, "errore" | "nome" | "spiegazione"> {
  const entry = findError(code);
  return { errore: code, nome: entry?.name ?? "", spiegazione: entry?.explanation ?? "" };
}

/** Solo quello che si vede prima di rispondere. I campi si elencano uno per uno: un campo nuovo non può sfuggire per sbaglio. */
export function blind({ id, testo, risposta, opzioni }: ExportedExercise): BlindExercise {
  return { id, testo, risposta, opzioni };
}

/** Un esercizio completo come testo. */
export function exerciseToText(exercise: ExportedExercise): string {
  const code = `${exercise.generatore} · livello ${exercise.livello} · seme ${exercise.seme}`;
  // In una simulazione l'etichetta è il numero del quesito: il codice si dice qui, dove non è più un segreto.
  const lines = [blindToText(exercise), "", ...(exercise.id === code ? [] : [`Codice: ${code}`]), `Giusta: ${exercise.letteraGiusta ? `${exercise.letteraGiusta}) ` : ""}${exercise.giusta}`];
  if (exercise.sbagliate.length > 0) lines.push("Sbagliate previste:");
  for (const wrong of exercise.sbagliate) {
    const place = [wrong.passaggio ? `passaggio ${wrong.passaggio}` : "", wrong.abilita ?? ""].filter((part) => part !== "").join(", ");
    lines.push(`  ${wrong.lettera ? `${wrong.lettera}) ` : "- "}${wrong.testo}  ← ${wrong.errore}, ${wrong.nome}${wrong.ancheErrore ? ` + ${wrong.ancheErrore}` : ""}${place ? ` (${place})` : ""}`);
  }
  lines.push("Passaggi:", ...exercise.passaggi.map((step, index) => `  ${index + 1}. ${step.replace(/\n+/g, "\n     ")}`));
  lines.push("Indizi:", ...exercise.indizi.map((hint, index) => `  ${index + 1}. ${hint}`));
  return lines.join("\n");
}

/** Un esercizio alla cieca come testo. */
export function blindToText(exercise: BlindExercise): string {
  return [`### ${exercise.id}`, "", exercise.testo, "", `[Risposta: ${exercise.risposta}]`, ...exercise.opzioni.map((option) => `  ${option.lettera}) ${option.testo}`)].join("\n");
}

/** Le spiegazioni degli errori citati, una volta sola: è il testo che Andrea legge dopo aver sbagliato. */
export function errorsToText(exercises: readonly ExportedExercise[]): string {
  const cited = new Map(exercises.flatMap((exercise) => exercise.sbagliate.map((wrong) => [wrong.errore, wrong] as const)));
  if (cited.size === 0) return "";
  return ["## Spiegazioni degli errori citati", "", ...[...cited.values()].sort((a, b) => a.errore.localeCompare(b.errore)).map((wrong) => `- **${wrong.errore}**, ${wrong.nome}: ${wrong.spiegazione}`)].join("\n");
}

// ───────────────────────────── scelta degli esercizi ─────────────────────────────

/** I generatori dei moduli indicati, nell'ordine del programma. */
export async function loadGenerators(modules: Iterable<ModuleCode>): Promise<GeneratorDefinition[]> {
  const wanted = new Set(modules);
  const contents = await Promise.all(moduleCodes.filter((code) => wanted.has(code)).map((code) => moduleLoaders[code]?.()));
  return contents.flatMap((content) => content?.default.generators ?? []);
}

/**
 * I moduli e i codici chiesti: «V1.M06.A04.g1», «V1.M06.A04», «V1.M06», «V1», oppure un intervallo di
 * moduli «V1.M01-M05». Lancia un errore, in italiano, se un codice non esiste.
 */
export async function selectGenerators(codes: readonly string[]): Promise<GeneratorDefinition[]> {
  const chosen: GeneratorDefinition[] = [];
  for (const code of codes) {
    const range = /^(V\d)\.M(\d{2})-(?:V\d\.)?M(\d{2})$/.exec(code);
    const modules = isModuleCode(code)
      ? [code]
      : isSkillCode(code) || isGeneratorCode(code)
        ? [moduleOf(code)]
        : range
          ? moduleCodes.filter((module) => module.startsWith(`${range[1]}.`) && module.slice(4) >= range[2]! && module.slice(4) <= range[3]!)
          : moduleCodes.filter((module) => module.startsWith(`${code}.`));
    const found = (await loadGenerators(modules)).filter((generator) => !(isSkillCode(code) || isGeneratorCode(code)) || generator.code === code || generator.skill === code);
    if (found.length === 0) throw new Error(`Nessun generatore per «${code}».`);
    chosen.push(...found.filter((generator) => !chosen.includes(generator)));
  }
  return chosen;
}

/** I 25 quesiti della simulazione con questo seme, come in una prova: cinque opzioni, niente codici. */
export async function exportExam(seed: number): Promise<ExportedExercise[]> {
  const generators = await loadGenerators(moduleCodes);
  const find = (code: string): GeneratorDefinition | undefined => generators.find((generator) => generator.code === code);
  return composeExam(seed, { infos: generators, find }).map((pick, index) =>
    exportExercise(find(pick.generator)!, pick.level, pick.seed, { preferChoice: true, id: `Simulazione ${seed}, quesito ${index + 1}` }),
  );
}
