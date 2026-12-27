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
// Livello 4 «TOL» (risposta `choice`), tre domande in cui le misure non sono date e va scelto l'esponente giusto:
//   - un solido con il raggio (o il lato di base) e l'altezza scalati in modo diverso: come cambia il volume;
//   - un cono, una piramide o un triangolo tagliati parallelamente alla base: la parte sotto rispetto al tutto;
//   - dal rapporto dei volumi a quello delle superfici, o il contrario.
//
// I dati vanno insieme: chi parte da un'altra strada (il lato di un cubo dal suo volume) trova lo stesso numero.
// Un cubo ha volume lato³ e superficie 6·lato²; un rombo ha area al massimo lato²; un solido di superficie S ha
// un volume minore di quello della sfera, S√S/(6√π) ≈ 0,094·S√S. Dove i numeri estratti non vanno bene cambia
// la figura (lati) o la superficie (dalle aree al volume).
//
// Errori tipici, rifatti sui numeri:
//   GEO.SIMILITUDINE            aree o volumi moltiplicati per k (o per k² i volumi), lunghezze per il rapporto
//                               delle aree, k² al posto di k;
//   ALG.COEFFICIENTE_INVERTITO  il rapporto capovolto (diviso invece di moltiplicato).
// Solo al livello 4:
//   GEO.FORMULA_SOLIDO          al quadrato l'altezza invece del raggio;
//   CALC.RAPPORTO_PARTE_TUTTO   la parte rispetto all'altra parte, invece che rispetto al tutto;
//   LOG.ALTRA_DOMANDA           la parte sopra invece di quella sotto, il rapporto tra le lunghezze;
//   LOG.DATI_INSUFFICIENTI      «non si può dire», perché le misure non sono date.
//
// Verifica: in virgola mobile, con le misure del testo: il rapporto tra risposta e misura nota deve essere
// la potenza giusta del rapporto tra le lunghezze (o la radice del rapporto delle aree o dei volumi), e la prima
// figura deve poter avere quelle misure.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { missingData, numberOption, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrongExpressions, noted } from "../../comuni/wrong";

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

const NOT_CUBES: readonly string[] = SOLID.filter((figure) => figure !== "cubi");
/** La lunghezza che si confronta: un cono e un cilindro non hanno lati corrispondenti, hanno il raggio di base. */
const isRound = (figure: string): boolean => figure === "coni" || figure === "cilindri";

/** La figura estratta, se può avere quelle misure; altrimenti un'altra, che con un lato e un'area (o un volume) qualsiasi esiste. */
function fitting(rng: Rng_, figure: string, side: number, measure: number): string {
  if (figure === "cubi" && measure !== side ** 3) return rng.fork("figura").pick(NOT_CUBES);
  if (figure === "rombi" && measure > side ** 2) return rng.fork("figura").pick(PLANE.filter((other) => other !== "rombi"));
  return figure;
}

/** Superfici e volume in unità di q² e q³: un cubo di lato q, oppure un solido un po' allungato (V tra 0,03 e 0,05 volte S√S). */
const SURFACES: Readonly<Record<1 | 2, readonly number[]>> = { 1: [8, 9, 10], 2: [12, 14, 15] };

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
  const figure = fitting(rng, rng.pick(dim === 2 ? PLANE : SOLID), q * unit, known);
  return { kind: "scale", k, fromSides: true, dim, known, figure, sides: [q * unit, numr(k) * unit] };
}

