// Setaccio automatico dei generatori (docs/CONTROLLO.md, chat 1; si rilancia nella chat 13). Cerca quello
// che la verifica automatica non guarda: la risposta giusta riconoscibile senza fare i conti, le opzioni
// regalate, gli esercizi che si ripetono come li vede Andrea, le forme dichiarate che non escono mai,
// l'italiano, il disegno con il renderer vero dell'app, e la composizione delle simulazioni.
//
// Segnala SOSPETTI, non difetti: ognuno va guardato a mano (`npm run esporta`). L'app non lo usa.
// Si lancia con `npm run setaccio` (scripts/setaccio.mjs).

import { composeExam } from "../../src/app/simulazione/compose";
import { areaOfSkill } from "../../src/app/simulazione/areas";
import { renderRichText } from "../../src/app/testo/render";
import { choiceOptions, generateExercise, type Exercise, type GeneratorDefinition, type Level } from "../../src/esercizi";
import { evaluate } from "../../src/motore/expr/evaluate";
import { Rng } from "../../src/motore/random/rng";
import { moduleCodes } from "../../src/moduli/index";
import { loadGenerators, selectGenerators } from "./esporta";

/** Un esercizio con quello che serve al setaccio. Le opzioni sono nell'ordine mostrato. */
interface Sample {
  readonly exercise: Exercise;
  readonly options: readonly string[] | null;
  /** Il posto della giusta tra le opzioni mostrate. */
  readonly right: number;
  /** I valori numerici delle opzioni, se la risposta è un numero. */
  readonly values: readonly number[] | null;
}

export interface Suspicion {
  readonly check: string;
  readonly where: string;
  readonly text: string;
}

