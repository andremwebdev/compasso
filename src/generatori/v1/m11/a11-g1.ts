// V1.M11.A11.g1 — Superfici e volumi di cilindro, cono, sfera (risposta: un multiplo esatto di π).
//
// Costruzione all'indietro: si scelgono prima raggio e altezza (interi), o l'apotema del cono (intero, più
// lungo del raggio), o la superficie della sfera dal raggio intero; il risultato è k·π con k razionale o con
// un radicale.
//
// Livello 1: volume del cilindro o del cono, volume o superficie della sfera, dal raggio (e dall'altezza).
// Livello 2: superficie laterale o totale del cono (prima l'apotema con Pitagora); superficie totale del
//            cilindro (laterale più le due basi).
// Livello 3: volume del cono dall'apotema e dal raggio (prima l'altezza); volume della sfera dalla sua
//            superficie (prima il raggio).
// Livello 4 «TOL», tre domande in cui conta che cosa resta uguale e che cosa si semplifica:
//   - una sfera fusa in un cilindro o in un cono, o immersa in un recipiente cilindrico: l'altezza;
//   - un rettangolo (o un triangolo rettangolo) che gira intorno a un lato e poi intorno all'altro: il
//     rapporto dei volumi (risposta `choice`);
//   - due solidi con lo stesso raggio e l'altezza legata al raggio: dal volume di uno a quello dell'altro (`choice`).
//
// Errori tipici, rifatti sui numeri:
//   GEO.FORMULA_SOLIDO      formule scambiate: il cono senza il terzo (o il cilindro con), la superficie
//                           al posto del volume, l'altezza al posto dell'apotema nella superficie del cono, una
//                           base sola nel cilindro, la superficie della sfera presa come πr²;
//   GEO.LATO_ALTEZZA        l'apotema del cono usato come altezza;
//   GEO.PITAGORA_IPOTENUSA  nel triangolo rettangolo del cono i quadrati sommati invece che sottratti (o il
//                           contrario);
//   ALG.RADICE_SOMMA        √(r² + h²) = r + h, √(g² − r²) = g − r.
// Solo al livello 4:
//   GEO.RAGGIO_DIAMETRO         il diametro preso per raggio, o l'altezza presa uguale al raggio invece che al diametro;
//   GEO.SIMILITUDINE            i volumi nel rapporto dei quadrati (solo le basi) o dei cubi (come se fossero simili);
//   ALG.COEFFICIENTE_INVERTITO  il rapporto tra i volumi capovolto;
//   LOG.DATI_INSUFFICIENTI      «non si può dire», perché il raggio non è dato.
//
// Verifica: per un'altra strada, in virgola mobile: i volumi come somma di tante fette sottili (dischi di
// raggio che varia con la quota), le superfici laterali come somma di tante fasce (tronchi di cono).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type AnswerSpec, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { evaluate, mul, num, pi, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { missingData, numberOption, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { radians, smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M11.A11.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);
const S = (n: number | Rational): Surd => Surd.from(typeof n === "number" ? R(n) : n);

