// Padronanza delle abilità e ripasso a intervalli (specifica, sezione 9). Tutto si ricava dal
// registro dei tentativi e dai controlli «Lo so già»: niente stato a parte, così l'unione di due
// backup dà gli stessi livelli che si avrebbero studiando su un solo dispositivo.
// La formula è descritta in REGOLE.md («Padronanza e ripasso»); la fase 8 la tarerà sui dati veri.

import type { SkillCode } from "../codici";
import type { Level } from "../esercizi";
import { addDays, ageInDays, dateOf, daysBetween } from "./dates";
import type { AttemptRecord, KnownCheck } from "./types";

/** I quattro livelli, dal più basso. Mai percentuali (specifica, sezione 9). */
export const MASTERY_LEVELS = ["nuovo", "apprendimento", "consolidato", "padroneggiato"] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

/** Come si mostrano i livelli ad Andrea. */
export const MASTERY_LABELS: Readonly<Record<MasteryLevel, string>> = {
  nuovo: "Nuovo",
  apprendimento: "In apprendimento",
  consolidato: "Consolidato",
  padroneggiato: "Padroneggiato",
};

/** Merito di una risposta giusta per livello di difficoltà (4 «TOL» e 5 «sfida» valgono come il 3) e per indizi usati. */
const LEVEL_CREDIT: Readonly<Record<Level, number>> = { 1: 0.7, 2: 0.9, 3: 1, 4: 1, 5: 1 };
const HINT_FACTOR = [1, 0.75, 0.5] as const;
/** Il peso di un risultato si dimezza ogni 30 giorni: i recenti contano di più. */
const HALF_LIFE_DAYS = 30;
/** Un'abilità non toccata da più di 60 giorni scende di un livello (decadimento). */
const DECAY_DAYS = 60;
/** Intervalli del ripasso, in giorni: una risposta giusta data quando il ripasso è dovuto sale di un gradino, una sbagliata riparte da capo. */
export const REVIEW_STEPS = [1, 3, 7, 16, 35, 90] as const;
/** Superare «Lo so già» vale come quattro risposte giuste di livello 2 e porta il ripasso al terzo gradino (7 giorni). */
const KNOWN_VIRTUAL_ATTEMPTS = 4;
const KNOWN_STEP = 2;
/** Le abilità segnate «Lo so già» nello stesso giorno scadono a scaglioni su quattro settimane, non tutte insieme. */
const KNOWN_SPREAD_DAYS = 28;

export interface SkillMastery {
  readonly skill: SkillCode;
  readonly level: MasteryLevel;
  /** Tentativi che contano (domande lampo escluse), più quelli virtuali di «Lo so già». */
  readonly evidence: number;
  /** Data dell'ultima attività sull'abilità; null se mai toccata. */
  readonly lastDate: string | null;
  /** Quando torna nel ripasso; null se l'abilità non è mai stata toccata. */
  readonly due: string | null;
}

/** Un risultato che entra nel calcolo: un tentativo vero o uno virtuale di «Lo so già». */
interface Result {
  readonly at: string;
  readonly correct: boolean;
  readonly level: Level;
  readonly hints: number;
  /** Solo per «Lo so già»: quanti giorni aspetta ancora, oltre ai sette del suo gradino. */
  readonly knownDelay?: number;
}

/** Una domanda della simulazione che Andrea non ha mai aperto (tempo finito, consegna anticipata): vale 0 punti, ma non dice niente sull'abilità. */
export const neverOpened = (attempt: AttemptRecord): boolean => attempt.exam !== undefined && attempt.millis === 0;

/** I tentativi che contano per la padronanza: tutti tranne le domande lampo e quelle mai aperte di una simulazione. */
export const countsForMastery = (attempt: AttemptRecord): boolean => attempt.context !== "lampo" && attempt.skill !== null && !neverOpened(attempt);

