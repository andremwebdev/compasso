// Strato dei dati: IndexedDB (provata con fake-indexeddb), ripiego su localStorage, versione e migrazioni.

import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import { faultyArchive } from "./guasti";
import {
  DATA_VERSION, DataVersionError, defaultSettings, emptyData, examRowId, migrateData, openIndexedDbStore, openJsonStore, openStore, skillSummaries, type ExamSession,
  type AttemptRecord, type DataStore, type KnownCheck, type LessonProgress, type SeriesSession, type StoredData, type TextStorage,
} from "../../src/dati";

const attempt = (id: string, patch: Partial<AttemptRecord> = {}): AttemptRecord => ({
  id,
  at: `2026-11-12T10:00:0${id.length}.000Z`,
  skill: "V1.M06.A04",
  generator: "V1.M06.A04.g1",
  seed: 7,
  level: 1,
  lesson: null,
  question: null,
  outcome: "wrong",
  error: "DISEQ.ESTREMI",
  distraction: false,
  hints: 1,
  millis: 42_000,
  context: "esercizi",
  ...patch,
});

const progress: LessonProgress = { code: "V1.M06.L04", reached: 3, completed: false, startedAt: "2026-11-12T09:00:00.000Z", updatedAt: "2026-11-12T09:05:00.000Z", completedAt: null };

/** Un localStorage finto, in memoria. */
function fakeStorage(initial: Record<string, string> = {}): TextStorage & { readonly items: Record<string, string> } {
  const items = { ...initial };
  return { items, getItem: (key) => items[key] ?? null, setItem: (key, value) => void (items[key] = value), removeItem: (key) => void delete items[key] };
}

/** Le stesse prove per le due realizzazioni: devono comportarsi allo stesso modo. */
function behavesLikeAStore(open: () => Promise<DataStore>): void {
  it("registra i tentativi e li restituisce in ordine di data", async () => {
    const store = await open();
    await store.addAttempt(attempt("bb"));
    await store.addAttempt(attempt("a"));
    expect((await store.attempts()).map((item) => item.id)).toEqual(["a", "bb"]);
  });

  it("«segna come distrazione» cambia solo quell'etichetta", async () => {
    const store = await open();
    await store.addAttempt(attempt("a"));
    await store.setDistraction("a", true);
    expect(await store.attempts()).toEqual([{ ...attempt("a"), distraction: true }]);
    await store.setDistraction("non-esiste", true);
    expect((await store.attempts()).length).toBe(1);
  });

  it("salva il punto raggiunto in una lezione e lo sovrascrive", async () => {
    const store = await open();
    await store.saveLessonProgress(progress);
    await store.saveLessonProgress({ ...progress, reached: 5, completed: true, completedAt: "2026-11-12T09:20:00.000Z" });
    expect(await store.lessonProgress()).toEqual([{ ...progress, reached: 5, completed: true, completedAt: "2026-11-12T09:20:00.000Z" }]);
  });

  it("esporta tutto con il numero di versione dei dati", async () => {
    const store = await open();
    await store.addAttempt(attempt("a"));
    await store.saveLessonProgress(progress);
    expect(store.version).toBe(DATA_VERSION);
    expect(await store.exportData()).toEqual({ ...emptyData(), attempts: [attempt("a")], lessons: [progress] });
  });

  it("salva giorni, ripassi, controlli, impostazioni, backup e sessione di Oggi", async () => {
    const store = await open();
    const day = { date: "2026-11-20", minutes: 40, track: "V1", completedAt: "2026-11-20T18:00:00.000Z" } as const;
    const review = { id: "r1", at: "2026-11-20T18:01:00.000Z", card: "V1.M06.D02", grade: 2 } as const;
    const check = { id: "c1", at: "2026-11-20T18:02:00.000Z", module: "V1.M04", passed: true, skills: ["V1.M04.A07"], failed: [] } as const;
    const settings = { theme: "dark", tracks: ["V1", "V3"], defaultMinutes: 20 } as const;
    const session = { date: "2026-11-21", minutes: 60, track: "V3", lesson: null, phase: 2, doneInPhase: 1, startedAt: "2026-11-21T07:00:00.000Z" } as const;
    await store.addDay(day);
    await store.addDay({ ...day, minutes: 60 });
    await store.addReview(review);
    await store.addCheck(check);
    await store.saveSettings(settings);
    await store.saveBackup({ lastAt: "2026-11-20T18:03:00.000Z", lessonsAtLast: 1 });
    await store.saveSession(session);
    expect(await store.exportData()).toEqual({
      ...emptyData(),
      days: [{ ...day, minutes: 60 }],
      reviews: [review],
      checks: [check],
      settings,
      backup: { lastAt: "2026-11-20T18:03:00.000Z", lessonsAtLast: 1 },
      session,
    });
    await store.saveSession(null);
    expect((await store.exportData()).session).toBeNull();
  });

  it("sostituisce tutti i dati in un colpo (importazione e unione di un backup)", async () => {
    const store = await open();
    await store.addAttempt(attempt("a"));
    await store.saveLessonProgress(progress);
    const next: StoredData = { ...emptyData(), attempts: [attempt("bb")], days: [{ date: "2026-11-19", minutes: 20, track: null, completedAt: "2026-11-19T20:00:00.000Z" }] };
    await store.replaceAll(next);
    expect(await store.exportData()).toEqual(next);
    expect(await store.attempts()).toEqual([attempt("bb")]);
  });
}

