// V1.M10.A13.g1 — Triangoli qualunque: area con il seno, teorema dei seni, teorema del coseno (risposta:
// un numero esatto, oppure un angolo in gradi).
//
// Costruzione all'indietro: si sceglie prima il triangolo, cioè gli angoli notevoli e uno o due lati interi;
// gli altri elementi seguono dalle formule della lezione V1.M10.L13, con numeri esatti con le radici (il
// seno del terzo angolo, anche di 75° o 105°, con la formula di addizione: 75° = 30° + 45°).
//
// Livello 1: l'area ½ab sin γ con γ ottuso (120°, 135°, 150°); oppure il teorema dei seni per il lato
//            opposto a un angolo dato (b = a sin β / sin α).
// Livello 2: il teorema dei seni per il lato opposto al terzo angolo (c = a sin γ / sin α, γ = 180° − α − β).
// Livello 3: il teorema del coseno per un angolo, dati i tre lati (γ di 60° o di 120°).
// Livello 4 «TOL», con il caso ambiguo della lezione (risposta `choice`):
//   «due lati»  due lati e un angolo non compreso: l'altro angolo può avere due valori, uno solo o nessuno;
//   «area»      due lati e l'area: l'angolo compreso ha un seno noto, quindi due valori (uno solo se il testo dice
//               che è ottuso);
//   «coseno»    due lati e l'angolo compreso di 60° o 120°: il terzo lato o il perimetro.
//
// Errori tipici, rifatti sui numeri:
//   TRIG.SENO_COSENO           il coseno al posto del seno (nell'area, nella proporzione), o l'angolo che ha
//                              quel numero come seno;
//   TRIG.SEGNO_QUADRANTE       il segno dell'angolo ottuso perso: 60° invece di 120°;
//   GEO.FORMULA_SOLIDO         l'area senza il ½;
//   ALG.COEFFICIENTE_INVERTITO la proporzione capovolta: b = a sin α / sin β;
//   TRIG.SOMMA_ARGOMENTI       sin γ = sin(α + β) scritto sin α + sin β;
//   TRIG.GRADI_RADIANTI        π rimasto nella conversione (60π invece di 60°); 60 da solo è giusto, «in gradi» è
//                              già nella domanda.
// Solo al livello 4:
//   TRIG.SOLUZIONI_PERSE       dal seno solo l'angolo acuto, senza il supplementare;
//   COND.SOLUZIONI_ESTRANEE    il supplementare tenuto anche se la somma degli angoli supera 180°;
//   TRIG.INVERSA_INTERVALLO    l'angolo ottuso preso per l'arcoseno;
//   CALC.PRECEDENZA            (a² + b² − 2ab)·cos γ;
//   LOG.DA_UN_ESEMPIO          uno dei due angoli non va bene, quindi «nessun triangolo»;
//   LOG.DATI_INSUFFICIENTI     «non si può stabilire»;
//   LOG.RISPOSTA_IMPLAUSIBILE  un lato lungo quanto la somma degli altri due;
//   LOG.ALTRA_DOMANDA          c² al posto di c, c al posto del perimetro.
//
// Verifica: si costruisce il triangolo in virgola mobile con le coordinate dei vertici (dagli angoli e da
// un lato) e si misurano direttamente lati, angoli e area.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, mul, num, pi, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { exactTrig, smallNumbers, surdExpr, surdLatex } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A13.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  /** Area con due lati e l'angolo compreso γ (in gradi). */
  | { readonly kind: "area"; readonly a: number; readonly b: number; readonly gamma: number }
  /** Teorema dei seni: dati a, α, β, il lato b (opposto a β) oppure c (opposto a γ). */
  | { readonly kind: "sines"; readonly a: number; readonly alpha: number; readonly beta: number; readonly wanted: "b" | "c" }
  /** Teorema del coseno: dati a, b, c, l'angolo γ (opposto a c). */
  | { readonly kind: "cosines"; readonly a: number; readonly b: number; readonly gamma: number };

// ───────────────────────────── i valori esatti ─────────────────────────────

