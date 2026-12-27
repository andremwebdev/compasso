// V1.M06.A03.g1 — Disequazioni prodotto e di grado superiore con la tabella dei segni (risposta: insieme).
//
// Costruzione all'indietro: si scelgono prima i fattori (cioè gli zeri, con il loro tipo: semplice,
// doppio, nessuno zero), poi il testo: il prodotto così com'è oppure, al livello 3, il polinomio
// sviluppato da scomporre (raccoglimento totale o a gruppi). I passaggi sono i quattro della lezione
// V1.M06.L03: fattori, segno di ogni fattore (sempre «maggiore di zero»), tabella, soluzione.
//
// Livello 1: tre fattori di primo grado con coefficiente 1, già come prodotto.
// Livello 2: un trinomio con due zeri per un fattore di primo grado (anche k − x), oppure tre fattori
//            di primo grado di cui uno con il coefficiente di x negativo.
// Livello 3: un fattore al quadrato, un fattore senza zeri (x² + c), un polinomio di terzo grado da
//            scomporre (x³ − k²x con il raccoglimento totale, oppure a gruppi).
// Livello 4 «TOL»: potenze con esponente alto, di cui conta solo se è pari o dispari.
//   «potenze»   x³ ≤ x⁴, 4x³ > x⁵, (x − 2)⁴ < 9(x − 2)²: due potenze della stessa base u = x − h, una per
//               membro; portando tutto a sinistra, uᵐ(uᵏ − c) con k = 1 o 2;
//   «prodotto»  (x + 1)³(x − 4)²(x − 5) ≥ 0, già scomposto.
//
// Errori tipici, rifatti sui numeri:
//   DISEQ.UNIONE_INTERSEZIONE   i fattori messi a sistema (tutti con il segno chiesto) invece della tabella;
//   DISEQ.VERSO_NON_INVERTITO   k − x > 0 letto come x > k;
//   DISEQ.SECONDO_GRADO         il segno di un trinomio scambiato tra dentro e fuori gli zeri;
//   DISEQ.ZERO_DOPPIO           (x − r)² studiato come x − r;
//   DISEQ.ESTREMI               gli zeri inclusi con < o >, esclusi con ≤ o ≥;
//   ALG.DIVISIONE_PER_INCOGNITA x³ − k²x ⋛ 0 diviso per x: resta x² − k² ⋛ 0;
//   CALC.REGOLA_SEGNI           nell'ultima riga i «−» contati al contrario (dispari = positivo);
//   ALG.RADICE_DISPARI          (livello 4) una potenza dispari studiata come se fosse sempre positiva;
//   ALG.RADICE_DEL_QUADRATO     (livello 4) u² ⋛ c letto u ⋛ √c.

import { defineGenerator, TOL_WRONG, type ExerciseDraft, type ExpectedWrong, type GeneratorContext, type SolutionStep } from "../../../esercizi";
import { upolyToExpr } from "../../../motore/algebra/expand";
import { upMul, upoly, upScale, type UPoly } from "../../../motore/algebra/upoly";
import { signTable, signTableToLatex, solutionFromSigns } from "../../../motore/display";
import { neg, num, pow, sub, sym, toLatex, type Expr } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { setIntersection, setsEqual, setToInequalityLatex, setToLatex, setUnion, type RealSet, type SolutionSet, isEmptySet, isAllReals } from "../../../motore/sets";
import { step, surdLatex } from "../../comuni/equations";
import {
  agreesEverywhere, discriminant, flipRelation, otherStrictness, polySet, quadraticZeros, RELATIONS, REL_LATEX, type SignRelation,
} from "../../comuni/inequalities";
import { distinctWrongSets, markRare } from "../../comuni/wrong";
import { times } from "../../comuni/writing";

const CODE = "V1.M06.A03.g1";
type Rng_ = GeneratorContext["rng"];

/** Un fattore: un polinomio di primo o secondo grado, eventualmente al quadrato. */
interface Factor {
  readonly poly: UPoly;
  readonly squared: boolean;
  /** Livello 4: l'esponente con cui è scritto (1 se manca). Il segno dipende solo dalla parità, cioè da `squared`. */
  readonly power?: number;
}