type Model =
  | { readonly kind: "cylinderVolume" | "coneVolume"; readonly r: number; readonly h: number }
  | { readonly kind: "sphereVolume" | "sphereSurface"; readonly r: number }
  | { readonly kind: "coneSurface"; readonly r: number; readonly h: number; readonly total: boolean }
  | { readonly kind: "cylinderSurface"; readonly r: number; readonly h: number }
  | { readonly kind: "coneFromApothem"; readonly r: number; readonly g: number }
  | { readonly kind: "sphereFromSurface"; readonly r: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function buildLevel(level: number, rng: Rng_): Model {
  if (level === 1) {
    const kind = rng.pick(["cylinderVolume", "coneVolume", "sphereVolume", "sphereSurface"] as const);
    if (kind === "sphereVolume" || kind === "sphereSurface") return { kind, r: rng.int(1, 12) };
    return { kind, r: rng.int(1, 10), h: rng.int(2, 15) };
  }
  if (level === 2) {
    if (rng.bool(0.6)) return { kind: "coneSurface", r: rng.int(1, 10), h: rng.int(1, 15), total: rng.bool() };
    return { kind: "cylinderSurface", r: rng.int(1, 10), h: rng.int(1, 15) };
  }
  if (rng.bool(0.65)) {
    const r = rng.int(1, 12);
    return { kind: "coneFromApothem", r, g: rng.int(r + 1, r + 12) };
  }
  return { kind: "sphereFromSurface", r: rng.int(1, 15) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = buildLevel(level, rng);
    if (model.kind === "coneSurface" && model.r === model.h) continue;
    const { right, wrong } = answers(model);
    if ([right, ...wrong.map((w) => w.value)].every((v) => smallNumbers(v, 5000)) && wrong.length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── i conti esatti ─────────────────────────────

/** s·π come espressione: 12π, 20π/3, 3√13·π. */
function piTimes(s: Surd): Expr {
  return s.isRational() ? radians(s.toRational()) : mul(surdExpr(s), pi);
}

const coneVolume = (r: number, h: Surd): Surd => h.mul(r * r).div(3);

function answers(model: Model): { right: Expr; wrong: ExpectedWrong<Expr>[] } {
  const c: { error: ErrorCode; value: Surd | null }[] = [];
  let right: Surd;
  switch (model.kind) {
    case "cylinderVolume":
      right = S(model.r * model.r * model.h);
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(R(model.r * model.r * model.h, 3)) }, { error: "GEO.FORMULA_SOLIDO", value: S(2 * model.r * model.h) });
      break;
    case "coneVolume":
      right = S(R(model.r * model.r * model.h, 3));
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(model.r * model.r * model.h) }, { error: "GEO.FORMULA_SOLIDO", value: S(R(model.r * model.r * model.h, 2)) });
      break;
    case "sphereVolume":
      right = S(R(4 * model.r ** 3, 3));
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(4 * model.r ** 2) }, { error: "GEO.FORMULA_SOLIDO", value: S(4 * model.r ** 3) });
      break;
    case "sphereSurface":
      right = S(4 * model.r ** 2);
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(R(4 * model.r ** 3, 3)) }, { error: "GEO.FORMULA_SOLIDO", value: S(model.r ** 2) });
      break;
    case "coneSurface": {
      const base = model.total ? S(model.r * model.r) : Surd.ZERO;
      const lat = (g: Surd): Surd => g.mul(model.r).add(base);
      right = lat(Surd.sqrt(model.r ** 2 + model.h ** 2));
      c.push({ error: "GEO.FORMULA_SOLIDO", value: lat(S(model.h)) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: lat(Surd.sqrt(Math.abs(model.h ** 2 - model.r ** 2))) });
      c.push({ error: "ALG.RADICE_SOMMA", value: lat(S(model.r + model.h)) });
      if (model.total) c.push({ error: "GEO.FORMULA_SOLIDO", value: Surd.sqrt(model.r ** 2 + model.h ** 2).mul(model.r) });
      break;
    }
    case "cylinderSurface": {
      const lat = 2 * model.r * model.h;
      right = S(lat + 2 * model.r * model.r);
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(lat + model.r * model.r) }, { error: "GEO.FORMULA_SOLIDO", value: S(lat) }, { error: "GEO.FORMULA_SOLIDO", value: S(model.r * model.r * model.h) });
      break;
    }
    case "coneFromApothem": {
      const h = Surd.sqrt(model.g ** 2 - model.r ** 2);
      right = coneVolume(model.r, h);
      c.push({ error: "GEO.LATO_ALTEZZA", value: coneVolume(model.r, S(model.g)) });
      c.push({ error: "GEO.PITAGORA_IPOTENUSA", value: coneVolume(model.r, Surd.sqrt(model.g ** 2 + model.r ** 2)) });
      c.push({ error: "ALG.RADICE_SOMMA", value: coneVolume(model.r, S(model.g - model.r)) });
      c.push({ error: "GEO.FORMULA_SOLIDO", value: h.mul(model.r * model.r) });
      break;
    }
    case "sphereFromSurface": {
      const vol = (r: number): Surd => S(R(4 * r ** 3, 3));
      right = vol(model.r);
      // La superficie presa come πr² (raggio doppio), il volume senza il 3, il volume con r² invece di r³.
      c.push({ error: "GEO.FORMULA_SOLIDO", value: vol(2 * model.r) });
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(4 * model.r ** 3) });
      c.push({ error: "GEO.FORMULA_SOLIDO", value: S(R(4 * model.r ** 2, 3)) });
      break;
    }
  }
  return { right: piTimes(right), wrong: distinctWrongExpressions(piTimes(right), c.map((w) => (w.value === null || w.value.sign() <= 0 ? null : { error: w.error, value: piTimes(w.value) }))).slice(0, 4) };
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const TAIL = "Scrivi il valore esatto, con $\\pi$.";
const P = (s: Surd): string => toLatex(piTimes(s));

