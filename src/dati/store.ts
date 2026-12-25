// Il magazzino dei dati: registro dei tentativi, progressi delle lezioni, giorni di studio, ripassi,
// controlli «Lo so già», impostazioni, stato del backup e sessione di Oggi.
// Due realizzazioni con la stessa interfaccia: IndexedDB (quella normale) e un ripiego che tiene
// tutto in un solo valore JSON (localStorage, oppure solo memoria se nemmeno quello è disponibile).
// openStore() sceglie la prima che funziona.

import { mergeData } from "./backup";
import { DataVersionError, migrateData, readStoredParts } from "./migrate";
import {
  DATA_VERSION, type AttemptRecord, type BackupInfo, type DayRecord, type ExamSession, type FlashcardReview, type KnownCheck, type LessonProgress, type Settings,
  type StoredData, type TodaySession,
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
  saveLessonProgress(progress: LessonProgress): Promise<void>;
  lessonProgress(): Promise<LessonProgress[]>;
  addDay(day: DayRecord): Promise<void>;
  addReview(review: FlashcardReview): Promise<void>;
  addCheck(check: KnownCheck): Promise<void>;
  saveSettings(settings: Settings): Promise<void>;
  saveBackup(info: BackupInfo): Promise<void>;
  /** La sessione di Oggi in corso; null la cancella. */
  saveSession(session: TodaySession | null): Promise<void>;
  /** La simulazione del TOL in corso; null la cancella. */
  saveExam(exam: ExamSession | null): Promise<void>;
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
  // Le versioni successive aggiungono qui i loro passi: if (from < 6) { … }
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
      reject(error?.name === "VersionError" ? new DataVersionError(Number.NaN) : (error ?? new Error("IndexedDB non disponibile.")));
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
  const readAll = <T>(store: string): Promise<T[]> =>
    run<T[]>([store], "readonly", (tx, give) => {
      const request = tx.objectStore(store).getAll() as IDBRequest<T[]>;
      request.onsuccess = () => give(request.result);
    });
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
    attempts: async () => (await readAll<AttemptRecord>("attempts")).sort((a, b) => a.at.localeCompare(b.at)),
    saveLessonProgress: (progress) => write("lessons", progress),
    lessonProgress: () => readAll<LessonProgress>("lessons"),
    addDay: (day) => write("days", day),
    addReview: (review) => write("reviews", review),
    addCheck: (check) => write("checks", check),
    saveSettings: (settings) => setMeta("settings", settings),
    saveBackup: (info) => setMeta("backup", info),
    saveSession: (session) => setMeta("session", session),
    saveExam: (exam) => setMeta("exam", exam),
    exportData: async () => {
      // Una transazione sola: tutto quello che si legge è dello stesso momento.
      const parts = await run<Map<string, unknown[]>>([...LIST_STORES, "meta"], "readonly", (tx, give) => {
        const found = new Map<string, unknown[]>();
        for (const store of [...LIST_STORES, "meta"]) {
          const request = tx.objectStore(store).getAll() as IDBRequest<unknown[]>;
          request.onsuccess = () => found.set(store, request.result);
        }
        give(found);
      });
      const items = <T>(store: string): T[] => (parts.get(store) ?? []) as T[];
      const meta = (key: string): unknown => items<{ key: string; value: unknown }>("meta").find((item) => item.key === key)?.value;
      return {
        version,
        attempts: items<AttemptRecord>("attempts").sort((a, b) => a.at.localeCompare(b.at)),
        lessons: items<LessonProgress>("lessons"),
        days: items<DayRecord>("days"),
        reviews: items<FlashcardReview>("reviews"),
        checks: items<KnownCheck>("checks"),
        settings: readStoredParts.settings(meta("settings")),
        backup: readStoredParts.backup(meta("backup")),
        session: readStoredParts.session(meta("session")),
        exam: readStoredParts.exam(meta("exam")),
      };
    },
    replaceAll: (data) =>
      // Una sola transazione: o si sostituisce tutto, o niente.
      run<void>([...LIST_STORES, "meta"], "readwrite", (tx) => {
        for (const store of LIST_STORES) {
          tx.objectStore(store).clear();
          for (const item of data[store]) tx.objectStore(store).put(item);
        }
        const meta = tx.objectStore("meta");
        for (const key of ["settings", "backup", "session", "exam"] as const) meta.put({ key, value: data[key] });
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
  let data: StoredData = migrateData(readJson(storage, key));
  /** Con lo spazio finito o la scrittura vietata lancia, dopo aver tenuto i dati in memoria: chi chiama lo dice ad Andrea. */
  const save = (next: StoredData): void => {
    data = next;
    storage?.setItem(key, JSON.stringify(next));
  };
  const byKey = <T>(items: readonly T[], item: T, key: (value: T) => string): T[] => [...items.filter((other) => key(other) !== key(item)), item];
  return {
    kind: storage ? "localstorage" : "memory",
    version: data.version,
    temporary,
    addAttempt: async (attempt) => save({ ...data, attempts: byKey(data.attempts, attempt, (item) => item.id) }),
    setDistraction: async (id, distraction) => save({ ...data, attempts: data.attempts.map((item) => (item.id === id ? { ...item, distraction } : item)) }),
    attempts: async () => [...data.attempts].sort((a, b) => a.at.localeCompare(b.at)),
    saveLessonProgress: async (progress) => save({ ...data, lessons: byKey(data.lessons, progress, (item) => item.code) }),
    lessonProgress: async () => [...data.lessons],
    addDay: async (day) => save({ ...data, days: byKey(data.days, day, (item) => item.date) }),
    addReview: async (review) => save({ ...data, reviews: byKey(data.reviews, review, (item) => item.id) }),
    addCheck: async (check) => save({ ...data, checks: byKey(data.checks, check, (item) => item.id) }),
    saveSettings: async (settings) => save({ ...data, settings }),
    saveBackup: async (backup) => save({ ...data, backup }),
    saveSession: async (session) => save({ ...data, session }),
    saveExam: async (exam) => save({ ...data, exam }),
    exportData: async () => ({ ...data, attempts: [...data.attempts].sort((a, b) => a.at.localeCompare(b.at)) }),
    replaceAll: async (next) => save({ ...next, version: DATA_VERSION }),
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
