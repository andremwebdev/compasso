// Che cosa si misura nelle giornate degli studenti finti (controllo generale 9, docs/controllo/parte-09.md):
// la tabella delle misure, il diario giorno per giorno e le prove che dicono, difetto per difetto, se c'è
// ancora. Qui non si usa l'app per decidere niente: si contano le righe registrate da controllo-09-studente.ts.

import { h } from "preact";
import { rampLevels } from "../../src/app/oggi/plan";
import { LessonView } from "../../src/app/schermate/LessonView";
import { Oggi } from "../../src/app/schermate/Oggi";
import { loadLesson } from "../../src/contenuti";
import { findPlannedLesson } from "../../src/contenuti/programma";
import type { SkillCode } from "../../src/codici";
import { addDays, daysBetween, skillMasteries, type AttemptRecord } from "../../src/dati";
import { contentIndex } from "../../src/moduli/indice";
import { clock, looking, simulate, STUDENTS, type DayLog, type Done, type Profile, type Run } from "./controllo-09-studente";

const OGGI = new Set<string>(["ripasso", "dopo la lezione", "punti deboli"]);
const mean = (values: readonly number[]): number => (values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : Number.NaN);
const share = <T>(list: readonly T[], accept: (item: T) => boolean): number => (list.length > 0 ? (100 * list.filter(accept).length) / list.length : Number.NaN);

/** Gli esercizi proposti da Oggi (senza controlli «Lo so già» e ripasso misto), in ordine. */
const proposed = (run: Run): Done[] => run.days.flatMap((day) => day.exercises).filter((done) => OGGI.has(done.phase));

function groupBy<T>(list: readonly T[], key: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of list) (groups.get(key(item)) ?? groups.set(key(item), []).get(key(item)))?.push(item);
  return [...groups.values()];
}

/** Quanti giorni passano prima di rivedere la stessa cosa; chi non torna conta fino all'ultimo giorno. */
function waits<T extends { readonly day: number }>(groups: readonly T[][], end: number, from: number, accept: (item: T) => boolean): number[] {
  return groups.flatMap((items) =>
    items.flatMap((item, index) => (item.day >= from && item.day <= end - 14 && accept(item) ? [(items.slice(index + 1).find((next) => next.day > item.day)?.day ?? end) - item.day] : [])),
  );
}

/** Le abilità insegnate da una lezione finita, con il giorno. */
function taughtOn(run: Run): Map<SkillCode, number> {
  const days = new Map<SkillCode, number>();
  for (const day of run.days) {
    if (day.lessonDone) for (const done of day.exercises) if (done.phase === "dopo la lezione" && !days.has(done.skill)) days.set(done.skill, day.day);
  }
  return days;
}

/** Quante volte, nei punti deboli, l'abilità era già riuscita le ultime tre volte. */
function alreadyRight(run: Run): number {
  const before = new Map<SkillCode, boolean[]>();
  let useless = 0;
  let total = 0;
  for (const done of run.days.flatMap((day) => day.exercises)) {
    const last = before.get(done.skill) ?? [];
    if (done.phase === "punti deboli") {
      total += 1;
      if (last.length >= 3 && last.slice(-3).every(Boolean)) useless += 1;
    }
    before.set(done.skill, [...last, done.outcome === "correct"]);
  }
  return (100 * useless) / total;
}

/** Il numero più alto di sessioni di fila in cui i punti deboli propongono la stessa abilità. */
function longestRun(run: Run): number {
  let longest = 0;
  const running = new Map<SkillCode, number>();
  for (const day of run.days) {
    const today = new Set(day.exercises.filter((done) => done.phase === "punti deboli").map((done) => done.skill));
    for (const skill of [...running.keys()]) if (!today.has(skill)) running.delete(skill);
    for (const skill of today) {
      running.set(skill, (running.get(skill) ?? 0) + 1);
      longest = Math.max(longest, running.get(skill) ?? 0);
    }
  }
  return longest;
}

/** Dopo due errori di fila allo stesso livello, quante volte l'esercizio automatico dopo è più facile. */
function goesDown(run: Run): { times: number; down: number } {
  let times = 0;
  let down = 0;
  for (const list of groupBy(proposed(run), (done) => done.skill)) {
    list.forEach((done, index) => {
      const [a, b] = [list[index - 1], list[index - 2]];
      if (done.phase === "dopo la lezione" || !a || !b || a.level !== b.level || a.level === 1 || a.outcome === "correct" || b.outcome === "correct") return;
      times += 1;
      if (done.level < a.level) down += 1;
    });
  }
  return { times, down };
}

