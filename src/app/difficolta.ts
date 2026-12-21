// La difficoltà come la vede Andrea: i nomi dei livelli e la scelta tra «automatica» e i livelli che
// le abilità scelte hanno davvero (specifica, sezione 3; docs/COMPOSTI.md, sezioni 2 e 5.1).

import { LEVELS, type Level } from "../esercizi";
import type { GeneratorInfo } from "../generatori";

/** Automatica, oppure un livello fisso. */
export type Difficulty = "auto" | Level;

const LEVEL_NAMES: Readonly<Partial<Record<Level, string>>> = { 4: "TOL", 5: "sfida" };

/** Come si scrive un livello: «1», «2», «3», «4 · TOL», «5 · sfida». */
export const levelLabel = (level: Level): string => (LEVEL_NAMES[level] ? `${level} · ${LEVEL_NAMES[level]}` : String(level));

/** «Automatica» e poi i livelli che almeno una delle abilità scelte ha, dal più basso. */
export const difficultyOptions = (pool: readonly Pick<GeneratorInfo, "levels">[]): { value: Difficulty; label: string }[] => [
  { value: "auto", label: "Automatica" },
  ...LEVELS.filter((level) => pool.some((generator) => generator.levels.includes(level))).map((level) => ({ value: level, label: levelLabel(level) })),
];

/** Le abilità che hanno la difficoltà scelta: con «automatica» tutte, con un livello fisso solo quelle che ce l'hanno. */
export const withDifficulty = <T extends Pick<GeneratorInfo, "levels">>(pool: readonly T[], difficulty: Difficulty): readonly T[] =>
  difficulty === "auto" ? pool : pool.filter((generator) => generator.levels.includes(difficulty));