interface Model {
  readonly factors: readonly Factor[];
  readonly rel: SignRelation;
  /** Il testo mostra il polinomio sviluppato da scomporre: con un raccoglimento totale o a gruppi. */
  readonly expanded?: "total" | "groups";
  /** Livello 4, «potenze»: u^(m + k) ⋛ c·uᵐ con u = x − h; `swapped` scrive prima c·uᵐ. */
  readonly powers?: { readonly h: number; readonly m: number; readonly k: 1 | 2; readonly c: number; readonly swapped: boolean };
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const linear = (root: number, scale = 1): UPoly => upoly(-root * scale, scale);
const simple = (poly: UPoly): Factor => ({ poly, squared: false });
const fromRoots = (p: number, q: number): UPoly => upMul(linear(p), linear(q));
const ZEROS = [-6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6];
/** Il fattore x, se c'è, si scrive per primo: x(x − 1)(x + 2), non (x − 1)(x + 2)x. */
const xFirst = (factors: readonly Factor[]): Factor[] => {
  const isX = (factor: Factor): boolean => (!factor.squared || factor.power !== undefined) && factor.poly.length === 2 && (factor.poly[0] as Rational).isZero();
  return [...factors.filter(isX), ...factors.filter((factor) => !isX(factor))];
};

function buildLevel1(rng: Rng_): Model {
  const roots = rng.sample(ZEROS, 3);
  return { factors: xFirst(rng.shuffle(roots).map((root) => simple(linear(root)))), rel: rng.pick(RELATIONS) };
}

function buildLevel2(rng: Rng_): Model {
  const shape = rng.pick(["quadratic", "quadratic", "falling"] as const);
  const rel = rng.pick(RELATIONS);
  if (shape === "quadratic") {
    // (x − p)(x − q) sviluppato, per un fattore di primo grado (a volte k − x).
    const [p, q, r] = rng.sample(ZEROS, 3) as [number, number, number];
    // Il coefficiente di x negativo solo con uno zero positivo: k − x, con k > 0.
    const second = simple(linear(r, r > 0 ? rng.pick([1, 1, -1]) : 1));
    const factors = [simple(fromRoots(Math.min(p, q), Math.max(p, q))), second];
    return { factors: xFirst(rng.bool() ? factors : factors.reverse()), rel };
  }
  // Tre fattori di primo grado, uno con il coefficiente di x negativo.
  const roots = rng.sample(ZEROS.filter((value) => value !== 0), 3);
  // Il fattore k − x ha k > 0: è quello con lo zero positivo più grande.
  const falling = roots.indexOf(Math.max(...roots));
  if ((roots[falling] as number) < 0) return buildLevel2(rng);
  return { factors: roots.map((root, index) => simple(linear(root, index === falling ? -1 : 1))), rel };
}

function buildLevel3(rng: Rng_): Model {
  const shape = rng.pick(["square", "square", "noZeros", "noZeros", "total", "groups"] as const);
  const rel = rng.pick(RELATIONS);
  switch (shape) {
    case "square": {
      // (x − r)² per uno o due fattori di primo grado.
      const [r, p, q] = rng.sample(ZEROS, 3) as [number, number, number];
      const square: Factor = { poly: linear(r), squared: true };
      const others = rng.bool() ? [simple(linear(p))] : [simple(linear(p)), simple(linear(q, q > 0 ? rng.pick([1, -1]) : 1))];
      return { factors: xFirst(rng.shuffle([square, ...others])), rel };
    }
    case "noZeros": {
      // x² + c (sempre positivo) per due fattori, oppure −x² − c (sempre negativo) per un trinomio.
      const c = rng.int(1, 9);
      const [p, q] = rng.sample(ZEROS, 2) as [number, number];
      const always = simple(upScale(upoly(c, 0, 1), rng.pick([1, 1, -1])));
      const rest = rng.bool() ? [simple(linear(p)), simple(linear(q))] : [simple(fromRoots(Math.min(p, q), Math.max(p, q)))];
      return { factors: xFirst(rng.shuffle([always, ...rest])), rel };
    }
    case "total": {
      // x³ − k²x = x(x² − k²): chi divide per x perde il fattore x.
      const k = rng.int(1, 6);
      return { factors: [simple(linear(0)), simple(fromRoots(-k, k))], rel, expanded: "total" };
    }
    case "groups": {
      // x³ − ax² − k²x + ak² = (x − a)(x² − k²): raccoglimento a gruppi.
      const k = rng.int(1, 5);
      const a = rng.pick(ZEROS.filter((value) => value !== 0 && Math.abs(value) !== k));
      return { factors: [simple(linear(a)), simple(fromRoots(-k, k))], rel, expanded: "groups" };
    }
  }
}

/** (x − r)ⁿ. */
const raised = (root: number, power: number): Factor => ({ poly: linear(root), squared: power % 2 === 0, power });

/** u^(m + k) ⋛ c·uᵐ: uᵐ(uᵏ − c) ⋛ 0. Con k = 2 il numero c è un quadrato. */
function powersModel(rng: Rng_): Model {
  const h = rng.pick([0, 0, 0, 1, 2, 3, -1, -2, -3]);
  const drawn = rng.int(1, 4);
  const k = rng.pick([1, 1, 2] as const);
  // x² < 3x è già del livello 1 (docs/controllo, D01-11): qui almeno x³ < 3x².
  const m = h === 0 && k === 1 ? Math.max(2, drawn) : drawn;
  const c = k === 1 ? rng.pick([1, 1, 2, 3, 4, 5, 6, -1, -2, -3, -4]) : rng.pick([1, 4, 4, 9, 9, 16, 25]);
  const second = k === 1 ? linear(h + c) : fromRoots(h - Math.sqrt(c), h + Math.sqrt(c));
  return { factors: [raised(h, m), simple(second)], rel: rng.pick(RELATIONS), powers: { h, m, k, c, swapped: rng.bool() } };
}

/** (x − p)ᵃ(x − q)ᵇ(x − r) con a e b tra 2 e 5, uno pari e uno dispari. */
function productModel(rng: Rng_): Model {
  const [p, q, r] = rng.sample([-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5], 3) as [number, number, number];
  const [even, odd] = [raised(p, rng.pick([2, 2, 4])), raised(q, rng.pick([3, 3, 5]))];
  const last = simple(linear(r, r > 0 ? rng.pick([1, 1, -1]) : 1));
  return { factors: xFirst(rng.shuffle([even, odd, last])), rel: rng.pick(RELATIONS) };
}

/** Livello 4: la forma si sceglie una volta, poi si estraggono i numeri finché le sbagliate sono quattro. */
function buildLevel4(rng: Rng_): Model {
  const form = rng.pick(["powers", "powers", "product"] as const);
  for (;;) {
    const model = form === "powers" ? powersModel(rng) : productModel(rng);
    if (wrongAnswers(model, answerOf(model)).length >= TOL_WRONG) return model;
  }
}

function buildModel(level: number, rng: Rng_): Model {
  if (level === 4) return buildLevel4(rng);
  for (;;) {
    const model = level === 1 ? buildLevel1(rng) : level === 2 ? buildLevel2(rng) : buildLevel3(rng);
    if (wrongAnswers(model, answerOf(model)).length >= 3) return model;
  }
}

// ───────────────────────────── soluzione, giusta e sbagliata ─────────────────────────────

const x = sym("x");

/** Un fattore scritto a mano: x − 3, 5 − x, x² − 4, (x − 3)². */
function factorExpr(factor: Factor): Expr {
  const { poly } = factor;
  let base: Expr;
  if (poly.length === 2 && (poly[1] as Rational).eq(-1)) {
    const k = poly[0] as Rational;
    base = k.isZero() ? neg(x) : sub(num(k), x);
  } else {
    base = upolyToExpr(poly);
  }
  if (factor.power !== undefined) return factor.power === 1 ? base : pow(base, factor.power);
  return factor.squared ? pow(base, 2) : base;
}

/** Le righe della tabella dei segni. Per una potenza alta lo zero si dà a mano: basta la sua base. */
const rowsOf = (factors: readonly Factor[]) =>
  factors.map((factor) => (factor.power === undefined ? { expr: factorExpr(factor) } : { expr: factorExpr(factor), zeros: [num((factor.poly[0] as Rational).neg().div(factor.poly[1] as Rational))] }));

function solve(factors: readonly Factor[], rel: SignRelation): RealSet {
  return solutionFromSigns(signTable(rowsOf(factors)), rel);
}

const answerOf = (model: Model): RealSet => solve(model.factors, model.rel);

/** Il polinomio del prodotto, sviluppato. */
const productPoly = (factors: readonly Factor[]): UPoly =>
  factors.reduce<UPoly>((acc, factor) => upMul(acc, factor.squared ? upMul(factor.poly, factor.poly) : factor.poly), upoly(1));

const isFalling = (factor: Factor): boolean => factor.poly.length === 2 && (factor.poly[1] as Rational).sign() < 0;
const hasTwoZeros = (factor: Factor): boolean => factor.poly.length === 3 && discriminant(factor.poly).sign() > 0;
const replaceAt = (factors: readonly Factor[], index: number, replacement: Factor): Factor[] =>
  factors.map((factor, other) => (other === index ? replacement : factor));
const negated = (factor: Factor): Factor => ({ ...factor, poly: upScale(factor.poly, -1) });

/**
 * Il fattore al quadrato buttato via, «tanto è positivo»: con ≤ e ≥ si perde il punto isolato, con < e > resta dentro il
 * punto in cui il prodotto vale zero. È l'errore per cui esistono questi esercizi (docs/controllo, D03-20).
 */
function squareIgnored({ factors, rel }: Model): ExpectedWrong<SolutionSet> | null {
  const square = factors.find((factor) => factor.squared);
  if (!square) return null;
  const at = `x = ${toLatex(num((square.poly[0] as Rational).neg().div(square.poly[1] as Rational)))}`;
  const note = rel === "<" || rel === ">"
    ? `Il quadrato non cambia il segno, ma in $${at}$ vale $0$ e con lui tutto il prodotto: $0 ${REL_LATEX[rel]} 0$ è falso, quindi $${at}$ va tolto anche se lì intorno il segno è quello giusto.`
    : `Il quadrato non cambia il segno, ma in $${at}$ vale $0$ e con lui tutto il prodotto: $0 ${REL_LATEX[rel]} 0$ è vero, quindi $${at}$ è una soluzione anche se lì intorno il segno è quello sbagliato.`;
  return { error: "DISEQ.ZERO_DOPPIO", value: solve(factors.filter((factor) => factor !== square), rel), note };
}

function wrongAnswers(model: Model, correct: RealSet): ExpectedWrong<SolutionSet>[] {
  const { factors, rel } = model;

  // Messi a sistema: ogni fattore con il segno chiesto, e poi l'intersezione (se coincide con la giusta, l'unione).
  const each = factors.map((factor) => solve([factor], rel));
  const asSystem = each.reduce<SolutionSet>((acc, set) => setIntersection(acc, set), each[0] as RealSet) as RealSet;
  const asUnion = each.reduce<SolutionSet>((acc, set) => setUnion(acc, set), each[0] as RealSet) as RealSet;
  const system = setsEqual(asSystem, correct) ? asUnion : asSystem;

  // k − x > 0 letto come x > k.
  const falling = factors.findIndex(isFalling);
  const notFlipped = falling < 0 ? null : solve(replaceAt(factors, falling, negated(factors[falling] as Factor)), rel);
  // Il segno di un trinomio con due zeri, scambiato.
  const quadratic = factors.findIndex(hasTwoZeros);
  const swapped = quadratic < 0 ? null : solve(replaceAt(factors, quadratic, negated(factors[quadratic] as Factor)), rel);
  // (x − r)² come x − r.
  const square = factors.findIndex((factor) => factor.squared);
  // Al livello 4: la potenza dispari come se fosse pari; u² ⋛ c letto u ⋛ √c.
  const odd = factors.findIndex((factor) => factor.power !== undefined && factor.power > 1 && !factor.squared);
  const oddAsEven = odd < 0 ? null : solve(replaceAt(factors, odd, { poly: (factors[odd] as Factor).poly, squared: true }), rel);
  const powers = model.powers;
  const oneRoot = powers?.k === 2 ? solve([factors[0] as Factor, simple(linear(powers.h + Math.sqrt(powers.c)))], rel) : null;
  const simpleZero = square < 0 ? null : solve(replaceAt(factors, square, simple((factors[square] as Factor).poly)), rel);
  // Zeri inclusi o esclusi al contrario.
  const endpoints = solve(factors, otherStrictness(rel));
  // Diviso per x: il fattore x sparisce.
  const divided = model.expanded === "total" || powers ? solve(factors.slice(1), rel) : null;
  // La regola dei segni al contrario nell'ultima riga.
  const signs = solve(factors, flipRelation(rel));

  return distinctWrongSets(correct, [
    // Nelle «potenze» l'errore di tutti è dividere per uᵐ: viene per primo.
    powers && divided ? { error: "ALG.DIVISIONE_PER_INCOGNITA", value: divided } : null,
    oneRoot && { error: "ALG.RADICE_DEL_QUADRATO", value: oneRoot },
    oddAsEven && { error: "ALG.RADICE_DISPARI", value: oddAsEven },
    { error: "DISEQ.UNIONE_INTERSEZIONE", value: system },
    notFlipped && { error: "DISEQ.VERSO_NON_INVERTITO", value: notFlipped },
    simpleZero && { error: "DISEQ.ZERO_DOPPIO", value: simpleZero },
    divided && { error: "ALG.DIVISIONE_PER_INCOGNITA", value: divided },
    swapped && { error: "DISEQ.SECONDO_GRADO", value: swapped },
    { error: "DISEQ.ESTREMI", value: endpoints },
    { error: "CALC.REGOLA_SEGNI", value: signs },
  ]);
}

// ───────────────────────────── testo e passaggi ─────────────────────────────

const product = (factors: readonly Factor[]): Expr => {
  const parts = factors.map(factorExpr);
  return parts.length === 1 ? (parts[0] as Expr) : { kind: "mul", factors: parts };
};

/** Il primo membro come compare nel testo. */
function shownLeft(model: Model): Expr {
  return model.expanded ? upolyToExpr(productPoly(model.factors)) : product(model.factors);
}

/** I due membri come compaiono nel testo, e il verso (rovesciato se i membri sono scambiati). */
function shownSides(model: Model): { readonly left: Expr; readonly right: Expr; readonly rel: SignRelation } {
  if (!model.powers) return { left: shownLeft(model), right: num(0), rel: model.rel };
  const { h, m, k, c, swapped } = model.powers;
  const u = factorExpr(simple(linear(h)));
  const raise = (n: number): Expr => (n === 1 ? u : pow(u, n));
  const [high, low] = [raise(m + k), times(c, raise(m))];
  return swapped ? { left: low, right: high, rel: flipRelation(model.rel) } : { left: high, right: low, rel: model.rel };
}

/** Dove il fattore è positivo, a parole. */
function describe(factor: Factor): string {
  const label = `$${toLatex(factorExpr(factor))}$`;
  if (factor.power !== undefined && factor.power > 1) {
    const r = toLatex(num((factor.poly[0] as Rational).neg().div(factor.poly[1] as Rational)));
    const base = toLatex(factorExpr({ poly: factor.poly, squared: false }));
    return factor.squared
      ? `${label} ha l'esponente pari: positivo per ogni $x \\ne ${r}$, nullo in $${r}$`
      : `${label} ha l'esponente dispari: ha il segno di $${base}$, quindi è positivo per $${setToInequalityLatex(polySet(factor.poly, ">"))}$`;
  }
  if (factor.squared) {
    const r = (factor.poly[0] as Rational).neg().div(factor.poly[1] as Rational);
    return `${label} è un quadrato: positivo per ogni $x \\ne ${toLatex(num(r))}$, nullo in $${toLatex(num(r))}$`;
  }
  const positive = polySet(factor.poly, ">");
  if (factor.poly.length === 3) {
    const zeros = quadraticZeros(factor.poly);
    if (zeros.length === 0) {
      return `${label} non si annulla mai ($\\Delta < 0$): è ${setToLatex(positive) === "\\mathbb{R}" ? "positivo" : "negativo"} per ogni $x$`;
    }
    return `$${toLatex(factorExpr(factor))} > 0$ per $${setToInequalityLatex(positive)}$ (segno del trinomio, fuori dagli zeri $${zeros.map(surdLatex).join("$ e $")}$)`;
  }
  const note = isFalling(factor) ? ", perché il coefficiente di $x$ è negativo e il verso si inverte" : "";
  return `$${toLatex(factorExpr(factor))} > 0$ per $${setToInequalityLatex(positive)}$${note}`;
}

function factoringText(model: Model): string {
  const left = toLatex(shownLeft(model));
  const final = toLatex(product(scomposed(model)));
  if (model.expanded === "total") {
    const [, quadratic] = model.factors as [Factor, Factor];
    return step("**Passo 1.** Raccogli $x$ (raccoglimento totale) e scomponi la differenza di quadrati. Non dividere per $x$: il suo segno dipende da $x$.",
      `${left} = x\\left(${toLatex(upolyToExpr(quadratic.poly))}\\right) = ${final}`).text;
  }
  const [first, quadratic] = model.factors as [Factor, Factor];
  const a = first.poly;
  const k2 = (quadratic.poly[0] as Rational).neg();
  const inner = toLatex(upolyToExpr(a));
  return step("**Passo 1.** Raccoglimento a gruppi: dai primi due termini raccogli $x^{2}$, dagli ultimi due il numero; poi raccogli il fattore comune e scomponi la differenza di quadrati.",
    `${left} = x^{2}\\left(${inner}\\right) - ${toLatex(num(k2))}\\left(${inner}\\right) = \\left(${inner}\\right)\\left(${toLatex(upolyToExpr(quadratic.poly))}\\right) = ${final}`).text;
}

/** Il primo passaggio di «potenze»: tutto da una parte e raccoglimento, senza dividere. */
function powersText(model: Model, { m, k, c }: NonNullable<Model["powers"]>): SolutionStep {
  const { left, right, rel } = shownSides(model);
  const u = toLatex(factorExpr({ ...(model.factors[0] as Factor), power: 1 }));
  // Un binomio senza esponente va tra parentesi: (x − 1)(…).
  const common = m === 1 && u !== "x" ? `\\left(${u}\\right)` : toLatex(factorExpr(model.factors[0] as Factor));
  const inside = `${k === 1 ? u : u === "x" ? "x^{2}" : `\\left(${u}\\right)^{2}`} ${c > 0 ? "-" : "+"} ${Math.abs(c)}`;
  const parity = m % 2 === 0 ? "si annulla in un punto" : "può essere negativo";
  // Due formule, una sotto l'altra: in fila uscirebbero dallo schermo del telefono.
  const moved = step(`**Passo 1.** Non dividere per $${common}$: ${parity}. Parti da`, `${toLatex(left)} ${REL_LATEX[rel]} ${toLatex(right)}`);
  const collected = step(`Porta tutto da una parte e raccogli $${common}$${k === 2 ? ", poi scomponi la differenza di quadrati" : ""}:`, `${common}\\left(${inside}\\right) ${REL_LATEX[model.rel]} 0`);
  return { text: `${moved.text}\n\n${collected.text}` };
}

/** I fattori dopo la scomposizione (il trinomio x² − k² diviso nei due fattori di primo grado). */
function scomposed(model: Model): Factor[] {
  if (model.powers?.k === 2) {
    const [first, quadratic] = model.factors as [Factor, Factor];
    const [low, high] = quadraticZeros(quadratic.poly).map((zero) => zero.toRational().toInteger()) as [number, number];
    return [first, simple(linear(low)), simple(linear(high))];
  }
  if (!model.expanded) return [...model.factors];
  const [first, quadratic] = model.factors as [Factor, Factor];
  const [x1, x2] = quadraticZeros(quadratic.poly).map((zero) => zero.toRational().toInteger()) as [number, number];
  return [first, simple(linear(x2)), simple(linear(x1))];
}

function steps(model: Model, correct: RealSet): SolutionStep[] {
  const result: SolutionStep[] = [];
  const factors = scomposed(model);
  result.push(model.powers ? powersText(model, model.powers) : model.expanded ? { text: factoringText(model) } : step("**Passo 1.** È già un prodotto confrontato con $0$: non serve sviluppare."));
  result.push(step(`**Passo 2.** Studia dove ogni fattore è positivo: ${factors.map(describe).join("; ")}.`));
  const table = signTable(rowsOf(factors));
  result.push(step("**Passo 3.** Riporta gli zeri in ordine e i segni dei fattori; nell'ultima riga, colonna per colonna, conta i «$-$»: in numero pari il prodotto è positivo, in numero dispari negativo.", signTableToLatex(table)));
  const wanted = model.rel === ">" ? "il positivo, zeri esclusi" : model.rel === ">=" ? "il positivo o nullo: gli zeri entrano" : model.rel === "<" ? "il negativo, zeri esclusi" : "il negativo o nullo: gli zeri entrano";
  result.push(step(`**Passo 4.** Serve ${wanted}.`, `${setToInequalityLatex(correct)} \\qquad S = ${setToLatex(correct)}`));
  return result;
}

function draftOf(model: Model): ExerciseDraft {
  const correct = answerOf(model);
  if (model.powers || model.factors.some((factor) => factor.power !== undefined)) {
    const { left, right, rel } = shownSides(model);
    return {
      prompt: `L'insieme delle soluzioni di $${toLatex(left)} ${REL_LATEX[rel]} ${toLatex(right)}$ è:`,
      answer: { kind: "set", variable: "x", correct, wrong: markRare(wrongAnswers(model, correct), (set) => isEmptySet(set) || isAllReals(set)) },
      steps: steps(model, correct),
      hints: model.powers
        ? ["Le due potenze hanno la stessa base: viene voglia di dividere. Ma il divisore può valere zero? E ha sempre lo stesso segno?", "Porta tutto da una parte e raccogli la potenza con l'esponente minore; poi studia il segno di ogni fattore. Di una potenza conta se l'esponente è pari o dispari."]
        : ["Di ogni potenza conta solo una cosa: l'esponente è pari o dispari?", "Con l'esponente dispari il fattore ha il segno della sua base; con l'esponente pari non è mai negativo, ma il suo zero conta. Poi fai la tabella dei segni."],
    };
  }
  return {
    prompt: `Risolvi la disequazione $${toLatex(shownLeft(model))} ${REL_LATEX[model.rel]} 0$.`,
    // Il quadrato ignorato sta qui e non in wrongAnswers, che decide quali numeri vanno bene: gli esercizi già usciti restano quelli.
    answer: { kind: "set", variable: "x", correct, wrong: distinctWrongSets(correct, [squareIgnored(model), ...wrongAnswers(model, correct)]) },
    steps: steps(model, correct),
    hints: [
      model.expanded
        ? "Il primo membro è un polinomio di terzo grado: non c'è una formula, ma si può scrivere come prodotto. Come lo scomponi?"
        : "Il primo membro è un prodotto confrontato con $0$: non serve sviluppare. Da che cosa dipende il segno di un prodotto?",
      "Studia dove ogni fattore è positivo, riporta i segni in una tabella dei segni e, colonna per colonna, conta i «$-$». Non mettere i fattori a sistema.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

export default defineGenerator({
  code: CODE,
  skill: "V1.M06.A03",
  lesson: "V1.M06.L03",
  title: "Disequazioni prodotto e di grado superiore",
  levels: [1, 2, 3, 4],
  errors: [
    "DISEQ.UNIONE_INTERSEZIONE", "DISEQ.VERSO_NON_INVERTITO", "DISEQ.SECONDO_GRADO", "DISEQ.ZERO_DOPPIO", "DISEQ.ESTREMI",
    "ALG.DIVISIONE_PER_INCOGNITA", "CALC.REGOLA_SEGNI", "ALG.RADICE_DISPARI", "ALG.RADICE_DEL_QUADRATO",
  ],
  limits: { maxInteger: 40, maxDenominator: 12 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify: (exercise) => {
    const { answer } = exercise;
    if (answer.kind !== "set" || answer.correct.kind !== "realset") return false;
    const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
    // Dal testo: il polinomio mostrato si prova in tanti punti, con conti esatti (anche negli zeri dei fattori).
    const zeros = model.factors.flatMap((factor) => (factor.poly.length === 2 ? [Surd.from((factor.poly[0] as Rational).neg().div(factor.poly[1] as Rational))] : quadraticZeros(factor.poly)));
    const { left, right, rel } = shownSides(model);
    return agreesEverywhere(left, right, rel, answer.correct, zeros);
  },
});
