// V1.M10.A01.g1 — Conversioni tra gradi e radianti (risposta: un angolo esatto).
//
// Costruzione all'indietro: si sceglie prima l'angolo come multiplo razionale di π (r·π), poi lo si
// scrive nell'unità del testo; la risposta è lo stesso angolo nell'altra unità. Il testo chiede la forma
// (radianti: multiplo di π; gradi: con il simbolo °), e la risposta dichiara il vincolo `radians` o `degrees`.
//
// Livello 1: multipli di 10°, 15°, 18° tra 10° e 360°, in un verso o nell'altro (210° → 7π/6, 5π/4 → 225°).
// Livello 2: multipli di 5° anche negativi e oltre il giro (−125°, 470°); radianti con denominatori 5, 9,
//            10, 12, 18, 36 (7π/12 → 105°).
// Livello 3: con i primi (25°30′ → 17π/120), oppure l'angolo in [0; 2π) con lo stesso lato finale di un
//            angolo orientato negativo o di più giri (750° → π/6), come nella lezione V1.M10.L01.
// Livello 4 «TOL», senza calcolatrice (risposta `choice`):
//   «stima»      quanti gradi sono circa 4 radianti, quanti radianti circa 100° (un radiante è poco meno di 60°);
//   «confronto»  il più grande (o il più piccolo) tra angoli scritti in gradi, in multipli di π e con un numero;
//   «arco»       l'angolo al centro da arco e raggio, con la definizione di radiante.
//
// Errori tipici, rifatti sui numeri (d gradi, r·π radianti):
//   TRIG.GRADI_RADIANTI       verso i radianti moltiplica solo per π (dπ), oppure dimentica π (d/180),
//                             oppure prende π = 360° (d/360·π); verso i gradi dimentica il simbolo
//                             (225 invece di 225°), prende π = 360° (450°) oppure non toglie π (225π°);
//   ALG.COEFFICIENTE_INVERTITO capovolge la proporzione: (180/d)·π, oppure 180°/r;
//   TRIG.PERIODICITA          nel livello 3 non toglie i giri: l'angolo convertito ma non ridotto.
// Solo al livello 4:
//   TRIG.GRADI_RADIANTI       anche 2 radianti presi per 2°, e un numero confrontato con i gradi senza convertire;
//   CALC.CONFRONTO_NUMERI     un multiplo di π confrontato male con gli altri angoli;
//   GEO.RAGGIO_DIAMETRO       l'arco diviso per il diametro invece che per il raggio;
//   LOG.ALTRA_DOMANDA         l'angolo dell'altro arco, quello che completa la circonferenza.
//
// Verifica: il motore valuta i gradi in radianti (30° vale π/6): testo e risposta devono valere lo stesso
// numero; per la riduzione, la differenza è un multiplo di 2π e la risposta sta in [0; 2π).

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type RichText, type SolutionStep } from "../../../esercizi";
import { degrees, evaluate, fn, mul, neg, num, pi, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { step } from "../../comuni/equations";
import { tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { degreesExpr, degreeValue, radians, reduceTurn, type Angle } from "../../comuni/trig";
import { distinctWrongExpressions } from "../../comuni/wrong";

const CODE = "V1.M10.A01.g1";
type Rng_ = GeneratorContext["rng"];
const R = (n: number, d = 1): Rational => Rational.of(n, d);

type Model =
  /** Dai gradi (con primi, se minutes > 0) ai radianti. */
  | { readonly kind: "toRadians"; readonly deg: number; readonly minutes: number }
  /** Dai radianti (r·π) ai gradi. */
  | { readonly kind: "toDegrees"; readonly r: Angle }
  /** L'angolo in [0; 2π) con lo stesso lato finale di deg gradi. */
  | { readonly kind: "reduce"; readonly deg: number };

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

/** I multipli di 10°, di 15° e di 18° tra 10° e 360°. */
const LEVEL1_DEGREES: readonly number[] = Array.from({ length: 360 }, (_, k) => k + 1).filter((d) => d % 10 === 0 || d % 15 === 0 || d % 18 === 0);

function buildLevel1(rng: Rng_): Model {
  const d = rng.pick(LEVEL1_DEGREES);
  return rng.bool() ? { kind: "toRadians", deg: d, minutes: 0 } : { kind: "toDegrees", r: R(d, 180) };
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool(0.55)) {
    // Multipli di 5° che non sono multipli di 15° (25°, 100°, 325°), oppure negativi o oltre il giro.
    const d = rng.bool(0.5) ? 5 * rng.intExcept(1, 72, Array.from({ length: 24 }, (_, k) => 3 * (k + 1))) : 5 * rng.intExcept(-72, 144, Array.from({ length: 73 }, (_, k) => k));
    return { kind: "toRadians", deg: d, minutes: 0 };
  }
  const q = rng.pick([5, 9, 10, 12, 18, 36]);
  for (;;) {
    const p = rng.intExcept(-2 * q, 4 * q, [0]);
    const r = R(p, q);
    if (r.d === BigInt(q)) return { kind: "toDegrees", r };
  }
}

function buildLevel3(rng: Rng_): Model {
  if (rng.bool(0.4)) {
    // Gradi e primi: 30′ è mezzo grado, 15′ un quarto, 45′ tre quarti.
    return { kind: "toRadians", deg: rng.int(1, 179), minutes: rng.pick([15, 30, 45]) };
  }
  // Angolo orientato negativo o di più giri, multiplo di 15° (così il ridotto è un radiante «pulito»).
  const turns = rng.pick([-2, -1, -1, 1, 1, 2]);
  const rest = 15 * rng.int(1, 23);
  return { kind: "reduce", deg: rest + 360 * turns };
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model).length >= (level === 1 ? 2 : 3)) return model;
  }
}