function promptOf(model: Model): string {
  switch (model.kind) {
    case "cylinderVolume":
      return `Un cilindro ha raggio $${model.r}$ e altezza $${model.h}$. Quanto vale il suo volume? ${TAIL}`;
    case "coneVolume":
      return `Un cono ha raggio di base $${model.r}$ e altezza $${model.h}$. Quanto vale il suo volume? ${TAIL}`;
    case "sphereVolume":
      return `Quanto vale il volume di una sfera di raggio $${model.r}$? ${TAIL}`;
    case "sphereSurface":
      return `Quanto vale l'area della superficie sferica di raggio $${model.r}$? ${TAIL}`;
    case "coneSurface":
      return `Un cono ha raggio di base $${model.r}$ e altezza $${model.h}$. Quanto vale la sua superficie ${model.total ? "totale" : "laterale"}? ${TAIL}`;
    case "cylinderSurface":
      return `Un cilindro ha raggio $${model.r}$ e altezza $${model.h}$. Quanto vale la sua superficie totale? ${TAIL}`;
    case "coneFromApothem":
      return `Un cono ha raggio di base $${model.r}$ e apotema $${model.g}$. Quanto vale il suo volume? ${TAIL}`;
    case "sphereFromSurface":
      return `Una superficie sferica ha area $${P(S(4 * model.r ** 2))}$. Quanto vale il volume della sfera? ${TAIL}`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  const R_ = toLatex(answers(model).right);
  switch (model.kind) {
    case "cylinderVolume":
      return [step("**Base per altezza.**", `V = \\pi r^2 h = \\pi \\cdot ${model.r}^2 \\cdot ${model.h} = ${R_}`)];
    case "coneVolume":
      return [step("**Un terzo di base per altezza.**", `V = \\frac13 \\pi r^2 h = \\frac13 \\pi \\cdot ${model.r}^2 \\cdot ${model.h} = ${R_}`)];
    case "sphereVolume":
      return [step("**La formula.**", `V = \\frac43 \\pi r^3 = \\frac43 \\pi \\cdot ${model.r}^3 = ${R_}`)];
    case "sphereSurface":
      return [step("**La formula.**", `S = 4\\pi r^2 = 4\\pi \\cdot ${model.r}^2 = ${R_}`)];
    case "coneSurface": {
      const g = Surd.sqrt(model.r ** 2 + model.h ** 2);
      const lat = g.mul(model.r);
      return [
        step(`**L'apotema.** È l'ipotenusa del triangolo rettangolo con cateti il raggio e l'altezza:`, `g = \\sqrt{${model.r}^2 + ${model.h}^2} = ${surdLatex(g)}`),
        step("**La superficie laterale.**", `\\pi r g = \\pi \\cdot ${model.r} \\cdot ${surdLatex(g)} = ${P(lat)}`),
        ...(model.total ? [step(`**La superficie totale.** Si aggiunge la base, $\\pi \\cdot ${model.r}^2$:`, `${P(lat)} + ${P(S(model.r * model.r))} = ${R_}`)] : []),
      ];
    }
    case "cylinderSurface":
      return [
        step(`**La superficie laterale.** Aperta, è un rettangolo con base la circonferenza: $2\\pi r h = ${P(S(2 * model.r * model.h))}$.`),
        step(`**Le due basi.** $2\\pi r^2 = ${P(S(2 * model.r * model.r))}$.`),
        step("**La superficie totale.**", `${P(S(2 * model.r * model.h))} + ${P(S(2 * model.r * model.r))} = ${R_}`),
      ];
    case "coneFromApothem": {
      const h = Surd.sqrt(model.g ** 2 - model.r ** 2);
      return [
        step("**L'altezza.** L'apotema è l'ipotenusa del triangolo rettangolo con cateti raggio e altezza; per l'altezza i quadrati si sottraggono:", `h = \\sqrt{${model.g}^2 - ${model.r}^2} = ${surdLatex(h)}`),
        step("**Il volume.**", `V = \\frac13 \\pi \\cdot ${model.r}^2 \\cdot ${surdLatex(h)} = ${R_}`),
      ];
    }
    case "sphereFromSurface":
      return [
        step(`**Il raggio.** $4\\pi r^2 = ${P(S(4 * model.r ** 2))}$, quindi $r^2 = ${model.r ** 2}$ e $r = ${model.r}$.`),
        step("**Il volume.**", `V = \\frac43 \\pi \\cdot ${model.r}^3 = ${R_}`),
      ];
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.kind) {
    case "cylinderVolume":
    case "coneVolume":
      return ["Il cilindro si comporta come un prisma, il cono come una piramide.", "Cilindro: $\\pi r^2 h$. Cono: un terzo, $\\frac13 \\pi r^2 h$."];
    case "sphereVolume":
    case "sphereFromSurface":
      return [model.kind === "sphereFromSurface" ? "Dalla superficie ricavi prima il raggio." : "Volume: una potenza terza del raggio; superficie: una potenza seconda.", "$S = 4\\pi r^2$, $V = \\frac43 \\pi r^3$."];
    case "sphereSurface":
      return ["La superficie sferica è un'area: che potenza del raggio contiene?", "$S = 4\\pi r^2$."];
    case "coneSurface":
      return ["Nella superficie laterale del cono va l'apotema, non l'altezza.", "L'apotema è l'ipotenusa del triangolo con cateti raggio e altezza; poi $\\pi r g$ (più la base $\\pi r^2$ per la totale)."];
    case "cylinderSurface":
      return ["La superficie totale è la laterale più le basi: quante sono le basi?", "Laterale $2\\pi r h$, più due cerchi $\\pi r^2$."];
    case "coneFromApothem":
      return ["Per il volume serve l'altezza, non l'apotema.", "Raggio, altezza e apotema formano un triangolo rettangolo con ipotenusa l'apotema."];
  }
}

function draftOf(model: Model): ExerciseDraft {
  const { right, wrong } = answers(model);
  return { prompt: promptOf(model), answer: { kind: "number", correct: right, wrong, mode: exact }, steps: stepsOf(model), hints: hintsOf(model) };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** Una sfera di raggio r fusa in un cilindro (o in un cono) di raggio di base rho, oppure immersa in un recipiente cilindrico: l'altezza. */
  | { readonly kind: "recast"; readonly scene: "cylinder" | "cone" | "water"; readonly r: number; readonly rho: number; readonly diameter: boolean }
  /** Un rettangolo (o un triangolo rettangolo) che ruota intorno al lato a e intorno al lato b: il rapporto dei volumi. */
  | { readonly kind: "rotation"; readonly triangle: boolean; readonly a: number; readonly b: number }
  /** Due solidi con lo stesso raggio e un legame sull'altezza: dal volume di uno (known·π) a quello dell'altro. */
  | { readonly kind: "compare"; readonly family: Family; readonly from: number; readonly to: number; readonly known: number; readonly skip: boolean };

type Of<K extends TolModel["kind"]> = Extract<TolModel, { kind: K }>;

/** Un solido di raggio 1: tipo e altezza (la sfera non ha altezza). */
interface Solid {
  readonly shape: "cylinder" | "cone" | "sphere" | "hemisphere";
  readonly name: string;
  readonly h: number;
}
/** `sphere`: l'altezza degli altri solidi è il diametro. `hemisphere`: è il raggio. */
type Family = "sphere" | "hemisphere";
const FAMILIES: Readonly<Record<Family, readonly Solid[]>> = {
  sphere: [
    { shape: "cylinder", name: "cilindro", h: 2 },
    { shape: "cone", name: "cono", h: 2 },
    { shape: "sphere", name: "sfera", h: 2 },
  ],
  hemisphere: [
    { shape: "cylinder", name: "cilindro", h: 1 },
    { shape: "cone", name: "cono", h: 1 },
    { shape: "hemisphere", name: "semisfera", h: 1 },
  ],
};
const solidOf = (family: Family, index: number): Solid => FAMILIES[family][index] as Solid;

/** Il volume in unità πr³. */
function unitVolume({ shape, h }: Solid): Rational {
  switch (shape) {
    case "cylinder":
      return R(h);
    case "cone":
      return R(h, 3);
    case "sphere":
      return R(4, 3);
    case "hemisphere":
      return R(2, 3);
  }
}

function drawLevel4(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "recast":
      return { kind, scene: rng.pick(["cylinder", "cone", "water", "water"] as const), r: rng.int(1, 12), rho: rng.int(1, 12), diameter: rng.bool(0.4) };
    case "rotation": {
      const a = rng.int(2, 10);
      return { kind, triangle: rng.bool(), a, b: rng.intExcept(2, 10, [a]) };
    }
    case "compare": {
      const from = rng.int(0, 2);
      return { kind, family: rng.pick(["sphere", "hemisphere"] as const), from, to: rng.intExcept(0, 2, [from]), known: rng.int(2, 48), skip: rng.bool() };
    }
  }
}

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["recast", "recast", "rotation", "compare", "compare"] as const);
  // La scena è quella della prima estrazione: scartare e scegliere di nuovo faceva uscire l'acqua in un caso su dieci invece
  // che in uno su due, perché la sfera deve entrare nel recipiente (docs/controllo, D01-10). L'acqua ha i suoi numeri.
  let scene: Extract<TolModel, { kind: "recast" }>["scene"] | null = null;
  const tank = rng.fork("recipiente");
  for (;;) {
    const drawn = drawLevel4(rng, kind);
    if (drawn.kind === "recast") scene ??= drawn.scene;
    let model: TolModel = drawn.kind === "recast" && scene ? { ...drawn, scene } : drawn;
    const water = model.kind === "recast" && model.scene === "water";
    if (model.kind === "recast" && water) {
      const r = tank.int(2, 10);
      model = { ...model, r, rho: tank.int(r + 1, 20) };
    }
    const value = tolValue(model);
    if (value.cmp(100) > 0 || value.d > (model.kind === "rotation" ? 10n : water ? 4n : 3n)) continue;
    if (tolAnswer(model).wrong.length >= TOL_WRONG) return model;
  }
}