describe("dati in IndexedDB", () => {
  behavesLikeAStore(() => openIndexedDbStore(new IDBFactory()));

  it("i dati restano dopo aver chiuso e riaperto", async () => {
    const factory = new IDBFactory();
    const first = await openIndexedDbStore(factory);
    await first.addAttempt(attempt("a"));
    await first.saveLessonProgress(progress);
    const second = await openIndexedDbStore(factory);
    expect(second.kind).toBe("indexeddb");
    expect(await second.attempts()).toEqual([attempt("a")]);
    expect(await second.lessonProgress()).toEqual([progress]);
  });

  it("dati di una versione futura non si aprono e non si toccano", async () => {
    const factory = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const request = factory.open("compasso", DATA_VERSION + 1);
      request.onupgradeneeded = () => request.result.createObjectStore("futuro");
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
    await expect(openIndexedDbStore(factory)).rejects.toBeInstanceOf(DataVersionError);
    // D08-16: il messaggio non dice più «versione NaN».
    await expect(openIndexedDbStore(factory)).rejects.toThrow("di una versione più nuova");
    await expect(openStore({ indexedDB: factory, localStorage: fakeStorage() })).rejects.toBeInstanceOf(DataVersionError);
  });
});

describe("archivio che si guasta mentre l'app è aperta", () => {
  // Controllo generale, D08-01: su iPhone il collegamento si chiude dopo ore in secondo piano.
  it("se il collegamento è stato chiuso si riapre da solo, e la risposta è salvata", async () => {
    const archive = faultyArchive();
    const store = await openIndexedDbStore(archive.factory);
    await store.addAttempt(attempt("a"));
    archive.closeConnections();
    await store.addAttempt(attempt("bb"));
    archive.closeConnections();
    expect((await store.attempts()).map((item) => item.id)).toEqual(["a", "bb"]);
    archive.closeConnections();
    await store.setDistraction("a", true);
    expect((await (await openIndexedDbStore(archive.factory)).attempts()).map((item) => [item.id, item.distraction])).toEqual([["a", true], ["bb", false]]);
  });

  it("se non si riesce a riaprirlo, la scrittura dice di no: non lancia un errore che ferma il tocco", async () => {
    const archive = faultyArchive();
    const store = await openIndexedDbStore(archive.factory);
    archive.closeConnections();
    archive.failOpenings(100);
    let answer: Promise<void> | null = null;
    expect(() => {
      answer = store.addAttempt(attempt("a"));
    }).not.toThrow();
    await expect(answer).rejects.toThrow();
    // Quando l'archivio torna, la stessa scrittura riesce.
    archive.failOpenings(0);
    await store.addAttempt(attempt("a"));
    expect((await store.attempts()).length).toBe(1);
  });

  // D08-05: prima la cancellazione dei dati vecchi restava, e delle righe nuove si salvavano solo quelle prima dell'errore.
  it("sostituire i dati con una riga che non si può scrivere non cambia niente", async () => {
    const store = await openIndexedDbStore(new IDBFactory());
    await store.addAttempt(attempt("a"));
    await store.saveLessonProgress(progress);
    const broken = { ...emptyData(), attempts: [attempt("bb"), { ...attempt("x"), id: undefined as unknown as string }] };
    await expect(store.replaceAll(broken)).rejects.toThrow();
    expect(await store.exportData()).toEqual({ ...emptyData(), attempts: [attempt("a")], lessons: [progress] });
  });

  it("righe rovinate già nell'archivio non fermano l'app: si leggono solo quelle buone", async () => {
    const store = await openIndexedDbStore(new IDBFactory());
    await store.addAttempt(attempt("a"));
    await store.addAttempt({ id: "senza-data" } as AttemptRecord);
    await store.addAttempt({ ...attempt("bb"), at: "ieri" });
    await store.addCheck({ id: "c1", at: attempt("a").at, module: "V1.M01", passed: true } as unknown as KnownCheck);
    expect(await store.exportData()).toEqual({ ...emptyData(), attempts: [attempt("a")] });
    expect((await store.attempts()).map((item) => item.id)).toEqual(["a"]);
  });

  // D08-02: la richiesta risponde sì, poi la transazione fallisce.
  it("con il disco pieno la scrittura dice di no, e niente resta a metà", async () => {
    const archive = faultyArchive();
    const store = await openIndexedDbStore(archive.factory);
    await store.addAttempt(attempt("a"));
    archive.setFull(true);
    await expect(store.addAttempt(attempt("bb"))).rejects.toMatchObject({ name: "QuotaExceededError" });
    await expect(store.saveLessonProgress(progress)).rejects.toThrow();
    await expect(store.saveSettings(defaultSettings())).rejects.toThrow();
    await expect(store.replaceAll({ ...emptyData(), attempts: [attempt("ccc")] })).rejects.toThrow();
    expect((await store.attempts()).map((item) => item.id)).toEqual(["a"]);
    archive.setFull(false);
    await store.addAttempt(attempt("bb"));
    expect((await store.attempts()).length).toBe(2);
  });
});

