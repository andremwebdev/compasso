// Affermazioni su uno o due numeri reali («$x - |x| < 0$», «$ab \ge 3b$», «$x < -2$ oppure $x > 2$»), per i
// quesiti «quale deduzione è corretta». Come in `integer-claims.ts`, un'affermazione è un dato: testo, verità
// e controesempio si ricavano da qui.
//
// La verità si decide sui punti di `probes`: gli estremi delle ipotesi e i numeri che compaiono nelle
// affermazioni, i loro dintorni (a distanza 1/64), punti in ogni intervallo tra loro e punti lontani. I valori
// sono frazioni con denominatore potenza di 2, quindi somme, prodotti, potenze, valori assoluti e radici di
// quadrati sono esatti anche con i `number`.

import { abs, evaluate, num, toLatex, variables, type Expr } from "../../motore/expr";
import { Rational } from "../../motore/numbers/rational";
import { parseExpression } from "../../motore/parser";
import { orderHolds, REL_LATEX, type SignRelation } from "./inequalities";

export type RealRelation = SignRelation | "=";

export type RealClaim =
  | { readonly k: "rel"; readonly left: Expr; readonly rel: RealRelation; readonly right: Expr }
  /** low < middle < high (o con ≤). */
  | { readonly k: "between"; readonly low: Expr; readonly rel: "<" | "<="; readonly middle: Expr; readonly high: Expr }
  | { readonly k: "either"; readonly first: RealClaim; readonly second: RealClaim };

export const rel = (left: Expr, relation: RealRelation, right: Expr | number): RealClaim => ({ k: "rel", left, rel: relation, right: typeof right === "number" ? num(right) : right });
export const between = (low: number, middle: Expr, high: number, relation: "<" | "<=" = "<"): RealClaim => ({ k: "between", low: num(low), rel: relation, middle, high: num(high) });
export const eitherReal = (first: RealClaim, second: RealClaim): RealClaim => ({ k: "either", first, second });

const relationLatex = (relation: RealRelation): string => (relation === "=" ? "=" : REL_LATEX[relation]);

export function realClaimText(claim: RealClaim): string {
  switch (claim.k) {
    case "rel":
      return `$${toLatex(claim.left)} ${relationLatex(claim.rel)} ${toLatex(claim.right)}$`;
    case "between":
      return `$${toLatex(claim.low)} ${relationLatex(claim.rel)} ${toLatex(claim.middle)} ${relationLatex(claim.rel)} ${toLatex(claim.high)}$`;
    case "either":
      return `${realClaimText(claim.first)} oppure ${realClaimText(claim.second)}`;
  }
}

// ───────────────────────────── valori e verità ─────────────────────────────

/** Le lettere e i loro valori: { x: −3 }, { a: 1, b: −2 }. */
export type RealPoint = Readonly<Record<string, number>>;
type Evaluator = (point: RealPoint) => number;

/** L'espressione come funzione dei numeri: si costruisce una volta e si prova su centinaia di punti. */
function compile(expr: Expr): Evaluator {
  switch (expr.kind) {
    case "num": {
      const value = evaluate(expr);
      return () => value;
    }
    case "sym":
      return (point) => point[expr.name] ?? Number.NaN;
    case "neg": {
      const arg = compile(expr.arg);
      return (point) => -arg(point);
    }
    case "add": {
      const terms = expr.terms.map(compile);
      return (point) => terms.reduce((sum, term) => sum + term(point), 0);
    }
    case "mul": {
      const factors = expr.factors.map(compile);
      return (point) => factors.reduce((product, factor) => product * factor(point), 1);
    }
    case "div": {
      const [top, bottom] = [compile(expr.num), compile(expr.den)];
      // Una frazione con denominatore nullo non esiste: l'affermazione lì non vale.
      return (point) => (bottom(point) === 0 ? Number.NaN : top(point) / bottom(point));
    }
    case "abs": {
      const arg = compile(expr.arg);
      return (point) => Math.abs(arg(point));
    }
    default: {
      // Potenze e radici: il valore del motore, con gli argomenti già sostituiti.
      if (expr.kind === "pow") {
        const [base, exponent] = [compile(expr.base), evaluate(expr.exp)];
        return (point) => base(point) ** exponent;
      }
      if (expr.kind === "root" && expr.index === 2) {
        const arg = compile(expr.arg);
        return (point) => Math.sqrt(arg(point));
      }
      throw new Error(`affermazione sui reali: ${expr.kind} non previsto`);
    }
  }
}

