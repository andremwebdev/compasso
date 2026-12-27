// V1.M11.A07.g1 — Perimetri e aree di poligoni e del settore circolare (risposta: un numero esatto, con
// radicali o con π).
//
// Costruzione all'indietro: si sceglie prima la figura con misure che danno conti esatti (angoli notevoli
// per i parallelogrammi, terne pitagoriche per trapezi e rombi, angoli multipli di 15° per i settori), poi
// si scrive il testo con i dati e si calcola l'area con la formula della lezione V1.M11.L07.
//
// Livello 1: parallelogramma con base, lato obliquo e angolo acuto di 30° o 60°; settore circolare con il
//            raggio e l'angolo in gradi (multiplo di 15°).
// Livello 2: trapezio isoscele dalle basi e dal lato obliquo (prima l'altezza con Pitagora); triangolo
//            equilatero o esagono regolare dal lato (altezza o apotema con Pitagora).
// Livello 3: rombo dal lato e da una diagonale (metà dell'altra diagonale con Pitagora); triangolo isoscele
//            dalla base e dal lato obliquo, con l'altezza irrazionale.
// Livello 4 «TOL», corone circolari e settori:
//   - l'area di una corona dai raggi, dai diametri, oppure dal cerchio interno e dalla larghezza;
//   - il pezzo di corona dentro un angolo al centro;
//   - il raggio interno, se la corona ha area n volte quella del cerchio interno;
//   - il raggio del cerchio con la stessa area di una corona.
//
// Errori tipici, rifatti sui numeri:
//   GEO.LATO_ALTEZZA         il lato obliquo (o il lato, per l'apotema) usato come altezza;
//   TRIG.SENO_COSENO         l'altezza del parallelogramma con il coseno invece del seno;
//   TRIG.GRADI_RADIANTI      nel settore i gradi nella formula dei radianti (½r²·60);
//   GEO.SETTORE_ARCO         la lunghezza dell'arco al posto dell'area del settore;
//   GEO.PITAGORA_IPOTENUSA   nel triangolo rettangolo dell'altezza i quadrati sommati invece che sottratti;
//   ALG.RADICE_SOMMA         √(l² − m²) = l − m.
// Solo al livello 4:
//   ALG.QUADRATO_BINOMIO       (R − r)² al posto di R² − r²;
//   GEO.RAGGIO_DIAMETRO        il diametro preso per raggio, o la larghezza aggiunta una volta sola al diametro;
//   GEO.FORMULA_SOLIDO         2πr al posto di πr²; l'area senza dividere per 2 (livelli 2 e 3);
//   GEO.SIMILITUDINE           il raggio diviso come l'area;
//   CALC.RAPPORTO_PARTE_TUTTO  il cerchio interno come 1/n del cerchio grande, invece di 1/(n + 1);
//   GEO.PITAGORA_IPOTENUSA     i quadrati dei raggi sommati invece che sottratti;
//   LOG.ALTRA_DOMANDA          il cerchio grande intero, la corona intera, il cerchio con l'area della corona.
//
// Verifica: con le coordinate. Si mettono i vertici nel piano (in virgola mobile) e si calcola l'area con la
// formula di Gauss (dell'allacciamento delle scarpe); il settore si misura sommando tanti triangolini sottili.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { simplify } from "../../../motore/algebra/simplify";
import { evaluate, mul, num, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { chain } from "../../comuni/analytic";
import { step } from "../../comuni/equations";
import { degLatex } from "../../comuni/geometry";
import { radians, smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A07.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  | { readonly kind: "parallelogram"; readonly base: number; readonly slant: number; readonly angle: 30 | 60 }
  /** Settore: raggio e angolo in gradi (multiplo di 15°). */
  | { readonly kind: "sector"; readonly radius: number; readonly angle: number }
  /** Trapezio isoscele: base minore, metà della differenza delle basi e altezza da una terna (k·(x, y, z)). */
  | { readonly kind: "trapezoid"; readonly small: number; readonly half: number; readonly height: number; readonly slant: number }
  | { readonly kind: "regular"; readonly sides: 3 | 6; readonly side: number }
  /** Rombo: semidiagonali da una terna, lato = ipotenusa. */
  | { readonly kind: "rhombus"; readonly halfD: number; readonly halfd: number; readonly side: number }
  | { readonly kind: "isosceles"; readonly base: number; readonly slant: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const TRIPLES: readonly (readonly [number, number, number])[] = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 6, 10],
  [6, 8, 10],
];

/** Per i rombi, più terne (la diagonale data è il doppio del primo numero). */
const RHOMBUS_TRIPLES: readonly (readonly [number, number, number])[] = [
  ...TRIPLES,
  [7, 24, 25],
  [24, 7, 25],
  [8, 15, 17],
  [15, 8, 17],
  [9, 12, 15],
  [12, 9, 15],
];

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    if (rng.bool()) return { kind: "parallelogram", base: rng.int(3, 20), slant: 2 * rng.int(1, 8), angle: rng.pick([30, 60] as const) };
    return { kind: "sector", radius: rng.int(2, 12), angle: 15 * rng.int(1, 22) };
  }
  if (level === 2) {
    if (rng.bool()) {
      const [x, y, z] = rng.pick(TRIPLES);
      const k = rng.int(1, 2);
      return { kind: "trapezoid", small: rng.int(2, 12), half: x * k, height: y * k, slant: z * k };
    }
    return { kind: "regular", sides: rng.pick([3, 6] as const), side: 2 * rng.int(1, 9) };
  }
  if (rng.bool()) {
    const [x, y, z] = rng.pick(RHOMBUS_TRIPLES);
    const k = rng.int(1, 4);
    return { kind: "rhombus", halfD: x * k, halfd: y * k, side: z * k };
  }
  for (;;) {
    const base = 2 * rng.int(1, 9);
    const slant = rng.int(base / 2 + 1, base / 2 + 10);
    if (!Surd.sqrt(slant * slant - (base / 2) ** 2).isRational()) return { kind: "isosceles", base, slant };
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    const { right, wrong } = answers(model);
    if ([right, ...wrong.map((w) => w.value)].every((v) => smallNumbers(v, 2000)) && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

const half = Rational.of(1, 2);
const S = (n: number | Rational): Surd => Surd.from(typeof n === "number" ? R(n) : n);
/** sin e cos di 30° e 60°. */
const sinOf = (a: 30 | 60): Surd => (a === 30 ? S(half) : Surd.sqrt(3).div(2));
const cosOf = (a: 30 | 60): Surd => (a === 30 ? Surd.sqrt(3).div(2) : S(half));

/** Altezza dal lato «l» e dal cateto «m» del triangolo rettangolo dell'altezza, giusta e con i due errori. */
function heightChoices(l: number, m: number): { right: Surd; pythagoras: Surd; rootSum: Surd } {
  return { right: Surd.sqrt(l * l - m * m), pythagoras: Surd.sqrt(l * l + m * m), rootSum: S(l - m) };
}

function answers(model: Model): { right: Expr; wrong: ExpectedWrong<Expr>[] } {
  let right: Expr;
  const c: { error: ErrorCode; value: Expr | null; note?: string }[] = [];
  const s = (value: Surd): Expr | null => (value.sign() > 0 ? surdExpr(value) : null);
  switch (model.kind) {
    case "parallelogram": {
      const b = S(model.base);
      right = surdExpr(b.mul(sinOf(model.angle)).mul(model.slant));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(b.mul(model.slant)) });
      c.push({ error: "TRIG.SENO_COSENO", value: s(b.mul(cosOf(model.angle)).mul(model.slant)) });
      break;
    }
    case "sector": {
      const r2 = model.radius * model.radius;
      const fraction = R(model.angle, 360);
      right = radians(fraction.mul(r2));
      // I gradi nella formula dei radianti, ½r²x; la lunghezza dell'arco al posto dell'area.
      c.push({ error: "TRIG.GRADI_RADIANTI", value: num(R(model.angle * r2, 2)) });
      c.push({ error: "GEO.SETTORE_ARCO", value: radians(fraction.mul(2 * model.radius)) });
      break;
    }
    case "trapezoid": {
      const sumBases = 2 * model.small + 2 * model.half;
      const area = (h: Surd): Surd => h.mul(sumBases).div(2);
      const h = heightChoices(model.slant, model.half);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.slant))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
    case "regular": {
      // Altezza del triangolo equilatero, o apotema dell'esagono (altezza di un triangolo equilatero di lato s).
      const h = heightChoices(model.side, model.side / 2);
      const area = (a: Surd): Surd => (model.sides === 3 ? a.mul(model.side).div(2) : a.mul(6 * model.side).div(2));
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.side))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
    case "rhombus": {
      const D = 2 * model.halfD;
      const area = (halfOther: Surd): Surd => halfOther.mul(2).mul(D).div(2);
      const h = heightChoices(model.side, model.halfD);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      // Il lato usato come altezza: lato per lato.
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(S(model.side * model.side)) });
      break;
    }
    case "isosceles": {
      const h = heightChoices(model.slant, model.base / 2);
      const area = (a: Surd): Surd => a.mul(model.base).div(2);
      right = surdExpr(area(h.right));
      c.push({ error: "GEO.LATO_ALTEZZA", value: s(area(S(model.slant))) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: s(area(h.pythagoras)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: s(area(h.rootSum)) });
      break;
    }
  }
  return { right, wrong: distinctWrongExpressions(right, c.map((w) => (w.value === null ? null : { ...w, value: w.value }))).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il valore esatto.";

function promptOf(model: Model): string {
  switch (model.kind) {
    case "parallelogram":
      return `Un parallelogramma ha la base lunga $${model.base}$, il lato obliquo lungo $${model.slant}$ e l'angolo tra i due di $${degLatex(model.angle)}$. Quanto vale la sua area? ${TAIL}`;
    case "sector":
      return `Un settore circolare ha raggio $${model.radius}$ e angolo al centro di $${degLatex(model.angle)}$. Quanto vale la sua area? ${TAIL}`;
    case "trapezoid":
      return `Un trapezio isoscele ha le basi lunghe $${model.small + 2 * model.half}$ e $${model.small}$ e i lati obliqui lunghi $${model.slant}$. Quanto vale la sua area? ${TAIL}`;
    case "regular":
      return `Quanto vale l'area di ${model.sides === 3 ? "un triangolo equilatero" : "un esagono regolare"} di lato $${model.side}$? ${TAIL}`;
    case "rhombus":
      return `Un rombo ha il lato lungo $${model.side}$ e una diagonale lunga $${2 * model.halfD}$. Quanto vale la sua area? ${TAIL}`;
    case "isosceles":
      return `Un triangolo isoscele ha la base lunga $${model.base}$ e i lati obliqui lunghi $${model.slant}$. Quanto vale la sua area? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const { right } = answers(model);
  const R_ = toLatex(right);
  switch (model.kind) {
    case "parallelogram": {
      const h = sinOf(model.angle).mul(model.slant);
      return [
        step(`**L'altezza.** È la distanza tra la base e il lato opposto, non il lato obliquo: nel triangolo rettangolo che forma con il lato obliquo, è il cateto opposto all'angolo di $${degLatex(model.angle)}$.`, `h = ${model.slant} \\sin ${degLatex(model.angle)} = ${surdLatex(h)}`),
        step("**L'area.** Base per altezza:", `${model.base} \\cdot ${surdLatex(h)} = ${R_}`),
      ];
    }
    case "sector":
      return [
        step(`**La frazione di cerchio.** Il settore è la parte $\\frac{${model.angle}}{360}$ del cerchio, che ha area $\\pi r^2 = ${toLatex(radians(R(model.radius * model.radius)))}$.`),
        step("**Il conto.**", `\\frac{${model.angle}}{360} \\cdot ${toLatex(radians(R(model.radius * model.radius)))} = ${R_}`),
      ];
    case "trapezoid": {
      const big = model.small + 2 * model.half;
      return [
        step(`**Le proiezioni.** Le altezze dai vertici della base minore staccano sulla base maggiore due segmenti uguali:`, `\\frac{${big} - ${model.small}}{2} = ${model.half}`),
        step(`**L'altezza.** Nel triangolo rettangolo con ipotenusa il lato obliquo (Pitagora, i quadrati si sottraggono):`, `h = \\sqrt{${model.slant}^2 - ${model.half}^2} = ${model.height}`),
        step("**L'area.**", `\\frac{(${big} + ${model.small}) \\cdot ${model.height}}{2} = ${R_}`),
      ];
    }
    case "regular": {
      const h = Surd.sqrt(model.side * model.side - (model.side / 2) ** 2);
      const what = model.sides === 3 ? "L'altezza" : "L'apotema";
      return [
        step(`**${what}.** ${model.sides === 3 ? "L'altezza cade nel punto medio della base" : "Dal centro l'esagono si divide in sei triangoli equilateri di lato $" + model.side + "$; l'apotema è la loro altezza, che cade nel punto medio del lato"}: con Pitagora`, `\\sqrt{${model.side}^2 - ${model.side / 2}^2} = ${surdLatex(h)}`),
        model.sides === 3
          ? step("**L'area.** Base per altezza diviso $2$:", `\\frac{${model.side} \\cdot ${surdLatex(h)}}{2} = ${R_}`)
          : step(`**L'area.** Perimetro per apotema diviso $2$ (il perimetro è $${6 * model.side}$):`, `\\frac{${6 * model.side} \\cdot ${surdLatex(h)}}{2} = ${R_}`),
      ];
    }
    case "rhombus":
      return [
        step("**Le diagonali.** Le diagonali del rombo sono perpendicolari e si dividono a metà: il lato e le due semidiagonali formano un triangolo rettangolo con ipotenusa il lato."),
        step("**L'altra semidiagonale.** Con Pitagora:", `\\sqrt{${model.side}^2 - ${model.halfD}^2} = ${model.halfd}`),
        step(`**L'area.** Le diagonali sono $${2 * model.halfD}$ e $${2 * model.halfd}$:`, `\\frac{${2 * model.halfD} \\cdot ${2 * model.halfd}}{2} = ${R_}`),
      ];
    case "isosceles": {
      const h = Surd.sqrt(model.slant * model.slant - (model.base / 2) ** 2);
      return [
        step("**L'altezza.** Nel triangolo isoscele l'altezza sulla base cade nel suo punto medio: con Pitagora, nel triangolo con ipotenusa il lato obliquo,", `h = \\sqrt{${model.slant}^2 - ${model.base / 2}^2} = ${surdLatex(h)}`),
        step("**L'area.**", `\\frac{${model.base} \\cdot ${surdLatex(h)}}{2} = ${R_}`),
      ];
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "parallelogram":
      return ["Il lato obliquo non è l'altezza: l'altezza è perpendicolare alla base.", "Nel triangolo rettangolo con ipotenusa il lato obliquo, l'altezza è il cateto opposto all'angolo dato: lato per il seno."];
    case "sector":
      return ["Che frazione del cerchio è il settore?", "Area del settore $= \\frac{\\alpha}{360^{\\circ}} \\cdot \\pi r^2$: l'area, non la lunghezza dell'arco ($\\frac{\\alpha}{360^{\\circ}} \\cdot 2\\pi r$)."];
    case "rhombus":
      return ["Come sono tra loro le diagonali di un rombo?", "Sono perpendicolari e si dimezzano: il lato è l'ipotenusa di un triangolo rettangolo con le due semidiagonali per cateti."];
    default:
      return ["Ti serve un'altezza (o l'apotema): in quale triangolo rettangolo si trova?", "In quel triangolo il lato del testo è l'ipotenusa: per l'altezza i quadrati si sottraggono."];
  }
}

