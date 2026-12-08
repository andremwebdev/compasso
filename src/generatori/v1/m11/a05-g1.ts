// V1.M11.A05.g1 — Lati, aree e volumi di figure simili (risposta: un numero esatto).
//
// Costruzione all'indietro: si sceglie prima il rapporto di similitudine k (intero o frazione semplice p/q),
// poi la misura nota della prima figura come multiplo della potenza giusta di q, così la risposta è intera.
// k va sempre dalla prima figura alla seconda (seconda = k · prima, per le lunghezze), come nella lezione.
//
// Livello 1: k dato; l'area (k²) o il volume (k³) della seconda figura.
// Livello 2: k da ricavare da due lati corrispondenti (k = p/q); poi area o volume.
// Livello 3: al contrario: dal rapporto delle aree (k²) o dei volumi (k³) si ricava k, poi un lato; oppure
//            dalle aree al volume (k² → k → k³).
//
// Errori tipici, rifatti sui numeri:
//   GEO.SIMILITUDINE            aree o volumi moltiplicati per k (o per k² i volumi), lunghezze per il rapporto
//                               delle aree, k² al posto di k;
//   ALG.COEFFICIENTE_INVERTITO  il rapporto capovolto (diviso invece di moltiplicato).
//
// Verifica: in virgola mobile, con le misure del testo: il rapporto tra risposta e misura nota deve essere
// la potenza giusta del rapporto tra le lunghezze (o la radice del rapporto delle aree o dei volumi).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A05.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);
const LIMIT = 5000;
const MAX_DEN = 125;

/** Le figure: piane (aree) o solide (volumi). */
const PLANE: readonly string[] = ["triangoli", "rettangoli", "trapezi", "esagoni", "rombi"];
const SOLID: readonly string[] = ["cubi", "prismi", "parallelepipedi", "coni", "cilindri"];

type Model =
  /** k dato (o da due lati): da una grandezza di dimensione dim (2 area, 3 volume) all'omologa. */
  | { readonly kind: "scale"; readonly k: Rational; readonly fromSides: boolean; readonly dim: 2 | 3; readonly known: number; readonly figure: string; readonly sides: readonly [number, number] }
  /** Dal rapporto di aree (dim 2) o volumi (dim 3), noti i due valori, a un lato. */
  | { readonly kind: "side"; readonly k: Rational; readonly dim: 2 | 3; readonly measures: readonly [number, number]; readonly known: number; readonly figure: string }
  /** Dalle aree (superfici) al volume. */
  | { readonly kind: "areaToVolume"; readonly k: Rational; readonly areas: readonly [number, number]; readonly known: number; readonly figure: string };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** Un rapporto p/q con p ≠ q, numeri piccoli, in forma ridotta. */
function ratio(rng: Rng_): Rational {
  for (;;) {
    const p = rng.int(1, 5);
    const q = rng.int(1, 5);
    const k = R(p, q);
    if (p !== q && k.d !== 1n) return k;
  }
}

const den = (k: Rational): number => Number(k.d);
const numr = (k: Rational): number => Number(k.n);

function buildLevel1(rng: Rng_): Model {
  const dim = rng.pick([2, 2, 3] as const);
  const k = dim === 2 ? R(rng.int(2, 5)) : R(rng.int(2, 4));
  return { kind: "scale", k, fromSides: false, dim, known: rng.int(2, 30), figure: rng.pick(dim === 2 ? PLANE : SOLID), sides: [1, 1] };
}