/** Di quanti giorni si sposta il primo ripasso di ogni abilità di «Lo so già»: una al giorno, o di più se in quattro settimane non ci stanno. */
function knownDelays(checks: readonly KnownCheck[]): (check: KnownCheck, skill: SkillCode) => number {
  const byDate = new Map<string, string[]>();
  const keyOf = (check: KnownCheck, skill: SkillCode): string => `${check.id} ${skill}`;
  for (const check of [...checks].filter((item) => item.passed).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))) {
    const date = dateOf(check.at);
    byDate.set(date, [...(byDate.get(date) ?? []), ...check.skills.map((skill) => keyOf(check, skill))]);
  }
  const delays = new Map<string, number>();
  for (const keys of byDate.values()) keys.forEach((key, index) => delays.set(key, keys.length <= KNOWN_SPREAD_DAYS ? index : Math.floor((index * KNOWN_SPREAD_DAYS) / keys.length)));
  return (check, skill) => delays.get(keyOf(check, skill)) ?? 0;
}

function resultsBySkill(attempts: readonly AttemptRecord[], checks: readonly KnownCheck[]): Map<SkillCode, Result[]> {
  const map = new Map<SkillCode, Result[]>();
  const push = (skill: SkillCode, result: Result): void => {
    const list = map.get(skill);
    if (list) list.push(result);
    else map.set(skill, [result]);
  };
  for (const attempt of attempts) {
    if (!countsForMastery(attempt) || !attempt.skill) continue;
    // «Non lo so» e distrazioni contano come esercizi non riusciti.
    push(attempt.skill, { at: attempt.at, correct: attempt.outcome === "correct", level: attempt.level ?? 1, hints: attempt.hints });
  }
  const delay = knownDelays(checks);
  for (const check of checks) {
    if (!check.passed) continue;
    for (const skill of check.skills) {
      for (let i = 0; i < KNOWN_VIRTUAL_ATTEMPTS; i += 1) push(skill, { at: check.at, correct: true, level: 2, hints: 0, knownDelay: delay(check, skill) });
    }
  }
  for (const list of map.values()) list.sort((a, b) => a.at.localeCompare(b.at));
  return map;
}

/** A che punto è il ripasso di un'abilità o di una flashcard: il gradino (−1: si riparte da capo) e quando torna. */
export interface ReviewPoint {
  readonly step: number;
  readonly due: string;
}

/**
 * Il ripasso dopo una risposta giusta. Si sale di un gradino solo se il ripasso era dovuto: un intervallo lungo si guadagna
 * ricordando dopo un intervallo lungo, non rispondendo sei giorni di fila. Chi risponde prima resta sul suo gradino, e
 * l'intervallo ricomincia da quel giorno.
 */
export function afterCorrect(point: ReviewPoint | null, date: string): ReviewPoint {
  const step = point === null ? 0 : date >= point.due ? Math.min(point.step + 1, REVIEW_STEPS.length - 1) : point.step;
  return { step, due: addDays(date, step < 0 ? 1 : (REVIEW_STEPS[step] ?? 1)) };
}

/** Il ripasso dopo una risposta sbagliata: domani, e poi si riparte dal primo gradino. */
export const afterWrong = (date: string): ReviewPoint => ({ step: -1, due: addDays(date, 1) });

/** La data in cui l'abilità torna nel ripasso, ripercorrendo i risultati in ordine. */
function dueDate(results: readonly Result[]): string | null {
  let point: ReviewPoint | null = null;
  for (const result of results) {
    const date = dateOf(result.at);
    if (result.knownDelay !== undefined) {
      const step: number = Math.max(point?.step ?? -1, KNOWN_STEP);
      point = { step, due: addDays(date, (REVIEW_STEPS[step] ?? 1) + result.knownDelay) };
    } else point = result.correct ? afterCorrect(point, date) : afterWrong(date);
  }
  const last = results.at(-1);
  if (!point || !last) return null;
  // Dopo due mesi il livello scende: il ripasso arriva prima, anche per chi era sul gradino dei 90 giorni.
  const latest = addDays(dateOf(last.at), DECAY_DAYS);
  return point.due < latest ? point.due : latest;
}

