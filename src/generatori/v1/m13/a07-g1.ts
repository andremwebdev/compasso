// V1.M13.A07.g1 — Probabilità totale, formula di Bayes, schema di Bernoulli (risposta: una frazione).
//
// Costruzione all'indietro: si sceglie prima la partizione (macchine di una fabbrica, urne scelte con un
// dado) con le sue probabilità e le probabilità dell'evento su ogni strada, oppure lo schema di Bernoulli
// (n prove, probabilità di successo p); la risposta è il percorso, la somma dei percorsi o la formula.
//
// Livello 1: probabilità totale e formula di Bayes con due strade.
// Livello 2: esattamente k successi in n prove; almeno un successo; probabilità totale e Bayes con due strade.
// Livello 3: probabilità totale e Bayes con tre strade; almeno due successi in n prove.
//
// Errori tipici, rifatti sui numeri:
//   STAT.PERCORSO_SOLO            un percorso solo dell'albero (o una strada dimenticata) al posto della somma,
//                                 in Bayes il percorso non diviso per la somma dei percorsi;
//   STAT.CASI_NON_EQUIPROBABILI   le strade prese come ugualmente probabili: media delle P(A | Eᵢ), oppure
//                                 Bayes senza le probabilità delle strade; i numeri di successi presi come
//                                 n + 1 casi ugualmente probabili;
//   STAT.CONDIZIONATA_SCAMBIATA   P(A | Eₖ) al posto di P(Eₖ | A);
//   STAT.BERNOULLI_COEFFICIENTE   p^k (1 − p)^(n − k) senza il coefficiente binomiale;
//   STAT.ORDINE_CONTA             D(n, k) al posto di C(n, k) davanti alla potenza;
//   STAT.CONTRARIO                il contrario di «almeno uno» preso come «tutti» o «uno solo», quello di
//                                 «almeno due» come «nessuno» o «al più due»;
//   STAT.EVENTI_NON_DISGIUNTI     «almeno una volta» come n · p, sommando eventi che non sono incompatibili.
//
// Verifica: per un'altra strada. Probabilità totale e Bayes con una tabella di frequenze (una popolazione
// di oggetti contati per strada e per esito); Bernoulli elencando tutte le 2^n sequenze di successi e
// insuccessi con la loro probabilità.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, dispositions, latexOf, numberWrongs, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A07.g1";
type Rng_ = GeneratorContext["rng"];
const MAX_INT = 100_000;
const MAX_DEN = 100_000;

/** Le quote delle macchine (due o tre), in decimi: frazioni semplici diverse tra loro. */
const SHARES2: readonly (readonly [number, number])[] = [[6, 4], [7, 3], [3, 7], [4, 6], [8, 2], [2, 8], [9, 1]];
const SHARES3: readonly (readonly [number, number, number])[] = [[5, 3, 2], [2, 3, 5], [4, 4, 2], [6, 3, 1], [1, 6, 3], [5, 4, 1], [3, 5, 2], [4, 1, 5]];
/** I difetti: «1 pezzo su m». */
const DEFECTS = [10, 20, 25, 40, 50, 100];
/** Le facce del dado che mandano alla prima urna (e alla seconda, con tre urne). */
const DIE_SPLITS2: readonly { readonly m: number; readonly text: string }[] = [
  { m: 1, text: "esce $6$" },
  { m: 2, text: "esce un numero minore di $3$" },
  { m: 4, text: "esce un numero minore di $5$" },
  { m: 5, text: "non esce $6$" },
];

/** Una prova di Bernoulli: la probabilità di successo e come si dice. */
type Ask = { readonly kind: "exactly"; readonly k: number } | { readonly kind: "atLeast"; readonly k: 1 | 2 };
const times = (e: Ask, one: string, many: string): string =>
  e.kind === "exactly" ? `esattamente $${e.k}$ ${e.k === 1 ? one : many}` : e.k === 1 ? `almeno ${one}` : `almeno due ${many}`;
