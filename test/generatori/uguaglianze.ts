// Legge i conti scritti nei testi mostrati (passaggi, indizi) e dice quali sono falsi: «10/40 + 4/40 − 1/40 = 14/40».
// Legge il LaTeX, non il modello: così un segno perso, una formula sbagliata o un numero messo al posto di un altro si
// vedono anche quando la risposta è giusta (controllo generale, D01-02 e D01-15, causa K9).

import type { Exercise } from "../../src/esercizi";

// ───────────────────────────── una formula → un numero ─────────────────────────────

type Values = Readonly<Record<string, number>>;

/** Una formula che non è un conto (lettere senza valore, coppie, «±»…): non si giudica. */
class NotANumber extends Error {}

const FUNCTIONS: Readonly<Record<string, (x: number) => number>> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  arcsin: Math.asin,
  arccos: Math.acos,
  arctan: Math.atan,
  ln: Math.log,
  log: Math.log10,
};

const TOKEN = /\\overline\{\d+\}|\\[a-zA-Z]+|\d+(?:\.\d+)?|[a-zA-Z]|\\%|[-+*/:!^_(){}[\]|]/g;

/** Via gli spazi: la virgola decimale diventa un punto, «8\,000» e «0{,}006\,79» un numero solo. */
const plain = (latex: string): string =>
  latex
    .replace(/\{,\}/g, ".")
    .replace(/(\d)\\,(?=\d)/g, "$1")
    .replace(/\\[,;:! ]|~/g, " ");

function tokensOf(latex: string): string[] {
  const text = plain(latex)
    .replace(/\\left|\\right|\\big[lr]?|\\Big[lr]?|\\displaystyle/g, " ")
    .replace(/\\[dt]frac/g, "\\frac")
    .replace(/\\frac(\d)(\d)/g, "\\frac{$1}{$2}")
    .replace(/\\[lr]vert/g, "|")
    .replace(/\\operatorname\{(\w+)\}|\\mathrm\{(\w+)\}/g, (_, a?: string, b?: string) => `\\${a ?? b}`);
  const tokens = text.match(TOKEN) ?? [];
  if (tokens.join("") !== text.replace(/\s+/g, "")) throw new NotANumber();
  return tokens;
}

/** Il valore di una formula: numeri, + − · : /, frazioni, potenze, radici, valore assoluto, fattoriali, seni, logaritmi. */
class Reader {
  private at = 0;
  constructor(
    private readonly tokens: readonly string[],
    private readonly values: Values,
  ) {}

  read(): number {
    const value = this.sum();
    if (this.at < this.tokens.length) throw new NotANumber();
    return value;
  }

  private get next(): string | undefined {
    return this.tokens[this.at];
  }

  /** Il simbolo n posti più avanti (0 è il prossimo). */
  private peek(n: number): string | undefined {
    return this.tokens[this.at + n];
  }

  private take(expected?: string): string {
    const token = this.next;
    if (token === undefined || (expected !== undefined && token !== expected)) throw new NotANumber();
    this.at += 1;
    return token;
  }

  private sum(): number {
    let value = this.product();
    while (this.next === "+" || this.next === "-") value = this.take() === "+" ? value + this.product() : value - this.product();
    return value;
  }

  private product(): number {
    if (this.next === "-" || this.next === "+") return this.take() === "-" ? -this.product() : this.product();
    let value = this.power();
    for (;;) {
      const token = this.next;
      if (token === "\\cdot" || token === "\\times" || token === "*") {
        this.take();
        value *= this.next === "-" ? this.product() : this.power();
      } else if (token === ":" || token === "/") {
        // «4x³ : 2x»: il divisore è tutto il monomio, come si legge a scuola.
        this.take();
        value /= this.attached(this.power());
      } else {
        const whole = this.attached(value);
        if (whole === value && this.next === token) return value;
        value = whole;
      }
    }
  }

  /** I fattori scritti attaccati, senza segno di moltiplicazione: «2x», «3√2», «4(x + 1)». */
  private attached(first: number): number {
    let value = first;
    while (this.next !== undefined && this.startsFactor(this.next)) {
      // Un numero dopo un altro («2 3») o una frazione dopo un numero («2 1/3») non sono un prodotto.
      const before = this.tokens[this.at - 1] as string;
      if (/^\d/.test(this.next) || (this.next === "\\frac" && /^\d/.test(before))) throw new NotANumber();
      value *= this.power();
    }
    return value;
  }

