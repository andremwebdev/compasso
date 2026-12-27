// Stato dell'app: sezione aperta, schermata aperta (con la cronologia del browser, così il tasto
// «indietro» funziona), dati di Andrea in segnali. Le schermate che leggono un segnale si ridisegnano
// da sole quando cambia.

import { computed, effect, signal } from "@preact/signals";
import type { LessonCode, ModuleCode, TheoremCode } from "../codici";
import {
  DATA_VERSION, DataVersionError, defaultSettings, emptyBackup, localDate, mergeData, mergeLesson, openStore, skillMasteries, type AttemptRecord, type BackupInfo,
  type DataStore, type DayRecord, type ExamSession, type FlashcardReview, type KnownCheck, type LessonProgress, type SeriesItem, type SeriesPlan, type SeriesSession, type Settings, type StoredData, type TextStorage,
  type TodaySession, type TrackId,
} from "../dati";
import type { ErrorCode } from "../errori";
import type { SectionId } from "./sections";

/** Sezione attualmente aperta. All'avvio si parte sempre da "Oggi". */
export const currentSection = signal<SectionId>("oggi");

/** Un esercizio previsto in una serie, e la serie da fare (stanno con i dati: la serie in corso si salva). */
export type PracticeItem = SeriesItem;
export type PracticePlan = SeriesPlan;

/** Che cosa c'è sullo schermo dentro la sezione. */
export type Screen =
  | { readonly kind: "home" }
  | { readonly kind: "volume"; readonly code: TrackId }
  | { readonly kind: "module"; readonly code: ModuleCode }
  | { readonly kind: "lesson"; readonly code: LessonCode }
  | { readonly kind: "glossary" }
  /** L'elenco delle dimostrazioni complete, e una dimostrazione da leggere. */
  | { readonly kind: "proofs" }
  | { readonly kind: "proof-text"; readonly theorem: TheoremCode }
  /** Una serie di esercizi; con `focus`, l'errore da allenare. */
  | { readonly kind: "practice"; readonly plan: PracticePlan; readonly key: string; readonly focus?: ErrorCode }
  | { readonly kind: "flashcards"; readonly title: string; readonly cards: readonly string[] }
  | { readonly kind: "proof"; readonly lesson: LessonCode; readonly theorem: TheoremCode }
  | { readonly kind: "exam" }
  | { readonly kind: "exam-result"; readonly id: string }
  | { readonly kind: "mastery" }
  | { readonly kind: "diary" };

export const screen = signal<Screen>({ kind: "home" });

/**
 * I rimandi aperti nella scheda che sale sopra la schermata (componenti/ReferenceSheet.tsx): l'ultimo è quello
 * che si vede. Vuoto quando non c'è nessuna scheda. Cambiare schermata la chiude.
 */
export const sheet = signal<readonly string[]>([]);
export const closeSheet = (): void => {
  if (sheet.value.length > 0) sheet.value = [];
};

interface HistoryEntry {
  readonly compasso: true;
  readonly section: SectionId;
  readonly screen: Screen;
}

const isEntry = (value: unknown): value is HistoryEntry => typeof value === "object" && value !== null && (value as { compasso?: unknown }).compasso === true;

function scrollTop(): void {
  try {
    window.scrollTo(0, 0);
  } catch {
    // Dove lo scorrimento non esiste (prove automatiche) non serve.
  }
}

/** Apre una schermata (e la sezione, se data), la aggiunge alla cronologia e riporta la pagina in cima. */
export function open(next: Screen, section?: SectionId): void {
  if (section) currentSection.value = section;
  screen.value = next;
  closeSheet();
  try {
    history.pushState({ compasso: true, section: currentSection.value, screen: next } satisfies HistoryEntry, "");
  } catch {
    // Cronologia non disponibile: si naviga lo stesso, senza tasto indietro.
  }
  scrollTop();
}

/** Cambia la schermata senza aggiungere un passo alla cronologia: tornando indietro, quella di prima non ricompare. */
export function replaceScreen(next: Screen): void {
  screen.value = next;
  closeSheet();
  try {
    history.replaceState({ compasso: true, section: currentSection.value, screen: next } satisfies HistoryEntry, "");
  } catch {
    // Cronologia non disponibile: si naviga lo stesso.
  }
  scrollTop();
}

