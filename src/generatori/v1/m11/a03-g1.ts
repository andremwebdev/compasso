// V1.M11.A03.g1 — Criteri di congruenza dei triangoli (risposta: scelta tra i tre criteri, «non
// necessariamente» e, al livello 3, «no, di sicuro»).
//
// Costruzione all'indietro: si sceglie prima la risposta (primo, secondo, terzo criterio, oppure nessun
// criterio), poi quali elementi dei due triangoli sono dati congruenti (lati come coppie di vertici, angoli
// come vertici), poi le misure, coerenti con un triangolo vero. Le opzioni di un livello sono sempre le
// stesse: conta riconoscere dove stanno i dati, non i numeri.
//
// Livello 1: i dati sono esattamente quelli di un criterio (due lati e l'angolo compreso; un lato e i due
//            angoli adiacenti; tre lati).
// Livello 2: anche i casi che non bastano (tre angoli; due lati e un angolo non compreso, con due triangoli
//            possibili) e un lato con due angoli non entrambi adiacenti (il terzo angolo segue dalla somma).
// Livello 3: nel secondo triangolo sono dati angoli diversi da quelli del primo, e il terzo va calcolato con
//            la somma $180^\circ$ prima di scegliere; oppure lato e angoli in posizioni diverse nei due triangoli:
//            hanno la stessa forma e misure diverse, quindi di sicuro non sono congruenti (mai con i due angoli
//            davanti al lato uguali: lì la posizione sarebbe la stessa, e lo sarebbero); oppure i dati del primo
//            o del terzo criterio con i vertici corrispondenti in un altro ordine (AB = DF, BC = DE…).
// A volte la giusta è una risposta che nel livello non arriverebbe mai («non necessariamente» al livello 1, il
// primo e il terzo criterio al 3), perché non si impari a scartarla (docs/controllo, D01-06).
//
// Errori tipici: GEO.CRITERIO_CONGRUENZA per ogni opzione sbagliata (un criterio usato con dati che non sono
// i suoi, o un criterio che non esiste: «tre angoli», «due lati e un angolo non compreso»).
//
// Verifica: si completano i dati (terzo angolo dove due sono noti in tutti e due i triangoli), si cercano i
// tre schemi dei criteri tra gli elementi corrispondenti congruenti e si controlla la risposta; per «non
// necessariamente» con due lati e un angolo non compreso si costruiscono davvero due triangoli diversi con
// gli stessi dati (teorema del coseno risolto nelle due radici). Dove un lato e due angoli decidono i due
// triangoli, si calcolano i tre lati di ognuno con il teorema dei seni: uguali per un «sì», diversi per il «no».