/** L'altezza, il rapporto, oppure il coefficiente di π del volume chiesto. */
function tolValue(model: TolModel): Rational {
  switch (model.kind) {
    case "recast":
      return R(4 * model.r ** 3, model.scene === "cone" ? model.rho ** 2 : 3 * model.rho ** 2);
    case "rotation":
      // Intorno al lato a il raggio è b: b²a contro a²b.
      return R(model.b, model.a);
    case "compare":
      return R(model.known).mul(unitVolume(solidOf(model.family, model.to))).div(unitVolume(solidOf(model.family, model.from)));
  }
}

type NumberOrChoice = Extract<AnswerSpec, { kind: "number" | "choice" }>;

function tolAnswer(model: TolModel): NumberOrChoice {
  const value = tolValue(model);
  if (model.kind === "recast") {
    const { r, rho, scene, diameter } = model;
    const c: { error: ErrorCode; value: Rational }[] = [];
    if (diameter) c.push({ error: "GEO.RAGGIO_DIAMETRO", value: value.div(4) });
    // Il cono senza il terzo; la sfera senza dividere per 3; la superficie sferica al posto del volume; 2πρ al posto di πρ².
    if (scene === "cone") c.push({ error: "GEO.FORMULA_SOLIDO", value: value.div(3) });
    c.push({ error: "GEO.FORMULA_SOLIDO", value: value.mul(3) });
    c.push({ error: "GEO.FORMULA_SOLIDO", value: value.mul(R(3, r)) });
    c.push({ error: "GEO.FORMULA_SOLIDO", value: value.mul(R(rho, 2)) });
    if (!diameter) c.push({ error: "GEO.RAGGIO_DIAMETRO", value: value.mul(4) }, { error: "GEO.RAGGIO_DIAMETRO", value: value.mul(8) });
    const wrong = distinctWrongExpressions(num(value), c.map((w) => (w.value.d <= 3n && w.value.cmp(2000) <= 0 ? { error: w.error, value: num(w.value) } : null)));
    return { kind: "number", correct: num(value), wrong, mode: exact };
  }
  if (model.kind === "rotation") {
    const slip = (error: ErrorCode, v: Rational): TolSlip => ({ ...numberOption(v), error });
    const correct = numberOption(value);
    // Area di base × altezza senza il quadrato: i due volumi verrebbero uguali; raggio e altezza scambiati; solo le basi; come se fossero simili.
    const slips = [slip("GEO.FORMULA_SOLIDO", R(1)), slip("GEO.FORMULA_SOLIDO", value.inv()), slip("GEO.SIMILITUDINE", value.mul(value)), slip("GEO.SIMILITUDINE", value.mul(value).mul(value))];
    return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, slips) };
  }
  const { family, from, to, known, skip } = model;
  const [X, Y] = [solidOf(family, from), solidOf(family, to)];
  const option = (v: Rational): TolOption => ({ text: `$${toLatex(radians(v)).replace(/\\frac/g, "\\dfrac")}$`, key: v.toString() });
  const slip = (error: ErrorCode, factor: Rational): TolSlip => ({ ...option(value.mul(factor)), error });
  const noData = missingData("il raggio non è dato");
  /** Quanto viene il volume di un solido sbagliando la sua formula, rispetto a quello vero. */
  const formula = (solid: Solid): Rational => (solid.shape === "cylinder" ? R(1, 3) : R(3));
  /** Altezza presa uguale al raggio invece che al diametro (o il contrario). */
  const height = (solid: Solid): Rational | null => (solid.shape === "sphere" || solid.shape === "hemisphere" ? null : family === "sphere" ? R(1, 2) : R(2));
  const [hx, hy] = [height(X), height(Y)];
  const correct = option(value);
  const slips: TolSlip[] = [
    slip("GEO.FORMULA_SOLIDO", formula(Y)),
    hy && !hx ? slip("GEO.RAGGIO_DIAMETRO", hy) : null,
    hx && !hy ? slip("GEO.RAGGIO_DIAMETRO", hx.inv()) : null,
    skip ? null : noData,
    slip("GEO.FORMULA_SOLIDO", formula(X).inv()),
    // Il rapporto tra i volumi capovolto.
    { ...option(R(known * known).div(value)), error: "ALG.COEFFICIENTE_INVERTITO" },
    { ...option(R(known)), error: "GEO.FORMULA_SOLIDO" },
    noData,
  ];
  return { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, slips) };
}