/** Torna alla schermata precedente della cronologia; se non c'è, alla pagina iniziale della sezione. */
export function goBack(fallback: Screen = { kind: "home" }): void {
  try {
    if (isEntry(history.state) && history.length > 1) {
      history.back();
      return;
    }
  } catch {
    // Senza cronologia si usa la schermata di ripiego.
  }
  open(fallback);
}

/** Collega la cronologia del browser: il tasto indietro riapre la schermata precedente. Si chiama una volta, all'avvio. */
export function connectHistory(): void {
  try {
    history.replaceState({ compasso: true, section: currentSection.value, screen: screen.value } satisfies HistoryEntry, "");
    window.addEventListener("popstate", (event) => {
      if (!isEntry(event.state)) return;
      // Con una scheda aperta «indietro» chiude la scheda: la schermata torna in cima alla cronologia, com'era.
      if (sheet.value.length > 0) {
        closeSheet();
        history.pushState({ compasso: true, section: currentSection.value, screen: screen.value } satisfies HistoryEntry, "");
        return;
      }
      currentSection.value = event.state.section;
      screen.value = event.state.screen;
      scrollTop();
    });
  } catch {
    // Niente cronologia: resta il pulsante in alto.
  }
}

// ───────────────────────────── dati ─────────────────────────────

/** Il magazzino dei dati, quando è aperto. */
export const dataStore = signal<DataStore | null>(null);
/** Un problema con i dati da dire ad Andrea. */
export interface DataProblem {
  readonly text: string;
  /** Vero se riprovare può risolverlo: accanto al messaggio c'è «Riprova». */
  readonly retry: boolean;
}
export const dataProblem = signal<DataProblem | null>(null);
export const attempts = signal<readonly AttemptRecord[]>([]);
export const lessonProgress = signal<Readonly<Record<string, LessonProgress>>>({});
export const days = signal<readonly DayRecord[]>([]);
export const reviews = signal<readonly FlashcardReview[]>([]);
export const checks = signal<readonly KnownCheck[]>([]);
export const settings = signal<Settings>(defaultSettings());
export const backupInfo = signal<BackupInfo>(emptyBackup());
export const todaySession = signal<TodaySession | null>(null);
/** La simulazione del TOL in corso, se c'è. */
export const examSession = signal<ExamSession | null>(null);
/** La serie di esercizi in corso, se c'è: si riprende dalla sezione Esercizi. */
export const seriesSession = signal<SeriesSession | null>(null);
/** Vero quando il service worker ha scaricato una versione nuova, che si attiva con «Aggiorna» (quando dirlo: update-notice.ts). */
export const updateReady = signal(false);
/** Vero quando i dati salvati sono stati letti (prima, Oggi non sa ancora se c'è una sessione in corso). */
export const dataLoaded = signal(false);

/** Il giorno in cui l'app è stata guardata l'ultima volta (serve solo a far ridisegnare chi legge `today`). */
const lastDay = signal(localDate(new Date()));

/**
 * La data di oggi sul dispositivo. Si rilegge a ogni uso: l'app può restare aperta oltre la mezzanotte.
 * Una schermata (o un calcolo) che la legge si aggiorna da sola quando il giorno cambia.
 */
export const today = (): string => {
  void lastDay.value;
  return localDate(new Date());
};

/** Si accorge che il giorno è cambiato: al ritorno in primo piano (su iPhone l'app resta sospesa, non si chiude) e ogni mezzo minuto. */
export function connectDay(): void {
  const look = (): void => {
    lastDay.value = localDate(new Date());
  };
  document.addEventListener("visibilitychange", look);
  window.addEventListener("focus", look);
  setInterval(look, 30_000);
}

/** Padronanza e ripasso di ogni abilità toccata, ricalcolati quando cambiano tentativi o controlli. */
export const masteries = computed(() => skillMasteries(attempts.value, checks.value, new Date(), today()));

/** localStorage, se si può usare (in un file aperto con doppio clic certi browser lo vietano). */
function safeLocalStorage(): TextStorage | undefined {
  try {
    const storage = window.localStorage;
    storage.getItem("compasso.prova");
    return storage;
  } catch {
    return undefined;
  }
}

function safeIndexedDb(): IDBFactory | undefined {
  try {
    return window.indexedDB ?? undefined;
  } catch {
    return undefined;
  }
}

