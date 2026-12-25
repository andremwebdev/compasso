// Le righe lette da un salvataggio o da un backup, controllate una per una. Una riga che l'app non
// saprebbe usare (senza identificatore, senza una data che si legge) si lascia fuori; un campo strano in
// una riga buona torna a un valore che non fa danni. Una riga buona passa com'è.

import { isGeneratorCode, isLessonCode, isModuleCode, isSkillCode, isTheoremCode } from "../codici";
import type { Level } from "../esercizi";
import { SESSION_MINUTES, TRACKS, type AttemptContext, type AttemptRecord, type DayRecord, type FlashcardReview, type KnownCheck, type LessonProgress, type ProofMode, type SeriesSession } from "./types";

type Raw = Record<string, unknown>;

export const isRecord = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
/** Un numero intero non negativo. */
export const isWhole = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

const isText = (value: unknown): value is string => typeof value === "string" && value !== "";
/** Una data e ora che si legge (formato ISO). */
const isInstant = (value: unknown): value is string => typeof value === "string" && !Number.isNaN(Date.parse(value));
/** Un giorno scritto AAAA-MM-GG. */
const isDay = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) && isInstant(`${value}T12:00:00Z`);

/** I livelli che un tentativo può avere. */
export const ATTEMPT_LEVELS: readonly Level[] = [1, 2, 3, 4, 5];
const OUTCOMES: readonly unknown[] = ["correct", "wrong", "skipped"] satisfies AttemptRecord["outcome"][];
const CONTEXTS: readonly unknown[] = ["lampo", "lezione", "esercizi", "oggi", "simulazione", "minitest", "controllo", "dimostrazione"] satisfies AttemptContext[];
const PROOF_MODES: readonly unknown[] = ["riordina", "sbagliato", "completa"] satisfies ProofMode[];

/** Per ogni campo di un tentativo: se va bene, e il valore che prende se non va bene. */
const ATTEMPT_FIELDS: readonly { readonly field: keyof AttemptRecord; readonly good: (value: unknown) => boolean; readonly otherwise: unknown }[] = [
  { field: "skill", good: (value) => value === null || (isText(value) && isSkillCode(value)), otherwise: null },
  { field: "generator", good: (value) => value === null || (isText(value) && isGeneratorCode(value)), otherwise: null },
  { field: "seed", good: (value) => value === null || isWhole(value), otherwise: null },
  { field: "level", good: (value) => value === null || ATTEMPT_LEVELS.some((level) => level === value), otherwise: null },
  { field: "lesson", good: (value) => value === null || (isText(value) && isLessonCode(value)), otherwise: null },
  { field: "question", good: (value) => value === null || isWhole(value), otherwise: null },
  { field: "error", good: (value) => value === null || isText(value), otherwise: null },
  { field: "distraction", good: (value) => typeof value === "boolean", otherwise: false },
  { field: "hints", good: (value) => value === 0 || value === 1 || value === 2, otherwise: 0 },
  { field: "millis", good: (value) => typeof value === "number" && Number.isFinite(value) && value >= 0, otherwise: 0 },
  { field: "context", good: (value) => CONTEXTS.includes(value), otherwise: "esercizi" },
];

const isProof = (value: unknown): boolean => isRecord(value) && isText(value["theorem"]) && isTheoremCode(value["theorem"]) && PROOF_MODES.includes(value["mode"]);
const isExamAnswer = (value: unknown): boolean =>
  isRecord(value) && isText(value["id"]) && isWhole(value["question"]) && (value["choice"] === null || isWhole(value["choice"])) && typeof value["doubt"] === "boolean";

export function readAttempt(value: unknown): AttemptRecord | null {
  if (!isRecord(value) || !isText(value["id"]) || !isInstant(value["at"]) || !OUTCOMES.includes(value["outcome"])) return null;
  const row: Raw = { ...value };
  for (const { field, good, otherwise } of ATTEMPT_FIELDS) if (!good(row[field])) row[field] = otherwise;
  if ("proof" in row && !isProof(row["proof"])) delete row["proof"];
  if ("exam" in row && !isExamAnswer(row["exam"])) delete row["exam"];
  // Sicuro: ogni campo di AttemptRecord è stato controllato o rimesso a posto qui sopra.
  return row as unknown as AttemptRecord;
}