// ───────────────────────────── risposta e risposte sbagliate ─────────────────────────────

/** I gradi del testo come numero razionale (25°30′ vale 25,5). */
const degreesOf = (model: { readonly deg: number; readonly minutes: number }): Rational => R(model.deg).add(R(model.minutes, 60));

/** L'angolo in gradi (anche con un numero non intero di gradi: è il risultato di un errore). */
function degreeExpr(value: Rational): Expr {
  if (value.sign() < 0) return neg(degrees(num(value.neg())));
  return degrees(num(value));
}

function correctOf(model: Model): Expr {
  switch (model.kind) {
    case "toRadians":
      return radians(degreesOf(model).div(180));
    case "toDegrees":
      return degreesExpr(model.r);
    case "reduce":
      return radians(reduceTurn(R(model.deg, 180)));
  }
}

/** Un multiplo di π, scartato se il numero davanti è troppo grande o troppo spezzato. */
function piMultiple(error: ErrorCode, k: Rational): ExpectedWrong<Expr> | null {
  return k.abs().cmp(720) > 0 || k.d > 360n ? null : { error, value: radians(k) };
}

function wrongAnswers(model: Model): ExpectedWrong<Expr>[] {
  const correct = correctOf(model);
  const candidates: (ExpectedWrong<Expr> | null)[] = [];
  switch (model.kind) {
    case "toRadians": {
      const d = degreesOf(model);
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", d));
      candidates.push(piMultiple("ALG.COEFFICIENTE_INVERTITO", R(180).div(d)));
      candidates.push(d.div(180).d > 360n ? null : { error: "TRIG.GRADI_RADIANTI", value: num(d.div(180)) });
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", d.div(360)));
      break;
    }
    case "toDegrees": {
      const d = degreeValue(model.r);
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: num(d) });
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: degreeExpr(d.mul(2)) });
      const inverted = R(180).div(model.r);
      candidates.push(inverted.isInteger() && inverted.abs().cmp(1080) <= 0 ? { error: "ALG.COEFFICIENTE_INVERTITO", value: degreeExpr(inverted) } : null);
      // π non tolto: 5π/4 · 180° scritto 225π°.
      candidates.push({ error: "TRIG.GRADI_RADIANTI", value: d.sign() < 0 ? neg(degrees(mul(num(d.neg()), pi))) : degrees(mul(num(d), pi)) });
      break;
    }
    case "reduce": {
      const reduced = reduceTurn(R(model.deg, 180));
      candidates.push({ error: "TRIG.PERIODICITA", value: radians(R(model.deg, 180)) });
      candidates.push(piMultiple("TRIG.GRADI_RADIANTI", degreeValue(reduced)));
      candidates.push(reduced.isZero() ? null : piMultiple("ALG.COEFFICIENTE_INVERTITO", reduced.inv()));
      break;
    }
  }
  return distinctWrongExpressions(correct, candidates);
}