function buildLevel3(rng: Rng_): Model {
  const form = rng.pick(["side2", "side3", "areaToVolume"] as const);
  const k = ratio(rng);
  const p = numr(k);
  const q = den(k);
  if (form === "areaToVolume") {
    const c = rng.int(1, 3);
    const volume = rng.pick([1, 2] as const);
    const drawn = rng.pick(SOLID);
    // Un cubo di volume q³ ha lato q e superficie 6q²; con volume 2q³ non ha un lato razionale: serve un altro solido.
    const figure = drawn === "cubi" && volume === 2 ? rng.fork("figura").pick(NOT_CUBES) : drawn;
    const surface = figure === "cubi" ? 6 : (SURFACES[volume][c - 1] as number);
    return { kind: "areaToVolume", k, areas: [q * q * surface, p * p * surface], known: q ** 3 * volume, figure };
  }
  const dim = form === "side2" ? 2 : 3;
  const c = rng.int(1, dim === 2 ? 4 : 2);
  const known = q * rng.int(1, 4);
  const figure = fitting(rng, rng.pick(dim === 2 ? PLANE : SOLID), known, q ** dim * c);
  return { kind: "side", k, dim, measures: [q ** dim * c, p ** dim * c], known, figure };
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
  // «Da ax = b si divide per a» qui non spiega niente (D04-03).
  const TURNED = "Il rapporto di similitudine è usato al contrario: dove hai diviso si moltiplica, o viceversa. Il controllo: se la seconda figura è più grande, le sue misure devono essere maggiori.";
  const c: { error: ErrorCode; value: Rational; note?: string }[] = [];
  switch (model.kind) {
    case "scale":
      c.push({ error: "GEO.SIMILITUDINE", value: model.k.mul(model.known) });
      if (model.dim === 3) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(pw(model.k, model.dim)), note: TURNED });
      if (model.dim === 2) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 3).mul(model.known) });
      break;
    case "side": {
      // Lunghezze moltiplicate per il rapporto delle misure (aree o volumi), o per k².
      const measureRatio = R(model.measures[1], model.measures[0]);
      c.push({ error: "GEO.SIMILITUDINE", value: measureRatio.mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(model.k), note: TURNED });
      if (model.dim === 3) c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      // La metà del rapporto delle aree al posto della radice. Senza, le domande dalle aree al lato non uscivano mai (D01-10).
      else c.push({ error: "GEO.SIMILITUDINE", value: measureRatio.div(2).mul(model.known), note: "Il rapporto dei lati è la **radice quadrata** del rapporto delle aree, non la metà: se le aree stanno come $9$ a $1$, i lati stanno come $3$ a $1$." });
      break;
    }
    case "areaToVolume":
      c.push({ error: "GEO.SIMILITUDINE", value: pw(model.k, 2).mul(model.known) });
      c.push({ error: "GEO.SIMILITUDINE", value: model.k.mul(model.known) });
      c.push({ error: "ALG.COEFFICIENTE_INVERTITO", value: R(model.known).div(pw(model.k, 3)), note: TURNED });
      break;
  }
  return distinctWrongExpressions(num(rightValue(model)), c.map((w) => ({ ...w, value: num(w.value) }))).slice(0, 4);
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
        ? `${pair} hanno ${isRound(model.figure) ? "raggi di base" : "due lati corrispondenti"} lunghi $${model.sides[0]}$ (nel primo) e $${model.sides[1]}$ (nel secondo).`
        : `${pair} hanno rapporto di similitudine $k = ${L(model.k)}$, dal primo al secondo.`;
      return `${k} ${model.dim === 2 ? "L'area" : "Il volume"} del primo è $${model.known}$. Quanto vale ${WHAT[model.dim]} del secondo? ${TAIL}`;
    }
    case "side":
      return `Due ${model.figure} simili hanno ${model.dim === 2 ? "aree" : "volumi"} $${model.measures[0]}$ (il primo) e $${model.measures[1]}$ (il secondo). ${isRound(model.figure) ? `Il raggio di base del primo è lungo $${model.known}$. Quanto è lungo quello del secondo?` : `Un lato del primo è lungo $${model.known}$. Quanto è lungo il lato corrispondente del secondo?`} ${TAIL}`;
    case "areaToVolume":
      return `Due ${model.figure} simili hanno superfici di area $${model.areas[0]}$ (il primo) e $${model.areas[1]}$ (il secondo). Il volume del primo è $${model.known}$. Quanto vale il volume del secondo? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const right = rightValue(model);
  switch (model.kind) {
    case "scale": {
      const first = model.fromSides ? [step(`**Il rapporto di similitudine.** ${isRound(model.figure) ? "Raggio del secondo diviso raggio del primo" : "Lato del secondo diviso lato corrispondente del primo"}:`, `k = \\frac{${model.sides[1]}}{${model.sides[0]}} = ${L(model.k)}`)] : [];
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
        step(`**${isRound(model.figure) ? "Il raggio" : "Il lato"}.** Le lunghezze stanno nel rapporto $k$:`, `${L(model.k)} \\cdot ${model.known} = ${L(right)}`),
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
        model.fromSides ? `Prima il rapporto di similitudine: ${isRound(model.figure) ? "raggio del secondo diviso raggio del primo" : "lato del secondo diviso lato del primo"}.` : "Con il rapporto di similitudine $k$, per quale potenza di $k$ si moltiplicano lunghezze, aree e volumi?",
        "Lunghezze per $k$, aree per $k^2$, volumi per $k^3$.",
      ];
    case "side":
      return [`Il rapporto ${model.dim === 2 ? "delle aree" : "dei volumi"} non è $k$: quale potenza di $k$ è?`, `Fai il rapporto ${model.dim === 2 ? "delle aree e la radice quadrata" : "dei volumi e la radice cubica"}: ottieni $k$, poi moltiplica ${isRound(model.figure) ? "il raggio" : "il lato"}.`];
    case "areaToVolume":
      return ["Dalle aree non passi direttamente ai volumi: ti serve $k$.", "Rapporto delle aree $= k^2$: radice quadrata per $k$, poi $k^3$ per i volumi."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  return { prompt: promptOf(model), answer: { kind: "number", correct: num(rightValue(model)), wrong: wrongAnswers(model), mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Un solido con la base scalata di `a` (lunghezze) e l'altezza di `b`: di quanto cambia il volume. */
  | { readonly kind: "stretch"; readonly solid: Stretched; readonly a: Rational; readonly b: Rational; readonly skip: boolean }
  /** Una figura con il vertice tagliata parallelamente alla base, a k·altezza dal vertice: la parte sotto (o sopra) rispetto al tutto. */
  | { readonly kind: "cut"; readonly shape: CutShape; readonly k: Rational; readonly ask: "lower" | "upper"; readonly skip: boolean }
  /** Solidi simili: dal rapporto dei volumi a quello delle superfici, o il contrario. */
  | { readonly kind: "powers"; readonly k: Rational; readonly from: 2 | 3; readonly solids: string; readonly skip: boolean };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;
type Stretched = "cilindro" | "cono" | "prisma" | "piramide";
type CutShape = "cono" | "piramide" | "triangolo";

const STRETCHED: Readonly<Record<Stretched, { readonly side: string; readonly base: string; readonly volume: string }>> = {
  cilindro: { side: "Il raggio di base di un cilindro", base: "\\pi r^2", volume: "V = \\pi r^2 h" },
  cono: { side: "Il raggio di base di un cono", base: "\\pi r^2", volume: "V = \\frac13 \\pi r^2 h" },
  prisma: { side: "Il lato di base di un prisma retto a base quadrata", base: "r^2", volume: "V = r^2 h" },
  piramide: { side: "Il lato di base di una piramide a base quadrata", base: "r^2", volume: "V = \\frac13 r^2 h" },
};
const BASE_SCALES: readonly Rational[] = [R(2), R(3), R(4), R(1, 2), R(1, 3)];
const HEIGHT_SCALES: readonly Rational[] = [R(2), R(3), R(4), R(1, 2), R(1, 3), R(1, 4)];
const CUTS: readonly Rational[] = [R(1, 2), R(1, 3), R(2, 3), R(1, 4), R(3, 4), R(1, 5), R(2, 5)];
const SIMILAR_SOLIDS: readonly string[] = ["cubi", "coni simili", "cilindri simili", "piramidi simili"];
const SCALES: readonly Rational[] = [R(2), R(3), R(4), R(5), R(10), R(3, 2), R(4, 3), R(5, 2), R(5, 3)];

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  const skip = rng.bool();
  switch (kind) {
    case "stretch":
      return { kind, solid: rng.pick(["cilindro", "cilindro", "cono", "prisma", "piramide"] as const), a: rng.pick(BASE_SCALES), b: rng.pick(HEIGHT_SCALES), skip };
    case "cut":
      return { kind, shape: rng.pick(["cono", "piramide", "triangolo"] as const), k: rng.pick(CUTS), ask: rng.pick(["lower", "lower", "upper"] as const), skip };
    case "powers":
      return { kind, k: rng.pick(SCALES), from: rng.pick([2, 3] as const), solids: rng.pick(SIMILAR_SOLIDS), skip };
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["stretch", "stretch", "cut", "powers"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    // Base e altezza scalate allo stesso modo danno solidi simili: è la domanda dei livelli 1-3.
    if (model.kind === "stretch" && model.a.eq(model.b)) continue;
    if (tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

const cutDim = (shape: CutShape): 2 | 3 => (shape === "triangolo" ? 2 : 3);

function tolValue(model: TolModel): Rational {
  switch (model.kind) {
    case "stretch":
      return pw(model.a, 2).mul(model.b);
    case "cut": {
      const top = pw(model.k, cutDim(model.shape));
      return model.ask === "upper" ? top : R(1).sub(top);
    }
    case "powers":
      return pw(model.k, model.from === 3 ? 2 : 3);
  }
}

const FACTOR_WORDS: Readonly<Record<string, string>> = { "1": "resta uguale", "2": "raddoppia", "3": "triplica", "4": "diventa il quadruplo", "1/2": "si dimezza", "1/3": "diventa un terzo", "1/4": "diventa un quarto" };
/** Come cambia una grandezza moltiplicata per f: «raddoppia», «diventa 12 volte quello iniziale». */
function factorText(f: Rational): string {
  const words = FACTOR_WORDS[f.toString()];
  if (words) return words;
  return f.isInteger() ? `diventa $${f.toString()}$ volte quello iniziale` : `diventa ${f.n === 1n ? "" : "i "}$${big(f)}$ di quello iniziale`;
}
const big = (r: Rational): string => L(r).replace(/\\frac/g, "\\dfrac");

const optionOf = (model: TolModel, value: Rational): TolOption => (model.kind === "stretch" ? { text: factorText(value), key: value.toString() } : numberOption(value));

function tolSlips(model: TolModel): TolSlip[] {
  const slip = (error: ErrorCode, value: Rational): TolSlip => ({ ...optionOf(model, value), error });
  switch (model.kind) {
    case "stretch": {
      const { a, b, skip } = model;
      const notSimilar = "Qui raggio e altezza cambiano in modo **diverso**: le due figure non sono simili, e la regola del cubo non vale. Si torna alla formula: nel volume il raggio è al quadrato, l'altezza no.";
      const cube = noted(slip("GEO.SIMILITUDINE", pw(a, 3)), notSimilar);
      return [
        // L'area di base scalata come il raggio.
        noted(slip("GEO.SIMILITUDINE", a.mul(b)), notSimilar),
        // Il quadrato sulla dimensione sbagliata.
        slip("GEO.FORMULA_SOLIDO", a.mul(b).mul(b)),
        skip ? cube : missingData("dipende dalle misure iniziali"),
        noted(slip("GEO.SIMILITUDINE", pw(a, 2).mul(b).mul(b)), notSimilar),
        cube,
        missingData("dipende dalle misure iniziali"),
      ];
    }
    case "cut": {
      const { k, ask, shape, skip } = model;
      const dim = cutDim(shape);
      const one = R(1);
      const top = pw(k, dim);
      const other = pw(k, dim === 3 ? 2 : 3);
      const partToPart = slip("CALC.RAPPORTO_PARTE_TUTTO", ask === "lower" ? one.sub(top).div(top) : top.div(one.sub(top)));
      return ask === "lower"
        ? [
            slip("GEO.SIMILITUDINE", one.sub(k)),
            slip("LOG.ALTRA_DOMANDA", top),
            // La parte sotto presa come una figura simile, di rapporto 1 − k.
            skip ? slip("GEO.SIMILITUDINE", pw(one.sub(k), dim)) : null,
            slip("GEO.SIMILITUDINE", one.sub(other)),
            // Il rapporto tra la parte sopra e quella sotto.
            slip("CALC.RAPPORTO_PARTE_TUTTO", top.div(one.sub(top))),
            // Più grandi della giusta: il cono piccolo con l'1/3 contato due volte, e la parte sotto confrontata con quella sopra.
            dim === 3 ? slip("GEO.FORMULA_SOLIDO", one.sub(top.div(3))) : slip("GEO.FORMULA_SOLIDO", one.sub(top.div(2))),
            slip("CALC.RAPPORTO_PARTE_TUTTO", one.sub(top).div(top)),
          ]
        : [slip("GEO.SIMILITUDINE", k), slip("LOG.ALTRA_DOMANDA", one.sub(top)), skip ? null : partToPart, slip("GEO.SIMILITUDINE", other), partToPart, slip("ALG.COEFFICIENTE_INVERTITO", one.div(top))];
    }
    case "powers": {
      const { k, from, skip } = model;
      const given = pw(k, from);
      const inverse = slip("ALG.COEFFICIENTE_INVERTITO", pw(k, from === 3 ? 2 : 3).inv());
      return [
        slip("GEO.SIMILITUDINE", given),
        // Fermarsi al rapporto tra le lunghezze.
        slip("LOG.ALTRA_DOMANDA", k),
        skip ? null : missingData("le misure non sono date"),
        // I volumi stanno alle superfici come 3 sta a 2.
        slip("GEO.SIMILITUDINE", from === 3 ? given.mul(R(2, 3)) : given.mul(R(3, 2))),
        inverse,
      ];
    }
  }
}

function tolAnswer(model: TolModel): Extract<AnswerSpec, { kind: "choice" }> {
  const correct = optionOf(model, tolValue(model));
  return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, tolSlips(model)) };
}

/** Il punto del taglio: «a metà dell'altezza», «a 1/3 dell'altezza dal vertice». */
const cutPlace = (k: Rational): string => (k.eq(R(1, 2)) ? "a metà dell'altezza" : `a una distanza dal vertice uguale a $${big(k)}$ dell'altezza`);

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "stretch":
      return `${STRETCHED[model.solid].side} ${factorText(model.a)} e l'altezza ${factorText(model.b)}. Il volume:`;
    case "cut": {
      const { shape, k, ask } = model;
      if (shape === "triangolo") {
        const part = ask === "lower" ? "del trapezio che resta sotto" : "del triangolo più piccolo, sopra la retta,";
        return `Un triangolo è tagliato da una retta parallela alla base, ${cutPlace(k)}. Il rapporto tra l'area ${part} e quella del triangolo intero è:`;
      }
      const one = shape === "cono" ? "Un cono è tagliato" : "Una piramide è tagliata";
      const small = shape === "cono" ? "del cono più piccolo, sopra il piano," : "della piramide più piccola, sopra il piano,";
      return `${one} da un piano parallelo alla base, ${cutPlace(k)}. Il rapporto tra il volume ${ask === "lower" ? "della parte che resta sotto" : small} e quello ${shape === "cono" ? "del cono intero" : "della piramide intera"} è:`;
    }
    case "powers": {
      const [known, wanted] = model.from === 3 ? ["i volumi", "le superfici"] : ["le superfici", "i volumi"];
      return `Il rapporto tra ${known} di due ${model.solids} è $${big(pw(model.k, model.from))}$. Il rapporto tra ${wanted}, nello stesso ordine, è:`;
    }
  }
}

