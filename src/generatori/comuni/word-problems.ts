// Strumenti comuni dei problemi con testo di V1.M15 (percentuali, medie): la risposta è un numero esatto
// oppure «i dati non bastano», la catena si ferma appena una svista dà già la risposta finale, e al livello 4
// i valori diventano opzioni scritte a parole. La catena è quella di `composti.ts`.

import type { SkillCode } from "../../codici";
import type { AnswerSpec, Level, SolutionStep } from "../../esercizi";
import { exact } from "../../esercizi";
import { Rational } from "../../motore/numbers/rational";
import { compose, tolWrongsOf, type ChainPart, type Composite, type Slip } from "./composti";
import { decimalDigits, statExpr, statLatex } from "./statistics";
import { distinctWrong, type WrongCandidate } from "./wrong";

/** La risposta di un problema: un numero, oppure «non si può dire» (quasi sempre sbagliata, LOG.DATI_INSUFFICIENTI; a volte giusta in V1.M15.A06). */
export type Value = Rational | "insufficient";

/** Lo stato di un problema contiene la risposta, appena c'è. */
export interface Solving {
  readonly answer: Value | null;
  /** Vero se la risposta viene da una svista che può dare un numero più grande di quelli ammessi (il conto senza il vincolo). */
  readonly anySize?: true;
}

const sameValue = (a: Value, b: Value): boolean => (typeof a === "string" || typeof b === "string" ? a === b : a.eq(b));

/**
 * Un pezzo della catena. Se una svista ha già dato la risposta finale (`answer`), i pezzi dopo la lasciano
 * com'è: chi somma le percentuali per tornare al prezzo iniziale non fa più nessun altro passaggio.
 */
export const piece = <S extends { readonly answer: unknown }>(skill: SkillCode | null, apply: (before: S) => S, steps: (before: S, after: S) => string, slips: readonly Slip<S>[] = []): ChainPart<S> => ({
  skill,
  apply: (before) => (before.answer === null ? apply(before) : before),
  steps: (before, after): readonly SolutionStep[] => [{ text: steps(before, after) }],
  slips,
});

/** Un pezzo che lavora sulla risposta già trovata (rapporto tra le parti o frazione del totale?). */
export const lastLook = <S extends Solving>(steps: (answer: Rational) => string, slips: readonly Slip<S>[]): ChainPart<S> => ({
  skill: null,
  apply: (state) => state,
  steps: (before) => [{ text: steps(before.answer as Rational) }],
  slips,
});

/** «I dati non bastano»: è della strategia, quindi sta in un pezzo senza abilità. */
export const insufficientSlip = <S extends Solving>(): Slip<S> => ({ error: "LOG.DATI_INSUFFICIENTI", rare: true, apply: (state) => ({ ...state, answer: "insufficient" }) });

/** Risolve la catena; un valore che `accept` rifiuta (numeri brutti, persone non intere) si scarta. */
export const solveProblem = <S extends Solving>(start: S, parts: readonly ChainPart<S>[], accept: (value: Rational) => boolean): Composite<Value> | null =>
  compose<S, Value>(
    start,
    parts,
    ({ answer, anySize }) => (answer === null || typeof answer === "string" ? answer : anySize || accept(answer) ? answer : null),
    (correct, candidates: readonly WrongCandidate<Value>[]) => distinctWrong(correct, candidates, sameValue),
  );

/** Vero per un decimale con al più `digits` cifre, o per una frazione con il denominatore fino a `maxDenominator`. */
export function isTidy(value: Rational, digits: number, maxDenominator = 1): boolean {
  const k = decimalDigits(value);
  return (k !== null && k <= digits) || value.d <= BigInt(maxDenominator);
}

/**
 * La risposta nello schema: al livello 4 cinque opzioni scritte da `optionText`, agli altri livelli un numero da
 * scrivere (decimale finito, oppure frazione). `percent`: il testo chiede una percentuale, che si può scrivere
 * con o senza il simbolo.
 */
export function answerOf(level: Level, composite: Composite<Value>, optionText: (value: Value) => string, percent = false): AnswerSpec {
  const { correct, wrong } = composite;
  if (level === 4) return { kind: "choice", correct: optionText(correct), wrong: tolWrongsOf(composite).map((item) => ({ ...item, value: optionText(item.value) })) };
  // Fuori dal livello 4 «i dati non bastano» non si può scrivere: nessuna catena lo produce.
  const expr = (value: Value) => statExpr(value as Rational);
  return { kind: "number", mode: exact, correct: expr(correct), wrong: wrong.map((item) => ({ ...item, value: expr(item.value) })), ...(percent ? { unit: "percent" as const } : {}) };
}

/** Il numero in LaTeX: 37{,}5, \dfrac{100}{3}. */
export const numberLatex = (value: Rational | number): string => statLatex(value).replace(/\\frac/g, "\\dfrac");

/** Una percentuale: 37{,}5\%, \dfrac{100}{3}\%. */
export const percentLatex = (value: Rational | number): string => `${numberLatex(value)}\\%`;

/** Vero se il numero, letto in italiano, comincia per vocale: uno, otto, undici, ottanta, ottocento. */
const startsWithVowel = (value: Rational | number): boolean => {
  const r = typeof value === "number" ? Rational.from(value) : value.abs();
  const head = decimalDigits(r) === null ? r.n : r.n / r.d;
  return /^(1|11|8\d{0,2})$/.test(head.toString());
};

/** Una percentuale con l'articolo o la preposizione: «il $40\%$» ma «l'$80\%$», «del $25\%$» ma «dell'$8\%$». */
export const il = (value: Rational | number): string => `${startsWithVowel(value) ? "l'" : "il "}$${percentLatex(value)}$`;
export const del = (value: Rational | number): string => `${startsWithVowel(value) ? "dell'" : "del "}$${percentLatex(value)}$`;
/** «del $7{,}5$» ma «dell'$8$»: un numero senza il simbolo di percentuale. */
export const delNumber = (value: Rational | number): string => `${startsWithVowel(value) ? "dell'" : "del "}$${numberLatex(value)}$`;
export const cap = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** «del $15\%$»; se è periodica anche il valore arrotondato: «del $\dfrac{100}{3}\%$, cioè circa il $33{,}3\%$». */
export function byPercent(value: Rational): string {
  if (decimalDigits(value) !== null) return del(value);
  // Arrotondato, non troncato: 200/3 è circa 66,7.
  const rounded = Rational.parseDecimal(value.add(Rational.of(1, 20)).toDecimalString(1)).value;
  return `${del(value)}, cioè circa ${il(rounded)}`;
}

/** Il primo numero scritto in un'opzione (per le verifiche: si rilegge il testo mostrato, non il modello). */
export function numberIn(text: string): Rational | null {
  const fraction = /\\d?frac\{(\d+)\}\{(\d+)\}/.exec(text);
  if (fraction) return Rational.of(Number(fraction[1]), Number(fraction[2]));
  const decimal = /(\d+)(?:\{,\}(\d+))?/.exec(text);
  if (!decimal) return null;
  const digits = decimal[2] ?? "";
  return Rational.of(Number(`${decimal[1]}${digits}`), 10 ** digits.length);
}

/** Il valore giusto di un esercizio, riletto da quello che si vede. */
export function shownValue(answer: AnswerSpec): Rational | null {
  if (answer.kind === "choice") return numberIn(answer.correct);
  return answer.kind === "number" && answer.correct.kind === "num" ? answer.correct.value : null;
}
