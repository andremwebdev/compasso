// Il programma visto dall'app: quali lezioni sono scritte, a che punto è ognuna, quali moduli sono
// segnati «Lo so già», quali prerequisiti mancano, qual è la prossima lezione di un binario, che cosa si
// può proporre (solo quello che è stato spiegato) e che cosa è da ripassare oggi.

import type { LessonCode, ModuleCode, SkillCode } from "../codici";
import { lessonCodes, lessonInfo } from "../contenuti";
import { findPlannedLesson, lessonsOfVolume, moduleOfLesson, skillsOfModule, type PlannedLesson } from "../contenuti/programma";
import { addDays, aggregateLevel, dateOf, dueSkills, lateness, masteryOf, weakestErrors, type MasteryLevel, type SkillMastery, type TrackId } from "../dati";
import { isErrorCode, type ErrorCode } from "../errori";
import { generatorInfos as generators, type GeneratorInfo } from "../generatori";
import { attempts, checks, lessonProgress, masteries } from "./state";

/** Lo stato di una lezione nella navigazione di Teoria. */
export type LessonState = "da iniziare" | "in corso" | "completata" | "in arrivo";

const written = new Set<string>(lessonCodes);

/** Vero se la lezione è scritta (e quindi si può aprire). */
export const isWritten = (code: string): code is LessonCode => written.has(code);

/** Vero se la lezione è cominciata e non finita: è stato toccato almeno il primo «Continua». Averla solo aperta non conta. */
function isStarted(code: LessonCode): boolean {
  const progress = lessonProgress.value[code];
  return progress !== undefined && !progress.completed && progress.reached > 1;
}

/** A che punto è una lezione. */
export function lessonState(code: LessonCode): LessonState {
  if (!isWritten(code)) return "in arrivo";
  if (lessonProgress.value[code]?.completed) return "completata";
  return isStarted(code) ? "in corso" : "da iniziare";
}

/** I moduli con un controllo «Lo so già» superato. */
export function knownModules(): ReadonlySet<ModuleCode> {
  return new Set(checks.value.filter((check) => check.passed).map((check) => check.module));
}

/** Vero se la lezione è completata o il suo modulo è segnato «Lo so già». */
export function lessonCovered(code: LessonCode, known: ReadonlySet<ModuleCode> = knownModules()): boolean {
  if (lessonProgress.value[code]?.completed) return true;
  const module = moduleOfLesson(code);
  return module !== undefined && known.has(module.code);
}

/** I prerequisiti di una lezione: quelli della scaletta più quelli dell'intestazione del file. */
export function prerequisitesOf(code: LessonCode): LessonCode[] {
  const planned = findPlannedLesson(code)?.prerequisites ?? [];
  const declared = lessonInfo(code)?.prerequisites ?? [];
  return [...new Set([...planned, ...declared])];
}

/** I prerequisiti diretti non ancora fatti (né completati né coperti da «Lo so già»). */
export function missingPrerequisites(code: LessonCode): LessonCode[] {
  const known = knownModules();
  return prerequisitesOf(code).filter((prerequisite) => !lessonCovered(prerequisite, known));
}

/** Il titolo di una lezione, scritta o prevista. */
export const lessonTitle = (code: LessonCode): string => lessonInfo(code)?.title ?? findPlannedLesson(code)?.title ?? code;

/** I generatori delle abilità di un modulo, nell'ordine delle abilità. */
export function generatorsOfModule(code: ModuleCode): GeneratorInfo[] {
  const skills = skillsOfModule(code);
  return generators.filter((generator) => skills.includes(generator.skill)).sort((a, b) => skills.indexOf(a.skill) - skills.indexOf(b.skill));
}

/** I generatori delle abilità di una lezione prevista. */
export function generatorsOfLesson(lesson: PlannedLesson): GeneratorInfo[] {
  const skills = lesson.skills.map((skill) => skill.code);
  return generators.filter((generator) => skills.includes(generator.skill));
}

