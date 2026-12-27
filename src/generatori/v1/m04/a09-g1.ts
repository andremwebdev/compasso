// V1.M04.A09.g1 — Frazioni algebriche: condizioni di esistenza e semplificazione.
//
// Due forme di esercizio, con risposta scritta ai livelli 1-3 e a scelta (`choice`) al livello 4:
// - «C.E.»: le condizioni di esistenza di una frazione algebrica; risposta un insieme (i reali tolti gli
//   zeri del denominatore);
// - «semplifica»: la frazione semplificata; risposta un'espressione con il vincolo `reducedFraction`.
// All'indietro: si scelgono i fattori (il fattore comune, quelli che restano sopra e sotto, i numeri
// davanti) e si moltiplicano per scrivere numeratore e denominatore del testo.
//
// Le risposte sbagliate rifanno il conto con UN errore:
// - COND.DENOMINATORE: uno zero del denominatore dimenticato (anche: le C.E. lette dalla frazione già
//   semplificata, che perde lo zero del fattore comune);
// - ALG.SEGNI_FATTORI: gli zeri presi con il segno sbagliato (x + 2 ≠ 0 letto x ≠ 2); un trinomio
//   scomposto con i segni sbagliati; due fattori opposti (3 − x e x − 3) semplificati come uguali, senza −1;
// - ALG.SEMPLIFICAZIONE_ADDENDI: tolto lo stesso addendo sopra e sotto (x² con x²);
// - ALG.QUADRATO_BINOMIO: x² − r² scomposto come (x − r)², prima di semplificare;
// - ALG.SOMMA_QUADRATI (livello 4): x² + q² trattato come se si annullasse in q e −q.
//
// Livello 1: C.E. con il denominatore di secondo grado; semplificazione con un raccoglimento e una
//   differenza di quadrati.
// Livello 2: C.E. con tre zeri (raccoglimento e differenza di quadrati) o con un fattore che non si
//   annulla (x² + b); semplificazione tra trinomi.
// Livello 3: fattori opposti (3 − x) con un trinomio, due lettere (x² − xy)/(x² − y²), C.E. con il
//   denominatore in parte scomposto e un fattore scritto r − x.
// Livello 4 «TOL», la condizione che la semplificazione nasconde:
//   - la frazione semplificata **con** le sue condizioni: la stessa espressione con le condizioni lette dopo aver
//     semplificato è un'opzione sbagliata;
//   - un'uguaglianza tra la frazione e la sua forma semplificata: per quali numeri non vale.
//   Una scomposizione sbagliata del denominatore si porta dietro anche le condizioni sbagliate.
//
// Verifica: con il motore, l'insieme risposta contiene un punto se e solo se il denominatore del testo
// lì non vale zero (provati gli zeri e punti vicini); la frazione semplificata è equivalente a quella del testo.