/** Mette nei segnali tutti i dati. */
function showData(data: StoredData): void {
  attempts.value = data.attempts;
  lessonProgress.value = Object.fromEntries(data.lessons.map((progress) => [progress.code, progress]));
  days.value = data.days;
  reviews.value = data.reviews;
  checks.value = data.checks;
  settings.value = data.settings;
  backupInfo.value = data.backup;
  todaySession.value = data.session;
  examSession.value = data.exam;
  seriesSession.value = data.series;
}

/** Tutti i dati come sono in memoria, anche quelli che l'archivio non ha ancora. */
const memoryData = (): StoredData => ({
  version: DATA_VERSION,
  attempts: attempts.value,
  lessons: Object.values(lessonProgress.value),
  days: days.value,
  reviews: reviews.value,
  checks: checks.value,
  settings: settings.value,
  backup: backupInfo.value,
  session: todaySession.value,
  exam: examSession.value,
  series: seriesSession.value,
});

/** Quello che Andrea deve sapere su dove finiscono i progressi, se non è il posto giusto. */
function storeProblem(store: DataStore): DataProblem | null {
  if (store.temporary) {
    return {
      text: "I tuoi progressi ci sono ancora, ma in questo momento il telefono non riesce ad aprirli. Non importare un backup: tocca «Riprova», oppure chiudi e riapri l'app. Quello che fai intanto è salvato a parte e si unisce da solo.",
      retry: true,
    };
  }
  if (store.kind === "memory") return { text: "Questo browser non lascia salvare i progressi: si perdono quando chiudi la pagina. Per tenerli, esporta un backup da «Tu».", retry: false };
  return null;
}

/** Apre i dati e li carica nei segnali: all'avvio, e con «Riprova» se non si erano aperti. */
export async function loadData(): Promise<void> {
  try {
    const store = await openStore({ indexedDB: safeIndexedDb(), localStorage: safeLocalStorage() });
    const saved = await store.exportData();
    // Quello che è stato fatto prima che l'archivio fosse aperto non si perde: si aggiunge ai dati letti e si salva ora.
    const memory = memoryData();
    const single = <K extends "settings" | "backup" | "session" | "exam" | "series">(row: K): StoredData[K] => (unsaved.has(row) ? memory[row] : saved[row]);
    dataStore.value = store;
    showData({ ...mergeData(saved, memory), settings: single("settings"), backup: single("backup"), session: single("session"), exam: single("exam"), series: single("series") });
    dataProblem.value = storeProblem(store);
    for (const row of [...unsaved.keys()]) void writeRow(store, row);
  } catch (error) {
    dataProblem.value =
      error instanceof DataVersionError
        ? { text: error.message, retry: false }
        : { text: "Non riesco ad aprire i dati salvati. Quello che fai ora resta in memoria e si salva appena si aprono: tocca «Riprova».", retry: true };
  } finally {
    dataLoaded.value = true;
  }
}

// Le scritture. I dati in memoria sono sempre completi; una riga che l'archivio non ha ancora confermato
// resta in `unsaved` finché non riesce. Ogni scrittura rilegge il valore dai segnali quando parte: ripetuta
// più tardi scrive quello che vale in quel momento, mai uno vecchio.

type Write = (store: DataStore) => Promise<unknown>;

/** Le righe non ancora confermate dall'archivio, con il modo di scriverle. */
const unsaved = new Map<string, Write>();
/** Quelle che non sono riuscite almeno una volta: si riprovano appena una scrittura riesce. */
const failed = new Set<string>();

/** Una scrittura non riuscita (spazio finito, archivio chiuso dal sistema): Andrea deve saperlo, non perdere dati in silenzio. */
function reportSaveProblem(error: unknown): void {
  const full = (error as { name?: string } | null)?.name === "QuotaExceededError";
  const old = error instanceof DataVersionError;
  dataProblem.value = {
    text: old
      ? "Non riesco a salvare: questa pagina usa una versione vecchia dell'app. Ricaricala; le ultime risposte potrebbero andare perse."
      : `${full ? "Lo spazio del dispositivo è finito e non riesco a salvare" : "Non riesco a salvare"}: le ultime risposte sono solo in memoria e si perdono se chiudi l'app. ${
          full ? "Libera un po' di spazio e tocca" : "Tocca"
        } «Riprova»; se non basta, esporta un backup da «Tu» prima di chiudere: le contiene.`,
    retry: !old,
  };
}

