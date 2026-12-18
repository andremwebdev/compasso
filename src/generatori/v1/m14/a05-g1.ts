// V1.M14.A05.g1 — Come cambiano gli indici: dati aggiunti o tolti, gruppi uniti, trasformazioni a·x + b
// (risposta: un numero; quesiti di tipo TOL, senza i dati).
//
// Costruzione all'indietro:
// - dato aggiunto o tolto: si sceglie prima la vecchia media e il numero dei dati, poi la nuova media
//   (livello 1, intera) o il dato (livelli 2 e 3, con un numero di dati finale che ha i soli fattori 2 e 5,
//   così la nuova media è un decimale finito);
// - due gruppi uniti: le due numerosità sommano 10, 20, 25, 40 o 50;
// - trasformazione y = a·x + b: si sceglie prima σ (intero o con una cifra decimale), poi a e b; la
//   varianza data nel testo è σ².
//
// Livello 1: media dopo un dato aggiunto (nuova media intera); deviazione standard di a·x + b con a > 0.
// Livello 2: media dopo un dato aggiunto; media di due gruppi uniti; varianza di a·x + b (anche a < 0
//            o decimale).
// Livello 3: media dopo un dato tolto (sotto la media); deviazione standard di a·x + b con a < 0; varianza di a·x + b
//            data la deviazione standard.
//
// Errori tipici, rifatti sui numeri:
//   STAT.MEDIA_PONDERATA        media semplice tra la vecchia media e il dato (o tra le due medie); somma
//                               dei totali divisa per il numero dei gruppi; pesi scambiati; togliendo un
//                               dato, la «media» al contrario 2·media − dato;
//   STAT.MEDIA_AGGIORNATA       nuovo totale diviso per il vecchio numero di dati; la media presa come
//                               totale;
//   STAT.TRASFORMAZIONE_LINEARE varianza per a invece che per a²; b aggiunto alla dispersione; deviazione
//                               standard per a² o per a (negativa) invece che per |a|;
//   STAT.DEVIAZIONE_VARIANZA    la nuova deviazione standard al posto della nuova varianza.
//
// Verifica: per un'altra strada, su dati costruiti apposta. Medie: n dati tutti uguali alla vecchia media
// (o i due gruppi così), con il dato aggiunto o tolto, e la media calcolata sommandoli. Trasformazioni:
// due dati (media − σ e media + σ) con la varianza del testo, trasformati uno per uno, e la varianza
// calcolata dalla definizione.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { asExpected, meanOf, R, rationalOf, statExpr, statLatex, statWrongs, varianceOf, withinLimits, type StatCandidate } from "../../comuni/statistics";

const CODE = "V1.M14.A05.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 100_000;
const MAX_DEN = 1_000;

/** Contesti per le medie: come si dicono i dati, il dato aggiunto o tolto, l'intervallo dei valori. */
const MEAN_CONTEXTS: readonly {
  readonly before: (n: number, m: string) => string;
  readonly add: (v: number) => string;
  readonly remove: (v: number) => string;
  readonly ask: string;
  readonly lo: number;
  readonly hi: number;
}[] = [
  { before: (n, m) => `$${n}$ dati hanno media $${m}$.`, add: (v) => `Si aggiunge il dato $${v}$.`, remove: (v) => `Si toglie il dato $${v}$.`, ask: "Qual è la nuova media?", lo: 0, hi: 60 },
  { before: (n, m) => `In un gruppo di $${n}$ amici l'età media è $${m}$ anni.`, add: (v) => `Si aggiunge al gruppo un amico di $${v}$ anni.`, remove: (v) => `Un amico di $${v}$ anni lascia il gruppo.`, ask: "Qual è ora l'età media, in anni?", lo: 10, hi: 70 },
  { before: (n, m) => `Un giocatore ha segnato in media $${m}$ punti nelle sue prime $${n}$ partite.`, add: (v) => `Nella partita successiva segna $${v}$ punti.`, remove: (v) => `Si scopre che una partita, in cui aveva segnato $${v}$ punti, non era valida e si toglie dal conto.`, ask: "Qual è ora la sua media punti?", lo: 0, hi: 45 },
];

