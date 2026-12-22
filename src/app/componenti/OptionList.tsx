// L'elenco delle opzioni di una scelta multipla, prima della risposta: lo usano la schermata di
// esercizio e la simulazione del TOL.

import type { ChoiceOption } from "../../esercizi";
import { RichText } from "./RichText";

export function OptionList({ options, chosen, onChoose }: { options: readonly ChoiceOption[]; chosen: number | null; onChoose: (index: number) => void }) {
  return (
    <div class="options" role="radiogroup" aria-label="Risposte possibili">
      {options.map((option) => (
        <button
          key={option.index}
          type="button"
          role="radio"
          aria-checked={chosen === option.index}
          class={chosen === option.index ? "option option-chosen" : "option"}
          onClick={() => onChoose(option.index)}
        >
          <span class="option-mark" aria-hidden="true" />
          <RichText text={option.content} inline />
        </button>
      ))}
    </div>
  );
}
