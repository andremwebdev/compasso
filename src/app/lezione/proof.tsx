// Una dimostrazione scritta per intero: i passaggi numerati, ognuno con la sua giustificazione. La usano la
// lezione e le dimostrazioni da rileggere (Teoria → Dimostrazioni).

import type { ProofStep } from "../../contenuti/formato";
import { RichText } from "../componenti/RichText";

export function ProofText({ intro, steps }: { intro: string; steps: readonly ProofStep[] }) {
  return (
    <div class="box box-proof">
      <p class="box-label">Dimostrazione</p>
      <RichText text={intro} />
      <ol class="steps">
        {steps.map((step, index) => (
          <li key={index}>
            <RichText text={step.text} />
            <RichText text={step.reason} class="proof-reason" />
          </li>
        ))}
      </ol>
    </div>
  );
}
