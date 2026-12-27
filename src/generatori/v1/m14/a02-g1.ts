// V1.M14.A02.g1 — Diagrammi a torta e istogrammi (risposta: un angolo in gradi o un numero).
//
// Costruzione all'indietro:
// - torta: si sceglie prima il numero dei dati n tra i divisori di 360 (così ogni angolo è un numero
//   intero di gradi), poi le frequenze delle modalità; si chiede l'angolo di un settore, oppure dagli
//   angoli si torna alla frequenza;
// - istogramma: si scelgono prima le classi (ampiezze 5, 10 o 20, non tutte uguali) e le loro
//   frequenze; le altezze mostrate sono le densità, frequenza diviso ampiezza (decimali finiti, perché
//   le ampiezze hanno solo i fattori 2 e 5; per le altezze in centimetri solo 5 e 10). Si chiede quanti dati, o che percentuale, stanno sotto o
//   sopra un estremo di classe: le frequenze si ritrovano come aree.
//
// Livello 1: angolo del settore (3-4 modalità); frequenza di una modalità dagli angoli.
// Livello 2: angolo del settore con 4-5 modalità; quanti dati sotto o sopra un estremo, dall'istogramma.
// Livello 3: percentuale dei dati sotto o sopra un estremo, dall'istogramma (4-5 classi); quanti dati.
//
// Errori tipici, rifatti sui numeri:
//   STAT.SETTORE_TORTA         la frequenza o la percentuale lette come angolo; all'indietro l'angolo letto
//                              come frequenza o come percentuale;
//   STAT.FREQUENZA_RELATIVA    la percentuale al posto del numero di dati, il numero di dati al posto
//                              della percentuale;
//   TRIG.GRADI_RADIANTI        l'angolo senza il simbolo del grado;
//   STAT.ISTOGRAMMA_DENSITA    le altezze sommate come se fossero frequenze;
//   STAT.FREQUENZA_CUMULATA    la sola classe dell'estremo, le classi senza quella, la parte opposta.
//
// Verifica: per un'altra strada. Torta: si rifà il cerchio sommando gli angoli (360°) e si confronta la
// proporzione angolo : 360° = frequenza : n. Istogramma: si costruiscono i dati uno per uno (al centro
// della loro classe) e si contano quelli sotto o sopra l'estremo.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { degrees, type Expr } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { deg, degLatex } from "../../comuni/geometry";
import { asExpected, decimalDigits, R, rationalOf, relativeForPercent, statExpr, statLatex, statWrongs, sumOf, withinLimits, type StatCandidate } from "../../comuni/statistics";

const CODE = "V1.M14.A02.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 10_000;
const MAX_DEN = 1_000;

/** Caratteri qualitativi per la torta: modalità senza accenti (vanno in \text{}). */
const PIE_CONTEXTS: readonly { readonly intro: (n: number) => string; readonly label: string; readonly units: string; readonly modes: readonly string[] }[] = [
  { intro: (n) => `Si è chiesto a $${n}$ studenti con quale mezzo vanno a scuola.`, label: "mezzo", units: "studenti", modes: ["autobus", "bici", "a piedi", "auto", "treno"] },
  { intro: (n) => `Si è chiesto a $${n}$ ragazzi quale sport praticano.`, label: "sport", units: "ragazzi", modes: ["calcio", "nuoto", "basket", "tennis", "pallavolo"] },
  { intro: (n) => `Si è chiesto a $${n}$ persone quale frutto preferiscono.`, label: "frutto", units: "persone", modes: ["mela", "banana", "arancia", "pera", "kiwi"] },
  { intro: (n) => `Si è registrato il colore di $${n}$ automobili in un parcheggio.`, label: "colore", units: "automobili", modes: ["bianco", "nero", "grigio", "rosso", "blu"] },
];

/** Caratteri quantitativi per l'istogramma: dove cominciano le classi, l'unità, chi sono i dati. */
const HIST_CONTEXTS: readonly { readonly intro: (n: number) => string; readonly start: readonly number[]; readonly unit: string; readonly units: string; readonly per: string }[] = [
  { intro: (n) => `I tempi, in minuti, che $${n}$ studenti impiegano per arrivare a scuola sono raggruppati in classi.`, start: [0], unit: "minuti", units: "studenti", per: "studenti al minuto" },
  { intro: (n) => `Le età, in anni, di $${n}$ persone iscritte a una palestra sono raggruppate in classi.`, start: [10, 15, 20], unit: "anni", units: "persone", per: "persone per anno" },
  { intro: (n) => `Le altezze, in centimetri, di $${n}$ ragazzi sono raggruppate in classi.`, start: [150, 155], unit: "centimetri", units: "ragazzi", per: "ragazzi per centimetro" },
];