type Model =
  | { readonly kind: "add" | "remove"; readonly ctx: number; readonly n: number; readonly mean: number; readonly v: number }
  | { readonly kind: "union"; readonly n1: number; readonly m1: number; readonly n2: number; readonly m2: number }
  /** y = a·x + b. sdToSd: dato σ, chiesto σ_y; varToVar: dato σ², chiesto σ_y²; sdToVar: dato σ, chiesto σ_y². */
  | { readonly kind: "sdToSd" | "varToVar" | "sdToVar"; readonly sigma: Rational; readonly a: Rational; readonly b: number; readonly fahrenheit: boolean };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Livello 1: la nuova media intera, il dato ricavato. */
function addInteger(rng: Rng_): Model {
  const ctx = rng.int(0, MEAN_CONTEXTS.length - 1);
  const c = MEAN_CONTEXTS[ctx] ?? MEAN_CONTEXTS[0]!;
  for (;;) {
    const n = rng.pick([3, 4, 5, 9] as const);
    const mean = rng.int(c.lo + 5, Math.floor((c.lo + c.hi) / 2));
    const newMean = mean + rng.intExcept(-4, 4, [0]);
    const v = newMean * (n + 1) - n * mean;
    if (v >= c.lo && v <= c.hi) return { kind: "add", ctx, n, mean, v };
  }
}

/** Livelli 2 e 3: il dato scelto, con n + 1 (o n − 1) che ha i soli fattori 2 e 5. */
function addOrRemove(rng: Rng_, kind: "add" | "remove"): Model {
  const ctx = rng.int(0, MEAN_CONTEXTS.length - 1);
  const c = MEAN_CONTEXTS[ctx] ?? MEAN_CONTEXTS[0]!;
  // La nuova media deve restare credibile (un'età non diventa negativa): si estrae finché sta tra lo e hi.
  for (;;) {
    const n = kind === "add" ? rng.pick([4, 7, 9, 19] as const) : rng.pick([5, 6, 9, 11, 21] as const);
    const mean = rng.int(c.lo + 5, Math.floor((c.lo + c.hi) / 2));
    // Si toglie un dato sotto la media (la media sale): così anche gli errori danno numeri positivi.
    const v = kind === "add" ? rng.intExcept(c.lo, c.hi, [mean]) : rng.int(c.lo, mean - 1);
    const model: Model = { kind, ctx, n, mean, v };
    const after = rightValue(model);
    if (after.cmp(c.lo) >= 0 && after.cmp(c.hi) <= 0) return model;
  }
}

function union(rng: Rng_): Model {
  const total = rng.pick([10, 20, 25, 40, 50] as const);
  const n1 = rng.intExcept(2, total - 2, [total / 2]);
  const m1 = rng.int(4, 9);
  return { kind: "union", n1, m1, n2: total - n1, m2: rng.intExcept(4, 9, [m1]) };
}

/** σ intero (1-12) o con una cifra decimale. */
const sigmaOf = (rng: Rng_): Rational => (rng.bool(0.7) ? R(rng.int(1, 12)) : R(rng.intExcept(1, 29, [0, 10, 20]), 10));

function transform(rng: Rng_, kind: "sdToSd" | "varToVar" | "sdToVar", sign: "positive" | "negative" | "any"): Model {
  if (sign !== "negative" && rng.bool(0.15)) return { kind, sigma: sigmaOf(rng), a: R(9, 5), b: 32, fahrenheit: true };
  const positives = [R(2), R(3), R(4), R(5), R(10), R(1, 2), R(3, 2), R(5, 2)];
  const magnitude = rng.pick(positives);
  const negative = sign === "negative" || (sign === "any" && rng.bool(0.4));
  return { kind, sigma: sigmaOf(rng), a: negative ? magnitude.neg() : magnitude, b: rng.intExcept(-20, 20, [0]), fahrenheit: false };
}