/** Scrive una riga. Restituisce falso se non ci riesce: la riga resta tra quelle da riprovare. */
async function writeRow(store: DataStore, row: string): Promise<boolean> {
  const write = unsaved.get(row);
  if (!write) return true;
  try {
    await write(store);
  } catch (error) {
    failed.add(row);
    reportSaveProblem(error);
    return false;
  }
  // Se nel frattempo la riga è cambiata, la conferma che conta è quella della scrittura più nuova.
  if (unsaved.get(row) === write) {
    unsaved.delete(row);
    failed.delete(row);
  }
  return true;
}

/** Riprova le scritture non riuscite, fermandosi alla prima che non riesce ancora. */
async function retryFailed(store: DataStore): Promise<void> {
  if (failed.size === 0) return;
  for (const row of [...failed]) if (!(await writeRow(store, row))) return;
  if (failed.size === 0) dataProblem.value = storeProblem(store);
}

/** Salva una riga: subito se l'archivio è aperto, altrimenti appena si apre. */
function save(row: string, write: Write): void {
  unsaved.set(row, write);
  const store = dataStore.value;
  if (store) void writeRow(store, row).then((done) => (done ? retryFailed(store) : undefined));
}

/** «Riprova», e a ogni ritorno in primo piano: apre i dati se non sono aperti, e scrive quello che manca. */
export async function retrySaving(): Promise<void> {
  const store = dataStore.value;
  if (store && !store.temporary) await retryFailed(store);
  else await loadData();
}

/** Quando l'app torna in primo piano si riprovano le scritture non riuscite. Si chiama una volta, all'avvio. */
export function connectSaving(): void {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && dataProblem.value?.retry) void retrySaving();
  });
}

/** Aggiunge un tentativo al registro. */
export function recordAttempt(attempt: AttemptRecord): void {
  attempts.value = [...attempts.value, attempt];
  save(`attempt ${attempt.id}`, (store) => store.addAttempt(attempts.value.find((other) => other.id === attempt.id) ?? attempt));
}

/** Mette o toglie l'etichetta «distrazione» a un tentativo. */
export function markDistraction(id: string, distraction: boolean): void {
  attempts.value = attempts.value.map((attempt) => (attempt.id === id ? { ...attempt, distraction } : attempt));
  const changed = attempts.value.find((attempt) => attempt.id === id);
  if (changed) save(`attempt ${id}`, (store) => store.addAttempt(attempts.value.find((other) => other.id === id) ?? changed));
}

/** Salva il punto raggiunto in una lezione. */
export function saveLessonProgress(progress: LessonProgress): void {
  lessonProgress.value = { ...lessonProgress.value, [progress.code]: progress };
  save(`lesson ${progress.code}`, async (store) => {
    const kept = await store.saveLessonProgress(lessonProgress.value[progress.code] ?? progress);
    // Se la stessa lezione, in un'altra scheda, era più avanti, questa si mette in pari.
    const mine = lessonProgress.value[progress.code] ?? progress;
    const joined = mergeLesson(mine, kept);
    if (joined.completed !== mine.completed || joined.reached !== mine.reached) lessonProgress.value = { ...lessonProgress.value, [progress.code]: joined };
  });
}

/** Segna completata la sessione di un giorno. */
export function recordDay(day: DayRecord): void {
  days.value = [...days.value.filter((other) => other.date !== day.date), day];
  save(`day ${day.date}`, (store) => store.addDay(day));
}

/** Registra l'autovalutazione di una flashcard. */
export function recordReview(review: FlashcardReview): void {
  reviews.value = [...reviews.value, review];
  save(`review ${review.id}`, (store) => store.addReview(review));
}

/** Registra un controllo «Lo so già». */
export function recordCheck(check: KnownCheck): void {
  checks.value = [...checks.value, check];
  save(`check ${check.id}`, (store) => store.addCheck(check));
}

export function saveSettings(next: Settings): void {
  settings.value = next;
  save("settings", (store) => store.saveSettings(settings.value));
}