type Model =
  /** Torta: angolo del settore i, oppure (fromAngle) la frequenza della modalità i dagli angoli. */
  | { readonly kind: "sector" | "fromAngle"; readonly ctx: number; readonly freqs: readonly number[]; readonly i: number }
  /** Istogramma: classi da `start` con le ampiezze date; quanti dati (o che percentuale) sotto o sopra un estremo. */
  | {
      readonly kind: "histCount" | "histPercent";
      readonly ctx: number;
      readonly start: number;
      readonly widths: readonly number[];
      readonly freqs: readonly number[];
      /** below: dati minori dell'estremo destro della classe i; above: dati maggiori o uguali all'estremo sinistro. */
      readonly side: "below" | "above";
      readonly i: number;
    };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Una scomposizione di n in k parti positive, scelte con k − 1 tagli distinti. */
function composition(rng: Rng_, n: number, k: number): number[] {
  const cuts = rng.sample(Array.from({ length: n - 1 }, (_, j) => j + 1), k - 1).sort((a, b) => a - b);
  return [...cuts, n].map((c, j) => c - (j === 0 ? 0 : (cuts[j - 1] ?? 0)));
}

function buildPie(rng: Rng_, kind: "sector" | "fromAngle", ns: readonly number[], kMin: number, kMax: number): Model {
  const ctx = rng.int(0, PIE_CONTEXTS.length - 1);
  const k = rng.int(kMin, kMax);
  return { kind, ctx, freqs: composition(rng, rng.pick(ns), k), i: rng.int(0, k - 1) };
}

function buildHist(rng: Rng_, kind: "histCount" | "histPercent", k: number, ns: readonly number[]): Model {
  const ctx = rng.int(0, HIST_CONTEXTS.length - 1);
  const context = HIST_CONTEXTS[ctx] ?? HIST_CONTEXTS[0]!;
  let widths: number[];
  const choices = context.unit === "centimetri" ? ([5, 10] as const) : ([5, 10, 10, 20] as const);
  do widths = Array.from({ length: k }, () => rng.pick(choices));
  while (widths.every((w) => w === widths[0]));
  return { kind, ctx, start: rng.pick(context.start), widths, freqs: composition(rng, rng.pick(ns), k), side: rng.pick(["below", "above"] as const), i: rng.int(1, k - 2) };
}

/** Numeri dei dati per la torta: divisori di 360, così ogni angolo è un intero. */
const PIE_1 = [20, 24, 30, 36, 40, 60, 72, 90] as const;
const PIE_2 = [40, 45, 60, 72, 90, 120, 180] as const;

function buildLevel1(rng: Rng_): Model {
  return rng.bool() ? buildPie(rng, "sector", PIE_1, 3, 4) : buildPie(rng, "fromAngle", PIE_1, 3, 4);
}

function buildLevel2(rng: Rng_): Model {
  return rng.bool() ? buildHist(rng, "histCount", 4, [30, 40, 50, 60, 80]) : buildPie(rng, "sector", PIE_2, 4, 5);
}