function buildLevel1(rng: Rng_): Model {
  return rng.bool() ? addInteger(rng) : transform(rng, "sdToSd", "positive");
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["add", "union", "trans"] as const);
  switch (form) {
    case "add":
      return addOrRemove(rng, "add");
    case "union":
      return union(rng);
    case "trans":
      return transform(rng, "varToVar", "any");
  }
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["remove", "sd", "sdToVar"] as const);
  switch (form) {
    case "remove":
      return addOrRemove(rng, "remove");
    case "sd":
      return transform(rng, "sdToSd", "negative");
    case "sdToVar":
      return transform(rng, "sdToVar", "any");
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits([rightValue(model), ...wrong.map((w) => w.value)], MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

function rightValue(m: Model): Rational {
  switch (m.kind) {
    case "add":
      return R(m.n * m.mean + m.v, m.n + 1);
    case "remove":
      return R(m.n * m.mean - m.v, m.n - 1);
    case "union":
      return R(m.n1 * m.m1 + m.n2 * m.m2, m.n1 + m.n2);
    case "sdToSd":
      return m.a.abs().mul(m.sigma);
    case "varToVar":
    case "sdToVar":
      return m.a.pow(2).mul(m.sigma.pow(2));
  }
}

function wrongCandidates(m: Model): { error: ErrorCode; value: Rational }[] {
  const c: StatCandidate[] = [];
  switch (m.kind) {
    case "add": {
      const totalAfter = m.n * m.mean + m.v;
      c.push({ error: "STAT.MEDIA_PONDERATA", value: R(m.mean + m.v, 2) });
      c.push({ error: "STAT.MEDIA_AGGIORNATA", value: R(totalAfter, m.n) });
      c.push({ error: "STAT.MEDIA_AGGIORNATA", value: R(m.mean + m.v, m.n + 1) });
      break;
    }
    case "remove": {
      const totalAfter = m.n * m.mean - m.v;
      c.push({ error: "STAT.MEDIA_AGGIORNATA", value: R(totalAfter, m.n) });
      c.push({ error: "STAT.MEDIA_PONDERATA", value: R(2 * m.mean - m.v) });
      c.push({ error: "STAT.MEDIA_AGGIORNATA", value: R(m.mean - m.v, m.n - 1) });
      break;
    }
    case "union": {
      const totals = m.n1 * m.m1 + m.n2 * m.m2;
      c.push({ error: "STAT.MEDIA_PONDERATA", value: R(m.m1 + m.m2, 2) });
      c.push({ error: "STAT.MEDIA_PONDERATA", value: R(m.n2 * m.m1 + m.n1 * m.m2, m.n1 + m.n2) });
      c.push({ error: "STAT.MEDIA_PONDERATA", value: R(totals, 2) });
      break;
    }
    case "sdToSd": {
      const { a, b, sigma } = m;
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.pow(2).mul(sigma) });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.mul(sigma).add(b) });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.sign() < 0 ? a.mul(sigma) : null });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.abs().mul(sigma).add(b) });
      break;
    }
    case "varToVar":
    case "sdToVar": {
      const { a, b, sigma } = m;
      const v = sigma.pow(2);
      if (m.kind === "sdToVar") c.push({ error: "STAT.DEVIAZIONE_VARIANZA", value: a.abs().mul(sigma) });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.mul(v) });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.mul(v).add(b) });
      c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.pow(2).mul(v).add(b) });
      if (m.kind === "sdToVar") c.push({ error: "STAT.TRASFORMAZIONE_LINEARE", value: a.pow(2).mul(sigma) });
      break;
    }
  }
  // Medie di dati non negativi (età, punti, voti): un'opzione negativa non è credibile. Nelle trasformazioni
  // invece le deviazioni e le varianze negative sono proprio gli errori da riconoscere.
  return statWrongs(rightValue(m), c, m.kind === "add" || m.kind === "remove" || m.kind === "union");
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come numero decimale o come frazione.";
const L = (r: Rational | number): string => statLatex(r);

