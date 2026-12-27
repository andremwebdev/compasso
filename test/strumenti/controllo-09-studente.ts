// Studenti finti per il controllo generale 9 (docs/controllo/parte-09.md). Uno studente finto usa la
// schermata Oggi VERA: sceglie la durata, gira le flashcard, legge la lezione a tratti, risponde agli
// esercizi scrivendo o scegliendo, arriva alla chiusura. Qui non c'è nessuna copia dei conti dell'app: si
// premono i suoi pulsanti e si guarda che cosa propone. Di finto ci sono solo tre cose: l'orologio (un
// giorno passa in un istante), il caso (sempre lo stesso, dato il seme) e lo studente.
//
// Si lancia con scripts/controllo-09-studente.mjs, che prepara la pagina finta (jsdom). Le misure sulle
// giornate registrate sono in controllo-09-misure.ts.

import { h, render, type ComponentChild } from "preact";
import { act } from "preact/test-utils";
import { lessonChunks } from "../../src/app/lezione/chunks";
import { trainableErrors, dueGenerators, generatorOfSkill, generatorsOfLesson, isWritten, lessonCovered, missingPrerequisites } from "../../src/app/programma";
import { canCheckModule, knownCheckPlan } from "../../src/app/schermate/checks";
import { dueFlashcards, seriesItems, spareFlashcards } from "../../src/app/schermate/Esercizi";
import { LessonView } from "../../src/app/schermate/LessonView";
import { Oggi } from "../../src/app/schermate/Oggi";
import { Practice } from "../../src/app/schermate/Practice";
import { examResult } from "../../src/app/simulazione/analysis";
import { composeExam } from "../../src/app/simulazione/compose";
import { addTime, chooseOption, examAttempts, goToQuestion, newExam } from "../../src/app/simulazione/session";
import * as state from "../../src/app/state";
import { isLessonCode, moduleOf, skillOf, type GeneratorCode, type LessonCode, type ModuleCode, type SkillCode } from "../../src/codici";
import { loadLesson } from "../../src/contenuti";
import { findPlannedLesson } from "../../src/contenuti/programma";
import { addDays, daysBetween, defaultSettings, dueSkills, emptyBackup, GRADE_LABELS, masteryOf, type MasteryLevel, type SessionMinutes, type StoredData, type TrackId, weakestErrors } from "../../src/dati";
import type { ErrorCode } from "../../src/errori";
import { choiceOptions, evaluateResponse, generateExercise, shownAsChoice, type Exercise, type Level, type Response } from "../../src/esercizi";
import { errorCodesOf, expectedWrongs } from "../../src/esercizi/generate";
import { findGenerator, generatorInfos, type GeneratorInfo } from "../../src/generatori";
import type { LimitValue } from "../../src/motore/calculus/limit";
import type { Expr } from "../../src/motore/expr";
import type { Matrix } from "../../src/motore/linalg";
import type { SolutionSet } from "../../src/motore/sets";
import { limitText, periodicText, plainText } from "../generatori/scrivi";

// ───────────────────────────── orologio e caso ─────────────────────────────

const RealDate = Date;

/** L'orologio finto: Date, performance.now e setInterval dell'app leggono da qui. */
class Clock {
  now = 0;
  private nextId = 1;
  private readonly timers = new Map<number, () => void>();

  install(): void {
    const clock = this;
    const FakeDate = class extends RealDate {
      constructor(...args: unknown[]) {
        // Senza argomenti è «adesso»; con argomenti è la data vera di sempre.
        if (args.length === 0) super(clock.now);
        else super(...(args as [number]));
      }
      static override now(): number {
        return clock.now;
      }
    };
    // Si sostituiscono i globali del processo: l'app li legge come leggerebbe quelli del telefono.
    Object.assign(globalThis, { Date: FakeDate });
    Object.defineProperty(globalThis, "performance", { value: { now: () => clock.now }, configurable: true, writable: true });
    Object.assign(globalThis, {
      setInterval: (callback: () => void) => {
        clock.timers.set(clock.nextId, callback);
        clock.nextId += 1;
        return clock.nextId - 1;
      },
      clearInterval: (id: number) => clock.timers.delete(id),
    });
  }

  /** Fa passare del tempo: i cronometri dell'app battono una volta, alla fine. */
  advance(millis: number): void {
    this.now += Math.round(millis);
    act(() => {
      for (const timer of [...this.timers.values()]) timer();
    });
  }
}

export const clock = new Clock();

