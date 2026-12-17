// V1.M13.A03.g1 — Combinazioni; scegliere tra disposizioni e combinazioni (risposta: un numero intero).
//
// Costruzione all'indietro: si sceglie prima il modello (gruppo senza ordine, ruoli diversi, squadra fatta
// di più gruppi, capitano più gruppo), poi i numeri e la situazione; la risposta è il conteggio.
//
// Livello 1: un gruppo di k elementi tra n (C(n, k)) oppure k ruoli diversi (D(n, k)), k = 2 o 3.
// Livello 2: gruppi e ruoli con numeri più grandi; una squadra di i elementi da un gruppo e j da un altro
//            (prodotto di due coefficienti binomiali).
// Livello 3: un capitano e altri k compagni senza ruolo (n · C(n − 1, k)); squadre da tre gruppi.
//
// Errori tipici, rifatti sui numeri:
//   STAT.ORDINE_CONTA     disposizioni al posto di combinazioni o viceversa (anche il capitano dimenticato
//                         o tutti i compagni con un ruolo);
//   STAT.RIPETIZIONE      n^k, come se uno stesso elemento si potesse scegliere più volte;
//   STAT.SCELTE_SOMMATE   le tappe sommate: n + (n − 1) + …, oppure i modi dei gruppi sommati.
//
// Verifica: i coefficienti binomiali dal triangolo di Tartaglia (solo somme, formula di Stifel), le
// disposizioni come n!/(n − k)!.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { bigFactorial, binomial, dispositions, latexOf, numberWrongs, pascalRow, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";

const CODE = "V1.M13.A03.g1";
type Rng_ = GeneratorContext["rng"];
const LIMIT = 1_000_000;

/** Gruppi senza ordine: il testo, dati n e k. `pairs`: solo k = 2. */
const GROUPS: readonly { readonly text: (n: number, k: number) => string; readonly pairs?: true; readonly cards?: true }[] = [
  { text: (n, k) => `In una classe di $${n}$ studenti si eleggono $${k}$ rappresentanti, tutti con lo stesso ruolo. In quanti modi si possono scegliere?` },
  { text: (n, k) => `Da un gruppo di $${n}$ persone si forma un comitato di $${k}$ persone, senza ruoli diversi. Quanti comitati diversi si possono formare?` },
  { text: (n, k) => `Una gelateria ha $${n}$ gusti. Quanti coni diversi con $${k}$ gusti, tutti diversi, si possono comporre? Due coni con gli stessi gusti sono lo stesso cono.` },
  { text: (n) => `In un torneo ci sono $${n}$ squadre, e ognuna gioca una sola partita contro ognuna delle altre. Quante partite si giocano in tutto?`, pairs: true },
  { text: (n) => `A una festa ci sono $${n}$ persone, e ognuna stringe la mano a ognuna delle altre una volta sola. Quante strette di mano ci sono in tutto?`, pairs: true },
  { text: (n, k) => `Da un mazzo di $${n}$ carte, tutte diverse, si prende una mano di $${k}$ carte (l'ordine in cui si ricevono non conta). Quante mani diverse ci sono?`, cards: true },
  { text: (n, k) => `Una biblioteca propone $${n}$ libri, e per l'estate se ne devono scegliere $${k}$ da leggere, senza un ordine. In quanti modi si possono scegliere?` },
];
/** Ruoli diversi: il testo, dati n e k (k da 2 a 3). */
const ROLES: readonly { readonly text: (n: number, k: number) => string }[] = [
  { text: (n, k) => `In un club di $${n}$ soci si eleggono ${k === 2 ? "un presidente e un vicepresidente" : "un presidente, un vicepresidente e un segretario"}, persone diverse. In quanti modi si possono scegliere?` },
  { text: (n, k) => `Tra $${n}$ concorrenti si assegnano ${k === 2 ? "il primo e il secondo premio" : "il primo, il secondo e il terzo premio"}, a persone diverse. In quanti modi si possono assegnare?` },
  { text: (n, k) => `In una squadra di $${n}$ giocatori si scelgono ${k === 2 ? "un capitano e un vicecapitano" : "un capitano, un vicecapitano e un rigorista"}, giocatori diversi. In quanti modi si possono scegliere?` },
  { text: (n, k) => `In una classe di $${n}$ studenti si scelgono ${k === 2 ? "il rappresentante e il suo vice" : "il rappresentante, il suo vice e il segretario"}, studenti diversi. In quanti modi si possono scegliere?` },
];
/** Squadre da due o tre gruppi: i nomi dei gruppi (plurale) e di che cosa si forma. */
const TEAMS: readonly { readonly groups: readonly (readonly [string, string])[]; readonly what: string }[] = [
  { groups: [["ragazzi", "ragazzo"], ["ragazze", "ragazza"], ["insegnanti", "insegnante"]], what: "una squadra" },
  { groups: [["docenti", "docente"], ["studenti", "studente"], ["genitori", "genitore"]], what: "una commissione" },
  { groups: [["antipasti", "antipasto"], ["primi", "primo"], ["dolci", "dolce"]], what: "un menù di degustazione" },
  { groups: [["romanzi", "romanzo"], ["libri di storia", "libro di storia"], ["libri di scienze", "libro di scienze"]], what: "una scelta di letture" },
  { groups: [["violinisti", "violinista"], ["flautisti", "flautista"], ["pianisti", "pianista"]], what: "un piccolo gruppo musicale" },
];
/** Il nome di un gruppo, al plurale o al singolare. */
const groupName = (team: (typeof TEAMS)[number], i: number, count: number): string => {
  const names = team.groups[i] ?? team.groups[0] ?? ["", ""];
  return count === 1 ? names[1] : names[0];
};