/** Una lezione con il suo codice non si perde mai: le date rovinate si aggiustano con quelle buone. */
export function readLesson(value: unknown): LessonProgress | null {
  if (!isRecord(value)) return null;
  const { code, reached, completed, startedAt, updatedAt, completedAt } = value;
  if (!isText(code) || !isLessonCode(code)) return null;
  const known = [updatedAt, completedAt, startedAt].find(isInstant) ?? new Date(0).toISOString();
  const done = completed === true;
  return {
    code,
    reached: isWhole(reached) ? reached : 1,
    completed: done,
    startedAt: isInstant(startedAt) ? startedAt : known,
    updatedAt: isInstant(updatedAt) ? updatedAt : known,
    completedAt: isInstant(completedAt) ? completedAt : done ? known : null,
  };
}

/** La serie in corso: se un pezzo manca o è strano non si può riprendere, e vale «nessuna». */
export function readSeries(value: unknown): SeriesSession | null {
  if (!isRecord(value) || !isText(value["id"]) || !isInstant(value["startedAt"]) || !isRecord(value["plan"])) return null;
  const { plan, index, seed } = value;
  const level = ATTEMPT_LEVELS.find((known) => known === value["level"]);
  const items = Array.isArray(plan["items"]) ? plan["items"] : [];
  const goodItem = (item: unknown): boolean => isRecord(item) && isText(item["generator"]) && isGeneratorCode(item["generator"]) && (item["level"] === "auto" || ATTEMPT_LEVELS.some((known) => known === item["level"]));
  if (level === undefined || !isWhole(index) || !isWhole(seed) || items.length === 0 || !items.every(goodItem) || !isText(plan["title"]) || !CONTEXTS.includes(plan["context"])) return null;
  const goodResult = (result: unknown): boolean =>
    isRecord(result) && isText(result["generator"]) && isGeneratorCode(result["generator"]) && isText(result["skill"]) && isSkillCode(result["skill"]) && ATTEMPT_LEVELS.some((known) => known === result["level"]) && OUTCOMES.includes(result["outcome"]);
  const results = Array.isArray(value["results"]) ? value["results"].filter(goodResult) : [];
  const { lesson, check } = plan;
  return {
    id: value["id"],
    startedAt: value["startedAt"],
    plan: {
      title: plan["title"],
      // Sicuro: ogni esercizio e ogni esito è stato controllato qui sopra.
      items: items as SeriesSession["plan"]["items"],
      endless: plan["endless"] === true,
      context: plan["context"] as AttemptContext,
      lesson: isText(lesson) && isLessonCode(lesson) ? lesson : null,
      check: isText(check) && isModuleCode(check) ? check : null,
    },
    index,
    level,
    seed,
    answered: value["answered"] === true,
    results: results as SeriesSession["results"],
  };
}

export function readDay(value: unknown): DayRecord | null {
  if (!isRecord(value) || !isDay(value["date"])) return null;
  return {
    date: value["date"],
    minutes: SESSION_MINUTES.find((minutes) => minutes === value["minutes"]) ?? 20,
    track: TRACKS.find((track) => track === value["track"]) ?? null,
    completedAt: isInstant(value["completedAt"]) ? value["completedAt"] : `${value["date"]}T12:00:00.000Z`,
  };
}

export function readReview(value: unknown): FlashcardReview | null {
  if (!isRecord(value)) return null;
  const { id, at, card, grade } = value;
  if (!isText(id) || !isInstant(at) || !isText(card) || (grade !== 0 && grade !== 1 && grade !== 2)) return null;
  return { id, at, card, grade };
}

export function readCheck(value: unknown): KnownCheck | null {
  if (!isRecord(value)) return null;
  const { id, at, module, passed, skills, failed } = value;
  if (!isText(id) || !isInstant(at) || !isText(module) || !isModuleCode(module) || typeof passed !== "boolean" || !Array.isArray(skills)) return null;
  const codes = (list: unknown): KnownCheck["skills"] => (Array.isArray(list) ? list : []).filter((code: unknown) => isText(code) && isSkillCode(code));
  return { id, at, module, passed, skills: codes(skills), failed: codes(failed) };
}
