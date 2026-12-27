// La simulazione del TOL (specifica, sezione 8) senza schermate: composizione per aree con i generatori
// veri, cronometro e tempi, righe del registro, punteggio, analisi e strategia della penalità.

import { describe, expect, it } from "vitest";
import { moduleOf, skillOf } from "../../src/codici";
import { countsForMastery, diaryEntries, skillMasteries, type AttemptRecord, type ExamSession } from "../../src/dati";
import { choiceOptions, evaluateResponse, generateExercise, type Exercise } from "../../src/esercizi";
import { findGenerator, findGeneratorInfo, generatorInfos } from "../../src/generatori";
import { clockText, doubtStrategy, examResult, gainText, lastExamGenerators, lastExamId, pointsText, tallyOf, tolText } from "../../src/app/simulazione/analysis";
import { areaOfSkill, EXAM_AREAS, EXAM_QUESTIONS, examModules, SAME_QUESTION } from "../../src/app/simulazione/areas";
import { composeExam, examLevel, type ExamPick, type ExamSource } from "../../src/app/simulazione/compose";
import {
  addTime, answeredCount, chooseOption, EXAM_MINUTES, examAttempts, examDeadline, goToQuestion, newExam, remainingMillis, screenTime, toggleDoubt,
} from "../../src/app/simulazione/session";

const source: ExamSource = { infos: generatorInfos, find: findGenerator };
const exerciseOf = (pick: ExamPick): Exercise => generateExercise(findGenerator(pick.generator)!, pick.level, pick.seed);

describe("le aree", () => {
  it("fanno 25 quesiti, con la distribuzione di docs/COMPOSTI.md, 5.3", () => {
    expect(EXAM_AREAS.map((area) => [area.id, area.questions])).toEqual([
      ["logica", 3], ["aritmetica", 3], ["algebra", 4], ["funzioni", 4], ["geometria", 6], ["trigonometria", 3], ["statistica", 2],
    ]);
    expect(EXAM_QUESTIONS).toBe(25);
  });

  it("ogni abilità del Volume 1 con un generatore ha un'area, e le altre nessuna", () => {
    for (const info of generatorInfos) {
      const area = areaOfSkill(info.skill);
      if (info.code.startsWith("V1.")) expect(area, info.code).toBeDefined();
      else expect(area, info.code).toBeUndefined();
    }
    expect(areaOfSkill("V1.M15.A05")?.id).toBe("statistica");
    expect(areaOfSkill("V1.M15.A08")?.id).toBe("geometria");
    expect(examModules).toHaveLength(15);
  });
});