function buildLevel3(rng: Rng_): Model {
  return rng.int(0, 2) === 0 ? buildHist(rng, "histCount", 5, [40, 50, 60, 80, 100]) : buildHist(rng, "histPercent", rng.int(4, 5), [40, 50, 80, 100, 200]);
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    // Per l'angolo c'è sempre anche la misura senza il simbolo del grado (TRIG.GRADI_RADIANTI).
    const count = wrong.length + (model.kind === "sector" ? 1 : 0);
    if (count >= (level === 1 ? 2 : 3) && withinLimits([rightValue(model), ...wrong.map((w) => w.value)], MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const total = (m: Model): number => m.freqs.reduce((s, f) => s + f, 0);
const freq = (m: Model, j: number): number => m.freqs[j] ?? 0;
const angle = (m: Model, j: number): number => (360 * freq(m, j)) / total(m);

type Hist = Extract<Model, { kind: "histCount" | "histPercent" }>;
const width = (m: Hist, j: number): number => m.widths[j] ?? 10;
/** L'altezza (densità) della classe j. */
const height = (m: Hist, j: number): Rational => R(freq(m, j), width(m, j));
/** Gli estremi della classe j. */
const lower = (m: Hist, j: number): number => m.start + m.widths.slice(0, j).reduce((s, w) => s + w, 0);
const upper = (m: Hist, j: number): number => lower(m, j) + width(m, j);
/** Le classi da sommare: fino alla i compresa (below) o dalla i compresa (above). */
const chosen = (m: Hist): number[] => (m.side === "below" ? range(0, m.i) : range(m.i, m.widths.length - 1));
const others = (m: Hist): number[] => (m.side === "below" ? range(m.i + 1, m.widths.length - 1) : range(0, m.i - 1));
const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, j) => a + j);
const countOf = (m: Hist, classes: readonly number[]): number => classes.reduce((s, j) => s + freq(m, j), 0);
const heightsOf = (m: Hist, classes: readonly number[]): Rational => sumOf(classes.map((j) => height(m, j)));

/** Il valore della risposta: gradi per «sector», un numero di dati o una percentuale per gli altri. */
function rightValue(m: Model): Rational {
  switch (m.kind) {
    case "sector":
      return R(360 * freq(m, m.i), total(m));
    case "fromAngle":
      return R(freq(m, m.i));
    case "histCount":
      return R(countOf(m, chosen(m)));
    case "histPercent":
      return R(100 * countOf(m, chosen(m)), total(m));
  }
}

interface Wrong {
  readonly error: ErrorCode;
  readonly value: Rational;
}

function wrongCandidates(m: Model): Wrong[] {
  const n = total(m);
  const c: StatCandidate[] = [];
  switch (m.kind) {
    case "sector": {
      const f = freq(m, m.i);
      // La percentuale letta come angolo, solo se è un decimale con al più due cifre (un periodico non è credibile).
      const percent = R(100 * f, n);
      const digits = decimalDigits(percent);
      c.push({ error: "STAT.SETTORE_TORTA", value: digits !== null && digits <= 2 ? percent : null });
      c.push({ error: "STAT.SETTORE_TORTA", value: R(f) });
      // Il numero senza il simbolo del grado: stesso valore, segnato a parte (vedi draftOf). La frequenza
      // divisa per le modalità, per 360°, supera quasi sempre l'angolo giro: non è un'opzione credibile.
      break;
    }
    case "fromAngle": {
      const a = angle(m, m.i);
      c.push({ error: "STAT.SETTORE_TORTA", value: R(a) });
      // Un numero di persone non intero non è un'opzione credibile: questi due errori valgono solo se danno un intero.
      const asPercent = R(a * n, 100);
      const percent = R(100 * a, 360);
      c.push({ error: "STAT.SETTORE_TORTA", value: asPercent.isInteger() ? asPercent : null });
      c.push({ error: "STAT.FREQUENZA_RELATIVA", value: percent.isInteger() ? percent : null });
      break;
    }
    case "histCount":
    case "histPercent": {
      const scale = (count: number): Rational => (m.kind === "histPercent" ? R(100 * count, n) : R(count));
      const all = range(0, m.widths.length - 1);
      const byHeights = m.kind === "histPercent" ? heightsOf(m, chosen(m)).mul(100).div(heightsOf(m, all)) : heightsOf(m, chosen(m));
      // Una percentuale periodica non è un'opzione credibile: l'errore vale se dà al più due decimali.
      const digits = decimalDigits(byHeights);
      c.push({ error: "STAT.ISTOGRAMMA_DENSITA", value: digits !== null && digits <= 2 ? byHeights : null });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: scale(freq(m, m.i)) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: scale(countOf(m, others(m))) });
      c.push({ error: "STAT.FREQUENZA_CUMULATA", value: scale(countOf(m, chosen(m)) - freq(m, m.i)) });
      if (m.kind === "histPercent" && n !== 100) c.push({ error: "STAT.FREQUENZA_RELATIVA", value: R(countOf(m, chosen(m))) });
      break;
    }
  }
  return statWrongs(rightValue(m), c, true);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const pieCtx = (m: Model) => PIE_CONTEXTS[m.ctx] ?? PIE_CONTEXTS[0]!;
const histCtx = (m: Model) => HIST_CONTEXTS[m.ctx] ?? HIST_CONTEXTS[0]!;
const mode = (m: Model, j: number): string => pieCtx(m).modes[j] ?? "altro";