function buildLevel2(rng: Rng_): Model {
  const dim = rng.pick([2, 3] as const);
  const k = ratio(rng);
  const q = den(k);
  // La misura nota è un multiplo di q^dim: la risposta viene intera.
  const known = q ** dim * rng.int(1, dim === 2 ? 6 : 3);
  const unit = rng.int(1, 3);
  return { kind: "scale", k, fromSides: true, dim, known, figure: rng.pick(dim === 2 ? PLANE : SOLID), sides: [q * unit, numr(k) * unit] };
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["side2", "side3", "areaToVolume"] as const);
  const k = ratio(rng);
  const p = numr(k);
  const q = den(k);
  if (form === "areaToVolume") {
    const c = rng.int(1, 3);
    return { kind: "areaToVolume", k, areas: [q * q * c, p * p * c], known: q ** 3 * rng.int(1, 2), figure: rng.pick(SOLID) };
  }
  const dim = form === "side2" ? 2 : 3;
  const c = rng.int(1, dim === 2 ? 4 : 2);
  return { kind: "side", k, dim, measures: [q ** dim * c, p ** dim * c], known: q * rng.int(1, 4), figure: rng.pick(dim === 2 ? PLANE : SOLID) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const wrong = wrongAnswers(model);
    // Numeri puliti alla fonte: anche le risposte sbagliate entro i limiti dichiarati.
    const clean = [num(rightValue(model)), ...wrong.map((w) => w.value)].every((v) => {
      const r = v.kind === "num" ? v.value : null;
      return r !== null && Math.abs(Number(r.n)) <= LIMIT && Number(r.d) <= MAX_DEN;
    });
    if (clean && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti ─────────────────────────────

const pw = (k: Rational, e: number): Rational => {
  let out = R(1);
  for (let i = 0; i < e; i++) out = out.mul(k);
  return out;
};

function rightValue(model: Model): Rational {
  switch (model.kind) {
    case "scale":
      return pw(model.k, model.dim).mul(model.known);
    case "side":
      return model.k.mul(model.known);
    case "areaToVolume":
      return pw(model.k, 3).mul(model.known);
  }
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const c: { error: ErrorCode; value: Rational }[] = [];
  switch (model.kind) {
    case "scale":
      c.push({ error: "GEO.SIMILITUDINE", value: model.k.mul(model.known) });
      if (model.dim === 3) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(pw(model.k, model.dim)) });
      if (model.dim === 2) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 3).mul(model.known) });
      break;
    case "side": {
      // Lunghezze moltiplicate per il rapporto delle misure (aree o volumi), o per k².
      const measureRatio = R(model.measures[1], model.measures[0]);
      c.push({ error: "GEO.SIMILITUDINE", value: measureRatio.mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(model.k) });
      if (model.dim === 3) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      break;
    }
    case "areaToVolume":
      c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      c.push({ error: "GEO.SIMILITUDINE", value: model.k.mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(pw(model.k, 3)) });
      break;
  }
  return distinctWrongExpressions(num(rightValue(model)), c.map((w) => ({ error: w.error, value: num(w.value) }))).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const L = (r: Rational | number): string => toLatex(num(r));
