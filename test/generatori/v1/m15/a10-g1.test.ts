// V1.M15.A10.g1 (polinomi ed equazioni con un parametro): verifica automatica, risposte scritte come le scrive
// Andrea, errori riconosciuti con il loro pezzo e il loro passaggio, i verdetti del livello 4 tutti a turno giusti,
// l'esempio C14 di docs/COMPOSTI.md con le stesse risposte sbagliate.

import { describe, expect, it } from "vitest";
import { evaluateResponse, generateExercise, type AnswerSpec } from "../../../../src/esercizi";
import { formatReport, verifyGenerator } from "../../../../src/esercizi/verify";
import generator from "../../../../src/generatori/v1/m15/a10-g1";
import { expectTolLevel, tolOptions } from "../../livello4";
import { plainText, setText } from "../../scrivi";

/** Il titolo in grassetto del passaggio in cui può nascere un errore di ogni abilità. */
const TITLES: Readonly<Record<string, RegExp>> = {
  "V1.M04.A05": /^\*\*(Il teorema del resto|Il teorema del resto, due volte|Il conto|Le due equazioni)\.\*\*/,
  "V1.M05.A08": /^\*\*(L'equazione in \$k\$|Il discriminante|La condizione|La prima condizione|Il primo coefficiente|La disequazione in \$k\$|Somma e prodotto|Le condizioni insieme)\.\*\*/,
  "V1.M06.A02": /^\*\*La disequazione in \$k\$\.\*\*/,
  "V1.M07.A01": /^\*\*Il sistema\.\*\*/,
  "V1.M07.A02": /^\*\*I termini noti\.\*\*/,
  "V1.M12.A03": /^\*\*Quando sono parallele\.\*\*/,
  strategia: /^\*\*La domanda\.\*\*/,
};

type StudentResponse = Parameters<typeof evaluateResponse>[1];

/** Le risposte come le darebbe Andrea: scritte, oppure scelte se l'esercizio è a opzioni. Indice 0: la giusta. */
function responses(answer: AnswerSpec): StudentResponse[] {
  switch (answer.kind) {
    case "number":
      return [answer.correct, ...answer.wrong.map((w) => w.value)].map((value) => ({ kind: "text", text: plainText(value) }));
    case "set":
      return [answer.correct, ...answer.wrong.map((w) => w.value)].map((value) => ({ kind: "text", text: setText(value) }));
    case "choice":
      return [answer.correct, ...answer.wrong].map((_, index) => ({ kind: "choice", index }));
    default:
      throw new Error(answer.kind);
  }
}

describe("V1.M15.A10.g1 — polinomi ed equazioni con un parametro", () => {
  it("supera la verifica automatica (2.000 semi per livello, zero problemi e zero avvisi)", () => {
    const report = verifyGenerator(generator);
    expect(report.problems, formatReport(report)).toEqual([]);
    expect(report.warnings, formatReport(report)).toEqual([]);
  }, 300_000);

  it("la risposta scritta è accettata, ogni sbagliata è riconosciuta con il suo pezzo e il suo passaggio", () => {
    const [errors, parts] = [new Set<string>(), new Set<string>()];
    for (const level of generator.levels) {
      for (let seed = 0; seed < 200; seed++) {
        const exercise = generateExercise(generator, level, seed);
        const { answer } = exercise;
        const where = `livello ${level}, seme ${seed}: ${exercise.prompt}`;
        if (answer.kind === "truefalse" || answer.kind === "ordering") throw new Error(where);
        expect(answer.wrong.length, where).toBeGreaterThanOrEqual(level >= 4 ? 4 : 3);
        const [right, ...others] = responses(answer);
        expect(evaluateResponse(exercise, right as StudentResponse).outcome, where).toBe("correct");
        answer.wrong.forEach((wrong, i) => {
          const { error, part, step } = wrong;
          errors.add(error);
          if (part !== undefined) parts.add(part);
          expect(evaluateResponse(exercise, others[i] as StudentResponse), `${where} (${error})`).toMatchObject({ outcome: "wrong", error, step });
          expect(part === undefined, `${where} (${error})`).toBe(error === "LOG.ALTRA_DOMANDA");
          expect(exercise.steps[(step ?? 0) - 1]?.text ?? "", `${where} (${error})`).toMatch(TITLES[part ?? "strategia"] as RegExp);
        });
      }
    }
    expect([...errors].sort()).toEqual([...generator.errors].sort());
    expect([...parts].sort()).toEqual([...(generator.parts ?? [])].sort());
  }, 60_000);

  it("al livello 4 «per ogni k», «per nessun k» e «solo per un k» sono tutti, a turno, la risposta giusta; le rette anche", () => {
    const counts = { all: 0, none: 0, one: 0, parallel: 0, coincide: 0 };
    expectTolLevel(generator, 1000, ({ answer }) => {
      if (answer.kind !== "choice") return;
      const { correct } = answer;
      if (correct === "per ogni valore di $k$") counts.all++;
      else if (correct === "per nessun valore di $k$") counts.none++;
      else if (correct.startsWith("solo per")) counts.one++;
      else if (correct.includes("coincidono")) counts.coincide++;
      else counts.parallel++;
    });
    for (const [name, n] of Object.entries(counts)) expect(n, name).toBeGreaterThan(60);
  }, 60_000);

  it("con k nel coefficiente di x², chi dimentica il caso di primo grado è sempre tra le sbagliate", () => {
    let seen = 0;
    for (const level of [3, 4] as const) {
      for (let seed = 0; seed < 300; seed++) {
        const { steps, answer, prompt } = generateExercise(generator, level, seed);
        if (answer.kind !== "set" || !steps[0]?.text.startsWith("**Il primo coefficiente.**")) continue;
        seen++;
        expect(answer.wrong[0]?.error, prompt).toBe("ALG.PARAMETRO_COEFFICIENTE");
      }
    }
    expect(seen).toBeGreaterThan(100);
  }, 30_000);

  it("l'esempio C14 di docs/COMPOSTI.md esce, con le sue risposte sbagliate", () => {
    const { prompt, options } = tolOptions(generator, 248350);
    expect(prompt).toBe("Il resto della divisione di $P(x) = 2x^{3} + kx^{2} - x + 3$ per $x + 1$ è $7$. Allora $k$ vale:");
    expect(options).toEqual({ "5": "giusta", "3": "ALG.RUFFINI_SEGNO", "1": "CALC.REGOLA_SEGNI", "7": "CALC.REGOLA_SEGNI", "-5": "CALC.MENO_POTENZA" });
  });
});
