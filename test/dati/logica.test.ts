// Logica ricavata dai dati: date, padronanza e ripasso, flashcard, serie di giorni, diario, backup.

import { describe, expect, it } from "vitest";
import {
  addDays, aggregateLevel, autoStart, backupDue, backupFileText, cardSchedules, closestLevel, daysBetween, diaryCategories, diaryEntries, dueCards, dueSkills, emptyData,
  mergeData, nextAutoLevel, readBackupFile, resultsOfSkill, skillMasteries, startingLevel, streakInfo, trendOf, weakestErrors, weekStart,
  type AttemptRecord, type AutoResult, type DayRecord, type KnownCheck, type StoredData,
} from "../../src/dati";
import type { SkillCode } from "../../src/codici";
import type { Level } from "../../src/esercizi";

/** Un istante a mezzogiorno locale di una data: così la data locale non cambia con il fuso. */
const noon = (date: string): string => new Date(`${date}T12:00:00`).toISOString();
const now = (date: string): Date => new Date(`${date}T18:00:00`);

let counter = 0;
const attempt = (date: string, patch: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id: `t${(counter += 1)}`,
  at: noon(date),
  skill: "V1.M06.A04",
  generator: "V1.M06.A04.g1",
  seed: 1,
  level: 2,
  lesson: null,
  question: null,
  outcome: "correct",
  error: null,
  distraction: false,
  hints: 0,
  millis: 30_000,
  context: "esercizi",
  ...patch,
});
const wrong = (date: string, error: string, patch: Partial<AttemptRecord> = {}): AttemptRecord => attempt(date, { outcome: "wrong", error, ...patch });

describe("date di calendario", () => {
  it("somme di giorni, distanze e inizio settimana (lunedì)", () => {
    expect(addDays("2026-02-27", 2)).toBe("2026-03-01");
    expect(addDays("2026-03-29", 1)).toBe("2026-03-30"); // ora legale: nessun salto
    expect(daysBetween("2026-11-01", "2026-11-20")).toBe(19);
    expect(weekStart("2026-11-20")).toBe("2026-11-16"); // venerdì → lunedì
    expect(weekStart("2026-11-16")).toBe("2026-11-16");
    expect(weekStart("2026-11-22")).toBe("2026-11-16"); // domenica
  });
});

