// Migrazioni dei dati: portano un salvataggio vecchio alla versione attuale, un passo alla volta.
// Quando DATA_VERSION sale da n a n+1, qui si aggiunge il passo «n» (e un test con dati della versione n).

import { isGeneratorCode } from "../codici";
import { ATTEMPT_LEVELS, isRecord, isWhole, readAttempt, readCheck, readDay, readLesson, readReview, readSeries } from "./rows";
import {
  DATA_VERSION, defaultSettings, emptyBackup, emptyData, SESSION_MINUTES, TRACKS, type BackupInfo, type ExamQuestion, type ExamSession, type SessionMinutes, type Settings,
  type StoredData, type TodaySession, type TrackId,
} from "./types";

/** I dati sono di una versione più nuova di quella che l'app conosce: non si toccano. */
export class DataVersionError extends Error {
  /** `found`: la versione dei dati, null se il browser non la dice. */
  constructor(readonly found: number | null) {
    super(`I dati salvati sono ${found === null ? "di una versione più nuova" : `della versione ${found}`}: questa app conosce solo fino alla versione ${DATA_VERSION}. Aggiorna l'app prima di continuare.`);
    this.name = "DataVersionError";
  }
}

/** Un passo di migrazione: riceve i dati della versione n e li restituisce nella versione n + 1. */
type Step = (data: Record<string, unknown>) => Record<string, unknown>;

/** I passi, per versione di partenza. */
const STEPS: Readonly<Record<number, Step>> = {
  // 1 → 2: arrivano giorni di studio, ripassi delle flashcard, controlli «Lo so già», impostazioni,
  // stato del backup e sessione di Oggi. I dati vecchi restano come sono.
  1: (data) => ({ ...data, version: 2, days: [], reviews: [], checks: [], settings: defaultSettings(), backup: emptyBackup(), session: null }),
  // 2 → 3: arrivano i tentativi sulle dimostrazioni (contesto «dimostrazione», campo facoltativo
  // `proof`). I tentativi vecchi non ne hanno bisogno: restano come sono.
  2: (data) => ({ ...data, version: 3 }),
  // 3 → 4: arrivano i livelli 4 «TOL» e 5 «sfida». I tentativi vecchi hanno livelli da 1 a 3, che
  // vogliono dire quello che volevano dire prima: restano come sono.
  3: (data) => ({ ...data, version: 4 }),
  // 4 → 5: arrivano la simulazione del TOL in corso e, nei tentativi, il campo facoltativo `exam`. Nei
  // dati vecchi nessuna simulazione è cominciata; i tentativi restano come sono.
  4: (data) => ({ ...data, version: 5, exam: null }),
  // 5 → 6: arriva la serie di esercizi in corso. Nei dati vecchi non ce n'è nessuna; il resto resta com'è.
  5: (data) => ({ ...data, version: 6, series: null }),
};

const list = <T>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);

/** Impostazioni lette da un salvataggio: un campo mancante o strano prende il valore predefinito. */
export function readSettings(value: unknown): Settings {
  const base = defaultSettings();
  if (!isRecord(value)) return base;
  const theme = value["theme"] === "light" || value["theme"] === "dark" || value["theme"] === "system" ? value["theme"] : base.theme;
  const tracks = TRACKS.filter((track) => list<unknown>(value["tracks"]).includes(track));
  const minutes = SESSION_MINUTES.find((m) => m === value["defaultMinutes"]) ?? base.defaultMinutes;
  return { theme, tracks: tracks.length > 0 ? tracks : base.tracks, defaultMinutes: minutes };
}

function readBackup(value: unknown): BackupInfo {
  if (!isRecord(value)) return emptyBackup();
  return {
    lastAt: typeof value["lastAt"] === "string" ? value["lastAt"] : null,
    lessonsAtLast: typeof value["lessonsAtLast"] === "number" ? value["lessonsAtLast"] : 0,
  };
}