// ───────────────────────────── passaggi e testo ─────────────────────────────

const l = (r: Rational): string => toLatex(num(r));

/** I gradi del testo scritti come nel testo: 25°30′ oppure −125°. */
function promptDegrees(model: { readonly deg: number; readonly minutes: number }): string {
  if (model.minutes > 0) return toLatex(degrees(model.deg, model.minutes));
  return toLatex(degreeExpr(R(model.deg)));
}

function stepsOf(model: Model): SolutionStep[] {
  switch (model.kind) {
    case "toRadians": {
      const d = degreesOf(model);
      const ratio = d.div(180);
      // 25°30′ diventa 25,5°: i primi sono sessantesimi di grado.
      const decimals = model.minutes === 30 ? 1 : 2;
      const shown = model.minutes > 0 ? `${d.toDecimalString(decimals).replace(",", "{,}")}` : `${Math.abs(model.deg)}`;
      const first = model.minutes > 0 ? `${model.minutes} primi sono $\\frac{${model.minutes}}{60} = ${l(R(model.minutes, 60))}$ di grado, quindi $${promptDegrees(model)} = ${shown}^\\circ$. ` : "";
      const sign = d.sign() < 0 ? "-" : "";
      return [
        step(`**Passo 1.** ${first}Scrivi la proporzione: gradi su $180^\\circ$ uguale a radianti su $\\pi$.`, `\\frac{\\alpha}{\\pi} = ${sign}\\frac{${shown}}{180}`),
        step(`**Passo 2.** Ricava $\\alpha$ e semplifica la frazione.`, `\\alpha = ${l(ratio)}\\,\\pi = ${toLatex(correctOf(model))}`),
      ];
    }
    case "toDegrees": {
      const angle = toLatex(radians(model.r));
      return [
        step(`**Passo 1.** Scrivi la proporzione: gradi su $180^\\circ$ uguale a radianti su $\\pi$. Il $\\pi$ si semplifica.`, `\\frac{\\alpha^\\circ}{180^\\circ} = \\frac{${angle}}{\\pi} = ${l(model.r)}`),
        step(`**Passo 2.** Ricava la misura in gradi: moltiplica per $180^\\circ$ e scrivi il simbolo del grado.`, `\\alpha^\\circ = ${l(model.r)} \\cdot 180^\\circ = ${toLatex(correctOf(model))}`),
      ];
    }
    case "reduce": {
      const turns = Math.floor(model.deg / 360);
      const rest = model.deg - 360 * turns;
      const r = R(rest, 180);
      const how = turns > 0 ? `togli ${turns === 1 ? "un giro" : `${turns} giri`}: $${model.deg}^\\circ - ${turns === 1 ? "" : `${turns} \\cdot `}360^\\circ = ${rest}^\\circ$` : `aggiungi ${-turns === 1 ? "un giro" : `${-turns} giri`}: $${promptDegrees({ deg: model.deg, minutes: 0 })} + ${-turns === 1 ? "" : `${-turns} \\cdot `}360^\\circ = ${rest}^\\circ$`;
      return [
        step(`**Giri.** Angoli che differiscono di un numero intero di giri hanno lo stesso lato finale: ${how}, che sta tra $0^\\circ$ e $360^\\circ$.`),
        step(`**Passo 1.** Scrivi la proporzione per $${rest}^\\circ$.`, `\\frac{\\alpha}{\\pi} = \\frac{${rest}}{180}`),
        step(`**Passo 2.** Ricava $\\alpha$ e semplifica.`, `\\alpha = ${l(r)}\\,\\pi = ${toLatex(correctOf(model))}`),
      ];
    }
  }
}

