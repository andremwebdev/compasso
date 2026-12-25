// I dati di Andrea: registro dei tentativi, progressi delle lezioni, giorni di studio, ripassi delle
// flashcard, controlli «Lo so già», impostazioni e stato del backup. Ogni salvataggio porta il
// numero di versione dei dati (DATA_VERSION): quando la struttura cambia, il numero sale e si
// scrive un passaggio di migrazione in migrate.ts.

import type { GeneratorCode, LessonCode, ModuleCode, SkillCode, TheoremCode } from "../codici";
import type { Level } from "../esercizi";

/** Versione della struttura dei dati. Si aumenta di uno a ogni cambiamento della struttura. */
export const DATA_VERSION = 6;

/**
 * Dove è stato fatto un tentativo. «controllo» è il controllo «Lo so già» di un modulo; «dimostrazione»
 * una delle tre modalità delle dimostrazioni interattive (dalla versione 3 dei dati).
 */
export type AttemptContext = "lampo" | "lezione" | "esercizi" | "oggi" | "simulazione" | "minitest" | "controllo" | "dimostrazione";

/** Le tre modalità delle dimostrazioni interattive (specifica, sezione 4). */
export type ProofMode = "riordina" | "sbagliato" | "completa";

/** Per un tentativo su una dimostrazione: quale teorema e in quale modalità. */
export interface ProofAttempt {
  readonly theorem: TheoremCode;
  readonly mode: ProofMode;
}

/**
 * Per un tentativo fatto in una simulazione del TOL: quale prova, quale domanda, che cosa è stato scelto.
 * Punteggio, aree, tempi e strategia della penalità si ricavano da qui (dalla versione 5 dei dati).
 */
export interface ExamAnswer {
  /** Identificatore della prova: lo stesso in tutti i suoi tentativi. */
  readonly id: string;
  /** Il posto della domanda nella prova, da 1. */
  readonly question: number;
  /** L'opzione scelta (indice di ChoiceOption: 0 è la giusta); null se la risposta non è stata data. */
  readonly choice: number | null;
  /** Vero se la domanda aveva il segnalino «dubbio» alla consegna. */
  readonly doubt: boolean;
}

/** L'identificatore della riga di una domanda (da 1) di una simulazione: dipende solo dalla prova, così consegnarla due volte non crea doppioni. */
export const examRowId = (exam: string, question: number): string => `${exam}-${String(question).padStart(2, "0")}`;

/** Un tentativo: una riga del registro (specifica, sezione 9). */
export interface AttemptRecord {
  /** Identificatore unico della riga. */
  readonly id: string;
  /** Data e ora, in formato ISO. */
  readonly at: string;
  readonly skill: SkillCode | null;
  readonly generator: GeneratorCode | null;
  readonly seed: number | null;
  /** Livello di difficoltà, da 1 a 5 (4 «TOL» e 5 «sfida» dalla versione 4 dei dati). */
  readonly level: Level | null;
  /** Per le domande lampo scritte a mano: la lezione e la riga del blocco. */
  readonly lesson: LessonCode | null;
  readonly question: number | null;
  readonly outcome: "correct" | "wrong" | "skipped";
  /** Codice di errore del catalogo oppure NON_CLASSIFICATO; null se la risposta è giusta o non data. */
  readonly error: string | null;
  /** «Segna come distrazione»: l'errore non pesa sulla diagnosi. */
  readonly distraction: boolean;
  /** Indizi usati: 0, 1 o 2. */
  readonly hints: number;
  /** Tempo impiegato, in millisecondi. */
  readonly millis: number;
  readonly context: AttemptContext;
  /**
   * Solo nei tentativi sulle dimostrazioni (contesto «dimostrazione»): teorema e modalità. Lì `skill`,
   * `generator`, `seed` e `level` sono null, `lesson` è la lezione del teorema, `error` è
   * NON_CLASSIFICATO per una risposta sbagliata (le versioni sbagliate non hanno codici del catalogo).
   */
  readonly proof?: ProofAttempt;
  /** Solo nei tentativi delle simulazioni (contesto «simulazione»). `millis` 0: domanda mai aperta. */
  readonly exam?: ExamAnswer;
}

/** A che punto è una lezione. */
export interface LessonProgress {
  readonly code: LessonCode;
  /** Quanti tratti della lezione sono stati aperti (si riprende da qui). */
  readonly reached: number;
  readonly completed: boolean;
  readonly startedAt: string;
  readonly updatedAt: string;
  readonly completedAt: string | null;
}

/** I tre binari: un volume ciascuno (specifica, sezione 3). */
export type TrackId = "V1" | "V2" | "V3";
export const TRACKS: readonly TrackId[] = ["V1", "V2", "V3"];

/** Le durate della sessione di Oggi, in minuti. */
export type SessionMinutes = 20 | 40 | 60;
export const SESSION_MINUTES: readonly SessionMinutes[] = [20, 40, 60];

export type ThemeChoice = "system" | "light" | "dark";

/** Le impostazioni (sezione Tu). */
export interface Settings {
  readonly theme: ThemeChoice;
  /** Binari attivi, almeno uno, nell'ordine dei volumi. */
  readonly tracks: readonly TrackId[];
  /** La durata proposta per prima nella scelta di Oggi. */
  readonly defaultMinutes: SessionMinutes;
}

/** Un giorno in cui la sessione di Oggi è stata completata: serve alla serie e all'alternanza dei binari. */
export interface DayRecord {
  /** Data locale del dispositivo, AAAA-MM-GG. */
  readonly date: string;
  readonly minutes: SessionMinutes;
  /** Il binario della lezione nuova di quel giorno. */
  readonly track: TrackId | null;
  readonly completedAt: string;
}