const TRIALS: readonly { readonly p: Rational; readonly setup: (n: number) => string; readonly success: string; readonly ask: (e: Ask) => string }[] = [
  { p: R(1, 6), setup: (n) => `Si lancia un dado $${n}$ volte.`, success: "esce $6$", ask: (e) => `che il $6$ esca ${times(e, "una volta", "volte")}` },
  { p: R(1, 3), setup: (n) => `Si lancia un dado $${n}$ volte.`, success: "esce un multiplo di $3$", ask: (e) => `che esca un multiplo di $3$ ${times(e, "una volta", "volte")}` },
  { p: R(1, 4), setup: (n) => `Un test ha $${n}$ domande, ognuna con $4$ risposte di cui una sola giusta, e si risponde a caso a tutte.`, success: "la risposta è giusta", ask: (e) => `di rispondere giusto ${e.kind === "exactly" ? "a" : "ad"} ${times(e, "una domanda", "domande")}` },
  { p: R(2, 3), setup: (n) => `Un arciere colpisce il bersaglio con probabilità $\\dfrac23$ a ogni tiro, indipendentemente dagli altri tiri, e tira $${n}$ volte.`, success: "colpisce", ask: (e) => `che colpisca il bersaglio ${times(e, "una volta", "volte")}` },
  { p: R(1, 10), setup: (n) => `Una macchina produce un pezzo difettoso con probabilità $\\dfrac{1}{10}$, indipendentemente da un pezzo all'altro. Si controllano $${n}$ pezzi.`, success: "il pezzo è difettoso", ask: (e) => `di trovare ${times(e, "un pezzo difettoso", "pezzi difettosi")}` },
  { p: R(3, 5), setup: (n) => `Una squadra vince ogni partita con probabilità $\\dfrac35$, indipendentemente dalle altre, e ne gioca $${n}$.`, success: "vince", ask: (e) => `che vinca ${times(e, "una partita", "partite")}` },
];

type Paths =
  | { readonly setting: "factory"; readonly shares: readonly number[]; readonly defects: readonly number[] }
  | { readonly setting: "urns"; readonly split: readonly number[]; readonly urns: readonly (readonly [number, number])[] };

type Model =
  /** Probabilità totale (bayes = null) o di Bayes per la strada `bayes`. */
  | { readonly kind: "paths"; readonly paths: Paths; readonly bayes: number | null }
  /** Bernoulli: esattamente k successi, almeno uno, almeno due. */
  | { readonly kind: "bernoulli"; readonly trial: number; readonly n: number; readonly event: { readonly kind: "exactly"; readonly k: number } | { readonly kind: "atLeast"; readonly k: 1 | 2 } };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildPaths(rng: Rng_, three: boolean): Paths {
  if (rng.bool()) {
    const shares = [...(three ? rng.pick(SHARES3) : rng.pick(SHARES2))];
    const defects = shares.map(() => rng.pick(DEFECTS));
    return { setting: "factory", shares, defects };
  }
  const urns = Array.from({ length: three ? 3 : 2 }, (): [number, number] => [rng.int(1, 6), rng.int(1, 6)]);
  if (three) {
    const first = rng.int(1, 2);
    const second = rng.int(1, 2);
    return { setting: "urns", split: [first, second, 6 - first - second], urns };
  }
  const m = rng.pick(DIE_SPLITS2).m;
  return { setting: "urns", split: [m, 6 - m], urns };
}