import { defineGenerator, TOL_WRONG, type Exercise, type ExerciseDraft, type ExpectedWrong, type GeneratorContext } from "../../../esercizi";
import type { ErrorCode } from "../../../errori";
import { equivalent } from "../../../motore/equivalence/equivalence";
import { simplify } from "../../../motore/algebra/simplify";
import { div, mul, num, substitute, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import { setContains, setToLatex, type SolutionSet } from "../../../motore/sets";
import { domainOf, expandedSide, flipTrinomial, K, lin, linOpposite, sideExpr, simplifyFraction, squaresInsteadOfDifference, X, Y, zerosOf, type Side } from "../../comuni/fractions";
import { rationalAt } from "../../comuni/exact";
import { polyEq, polyExpr, polyNeg, polySub, type Mono, type Poly } from "../../comuni/monomials";
import { both, tolWrongs, type TolOption, type TolSlip } from "../../comuni/tol";
import { distinctWrong, distinctWrongExpressions, distinctWrongSets, type WrongCandidate } from "../../comuni/wrong";

type Rng_ = GeneratorContext["rng"];

const DENOMINATOR: ErrorCode = "COND.DENOMINATORE";
const FACTOR_SIGNS: ErrorCode = "ALG.SEGNI_FATTORI";
const ADDENDS: ErrorCode = "ALG.SEMPLIFICAZIONE_ADDENDI";
const SQUARE: ErrorCode = "ALG.QUADRATO_BINOMIO";
const SUM_OF_SQUARES: ErrorCode = "ALG.SOMMA_QUADRATI";

interface Model {
  readonly kind: "domain" | "simplify";
  readonly num: Side;
  readonly den: Side;
  /** Se c'è, il denominatore si mostra come prodotto di questi polinomi (sviluppati), già in parte scomposto. */
  readonly denGroups?: readonly Poly[];
}


// ───────────────────────────── risposte sbagliate ─────────────────────────────

function wrongDomains(model: Model): WrongCandidate<SolutionSet>[] {
  const zeros = zerosOf(model.den.factors);
  const out: WrongCandidate<SolutionSet>[] = [];
  // Uno zero dimenticato (anche quello che sparisce semplificando).
  for (const z of zeros) out.push(zeros.length > 1 ? { error: DENOMINATOR, value: domainOf(zeros.filter((w) => !w.eq(z))) } : null);
  // Gli zeri con il segno cambiato.
  out.push({ error: FACTOR_SIGNS, value: domainOf(zeros.map((z) => z.neg())) });
  // Solo il fattore scritto r − x letto con il segno sbagliato: r − x ≠ 0 diventa x ≠ −r.
  const opposite = model.den.factors.find((f) => f.length === 2 && f[0]?.x === 0 && f[1]?.x === 1 && (f[1] as Mono).c.sign() < 0);
  if (opposite) {
    const z = zerosOf([opposite])[0] as Rational;
    out.push({ error: FACTOR_SIGNS, value: domainOf(zeros.map((w) => (w.eq(z) ? z.neg() : w))) });
  }
  // Le C.E. lette dalla frazione semplificata (perde gli zeri dei fattori comuni).
  const commonZeros = zerosOf(model.den.factors.filter((f) => model.num.factors.some((t) => polyEq(t, f) || polyEq(t, polyNeg(f)))));
  if (commonZeros.length > 0) out.unshift({ error: DENOMINATOR, value: domainOf(zeros.filter((z) => !commonZeros.some((w) => w.eq(z)))) });
  return out;
}

function wrongSimplifications(model: Model): WrongCandidate<Expr>[] {
  const { num: n, den: d } = model;
  const out: WrongCandidate<Expr>[] = [];
  // Lo stesso addendo tolto sopra e sotto: un termine uguale nel numeratore e nel denominatore del testo
  // (x² e x², oppure 6 e 6).
  const [N, D] = [expandedSide(n), expandedSide(d)];
  const shared = N.find((t) => D.some((m) => m.x === t.x && m.y === t.y && m.c.eq(t.c)));
  if (shared && N.length > 1) {
    const [N2, D2] = [polySub(N, [shared]), polySub(D, [shared])];
    if (D2.length > 0) out.push({ error: ADDENDS, value: simplify(div(polyExpr(N2), polyExpr(D2))) });
  }
  // Fattori opposti semplificati come se fossero uguali.
  out.push({ error: FACTOR_SIGNS, value: simplifyFraction(n, d, true) });
  // Una differenza di quadrati scomposta come quadrato (sopra o sotto).
  for (const top of squaresInsteadOfDifference(n)) out.push({ error: SQUARE, value: simplifyFraction(top, d) });
  for (const bottom of squaresInsteadOfDifference(d)) out.push({ error: SQUARE, value: simplifyFraction(n, bottom) });
  // Un trinomio scomposto con i segni sbagliati.
  const flippedTop = flipTrinomial(n);
  if (flippedTop) out.push({ error: FACTOR_SIGNS, value: simplifyFraction(flippedTop, d) });
  const flippedBottom = flipTrinomial(d);
  if (flippedBottom) out.push({ error: FACTOR_SIGNS, value: simplifyFraction(n, flippedBottom) });
  return out;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const nz = (rng: Rng_, max: number, excluded: number[] = []): number => rng.intExcept(-max, max, [0, ...excluded]);

function buildLevel1(rng: Rng_): Model {
  if (rng.bool(0.5)) {
    // C.E.: denominatore (x − a)(x − b), numeratore di primo grado.
    const a = nz(rng, 6);
    const b = nz(rng, 6, [a]);
    return { kind: "domain", num: { c: 1, factors: [lin(nz(rng, 6, [a, b]))] }, den: { c: 1, factors: [lin(a), lin(b)] } };
  }
  const shape = rng.pick(["collectOverSquares", "collectOverSquares", "collectOverSquares", "opposite"] as const);
  const r = nz(rng, 6);
  if (shape === "opposite") {
    // (r − x) / (x² − r²), con r positivo: il −1 dei fattori opposti.
    const p = rng.int(1, 9);
    return { kind: "simplify", num: { c: 1, factors: [linOpposite(p)] }, den: { c: 1, factors: [lin(p), lin(-p)] } };
  }
  // k·x·(x − r) da una parte (raccoglimento), (x − r)(x + r) dall'altra (differenza di quadrati).
  const k = rng.pick([1, 1, 2, 3]);
  const collected: Side = { c: k, factors: [[X(1)], lin(r)] };
  const squares: Side = { c: 1, factors: [lin(r), lin(-r)] };
  return rng.bool() ? { kind: "simplify", num: collected, den: squares } : { kind: "simplify", num: squares, den: collected };
}

function buildLevel2(rng: Rng_): Model {
  if (rng.bool(0.5)) {
    // C.E. con tre zeri, x(x − r)(x + r), oppure con un fattore x² + b che non si annulla.
    const r = rng.int(1, 5);
    if (rng.bool(0.6)) return { kind: "domain", num: { c: 1, factors: [lin(nz(rng, 6, [r, -r]))] }, den: { c: rng.pick([1, 2]), factors: [[X(1)], lin(r), lin(-r)] } };
    // (x − a)(x² + b): si scompone con il raccoglimento parziale; x² + b non si annulla.
    const a = nz(rng, 5);
    return { kind: "domain", num: { c: 1, factors: [lin(nz(rng, 5, [a]))] }, den: { c: 1, factors: [lin(a), [X(1, 2), K(rng.pick([1, 2, 3, 4, 9]))]] } };
  }
  // Semplifica tra trinomi: (x − a)(x − b) / ((x − a)(x − c)).
  const a = nz(rng, 5);
  const b = nz(rng, 5, [a]);
  const c = nz(rng, 5, [a, b]);
  return { kind: "simplify", num: { c: 1, factors: [lin(a), lin(b)] }, den: { c: 1, factors: [lin(a), lin(c)] } };
}

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["opposite", "opposite", "twoLetters", "twoLetters", "domainOpposite", "domainOpposite"] as const);
  switch (shape) {
    case "opposite": {
      // (r − x)(x + s) / ((x − r)(x − s)): due fattori opposti, e numeratore e denominatore del testo
      // hanno lo stesso termine noto r·s (è lì che si cade nella semplificazione di addendi).
      const r = rng.int(1, 6);
      const s = nz(rng, 6, [r, -r]);
      return { kind: "simplify", num: { c: 1, factors: [linOpposite(r), lin(-s)] }, den: { c: 1, factors: [lin(r), lin(s)] } };
    }
    case "twoLetters": {
      // Con a = x − p y e b = x + p y: x·a / (a·b) = x/(x + p y), oppure al contrario, oppure a² / (a·b).
      // In tutte numeratore e denominatore del testo cominciano con x² (lì si cade negli addendi).
      const p = rng.int(1, 5);
      const sign = rng.sign();
      const a: Poly = [X(1), Y(-p * sign)];
      const b: Poly = [X(1), Y(p * sign)];
      const shape = rng.pick(["xOverSquares", "squaresOverX", "squareOverSquares", "squaresOverSquare"] as const);
      const top = shape === "xOverSquares" ? [[X(1)], a] : shape === "squareOverSquares" ? [a, a] : [a, b];
      const bottom = shape === "squaresOverX" ? [[X(1)], a] : shape === "squaresOverSquare" ? [a, a] : [a, b];
      return { kind: "simplify", num: { c: 1, factors: top }, den: { c: 1, factors: bottom } };
    }
    case "domainOpposite": {
      // C.E. con il denominatore già in parte scomposto: (r − x)(x² − s²), oppure x²(r − x)(x + s).
      const r = rng.int(1, 6);
      const s = rng.intExcept(1, 5, [r]);
      if (rng.bool()) {
        return { kind: "domain", num: { c: 1, factors: [lin(nz(rng, 5, [r, s, -s]))] }, den: { c: 1, factors: [linOpposite(r), lin(s), lin(-s)] }, denGroups: [linOpposite(r), [X(1, 2), K(-s * s)]] };
      }
      const t = nz(rng, 5, [r]);
      return { kind: "domain", num: { c: 1, factors: [lin(nz(rng, 5, [r, t, 0]))] }, den: { c: 1, factors: [[X(1)], [X(1)], linOpposite(r), lin(t)] }, denGroups: [[X(1, 2)], linOpposite(r), lin(t)] };
    }
  }
}