/** Numeri a caso ripetibili (mulberry32). */
export function randomStream(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

// ───────────────────────────── lo studente ─────────────────────────────

/** Come è fatto uno studente finto. La «forza» su un'abilità è un numero: vedi `chance`. */
export interface Profile {
  readonly id: string;
  readonly name: string;
  readonly minutes: SessionMinutes;
  readonly days: number;
  /** Quello che sa già da scuola: si somma a `SCHOOL`. */
  readonly prior: number;
  /** Forza subito dopo la lezione. */
  readonly lesson: number;
  /** Forza a cui tende con tanta pratica. */
  readonly cap: number;
  /** Quanto si avvicina a `cap` con ogni esercizio (0-1). */
  readonly gain: number;
  /** In quanti giorni dimentica metà di quello che ha imparato, dopo il primo giorno di pratica; raddoppia (circa) a ogni giorno di pratica in più. */
  readonly memory: number;
  /** Quanto cambia da un'abilità all'altra (deviazione standard della forza). */
  readonly spread: number;
  /** Quanto ci mette: 1 = i minuti scritti sulle lezioni, 60-160 secondi a esercizio. */
  readonly pace: number;
  /** Finito il tempo della lezione, la finisce lo stesso se mancano al più questi minuti; se no «Continua domani». */
  readonly overrun: number;
  /** Quando non sa rispondere: quante volte tocca «Non lo so», quante apre un indizio. */
  readonly giveUp: number;
  readonly hints: number;
  /** Quanto ricorda le flashcard: giorni per dimenticarne metà dopo la prima volta. */
  readonly cardMemory: number;
  /** Se l'esercizio dà la possibilità di fare questo errore, lo fa (90%). */
  readonly alwaysWrong?: ErrorCode;
  /** I giorni (da 1) in cui non apre l'app. */
  readonly away?: (day: number) => boolean;
  /** Se sbaglia un esercizio su una lezione mai fatta, quante volte tocca «Torna alla lezione» per darle un'occhiata. */
  readonly curious?: number;
  /** I giorni in cui chiude l'app appena finita la lezione, senza fare gli esercizi. */
  readonly leaves?: (day: number) => boolean;
  /** I moduli su cui usa «Lo so già» il primo giorno, e quanto li sa davvero in media. */
  readonly knows?: { readonly modules: readonly ModuleCode[]; readonly strength: number };
  /** I giorni in cui, dopo Oggi, fa una simulazione del TOL. */
  readonly examDays?: readonly number[];
  /** I giorni in cui, dopo Oggi, fa dieci esercizi «4 · TOL» di ripasso misto sui moduli già studiati. */
  readonly tolDays?: (day: number) => boolean;
  readonly tracks?: readonly TrackId[];
  /** Lezioni già completate prima di cominciare, quasi tutte: per guardare la fine del programma. */
  readonly startAfter?: LessonCode;
}

/** Che cosa resta della scuola, prima delle lezioni, a uno studente di quarta AFM: algebra sì, goniometria quasi niente. */
const SCHOOL: Readonly<Record<string, number>> = {
  "V1.M01": -0.5, "V1.M02": 0, "V1.M03": 0, "V1.M04": 0, "V1.M05": 0, "V1.M06": -0.5, "V1.M07": 0, "V1.M08": -1, "V1.M09": -1.5, "V1.M10": -3, "V1.M11": -1,
  "V1.M12": -0.5, "V1.M13": -1.5, "V1.M14": -0.5, "V1.M15": -2,
};
/** I Volumi 2 e 3 non li ha mai visti. */
const NEVER_SEEN = -4;

/** Quanto è difficile un livello, nella stessa scala della forza. */
const DIFFICULTY: Readonly<Record<Level, number>> = { 1: -1, 2: 0, 3: 1, 4: 1.5, 5: 2.5 };
/** Quanto dura un esercizio, in secondi, per livello. */
const SECONDS: Readonly<Record<Level, number>> = { 1: 60, 2: 100, 3: 150, 4: 160, 5: 300 };
const FEEDBACK_SECONDS = 40;
const CARD_SECONDS = 20;
const DAY = 86_400_000;

interface Memory {
  strength: number;
  at: number;
  /** In quanti giorni diversi ci ha lavorato. */
  practised: number;
  lastDate: string;
}

class Student {
  readonly random: () => number;
  private readonly skills = new Map<SkillCode, Memory>();
  private readonly cards = new Map<string, { at: number; halfLife: number }>();
  private readonly talent = new Map<SkillCode, number>();
  private readonly studied = new Set<SkillCode>();

  constructor(readonly profile: Profile, seed: number) {
    this.random = randomStream(seed);
  }

  private normal(): number {
    return Math.sqrt(-2 * Math.log(1 - this.random())) * Math.cos(2 * Math.PI * this.random());
  }

  /** Certe abilità gli vengono meglio di altre: sempre le stesse. */
  private bent(skill: SkillCode): number {
    let value = this.talent.get(skill);
    if (value === undefined) {
      value = this.normal() * this.profile.spread;
      this.talent.set(skill, value);
    }
    return value;
  }

  private floor(skill: SkillCode): number {
    const { prior, knows } = this.profile;
    const module = moduleOf(skill);
    if (knows?.modules.includes(module)) return knows.strength + this.bent(skill);
    const school = SCHOOL[module];
    return (school === undefined ? NEVER_SEEN : school + prior) + this.bent(skill);
  }

  /** La forza di adesso: quello che ha imparato sopra la base si dimezza con il tempo. */
  strength(skill: SkillCode): number {
    const base = this.floor(skill);
    const memory = this.skills.get(skill);
    if (!memory) {
      // Un composto mai studiato vale quanto le sue parti, meno un po': le idee ci sono, metterle insieme no.
      const parts = generatorOfSkill(skill)?.parts;
      return parts ? Math.max(base, parts.reduce((sum, part) => sum + this.strength(part), 0) / parts.length - 0.7) : base;
    }
    const halfLife = this.profile.memory * 1.8 ** (memory.practised - 1);
    return base + (memory.strength - base) * 0.5 ** ((clock.now - memory.at) / DAY / halfLife);
  }

  /** La probabilità vera di fare giusto un esercizio di quel livello, adesso. */
  chance(skill: SkillCode, level: Level): number {
    return 1 / (1 + Math.exp(DIFFICULTY[level] - this.strength(skill)));
  }

  private learn(skill: SkillCode, strength: number): void {
    const date = state.today();
    const before = this.skills.get(skill);
    this.skills.set(skill, { strength, at: clock.now, practised: (before?.practised ?? 0) + (before?.lastDate === date ? 0 : 1), lastDate: date });
  }

  /** Ha finito la lezione. Se le mancavano dei prerequisiti (`missing`), ne ha capito meno. */
  study(skills: readonly SkillCode[], missing: number): void {
    for (const skill of skills) {
      this.studied.add(skill);
      this.learn(skill, Math.max(this.strength(skill), this.profile.lesson - Math.min(missing, 3) * 0.5 + this.bent(skill)));
    }
  }

  /** Qualcuno gliel'ha spiegata: la lezione, oppure la scuola se è un modulo che sa già. */
  private taught(skill: SkillCode): boolean {
    return this.studied.has(skill) || (this.profile.knows?.modules.includes(moduleOf(skill)) ?? false);
  }

  /** Ha fatto un esercizio e guardato l'esito. Senza la lezione le sole soluzioni insegnano meno, e non portano lontano. */
  practise(skill: SkillCode, correct: boolean): void {
    const { cap, lesson, gain } = this.profile;
    const taught = this.taught(skill);
    const now = this.strength(skill);
    const top = (taught ? cap : lesson - 1) + this.bent(skill);
    this.learn(skill, now + Math.max(top - now, 0) * (taught ? gain : gain / 2) * (correct ? 1 : 0.7));
  }

  /** Il voto che si dà su una flashcard. */
  grade(card: string): 0 | 1 | 2 {
    const seen = this.cards.get(card);
    // La prima volta è fresca di lezione.
    const recall = seen ? 0.5 ** ((clock.now - seen.at) / DAY / seen.halfLife) : 0.8;
    const knew = this.random() < recall;
    this.cards.set(card, { at: clock.now, halfLife: knew ? (seen?.halfLife ?? this.profile.cardMemory / 2) * 2 : this.profile.cardMemory });
    return knew ? (this.random() < 0.8 ? 2 : 1) : 0;
  }

  /** Decide che cosa rispondere: `pick` 0 = giusta, k = k-esima sbagliata prevista, null = «Non lo so». */
  decide(exercise: Exercise, choices: number | null): { pick: number | null; hints: number } {
    const wrongs = expectedWrongs(exercise.answer);
    const fixed = this.profile.alwaysWrong ? wrongs.findIndex((wrong) => wrong.error === this.profile.alwaysWrong) : -1;
    if (fixed >= 0 && (choices === null || fixed < choices - 1) && this.random() < 0.9) return { pick: fixed + 1, hints: 0 };
    if (this.random() < this.chance(skillOf(exercise.generator), exercise.level)) return { pick: 0, hints: 0 };
    let hints = 0;
    if (this.random() < this.profile.hints) {
      hints = this.random() < 0.5 ? 1 : 2;
      if (this.random() < 0.25 * hints) return { pick: 0, hints };
    }
    // Su una cosa mai spiegata si arrende più spesso: tre volte su cinque almeno.
    const skill = skillOf(exercise.generator);
    if (this.random() < (this.taught(skill) ? this.profile.giveUp : Math.max(this.profile.giveUp, 0.6))) return { pick: null, hints };
    // Con le opzioni tira a indovinare; se scrive, fa uno degli errori tipici.
    if (choices !== null) return { pick: Math.floor(this.random() * choices), hints };
    return { pick: wrongs.length > 0 ? 1 + Math.floor(this.random() * wrongs.length) : 1, hints };
  }
}

// ───────────────────────────── il diario di quello che è successo ─────────────────────────────

export type Phase = "ripasso" | "lezione" | "punti deboli" | "dopo la lezione" | "controllo" | "tol";

/** Un esercizio proposto dall'app e fatto dallo studente. */
export interface Done {
  readonly day: number;
  readonly phase: Phase;
  readonly generator: GeneratorCode;
  readonly skill: SkillCode;
  readonly level: Level;
  /** Testo e, se ci sono, opzioni: due esercizi con la stessa chiave sono lo stesso esercizio. */
  readonly key: string;
  readonly outcome: "correct" | "wrong" | "skipped";
  readonly error: string | null;
  /** Il livello di padronanza mostrato prima della risposta. */
  readonly mastery: MasteryLevel;
  /** La lezione dell'abilità era completata, o coperta da «Lo so già»? */
  readonly studied: boolean;
  readonly composed: boolean;
  /** La probabilità vera di farlo giusto. */
  readonly chance: number;
  /** Di quanti giorni era in ritardo sul ripasso (negativo: in anticipo); null se l'abilità non era mai stata toccata. */
  readonly late: number | null;
  /** Nei punti deboli: in questo esercizio si può fare l'errore per cui è stato scelto? */
  readonly aimed: boolean;
}

/** Quello che si sa di un esercizio prima della risposta. */
type Before = Pick<Done, "mastery" | "chance" | "late" | "aimed">;

export interface DayLog {
  readonly day: number;
  readonly date: string;
  readonly minutes: number;
  readonly lesson: LessonCode | null;
  readonly lessonDone: boolean;
  /** Minuti passati davvero, per fase (secondo il passo dello studente). */
  readonly spent: Readonly<Record<string, number>>;
  /** Le flashcard ripassate, con il voto. */
  readonly cards: readonly { readonly card: string; readonly grade: 0 | 1 | 2 }[];
  /** In scadenza prima della sessione: abilità (solo quelle che Oggi può proporre) e flashcard. */
  readonly dueSkills: number;
  readonly dueCards: number;
  readonly exercises: readonly Done[];
}

/** La fotografia di un'abilità in un certo giorno: che cosa dice Tu e com'è davvero. */
export interface SkillSnapshot {
  readonly day: number;
  readonly skill: SkillCode;
  readonly shown: MasteryLevel;
  readonly evidence: number;
  /** Ultimo giorno di pratica e prossimo ripasso, come li mostra Tu. */
  readonly last: string | null;
  readonly due: string | null;
  /** Probabilità vera di fare giusti i livelli 2, 3 e 4. */
  readonly level2: number;
  readonly level3: number;
  readonly level4: number;
}

export interface ExamLog {
  readonly day: number;
  /** Punti su 25. */
  readonly points: number;
  readonly correct: number;
}

/** Quanti punti farebbe in media, quel giorno, in una simulazione del TOL (su 25). */
export interface Expected {
  readonly day: number;
  readonly points: number;
}

export interface Run {
  readonly profile: Profile;
  readonly seed: number;
  readonly days: readonly DayLog[];
  readonly snapshots: readonly SkillSnapshot[];
  readonly exams: readonly ExamLog[];
  readonly expected: readonly Expected[];
  /** I moduli per cui «Lo so già» è stato superato. */
  readonly passed: readonly ModuleCode[];
  readonly failedChecks: readonly ModuleCode[];
}

// ───────────────────────────── usare l'app ─────────────────────────────

let container: HTMLElement | null = null;

function unmount(): void {
  if (container) act(() => render(null, container as HTMLElement));
  container?.remove();
  container = null;
}

function mount(node: ComponentChild): HTMLElement {
  unmount();
  const root = document.createElement("div");
  document.body.append(root);
  container = root;
  act(() => render(node, root));
  return root;
}

const plain = (element: Element | null | undefined): string => element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
const buttonNamed = (root: Element, name: string): HTMLButtonElement | undefined => [...root.querySelectorAll("button")].find((node) => plain(node) === name);

function press(root: Element, name: string): void {
  const button = buttonNamed(root, name);
  if (!button) throw new Error(`Non trovo il pulsante «${name}» in: ${plain(root).slice(0, 400)}`);
  if (button.disabled) throw new Error(`Il pulsante «${name}» è spento.`);
  act(() => button.click());
}

function type(input: HTMLInputElement, text: string): void {
  act(() => {
    input.value = text;
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
}

/** Un numero come lo scrive chi studia: con la virgola dove l'esercizio vuole un decimale. */
function written(expr: Expr): string {
  if (expr.kind === "num" && expr.decimals !== undefined) return (Number(expr.value.n) / Number(expr.value.d)).toFixed(expr.decimals).replace(".", ",");
  if (expr.kind === "mul") return expr.factors.map((factor) => (factor.kind === "num" && factor.decimals !== undefined ? written(factor) : `(${plainText(factor)})`)).join("*");
  return plainText(expr);
}

/** La risposta giusta (`pick` 0) o la k-esima sbagliata prevista, scritta come la scriverebbe Andrea; null se si risponde in altro modo. */
function writtenAnswer(exercise: Exercise, pick: number): Response | null {
  const { answer } = exercise;
  if (answer.kind === "choice" || answer.kind === "truefalse" || answer.kind === "ordering") return null;
  const value = pick === 0 ? answer.correct : answer.wrong[pick - 1]?.value;
  // Il valore viene dalla stessa risposta: il suo tipo segue `kind`.
  switch (answer.kind) {
    case "number":
    case "expression":
      return { kind: "text", text: written(value as Expr) };
    case "limit":
      return { kind: "text", text: limitText(value as LimitValue) };
    case "set":
      return { kind: "text", text: periodicText(value as SolutionSet, answer.variable) };
    case "matrix":
      return { kind: "matrix", cells: (value as Matrix).rows.map((row) => row.map((entry) => written(entry))) };
  }
}

/** L'esercizio sullo schermo, ricavato dal codice nell'angolo (generatore, livello, seme). */
function exerciseShown(view: Element): Exercise {
  const [, code, level, seed] = /(V\d+\.M\d+\.A\d+\.g\d+) · livello (\d) · seme (\d+)/.exec(plain(view.querySelector(".exercise-code"))) ?? [];
  const generator = findGenerator(code ?? "");
  if (!generator) throw new Error(`Nessun esercizio sullo schermo: ${plain(view).slice(0, 300)}`);
  return generateExercise(generator, Number(level) as Level, Number(seed));
}

/** Rimette in ordine un riordino con le frecce «su», un posto alla volta. */
function sortWithArrows(view: Element, size: number): void {
  const order = (): number[] => [...view.querySelectorAll(".reorder [data-item]")].map((item) => Number(item.getAttribute("data-item")));
  for (let guard = 0; guard < size * size + 5; guard += 1) {
    const now = order();
    const wrong = now.findIndex((item, place) => item !== place);
    if (wrong < 0) return;
    const from = now.indexOf(wrong);
    const up = view.querySelectorAll(".reorder [data-item]")[from]?.querySelector<HTMLButtonElement>('button[aria-label^="Sposta su"]');
    if (!up || up.disabled) throw new Error("Riordino: la freccia «su» non c'è.");
    act(() => up.click());
  }
}

/** Fa l'esercizio che si vede: decide, risponde come si risponde nell'app, e controlla che l'esito sia quello voluto. */
function answerExercise(view: Element, student: Student): { exercise: Exercise; outcome: Done["outcome"]; error: string | null } {
  const exercise = exerciseShown(view);
  const { answer } = exercise;
  const isLampo = view.closest(".box-question") !== null;
  const options = shownAsChoice(exercise, isLampo) ? choiceOptions(exercise) : null;
  const decision = student.decide(exercise, options?.length ?? null);
  for (let i = 0; i < decision.hints; i += 1) press(view, `Indizio ${i + 1} di 2`);
  const profile = student.profile;
  let pick = decision.pick;
  // Una risposta che non si riesce a scrivere, o che l'app leggerebbe in un altro modo, diventa «Non lo so».
  const text = pick === null || options ? null : writtenAnswer(exercise, pick);
  if (text && pick !== null) {
    const outcome = evaluateResponse(exercise, text).outcome;
    const fits = text.kind !== "matrix" || text.cells.flat().length === view.querySelectorAll("input.answer-input").length;
    if (!fits || outcome !== (pick === 0 ? "correct" : "wrong")) pick = null;
  }
  // Le domande lampo sono già nei minuti scritti sulla lezione.
  const pass = (seconds: number): void => (isLampo ? undefined : clock.advance(seconds * profile.pace * 1000));
  pass((pick === null ? 45 : SECONDS[exercise.level]) * (0.8 + 0.4 * student.random()));
  if (pick === null) press(view, "Non lo so");
  else {
    if (options) {
      const wanted = options.some((option) => option.index === pick) ? pick : 1;
      const place = options.findIndex((option) => option.index === wanted);
      const node = view.querySelectorAll<HTMLElement>('[aria-label="Risposte possibili"] .option')[place];
      if (!node) throw new Error(`Manca l'opzione ${place + 1} di ${exercise.generator}.`);
      act(() => node.click());
    } else if (answer.kind === "truefalse") press(view, (pick === 0) === answer.correct ? "Vero" : "Falso");
    else if (answer.kind === "ordering") {
      if (pick === 0) sortWithArrows(view, answer.items.length);
    } else if (text?.kind === "text") type(view.querySelector("input.answer-input") as HTMLInputElement, text.text);
    else if (text?.kind === "matrix") {
      text.cells.flat().forEach((cell, index) => type(view.querySelectorAll("input.answer-input")[index] as HTMLInputElement, cell));
    }
    press(view, "Conferma");
  }
  const last = state.attempts.value.at(-1);
  if (!last || last.seed !== exercise.seed || last.generator !== exercise.generator) throw new Error(`${exercise.generator}, seme ${exercise.seed}: il tentativo non è nel registro.`);
  if (pick !== null && last.outcome !== (pick === 0 ? "correct" : "wrong")) throw new Error(`${exercise.generator}, livello ${exercise.level}, seme ${exercise.seed}: esito ${last.outcome}, atteso ${pick === 0 ? "giusta" : "sbagliata"}.`);
  if (last.outcome !== "correct") pass(FEEDBACK_SECONDS);
  student.practise(skillOf(exercise.generator), last.outcome === "correct");
  return { exercise, outcome: last.outcome, error: last.error };
}

/** «Torna alla lezione»: la apre, guarda, torna indietro. La schermata vera segna da sola la lezione come cominciata. */
function glance(code: LessonCode): void {
  const page = document.createElement("div");
  document.body.append(page);
  act(() => render(h(LessonView, { code }), page));
  clock.advance(30_000);
  act(() => render(null, page));
  page.remove();
}

/** Una serie di esercizi dall'inizio alla fine: risponde e preme il pulsante per andare avanti. */
function doSeries(root: Element, student: Student, note: (exercise: Exercise, result: Before & Pick<Done, "outcome" | "error">) => void): void {
  // I tre errori più frequenti del diario: nei punti deboli gli esercizi li seguono a turno.
  const targets = trainableErrors(3).map(({ code }) => code);
  for (;;) {
    const view = root.querySelector(".series .exercise");
    if (!view) throw new Error(`Nessuna serie sullo schermo: ${plain(root).slice(0, 300)}`);
    const [, position, total] = /Esercizio (\d+) di (\d+)/.exec(plain(root.querySelector(".series-position"))) ?? [];
    const shown = exerciseShown(view);
    const skill = skillOf(shown.generator);
    const due = state.masteries.value.get(skill)?.due;
    const before: Before = { mastery: masteryOf(state.masteries.value, skill), chance: student.chance(skill, shown.level), late: due ? daysBetween(due, state.today()) : null, aimed: errorCodesOf(shown.answer).includes(targets[(Number(position) - 1) % Math.max(targets.length, 1)] ?? "") };
    const { exercise, outcome, error } = answerExercise(view, student);
    note(exercise, { outcome, error, ...before });
    const lesson = generatorOfSkill(skill)?.lesson;
    const { curious } = student.profile;
    if (curious !== undefined && outcome !== "correct" && lesson && isWritten(lesson) && !lessonCovered(lesson) && student.random() < curious) glance(lesson);
    const next = view.querySelector<HTMLButtonElement>(".exercise-actions .button-primary");
    if (!next) throw new Error("Manca il pulsante per andare avanti.");
    act(() => next.click());
    if (position === total) return;
  }
}

const isStudied = (generator: GeneratorInfo): boolean => lessonCovered(generator.lesson);

/** Il testo e le opzioni (in ordine alfabetico): certe abilità hanno sempre la stessa domanda e cambiano le risposte. */
const exerciseKey = (exercise: Exercise): string => [exercise.prompt, ...(choiceOptions(exercise) ?? []).map((option) => option.content).sort()].join(" | ");

function doneRow(day: number, phase: Phase, exercise: Exercise, result: Before & Pick<Done, "outcome" | "error">): Done {
  const info = generatorInfos.find((g) => g.code === exercise.generator) as GeneratorInfo;
  return {
    day, phase, generator: exercise.generator, skill: info.skill, level: exercise.level, key: exerciseKey(exercise), ...result,
    studied: isStudied(info), composed: info.parts !== undefined,
  };
}

/** Quante abilità in scadenza Oggi può proporre: contate con le stesse funzioni della schermata. */
const reviewable = (): number => dueGenerators(state.today()).length;

/** Il mazzo di flashcard del ripasso. */
function doCards(root: Element, student: Student): DayLog["cards"] {
  // In fondo quelle mai viste dei moduli «Lo so già», che riempiono il tempo che avanza.
  const cards = [...dueFlashcards(), ...spareFlashcards()];
  const done: { card: string; grade: 0 | 1 | 2 }[] = [];
  while (root.querySelector(".flashcard")) {
    const [, position] = /Flashcard (\d+) di/.exec(plain(root.querySelector(".flashcard"))) ?? [];
    const card = cards[Number(position) - 1] ?? "";
    clock.advance(CARD_SECONDS * student.profile.pace * 1000);
    press(root, "Mostra il retro");
    const grade = student.grade(card);
    press(root, GRADE_LABELS[grade]);
    if (state.reviews.value.at(-1)?.card !== card) throw new Error(`Flashcard: attesa ${card}, registrata ${state.reviews.value.at(-1)?.card}.`);
    done.push({ card, grade });
  }
  return done;
}

/** Le abilità di una lezione che hanno un generatore. */
function skillsTaught(code: LessonCode): SkillCode[] {
  const planned = findPlannedLesson(code);
  return planned ? generatorsOfLesson(planned).map((generator) => generator.skill) : [];
}

/** La lezione: un tratto alla volta, la domanda che lo chiude, fino alla fine o finché il tempo è finito. Dice se l'ha completata. */
function doLesson(root: HTMLElement, code: LessonCode, student: Student, budget: number): boolean {
  const lesson = loadLesson(code);
  if (!lesson) throw new Error(`La lezione ${code} non c'è.`);
  const chunks = lessonChunks(lesson);
  const perChunk = (lesson.meta.minutes * 60_000 * student.profile.pace) / chunks.length;
  const startedAt = clock.now;
  const resumed = (state.lessonProgress.value[code]?.reached ?? 1) > 1;
  const missing = missingPrerequisites(code).length;
  for (let first = true; ; first = false) {
    const reached = state.lessonProgress.value[code]?.reached ?? 1;
    // Riprendendo, il tratto riaperto è già stato letto: gli dà solo un'occhiata.
    clock.advance(first && resumed ? 60_000 : perChunk);
    const views = [...root.querySelectorAll(".lesson-chunk")].at(-1)?.querySelectorAll(".box-question");
    const question = views?.[views.length - 1];
    if (question) answerQuestion(question, student);
    const left = ((chunks.length - reached) * perChunk) / 60_000;
    const over = (clock.now - startedAt) / 60_000 >= budget;
    if (over && left > student.profile.overrun && buttonNamed(root, "Continua domani")) {
      press(root, "Continua domani");
      return false;
    }
    if (reached >= chunks.length) {
      press(root, "Ho finito la lezione");
      student.study(skillsTaught(code), missing);
      press(root, "Vai agli esercizi");
      return true;
    }
    press(root, "Continua");
  }
}

/** Una domanda lampo: da un generatore (come un esercizio) oppure scritta a mano nella lezione. */
function answerQuestion(question: Element, student: Student): void {
  if (question.querySelector(".exercise-code")) {
    if (buttonNamed(question, "Conferma")) answerExercise(question, student);
    return;
  }
  if (!buttonNamed(question, "Conferma")) return;
  // Alle domande scritte a mano, che non contano per la padronanza, risponde a caso.
  const options = question.querySelectorAll<HTMLElement>(".options .option");
  act(() => options[Math.floor(student.random() * options.length)]?.click());
  press(question, "Conferma");
}

const PHASES: readonly Phase[] = ["ripasso", "lezione", "dopo la lezione", "punti deboli"];

/** Una sessione di Oggi, dalla scelta della durata alla chiusura. */
function todaySession(day: number, student: Student): DayLog {
  const root = mount(h(Oggi, {}));
  const { minutes } = student.profile;
  const due = { dueSkills: reviewable(), dueCards: dueFlashcards().length };
  press(root, `${minutes} min`);
  press(root, "Inizia la sessione");
  const startedAt = clock.now;
  const session = state.todaySession.value;
  if (!session) throw new Error("La sessione non è cominciata.");
  const exercises: Done[] = [];
  const spent: Record<string, number> = {};
  let cards: DayLog["cards"] = [];
  let lessonDone = false;
  for (;;) {
    const phase = state.todaySession.value?.phase ?? 4;
    if (phase >= 4) break;
    if (phase >= 2 && student.profile.leaves?.(day)) {
      press(root, "Esci e riprendi dopo");
      break;
    }
    const from = clock.now;
    const name = PHASES[phase] as Phase;
    const note = (exercise: Exercise, result: Parameters<typeof doneRow>[3]): void => void exercises.push(doneRow(day, name, exercise, result));
    if (phase === 1 && session.lesson) {
      const budget = Number(/Tempo previsto: (\d+) minuti/.exec(plain(root))?.[1] ?? 0);
      lessonDone = doLesson(root, session.lesson, student, budget);
    } else {
      if (phase === 0) cards = doCards(root, student);
      // Finite le flashcard la fase continua con gli esercizi, se ce ne sono.
      if ((state.todaySession.value?.phase ?? 4) === phase && root.querySelector(".series .exercise")) doSeries(root, student, note);
    }
    if ((state.todaySession.value?.phase ?? 4) === phase) throw new Error(`Giorno ${day}: la fase «${name}» non finisce.`);
    spent[name] = (clock.now - from) / 60_000;
  }
  if (!student.profile.leaves?.(day) && !plain(root).includes("Sessione completata")) throw new Error(`Giorno ${day}: manca la chiusura.`);
  unmount();
  return { day, date: state.today(), minutes, lesson: session.lesson, lessonDone, spent: { ...spent, tutto: (clock.now - startedAt) / 60_000 }, cards, ...due, exercises };
}

/** Il controllo «Lo so già» di un modulo, con la schermata vera. */
function knownCheck(module: ModuleCode, day: number, student: Student, exercises: Done[]): boolean {
  if (!canCheckModule(module)) throw new Error(`${module}: il controllo «Lo so già» non si può fare.`);
  const root = mount(h(Practice, { id: `controllo ${module} ${day}`, plan: knownCheckPlan(module) }));
  doSeries(root, student, (exercise, result) => void exercises.push(doneRow(day, "controllo", exercise, result)));
  unmount();
  return state.checks.value.at(-1)?.passed ?? false;
}

/** Una simulazione del TOL, con le funzioni vere (la schermata l'ha provata la chat 8). */
function exam(day: number, student: Student): ExamLog {
  const picks = composeExam(state.randomSeed(), { infos: generatorInfos, find: findGenerator });
  let session = newExam(state.newId(), clock.now, picks);
  const exerciseOf = (question: { generator: GeneratorCode; level: Level; seed: number }): Exercise => {
    const generator = findGenerator(question.generator);
    if (!generator) throw new Error(`Manca ${question.generator}.`);
    return generateExercise(generator, question.level, question.seed);
  };
  session.questions.forEach((question, index) => {
    const exercise = exerciseOf(question);
    const decision = student.decide(exercise, 5);
    session = goToQuestion(session, index);
    session = addTime(session, 150_000);
    clock.advance(150_000);
    if (decision.pick !== null) session = chooseOption(session, decision.pick);
  });
  const rows = examAttempts(session, exerciseOf, clock.now);
  for (const row of rows) {
    state.recordAttempt(row);
    if (row.skill) student.practise(row.skill, row.outcome === "correct");
  }
  const result = examResult(state.attempts.value, session.id);
  return { day, points: (result?.total.quarters ?? 0) / 4, correct: rows.filter((row) => row.outcome === "correct").length };
}

/** Venti prove, sempre le stesse per tutti: servono solo a stimare il punteggio, non finiscono nel registro. */
let samplePicks: readonly ReturnType<typeof composeExam>[number][] | null = null;
const SAMPLE = 20;

/** I punti attesi in una simulazione: la somma delle probabilità di sapere ogni quesito. Tirare a caso vale zero in media. */
function expectedPoints(student: Student): number {
  samplePicks ??= Array.from({ length: SAMPLE }, (_, seed) => composeExam(seed + 1, { infos: generatorInfos, find: findGenerator })).flat();
  return samplePicks.reduce((sum, pick) => sum + student.chance(skillOf(pick.generator), pick.level), 0) / SAMPLE;
}

/** Dieci esercizi di ripasso misto al livello «4 · TOL» sui moduli già studiati (scheda Esercizi, scelta di Andrea). */
function tolPractice(day: number, student: Student, exercises: Done[]): void {
  const studied = new Set(generatorInfos.filter(isStudied).map((g) => moduleOf(g.code)));
  if (studied.size < 2) return;
  const pool = generatorInfos.filter((g) => studied.has(moduleOf(g.code)));
  const items = seriesItems(pool, 10, 4);
  if (items.length === 0) return;
  const root = mount(h(Practice, { id: `tol ${day}`, plan: { title: "Ripasso misto", items, endless: false, context: "esercizi", lesson: null, check: null } }));
  doSeries(root, student, (exercise, result) => void exercises.push(doneRow(day, "tol", exercise, result)));
  unmount();
}

/** Segna completate, nell'ordine, tutte le lezioni del Volume 1 fino a `last` compresa: una al giorno, prima dell'inizio. */
function completeUntil(last: LessonCode, start: string): void {
  const written = generatorInfos.flatMap((g) => (isLessonCode(g.lesson) ? [g.lesson] : []));
  const codes = [...new Set(written)].filter((code) => code.startsWith("V1.")).sort();
  const upTo = codes.slice(0, codes.indexOf(last) + 1);
  upTo.forEach((code, index) => {
    const at = `${addDays(start, index - upTo.length)}T16:00:00.000Z`;
    state.saveLessonProgress({ code, reached: 99, completed: true, startedAt: at, updatedAt: at, completedAt: at });
  });
}

/** Riporta l'app com'è il primo giorno. */
function reset(tracks: readonly TrackId[]): void {
  unmount();
  state.attempts.value = [];
  state.lessonProgress.value = {};
  state.days.value = [];
  state.reviews.value = [];
  state.checks.value = [];
  state.settings.value = { ...defaultSettings(), tracks };
  state.backupInfo.value = emptyBackup();
  state.todaySession.value = null;
  state.examSession.value = null;
  state.dataLoaded.value = true;
  state.screen.value = { kind: "home" };
}

/** Il testo di una schermata, com'è adesso; con `fresh` in un'app appena installata. */
export function looking(node: ComponentChild, fresh = true): string {
  if (fresh) reset(["V1"]);
  const text = plain(mount(node));
  unmount();
  return text;
}

/** Le sei di sera del giorno `day` (da 1), ora locale. */
const evening = (start: string, day: number): number => new RealDate(`${addDays(start, day - 1)}T18:00:00`).getTime();

export interface Options {
  readonly seed: number;
  /** Il primo giorno, AAAA-MM-GG. */
  readonly start?: string;
  /** Ogni quanti giorni fotografare la padronanza (e sempre l'ultimo). */
  readonly every?: number;
  readonly progress?: (day: number) => void;
}

/** Tutti i dati dell'app alla fine di una simulazione, come li metterebbe in un backup. */
export const savedData = (): Promise<StoredData> => state.currentData();

/** Fa studiare uno studente per tutti i suoi giorni. */
export function simulate(profile: Profile, { seed, start = "2027-01-04", every = 5, progress }: Options): Run {
  reset(profile.tracks ?? ["V1"]);
  clock.now = evening(start, 1);
  // Il caso dell'app (semi degli esercizi, punti deboli) e quello dello studente sono separati.
  Math.random = randomStream(seed * 7919 + 1);
  const student = new Student(profile, seed * 104_729 + 2);
  const days: DayLog[] = [];
  const snapshots: SkillSnapshot[] = [];
  const exams: ExamLog[] = [];
  const expected: Expected[] = [];
  const passed: ModuleCode[] = [];
  const failedChecks: ModuleCode[] = [];
  if (profile.startAfter) completeUntil(profile.startAfter, start);
  for (let day = 1; day <= profile.days; day += 1) {
    clock.now = evening(start, day);
    // L'app si riapre: la padronanza si ricalcola con la data di oggi.
    state.attempts.value = [...state.attempts.value];
    if (!profile.away?.(day)) {
      const extra: Done[] = [];
      if (day === 1) for (const module of profile.knows?.modules ?? []) (knownCheck(module, day, student, extra) ? passed : failedChecks).push(module);
      const log = todaySession(day, student);
      if (profile.tolDays?.(day)) tolPractice(day, student, extra);
      if (profile.examDays?.includes(day)) exams.push(exam(day, student));
      days.push({ ...log, exercises: [...log.exercises, ...extra] });
    }
    if (day % every === 0 || day === profile.days) {
      expected.push({ day, points: expectedPoints(student) });
      const map = state.masteries.value;
      for (const info of generatorInfos) {
        const mastery = map.get(info.skill);
        if (!mastery) continue;
        snapshots.push({
          day, skill: info.skill, shown: mastery.level, evidence: mastery.evidence, last: mastery.lastDate, due: mastery.due,
          level2: student.chance(info.skill, 2), level3: student.chance(info.skill, 3), level4: student.chance(info.skill, 4),
        });
      }
    }
    progress?.(day);
  }
  return { profile, seed, days, snapshots, exams, expected, passed, failedChecks };
}

// ───────────────────────────── gli studenti ─────────────────────────────

const modulesFrom = (first: number, last: number): ModuleCode[] => Array.from({ length: last - first + 1 }, (_, i) => `V1.M${String(first + i).padStart(2, "0")}` as ModuleCode);

/** Uno studente medio: gli altri si descrivono per differenza. */
const average = { minutes: 40, days: 60, prior: 0, lesson: 1.6, cap: 3.2, gain: 0.2, memory: 10, spread: 0.6, pace: 1, overrun: 5, giveUp: 0.3, hints: 0.25, cardMemory: 5 } as const;
const good = { ...average, prior: 1, lesson: 2.8, cap: 4, gain: 0.25, memory: 20, spread: 0.5, hints: 0.1, cardMemory: 8 } as const;

export const STUDENTS: readonly Profile[] = [
  { ...good, id: "bravo", name: "Bravo e costante", pace: 0.9 },
  { ...average, id: "principiante", name: "Principiante", prior: -1, lesson: 0.3, cap: 2.2, gain: 0.15, memory: 6, pace: 1.3, giveUp: 0.4, hints: 0.4, cardMemory: 3 },
  { ...good, id: "errore-fisso", name: "Sbaglia sempre il meno davanti alla parentesi", alwaysWrong: "CALC.MENO_PARENTESI" },
  { ...average, id: "assente", name: "Medio, salta i giorni 21-30", away: (day) => day >= 21 && day <= 30 },
  { ...average, id: "lo-so-gia", name: "«Lo so già» su V1.M01-M07", spread: 0.9, knows: { modules: modulesFrom(1, 7), strength: 2.6 } },
  { ...good, id: "tol", name: "TOL in quattro settimane", minutes: 60, days: 28, lesson: 2.2, cap: 3.6, memory: 14, examDays: [1, 7, 14, 21, 28], tolDays: (day) => day % 3 === 0 },
  { ...good, id: "tutto-noto", name: "«Lo so già» su tutti i moduli", days: 30, spread: 0.3, knows: { modules: modulesFrom(1, 15), strength: 5 } },
  { ...average, id: "medio", name: "Medio, 40 minuti" },
  { ...average, id: "curioso", name: "Medio, a volte tocca «Torna alla lezione»", curious: 0.3 },
  { ...average, id: "medio-domani", name: "Medio, 40 minuti, a tempo finito «Continua domani»", overrun: 0 },
  { ...average, id: "medio-20", name: "Medio, 20 minuti", minutes: 20 },
  { ...average, id: "medio-60", name: "Medio, 60 minuti", minutes: 60 },
];