/** Perché si divide per 2, figura per figura. */
const HALF_NOTE: Partial<Record<Model["kind"], string>> = {
  trapezoid: "Manca il «diviso 2»: la somma delle basi per l'altezza è l'area di un parallelogramma fatto con **due** trapezi uguali.",
  regular: "Manca il «diviso 2»: base per altezza è l'area di un parallelogramma, e ogni triangolo ne è la metà. Vale anche per un poligono regolare, che è fatto di triangoli: perimetro per apotema, diviso 2.",
  isosceles: "Manca il «diviso 2»: base per altezza è l'area di un parallelogramma, e il triangolo ne è la metà.",
  rhombus: "Manca il «diviso 2»: il prodotto delle diagonali è l'area di un rettangolo che contiene il rombo, e il rombo ne è la metà.",
};

/** L'area senza dividere per 2 (fuori da answers, da cui dipendono i numeri: docs/controllo, D04-04). */
function withoutHalf(model: Model, right: Expr): ExpectedWrong<Expr> | null {
  const note = HALF_NOTE[model.kind];
  return note ? { error: "GEO.FORMULA_SOLIDO", value: simplify(mul(2, right)), note } : null;
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong: distinctWrongExpressions(right, [withoutHalf(model, right), ...wrong]), mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Corona circolare larga w intorno a un cerchio di raggio r (o dati i due raggi, o i due diametri). */
  | { readonly kind: "ring"; readonly r: number; readonly w: number; readonly given: RingData; readonly skip: boolean }
  /** La parte di corona di raggi r < R dentro un angolo al centro. */
  | { readonly kind: "ringSector"; readonly r: number; readonly R: number; readonly angle: number }
  /** Un cerchio di raggio R diviso da una circonferenza concentrica: la corona ha area n volte quella del cerchio interno. */
  | { readonly kind: "split"; readonly R: number; readonly n: number }
  /** Il cerchio con la stessa area di una corona di raggi r < R. */
  | { readonly kind: "equivalent"; readonly r: number; readonly R: number; readonly skip: boolean };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;
type RingData = "radius" | "diameter" | "bothRadii" | "bothDiameters";

/** Coppie di raggi con √(R² − r²) semplice. */
const EQUIVALENT: readonly (readonly [r: number, R: number])[] = [
  [3, 5], [4, 5], [6, 10], [8, 10], [5, 13], [12, 13], [9, 15], [12, 15], [8, 17], [15, 17], [2, 4], [2, 6], [3, 6], [4, 6], [4, 8], [3, 9], [6, 9], [5, 10], [1, 3], [1, 5], [2, 3], [7, 9], [6, 12], [4, 12],
];

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "ring":
      return { kind, r: rng.int(2, 12), w: rng.int(1, 6), given: rng.pick(["radius", "diameter", "diameter", "bothRadii", "bothDiameters"] as const), skip: rng.bool() };
    case "ringSector": {
      const r = rng.int(1, 8);
      return { kind, r, R: r + rng.int(1, 6), angle: rng.pick([30, 45, 60, 72, 90, 120, 135, 150] as const) };
    }
    case "split":
      return { kind, R: rng.int(2, 20), n: rng.pick([2, 3, 3, 4, 5, 8, 8, 9, 15] as const) };
    case "equivalent": {
      const [r, R] = rng.pick(EQUIVALENT);
      return { kind, r, R, skip: rng.bool() };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["ring", "ring", "ring", "ringSector", "ringSector", "split", "split", "equivalent"] as const);
  for (;;) {
    const model = drawLevel4(rng, kind);
    if (tolIsClean(model) && tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

/** Aree dei pezzi di corona intere o mezze: si trovano senza calcolatrice. */
function tolIsClean(model: TolModel): boolean {
  if (model.kind === "ringSector") return model.angle * (model.R ** 2 - model.r ** 2) % 180 === 0;
  return true;
}

/** La risposta giusta: il coefficiente di π per le aree, la lunghezza per i raggi. */
function tolSurd(model: TolModel): Surd {
  switch (model.kind) {
    case "ring":
      return S((model.r + model.w) ** 2 - model.r ** 2);
    case "ringSector":
      return S(R(model.angle, 360).mul(model.R ** 2 - model.r ** 2));
    case "split":
      return Surd.sqrt(R(model.R ** 2, model.n + 1));
    case "equivalent":
      return Surd.sqrt(model.R ** 2 - model.r ** 2);
  }
}

const isArea = (model: TolModel): boolean => model.kind === "ring" || model.kind === "ringSector";

function tolAnswer(model: TolModel): Extract<AnswerSpec, { kind: "number" }> {
  const c: { error: ErrorCode; value: Expr | null; note?: string }[] = [];
  const area = (error: ErrorCode, k: number | Rational, note?: string): void => void c.push({ error, value: radians(typeof k === "number" ? R(k) : k), ...(note === undefined ? {} : { note }) });
  const length = (error: ErrorCode, value: Surd): void => void c.push({ error, value: surdExpr(value) });
  switch (model.kind) {
    case "ring": {
      const { r, w, given, skip } = model;
      const outer = r + w;
      const ringOf = (small: number, big: number): Rational => R(big * big).sub(small * small);
      if (given === "diameter" || given === "bothDiameters") area("GEO.RAGGIO_DIAMETRO", given === "diameter" ? ringOf(2 * r, 2 * r + w) : ringOf(2 * r, 2 * outer));
      // (R − r)² al posto di R² − r².
      area("ALG.QUADRATO_BINOMIO", w * w);
      // Il cerchio grande intero.
      if (!skip) area("LOG.ALTRA_DOMANDA", outer * outer);
      // La larghezza aggiunta una volta sola al diametro.
      if (given === "radius" || given === "diameter") area("GEO.RAGGIO_DIAMETRO", R(r * w).add(R(w * w, 4)));
      // Le lunghezze delle circonferenze al posto delle aree.
      area("GEO.FORMULA_SOLIDO", 2 * w);
      area("LOG.ALTRA_DOMANDA", outer * outer);
      area("GEO.FORMULA_SOLIDO", outer * outer + r * r, "La corona circolare è il cerchio grande **senza** quello piccolo: le due aree si sottraggono, non si sommano.");
      // I raggi presi per diametri.
      if (given === "bothRadii") area("GEO.RAGGIO_DIAMETRO", ringOf(r, outer).div(4));
      break;
    }
    case "ringSector": {
      const { r, R: big, angle } = model;
      const f = R(angle, 360);
      area("ALG.QUADRATO_BINOMIO", f.mul((big - r) ** 2));
      area("LOG.ALTRA_DOMANDA", f.mul(big * big));
      // La differenza degli archi al posto di quella dei settori.
      area("GEO.SETTORE_ARCO", f.mul(2 * (big - r)));
      area("LOG.ALTRA_DOMANDA", big * big - r * r);
      break;
    }
    case "split": {
      const { R: big, n } = model;
      // Il raggio diviso come l'area.
      length("GEO.SIMILITUDINE", S(R(big, n + 1)));
      // Il cerchio interno come 1/n del cerchio grande, invece di 1/(n + 1).
      length("CALC.RAPPORTO_PARTE_TUTTO", Surd.sqrt(R(big * big, n)));
      // Corona = π(R − r)²: R − r = √n · r (solo con √n intera: 3√3 − 3 si scarterebbe a occhio).
      if (Number.isInteger(Math.sqrt(n))) length("ALG.QUADRATO_BINOMIO", S(big).div(Surd.sqrt(n).add(1)));
      // Il raggio del cerchio che ha l'area della corona.
      length("LOG.ALTRA_DOMANDA", Surd.sqrt(R(big * big * n, n + 1)));
      length("GEO.RAGGIO_DIAMETRO", tolSurd(model).mul(2));
      length("GEO.RAGGIO_DIAMETRO", tolSurd(model).div(2));
      break;
    }
    case "equivalent": {
      const { r, R: big, skip } = model;
      length("ALG.RADICE_SOMMA", S(big - r));
      length("GEO.PITAGORA_IPOTENUSA", Surd.sqrt(big * big + r * r));
      // 2πx = π(R² − r²): la circonferenza al posto dell'area del cerchio.
      if (!skip) length("GEO.FORMULA_SOLIDO", S(R(big * big - r * r, 2)));
      length("GEO.RAGGIO_DIAMETRO", tolSurd(model).mul(2));
      length("GEO.RAGGIO_DIAMETRO", tolSurd(model).div(2));
      break;
    }
  }
  const correct = isArea(model) ? radians(tolSurd(model).toRational()) : surdExpr(tolSurd(model));
  const tidy = (value: Expr): boolean => smallNumbers(value, 1000);
  const wrong = distinctWrongExpressions(correct, c.map((w) => (w.value === null || !tidy(w.value) ? null : { ...w, value: w.value })));
  return { kind: "number", correct, wrong, mode: exact };
}

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "ring": {
      const { r, w, given } = model;
      const center = given === "radius" || given === "diameter" ? `Intorno a un'aiuola circolare di ${given === "radius" ? `raggio $${r}$` : `diametro $${2 * r}$`} c'è un vialetto largo $${w}$, che la circonda tutta. L'area del vialetto è:` : null;
      if (center) return center;
      return `Una corona circolare è compresa tra due circonferenze con lo stesso centro, di ${given === "bothRadii" ? `raggi $${r}$ e $${r + w}$` : `diametri $${2 * r}$ e $${2 * (r + w)}$`}. La sua area è:`;
    }
    case "ringSector":
      return `Due circonferenze con lo stesso centro hanno raggi $${model.r}$ e $${model.R}$. Un angolo al centro di $${degLatex(model.angle)}$ taglia un pezzo della corona circolare compresa tra le due. L'area di quel pezzo è:`;
    case "split":
      return `Una circonferenza con lo stesso centro divide un cerchio di raggio $${model.R}$ in un cerchio più piccolo e una corona circolare. L'area della corona è ${model.n === 2 ? "il doppio" : model.n === 3 ? "il triplo" : `$${model.n}$ volte`} ${model.n <= 3 ? "di quella" : "quella"} del cerchio più piccolo. Il raggio del cerchio più piccolo è:`;
    case "equivalent":
      return `Un cerchio ha la stessa area della corona circolare compresa tra due circonferenze con lo stesso centro, di raggi $${model.r}$ e $${model.R}$. Il raggio del cerchio è:`;
  }
}

/** kπ in LaTeX. */
const piLatex = (k: number | Rational): string => toLatex(radians(typeof k === "number" ? R(k) : k));

function tolSteps(model: TolModel): SolutionStep[] {
  switch (model.kind) {
    case "ring": {
      const { r, w, given } = model;
      const outer = r + w;
      const radii: Readonly<Record<RingData, string>> = {
        radius: `Il cerchio interno ha raggio $${r}$. Quello esterno arriva fino al bordo del vialetto: $${r} + ${w} = ${outer}$.`,
        diameter: `$${2 * r}$ è il **diametro**: il raggio interno è $${r}$. Quello esterno è $${r} + ${w} = ${outer}$ (sul diametro la larghezza conta due volte).`,
        bothRadii: `Sono già scritti: $${r}$ e $${outer}$.`,
        bothDiameters: `$${2 * r}$ e $${2 * outer}$ sono **diametri**: i raggi sono $${r}$ e $${outer}$.`,
      };
      return [
        step(`**I due raggi.** ${radii[given]}`),
        step("**Differenza di aree.** La corona è il cerchio grande meno quello piccolo:", `\\pi \\cdot ${outer}^2 - \\pi \\cdot ${r}^2 = ${piLatex(outer * outer)} - ${piLatex(r * r)} = ${piLatex(outer * outer - r * r)}`),
        step(`**Attento.** Non è $\\pi \\cdot (${outer} - ${r})^2 = ${piLatex(w * w)}$: la differenza dei quadrati non è il quadrato della differenza.`),
      ];
    }
    case "ringSector": {
      const { r, R: big, angle } = model;
      const f = R(angle, 360);
      const ring = big * big - r * r;
      return [
        step("**La corona intera.** Cerchio grande meno cerchio piccolo:", `\\pi \\cdot ${big}^2 - \\pi \\cdot ${r}^2 = ${piLatex(ring)}`),
        step(`**La frazione.** L'angolo di $${degLatex(angle)}$ prende la stessa parte di tutti e due i cerchi, quindi anche della corona:`, `\\frac{${angle}}{360} = ${toLatex(num(f))}`),
        step("**Il conto.**", `${toLatex(num(f))} \\cdot ${piLatex(ring)} = ${piLatex(f.mul(ring))}`),
      ];
    }
    case "split": {
      const { R: big, n } = model;
      const x = tolSurd(model);
      return [
        step(`**Parti e tutto.** Se il cerchio più piccolo vale $1$ parte, la corona ne vale $${n}$: il cerchio grande ne vale $${n + 1}$. Quindi il cerchio più piccolo è $\\dfrac{1}{${n + 1}}$ di quello grande, non $\\dfrac{1}{${n}}$.`),
        step("**Con le aree.** Chiama $x$ il raggio cercato:", `\\pi x^2 = \\frac{1}{${n + 1}} \\cdot \\pi \\cdot ${big}^2 \\quad\\Longrightarrow\\quad x^2 = \\frac{${big * big}}{${n + 1}}`),
        step(`**Il raggio.** Si divide per $${n + 1}$ l'area, non il raggio: il raggio si divide per la radice.`, `x = ${chain(`\\frac{${big}}{${surdLatex(Surd.sqrt(n + 1))}}`, surdLatex(x))}`),
      ];
    }
    case "equivalent": {
      const { r, R: big } = model;
      const ring = big * big - r * r;
      const x = tolSurd(model);
      const root = `\\sqrt{${ring}}`;
      return [
        step("**L'area della corona.** Cerchio grande meno cerchio piccolo:", `\\pi \\cdot ${big}^2 - \\pi \\cdot ${r}^2 = ${piLatex(ring)}`),
        step("**Il cerchio con la stessa area.** Chiama $x$ il suo raggio:", `\\pi x^2 = ${piLatex(ring)} \\quad\\Longrightarrow\\quad x^2 = ${ring}`),
        step(`**Il raggio.** La radice si fa sulla differenza già calcolata: non è $${big} - ${r}$.`, `x = ${surdLatex(x) === root ? root : `${root} = ${surdLatex(x)}`}`),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "ring":
      return ["La figura è un cerchio grande a cui ne manca uno piccolo: quali sono i due raggi?", "Trova i due raggi, poi sottrai le aree: $\\pi R^2 - \\pi r^2$."];
    case "ringSector":
      return ["Prima la corona intera, poi: che frazione ne prende l'angolo?", "Area della corona $\\pi R^2 - \\pi r^2$, poi la frazione $\\frac{\\alpha}{360^{\\circ}}$."];
    case "split":
      return ["Che frazione del cerchio grande è il cerchio più piccolo?", "Se il più piccolo è una parte e la corona è quel numero di parti, il tutto è una parte in più. Poi confronta le aree, non i raggi."];
    case "equivalent":
      return ["Calcola prima l'area della corona.", "Uguaglia $\\pi x^2$ all'area della corona: $\\pi$ si semplifica, e resta una radice."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/** Area tra due circonferenze concentriche dentro un angolo (in gradi): il poligono con tanti vertici sui due archi, con la formula di Gauss. */
function ringPiece(r: number, big: number, angle: number, n = 3000): number {
  const at = (radius: number, i: number): readonly [number, number] => {
    const t = ((angle * Math.PI) / 180) * (i / n);
    return [radius * Math.cos(t), radius * Math.sin(t)];
  };
  const outer = Array.from({ length: n + 1 }, (_, i) => at(big, i));
  const inner = Array.from({ length: n + 1 }, (_, i) => at(r, n - i));
  return shoelace([...outer, ...inner]);
}

/** Le aree si misurano sulle coordinate; per i raggi si controlla la condizione del testo con il raggio della risposta. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  if (exercise.answer.kind !== "number") return false;
  const value = evaluate(exercise.answer.correct);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-5 * Math.max(1, Math.abs(v));
  switch (model.kind) {
    case "ring":
      return close(ringPiece(model.r, model.r + model.w, 360), value);
    case "ringSector":
      return close(ringPiece(model.r, model.R, model.angle), value);
    case "split":
      return value > 0 && value < model.R && close(ringPiece(value, model.R, 360), model.n * ringPiece(0, value, 360));
    case "equivalent":
      return value > 0 && close(ringPiece(0, value, 360), ringPiece(model.r, model.R, 360));
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Area di un poligono dai vertici (formula di Gauss). */
function shoelace(points: readonly (readonly [number, number])[]): number {
  let sum = 0;
  points.forEach((P, i) => {
    const Q = points[(i + 1) % points.length] as readonly [number, number];
    sum += P[0] * Q[1] - Q[0] * P[1];
  });
  return Math.abs(sum) / 2;
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  let area: number;
  switch (model.kind) {
    case "parallelogram": {
      const t = (model.angle * Math.PI) / 180;
      const D: [number, number] = [model.slant * Math.cos(t), model.slant * Math.sin(t)];
      area = shoelace([[0, 0], [model.base, 0], [model.base + D[0], D[1]], D]);
      break;
    }
    case "sector": {
      // Tanti triangolini dal centro: l'area tende a quella del settore (errore ~ 1/n²).
      const x = (model.angle * Math.PI) / 180;
      const n = 20000;
      area = 0;
      for (let i = 0; i < n; i++) area += 0.5 * model.radius ** 2 * Math.sin(x / n);
      if (Math.abs(evaluate(exercise.answer.correct) - area) > 1e-6) return false;
      return true;
    }
    case "trapezoid": {
      const big = model.small + 2 * model.half;
      // L'altezza ricavata dal lato obliquo con le coordinate: il vertice in alto è a distanza «slant» da (0, 0).
      const h = Math.sqrt(model.slant ** 2 - model.half ** 2);
      area = shoelace([[0, 0], [big, 0], [big - model.half, h], [model.half, h]]);
      if (Math.abs(Math.hypot(model.half, h) - model.slant) > 1e-9) return false;
      break;
    }
    case "regular": {
      const n = model.sides;
      const R0 = model.side / (2 * Math.sin(Math.PI / n));
      area = shoelace(Array.from({ length: n }, (_, k) => [R0 * Math.cos((2 * Math.PI * k) / n), R0 * Math.sin((2 * Math.PI * k) / n)] as const));
      break;
    }
    case "rhombus": {
      const q = Math.sqrt(model.side ** 2 - model.halfD ** 2);
      area = shoelace([[model.halfD, 0], [0, q], [-model.halfD, 0], [0, -q]]);
      break;
    }
    case "isosceles": {
      const h = Math.sqrt(model.slant ** 2 - (model.base / 2) ** 2);
      area = shoelace([[0, 0], [model.base, 0], [model.base / 2, h]]);
      break;
    }
  }
  return Math.abs(evaluate(exercise.answer.correct) - area) < 1e-7 * Math.max(1, area);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A07",
  lesson: "V1.M11.L07",
  title: "Aree di poligoni e settori",
  levels: [1, 2, 3, 4],
  errors: ["GEO.LATO_ALTEZZA", "TRIG.SENO_COSENO", "TRIG.GRADI_RADIANTI", "GEO.SETTORE_ARCO", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "ALG.QUADRATO_BINOMIO", "GEO.RAGGIO_DIAMETRO", "GEO.FORMULA_SOLIDO", "GEO.SIMILITUDINE", "CALC.RAPPORTO_PARTE_TUTTO", "LOG.ALTRA_DOMANDA"],
  // Le risposte giuste restano sotto 2000; chi dimentica di dividere per due arriva al doppio.
  limits: { maxInteger: 4000, maxDenominator: 24 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