const withArticle = (solid: Solid): string => (solid.shape === "cylinder" || solid.shape === "cone" ? `un ${solid.name}` : `una ${solid.name}`);
const theSolid = (solid: Solid): string => (solid.shape === "cylinder" || solid.shape === "cone" ? `il ${solid.name}` : `la ${solid.name}`);
const ofSolid = (solid: Solid): string => (solid.shape === "cylinder" || solid.shape === "cone" ? `del ${solid.name}` : `della ${solid.name}`);
const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "recast": {
      const { r, rho, scene, diameter } = model;
      const base = diameter ? `diametro $${2 * rho}$` : `raggio $${rho}$`;
      if (scene === "water") return `Un recipiente cilindrico di ${base} contiene dell'acqua. Vi si immerge tutta una sfera di raggio $${r}$, e l'acqua non trabocca. Il livello dell'acqua sale di:`;
      return `Una sfera di metallo di raggio $${r}$ viene fusa, e con tutto il metallo si fa un ${scene === "cone" ? "cono" : "cilindro"} con la base di ${base}. L'altezza del ${scene === "cone" ? "cono" : "cilindro"} è:`;
    }
    case "rotation": {
      const { triangle, a, b } = model;
      return `Un ${triangle ? "triangolo rettangolo di cateti" : "rettangolo di lati"} $${a}$ e $${b}$ fa un giro completo prima intorno al ${triangle ? "cateto" : "lato"} lungo $${a}$, poi intorno a quello lungo $${b}$. Il rapporto tra il volume del primo solido e quello del secondo è:`;
    }
    case "compare": {
      const { family, from, to, known } = model;
      const [X, Y] = [solidOf(family, from), solidOf(family, to)];
      const round = X.shape === "sphere" || X.shape === "hemisphere" ? X : Y.shape === "sphere" || Y.shape === "hemisphere" ? Y : null;
      const link =
        round === null
          ? `hanno lo stesso raggio di base, e tutti e due l'altezza uguale al ${family === "sphere" ? "diametro" : "raggio"} di base.`
          : `hanno lo stesso raggio, e l'altezza ${ofSolid(X === round ? Y : X)} è uguale al ${family === "sphere" ? "diametro" : "raggio"}.`;
      return `${capital(withArticle(X))} e ${withArticle(Y)} ${link} Il volume ${ofSolid(X)} è $${toLatex(radians(R(known)))}$. Il volume ${ofSolid(Y)} è:`;
    }
  }
}

