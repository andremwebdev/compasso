// V1.M15.A08.g1 (geometria con più figure): verifica automatica, risposte scritte come le scrive Andrea, errori
// riconosciuti con il loro pezzo e il loro passaggio, «quale affermazione è vera» con la verità ricalcolata,
// l'esempio C10 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { choiceOptions, generateExercise } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a08-g1";
import { asWritten, wrongTexts } from "../../livello4";
import { checkRecognition } from "./problemi";

/** Nelle affermazioni il titolo dice quali due grandezze si confrontano: «Il lato dell'esagono e quello del quadrato». */
const CLAIM = "(Il|L'|La|Le) ?(lato|perimetro|area|apotema|raggio|lunghezze|superficie|volume) .* e (quello|quella|di quella|il raggio|l'area) ?.*";
const title = (names: string): RegExp => new RegExp(`^\\*\\*(${names}|${CLAIM})\\.\\*\\*`);

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M11.A04": title("La diagonale|Il lato|L'altro cateto|L'altezza|Il segmento di tangente|La base minore|Il triangolo giusto|L'altezza del cono|L'apotema del cono|Il raggio di base"),
  "V1.M11.A05": title("La similitudine|Il cono piccolo"),
  "V1.M11.A06": title("La diagonale|Il raggio|L'angolo retto|La base maggiore|L'altezza|L'altezza del cono"),
  "V1.M11.A07": title("L'area|Il perimetro|Il cerchio|Il quadrilatero|Il semicerchio"),
  "V1.M11.A10": title("Il raggio della sfera circoscritta e quello della sfera inscritta"),
  "V1.M11.A11": title("Il cono intero|La sfera|Il volume|Il cilindro|La differenza"),
};

describe("V1.M15.A08.g1 — geometria con più figure", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    checkRecognition(generator, TITLES, []);
  }, 60_000);

  it("al livello 4 cinque opzioni diverse; la posizione dell'affermazione vera cambia da un seme all'altro", () => {
    const truths = new Map<string, number>();
    let claims = 0;
    for (let seed = 0; seed < 600; seed++) {
      const exercise = generateExercise(generator, 4, seed);
      const texts = (choiceOptions(exercise) ?? []).map((option) => option.content);
      expect(new Set(texts).size, exercise.prompt).toBe(5);
      if (!exercise.prompt.endsWith("Quale affermazione è vera?") || exercise.answer.kind !== "choice") continue;
      claims++;
      // Nella soluzione una sola affermazione è detta vera, e il suo passaggio non è di nessuna sbagliata.
      const step = exercise.steps.findIndex(({ text }) => text.endsWith("È l'affermazione vera."));
      expect(exercise.steps.filter(({ text }) => text.endsWith(": è falsa.")).length, exercise.prompt).toBe(4);
      expect(exercise.answer.wrong.map((item) => item.step)).not.toContain(step + 1);
      truths.set(`${step}`, (truths.get(`${step}`) ?? 0) + 1);
    }
    expect([...truths.keys()].sort()).toEqual(["1", "2", "3", "4", "5"]);
    for (const [step, count] of truths) expect(count, `affermazione ${step}`).toBeGreaterThan(claims / 10);
  }, 30_000);

  it("l'esempio C10 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const exercise = asWritten(generator, 50);
    expect(exercise.prompt).toBe("Un trapezio isoscele è inscritto in una semicirconferenza di raggio $5$ cm, con la base maggiore sul diametro; l'altezza è $4$ cm. L'area del trapezio è:");
    if (exercise.answer.kind !== "choice") throw new Error("C10 è una scelta multipla");
    expect(exercise.answer.correct).toBe("$32\\ \\text{cm}^2$");
    expect(wrongTexts(exercise)).toEqual(expect.arrayContaining([
      ["$16\\sqrt{5}\\ \\text{cm}^2$", "GEO.LATO_ALTEZZA"],
      ["$22\\ \\text{cm}^2$", "GEO.RAGGIO_DIAMETRO"],
      ["$64\\ \\text{cm}^2$", "GEO.FORMULA_SOLIDO"],
      ["$\\left(20 + 4\\sqrt{41}\\right)\\ \\text{cm}^2$", "GEO.PITAGORA_IPOTENUSA"],
    ]));
  });
});