/** Il livello di padronanza di un'abilità a partire dai suoi risultati. */
function levelOf(results: readonly Result[], now: Date, today: string): MasteryLevel {
  if (results.length === 0) return "nuovo";
  let weighted = 0;
  let total = 0;
  for (const result of results) {
    const weight = 0.5 ** (ageInDays(result.at, now) / HALF_LIFE_DAYS);
    const credit = result.correct ? LEVEL_CREDIT[result.level] * (HINT_FACTOR[Math.min(result.hints, 2)] ?? 0.5) : 0;
    weighted += weight * credit;
    total += weight;
  }
  const score = total > 0 ? weighted / total : 0;
  const correctAt = (level: number): number => results.filter((r) => r.correct && r.level >= level).length;
  let index = 1;
  if (score >= 0.65 && results.length >= 4 && correctAt(2) >= 1) index = 2;
  if (score >= 0.85 && results.length >= 6 && correctAt(3) >= 2) index = 3;
  // Decadimento: un'abilità non toccata da molto scende di un livello (mai sotto «in apprendimento»).
  const last = results.at(-1);
  if (last && daysBetween(dateOf(last.at), today) > DECAY_DAYS && index > 1) index -= 1;
  return MASTERY_LEVELS[index] ?? "apprendimento";
}

/**
 * Padronanza e scadenza del ripasso di ogni abilità toccata (dai tentativi o da «Lo so già»).
 * Le abilità mai toccate non compaiono: sono «nuove».
 */
export function skillMasteries(attempts: readonly AttemptRecord[], checks: readonly KnownCheck[], now: Date, today: string): Map<SkillCode, SkillMastery> {
  const out = new Map<SkillCode, SkillMastery>();
  for (const [skill, results] of resultsBySkill(attempts, checks)) {
    const last = results.at(-1);
    out.set(skill, {
      skill,
      level: levelOf(results, now, today),
      evidence: results.length,
      lastDate: last ? dateOf(last.at) : null,
      due: dueDate(results),
    });
  }
  return out;
}

/** Il livello di un'abilità (nuovo se mai toccata). */
export const masteryOf = (map: ReadonlyMap<SkillCode, SkillMastery>, skill: SkillCode): MasteryLevel => map.get(skill)?.level ?? "nuovo";

/**
 * Quanto è in ritardo un ripasso, in confronto al suo intervallo: 1 il giorno in cui scade, 2 quando è passato il doppio del
 * tempo previsto. Con più cose da ripassare che tempo, contando i giorni e basta un'abilità sbagliata ieri aspettava due
 * settimane dietro a quelle che si sanno da un mese.
 */
export const lateness = (last: string, due: string, today: string): number => daysBetween(last, today) / Math.max(1, daysBetween(last, due));

/** Le abilità con il ripasso scaduto, dalla più in ritardo. */
export function dueSkills(map: ReadonlyMap<SkillCode, SkillMastery>, today: string): SkillMastery[] {
  const late = (m: SkillMastery): number => lateness(m.lastDate ?? today, m.due ?? today, today);
  return [...map.values()].filter((m) => m.due !== null && m.due <= today).sort((a, b) => late(b) - late(a) || (a.skill < b.skill ? -1 : 1));
}

/**
 * Il livello aggregato di un gruppo di abilità (lezione, modulo, volume): il livello medio,
 * arrotondato per difetto. Un gruppo senza abilità toccate è «nuovo».
 */
export function aggregateLevel(levels: readonly MasteryLevel[]): MasteryLevel {
  if (levels.length === 0 || levels.every((level) => level === "nuovo")) return "nuovo";
  const average = levels.reduce((sum, level) => sum + MASTERY_LEVELS.indexOf(level), 0) / levels.length;
  return MASTERY_LEVELS[Math.max(1, Math.floor(average))] ?? "apprendimento";
}