  private startsFactor(token: string): boolean {
    return /^[\da-zA-Z(]/.test(token) || ["\\frac", "\\sqrt", "\\pi", "\\binom"].includes(token) || token.slice(1) in FUNCTIONS;
  }

  private power(): number {
    let value = this.atom();
    for (;;) {
      if (this.next === "!") {
        this.take();
        value = factorial(value);
      } else if (this.next === "\\%") {
        this.take();
        value /= 100;
      } else if (this.next === "^") {
        this.take();
        if (this.peek(0) === "{" && this.peek(1) === "\\circ") {
          this.at += 3;
          value *= Math.PI / 180;
        } else value **= this.group();
      } else return value;
    }
  }

  /** Quello che sta tra graffe, o il solo simbolo che segue («x^2»). */
  private group(): number {
    if (this.next !== "{") return this.atom();
    this.take("{");
    const value = this.sum();
    this.take("}");
    return value;
  }

  private atom(): number {
    const token = this.take();
    if (/^\d/.test(token)) {
      const period = this.next?.match(/^\\overline\{(\d+)\}$/)?.[1];
      if (period === undefined) return Number(token);
      this.take();
      const decimals = token.split(".")[1]?.length ?? 0;
      return Number(token) + Number(period) / 10 ** decimals / (10 ** period.length - 1);
    }
    switch (token) {
      case "(":
        return this.closed(")");
      case "|":
        return Math.abs(this.closed("|"));
      case "{":
        return this.closed("}");
      case "\\pi":
        return Math.PI;
      case "\\frac":
        return this.group() / this.group();
      case "\\binom": {
        const [n, k] = [this.group(), this.group()];
        return factorial(n) / factorial(k) / factorial(n - k);
      }
      case "\\sqrt": {
        let index = 2;
        if (this.next === "[") {
          this.take();
          index = this.closed("]");
        }
        const value = this.group();
        if (value < 0 && index % 2 === 1) return -((-value) ** (1 / index));
        return value ** (1 / index);
      }
    }
    const fn = token.startsWith("\\") ? FUNCTIONS[token.slice(1)] : undefined;
    if (fn) return this.call(token.slice(1), fn);
    const value = token === "e" && !("e" in this.values) ? Math.E : this.values[token];
    if (value === undefined) throw new NotANumber();
    return value;
  }

  private closed(end: string): number {
    const value = this.sum();
    this.take(end);
    return value;
  }

  /** «sin² 2x», «log₂ 8»: l'argomento senza parentesi arriva fino al primo segno o al primo «·». */
  private call(name: string, fn: (x: number) => number): number {
    let base: number | null = null;
    let exponent = 1;
    for (; this.next === "_" || this.next === "^"; ) {
      if (this.take() === "_") base = this.group();
      else exponent = this.group();
    }
    if (exponent < 0) throw new NotANumber();
    let argument = this.power();
    while (this.next !== undefined && this.startsFactor(this.next) && !(this.next.slice(1) in FUNCTIONS) && this.tokens[this.at - 1] !== ")") argument *= this.power();
    if (name === "log" && base !== null) return (Math.log(argument) / Math.log(base)) ** exponent;
    return fn(argument) ** exponent;
  }
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new NotANumber();
  let value = 1;
  for (let k = 2; k <= n; k += 1) value *= k;
  return value;
}

/** Il valore di una formula, con un valore per ogni lettera; null se non è un conto o non è definito. */
export function numericValue(latex: string, values: Values = {}): number | null {
  // Una «e» da sola è il nome di qualcosa (l'eccentricità), non il numero di Nepero.
  if (latex.trim() === "" || latex.trim() === "e") return null;
  try {
    const value = new Reader(tokensOf(latex), values).read();
    return Number.isFinite(value) ? value : null;
  } catch (error) {
    if (error instanceof NotANumber) return null;
    throw error;
  }
}

// ───────────────────────────── le uguaglianze ─────────────────────────────

/** «≈», «⟹», «≤», «;» e simili spezzano una catena; il testo dentro \text{…} non è un conto. */
const BREAKS = /\\approx|\\simeq|\\Rightarrow|\\implies|\\iff|\\Leftrightarrow|\\longrightarrow|\\to(?![a-z])|\\neq?(?![a-z])|\\leq?(?![a-z])|\\geq?(?![a-z])|\\lor|\\land|\\vee|\\wedge|[<>,;&]|\\\\|\\q?quad|\\text\{[^}]*\}/;

const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/** Le coppie di membri vicini di ogni catena a = b = c scritta in una formula. */
export function equalitiesOf(formula: string): (readonly [string, string])[] {
  return plain(formula)
    .split(BREAKS)
    .flatMap((chain) => {
      const sides = chain.split("=").map((side) => side.trim());
      return sides.slice(1).map((side, i) => [sides[i] as string, side] as const);
    });
}

/** Le uguaglianze false tra numeri in una formula: in una catena a = b = c si confronta ogni membro numerico con il successivo. */
export function falseEqualities(formula: string): string[] {
  return equalitiesOf(formula).flatMap(([a, b]) => {
    const [left, right] = [numericValue(a), numericValue(b)];
    return left !== null && right !== null && !close(left, right) ? [`${a} = ${b}`] : [];
  });
}

/** Tutte le formule di un testo con $…$ e $$…$$. */
export const formulasOf = (text: string): string[] => [...text.matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+)\$/g)].map((match) => (match[1] ?? match[2]) as string);