/** Tabella orizzontale delle modalità con una seconda riga (frequenze o angoli). */
function pieTable(m: Model, second: "freq" | "angle"): string {
  const k = m.freqs.length;
  const heads = Array.from({ length: k }, (_, j) => `\\text{${mode(m, j)}}`);
  const cells = Array.from({ length: k }, (_, j) => (second === "freq" ? `${freq(m, j)}` : degLatex(angle(m, j))));
  return `\\begin{array}{c|${"c".repeat(k)}} \\text{${pieCtx(m).label}} & ${heads.join(" & ")} \\\\ \\hline ${second === "freq" ? "f" : "\\text{angolo}"} & ${cells.join(" & ")} \\end{array}`;
}

const interval = (a: number, b: number): string => `[${a};\\ ${b})`;

/** Tabella verticale dell'istogramma: classe e altezza del rettangolo. */
function histTable(m: Hist): string {
  const rows = m.widths.map((_, j) => `${interval(lower(m, j), upper(m, j))} & ${statLatex(height(m, j))}`);
  return `\\begin{array}{c|c} \\text{classe} & h \\\\ \\hline ${rows.join(" \\\\ ")} \\end{array}`;
}

function promptOf(m: Model): string {
  switch (m.kind) {
    case "sector": {
      const c = pieCtx(m);
      return `${c.intro(total(m))} Le risposte sono in questa tabella:\n\n$$${pieTable(m, "freq")}$$\n\nNel diagramma a torta, quanto è ampio il settore «${mode(m, m.i)}»? Scrivi la misura in gradi, con il simbolo del grado.`;
    }
    case "fromAngle": {
      const c = pieCtx(m);
      return `${c.intro(total(m))} Nel diagramma a torta delle risposte i settori hanno questi angoli:\n\n$$${pieTable(m, "angle")}$$\n\nQuanti ${c.units} hanno risposto «${mode(m, m.i)}»? Rispondi con un numero intero.`;
    }
    case "histCount":
    case "histPercent": {
      const c = histCtx(m);
      const edge = m.side === "below" ? `meno di $${upper(m, m.i)}$ ${c.unit}` : `almeno $${lower(m, m.i)}$ ${c.unit}`;
      const what =
        m.kind === "histCount"
          ? `Quanti ${c.units} hanno ${edge}? Rispondi con un numero intero.`
          : `Qual è la percentuale di ${c.units} con ${edge}? Scrivi solo il numero, senza il simbolo $\\%$.`;
      return `${c.intro(total(m))} Nell'istogramma le classi e le altezze $h$ dei rettangoli (densità di frequenza, in ${c.per}) sono:\n\n$$${histTable(m)}$$\n\n${what}`;
    }
  }
}

function stepsOf(m: Model): SolutionStep[] {
  const n = total(m);
  switch (m.kind) {
    case "sector": {
      const f = freq(m, m.i);
      return [
        step(`**Frequenza relativa.** «${mode(m, m.i)}» ha $${f}$ risposte su $n = ${n}$ (il totale della tabella).`, `\\dfrac{${f}}{${n}} = ${statLatex(R(f, n))}`),
        step(`**Angolo.** Il cerchio intero ($360°$) rappresenta tutti i dati: si moltiplica la frequenza relativa per $360°$.`, `${statLatex(R(f, n))} \\cdot 360^{\\circ} = ${degLatex(angle(m, m.i))}`),
      ];
    }
    case "fromAngle": {
      const a = angle(m, m.i);
      return [
        step(`**Frazione del cerchio.** Il settore «${mode(m, m.i)}» è ampio $${degLatex(a)}$ su $360^{\\circ}$: è la frequenza relativa.`, `\\dfrac{${a}}{360} = ${statLatex(R(a, 360))}`),
        step(`**Frequenza.** La frequenza relativa per il numero dei dati, $n = ${n}$.`, `${statLatex(R(a, 360))} \\cdot ${n} = ${freq(m, m.i)}`),
      ];
    }
    case "histCount":
    case "histPercent": {
      const c = histCtx(m);
      const classes = chosen(m);
      const areas = classes.map((j) => `${width(m, j)} \\cdot ${statLatex(height(m, j))} = ${freq(m, j)}`);
      const count = countOf(m, classes);
      const edge = m.side === "below" ? `meno di $${upper(m, m.i)}$ ${c.unit}: le classi fino a $${interval(lower(m, m.i), upper(m, m.i))}$ compresa` : `almeno $${lower(m, m.i)}$ ${c.unit}: le classi da $${interval(lower(m, m.i), upper(m, m.i))}$ in poi`;
      const steps = [
        step(`**Quali classi.** ${c.units[0]?.toUpperCase()}${c.units.slice(1)} con ${edge}.`),
        step(`**Frequenze come aree.** La frequenza di una classe è l'area del rettangolo: ampiezza per altezza (l'altezza da sola è la densità).`, areas.join(",\\quad ")),
        step(`**Somma.**`, `${classes.map((j) => freq(m, j)).join(" + ")} = ${count}`),
      ];
      if (m.kind === "histPercent") {
        const all = range(0, m.widths.length - 1);
        steps.push(step(`**Totale.** Tutte le aree: $${all.map((j) => freq(m, j)).join(" + ")} = ${n}$.`));
        steps.push(step(`**Percentuale.**`, `\\dfrac{${count}}{${n}} \\cdot 100 = ${statLatex(rightValue(m))}`));
      }
      return steps;
    }
  }
}