/** Seno e coseno di un angolo in gradi, multiplo di 15°: i multipli di 30° e 45° dalla tabella, gli altri come somma. */
function sinCos(d: number): { readonly sin: Surd; readonly cos: Surd } {
  if (d % 30 === 0 || d % 45 === 0) return { sin: exactTrig("sin", R(d, 180)) as Surd, cos: exactTrig("cos", R(d, 180)) as Surd };
  // d = p + 45 con p multiplo di 30 (75° = 30° + 45°): formula di addizione su due angoli notevoli.
  const p = d - 45;
  const first = { sin: exactTrig("sin", R(p, 180)) as Surd, cos: exactTrig("cos", R(p, 180)) as Surd };
  const second = { sin: Surd.sqrt(2).div(2), cos: Surd.sqrt(2).div(2) };
  return { sin: first.sin.mul(second.cos).add(first.cos.mul(second.sin)), cos: first.cos.mul(second.cos).sub(first.sin.mul(second.sin)) };
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const ANGLES = [30, 45, 60, 90, 120, 135, 150];

function buildLevel1(rng: Rng_): Model {
  if (rng.bool()) {
    const a = rng.int(2, 15);
    const b = rng.int(2, 15);
    return { kind: "area", a, b, gamma: rng.pick([120, 135, 150]) };
  }
  for (;;) {
    const alpha = rng.pick(ANGLES);
    const beta = rng.pick(ANGLES);
    if (alpha + beta >= 180 || alpha === beta) continue;
    return { kind: "sines", a: rng.int(2, 20), alpha, beta, wanted: "b" };
  }
}

function buildLevel2(rng: Rng_): Model {
  for (;;) {
    const alpha = rng.pick(ANGLES);
    const beta = rng.pick(ANGLES);
    if (alpha + beta >= 180) continue;
    return { kind: "sines", a: rng.int(2, 20), alpha, beta, wanted: "c" };
  }
}

function buildLevel3(rng: Rng_): Model {
  return { kind: "cosines", a: rng.int(2, 12), b: rng.int(2, 12), gamma: rng.pick([60, 120]) };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (model.kind === "cosines" && model.a === model.b) continue;
    const wrong = wrongAnswers(model, true);
    const clean = [correctExpr(model), ...wrong.map((w) => w.value)].every((value) => smallNumbers(value, 2000));
    const enough = level === 1 ? 2 : 3;
    // Con i segni lasciati cadere due sbagliate possono coincidere (α = 120°, β = 30°): quei triangoli non vanno più bene.
    if (clean && wrong.length >= enough && wrongAnswers(model).length >= enough) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** c² dal teorema del coseno (razionale per γ = 60° o 120°). */
const cSquared = (a: number, b: number, gamma: number): Rational => R(a * a + b * b).sub(R(2 * a * b).mul((sinCos(gamma).cos as Surd).toRational()));

/** Il terzo angolo. */
const thirdAngle = (model: { alpha: number; beta: number }): number => 180 - model.alpha - model.beta;

function correctExpr(model: Model): Expr {
  switch (model.kind) {
    case "area":
      return surdExpr(sinCos(model.gamma).sin.mul(model.a * model.b).div(2));
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      return surdExpr(sinCos(target).sin.mul(model.a).div(sinCos(model.alpha).sin));
    }
    case "cosines":
      return degrees(num(model.gamma));
  }
}

/**
 * Le risposte sbagliate. Lunghezze e aree sono positive: chi usa il coseno di un angolo ottuso il meno lo lascia cadere
 * (docs/controllo, D03-20). Con `asComputed` i numeri restano come escono dal conto: servono solo a decidere quali
 * triangoli vanno bene, come quando il generatore è uscito, così gli esercizi già visti restano quelli.
 */
function wrongAnswers(model: Model, asComputed = false): ExpectedWrong<Expr>[] {
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  const push = (error: ErrorCode, value: Surd | null): void => {
    candidates.push(value === null || value.isZero() ? null : { error, value: surdExpr(asComputed || value.sign() > 0 ? value : value.neg()) });
  };
  switch (model.kind) {
    case "area": {
      const { sin, cos } = sinCos(model.gamma);
      push("TRIG.SENO_COSENO", cos.mul(model.a * model.b).div(2));
      if (asComputed) push("TRIG.SEGNO_QUADRANTE", sin.mul(model.a * model.b).div(-2));
      else push("GEO.FORMULA_SOLIDO", sin.mul(model.a * model.b));
      break;
    }
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      const sa = sinCos(model.alpha);
      const st = sinCos(target);
      push("ALG.COEFFICIENTE_INVERTITO", sa.sin.mul(model.a).div(st.sin));
      push("TRIG.SENO_COSENO", sa.cos.isZero() ? null : st.cos.mul(model.a).div(sa.cos));
      if (model.wanted === "c") push("TRIG.SOMMA_ARGOMENTI", sa.sin.add(sinCos(model.beta).sin).mul(model.a).div(sa.sin));
      break;
    }
    case "cosines":
      candidates.push({ error: "TRIG.SEGNO_QUADRANTE", value: degrees(num(180 - model.gamma)) });
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: mul(num(model.gamma), pi) });
      // L'angolo che ha come seno il valore trovato per il coseno: 1/2 → 30°, −1/2 → −30°.
      candidates.push({ error: "TRIG.SENO_COSENO", value: degrees(num(model.gamma === 60 ? 30 : -30)) });
      break;
  }
  return distinctWrongExpressions(correctExpr(model), candidates).slice(0, 4);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const deg = (d: number): string => `${d}^{\\circ}`;

