// Il magazzino dei dati: registro dei tentativi, progressi delle lezioni, giorni di studio, ripassi,
// controlli «Lo so già», impostazioni, stato del backup e sessione di Oggi.
// Due realizzazioni con la stessa interfaccia: IndexedDB (quella normale) e un ripiego che tiene
// tutto in un solo valore JSON (localStorage, oppure solo memoria se nemmeno quello è disponibile).
// openStore() sceglie la prima che funziona.

import { mergeData, mergeLesson } from "./backup";
import { DataVersionError, migrateData, readData } from "./migrate";
import { readAttempt, readLesson } from "./rows";
import {
  DATA_VERSION, examRowId, type AttemptRecord, type BackupInfo, type DayRecord, type ExamSession, type FlashcardReview, type KnownCheck, type LessonProgress, type Settings,
  type SeriesSession, type StoredData, type TodaySession,
} from "./types";

export interface DataStore {
  /** Dove finiscono i dati: serve a dirlo ad Andrea nella sezione «Tu». */
  readonly kind: "indexeddb" | "localstorage" | "memory";
  /** La versione dei dati salvati. */
  readonly version: number;
  /** Vero se è un ripiego provvisorio: i progressi stanno nell'archivio, che adesso non si apre. */
  readonly temporary: boolean;
  addAttempt(attempt: AttemptRecord): Promise<void>;
  /** Cambia l'etichetta «distrazione» di un tentativo già registrato. */
  setDistraction(id: string, distraction: boolean): Promise<void>;
  attempts(): Promise<AttemptRecord[]>;
  /**
   * Salva il punto raggiunto in una lezione. Se nell'archivio ce n'è uno più avanti (la stessa lezione in
   * un'altra scheda) resta quello; restituisce quello che è rimasto.
   */
  saveLessonProgress(progress: LessonProgress): Promise<LessonProgress>;
  lessonProgress(): Promise<LessonProgress[]>;
  addDay(day: DayRecord): Promise<void>;
  addReview(review: FlashcardReview): Promise<void>;
  addCheck(check: KnownCheck): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  saveBackup(info: BackupInfo): Promise<void>;
  /** La sessione di Oggi in corso; null la cancella. */
  saveSession(session: TodaySession | null): Promise<void>;
  /**
   * La simulazione del TOL in corso; null la cancella. Restituisce falso, senza scrivere, se quella prova
   * è già stata consegnata (in un'altra scheda).
   */
  saveExam(exam: ExamSession | null): Promise<boolean>;
  /**
   * Consegna una prova: le sue righe entrano nel registro, e la prova non è più in corso. Tutto insieme.
   * Una riga che c'è già resta com'è: una prova consegnata non si cambia più. Restituisce le righe rimaste.
   */
  handInExam(rows: readonly AttemptRecord[]): Promise<AttemptRecord[]>;
  /** La serie di esercizi in corso; null la cancella. */
  saveSeries(series: SeriesSession | null): Promise<void>;
  /** Tutti i dati in una forma sola (per il backup, per l'avvio e per i test). */
  exportData(): Promise<StoredData>;
  /** Sostituisce tutti i dati (importazione e unione di un backup). */
  replaceAll(data: StoredData): Promise<void>;
}

/** I magazzini di IndexedDB che contengono elenchi, con la chiave di ogni elemento. */
const LIST_STORES = ["attempts", "lessons", "days", "reviews", "checks"] as const;

const DB_NAME = "compasso";
const STORAGE_KEY = "compasso.dati";

// ───────────────────────────── IndexedDB ─────────────────────────────

/** Oltre questo tempo un'operazione vale come non riuscita: su iPhone un archivio può non rispondere più, senza errori. */
const WAIT_MILLIS = 10_000;
/** Sostituire tutto (importazione, unione) con un registro di anni dura di più. */
const WAIT_ALL_MILLIS = 60_000;

/** L'archivio non ha risposto in tempo. */
export class StoreTimeoutError extends Error {
  constructor() {
    super("L'archivio dei dati non risponde.");
    this.name = "StoreTimeoutError";
  }
}

