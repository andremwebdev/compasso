// Strumenti comuni degli esercizi composti (docs/COMPOSTI.md, sezione 3.0; REGOLE.md, «Come scrivere un
// composto»). Un composto è una catena di pezzi: ogni pezzo è un passaggio di un'abilità di base, riceve lo
// stato lasciato dal pezzo prima e lo restituisce aggiornato. Ogni risposta sbagliata è UNA svista in UN
// pezzo: `compose` la mette al posto del passaggio giusto, fa proseguire giusta la catena fino alla risposta
// finale e scrive da sola l'abilità (`part`) e il passaggio (`step`) in cui l'errore nasce.

import type { SkillCode } from "../../codici";
import type { ErrorCode } from "../../errori";
import type { ExpectedWrong, RichText, SolutionStep } from "../../esercizi";
import type { WrongCandidate } from "./wrong";

/** Una svista: un errore tipico fatto dentro un pezzo, sui numeri dell'esercizio. */
export interface Slip<S> {
  readonly error: ErrorCode;
  /** Lo stato che lascia chi fa l'errore; null se con questi numeri l'errore non si può fare. */
  readonly apply: (before: S) => S | null;
  /** In quale passaggio del pezzo nasce, contato da 1. Se manca: il primo. */
  readonly step?: number;
  /**
   * Vero se l'esercizio ha senso solo quando questo errore cambia la risposta (di solito «condizione
   * dimenticata»: se non cambia niente, la condizione è inutile). Altrimenti `compose` dà null.
   */
  readonly essential?: boolean;
  /** Vero per un errore meno frequente: va dopo gli altri, quindi di solito fuori dalle opzioni del livello 4. */
  readonly minor?: boolean;
  /**
   * Vero per l'errore più naturale dell'esercizio, come usare solo una delle due condizioni: va per primo, così se
   * per caso un altro errore dà la stessa risposta si riconosce lui (D04-03, V1.M15.A10).
   */
  readonly common?: true;
  /**
   * Vero per una svista aggiunta quando il generatore era già uscito: si riconosce come le altre, ma non conta per
   * decidere se i numeri vanno bene (`Composite.count`). Così gli esercizi già visti restano quelli (REGOLE.md).
   */
  readonly late?: true;
  /** La spiegazione per questo caso, dove quella del catalogo parlerebbe d'altro. */
  readonly note?: RichText;
  /** Vero se la risposta che ne esce non è mai quella giusta (schema.ts, `ExpectedWrong.rare`). */
  readonly rare?: true;
}

/** Un pezzo della catena: un passaggio (o più di uno) di una sola abilità di base. */
export interface ChainPart<S> {
  /** L'abilità del pezzo, una di `parts` del generatore; null se è la strategia del composto. */
  readonly skill: SkillCode | null;
  /** Il passaggio giusto. */
  readonly apply: (before: S) => S;
  /** I passaggi della soluzione scritti per Andrea (almeno uno), dallo stato prima e da quello dopo. */
  readonly steps: (before: S, after: S) => readonly SolutionStep[];
  readonly slips: readonly Slip<S>[];
}

/** Quello che serve a `draftOf`: risposta giusta, risposte sbagliate con `part` e `step`, passaggi. */
export interface Composite<V> {
  readonly correct: V;
  readonly wrong: readonly ExpectedWrong<V>[];
  /** Quante sono le sbagliate senza le sviste arrivate dopo (`Slip.late`): chi estrae i numeri conta queste. */
  readonly count: number;
  readonly steps: readonly SolutionStep[];
  /**
   * Le risposte di chi fa due sviste in due pezzi diversi, dalle più frequenti: servono al livello 4, dove con
   * sbagliate da un errore solo la giusta si riconosce (src/esercizi/tol-options.ts). Si calcolano solo se servono.
   */
  readonly twice: () => readonly ExpectedWrong<V>[];
}

/** Le sbagliate di un composto al livello 4: prima quelle con una svista, poi quelle con due. */
export const tolWrongsOf = <V>({ wrong, twice }: Composite<V>): readonly ExpectedWrong<V>[] => [...wrong, ...twice()];

/** Quante risposte con due sviste si danno al massimo. */
const MOST_TWICE = 8;

/** Prima le condizioni dimenticate (le più frequenti al TOL), poi gli altri errori, in fondo i `minor`. */
const priorityOf = (slip: { readonly error: ErrorCode; readonly minor?: boolean; readonly common?: true }): number => (slip.minor ? 2 : slip.common || slip.error.startsWith("COND.") ? 0 : 1);