const compared = (order: number, relation: RealRelation): boolean => !Number.isNaN(order) && (relation === "=" ? order === 0 : orderHolds(order, relation));

/** L'affermazione come condizione sui punti. */
export function realTest(claim: RealClaim): (point: RealPoint) => boolean {
  switch (claim.k) {
    case "rel": {
      const [left, right] = [compile(claim.left), compile(claim.right)];
      return (point) => compared(left(point) - right(point), claim.rel);
    }
    case "between": {
      const [low, middle, high] = [compile(claim.low), compile(claim.middle), compile(claim.high)];
      return (point) => compared(low(point) - middle(point), claim.rel) && compared(middle(point) - high(point), claim.rel);
    }
    case "either": {
      const [first, second] = [realTest(claim.first), realTest(claim.second)];
      return (point) => first(point) || second(point);
    }
  }
}

/** Quanto è comodo un numero in un controesempio: prima gli interi piccoli (lo zero dopo 1 e −1: spesso nasconde il motivo), poi i mezzi, per ultimi i dintorni. */
const awkwardness = (v: number): number => (v === 0 ? 1.5 : Math.abs(v)) + (v < 0 ? 0.25 : 0) + (Number.isInteger(v) ? 0 : Number.isInteger(2 * v) ? 8 : Number.isInteger(8 * v) ? 20 : 300);

/** I valori di prova di una lettera, dai più comodi: `special` sono gli estremi e i numeri delle affermazioni. */
function valuesFor(special: readonly number[], dense: boolean): number[] {
  const nudge = 1 / 64;
  const values = new Set<number>([0, 1, -1, 2, -2, 3, -3, 0.5, -0.5, 10, -10, 100, -100, nudge, -nudge]);
  for (const s of special) for (const v of [s, -s, s + 1, s - 1, -s - 1, -s + 1, s + 0.5, s - 0.5, -s - 0.5, -s + 0.5, s + nudge, s - nudge, -s + nudge, -s - nudge, s / 2, -s / 2]) values.add(v);
  if (dense) for (let i = -48; i <= 48; i++) values.add(i / 4);
  return [...values].map((v) => v + 0).sort((p, q) => awkwardness(p) - awkwardness(q));
}

/** I punti di prova: una retta (lettera x) o il piano (lettere a e b), dai punti più comodi. */
export function probes(letters: readonly string[], special: readonly number[]): RealPoint[] {
  const [first = "x", second] = letters;
  if (second === undefined) return valuesFor(special, true).map((v) => ({ [first]: v }));
  const values = valuesFor(special, false);
  return values
    .flatMap((v) => values.map((w) => ({ point: { [first]: v, [second]: w }, cost: awkwardness(v) + awkwardness(w) })))
    .sort((p, q) => p.cost - q.cost)
    .map(({ point }) => point);
}

// ───────────────────────────── che cosa succede in un punto ─────────────────────────────

/** Il numero scritto esatto: -\frac{1}{2}, -3. */
const valueLatex = (value: Rational): string => toLatex(num(value));

/** «$x = -3$», «$a = 1$ e $b = -2$». */
export const realPointText = (point: RealPoint): string => Object.entries(point).map(([letter, v]) => `$${letter} = ${valueLatex(Rational.of(v * 64, 64))}$`).join(" e ");

