// «Quante soluzioni ha» al livello 4 «TOL»: l'opzione dice quante sono e quali («due: $x = 2$ e $x = -3$»), perché
// errori diversi danno spesso lo stesso numero di soluzioni.

import type { RichText } from "../../esercizi";
import type { TolOption } from "./tol";

const COUNT_WORDS = ["nessuna", "una", "due", "tre", "quattro"] as const;

/** «nessuna», «una: …», «due: … e …»: le soluzioni nell'ordine dato, senza ripetizioni. La chiave non dipende dall'ordine. */
export function countedOption(items: readonly { readonly text: RichText; readonly key: string }[]): TolOption {
  const distinct = items.filter((item, i) => items.findIndex((other) => other.key === item.key) === i);
  const word = COUNT_WORDS[distinct.length];
  if (word === undefined) throw new Error(`countedOption: ${distinct.length} soluzioni sono troppe per un'opzione.`);
  const texts = distinct.map((item) => item.text);
  const list = texts.length < 2 ? texts.join("") : `${texts.slice(0, -1).join(", ")} e ${texts[texts.length - 1]}`;
  return { text: list === "" ? word : `${word}: ${list}`, key: `${distinct.length}|${distinct.map((item) => item.key).sort().join("|")}` };
}