describe("composizione", () => {
  it("in 150 prove: 25 quesiti, aree giuste, abilità tutte diverse, cinque opzioni, livello 4 o 3", () => {
    const composedCounts: number[] = [];
    for (let seed = 0; seed < 150; seed += 1) {
      const picks = composeExam(seed, source);
      expect(picks).toHaveLength(25);
      expect(new Set(picks.map((pick) => skillOf(pick.generator))).size, `seme ${seed}: abilità ripetute`).toBe(25);
      for (const area of EXAM_AREAS) {
        const inArea = picks.filter((pick) => areaOfSkill(skillOf(pick.generator)) === area);
        expect(inArea, `seme ${seed}, ${area.id}`).toHaveLength(area.questions);
        // Dove un composto c'è, almeno uno entra.
        const available = generatorInfos.some((info) => area.composed.includes(info.skill));
        if (available) expect(inArea.some((pick) => area.composed.includes(skillOf(pick.generator))), `seme ${seed}, ${area.id}: manca il composto`).toBe(true);
      }
      composedCounts.push(picks.filter((pick) => findGeneratorInfo(pick.generator)?.parts !== undefined).length);
      for (const pick of picks) {
        const info = findGeneratorInfo(pick.generator)!;
        expect(pick.level).toBe(info.levels.includes(4) ? 4 : 3);
        const exercise = exerciseOf(pick);
        const options = choiceOptions(exercise)!;
        expect(options, `${pick.generator} ${pick.level} ${pick.seed}`).toHaveLength(5);
        expect(new Set(options.map((option) => option.content)).size).toBe(5);
        expect(options.filter((option) => evaluateResponse(exercise, { kind: "choice", index: option.index }).outcome === "correct")).toHaveLength(1);
      }
    }
    // Circa un terzo di composti (docs/COMPOSTI.md, 5.3): tra 6 e 11 su 25.
    const average = composedCounts.reduce((sum, n) => sum + n, 0) / composedCounts.length;
    expect(average).toBeGreaterThanOrEqual(6);
    expect(average).toBeLessThanOrEqual(11);
  }, 120_000);

  it("stesso seme, stessa prova; semi diversi, prove e ordini diversi", () => {
    expect(composeExam(7, source)).toEqual(composeExam(7, source));
    const keys = Array.from({ length: 10 }, (_, seed) => JSON.stringify(composeExam(seed, source)));
    expect(new Set(keys).size).toBe(10);
    // Le aree sono mescolate: la prima domanda non è sempre della stessa.
    expect(new Set(Array.from({ length: 10 }, (_, seed) => moduleOf(composeExam(seed, source)[0]!.generator))).size).toBeGreaterThan(2);
  }, 30_000);

  it("i moduli di un'area si dividono i posti", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const algebra = composeExam(seed, source).filter((pick) => areaOfSkill(skillOf(pick.generator))?.id === "algebra");
      expect(new Set(algebra.map((pick) => moduleOf(pick.generator))).size).toBeGreaterThanOrEqual(3);
    }
  }, 30_000);

  it("i tipi di quesito della prova prima tornano solo se nell'area non c'è altro (D01-13, D10-02)", () => {
    let repeated = 0;
    let previous: ReadonlySet<string> = new Set();
    for (let seed = 0; seed < 30; seed += 1) {
      const picks = composeExam(seed, source, previous);
      expect(picks).toHaveLength(25);
      if (seed > 0) repeated += picks.filter((pick) => previous.has(pick.generator)).length;
      // Con la stessa prova prima, la stessa prova.
      if (seed < 3) expect(composeExam(seed, source, previous)).toEqual(picks);
      previous = new Set(picks.map((pick) => pick.generator));
    }
    // Prima erano 15 su 25 tra due prove di fila; nei due test ufficiali sono 6.
    expect(repeated / 29).toBeLessThan(6);
  }, 60_000);

  it("la prova prima si ricava dal registro", () => {
    const row = (exam: string, generator: string, at: number): AttemptRecord =>
      ({ id: `${exam}-${generator}`, at: new Date(at).toISOString(), context: "simulazione", generator, exam: { id: exam } }) as unknown as AttemptRecord;
    const log = [row("prima", "V1.M01.A01.g1", 1), row("seconda", "V1.M02.A02.g1", 2), row("seconda", "V1.M03.A01.g1", 2)];
    expect([...lastExamGenerators(log)].sort()).toEqual(["V1.M02.A02.g1", "V1.M03.A01.g1"]);
    expect(lastExamGenerators([]).size).toBe(0);
  });

  it("due abilità che fanno la stessa domanda («Il dominio di…») non stanno nella stessa prova (D01-14)", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const skills = new Set(composeExam(seed, source).map((pick) => skillOf(pick.generator)));
      for (const [one, other] of SAME_QUESTION) expect(skills.has(one) && skills.has(other), `seme ${seed}: ${one} e ${other}`).toBe(false);
    }
  }, 60_000);

  it("livello 4 se c'è, sennò 3; un generatore senza né l'uno né l'altro resta fuori", () => {
    expect(examLevel([1, 2, 3, 4])).toBe(4);
    expect(examLevel([2, 3, 4, 5])).toBe(4);
    expect(examLevel([1, 2, 3])).toBe(3);
    expect(examLevel([1, 2])).toBeNull();
  });

  it("se un'area non ha abbastanza quesiti lo dice, invece di dare una prova più corta", () => {
    const poor: ExamSource = { ...source, infos: generatorInfos.filter((info) => !info.code.startsWith("V1.M12")).filter((info) => !info.code.startsWith("V1.M11")) };
    expect(() => composeExam(1, poor)).toThrow(/Geometria/);
  });
});

const START = Date.parse("2026-12-22T10:00:00.000Z");
const minutes = (n: number): number => n * 60_000;