/** Errori che riaprire l'archivio non risolve: spazio finito, riga che non si può scrivere. */
const LASTING_ERRORS: ReadonlySet<string> = new Set(["QuotaExceededError", "DataError", "DataCloneError", "ConstraintError", "DataVersionError"]);
const isLasting = (error: unknown): boolean => LASTING_ERRORS.has((error as { name?: string } | null)?.name ?? "");

/** I tentativi in ordine di data. */
const byDate = (attempts: readonly AttemptRecord[]): AttemptRecord[] => [...attempts].sort((a, b) => a.at.localeCompare(b.at));

/** Crea o aggiorna la struttura della base di dati, dalla versione `from` a DATA_VERSION. */
function upgrade(db: IDBDatabase, from: number): void {
  if (from < 1) {
    // Versione 1: un magazzino per i tentativi (con indice per data) e uno per le lezioni.
    db.createObjectStore("attempts", { keyPath: "id" }).createIndex("at", "at");
    db.createObjectStore("lessons", { keyPath: "code" });
  }
  if (from < 2) {
    // Versione 2: giorni di studio, ripassi delle flashcard, controlli «Lo so già» e un magazzino
    // «meta» per i valori singoli (impostazioni, backup, sessione di Oggi).
    db.createObjectStore("days", { keyPath: "date" });
    db.createObjectStore("reviews", { keyPath: "id" });
    db.createObjectStore("checks", { keyPath: "id" });
    db.createObjectStore("meta", { keyPath: "key" });
  }
  // Versione 3: nessun magazzino nuovo (i tentativi sulle dimostrazioni stanno con gli altri).
  // Versione 4: nessun magazzino nuovo (cambia solo il livello dei tentativi, che arriva a 5).
  // Versione 5: nessun magazzino nuovo (la simulazione in corso è un valore singolo di «meta»).
  // Versione 6: nessun magazzino nuovo (la serie di esercizi in corso è un valore singolo di «meta»).
  // Le versioni successive aggiungono qui i loro passi: if (from < 7) { … }
}

/** Apre la base di dati. Rifiuta se il browser non la offre, se è bloccata, se non risponde o se i dati sono di una versione futura. */
function openDatabase(factory: IDBFactory, name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(name, DATA_VERSION);
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      reject(new StoreTimeoutError());
    }, WAIT_MILLIS);
    request.onupgradeneeded = (event) => upgrade(request.result, event.oldVersion);
    request.onblocked = () => {
      clearTimeout(timer);
      reject(new Error("La base di dati è aperta in un'altra scheda con una versione vecchia."));
    };
    request.onerror = () => {
      clearTimeout(timer);
      // VersionError: la base di dati esiste già con un numero di versione più alto.
      const error = request.error;
      reject(error?.name === "VersionError" ? new DataVersionError(null) : (error ?? new Error("IndexedDB non disponibile.")));
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      // Arrivata tardi: chi l'aspettava ha già rinunciato.
      if (late) request.result.close();
      else resolve(request.result);
    };
  });
}

/**
 * Esegue `work` in una transazione e aspetta che sia finita: solo allora i dati sono davvero salvati.
 * Con il disco pieno la singola richiesta risponde sì e la transazione fallisce subito dopo. Un errore
 * a metà annulla tutto quello che la transazione aveva già fatto. `give` consegna il risultato.
 */
function transact<T>(db: IDBDatabase, stores: readonly string[], mode: IDBTransactionMode, wait: number, work: (tx: IDBTransaction, give: (value: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    // Su un collegamento chiuso questa riga lancia: dentro la promessa diventa un rifiuto.
    const tx = db.transaction([...stores], mode);
    let result = undefined as T;
    const timer = setTimeout(() => reject(new StoreTimeoutError()), wait);
    const fail = (error: unknown): void => {
      clearTimeout(timer);
      reject(error ?? new Error("Operazione sui dati non riuscita."));
    };
    tx.oncomplete = () => {
      clearTimeout(timer);
      resolve(result);
    };
    tx.onabort = () => fail(tx.error);
    try {
      work(tx, (value) => {
        result = value;
      });
    } catch (error) {
      try {
        tx.abort();
      } catch {
        // Già annullata.
      }
      fail(error);
    }
  });
}

