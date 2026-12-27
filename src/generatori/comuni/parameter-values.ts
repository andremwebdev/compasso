// «Per quali valori di k» al livello 4 «TOL» (V1.M07.A02 e A04): un sistema lineare con un parametro si
// comporta in modo speciale solo per pochi valori di k (quelli che annullano il prodotto in croce), e per
// ognuno è impossibile o indeterminato. Da questi dati nascono la risposta («solo per k = 2», «per ogni k
// diverso da −2 e da 2», «per nessun k») e gli errori: basta cambiare i dati e rifare la domanda.

import type { ErrorCode } from "../../errori";
import { Rational } from "../../motore/numbers/rational";
import { numLatex, type Outcome } from "./linear-systems";
import { both, type TolOption, type TolSlip } from "./tol";

/** Un valore di k che annulla il prodotto in croce, con l'esito del sistema per quel valore. */
export interface SpecialValue {
  readonly k: number;
  readonly outcome: Exclude<Outcome, "determined">;
}

/** Che cosa si chiede: nessuna soluzione, infinite, almeno una. */
export type ParameterAsk = "impossible" | "indeterminate" | "solvable";

/** I valori di k: solo quelli dell'elenco, oppure tutti tranne quelli. */
export interface ParameterValues {
  readonly except: boolean;
  readonly values: readonly number[];
}

/** La risposta alla domanda, dai valori speciali. */
export function valuesFor(ask: ParameterAsk, specials: readonly SpecialValue[]): ParameterValues {
  const wanted = ask === "indeterminate" ? "indeterminate" : "impossible";
  return { except: ask === "solvable", values: specials.filter((special) => special.outcome === wanted).map((special) => special.k) };
}

/** Vero se k sta tra i valori. */
export const hasValue = ({ except, values }: ParameterValues, k: number): boolean => values.includes(k) !== except;

/** «solo per $k = 2$», «per ogni $k$ diverso da $-2$ e da $2$»: la risposta scritta come opzione. */
export function valuesOption({ except, values }: ParameterValues): TolOption {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const [first, second] = sorted.map((value) => numLatex(Rational.of(value)));
  const text =
    first === undefined
      ? `per ${except ? "ogni" : "nessun"} valore di $k$`
      : second === undefined
        ? except ? `per ogni $k$ diverso da $${first}$` : `solo per $k = ${first}$`
        : except ? `per ogni $k$ diverso da $${first}$ e da $${second}$` : `per $k = ${first}$ e per $k = ${second}$`;
  return { text, key: `${except ? "tranne" : "solo"} ${sorted.join("/")}` };
}

const flipped = (special: SpecialValue): SpecialValue => ({ k: special.k, outcome: special.outcome === "impossible" ? "indeterminate" : "impossible" });

/**
 * Le risposte sbagliate, dalla più frequente. `zeroSlips` sono gli errori del generatore nel trovare i
 * valori speciali (un segno, una radice persa, un fattore semplificato): i valori che ne escono, con l'esito.
 */
export function parameterSlips(ask: ParameterAsk, specials: readonly SpecialValue[], zeroSlips: readonly { readonly error: ErrorCode; readonly specials: readonly SpecialValue[] }[]): TolSlip[] {
  const slip = (error: ErrorCode, changed: readonly SpecialValue[]): TolSlip => ({ ...valuesOption(valuesFor(ask, changed)), error });
  const wanted = ask === "indeterminate" ? "indeterminate" : "impossible";
  return [
    // I termini noti non confrontati: ogni valore che annulla il prodotto in croce va bene.
    slip("ALG.SISTEMA_TERMINI_NOTI", specials.map(({ k }) => ({ k, outcome: wanted }))),
    ...zeroSlips.map((item) => slip(item.error, item.specials)),
    // Impossibile e indeterminato scambiati, per tutti i valori o per uno solo.
    slip("ALG.SISTEMA_TERMINI_NOTI", specials.map(flipped)),
    // Il prodotto in croce trattato come se non si annullasse mai.
    slip("ALG.PARAMETRO_COEFFICIENTE", []),
    ...specials.map((_, index) => slip("ALG.SISTEMA_TERMINI_NOTI", specials.map((special, i) => (i === index ? flipped(special) : special)))),
    // I valori per cui il sistema è determinato.
    { ...valuesOption({ except: true, values: specials.map(({ k }) => k) }), error: "LOG.ALTRA_DOMANDA" },
    // «Almeno una» letto «infinite».
    ask === "solvable" ? { ...valuesOption(valuesFor("indeterminate", specials)), error: "LOG.ALTRA_DOMANDA" } : null,
    // Due errori insieme: i valori speciali trovati male e i termini noti non confrontati, o scambiati.
    ...zeroSlips.flatMap((item): TolSlip[] => [
      { ...valuesOption(valuesFor(ask, item.specials.map(({ k }) => ({ k, outcome: wanted })))), ...both(item.error, "ALG.SISTEMA_TERMINI_NOTI") },
      { ...valuesOption(valuesFor(ask, item.specials.map(flipped))), ...both(item.error, "ALG.SISTEMA_TERMINI_NOTI") },
      ...item.specials.map((_, index): TolSlip => ({ ...valuesOption(valuesFor(ask, item.specials.map((special, i) => (i === index ? flipped(special) : special)))), ...both(item.error, "ALG.SISTEMA_TERMINI_NOTI") })),
    ]),
  ];
}