export function saveBackupInfo(next: BackupInfo): void {
  backupInfo.value = next;
  save("backup", (store) => store.saveBackup(backupInfo.value));
}

export function saveTodaySession(next: TodaySession | null): void {
  todaySession.value = next;
  save("session", (store) => store.saveSession(todaySession.value));
}

/** Salva a che punto è la serie di esercizi in corso; null la chiude. */
export function saveSeries(next: SeriesSession | null): void {
  seriesSession.value = next;
  save("series", (store) => store.saveSeries(seriesSession.value));
}

export function saveExamSession(next: ExamSession | null): void {
  examSession.value = next;
  save("exam", async (store) => {
    const exam = examSession.value;
    if ((await store.saveExam(exam)) || !exam) return;
    // La stessa prova è già stata consegnata in un'altra scheda: qui finisce, con quel risultato.
    showHandedIn(exam.id, (await store.attempts()).filter((attempt) => attempt.exam?.id === exam.id));
    if (examSession.value?.id === exam.id) examSession.value = null;
    if (screen.value.kind === "exam") replaceScreen({ kind: "exam-result", id: exam.id });
  });
}

/** Mette nel registro in memoria le righe di una prova consegnata, al posto di quelle che c'erano. */
function showHandedIn(id: string, rows: readonly AttemptRecord[]): void {
  attempts.value = [...attempts.value.filter((attempt) => attempt.exam?.id !== id), ...rows];
}

/**
 * Consegna una simulazione: le righe vanno nel registro tutte insieme, e la prova non è più in corso.
 * Se era già stata consegnata, in un'altra scheda o prima di una chiusura improvvisa, valgono le righe di allora.
 */
export function handInExam(id: string, rows: readonly AttemptRecord[]): void {
  const known = new Map(attempts.value.map((attempt) => [attempt.id, attempt]));
  showHandedIn(id, rows.map((row) => known.get(row.id) ?? row));
  examSession.value = null;
  save(`hand-in ${id}`, async (store) => showHandedIn(id, await store.handInExam(attempts.value.filter((attempt) => attempt.exam?.id === id))));
}

/** Sostituisce tutti i dati (importazione o unione di un backup). Se non riesce lancia, e i dati di prima restano. */
export async function replaceAllData(data: StoredData): Promise<void> {
  const store = dataStore.value;
  if (!store || store.temporary) throw new Error("L'archivio dei dati non è aperto.");
  await store.replaceAll(data);
  unsaved.clear();
  failed.clear();
  showData(data);
  dataProblem.value = storeProblem(store);
}

/** Tutti i dati come sono ora (per l'esportazione e l'unione): quelli dell'archivio più quelli che non è riuscito a scrivere. */
export async function currentData(): Promise<StoredData> {
  const memory = memoryData();
  try {
    const saved = await dataStore.value?.exportData();
    return saved ? mergeData(memory, saved) : memory;
  } catch {
    // L'archivio non si legge: in memoria c'è tutto quello che si vede nell'app.
    return memory;
  }
}

/**
 * Il colore della carta nei due temi (`--carta` in styles.css; un test controlla che coincidano):
 * colora la barra di stato del telefono, attraverso i meta «theme-color» della pagina.
 */
export const THEME_COLORS = { light: "#f4efe0", dark: "#0d1a31" } as const;

/** Il tema scelto nelle impostazioni, applicato alla pagina (con «sistema» decide il telefono). */
export function connectTheme(): void {
  effect(() => {
    const theme = settings.value.theme;
    try {
      if (theme === "system") delete document.documentElement.dataset["theme"];
      else document.documentElement.dataset["theme"] = theme;
      // I due meta valgono uno per il tema chiaro e uno per lo scuro del telefono: con un tema scelto
      // a mano, tutti e due prendono il colore di quel tema.
      for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
        const media = meta.getAttribute("media") ?? "";
        const systemTheme = media.includes("dark") ? "dark" : "light";
        meta.content = THEME_COLORS[theme === "system" ? systemTheme : theme];
      }
    } catch {
      // Senza documento (prove automatiche) non serve.
    }
  });
}

/** Un identificatore nuovo per una riga del registro. */
export const newId = (): string => `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

/** Un seme a caso per un esercizio nuovo. */
export const randomSeed = (): number => Math.floor(Math.random() * 1_000_000);
