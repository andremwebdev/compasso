// @vitest-environment jsdom
// Che cosa si legge dopo una risposta sbagliata a scelta multipla: la spiegazione del catalogo, quella scritta per questo
// caso (`note`), tutti e due gli errori di un'opzione che ne ha due (`also`), e una prova vecchia le cui opzioni sono
// cambiate con un aggiornamento dell'app (controllo generale, chat 12).

import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { ExerciseView, type ReviewedAnswer } from "../../src/app/componenti/ExerciseView";
import { attempts } from "../../src/app/state";
import { findError } from "../../src/errori";
import { choiceOptions, defineGenerator, generateExercise, type Exercise } from "../../src/esercizi";

const NOTE = "Qui il segno si perde nella parentesi: lo dice solo questo esercizio.";

const generator = defineGenerator({
  code: "V1.M02.A98.g1",
  skill: "V1.M02.A98",
  lesson: "V1.M02.L01",
  title: "Spiegazioni (generatore di prova)",
  levels: [4],
  errors: ["CALC.SEGNO_TRASPORTO", "CALC.MENO_PARENTESI", "CALC.PRECEDENZA", "CALC.REGOLA_SEGNI"],
  limits: { maxInteger: 10, maxDenominator: 1 },
  generate: () => ({
    prompt: "Quale parola è quella giusta?",
    answer: {
      kind: "choice",
      correct: "giusta",
      wrong: [
        { error: "CALC.SEGNO_TRASPORTO", value: "semplice" },
        { error: "CALC.MENO_PARENTESI", value: "annotata", note: NOTE },
        { error: "CALC.PRECEDENZA", also: "CALC.REGOLA_SEGNI", value: "doppia" },
        { error: "CALC.REGOLA_SEGNI", value: "ultima" },
      ],
    },
    steps: [{ text: "Si legge." }],
    hints: ["Leggi.", "Rileggi."],
  }),
  verify: () => true,
});
const exercise: Exercise = generateExercise(generator, 4, 0);

let container: HTMLElement | null = null;
const show = (review?: ReviewedAnswer): HTMLElement => {
  container = document.createElement("div");
  document.body.append(container);
  act(() => render(h(ExerciseView, { exercise, context: review ? "simulazione" : "esercizi", ...(review ? { review } : {}) }), container as HTMLElement));
  return container;
};
const press = (root: HTMLElement, name: string): void => {
  const button = [...root.querySelectorAll("button")].find((node) => node.textContent?.trim().endsWith(name));
  if (!button) throw new Error(`manca il pulsante «${name}»`);
  act(() => button.click());
};
const answer = (word: string): string => {
  const root = show();
  press(root, word);
  press(root, "Conferma");
  return root.textContent ?? "";
};

afterEach(() => {
  if (container) act(() => render(null, container as HTMLElement));
  container?.remove();
  container = null;
  attempts.value = [];
});

const nameOf = (code: string): string => findError(code)?.name ?? "";

describe("la spiegazione di una risposta sbagliata", () => {
  it("un errore solo: nome ed esempio del catalogo", () => {
    const text = answer("semplice");
    expect(text).toContain(`Errore riconosciuto: ${nameOf("CALC.SEGNO_TRASPORTO")}`);
    expect(text).toContain("Esempio:");
    expect(text).not.toContain("Il secondo:");
  });

  it("una spiegazione scritta per questo caso prende il posto di quella generale", () => {
    const text = answer("annotata");
    expect(text).toContain(NOTE);
    expect(text).toContain(`Errore riconosciuto: ${nameOf("CALC.MENO_PARENTESI")}`);
    expect(text).not.toContain("Esempio:");
  });

  it("due errori insieme: si leggono tutti e due", () => {
    const text = answer("doppia");
    expect(text).toContain(`Primo dei due errori riconosciuti: ${nameOf("CALC.PRECEDENZA")}`);
    expect(text).toContain(`Il secondo: ${nameOf("CALC.REGOLA_SEGNI")}`);
  });
});

describe("una prova vecchia, rivista", () => {
  const indexOf = (word: string): number => choiceOptions(exercise)!.find((option) => option.content === word)!.index;
  const reviewed = (word: string, outcome: ReviewedAnswer["outcome"], error: string | null): string =>
    show({ attemptId: "vecchio", choice: indexOf(word), distraction: false, outcome, error }).textContent ?? "";

  it("se le opzioni sono le stesse, si rivede la risposta data", () => {
    const text = reviewed("semplice", "wrong", "CALC.SEGNO_TRASPORTO");
    expect(text).toContain(nameOf("CALC.SEGNO_TRASPORTO"));
    expect(text).not.toContain("le opzioni di questa domanda sono cambiate");
  });

  it("se sono cambiate vale l'esito scritto quel giorno, e lo si dice", () => {
    // Quel giorno la terza opzione era giusta, oggi è sbagliata: il punteggio della prova non cambia.
    expect(reviewed("doppia", "correct", null)).toContain("le opzioni di questa domanda sono cambiate");
    const text = reviewed("giusta", "wrong", "CALC.MENO_PARENTESI");
    expect(text).toContain("le opzioni di questa domanda sono cambiate");
    expect(text).toContain(nameOf("CALC.MENO_PARENTESI"));
  });
});