/** Un ripasso di una flashcard: l'autovalutazione di Andrea. 0 = non la sapevo, 1 = a fatica, 2 = subito. */
export interface FlashcardReview {
  readonly id: string;
  readonly at: string;
  /** Codice della flashcard: definizione, teorema o flashcard manuale. */
  readonly card: string;
  readonly grade: 0 | 1 | 2;
}

/** Un controllo «Lo so già» su un modulo. */
export interface KnownCheck {
  readonly id: string;
  readonly at: string;
  readonly module: ModuleCode;
  readonly passed: boolean;
  /** Le abilità coinvolte (se superato: tutte quelle del modulo, che partono da «consolidato») e quelle con almeno un errore. */
  readonly skills: readonly SkillCode[];
  readonly failed: readonly SkillCode[];
}

/** Lo stato del backup, per il promemoria. */
export interface BackupInfo {
  /** Data e ora dell'ultima esportazione; null se mai fatta. */
  readonly lastAt: string | null;
  /** Lezioni completate al momento dell'ultima esportazione. */
  readonly lessonsAtLast: number;
}

/** La sessione di Oggi in corso: si riprende da qui se l'app si chiude a metà. */
export interface TodaySession {
  readonly date: string;
  readonly minutes: SessionMinutes;
  readonly track: TrackId | null;
  /** La lezione nuova del giorno (null se il binario non ne ha). */
  readonly lesson: LessonCode | null;
  /** Fase raggiunta: 0 ripasso, 1 lezione, 2 esercizi sulla lezione, 3 punti deboli, 4 chiusura. */
  readonly phase: number;
  /** Esercizi già fatti nella fase in corso. */
  readonly doneInPhase: number;
  readonly startedAt: string;
}

/** Una domanda della simulazione in corso: l'esercizio (generatore, livello e seme) e che cosa ne ha fatto Andrea. */
export interface ExamQuestion {
  readonly generator: GeneratorCode;
  readonly level: Level;
  readonly seed: number;
  /** L'opzione scelta (indice di ChoiceOption); null se non c'è ancora una risposta. */
  readonly choice: number | null;
  readonly doubt: boolean;
  /** Per quanto tempo la domanda è stata sullo schermo, in millisecondi. */
  readonly millis: number;
}

/** La simulazione del TOL in corso: si riprende da qui se l'app si chiude a metà (il cronometro non si ferma). */
export interface ExamSession {
  readonly id: string;
  readonly startedAt: string;
  /** La domanda aperta, da 0. */
  readonly current: number;
  readonly questions: readonly ExamQuestion[];
}

/** Un esercizio previsto in una serie: il generatore e il livello, oppure la difficoltà automatica. */
export interface SeriesItem {
  readonly generator: GeneratorCode;
  readonly level: Level | "auto";
}

/** Una serie di esercizi da fare: che cosa si è scelto. */
export interface SeriesPlan {
  readonly title: string;
  /** Gli esercizi, in ordine. Con `endless` la serie ripete l'ultimo finché Andrea vuole. */
  readonly items: readonly SeriesItem[];
  readonly endless: boolean;
  readonly context: AttemptContext;
  /** La lezione da cui si è partiti, se si è partiti da una lezione. */
  readonly lesson: LessonCode | null;
  /** Se la serie è il controllo «Lo so già» di un modulo. */
  readonly check: ModuleCode | null;
}

/** L'esito di un esercizio di una serie. */
export interface SeriesResult {
  readonly generator: GeneratorCode;
  readonly skill: SkillCode;
  readonly level: Level;
  readonly outcome: AttemptRecord["outcome"];
}

/** A che punto è una serie: l'esercizio aperto e gli esiti dati finora. */
export interface SeriesPoint {
  /** Il posto dell'esercizio aperto nella serie, da 0. */
  readonly index: number;
  readonly level: Level;
  readonly seed: number;
  /** Vero se a quell'esercizio è già stata data una risposta: si riprende dal successivo. */
  readonly answered: boolean;
  readonly results: readonly SeriesResult[];
}

/** La serie di esercizi in corso: se si esce a metà, anche per sbaglio, si riprende da qui (dalla versione 6 dei dati). */
export interface SeriesSession extends SeriesPoint {
  readonly id: string;
  readonly startedAt: string;
  readonly plan: SeriesPlan;
}

/** Tutto quello che è salvato, in una forma sola: ripiego su localStorage, migrazioni, backup. */
export interface StoredData {
  readonly version: number;
  readonly attempts: readonly AttemptRecord[];
  readonly lessons: readonly LessonProgress[];
  readonly days: readonly DayRecord[];
  readonly reviews: readonly FlashcardReview[];
  readonly checks: readonly KnownCheck[];
  readonly settings: Settings;
  readonly backup: BackupInfo;
  readonly session: TodaySession | null;
  readonly exam: ExamSession | null;
  readonly series: SeriesSession | null;
}

/** Le impostazioni di un'installazione nuova: si parte dal Volume 1 (decisione di Andrea, 20 novembre 2026). */
export const defaultSettings = (): Settings => ({ theme: "system", tracks: ["V1"], defaultMinutes: 40 });

export const emptyBackup = (): BackupInfo => ({ lastAt: null, lessonsAtLast: 0 });

/** I dati di un'installazione nuova. */
export const emptyData = (): StoredData => ({
  version: DATA_VERSION,
  attempts: [],
  lessons: [],
  days: [],
  reviews: [],
  checks: [],
  settings: defaultSettings(),
  backup: emptyBackup(),
  session: null,
  exam: null,
  series: null,
});