/** Le forme di ogni livello: scelte una volta, poi si estrae dentro la forma. */
function formOf(level: number, rng: Rng_): (r: Rng_) => Model {
  const paths = (three: boolean, bayes: boolean) => (r: Rng_): Model => {
    const p = buildPaths(r, three);
    return { kind: "paths", paths: p, bayes: bayes ? r.int(0, three ? 2 : 1) : null };
  };
  const bernoulli = (nMin: number, nMax: number, event: "exactly" | "atLeast1" | "atLeast2") => (r: Rng_): Model => {
    const n = r.int(nMin, nMax);
    const trial = r.int(0, TRIALS.length - 1);
    const e = event === "exactly" ? { kind: "exactly" as const, k: r.int(2, n - 1) } : { kind: "atLeast" as const, k: event === "atLeast1" ? (1 as const) : (2 as const) };
    return { kind: "bernoulli", trial, n, event: e };
  };
  if (level === 1) return rng.bool() ? paths(false, false) : paths(false, true);
  if (level === 2) {
    const form = rng.pick(["exactly", "exactly", "atLeast", "total", "bayes"] as const);
    switch (form) {
      case "exactly":
        return bernoulli(3, 5, "exactly");
      case "atLeast":
        return bernoulli(2, 5, "atLeast1");
      case "total":
        return paths(false, false);
      case "bayes":
        return paths(false, true);
    }
  }
  const form = rng.pick(["total", "bayes", "bayes", "atLeast2", "atLeast2"] as const);
  switch (form) {
    case "total":
      return paths(true, false);
    case "bayes":
      return paths(true, true);
    case "atLeast2":
      return bernoulli(3, 5, "atLeast2");
  }
}

function buildModel(level: number, rng: Rng_): Model {
  const build = formOf(level, rng);
  for (;;) {
    const model = build(rng);
    const wrong = wrongCandidates(model);
    const values = [rightValue(model), ...wrong.map((w) => w.value)];
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits(values, MAX_INT, MAX_DEN)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

/** Probabilità delle strade e dell'evento su ogni strada. */
function branches(paths: Paths): { prior: Rational; cond: Rational }[] {
  if (paths.setting === "factory") return paths.shares.map((s, i) => ({ prior: R(s, 10), cond: R(1, paths.defects[i] ?? 10) }));
  return paths.split.map((m, i) => {
    const [red, blue] = paths.urns[i] ?? [1, 1];
    return { prior: R(m, 6), cond: R(red, red + blue) };
  });
}

const sumOf = (xs: readonly Rational[]): Rational => xs.reduce((s, x) => s.add(x), R(0));

/** Probabilità di esattamente j successi. */
function bernoulliExactly(model: Extract<Model, { kind: "bernoulli" }>, j: number): Rational {
  const p = TRIALS[model.trial]?.p ?? R(1, 2);
  return p.pow(j).mul(R(1).sub(p).pow(model.n - j)).mul(binomial(model.n, j));
}

function rightValue(model: Model): Rational {
  if (model.kind === "paths") {
    const b = branches(model.paths);
    const routes = b.map(({ prior, cond }) => prior.mul(cond));
    const total = sumOf(routes);
    return model.bayes === null ? total : (routes[model.bayes] ?? R(0)).div(total);
  }
  const { event } = model;
  if (event.kind === "exactly") return bernoulliExactly(model, event.k);
  let none = bernoulliExactly(model, 0);
  if (event.k === 2) none = none.add(bernoulliExactly(model, 1));
  return R(1).sub(none);
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  if (model.kind === "paths") {
    const b = branches(model.paths);
    const routes = b.map(({ prior, cond }) => prior.mul(cond));
    const total = sumOf(routes);
    const meanCond = sumOf(b.map((x) => x.cond)).div(b.length);
    if (model.bayes === null) {
      c.push({ error: "STAT.PERCORSO_SOLO", value: routes[0] ?? null });
      c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: meanCond });
      c.push({ error: "STAT.PERCORSO_SOLO", value: routes[1] ?? null });
      if (routes.length === 3) c.push({ error: "STAT.PERCORSO_SOLO", value: (routes[0] ?? R(0)).add(routes[1] ?? R(0)) });
    } else {
      const k = model.bayes;
      c.push({ error: "STAT.CONDIZIONATA_SCAMBIATA", value: b[k]?.cond ?? null });
      c.push({ error: "STAT.PERCORSO_SOLO", value: routes[k] ?? null });
      c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: (b[k]?.cond ?? R(0)).div(sumOf(b.map((x) => x.cond))) });
    }
  } else {
    const p = TRIALS[model.trial]?.p ?? R(1, 2);
    const q = R(1).sub(p);
    const { n, event } = model;
    const one = R(1);
    if (event.kind === "exactly") {
      const k = event.k;
      c.push({ error: "STAT.BERNOULLI_COEFFICIENTE", value: p.pow(k).mul(q.pow(n - k)) });
      c.push({ error: "STAT.ORDINE_CONTA", value: p.pow(k).mul(q.pow(n - k)).mul(dispositions(n, k)) });
      c.push({ error: "STAT.CASI_NON_EQUIPROBABILI", value: R(1, n + 1) });
    } else if (event.k === 1) {
      c.push({ error: "STAT.CONTRARIO", value: one.sub(p.pow(n)) });
      c.push({ error: "STAT.CONTRARIO", value: one.sub(bernoulliExactly(model, 1)) });
      c.push({ error: "STAT.EVENTI_NON_DISGIUNTI", value: p.mul(n) });
    } else {
      c.push({ error: "STAT.CONTRARIO", value: one.sub(bernoulliExactly(model, 0)) });
      c.push({ error: "STAT.BERNOULLI_COEFFICIENTE", value: one.sub(q.pow(n)).sub(p.mul(q.pow(n - 1))) });
      c.push({ error: "STAT.CONTRARIO", value: one.sub(bernoulliExactly(model, 0)).sub(bernoulliExactly(model, 1)).sub(bernoulliExactly(model, 2)) });
    }
  }
  return numberWrongs(rightValue(model), c, true).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il risultato come frazione.";