function promptOf(model: Model): string {
  switch (model.kind) {
    case "area":
      return `In un triangolo due lati misurano $a = ${model.a}$ e $b = ${model.b}$, e l'angolo compreso tra loro è $\\gamma = ${deg(model.gamma)}$. Calcola l'area del triangolo, in forma esatta.`;
    case "sines":
      return `In un triangolo il lato $a = ${model.a}$ è opposto all'angolo $\\alpha = ${deg(model.alpha)}$, e l'angolo $\\beta$, opposto al lato $b$, misura $${deg(model.beta)}$. ${model.wanted === "b" ? "Quanto è lungo il lato $b$?" : "Quanto è lungo il lato $c$, opposto al terzo angolo $\\gamma$?"} Scrivi il valore esatto.`;
    case "cosines":
      return `In un triangolo i lati misurano $a = ${model.a}$, $b = ${model.b}$ e $c = ${surdLatex(Surd.sqrt(cSquared(model.a, model.b, model.gamma)))}$. Quanto misura l'angolo $\\gamma$, opposto a $c$? Scrivi la misura in gradi.`;
  }
}

function stepsOf(model: Model): SolutionStep[] {
  switch (model.kind) {
    case "area": {
      const { sin } = sinCos(model.gamma);
      return [
        step(`**Il seno.** $\\sin ${deg(model.gamma)} = \\sin ${deg(180 - model.gamma)} = ${surdLatex(sin)}$: in un triangolo il seno di un angolo ottuso è positivo.`),
        step(`**L'area.** Metà del prodotto di due lati per il seno dell'angolo compreso.`, `\\text{Area} = \\frac12 ab\\sin\\gamma = \\frac12 \\cdot ${model.a} \\cdot ${model.b} \\cdot ${surdLatex(sin)} = ${toLatex(correctExpr(model))}`),
      ];
    }
    case "sines": {
      const target = model.wanted === "b" ? model.beta : thirdAngle(model);
      const steps: SolutionStep[] = [];
      if (model.wanted === "c") {
        const gamma = thirdAngle(model);
        steps.push(step(`**Il terzo angolo.** $\\gamma = 180^{\\circ} - ${deg(model.alpha)} - ${deg(model.beta)} = ${deg(gamma)}$, e $\\sin ${deg(gamma)} = ${surdLatex(sinCos(gamma).sin)}$${gamma % 30 !== 0 && gamma % 45 !== 0 ? " (formula di addizione)" : ""}.`));
      }
      const side = model.wanted;
      steps.push(step(`**Teorema dei seni.** $\\frac{a}{\\sin\\alpha} = \\frac{${side}}{\\sin${side === "b" ? "\\beta" : "\\gamma"}}$, quindi $${side} = \\frac{a\\sin${side === "b" ? "\\beta" : "\\gamma"}}{\\sin\\alpha}$.`, `${side} = \\frac{${model.a} \\cdot ${surdLatex(sinCos(target).sin)}}{${surdLatex(sinCos(model.alpha).sin)}} = ${toLatex(correctExpr(model))}`));
      return steps;
    }
    case "cosines": {
      const c2 = cSquared(model.a, model.b, model.gamma);
      const cos = (sinCos(model.gamma).cos as Surd).toRational();
      return [
        step(`**Teorema del coseno.** $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$, quindi $\\cos\\gamma = \\frac{a^2 + b^2 - c^2}{2ab}$.`, `\\cos\\gamma = \\frac{${model.a * model.a} + ${model.b * model.b} - ${toLatex(num(c2))}}{${2 * model.a * model.b}} = ${toLatex(num(cos))}`),
        step(`**L'angolo.** Tra $0^{\\circ}$ e $180^{\\circ}$ il coseno decide l'angolo senza ambiguità: ${cos.sign() < 0 ? "negativo vuol dire ottuso" : "positivo vuol dire acuto"}, $\\gamma = ${deg(model.gamma)}$.`),
      ];
    }
  }
}