describe("padronanza", () => {
  const level = (attempts: AttemptRecord[], today = "2026-11-20", checks: KnownCheck[] = []) =>
    skillMasteries(attempts, checks, now(today), today).get("V1.M06.A04")?.level ?? "nuovo";

  it("nessun tentativo: nuovo; le domande lampo non contano", () => {
    expect(level([])).toBe("nuovo");
    expect(level([attempt("2026-11-20", { context: "lampo" })])).toBe("nuovo");
  });

  it("i tentativi sulle dimostrazioni non hanno abilità e non entrano nella padronanza (decisione 119)", () => {
    const proof = attempt("2026-11-20", { context: "dimostrazione", skill: null, generator: null, seed: null, level: null, lesson: "V2.M06.L99", proof: { theorem: "V2.M06.T03", mode: "completa" } });
    expect([...skillMasteries([proof, proof], [], now("2026-11-20"), "2026-11-20").keys()]).toEqual([]);
  });

  it("pochi tentativi o molti errori: in apprendimento", () => {
    expect(level([attempt("2026-11-20")])).toBe("apprendimento");
    expect(level(["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"].map((d) => wrong(d, "DISEQ.ESTREMI")))).toBe("apprendimento");
  });

  it("giuste a livello 2: consolidato; con giuste a livello 3 e senza indizi: padroneggiato", () => {
    const four = ["2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20"].map((d) => attempt(d));
    expect(level(four)).toBe("consolidato");
    const six = [...four, attempt("2026-11-20", { level: 3 }), attempt("2026-11-20", { level: 3 })];
    expect(level(six)).toBe("padroneggiato");
  });

  it("gli indizi e il livello 1 riducono il merito; «Non lo so» e le distrazioni sono errori", () => {
    const withHints = Array.from({ length: 6 }, () => attempt("2026-11-20", { level: 3, hints: 2 }));
    expect(level(withHints)).toBe("apprendimento");
    const easy = Array.from({ length: 6 }, () => attempt("2026-11-20", { level: 1 }));
    expect(level(easy)).toBe("apprendimento");
    const mixed = [...Array.from({ length: 6 }, () => attempt("2026-11-20")), attempt("2026-11-20", { outcome: "skipped" }), wrong("2026-11-20", "DISEQ.ESTREMI", { distraction: true })];
    expect(level(mixed)).toBe("consolidato");
    const worse = [...mixed, attempt("2026-11-20", { outcome: "skipped" }), wrong("2026-11-20", "DISEQ.ESTREMI", { distraction: true })];
    expect(level(worse)).toBe("apprendimento");
  });

  it("i risultati recenti contano più dei vecchi", () => {
    const oldWrong = Array.from({ length: 4 }, () => wrong("2026-08-01", "DISEQ.ESTREMI"));
    const recentRight = Array.from({ length: 3 }, () => attempt("2026-11-20"));
    expect(level([...oldWrong, ...recentRight])).toBe("consolidato");
    const oldRight = Array.from({ length: 3 }, () => attempt("2026-08-01"));
    const recentWrong = Array.from({ length: 4 }, () => wrong("2026-11-20", "DISEQ.ESTREMI"));
    expect(level([...oldRight, ...recentWrong])).toBe("apprendimento");
  });

  it("decadimento: un'abilità non toccata da più di 60 giorni scende di un livello", () => {
    const six = [...Array.from({ length: 4 }, () => attempt("2026-08-01")), ...Array.from({ length: 2 }, () => attempt("2026-08-01", { level: 3 }))];
    expect(level(six, "2026-08-02")).toBe("padroneggiato");
    expect(level(six, "2026-11-20")).toBe("consolidato");
  });

  it("«Lo so già» superato: si parte da consolidato e si entra nel ripasso a 7 giorni", () => {
    const check: KnownCheck = { id: "c", at: noon("2026-11-20"), module: "V1.M06", passed: true, skills: ["V1.M06.A04"], failed: [] };
    const map = skillMasteries([], [check], now("2026-11-20"), "2026-11-20");
    expect(map.get("V1.M06.A04")).toMatchObject({ level: "consolidato", due: "2026-11-27" });
    expect(skillMasteries([], [{ ...check, passed: false }], now("2026-11-20"), "2026-11-20").size).toBe(0);
  });

  it("ripasso: una giusta data quando è dovuto sale di un gradino, una sbagliata riparte da capo", () => {
    const due = (attempts: AttemptRecord[]) => skillMasteries(attempts, [], now("2026-11-20"), "2026-11-20").get("V1.M06.A04")?.due;
    expect(due([attempt("2026-11-10")])).toBe("2026-11-11");
    expect(due([attempt("2026-11-10"), attempt("2026-11-10"), attempt("2026-11-10")])).toBe("2026-11-11");
    expect(due([attempt("2026-11-10"), attempt("2026-11-11"), attempt("2026-11-14")])).toBe("2026-11-21");
    expect(due([attempt("2026-11-10"), attempt("2026-11-11"), wrong("2026-11-14", "DISEQ.ESTREMI")])).toBe("2026-11-15");
    const map = skillMasteries([attempt("2026-11-10"), attempt("2026-11-20", { skill: "V1.M04.A07", generator: "V1.M04.A07.g1" })], [], now("2026-11-20"), "2026-11-20");
    expect(dueSkills(map, "2026-11-20").map((m) => m.skill)).toEqual(["V1.M06.A04"]);
  });

  it("rispondere prima della scadenza non allunga l'intervallo: sei giorni di fila non sono tre mesi (D09-08)", () => {
    const due = (...attempts: AttemptRecord[]) => skillMasteries(attempts, [], now("2026-11-20"), "2026-11-20").get("V1.M06.A04")?.due;
    // 10 e 11: gradino dei 3 giorni. Dal 12 al 15 si risponde prima: si resta lì, contando dall'ultimo giorno.
    expect(due(...["10", "11", "12", "13", "14", "15"].map((day) => attempt(`2026-11-${day}`)))).toBe("2026-11-18");
    // Alla scadenza si sale: 3 giorni, poi 7, poi 16.
    expect(due(attempt("2026-11-10"), attempt("2026-11-11"), attempt("2026-11-14"), attempt("2026-11-21"))).toBe("2026-12-07");
    // Sbagliata e poi giusta nello stesso giorno: torna domani.
    expect(due(attempt("2026-11-10"), wrong("2026-11-11", "DISEQ.ESTREMI"), attempt("2026-11-11"))).toBe("2026-11-12");
  });

  it("chi è sul gradino dei 90 giorni ripassa prima che il livello scenda (D09-13)", () => {
    const steps = ["2026-01-01", "2026-01-02", "2026-01-05", "2026-01-12", "2026-01-28", "2026-03-04"].map((date) => attempt(date, { level: 3 }));
    const seen = skillMasteries(steps, [], now("2026-05-03"), "2026-05-03").get("V1.M06.A04");
    expect(seen).toMatchObject({ level: "padroneggiato", due: "2026-05-03" });
  });

  it("le abilità di «Lo so già» non scadono tutte lo stesso giorno (D09-10)", () => {
    const skills = (module: string, n: number) => Array.from({ length: n }, (_, i) => `${module}.A${String(i + 1).padStart(2, "0")}` as SkillCode);
    const check = (module: "V1.M01" | "V1.M02" | "V1.M03" | "V1.M04" | "V1.M05", n: number): KnownCheck => ({ id: module, at: noon("2026-11-01"), module, passed: true, skills: skills(module, n), failed: [] });
    const dues = (checks: KnownCheck[]) => [...skillMasteries([], checks, now("2026-11-01"), "2026-11-01").values()].map((m) => m.due ?? "").sort();
    // Un modulo da nove: una al giorno, dal settimo giorno.
    expect(dues([check("V1.M01", 9)])).toEqual(["08", "09", "10", "11", "12", "13", "14", "15", "16"].map((day) => `2026-11-${day}`));
    // Cinque moduli da dodici: sessanta abilità in quattro settimane, mai più di tre in un giorno.
    const many = dues((["V1.M01", "V1.M02", "V1.M03", "V1.M04", "V1.M05"] as const).map((module) => check(module, 12)));
    expect(many[0]).toBe("2026-11-08");
    expect(many.at(-1)! <= "2026-12-06").toBe(true);
    expect(Math.max(...many.map((date) => many.filter((other) => other === date).length))).toBeLessThanOrEqual(3);
  });

  it("in scadenza: prima chi è più in ritardo rispetto al suo intervallo, non chi scade da più giorni", () => {
    const old = { skill: "V1.M04.A07" as SkillCode, generator: "V1.M04.A07.g1" as const };
    // La vecchia doveva tornare dopo 16 giorni ed è in ritardo di quattro; quella sbagliata ieri l'altro doveva tornare ieri.
    const log = [attempt("2026-10-20", old), attempt("2026-10-21", old), attempt("2026-10-24", old), attempt("2026-10-31", old), wrong("2026-11-18", "DISEQ.ESTREMI")];
    const map = skillMasteries(log, [], now("2026-11-20"), "2026-11-20");
    expect([map.get("V1.M04.A07")?.due, map.get("V1.M06.A04")?.due]).toEqual(["2026-11-16", "2026-11-19"]);
    expect(dueSkills(map, "2026-11-20").map((m) => m.skill)).toEqual(["V1.M06.A04", "V1.M04.A07"]);
  });

  it("difficoltà automatica: due errori di fila contano anche in giorni diversi (D09-07)", () => {
    const right = (level: Level) => ({ level, correct: true });
    const bad = (level: Level) => ({ level, correct: false });
    const start = (...history: AutoResult[]) => autoStart(3, history, [1, 2, 3, 4]).level;
    expect(start()).toBe(3);
    expect(start(bad(3))).toBe(3);
    expect(start(bad(3), bad(3))).toBe(2);
    expect(start(bad(3), bad(3), bad(2), bad(2))).toBe(1);
    expect(start(bad(1), bad(1))).toBe(1);
    // Si risale dopo tre giuste di fila al livello più basso; una più facile non conta.
    expect(start(bad(3), bad(3), right(2), right(2))).toBe(2);
    expect(start(bad(3), bad(3), right(2), right(2), right(2))).toBe(3);
    expect(start(bad(3), bad(3), right(1), right(1), right(1))).toBe(2);
    // Non si sale mai sopra il livello della padronanza, e un composto non scende sotto il suo primo livello.
    expect(autoStart(2, [right(2), right(2), right(2)], [1, 2, 3]).level).toBe(2);
    expect(autoStart(2, [bad(2), bad(2)], [2, 3, 4, 5]).level).toBe(2);
    // Un errore solo resta in conto: il prossimo, nella serie di oggi, fa scendere.
    expect(autoStart(2, [right(2), bad(2)], [1, 2, 3])).toEqual({ level: 2, recent: [false] });
  });

  it("le risposte di un'abilità: in ordine, senza domande lampo e senza quelle mai aperte in una prova", () => {
    const log = [attempt("2026-11-12", { level: 3 }), wrong("2026-11-10", "DISEQ.ESTREMI"), attempt("2026-11-11", { context: "lampo" }), attempt("2026-11-13", { skill: "V1.M04.A07" })];
    expect(resultsOfSkill(log, "V1.M06.A04")).toEqual([{ level: 2, correct: false }, { level: 3, correct: true }]);
  });

  it("livello aggregato e difficoltà automatica", () => {
    expect(aggregateLevel([])).toBe("nuovo");
    expect(aggregateLevel(["nuovo", "nuovo"])).toBe("nuovo");
    expect(aggregateLevel(["nuovo", "padroneggiato"])).toBe("apprendimento");
    expect(aggregateLevel(["consolidato", "padroneggiato"])).toBe("consolidato");
    expect([startingLevel("nuovo"), startingLevel("apprendimento"), startingLevel("consolidato"), startingLevel("padroneggiato")]).toEqual([1, 2, 3, 4]);
    expect(nextAutoLevel(2, [false, false], [1, 2, 3])).toBe(1);
    expect(nextAutoLevel(2, [true, true, true], [1, 2, 3])).toBe(3);
    expect(nextAutoLevel(2, [true, true], [1, 2, 3])).toBe(2);
    expect(nextAutoLevel(3, [true, true, true], [1, 2, 3])).toBe(3);
    expect(nextAutoLevel(2, [true, true, true], [1, 2])).toBe(2);
  });

  it("il livello resta tra quelli che l'abilità ha", () => {
    // Padroneggiata: 4 dove esiste, sennò 3. Un composto (2-5) nuovo parte da 2.
    expect(closestLevel(startingLevel("padroneggiato"), [1, 2, 3, 4])).toBe(4);
    expect(closestLevel(startingLevel("padroneggiato"), [1, 2, 3])).toBe(3);
    expect(closestLevel(startingLevel("nuovo"), [2, 3, 4, 5])).toBe(2);
    expect(closestLevel(2, [1, 3])).toBe(1);
    // In una serie si sale fino al livello più alto che c'è, e si scende fino al più basso.
    expect(nextAutoLevel(3, [true, true, true], [1, 2, 3, 4])).toBe(4);
    expect(nextAutoLevel(4, [true, true, true], [1, 2, 3, 4])).toBe(4);
    expect(nextAutoLevel(4, [true, true, true], [2, 3, 4, 5])).toBe(5);
    expect(nextAutoLevel(5, [true, true, true], [2, 3, 4, 5])).toBe(5);
    expect(nextAutoLevel(5, [true, false, false], [2, 3, 4, 5])).toBe(4);
    expect(nextAutoLevel(2, [false, false], [2, 3, 4, 5])).toBe(2);
    // Un buco tra i livelli non blocca né la salita né la discesa.
    expect(nextAutoLevel(2, [true, true, true], [2, 4])).toBe(4);
    expect(nextAutoLevel(4, [false, false], [2, 4])).toBe(2);
  });

  it("i livelli 4 e 5 valgono come il 3 per la padronanza", () => {
    const levels = (list: readonly (1 | 2 | 3 | 4 | 5)[]) =>
      skillMasteries(list.map((level) => attempt("2026-11-19", { level })), [], now("2026-11-20"), "2026-11-20").get("V1.M06.A04")?.level;
    expect(levels([2, 2, 2, 2, 3, 3])).toBe("padroneggiato");
    expect(levels([2, 2, 2, 2, 4, 5])).toBe("padroneggiato");
    expect(levels([4, 4, 4, 4, 4, 4])).toBe("padroneggiato");
    expect(levels([2, 2, 2, 2, 2, 5])).toBe("consolidato");
  });
});