/** Il valore esatto, in frazioni; null dove non esiste. */
export function exactAt(expr: Expr, point: RealPoint): Rational | null {
  const of = (e: Expr): Rational | null => {
    switch (e.kind) {
      case "num":
        return e.value;
      case "sym":
        return point[e.name] === undefined ? null : Rational.of((point[e.name] as number) * 64, 64);
      case "neg":
        return of(e.arg)?.neg() ?? null;
      case "abs":
        return of(e.arg)?.abs() ?? null;
      case "add":
        return e.terms.reduce<Rational | null>((sum, term) => { const v = of(term); return sum && v && sum.add(v); }, Rational.ZERO);
      case "mul":
        return e.factors.reduce<Rational | null>((product, factor) => { const v = of(factor); return product && v && product.mul(v); }, Rational.of(1, 1));
      case "div": {
        const [top, bottom] = [of(e.num), of(e.den)];
        return top && bottom && !bottom.isZero() ? top.div(bottom) : null;
      }
      case "pow": {
        const base = of(e.base);
        const exponent = evaluate(e.exp);
        if (!base) return null;
        return Array.from({ length: exponent }).reduce<Rational>((product) => product.mul(base), Rational.of(1, 1));
      }
      case "root":
        // Solo radici di quadrati: √(x²) = |x|.
        return e.index === 2 && e.arg.kind === "pow" ? of(abs(e.arg.base)) : null;
      default:
        return null;
    }
  };
  return of(expr);
}

/** I conti che smentiscono l'affermazione: «$x^2 = 9$ e $-2x = 6$». */
export function realFactText(claim: RealClaim, point: RealPoint): string {
  const sides = (c: RealClaim): Expr[] => (c.k === "rel" ? [c.left, c.right] : c.k === "between" ? [c.middle] : [...sides(c.first), ...sides(c.second)]);
  const facts = new Set<string>();
  for (const side of sides(claim)) {
    if (side.kind === "sym" || variables(side).length === 0) continue;
    const value = exactAt(side, point);
    facts.add(value ? `$${toLatex(side)} = ${valueLatex(value)}$` : `$${toLatex(side)}$ non esiste`);
  }
  return [...facts].join(" e ");
}

// ───────────────────────────── lettura dal testo ─────────────────────────────

const RELATION_OF: Readonly<Record<string, RealRelation>> = { "<": "<", ">": ">", "\\le": "<=", "\\ge": ">=", "=": "=" };

/** Un membro scritto in LaTeX, riletto dal parser dell'app. */
function readSide(latex: string): Expr | null {
  const plain = latex
    .replace(/\\left\|/g, "|").replace(/\\right\|/g, "|").replace(/\\left\(/g, "(").replace(/\\right\)/g, ")")
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, "(($1)/($2))")
    .replace(/\^\{(\d+)\}/g, "^$1")
    .replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)");
  const parsed = parseExpression(plain);
  return parsed.ok ? parsed.value : null;
}

/** Una frase riletta dal testo come condizione sui punti: «$-1 < x < 0$», «$a < 3$ e $b \le 0$», «$x < -2$ oppure $x > 2$». */
export function readRealTest(text: string): ((point: RealPoint) => boolean) | null {
  for (const joint of [" oppure ", " e "]) {
    if (!text.includes(joint)) continue;
    const tests = text.split(joint).map(readRealTest);
    if (tests.some((test) => test === null)) return null;
    const all = tests as ((point: RealPoint) => boolean)[];
    return joint === " e " ? (point) => all.every((test) => test(point)) : (point) => all.some((test) => test(point));
  }
  const formula = /^\$([^$]+)\$$/.exec(text);
  if (!formula) return null;
  // Una catena «a < b < 0» è fatta di confronti tra membri vicini.
  const pieces = (formula[1] ?? "").split(/ (<|>|\\le|\\ge|=) /);
  const sides = pieces.filter((_, i) => i % 2 === 0).map(readSide);
  const relations = pieces.filter((_, i) => i % 2 === 1).map((symbol) => RELATION_OF[symbol]);
  if (relations.length === 0 || sides.some((side) => side === null)) return null;
  const links = relations.map((relation, i) => realTest(rel(sides[i] as Expr, relation as RealRelation, sides[i + 1] as Expr)));
  return (point) => links.every((test) => test(point));
}