function buildModel(level: number, rng: Rng_): Model {
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    const needed = level === 1 ? 2 : 3;
    if (model.kind === "domain") {
      const right = domainOf(zerosOf(model.den.factors));
      if (distinctWrongSets(right, wrongDomains(model)).length >= needed) return model;
    } else {
      const right = simplifyFraction(model.num, model.den);
      if (distinctWrongExpressions(right, wrongSimplifications(model)).length >= needed) return model;
    }
  }
}

// ───────────────────────────── testo, passaggi, verifica ─────────────────────────────

/** La frazione del testo: numeratore sviluppato; denominatore sviluppato oppure come prodotto dei gruppi dati. */
function fractionExpr(model: Model): Expr {
  const den = model.denGroups ? mul(...model.denGroups.map(polyExpr)) : polyExpr(expandedSide(model.den));
  // Un numeratore con il primo coefficiente negativo si scrive dal termine noto: 5 − x, non −x + 5.
  const N = expandedSide(model.num);
  const reversed = [...N].reverse();
  return div(polyExpr((N[0] as Mono).c.sign() < 0 && (reversed[0] as Mono).c.sign() > 0 ? reversed : N), den);
}
const factoredFraction = (model: Model): Expr => div(sideExpr(model.num.c, model.num.factors), sideExpr(model.den.c, model.den.factors));
const r$ = (r: Rational): string => toLatex(num(r));