const VOLUME_LATEX: Readonly<Record<Solid["shape"], string>> = { cylinder: "\\pi r^2 h", cone: "\\frac13 \\pi r^2 h", sphere: "\\frac43 \\pi r^3", hemisphere: "\\frac12 \\cdot \\frac43 \\pi r^3" };
/** k·πr³ in LaTeX: πr³, 2πr³, \frac{2}{3}πr³. */
const cubes = (k: Rational): string => `${k.eq(1) ? "" : toLatex(num(k))}\\pi r^3`;

function tolSteps(model: TolModel): SolutionStep[] {
  const value = tolValue(model);
  const n = (v: Rational | number): string => toLatex(num(typeof v === "number" ? R(v) : v));
  switch (model.kind) {
    case "recast": {
      const { r, rho, scene, diameter } = model;
      const cone = scene === "cone";
      const sphere = R(4 * r ** 3, 3);
      const perHeight = cone ? R(rho * rho, 3) : R(rho * rho);
      return [
        step(scene === "water" ? "**Che cosa resta uguale.** L'acqua spostata ha il volume della sfera: sale come un cilindro con la base del recipiente." : "**Che cosa resta uguale.** Fondendo cambia la forma, non il volume."),
        step("**Il volume della sfera.**", `\\frac43 \\pi \\cdot ${r}^3 = ${toLatex(radians(sphere))}`),
        step(`**Il volume ${cone ? "del cono" : scene === "water" ? "dell'acqua salita" : "del cilindro"}.** ${diameter ? `Il diametro è $${2 * rho}$, quindi il raggio è $${rho}$. ` : ""}Con l'altezza $h$:`, `${cone ? "\\frac13 " : ""}\\pi \\cdot ${rho}^2 \\cdot h = ${perHeight.eq(1) ? "" : n(perHeight)}\\pi h`),
        step("**L'altezza.** I due volumi sono uguali, e $\\pi$ si semplifica:", `${perHeight.eq(1) ? "" : n(perHeight)}h = ${n(sphere)} \\quad\\Longrightarrow\\quad h = ${n(value)}`),
      ];
    }
    case "rotation": {
      const { triangle, a, b } = model;
      const third = triangle ? "\\frac13 " : "";
      const solid = triangle ? "un cono" : "un cilindro";
      const volume = (r: number, h: number): string => toLatex(radians(R(r * r * h, triangle ? 3 : 1)));
      return [
        step(`**Il primo solido.** ${capital(solid)}: il lato fermo è l'altezza, $${a}$, l'altro è il raggio, $${b}$.`, `${third}\\pi \\cdot ${b}^2 \\cdot ${a} = ${volume(b, a)}`),
        step(`**Il secondo solido.** Ancora ${solid}, con raggio e altezza scambiati.`, `${third}\\pi \\cdot ${a}^2 \\cdot ${b} = ${volume(a, b)}`),
        step(`**Il rapporto.** Il raggio è al quadrato, l'altezza no: i due volumi sono diversi. Si semplifica quasi tutto:`, `\\frac{${b}^2 \\cdot ${a}}{${a}^2 \\cdot ${b}} = \\frac{${b}}{${a}}${R(b, a).toString() === `${b}/${a}` ? "" : ` = ${n(value)}`}`),
      ];
    }
    case "compare": {
      const { family, from, to, known } = model;
      const [X, Y] = [solidOf(family, from), solidOf(family, to)];
      const [x, y] = [unitVolume(X), unitVolume(Y)];
      const line = (solid: Solid, unit: Rational): string => {
        const h = solid.shape === "cylinder" || solid.shape === "cone" ? ` \\quad\\text{con } h = ${family === "sphere" ? "2r" : "r"}` : "";
        return `V_{\\text{${solid.name}}} = ${VOLUME_LATEX[solid.shape]}${solid.shape === "sphere" ? "" : ` = ${cubes(unit)}`}${h}`;
      };
      const ratio = y.div(x);
      return [
        step(`**Tutto con il raggio.** ${capital(theSolid(X))}:`, line(X, x)),
        step(`${capital(theSolid(Y))}:`, line(Y, y)),
        step("**Il rapporto.** $\\pi r^3$ si semplifica: il raggio non serve.", `\\frac{V_{\\text{${Y.name}}}}{V_{\\text{${X.name}}}} = ${n(ratio)}`),
        step("**Il conto.**", `${n(ratio)} \\cdot ${toLatex(radians(R(known)))} = ${toLatex(radians(value))}`),
      ];
    }
  }
}