const MACHINES = ["A", "B", "C"];
const URNS = ["U_1", "U_2", "U_3"];
const L = (r: Rational): string => latexOf(r);
const dfrac = (r: Rational): string => (r.d === 1n ? `${r.n}` : `\\dfrac{${r.n}}{${r.d}}`);

/** «$3$ rosse e $2$ blu». */
const urnText = ([red, blue]: readonly [number, number]): string => `$${red}$ ${red === 1 ? "pallina rossa" : "palline rosse"} e $${blue}$ blu`;

function dieRule(split: readonly number[]): string {
  if (split.length === 2) {
    const m = split[0] ?? 1;
    const t = DIE_SPLITS2.find((d) => d.m === m)?.text ?? "esce $6$";
    return `Si lancia un dado: se ${t} si estrae una pallina dall'urna $U_1$, altrimenti dall'urna $U_2$.`;
  }
  const [a = 1, b = 1] = split;
  const faces = (from: number, to: number): string => (from === to ? `$${from}$` : to === from + 1 ? `$${from}$ o $${to}$` : `un numero da $${from}$ a $${to}$`);
  return `Si lancia un dado: se esce ${faces(1, a)} si estrae una pallina dall'urna $U_1$, se esce ${faces(a + 1, a + b)} dall'urna $U_2$, altrimenti dall'urna $U_3$.`;
}

function setupText(paths: Paths): string {
  if (paths.setting === "factory") {
    const n = paths.shares.length;
    const parts = paths.shares.map((s, i) => `la macchina $${MACHINES[i]}$ ne produce ${i === n - 1 ? "gli altri " : "i "}$${dfrac(R(s, 10))}$, e $1$ pezzo su $${paths.defects[i]}$ è difettoso`);
    return `Una fabbrica produce pezzi con ${n === 2 ? "due" : "tre"} macchine: ${parts.slice(0, -1).join("; ")}; ${parts[n - 1]}.`;
  }
  const contents = paths.urns.map((u, i) => `$${URNS[i]}$ contiene ${urnText(u)}`);
  return `${dieRule(paths.split)} L'urna ${contents.slice(0, -1).join(", l'urna ")} e l'urna ${contents[contents.length - 1]}.`;
}