// D08-06 e D08-09: ogni scheda ricorda i dati di quando si è aperta; quello che scrive non deve cancellare quello dell'altra.
describe("la stessa app in due schede", () => {
  const pairs: [string, () => Promise<[DataStore, DataStore]>][] = [
    ["IndexedDB", async () => {
      const factory = new IDBFactory();
      return [await openIndexedDbStore(factory), await openIndexedDbStore(factory)];
    }],
    ["localStorage", async () => {
      const storage = fakeStorage();
      return [openJsonStore(storage), openJsonStore(storage)];
    }],
  ];

  it.each(pairs)("una lezione finita in una scheda resta finita, anche se l'altra era più indietro (%s)", async (_, openBoth) => {
    const [a, b] = await openBoth();
    await a.saveLessonProgress({ ...progress, reached: 2 });
    await b.saveLessonProgress({ ...progress, reached: 6, completed: true, updatedAt: "2026-11-12T09:20:00.000Z", completedAt: "2026-11-12T09:20:00.000Z" });
    const kept = await a.saveLessonProgress({ ...progress, reached: 3, updatedAt: "2026-11-12T09:30:00.000Z" });
    const expected = { ...progress, reached: 6, completed: true, updatedAt: "2026-11-12T09:30:00.000Z", completedAt: "2026-11-12T09:20:00.000Z" };
    // Chi salva riceve quello che è rimasto nell'archivio: la sua schermata si mette in pari.
    expect(kept).toEqual(expected);
    expect(await b.lessonProgress()).toEqual([expected]);
  });

  // Le righe di una prova di due domande, con le risposte date in una scheda.
  const rows = (choices: readonly (number | null)[]): AttemptRecord[] =>
    choices.map((choice, index) =>
      attempt(examRowId("prova", index + 1), {
        context: "simulazione",
        outcome: choice === null ? "skipped" : choice === 0 ? "correct" : "wrong",
        error: choice === null || choice === 0 ? null : "DISEQ.ESTREMI",
        exam: { id: "prova", question: index + 1, choice, doubt: false },
      }),
    );
  const running: ExamSession = {
    id: "prova",
    startedAt: "2026-12-22T10:00:00.000Z",
    current: 0,
    questions: [1, 2].map((seed) => ({ generator: "V1.M06.A04.g1", level: 4, seed, choice: null, doubt: false, millis: 0 })),
  };

  it.each(pairs)("una prova consegnata non si riscrive più, e non torna in corso (%s)", async (_, openBoth) => {
    const [a, b] = await openBoth();
    expect(await a.saveExam(running)).toBe(true);
    expect(await a.handInExam(rows([0, 3]))).toEqual(rows([0, 3]));
    expect((await a.exportData()).exam).toBeNull();
    // L'altra scheda, dimenticata senza risposte, salva il suo stato e poi consegna a tempo finito.
    expect(await b.saveExam(running)).toBe(false);
    expect(await b.handInExam(rows([null, null]))).toEqual(rows([0, 3]));
    const data = await b.exportData();
    expect(data.exam).toBeNull();
    expect(data.attempts).toEqual(rows([0, 3]));
  });

  it.each(pairs)("una consegna rimasta a metà si completa con le righe che mancano (%s)", async (_, openBoth) => {
    const [a] = await openBoth();
    await a.addAttempt(rows([0, 3])[0]!);
    expect(await a.saveExam(running)).toBe(true);
    expect(await a.handInExam(rows([2, 3]))).toEqual(rows([0, 3]));
  });

  it.each(pairs)("i tentativi fatti nelle due schede restano tutti (%s)", async (_, openBoth) => {
    const [a, b] = await openBoth();
    await a.addAttempt(attempt("a"));
    await b.addAttempt(attempt("bb"));
    await a.addAttempt(attempt("ccc"));
    expect((await b.exportData()).attempts.map((item) => item.id)).toEqual(["a", "bb", "ccc"]);
  });
});