function tolHints(model: TolModel): readonly [string, string] {
  switch (model.kind) {
    case "recast":
      return ["C'è una quantità che resta la stessa prima e dopo: quale?", `Uguaglia il volume della sfera a quello ${model.scene === "cone" ? "del cono" : "del cilindro"} di altezza $h$ sconosciuta.`];
    case "rotation":
      return ["Quando la figura gira intorno a un lato, quel lato che cosa diventa? E l'altro?", "Il lato fermo è l'altezza, l'altro è il raggio: nel volume solo il raggio è al quadrato."];
    case "compare":
      return ["Il raggio non è dato: prova a chiamarlo $r$.", "Tutte e due le altezze dipendono dal raggio: ogni volume è un numero per $\\pi r^3$, e nel rapporto $\\pi r^3$ si semplifica."];
  }
}

const tolDraft = (model: TolModel): ExerciseDraft => ({ prompt: tolPrompt(model), answer: tolAnswer(model), steps: tolSteps(model), hints: tolHints(model) });

/** I volumi si misurano a fette sottili, in virgola mobile, senza le formule del modello. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  const value = tolValue(model);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-4 * Math.max(1, Math.abs(v));
  const ball = (r: number) => (z: number): number => Math.sqrt(Math.max(0, r * r - (z - r) ** 2));
  const cylinder = (r: number, h: number): number => sliceVolume(() => r, h);
  const cone = (r: number, h: number): number => sliceVolume((z) => r * (1 - z / h), h);
  switch (model.kind) {
    case "recast": {
      if (answer.kind !== "number") return false;
      const h = evaluate(answer.correct);
      return close(model.scene === "cone" ? cone(model.rho, h) : cylinder(model.rho, h), sliceVolume(ball(model.r), 2 * model.r));
    }
    case "rotation": {
      const solid = model.triangle ? cone : cylinder;
      return answer.kind === "choice" && answer.correct === numberOption(value).text && close(solid(model.b, model.a) / solid(model.a, model.b), value.toNumber());
    }
    case "compare": {
      const volume = ({ shape, h }: Solid, r: number): number =>
        shape === "cylinder" ? cylinder(r, h * r) : shape === "cone" ? cone(r, h * r) : sliceVolume(ball(r), shape === "sphere" ? 2 * r : r);
      // Il raggio si trova dal volume dato (il volume cresce come r³), poi si misura l'altro solido.
      const [X, Y] = [solidOf(model.family, model.from), solidOf(model.family, model.to)];
      const r = Math.cbrt((model.known * Math.PI) / volume(X, 1));
      const text = `$${toLatex(radians(value)).replace(/\\frac/g, "\\dfrac")}$`;
      return answer.kind === "choice" && answer.correct === text && close(volume(Y, r), value.toNumber() * Math.PI);
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Volume di un solido di rotazione intorno all'asse z, con raggio ρ(z) per z in [0; H]: fette sottili. */
function sliceVolume(rho: (z: number) => number, H: number, n = 4000): number {
  let v = 0;
  for (let i = 0; i < n; i++) v += Math.PI * rho(((i + 0.5) * H) / n) ** 2 * (H / n);
  return v;
}