/** Le misure di una simulazione, con il nome come sta nella tabella. */
export function measures(run: Run): Record<string, number> {
  const { days, snapshots } = run;
  const end = run.profile.days;
  const all = proposed(run);
  const weak = all.filter((done) => done.phase === "punti deboli");
  const review = all.filter((done) => done.phase === "ripasso");
  const cards = groupBy(days.flatMap((day) => day.cards.map((card) => ({ ...card, day: day.day }))), (card) => card.card);
  const bySkill = groupBy(all, (done) => done.skill);
  const last = days.at(-1) as DayLog;
  const taught = taughtOn(run);
  const firstReview = [...taught].flatMap(([skill, day]) => (day >= 15 && day <= end - 14 ? [(all.find((done) => done.skill === skill && done.day > day)?.day ?? end) - day] : []));
  const now = snapshots.filter((shot) => shot.day === end);
  const mastered = now.filter((shot) => shot.shown === "padroneggiato");
  const able = now.filter((shot) => shot.level3 >= 0.9);
  const down = goesDown(run);
  let repeated = 0;
  for (const day of days) repeated += day.exercises.length - new Set(day.exercises.map((done) => done.generator + done.key)).size;
  return {
    "lezioni finite": days.filter((day) => day.lessonDone).length,
    "minuti a sessione": mean(days.map((day) => day.spent["tutto"] ?? 0)),
    "sessioni più corte di tre quarti della durata scelta, %": share(days, (day) => (day.spent["tutto"] ?? 0) < 0.75 * day.minutes),
    "abilità in scadenza, ultimo giorno": last.dueSkills,
    "flashcard in scadenza, ultimo giorno": last.dueCards,
    "esercizi di ripasso a sessione": review.length / days.length,
    "giorni dalla lezione al primo ripasso (lezioni dal giorno 15)": mean(firstReview),
    "giorni prima di rivedere un'abilità sbagliata nel ripasso": mean(waits(bySkill, end, 15, (done) => done.phase === "ripasso" && done.outcome !== "correct")),
    "giorni prima di rivedere una flashcard «Non la sapevo»": mean(waits(cards, end, 10, (card) => card.grade === 0)),
    "giorni prima di rivedere una flashcard «Subito»": mean(waits(cards, end, 10, (card) => card.grade === 2)),
    "ripasso: lezioni mai fatte, %": share(review, (done) => !done.studied),
    "punti deboli: lezioni mai fatte, %": share(weak, (done) => !done.studied),
    "esercizi dei Volumi 2 e 3": all.filter((done) => !done.skill.startsWith("V1.")).length,
    "punti deboli: l'errore da allenare si può fare, %": share(weak, (done) => done.aimed),
    "punti deboli: abilità già riuscita le ultime 3 volte, %": alreadyRight(run),
    "punti deboli: sessioni di fila con la stessa abilità": longestRun(run),
    "risposte giuste date prima della scadenza, %": share(all.filter((done) => done.outcome === "correct" && done.late !== null), (done) => (done.late ?? 0) < 0),
    "due errori di fila: il livello scende, %": down.times > 0 ? (100 * down.down) / down.times : Number.NaN,
    "automatica: riesce meno di 4 volte su 10, %": share(all.filter((done) => done.phase !== "dopo la lezione"), (done) => done.chance < 0.4),
    "primo giorno con un livello 4": all.find((done) => done.level === 4)?.day ?? Number.NaN,
    "livello 4 in Oggi, %": share(all, (done) => done.level === 4),
    "stesso esercizio due volte nello stesso giorno": repeated,
    "composti prima della loro lezione": all.filter((done) => done.composed && !done.studied).length,
    "Tu: abilità «padroneggiato»": mastered.length,
    "… che sbaglia almeno 3 volte su 10 al livello 3, %": share(mastered, (shot) => shot.level3 < 0.7),
    "abilità che sa davvero (9 su 10 al livello 3)": able.length,
    "… che Tu non dice «padroneggiato», %": share(able, (shot) => shot.shown !== "padroneggiato"),
    "punti attesi in una simulazione, su 25": run.expected.at(-1)?.points ?? Number.NaN,
    "bravura vera al livello 3, abilità studiate, %": 100 * mean(now.filter((shot) => taught.has(shot.skill)).map((shot) => shot.level3)),
  };
}

const MARKS = { correct: "+", wrong: "−", skipped: "?" } as const;