const WHAT: Readonly<Record<2 | 3, string>> = { 2: "l'area", 3: "il volume" };
const TAIL = "Scrivi il valore esatto.";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "scale": {
      const pair = `Due ${model.figure} simili`;
      const k = model.fromSides
        ? `${pair} hanno due lati corrispondenti lunghi $${model.sides[0]}$ (nel primo) e $${model.sides[1]}$ (nel secondo).`
        : `${pair} hanno rapporto di similitudine $k = ${L(model.k)}$, dal primo al secondo.`;
      return `${k} ${model.dim === 2 ? "L'area" : "Il volume"} del primo è $${model.known}$. Quanto vale ${WHAT[model.dim]} del secondo? ${TAIL}`;
    }
    case "side":
      return `Due ${model.figure} simili hanno ${model.dim === 2 ? "aree" : "volumi"} $${model.measures[0]}$ (il primo) e $${model.measures[1]}$ (il secondo). Un lato del primo è lungo $${model.known}$. Quanto è lungo il lato corrispondente del secondo? ${TAIL}`;
    case "areaToVolume":
      return `Due ${model.figure} simili hanno superfici di area $${model.areas[0]}$ (il primo) e $${model.areas[1]}$ (il secondo). Il volume del primo è $${model.known}$. Quanto vale il volume del secondo? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  switch (model.kind) {
    case "scale": {
      const first = model.fromSides ? [step(`**Il rapporto di similitudine.** Lato del secondo diviso lato corrispondente del primo:`, `k = \\frac{${model.sides[1]}}{${model.sides[0]}} = ${L(model.k)}`)] : [];
      return [
        ...first,
        step(`**La potenza giusta.** ${model.dim === 2 ? "Le aree stanno nel rapporto $k^2$" : "I volumi stanno nel rapporto $k^3$"} ([[V1.M11.T12]]): $k^${model.dim} = ${L(pw(model.k, model.dim))}$.`),
        step(`**Il conto.**`, `${L(pw(model.k, model.dim))} \\cdot ${model.known} = ${L(right)}`),
      ];
    }
    case "side": {
      const mr = R(model.measures[1], model.measures[0]);
      return [
        step(`**Il rapporto ${model.dim === 2 ? "delle aree" : "dei volumi"}.** È $k^${model.dim}$:`, `k^${model.dim} = \\frac{${model.measures[1]}}{${model.measures[0]}} = ${L(mr)}`),
        step(`**Il rapporto di similitudine.** ${model.dim === 2 ? "La radice quadrata" : "La radice cubica"}: $k = ${L(model.k)}$ (controllo: $(${L(model.k)})^${model.dim} = ${L(mr)}$).`),
        step(`**Il lato.** Le lunghezze stanno nel rapporto $k$:`, `${L(model.k)} \\cdot ${model.known} = ${L(right)}`),
      ];
    }
    case "areaToVolume": {
      const ar = R(model.areas[1], model.areas[0]);
      return [
        step(`**Dalle aree a $k$.** Le superfici stanno nel rapporto $k^2 = \\dfrac{${model.areas[1]}}{${model.areas[0]}} = ${L(ar)}$, quindi $k = ${L(model.k)}$.`),
        step(`**Dai lati ai volumi.** I volumi stanno nel rapporto $k^3 = ${L(pw(model.k, 3))}$.`),
        step(`**Il conto.**`, `${L(pw(model.k, 3))} \\cdot ${model.known} = ${L(right)}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "scale":
      return [
        model.fromSides ? "Prima il rapporto di similitudine: lato del secondo diviso lato del primo." : "Con il rapporto di similitudine $k$, per quale potenza di $k$ si moltiplicano lunghezze, aree e volumi?",
        "Lunghezze per $k$, aree per $k^2$, volumi per $k^3$.",
      ];
    case "side":
      return [`Il rapporto ${model.dim === 2 ? "delle aree" : "dei volumi"} non è $k$: quale potenza di $k$ è?`, `Fai il rapporto ${model.dim === 2 ? "delle aree e la radice quadrata" : "dei volumi e la radice cubica"}: ottieni $k$, poi moltiplica il lato.`];
    case "areaToVolume":
      return ["Dalle aree non passi direttamente ai volumi: ti serve $k$.", "Rapporto delle aree $= k^2$: radice quadrata per $k$, poi $k^3$ per i volumi."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong: wrongAnswers(model), mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = evaluate(exercise.answer.correct);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-9 * Math.max(1, Math.abs(v));
  switch (model.kind) {
    case "scale": {
      const k = model.fromSides ? model.sides[1] / model.sides[0] : model.k.toNumber();
      return close(answer / model.known, k ** model.dim);
    }
    case "side":
      return close((answer / model.known) ** model.dim, model.measures[1] / model.measures[0]);
    case "areaToVolume":
      return close((answer / model.known) ** 2, (model.areas[1] / model.areas[0]) ** 3);
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A05",
  lesson: "V1.M11.L05",
  title: "Figure simili",
  levels: [1, 2, 3],
  errors: ["GEO.SIMILITUDINE", "ALG.COEFFICIENTE_INVERTITO"],
  limits: { maxInteger: LIMIT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
