// Scrive una risposta come la scriverebbe Andrea con la tastiera (testo semplice, non LaTeX):
// serve ai test dei generatori per provare che la risposta giusta è accettata e che ogni risposta
// sbagliata prevista è riconosciuta con il suo codice.

import type { LimitValue } from "../../src/motore/calculus/limit";
import type { Expr } from "../../src/motore/expr";
import type { SolutionSet } from "../../src/motore/sets";

/** Un'espressione costante in testo semplice: -1/6, e^(-2), sqrt(2)/2, 3pi/4, log_2(3). */
export function plainText(expr: Expr): string {
  const wrapped = (inner: Expr): string => (inner.kind === "num" || inner.kind === "const" || inner.kind === "sym" ? plainText(inner) : `(${plainText(inner)})`);
  switch (expr.kind) {
    case "num": {
      const [top, bottom] = [expr.value.n, expr.value.d];
      return bottom === 1n ? `${top}` : `${top}/${bottom}`;
    }
    case "sym":
      return expr.name;
    case "const":
      return expr.name;
    case "neg":
      return `-${wrapped(expr.arg)}`;
    case "add":
      return expr.terms.map((term, index) => (index === 0 ? plainText(term) : `+(${plainText(term)})`)).join("");
    case "mul":
      return expr.factors.map((factor) => `(${plainText(factor)})`).join("*");
    case "div":
      return `(${plainText(expr.num)})/(${plainText(expr.den)})`;
    case "pow":
      return `${wrapped(expr.base)}^(${plainText(expr.exp)})`;
    case "root":
      return expr.index === 2 ? `sqrt(${plainText(expr.arg)})` : `root(${expr.index}, ${plainText(expr.arg)})`;
    case "abs":
      return `|${plainText(expr.arg)}|`;
    case "fn":
      // Gradi, primi e secondi dopo il numero, come sulla tastiera: 30°, (45π)°.
      if (expr.name === "deg") return `${wrapped(expr.arg)}°`;
      if (expr.name === "arcmin") return `${wrapped(expr.arg)}′`;
      if (expr.name === "arcsec") return `${wrapped(expr.arg)}″`;
      return `${expr.name}(${plainText(expr.arg)})`;
    case "log":
      // log_b(x) come sulla tastiera; senza base è il logaritmo in base 10.
      return expr.base.kind === "num" && expr.base.value.eq(10) ? `log(${plainText(expr.arg)})` : `log_${wrapped(expr.base)}(${plainText(expr.arg)})`;
  }
}

/** Un valore di limite in testo semplice: un numero, «+inf», «-inf», «non esiste». */
export function limitText(value: LimitValue): string {
  switch (value.kind) {
    case "finite":
      return plainText(value.value);
    case "+inf":
      return "+inf";
    case "-inf":
      return "-inf";
    case "none":
      return "non esiste";
  }
}

/**
 * Le soluzioni di un'equazione come le scrive Andrea: «x = 2 ∨ x = -3», «∅», «ℝ».
 * Solo per insiemi fatti di punti isolati (oppure vuoti, oppure tutto ℝ).
 */
export function solutionsText(set: SolutionSet, variable = "x"): string {
  if (set.kind !== "realset") throw new Error("solutionsText: insieme periodico.");
  if (set.pieces.length === 0) return "∅";
  const [first] = set.pieces;
  if (set.pieces.length === 1 && first && first.lower === "-inf" && first.upper === "+inf") return "ℝ";
  return set.pieces
    .map((piece) => {
      if (typeof piece.lower === "string" || !piece.lowerClosed || !piece.upperClosed) throw new Error("solutionsText: non è un punto.");
      return `${variable} = ${plainText(piece.lower)}`;
    })
    .join(" ∨ ");
}

/**
 * Un insieme di numeri reali come lo scrive Andrea con il livello Insiemi: «(-∞; 3] ∪ {5}», «∅», «ℝ».
 * I punti isolati tra graffe, gli estremi in testo semplice (frazioni con la barra, radici con sqrt).
 */
export function setText(set: SolutionSet): string {
  if (set.kind !== "realset") throw new Error("setText: insieme periodico.");
  if (set.pieces.length === 0) return "∅";
  return set.pieces
    .map((piece) => {
      if (piece.lower === "-inf" && piece.upper === "+inf") return "ℝ";
      if (typeof piece.lower !== "string" && piece.lower === piece.upper) return `{${plainText(piece.lower)}}`;
      const lower = piece.lower === "-inf" ? "-∞" : typeof piece.lower === "string" ? "+∞" : plainText(piece.lower);
      const upper = piece.upper === "+inf" ? "+∞" : typeof piece.upper === "string" ? "-∞" : plainText(piece.upper);
      return `${piece.lowerClosed ? "[" : "("}${lower}; ${upper}${piece.upperClosed ? "]" : ")"}`;
    })
    .join(" ∪ ");
}

/**
 * Le soluzioni di un'equazione goniometrica come le scrive Andrea: «x = pi/6 + (2pi)*k ∨ x = 5pi/6 + (2pi)*k»,
 * oppure «∅»; un insieme di punti isolati come solutionsText. Solo per basi fatte di punti.
 */
export function periodicText(set: SolutionSet, variable = "x"): string {
  if (set.kind === "realset") return set.pieces.every((piece) => piece.lowerClosed && piece.upperClosed && piece.lower === piece.upper) ? solutionsText(set, variable) : setText(set);
  if (set.base.pieces.length === 0) return "∅";
  return set.base.pieces
    .map((piece) => {
      if (typeof piece.lower === "string" || typeof piece.upper === "string") throw new Error("periodicText: estremo infinito.");
      const shift = ` + (${plainText(set.period)})*k`;
      if (piece.lowerClosed && piece.upperClosed && plainText(piece.lower) === plainText(piece.upper)) return `${variable} = ${plainText(piece.lower)}${shift}`;
      // Un arco: π/6 + 2kπ < x ≤ 5π/6 + 2kπ.
      return `${plainText(piece.lower)}${shift} ${piece.lowerClosed ? "≤" : "<"} ${variable} ${piece.upperClosed ? "≤" : "<"} ${plainText(piece.upper)}${shift}`;
    })
    .join(" ∨ ");
}