describe("dati nel ripiego (localStorage o memoria)", () => {
  behavesLikeAStore(async () => openJsonStore(fakeStorage()));
  behavesLikeAStore(async () => openJsonStore(null));

  it("i dati restano dopo aver riaperto, con la versione scritta nel salvataggio", async () => {
    const storage = fakeStorage();
    const first = openJsonStore(storage);
    await first.addAttempt(attempt("a"));
    expect(JSON.parse(storage.items["compasso.dati"] ?? "{}").version).toBe(DATA_VERSION);
    expect(await openJsonStore(storage).attempts()).toEqual([attempt("a")]);
    expect(openJsonStore(storage).kind).toBe("localstorage");
    expect(openJsonStore(null).kind).toBe("memory");
  });

  it("un salvataggio rovinato non blocca l'app: si riparte da vuoto", async () => {
    expect(await openJsonStore(fakeStorage({ "compasso.dati": "{non è json" })).attempts()).toEqual([]);
  });

  // Prima la scrittura non riuscita passava sotto silenzio (controllo generale, D08-02): ora chi chiama lo sa.
  it("uno spazio pieno non fa perdere i dati della sessione, e lo dice", async () => {
    const full: TextStorage = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
    const store = openJsonStore(full);
    await expect(store.addAttempt(attempt("a"))).rejects.toThrow("QuotaExceededError");
    expect((await store.attempts()).length).toBe(1);
  });
});