/** Le condizioni dei fattori con due lettere, x + 5y ≠ 0: «x \\ne -5y», ognuna una volta. */
function conditionsWithY(factors: readonly Poly[]): string[] {
  const conditions = factors.flatMap((factor) => {
    const [first, second] = [factor.find((m) => m.x === 1 && m.y === 0), factor.find((m) => m.x === 0 && m.y === 1)];
    if (factor.length !== 2 || !first || !second) return [];
    const k = second.c.neg().div(first.c);
    return [`x \\ne ${k.eq(1) ? "" : k.eq(-1) ? "-" : r$(k)}y`];
  });
  return [...new Set(conditions)];
}

function draftOf(model: Model): ExerciseDraft {
  const fraction = toLatex(fractionExpr(model)).replace(/^\\frac/, "\\dfrac");
  const zeros = zerosOf(model.den.factors);
  const ce = [...zeros.map((z) => `x \\ne ${r$(z)}`), ...conditionsWithY(model.den.factors)].join(",\\ ");
  const noZero = model.den.factors.filter((f) => zerosOf([f]).length === 0 && f.some((m) => m.x === 2));
  const scomposta = `$${toLatex(sideExpr(model.den.c, model.den.factors))}$`;
  if (model.kind === "domain") {
    const right = domainOf(zeros);
    return {
      prompt: `Scrivi le condizioni di esistenza della frazione $${fraction}$.`,
      answer: { kind: "set", variable: "x", correct: right, wrong: distinctWrongSets(right, wrongDomains(model)) },
      steps: [
        { text: `Si scompone il denominatore: ${scomposta}. Il numeratore non dà condizioni.` },
        { text: `Un prodotto vale zero quando almeno un fattore vale zero: ogni fattore deve essere diverso da zero.${noZero.length ? ` Il fattore $${toLatex(polyExpr(noZero[0] as Poly))}$ non si annulla mai (è una somma di un quadrato e di un numero positivo).` : ""}` },
        { text: `C.E.: $${ce}$, cioè $${setToLatex(right)}$.` },
      ],
      hints: [
        "La frazione esiste dove il denominatore è diverso da zero: scomponilo in fattori.",
        "Ogni fattore del denominatore va posto diverso da zero. I valori esclusi si scrivono uno dopo l'altro, per esempio $x \\ne 2;\\ x \\ne 3$; vale anche l'unione di intervalli $(-\\infty; 2) \\cup (2; 3) \\cup (3; +\\infty)$.",
      ],
    };
  }
  const correct = simplifyFraction(model.num, model.den);
  const hasOpposite = model.num.factors.some((t) => model.den.factors.some((f) => polyEq(t, polyNeg(f))));
  return {
    prompt: `Semplifica la frazione algebrica $${fraction}$. Scrivi la frazione ridotta ai minimi termini (le condizioni di esistenza restano quelle della frazione di partenza).`,
    answer: { kind: "expression", correct, wrong: distinctWrongExpressions(correct, wrongSimplifications(model)), form: ["reducedFraction"] },
    steps: [
      { text: `**Passo 1.** Si scompongono numeratore e denominatore: $$${toLatex(factoredFraction(model)).replace(/^\\frac/, "\\dfrac")}$$` },
      { text: `**Passo 2.** C.E. dal denominatore scomposto${ce ? `, ogni fattore diverso da zero: $${ce}$` : ": nessuna, il denominatore non si annulla mai"}.` },
      { text: `**Passo 3.** Si semplificano i fattori comuni${hasOpposite ? ", e due fattori opposti lasciano un $-1$" : ""}${model.num.c !== 1 || model.den.c !== 1 ? ", e si riducono i numeri" : ""}.` },
      { text: `**Passo 4.** $$${toLatex(fractionExpr(model)).replace(/^\\frac/, "\\dfrac")} = ${toLatex(correct).replace(/\\frac/, "\\dfrac")}$$ con le C.E. del passo 2.` },
    ],
    hints: [
      "Si semplificano solo i fattori, mai gli addendi: prima si scompongono numeratore e denominatore.",
      hasOpposite
        ? "Cerca un fattore che compare sopra e sotto con il segno opposto, come $3 - x$ e $x - 3$: si semplifica lasciando $-1$."
        : "Scomponi con raccoglimento, differenza di quadrati o trinomio speciale, poi togli i fattori uguali sopra e sotto.",
    ],
  };
}