describe("flashcard", () => {
  const review = (date: string, card: string, grade: 0 | 1 | 2) => ({ id: `${card}-${date}-${grade}-${(counter += 1)}`, at: noon(date), card, grade });

  it("subito sale, a fatica resta, non la sapevo riparte", () => {
    const schedules = cardSchedules([review("2026-11-10", "A", 2), review("2026-11-11", "A", 2), review("2026-11-14", "A", 1), review("2026-11-10", "B", 0)]);
    expect(schedules.get("A")).toMatchObject({ due: "2026-11-17", reviews: 3, lastGrade: 1 });
    expect(schedules.get("B")?.due).toBe("2026-11-11");
  });

  it("da ripassare: prima le «Non la sapevo», poi le mai viste, poi le altre scadute (D09-02)", () => {
    const schedules = cardSchedules([review("2026-11-10", "A", 2), review("2026-11-20", "B", 2), review("2026-11-19", "D", 0)]);
    expect(dueCards(["A", "B", "C", "D"], schedules, "2026-11-20")).toEqual(["D", "C", "A"]);
  });

  it("«Subito» prima della scadenza non allunga l'intervallo, come per le abilità", () => {
    const early = cardSchedules([review("2026-11-10", "A", 2), review("2026-11-11", "A", 2), review("2026-11-12", "A", 2), review("2026-11-13", "A", 2)]);
    expect(early.get("A")?.due).toBe("2026-11-16");
  });
});