/** Un numero e basta, senza operazioni: «0 = 3» è un'equazione impossibile, non un conto sbagliato. */
const isBareNumber = (side: string): boolean => /^-?\d+(?:\.\d+)?$/.test(side.trim());

/** Le uguaglianze false in un testo. «0 = 3» va bene se il testo dice che è impossibile. */
export function falseIn(text: string): string[] {
  const impossible = /impossibil|fals[oa]|non è vera|assurd|mai vera|nessun/i.test(text);
  return formulasOf(text)
    .flatMap(falseEqualities)
    .filter((equality) => !(impossible && equality.split(" = ").every(isBareNumber)));
}

/** Le uguaglianze false nei passaggi di un esercizio. */
export const falseSteps = (exercise: Exercise): string[] => exercise.steps.flatMap((step) => falseIn(step.text));

// ───────────────────────────── uguaglianze con le lettere ─────────────────────────────

/** Valori di prova «strani», perché due formule diverse non coincidano per caso; n è intero (compare negli esponenti). */
const SAMPLES: readonly Values[] = [
  { x: 1.37, y: 2.21, n: 3, k: 0.83, a: 1.9, b: 0.7, c: 2.3 },
  { x: 0.53, y: 0.29, n: 4, k: 2.17, a: 0.77, b: 1.31, c: 0.59 },
  { x: 2.71, y: 1.13, n: 5, k: 1.57, a: 2.3, b: 1.9, c: 0.3 },
];

/** Le uguaglianze con le lettere che non valgono per ogni valore: dove si trasforma un'espressione sono errori di calcolo. */
export function falseIdentities(text: string): string[] {
  return formulasOf(text)
    .flatMap(equalitiesOf)
    .filter(([a, b]) => {
      const pairs = SAMPLES.map((values) => [numericValue(a, values), numericValue(b, values)] as const);
      return pairs.some(([u, v]) => u !== null && v !== null && !close(u, v));
    })
    .map(([a, b]) => `${a} = ${b}`);
}

/**
 * Le equazioni in x che nessuna delle soluzioni verifica. Non contano le candidate da scartare («x = −2»), né le frasi
 * che dicono di un'equazione che è impossibile o senza soluzioni.
 */
export function equationsWithout(text: string, solutions: readonly number[]): string[] {
  return text
    .split(/(?<=[.;:])\s+|\n+/)
    .filter((sentence) => !/impossibil|fals[oa]|non ha soluzioni|scart|candidat|mai negativ|sempre positiv/i.test(sentence))
    .flatMap(formulasOf)
    .flatMap(equalitiesOf)
    .filter(([a, b]) => /x/.test(a + b) && !(a.trim() === "x" && numericValue(b) !== null))
    .filter(([a, b]) => {
      const pairs = solutions.map((x) => [numericValue(a, { x }), numericValue(b, { x })] as const).filter(([u, v]) => u !== null && v !== null);
      return pairs.length > 0 && !pairs.some(([u, v]) => Math.abs((u as number) - (v as number)) < 1e-7 * Math.max(1, Math.abs(u as number)));
    })
    .map(([a, b]) => `${a} = ${b}`);
}

/** Dove si ricava la x da y = f(x) (funzione inversa): le uguaglianze tra x e y che non valgono sui punti del grafico. */
export function falseOnGraph(text: string): string[] {
  const equalities = formulasOf(text).flatMap(equalitiesOf);
  const formula = equalities.find(([a, b]) => a === "y" && numericValue(b, { x: 1.37 }) !== null)?.[1];
  if (formula === undefined) return [];
  const points = [1.37, 0.53, 2.71, 4.19].flatMap((x) => {
    const y = numericValue(formula, { x });
    return y === null ? [] : [{ x, y }];
  });
  return equalities
    .filter(([a, b]) => /[xy]/.test(a) && /[xy]/.test(b))
    .filter(([a, b]) => points.some((point) => {
      const [u, v] = [numericValue(a, point), numericValue(b, point)];
      return u !== null && v !== null && !close(u, v);
    }))
    .map(([a, b]) => `${a} = ${b}`);
}

/** Tutti i numeri che si leggono in un testo: i membri delle uguaglianze e disuguaglianze, gli estremi, gli elementi di un insieme. */
export function valuesIn(text: string): number[] {
  return formulasOf(text).flatMap((formula) =>
    plain(formula)
      .replace(/\\left|\\right/g, "")
      .split(new RegExp(`${BREAKS.source}|=|\\\\pm|\\\\cup|\\\\in(?![a-z])|\\\\\\{|\\\\\\}|\\\\infty`))
      .flatMap((piece) => {
        const bare = (piece ?? "").trim();
        const value = numericValue(bare) ?? numericValue(bare.replace(/^[([]+|[)\]]+$/g, ""));
        return value === null ? [] : [value];
      }),
  );
}