function promptOf(model: Model): string {
  switch (model.kind) {
    case "toRadians":
      return `Scrivi in radianti l'angolo di $${promptDegrees(model)}$. Dai la misura esatta, come multiplo di $\\pi$.`;
    case "toDegrees":
      return `Scrivi in gradi l'angolo di $${toLatex(radians(model.r))}$ radianti. Scrivi il simbolo del grado.`;
    case "reduce":
      return `Trova la misura in radianti, tra $0$ (compreso) e $2\\pi$ (escluso), dell'angolo che ha lo stesso lato finale dell'angolo orientato di $${promptDegrees({ deg: model.deg, minutes: 0 })}$.`;
  }
}

function draftOf(model: Model): ExerciseDraft {
  const toDegrees = model.kind === "toDegrees";
  return {
    prompt: promptOf(model),
    answer: { kind: "number", correct: correctOf(model), wrong: wrongAnswers(model), mode: exact, form: [toDegrees ? "degrees" : "radians"] },
    steps: stepsOf(model),
    hints: [
      model.kind === "reduce" ? "Prima togli o aggiungi giri interi ($360^\\circ$) finché l'angolo sta tra $0^\\circ$ e $360^\\circ$." : "A quanti radianti corrispondono $180^\\circ$?",
      toDegrees
        ? "Usa la proporzione $\\dfrac{\\alpha^\\circ}{180^\\circ} = \\dfrac{\\alpha}{\\pi}$: dividendo per $\\pi$ resta un numero, da moltiplicare per $180^\\circ$."
        : "Usa la proporzione $\\dfrac{\\alpha}{\\pi} = \\dfrac{\\alpha^\\circ}{180^\\circ}$: moltiplica i gradi per $\\dfrac{\\pi}{180}$, non solo per $\\pi$.",
    ],
  };
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

/** Un angolo da confrontare: scritto in gradi, come multiplo di π, oppure con un numero decimale di radianti. */
type Written = { readonly kind: "degrees"; readonly d: number } | { readonly kind: "pi"; readonly r: Angle } | { readonly kind: "number"; readonly tenths: number };

type TolModel =
  /** Circa quanti gradi (o radianti) è l'angolo; `skip`: quale dei cinque errori non si mostra. */
  | { readonly kind: "estimate"; readonly to: "degrees"; readonly halves: number; readonly skip: number }
  | { readonly kind: "estimate"; readonly to: "radians"; readonly d: number; readonly skip: number }
  | { readonly kind: "compare"; readonly ask: "maggiore" | "minore"; readonly angles: readonly Written[] }
  /** Arco lungo numerator/denominator·raggio (per π, se withPi). */
  | { readonly kind: "arc"; readonly radius: number; readonly ratio: Rational; readonly withPi: boolean };

const RADIAN = 180 / Math.PI;

function buildLevel4(rng: Rng_): TolModel {
  const kind = rng.pick(["estimate", "estimate", "compare", "compare", "arc", "arc"] as const);
  for (;;) {
    const model = drawTol(rng, kind);
    if (model !== null && tolOptionsOf(model).wrong.length >= TOL_WRONG) return model;
  }
}

function drawTol(rng: Rng_, kind: TolModel["kind"]): TolModel | null {
  switch (kind) {
    case "estimate":
      return rng.bool() ? { kind, to: "degrees", halves: rng.int(2, 16), skip: rng.int(0, 4) } : { kind, to: "radians", d: 10 * rng.int(4, 35), skip: rng.int(0, 4) };
    case "compare": {
      // Cinque angoli in una finestra di circa un radiante, a distanza di almeno 8° l'uno dall'altro.
      const low = rng.int(25, 220);
      const inside = (d: number): boolean => d >= low && d <= low + 75;
      const degreesPool = Array.from({ length: 34 }, (_, k) => 10 * (k + 1)).filter(inside);
      const piPool = [[1, 6], [1, 5], [1, 4], [1, 3], [2, 5], [1, 2], [3, 5], [2, 3], [3, 4], [4, 5], [5, 6], [1, 1], [7, 6], [6, 5], [5, 4], [4, 3], [7, 5], [3, 2], [5, 3], [7, 4]]
        .map(([n, d]) => R(n as number, d as number))
        .filter((r) => inside(degreeValue(r).toNumber()));
      const numberPool = Array.from({ length: 11 }, (_, k) => 5 * (k + 2)).filter((tenths) => inside((tenths / 10) * RADIAN));
      if (degreesPool.length < 2 || piPool.length < 2 || numberPool.length < 1) return null;
      const angles: Written[] = [
        ...rng.sample(degreesPool, 2).map((d): Written => ({ kind: "degrees", d })),
        ...rng.sample(piPool, 2).map((r): Written => ({ kind: "pi", r })),
        { kind: "number", tenths: rng.pick(numberPool) },
      ];
      const sorted = angles.map(degreesWritten).sort((a, b) => a - b);
      if (sorted.some((d, i) => i > 0 && d - (sorted[i - 1] as number) < 8)) return null;
      return { kind, ask: rng.pick(["maggiore", "maggiore", "minore"] as const), angles };
    }
    case "arc": {
      const withPi = rng.bool(0.6);
      const radius = rng.int(2, 15);
      if (withPi) {
        const ratio = R(rng.pick([20, 24, 30, 36, 40, 45, 54, 60, 72, 80, 90, 100, 108, 120, 135, 144, 150]), 180);
        return ratio.mul(radius).d <= 2n ? { kind, radius, ratio, withPi } : null;
      }
      const length = rng.int(2, 24);
      const ratio = R(length, radius);
      return ratio.isInteger() || ratio.cmp(5) > 0 || ratio.d > 6n ? null : { kind, radius, ratio, withPi };
    }
  }
}

/** La misura in gradi, in virgola mobile. */
const degreesWritten = (angle: Written): number => (angle.kind === "degrees" ? angle.d : angle.kind === "pi" ? degreeValue(angle.r).toNumber() : (angle.tenths / 10) * RADIAN);

function decimalText(value: number, digits: number): string {
  const text = value.toFixed(digits);
  // Gli zeri finali si tolgono solo dopo la virgola: 430 resta 430.
  return digits === 0 ? text : text.replace(/\.?0+$/, "").replace(".", "{,}");
}

const writtenLatex = (angle: Written): string => (angle.kind === "degrees" ? `${angle.d}^{\\circ}` : angle.kind === "pi" ? toLatex(radians(angle.r)) : decimalText(angle.tenths / 10, 1));

const degreeOption = (value: number): TolOption => {
  const shown = `${decimalText(value, value < 1 ? 2 : 0)}^{\\circ}`;
  return { text: `$${shown}$`, key: shown };
};
const radianOption = (value: number): TolOption => {
  const shown = decimalText(value, value < 10 ? 1 : 0);
  return { text: `$${shown}$ radianti`, key: shown };
};

function tolOptionsOf(model: TolModel): { readonly correct: TolOption; readonly wrong: ExpectedWrong<RichText>[] } {
  const slip = (error: ErrorCode, option: TolOption): TolSlip => ({ error, ...option });
  switch (model.kind) {
    case "estimate": {
      if (model.to === "degrees") {
        const n = model.halves / 2;
        const value = n * RADIAN;
        const slips = [
          slip("TRIG.GRADI_RADIANTI", degreeOption(2 * value)), // π preso per 360°
          slip("TRIG.GRADI_RADIANTI", degreeOption(value / 2)), // π preso per 90°
          slip("TRIG.GRADI_RADIANTI", degreeOption(180 * n)), // non diviso per π
          { error: "TRIG.GRADI_RADIANTI" as const, text: `$${decimalText(n, 1)}^{\\circ}$`, key: `${decimalText(n, 1)}^{\\circ}` },
          slip("ALG.COEFFICIENTE_INVERTITO", degreeOption(n / RADIAN)),
        ];
        return { correct: degreeOption(value), wrong: tolWrongs(degreeOption(value), slips.filter((_, i) => i !== model.skip)) };
      }
      const value = model.d / RADIAN;
      const slips = [
        slip("TRIG.GRADI_RADIANTI", radianOption(value / 2)), // π preso per 360°
        slip("TRIG.GRADI_RADIANTI", radianOption(2 * value)), // π preso per 90°
        slip("TRIG.GRADI_RADIANTI", radianOption(model.d * Math.PI)), // non diviso per 180
        slip("TRIG.GRADI_RADIANTI", radianOption(model.d / 180)), // senza π
        // Capovolta (e senza π); vicino a 100° sarebbe quasi uguale alla giusta: con una stima non si distingue.
        Math.abs(180 / model.d - value) > 0.25 * value ? slip("ALG.COEFFICIENTE_INVERTITO", radianOption(180 / model.d)) : null,
      ];
      return { correct: radianOption(value), wrong: tolWrongs(radianOption(value), slips.filter((_, i) => i !== model.skip)) };
    }
    case "compare": {
      const right = comparedAnswer(model.ask, model.angles);
      const option = (angle: Written): TolOption => ({ text: `$${writtenLatex(angle)}$`, key: writtenLatex(angle) });
      return {
        correct: option(right),
        // Un multiplo di π si confronta male perché π è stimato male; negli altri casi si guardano i numeri senza le unità.
        wrong: tolWrongs(option(right), model.angles.filter((angle) => angle !== right).map((angle) => slip(angle.kind === "pi" ? "CALC.CONFRONTO_NUMERI" : "TRIG.GRADI_RADIANTI", option(angle)))),
      };
    }
    case "arc": {
      const { ratio, withPi } = model;
      if (withPi) {
        const d = degreeValue(ratio);
        const option = (value: Rational): TolOption => ({ text: `$${value.toNumber() < 1 ? `${l(value)}$ di grado` : `${decimalText(value.toNumber(), 1)}^{\\circ}$`}`, key: value.toString() });
        const inverted = R(180 * 180).div(d);
        return {
          correct: option(d),
          wrong: tolWrongs(option(d), [
            slip("GEO.RAGGIO_DIAMETRO", option(d.div(2))),
            d.mul(2).cmp(360) < 0 ? slip("TRIG.GRADI_RADIANTI", option(d.mul(2))) : null, // π preso per 360°
            slip("LOG.ALTRA_DOMANDA", option(R(360).sub(d))),
            inverted.isInteger() && inverted.cmp(360) < 0 ? slip("ALG.COEFFICIENTE_INVERTITO", option(inverted)) : null,
            slip("TRIG.GRADI_RADIANTI", option(ratio)), // 3π/5 radianti letti come 3/5 di grado
          ]),
        };
      }
      const option = (value: Rational): TolOption => ({ text: `$${l(value)}$ radianti`, key: value.toString() });
      return {
        correct: option(ratio),
        wrong: tolWrongs(option(ratio), [
          slip("ALG.COEFFICIENTE_INVERTITO", option(ratio.inv())),
          slip("GEO.RAGGIO_DIAMETRO", option(ratio.div(2))),
          { error: "TRIG.GRADI_RADIANTI", text: `$${l(ratio)}$ di grado`, key: `${ratio.toString()}°` },
          { error: "TRIG.GRADI_RADIANTI", text: `$${toLatex(radians(ratio))}$ radianti`, key: `${ratio.toString()}π` },
        ]),
      };
    }
  }
}

function comparedAnswer(ask: "maggiore" | "minore", angles: readonly Written[]): Written {
  const sign = ask === "maggiore" ? 1 : -1;
  return angles.reduce((best, angle) => (sign * (degreesWritten(angle) - degreesWritten(best)) > 0 ? angle : best));
}

/** La lunghezza dell'arco: raggio per angolo in radianti. */
const arcLength = (model: Extract<TolModel, { kind: "arc" }>): string => {
  const length = model.ratio.mul(model.radius);
  return model.withPi ? toLatex(radians(length)) : l(length);
};

function tolPrompt(model: TolModel): string {
  switch (model.kind) {
    case "estimate":
      return model.to === "degrees" ? `Un angolo di $${decimalText(model.halves / 2, 1)}$ ${model.halves === 2 ? "radiante" : "radianti"} misura circa:` : `Un angolo di $${model.d}^{\\circ}$ misura circa:`;
    case "compare":
      return `Le misure senza il simbolo del grado sono in radianti. Quale dei seguenti angoli è il **${model.ask}**?`;
    case "arc":
      return `Su una circonferenza di raggio $${model.radius}$ cm un arco è lungo $${arcLength(model)}$ cm. L'angolo al centro corrispondente misura${model.withPi ? ", in gradi" : ""}:`;
  }
}

function tolSteps(model: TolModel): SolutionStep[] {
  const { correct } = tolOptionsOf(model);
  switch (model.kind) {
    case "estimate": {
      if (model.to === "degrees") {
        const n = decimalText(model.halves / 2, 1);
        return [
          step("**Quanto vale un radiante.** $\\pi$ radianti sono $180^\\circ$, quindi un radiante è $\\frac{180^\\circ}{\\pi}$: poco meno di $\\frac{180^\\circ}{3} = 60^\\circ$, circa $57^\\circ$."),
          step(`**La stima.** $${n} \\cdot 60^\\circ = ${decimalText((model.halves / 2) * 60, 0)}^\\circ$: la misura è un po' meno.`, `${n} \\cdot \\frac{180^\\circ}{\\pi} \\approx ${correct.key}`),
        ];
      }
      return [
        step("**Quanto vale un radiante.** $180^\\circ$ sono $\\pi \\approx 3{,}14$ radianti, quindi un radiante è circa $57^\\circ$, poco meno di $60^\\circ$."),
        step(`**La stima.** $\\frac{${model.d}}{60} ${model.d % 60 === 0 || model.d % 30 === 0 ? "=" : "\\approx"} ${decimalText(model.d / 60, 1)}$: la misura in radianti è un po' di più.`, `${model.d}^\\circ \\cdot \\frac{\\pi}{180^\\circ} \\approx ${correct.key}`),
      ];
    }
    case "compare": {
      const sorted = [...model.angles].sort((a, b) => degreesWritten(a) - degreesWritten(b));
      const shown = (angle: Written): string => {
        if (angle.kind === "degrees") return `$${angle.d}^\\circ$ è già in gradi`;
        if (angle.kind === "pi") return `$${writtenLatex(angle)} = ${l(degreeValue(angle.r))}^\\circ$`;
        return `$${writtenLatex(angle)}$ radianti sono circa $${writtenLatex(angle)} \\cdot 57{,}3^\\circ \\approx ${Math.round(degreesWritten(angle))}^\\circ$`;
      };
      return [
        step(`**Tutti in gradi.** $\\pi$ radianti sono $180^\\circ$, un radiante circa $57{,}3^\\circ$. ${model.angles.map(shown).join("; ")}.`),
        step("**In ordine**, dal più piccolo:", sorted.map(writtenLatex).join(" < ")),
        step(`Il ${model.ask} è ${correct.text}.`),
      ];
    }
    case "arc":
      return [
        step("**La definizione.** La misura in radianti è l'arco diviso il **raggio** (non il diametro).", `\\alpha = \\frac{\\ell}{r} = \\frac{${arcLength(model)}}{${model.radius}}${toLatex(radians(model.ratio)) === `\\frac{${arcLength(model)}}{${model.radius}}` || !model.withPi && l(model.ratio) === `\\frac{${arcLength(model)}}{${model.radius}}` ? "" : ` = ${model.withPi ? toLatex(radians(model.ratio)) : l(model.ratio)}`}`),
        model.withPi
          ? step("**In gradi.** $\\pi$ radianti sono $180^\\circ$.", `${l(model.ratio)} \\cdot 180^\\circ = ${l(degreeValue(model.ratio))}^\\circ`)
          : step(`**L'unità.** Il rapporto tra due lunghezze è già la misura in radianti: ${correct.text}, senza $\\pi$ e senza il simbolo del grado.`),
      ];
  }
}

function tolHints(model: TolModel): [string, string] {
  switch (model.kind) {
    case "estimate":
      return ["Quanti gradi è un solo radiante, più o meno?", "$180^\\circ$ sono $\\pi$ radianti, poco più di tre: un radiante è poco meno di $60^\\circ$."];
    case "compare":
      return ["Per confrontarli servono tutti nella stessa unità: quale è più comoda?", "Porta tutto in gradi: $\\pi$ vale $180^\\circ$, e un radiante è circa $57^\\circ$."];
    case "arc":
      return ["Come è definita la misura in radianti di un angolo al centro?", "Dividi la lunghezza dell'arco per il raggio."];
  }
}

function tolDraft(model: TolModel): ExerciseDraft {
  const { correct, wrong } = tolOptionsOf(model);
  return { prompt: tolPrompt(model), answer: { kind: "choice", correct: correct.text, wrong }, steps: tolSteps(model), hints: tolHints(model) };
}

/** Un'opzione riletta dal testo, in radianti: gradi, multipli di π, frazioni e decimali. */
function optionRadians(text: RichText): number {
  const latex = text.replace(/\$| radianti/g, "").replace(/\{,\}/g, ".");
  const isDegrees = latex.endsWith("^{\\circ}") || latex.endsWith(" di grado");
  const body = latex.replace("^{\\circ}", "").replace(" di grado", "");
  const fraction = /^\\frac\{(.*)\}\{(\d+)\}$/.exec(body);
  const [top, bottom] = fraction ? [fraction[1] as string, Number(fraction[2])] : [body, 1];
  const withPi = top.endsWith("\\pi");
  const factor = top.replace("\\pi", "");
  const value = ((factor === "" ? 1 : Number(factor)) * (withPi ? Math.PI : 1)) / bottom;
  return isDegrees ? value / RADIAN : value;
}

/** Il ricalcolo dal testo delle opzioni: la giusta è l'angolo del testo, e nessun'altra ci va vicino (o la supera, nei confronti). */
function tolVerify(model: TolModel, exercise: Exercise): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice") return false;
  const right = optionRadians(answer.correct);
  const others = answer.wrong.map((wrong) => optionRadians(wrong.value));
  switch (model.kind) {
    case "estimate": {
      const value = model.to === "degrees" ? model.halves / 2 : (model.d * Math.PI) / 180;
      return Math.abs(right - value) < 0.06 && others.every((other) => Math.abs(other - value) > 0.12 * value);
    }
    case "compare":
      return others.every((other) => (model.ask === "maggiore" ? right - other : other - right) > 0.1);
    case "arc": {
      const value = (model.ratio.toNumber() * (model.withPi ? Math.PI : 1) * model.radius) / model.radius;
      return Math.abs(right - value) < 1e-9 && others.every((other) => Math.abs(other - value) > 1e-3);
    }
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** L'angolo del testo in radianti, calcolato dal motore (i gradi valgono in radianti). */
function promptValue(model: Model): number {
  switch (model.kind) {
    case "toRadians":
      return evaluate(model.minutes > 0 ? degrees(model.deg, model.minutes) : degreeExpr(R(model.deg)));
    case "toDegrees":
      return evaluate(radians(model.r));
    case "reduce":
      return evaluate(fn("deg", num(model.deg)));
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M10.A01",
  lesson: "V1.M10.L01",
  title: "Gradi e radianti",
  levels: [1, 2, 3, 4],
  errors: ["TRIG.GRADI_RADIANTI", "ALG.COEFFICIENTE_INVERTITO", "TRIG.PERIODICITA", "CALC.CONFRONTO_NUMERI", "GEO.RAGGIO_DIAMETRO", "LOG.ALTRA_DOMANDA"],
  limits: { maxInteger: 1500, maxDenominator: 360 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  verify: (exercise: Exercise) => {
    if (exercise.level === 4) return tolVerify(buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)), exercise);
    if (exercise.answer.kind !== "number") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    const given = promptValue(model);
    const answer = evaluate(exercise.answer.correct);
    if (model.kind !== "reduce") return Math.abs(given - answer) < 1e-9;
    const turns = (given - answer) / (2 * Math.PI);
    return answer >= 0 && answer < 2 * Math.PI - 1e-9 && Math.abs(turns - Math.round(turns)) < 1e-9;
  },
});