describe("la prova in corso", () => {
  const exam = newExam("prova", START, composeExam(3, source));

  it("il cronometro parte da 65 minuti e dipende solo dall'ora di inizio", () => {
    expect(EXAM_MINUTES).toBe(65);
    expect(remainingMillis(exam, START)).toBe(minutes(65));
    expect(remainingMillis(exam, START + minutes(64))).toBe(minutes(1));
    expect(remainingMillis(exam, START + minutes(65))).toBe(0);
    expect(remainingMillis(exam, START + minutes(500))).toBe(0);
    // Un orologio spostato indietro non regala tempo oltre i 65 minuti.
    expect(remainingMillis(exam, START - minutes(30))).toBe(minutes(65));
  });

  it("risposta, segnalino e tempo vanno alla domanda aperta; la risposta si cambia e si toglie", () => {
    let session = addTime(toggleDoubt(chooseOption(exam, 2)), 1500);
    expect(session.questions[0]).toMatchObject({ choice: 2, doubt: true, millis: 1500 });
    session = chooseOption(goToQuestion(session, 4), 0);
    expect(session.current).toBe(4);
    expect(answeredCount(session)).toBe(2);
    session = goToQuestion(session, 0);
    session = toggleDoubt(chooseOption(session, null));
    expect(session.questions[0]).toMatchObject({ choice: null, doubt: false, millis: 1500 });
    expect(answeredCount(session)).toBe(1);
    expect(goToQuestion(session, -1).current).toBe(0);
    expect(goToQuestion(session, 99).current).toBe(24);
  });

  it("il tempo per domanda non conta l'app sospesa né quello dopo la fine", () => {
    expect(screenTime(exam, START, START + 1000)).toBe(1000);
    expect(screenTime(exam, START, START + minutes(10))).toBe(0);
    expect(screenTime(exam, START + 1000, START)).toBe(0);
    expect(screenTime(exam, examDeadline(exam) - 400, examDeadline(exam) + 600)).toBe(400);
  });
});

/** Una prova con gli esiti voluti: c giusta, w sbagliata, s aperta e non data, n mai aperta; maiuscola: con il segnalino. */
function play(outcomes: string, id = "prova"): ExamSession {
  const exam = newExam(id, START, composeExam(11, source));
  return {
    ...exam,
    questions: exam.questions.map((question, index) => {
      const code = outcomes[index] ?? "n";
      const kind = code.toLowerCase();
      return { ...question, choice: kind === "c" ? 0 : kind === "w" ? 1 + (index % 4) : null, doubt: code !== kind, millis: kind === "n" ? 0 : (index + 1) * 1000 };
    }),
  };
}
const attemptsOf = (exam: ExamSession, now = START + minutes(50)): AttemptRecord[] => examAttempts(exam, exerciseOf, now);

describe("la consegna", () => {
  // 12 giuste, 6 sbagliate, 4 non date, 3 mai aperte; dubbio: 3 giuste, 2 sbagliate, 1 non data.
  const played = play("cccccccccCCCwwwwWWsssSnnn");
  const rows = attemptsOf(played);

  it("una riga per domanda, con il contesto «simulazione» e l'esercizio che la rigenera", () => {
    expect(rows).toHaveLength(25);
    expect(new Set(rows.map((row) => row.id)).size).toBe(25);
    rows.forEach((row, index) => {
      const question = played.questions[index]!;
      expect(row).toMatchObject({ context: "simulazione", generator: question.generator, level: question.level, seed: question.seed, skill: skillOf(question.generator), hints: 0, distraction: false });
      expect(row.exam).toEqual({ id: "prova", question: index + 1, choice: question.choice, doubt: question.doubt });
    });
    expect(rows.map((row) => row.outcome[0]).join("")).toBe("c".repeat(12) + "w".repeat(6) + "s".repeat(7));
  });

  it("le sbagliate portano il codice dell'errore scelto, ed entrano nel diario", () => {
    for (const row of rows) {
      if (row.outcome !== "wrong") expect(row.error).toBeNull();
      else {
        const exercise = exerciseOf({ generator: row.generator!, level: row.level!, seed: row.seed! });
        const wrong = "wrong" in exercise.answer ? exercise.answer.wrong[row.exam!.choice! - 1] : undefined;
        expect(row.error).toBe(wrong?.error);
      }
    }
    expect(diaryEntries(rows, new Date(START + minutes(60))).reduce((sum, entry) => sum + entry.count, 0)).toBe(6);
  });

  it("consegnare di nuovo dà le stesse righe; dopo la fine vale l'ora della fine", () => {
    expect(attemptsOf(played)).toEqual(rows);
    expect(attemptsOf(played, START + minutes(900))[0]!.at).toBe(new Date(START + minutes(65)).toISOString());
  });

  it("una domanda mai aperta non conta per la padronanza; una aperta e non data sì", () => {
    expect(rows.map(countsForMastery).filter(Boolean)).toHaveLength(22);
    const map = skillMasteries(rows, [], new Date(START + minutes(60)), "2026-12-22");
    expect(map.has(rows[21]!.skill!)).toBe(true);
    expect(map.has(rows[24]!.skill!)).toBe(false);
  });
});