function draftOf(model: Model): ExerciseDraft {
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctExpr(model), wrong: wrongAnswers(model), mode: exact, ...(model.kind === "cosines" ? { form: ["degrees" as const], unit: "degrees" as const } : {}) },
    steps: stepsOf(model),
    hints:
      model.kind === "area"
        ? ["Quale formula dà l'area con due lati e l'angolo compreso?", "Area $= \\frac12 ab\\sin\\gamma$; il seno di un angolo ottuso è quello del suo supplementare, positivo."]
        : model.kind === "sines"
          ? ["Conosci un lato e l'angolo opposto: quale teorema li lega agli altri?", "Teorema dei seni: ogni lato diviso il seno dell'angolo opposto dà lo stesso numero. Se serve, il terzo angolo è $180^\\circ$ meno gli altri due."]
          : ["Conosci i tre lati: quale teorema dà un angolo?", "Dal teorema del coseno ricava $\\cos\\gamma = \\dfrac{a^2 + b^2 - c^2}{2ab}$; il segno dice se l'angolo è acuto o ottuso."],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

type TolModel =
  /** a = m·s(α), b = m·s(β) con s = 2 sin: sin β viene notevole. `beta` è l'angolo acuto con quel seno. */
  | { readonly kind: "ambiguous"; readonly m: number; readonly alpha: number; readonly beta: number }
  /** Area ½ab sin γ; `gamma` è l'angolo acuto con quel seno, `obtuse`: il testo dice che γ è ottuso. */
  | { readonly kind: "fromArea"; readonly a: number; readonly b: number; readonly gamma: number; readonly obtuse: boolean }
  | { readonly kind: "third"; readonly a: number; readonly b: number; readonly gamma: 60 | 120; readonly wanted: "c" | "perimeter" };

/** Coppie (a, b) con il terzo lato intero, per γ = 60° e per γ = 120° (a meno di un fattore). */
const INTEGER_THIRD: Readonly<Record<60 | 120, readonly (readonly [number, number])[]>> = {
  60: [[3, 8], [5, 8], [7, 15], [8, 15], [5, 21], [16, 21]],
  120: [[3, 5], [7, 8], [5, 16], [7, 33], [9, 56], [16, 39], [11, 24]],
};

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["ambiguous", "ambiguous", "fromArea", "third", "third"] as const);
  for (;;) {
    const model = drawTol(rng, kind);
    if (tolOptionsOf(model).wrong.length >= TOL_WRONG) return model;
  }
}

function drawTol(rng: Rng_, kind: TolModel["kind"]): TolModel {
  switch (kind) {
    case "ambiguous":
      return { kind, m: rng.int(1, 12), alpha: rng.pick([30, 45, 60, 60, 90, 120, 135, 150]), beta: rng.pick([30, 45, 60]) };
    case "fromArea":
      return { kind, a: 2 * rng.int(1, 8), b: rng.int(2, 15), gamma: rng.pick([30, 45, 60]), obtuse: rng.bool(0.35) };
    case "third": {
      const gamma = rng.pick([60, 120] as const);
      const wanted = rng.pick(["c", "c", "perimeter"] as const);
      const [p, q] = rng.pick(INTEGER_THIRD[gamma]);
      const scale = q > 20 ? 1 : rng.int(1, 3);
      const [a, b] = rng.bool() ? [p * scale, q * scale] : [q * scale, p * scale];
      return { kind, a, b, gamma, wanted };
    }
  }
}