/** Apre il magazzino su IndexedDB. Se il telefono chiude il collegamento (iOS lo fa con le app rimaste in secondo piano), si riapre da solo. */
export async function openIndexedDbStore(factory: IDBFactory, name = DB_NAME): Promise<DataStore> {
  let connection: Promise<IDBDatabase> | null = null;
  const connect = (): Promise<IDBDatabase> => {
    if (connection) return connection;
    const opening = openDatabase(factory, name);
    connection = opening;
    const forget = (): void => {
      if (connection === opening) connection = null;
    };
    opening.then((db) => {
      // Un'altra scheda ha una versione più nuova dell'app: le si lascia il posto.
      db.onversionchange = () => {
        db.close();
        forget();
      };
      db.onclose = forget;
    }, forget);
    return opening;
  };

  /**
   * Una transazione; se il collegamento non funziona più, lo riapre e ritenta una volta. Le scritture
   * dicono «metti questa riga»: farle due volte dà lo stesso risultato.
   */
  const run = async <T>(stores: readonly string[], mode: IDBTransactionMode, work: (tx: IDBTransaction, give: (value: T) => void) => void, wait = WAIT_MILLIS): Promise<T> => {
    const opened = connect();
    try {
      return await transact(await opened, stores, mode, wait, work);
    } catch (error) {
      if (isLasting(error)) throw error;
      if (connection === opened) connection = null;
      opened.then((db) => db.close()).catch(() => undefined);
      return transact(await connect(), stores, mode, wait, work);
    }
  };

  const version = (await connect()).version;
  /** Tutto l'archivio in una transazione sola: quello che si legge è dello stesso momento. Le righe rovinate restano fuori. */
  const exportData = async (): Promise<StoredData> => {
    const stores = [...LIST_STORES, "meta"];
    const parts = await run<Record<string, unknown>>(stores, "readonly", (tx, give) => {
      const found: Record<string, unknown> = {};
      for (const store of LIST_STORES) {
        const request = tx.objectStore(store).getAll();
        request.onsuccess = () => void (found[store] = request.result);
      }
      const meta = tx.objectStore("meta").getAll() as IDBRequest<{ key: string; value: unknown }[]>;
      meta.onsuccess = () => {
        for (const { key, value } of meta.result) found[key] = value;
      };
      give(found);
    });
    const { data } = readData(parts);
    return { ...data, attempts: byDate(data.attempts) };
  };
  const write = (store: string, value: unknown): Promise<void> => run<void>([store], "readwrite", (tx) => void tx.objectStore(store).put(value));
  const setMeta = (key: string, value: unknown): Promise<void> => write("meta", { key, value });

  return {
    kind: "indexeddb",
    version,
    temporary: false,
    addAttempt: (attempt) => write("attempts", attempt),
    setDistraction: (id, distraction) =>
      run<void>(["attempts"], "readwrite", (tx) => {
        const store = tx.objectStore("attempts");
        const request = store.get(id) as IDBRequest<AttemptRecord | undefined>;
        request.onsuccess = () => {
          if (request.result) store.put({ ...request.result, distraction });
        };
      }),
    attempts: async () => [...(await exportData()).attempts],
    saveLessonProgress: (progress) =>
      run<LessonProgress>(["lessons"], "readwrite", (tx, give) => {
        const store = tx.objectStore("lessons");
        const request = store.get(progress.code);
        request.onsuccess = () => {
          const before = readLesson(request.result);
          const kept = before ? mergeLesson(before, progress) : progress;
          store.put(kept);
          give(kept);
        };
      }),
    lessonProgress: async () => [...(await exportData()).lessons],
    addDay: (day) => write("days", day),
    addReview: (review) => write("reviews", review),
    addCheck: (check) => write("checks", check),
    saveSettings: (settings) => setMeta("settings", settings),
    saveBackup: (info) => setMeta("backup", info),
    saveSession: (session) => setMeta("session", session),
    saveSeries: (series) => setMeta("series", series),
    saveExam: (exam) =>
      run<boolean>(["attempts", "meta"], "readwrite", (tx, give) => {
        const put = (): void => {
          tx.objectStore("meta").put({ key: "exam", value: exam });
          give(true);
        };
        if (!exam) return put();
        // L'ultima riga c'è solo se la consegna è completa.
        const last = tx.objectStore("attempts").count(examRowId(exam.id, exam.questions.length));
        last.onsuccess = () => (last.result > 0 ? give(false) : put());
      }),
    handInExam: (rows) =>
      run<AttemptRecord[]>(["attempts", "meta"], "readwrite", (tx, give) => {
        const store = tx.objectStore("attempts");
        const kept = [...rows];
        rows.forEach((row, index) => {
          const request = store.get(row.id);
          request.onsuccess = () => {
            const before = readAttempt(request.result);
            if (before) kept[index] = before;
            else store.put(row);
          };
        });
        tx.objectStore("meta").put({ key: "exam", value: null });
        give(kept);
      }),
    exportData,
    replaceAll: (data) =>
      // Una sola transazione: o si sostituisce tutto, o niente.
      run<void>([...LIST_STORES, "meta"], "readwrite", (tx) => {
        for (const store of LIST_STORES) {
          tx.objectStore(store).clear();
          for (const item of data[store]) tx.objectStore(store).put(item);
        }
        const meta = tx.objectStore("meta");
        for (const key of ["settings", "backup", "session", "exam", "series"] as const) meta.put({ key, value: data[key] });
      }, WAIT_ALL_MILLIS),
  };
}