const FORMULA = /\$\$[\s\S]+?\$\$|\$[^$]+?\$/g;
const NUMBER = /\d+(?:\{,\}\d+)?/g;
/** Il testo senza formule e senza numeri: due esercizi con la stessa forma di domanda danno lo stesso testo. */
const questionOf = (prompt: string): string => prompt.replace(FORMULA, "¤").replace(/\s+/g, " ");
const templateOf = (option: string): string => option.replace(NUMBER, "#").replace(/\\left|\\right/g, "").replace(/- ?#/g, "#");
const percent = (part: number, total: number): string => `${Math.round((100 * part) / total)}%`;
const short = (text: string, size = 90): string => (text.length > size ? `${text.slice(0, size)}…` : text).replace(/\s+/g, " ");

function count<T>(items: readonly T[], keyOf: (item: T) => string): [string, number][] {
  const totals = new Map<string, number>();
  for (const item of items) totals.set(keyOf(item), (totals.get(keyOf(item)) ?? 0) + 1);
  return [...totals].sort((a, b) => b[1] - a[1]);
}

function sampleOf(generator: GeneratorDefinition, level: Level, seed: number): Sample {
  const exercise = generateExercise(generator, level, seed);
  const options = choiceOptions(exercise);
  const { answer } = exercise;
  const byIndex = answer.kind === "number" ? [answer.correct, ...answer.wrong.map((wrong) => wrong.value)].map((value) => evaluate(value)) : null;
  return {
    exercise,
    options: options?.map((option) => option.content) ?? null,
    right: options?.findIndex((option) => option.index === 0) ?? -1,
    values: byIndex && options ? options.map((option) => byIndex[option.index] as number) : null,
  };
}

// ───────────────────────────── la giusta si riconosce dalla forma ─────────────────────────────

const TOKENS = /\\[a-zA-Z]+|\d+(?:\{,\}\d+)?|[^\s]/g;

/** Distanza di Levenshtein tra due elenchi di simboli. */
function distance(a: readonly string[], b: readonly string[]): number {
  let row = Array.from({ length: b.length + 1 }, (_, k) => k);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min((row[j] as number) + 1, (next[j - 1] as number) + 1, (row[j - 1] as number) + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length] as number;
}

/**
 * Le opzioni che somigliano di più a tutte le altre. Chi non sa niente e sceglie «quella con più pezzi in
 * comune» indovina spesso, perché ogni sbagliata nasce dalla giusta con un errore solo.
 */
export function mostAlike(options: readonly string[]): number[] {
  const tokens = options.map((option) => option.match(TOKENS) ?? []);
  const sums = tokens.map((mine) => tokens.reduce((sum, other) => sum + distance(mine, other), 0));
  const best = Math.min(...sums);
  return sums.flatMap((sum, index) => (sum === best ? [index] : []));
}

function choiceSuspicions(samples: readonly Sample[], where: string): Suspicion[] {
  const found: Suspicion[] = [];
  const add = (check: string, text: string): void => void found.push({ check, where, text });
  const shown = samples.filter((sample) => sample.options !== null);
  if (shown.length < 50) return found;

  const chance = shown.reduce((sum, sample) => sum + 1 / (sample.options as readonly string[]).length, 0);
  const alike = shown.reduce((sum, sample) => {
    const best = mostAlike(sample.options as readonly string[]);
    return sum + (best.includes(sample.right) ? 1 / best.length : 0);
  }, 0);
  if (alike / shown.length > 0.45) add("più simile alle altre", `giusta il ${percent(alike, shown.length)} delle volte (a caso ${percent(chance, shown.length)})`);

  // Opzioni di una forma precisa, giuste sempre o mai quando compaiono.
  const present = new Map<string, { seen: number; right: number; example: string }>();
  for (const { options, right } of shown) {
    const templates = (options as readonly string[]).map(templateOf);
    templates.forEach((template, index) => {
      if (templates.indexOf(template) !== index || templates.lastIndexOf(template) !== index) return;
      const entry = present.get(template) ?? { seen: 0, right: 0, example: (options as readonly string[])[index] as string };
      entry.seen += 1;
      if (index === right) entry.right += 1;
      present.set(template, entry);
    });
  }
  for (const [template, { seen, right, example }] of present) {
    if (seen < 0.1 * shown.length || seen < 30) continue;
    if (right / seen > 0.7) add("opzione quasi sempre giusta", `«${short(template)}» c'è nel ${percent(seen, shown.length)}, giusta il ${percent(right, seen)} (es. ${short(example, 60)})`);
    // Con i numeri la forma dice poco («$#$»): si segnala solo se c'è molto spesso.
    if (right === 0 && seen > (template.includes("#") ? 0.4 : 0.2) * shown.length) add("opzione mai giusta", `«${short(template)}» c'è nel ${percent(seen, shown.length)}`);
  }

  // Il posto della giusta tra i valori in ordine, domanda per domanda.
  const byQuestion = new Map<string, Sample[]>();
  for (const sample of shown.filter((item) => item.values !== null)) {
    const question = questionOf(sample.exercise.prompt);
    byQuestion.set(question, [...(byQuestion.get(question) ?? []), sample]);
  }
  for (const [question, group] of byQuestion) {
    if (group.length < 25) continue;
    const [top] = count(group, ({ values, right }) => {
      const sorted = [...(values as readonly number[])].sort((a, b) => a - b);
      return `${sorted.indexOf((values as readonly number[])[right] as number) + 1}ª su ${sorted.length}`;
    });
    if (top && top[1] / group.length > 0.85) add("posto fisso tra i numeri in ordine", `la giusta è la ${top[0]} nel ${percent(top[1], group.length)} dei casi: ${short(question)}`);
  }
  return found;
}

// ───────────────────────────── ripetizioni e forme che non escono ─────────────────────────────

/** Esercizi uguali come li vede Andrea: l'ordine interno delle soluzioni non conta (la verifica automatica invece lo guarda). */
function varietySuspicions(samples: readonly Sample[], where: string): Suspicion[] {
  const visible = ({ exercise, options }: Sample): string => `${exercise.prompt}|${options ? [...options].sort().join("|") : exercise.answer.kind === "ordering" ? exercise.answer.items.map((item) => item.content).join("|") : ""}`;
  const [top] = count(samples, visible);
  // Il limite è il 4% (REGOLE.md), più il margine del caso: con pochi semi le frequenze oscillano.
  const limit = 0.04 + 2 * Math.sqrt((0.04 * 0.96) / samples.length);
  return top && top[1] / samples.length > limit ? [{ check: "stesso esercizio troppo spesso", where, text: `${percent(top[1], samples.length)} dei semi: ${short(top[0], 120)}` }] : [];
}

/**
 * Le forme estratte con `rng.pick([...])` che non arrivano mai all'esercizio finale: di solito perché non
 * danno abbastanza risposte sbagliate diverse, e il ciclo di estrazione le scarta in silenzio.
 */
function missingForms(generator: GeneratorDefinition, level: Level, seeds: readonly number[]): Suspicion[] {
  const original = Rng.prototype.pick;
  let last = new Map<string, string>();
  const totals = new Map<string, Map<string, number>>();
  // Solo qui, e solo per la durata della prova, `pick` annota che cosa ha scelto; il risultato non cambia.
  Rng.prototype.pick = function pick<T>(this: Rng, items: readonly T[]): T {
    const value = original.call(this, items) as T;
    if (items.length <= 14 && items.every((item) => typeof item === "string")) last.set(JSON.stringify(items), String(value));
    return value;
  };
  try {
    for (const seed of seeds) {
      last = new Map();
      generateExercise(generator, level, seed);
      for (const [list, value] of last) {
        const chosen = totals.get(list) ?? new Map<string, number>();
        chosen.set(value, (chosen.get(value) ?? 0) + 1);
        totals.set(list, chosen);
      }
    }
  } finally {
    Rng.prototype.pick = original;
  }
  return [...totals].flatMap(([list, chosen]) => {
    const items = JSON.parse(list) as string[];
    const total = [...chosen.values()].reduce((sum, value) => sum + value, 0);
    if (total < 60) return [];
    return [...new Set(items)].flatMap((item) => {
      const expected = items.filter((other) => other === item).length / items.length;
      const got = (chosen.get(item) ?? 0) / total;
      if (expected * total < 10 || got >= expected * 0.35) return [];
      return [{ check: got === 0 ? "forma che non esce mai" : "forma che esce di rado", where: `${generator.code} livello ${level}`, text: `«${item}»: ${percent(got, 1)} invece di ${percent(expected, 1)}` }];
    });
  });
}

// ───────────────────────────── testi: italiano e disegno ─────────────────────────────

/** Errori di italiano già trovati una volta. Le formule restano solo se sono un numero. */
const LANGUAGE: readonly [string, RegExp][] = [
  ["il/del/al… davanti a 1%, 8, 11, 80…", /\b([Ii]l|[Dd]el|[Aa]l|[Dd]al|[Nn]el|[Ss]ul) \$(1\\%|(8|11|8\d)(\{,\}\d+)?(\\%)?)\$/],
  ["i/dei… davanti a 8, 11, 80…", /\b([Ii]|[Dd]ei|[Aa]i|[Dd]ai|[Nn]ei|[Ss]ui) \$(8|11|8\d)\$/],
  ["quanti/i davanti a un femminile", /\b([Qq]uanti|I|i) (persone|famiglie|squadre|partite|ore|volte|palline|carte|assenze|domande)\b/],
  ["1 con il plurale", /(?<![\d,.\-/=<>])\$1\$ (figli|libri|volte|posti|persone|famiglie|risposte|assenze|palline|radianti|giorni|punti)\b/],
  ["«ha nessuna»", /(?<!non (?:ne )?)\b(ha|hanno) nessun/],
  ["spazio prima della virgola o del punto", /\S\s[,.;:](\s|$)/],
  ["«lungo» davanti a un femminile", /è lungo (l'ipotenusa|la|l'altezza)\b/],
  ["parola ripetuta", /\b([a-zàèéìòù]{3,}) \1\b/i],
  ["desinenza «-cha» o «-gha»", /\b\w+(cha|gha)\b/],
];

function textSuspicions(samples: readonly Sample[], where: string, seen: Map<string, string | null>): Suspicion[] {
  const hits = new Map<string, { times: number; example: string }>();
  const note = (name: string, exercise: Exercise, text: string): void => {
    const hit = hits.get(name) ?? { times: 0, example: `seme ${exercise.seed}: ${text}` };
    hit.times += 1;
    hits.set(name, hit);
  };
  for (const { exercise, options } of samples) {
    const { answer } = exercise;
    const texts = [exercise.prompt, ...(options ?? []), ...exercise.steps.map((step) => step.text), ...exercise.hints, ...(answer.kind === "ordering" ? answer.items.map((item) => item.content) : [])];
    const problems = new Map<string, string>();
    for (const text of texts) {
      const plain = text.replace(FORMULA, (formula) => (/^\$-?\d[\d{,}]*(\\%)?\$$/.test(formula) ? formula : "¤"));
      for (const [name, pattern] of LANGUAGE) {
        const match = pattern.exec(plain);
        if (match) problems.set(`italiano: ${name}`, short(plain.slice(Math.max(0, match.index - 30), match.index + 60)));
      }
      let broken = seen.get(text);
      if (broken === undefined) {
        const html = renderRichText(text);
        broken = html.includes("katex-error") ? "formula che non si disegna" : /[\\_^{}$]/.test(text.replace(FORMULA, "")) ? "LaTeX fuori dalle formule" : null;
        seen.set(text, broken);
      }
      if (broken) problems.set(broken, short(text));
    }
    for (const [name, text] of problems) note(name, exercise, text);
  }
  return [...hits].map(([check, { times, example }]) => ({ check, where, text: `${percent(times, samples.length)} degli esercizi; ${example}` }));
}

// ───────────────────────────── il setaccio intero ─────────────────────────────

export interface SieveSettings {
  readonly codes: readonly string[];
  readonly seeds: number;
  readonly firstSeed: number;
  readonly progress?: (done: string) => void;
}

export async function sieve({ codes, seeds, firstSeed, progress }: SieveSettings): Promise<Suspicion[]> {
  const found: Suspicion[] = [];
  const list = Array.from({ length: seeds }, (_, k) => firstSeed + k);
  for (const generator of await selectGenerators(codes)) {
    const drawn = new Map<string, string | null>();
    for (const level of generator.levels) {
      const where = `${generator.code} livello ${level}`;
      const samples = list.map((seed) => sampleOf(generator, level, seed));
      // Ai livelli 1-3 contano solo le scelte multiple vere: le altre si rispondono scrivendo.
      if (level === 4 || samples.every((sample) => sample.exercise.answer.kind === "choice")) found.push(...choiceSuspicions(samples, where));
      found.push(...varietySuspicions(samples, where), ...missingForms(generator, level, list), ...textSuspicions(samples, where, drawn));
    }
    progress?.(generator.code);
  }
  return found;
}

/** Il rapporto sulle simulazioni: ripetizioni, aree, posizione della giusta, e quanto rende rispondere senza matematica. */
export async function examReport(exams: number, firstSeed: number): Promise<string[]> {
  const generators = await loadGenerators(moduleCodes);
  const find = (code: string): GeneratorDefinition | undefined => generators.find((generator) => generator.code === code);
  const papers = Array.from({ length: exams }, (_, k) =>
    composeExam(firstSeed + k, { infos: generators, find }).map((pick) => ({ skill: find(pick.generator)!.skill, ...sampleOf(find(pick.generator)!, pick.level, pick.seed) })),
  );
  const all = papers.flat();
  const alwaysThere = count(all, (question) => question.skill).filter(([, times]) => times >= exams * 0.95);
  const score = (choose: (options: readonly string[]) => readonly number[]): number =>
    papers.reduce((sum, paper) => sum + paper.reduce((points, { options, right }) => {
      const picked = choose(options as readonly string[]);
      const hit = picked.includes(right) ? 1 / picked.length : 0;
      return points + hit - 0.25 * (1 - hit);
    }, 0), 0) / exams;
  const identical = count(all, ({ exercise, options }) => `${exercise.prompt}|${[...(options as readonly string[])].sort().join("|")}`).reduce((sum, [, times]) => sum + times - 1, 0);
  const areas = count(all, (question) => areaOfSkill(question.skill)?.id ?? "fuori");
  return [
    `Prove: ${exams}. Quesiti per area, in media: ${areas.map(([area, times]) => `${area} ${times / exams}`).join(", ")}.`,
    `Abilità ripetute nella stessa prova: ${papers.filter((paper) => new Set(paper.map((question) => question.skill)).size < paper.length).length} prove.`,
    `Abilità presenti in ogni prova: ${alwaysThere.map(([skill]) => skill).join(", ") || "nessuna"}.`,
    `Esercizi identici tra prove diverse: ${identical} su ${all.length}.`,
    `Posizione della giusta: ${count(all, (question) => "ABCDE"[question.right] as string).sort().map(([letter, times]) => `${letter} ${percent(times, all.length)}`).join(", ")}.`,
    `Punti medi su 25 scegliendo a caso: ${score((options) => options.map((_, index) => index)).toFixed(2)}; scegliendo l'opzione più simile alle altre: ${score(mostAlike).toFixed(2)}.`,
  ];
}