describe("serie di giorni", () => {
  const days = (...dates: string[]): DayRecord[] => dates.map((date) => ({ date, minutes: 40, track: "V1", completedAt: noon(date) }));

  it("giorni di fila; oggi non ancora fatto non rompe la serie", () => {
    expect(streakInfo(days("2026-11-18", "2026-11-19"), "2026-11-20")).toMatchObject({ current: 2, longest: 2, doneToday: false });
    expect(streakInfo(days("2026-11-18", "2026-11-19", "2026-11-20"), "2026-11-20")).toMatchObject({ current: 3, doneToday: true });
    expect(streakInfo([], "2026-11-20")).toMatchObject({ current: 0, longest: 0 });
  });

  it("un giorno saltato è coperto da un giorno libero, che non allunga la serie", () => {
    const info = streakInfo(days("2026-11-16", "2026-11-18", "2026-11-19"), "2026-11-20");
    expect(info).toMatchObject({ current: 3, freeUsedThisWeek: 1, freeDates: ["2026-11-17"] });
  });

  it("mai due giorni liberi di fila: la serie riparte da zero", () => {
    const info = streakInfo(days("2026-11-16", "2026-11-19"), "2026-11-20");
    expect(info).toMatchObject({ current: 1, longest: 1 });
  });

  it("al più due giorni liberi a settimana (da lunedì a domenica)", () => {
    // Lun 16 studio, mar 17 libero, mer 18 studio, gio 19 libero, ven 20 studio, sab 21 saltato: terzo della settimana.
    const info = streakInfo(days("2026-11-16", "2026-11-18", "2026-11-20"), "2026-11-22");
    expect(info).toMatchObject({ current: 0, longest: 3 });
    // Domenica 22: la settimana ha già due giorni liberi, la serie riparte; lunedì 23 non c'è serie da coprire.
    const next = streakInfo(days("2026-11-16", "2026-11-18", "2026-11-20", "2026-11-21", "2026-11-24"), "2026-11-24");
    expect(next).toMatchObject({ current: 1, longest: 4 });
  });
});