// ───────────────────────────── ripiego: un solo valore JSON ─────────────────────────────

/** Quello che serve del localStorage (così nei test se ne può passare uno finto). */
export interface TextStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/**
 * Magazzino che tiene tutto in memoria e, se c'è, lo ricopia in un TextStorage a ogni modifica.
 * Lancia DataVersionError se i dati salvati sono di una versione futura.
 */
export function openJsonStore(storage: TextStorage | null, key = STORAGE_KEY, temporary = false): DataStore {
  let text = readText(storage, key);
  let data: StoredData = migrateData(readJson(storage, key));
  /** I dati di adesso: se un'altra scheda ha scritto nel frattempo, si rileggono. */
  const current = (): StoredData => {
    const written = readText(storage, key);
    if (written !== null && written !== text) {
      data = migrateData(readJson(storage, key));
      text = written;
    }
    return data;
  };
  /** Cambia i dati e li ricopia. Con lo spazio finito o la scrittura vietata lancia, dopo aver tenuto i dati in memoria: chi chiama lo dice ad Andrea. */
  const save = (change: (now: StoredData) => StoredData): void => {
    data = change(current());
    if (!storage) return;
    const next = JSON.stringify(data);
    storage.setItem(key, next);
    text = next;
  };
  const byKey = <T>(items: readonly T[], item: T, key: (value: T) => string): T[] => [...items.filter((other) => key(other) !== key(item)), item];
  return {
    kind: storage ? "localstorage" : "memory",
    version: data.version,
    temporary,
    addAttempt: async (attempt) => save((now) => ({ ...now, attempts: byKey(now.attempts, attempt, (item) => item.id) })),
    setDistraction: async (id, distraction) => save((now) => ({ ...now, attempts: now.attempts.map((item) => (item.id === id ? { ...item, distraction } : item)) })),
    attempts: async () => byDate(current().attempts),
    saveLessonProgress: async (progress) => {
      let kept = progress;
      save((now) => {
        const before = now.lessons.find((item) => item.code === progress.code);
        kept = before ? mergeLesson(before, progress) : progress;
        return { ...now, lessons: byKey(now.lessons, kept, (item) => item.code) };
      });
      return kept;
    },
    lessonProgress: async () => [...current().lessons],
    addDay: async (day) => save((now) => ({ ...now, days: byKey(now.days, day, (item) => item.date) })),
    addReview: async (review) => save((now) => ({ ...now, reviews: byKey(now.reviews, review, (item) => item.id) })),
    addCheck: async (check) => save((now) => ({ ...now, checks: byKey(now.checks, check, (item) => item.id) })),
    saveSettings: async (settings) => save((now) => ({ ...now, settings })),
    saveBackup: async (backup) => save((now) => ({ ...now, backup })),
    saveSession: async (session) => save((now) => ({ ...now, session })),
    saveSeries: async (series) => save((now) => ({ ...now, series })),
    saveExam: async (exam) => {
      if (exam && current().attempts.some((item) => item.id === examRowId(exam.id, exam.questions.length))) return false;
      save((now) => ({ ...now, exam }));
      return true;
    },
    handInExam: async (rows) => {
      const known = new Map(current().attempts.map((item) => [item.id, item]));
      const kept = rows.map((row) => known.get(row.id) ?? row);
      save((now) => ({ ...now, exam: null, attempts: [...now.attempts, ...kept.filter((row) => !known.has(row.id))] }));
      return kept;
    },
    exportData: async () => ({ ...current(), attempts: byDate(current().attempts) }),
    replaceAll: async (next) => save(() => ({ ...next, version: DATA_VERSION })),
  };
}