/**
 * Quello che l'app può proporre da sola, in tutte le fasi di Oggi e con «Allenati su questo»: solo le abilità spiegate,
 * cioè con la lezione completata o coperta da «Lo so già» (specifica, sezione 4). Un esercizio su una cosa mai spiegata si
 * sbaglia perché non si sa, e riempie di altri errori il diario e il ripasso. Quello che Andrea sceglie di persona non passa da qui.
 */
export function studiedGenerators(pool: readonly GeneratorInfo[]): GeneratorInfo[] {
  const known = knownModules();
  return pool.filter((generator) => lessonCovered(generator.lesson, known));
}

/**
 * Il ripasso misto con la difficoltà automatica: i moduli li sceglie Andrea, quindi le abilità di base entrano tutte;
 * un esercizio composto aspetta la sua lezione (docs/COMPOSTI.md, sezioni 5 e 6).
 */
export function eligibleGenerators(pool: readonly GeneratorInfo[]): GeneratorInfo[] {
  const known = knownModules();
  return pool.filter((generator) => generator.parts === undefined || lessonCovered(generator.lesson, known));
}

/** Il primo generatore di un'abilità (di norma l'unico). */
export const generatorOfSkill = (skill: SkillCode): GeneratorInfo | undefined => generators.find((generator) => generator.skill === skill);

/**
 * Le abilità da ripassare in un giorno, dalla più in ritardo: quelle spiegate e in scadenza. Le abilità di una lezione finita
 * senza fare gli esercizi non hanno ancora una scadenza: entrano dal giorno dopo, altrimenti non tornerebbero mai.
 */
export function dueGenerators(date: string): GeneratorInfo[] {
  const touched = masteries.value;
  const due = dueSkills(touched, date).flatMap((mastery) => {
    const generator = generatorOfSkill(mastery.skill);
    return generator ? [{ generator, late: lateness(mastery.lastDate ?? date, mastery.due ?? date, date) }] : [];
  });
  for (const generator of generators) {
    const finished = lessonProgress.value[generator.lesson]?.completedAt;
    if (!finished || touched.has(generator.skill)) continue;
    const last = dateOf(finished);
    if (last < date) due.push({ generator, late: lateness(last, addDays(last, 1), date) });
  }
  return studiedGenerators(due.sort((a, b) => b.late - a.late).map((item) => item.generator));
}

/** Gli errori di concetto del diario su cui ci si può allenare, dal più frequente: possibili in almeno un'abilità già spiegata. */
export function trainableErrors(limit: number): { readonly code: ErrorCode; readonly pool: readonly GeneratorInfo[] }[] {
  return weakestErrors(attempts.value, new Date(), Infinity)
    .filter(isErrorCode)
    .map((code) => ({ code, pool: studiedGenerators(generators.filter((generator) => generator.errors.includes(code))) }))
    .filter(({ pool }) => pool.length > 0)
    .slice(0, limit);
}

/** La lezione da riprendere in un binario: cominciata, non finita e con i prerequisiti fatti. Una lezione letta in anticipo aspetta il suo turno. */
export const lessonToResume = (track: TrackId): LessonCode | null =>
  lessonsOfVolume(track).find((lesson) => isWritten(lesson.code) && !lessonCovered(lesson.code) && isStarted(lesson.code) && missingPrerequisites(lesson.code).length === 0)?.code ?? null;

/**
 * La prossima lezione di un binario: prima quella da riprendere, poi la prima scritta e non ancora fatta.
 * Le lezioni dei moduli segnati «Lo so già» si saltano; quelle non scritte pure.
 */
export function nextLessonOfTrack(track: TrackId): LessonCode | null {
  const known = knownModules();
  return lessonToResume(track) ?? lessonsOfVolume(track).find((lesson) => isWritten(lesson.code) && !lessonCovered(lesson.code, known))?.code ?? null;
}

/** Il livello di padronanza aggregato di un gruppo di abilità. */
export function groupLevel(skills: readonly SkillCode[], map: ReadonlyMap<SkillCode, SkillMastery>): MasteryLevel {
  return aggregateLevel(skills.map((skill) => masteryOf(map, skill)));
}
