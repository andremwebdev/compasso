// V1.M11.A09.g1 — Posizioni reciproche di rette e piani nello spazio, sul cubo (risposta: vero o falso).
//
// Costruzione all'indietro: si sceglie prima il valore di verità (metà e metà), poi il tipo di affermazione,
// poi, tra tutte le affermazioni di quel tipo sul cubo ABCDEFGH della lezione V1.M11.L09, una che ha quel
// valore. Le rette passano per due vertici (spigoli, diagonali delle facce, diagonali del cubo), i piani per
// tre o quattro vertici (facce e piani diagonali).
//
// Livello 1: due spigoli: paralleli, incidenti o sghembi?
// Livello 2: spigoli e diagonali delle facce; una retta e il piano di una faccia (parallela, giace, incidente);
//            due piani (paralleli o incidenti in una retta), anche i piani diagonali come ABGH.
// Livello 3: perpendicolarità: una retta perpendicolare al piano di una faccia; due rette con un vertice in
//            comune perpendicolari (anche fuori da una faccia, come EB e BC: teorema delle tre perpendicolari).
//
// Errore tipico: GEO.RETTE_SGHEMBE nell'affermazione falsa «XY e ZW sono parallele» quando le due rette sono
// sghembe (non si incontrano, ma non sono complanari): chi risponde «vero» fa quell'errore. Le altre
// affermazioni non hanno un codice (NON_CLASSIFICATO).
//
// Verifica: per un'altra strada. Il modello classifica con i prodotti vettoriale e misto in numeri interi;
// la verifica misura in virgola mobile la distanza minima tra le due rette campionandole, l'angolo tra le
// direzioni con il prodotto scalare, la distanza dei punti dal piano.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext } from "../../../esercizi";
import { Rng } from "../../../motore/random/rng";

const CODE = "V1.M11.A09.g1";
type Rng_ = GeneratorContext["rng"];

type V3 = readonly [number, number, number];
const VERTICES: Readonly<Record<string, V3>> = { A: [0, 0, 0], B: [1, 0, 0], C: [1, 1, 0], D: [0, 1, 0], E: [0, 0, 1], F: [1, 0, 1], G: [1, 1, 1], H: [0, 1, 1] };
const LETTERS = Object.keys(VERTICES);
const P = (l: string): V3 => VERTICES[l] as V3;