describe("diario degli errori", () => {
  const log = [
    wrong("2026-11-20", "DISEQ.ESTREMI"),
    wrong("2026-11-19", "DISEQ.ESTREMI"),
    wrong("2026-11-18", "DISEQ.ESTREMI"),
    wrong("2026-09-01", "COND.DENOMINATORE"),
    wrong("2026-09-02", "COND.DENOMINATORE"),
    wrong("2026-09-03", "COND.DENOMINATORE"),
    wrong("2026-11-20", "FORMA.DECIMALE"),
    wrong("2026-11-20", "DISEQ.SEGNO_DENOMINATORE", { distraction: true }),
    wrong("2026-11-20", "NON_CLASSIFICATO"),
    wrong("2026-11-20", "DISEQ.ESTREMI", { context: "lampo" }),
    // Decisione 119: le dimostrazioni non entrano nel diario (nessun codice del catalogo).
    wrong("2026-11-20", "NON_CLASSIFICATO", { context: "dimostrazione", skill: null, generator: null, seed: null, level: null, lesson: "V2.M06.L99", proof: { theorem: "V2.M06.T03", mode: "riordina" } }),
  ];

  it("i recenti pesano di più; le viste sono separate; le domande lampo e le dimostrazioni non entrano", () => {
    const concept = diaryEntries(log, now("2026-11-20"), "concetto");
    expect(concept.map((e) => e.code)).toEqual(["DISEQ.ESTREMI", "NON_CLASSIFICATO", "COND.DENOMINATORE"]);
    expect(concept[0]?.count).toBe(3);
    expect(diaryEntries(log, now("2026-11-20"), "forma").map((e) => e.code)).toEqual(["FORMA.DECIMALE"]);
    expect(diaryEntries(log, now("2026-11-20"), "distrazione").map((e) => e.code)).toEqual(["DISEQ.SEGNO_DENOMINATORE"]);
    expect(weakestErrors(log, now("2026-11-20"))).toEqual(["DISEQ.ESTREMI", "COND.DENOMINATORE"]);
  });

  it("andamento: ultimi 30 giorni contro i 30 precedenti", () => {
    const concept = diaryEntries(log, now("2026-11-20"), "concetto");
    expect(concept.find((e) => e.code === "DISEQ.ESTREMI")).toMatchObject({ last30: 3, previous30: 0, trend: "peggiora" });
    expect(concept.find((e) => e.code === "COND.DENOMINATORE")).toMatchObject({ last30: 0, previous30: 0, trend: "stabile" });
    expect([trendOf(1, 0), trendOf(0, 3), trendOf(5, 5)]).toEqual(["stabile", "migliora", "stabile"]);
    const categories = diaryCategories(diaryEntries(log, now("2026-11-20")));
    expect(categories[0]?.category).toBe("DISEQ");
  });
});

