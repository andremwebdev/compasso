// Opzioni del livello 4 «TOL» scritte come testo (`choice`): ogni opzione porta con sé il suo valore
// esatto, così due scritture dello stesso numero (2^{30} e 4^{15}) non finiscono mai tra le stesse cinque.

import { TOL_WRONG, type ExpectedWrong, type RichText } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import { distinctWrong } from "./wrong";

/** Un'opzione: il testo che si vede e una chiave del suo valore (stessa chiave, stesso valore). */
export interface TolOption {
  readonly text: RichText;
  readonly key: string;
}

/** Un'opzione sbagliata con il suo errore; null quando per questi numeri l'errore non si può fare. */
export type TolSlip = (TolOption & { readonly error: ErrorCode }) | null;

/** Le prime quattro sbagliate con un valore diverso dalla giusta e tra loro, nell'ordine dato (meno, se non ci sono). */
export function tolWrongs(correct: TolOption, slips: readonly TolSlip[]): ExpectedWrong<RichText>[] {
  return distinctWrong<TolOption>(
    correct,
    slips.map((slip) => slip && { error: slip.error, value: slip }),
    (a, b) => a.key === b.key,
  )
    .slice(0, TOL_WRONG)
    .map(({ error, value }) => ({ error, value: value.text }));
}
