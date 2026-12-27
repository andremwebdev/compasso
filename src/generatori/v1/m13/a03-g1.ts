// V1.M13.A03.g1 — Combinazioni; scegliere tra disposizioni e combinazioni (risposta: un numero intero).
//
// Costruzione all'indietro: si sceglie prima il modello (gruppo senza ordine, ruoli diversi, squadra fatta
// di più gruppi, capitano più gruppo), poi i numeri e la situazione; la risposta è il conteggio.
//
// Livello 1: un gruppo di k elementi tra n (C(n, k)) oppure k ruoli diversi (D(n, k)), k = 2 o 3.
// Livello 2: gruppi e ruoli con numeri più grandi; una squadra di i elementi da un gruppo e j da un altro
//            (prodotto di due coefficienti binomiali).
// Livello 3: un capitano e altri k compagni senza ruolo (n · C(n − 1, k)); squadre da tre gruppi.
// Livello 4 «TOL» (scelta multipla, risposta `choice`): strette di mano tra coppie, due ruoli diversi più k senza
//            ruolo, due persone che non possono stare insieme, triangoli con i vertici su due rette parallele,
//            bandierine e posti mai vicini. Oltre agli errori qui sotto: LOG.ALTRA_DOMANDA (il vincolo
//            dimenticato, o contate le scelte vietate), STAT.CONTRARIO («non tutti e due» letto «nessuno dei
//            due»; «mai due vicini» come contrario di «tutti vicini»), LOG.INCLUSIONE_ESCLUSIONE.
//
// Errori tipici, rifatti sui numeri:
//   STAT.ORDINE_CONTA     disposizioni al posto di combinazioni o viceversa (anche il capitano dimenticato
//                         o tutti i compagni con un ruolo);
//   STAT.RIPETIZIONE      n^k, come se uno stesso elemento si potesse scegliere più volte;
//   STAT.SCELTE_SOMMATE   le tappe sommate: n + (n − 1) + …, oppure i modi dei gruppi sommati.
//
// Verifica: i coefficienti binomiali dal triangolo di Tartaglia (solo somme, formula di Stifel), le
// disposizioni come n!/(n − k)!. Al livello 4 i gruppi si elencano uno per uno e si contano quelli ammessi.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { num } from "../../../motore/expr";
import type { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { bigFactorial, binomial, countSubsets, dispositions, latexOf, numberWrongs, pascalRow, R, rationalOf, withinLimits } from "../../comuni/counting";
import { step } from "../../comuni/equations";
import type { TolSlip } from "../../comuni/tol";
import { drawPlanned, onlyCorrectHolds, plainOption, planDraft, type TolPlan } from "../../comuni/tol-plan";
import { noted } from "../../comuni/wrong";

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
  if (exercise.level === 4) return checkTol(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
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

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** c coppie: ognuno stringe la mano a tutti tranne che al suo compagno. */
  | { readonly kind: "couples"; readonly ctx: number; readonly c: number; readonly tilt: 0 | 1 }
  /** Due ruoli diversi e poi k senza ruolo, tra n persone. */
  | { readonly kind: "board"; readonly ctx: number; readonly n: number; readonly k: number; readonly tilt: 0 | 1 }
  /** k tra n, con due persone che non possono stare insieme. */
  | { readonly kind: "apart"; readonly ctx: number; readonly n: number; readonly k: number; readonly tilt: 0 | 1 | 2 }
  /** Triangoli con i vertici tra a punti di una retta e b di una retta parallela. */
  | { readonly kind: "triangles"; readonly a: number; readonly b: number; readonly tilt: 0 | 1 }
  /** k oggetti uguali di un tipo e b dell'altro in fila, mai due dei k vicini. */
  | { readonly kind: "spaced"; readonly ctx: number; readonly k: number; readonly b: number; readonly tilt: 0 | 1 };

const COUPLES: readonly { readonly text: (c: number) => string; readonly act: string; readonly pair: string }[] = [
  { act: "strette di mano", pair: "coppia", text: (c) => `A una festa ci sono $${c}$ coppie. Ognuno stringe la mano una volta a tutti gli altri, tranne che alla persona con cui è venuto. Le strette di mano sono in tutto:` },
  { act: "brindisi", pair: "coppia", text: (c) => `A una cena ci sono $${c}$ coppie. Ognuno fa un brindisi con ciascuno degli altri, tranne che con la persona con cui è venuto. I brindisi (sempre in due) sono in tutto:` },
  { act: "partite", pair: "squadra", text: (c) => `A un torneo di scacchi partecipano $${c}$ squadre di $2$ giocatori. Ognuno gioca una partita contro tutti gli altri, tranne che contro il suo compagno di squadra. Le partite sono in tutto:` },
];

const BOARDS: readonly { readonly text: (n: number, k: number) => string; readonly roles: string; readonly others: string }[] = [
  { roles: "Il presidente e il segretario", others: "consiglieri", text: (n, k) => `In un club di $${n}$ soci si eleggono un presidente, un segretario e $${k}$ consiglieri, tutti diversi; i consiglieri hanno lo stesso ruolo. I modi possibili sono:` },
  { roles: "Il capitano e il suo vice", others: "giocatori", text: (n, k) => `Da un gruppo di $${n}$ giocatori si scelgono un capitano, un vicecapitano e altri $${k}$ giocatori senza ruolo, tutti diversi. I modi possibili sono:` },
  { roles: "Il primo e il secondo premio", others: "vincitori dei premi uguali", text: (n, k) => `Tra $${n}$ concorrenti si assegnano il primo premio, il secondo premio e $${k}$ premi di consolazione uguali, a persone tutte diverse. I modi possibili sono:` },
];

const RIVALS: readonly { readonly text: (n: number, k: number) => string; readonly names: readonly [string, string]; readonly all: string }[] = [
  { names: ["Anna", "Bruno"], all: "gruppi", text: (n, k) => `Tra $${n}$ persone se ne scelgono $${k}$ per un gruppo di lavoro, senza ruoli. Tra le $${n}$ ci sono Anna e Bruno, che non possono farne parte insieme. I gruppi possibili sono:` },
  { names: ["Carla", "Dario"], all: "squadre", text: (n, k) => `Una squadra di $${k}$ giocatori si sceglie in un gruppo di $${n}$, senza ruoli. Del gruppo fanno parte Carla e Dario, che non vogliono giocare insieme. Le squadre possibili sono:` },
  { names: ["il primo", "il secondo"], all: "scelte", text: (n, k) => `Uno studente sceglie $${k}$ corsi tra $${n}$. Due dei corsi hanno lo stesso orario e non si possono seguire tutti e due. Le scelte possibili sono:` },
  { names: ["il cocco", "il limone"], all: "macedonie", text: (n, k) => `Per una macedonia si scelgono $${k}$ frutti diversi da un elenco di $${n}$. Dell'elenco fanno parte cocco e limone, che non si possono usare insieme. Le macedonie possibili sono:` },
];

const SPACED: readonly { readonly text: (k: number, b: number) => string; readonly few: string; readonly many: string }[] = [
  { few: "bandierine rosse", many: "bandierine blu", text: (k, b) => `Si appendono in fila $${k}$ bandierine rosse e $${b}$ blu; quelle dello stesso colore sono uguali. Le file in cui non ci sono mai due rosse vicine sono:` },
  { few: "sedie occupate", many: "sedie vuote", text: (k, b) => `In una fila di $${k + b}$ sedie se ne devono occupare $${k}$, senza che due sedie occupate siano vicine. I modi di scegliere le $${k}$ sedie sono:` },
  { few: "lampioni spenti", many: "lampioni accesi", text: (k, b) => `In una via ci sono $${k + b}$ lampioni in fila. Per risparmiare se ne spengono $${k}$, ma mai due vicini. I modi di scegliere quali spegnere sono:` },
];

function drawTol(kind: TolModel["kind"], rng: Rng_): TolModel | null {
  const tilt = rng.pick([0, 1] as const);
  switch (kind) {
    case "couples":
      return { kind, ctx: rng.int(0, COUPLES.length - 1), c: rng.int(3, 12), tilt };
    case "board":
      return { kind, ctx: rng.int(0, BOARDS.length - 1), n: rng.int(6, 10), k: rng.int(2, 4), tilt };
    case "apart": {
      const n = rng.int(6, 11);
      return { kind, ctx: rng.int(0, RIVALS.length - 1), n, k: rng.int(3, Math.min(5, n - 3)), tilt: rng.pick([0, 1, 2] as const) };
    }
    case "triangles":
      return { kind, a: rng.int(3, 8), b: rng.int(2, 7), tilt };
    case "spaced": {
      const k = rng.int(3, 4);
      return { kind, ctx: rng.int(0, SPACED.length - 1), k, b: rng.int(k, 8), tilt };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["couples", "board", "board", "apart", "apart", "apart", "triangles", "triangles", "spaced", "spaced"] as const);
  return drawPlanned(() => drawTol(kind, rng), tolPlan);
}

const OTHER_QUESTION: ErrorCode = "LOG.ALTRA_DOMANDA";

/** Un errore con il suo valore; quelli non interi, o troppo grandi per una riga, si scartano. */
const wrongCount = (value: number, error: ErrorCode): TolSlip => (value > 0 && Number.isInteger(value) && value <= 100_000 ? { ...plainOption(value), error } : null);

function tolPlan(m: TolModel): TolPlan {
  switch (m.kind) {
    case "couples": {
      const c = COUPLES[m.ctx] as (typeof COUPLES)[number];
      const n = 2 * m.c;
      const all = binomial(n, 2);
      const right = all - m.c;
      return {
        prompt: c.text(m.c),
        correct: plainOption(right),
        slips: [
          wrongCount(all, OTHER_QUESTION),
          // Ogni coppia di persone contata due volte: dappertutto, solo nel totale, o solo tra i compagni.
          wrongCount(n * (n - 2), "STAT.ORDINE_CONTA"),
          m.tilt === 0 ? wrongCount(all - n, "STAT.ORDINE_CONTA") : wrongCount(n * (n - 1) - m.c, "STAT.ORDINE_CONTA"),
          m.tilt === 0 ? wrongCount(binomial(m.c, 2), OTHER_QUESTION) : wrongCount(n * (n - 1), "STAT.ORDINE_CONTA"),
          wrongCount(n * (n - 1), "STAT.ORDINE_CONTA"),
        ],
        steps: [
          `**Passo 1. Tutti gli abbinamenti.** Le persone sono $${n}$. «A con B» e «B con A» sono la stessa cosa, quindi l'ordine non conta: $${binomCalc(n, 2)}$.`,
          `**Passo 2. Quelli da togliere.** Un abbinamento per ogni ${c.pair}, quello tra i suoi due: $${m.c}$.`,
          `**Passo 3. La differenza.** $${all} - ${m.c} = ${right}$ ${c.act}.`,
          `**Controllo.** Ognuno ne fa $${n - 2}$: $${n} \\cdot ${n - 2} = ${n * (n - 2)}$ conta ogni volta due persone, quindi si divide per $2$: $${right}$.`,
        ],
        hints: ["Se tutti lo facessero con tutti, quante sarebbero? L'ordine tra i due conta?", `Conta tutti gli abbinamenti di due persone, poi togli quelli tra i due della stessa ${c.pair}.`],
      };
    }
    case "board": {
      const { n, k, tilt } = m;
      const c = BOARDS[m.ctx] as (typeof BOARDS)[number];
      const top = n * (n - 1);
      const others = binomial(n - 2, k);
      const right = top * others;
      return {
        prompt: c.text(n, k),
        correct: plainOption(right),
        slips: [
          // Nessun ruolo; i due ruoli scambiabili; tutti con un ruolo; i primi due ancora sceglibili.
          tilt === 0 ? wrongCount(binomial(n, k + 2), "STAT.ORDINE_CONTA") : wrongCount(top * binomial(n, k), "STAT.RIPETIZIONE"),
          wrongCount(binomial(n, 2) * others, "STAT.ORDINE_CONTA"),
          wrongCount(top + others, "STAT.SCELTE_SOMMATE"),
          wrongCount(dispositions(n, k + 2), "STAT.ORDINE_CONTA"),
          wrongCount(top * binomial(n, k), "STAT.RIPETIZIONE"),
          wrongCount(binomial(n, k + 2), "STAT.ORDINE_CONTA"),
        ],
        steps: [
          `**Passo 1. I ruoli diversi.** ${c.roles}: scambiandoli la scelta cambia, quindi l'ordine conta: $${n} \\cdot ${n - 1} = ${top}$ modi.`,
          `**Passo 2. Gli altri.** Restano $${n - 2}$ persone. Tra loro si scelgono $${k}$ ${c.others}, e l'ordine non conta: $${binomCalc(n - 2, k)}$.`,
          `**Passo 3. Il prodotto.** Le due scelte si fanno una dopo l'altra: $${top} \\cdot ${others} = ${right}$.`,
        ],
        hints: ["Chi ha un ruolo suo, e chi invece si può scambiare con un altro senza cambiare la scelta?", "Scegli prima i due con un ruolo diverso (l'ordine conta), poi gli altri tra chi resta (l'ordine non conta)."],
      };
    }
    case "apart": {
      const { n, k, tilt } = m;
      const c = RIVALS[m.ctx] as (typeof RIVALS)[number];
      const all = binomial(n, k);
      const together = binomial(n - 2, k - 2);
      const onlyOne = 2 * binomial(n - 2, k - 1);
      const none = binomial(n - 2, k);
      const right = all - together;
      return {
        prompt: c.text(n, k),
        correct: plainOption(right),
        slips: [
          wrongCount(all, OTHER_QUESTION),
          // «Non tutti e due» letto «uno solo dei due», oppure «nessuno dei due».
          wrongCount(onlyOne, "STAT.CONTRARIO"),
          tilt === 1 ? noted(wrongCount(all + together, "LOG.INCLUSIONE_ESCLUSIONE"), "Le scelte vietate si **tolgono** dal totale, non si aggiungono. Il controllo: con un vincolo le scelte non possono essere più di quelle senza vincolo.") : wrongCount(none, "STAT.CONTRARIO"),
          tilt === 2 ? wrongCount(dispositions(n, k) - dispositions(n - 2, k - 2), "STAT.ORDINE_CONTA") : wrongCount(together, OTHER_QUESTION),
          wrongCount(all - 1, OTHER_QUESTION),
          wrongCount(none, "STAT.CONTRARIO"),
        ],
        steps: [
          `**Passo 1. Senza il vincolo.** L'ordine non conta: $${binomCalc(n, k)}$.`,
          `**Passo 2. Quelle vietate.** Se ci sono tutti e due, ${k === 3 ? "ne resta" : "ne restano"} $${k - 2}$ da scegliere tra gli altri $${n - 2}$: $${binomCalc(n - 2, k - 2)}$.`,
          `**Passo 3. La differenza.** $${all} - ${together} = ${right}$.`,
          `**Controllo.** «Non tutti e due» comprende due casi: uno solo dei due, $2 \\cdot ${binomial(n - 2, k - 1)} = ${onlyOne}$, e nessuno dei due, $${none}$. In tutto $${onlyOne} + ${none} = ${right}$.`,
        ],
        hints: ["È più facile contare le scelte che vanno bene, o quelle vietate?", `Conta tutte le scelte e togli quelle in cui ci sono tutti e due: lì quanti ne restano da scegliere?`],
      };
    }
    case "triangles": {
      const { a, b, tilt } = m;
      const [onA, onB] = [binomial(a, 2) * b, a * binomial(b, 2)];
      const right = onA + onB;
      return {
        prompt: `Su una retta si segnano $${a}$ punti e su una retta parallela altri $${b}$. I triangoli con i vertici in tre di questi punti sono:`,
        correct: plainOption(right),
        slips: [
          wrongCount(binomial(a + b, 3), OTHER_QUESTION),
          tilt === 0 ? wrongCount(Math.max(onA, onB), OTHER_QUESTION) : wrongCount(dispositions(a, 2) * b + a * dispositions(b, 2), "STAT.ORDINE_CONTA"),
          tilt === 0 ? wrongCount(binomial(a, 2) + b + a + binomial(b, 2), "STAT.SCELTE_SOMMATE") : wrongCount(dispositions(a + b, 3), "STAT.ORDINE_CONTA"),
          wrongCount(dispositions(a, 2) * b + a * dispositions(b, 2), "STAT.ORDINE_CONTA"),
          wrongCount(Math.max(onA, onB), OTHER_QUESTION),
          wrongCount(onA * onB, "STAT.SCELTE_SOMMATE"),
        ],
        steps: [
          `**Passo 1. Quali terne vanno bene.** Tre punti della stessa retta non formano un triangolo: due vertici stanno su una retta e il terzo sull'altra. Sono due casi separati.`,
          `**Passo 2. Due sulla prima, uno sulla seconda.** L'ordine dei vertici non conta: $\\binom{${a}}{2} \\cdot ${b} = ${binomial(a, 2)} \\cdot ${b} = ${onA}$.`,
          `**Passo 3. Uno sulla prima, due sulla seconda.** $${a} \\cdot \\binom{${b}}{2} = ${a} \\cdot ${binomial(b, 2)} = ${onB}$.`,
          `**Passo 4. La somma.** $${onA} + ${onB} = ${right}$. Senza guardare gli allineamenti le terne sarebbero $\\binom{${a + b}}{3} = ${binomial(a + b, 3)}$.`,
        ],
        hints: ["Tre punti qualsiasi formano sempre un triangolo?", "Dividi in due casi, secondo la retta su cui stanno due dei tre vertici."],
      };
    }
    case "spaced": {
      const { k, b, tilt } = m;
      const c = SPACED[m.ctx] as (typeof SPACED)[number];
      const total = k + b;
      const right = binomial(b + 1, k);
      return {
        prompt: c.text(k, b),
        correct: plainOption(right),
        slips: [
          wrongCount(binomial(total, k), OTHER_QUESTION),
          wrongCount(dispositions(b + 1, k), "STAT.ORDINE_CONTA"),
          // «Mai due vicini» letto come il contrario di «tutti vicini».
          wrongCount(binomial(total, k) - (b + 1), "STAT.CONTRARIO"),
          // Un posto per ogni casella libera, con un oggetto già messo a sinistra della fila.
          tilt === 0 ? wrongCount(b + 1, OTHER_QUESTION) : wrongCount((b + 1) ** k, "STAT.RIPETIZIONE"),
          wrongCount((b + 1) ** k, "STAT.RIPETIZIONE"),
          wrongCount(b + 1, OTHER_QUESTION),
        ],
        steps: [
          `**Passo 1. Prima gli altri.** Metti in fila quelli senza vincoli, $${b}$ ${c.many}: un modo solo, perché tra loro non si distinguono.`,
          `**Passo 2. I posti liberi.** Tra uno e l'altro, prima del primo e dopo l'ultimo ci sono $${b} + 1 = ${b + 1}$ spazi. In ogni spazio si può mettere al più uno degli altri $${k}$ (${c.few}), così non sono mai vicini.`,
          `**Passo 3. Quali spazi.** Se ne scelgono $${k}$, senza ordine: $${binomCalc(b + 1, k)}$.`,
          `**Attenzione.** Togliere solo le file in cui i $${k}$ sono tutti vicini non basta: restano quelle con due vicini e gli altri lontani.`,
        ],
        hints: ["Invece di sistemare quelli che non devono toccarsi, metti in fila prima gli altri: quanti spazi restano?", `Scegli in quali spazi mettere i $${k}$, al più uno per spazio: l'ordine conta?`],
      };
    }
  }
}

/** Il conteggio rifatto elencando i gruppi (o le coppie, o le terne) uno per uno. */
function countTol(m: TolModel): number {
  switch (m.kind) {
    case "couples":
      return countSubsets(2 * m.c, 2, ([x = 0, y = 0]) => Math.floor(x / 2) !== Math.floor(y / 2));
    case "board": {
      // I primi due con il loro ruolo, poi un gruppo tra gli altri.
      let count = 0;
      for (let first = 0; first < m.n; first++) {
        for (let second = 0; second < m.n; second++) {
          if (first !== second) count += countSubsets(m.n, m.k, (chosen) => !chosen.includes(first) && !chosen.includes(second));
        }
      }
      return count;
    }
    case "apart":
      return countSubsets(m.n, m.k, (chosen) => !(chosen.includes(0) && chosen.includes(1)));
    case "triangles": {
      // I punti (x; 0) e (x; 1): tre punti formano un triangolo se l'area non è zero.
      const point = (i: number): readonly [number, number] => (i < m.a ? [i, 0] : [i - m.a, 1]);
      return countSubsets(m.a + m.b, 3, (chosen) => {
        const [p, q, r] = chosen.map(point) as [readonly [number, number], readonly [number, number], readonly [number, number]];
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) !== 0;
      });
    }
    case "spaced":
      return countSubsets(m.k + m.b, m.k, (places) => places.every((x, i) => i === 0 || x - (places[i - 1] ?? 0) > 1));
  }
}

function checkTol(m: TolModel, exercise: Exercise): boolean {
  const expected = `$${countTol(m)}$`;
  return onlyCorrectHolds(exercise, tolPlan(m), (option) => option === expected);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M13.A03",
  lesson: "V1.M13.L03",
  title: "Combinazioni",
  levels: [1, 2, 3, 4],
  errors: ["STAT.ORDINE_CONTA", "STAT.RIPETIZIONE", "STAT.SCELTE_SOMMATE", "STAT.CONTRARIO", "LOG.ALTRA_DOMANDA", "LOG.INCLUSIONE_ESCLUSIONE"],
  limits: { maxInteger: LIMIT, maxDenominator: 1 },
  generate: ({ level, rng }) => (level === 4 ? planDraft(tolPlan(buildLevel4(rng))) : draftOf(buildModel(level, rng))),
  verify,
});