const UNKNOWN: TolOption = { text: "non si può stabilire con questi dati", key: "?" };
/** «Non si può stabilire» come errore: in questo generatore i dati bastano sempre, quindi si vede di rado. */
const unknown: TolSlip = { ...UNKNOWN, error: "LOG.DATI_INSUFFICIENTI", rare: true };
const NO_TRIANGLE: TolOption = { text: "nessun valore: un triangolo così non esiste", key: "nessuno" };

/** «solo 45°», «45° oppure 135°», o nessun triangolo. */
function anglesOption(angles: readonly number[]): TolOption {
  if (angles.length === 0) return NO_TRIANGLE;
  const sorted = [...angles].sort((p, q) => p - q);
  return { text: sorted.length === 1 ? `solo $${deg(sorted[0] as number)}$` : sorted.map((d) => `$${deg(d)}$`).join(" oppure "), key: sorted.join(",") };
}

/** L'angolo acuto con quel seno: 30°, 45°, 60°; null se il valore è impossibile (più di 1) o non notevole. */
function acuteWithSine(value: Surd): number | "impossible" | null {
  if (value.toNumber() > 1 + 1e-12) return "impossible";
  return [30, 45, 60].find((d) => sinCos(d).sin.eq(value)) ?? null;
}

/** I valori possibili dell'angolo β con quel seno in un triangolo che ha già un angolo α. */
const fitting = (acute: number, alpha: number): number[] => [acute, 180 - acute].filter((d) => alpha + d < 180);

const chord = (d: number): Surd => sinCos(d).sin.mul(2);

function tolOptionsOf(model: TolModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const slip = (error: ErrorCode, option: TolOption): TolSlip => ({ error, ...option });
  switch (model.kind) {
    case "ambiguous": {
      const { alpha, beta } = model;
      // Lati uguali: triangolo isoscele, un'altra storia.
      if (chord(alpha).eq(chord(beta))) return { correct: UNKNOWN, wrong: [] };
      const right = fitting(beta, alpha);
      const correct = anglesOption(right);
      // Il coseno di α al posto del seno nella proporzione.
      const withCosine = acuteWithSine(chord(beta).mul(sinCos(alpha).cos).div(chord(alpha)));
      return {
        correct,
        wrong: tolWrongs(correct, [
          right.length === 2 ? slip("TRIG.SOLUZIONI_PERSE", anglesOption([beta])) : slip("COND.SOLUZIONI_ESTRANEE", anglesOption([beta, 180 - beta])),
          right.length === 0 ? slip("COND.SOLUZIONI_ESTRANEE", anglesOption([beta])) : null,
          slip("TRIG.INVERSA_INTERVALLO", anglesOption([180 - beta])),
          withCosine === null || sinCos(alpha).cos.sign() < 0 ? null : slip("TRIG.SENO_COSENO", withCosine === "impossible" ? NO_TRIANGLE : anglesOption(fitting(withCosine, alpha))),
          // L'angolo che ha quel numero come coseno.
          slip("TRIG.SENO_COSENO", anglesOption(right.length === 2 ? [90 - beta, 90 + beta] : [90 - beta])),
          // Il supplementare non va bene, quindi si scarta tutto.
          right.length === 1 ? slip("LOG.DA_UN_ESEMPIO", NO_TRIANGLE) : null,
          // Il terzo angolo al posto di quello chiesto.
          right.length === 1 ? slip("LOG.ALTRA_DOMANDA", anglesOption([180 - alpha - beta])) : null,
          unknown,
        ]),
      };
    }
    case "fromArea": {
      const { gamma, obtuse } = model;
      const right = obtuse ? [180 - gamma] : [gamma, 180 - gamma];
      const correct = anglesOption(right);
      return {
        correct,
        wrong: tolWrongs(correct, [
          obtuse ? slip("TRIG.SEGNO_QUADRANTE", anglesOption([gamma])) : slip("TRIG.SOLUZIONI_PERSE", anglesOption([gamma])),
          obtuse ? slip("COND.SOLUZIONI_ESTRANEE", anglesOption([gamma, 180 - gamma])) : slip("TRIG.INVERSA_INTERVALLO", anglesOption([180 - gamma])),
          slip("TRIG.SENO_COSENO", anglesOption(obtuse ? [90 + gamma] : [90 - gamma, 90 + gamma])),
          unknown,
          // Il solo angolo che ha quel numero come coseno.
          slip("TRIG.SENO_COSENO", anglesOption([90 - gamma])),
        ]),
      };
    }
    case "third": {
      const { a, b, gamma, wanted } = model;
      const around = wanted === "perimeter" ? a + b : 0;
      const option = (value: Surd): TolOption => {
        const latex = surdLatex(value.add(R(around)));
        return { text: `$${latex}$`, key: latex };
      };
      const c = Surd.sqrt(cSquared(a, b, gamma));
      const otherSign = Surd.sqrt(cSquared(a, b, 180 - gamma));
      const plain = (value: number): TolOption => ({ text: `$${value}$`, key: `${value}` });
      const cos = (sinCos(gamma).cos as Surd).toRational();
      const wrongOrder = R((a - b) ** 2).mul(cos);
      return {
        correct: option(c),
        wrong: tolWrongs(option(c), [
          slip("TRIG.SEGNO_QUADRANTE", option(otherSign)),
          wrongOrder.sign() > 0 ? slip("CALC.PRECEDENZA", option(Surd.sqrt(wrongOrder))) : null,
          slip("LOG.ALTRA_DOMANDA", wanted === "c" ? plain(Number(cSquared(a, b, gamma).n)) : { text: `$${surdLatex(c)}$`, key: surdLatex(c) }),
          slip("LOG.RISPOSTA_IMPLAUSIBILE", plain(wanted === "c" ? a + b : 2 * (a + b))),
          // Il teorema di Pitagora in un triangolo che non è rettangolo.
          { ...slip("TRIG.SENO_COSENO", option(Surd.sqrt(R(a * a + b * b)))), note: `Il teorema di Pitagora vale solo se l'angolo tra i due lati è retto. Qui è di $${deg(gamma)}$: nel quadrato del terzo lato resta il termine $-2ab\\cos\\gamma$ (teorema del coseno).` } as TolSlip,
          unknown,
        ]),
      };
    }
  }
}