/** Area laterale di un solido di rotazione: tante fasce (tronchi di cono). */
function bandArea(rho: (z: number) => number, H: number, n = 4000): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const z0 = (i * H) / n;
    const z1 = ((i + 1) * H) / n;
    const r0 = rho(z0);
    const r1 = rho(z1);
    s += Math.PI * (r0 + r1) * Math.hypot(r1 - r0, z1 - z0);
  }
  return s;
}

function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, 4, exercise.seed)));
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = evaluate(exercise.answer.correct);
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-4 * Math.max(1, Math.abs(v));
  const sphere = (r: number) => (z: number): number => Math.sqrt(Math.max(0, r * r - (z - r) ** 2));
  switch (model.kind) {
    case "cylinderVolume":
      return close(answer, sliceVolume(() => model.r, model.h));
    case "coneVolume":
      return close(answer, sliceVolume((z) => model.r * (1 - z / model.h), model.h));
    case "sphereVolume":
      return close(answer, sliceVolume(sphere(model.r), 2 * model.r));
    case "sphereSurface":
      // Superficie della sfera come derivata del volume rispetto al raggio: (V(r + ε) − V(r − ε)) / 2ε.
      return close(answer, (sliceVolume(sphere(model.r + 1e-3), 2 * (model.r + 1e-3), 20000) - sliceVolume(sphere(model.r - 1e-3), 2 * (model.r - 1e-3), 20000)) / 2e-3);
    case "coneSurface":
      return close(answer, bandArea((z) => model.r * (1 - z / model.h), model.h) + (model.total ? Math.PI * model.r ** 2 : 0));
    case "cylinderSurface":
      return close(answer, bandArea(() => model.r, model.h) + 2 * Math.PI * model.r ** 2);
    case "coneFromApothem": {
      const H = Math.sqrt(model.g ** 2 - model.r ** 2);
      // Il cono ricostruito ha davvero quell'apotema: la sua superficie laterale è π r g.
      return close(bandArea((z) => model.r * (1 - z / H), H), Math.PI * model.r * model.g) && close(answer, sliceVolume((z) => model.r * (1 - z / H), H));
    }
    case "sphereFromSurface":
      return close(answer, sliceVolume(sphere(model.r), 2 * model.r));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A11",
  lesson: "V1.M11.L11",
  title: "Cilindro, cono, sfera",
  levels: [1, 2, 3, 4],
  errors: ["GEO.FORMULA_SOLIDO", "GEO.LATO_ALTEZZA", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.RAGGIO_DIAMETRO", "GEO.SIMILITUDINE", "ALG.COEFFICIENTE_INVERTITO", "LOG.DATI_INSUFFICIENTI"],
  limits: { maxInteger: 5000, maxDenominator: 3 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