function promptOf(model: Model): string {
  if (model.kind === "paths") {
    const setup = setupText(model.paths);
    if (model.paths.setting === "factory") {
      return model.bayes === null
        ? `${setup} Si sceglie un pezzo a caso. Qual è la probabilità che sia difettoso? ${TAIL}`
        : `${setup} Si sceglie un pezzo a caso, ed è difettoso. Qual è la probabilità che venga dalla macchina $${MACHINES[model.bayes]}$? ${TAIL}`;
    }
    return model.bayes === null
      ? `${setup} Qual è la probabilità di estrarre una pallina rossa? ${TAIL}`
      : `${setup} La pallina estratta è rossa. Qual è la probabilità che venga dall'urna $${URNS[model.bayes]}$? ${TAIL}`;
  }
  const trial = TRIALS[model.trial] ?? TRIALS[0]!;
  return `${trial.setup(model.n)} Qual è la probabilità ${trial.ask(model.event)}? ${TAIL}`;
}

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  if (model.kind === "paths") {
    const b = branches(model.paths);
    const names = model.paths.setting === "factory" ? MACHINES.map((m) => `$${m}$`) : URNS.map((u) => `$${u}$`);
    const event = model.paths.setting === "factory" ? "difettoso" : "rossa";
    const routes = b.map(({ prior, cond }) => prior.mul(cond));
    const total = sumOf(routes);
    const steps = [
      step(`**L'albero.** Le strade ${names.slice(0, b.length).join(", ")} formano una partizione: ne capita una e una sola. Su ogni ramo, la probabilità di «${event}» sapendo la strada: ${b.map(({ cond }, i) => `$P(\\text{${event}} \\mid ${names[i]?.replace(/\$/g, "")}) = ${L(cond)}$`).join(", ")}.`),
      step(`**I percorsi.** Lungo ogni percorso si moltiplica (teorema del prodotto):`, b.map(({ prior, cond }, i) => `${L(prior)} \\cdot ${L(cond)} = ${L(routes[i] ?? R(0))}`).join(" \\qquad ")),
      step(`**La probabilità totale.** I percorsi verso «${event}» sono incompatibili: si sommano.`, `P(\\text{${event}}) = ${routes.map(L).join(" + ")} = ${L(total)}`),
    ];
    if (model.bayes !== null) {
      const k = model.bayes;
      steps.push(step(`**Bayes.** Il percorso che passa da ${names[k]} diviso la somma dei percorsi:`, `P(${names[k]?.replace(/\$/g, "")} \\mid \\text{${event}}) = \\dfrac{${L(routes[k] ?? R(0))}}{${L(total)}} = ${L(right)}`));
    }
    return steps;
  }
  const trial = TRIALS[model.trial] ?? TRIALS[0]!;
  const p = trial.p;
  const q = R(1).sub(p);
  const { n, event } = model;
  const scheme = step(`**Lo schema di Bernoulli.** $${n}$ prove indipendenti, ognuna con successo («${trial.success}») di probabilità $p = ${L(p)}$ e insuccesso di probabilità $1 - p = ${L(q)}$.`);
  const term = (j: number): string => `\\binom{${n}}{${j}} \\left(${L(p)}\\right)^{${j}} \\left(${L(q)}\\right)^{${n - j}}`;
  if (event.kind === "exactly") {
    return [scheme, step(`**Esattamente $${event.k}$ successi.** Le sequenze con $${event.k}$ successi sono $\\binom{${n}}{${event.k}} = ${binomial(n, event.k)}$, e ognuna ha probabilità $p^{${event.k}}(1-p)^{${n - event.k}}$:`, `${term(event.k)} = ${L(right)}`)];
  }
  const p0 = bernoulliExactly(model, 0);
  if (event.k === 1) {
    return [scheme, step(`**Il contrario.** Il contrario di «almeno una volta» è «nessuna volta», cioè $k = 0$:`, `P(0) = \\left(${L(q)}\\right)^{${n}} = ${L(p0)}`), step(`**L'evento contrario.**`, `P = 1 - ${L(p0)} = ${L(right)}`)];
  }
  const p1 = bernoulliExactly(model, 1);
  return [
    scheme,
    step(`**Il contrario.** Il contrario di «almeno due volte» è «al più una volta»: nessun successo oppure uno solo.`),
    step(`**Nessuno e uno solo.**`, `P(0) = \\left(${L(q)}\\right)^{${n}} = ${L(p0)} \\qquad P(1) = ${term(1)} = ${L(p1)}`),
    step(`**L'evento contrario.**`, `P = 1 - ${L(p0)} - ${L(p1)} = ${L(right)}`),
  ];
}