describe("scelta del magazzino", () => {
  it("usa IndexedDB se c'è, altrimenti localStorage, altrimenti la memoria", async () => {
    expect((await openStore({ indexedDB: new IDBFactory(), localStorage: fakeStorage() })).kind).toBe("indexeddb");
    expect((await openStore({ localStorage: fakeStorage() })).kind).toBe("localstorage");
    expect((await openStore()).kind).toBe("memory");
  });

  const noPause = async (): Promise<void> => undefined;

  // D08-03. Prima qualunque errore, anche di un istante, apriva un secondo archivio vuoto.
  it("un errore di passaggio si risolve riprovando: niente ripiego", async () => {
    const archive = faultyArchive();
    const storage = fakeStorage();
    const first = await openStore({ indexedDB: archive.factory, localStorage: storage, pause: noPause });
    await first.addAttempt(attempt("a"));
    archive.closeConnections();
    archive.failOpenings(2);
    const again = await openStore({ indexedDB: archive.factory, localStorage: storage, pause: noPause });
    expect([again.kind, again.temporary]).toEqual(["indexeddb", false]);
    expect((await again.attempts()).length).toBe(1);
  });

  it("se l'archivio con i progressi non si apre, quello che si fa va in un ripiego dichiarato provvisorio, e poi si unisce", async () => {
    const archive = faultyArchive();
    const storage = fakeStorage();
    const env = { indexedDB: archive.factory, localStorage: storage, pause: noPause };
    const first = await openStore(env);
    await first.addAttempt(attempt("a"));
    await first.saveLessonProgress(progress);
    await first.saveSettings({ theme: "dark", tracks: ["V1"], defaultMinutes: 60 });
    archive.closeConnections();
    archive.failOpenings(100);
    const meanwhile = await openStore(env);
    expect([meanwhile.kind, meanwhile.temporary]).toEqual(["localstorage", true]);
    await meanwhile.addAttempt(attempt("bb"));
    await meanwhile.saveLessonProgress({ ...progress, reached: 2, updatedAt: "2026-11-13T09:00:00.000Z" });

    archive.failOpenings(0);
    const back = await openStore(env);
    expect([back.kind, back.temporary]).toEqual(["indexeddb", false]);
    const data = await back.exportData();
    expect(data.attempts.map((item) => item.id)).toEqual(["a", "bb"]);
    expect(data.lessons).toEqual([{ ...progress, reached: 3, updatedAt: "2026-11-13T09:00:00.000Z" }]);
    expect(data.settings).toEqual({ theme: "dark", tracks: ["V1"], defaultMinutes: 60 });
    // Il ripiego è vuoto: la volta dopo non c'è più niente da unire.
    expect(storage.items["compasso.dati"]).toBeUndefined();
    expect((await (await openStore(env)).attempts()).length).toBe(2);
  });

  it("dove IndexedDB non si è mai aperto, il ripiego su localStorage è quello normale", async () => {
    const broken = { open: () => { throw new Error("SecurityError"); } } as unknown as IDBFactory;
    const store = await openStore({ indexedDB: broken, localStorage: fakeStorage(), pause: noPause });
    expect([store.kind, store.temporary]).toEqual(["localstorage", false]);
  });
});