/** «moltiplicato per a e poi aumentato di b» (o diminuito), a parole con le formule. */
function transformText(m: Extract<Model, { kind: "sdToSd" | "varToVar" | "sdToVar" }>): string {
  if (m.fahrenheit) return `Le temperature vengono convertite da gradi Celsius a gradi Fahrenheit con $F = 1{,}8\\,C + 32$.`;
  const shift = m.b > 0 ? `aumentato di $${m.b}$` : `diminuito di $${-m.b}$`;
  return `Ogni dato viene moltiplicato per $${L(m.a)}$ e poi ${shift}.`;
}

function promptOf(m: Model): string {
  switch (m.kind) {
    case "add":
    case "remove": {
      const c = MEAN_CONTEXTS[m.ctx] ?? MEAN_CONTEXTS[0]!;
      return `${c.before(m.n, `${m.mean}`)} ${m.kind === "add" ? c.add(m.v) : c.remove(m.v)} ${c.ask} ${TAIL}`;
    }
    case "union":
      return `Una classe di $${m.n1}$ studenti ha preso in una verifica la media $${m.m1}$; un'altra classe di $${m.n2}$ studenti, nella stessa verifica, ha preso la media $${m.m2}$. Qual è la media di tutti i $${m.n1 + m.n2}$ studenti? ${TAIL}`;
    case "sdToSd":
    case "varToVar":
    case "sdToVar": {
      const subject = m.fahrenheit ? "Le temperature registrate in un mese" : "Dei dati";
      const given = m.kind === "varToVar" ? `hanno varianza $${L(m.sigma.pow(2))}$` : `hanno deviazione standard $${L(m.sigma)}$`;
      const asked = m.kind === "sdToSd" ? "la nuova deviazione standard" : "la nuova varianza";
      return `${subject} ${given}. ${transformText(m)} Qual è ${asked}? ${TAIL}`;
    }
  }
}

function stepsOf(m: Model): SolutionStep[] {
  switch (m.kind) {
    case "add":
    case "remove": {
      const before = m.n * m.mean;
      const after = m.kind === "add" ? before + m.v : before - m.v;
      const count = m.kind === "add" ? m.n + 1 : m.n - 1;
      return [
        step(`**Totale prima.** La somma dei dati è $n\\bar x$.`, `${m.n} \\cdot ${m.mean} = ${before}`),
        step(`**Totale dopo.** ${m.kind === "add" ? "Si aggiunge" : "Si toglie"} il dato; i dati diventano $${count}$.`, `${before} ${m.kind === "add" ? "+" : "-"} ${m.v} = ${after}`),
        step(`**Nuova media.** Il nuovo totale diviso per il nuovo numero di dati.`, `\\dfrac{${after}}{${count}} = ${L(rightValue(m))}`),
      ];
    }
    case "union": {
      const t1 = m.n1 * m.m1;
      const t2 = m.n2 * m.m2;
      return [
        step(`**Totali delle due classi.** Ogni media per il numero dei suoi studenti.`, `${m.n1} \\cdot ${m.m1} = ${t1},\\quad ${m.n2} \\cdot ${m.m2} = ${t2}`),
        step(`**Media di tutti.** È la media ponderata delle due medie: il totale diviso per tutti gli studenti.`, `\\dfrac{${t1} + ${t2}}{${m.n1 + m.n2}} = \\dfrac{${t1 + t2}}{${m.n1 + m.n2}} = ${L(rightValue(m))}`),
      ];
    }
    case "sdToSd":
    case "varToVar":
    case "sdToVar": {
      const ab = step(`**La trasformazione.** È $y = ax + b$ con $a = ${L(m.a)}$ e $b = ${m.b}$: il $b$ sposta tutti i dati e non cambia la dispersione (teorema [[V1.M14.T03]]).`);
      const absA = m.a.sign() < 0 ? `\\left|${L(m.a)}\\right|` : L(m.a);
      const aSq = m.a.sign() < 0 ? `\\left(${L(m.a)}\\right)^2` : `${L(m.a)}^2`;
      if (m.kind === "sdToSd") return [ab, step(`**Deviazione standard.** Si moltiplica per $|a|$, che non è mai negativo.`, `\\sigma_y = ${absA} \\cdot ${L(m.sigma)} = ${L(rightValue(m))}`)];
      if (m.kind === "varToVar") return [ab, step(`**Varianza.** Si moltiplica per $a^2$.`, `\\sigma_y^2 = ${aSq} \\cdot ${L(m.sigma.pow(2))} = ${L(m.a.pow(2))} \\cdot ${L(m.sigma.pow(2))} = ${L(rightValue(m))}`)];
      return [
        ab,
        step(`**Varianza di partenza.** Il quadrato della deviazione standard.`, `\\sigma^2 = ${L(m.sigma)}^2 = ${L(m.sigma.pow(2))}`),
        step(`**Nuova varianza.** Si moltiplica per $a^2$ (oppure: la nuova deviazione standard è $${L(m.a.abs().mul(m.sigma))}$, e se ne fa il quadrato).`, `\\sigma_y^2 = ${aSq} \\cdot ${L(m.sigma.pow(2))} = ${L(rightValue(m))}`),
      ];
    }
  }
}