import { defineGenerator, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { degLatex } from "../../comuni/geometry";

const CODE = "V1.M11.A03.g1";
type Rng_ = GeneratorContext["rng"];

/** Un vertice del triangolo: 0, 1, 2 (A, B, C nel primo; D, E, F nel secondo). */
type Vertex = 0 | 1 | 2;
/** Un dato: un lato (i due vertici, in ordine) o un angolo (il vertice), con la misura. */
type Datum = { readonly kind: "side"; readonly v: readonly [Vertex, Vertex]; readonly value: number } | { readonly kind: "angle"; readonly v: Vertex; readonly value: number };

type Verdict = "LAL" | "ALA" | "LLL" | "none" | "no";

interface Model {
  readonly letters: readonly [string, string];
  /** I dati del primo triangolo e quelli del secondo (sui vertici corrispondenti, con le stesse misure). */
  readonly first: readonly Datum[];
  readonly second: readonly Datum[];
  readonly verdict: Verdict;
  /** La forma, per i passaggi. */
  readonly form: "LAL" | "ALA" | "LLL" | "AAA" | "SSA" | "AAS" | "AASthird" | "misplaced" | "LALmixed" | "LLLmixed";
  /** Il vertice del secondo triangolo che corrisponde a ogni vertice del primo: [0, 1, 2] se le lettere sono in ordine. */
  readonly map: readonly [Vertex, Vertex, Vertex];
}

const IN_ORDER: Model["map"] = [0, 1, 2];

const LETTERS: readonly (readonly [string, string])[] = [
  ["ABC", "DEF"],
  ["ABC", "PQR"],
  ["PQR", "STU"],
  ["LMN", "RST"],
  ["ABC", "A'B'C'"],
];

const OPTIONS: Readonly<Record<Verdict, string>> = {
  LAL: "Sì, per il primo criterio (due lati e l'angolo compreso).",
  ALA: "Sì, per il secondo criterio (un lato e i due angoli adiacenti).",
  LLL: "Sì, per il terzo criterio (tre lati).",
  none: "Non necessariamente: con gli stessi dati si possono costruire triangoli diversi.",
  no: "No, di sicuro: con questi dati non possono essere congruenti.",
};

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const other = (u: Vertex, v: Vertex): Vertex => (3 - u - v) as Vertex;
const side = (u: Vertex, v: Vertex, value: number): Datum => ({ kind: "side", v: u < v ? [u, v] : [v, u], value });
const angle = (v: Vertex, value: number): Datum => ({ kind: "angle", v, value });

/** Tre angoli interi (multipli di 5) con somma 180°, ognuno tra 20° e 130°. */
function threeAngles(rng: Rng_): [number, number, number] {
  for (;;) {
    const a = 5 * rng.int(4, 26);
    const b = 5 * rng.int(4, 26);
    const c = 180 - a - b;
    if (c >= 20 && c <= 130) return [a, b, c];
  }
}

/** Tre lati interi che formano un triangolo (disuguaglianza triangolare stretta). */
function threeSides(rng: Rng_): [number, number, number] {
  for (;;) {
    const s: [number, number, number] = [rng.int(3, 15), rng.int(3, 15), rng.int(3, 15)];
    const [a, b, c] = [...s].sort((p, q) => p - q) as [number, number, number];
    if (a + b > c && !(s[0] === s[1] && s[1] === s[2])) return s;
  }
}

/** Una permutazione casuale dei tre vertici. */
function vertices(rng: Rng_): [Vertex, Vertex, Vertex] {
  return rng.pick([
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [1, 0, 2],
    [2, 1, 0],
  ] as const).slice() as [Vertex, Vertex, Vertex];
}

/** Due lati e l'angolo compreso (o non compreso, con `included` falso). */
function sas(rng: Rng_, included: boolean): Datum[] {
  const [u, v, w] = vertices(rng);
  // Lati uv e vw (compreso: l'angolo in v) e angolo in u (non compreso).
  if (included) return [side(u, v, rng.int(3, 15)), side(v, w, rng.int(3, 15)), angle(v, 5 * rng.int(4, 30))];
  // Due lati e un angolo non compreso con due triangoli possibili: angolo in u acuto, lato opposto vw tra
  // uv·sin(u) e uv (caso ambiguo).
  for (;;) {
    const c = rng.int(6, 16);
    const alpha = 5 * rng.int(4, 12);
    const a = rng.int(2, c - 1);
    if (a > c * Math.sin((alpha * Math.PI) / 180) + 0.3) return [side(u, v, c), side(v, w, a), angle(u, alpha)];
  }
}

/** I dati di un triangolo sui vertici che corrispondono in un altro. */
const moved = (data: readonly Datum[], map: Model["map"]): Datum[] => data.map((d) => (d.kind === "side" ? side(map[d.v[0]], map[d.v[1]], d.value) : angle(map[d.v], d.value)));

function buildData(rng: Rng_, form: Model["form"]): { first: Datum[]; second: Datum[]; map?: Model["map"] } {
  const same = (data: Datum[]): { first: Datum[]; second: Datum[] } => ({ first: data, second: data });
  switch (form) {
    case "LALmixed":
    case "LLLmixed": {
      const map = rng.pick([[1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const);
      for (;;) {
        const { first } = buildData(rng, form === "LALmixed" ? "LAL" : "LLL");
        // Lati tutti diversi: ogni lato ha un solo corrispondente.
        const lengths = first.filter((d) => d.kind === "side").map((d) => d.value);
        if (new Set(lengths).size === lengths.length) return { first, second: moved(first, map), map };
      }
    }
    case "LAL":
      return same(sas(rng, true));
    case "SSA":
      return same(sas(rng, false));
    case "ALA": {
      const [u, v] = vertices(rng);
      const angles = threeAngles(rng);
      return same([side(u, v, rng.int(3, 15)), angle(u, angles[0]), angle(v, angles[1])]);
    }
    case "LLL": {
      const [a, b, c] = threeSides(rng);
      return same([side(0, 1, c), side(1, 2, a), side(0, 2, b)]);
    }
    case "AAA": {
      const angles = threeAngles(rng);
      return same([angle(0, angles[0]), angle(1, angles[1]), angle(2, angles[2])]);
    }
    case "AAS": {
      // Lato uv, angolo in u (adiacente) e angolo in w (opposto).
      const [u, v, w] = vertices(rng);
      const angles = threeAngles(rng);
      return same([side(u, v, rng.int(3, 15)), angle(u, angles[0]), angle(w, angles[2])]);
    }
    case "AASthird": {
      // Primo triangolo: lato uv, angoli in u e w. Secondo: lato uv, angoli in u e v (il terzo del primo).
      const [u, v, w] = vertices(rng);
      const angles = threeAngles(rng);
      const s = rng.int(3, 15);
      return { first: [side(u, v, s), angle(u, angles[0]), angle(w, angles[2])], second: [side(u, v, s), angle(u, angles[0]), angle(v, angles[1])] };
    }
    case "misplaced": {
      // Stessa misura di un lato, ma in posizione diversa rispetto ai due angoli.
      const [u, v, w] = vertices(rng);
      let angles = threeAngles(rng);
      // Il lato sta davanti a w nel primo e davanti a u nel secondo: con i due angoli uguali sarebbe la stessa posizione.
      while (angles[0] === angles[2]) angles = threeAngles(rng);
      const s = rng.int(3, 15);
      return { first: [side(u, v, s), angle(u, angles[0]), angle(v, angles[1])], second: [side(v, w, s), angle(u, angles[0]), angle(v, angles[1])] };
    }
  }
}

const VERDICT: Readonly<Record<Model["form"], Verdict>> = { LAL: "LAL", ALA: "ALA", LLL: "LLL", AAA: "none", SSA: "none", AAS: "ALA", AASthird: "ALA", misplaced: "no", LALmixed: "LAL", LLLmixed: "LLL" };

function buildModel(level: number, rng: Rng_): Model {
  const letters = rng.pick(LETTERS);
  const other = rng.fork("altre risposte");
  const usual: Model["form"] =
    level === 1 ? rng.pick(["LAL", "ALA", "LLL"] as const) : level === 2 ? rng.pick(["LAL", "ALA", "LLL", "AAA", "SSA", "SSA", "AAS", "AAS"] as const) : rng.pick(["AASthird", "AASthird", "misplaced", "misplaced", "SSA", "AAS"] as const);
  // Un'estrazione a parte: gli altri esercizi restano quelli di prima.
  const form: Model["form"] = level === 1 && other.bool(0.2) ? other.pick(["SSA", "AAA"] as const) : level === 3 && other.bool(0.3) ? other.pick(["LALmixed", "LLLmixed"] as const) : usual;
  const { first, second, map = IN_ORDER } = buildData(form === usual ? rng : other, form);
  // L'ordine in cui i dati sono elencati cambia da esercizio a esercizio.
  const order = rng.pick([
    [0, 1, 2],
    [2, 0, 1],
    [1, 2, 0],
  ] as const);
  const reorder = (data: readonly Datum[]): Datum[] => order.map((i) => data[i] as Datum);
  // Con le lettere in un altro ordine, anche i dati: se no il primo corrisponderebbe sempre al primo.
  return { letters, first: reorder(first), second: map === IN_ORDER ? reorder(second) : [...reorder(second)].reverse(), verdict: VERDICT[form], form, map };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

/** Le lettere di un triangolo: «A'B'C'» → ["A'", "B'", "C'"]. */
const lettersOf = (name: string): string[] => name.match(/[A-Z]'?/g) ?? [];

function datumLatex(datum: Datum, name: string): string {
  const l = lettersOf(name);
  if (datum.kind === "side") return `${l[datum.v[0]]}${l[datum.v[1]]} = ${datum.value}`;
  return `\\hat{${l[datum.v]}} = ${degLatex(datum.value)}`;
}

const dataLatex = (data: readonly Datum[], name: string): string => data.map((datum) => `$${datumLatex(datum, name)}$`).join(", ");

function promptOf(model: Model): string {
  const [n1, n2] = model.letters;
  return `Nel triangolo $${n1}$ sono noti ${dataLatex(model.first, n1)}. Nel triangolo $${n2}$ sono noti ${dataLatex(model.second, n2)}. I due triangoli sono congruenti?`;
}

/** Il lato dato (uno solo) e l'angolo che gli sta davanti. */
function facing(data: readonly Datum[]): [number, number] {
  const given = data.find((d) => d.kind === "side") as Extract<Datum, { kind: "side" }>;
  const opposite = other(...given.v);
  const known = data.filter((d) => d.kind === "angle");
  return [given.value, known.find((d) => d.v === opposite)?.value ?? 180 - known.reduce((sum, d) => sum + d.value, 0)];
}

function stepsOf(model: Model): SolutionStep[] {
  const [n1, n2] = model.letters;
  const l1 = lettersOf(n1);
  const l2 = lettersOf(n2);
  const pairs = [0, 1, 2].map((i) => `$${l1[i]}$ corrisponde a $${l2[model.map[i] as Vertex]}$`).join(", ");
  const corr = step(`**Le corrispondenze.** ${pairs}: si confrontano i dati nella stessa posizione.`);
  const angles = model.first.filter((d) => d.kind === "angle") as Extract<Datum, { kind: "angle" }>[];
  switch (model.form) {
    case "LALmixed": {
      const [corner] = angles as [Extract<Datum, { kind: "angle" }>];
      const lengths = model.first.filter((d) => d.kind === "side").map((d) => d.value);
      return [
        step(`**Le corrispondenze.** Le lettere non sono nell'ordine giusto: si parte dalle misure. I lati lunghi $${lengths[0]}$ e $${lengths[1]}$ si incontrano in $${l1[corner.v]}$ nel primo triangolo e in $${l2[model.map[corner.v]]}$ nel secondo. Quindi ${pairs}.`),
        step(`**Dove sta l'angolo.** In tutti e due i triangoli l'angolo di $${degLatex(corner.value)}$ sta proprio lì, tra i due lati dati: è compreso.`),
        step("**Il criterio.** Due lati e l'angolo compreso: primo criterio ([[V1.M11.T04]]). L'ordine delle lettere non conta: conta far corrispondere gli elementi uguali."),
      ];
    }
    case "LLLmixed":
      return [
        step(`**Le corrispondenze.** Le lettere non sono nell'ordine giusto: si parte dalle misure. Ogni lato del primo triangolo ha un lato uguale nel secondo: ${pairs}.`),
        step("**Il criterio.** Tre lati uguali a due a due: terzo criterio ([[V1.M11.T04]]). L'ordine delle lettere non conta: conta far corrispondere i lati uguali."),
      ];
    case "LAL":
      return [corr, step("**Dove sta l'angolo.** I due lati dati hanno in comune il vertice dell'angolo dato: l'angolo è compreso tra loro."), step("**Il criterio.** Due lati e l'angolo compreso: primo criterio ([[V1.M11.T04]]).")];
    case "ALA":
      return [corr, step("**Dove stanno gli angoli.** I due angoli dati hanno il vertice negli estremi del lato dato: sono adiacenti a quel lato."), step("**Il criterio.** Un lato e i due angoli adiacenti: secondo criterio ([[V1.M11.T04]]).")];
    case "LLL":
      return [corr, step("**I dati.** Sono dati i tre lati, uguali a due a due nei due triangoli."), step("**Il criterio.** Tre lati: terzo criterio ([[V1.M11.T04]]).")];
    case "AAA":
      return [corr, step("**I dati.** Sono dati solo i tre angoli: nessun lato."), step("**Nessun criterio.** Tre angoli congruenti non bastano: un triangolo e il suo ingrandimento hanno gli stessi angoli ma lati diversi.")];
    case "SSA":
      return [
        corr,
        step("**Dove sta l'angolo.** L'angolo dato non è nel vertice comune ai due lati dati: non è compreso tra loro."),
        step("**Nessun criterio.** Due lati e un angolo non compreso non bastano: con questi dati si possono costruire due triangoli diversi. I triangoli possono essere congruenti, ma questi dati non lo garantiscono."),
      ];
    case "AAS":
    case "AASthird": {
      const sum = angles.reduce((s, d) => s + d.value, 0);
      const known = new Set(angles.map((d) => d.v));
      const third = ([0, 1, 2] as Vertex[]).find((v) => !known.has(v)) as Vertex;
      const steps = [corr, step(`**Il terzo angolo.** Nel triangolo $${n1}$ la somma degli angoli è $180^{\\circ}$ ([[V1.M11.T03]]):`, `\\hat{${l1[third]}} = 180^{\\circ} - ${angles.map((d) => degLatex(d.value)).join(" - ")} = ${degLatex(180 - sum)}`)];
      if (model.form === "AASthird") {
        const a2 = model.second.filter((d) => d.kind === "angle") as Extract<Datum, { kind: "angle" }>[];
        const missing2 = ([0, 1, 2] as Vertex[]).find((v) => !a2.some((d) => d.v === v)) as Vertex;
        steps.push(step(`**Nel secondo triangolo.** Allo stesso modo $\\hat{${l2[missing2]}} = 180^{\\circ} - ${a2.map((d) => degLatex(d.value)).join(" - ")} = ${degLatex(180 - a2.reduce((s, d) => s + d.value, 0))}$: i tre angoli corrispondenti sono congruenti.`));
      }
      steps.push(step("**Il criterio.** Ora il lato dato ha i due angoli adiacenti congruenti nei due triangoli: secondo criterio ([[V1.M11.T04]])."));
      return steps;
    }
    case "misplaced": {
      const third = 180 - angles.reduce((sum, d) => sum + d.value, 0);
      const [length, facing1] = facing(model.first);
      const [, facing2] = facing(model.second);
      return [
        corr,
        step(`**Gli angoli.** In tutti e due i triangoli il terzo angolo misura $180^{\\circ} - ${angles.map((d) => degLatex(d.value)).join(" - ")} = ${degLatex(third)}$: gli angoli sono gli stessi, quindi la forma è la stessa.`),
        step(`**Il lato.** Il lato lungo $${length}$ non è nella stessa posizione: in $${n1}$ sta davanti all'angolo di $${degLatex(facing1)}$, in $${n2}$ davanti a quello di $${degLatex(facing2)}$.`),
        step(`**Il confronto.** In $${n2}$ il lato davanti all'angolo di $${degLatex(facing1)}$ non può essere lungo $${length}$ anche lui: due lati uguali avrebbero davanti angoli uguali ([[V1.M11.T05]]). In $${n1}$ invece è lungo $${length}$. Stessa forma ma misure diverse: non sono congruenti.`),
      ];
    }
  }
}

function draftOf(level: number, model: Model): ExerciseDraft {
  // «No, di sicuro» è un'opzione dal livello in cui può essere la risposta giusta.
  const options: readonly Verdict[] = level === 3 ? ["LAL", "ALA", "LLL", "none", "no"] : ["LAL", "ALA", "LLL", "none"];
  const wrong: ExpectedWrong<string>[] = options.filter((v) => v !== model.verdict).map((v) => ({ error: "GEO.CRITERIO_CONGRUENZA", value: OPTIONS[v] }));
  return {
    prompt: promptOf(model),
    answer: { kind: "choice", correct: OPTIONS[model.verdict], wrong },
    steps: stepsOf(model),
    hints: [
      "Disegna i due triangoli e segna gli elementi dati: lati e angoli, nella stessa posizione nei due.",
      "Primo criterio: l'angolo sta tra i due lati. Secondo: gli angoli stanno agli estremi del lato (il terzo angolo si ricava dalla somma). Terzo: tre lati. Tre angoli soli non bastano: dicono la forma, non le misure.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Gli elementi congruenti nei due triangoli, completati con il terzo angolo quando due sono noti. */
function matched(model: Pick<Model, "first" | "second">): { sides: Set<string>; angles: Set<number> } {
  const sideKey = (d: Extract<Datum, { kind: "side" }>): string => `${d.v[0]}${d.v[1]}`;
  const anglesOf = (data: readonly Datum[]): Map<number, number> => {
    const map = new Map<number, number>();
    for (const d of data) if (d.kind === "angle") map.set(d.v, d.value);
    if (map.size === 2) {
      const missing = [0, 1, 2].find((v) => !map.has(v)) as number;
      map.set(missing, 180 - [...map.values()].reduce((s, a) => s + a, 0));
    }
    return map;
  };
  const sides = new Set<string>();
  for (const d of model.first) if (d.kind === "side" && model.second.some((e) => e.kind === "side" && sideKey(e) === sideKey(d) && e.value === d.value)) sides.add(sideKey(d));
  const a1 = anglesOf(model.first);
  const a2 = anglesOf(model.second);
  const angles = new Set<number>();
  for (const [v, value] of a1) if (a2.get(v) === value) angles.add(v);
  return { sides, angles };
}

/** I tre lati del triangolo, dal più corto, quando si conoscono un lato e due angoli (teorema dei seni); altrimenti null. */
function triangleSides(data: readonly Datum[]): number[] | null {
  if (data.filter((d) => d.kind === "side").length !== 1 || data.filter((d) => d.kind === "angle").length !== 2) return null;
  const sine = (degrees: number): number => Math.sin((degrees * Math.PI) / 180);
  const [length, opposite] = facing(data);
  const known = data.filter((d) => d.kind === "angle").map((d) => d.value);
  const all = [...known, 180 - known.reduce((sum, value) => sum + value, 0)];
  return all.map((value) => (length * sine(value)) / sine(opposite)).sort((a, b) => a - b);
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  // I vertici si possono far corrispondere in sei modi: basta che un criterio valga per uno.
  const all = new Set<Verdict>();
  for (const map of [[0, 1, 2], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2], [2, 1, 0]] as const) {
    const { sides, angles } = matched({ first: model.first, second: moved(model.second, map) });
    const pairs = ["01", "12", "02"];
    // Primo criterio: due lati e l'angolo nel loro vertice comune.
    if (pairs.some((p) => pairs.some((q) => p < q && sides.has(p) && sides.has(q) && angles.has(Number([...p].find((ch) => q.includes(ch))))))) all.add("LAL");
    // Secondo criterio: un lato e gli angoli nei suoi due estremi.
    if (pairs.some((p) => sides.has(p) && angles.has(Number(p[0])) && angles.has(Number(p[1])))) all.add("ALA");
    if (sides.size === 3) all.add("LLL");
  }
  const found: Verdict[] = [...all];
  const [first, second] = [triangleSides(model.first), triangleSides(model.second)];
  const different = first !== null && second !== null && first.some((length, k) => Math.abs(length - (second[k] as number)) > 1e-6);
  const expected: Verdict = found.length === 0 ? (different ? "no" : "none") : (found[0] as Verdict);
  if (found.length > 1 || exercise.answer.correct !== OPTIONS[expected]) return false;
  // Un criterio che si applica a due triangoli diversi, o nessun criterio per due triangoli di sicuro uguali: dati sbagliati.
  if (first !== null && second !== null && different !== (expected === "no")) return false;
  // Due lati e un angolo non compreso: devono esistere davvero due triangoli con quei dati.
  if (model.form === "SSA") {
    const c = model.first.find((d) => d.kind === "side" && model.first.some((e) => e.kind === "angle" && d.v.includes(e.v)));
    const a = model.first.find((d) => d !== c && d.kind === "side");
    const alpha = model.first.find((d) => d.kind === "angle");
    if (c === undefined || a === undefined || alpha === undefined) return false;
    // a² = b² + c² − 2bc·cos α, equazione di secondo grado in b: due radici positive distinte.
    const cosA = Math.cos((alpha.value * Math.PI) / 180);
    const disc = (2 * c.value * cosA) ** 2 - 4 * (c.value ** 2 - a.value ** 2);
    if (disc <= 1e-9) return false;
    const roots = [(2 * c.value * cosA - Math.sqrt(disc)) / 2, (2 * c.value * cosA + Math.sqrt(disc)) / 2];
    if (!roots.every((b) => b > 1e-9)) return false;
  }
  return true;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A03",
  lesson: "V1.M11.L03",
  title: "Criteri di congruenza dei triangoli",
  levels: [1, 2, 3],
  errors: ["GEO.CRITERIO_CONGRUENZA"],
  limits: { maxInteger: 360, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(level, buildModel(level, rng)),
  verify,
});