describe("migrazioni", () => {
  it("dati assenti o senza versione danno un salvataggio vuoto alla versione attuale", () => {
    for (const raw of [null, undefined, "testo", 3, {}, { version: 0, attempts: [attempt("a")] }]) {
      expect(migrateData(raw)).toEqual(emptyData());
    }
  });

  it("i dati della versione attuale passano invariati", () => {
    const data: StoredData = { ...emptyData(), attempts: [attempt("a")], lessons: [progress], settings: { theme: "light", tracks: ["V2", "V3"], defaultMinutes: 60 } };
    expect(migrateData(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });

  it("dalla versione 1: tentativi e lezioni restano, il resto parte vuoto con le impostazioni predefinite", () => {
    const v1 = { version: 1, attempts: [attempt("a")], lessons: [progress] };
    expect(migrateData(JSON.parse(JSON.stringify(v1)))).toEqual({ ...emptyData(), attempts: [attempt("a")], lessons: [progress] });
    expect(defaultSettings()).toEqual({ theme: "system", tracks: ["V1"], defaultMinutes: 40 });
  });

  it("dalla versione 2: tutto resta com'è, i tentativi vecchi senza il campo delle dimostrazioni", () => {
    const v2 = { ...emptyData(), version: 2, attempts: [attempt("a")], lessons: [progress], settings: { theme: "dark", tracks: ["V1", "V2"], defaultMinutes: 20 } };
    expect(migrateData(JSON.parse(JSON.stringify(v2)))).toEqual({ ...v2, version: DATA_VERSION });
  });

  it("dalla versione 3: tutto resta com'è, e ora un tentativo può avere i livelli 4 e 5", async () => {
    const proof = attempt("p", { context: "dimostrazione", skill: null, generator: null, seed: null, level: null, lesson: "V2.M06.L99", error: null, outcome: "correct", proof: { theorem: "V2.M06.T03", mode: "completa" } });
    const v3 = {
      ...emptyData(),
      version: 3,
      attempts: [attempt("a"), attempt("bb", { level: 2 }), attempt("ccc", { level: 3 }), proof],
      lessons: [progress],
      days: [{ date: "2026-12-20", minutes: 40, track: "V1", completedAt: "2026-12-20T18:00:00.000Z" }],
      settings: { theme: "dark", tracks: ["V1"], defaultMinutes: 60 },
      backup: { lastAt: "2026-12-19T18:00:00.000Z", lessonsAtLast: 12 },
    };
    expect(migrateData(JSON.parse(JSON.stringify(v3)))).toEqual({ ...v3, version: DATA_VERSION });
    // Il ripiego su localStorage apre gli stessi dati e ci aggiunge un tentativo di livello 5.
    const storage = fakeStorage({ "compasso.dati": JSON.stringify(v3) });
    const store = openJsonStore(storage);
    expect(store.version).toBe(DATA_VERSION);
    await store.addAttempt(attempt("eeeee", { level: 5 }));
    const again = await openJsonStore(storage).exportData();
    expect(again.version).toBe(DATA_VERSION);
    expect(again.attempts.map((item) => item.level)).toEqual([1, null, 2, 3, 5]);
  });

  // Una simulazione in corso, com'è salvata a metà.
  const exam: ExamSession = {
    id: "prova-1",
    startedAt: "2026-12-22T10:00:00.000Z",
    current: 1,
    questions: [
      { generator: "V1.M06.A04.g1", level: 4, seed: 7, choice: 2, doubt: true, millis: 61_000 },
      { generator: "V1.M10.A06.g1", level: 3, seed: 12, choice: null, doubt: false, millis: 0 },
    ],
  };

  it("dalla versione 4: tutto resta com'è, senza simulazioni; poi una in corso si salva e si riapre, e i suoi tentativi anche", async () => {
    const { exam: _none, series: _series, ...rest } = emptyData();
    const v4 = { ...rest, version: 4, attempts: [attempt("a"), attempt("bb", { level: 5 })], lessons: [progress], settings: { theme: "dark", tracks: ["V1"], defaultMinutes: 20 } };
    expect(migrateData(JSON.parse(JSON.stringify(v4)))).toEqual({ ...v4, version: DATA_VERSION, exam: null, series: null });
    const answered = attempt("sim-01", { context: "simulazione", exam: { id: "prova-1", question: 1, choice: 2, doubt: true } });
    const storage = fakeStorage({ "compasso.dati": JSON.stringify(v4) });
    for (const store of [openJsonStore(storage), await openIndexedDbStore(new IDBFactory())]) {
      await store.saveExam(exam);
      await store.addAttempt(answered);
      const data = await store.exportData();
      expect(data.exam).toEqual(exam);
      expect(data.attempts.at(-1)).toEqual(answered);
      // Il backup si rilegge uguale, e sostituire i dati riporta anche la prova in corso.
      expect(migrateData(JSON.parse(JSON.stringify(data)))).toEqual(data);
      await store.saveExam(null);
      expect((await store.exportData()).exam).toBeNull();
      await store.replaceAll(data);
      expect((await store.exportData()).exam).toEqual(exam);
    }
    expect((await openJsonStore(storage).exportData()).exam).toEqual(exam);
  });

  // La serie di esercizi in corso (difetto trovato da Andrea, DA-01).
  const series: SeriesSession = {
    id: "serie-1",
    startedAt: "2026-12-25T10:00:00.000Z",
    plan: { title: "Ripasso misto", items: [{ generator: "V1.M06.A04.g1", level: "auto" }, { generator: "V1.M10.A06.g1", level: 4 }], endless: false, context: "esercizi", lesson: null, check: null },
    index: 1,
    level: 4,
    seed: 12,
    answered: false,
    results: [{ generator: "V1.M06.A04.g1", skill: "V1.M06.A04", level: 2, outcome: "correct" }],
  };

  it("dalla versione 5: tutto resta com'è, senza serie; poi una in corso si salva, si riapre e si chiude", async () => {
    const { series: _none, ...rest } = emptyData();
    const v5 = { ...rest, version: 5, attempts: [attempt("a")], lessons: [progress], exam, settings: { theme: "dark", tracks: ["V1"], defaultMinutes: 20 } };
    expect(DATA_VERSION).toBe(6);
    expect(migrateData(JSON.parse(JSON.stringify(v5)))).toEqual({ ...v5, version: 6, series: null });
    const storage = fakeStorage({ "compasso.dati": JSON.stringify(v5) });
    for (const store of [openJsonStore(storage), await openIndexedDbStore(new IDBFactory())]) {
      await store.saveSeries(series);
      const data = await store.exportData();
      expect(data.series).toEqual(series);
      expect(migrateData(JSON.parse(JSON.stringify(data)))).toEqual(data);
      await store.saveSeries(null);
      expect((await store.exportData()).series).toBeNull();
      await store.replaceAll(data);
      expect((await store.exportData()).series).toEqual(series);
    }
  });

  it("una serie in corso rovinata vale «nessuna»; un esito strano si lascia fuori", () => {
    const read = (value: unknown) => migrateData({ ...emptyData(), series: value }).series;
    expect(read(series)).toEqual(series);
    const { plan: _plan, ...noPlan } = series;
    for (const broken of ["testo", {}, noPlan, { ...series, startedAt: "ieri" }, { ...series, seed: "7" }, { ...series, level: 9 }, { ...series, plan: { ...series.plan, items: [] } }, { ...series, plan: { ...series.plan, items: [{ generator: "X", level: 2 }] } }]) {
      expect(read(broken)).toBeNull();
    }
    expect(read({ ...series, results: [...series.results, { generator: "V1.M06.A04.g1" }, null] })).toEqual(series);
  });

  it("una simulazione in corso rovinata vale «nessuna»; i campi strani di una domanda tornano ai valori di partenza", () => {
    const read = (value: unknown) => migrateData({ ...emptyData(), exam: value }).exam;
    expect(read(exam)).toEqual(exam);
    for (const broken of ["testo", {}, { ...exam, startedAt: "ieri" }, { ...exam, questions: [] }, { ...exam, questions: [{ ...exam.questions[0], generator: "X" }] }, { ...exam, questions: [{ ...exam.questions[0], level: 9 }] }]) {
      expect(read(broken)).toBeNull();
    }
    expect(read({ ...exam, current: 40, questions: [{ ...exam.questions[0], choice: "b", doubt: 1, millis: -3 }] })).toEqual({ ...exam, current: 0, questions: [{ ...exam.questions[0], choice: null, doubt: false, millis: 0 }] });
  });

  it("un livello che non esiste diventa «non indicato», e il tentativo resta", () => {
    const strange = { ...emptyData(), attempts: [attempt("a", { level: 5 }), { ...attempt("bb"), level: 9 }, { ...attempt("ccc"), level: "4" }] };
    expect(migrateData(JSON.parse(JSON.stringify(strange))).attempts).toEqual([attempt("a", { level: 5 }), attempt("bb", { level: null }), attempt("ccc", { level: null })]);
  });

  it("un tentativo su una dimostrazione si salva e si rilegge con teorema e modalità", async () => {
    const proof = attempt("p", { context: "dimostrazione", skill: null, generator: null, seed: null, level: null, lesson: "V2.M06.L99", error: "NON_CLASSIFICATO", proof: { theorem: "V2.M06.T03", mode: "sbagliato" } });
    const store = await openIndexedDbStore(new IDBFactory());
    await store.addAttempt(proof);
    expect((await store.exportData()).attempts).toEqual([proof]);
    expect(migrateData(JSON.parse(JSON.stringify(await store.exportData()))).attempts).toEqual([proof]);
  });

  it.each([2, 3, 4, 5])("una base IndexedDB della versione %i si apre e tiene i suoi dati", async (from) => {
    const factory = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const request = factory.open("compasso", from);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("attempts", { keyPath: "id" }).createIndex("at", "at");
        db.createObjectStore("lessons", { keyPath: "code" });
        for (const name of ["days", "reviews", "checks"]) db.createObjectStore(name, { keyPath: name === "days" ? "date" : "id" });
        db.createObjectStore("meta", { keyPath: "key" });
      };
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["attempts", "lessons", "meta"], "readwrite");
        tx.objectStore("attempts").put(attempt("a"));
        tx.objectStore("lessons").put(progress);
        tx.objectStore("meta").put({ key: "settings", value: { theme: "dark", tracks: ["V1"], defaultMinutes: 60 } });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
      };
      request.onerror = () => reject(request.error);
    });
    const store = await openIndexedDbStore(factory);
    expect(store.version).toBe(DATA_VERSION);
    expect(await store.exportData()).toEqual({ ...emptyData(), attempts: [attempt("a")], lessons: [progress], settings: { theme: "dark", tracks: ["V1"], defaultMinutes: 60 } });
    await store.addAttempt(attempt("bb", { level: 4 }));
    expect((await store.attempts()).map((item) => item.level)).toEqual([1, 4]);
  });

  it("impostazioni strane prendono i valori predefiniti", () => {
    const data = migrateData({ ...emptyData(), settings: { theme: "viola", tracks: ["V9"], defaultMinutes: 45 } });
    expect(data.settings).toEqual(defaultSettings());
  });

  it("una base IndexedDB della versione 1 si apre e tiene i suoi dati", async () => {
    const factory = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const request = factory.open("compasso", 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("attempts", { keyPath: "id" }).createIndex("at", "at");
        db.createObjectStore("lessons", { keyPath: "code" });
      };
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(["attempts", "lessons"], "readwrite");
        tx.objectStore("attempts").put(attempt("a"));
        tx.objectStore("lessons").put(progress);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
      };
      request.onerror = () => reject(request.error);
    });
    const store = await openIndexedDbStore(factory);
    expect(store.version).toBe(DATA_VERSION);
    expect(await store.exportData()).toEqual({ ...emptyData(), attempts: [attempt("a")], lessons: [progress] });
    await store.addDay({ date: "2026-11-20", minutes: 40, track: "V1", completedAt: "2026-11-20T18:00:00.000Z" });
    expect((await store.exportData()).days.length).toBe(1);
  });

  it("dati di una versione futura vengono rifiutati", () => {
    expect(() => migrateData({ version: DATA_VERSION + 1, attempts: [], lessons: [] })).toThrow(DataVersionError);
  });
});

describe("riassunto per abilità", () => {
  // Revisione 4b: prima le distrazioni non entravano nel conto. La specifica (sezioni 3, 5 e 9) dice che
  // una distrazione resta un errore per la padronanza: cambia solo il posto in cui il diario la mostra.
  it("le domande lampo non contano; le distrazioni restano errori, contate a parte", () => {
    const log = [
      attempt("a", { context: "lampo", outcome: "correct", error: null }),
      attempt("bb", { outcome: "correct", error: null, level: 2 }),
      attempt("ccc", { outcome: "wrong", distraction: true }),
      attempt("dddd", { outcome: "wrong" }),
      attempt("eeeee", { outcome: "skipped", error: null, skill: "V1.M04.A07", generator: "V1.M04.A07.g1" }),
    ];
    expect(skillSummaries(log)).toEqual([
      { skill: "V1.M04.A07", attempts: 1, correct: 0, distractions: 0, bestLevel: 0, lastAt: attempt("eeeee").at },
      { skill: "V1.M06.A04", attempts: 3, correct: 1, distractions: 1, bestLevel: 2, lastAt: attempt("dddd").at },
    ]);
  });
});