type Model =
  /** C(n, k): un gruppo senza ordine. */
  | { readonly kind: "group"; readonly context: number; readonly n: number; readonly k: number }
  /** D(n, k): ruoli diversi. */
  | { readonly kind: "roles"; readonly context: number; readonly n: number; readonly k: number }
  /** Prodotto di C(sizes[i], picks[i]): una squadra presa da due o tre gruppi. */
  | { readonly kind: "team"; readonly context: number; readonly sizes: readonly number[]; readonly picks: readonly number[] }
  /** n · C(n − 1, k): un capitano e altri k compagni, senza ruolo. */
  | { readonly kind: "captain"; readonly n: number; readonly k: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildGroup(rng: Rng_, kMax: number, nMin: number, nMax: number): Model {
  const context = rng.int(0, GROUPS.length - 1);
  const g = GROUPS[context]!;
  if (g.cards) return { kind: "group", context, n: rng.pick([20, 32, 40, 52] as const), k: rng.int(2, 3) };
  const k = g.pairs ? 2 : rng.int(2, kMax);
  return { kind: "group", context, n: rng.int(Math.max(nMin, k + 2), nMax), k };
}

function buildRoles(rng: Rng_, nMin: number, nMax: number): Model {
  return { kind: "roles", context: rng.int(0, ROLES.length - 1), n: rng.int(nMin, nMax), k: rng.int(2, 3) };
}

function buildTeam(rng: Rng_, groups: 2 | 3): Model {
  const sizes = Array.from({ length: groups }, () => rng.int(3, 9));
  const picks = sizes.map((s) => rng.int(1, Math.min(4, s - 1)));
  return { kind: "team", context: rng.int(0, TEAMS.length - 1), sizes, picks };
}

function buildLevel1(rng: Rng_): Model {
  return rng.pick(["group", "group", "roles"] as const) === "group" ? buildGroup(rng, 3, 4, 12) : buildRoles(rng, 4, 12);
}

function buildLevel2(rng: Rng_): Model {
  const form = rng.pick(["group", "roles", "team", "team"] as const);
  switch (form) {
    case "group":
      return buildGroup(rng, 5, 6, 16);
    case "roles":
      return buildRoles(rng, 8, 30);
    case "team":
      return buildTeam(rng, 2);
  }
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool()) return { kind: "captain", n: rng.int(6, 16), k: rng.int(2, 4) };
  return buildTeam(rng, rng.pick([2, 3, 3] as const));
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongCandidates(model);
    const values = [R(rightValue(model)), ...wrong.map((w) => w.value)];
    if (wrong.length >= (level === 1 ? 2 : 3) && withinLimits(values, LIMIT, 1)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const fallingSum = (n: number, k: number): number => Array.from({ length: k }, (_, i) => n - i).reduce((s, x) => s + x, 0);
const productOf = (xs: readonly number[]): number => xs.reduce((p, x) => p * x, 1);

function rightValue(model: Model): number {
  switch (model.kind) {
    case "group":
      return binomial(model.n, model.k);
    case "roles":
      return dispositions(model.n, model.k);
    case "team":
      return productOf(model.sizes.map((s, i) => binomial(s, model.picks[i] ?? 0)));
    case "captain":
      return model.n * binomial(model.n - 1, model.k);
  }
}

function wrongCandidates(model: Model): { error: ErrorCode; value: Rational }[] {
  const c: { error: ErrorCode; value: Rational | null }[] = [];
  switch (model.kind) {
    case "group":
      c.push({ error: "STAT.ORDINE_CONTA", value: R(dispositions(model.n, model.k)) });
      c.push({ error: "STAT.RIPETIZIONE", value: R(model.n ** model.k) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(fallingSum(model.n, model.k)) });
      break;
    case "roles":
      c.push({ error: "STAT.ORDINE_CONTA", value: R(binomial(model.n, model.k)) });
      c.push({ error: "STAT.RIPETIZIONE", value: R(model.n ** model.k) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(fallingSum(model.n, model.k)) });
      break;
    case "team": {
      const parts = model.sizes.map((s, i) => binomial(s, model.picks[i] ?? 0));
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(parts.reduce((s, x) => s + x, 0)) });
      c.push({ error: "STAT.ORDINE_CONTA", value: R(productOf(model.sizes.map((s, i) => dispositions(s, model.picks[i] ?? 0)))) });
      c.push({ error: "STAT.RIPETIZIONE", value: R(productOf(model.sizes.map((s, i) => s ** (model.picks[i] ?? 0)))) });
      break;
    }
    case "captain":
      c.push({ error: "STAT.ORDINE_CONTA", value: R(binomial(model.n, model.k + 1)) });
      c.push({ error: "STAT.ORDINE_CONTA", value: R(dispositions(model.n, model.k + 1)) });
      c.push({ error: "STAT.SCELTE_SOMMATE", value: R(model.n + binomial(model.n - 1, model.k)) });
      break;
  }
  return numberWrongs(R(rightValue(model)), c, false).map((w) => ({ error: w.error, value: rationalOf(w.value) ?? R(0) }));
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il numero.";

/** «$2$ ragazzi, $3$ ragazze e $1$ insegnante»: i pezzi di un elenco con la «e» finale. */
const andList = (parts: readonly string[]): string => (parts.length === 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} e ${parts[parts.length - 1]}`);

function promptOf(model: Model): string {
  switch (model.kind) {
    case "group":
      return `${(GROUPS[model.context] ?? GROUPS[0]!).text(model.n, model.k)} ${TAIL}`;
    case "roles":
      return `${(ROLES[model.context] ?? ROLES[0]!).text(model.n, model.k)} ${TAIL}`;
    case "team": {
      const team = TEAMS[model.context] ?? TEAMS[0]!;
      const have = andList(model.sizes.map((s, i) => `$${s}$ ${groupName(team, i, s)}`));
      const want = andList(model.picks.map((p, i) => `$${p}$ ${groupName(team, i, p)}`));
      return `Ci sono ${have}, tutti diversi tra loro. Si forma ${team.what} con ${want}, senza ruoli né ordine. In quanti modi si può fare? ${TAIL}`;
    }
    case "captain":
      return `In una squadra di $${model.n}$ giocatori si sceglie un capitano, e poi altri $${model.k}$ giocatori, senza ruoli tra loro, che giocano con lui la prima partita. In quanti modi si può fare la scelta? ${TAIL}`;
  }
}

const falling = (n: number, k: number): string => Array.from({ length: k }, (_, i) => n - i).join(" \\cdot ");
const binomLatex = (n: number, k: number): string => `\\binom{${n}}{${k}}`;
/** Il conto di un coefficiente binomiale a mano: k fattori da n in giù diviso k!. */
const binomCalc = (n: number, k: number): string => (k === 1 ? `${binomLatex(n, k)} = ${n}` : `${binomLatex(n, k)} = \\frac{${falling(n, k)}}{${k}!} = ${binomial(n, k)}`);

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  switch (model.kind) {
    case "group":
      return [
        step(`**L'ordine conta?** No: scambiando due elementi scelti si ottiene la stessa scelta. Gli elementi sono diversi e non si ripetono: sono combinazioni semplici di $${model.k}$ elementi tra $${model.n}$.`),
        step(`**Il conto.** $${model.k}$ fattori da $${model.n}$ in giù, diviso $${model.k}!$:`, binomCalc(model.n, model.k)),
      ];
    case "roles":
      return [
        step(`**L'ordine conta?** Sì: i ruoli sono diversi, e scambiando due persone la scelta cambia. Sono disposizioni semplici di $${model.k}$ elementi tra $${model.n}$.`),
        step(`**Il conto.**`, `D_{${model.n},${model.k}} = ${falling(model.n, model.k)} = ${latexOf(right)}`),
      ];
    case "team": {
      const team = TEAMS[model.context] ?? TEAMS[0]!;
      const parts = model.sizes.map((s, i) => ({ s, p: model.picks[i] ?? 0, name: groupName(team, i, 2) }));
      return [
        step(`**Le tappe.** Si sceglie da ogni gruppo, una tappa per gruppo. In ogni gruppo l'ordine non conta: sono combinazioni.`),
        ...parts.map(({ s, p, name }) => step(`**${name.charAt(0).toUpperCase()}${name.slice(1)}.** $${p}$ tra $${s}$:`, binomCalc(s, p))),
        step(`**Il principio fondamentale.** Le tappe sono successive: si moltiplica.`, `${parts.map(({ s, p }) => binomial(s, p)).join(" \\cdot ")} = ${latexOf(right)}`),
      ];
    }
    case "captain":
      return [
        step(`**Il capitano.** Ha un ruolo: si sceglie per primo, tra $${model.n}$ giocatori, in $${model.n}$ modi.`),
        step(`**Gli altri.** $${model.k}$ tra i $${model.n - 1}$ rimasti, senza ordine: combinazioni.`, binomCalc(model.n - 1, model.k)),
        step(`**Il principio fondamentale.** Il capitano **e** poi gli altri: si moltiplica.`, `${model.n} \\cdot ${binomial(model.n - 1, model.k)} = ${latexOf(right)}`),
      ];
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "group":
    case "roles":
      return ["Scambiando due elementi scelti, la scelta cambia?", model.kind === "group" ? "L'ordine non conta: sono combinazioni, $\\binom{n}{k}$." : "L'ordine conta: sono disposizioni, $D_{n,k}$."];
    case "team":
      return ["Dividi la scelta in tappe, una per gruppo. In ogni gruppo l'ordine conta?", "In ogni gruppo un coefficiente binomiale; poi moltiplica."];
    case "captain":
      return ["Il capitano ha un ruolo, gli altri no: conviene sceglierli in due tappe.", "Prima il capitano ($n$ modi), poi gli altri tra i rimasti con un coefficiente binomiale; poi moltiplica."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const wrong = wrongCandidates(model).map((w) => ({ error: w.error, value: num(w.value) }));
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = rationalOf(exercise.answer.correct);
  if (answer === null) return false;
  const tartaglia = (n: number, k: number): number => pascalRow(n)[k] ?? 0;
  let expected: number;
  switch (model.kind) {
    case "group":
      expected = tartaglia(model.n, model.k);
      break;
    case "roles":
      expected = Number(bigFactorial(model.n) / bigFactorial(model.n - model.k));
      break;
    case "team":
      expected = model.sizes.reduce((p, s, i) => p * tartaglia(s, model.picks[i] ?? 0), 1);
      break;
    case "captain":
      // Contando per gruppi: scelti k + 1 giocatori, il capitano è uno di loro.
      expected = tartaglia(model.n, model.k + 1) * (model.k + 1);
      break;
  }
  return answer.eq(expected);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A03",
  lesson: "V1.M13.L03",
  title: "Combinazioni",
  levels: [1, 2, 3],
  errors: ["STAT.ORDINE_CONTA", "STAT.RIPETIZIONE", "STAT.SCELTE_SOMMATE"],
  limits: { maxInteger: LIMIT, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