function hintsOf(model: Model): readonly [string, string] {
  if (model.kind === "paths") {
    return model.bayes === null
      ? ["Disegna l'albero: quali strade portano all'evento?", "Moltiplica lungo ogni percorso, poi somma i percorsi che arrivano all'evento."]
      : ["Che cosa sai già, e che cosa chiedi? È il contrario di quello che dice l'albero.", "Il percorso che passa dalla strada chiesta, diviso la somma di tutti i percorsi che arrivano all'evento."];
  }
  if (model.event.kind === "exactly") return ["Le prove sono indipendenti e hanno la stessa probabilità di successo: che schema è?", "$\\binom{n}{k} p^k (1-p)^{n-k}$: il coefficiente conta in quali prove cadono i successi."];
  return model.event.k === 1
    ? ["Contare direttamente «almeno una volta» è lungo: qual è il contrario?", "Il contrario è «nessuna volta», con probabilità $(1-p)^n$."]
    : ["Qual è il contrario di «almeno due volte»?", "Il contrario è «al più una volta»: calcola $P(0)$ e $P(1)$ con lo schema di Bernoulli."];
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map((w) => ({ error: w.error, value: num(w.value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Tabella di frequenze: una popolazione grande quanto serve, contata per strada e per esito. */
function frequencyTable(paths: Paths): { size: number; byRoute: { all: number; hit: number }[] } {
  if (paths.setting === "factory") {
    // 10 · 200 pezzi (200 è multiplo di tutti i «1 su m»): ogni macchina ne fa un numero intero, e i difettosi sono interi.
    const size = 10 * 200;
    return { size, byRoute: paths.shares.map((s, i) => ({ all: (size * s) / 10, hit: (size * s) / 10 / (paths.defects[i] ?? 10) })) };
  }
  // 6 facce · per ogni faccia tutte le palline di ogni urna (prodotto dei totali, così ogni urna ha lo stesso peso per pallina).
  const totals = paths.urns.map(([r, b]) => r + b);
  const common = totals.reduce((p, t) => p * t, 1);
  return {
    size: 6 * common,
    byRoute: paths.split.map((m, i) => {
      const [red, blue] = paths.urns[i] ?? [1, 1];
      return { all: m * common, hit: (m * common * red) / (red + blue) };
    }),
  };
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  if (model.kind === "paths") {
    const { size, byRoute } = frequencyTable(model.paths);
    if (byRoute.some(({ all, hit }) => !Number.isInteger(all) || !Number.isInteger(hit))) return false;
    if (byRoute.reduce((s, { all }) => s + all, 0) !== size) return false;
    const hits = byRoute.reduce((s, { hit }) => s + hit, 0);
    return model.bayes === null ? answer.eq(R(hits, size)) : answer.eq(R(byRoute[model.bayes]?.hit ?? -1, hits));
  }
  // Tutte le 2^n sequenze, ognuna con la sua probabilità.
  const p = TRIALS[model.trial]?.p ?? R(1, 2);
  const q = R(1).sub(p);
  let total = R(0);
  for (let mask = 0; mask < 2 ** model.n; mask++) {
    let successes = 0;
    let prob = R(1);
    for (let i = 0; i < model.n; i++) {
      const s = (mask >> i) & 1;
      successes += s;
      prob = prob.mul(s ? p : q);
    }
    const ok = model.event.kind === "exactly" ? successes === model.event.k : successes >= model.event.k;
    if (ok) total = total.add(prob);
  }
  return answer.eq(total);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A07",
  lesson: "V1.M13.L07",
  title: "Probabilità totale, Bayes, Bernoulli",
  levels: [1, 2, 3],
  errors: ["STAT.PERCORSO_SOLO", "STAT.CASI_NON_EQUIPROBABILI", "STAT.CONDIZIONATA_SCAMBIATA", "STAT.BERNOULLI_COEFFICIENTE", "STAT.ORDINE_CONTA", "STAT.CONTRARIO", "STAT.EVENTI_NON_DISGIUNTI"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