/** Un fattore dentro un prodotto: 2, \left(\frac12\right). */
const inside = (r: Rational): string => (r.isInteger() ? r.toString() : `\\left(${L(r)}\\right)`);

function tolSteps(model: TolModel): SolutionStep[] {
  const answer = tolValue(model);
  switch (model.kind) {
    case "stretch": {
      const { solid, a, b } = model;
      const { base, volume } = STRETCHED[solid];
      const r = base.includes("pi") ? "il raggio" : "il lato di base";
      return [
        step(`**La formula.** Chiama $r$ ${r} e $h$ l'altezza: nel volume $r$ è al quadrato, $h$ no.`, volume),
        step(`**La base.** Le lunghezze della base si moltiplicano per $${L(a)}$, quindi la sua area per il quadrato:`, `${inside(a)}^2 = ${L(pw(a, 2))}`),
        step(`**Il volume.** L'altezza si moltiplica per $${L(b)}$. Le misure iniziali non servono, perché restano le stesse in tutti e due i volumi:`, `${L(pw(a, 2))} \\cdot ${L(b)} = ${L(answer)}`),
        step(`**La risposta.** Il volume ${factorText(answer)}. Il nuovo solido non è simile al primo, perché base e altezza cambiano in modo diverso: la regola del cubo qui non vale.`),
      ];
    }
    case "cut": {
      const { shape, k, ask } = model;
      const dim = cutDim(shape);
      const [small, whole, what] = shape === "triangolo" ? ["il triangolo sopra la retta", "triangolo intero", "le aree"] : shape === "cono" ? ["il cono sopra il piano", "cono intero", "i volumi"] : ["la piramide sopra il piano", "piramide intera", "i volumi"];
      const top = pw(k, dim);
      return [
        step(`**La figura simile.** Il taglio è parallelo alla base, quindi ${small} è simile ${shape === "piramide" ? "alla" : "al"} ${whole}. Il rapporto di similitudine è quello tra le altezze, $k = ${L(k)}$.`),
        step(`**La parte sopra.** Con il rapporto $k$ tra le lunghezze, ${what} stanno nel rapporto $k^${dim}$${dim === 2 ? " ([[V1.M11.T12]])" : ""}:`, `\\left(${L(k)}\\right)^${dim} = ${L(top)}`),
        ask === "lower"
          ? step("**La parte sotto.** Non è simile al tutto: si trova per differenza.", `1 - ${L(top)} = ${L(answer)}`)
          : step(`**Attento alla domanda.** Si chiede la parte sopra rispetto al tutto, $${L(top)}$; la parte sotto è il resto, $${L(R(1).sub(top))}$.`),
      ];
    }
    case "powers": {
      const { k, from } = model;
      const given = pw(k, from);
      const to = from === 3 ? 2 : 3;
      const text = L(k);
      const base = k.isInteger() ? text : `\\left(${text}\\right)`;
      return [
        step(`**Che potenza è.** Con il rapporto di similitudine $k$ tra le lunghezze, le superfici stanno nel rapporto $k^2$ e i volumi nel rapporto $k^3$.`),
        step(`**Prima $k$.** Dal rapporto ${from === 3 ? "dei volumi con la radice cubica" : "delle superfici con la radice quadrata"}:`, `k^${from} = ${L(given)} \\quad\\Longrightarrow\\quad k = ${text}`),
        step(`**Poi ${to === 2 ? "il quadrato" : "il cubo"}.** Le misure dei due solidi non servono.`, `k^${to} = ${base}^${to} = ${L(answer)}`),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "stretch":
      return ["Nella formula del volume le due misure non hanno lo stesso esponente.", "Moltiplica l'area di base per il quadrato del fattore, e l'altezza per il suo fattore."];
    case "cut":
      return ["La parte tagliata via, con il vertice, è simile alla figura intera: con quale rapporto?", `${model.shape === "triangolo" ? "Le aree stanno nel rapporto $k^2$" : "I volumi stanno nel rapporto $k^3$"}; la parte sotto è quello che manca per arrivare a $1$.`];
    case "powers":
      return ["Il rapporto dato è una potenza del rapporto di similitudine $k$: quale?", "Trova prima $k$ con una radice, poi fai la potenza che serve."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/** Volume (o area, con dim 2) tra due distanze dal vertice: tante strisce sottili, larghe quanto la distanza. */
function slabs(dim: 2 | 3, from: number, to: number, n = 4000): number {
  let sum = 0;
  for (let i = 0; i < n; i++) sum += (from + ((i + 0.5) * (to - from)) / n) ** (dim - 1) * ((to - from) / n);
  return sum;
}

/** Le misure si inventano, si calcolano le due figure in virgola mobile (a fette) e si fa il rapporto. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  const value = tolValue(model);
  if (answer.kind !== "choice" || answer.correct !== optionOf(model, value).text) return false;
  const near = (measured: number): boolean => Math.abs(measured - value.toNumber()) < 1e-5 * Math.max(1, value.toNumber());
  switch (model.kind) {
    case "stretch": {
      const pointed = model.solid === "cono" || model.solid === "piramide";
      const unit = model.solid === "cono" || model.solid === "cilindro" ? Math.PI : 1;
      // Il volume a fette: raggio (o lato) costante, oppure che cresce dal vertice alla base.
      const volume = (r: number, h: number): number => {
        const n = 4000;
        let sum = 0;
        for (let i = 0; i < n; i++) sum += unit * (pointed ? (r * (i + 0.5)) / n : r) ** 2 * (h / n);
        return sum;
      };
      const [r, h] = [1.3, 2.9];
      return near(volume(r * model.a.toNumber(), h * model.b.toNumber()) / volume(r, h));
    }
    case "cut": {
      const k = model.k.toNumber();
      const dim = cutDim(model.shape);
      return near((model.ask === "lower" ? slabs(dim, k, 1) : slabs(dim, 0, k)) / slabs(dim, 0, 1));
    }
    case "powers": {
      // Due cubi: lo spigolo del secondo è 1, quello del primo si trova per bisezione dal rapporto dato.
      const [volume, surface] = [(s: number) => s * s * s, (s: number) => 6 * s * s];
      const [known, wanted] = model.from === 3 ? [volume, surface] : [surface, volume];
      const target = pw(model.k, model.from).toNumber();
      let [low, high] = [0, 100];
      for (let i = 0; i < 100; i++) {
        const middle = (low + high) / 2;
        if (known(middle) / known(1) < target) low = middle;
        else high = middle;
      }
      return near(wanted(low) / wanted(1));
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Vero se la prima figura può avere davvero le misure del testo. */
function exists(model: Model): boolean {
  if (model.kind === "areaToVolume") {
    const [surface, volume] = [model.areas[0], model.known];
    return model.figure === "cubi" ? (surface / 6) ** 3 === volume ** 2 : 36 * Math.PI * volume ** 2 < surface ** 3;
  }
  if (model.kind === "scale" && !model.fromSides) return true;
  const [side, measure] = model.kind === "scale" ? [model.sides[0], model.known] : [model.known, model.measures[0]];
  return !(model.figure === "cubi" && measure !== side ** 3) && !(model.figure === "rombi" && measure > side ** 2);
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  if (!exists(model)) return false;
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
  levels: [1, 2, 3, 4],
  errors: ["GEO.SIMILITUDINE", "ALG.COEFFICIENTE_INVERTITO", "GEO.FORMULA_SOLIDO", "CALC.RAPPORTO_PARTE_TUTTO", "LOG.DATI_INSUFFICIENTI", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: LIMIT, maxDenominator: MAX_DEN },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