function readText(storage: TextStorage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function readJson(storage: TextStorage | null, key: string): unknown {
  const text = readText(storage, key);
  try {
    return text ? (JSON.parse(text) as unknown) : null;
  } catch {
    return null;
  }
}

// ───────────────────────────── scelta ─────────────────────────────

/** Nel localStorage: su questo dispositivo IndexedDB si è già aperto, quindi i progressi stanno lì. */
const ARCHIVE_KEY = "compasso.archivio";
/** Le attese prima di riprovare ad aprire: un guasto di passaggio di solito dura meno. */
const RETRY_PAUSES = [100, 400, 1000] as const;

export interface StoreEnvironment {
  readonly indexedDB?: IDBFactory | undefined;
  readonly localStorage?: TextStorage | undefined;
  /** Come si aspetta tra un tentativo e l'altro (le prove automatiche non aspettano). */
  readonly pause?: (millis: number) => Promise<void>;
}

const pauseFor = (millis: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, millis));

/**
 * Apre il magazzino dei dati: IndexedDB se funziona, altrimenti localStorage, altrimenti solo memoria.
 * Se IndexedDB qui ha già funzionato e adesso non si apre, il ripiego è provvisorio (`temporary`): chi
 * chiama lo dice ad Andrea, e alla prima apertura riuscita quello che ci è finito si unisce ai progressi.
 * Se i dati sono di una versione futura l'errore passa a chi chiama: non si deve scrivere sopra.
 */
export async function openStore(env: StoreEnvironment = {}): Promise<DataStore> {
  const { indexedDB, localStorage = null, pause = pauseFor } = env;
  if (!indexedDB) return openJsonStore(localStorage);
  for (const wait of [0, ...RETRY_PAUSES]) {
    if (wait > 0) await pause(wait);
    try {
      const store = await openIndexedDbStore(indexedDB);
      rememberArchive(localStorage);
      await joinFallback(store, localStorage);
      return store;
    } catch (error) {
      if (error instanceof DataVersionError) throw error;
      // Un guasto di passaggio, oppure un browser che IndexedDB non la dà (file aperto con doppio clic, navigazione privata).
    }
  }
  return openJsonStore(localStorage, STORAGE_KEY, readText(localStorage, ARCHIVE_KEY) !== null);
}

function rememberArchive(storage: TextStorage | null): void {
  try {
    storage?.setItem(ARCHIVE_KEY, "indexeddb");
  } catch {
    // Spazio finito: resta il segno di prima, se c'era.
  }
}

/** I progressi finiti nel ripiego mentre l'archivio non si apriva entrano nell'archivio; poi il ripiego si svuota. */
async function joinFallback(store: DataStore, storage: TextStorage | null): Promise<void> {
  const saved = readJson(storage, STORAGE_KEY);
  if (saved === null) return;
  try {
    await store.replaceAll(mergeData(await store.exportData(), migrateData(saved)));
    storage?.removeItem?.(STORAGE_KEY);
  } catch {
    // Non è riuscita (spazio finito): il ripiego resta dov'è e si riprova alla prossima apertura.
  }
}