function readSession(value: unknown): TodaySession | null {
  if (!isRecord(value) || typeof value["date"] !== "string" || typeof value["startedAt"] !== "string") return null;
  const minutes = SESSION_MINUTES.find((m) => m === value["minutes"]);
  if (minutes === undefined) return null;
  const track = TRACKS.find((t) => t === value["track"]) ?? null;
  return {
    date: value["date"],
    minutes: minutes as SessionMinutes,
    track: track as TrackId | null,
    lesson: typeof value["lesson"] === "string" ? (value["lesson"] as TodaySession["lesson"]) : null,
    phase: typeof value["phase"] === "number" ? Math.min(Math.max(Math.trunc(value["phase"]), 0), 4) : 0,
    doneInPhase: typeof value["doneInPhase"] === "number" ? Math.max(Math.trunc(value["doneInPhase"]), 0) : 0,
    startedAt: value["startedAt"],
  };
}

/** La simulazione in corso: se un pezzo manca o è strano non si può riprendere, e vale «nessuna». */
function readExam(value: unknown): ExamSession | null {
  if (!isRecord(value) || typeof value["id"] !== "string" || typeof value["startedAt"] !== "string" || Number.isNaN(Date.parse(value["startedAt"]))) return null;
  const questions: ExamQuestion[] = [];
  for (const item of list<unknown>(value["questions"])) {
    if (!isRecord(item)) return null;
    const { generator, seed, choice, doubt, millis } = item;
    const level = ATTEMPT_LEVELS.find((known) => known === item["level"]);
    if (typeof generator !== "string" || !isGeneratorCode(generator) || level === undefined || !isWhole(seed)) return null;
    questions.push({
      generator,
      level,
      seed,
      choice: isWhole(choice) ? choice : null,
      doubt: doubt === true,
      millis: typeof millis === "number" && millis > 0 ? millis : 0,
    });
  }
  if (questions.length === 0) return null;
  const current = isWhole(value["current"]) ? Math.min(value["current"], questions.length - 1) : 0;
  return { id: value["id"], startedAt: value["startedAt"], current, questions };
}

/** Gli elenchi che un salvataggio deve avere, secondo la sua versione. */
const expectedLists = (version: number): readonly string[] => (version < 2 ? ["attempts", "lessons"] : ["attempts", "lessons", "days", "reviews", "checks"]);

/** Vero se è un salvataggio intero: numero di versione ed elenchi ci sono tutti (le righe si controllano dopo). */
export function isWholeSave(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  const version = raw["version"];
  return isWhole(version) && version >= 1 && expectedLists(version).every((name) => Array.isArray(raw[name]));
}

/** I dati letti, e quante righe rovinate sono rimaste fuori. */
export interface ReadData {
  readonly data: StoredData;
  readonly dropped: number;
}

/** Legge dati già nella struttura attuale, riga per riga. */
export function readData(raw: Record<string, unknown>): ReadData {
  let dropped = 0;
  const rows = <T>(name: string, read: (value: unknown) => T | null): T[] => {
    const found = list<unknown>(raw[name]);
    const good = found.map(read).filter((row): row is T => row !== null);
    dropped += found.length - good.length;
    return good;
  };
  const data: StoredData = {
    version: DATA_VERSION,
    attempts: rows("attempts", readAttempt),
    lessons: rows("lessons", readLesson),
    days: rows("days", readDay),
    reviews: rows("reviews", readReview),
    checks: rows("checks", readCheck),
    settings: readSettings(raw["settings"]),
    backup: readBackup(raw["backup"]),
    session: readSession(raw["session"]),
    exam: readExam(raw["exam"]),
    series: readSeries(raw["series"]),
  };
  return { data, dropped };
}

/**
 * Porta alla versione attuale dei dati letti da un salvataggio (di qualunque versione passata) e dice
 * quante righe rovinate ha lasciato fuori. Dati assenti o illeggibili danno un salvataggio vuoto; dati di
 * una versione futura lanciano DataVersionError.
 */
export function migrateAndCount(raw: unknown): ReadData {
  if (!isRecord(raw)) return { data: emptyData(), dropped: 0 };
  let data = raw;
  let version = typeof data["version"] === "number" ? data["version"] : 0;
  if (version > DATA_VERSION) throw new DataVersionError(version);
  if (version < 1) return { data: emptyData(), dropped: 0 };
  while (version < DATA_VERSION) {
    const step = STEPS[version];
    if (!step) throw new Error(`Manca la migrazione dei dati dalla versione ${version}.`);
    data = step(data);
    version += 1;
  }
  return readData(data);
}

/** Come `migrateAndCount`, ma solo i dati. */
export const migrateData = (raw: unknown): StoredData => migrateAndCount(raw).data;