/** Il denominatore del testo vale zero in z? (calcolo esatto con il motore) */
function denominatorZero(model: Model, z: Rational): boolean {
  return equivalent(substitute(polyExpr(expandedSide(model.den)), { x: num(z), y: num(1) }), num(0));
}

// ───────────────────────────── livello 4 «TOL» ─────────────────────────────

interface TolModel {
  readonly ask: "simplify" | "equality";
  readonly num: Side;
  readonly den: Side;
}

/** Una frazione semplificata con i valori esclusi. */
interface Reduced {
  readonly expr: Expr;
  readonly zeros: readonly Rational[];
}

/** «$x \ne 0$ e $x \ne 3$». */
const conditionsText = (zeros: readonly Rational[]): string => listText(zeros.map((z) => `$x \\ne ${r$(z)}$`));
const listText = (items: readonly string[]): string => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} e ${items[items.length - 1]}`);

const zerosKey = (zeros: readonly Rational[]): string => zeros.map((z) => r$(z)).join(" ");
const big = (expr: Expr): string => toLatex(expr).replace(/\\frac/g, "\\dfrac");
const reducedText = ({ expr, zeros }: Reduced): string => `$${big(expr)}$, ${zeros.length ? `con ${conditionsText(zeros)}` : "per ogni $x$"}`;

/** I valori esclusi dalla frazione **dopo** aver semplificato i fattori comuni (anche opposti). */
function zerosAfter({ num: n, den: d }: TolModel): Rational[] {
  const top = [...n.factors];
  const left = d.factors.filter((f) => {
    const twin = top.findIndex((t) => polyEq(t, f) || polyEq(t, polyNeg(f)));
    if (twin >= 0) top.splice(twin, 1);
    return twin < 0;
  });
  return zerosOf(left);
}

/** Gli zeri del denominatore di chi «scompone» x² + q² come (x − q)(x + q); null se non c'è una somma di quadrati. */
function zerosWithSum({ den }: TolModel): Rational[] | null {
  const sum = den.factors.find((f) => f.length === 2 && f[0]?.x === 2 && (f[1] as Mono).c.sign() > 0);
  if (!sum) return null;
  const q = Rational.of(Math.sqrt((sum[1] as Mono).c.toInteger()));
  return [...zerosOf(den.factors), q, q.neg()].sort((a, b) => a.cmp(b));
}

/** Le opzioni sbagliate della semplificazione: un errore solo, con le condizioni che ne vengono. */
function reducedWrongs(model: TolModel): ExpectedWrong<Reduced>[] {
  const { num: n, den: d } = model;
  const right = simplifyFraction(n, d);
  const zeros = zerosOf(d.factors);
  const after = zerosAfter(model);
  const candidates: WrongCandidate<Reduced>[] = [];
  const push = (error: ErrorCode, expr: Expr, excluded: readonly Rational[]): void => void candidates.push({ error, value: { expr, zeros: excluded } });
  push(DENOMINATOR, right, after);
  // Persa una sola delle condizioni che la semplificazione nasconde.
  const hidden = zeros.filter((z) => !after.some((w) => w.eq(z)));
  if (hidden.length > 1) for (const lost of hidden) push(DENOMINATOR, right, zeros.filter((z) => !z.eq(lost)));
  // Esclusi anche gli zeri del numeratore: con questa la giusta non è sempre quella con più condizioni.
  const extra = zerosOf(n.factors).filter((z) => !zeros.some((w) => w.eq(z)));
  if (extra.length > 0) {
    const everything = [...zeros, ...extra].sort((p, q) => p.cmp(q));
    candidates.push({ error: DENOMINATOR, note: `Gli zeri del numeratore non si escludono: per $x = ${r$(extra[0] as Rational)}$ il denominatore non è zero, quindi la frazione esiste e vale $0$. Le condizioni vengono solo dal denominatore.`, value: { expr: right, zeros: everything } });
  }
  const sum = zerosWithSum(model);
  if (sum) push(SUM_OF_SQUARES, right, sum);
  push(FACTOR_SIGNS, simplifyFraction(n, d, true), zeros);
  const flippedTop = flipTrinomial(n);
  if (flippedTop) push(FACTOR_SIGNS, simplifyFraction(flippedTop, d), zeros);
  const flippedBottom = flipTrinomial(d);
  if (flippedBottom) push(FACTOR_SIGNS, simplifyFraction(n, flippedBottom), zerosOf(flippedBottom.factors));
  for (const top of squaresInsteadOfDifference(n)) push(SQUARE, simplifyFraction(top, d), zeros);
  for (const bottom of squaresInsteadOfDifference(d)) push(SQUARE, simplifyFraction(n, bottom), zerosOf(bottom.factors));
  // Lo stesso addendo tolto sopra e sotto.
  const [N, D] = [expandedSide(n), expandedSide(d)];
  const shared = N.find((t) => D.some((m) => m.x === t.x && m.c.eq(t.c)));
  if (shared && N.length > 1 && D.length > 1) push(ADDENDS, simplify(div(polyExpr(polySub(N, [shared])), polyExpr(polySub(D, [shared])))), zeros);
  // Gli zeri del denominatore presi con il segno sbagliato, con la frazione giusta.
  const opposite = zeros.map((z) => z.neg()).sort((p, q) => p.cmp(q));
  push(FACTOR_SIGNS, right, opposite);
  // Due errori insieme: una frazione sbagliata con le condizioni lette dopo aver semplificato, o con i segni scambiati.
  for (const { error, value } of candidates.filter((item) => item !== null)) {
    if (zerosKey(value.zeros) !== zerosKey(zeros)) continue;
    candidates.push({ ...both(error, DENOMINATOR), value: { expr: value.expr, zeros: after } }, { ...both(error, FACTOR_SIGNS), value: { expr: value.expr, zeros: opposite } });
  }
  const same = (p: Reduced, q: Reduced): boolean => zerosKey(p.zeros) === zerosKey(q.zeros) && equivalent(p.expr, q.expr);
  return distinctWrong<Reduced>({ expr: right, zeros }, candidates, same);
}

/** Per quali numeri l'uguaglianza non vale: «$x = 0$ e $x = 3$». */
const exceptOption = (zeros: readonly Rational[]): TolOption => {
  const sorted = [...zeros].sort((p, q) => p.cmp(q));
  return { text: sorted.length === 0 ? "nessuno" : sorted.length === 1 ? `solo $x = ${r$(sorted[0] as Rational)}$` : listText(sorted.map((z) => `$x = ${r$(z)}$`)), key: zerosKey(sorted) };
};

function exceptSlips(model: TolModel): TolSlip[] {
  const zeros = zerosOf(model.den.factors);
  const after = zerosAfter(model);
  const lost = zeros.filter((z) => !after.some((w) => w.eq(z)));
  const top = zerosOf(model.num.factors);
  const sum = zerosWithSum(model);
  const slip = (error: ErrorCode, values: readonly Rational[]): TolSlip => ({ ...exceptOption(values), error });
  return [
    // Condizioni lette dopo aver semplificato, oppure solo dal fattore semplificato.
    slip(DENOMINATOR, after),
    sum ? slip(SUM_OF_SQUARES, sum) : null,
    slip(FACTOR_SIGNS, zeros.map((z) => z.neg())),
    slip(DENOMINATOR, lost),
    // Gli zeri del numeratore al posto di quelli del denominatore.
    top.length > 0 ? slip(DENOMINATOR, top) : null,
    // Una condizione sola delle due (quando si semplifica tutto, le altre strade coincidono).
    ...zeros.map((z) => slip(DENOMINATOR, [z])),
    // Lo zero del fattore che resta al numeratore.
    ...top.map((z) => slip(DENOMINATOR, [z])),
    slip(DENOMINATOR, []),
    // Due errori insieme: gli zeri con il segno sbagliato, e una condizione sola.
    ...zeros.map((z): TolSlip => ({ ...exceptOption([z.neg()]), ...both(FACTOR_SIGNS, DENOMINATOR) })),
    top.length > 0 ? { ...exceptOption(top.map((z) => z.neg())), ...both(DENOMINATOR, FACTOR_SIGNS) } : null,
  ];
}

type TolShape = "collectOverSquares" | "squaresOverCollect" | "oppositeSquares" | "oppositeCollect" | "trinomials" | "squareDen" | "sumOfSquares" | "threeFactors" | "constant";

function drawTolSides(rng: Rng_, shape: TolShape): { num: Side; den: Side } {
  const r = nz(rng, 6);
  const p = Math.abs(r);
  const s = nz(rng, 6, [r, -r]);
  const t = nz(rng, 6, [r, s]);
  const side = (...factors: Poly[]): Side => ({ c: 1, factors });
  switch (shape) {
    case "collectOverSquares":
      return { num: side([X(1)], lin(r)), den: side(lin(r), lin(-r)) };
    case "squaresOverCollect":
      return { num: side(lin(r), lin(-r)), den: side([X(1)], lin(r)) };
    case "oppositeSquares":
      // (p² − x²)/((x − p)(x − s)), oppure (x − p)(x − s)/(p² − x²).
      return rng.bool() ? { num: side(linOpposite(p), lin(-p)), den: side(lin(p), lin(s)) } : { num: side(lin(p), lin(s)), den: side(linOpposite(p), lin(-p)) };
    case "oppositeCollect":
      // (x − p)(x − s)/(px − x²).
      return { num: side(lin(p), lin(s)), den: side([X(1)], linOpposite(p)) };
    case "trinomials":
      return { num: side(lin(r), lin(s)), den: side(lin(r), lin(t)) };
    case "squareDen":
      // Il fattore comune resta anche sotto: si esclude un numero solo.
      return { num: side(lin(r), lin(s)), den: side(lin(r), lin(r)) };
    case "sumOfSquares":
      // x² + q² non si annulla mai: dopo aver semplificato la frazione esiste sempre, ma r resta escluso.
      return { num: side(lin(r), lin(s)), den: side(lin(r), [X(1, 2), K(rng.pick([1, 4, 9]))]) };
    case "threeFactors":
      // x(x − r)(x − s) sopra, x(x − r)(x − t) sotto: tre numeri esclusi, e ne resta visibile uno.
      return { num: side([X(1)], lin(r), lin(s)), den: side([X(1)], lin(r), lin(t)) };
    case "constant":
      // (p − x)(x − s)/((x − p)(x − s)) = −1.
      return { num: side(linOpposite(p), lin(s)), den: side(lin(p), lin(s)) };
  }
}

const tolCount = (model: TolModel): number => (model.ask === "simplify" ? reducedWrongs(model).length : tolWrongs(exceptOption(zerosOf(model.den.factors)), exceptSlips(model)).length);

function buildLevel4(rng: Rng_): TolModel {
  const ask = rng.pick(["simplify", "simplify", "equality"] as const);
  const drawn = rng.pick(["collectOverSquares", "squaresOverCollect", "oppositeSquares", "oppositeSquares", "oppositeCollect", "oppositeCollect", "trinomials", "trinomials", "trinomials", "squareDen", "squareDen", "sumOfSquares", "sumOfSquares", ...(ask === "equality" ? (["constant"] as const) : [])] as const);
  // Le frazioni dei livelli 1 e 2 qui sarebbero troppo facili: quasi sempre se ne prende una con tre fattori (docs/controllo, D01-11).
  const plain = drawn === "collectOverSquares" || drawn === "squaresOverCollect" || drawn === "trinomials" || drawn === "squareDen";
  const shape: TolShape = ask === "simplify" && plain && rng.fork("tre fattori").bool(0.8) ? "threeFactors" : drawn;
  for (;;) {
    const model: TolModel = { ask, ...drawTolSides(rng, shape) };
    if (tolCount(model) >= TOL_WRONG) return model;
  }
}

function tolDraft(model: TolModel): ExerciseDraft {
  const fraction = tolFraction(model);
  const zeros = zerosOf(model.den.factors);
  const right = simplifyFraction(model.num, model.den);
  const lost = zeros.filter((z) => !zerosAfter(model).some((w) => w.eq(z)));
  const hasOpposite = model.num.factors.some((t) => model.den.factors.some((f) => polyEq(t, polyNeg(f))));
  const never = model.den.factors.find((f) => f.some((m) => m.x === 2));
  const steps = [
    { text: `**Passo 1.** Scomponi numeratore e denominatore. $$${big(fraction)} = ${big(div(sideExpr(model.num.c, model.num.factors), sideExpr(model.den.c, model.den.factors)))}$$` },
    { text: `**Passo 2.** Le condizioni di esistenza si scrivono **prima** di semplificare: ogni fattore del denominatore è diverso da zero, quindi ${conditionsText(zeros)}.${never ? ` Il fattore $${toLatex(polyExpr(never))}$ non si annulla mai.` : ""} Gli zeri del numeratore non danno condizioni.` },
    { text: `**Passo 3.** Semplifica ${zeros.length - zerosAfter(model).length > 1 ? "i fattori comuni" : "il fattore comune"}${hasOpposite ? ": è scritto con il segno opposto, quindi lascia un $-1$" : ""}. $$${big(fraction)} = ${big(right)}$$` },
    {
      text: `**Passo 4.** ${
        lost.length === 0
          ? `Il fattore che si annulla per ${exceptOption(zeros).text.replace("solo ", "")} resta anche al denominatore: qui la condizione si vede ancora.`
          : lost.length === 1
            ? `La condizione ${conditionsText(lost)} non si vede più nella frazione semplificata, ma resta: per $x = ${r$(lost[0] as Rational)}$ la frazione di partenza non esiste.`
            : `Le condizioni ${conditionsText(lost)} non si vedono più nella forma semplificata, ma restano: lì la frazione di partenza non esiste.`
      }${model.ask === "equality" ? ` L'uguaglianza vale per tutti gli altri numeri, tranne ${exceptOption(zeros).text.replace("solo ", "")}.` : ""}`,
    },
  ];
  if (model.ask === "simplify") {
    const wrong = reducedWrongs(model).map((item) => ({ ...item, value: reducedText(item.value) }));
    return {
      prompt: `La frazione $${big(fraction)}$, con le sue condizioni di esistenza, è uguale a:`,
      answer: { kind: "choice", correct: reducedText({ expr: right, zeros }), wrong },
      steps,
      hints: ["Si semplificano solo i fattori, mai gli addendi. E le condizioni di esistenza, da quale frazione si leggono?", "Scomponi, scrivi le condizioni dal denominatore di partenza e solo dopo semplifica. Due fattori opposti lasciano un $-1$."],
    };
  }
  const correct = exceptOption(zeros);
  return {
    prompt: `L'uguaglianza $${big(fraction)} = ${big(right)}$ è vera per tutti i numeri reali tranne:`,
    answer: { kind: "choice", correct: correct.text, wrong: tolWrongs(correct, exceptSlips(model)) },
    steps,
    hints: ["I due membri hanno le stesse condizioni di esistenza?", "Scomponi il denominatore della frazione a sinistra: quali numeri lo annullano? Semplificando, qualcuno può sparire."],
  };
}