/** Le misure del testo. */
const sideOf = (m: number, d: number): string => surdLatex(chord(d).mul(m));
const areaOf = (model: Extract<TolModel, { kind: "fromArea" }>): string => surdLatex(sinCos(model.gamma).sin.mul(model.a * model.b).div(2));

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "ambiguous":
      return `In un triangolo il lato $a = ${sideOf(model.m, model.alpha)}$ è opposto all'angolo $\\alpha = ${deg(model.alpha)}$, e un altro lato misura $b = ${sideOf(model.m, model.beta)}$. Quanto può misurare l'angolo $\\beta$, opposto a $b$?`;
    case "fromArea":
      return `Due lati di un triangolo misurano $${model.a}$ e $${model.b}$, e l'area è $${areaOf(model)}$. ${model.obtuse ? "L'angolo $\\gamma$ compreso tra i due lati è ottuso. Quanto misura?" : "Quanto può misurare l'angolo $\\gamma$ compreso tra i due lati?"}`;
    case "third":
      return `Due lati di un triangolo misurano $${model.a}$ e $${model.b}$ e formano un angolo di $${deg(model.gamma)}$. ${model.wanted === "c" ? "Il terzo lato misura:" : "Il perimetro del triangolo è:"}`;
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  const { correct } = tolOptionsOf(model);
  switch (model.kind) {
    case "ambiguous": {
      const { m, alpha, beta } = model;
      const value = surdLatex(sinCos(beta).sin);
      const check = (d: number): string => `con $${deg(d)}$ la somma $${deg(alpha)} + ${deg(d)} = ${deg(alpha + d)}$ ${alpha + d < 180 ? `lascia $${deg(180 - alpha - d)}$ al terzo angolo: va bene` : "non lascia posto al terzo angolo: si scarta"}`;
      return [
        step("**Teorema dei seni.** $\\frac{a}{\\sin\\alpha} = \\frac{b}{\\sin\\beta}$, quindi $\\sin\\beta = \\frac{b\\sin\\alpha}{a}$.", `\\sin\\beta = \\frac{${sideOf(m, beta)} \\cdot ${surdLatex(sinCos(alpha).sin)}}{${sideOf(m, alpha)}} = ${value}`),
        step(`**Due candidati.** Il seno non basta a decidere l'angolo: $${value}$ è il seno di $${deg(beta)}$ e del suo supplementare $${deg(180 - beta)}$.`),
        step(`**Il controllo.** Gli angoli sommano $180^{\\circ}$: ${check(beta)}; ${check(180 - beta)}.`),
        step(`**Risposta:** ${correct.text}.`),
      ];
    }
    case "fromArea": {
      const { a, b, gamma, obtuse } = model;
      const value = surdLatex(sinCos(gamma).sin);
      return [
        step("**La formula dell'area.** $\\mathcal{A} = \\frac12 ab\\sin\\gamma$, quindi $\\sin\\gamma = \\frac{2\\mathcal{A}}{ab}$.", `\\sin\\gamma = \\frac{2 \\cdot ${areaOf(model)}}{${a} \\cdot ${b}} = ${value}`),
        step(`**Due candidati.** Hanno seno $${value}$ sia $${deg(gamma)}$ sia il suo supplementare $${deg(180 - gamma)}$. ${obtuse ? "Il testo dice che l'angolo è ottuso: resta il secondo." : "I due lati formano un triangolo con ciascuno dei due angoli: vanno bene tutti e due."}`),
        step(`**Risposta:** ${correct.text}.`),
      ];
    }
    case "third": {
      const { a, b, gamma, wanted } = model;
      const c2 = cSquared(a, b, gamma);
      const c = surdLatex(Surd.sqrt(c2));
      const positive = gamma === 60;
      const steps = [
        step(`**Teorema del coseno.** Due lati e l'angolo compreso: $c^2 = a^2 + b^2 - 2ab\\cos\\gamma$, con $\\cos ${deg(gamma)} = ${positive ? "\\frac12" : "-\\frac12"}$${positive ? "" : ": l'angolo è ottuso, il coseno è negativo e il termine si **aggiunge**"}.`),
        step(`**Il conto.** Prima il prodotto, poi le somme: $2ab\\cos\\gamma = ${positive ? "" : "-"}${a * b}$.`, `c^2 = ${a * a} + ${b * b} ${positive ? "-" : "+"} ${a * b} = ${toLatex(num(c2))}`),
        step(`**Il lato.** $c = \\sqrt{${toLatex(num(c2))}} = ${c}$. Controllo: è minore di $${a} + ${b} = ${a + b}$, come deve essere in un triangolo.`),
      ];
      if (wanted === "perimeter") steps.push(step("**Il perimetro.**", `${a} + ${b} + ${c} = ${correct.key}`));
      return steps;
    }
  }
}

