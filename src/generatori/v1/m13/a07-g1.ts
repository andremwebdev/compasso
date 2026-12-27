// V1.M13.A07.g1 — Probabilità totale, formula di Bayes, schema di Bernoulli (risposta: una frazione).
//
// Costruzione all'indietro: si sceglie prima la partizione (macchine di una fabbrica, urne scelte con un
// dado) con le sue probabilità e le probabilità dell'evento su ogni strada, oppure lo schema di Bernoulli
// (n prove, probabilità di successo p); la risposta è il percorso, la somma dei percorsi o la formula.
//
// Livello 1: probabilità totale e formula di Bayes con due strade.
// Livello 2: esattamente k successi in n prove; almeno un successo; probabilità totale e Bayes con due strade.
// Livello 3: probabilità totale e Bayes con tre strade; almeno due successi in n prove.
// Livello 4 «TOL» (scelta multipla, risposta `choice`): la percentuale di un gruppo dalla media di tutti; la
//            seconda (o la terza) estrazione senza sapere che cosa è uscito prima, dove «non si può dire» è la
//            trappola; una pallina che passa da un'urna all'altra; un segnale che a volte sbaglia, e la
//            probabilità che abbia ragione; chi vince per primo due prove. In più, LOG.DATI_INSUFFICIENTI e
//            LOG.ALTRA_DOMANDA (la probabilità del segnale invece di quella chiesta).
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
// insuccessi con la loro probabilità. Al livello 4 si contano palline, persone e sequenze, e si prova ogni opzione.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { binomial, countSequences, dispositions, fracChain, latexOf, numberWrongs, R, rationalOf, rawFrac, withinLimits, type NumberCandidate } from "../../comuni/counting";
import { step } from "../../comuni/equations";
import type { TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, percentOption, plainOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { cap, il, numberIn } from "../../comuni/word-problems";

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
  // L'ultimo «1 −» dimenticato (fuori da wrongCandidates, che decide quali numeri vanno bene: D04-04).
  const complementLeft: NumberCandidate = model.kind === "bernoulli" && model.event.kind === "atLeast"
    ? {
        error: "STAT.CONTRARIO",
        value: R(1).sub(rightValue(model)),
        note: `Questa è la probabilità dell'evento **contrario**, «${model.event.k === 1 ? "nemmeno una volta" : "nessuna volta o una sola"}». Il conto è giusto, manca l'ultimo passaggio: $1$ meno questo numero.`,
      }
    : null;
  const wrong = numberWrongs(rightValue(model), [complementLeft, ...wrongCandidates(model)], true, 6);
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
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Il p% fa A, con percentuale a; in tutto è t%. Quanto vale per B? (percentuali; a e t in decimi) */
  | { readonly kind: "inverse"; readonly ctx: number; readonly p: number; readonly a: number; readonly t: number }
  /** Senza reinserimento: `skipped` estratte e messe da parte senza guardarle, poi un'altra. */
  | { readonly kind: "unseen"; readonly ctx: number; readonly red: number; readonly blue: number; readonly skipped: 1 | 2; readonly tilt: 0 | 1 }
  /** Una pallina passa dalla prima urna alla seconda senza guardarla, poi si estrae dalla seconda. */
  | { readonly kind: "transfer"; readonly first: readonly [number, number]; readonly second: readonly [number, number]; readonly tilt: 0 | 1 }
  /** Il p% ha una proprietà; il segnale scatta per l's% di loro e per l'f% degli altri. */
  | { readonly kind: "signal"; readonly ctx: number; readonly p: number; readonly s: number; readonly f: number }
  /** Vince chi arriva per primo a due vittorie; A vince ogni prova con probabilità p%. */
  | { readonly kind: "series"; readonly ctx: number; readonly p: number };

const MIXTURES: readonly { readonly text: (p: number, a: Rational, t: Rational) => string; readonly names: readonly [string, string]; readonly small: boolean }[] = [
  { small: true, names: ["i pezzi difettosi di A", "i pezzi di B"], text: (p, a, t) => `Una fabbrica ha due macchine. La macchina A produce ${il(p)} dei pezzi, ed è difettoso ${il(a)} dei suoi; gli altri pezzi li produce la macchina B. In tutto è difettoso ${il(t)} dei pezzi. La percentuale di pezzi difettosi tra quelli di B è:` },
  { small: true, names: ["le consegne in ritardo del corriere A", "le consegne di B"], text: (p, a, t) => `Una ditta affida ${il(p)} dei pacchi al corriere A, che ne consegna in ritardo ${il(a)}, e gli altri al corriere B. In tutto arriva in ritardo ${il(t)} dei pacchi. La percentuale di ritardi tra i pacchi di B è:` },
  { small: false, names: ["i promossi tra chi ha seguito il corso", "chi non l'ha seguito"], text: (p, a, t) => `${cap(il(p))} degli iscritti a un esame ha seguito un corso, e tra loro è promosso ${il(a)}. In tutto è promosso ${il(t)} degli iscritti. La percentuale di promossi tra chi non ha seguito il corso è:` },
  { small: false, names: ["gli studenti del primo anno con un computer", "gli altri studenti"], text: (p, a, t) => `In una scuola ${il(p)} degli studenti è del primo anno, e tra loro ha un computer ${il(a)}. In tutta la scuola ha un computer ${il(t)} degli studenti. La percentuale di chi ha un computer tra gli altri studenti è:` },
];

const HIDDEN_DRAWS: readonly { readonly text: (red: number, blue: number, skipped: 1 | 2) => string; readonly red: string; readonly it: string }[] = [
  { red: "rossa", it: "la pallina", text: (red, blue, skipped) => `Un'urna contiene $${red}$ palline rosse e $${blue}$ blu. ${skipped === 1 ? "Se ne estrae una e, senza guardarla, la si mette da parte" : "Se ne estraggono due e, senza guardarle, si mettono da parte"}. Poi se ne estrae un'altra. La probabilità che quest'ultima sia rossa è:` },
  { red: "al limone", it: "la caramella", text: (red, blue, skipped) => `Un sacchetto contiene $${red}$ caramelle al limone e $${blue}$ alla menta. ${skipped === 1 ? "Un bambino ne prende una a caso e la mangia" : "Un bambino ne prende due a caso e le mangia"}, senza dire di che gusto ${skipped === 1 ? "era" : "erano"}. Poi se ne prende un'altra a caso. La probabilità che sia al limone è:` },
  { red: "vincente", it: "il biglietto", text: (red, blue, skipped) => `In una lotteria ci sono $${red + blue}$ biglietti, di cui $${red}$ vincenti. ${skipped === 1 ? "Una persona ne compra uno a caso" : "Una persona ne compra due a caso"} e non dice se ha vinto. Poi ne compra uno Marta. La probabilità che il biglietto di Marta sia vincente è:` },
];

const SIGNALS: readonly { readonly text: (p: number, s: number, f: number) => string; readonly first: string; readonly others: string; readonly flagged: string; readonly lo: number; readonly hi: number }[] = [
  { lo: 5, hi: 40, first: "difettosi", others: "buoni", flagged: "segnalati", text: (p, s, f) => `${cap(il(p))} dei pezzi prodotti è difettoso. Un controllo segnala ${il(s)} dei pezzi difettosi, ma per errore anche ${il(f)} di quelli buoni. Un pezzo è stato segnalato. La probabilità che sia davvero difettoso è:` },
  { lo: 5, hi: 50, first: "di spam", others: "normali", flagged: "bloccati", text: (p, s, f) => `${cap(il(p))} dei messaggi che arrivano è spam. Un filtro blocca ${il(s)} dei messaggi di spam, ma per errore anche ${il(f)} di quelli normali. Un messaggio è stato bloccato. La probabilità che sia davvero spam è:` },
  { lo: 5, hi: 40, first: "con un guasto", others: "senza guasto", flagged: "con la spia accesa", text: (p, s, f) => `${cap(il(p))} delle auto controllate ha un guasto. La spia si accende ${su(s)} delle auto con un guasto, ma per errore anche ${su(f)} delle altre. In un'auto la spia è accesa. La probabilità che ci sia davvero un guasto è:` },
];

const SERIES: readonly { readonly text: (p: Rational) => string; readonly unit: string }[] = [
  { unit: "set", text: (p) => `Anna e Bruno giocano a tennis: vince la partita chi vince per primo due set. Anna vince ogni set con probabilità $${plainOption(p).key}$, indipendentemente dagli altri. La probabilità che Anna vinca la partita è:` },
  { unit: "gare", text: (p) => `Due squadre, A e B, si sfidano finché una delle due ha vinto due gare; non ci sono pareggi. A vince ogni gara con probabilità $${plainOption(p).key}$, indipendentemente dalle altre. La probabilità che A vinca la sfida è:` },
  { unit: "turni", text: (p) => `In un gioco vince chi conquista per primo due turni; ogni turno ha un vincitore. Sara vince ogni turno con probabilità $${plainOption(p).key}$, indipendentemente dagli altri. La probabilità che Sara vinca il gioco è:` },
];

/** «sull'$8\\%$», «sul $20\\%$». */
function su(value: number): string {
  return il(value).replace(/^il /, "sul ").replace(/^l'/, "sull'");
}

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel | null {
  const tilt = rng.pick([0, 1] as const);
  switch (kind) {
    case "inverse": {
      const ctx = rng.int(0, MIXTURES.length - 1);
      const { small } = MIXTURES[ctx] as (typeof MIXTURES)[number];
      const p = rng.pick([20, 25, 30, 40, 60, 70, 75, 80] as const);
      // In decimi di punto percentuale: le due percentuali si scelgono, quella di tutti viene di conseguenza.
      const [a, b] = small ? [10 * rng.int(1, 8), 5 * rng.int(2, 24)] : [50 * rng.int(6, 18), 50 * rng.int(4, 18)];
      const t = (p * a + (100 - p) * b) / 100;
      return a !== b && Number.isInteger(t) && (small || t % 10 === 0) ? { kind, ctx, p, a, t } : null;
    }
    case "unseen": {
      const [red, blue] = [rng.int(3, 9), rng.int(3, 12)];
      return red === blue ? null : { kind, ctx: rng.int(0, HIDDEN_DRAWS.length - 1), red, blue, skipped: rng.pick([1, 1, 2] as const), tilt };
    }
    case "transfer": {
      const urn = (): readonly [number, number] => [rng.int(1, 6), rng.int(1, 6)];
      return { kind, first: urn(), second: urn(), tilt };
    }
    case "signal": {
      const ctx = rng.int(0, SIGNALS.length - 1);
      const { lo, hi } = SIGNALS[ctx] as (typeof SIGNALS)[number];
      const model = { kind, ctx, p: 5 * rng.int(lo / 5, hi / 5), s: 5 * rng.int(12, 19), f: rng.pick([1, 2, 4, 5, 6, 8, 10, 15, 20, 30] as const) };
      const right = tolRight(model).mul(100);
      return right.isInteger() && right.cmp(model.s) !== 0 ? model : null;
    }
    case "series":
      return { kind, ctx: rng.int(0, SERIES.length - 1), p: 10 * rng.intExcept(2, 9, [5]) };
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["inverse", "inverse", "unseen", "unseen", "transfer", "transfer", "signal", "signal", "signal", "series"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

function tolRight(m: TolModel): Rational {
  switch (m.kind) {
    case "inverse":
      return R(100 * m.t - m.p * m.a, 10 * (100 - m.p));
    case "unseen":
      return R(m.red, m.red + m.blue);
    case "transfer": {
      const [[r1, b1], [r2, b2]] = [m.first, m.second];
      return R(r1 * (r2 + 1) + b1 * r2, (r1 + b1) * (r2 + b2 + 1));
    }
    case "signal":
      return R(m.p * m.s, m.p * m.s + (100 - m.p) * m.f);
    case "series": {
      const p = R(m.p, 100);
      return p.pow(2).mul(R(3).sub(p.mul(2)));
    }
  }
}

/** Una probabilità sbagliata come frazione: fuori da (0; 1) non è un'opzione credibile. */
const fractionText = (value: Rational): string => `$${latexOf(value).replace(/\\frac/g, "\\dfrac")}$`;
const fraction = (value: Rational, error: ErrorCode): TolSlip => (value.sign() > 0 && value.cmp(1) < 0 ? { text: fractionText(value), key: value.toString(), error } : null);
/** Una percentuale sbagliata: solo con al più una cifra decimale, e tra 0 e 100. */
const share = (value: Rational, error: ErrorCode): TolSlip => (value.sign() > 0 && value.cmp(100) < 0 && value.mul(10).isInteger() ? { ...percentOption(value), error } : null);
const decimalChance = (value: Rational, error: ErrorCode): TolSlip => (value.sign() > 0 && value.cmp(1) < 0 ? { ...plainOption(value), error } : null);

const ONE_PATH: ErrorCode = "STAT.PERCORSO_SOLO";
const NOT_EQUAL: ErrorCode = "STAT.CASI_NON_EQUIPROBABILI";

function inversePlan(m: Extract<TolModel, { kind: "inverse" }>): TolPlan {
  const c = MIXTURES[m.ctx] as (typeof MIXTURES)[number];
  const [a, t] = [R(m.a, 10), R(m.t, 10)];
  const other = 100 - m.p;
  const right = tolRight(m);
  const pathA = a.mul(m.p).div(100);
  const pathB = t.sub(pathA);
  const n = (r: Rational | number): string => plainOption(r).key;
  return {
    prompt: c.text(m.p, a, t),
    correct: percentOption(right),
    slips: [
      // I due gruppi come se fossero grandi uguale: (a + x)/2 = t.
      share(t.mul(2).sub(a), NOT_EQUAL),
      // Il percorso di B, non diviso per quanti sono; il percorso di A dimenticato.
      share(pathB, ONE_PATH),
      share(t.mul(100).div(other), ONE_PATH),
      // Le due strade scambiate.
      share(t.mul(100).sub(a.mul(other)).div(m.p), NOT_EQUAL),
      share(pathA, ONE_PATH),
      share(R(100).sub(a), "STAT.CONTRARIO"),
    ],
    steps: [
      `**Passo 1. Scegli un numero comodo.** Su $1000$ in tutto, $${10 * m.p}$ sono del primo gruppo e $${10 * other}$ del secondo.`,
      `**Passo 2. Quello che si sa.** In tutto i casi sono $${n(t.mul(10))}$ (${il(t)} di $1000$); nel primo gruppo, ${c.names[0]} sono $${n(pathA.mul(10))}$ (${il(a)} di $${10 * m.p}$).`,
      `**Passo 3. Il secondo gruppo.** La differenza: $${n(t.mul(10))} - ${n(pathA.mul(10))} = ${n(pathB.mul(10))}$ su $${10 * other}$.`,
      `**Passo 4. In percentuale.** Si divide per il secondo gruppo (${c.names[1]}), $${10 * other}$, non per tutti i $1000$: $\\dfrac{${n(pathB.mul(10))}}{${10 * other}} \\cdot 100 = ${n(right)}$, cioè ${il(right)}.`,
    ],
    hints: ["La percentuale di tutti è la media delle due percentuali, ma i due gruppi pesano uguale?", "Immagina $1000$ casi in tutto: quanti appartengono a ciascun gruppo, e quanti hanno la proprietà?"],
  };
}

function unseenPlan(m: Extract<TolModel, { kind: "unseen" }>): TolPlan {
  const { red, blue, skipped, tilt } = m;
  const c = HIDDEN_DRAWS[m.ctx] as (typeof HIDDEN_DRAWS)[number];
  const n = red + blue;
  const right = R(red, n);
  const left = n - skipped;
  const missing: TolSlip = { text: `non si può dire: dipende da che cosa è uscito prima`, key: "dati insufficienti", error: "LOG.DATI_INSUFFICIENTI", rare: true };
  return {
    prompt: c.text(red, blue, skipped),
    correct: { text: fractionText(right), key: right.toString() },
    slips: [
      tilt === 1 && skipped === 1 ? null : missing,
      // Una strada sola: la prima era di quel tipo, oppure non lo era.
      tilt === 0 ? fraction(R(red - 1, left), ONE_PATH) : null,
      fraction(R(red, left), ONE_PATH),
      skipped === 1 ? fraction(R(2 * red - 1, 2 * left), NOT_EQUAL) : fraction(R(red - 2, left), ONE_PATH),
      fraction(R(red * (red - 1), n * (n - 1)), ONE_PATH),
      fraction(R(red - 1, left), ONE_PATH),
    ],
    steps:
      skipped === 1
        ? [
            `**Passo 1. Le due strade.** Di quello che è uscito prima non si sa niente, quindi si contano tutte e due le possibilità: era ${c.red}, con probabilità $\\frac{${red}}{${n}}$, o non lo era, con probabilità $\\frac{${blue}}{${n}}$.`,
            `**Passo 2. I percorsi.** Se lo era restano $${red - 1}$ su $${left}$, se non lo era $${red}$ su $${left}$: $\\frac{${red}}{${n}} \\cdot \\frac{${red - 1}}{${left}} + \\frac{${blue}}{${n}} \\cdot \\frac{${red}}{${left}}$.`,
            `**Passo 3. La somma.** $${rawFrac(red * (red - 1) + blue * red, n * left)} = ${latexOf(right)}$.`,
            `**Perché.** È la stessa probabilità della prima estrazione: senza sapere che cosa è uscito, ogni posto della fila vale quanto gli altri.`,
          ]
        : [
            `**Passo 1. Metti tutto in fila.** Estrarre una alla volta è come mettere tutto in fila a caso: in totale $${n}$ posti. Quello che è uscito nei primi due posti non si sa: la domanda riguarda solo il terzo posto.`,
            `**Passo 2. Il terzo posto.** Tutti hanno la stessa probabilità di trovarsi lì; in totale sono $${n}$, e $${red}$ vanno bene: $${fracChain(red, n)}$.`,
            `**Controllo.** Con l'albero, sommando i percorsi per zero, uno o due già usciti, si ottiene lo stesso numero.`,
          ],
    hints: ["Se non sai che cosa è uscito prima, quali strade devi considerare?", "Fai l'albero con le due possibilità per la prima estrazione, oppure immagina di mettere tutto in fila a caso."],
  };
}

function transferPlan(m: Extract<TolModel, { kind: "transfer" }>): TolPlan {
  const [[r1, b1], [r2, b2]] = [m.first, m.second];
  const [n1, n2] = [r1 + b1, r2 + b2 + 1];
  const right = tolRight(m);
  const [ifRed, ifBlue] = [R(r2 + 1, n2), R(r2, n2)];
  const [viaRed, viaBlue] = [R(r1, n1).mul(ifRed), R(b1, n1).mul(ifBlue)];
  return {
    prompt: `L'urna $U_1$ contiene ${urnText(m.first)}, l'urna $U_2$ ${urnText(m.second)}. Si prende a caso una pallina da $U_1$ e, senza guardarla, la si mette in $U_2$. Poi si estrae una pallina da $U_2$. La probabilità che sia rossa è:`,
    correct: { text: fractionText(right), key: right.toString() },
    slips: [
      // Le due strade come se fossero ugualmente probabili; una strada sola.
      fraction(ifRed.add(ifBlue).div(2), NOT_EQUAL),
      m.tilt === 0 ? fraction(viaRed, ONE_PATH) : fraction(ifRed, ONE_PATH),
      m.tilt === 0 ? fraction(ifBlue, ONE_PATH) : fraction(viaBlue, ONE_PATH),
      fraction(R(r2, r2 + b2), ONE_PATH),
      fraction(R(r1 + r2, n1 + n2 - 1), NOT_EQUAL),
      fraction(ifRed, ONE_PATH),
      fraction(viaBlue, ONE_PATH),
    ],
    steps: [
      `**Passo 1. Le due strade.** La pallina spostata è rossa con probabilità $${fracChain(r1, n1)}$, blu con probabilità $${fracChain(b1, n1)}$.`,
      `**Passo 2. La seconda urna.** Ora ha $${n2}$ palline. Numero di rosse: $${r2 + 1}$ se è arrivata una rossa, $${r2}$ se è arrivata una blu.`,
      `**Passo 3. I percorsi.** $${rawFrac(r1, n1)} \\cdot ${rawFrac(r2 + 1, n2)} = ${rawFrac(r1 * (r2 + 1), n1 * n2)}$ e $${rawFrac(b1, n1)} \\cdot ${rawFrac(r2, n2)} = ${rawFrac(b1 * r2, n1 * n2)}$.`,
      `**Passo 4. La somma.** $${fracChain(r1 * (r2 + 1) + b1 * r2, n1 * n2)}$.`,
    ],
    hints: ["Che cosa può essere successo al primo passaggio, e con quali probabilità?", "Per ogni colore della pallina spostata scrivi quante palline ci sono ora nella seconda urna, poi somma i due percorsi."],
  };
}

function signalPlan(m: Extract<TolModel, { kind: "signal" }>): TolPlan {
  const { p, s, f } = m;
  const c = SIGNALS[m.ctx] as (typeof SIGNALS)[number];
  const [hit, miss] = [p * s, (100 - p) * f];
  const right = tolRight(m).mul(100);
  return {
    prompt: c.text(p, s, f),
    correct: percentOption(right),
    slips: [
      share(R(s), "STAT.CONDIZIONATA_SCAMBIATA"),
      // Il percorso non diviso per la somma dei percorsi; la somma dei percorsi stessa.
      share(R(hit, 100), ONE_PATH),
      share(R(100 * s, s + f), NOT_EQUAL),
      share(R(100 - f), "STAT.CONDIZIONATA_SCAMBIATA"),
      share(R(hit + miss, 100), "LOG.ALTRA_DOMANDA"),
      share(R(p), "LOG.ALTRA_DOMANDA"),
    ],
    steps: [
      `**Passo 1. Scegli un numero comodo.** Su $10\\,000$ in tutto, $${100 * p}$ sono ${c.first} e $${100 * (100 - p)}$ ${c.others}.`,
      `**Passo 2. Quelli ${c.flagged}.** Tra i primi ${il(s)} di $${100 * p}$, cioè $${hit}$; tra gli altri ${il(f)} di $${100 * (100 - p)}$, cioè $${miss}$. In tutto $${hit} + ${miss} = ${hit + miss}$.`,
      `**Passo 3. La domanda.** Si sa già che è uno di questi $${hit + miss}$: $\\dfrac{${hit}}{${hit + miss}} = ${plainOption(right.div(100)).key}$, cioè ${il(right)}.`,
      `**Attenzione.** ${cap(il(s))} risponde alla domanda al contrario: quanti sono ${c.flagged}, tra quelli ${c.first}.`,
    ],
    hints: ["Si conosce già il risultato del segnale: rispetto a quale gruppo va calcolata la probabilità?", "Immagina $10\\,000$ casi e conta quanti danno il segnale, giusti e per errore."],
  };
}

function seriesPlan(m: Extract<TolModel, { kind: "series" }>): TolPlan {
  const c = SERIES[m.ctx] as (typeof SERIES)[number];
  const p = R(m.p, 100);
  const q = R(1).sub(p);
  const two = p.pow(2);
  const long = two.mul(q);
  const right = tolRight(m);
  const n = (r: Rational): string => plainOption(r).key;
  return {
    prompt: c.text(p),
    correct: plainOption(right),
    slips: [
      decimalChance(two, ONE_PATH),
      // La vittoria in tre: un ordine solo, o tutti e tre gli ordini come se il terzo potesse essere perso.
      decimalChance(two.add(long), "STAT.BERNOULLI_COEFFICIENTE"),
      decimalChance(two.add(long.mul(3)), "STAT.BERNOULLI_COEFFICIENTE"),
      decimalChance(p, NOT_EQUAL),
      decimalChance(long.mul(2), ONE_PATH),
    ],
    steps: [
      `**Passo 1. Come si può vincere.** In due ${c.unit}, oppure in tre con una sconfitta in uno dei primi due: l'ultimo è per forza vinto, altrimenti la sfida sarebbe finita prima o persa.`,
      `**Passo 2. In due.** $${n(p)}^2 = ${n(two)}$.`,
      `**Passo 3. In tre.** La sconfitta può essere al primo o al secondo posto: $2$ percorsi, non $3$. $2 \\cdot ${n(p)}^2 \\cdot ${n(q)} = ${n(long.mul(2))}$.`,
      `**Passo 4. La somma.** $${n(two)} + ${n(long.mul(2))} = ${n(right)}$.`,
    ],
    hints: ["In quanti modi diversi può andare la sfida, se alla fine vince chi interessa?", "Elenca le sequenze di vittorie e sconfitte che finiscono con la seconda vittoria, poi somma le loro probabilità."],
  };
}

function tolPlan(m: TolModel): TolPlan {
  switch (m.kind) {
    case "inverse":
      return inversePlan(m);
    case "unseen":
      return unseenPlan(m);
    case "transfer":
      return transferPlan(m);
    case "signal":
      return signalPlan(m);
    case "series":
      return seriesPlan(m);
  }
}

/** La probabilità rifatta contando: palline una per una, popolazioni intere, sequenze elencate. */
function countTol(m: Exclude<TolModel, { kind: "inverse" }>): Rational {
  switch (m.kind) {
    case "unseen": {
      // Le palline sono numerate: 0, …, red − 1 le rosse. Tutte le estrazioni ordinate.
      const n = m.red + m.blue;
      const length = m.skipped + 1;
      return R(countSequences(n, length, (xs) => (xs[length - 1] ?? n) < m.red), countSequences(n, length, () => true));
    }
    case "transfer": {
      let [hits, all] = [0, 0];
      const urn = ([red, blue]: readonly [number, number]): boolean[] => [...Array<boolean>(red).fill(true), ...Array<boolean>(blue).fill(false)];
      for (const moved of urn(m.first)) {
        for (const drawn of [...urn(m.second), moved]) {
          all++;
          if (drawn) hits++;
        }
      }
      return R(hits, all);
    }
    case "signal": {
      const crowd = 10_000;
      const first = (crowd * m.p) / 100;
      const [right, wrong] = [(first * m.s) / 100, ((crowd - first) * m.f) / 100];
      return R(100 * right, right + wrong);
    }
    case "series": {
      // Tre prove sempre giocate, anche la terza inutile: vince chi ne ha almeno due. In decimi: 10³ casi.
      const wins = m.p / 10;
      let hits = 0;
      for (let code = 0; code < 1000; code++) if ([code % 10, Math.floor(code / 10) % 10, Math.floor(code / 100)].filter((x) => x < wins).length >= 2) hits++;
      return R(hits, 1000);
    }
  }
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => {
    const value = numberIn(option);
    if (value === null) return false;
    // Rimesso insieme il totale con l'opzione al posto di B, deve tornare la percentuale del testo.
    if (m.kind === "inverse") return R(m.a, 10).mul(m.p).add(value.mul(100 - m.p)).div(100).eq(R(m.t, 10));
    return value.eq(countTol(m));
  });
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A07",
  lesson: "V1.M13.L07",
  title: "Probabilità totale, Bayes, Bernoulli",
  levels: [1, 2, 3, 4],
  errors: ["STAT.PERCORSO_SOLO", "STAT.CASI_NON_EQUIPROBABILI", "STAT.CONDIZIONATA_SCAMBIATA", "STAT.BERNOULLI_COEFFICIENTE", "STAT.ORDINE_CONTA", "STAT.CONTRARIO", "STAT.EVENTI_NON_DISGIUNTI", "LOG.DATI_INSUFFICIENTI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: MAX_INT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