/** Che cosa ha proposto Oggi, un giorno per riga. */
export function diary(run: Run): string[] {
  return run.days.map((day) => {
    const list = (phase: string): string =>
      day.exercises
        .filter((done) => done.phase === phase)
        .map((done) => `${done.skill.replace("V1.", "")}·${done.level}${MARKS[done.outcome]}${done.studied ? "" : "!"}`)
        .join(" ") || "—";
    const lesson = day.lesson ? `${day.lesson.replace("V1.", "")}${day.lessonDone ? "" : " (a metà)"}` : "nessuna";
    const extra = ["controllo", "tol"].filter((phase) => day.exercises.some((done) => done.phase === phase)).map((phase) => ` | ${phase}: ${list(phase)}`).join("");
    return `${day.day}. lezione ${lesson}, ${Math.round(day.spent["tutto"] ?? 0)} min, scadenze ${day.dueSkills} abilità e ${day.dueCards} flashcard | ripasso: ${day.cards.length} flashcard, ${list("ripasso")} | dopo la lezione: ${list("dopo la lezione")} | punti deboli: ${list("punti deboli")}${extra}`;
  });
}

// ───────────────────────────── le prove, difetto per difetto ─────────────────────────────

export interface Check {
  readonly code: string;
  readonly title: string;
  /** Vero se il difetto c'è ancora. */
  readonly there: boolean;
  readonly seen: string;
}

const student = (id: string): Profile => {
  const found = STUDENTS.find((profile) => profile.id === id);
  if (!found) throw new Error(`Studente sconosciuto: ${id}.`);
  return found;
};
const round = (value: number): string => value.toFixed(value < 10 ? 1 : 0).replace(".", ",");

/** Una riga del registro fatta a mano: un esercizio di V1.M01.A01 la sera di quel giorno. */
const attempt = (start: string, day: number, level: 1 | 2 | 3, outcome: "correct" | "wrong"): AttemptRecord => ({
  id: `prova-${day}`, at: `${addDays(start, day - 1)}T17:00:00.000Z`, skill: "V1.M01.A01", generator: "V1.M01.A01.g1", seed: 1, level, lesson: null, question: null, outcome, error: null,
  distraction: false, hints: 0, millis: 60_000, context: "oggi",
});