/** La frazione del testo, sviluppata; un polinomio con il primo coefficiente negativo si scrive dal termine noto. */
function tolFraction(model: TolModel): Expr {
  const written = (side: Side): Expr => {
    const p = expandedSide(side);
    const last = p[p.length - 1] as Mono;
    return polyExpr((p[0] as Mono).c.sign() < 0 && last.c.sign() > 0 ? [...p].reverse() : p);
  };
  return div(written(model.num), written(model.den));
}

/** Numero per numero (interi tra −12 e 12): dove esiste la frazione del testo, e quanto valgono i due membri. */
function verifyTol(exercise: Exercise, model: TolModel): boolean {
  const { answer } = exercise;
  if (answer.kind !== "choice") return false;
  const fraction = tolFraction(model);
  const right = simplifyFraction(model.num, model.den);
  const excluded: Rational[] = [];
  for (let k = -12; k <= 12; k++) {
    const z = Rational.of(k);
    const value = rationalAt(fraction, "x", z);
    if (value === null) excluded.push(z);
    else if (!rationalAt(right, "x", z)?.eq(value)) return false;
  }
  if (!equivalent(right, fraction)) return false;
  if (model.ask === "equality") return answer.correct === exceptOption(excluded).text;
  // Nessuna opzione sbagliata ha insieme la stessa frazione e le stesse condizioni.
  return answer.correct === reducedText({ expr: right, zeros: excluded }) && reducedWrongs(model).every(({ value }) => zerosKey(value.zeros) !== zerosKey(excluded) || !equivalent(value.expr, fraction));
}