/**
 * Percorre la catena: giusta una volta, poi una volta per ogni svista. `answerOf` ricava la risposta
 * dallo stato finale (null se non è una risposta accettabile); `distinct` tiene le risposte sbagliate
 * diverse dalla giusta e tra loro (`distinctWrongSets`, `distinctWrongExpressions`…).
 *
 * Restituisce null se con questi numeri l'esercizio non va bene: la risposta giusta non è accettabile, o
 * una svista `essential` non cambia la risposta (o dà la stessa di un'altra). Chi chiama estrae di nuovo.
 */
export function compose<S extends object, V>(
  start: S,
  parts: readonly ChainPart<S>[],
  answerOf: (final: S) => V | null,
  distinct: (correct: V, candidates: readonly WrongCandidate<V>[]) => readonly ExpectedWrong<V>[],
): Composite<V> | null {
  // Il percorso giusto: lo stato prima di ogni pezzo.
  const states: S[] = [start];
  for (const part of parts) states.push(part.apply(states[states.length - 1] as S));
  const correct = answerOf(states[parts.length] as S);
  if (correct === null) return null;

  // I passaggi, e il numero del primo di ogni pezzo (contato da 1, come lo vede Andrea).
  const steps: SolutionStep[] = [];
  const firstSteps = parts.map((part, index) => {
    const first = steps.length + 1;
    steps.push(...part.steps(states[index] as S, states[index + 1] as S));
    return first;
  });

  // Una svista alla volta: chi scrive una risposta con due errori insieme ha NON_CLASSIFICATO.
  const rest = (from: number, state: S): V | null => answerOf(parts.slice(from).reduce<S>((current, next) => next.apply(current), state));
  const candidateOf = (index: number, slip: Slip<S>, then?: { readonly slip: Slip<S>; readonly index: number }): WrongCandidate<V> => {
    const slipped = slip.apply(states[index] as S);
    // La seconda svista, in un pezzo più avanti, parte dallo stato lasciato dalla prima.
    const last = slipped === null || !then ? slipped : then.slip.apply(parts.slice(index + 1, then.index).reduce<S>((current, next) => next.apply(current), slipped));
    const value = last === null ? null : rest((then ?? { index }).index + 1, last);
    if (value === null) return null;
    const skill = (parts[index] as ChainPart<S>).skill;
    return { error: slip.error, value, ...(skill === null ? {} : { part: skill }), step: (firstSteps[index] as number) + (slip.step ?? 1) - 1, ...(slip.note && !then ? { note: slip.note } : {}), ...(slip.rare ? { rare: true as const } : {}), ...(then && then.slip.error !== slip.error ? { also: then.slip.error } : {}) };
  };
  const attempts = parts.flatMap((part, index) => part.slips.map((slip) => ({ slip, index })));
  // Prima le essenziali: se una non cambia la risposta, le altre non servono (e l'estrazione ripetuta va più veloce).
  const essential = new Map<Slip<S>, WrongCandidate<V>>();
  for (const { slip, index } of attempts.filter((attempt) => attempt.slip.essential)) {
    const candidate = candidateOf(index, slip);
    if (distinct(correct, [candidate]).length === 0) return null;
    essential.set(slip, candidate);
  }
  // `sort` è stabile: a parità di priorità resta l'ordine della catena.
  const ordered = [...attempts].sort((a, b) => priorityOf(a.slip) - priorityOf(b.slip));
  const candidates = ordered.map(({ slip, index }) => ({ late: slip.late, candidate: essential.get(slip) ?? candidateOf(index, slip) }));
  const wrong = distinct(correct, candidates.map(({ candidate }) => candidate));
  const count = candidates.some(({ late }) => late) ? distinct(correct, candidates.filter(({ late }) => !late).map(({ candidate }) => candidate)).length : wrong.length;
  const twice = (): readonly ExpectedWrong<V>[] => {
    // Una svista è scritta per chi fin lì ha fatto tutto giusto: dopo un'altra può non avere senso (una divisione
    // per zero, un valore che manca). Quella coppia si salta.
    const candidate = (first: (typeof ordered)[number], second: (typeof ordered)[number]): WrongCandidate<V> => {
      try {
        return candidateOf(first.index, first.slip, second);
      } catch {
        return null;
      }
    };
    const pairs = ordered.flatMap((first, i) => ordered.flatMap((second, j) => (first.index < second.index && !first.slip.rare && !second.slip.rare ? [{ first, second, late: i + j }] : []))).sort((a, b) => a.late - b.late);
    const found: ExpectedWrong<V>[] = [];
    for (const { first, second } of pairs) {
      if (found.length >= MOST_TWICE) break;
      const known = [...wrong, ...found];
      const [added] = distinct(correct, [...known, candidate(first, second)]).slice(known.length);
      if (added) found.push(added);
    }
    return found;
  };
  return [...essential.values()].every((candidate) => candidate !== null && wrong.includes(candidate)) ? { correct, wrong, count, steps, twice } : null;
}
