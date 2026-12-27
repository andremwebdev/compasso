// Conti della sessione di Oggi: taratura dei tempi, ripasso, difficoltà crescente, alternanza dei binari.

import { describe, expect, it } from "vitest";
import type { DayRecord, TodaySession } from "../../src/dati";
import { exerciseCount, PHASE_MINUTES, phaseMinutes, rampLevels, reviewPlan, sessionIsOpen, trackForToday } from "../../src/app/oggi/plan";

const day = (date: string, track: DayRecord["track"]): DayRecord => ({ date, minutes: 40, track, completedAt: `${date}T18:00:00.000Z` });

describe("sessione di Oggi", () => {
  it("la taratura della specifica: ogni durata somma i suoi minuti", () => {
    expect(PHASE_MINUTES[20]).toEqual([5, 9, 4, 1, 1]);
    expect(PHASE_MINUTES[40]).toEqual([8, 16, 9, 5, 2]);
    expect(PHASE_MINUTES[60]).toEqual([10, 22, 15, 10, 3]);
    for (const minutes of [20, 40, 60] as const) expect(PHASE_MINUTES[minutes].reduce((a, b) => a + b, 0)).toBe(minutes);
  });

  it("senza lezione nuova il tempo della lezione passa agli esercizi", () => {
    expect(phaseMinutes(40, false)).toEqual([8, 0, 25, 5, 2]);
    expect(phaseMinutes(40, true)).toEqual([8, 16, 9, 5, 2]);
    expect([exerciseCount(1), exerciseCount(4), exerciseCount(9), exerciseCount(15)]).toEqual([1, 2, 5, 8]);
  });

  it("ripasso: metà del tempo alle flashcard, quello che avanza all'altra parte", () => {
    expect(reviewPlan(8, 20, 1)).toEqual({ cards: 12, exercises: 1, spare: 0 });
    expect(reviewPlan(8, 2, 5)).toEqual({ cards: 2, exercises: 3, spare: 2 });
    expect(reviewPlan(8, 0, 0)).toEqual({ cards: 0, exercises: 0, spare: 16 });
    expect(reviewPlan(5, 30, 30)).toEqual({ cards: 6, exercises: 1, spare: 0 });
  });

  it("esercizi sulla lezione a difficoltà crescente", () => {
    expect(rampLevels(5)).toEqual([1, 1, 2, 2, 3]);
    expect(rampLevels(2)).toEqual([1, 2]);
    expect(rampLevels(1)).toEqual([2]);
  });

  it("la rampa resta dentro i livelli dell'abilità: per un composto 2 → 3 → 4", () => {
    expect(rampLevels(5, [1, 2, 3, 4])).toEqual([1, 1, 2, 2, 3]);
    expect(rampLevels(5, [2, 3, 4, 5])).toEqual([2, 2, 3, 3, 4]);
    expect(rampLevels(5, [1, 2])).toEqual([1, 1, 2, 2, 2]);
    expect(rampLevels(1, [2, 3, 4, 5])).toEqual([2]);
    expect(rampLevels(1, [3, 4])).toEqual([3]);
  });

  it("la sessione cominciata ieri sera vale fino a quattro ore dopo l'inizio, quella di ieri mattina no", () => {
    const begun = (when: string): TodaySession => ({ date: when.slice(0, 10), minutes: 40, track: "V1", lesson: null, phase: 2, doneInPhase: 0, startedAt: new Date(when).toISOString() });
    const open = (when: string, now: string): boolean => sessionIsOpen(begun(when), new Date(now));
    expect(open("2027-01-12T09:00:00", "2027-01-12T23:59:00")).toBe(true);
    expect(open("2027-01-12T23:50:00", "2027-01-13T00:05:00")).toBe(true);
    expect(open("2027-01-12T21:30:00", "2027-01-13T01:29:00")).toBe(true);
    expect(open("2027-01-12T21:30:00", "2027-01-13T01:31:00")).toBe(false);
    expect(open("2027-01-11T23:50:00", "2027-01-13T00:05:00")).toBe(false);
    // L'orologio del telefono è tornato indietro: non è una sessione di oggi.
    expect(open("2027-01-13T10:00:00", "2027-01-12T10:00:00")).toBe(false);
  });

  it("i binari attivi si alternano giorno per giorno; una lezione a metà continua il giorno dopo", () => {
    const none = (): boolean => false;
    expect(trackForToday(["V2", "V3"], [], "2026-11-20", none)).toBe("V2");
    expect(trackForToday(["V2", "V3"], [day("2026-11-18", "V3"), day("2026-11-19", "V2")], "2026-11-20", none)).toBe("V3");
    expect(trackForToday(["V2", "V3"], [day("2026-11-19", "V3")], "2026-11-20", none)).toBe("V2");
    // La sessione di oggi già fatta non cambia il binario di oggi.
    expect(trackForToday(["V2", "V3"], [day("2026-11-19", "V2"), day("2026-11-20", "V3")], "2026-11-20", none)).toBe("V3");
    expect(trackForToday(["V2", "V3"], [day("2026-11-19", "V2")], "2026-11-20", (track) => track === "V2")).toBe("V2");
    expect(trackForToday(["V1"], [day("2026-11-19", "V1")], "2026-11-20", none)).toBe("V1");
    expect(trackForToday(["V1"], [day("2026-11-19", "V3")], "2026-11-20", none)).toBe("V1");
  });
});
