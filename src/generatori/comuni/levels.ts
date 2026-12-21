// I livelli 1, 2 e 3, che hanno tutti i generatori: 4 «TOL» e 5 «sfida» sono facoltativi
// (docs/COMPOSTI.md, sezione 2). Serve a chi sceglie la forma dell'esercizio con uno `switch` o una
// tabella sui livelli di base. Quando un generatore riceve il livello 4, il suo ramo viene prima
// (`if (level === 4) return buildLevel4(rng);`) e il resto non si tocca.

import type { Level } from "../../esercizi";
import { EngineError } from "../../motore/errors";

export type BasicLevel = 1 | 2 | 3;

/** Il livello, se è uno dei tre di base; sennò lancia (non succede: il generatore non dichiara gli altri). */
export function basicLevel(level: Level): BasicLevel {
  if (level === 4 || level === 5) throw new EngineError(`Il livello ${level} non ha ancora una forma in questo generatore.`);
  return level;
}