describe("backup", () => {
  const data: StoredData = {
    ...emptyData(),
    attempts: [attempt("2026-11-19", { id: "a" }), attempt("2026-11-20", { id: "b" })],
    lessons: [{ code: "V1.M06.L04", reached: 2, completed: false, startedAt: noon("2026-11-18"), updatedAt: noon("2026-11-19"), completedAt: null }],
    days: [{ date: "2026-11-19", minutes: 40, track: "V1", completedAt: noon("2026-11-19") }],
  };

  it("esporta e reimporta senza perdere nulla; un file estraneo o rovinato viene rifiutato", () => {
    const back = readBackupFile(backupFileText(data, "2026-11-20T18:00:00.000Z"));
    expect(back).toEqual({ ok: true, data, exportedAt: "2026-11-20T18:00:00.000Z", dropped: 0 });
    expect(readBackupFile("{ non json").ok).toBe(false);
    expect(readBackupFile(JSON.stringify({ app: "altro", data })).ok).toBe(false);
    const future = readBackupFile(JSON.stringify({ app: "compasso", data: { ...data, version: 99 } }));
    expect(future.ok).toBe(false);
    // Un backup della versione 1 si legge e si porta alla versione attuale.
    const v1 = readBackupFile(JSON.stringify({ app: "compasso", data: { version: 1, attempts: data.attempts, lessons: data.lessons } }));
    expect(v1.ok && v1.data.attempts.length).toBe(2);
    // Un backup della versione 3 entra intero, e quello nuovo tiene i livelli 4 e 5.
    const v3 = readBackupFile(JSON.stringify({ app: "compasso", data: { ...data, version: 3 } }));
    expect(v3.ok && v3.data).toEqual(data);
    const withLevels: StoredData = { ...data, attempts: [attempt("2026-12-20", { level: 4 }), attempt("2026-12-21", { level: 5 })] };
    const round = readBackupFile(backupFileText(withLevels, "2026-12-21T18:00:00.000Z"));
    expect(round.ok && round.data).toEqual(withLevels);
    expect(round.ok && mergeData(data, round.data).attempts.map((a) => a.level)).toEqual([2, 2, 4, 5]);
  });

  // Controllo generale, D08-05: prima un file così cancellava i dati, o lasciava l'app con lo schermo bianco.
  it("un backup con righe rovinate: quelle si lasciano fuori e si contano, le buone restano", () => {
    const file = (patch: Record<string, unknown>): string => JSON.stringify({ app: "compasso", data: { ...data, ...patch } });
    const { id: _id, ...noId } = attempt("2026-11-20");
    const { at: _at, ...noDate } = attempt("2026-11-20");
    const check = { id: "c1", at: noon("2026-11-20"), module: "V1.M04", passed: true, skills: ["V1.M04.A07"], failed: [] };
    const { skills: _skills, ...noSkills } = check;
    const cases: [Record<string, unknown>, number][] = [
      [{ attempts: [...data.attempts, noId] }, 1],
      [{ attempts: [...data.attempts, noDate, { ...attempt("2026-11-20"), at: "ieri" }, null, { ...attempt("2026-11-20"), outcome: "boh" }] }, 4],
      [{ lessons: [...data.lessons, { reached: 3, completed: true }] }, 1],
      [{ days: [...data.days, { date: "20 novembre", minutes: 40 }] }, 1],
      [{ checks: [noSkills] }, 1],
      [{ reviews: [{ id: "r1", at: noon("2026-11-20"), card: "V1.M01.D01", grade: 7 }] }, 1],
    ];
    for (const [patch, dropped] of cases) {
      const read = readBackupFile(file(patch));
      expect(read, JSON.stringify(patch).slice(0, 80)).toEqual({ ok: true, data, exportedAt: null, dropped });
    }
    // Una lezione con il codice giusto non si butta: le date rovinate si aggiustano, il punto raggiunto resta.
    const lesson = readBackupFile(file({ lessons: [{ code: "V1.M06.L04", reached: 4, completed: true, startedAt: "?", updatedAt: noon("2026-11-20"), completedAt: 3 }] }));
    expect(lesson.ok && lesson.data.lessons).toEqual([{ code: "V1.M06.L04", reached: 4, completed: true, startedAt: noon("2026-11-20"), updatedAt: noon("2026-11-20"), completedAt: noon("2026-11-20") }]);
    // Campi strani in una riga buona: la riga resta, il campo torna a un valore che l'app capisce.
    const strange = readBackupFile(file({ attempts: [{ ...data.attempts[0], skill: "X", seed: "7", hints: 9, millis: -1, distraction: "sì", context: "?", proof: 3, exam: {} }] }));
    expect(strange.ok && strange.data.attempts).toEqual([{ ...data.attempts[0], skill: null, seed: null, hints: 0, millis: 0, distraction: false, context: "esercizi" }]);
  });

  it("un backup a cui manca una parte non è un backup vuoto: si rifiuta", () => {
    const { attempts: _attempts, ...noAttempts } = data;
    const { days: _days, ...noDays } = data;
    const { version: _version, ...noVersion } = data;
    for (const broken of [undefined, null, "testo", [], {}, noAttempts, noDays, noVersion, { ...data, version: "5" }, { ...data, lessons: "nessuna" }]) {
      const read = readBackupFile(JSON.stringify({ app: "compasso", data: broken }));
      expect(read.ok, JSON.stringify(broken)?.slice(0, 60)).toBe(false);
    }
    // Se di righe ce n'erano e nemmeno una è leggibile, non c'è niente da importare.
    expect(readBackupFile(JSON.stringify({ app: "compasso", data: { ...emptyData(), attempts: [{ at: 3 }, {}] } })).ok).toBe(false);
  });

  it("unisce due dispositivi: tentativi senza doppioni, lezione al punto più avanti, giorni uniti", () => {
    const other: StoredData = {
      ...emptyData(),
      attempts: [attempt("2026-11-20", { id: "b", distraction: true }), attempt("2026-11-21", { id: "c" })],
      lessons: [{ code: "V1.M06.L04", reached: 5, completed: true, startedAt: noon("2026-11-19"), updatedAt: noon("2026-11-21"), completedAt: noon("2026-11-21") }],
      days: [{ date: "2026-11-21", minutes: 20, track: "V1", completedAt: noon("2026-11-21") }],
      settings: { theme: "dark", tracks: ["V2"], defaultMinutes: 60 },
    };
    const merged = mergeData(data, other);
    expect(merged.attempts.map((a) => a.id)).toEqual(["a", "b", "c"]);
    expect(merged.attempts.find((a) => a.id === "b")?.distraction).toBe(true);
    expect(merged.lessons).toEqual([{ code: "V1.M06.L04", reached: 5, completed: true, startedAt: noon("2026-11-18"), updatedAt: noon("2026-11-21"), completedAt: noon("2026-11-21") }]);
    expect(merged.days.map((d) => d.date)).toEqual(["2026-11-19", "2026-11-21"]);
    expect(merged.settings).toEqual(data.settings);
    // Unire due volte non cambia nulla.
    expect(mergeData(merged, other)).toEqual(merged);
  });

  it("promemoria: mai fatto con qualcosa da perdere, ogni 10 lezioni, dopo 7 giorni", () => {
    expect(backupDue({ lastAt: null, lessonsAtLast: 0 }, 0, 0, "2026-11-20")).toBe(false);
    expect(backupDue({ lastAt: null, lessonsAtLast: 0 }, 0, 1, "2026-11-20")).toBe(true);
    expect(backupDue({ lastAt: "2026-11-15T10:00:00.000Z", lessonsAtLast: 3 }, 12, 5, "2026-11-20")).toBe(false);
    expect(backupDue({ lastAt: "2026-11-15T10:00:00.000Z", lessonsAtLast: 3 }, 13, 5, "2026-11-20")).toBe(true);
    expect(backupDue({ lastAt: "2026-11-12T10:00:00.000Z", lessonsAtLast: 3 }, 3, 5, "2026-11-20")).toBe(true);
  });
});