function hintsOf(m: Model): readonly [string, string] {
  switch (m.kind) {
    case "sector":
      return ["Che parte del cerchio spetta a questa modalità?", "Angolo $= \\dfrac{f}{n} \\cdot 360^{\\circ}$, con $n$ il totale delle risposte."];
    case "fromAngle":
      return ["Che frazione del cerchio è il settore?", "Dividi l'angolo per $360^{\\circ}$ e moltiplica per il numero dei dati."];
    case "histCount":
      return ["Le altezze sono densità, non frequenze: come si ritrova la frequenza di una classe?", "Frequenza $=$ ampiezza $\\cdot$ altezza: calcolala per ogni classe che ti serve e somma."];
    case "histPercent":
      return ["Le altezze sono densità: prima ritrova le frequenze di tutte le classi.", "Frequenza $=$ ampiezza $\\cdot$ altezza; il totale dei dati è la somma di tutte le aree."];
  }
}

function draftOf(m: Model): ExerciseDraft {
  const wrongs = wrongCandidates(m);
  if (m.kind === "sector") {
    const wrong: ExpectedWrong<Expr>[] = [...asExpected(wrongs, (r) => degrees(statExpr(r))), { error: "TRIG.GRADI_RADIANTI", value: statExpr(rightValue(m)) }];
    return { prompt: promptOf(m), answer: { kind: "number", correct: deg(rightValue(m)), wrong, mode: exact, form: ["degrees"] }, steps: stepsOf(m), hints: hintsOf(m) };
  }
  return { prompt: promptOf(m), answer: { kind: "number", correct: statExpr(rightValue(m)), wrong: asExpected(statWrongs(rightValue(m), [m.kind === "histPercent" ? relativeForPercent(rightValue(m), "percent") : null, ...wrongs], true, 6)), mode: exact, ...(m.kind === "histPercent" ? { unit: "percent" as const } : {}) }, steps: stepsOf(m), hints: hintsOf(m) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const m = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const correct = exercise.answer.correct;
  const value = correct.kind === "fn" && correct.name === "deg" ? rationalOf(correct.arg) : rationalOf(correct);
  if (value === null) return false;
  const n = total(m);
  switch (m.kind) {
    case "sector":
    case "fromAngle": {
      // Gli angoli mostrati devono chiudere il cerchio, e angolo : 360 = frequenza : n.
      const angles = m.freqs.map((_, j) => angle(m, j));
      if (angles.reduce((s, a) => s + a, 0) !== 360 || angles.some((a) => !Number.isInteger(a))) return false;
      return m.kind === "sector" ? value.mul(n).eq(R(360 * freq(m, m.i))) && correct.kind === "fn" : value.mul(360).eq(R(angle(m, m.i) * n));
    }
    case "histCount":
    case "histPercent": {
      // I dati uno per uno al centro della loro classe, con le frequenze ricavate dalle aree.
      const data: number[] = [];
      m.widths.forEach((w, j) => {
        const f = height(m, j).mul(w);
        if (!f.isInteger()) return;
        for (let t = 0; t < f.toNumber(); t++) data.push(lower(m, j) + w / 2);
      });
      if (data.length !== n) return false;
      const hits = data.filter((x) => (m.side === "below" ? x < upper(m, m.i) : x >= lower(m, m.i))).length;
      return value.eq(m.kind === "histCount" ? R(hits) : R(100 * hits, data.length));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A02",
  lesson: "V1.M14.L02",
  title: "Diagrammi a torta e istogrammi",
  levels: [1, 2, 3],
  errors: ["STAT.SETTORE_TORTA", "STAT.FREQUENZA_RELATIVA", "TRIG.GRADI_RADIANTI", "STAT.ISTOGRAMMA_DENSITA", "STAT.FREQUENZA_CUMULATA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
