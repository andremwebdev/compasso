// Opzioni del livello 4 «TOL» scritte come testo (`choice`): ogni opzione porta con sé il suo valore
// esatto, così due scritture dello stesso numero (2^{30} e 4^{15}) non finiscono mai tra le stesse cinque.

import type { ExpectedWrong, RichText } from "../../esercizi";
import type { ErrorCode } from "../../errori";
import type { Rational } from "../../motore/numbers/rational";
import { Surd } from "../../motore/numbers/surd";
import { surdLatex } from "./trig";
import { distinctWrong } from "./wrong";

/** Un'opzione: il testo che si vede e una chiave del suo valore (stessa chiave, stesso valore). */
export interface TolOption {
  readonly text: RichText;
  readonly key: string;
}

/** Un'opzione sbagliata con il suo errore (e il secondo, se sono due insieme); null quando per questi numeri l'errore non si può fare. */
export type TolSlip = (TolOption & Omit<ExpectedWrong<RichText>, "value">) | null;

/** Le sbagliate con un valore diverso dalla giusta e tra loro, nell'ordine dato. Se sono più di quattro, quali mostrare lo decide src/esercizi/tol-options.ts. */
export function tolWrongs(correct: TolOption, slips: readonly TolSlip[]): ExpectedWrong<RichText>[] {
  const candidates = slips.map((slip) => slip && { error: slip.error, value: slip });
  return distinctWrong<NonNullable<TolSlip> | TolOption>(correct, candidates, (a, b) => a.key === b.key).map(({ error, value }) => {
    const { text, key: _key, ...rest } = value;
    return { error, ...rest, value: text };
  });
}

/** I codici di chi fa due errori insieme: serve un'opzione così perché la giusta non sia quella che somiglia a tutte (tol-options.ts). */
export const both = (error: ErrorCode, also: ErrorCode): { readonly error: ErrorCode; readonly also?: ErrorCode } => (error === also ? { error } : { error, also });

/** Una sbagliata che è un elenco (valori di k, coppie di un sistema): gli elementi che scrive chi fa l'errore. */
export type ListSlip<T> = { readonly error: ErrorCode; readonly items: readonly T[] } | null;

/**
 * Le opzioni di un elenco: ogni errore toglie o aggiunge elementi alla risposta giusta, e due errori che
 * toccano elementi diversi si possono fare insieme. Prima gli errori da soli, poi quelli a due a due.
 */
export function listSlips<T>(correct: readonly T[], slips: readonly ListSlip<T>[], keyOf: (item: T) => string, optionOf: (items: readonly T[]) => TolOption): TolSlip[] {
  const changed = (from: readonly T[], to: readonly T[]): T[] => [...from.filter((item) => !to.some((other) => keyOf(other) === keyOf(item))), ...to.filter((item) => !from.some((other) => keyOf(other) === keyOf(item)))];
  const single = slips.flatMap((slip) => slip ?? []);
  const changes = single.map((slip) => changed(correct, slip.items));
  const doubled = single.flatMap((first, i) =>
    single.slice(i + 1).flatMap((second, k) => {
      const [mine, other] = [changes[i] as T[], changes[i + 1 + k] as T[]];
      const items = changed(changed(correct, mine), other);
      const apart = !mine.some((item) => other.some((twin) => keyOf(twin) === keyOf(item)));
      return apart && items.length > 0 ? [{ ...optionOf(items), ...both(first.error, second.error) }] : [];
    }),
  );
  return [...single.map((slip) => ({ ...optionOf(slip.items), error: slip.error })), ...doubled];
}

/** Un numero esatto come opzione, con le frazioni grandi: la chiave è il valore, non la scrittura. */
export function numberOption(value: Surd | Rational | number): TolOption {
  const exactValue = Surd.from(value);
  return { text: `$${surdLatex(exactValue).replace(/\\frac/g, "\\dfrac")}$`, key: exactValue.toString() };
}

/** L'opzione «non si può dire»: sbagliata, perché la misura che manca si semplifica. Non è mai quella giusta, quindi si vede di rado. */
export const missingData = (reason: string): NonNullable<TolSlip> => ({ text: `non si può dire: ${reason}`, key: "dati insufficienti", error: "LOG.DATI_INSUFFICIENTI", rare: true });
