// Quesiti «quale deduzione è corretta»: dalle affermazioni già giudicate (vere o false, provando i numeri)
// sceglie la giusta e le quattro sbagliate, in modo che la giusta non si riconosca dalla forma della frase.

import { TOL_WRONG, type GeneratorContext } from "../../esercizi";
import type { ErrorCode } from "../../errori";

type Rng_ = GeneratorContext["rng"];

/** La forma della frase: serve a non dare sempre la stessa forma alla risposta giusta. */
export type Shape =
  | "multiplo" | "non multiplo" | "parità" | "resto" | "confronto" | "e" | "oppure" | "se"
  | "primo grado" | "valore assoluto" | "radice" | "potenza" | "reciproco" | "prodotto" | "intervallo" | "uguaglianza";

/** Un'affermazione giudicata. */
export interface Judged {
  readonly text: string;
  readonly shape: Shape;
  /** L'errore di chi la crede vera; null se è vera. */
  readonly error: ErrorCode | null;
  /** Se è vera, perché; se è falsa, il controesempio con la spiegazione dell'errore. */
  readonly why: string;
  /** Vero o falso nei primi casi: due affermazioni con gli stessi valori dicono la stessa cosa. */
  readonly signature: string;
}

/** Un quesito pronto da comporre: testo, primo passaggio, indizi e affermazioni tra cui scegliere. */
export interface Question {
  readonly prompt: string;
  readonly given: string;
  readonly hints: readonly [string, string];
  readonly options: readonly Judged[];
}

export interface ChosenQuestion extends Omit<Question, "options"> {
  readonly right: Judged;
  readonly wrong: readonly Judged[];
}

export const ONE_EXAMPLE = "LOG.DA_UN_ESEMPIO";
/** Al più tre opzioni «vere per l'esempio più semplice»: almeno un'altra nasce da un errore diverso. */
const MAX_EXAMPLES = 3;

const complement = (signature: string): string => signature.replace(/[01]/g, (c) => (c === "0" ? "1" : "0"));
/** Vera in almeno un quarto dei primi casi. */
const oftenTrue = (signature: string): boolean => 4 * signature.replace(/0/g, "").length >= signature.length;
/**
 * Due affermazioni dicono la stessa cosa, o l'una il contrario dell'altra? Quelle quasi sempre false non si
 * confrontano: con b ≤ 0, «|b| = b» e «ab ≥ 0» valgono solo per b = 0, ma sono due errori diversi.
 */
const redundant = (p: string, q: string): boolean => oftenTrue(p) && oftenTrue(q) && (p === q || p === complement(q));

/** Il testo con √(E²) scritta |E|: «√(b²) = b» e «|b| = b» sono la stessa affermazione, qualunque sia l'ipotesi (docs/controllo, D10-05). */
const sameWords = (text: string): string => text.replace(/\\sqrt\{(?:\\left\(([^()]*)\\right\)|([a-z]))\^\{2\}\}/g, (_, inside: string | undefined, letter: string | undefined) => `\\left|${inside ?? letter}\\right|`);

/**
 * Prima la giusta: si estrae la forma della frase, poi l'affermazione vera. Poi le quattro sbagliate: almeno una
 * con la stessa forma della giusta, almeno una con un errore diverso da «vale per un esempio», mai due che dicono
 * la stessa cosa o l'una il contrario dell'altra. null se con queste affermazioni non si può.
 */
export function chooseOptions(rng: Rng_, question: Question): ChosenQuestion | null {
  const { options, ...rest } = question;
  const wrongs = rng.shuffle(options.filter((o) => o.error !== null));
  const rights = options.filter((o) => o.error === null && wrongs.some((w) => w.shape === o.shape));
  const shapes = [...new Set(rights.map((o) => o.shape))];
  if (shapes.length === 0) return null;
  const shape = rng.pick(shapes);
  const right = rng.pick(rights.filter((o) => o.shape === shape));

  const chosen: Judged[] = [];
  const fits = (o: Judged): boolean =>
    !chosen.some((c) => sameWords(c.text) === sameWords(o.text) || redundant(c.signature, o.signature)) &&
    (o.error !== ONE_EXAMPLE || chosen.filter((c) => c.error === ONE_EXAMPLE).length < MAX_EXAMPLES);
  const take = (test: (o: Judged) => boolean): void => {
    const next = wrongs.find((o) => test(o) && fits(o));
    if (next && chosen.length < TOL_WRONG) chosen.push(next);
  };
  take((o) => o.shape === shape);
  if (chosen.every((c) => c.error === ONE_EXAMPLE)) take((o) => o.error !== ONE_EXAMPLE);
  if (chosen.every((c) => c.error === ONE_EXAMPLE)) return null;
  // Poi errori e forme diverse da quelli già presi, finché ce ne sono.
  while (chosen.length < TOL_WRONG) {
    const before = chosen.length;
    take((o) => !chosen.some((c) => c.error === o.error) && !chosen.some((c) => c.shape === o.shape));
    const few = (test: (c: Judged) => boolean): boolean => chosen.filter(test).length < 2;
    if (chosen.length === before) take((o) => few((c) => c.shape === o.shape) && few((c) => c.error === o.error));
    if (chosen.length === before) take((o) => few((c) => c.shape === o.shape));
    if (chosen.length === before) take(() => true);
    if (chosen.length === before) return null;
  }
  return { ...rest, right, wrong: chosen };
}