function tolHints(model: TolModel): [string, string] {
  switch (model.kind) {
    case "ambiguous":
      return ["Quale teorema lega due lati e i loro angoli opposti?", "Il teorema dei seni dà il seno di $\\beta$. Quanti angoli tra $0^{\\circ}$ e $180^{\\circ}$ hanno quel seno? Per ognuno controlla che resti posto per il terzo angolo."];
    case "fromArea":
      return ["Quale formula dà l'area con due lati e l'angolo compreso?", "Dalla formula ricavi il seno dell'angolo. Quanti angoli tra $0^{\\circ}$ e $180^{\\circ}$ hanno quel seno?"];
    case "third":
      return ["Conosci due lati e l'angolo compreso: quale teorema dà il terzo lato?", "Teorema del coseno. Guarda il segno del coseno: con un angolo ottuso è negativo. Alla fine controlla che il lato sia minore della somma degli altri due."];
  }
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { correct, wrong } = tolOptionsOf(model);
  return { prompt: tolPrompt(model), answer: { kind: "choice", correct: correct.text, wrong }, steps: tolSteps(model), hints: tolHints(model) };
}

/** Il ricalcolo: si cercano tutti i triangoli, grado per grado (angoli) o con le coordinate (lati). */
function tolVerify(model: TolModel, exercise: Exercise): boolean {
  if (exercise.answer.kind !== "choice") return false;
  const rad = (d: number): number => (d * Math.PI) / 180;
  const { correct } = tolOptionsOf(model);
  if (exercise.answer.correct !== correct.text) return false;
  if (model.kind === "third") {
    const c = Math.hypot(model.a - model.b * Math.cos(rad(model.gamma)), model.b * Math.sin(rad(model.gamma)));
    const value = model.wanted === "c" ? c : model.a + model.b + c;
    return Math.abs(Number(correct.key) - value) < 1e-9;
  }
  const found: number[] = [];
  for (let d = 1; d < 180; d++) {
    if (model.kind === "fromArea") {
      const area = (model.a * model.b * Math.sin(rad(d))) / 2;
      if (Math.abs(area - (model.a * model.b * Math.sin(rad(model.gamma))) / 2) < 1e-9 && (!model.obtuse || d > 90)) found.push(d);
    } else if (d + model.alpha < 180) {
      // Il triangolo con angoli α e d e lato a: il lato opposto a d è quello del testo?
      const [a, b] = [2 * model.m * Math.sin(rad(model.alpha)), 2 * model.m * Math.sin(rad(model.beta))];
      if (Math.abs((a * Math.sin(rad(d))) / Math.sin(rad(model.alpha)) - b) < 1e-9) found.push(d);
    }
  }
  return anglesOption(found).key === correct.key;
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Il triangolo con le coordinate: C nell'origine, CA sull'asse x, CB a un angolo γ. */
function verify(exercise: Exercise): boolean {
  if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
  if (exercise.answer.kind !== "number") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const answer = evaluate(exercise.answer.correct);
  const rad = (d: number): number => (d * Math.PI) / 180;
  if (model.kind === "area" || model.kind === "cosines") {
    // a = CB, b = CA.
    const A = [model.b, 0];
    const B = [model.a * Math.cos(rad(model.gamma)), model.a * Math.sin(rad(model.gamma))];
    const area = Math.abs((A[0] as number) * (B[1] as number) - (A[1] as number) * (B[0] as number)) / 2;
    if (model.kind === "area") return Math.abs(area - answer) < 1e-9;
    // L'angolo in C misurato dai lati, con il valore di c scritto nel testo.
    const c = Math.hypot((A[0] as number) - (B[0] as number), (A[1] as number) - (B[1] as number));
    const gamma = Math.acos((model.a ** 2 + model.b ** 2 - c ** 2) / (2 * model.a * model.b));
    return Math.abs(gamma - answer) < 1e-9 && Math.abs(c ** 2 - cSquared(model.a, model.b, model.gamma).toNumber()) < 1e-9;
  }
  // Teorema dei seni: B nell'origine, BC = a sull'asse x, l'angolo β in B e γ in C.
  const gamma = 180 - model.alpha - model.beta;
  const t = Math.tan(rad(model.beta));
  const u = Math.tan(rad(gamma));
  // A sta sulla retta da B con angolo β e su quella da C con angolo 180° − γ.
  let x: number;
  if (model.beta === 90) x = 0;
  else if (gamma === 90) x = model.a;
  else x = (u * model.a) / (u + t);
  const y = model.beta === 90 ? model.a * Math.tan(rad(gamma)) : x * t;
  const b = Math.hypot(x - model.a, y);
  const c = Math.hypot(x, y);
  return Math.abs((model.wanted === "b" ? b : c) - answer) < 1e-9;
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A13",
  lesson: "V1.M10.L13",
  title: "Triangoli qualunque",
  levels: [1, 2, 3, 4],
  errors: [
    "TRIG.SENO_COSENO", "TRIG.SEGNO_QUADRANTE", "ALG.COEFFICIENTE_INVERTITO", "TRIG.SOMMA_ARGOMENTI", "TRIG.GRADI_RADIANTI", "TRIG.SOLUZIONI_PERSE",
    "COND.SOLUZIONI_ESTRANEE", "TRIG.INVERSA_INTERVALLO", "GEO.FORMULA_SOLIDO", "CALC.PRECEDENZA", "LOG.DA_UN_ESEMPIO", "LOG.DATI_INSUFFICIENTI", "LOG.RISPOSTA_IMPLAUSIBILE", "LOG.ALTRA_DOMANDA",
  ],
  limits: { maxInteger: 2000, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify,
});