const sub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
const dot = (u: V3, v: V3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
const crossV = (u: V3, v: V3): V3 => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const isZero = (u: V3): boolean => u[0] === 0 && u[1] === 0 && u[2] === 0;

/** Una retta per due vertici: «AB». Un piano per tre vertici (scritto con quattro se è una faccia o un piano diagonale). */
type Line = readonly [string, string];
type Plane = readonly string[];

type LineKind = "edge" | "face" | "space";
function lineKind([a, b]: Line): LineKind {
  const n = sub(P(b), P(a)).filter((c) => c !== 0).length;
  return n === 1 ? "edge" : n === 2 ? "face" : "space";
}

/** Tutte le rette per due vertici, divise per tipo. */
const ALL_LINES: readonly Line[] = LETTERS.flatMap((a, i) => LETTERS.slice(i + 1).map((b) => [a, b] as const));
const FACES: readonly Plane[] = ["ABCD", "EFGH", "ABFE", "DCGH", "ADHE", "BCGF"].map((s) => s.split(""));
const DIAGONAL_PLANES: readonly Plane[] = ["ABGH", "DCFE", "ADGF", "BCHE", "ACGE", "BDHF"].map((s) => s.split(""));

type Relation = "parallele" | "incidenti" | "sghembe";
type LinePlane = "parallela" | "giace" | "incidente";
type PlanePlane = "paralleli" | "incidenti";

/** Posizione di due rette distinte: parallele (direzioni parallele), complanari (prodotto misto nullo) e incidenti, oppure sghembe. */
function relationOf(r: Line, s: Line): Relation {
  const u = sub(P(r[1]), P(r[0]));
  const v = sub(P(s[1]), P(s[0]));
  if (isZero(crossV(u, v))) return "parallele";
  return dot(crossV(u, v), sub(P(s[0]), P(r[0]))) === 0 ? "incidenti" : "sghembe";
}

const normalOf = (pl: Plane): V3 => crossV(sub(P(pl[1] as string), P(pl[0] as string)), sub(P(pl[2] as string), P(pl[0] as string)));
const inPlane = (point: V3, pl: Plane): boolean => dot(normalOf(pl), sub(point, P(pl[0] as string))) === 0;

function linePlaneOf(r: Line, pl: Plane): LinePlane {
  const u = sub(P(r[1]), P(r[0]));
  if (dot(u, normalOf(pl)) !== 0) return "incidente";
  return inPlane(P(r[0]), pl) ? "giace" : "parallela";
}

const planePlaneOf = (a: Plane, b: Plane): PlanePlane => (isZero(crossV(normalOf(a), normalOf(b))) ? "paralleli" : "incidenti");

// ───────────────────────────── il modello ─────────────────────────────

type Statement =
  | { readonly kind: "lines"; readonly r: Line; readonly s: Line; readonly claim: Relation }
  | { readonly kind: "linePlane"; readonly r: Line; readonly plane: Plane; readonly claim: LinePlane }
  | { readonly kind: "planes"; readonly a: Plane; readonly b: Plane; readonly claim: PlanePlane }
  | { readonly kind: "perpendicularPlane"; readonly r: Line; readonly plane: Plane }
  | { readonly kind: "perpendicularLines"; readonly r: Line; readonly s: Line };

interface Model {
  readonly truth: boolean;
  readonly statement: Statement;
}

function truthOf(st: Statement): boolean {
  switch (st.kind) {
    case "lines":
      return relationOf(st.r, st.s) === st.claim;
    case "linePlane":
      return linePlaneOf(st.r, st.plane) === st.claim;
    case "planes":
      return planePlaneOf(st.a, st.b) === st.claim;
    case "perpendicularPlane":
      return isZero(crossV(sub(P(st.r[1]), P(st.r[0])), normalOf(st.plane)));
    case "perpendicularLines":
      return dot(sub(P(st.r[1]), P(st.r[0])), sub(P(st.s[1]), P(st.s[0]))) === 0;
  }
}

/** Le affermazioni candidate di un tipo, al livello dato. */
function candidates(level: number, kind: Statement["kind"]): Statement[] {
  const lines = level === 1 ? ALL_LINES.filter((l) => lineKind(l) === "edge") : ALL_LINES.filter((l) => lineKind(l) !== "space");
  const out: Statement[] = [];
  const distinctPairs = (list: readonly Line[]): [Line, Line][] => list.flatMap((r, i) => list.slice(i + 1).map((s) => [r, s] as [Line, Line]));
  switch (kind) {
    case "lines":
      for (const [r, s] of distinctPairs(lines)) for (const claim of ["parallele", "incidenti", "sghembe"] as const) out.push({ kind, r, s, claim });
      break;
    case "linePlane":
      for (const r of lines) for (const plane of FACES) for (const claim of ["parallela", "giace", "incidente"] as const) out.push({ kind, r, plane, claim });
      break;
    case "planes": {
      const planes = [...FACES, ...DIAGONAL_PLANES];
      planes.forEach((a, i) => planes.slice(i + 1).forEach((b) => (["paralleli", "incidenti"] as const).forEach((claim) => out.push({ kind, a, b, claim }))));
      break;
    }
    case "perpendicularPlane":
      for (const r of ALL_LINES) for (const plane of FACES) out.push({ kind, r, plane });
      break;
    case "perpendicularLines":
      // Due rette con un vertice in comune, scritte a partire da quel vertice: «EB e BC» → BE e BC.
      for (const [r, s] of distinctPairs(ALL_LINES)) {
        const common = r.find((v) => s.includes(v));
        if (common === undefined) continue;
        const a = r.find((v) => v !== common) as string;
        const b = s.find((v) => v !== common) as string;
        out.push({ kind, r: [a, common], s: [common, b] });
      }
      break;
  }
  return out;
}

/** L'errore di chi risponde il contrario: sghembe dette parallele. */
function errorOf(st: Statement): ErrorCode | undefined {
  return st.kind === "lines" && st.claim === "parallele" && relationOf(st.r, st.s) === "sghembe" ? "GEO.RETTE_SGHEMBE" : undefined;
}

function buildModel(level: number, rng: Rng_): Model {
  const truth = rng.bool();
  const kind: Statement["kind"] =
    level === 1 ? "lines" : level === 2 ? rng.pick(["lines", "lines", "linePlane", "planes"] as const) : rng.pick(["perpendicularPlane", "perpendicularLines", "perpendicularLines", "lines"] as const);
  let pool = candidates(level, kind).filter((st) => truthOf(st) === truth);
  // Le false «parallele» tra rette sghembe (l'errore tipico) escono spesso: metà delle false sulle rette.
  if (!truth && kind === "lines" && rng.bool()) pool = pool.filter((st) => errorOf(st) !== undefined);
  return { truth, statement: rng.pick(pool) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const L = (r: Line): string => `$${r[0]}${r[1]}$`;
const PL = (pl: Plane): string => `$${pl.join("")}$`;
const planeName = (pl: Plane): string => (FACES.some((f) => f.join("") === pl.join("")) ? `il piano della faccia ${PL(pl)}` : `il piano ${PL(pl)}`);

function sentence(st: Statement): string {
  switch (st.kind) {
    case "lines":
      return `Le rette ${L(st.r)} e ${L(st.s)} sono ${st.claim}.`;
    case "linePlane":
      return st.claim === "giace"
        ? `La retta ${L(st.r)} giace nel piano della faccia ${PL(st.plane)}.`
        : st.claim === "parallela"
          ? `La retta ${L(st.r)} è parallela al piano della faccia ${PL(st.plane)} (e non giace in esso).`
          : `La retta ${L(st.r)} incontra il piano della faccia ${PL(st.plane)} in un solo punto.`;
    case "planes":
      return st.claim === "paralleli" ? `${planeName(st.a).replace(/^il/, "Il")} e ${planeName(st.b)} sono paralleli.` : `${planeName(st.a).replace(/^il/, "Il")} e ${planeName(st.b)} si incontrano in una retta.`;
    case "perpendicularPlane":
      return `La retta ${L(st.r)} è perpendicolare al piano della faccia ${PL(st.plane)}.`;
    case "perpendicularLines":
      return `Le rette ${L(st.r)} e ${L(st.s)} sono perpendicolari.`;
  }
}

const CUBE = "Nel cubo $ABCDEFGH$ (la faccia $ABCD$ sotto, la faccia $EFGH$ sopra, con $E$ sopra $A$, $F$ sopra $B$, $G$ sopra $C$, $H$ sopra $D$),";

function explanation(st: Statement): string[] {
  switch (st.kind) {
    case "lines": {
      const rel = relationOf(st.r, st.s);
      if (rel === "parallele") return [`**Le direzioni.** ${L(st.r)} e ${L(st.s)} hanno la stessa direzione e stanno in uno stesso piano senza incontrarsi: sono parallele.`];
      if (rel === "incidenti") return [`**Un punto in comune.** ${L(st.r)} e ${L(st.s)} stanno in uno stesso piano e si incontrano in un punto: sono incidenti.`];
      return [
        `**Un piano comune?** Un piano che contenesse ${L(st.r)} e un punto di ${L(st.s)} fuori da ${L(st.r)} sarebbe già determinato, e l'altro estremo di ${L(st.s)} non ci sta.`,
        `**Sghembe.** Le due rette non stanno in nessun piano comune: non si incontrano, ma non sono parallele.`,
      ];
    }
    case "linePlane": {
      const rel = linePlaneOf(st.r, st.plane);
      return [rel === "giace" ? `**Due punti nel piano.** ${L(st.r)} ha due punti (anzi due vertici) nel piano della faccia ${PL(st.plane)}: giace tutta nel piano.` : rel === "parallela" ? `**Nessun punto in comune.** ${L(st.r)} è parallela a una retta della faccia ${PL(st.plane)} ma non sta nel suo piano: è parallela al piano.` : `**Un punto solo.** ${L(st.r)} passa per il piano della faccia ${PL(st.plane)} in un punto e poi ne esce: è incidente.`];
    }
    case "planes":
      return [planePlaneOf(st.a, st.b) === "paralleli" ? `**Nessun punto in comune.** I due piani non si incontrano: sono paralleli.` : `**Una retta in comune.** I due piani sono distinti e hanno un punto in comune, quindi si incontrano in una retta.`];
    case "perpendicularPlane":
      return [truthOf(st) ? `**Due rette del piano.** ${L(st.r)} è uno spigolo perpendicolare a due spigoli della faccia ${PL(st.plane)} che passano per il suo piede: è perpendicolare al piano.` : `**L'inclinazione.** ${L(st.r)} non è perpendicolare a tutte le rette del piano della faccia ${PL(st.plane)} che passano per il punto d'incontro (o non lo incontra affatto): non è perpendicolare al piano.`];
    case "perpendicularLines":
      return [
        truthOf(st)
          ? `**L'angolo nel vertice comune.** Le due rette si incontrano in $${st.r[1]}$ e formano un angolo retto: o stanno sulla stessa faccia ad angolo retto, o una è perpendicolare a un piano che contiene l'altra (teorema delle tre perpendicolari).`
          : `**L'angolo nel vertice comune.** Le due rette si incontrano in $${st.r[1]}$ ma l'angolo tra loro non è retto: il triangolo con i loro altri estremi non è rettangolo in $${st.r[1]}$.`,
      ];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const st = model.statement;
  const error = errorOf(st);
  return {
    prompt: `${CUBE} l'affermazione «${sentence(st)}» è vera o falsa?`,
    answer: error ? { kind: "truefalse", correct: model.truth, error } : { kind: "truefalse", correct: model.truth },
    steps: [...explanation(st).map((text) => ({ text })), { text: `**Quindi** l'affermazione è ${model.truth ? "vera" : "falsa"}.` }],
    hints: [
      "Disegna il cubo e segna le rette (o i piani) dell'affermazione.",
      st.kind === "lines" ? "Due rette che non si incontrano sono parallele solo se stanno in uno stesso piano; altrimenti sono sghembe." : st.kind === "perpendicularLines" || st.kind === "perpendicularPlane" ? "Una retta è perpendicolare a un piano se è perpendicolare a due rette del piano per il suo piede; ricordati del teorema delle tre perpendicolari." : "Una retta con due punti in un piano ci giace; due piani distinti con un punto in comune si incontrano in una retta.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Distanza minima tra due rette (in virgola mobile, campionando i parametri) e parallelismo delle direzioni. */
function sampledRelation(r: Line, s: Line): Relation {
  const p = P(r[0]);
  const u = sub(P(r[1]), p);
  const q = P(s[0]);
  const v = sub(P(s[1]), q);
  const nu = Math.hypot(...u);
  const nv = Math.hypot(...v);
  const parallel = Math.abs(Math.abs(dot(u, v)) - nu * nv) < 1e-9;
  if (parallel) return "parallele";
  let best = Infinity;
  for (let i = -40; i <= 40; i++) {
    for (let j = -40; j <= 40; j++) {
      const t = i / 20;
      const w = j / 20;
      best = Math.min(best, Math.hypot(p[0] + t * u[0] - q[0] - w * v[0], p[1] + t * u[1] - q[1] - w * v[1], p[2] + t * u[2] - q[2] - w * v[2]));
    }
  }
  return best < 1e-9 ? "incidenti" : "sghembe";
}

function verifyTruth(st: Statement): boolean {
  const distToPlane = (x: V3, pl: Plane): number => {
    const n = normalOf(pl);
    return Math.abs(dot(n, sub(x, P(pl[0] as string)))) / Math.hypot(...n);
  };
  switch (st.kind) {
    case "lines":
      return sampledRelation(st.r, st.s) === st.claim;
    case "linePlane": {
      const d0 = distToPlane(P(st.r[0]), st.plane);
      const d1 = distToPlane(P(st.r[1]), st.plane);
      const rel: LinePlane = d0 < 1e-9 && d1 < 1e-9 ? "giace" : Math.abs(d0 - d1) < 1e-9 ? "parallela" : "incidente";
      return rel === st.claim;
    }
    case "planes": {
      // Paralleli se i vertici del secondo sono tutti alla stessa distanza dal primo, dalla stessa parte.
      const n = normalOf(st.a);
      const ds = st.b.map((x) => dot(n, sub(P(x), P(st.a[0] as string))) / Math.hypot(...n));
      const rel: PlanePlane = ds.every((d) => Math.abs(d - (ds[0] as number)) < 1e-9) ? "paralleli" : "incidenti";
      return rel === st.claim;
    }
    case "perpendicularPlane": {
      // Perpendicolare a due spigoli non paralleli della faccia.
      const u = sub(P(st.r[1]), P(st.r[0]));
      const e1 = sub(P(st.plane[1] as string), P(st.plane[0] as string));
      const e2 = sub(P(st.plane[3] as string), P(st.plane[0] as string));
      return Math.abs(dot(u, e1)) < 1e-9 && Math.abs(dot(u, e2)) < 1e-9;
    }
    case "perpendicularLines": {
      // Pitagora nel triangolo dei tre vertici: retto nel vertice comune.
      const a = Math.hypot(...sub(P(st.r[0]), P(st.r[1])));
      const b = Math.hypot(...sub(P(st.s[1]), P(st.s[0])));
      const c = Math.hypot(...sub(P(st.r[0]), P(st.s[1])));
      return Math.abs(a * a + b * b - c * c) < 1e-9;
    }
  }
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "truefalse") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  return exercise.answer.correct === model.truth && truthOf(model.statement) === model.truth && verifyTruth(model.statement) === model.truth;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A09",
  lesson: "V1.M11.L09",
  title: "Rette e piani nello spazio",
  levels: [1, 2, 3],
  errors: ["GEO.RETTE_SGHEMBE"],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
