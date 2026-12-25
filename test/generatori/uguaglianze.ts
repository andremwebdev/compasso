// Le catene di uguaglianze tra numeri scritte nei passaggi: «10/40 + 4/40 − 1/40 = 13/40». Legge il LaTeX mostrato,
// non il modello, e dice quali sono false (controllo generale, causa K9: passaggi che non corrispondono al conto).

import type { Exercise } from "../../src/esercizi";

/** Il valore di un pezzo di formula fatto solo di numeri, frazioni, + − · : e parentesi; null se c'è altro. */
export function numericValue(latex: string): number | null {
  let text = latex
    .replace(/\{,\}/g, ".")
    .replace(/\\left|\\right|\\!|\\,|\\;|\\ |~/g, "")
    .replace(/\\cdot|\\times/g, "*")
    .trim();
  // Le frazioni dall'interno verso l'esterno.
  for (let round = 0; round < 6; round += 1) text = text.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))");
  text = text.replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\^(\d)/g, "**$1").replace(/:/g, "/");
  if (text === "" || !/^[\d\s.+\-*/()]+$/.test(text) || !/\d/.test(text)) return null;
  // Una frazione accanto a un numero senza segno («2 1/3») non è un conto.
  if (/[\d)]\s*\(|\)\s*\d|\d\s+\d/.test(text)) return null;
  try {
    const value = Function(`"use strict"; return (${text.replace(/-\s*(\d+(?:\.\d+)?)\*\*/g, "-1*$1**")});`)() as number;
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** Le uguaglianze false tra numeri in una formula: in una catena a = b = c si confronta ogni membro numerico con il successivo. */
export function falseEqualities(formula: string): string[] {
  const out: string[] = [];
  // «≈», «⟹» e simili spezzano la catena; il testo dentro \text{…} non è un conto.
  for (const chain of formula.split(/\\approx|\\simeq|\\Rightarrow|\\implies|\\iff|\\Leftrightarrow|\\to|\\ne(?![a-z])|\\le(?![a-z])|\\ge(?![a-z])|[<>,;&]|\\\\|\\quad|\\text\{/)) {
    const sides = chain.split("=");
    for (let i = 1; i < sides.length; i += 1) {
      const [left, right] = [numericValue(sides[i - 1] as string), numericValue(sides[i] as string)];
      if (left !== null && right !== null && Math.abs(left - right) > 1e-9 * Math.max(1, Math.abs(left))) out.push(`${(sides[i - 1] as string).trim()} = ${(sides[i] as string).trim()}`);
    }
  }
  return out;
}

/** Tutte le formule di un testo con $…$ e $$…$$. */
export const formulasOf = (text: string): string[] => [...text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)].map((match) => (match[1] ?? match[2]) as string);

/** Le uguaglianze false nei passaggi di un esercizio. */
export const falseSteps = (exercise: Exercise): string[] => exercise.steps.flatMap((step) => formulasOf(step.text).flatMap(falseEqualities));