export default defineGenerator({
  code: "V1.M04.A09.g1",
  skill: "V1.M04.A09",
  lesson: "V1.M04.L09",
  title: "Frazioni algebriche: condizioni di esistenza e semplificazione",
  levels: [1, 2, 3, 4],
  errors: [DENOMINATOR, FACTOR_SIGNS, ADDENDS, SQUARE, SUM_OF_SQUARES],
  limits: { maxInteger: 100, maxDenominator: 12 },
  generate: ({ level, rng }) => (level === 4 ? tolDraft(buildLevel4(rng)) : draftOf(buildModel(level, rng))),
  // Verifica indipendente: per le C.E., ogni intero tra −10 e 10 sta nell'insieme se e solo se il
  // denominatore del testo lì non vale zero; per la semplificazione, la risposta è equivalente alla frazione del testo.
  verify: (exercise) => {
    const { answer } = exercise;
    if (exercise.level === 4) return verifyTol(exercise, buildLevel4(Rng.forExercise(exercise.generator, exercise.level, exercise.seed)));
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    if (model.kind === "domain") {
      if (answer.kind !== "set") return false;
      for (let k = -10; k <= 10; k++) {
        const z = Rational.of(k);
        if (setContains(answer.correct, num(z)) === denominatorZero(model, z)) return false;
      }
      return true;
    }
    return answer.kind === "expression" && equivalent(answer.correct, fractionExpr(model));
  },
});