function hintsOf(m: Model): readonly [string, string] {
  switch (m.kind) {
    case "add":
    case "remove":
      return ["I dati non ci sono: che cosa sai del loro totale?", "Il totale è $n\\bar x$: aggiornalo e dividi per il nuovo numero di dati."];
    case "union":
      return ["Le due classi hanno lo stesso numero di studenti?", "Calcola il totale dei voti di ogni classe, sommali e dividi per tutti gli studenti."];
    case "sdToSd":
      return ["Quale delle due operazioni cambia la dispersione dei dati, e quale no?", "Con $y = ax + b$ la deviazione standard diventa $|a|\\,\\sigma$."];
    case "varToVar":
      return ["Quale delle due operazioni cambia la dispersione dei dati, e quale no?", "Con $y = ax + b$ la varianza diventa $a^2\\sigma^2$."];
    case "sdToVar":
      return ["Il testo dà la deviazione standard ma chiede la varianza: che legame c'è?", "Con $y = ax + b$ la varianza diventa $a^2\\sigma^2$, dove $\\sigma^2$ è il quadrato della deviazione standard data."];
  }
}

function draftOf(m: Model): ExerciseDraft {
  return { prompt: promptOf(m), answer: { kind: "number", correct: statExpr(rightValue(m)), wrong: asExpected(wrongCandidates(m)), mode: exact }, steps: stepsOf(m), hints: hintsOf(m) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const m = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  switch (m.kind) {
    case "add":
    case "remove": {
      // n dati tutti uguali alla vecchia media; si aggiunge il dato, oppure si toglie un dato lasciando gli
      // altri con la stessa somma (n − 1 dati uguali a (n·media − v)/(n − 1) più il dato v).
      if (m.kind === "add") return answer.eq(meanOf([...Array<number>(m.n).fill(m.mean), m.v]));
      const rest = Array<Rational>(m.n - 1).fill(answer);
      return meanOf([...rest, R(m.v)]).eq(R(m.mean)) && meanOf(rest).eq(answer);
    }
    case "union":
      return answer.eq(meanOf([...Array<number>(m.n1).fill(m.m1), ...Array<number>(m.n2).fill(m.m2)]));
    case "sdToSd":
    case "varToVar":
    case "sdToVar": {
      const data = [R(10).sub(m.sigma), R(10).add(m.sigma)];
      if (!varianceOf(data).eq(m.sigma.pow(2))) return false;
      const transformed = data.map((x) => m.a.mul(x).add(m.b));
      const newVariance = varianceOf(transformed);
      return m.kind === "sdToSd" ? answer.sign() > 0 && answer.pow(2).eq(newVariance) : answer.eq(newVariance);
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M14.A05",
  lesson: "V1.M14.L05",
  title: "Come cambiano media e varianza",
  levels: [1, 2, 3],
  errors: ["STAT.MEDIA_PONDERATA", "STAT.MEDIA_AGGIORNATA", "STAT.TRASFORMAZIONE_LINEARE", "STAT.DEVIAZIONE_VARIANZA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