/** Rifà le prove dei difetti (circa un minuto). */
export function* checks(): Generator<Check> {
  const start = "2027-01-04";
  const middle = measures(simulate(student("medio"), { seed: 1 }));
  const fixed = measures(simulate({ ...student("errore-fisso"), days: 45 }, { seed: 1 }));
  const value = (all: Record<string, number>, name: string): number => all[name] ?? Number.NaN;

  const never = value(fixed, "punti deboli: lezioni mai fatte, %");
  const neverReview = value(fixed, "ripasso: lezioni mai fatte, %");
  yield {
    code: "D09-01", title: "Punti deboli e ripasso su lezioni mai fatte", there: never > 0 || neverReview > 0,
    seen: `a chi sbaglia sempre lo stesso segno, in 45 giorni: punti deboli ${round(never)}%, ripasso ${round(neverReview)}%, dai Volumi 2 e 3 ${value(fixed, "esercizi dei Volumi 2 e 3")} esercizi`,
  };

  const failed = value(middle, "giorni prima di rivedere una flashcard «Non la sapevo»");
  const known = value(middle, "giorni prima di rivedere una flashcard «Subito»");
  yield { code: "D09-02", title: "Il voto dato a una flashcard non cambia quando torna", there: failed > 4, seen: `dopo «Non la sapevo» torna in media dopo ${round(failed)} giorni, dopo «Subito» dopo ${round(known)}` };

  const after = simulate({ ...student("medio"), days: 12, startAfter: "V1.M15.L06" }, { seed: 1 });
  const lists = after.days.map((day) => day.exercises.filter((done) => done.phase === "dopo la lezione").map((done) => done.skill).join(" "));
  yield { code: "D09-03", title: "Finite le lezioni, ogni giorno gli stessi esercizi", there: new Set(lists).size < lists.length / 2, seen: `${lists.length} giorni, ${new Set(lists).size} elenchi diversi di abilità` };

  looking(h(LessonView, { code: "V1.M12.L05" }));
  const [, next] = /Lezione nuova: (.*?) \(/.exec(looking(h(Oggi, {}), false)) ?? [];
  yield { code: "D09-04", title: "Una lezione aperta solo per guardarla passa davanti alle altre", there: next !== "Insiemi", seen: `app nuova, aperta e richiusa V1.M12.L05: Oggi propone «${next ?? "?"}» invece di «Insiemi»` };

  const first = simulate({ ...student("medio-20"), days: 1 }, { seed: 1 }).days[0] as DayLog;
  const unseen = first.exercises.filter((done) => done.phase === "dopo la lezione" && !done.studied);
  const other = simulate({ ...student("medio"), days: 1, tracks: ["V2"] }, { seed: 1 }).days[0] as DayLog;
  const calculus = other.exercises.filter((done) => done.phase === "dopo la lezione");
  yield {
    code: "D09-05", title: "«Esercizi sulla lezione» su cose mai spiegate", there: unseen.length > 0 || calculus.some((done) => !done.studied),
    seen: `primo giorno, lezione a metà: ${unseen.map((done) => done.skill).join(" ") || "nessuno"}; con il solo binario Analisi 1: ${calculus.length} esercizi`,
  };

  const aimed = value(middle, "punti deboli: l'errore da allenare si può fare, %");
  yield { code: "D09-06", title: "Nei punti deboli l'errore da allenare spesso non si può fare", there: aimed < 90, seen: `si può fare nel ${round(aimed)}% degli esercizi` };

  const down = goesDown(simulate({ ...student("principiante"), days: 45 }, { seed: 1 }));
  yield { code: "D09-07", title: "Dopo due errori di fila il livello non scende", there: down.down < down.times / 2, seen: `${down.times} volte due errori di fila allo stesso livello, ${down.down} volte un esercizio più facile` };

  const sixDays = [1, 2, 3, 4, 5, 6].map((day) => attempt(start, day, 3, "correct"));
  const at = (day: number) => skillMasteries(sixDays, [], new Date(`${addDays(start, day - 1)}T18:00:00.000Z`), addDays(start, day - 1)).get("V1.M01.A01");
  const due = at(6)?.due ?? start;
  const interval = daysBetween(addDays(start, 5), due);
  yield { code: "D09-08", title: "Sei giorni di fila giusti spengono il ripasso per tre mesi", there: interval > 16, seen: `prossimo ripasso dopo ${interval} giorni` };

  const left = simulate({ ...student("bravo"), days: 30, leaves: (day) => day === 1 }, { seed: 1 });
  const back = proposed(left).filter((done) => done.skill === "V1.M01.A01");
  yield { code: "D09-09", title: "Una lezione finita senza fare gli esercizi non torna mai", there: back.length === 0, seen: `lezione finita il giorno 1, app chiusa subito dopo: in 30 giorni la sua abilità esce ${back.length} volte` };

  const wave = simulate({ ...student("lo-so-gia"), days: 35 }, { seed: 1 });
  const newModule = wave.days.find((day) => day.lessonDone)?.lesson?.slice(0, 6) ?? "";
  const firstCard = wave.days.find((day) => day.cards.some((card) => card.card.startsWith(newModule)))?.day;
  // Quante ne arrivano in un giorno solo. La coda cresce comunque: il tempo del ripasso non basta per tutto quello che si studia (D09, domanda 2).
  const atOnce = Math.max(...wave.days.slice(1).map((day, i) => day.dueSkills - (wave.days[i]?.dueSkills ?? 0)));
  yield {
    code: "D09-10", title: "«Lo so già» su più moduli intasa il ripasso", there: atOnce > 10 || (firstCard ?? 99) > 7,
    seen: `in un giorno ne arrivano al più ${atOnce}; la prima flashcard della lezione del giorno 1 esce il giorno ${firstCard ?? "—"}`,
  };

  const planned = contentIndex.flatMap((module) => module.lessons).filter((lesson) => loadLesson(lesson.code)?.meta.minutes !== findPlannedLesson(lesson.code)?.minutes);
  clock.now = Date.parse(`${start}T17:00:00.000Z`);
  const [, shown] = /Lezione nuova: Insiemi \((\d+) min\)/.exec(looking(h(Oggi, {}))) ?? [];
  const real = loadLesson("V1.M01.L01")?.meta.minutes;
  yield { code: "D09-11", title: "Oggi dice una durata, la lezione un'altra", there: Number(shown) !== real, seen: `prima lezione: Oggi dice ${shown ?? "?"} minuti, la lezione ${real}; durate diverse in ${planned.length} lezioni` };

  simulate({ ...student("bravo"), days: 1 }, { seed: 1 });
  yield { code: "D09-12", title: "Finita la sessione non se ne può fare un'altra", there: !looking(h(Oggi, {}), false).includes("Inizia la sessione"), seen: "dopo la chiusura non c'è «Inizia la sessione»" };

  const drop = Array.from({ length: 120 }, (_, k) => 7 + k).find((day) => at(day)?.level !== "padroneggiato") ?? 0;
  yield {
    code: "D09-13", title: "Il livello scende ma il ripasso non arriva", there: addDays(start, drop - 1) < due,
    seen: `scende il giorno ${drop}, il ripasso è fissato al giorno ${daysBetween(start, due) + 1}`,
  };

  const third = rampLevels(5, [2, 3, 4, 5])[2];
  yield { code: "D09-14", title: "La terza abilità di una lezione comincia dal secondo livello", there: third !== 2, seen: `V1.M15.A06 comincia dal livello ${third} con 40 minuti; con 20 minuti non esce` };
}