describe("punteggio e analisi", () => {
  const rows = attemptsOf(play("cccccccccCCCwwwwWWsssSnnn"));
  const other = attemptsOf(play("w".repeat(25), "altra"), START - minutes(5000));
  const result = examResult([...other, ...rows].reverse(), "prova")!;

  it("+1, −0,25, 0; il totale è il punteggio × 2,6", () => {
    // 12 − 6 · 0,25 = 10,5; 10,5 · 2,6 = 27,3.
    expect(result.total).toEqual({ questions: 25, correct: 12, wrong: 6, skipped: 7, quarters: 42 });
    expect(pointsText(result.total.quarters)).toBe("10,5");
    expect(tolText(result.total.quarters)).toBe("27,3");
    expect(result.attempts.map((attempt) => attempt.exam.question)).toEqual(Array.from({ length: 25 }, (_, k) => k + 1));
  });

  it("i numeri si scrivono esatti, all'italiana, anche sotto zero", () => {
    expect([100, 0, 65, 1, -1, -25, 4].map(pointsText)).toEqual(["25", "0", "16,25", "0,25", "−0,25", "−6,25", "1"]);
    expect([100, 0, 65, 1, -1, -25, 4].map(tolText)).toEqual(["65", "0", "42,25", "0,65", "−0,65", "−16,25", "2,6"]);
    // Il conto in quarti è lo stesso di quello con i decimali, per ogni esito possibile.
    for (let correct = 0; correct <= 25; correct += 1) {
      for (let wrong = 0; correct + wrong <= 25; wrong += 1) {
        const { quarters } = tallyOf([...Array(correct).fill({ outcome: "correct" }), ...Array(wrong).fill({ outcome: "wrong" })]);
        const read = (text: string): number => Number(text.replace("−", "-").replace(",", "."));
        expect(read(pointsText(quarters))).toBeCloseTo(correct - 0.25 * wrong, 9);
        expect(read(tolText(quarters))).toBeCloseTo((correct - 0.25 * wrong) * 2.6, 9);
      }
    }
    expect([3, -2, 0].map(gainText)).toEqual(["+0,75", "−0,5", "0"]);
    expect([0, 59_400, 59_600, 245_000, minutes(65)].map((ms) => clockText(ms))).toEqual(["0:00", "0:59", "1:00", "4:05", "65:00"]);
    expect(clockText(1, Math.ceil)).toBe("0:01");
  });

  it("area per area: i quesiti sono quelli della composizione e i conti tornano con il totale", () => {
    expect(result.areas.map(({ area, tally }) => [area.id, tally.questions])).toEqual(EXAM_AREAS.map((area) => [area.id, area.questions]));
    for (const key of ["correct", "wrong", "skipped", "quarters"] as const) expect(result.areas.reduce((sum, { tally }) => sum + tally[key], 0)).toBe(result.total[key]);
  });

  it("tempi: somma, le cinque più lunghe, quelle mai aperte", () => {
    expect(result.millis).toBe(1000 * ((22 * 23) / 2));
    expect(result.slowest.map((attempt) => attempt.exam.question)).toEqual([22, 21, 20, 19, 18]);
    expect(result.unopened).toBe(3);
  });

  it("strategia della penalità: contano solo le «dubbio» con una risposta", () => {
    // Tre giuste e due sbagliate: +2,5. Senza, 10,5 − 2,5 = 8.
    expect(result.strategy).toEqual({ answered: 5, correct: 3, wrong: 2, gain: 10, withoutDoubts: 32, left: 1 });
    const losing = examResult(attemptsOf(play("cWWWc")), "prova")!.strategy;
    expect(losing).toEqual({ answered: 3, correct: 0, wrong: 3, gain: -3, withoutDoubts: 8, left: 0 });
    // Una giusta e quattro sbagliate: lo stesso punteggio (è la media di chi tira a caso).
    expect(examResult(attemptsOf(play("CWWWW")), "prova")!.strategy.gain).toBe(0);
    expect(doubtStrategy([])).toEqual({ answered: 0, correct: 0, wrong: 0, gain: 0, withoutDoubts: 0, left: 0 });
  });

  it("l'ultima prova consegnata si trova nel registro; una che non c'è dà null", () => {
    expect(lastExamId([...rows, ...other])).toBe("prova");
    expect(lastExamId([])).toBeNull();
    expect(examResult(rows, "nessuna")).toBeNull();
  });
});