/** Il livello di partenza della difficoltà automatica (specifica, sezione 3), prima di guardare quali livelli ha l'abilità. */
export function startingLevel(level: MasteryLevel): Level {
  switch (level) {
    case "nuovo":
      return 1;
    case "apprendimento":
      return 2;
    case "consolidato":
      return 3;
    case "padroneggiato":
      return 4;
  }
}

/** Il livello più vicino a quello voluto tra quelli che l'abilità ha (a parità, il più basso). */
export function closestLevel(wanted: Level, available: readonly Level[]): Level {
  const [closest] = [...available].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || a - b);
  return closest ?? wanted;
}

/** Una risposta come la vede la difficoltà automatica. */
export interface AutoResult {
  readonly level: Level;
  readonly correct: boolean;
}

/** Le risposte date su un'abilità, dalla più vecchia: quelle che contano per la padronanza. */
export const resultsOfSkill = (attempts: readonly AttemptRecord[], skill: SkillCode): AutoResult[] =>
  attempts
    .filter((attempt) => attempt.skill === skill && countsForMastery(attempt))
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((attempt) => ({ level: attempt.level ?? 1, correct: attempt.outcome === "correct" }));

/**
 * Da che livello riparte la difficoltà automatica, guardando tutte le risposte date sull'abilità e non solo la serie
 * aperta: nel ripasso ogni abilità ha un esercizio solo, e due errori di fila capitano in due giorni diversi. Di regola è
 * `base`, il livello che corrisponde alla padronanza; due errori di fila mettono un tetto un livello più in basso, e tre
 * risposte giuste di fila lo alzano. `recent` sono gli ultimi esiti uguali, che contano ancora per la serie che comincia.
 */
export function autoStart(base: Level, history: readonly AutoResult[], available: readonly Level[]): { readonly level: Level; readonly recent: readonly boolean[] } {
  const sorted = [...available].sort((a, b) => a - b);
  let ceiling: Level | null = null;
  let run: AutoResult[] = [];
  for (const result of history) {
    // Una giusta più facile del tetto non lo alza: non dice niente sul livello dove si era sbagliato.
    if (result.correct && ceiling !== null && result.level < ceiling) {
      run = [];
      continue;
    }
    run = run.at(-1)?.correct === result.correct ? [...run, result] : [result];
    if (!result.correct && run.length === 2) {
      const failed: Level = ceiling !== null && ceiling < result.level ? ceiling : result.level;
      ceiling = sorted.filter((level) => level < failed).at(-1) ?? sorted[0] ?? failed;
      run = [];
    } else if (result.correct && run.length === 3) {
      const reached: Level | null = ceiling;
      ceiling = reached === null ? null : (sorted.find((level) => level > reached) ?? null);
      run = [];
    }
  }
  const start = closestLevel(ceiling !== null && ceiling < base ? ceiling : base, available);
  return { level: start, recent: run.every((result) => result.level === start) ? run.map((result) => result.correct) : [] };
}

/**
 * Difficoltà automatica dentro una serie: dopo due errori di fila il livello scende di uno, dopo
 * tre risposte giuste di fila sale di uno, restando tra i livelli che il generatore offre.
 * `recent` sono gli esiti (giusta = true) dall'ultimo cambio di livello: chi chiama lo azzera quando il livello cambia.
 */
export function nextAutoLevel(current: Level, recent: readonly boolean[], available: readonly Level[]): Level {
  const tail = (n: number, value: boolean): boolean => recent.length >= n && recent.slice(-n).every((r) => r === value);
  const level = closestLevel(current, available);
  // Il livello dell'abilità subito sotto o subito sopra; se non c'è, si resta dove si è.
  const sorted = [...available].sort((a, b) => a - b);
  if (tail(2, false)) return sorted.filter((other) => other < level).at(-1) ?? level;
  if (tail(3, true)) return sorted.find((other) => other > level) ?? level;
  return level;
}
