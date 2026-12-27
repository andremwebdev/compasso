// V1.M15.A08.g1 — Geometria con più figure (risposta: un numero esatto; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A02.g1 e A05.g1 (REGOLE.md, «Come scrivere un composto»): una catena di pezzi
// per ogni forma, percorsa da `compose`. L'idea è sempre la stessa: due figure hanno un elemento in comune (una
// diagonale che è un diametro, un raggio che arriva a un vertice), e da lì passa il conto.
// All'indietro: si scelgono raggi, lati e altezze interi, metà delle volte con una terna pitagorica.
//
// Livello 2: una figura dentro un'altra, un legame solo: quadrato inscritto in una circonferenza, cerchio
//            circoscritto a un rettangolo, triangolo con un lato sul diametro.
// Livello 3: due legami: trapezio in una semicirconferenza (dalle basi), triangolo equilatero con il cerchio
//            inscritto o circoscritto, tangenti da un punto esterno, finestra (rettangolo e semicerchio).
// Livello 4: la forma del TOL: il trapezio dall'altezza (C10), un rettangolo in una semicirconferenza, «quale
//            affermazione è vera» sui rapporti tra lati, aree e volumi di figure inscritte e circoscritte.
// Livello 5: solidi: cono tagliato da un piano, sfera in un cono, cono e cilindro in una sfera.
//
// Errori tipici, con il pezzo in cui nascono:
//   GEO.RAGGIO_DIAMETRO (M11.A06)       il diametro preso per raggio, o il contrario;
//   GEO.PITAGORA_IPOTENUSA (M11.A04)    i quadrati sommati invece che sottratti, o il contrario;
//   ALG.RADICE_SOMMA (M11.A04)          √(a² − b²) = a − b;
//   GEO.LATO_ALTEZZA                    il lato obliquo, o l'apotema del cono, al posto dell'altezza;
//   GEO.FORMULA_SOLIDO (M11.A07, A11)   il diviso 2 o il terzo dimenticati, la circonferenza al posto del cerchio;
//   GEO.SETTORE_ARCO (M11.A07)          l'arco al posto dell'area del semicerchio;
//   GEO.SIMILITUDINE (M11.A05)          aree e volumi scalati come le lunghezze;
//   ALG.COEFFICIENTE_INVERTITO (M11.A05) la proporzione capovolta.
//
// Verifica: con le coordinate dei vertici (area con la formula di Gauss, distanze) e, per i solidi, con le fette:
// una strada in virgola mobile che non usa i conti esatti della catena.

import type { SkillCode } from "../../../codici";
import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type AnswerSpec, type Exercise, type ExerciseDraft, type GeneratorContext, type Level, type SolutionStep } from "../../../esercizi";
import { evaluate } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { tolWrongsOf, type ChainPart, type Composite } from "../../comuni/composti";
import {
  CM, CM2, CM3, close, distance, distanceToLine, isTidyMeasure, lengthLatex, measureExpr, measureLatex, measureNumber, mono, monomialLatex, monomialNumber, perimeter, plain, plus, minus, polygonArea, ratio,
  regularPolygon, rootOf, sliceVolume, solveMeasure, surd, timesPi, withUnit, type Measure, type Monomial, type Point,
} from "../../comuni/figures";
import { piece } from "../../comuni/word-problems";
import { distinctWrong } from "../../comuni/wrong";

const CODE = "V1.M15.A08.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const PYTHAGORAS = "V1.M11.A04";
const SIMILARITY = "V1.M11.A05";
const CIRCLE = "V1.M11.A06";
const AREAS = "V1.M11.A07";
const POLYHEDRA = "V1.M11.A10";
const ROUND = "V1.M11.A11";

const MAX_INTEGER = 20_000;
const MAX_DENOMINATOR = 200;
/** La risposta giusta ha numeri più puliti delle sbagliate: denominatore al più 4 (25 per la sfera nel cono). */
const isClean = (model: Model, answer: Measure): boolean => isTidyMeasure(answer, 2_600, model.form === "sphereInCone" ? 25 : 4);

type Model =
  /** Quadrato inscritto in una circonferenza di raggio r. */
  | { readonly form: "square"; readonly r: number; readonly ask: "area" | "perimeter" }
  /** Rettangolo a × b inscritto in una circonferenza: area del cerchio o lunghezza della circonferenza. */
  | { readonly form: "rectangle"; readonly a: number; readonly b: number; readonly ask: "area" | "length" }
  /** Triangolo con un lato sul diametro 2r e un altro lungo c. */
  | { readonly form: "semiTriangle"; readonly r: number; readonly c: number }
  /** Trapezio isoscele in una semicirconferenza di raggio r, con la base minore 2k. */
  | { readonly form: "trapezoidBases"; readonly r: number; readonly k: number; readonly ask: "area" | "perimeter" }
  /** Triangolo equilatero di lato l: area del cerchio inscritto o circoscritto. */
  | { readonly form: "equilateralCircle"; readonly l: number; readonly inside: boolean }
  /** Triangolo equilatero inscritto in una circonferenza di raggio r, o circoscritto: area del triangolo. */
  | { readonly form: "circleEquilateral"; readonly r: number; readonly inscribed: boolean }
  /** Le due tangenti da un punto a distanza d dal centro di una circonferenza di diametro 2r. */
  | { readonly form: "tangents"; readonly r: number; readonly d: number; readonly ask: "area" | "perimeter" }
  /** Rettangolo largo 2r con sopra un semicerchio, alto in tutto h. */
  | { readonly form: "window"; readonly r: number; readonly h: number }
  /** Il trapezio in una semicirconferenza di raggio r, dall'altezza h (esempio C10). */
  | { readonly form: "trapezoidHeight"; readonly r: number; readonly h: number }
  /** Rettangolo con la base sul diametro 2r e gli altri vertici sulla semicirconferenza; base = m · altezza. */
  | { readonly form: "semiRectangle"; readonly r: number; readonly m: 1 | 4 }
  /** «Quale affermazione è vera»: figure, quale rapporto è giusto, quale errore fa ognuna delle altre. */
  | { readonly form: "claims"; readonly scene: number; readonly truth: number; readonly slips: readonly number[] }
  /** Cono con diametro di base 2r e apotema g, tagliato a p/q dell'altezza dal vertice. */
  | { readonly form: "frustum"; readonly r: number; readonly g: number; readonly p: number; readonly q: number }
  /** Sfera inscritta in un cono di raggio r, altezza h, apotema g. */
  | { readonly form: "sphereInCone"; readonly r: number; readonly h: number; readonly g: number; readonly ask: "volume" | "surface" }
  /** Cono inscritto in una sfera di raggio r, con la base a distanza d dal centro. */
  | { readonly form: "coneInSphere"; readonly r: number; readonly d: number }
  /** Cilindro alto 2d inscritto in una sfera di diametro 2r: il cilindro, o quello che resta della sfera. */
  | { readonly form: "cylinderInSphere"; readonly r: number; readonly d: number; readonly rest: boolean };

type Form = Model["form"];
type Of<F extends Form> = Extract<Model, { form: F }>;

const DM2 = "\\text{dm}^2";
const L = lengthLatex;
const M = measureLatex;
const at = <T>(list: readonly T[], index: number): T => list[index] as T;
const half = (value: Surd): Surd => value.div(2);
const square = (value: Surd): Surd => value.mul(value);
/** Un quadrato dentro un conto: 5^2, ma (2√3)^2. */
const squared = (value: Surd): string => (/^\d+$/.test(L(value)) ? `${L(value)}^2` : `\\left(${L(value)}\\right)^2`);
const positive = (value: Surd): Surd | null => (value.sign() > 0 ? value : null);

// ───────────────────────────── le catene ─────────────────────────────

/** Lo stato comune: i segmenti che passano da un pezzo al successivo, e la risposta appena c'è. */
interface State {
  readonly answer: Measure | null;
  readonly r: Surd;
  readonly d: Surd;
  readonly h: Surd;
  readonly l: Surd;
  readonly v: Measure;
}
const START: State = { answer: null, r: Surd.ZERO, d: Surd.ZERO, h: Surd.ZERO, l: Surd.ZERO, v: plain(0) };
type Part = ChainPart<State>;
type Slips = Part["slips"];

/** Una svista che cambia un segmento; null se con quei numeri il segmento non esiste. */
const slip = (error: ErrorCode, key: "r" | "d" | "h" | "l", value: (s: State) => Surd | null, minor = false): Slips[number] => ({
  error,
  apply: (s) => {
    const found = value(s);
    return found === null || found.sign() <= 0 ? null : { ...s, [key]: found };
  },
  minor,
});
/** Una svista che dà subito la risposta. */
const final = (error: ErrorCode, value: (s: State) => Measure | null, minor = false): Slips[number] => ({
  error,
  apply: (s) => {
    const answer = value(s);
    return answer === null ? null : { ...s, answer };
  },
  minor,
});

/** Il testo dà il diametro: serve il raggio. */
const radiusPiece = (diameter: number, what: string): Part =>
  piece<State>(CIRCLE, (s) => ({ ...s, r: surd(diameter).div(2) }), (_, after) => `**Il raggio.** ${what} è $${diameter}$ cm, quindi $r = \\dfrac{${diameter}}{2} = ${L(after.r)}$ cm.`, [slip("GEO.RAGGIO_DIAMETRO", "r", () => surd(diameter))]);

function squareChain({ r, ask }: Of<"square">): Part[] {
  const area = (s: State): Measure => plain(square(s.l));
  const around = (s: State): Measure => plain(s.l.mul(4));
  return [
    piece<State>(
      CIRCLE,
      (s) => ({ ...s, d: surd(2 * r) }),
      () => `**La diagonale.** Gli angoli del quadrato sono retti, e un angolo retto alla circonferenza insiste su un diametro: la diagonale è lunga $2r = ${2 * r}$ cm.`,
      [slip("GEO.RAGGIO_DIAMETRO", "d", () => surd(r))],
    ),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, l: s.d.div(Surd.sqrt(2)) }),
      (s, after) => `**Il lato.** La diagonale è l'ipotenusa di un triangolo rettangolo con i cateti uguali al lato: $l^2 + l^2 = ${squared(s.d)}$, quindi $l^2 = ${L(half(square(s.d)))}$ e $l = ${L(after.l)}$ cm.`,
      [slip("GEO.PITAGORA_IPOTENUSA", "l", (s) => s.d.mul(Surd.sqrt(2))), slip("ALG.RADICE_SOMMA", "l", (s) => half(s.d))],
    ),
    ask === "area"
      ? piece<State>(AREAS, (s) => ({ ...s, answer: area(s) }), (_, after) => `**L'area.** $l^2 = ${withUnit(after.answer as Measure, CM2)}$.`, [final("GEO.FORMULA_SOLIDO", around, true)])
      : piece<State>(AREAS, (s) => ({ ...s, answer: around(s) }), (s, after) => `**Il perimetro.** $4l = 4 \\cdot ${L(s.l)} = ${withUnit(after.answer as Measure, CM)}$.`, [final("GEO.FORMULA_SOLIDO", area, true)]),
  ];
}

/** L'ultimo pezzo quando si chiede un cerchio: l'area, oppure la lunghezza della circonferenza. */
const discPiece = (ask: "area" | "length"): Part => {
  const area = (s: State): Measure => timesPi(square(s.r));
  const length = (s: State): Measure => timesPi(s.r.mul(2));
  return ask === "area"
    ? piece<State>(AREAS, (s) => ({ ...s, answer: area(s) }), (s, after) => `**Il cerchio.** L'area è $\\pi r^2 = \\pi \\cdot ${squared(s.r)} = ${withUnit(after.answer as Measure, CM2)}$.`, [final("GEO.FORMULA_SOLIDO", length)])
    : piece<State>(AREAS, (s) => ({ ...s, answer: length(s) }), (s, after) => `**Il cerchio.** La circonferenza è lunga $2\\pi r = 2\\pi \\cdot ${L(s.r)} = ${withUnit(after.answer as Measure, CM)}$.`, [final("GEO.FORMULA_SOLIDO", area)]);
};

const rectangleChain = ({ a, b, ask }: Of<"rectangle">): Part[] => [
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, d: Surd.sqrt(a * a + b * b) }),
    (_, after) => `**La diagonale.** Divide il rettangolo in due triangoli rettangoli con cateti $${a}$ e $${b}$: $d = \\sqrt{${a}^2 + ${b}^2} = \\sqrt{${a * a + b * b}}${rootText(surd(a * a + b * b), after.d)}$ cm.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "d", () => rootOf(surd(b * b - a * a))), slip("ALG.RADICE_SOMMA", "d", () => surd(a + b))],
  ),
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, r: half(s.d) }),
    (_, after) => `**Il raggio.** Gli angoli del rettangolo sono retti, quindi la diagonale è un **diametro**: $r = \\dfrac{d}{2} = ${L(after.r)}$ cm.`,
    [slip("GEO.RAGGIO_DIAMETRO", "r", (s) => s.d)],
  ),
  discPiece(ask),
];

const semiTriangleChain = ({ r, c }: Of<"semiTriangle">): Part[] => [
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, d: surd(2 * r) }),
    () => `**L'angolo retto.** Un angolo alla circonferenza che insiste su un diametro è retto: il triangolo è rettangolo e l'ipotenusa è il diametro, $2 \\cdot ${r} = ${2 * r}$ cm.`,
    [slip("GEO.RAGGIO_DIAMETRO", "d", () => (r > c ? surd(r) : null))],
  ),
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, l: rootOf(square(s.d).sub(c * c)) as Surd }),
    (s, after) => `**L'altro cateto.** $\\sqrt{${squared(s.d)} - ${c}^2} = \\sqrt{${L(square(s.d).sub(c * c))}}${rootText(square(s.d).sub(c * c), after.l)}$ cm.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "l", (s) => rootOf(square(s.d).add(c * c))), slip("ALG.RADICE_SOMMA", "l", (s) => s.d.sub(c))],
  ),
  piece<State>(
    AREAS,
    (s) => ({ ...s, answer: plain(s.l.mul(c).div(2)) }),
    (s, after) => `**L'area.** I due cateti sono base e altezza: $\\dfrac{${c} \\cdot ${L(s.l)}}{2} = ${withUnit(after.answer as Measure, CM2)}$.`,
    [final("GEO.LATO_ALTEZZA", (s) => plain(s.d.mul(c).div(2))), final("GEO.FORMULA_SOLIDO", (s) => plain(s.l.mul(c)))],
  ),
];

/** « = 2√3» dopo una radice, se la radice si semplifica. */
const rootText = (radicand: Surd, value: Surd): string => (L(value) === `\\sqrt{${L(radicand)}}` ? "" : ` = ${L(value)}`);

/** Nel trapezio: d è la base maggiore, l metà della minore, h l'altezza. Il lato obliquo, da h e dalla differenza delle basi. */
const legOf = (s: State): Surd | null => rootOf(square(s.h).add(square(half(s.d).sub(s.l))));

/** L'area del trapezio, con le sue due sviste. */
const trapezoidArea: Part = piece<State>(
  AREAS,
  (s) => ({ ...s, answer: plain(s.d.add(s.l.mul(2)).mul(s.h).div(2)) }),
  (s, after) => `**L'area.** $\\dfrac{(${L(s.d)} + ${L(s.l.mul(2))}) \\cdot ${L(s.h)}}{2} = ${withUnit(after.answer as Measure, CM2)}$.`,
  [
    final("GEO.FORMULA_SOLIDO", (s) => plain(s.d.add(s.l.mul(2)).mul(s.h))),
    final("GEO.LATO_ALTEZZA", (s) => {
      const leg = legOf(s);
      return leg === null ? null : plain(s.d.add(s.l.mul(2)).mul(leg).div(2));
    }),
  ],
);
const majorBase = (r: number, slips: Slips): Part => piece<State>(CIRCLE, (s) => ({ ...s, d: surd(2 * r) }), () => `**La base maggiore.** È il diametro: $2 \\cdot ${r} = ${2 * r}$ cm.`, slips);

function trapezoidBasesChain({ r, k, ask }: Of<"trapezoidBases">): Part[] {
  const rest = r * r - k * k;
  return [
    majorBase(r, [slip("GEO.RAGGIO_DIAMETRO", "d", () => (r > 2 * k ? surd(r) : null))]),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, l: surd(k), h: Surd.sqrt(rest) }),
      (_, after) => `**L'altezza.** Il centro $O$ è il punto medio della base maggiore. Da $O$ a un vertice della base minore c'è un raggio, ipotenusa di un triangolo rettangolo con cateti l'altezza e metà della base minore, $${k}$: $h = \\sqrt{${r}^2 - ${k}^2} = \\sqrt{${rest}}${rootText(surd(rest), after.h)}$ cm.`,
      [
        { error: "GEO.PITAGORA_IPOTENUSA", apply: (s) => ({ ...s, l: surd(k), h: Surd.sqrt(r * r + k * k) }) },
        { error: "ALG.RADICE_SOMMA", apply: (s) => ({ ...s, l: surd(k), h: surd(r - k) }) },
      ],
    ),
    ...(ask === "area"
      ? [trapezoidArea]
      : [
          piece<State>(
            PYTHAGORAS,
            (s) => ({ ...s, r: legOf(s) as Surd }),
            (s, after) => `**Il lato obliquo.** È l'ipotenusa di un triangolo rettangolo con cateti l'altezza e la metà della differenza delle basi, $${L(half(s.d).sub(s.l))}$: $\\sqrt{${L(square(s.h))} + ${squared(half(s.d).sub(s.l))}} = \\sqrt{${L(square(after.r))}}${rootText(square(after.r), after.r)}$ cm.`,
          ),
          piece<State>(
            AREAS,
            (s) => ({ ...s, answer: plain(s.d.add(s.l.mul(2)).add(s.r.mul(2))) }),
            (s, after) => `**Il perimetro.** $${L(s.d)} + ${L(s.l.mul(2))} + 2 \\cdot ${L(s.r)} = ${withUnit(after.answer as Measure, CM)}$.`,
            [final("GEO.LATO_ALTEZZA", (s) => plain(s.d.add(s.l.mul(2)).add(s.h.mul(2))))],
          ),
        ]),
  ];
}

function trapezoidHeightChain({ r, h }: Of<"trapezoidHeight">): Part[] {
  const rest = r * r - h * h;
  return [
    majorBase(r, [slip("GEO.RAGGIO_DIAMETRO", "d", () => surd(r))]),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, h: surd(h), l: Surd.sqrt(rest) }),
      (_, after) => `**La base minore.** Il raggio dal centro $O$ a un suo vertice è l'ipotenusa di un triangolo rettangolo con cateti l'altezza e metà della base minore: la metà è $\\sqrt{${r}^2 - ${h}^2} = \\sqrt{${rest}}${rootText(surd(rest), after.l)}$ cm, la base minore $${L(after.l.mul(2))}$ cm.`,
      [
        { error: "GEO.PITAGORA_IPOTENUSA", apply: (s) => ({ ...s, h: surd(h), l: Surd.sqrt(r * r + h * h) }) },
        { error: "ALG.RADICE_SOMMA", apply: (s) => ({ ...s, h: surd(h), l: surd(r - h) }), minor: true },
        // Il raggio obliquo preso come altezza.
        { error: "GEO.LATO_ALTEZZA", apply: (s) => ({ ...s, h: surd(r), l: Surd.sqrt(rest) }), minor: true },
      ],
    ),
    trapezoidArea,
  ];
}

const ROOT3 = Surd.sqrt(3);

const equilateralCircleChain = ({ l, inside }: Of<"equilateralCircle">): Part[] => [
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, h: ROOT3.mul(l).div(2) }),
    (_, after) => `**L'altezza.** Divide la base a metà: $h = \\sqrt{${l}^2 - ${l / 2}^2} = \\sqrt{${(3 * l * l) / 4}} = ${L(after.h)}$ cm.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "h", () => Surd.sqrt((5 * l * l) / 4)), slip("GEO.LATO_ALTEZZA", "h", () => surd(l))],
  ),
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, r: s.h.mul(inside ? 1 : 2).div(3) }),
    (s, after) =>
      `**Il raggio.** I due cerchi hanno lo stesso centro, che divide l'altezza in due parti: quella verso il vertice è il doppio dell'altra. Il raggio del cerchio ${inside ? `inscritto va dal centro alla base, $\\dfrac13 h` : `circoscritto va dal centro al vertice, $\\dfrac23 h`} = ${L(after.r)}$ cm.`,
    // L'altezza presa come diametro.
    [slip("GEO.RAGGIO_DIAMETRO", "r", (s) => half(s.h))],
  ),
  discPiece("area"),
];

const circleEquilateralChain = ({ r, inscribed }: Of<"circleEquilateral">): Part[] => [
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, h: surd(inscribed ? Rational.of(3 * r, 2) : 3 * r) }),
    (_, after) =>
      inscribed
        ? `**L'altezza.** Il centro divide l'altezza in due parti, quella verso il vertice doppia dell'altra. Verso il vertice c'è il raggio, $${r}$ cm, verso la base la metà: $h = ${r} + ${L(Rational.of(r, 2))} = ${L(after.h)}$ cm.`
        : `**L'altezza.** Il centro divide l'altezza in due parti, quella verso il vertice doppia dell'altra. Verso la base c'è il raggio, $${r}$ cm, verso il vertice il doppio: $h = ${r} + ${2 * r} = ${L(after.h)}$ cm.`,
    // L'altezza presa come diametro.
    [slip("GEO.RAGGIO_DIAMETRO", "h", () => surd(2 * r))],
  ),
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, l: s.h.mul(2).div(ROOT3) }),
    (s, after) => `**Il lato.** L'altezza divide la base a metà: $l^2 - \\left(\\dfrac{l}{2}\\right)^2 = h^2$, cioè $\\dfrac34 l^2 = ${L(square(s.h))}$, quindi $l^2 = ${L(square(after.l))}$ e $l = ${L(after.l)}$ cm.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "l", (s) => s.h.mul(2).div(Surd.sqrt(5))), slip("ALG.RADICE_SOMMA", "l", (s) => s.h.mul(2))],
  ),
  piece<State>(
    AREAS,
    (s) => ({ ...s, answer: plain(s.l.mul(s.h).div(2)) }),
    (s, after) => `**L'area.** $\\dfrac{l \\cdot h}{2} = \\dfrac12 \\cdot ${L(s.l)} \\cdot ${L(s.h)} = ${withUnit(after.answer as Measure, CM2)}$.`,
    [final("GEO.LATO_ALTEZZA", (s) => plain(half(square(s.l)))), final("GEO.FORMULA_SOLIDO", (s) => plain(s.l.mul(s.h)))],
  ),
];

const tangentsChain = ({ r, d, ask }: Of<"tangents">): Part[] => [
  radiusPiece(2 * r, "Il diametro"),
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, l: rootOf(surd(d * d).sub(square(s.r))) ?? surd(-1) }),
    (s, after) => `**Il segmento di tangente.** Il raggio $OA$ è perpendicolare alla tangente: nel triangolo $OAP$, rettangolo in $A$, l'ipotenusa è $\\overline{OP} = ${d}$. Quindi $\\overline{PA} = \\sqrt{${d}^2 - ${squared(s.r)}} = \\sqrt{${L(square(after.l))}}${rootText(square(after.l), after.l)}$ cm, e $\\overline{PB}$ è uguale.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "l", (s) => rootOf(surd(d * d).add(square(s.r)))), slip("ALG.RADICE_SOMMA", "l", (s) => surd(d).sub(s.r))],
  ),
  ask === "area"
    ? piece<State>(
        AREAS,
        (s) => ({ ...s, answer: plain(s.r.mul(s.l)) }),
        (s, after) => `**L'area.** Il quadrilatero è fatto di due triangoli rettangoli uguali, $OAP$ e $OBP$: $2 \\cdot \\dfrac{${L(s.r)} \\cdot ${L(s.l)}}{2} = ${withUnit(after.answer as Measure, CM2)}$.`,
        [final("GEO.LATO_ALTEZZA", (s) => plain(s.r.mul(d))), final("GEO.FORMULA_SOLIDO", (s) => plain(half(s.r.mul(s.l))))],
      )
    : piece<State>(
        AREAS,
        (s) => ({ ...s, answer: plain(s.r.add(s.l).mul(2)) }),
        (s, after) => `**Il perimetro.** Due raggi e due segmenti di tangente: $2 \\cdot ${L(s.r)} + 2 \\cdot ${L(s.l)} = ${withUnit(after.answer as Measure, CM)}$.`,
        [final("GEO.FORMULA_SOLIDO", (s) => plain(s.r.mul(s.l)))],
      ),
];

const windowChain = ({ r, h }: Of<"window">): Part[] => [
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, r: surd(r) }),
    () => `**Il raggio.** La base del rettangolo è il diametro del semicerchio: $r = \\dfrac{${2 * r}}{2} = ${r}$ dm.`,
    [slip("GEO.RAGGIO_DIAMETRO", "r", () => surd(2 * r))],
  ),
  piece<State>(
    AREAS,
    (s) => ({ ...s, v: plain(surd(h).sub(s.r).mul(2 * r)) }),
    (s, after) => `**Il rettangolo.** Il semicerchio è alto quanto il raggio, quindi il rettangolo è alto $${h} - ${L(s.r)} = ${L(surd(h).sub(s.r))}$ dm. Area: $${2 * r} \\cdot ${L(surd(h).sub(s.r))} = ${withUnit(after.v, DM2)}$.`,
  ),
  piece<State>(
    AREAS,
    (s) => ({ ...s, answer: plus(s.v, timesPi(half(square(s.r)))) }),
    (s, after) => `**Il semicerchio.** È metà cerchio: $\\dfrac{\\pi r^2}{2} = ${withUnit(timesPi(half(square(s.r))), DM2)}$. In tutto $${withUnit(after.answer as Measure, DM2)}$.`,
    [final("GEO.FORMULA_SOLIDO", (s) => plus(s.v, timesPi(square(s.r)))), final("GEO.SETTORE_ARCO", (s) => plus(s.v, timesPi(s.r)))],
  ),
];

function semiRectangleChain({ r, m }: Of<"semiRectangle">): Part[] {
  // Base m·h: la metà è (m/2)·h, e il quadrato dell'ipotenusa vale h²·(1 + m²/4).
  const factor = Rational.of(4 + m * m, 4);
  const [side, halfBase, product] = m === 1 ? ["il lato del quadrato", "\\dfrac{x}{2}", "x^2"] : ["l'altezza del rettangolo", "2x", "4x \\cdot x = 4x^2"];
  return [
    radiusPiece(2 * r, "Il diametro"),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, h: s.r.div(Surd.sqrt(factor)) }),
      (s, after) =>
        `**Il triangolo giusto.** Chiamo $x$ ${side}. Il centro è il punto medio della base; il raggio che arriva a un vertice in alto è l'ipotenusa di un triangolo rettangolo con cateti $x$ e metà della base, $${halfBase}$: $x^2 + ${m === 1 ? "\\dfrac{x^2}{4}" : "4x^2"} = ${squared(s.r)}$, cioè $${m === 1 ? "\\dfrac54" : "5"}x^2 = ${L(square(s.r))}$ e $x^2 = ${L(square(after.h))}$.`,
      [
        // Il raggio preso come cateto, la base (o l'altezza) come ipotenusa: i quadrati si sottraggono.
        slip("GEO.PITAGORA_IPOTENUSA", "h", (s) => s.r.div(Surd.sqrt(Rational.of(Math.abs(4 - m * m), 4)))),
        // Il raggio obliquo preso come altezza.
        slip("GEO.LATO_ALTEZZA", "h", (s) => s.r),
        slip("ALG.RADICE_SOMMA", "h", (s) => s.r.div(Rational.of(2 + m, 2))),
      ],
    ),
    piece<State>(
      AREAS,
      (s) => ({ ...s, answer: plain(square(s.h).mul(m)) }),
      (_, after) => `**L'area.** $${product} = ${withUnit(after.answer as Measure, CM2)}$.`,
      [{ ...final("GEO.FORMULA_SOLIDO", (s) => plain(square(s.h).mul(m).div(2))), minor: true, note: "L'altezza moltiplicata per **metà** della base è l'area di mezza figura: per l'area intera serve tutta la base." }],
    ),
  ];
}

const coneVolume = (r: Surd, h: Surd): Measure => timesPi(square(r).mul(h).div(3));

const frustumChain = ({ r, g, p, q }: Of<"frustum">): Part[] => {
  const k = Rational.of(p, q);
  const scaled = (s: State, power: number): Measure => ({ plain: s.v.plain, pi: s.v.pi.mul(Rational.ONE.sub(k.pow(power))) });
  const small = (n: number): string => (n === 1 ? L(k) : `\\left(${L(k)}\\right)^{${n}}`);
  return [
    radiusPiece(2 * r, "Il diametro di base"),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, h: rootOf(surd(g * g).sub(square(s.r))) ?? surd(-1) }),
      (s, after) => `**L'altezza del cono.** L'apotema è l'ipotenusa: $h = \\sqrt{${g}^2 - ${squared(s.r)}} = ${L(after.h)}$ cm.`,
      [slip("GEO.PITAGORA_IPOTENUSA", "h", (s) => rootOf(surd(g * g).add(square(s.r)))), slip("GEO.LATO_ALTEZZA", "h", () => surd(g))],
    ),
    piece<State>(
      ROUND,
      (s) => ({ ...s, v: coneVolume(s.r, s.h) }),
      (s, after) => `**Il cono intero.** $V = \\dfrac13 \\pi \\cdot ${squared(s.r)} \\cdot ${L(s.h)} = ${withUnit(after.v, CM3)}$.`,
      [{ error: "GEO.FORMULA_SOLIDO", apply: (s) => ({ ...s, v: timesPi(square(s.r).mul(s.h)) }) }],
    ),
    piece<State>(
      SIMILARITY,
      (s) => ({ ...s, answer: scaled(s, 3) }),
      (s, after) =>
        `**Il cono piccolo.** Il piano taglia via un cono simile a quello intero, con rapporto $${L(k)}$ tra le lunghezze: il suo volume è $${small(3)} = ${L(k.pow(3))}$ di quello intero. Resta $1 - ${L(k.pow(3))} = ${L(Rational.ONE.sub(k.pow(3)))}$ del volume: $${L(Rational.ONE.sub(k.pow(3)))} \\cdot ${M(s.v)} = ${withUnit(after.answer as Measure, CM3)}$.`,
      [final("GEO.SIMILITUDINE", (s) => scaled(s, 1)), final("GEO.SIMILITUDINE", (s) => scaled(s, 2))],
    ),
  ];
};

const sphereVolume = (r: Surd): Measure => timesPi(square(r).mul(r).mul(4).div(3));

const sphereInConeChain = ({ r, h, ask }: Of<"sphereInCone">): Part[] => {
  /** Il raggio della sfera da x/(h − a·x) = top/bottom. */
  const from = (top: Surd, bottom: Surd, a = 1): Surd => top.mul(h).div(bottom.add(top.mul(a)));
  return [
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, l: Surd.sqrt(r * r + h * h) }),
      (_, after) => `**L'apotema del cono.** $g = \\sqrt{${r}^2 + ${h}^2} = ${L(after.l)}$ cm.`,
      [slip("GEO.PITAGORA_IPOTENUSA", "l", () => rootOf(surd(Math.abs(h * h - r * r)))), slip("ALG.RADICE_SOMMA", "l", () => surd(r + h))],
    ),
    piece<State>(
      SIMILARITY,
      (s) => ({ ...s, r: from(surd(r), s.l) }),
      (s, after) =>
        `**La similitudine.** Taglia con un piano che contiene l'asse. Il raggio $x$ della sfera è perpendicolare all'apotema nel punto di contatto: il triangolo rettangolo con ipotenusa $${h} - x$ (dal centro al vertice) e cateto $x$ è simile a quello con ipotenusa $${L(s.l)}$ e cateto $${r}$. Quindi $\\dfrac{x}{${h} - x} = \\dfrac{${r}}{${L(s.l)}}$, cioè $${L(s.l.add(r))}\\,x = ${r * h}$ e $x = ${L(after.r)}$ cm.`,
      [
        slip("GEO.LATO_ALTEZZA", "r", () => from(surd(r), surd(h))),
        slip("ALG.COEFFICIENTE_INVERTITO", "r", (s) => from(s.l, surd(r))),
        // Il centro messo a distanza 2x dalla base.
        slip("GEO.RAGGIO_DIAMETRO", "r", (s) => from(surd(r), s.l, 2)),
      ],
    ),
    ask === "volume"
      ? piece<State>(ROUND, (s) => ({ ...s, answer: sphereVolume(s.r) }), (s, after) => `**La sfera.** $V = \\dfrac43 \\pi x^3 = \\dfrac43 \\pi \\cdot ${cubed(s.r)} = ${withUnit(after.answer as Measure, CM3)}$.`, [
          final("GEO.FORMULA_SOLIDO", (s) => timesPi(square(s.r).mul(s.r).mul(4))),
          final("GEO.FORMULA_SOLIDO", (s) => timesPi(square(s.r).mul(4)), true),
        ])
      : piece<State>(ROUND, (s) => ({ ...s, answer: timesPi(square(s.r).mul(4)) }), (s, after) => `**La sfera.** La superficie è $4\\pi x^2 = 4\\pi \\cdot ${squared(s.r)} = ${withUnit(after.answer as Measure, CM2)}$.`, [
          final("GEO.FORMULA_SOLIDO", (s) => timesPi(square(s.r))),
          final("GEO.FORMULA_SOLIDO", (s) => sphereVolume(s.r), true),
        ]),
  ];
};
const cubed = (value: Surd): string => squared(value).replace(/2$/, "3");

const coneInSphereChain = ({ r, d }: Of<"coneInSphere">): Part[] => [
  piece<State>(
    CIRCLE,
    (s) => ({ ...s, h: surd(r + d) }),
    () => `**L'altezza del cono.** Dal vertice al centro della sfera c'è un raggio, dal centro alla base altri $${d}$ cm: $h = ${r} + ${d} = ${r + d}$ cm.`,
    // L'altezza presa come diametro.
    [slip("GEO.RAGGIO_DIAMETRO", "h", () => surd(2 * r))],
  ),
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, r: Surd.sqrt(r * r - d * d) }),
    (_, after) => `**Il raggio di base.** Un punto del bordo della base dista $${r}$ cm dal centro della sfera: è l'ipotenusa di un triangolo rettangolo con un cateto di $${d}$ cm. L'altro è il raggio di base, $\\sqrt{${r}^2 - ${d}^2} = \\sqrt{${r * r - d * d}}${rootText(surd(r * r - d * d), after.r)}$ cm.`,
    [slip("GEO.PITAGORA_IPOTENUSA", "r", () => Surd.sqrt(r * r + d * d)), slip("ALG.RADICE_SOMMA", "r", () => surd(r - d))],
  ),
  piece<State>(
    ROUND,
    (s) => ({ ...s, answer: coneVolume(s.r, s.h) }),
    (s, after) => `**Il volume.** $V = \\dfrac13 \\pi \\cdot ${squared(s.r)} \\cdot ${L(s.h)} = \\dfrac13 \\pi \\cdot ${L(square(s.r))} \\cdot ${L(s.h)} = ${withUnit(after.answer as Measure, CM3)}$.`,
    [
      final("GEO.FORMULA_SOLIDO", (s) => timesPi(square(s.r).mul(s.h))),
      final("GEO.LATO_ALTEZZA", (s) => {
        const apothem = rootOf(square(s.r).add(square(s.h)));
        return apothem === null ? null : coneVolume(s.r, apothem);
      }),
    ],
  ),
];

const cylinderInSphereChain = ({ r, d, rest }: Of<"cylinderInSphere">): Part[] => {
  const cylinder = (s: State, divisor = 1): Measure => timesPi(square(s.l).mul(2 * d).div(divisor));
  return [
    radiusPiece(2 * r, "Il diametro della sfera"),
    piece<State>(
      PYTHAGORAS,
      (s) => ({ ...s, l: rootOf(square(s.r).sub(d * d)) as Surd }),
      (s, after) => `**Il raggio di base.** Il centro della sfera è a metà dell'altezza del cilindro, a $${d}$ cm da ogni base. Il raggio della sfera che arriva al bordo di una base è un'ipotenusa: il raggio di base è $\\sqrt{${squared(s.r)} - ${d}^2} = \\sqrt{${L(square(after.l))}}${rootText(square(after.l), after.l)}$ cm.`,
      [slip("GEO.PITAGORA_IPOTENUSA", "l", (s) => rootOf(square(s.r).add(d * d))), slip("ALG.RADICE_SOMMA", "l", (s) => positive(s.r.sub(d)))],
    ),
    piece<State>(
      ROUND,
      (s) => ({ ...s, v: cylinder(s), answer: rest ? null : cylinder(s) }),
      (s, after) => `**Il cilindro.** $\\pi \\cdot ${squared(s.l)} \\cdot ${2 * d} = \\pi \\cdot ${L(square(s.l))} \\cdot ${2 * d} = ${withUnit(after.v, CM3)}$.`,
      // Il terzo del cono.
      [{ error: "GEO.FORMULA_SOLIDO", apply: (s) => ({ ...s, v: cylinder(s, 3), answer: rest ? null : cylinder(s, 3) }) }],
    ),
    ...(rest
      ? [
          piece<State>(
            ROUND,
            (s) => ({ ...s, answer: minus(sphereVolume(s.r), s.v) }),
            (s, after) => `**La differenza.** La sfera ha volume $\\dfrac43 \\pi \\cdot ${cubed(s.r)} = ${withUnit(sphereVolume(s.r), CM3)}$. Fuori dal cilindro resta $${M(sphereVolume(s.r))} - ${M(s.v)} = ${withUnit(after.answer as Measure, CM3)}$.`,
            [final("GEO.FORMULA_SOLIDO", (s) => minus(timesPi(square(s.r).mul(s.r).mul(4)), s.v))],
          ),
        ]
      : []),
  ];
};

// ───────────────────────────── «quale affermazione è vera» ─────────────────────────────

/** Il valore giusto di un rapporto e i valori di chi sbaglia, ognuno rifatto con il suo errore. */
interface Claim {
  /** «il rapporto tra il lato dell'esagono e quello del quadrato». */
  readonly what: string;
  readonly skill: SkillCode;
  /** Il conto, prima del valore: «Il lato dell'esagono è $r$, …». */
  readonly why: string;
  readonly value: Monomial;
  readonly slips: readonly { readonly error: ErrorCode; readonly value: Monomial }[];
}

/** Una scena: figure costruite su una sola lunghezza, e cinque rapporti che non dipendono da quella lunghezza. */
interface Scene {
  readonly intro: string;
  readonly setup: string;
  readonly claims: readonly Claim[];
}

const R2 = Surd.sqrt(2);
const Q = (n: number, d: number): Surd => surd(Rational.of(n, d));
const err = (error: ErrorCode, value: Monomial): Claim["slips"][number] => ({ error, value });

/** Lati e aree dei poligoni inscritti nella circonferenza di raggio 1; ogni svista cambia un dato solo. */
const hexArea = (apothem: Surd, divisor = 2): Monomial => mono(apothem.mul(6).div(divisor));
const HEX_APOTHEM = half(ROOT3);
const squareSide = (diagonal: number): Surd => surd(diagonal).div(R2);
const triSide = (height: Surd): Surd => height.mul(2).div(ROOT3);
const TRI_HEIGHT = Q(3, 2);
const disc = (r: Surd): Monomial => mono(square(r), 1);
const ball = (r: Surd, factor = Rational.of(4, 3)): Monomial => mono(square(r).mul(r).mul(factor), 1);
const skin = (r: Surd, factor = 4): Monomial => mono(square(r).mul(factor), 1);

const SCENES: readonly Scene[] = [
  {
    intro: "Un quadrato e un esagono regolare sono inscritti nella stessa circonferenza.",
    setup: "**Le misure.** Prendo il raggio uguale a $1$: i rapporti non dipendono dalla sua lunghezza. La diagonale del quadrato è il diametro, $2$, quindi il lato è $\\sqrt2$; l'esagono è fatto di sei triangoli equilateri, quindi il lato è $1$ e l'apotema $\\dfrac{\\sqrt3}{2}$.",
    claims: [
      {
        what: "il rapporto tra il lato dell'esagono e quello del quadrato",
        skill: PYTHAGORAS,
        why: "$1$ contro $\\sqrt2$",
        value: ratio(mono(1), mono(squareSide(2))),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(1), mono(squareSide(1)))), err("GEO.PITAGORA_IPOTENUSA", ratio(mono(1), mono(R2.mul(2))))],
      },
      {
        what: "il rapporto tra il perimetro dell'esagono e quello del quadrato",
        skill: PYTHAGORAS,
        why: "$6$ contro $4\\sqrt2$",
        value: ratio(mono(6), mono(squareSide(2).mul(4))),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(6), mono(squareSide(1).mul(4)))), err("ALG.RADICE_SOMMA", ratio(mono(6), mono(4)))],
      },
      {
        what: "il rapporto tra l'area dell'esagono e quella del quadrato",
        skill: AREAS,
        why: "$\\dfrac{6 \\cdot \\frac{\\sqrt3}{2}}{2} = \\dfrac{3\\sqrt3}{2}$ contro $(\\sqrt2)^2 = 2$",
        value: ratio(hexArea(HEX_APOTHEM), mono(2)),
        slips: [err("GEO.LATO_ALTEZZA", ratio(hexArea(Surd.ONE), mono(2))), err("GEO.FORMULA_SOLIDO", ratio(hexArea(HEX_APOTHEM, 1), mono(2)))],
      },
      {
        what: "il rapporto tra l'area del quadrato e quella del cerchio",
        skill: CIRCLE,
        why: "$2$ contro $\\pi$",
        value: ratio(mono(2), disc(Surd.ONE)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(Q(1, 2)), disc(Surd.ONE))), err("ALG.RADICE_SOMMA", ratio(mono(1), disc(Surd.ONE)))],
      },
      {
        what: "il rapporto tra l'area dell'esagono e quella del cerchio",
        skill: AREAS,
        why: "$\\dfrac{3\\sqrt3}{2}$ contro $\\pi$",
        value: ratio(hexArea(HEX_APOTHEM), disc(Surd.ONE)),
        slips: [err("GEO.LATO_ALTEZZA", ratio(hexArea(Surd.ONE), disc(Surd.ONE))), err("GEO.FORMULA_SOLIDO", ratio(hexArea(HEX_APOTHEM, 1), disc(Surd.ONE)))],
      },
    ],
  },
  {
    intro: "Un triangolo equilatero e un esagono regolare sono inscritti nella stessa circonferenza.",
    setup: "**Le misure.** Prendo il raggio uguale a $1$: i rapporti non dipendono dalla sua lunghezza. L'altezza del triangolo è $\\dfrac32$ del raggio, quindi il lato è $\\dfrac{2}{\\sqrt3} \\cdot \\dfrac32 = \\sqrt3$; il lato dell'esagono è $1$ e l'apotema $\\dfrac{\\sqrt3}{2}$.",
    claims: [
      {
        what: "il rapporto tra il lato del triangolo e quello dell'esagono",
        skill: PYTHAGORAS,
        why: "$\\sqrt3$ contro $1$",
        value: mono(triSide(TRI_HEIGHT)),
        slips: [err("ALG.RADICE_SOMMA", mono(TRI_HEIGHT.mul(2))), err("GEO.LATO_ALTEZZA", mono(TRI_HEIGHT))],
      },
      {
        what: "il rapporto tra il perimetro del triangolo e quello dell'esagono",
        skill: CIRCLE,
        why: "$3\\sqrt3$ contro $6$",
        value: ratio(mono(triSide(TRI_HEIGHT).mul(3)), mono(6)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(triSide(surd(2)).mul(3)), mono(6))), err("ALG.RADICE_SOMMA", ratio(mono(TRI_HEIGHT.mul(6)), mono(6)))],
      },
      {
        what: "il rapporto tra l'area dell'esagono e quella del triangolo",
        skill: AREAS,
        why: "$\\dfrac{3\\sqrt3}{2}$ contro $\\dfrac12 \\cdot \\sqrt3 \\cdot \\dfrac32 = \\dfrac{3\\sqrt3}{4}$",
        value: ratio(hexArea(HEX_APOTHEM), mono(triSide(TRI_HEIGHT).mul(TRI_HEIGHT).div(2))),
        slips: [
          err("GEO.LATO_ALTEZZA", ratio(hexArea(HEX_APOTHEM), mono(half(square(triSide(TRI_HEIGHT)))))),
          err("GEO.FORMULA_SOLIDO", ratio(hexArea(HEX_APOTHEM, 1), mono(triSide(TRI_HEIGHT).mul(TRI_HEIGHT).div(2)))),
        ],
      },
      {
        what: "il rapporto tra l'area del triangolo e quella del cerchio",
        skill: AREAS,
        why: "$\\dfrac{3\\sqrt3}{4}$ contro $\\pi$",
        value: ratio(mono(triSide(TRI_HEIGHT).mul(TRI_HEIGHT).div(2)), disc(Surd.ONE)),
        slips: [
          err("GEO.FORMULA_SOLIDO", ratio(mono(triSide(TRI_HEIGHT).mul(TRI_HEIGHT)), disc(Surd.ONE))),
          err("GEO.LATO_ALTEZZA", ratio(mono(half(square(triSide(TRI_HEIGHT)))), disc(Surd.ONE))),
        ],
      },
      {
        what: "il rapporto tra l'apotema dell'esagono e il raggio",
        skill: PYTHAGORAS,
        why: "$\\sqrt{1 - \\dfrac14}$ contro $1$",
        value: mono(HEX_APOTHEM),
        slips: [err("GEO.PITAGORA_IPOTENUSA", mono(Surd.sqrt(Rational.of(5, 4)))), err("ALG.RADICE_SOMMA", mono(Q(1, 2)))],
      },
    ],
  },
  {
    intro: "Di un quadrato si disegnano il cerchio inscritto e quello circoscritto.",
    setup: "**Le misure.** Prendo il lato del quadrato uguale a $2$: i rapporti non dipendono dalla sua lunghezza. Il cerchio inscritto ha per diametro il lato, quindi raggio $1$; quello circoscritto ha per diametro la diagonale, $2\\sqrt2$, quindi raggio $\\sqrt2$.",
    claims: [
      {
        what: "il rapporto tra il raggio del cerchio circoscritto e quello del cerchio inscritto",
        skill: CIRCLE,
        why: "$\\sqrt2$ contro $1$",
        value: mono(R2),
        slips: [err("GEO.RAGGIO_DIAMETRO", mono(R2.mul(2))), err("ALG.RADICE_SOMMA", mono(2))],
      },
      {
        what: "il rapporto tra le lunghezze della circonferenza circoscritta e di quella inscritta",
        skill: SIMILARITY,
        why: "$2\\sqrt2\\,\\pi$ contro $2\\pi$: le lunghezze stanno come i raggi",
        value: mono(R2),
        slips: [err("GEO.SIMILITUDINE", mono(square(R2)))],
      },
      {
        what: "il rapporto tra l'area del cerchio circoscritto e quella del cerchio inscritto",
        skill: SIMILARITY,
        why: "$2\\pi$ contro $\\pi$: le aree stanno come i quadrati dei raggi",
        value: ratio(disc(R2), disc(Surd.ONE)),
        slips: [err("GEO.SIMILITUDINE", mono(R2)), err("GEO.SIMILITUDINE", mono(R2.mul(2)))],
      },
      {
        what: "il rapporto tra l'area del quadrato e quella del cerchio inscritto",
        skill: CIRCLE,
        why: "$4$ contro $\\pi$",
        value: ratio(mono(4), disc(Surd.ONE)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(4), disc(surd(2))))],
      },
      {
        what: "il rapporto tra l'area del cerchio circoscritto e quella del quadrato",
        skill: CIRCLE,
        why: "$2\\pi$ contro $4$",
        value: ratio(disc(R2), mono(4)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(disc(R2.mul(2)), mono(4))), err("ALG.RADICE_SOMMA", ratio(disc(surd(2)), mono(4)))],
      },
    ],
  },
  {
    intro: "Di un cubo si considerano la sfera inscritta (che tocca le sei facce) e quella circoscritta (che passa per gli otto vertici).",
    setup: "**Le misure.** Prendo lo spigolo uguale a $2$: i rapporti non dipendono dalla sua lunghezza. La sfera inscritta ha per diametro lo spigolo, quindi raggio $1$; quella circoscritta ha per diametro la diagonale del cubo, $\\sqrt{2^2 + 2^2 + 2^2} = 2\\sqrt3$, quindi raggio $\\sqrt3$.",
    claims: [
      {
        what: "il rapporto tra il raggio della sfera circoscritta e quello della sfera inscritta",
        skill: POLYHEDRA,
        why: "$\\sqrt3$ contro $1$",
        value: mono(ROOT3),
        slips: [err("GEO.RAGGIO_DIAMETRO", mono(ROOT3.mul(2))), err("ALG.RADICE_SOMMA", mono(3))],
      },
      {
        what: "il rapporto tra la superficie della sfera circoscritta e quella della sfera inscritta",
        skill: SIMILARITY,
        why: "$4\\pi \\cdot 3$ contro $4\\pi$: le aree stanno come i quadrati dei raggi",
        value: ratio(skin(ROOT3), skin(Surd.ONE)),
        slips: [err("GEO.SIMILITUDINE", mono(ROOT3)), err("GEO.SIMILITUDINE", mono(square(ROOT3).mul(ROOT3)))],
      },
      {
        what: "il rapporto tra il volume della sfera circoscritta e quello della sfera inscritta",
        skill: SIMILARITY,
        why: "$(\\sqrt3)^3$ contro $1$: i volumi stanno come i cubi dei raggi",
        value: ratio(ball(ROOT3), ball(Surd.ONE)),
        slips: [err("GEO.SIMILITUDINE", mono(ROOT3)), err("GEO.SIMILITUDINE", mono(3))],
      },
      {
        what: "il rapporto tra il volume della sfera inscritta e quello del cubo",
        skill: ROUND,
        why: "$\\dfrac43\\pi$ contro $2^3 = 8$",
        value: ratio(ball(Surd.ONE), mono(8)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(ball(surd(2)), mono(8))), err("GEO.FORMULA_SOLIDO", ratio(ball(Surd.ONE, Rational.of(4, 1)), mono(8)))],
      },
      {
        what: "il rapporto tra la superficie del cubo e quella della sfera inscritta",
        skill: ROUND,
        why: "$6 \\cdot 4 = 24$ contro $4\\pi$",
        value: ratio(mono(24), skin(Surd.ONE)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(24), skin(surd(2)))), err("GEO.FORMULA_SOLIDO", ratio(mono(24), skin(Surd.ONE, 1)))],
      },
    ],
  },
  {
    intro: "Una sfera è inscritta in un cilindro: tocca le due basi e la superficie laterale. Un cono ha la stessa base e la stessa altezza del cilindro.",
    setup: "**Le misure.** Prendo il raggio della sfera uguale a $1$: i rapporti non dipendono dalla sua lunghezza. Cilindro e cono hanno raggio di base $1$ e altezza $2$, il diametro della sfera; l'apotema del cono è $\\sqrt{1^2 + 2^2} = \\sqrt5$.",
    claims: [
      {
        what: "il rapporto tra il volume della sfera e quello del cilindro",
        skill: ROUND,
        why: "$\\dfrac43\\pi$ contro $2\\pi$",
        value: ratio(ball(Surd.ONE), mono(2, 1)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(ball(Surd.ONE), mono(1, 1))), err("GEO.FORMULA_SOLIDO", ratio(ball(Surd.ONE, Rational.of(1, 1)), mono(2, 1)))],
      },
      {
        what: "il rapporto tra il volume del cono e quello della sfera",
        skill: ROUND,
        why: "$\\dfrac23\\pi$ contro $\\dfrac43\\pi$",
        value: ratio(mono(Q(2, 3), 1), ball(Surd.ONE)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(mono(Q(1, 3), 1), ball(Surd.ONE))), err("GEO.FORMULA_SOLIDO", ratio(mono(2, 1), ball(Surd.ONE)))],
      },
      {
        what: "il rapporto tra il volume del cono e quello del cilindro",
        skill: ROUND,
        why: "$\\dfrac23\\pi$ contro $2\\pi$",
        value: ratio(mono(Q(2, 3), 1), mono(2, 1)),
        slips: [err("GEO.FORMULA_SOLIDO", ratio(mono(1, 1), mono(2, 1)))],
      },
      {
        what: "il rapporto tra la superficie della sfera e quella laterale del cilindro",
        skill: ROUND,
        why: "$4\\pi$ contro $2\\pi \\cdot 1 \\cdot 2 = 4\\pi$",
        value: ratio(skin(Surd.ONE), mono(4, 1)),
        slips: [err("GEO.RAGGIO_DIAMETRO", ratio(skin(Surd.ONE), mono(2, 1))), err("GEO.FORMULA_SOLIDO", ratio(skin(Surd.ONE, 1), mono(4, 1)))],
      },
      {
        what: "il rapporto tra la superficie laterale del cono e l'area della sua base",
        skill: PYTHAGORAS,
        why: "$\\pi \\cdot 1 \\cdot \\sqrt5$ contro $\\pi$",
        value: ratio(mono(Surd.sqrt(5), 1), disc(Surd.ONE)),
        slips: [err("GEO.PITAGORA_IPOTENUSA", ratio(mono(ROOT3, 1), disc(Surd.ONE))), err("GEO.LATO_ALTEZZA", ratio(mono(2, 1), disc(Surd.ONE)))],
      },
    ],
  },
];

/** I cinque valori mostrati: quello giusto per l'affermazione vera, quello della svista scelta per le altre. */
const shownClaims = ({ scene, truth, slips }: Of<"claims">): readonly { readonly claim: Claim; readonly value: Monomial; readonly error: ErrorCode | null }[] =>
  at(SCENES, scene).claims.map((claim, index) => {
    const wrong = at(claim.slips, at(slips, index) % claim.slips.length);
    return index === truth ? { claim, value: claim.value, error: null } : { claim, value: wrong.value, error: wrong.error };
  });
const claimText = (what: string, value: Monomial): string => `${what} è $${monomialLatex(value)}$`;

/**
 * Le affermazioni non sono una catena: ognuna è un conto a parte, con la sua svista. `part` e `step` si ricavano
 * comunque dalla costruzione: il passaggio dell'affermazione numero k è il k + 1 (il primo sono le misure).
 */
function claimsDraft(model: Of<"claims">): { readonly answer: AnswerSpec; readonly steps: readonly SolutionStep[] } | null {
  const scene = at(SCENES, model.scene);
  const shown = shownClaims(model);
  const right = shown.find(({ error }) => error === null);
  if (!right) return null;
  const wrong = shown.flatMap(({ claim, value, error }, index) => (error === null ? [] : [{ error, part: partOf(error, claim.skill), step: index + 2, value: claimText(claim.what, value) }]));
  return {
    answer: { kind: "choice", correct: claimText(right.claim.what, right.value), wrong: distinctWrong(claimText(right.claim.what, right.value), wrong, (a, b) => a === b) },
    steps: [
      { text: scene.setup },
      ...shown.map(({ claim, value, error }) => ({
        text: `**${titleOf(claim.what)}.** ${claim.why}. Il rapporto è $${monomialLatex(claim.value)}$. ${error === null ? "È l'affermazione vera." : `L'affermazione dice $${monomialLatex(value)}$: è falsa.`}`,
      })),
    ],
  };
}
/** Il pezzo in cui nasce la svista di un'affermazione: nella diagonale del cubo Pitagora è della lezione dei poliedri. */
function partOf(error: ErrorCode, skill: SkillCode): SkillCode {
  if (skill === POLYHEDRA) return skill;
  if (error === "GEO.RAGGIO_DIAMETRO") return CIRCLE;
  return error === "ALG.RADICE_SOMMA" || error === "GEO.PITAGORA_IPOTENUSA" ? PYTHAGORAS : skill;
}
/** «il rapporto tra il lato dell'esagono e quello del quadrato» → «Il lato dell'esagono e quello del quadrato». */
const titleOf = (what: string): string => {
  const text = what.replace("il rapporto tra ", "");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function chainOf(model: Exclude<Model, { form: "claims" }>): Part[] {
  switch (model.form) {
    case "square":
      return squareChain(model);
    case "rectangle":
      return rectangleChain(model);
    case "semiTriangle":
      return semiTriangleChain(model);
    case "trapezoidBases":
      return trapezoidBasesChain(model);
    case "trapezoidHeight":
      return trapezoidHeightChain(model);
    case "equilateralCircle":
      return equilateralCircleChain(model);
    case "circleEquilateral":
      return circleEquilateralChain(model);
    case "tangents":
      return tangentsChain(model);
    case "window":
      return windowChain(model);
    case "semiRectangle":
      return semiRectangleChain(model);
    case "frustum":
      return frustumChain(model);
    case "sphereInCone":
      return sphereInConeChain(model);
    case "coneInSphere":
      return coneInSphereChain(model);
    case "cylinderInSphere":
      return cylinderInSphereChain(model);
  }
}

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["square", "rectangle", "rectangle", "semiTriangle", "semiTriangle"],
  3: ["trapezoidBases", "trapezoidBases", "equilateralCircle", "circleEquilateral", "tangents", "tangents", "window", "window"],
  4: ["trapezoidHeight", "trapezoidHeight", "trapezoidHeight", "semiRectangle", "claims", "claims", "claims", "claims"],
  5: ["frustum", "frustum", "sphereInCone", "coneInSphere", "coneInSphere", "cylinderInSphere", "cylinderInSphere"],
};

/** Terne pitagoriche (cateto, cateto, ipotenusa), con l'ipotenusa fino a 30. */
const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [15, 20, 25], [7, 24, 25], [10, 24, 26], [18, 24, 30]] as const;

/** Un cateto e l'ipotenusa: metà delle volte da una terna, altrimenti due interi qualsiasi (l'altro cateto ha una radice). */
function legAndHypotenuse(rng: Rng_, max: number): readonly [leg: number, hypotenuse: number] {
  if (rng.bool()) {
    const [a, b, c] = rng.pick(TRIPLES);
    return [rng.bool() ? a : b, c];
  }
  const c = rng.int(4, max);
  return [rng.int(2, c - 1), c];
}

function buildForm(form: Form, rng: Rng_): Model | null {
  switch (form) {
    case "square":
      return { form, r: rng.int(3, 20), ask: rng.pick(["area", "perimeter"] as const) };
    case "rectangle": {
      const triple = rng.pick(TRIPLES);
      const [a, b] = rng.bool() ? [triple[0], triple[1]] : [rng.int(2, 11), rng.int(3, 14)];
      return a < b ? { form, a, b, ask: rng.pick(["area", "area", "length"] as const) } : null;
    }
    case "semiTriangle": {
      const [c, d] = legAndHypotenuse(rng, 24);
      return d % 2 === 0 ? { form, r: d / 2, c } : null;
    }
    case "trapezoidBases": {
      const [k, r] = legAndHypotenuse(rng, 12);
      return { form, r, k, ask: rng.pick(["area", "perimeter"] as const) };
    }
    case "trapezoidHeight": {
      const [h, r] = legAndHypotenuse(rng, 14);
      return { form, r, h };
    }
    case "equilateralCircle":
      return { form, l: 2 * rng.int(2, 15), inside: rng.bool() };
    case "circleEquilateral":
      return { form, r: rng.int(2, 20), inscribed: rng.bool() };
    case "tangents": {
      const [r, d] = legAndHypotenuse(rng, 18);
      return { form, r, d, ask: rng.pick(["area", "perimeter"] as const) };
    }
    case "window": {
      const r = rng.int(3, 9);
      return { form, r, h: rng.int(2 * r + 2, 32) };
    }
    case "semiRectangle":
      return { form, r: 5 * rng.int(1, 8), m: rng.pick([1, 4] as const) };
    case "claims":
      return { form, scene: rng.int(0, SCENES.length - 1), truth: rng.int(0, 4), slips: Array.from({ length: 5 }, () => rng.int(0, 1)) };
    case "frustum": {
      const [a, b, g] = rng.pick(TRIPLES);
      const [p, q] = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]] as const);
      return g <= 20 ? { form, r: rng.bool() ? a : b, g, p, q } : null;
    }
    case "sphereInCone": {
      const [a, b, g] = rng.pick(TRIPLES);
      const [r, h] = rng.bool() ? [a, b] : [b, a];
      return { form, r, h, g, ask: rng.pick(["volume", "surface"] as const) };
    }
    case "coneInSphere": {
      const [d, r] = legAndHypotenuse(rng, 15);
      return r <= 17 ? { form, r, d } : null;
    }
    case "cylinderInSphere": {
      const [d, r] = legAndHypotenuse(rng, 13);
      return r <= 17 ? { form, r, d, rest: rng.bool() } : null;
    }
  }
}

interface Built {
  readonly model: Model;
  readonly answer: AnswerSpec;
  readonly steps: readonly SolutionStep[];
}

/** La risposta nello schema: al livello 4 cinque aree con la loro unità, agli altri livelli un numero esatto. */
const answerOf = (level: Level, composite: Composite<Measure>): AnswerSpec =>
  level === 4
    ? { kind: "choice", correct: `$${withUnit(composite.correct, CM2)}$`, wrong: tolWrongsOf(composite).map((item) => ({ ...item, value: `$${withUnit(item.value, CM2)}$` })) }
    : { kind: "number", mode: exact, correct: measureExpr(composite.correct), wrong: composite.wrong.map((item) => ({ ...item, value: measureExpr(item.value) })) };

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function build(level: Level, rng: Rng_): Built {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(form, rng);
    if (!model) continue;
    if (model.form === "claims") {
      const draft = claimsDraft(model);
      if (draft && draft.answer.kind === "choice" && draft.answer.wrong.length === 4) return { model, ...draft };
      continue;
    }
    const composite = solveMeasure(START, chainOf(model), MAX_INTEGER, MAX_DENOMINATOR);
    if (composite && isClean(model, composite.correct) && composite.count >= (level >= 4 ? 4 : 3)) return { model, answer: answerOf(level, composite), steps: composite.steps };
  }
}

// ───────────────────────────── testo e indizi ─────────────────────────────

const WITH_PI = "Scrivi il valore esatto, con $\\pi$.";
const EXACT = "Scrivi il valore esatto, con le radici se servono.";
const AREA_ASK = `Quanto misura la sua area, in $${CM2}$?`;
const PERIMETER_ASK = "Quanto misura il suo perimetro, in cm?";

function promptOf(model: Model): string {
  switch (model.form) {
    case "square":
      return `Un quadrato è inscritto in una circonferenza di raggio $${model.r}$ cm. ${model.ask === "area" ? AREA_ASK : PERIMETER_ASK} ${EXACT}`;
    case "rectangle":
      return `Un rettangolo con i lati di $${model.a}$ cm e $${model.b}$ cm è inscritto in una circonferenza. ${model.ask === "area" ? `Quanto misura l'area del cerchio, in $${CM2}$?` : "Quanto è lunga la circonferenza, in cm?"} ${WITH_PI}`;
    case "semiTriangle":
      return `Un triangolo è inscritto in una circonferenza di raggio $${model.r}$ cm. Uno dei suoi lati è un diametro, un altro è lungo $${model.c}$ cm. ${AREA_ASK} ${EXACT}`;
    case "trapezoidBases":
      return `Un trapezio isoscele è inscritto in una semicirconferenza di raggio $${model.r}$ cm, con la base maggiore sul diametro; la base minore è lunga $${2 * model.k}$ cm. ${model.ask === "area" ? AREA_ASK : PERIMETER_ASK} ${EXACT}`;
    case "trapezoidHeight":
      return `Un trapezio isoscele è inscritto in una semicirconferenza di raggio $${model.r}$ cm, con la base maggiore sul diametro; l'altezza è $${model.h}$ cm. L'area del trapezio è:`;
    case "equilateralCircle":
      return `Il lato di un triangolo equilatero è lungo $${model.l}$ cm. Quanto misura l'area del cerchio ${model.inside ? "inscritto nel" : "circoscritto al"} triangolo, in $${CM2}$? ${WITH_PI}`;
    case "circleEquilateral":
      return `Un triangolo equilatero è ${model.inscribed ? "inscritto in" : "circoscritto a"} una circonferenza di raggio $${model.r}$ cm. ${AREA_ASK} ${EXACT}`;
    case "tangents":
      return `Una circonferenza ha centro $O$ e diametro $${2 * model.r}$ cm. Da un punto $P$, a distanza $${model.d}$ cm da $O$, si tracciano le due tangenti, che toccano la circonferenza in $A$ e $B$. Quanto misura ${model.ask === "area" ? `l'area del quadrilatero $PAOB$, in $${CM2}$` : "il perimetro del quadrilatero $PAOB$, in cm"}? ${EXACT}`;
    case "window":
      return `Una finestra è formata da un rettangolo con sopra un semicerchio, che ha per diametro il lato superiore del rettangolo. La finestra è larga $${2 * model.r}$ dm e alta in tutto $${model.h}$ dm. Quanto misura la sua area, in $\\text{dm}^2$? ${WITH_PI}`;
    case "semiRectangle":
      return model.m === 1
        ? `Un quadrato ha un lato sul diametro di una semicirconferenza e gli altri due vertici sulla semicirconferenza. Il diametro è lungo $${2 * model.r}$ cm. L'area del quadrato è:`
        : `Un rettangolo ha la base sul diametro di una semicirconferenza e gli altri due vertici sulla semicirconferenza; la base è il quadruplo dell'altezza. Il diametro è lungo $${2 * model.r}$ cm. L'area del rettangolo è:`;
    case "claims":
      return `${at(SCENES, model.scene).intro} Quale affermazione è vera?`;
    case "frustum":
      return `Un cono ha il diametro di base di $${2 * model.r}$ cm e l'apotema di $${model.g}$ cm. Un piano parallelo alla base lo taglia a una distanza dal vertice uguale a $${L(Rational.of(model.p, model.q))}$ dell'altezza. Quanto misura il volume della parte compresa tra il piano e la base, in $\\text{cm}^3$? ${WITH_PI}`;
    case "sphereInCone":
      return `Un cono ha raggio di base $${model.r}$ cm e altezza $${model.h}$ cm. Una sfera è inscritta nel cono: tocca la base e la superficie laterale. ${model.ask === "volume" ? "Quanto misura il volume della sfera, in $\\text{cm}^3$?" : `Quanto misura la superficie della sfera, in $${CM2}$?`} ${WITH_PI}`;
    case "coneInSphere":
      return `Un cono è inscritto in una sfera di raggio $${model.r}$ cm: il vertice e la circonferenza di base stanno sulla superficie della sfera. Il centro della sfera è dentro il cono, a $${model.d}$ cm dalla base. Quanto misura il volume del cono, in $\\text{cm}^3$? ${WITH_PI}`;
    case "cylinderInSphere":
      return `Un cilindro alto $${2 * model.d}$ cm è inscritto in una sfera di diametro $${2 * model.r}$ cm: le due circonferenze di base stanno sulla superficie della sfera. Quanto misura il volume ${model.rest ? "della parte di sfera fuori dal cilindro" : "del cilindro"}, in $\\text{cm}^3$? ${WITH_PI}`;
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "square":
      return ["Quale segmento del quadrato passa per il centro della circonferenza?", "La diagonale è un diametro. Con Pitagora ricavi il lato."];
    case "rectangle":
      return ["Quale segmento del rettangolo passa per il centro della circonferenza?", "Trova la diagonale con Pitagora, poi chiediti se è il raggio o il diametro."];
    case "semiTriangle":
      return ["Che angolo si forma nel vertice opposto al diametro?", "L'angolo è retto: il diametro è l'ipotenusa, e i due cateti sono base e altezza."];
    case "trapezoidBases":
    case "trapezoidHeight":
      return ["Segna il centro della semicirconferenza e uniscilo a un vertice della base minore: che segmento è?", "Quel segmento è un raggio, ipotenusa di un triangolo rettangolo con cateti l'altezza e metà della base minore."];
    case "equilateralCircle":
      return ["Il centro del cerchio sta sull'altezza del triangolo: in che punto?", "Calcola l'altezza con Pitagora. Il centro la divide in due parti, quella verso il vertice doppia dell'altra."];
    case "circleEquilateral":
      return ["Il centro della circonferenza sta sull'altezza del triangolo: in che punto?", "Dal raggio ricavi l'altezza: il centro la divide in due parti, una doppia dell'altra. Poi il lato, con Pitagora."];
    case "tangents":
      return ["Che angolo forma il raggio $OA$ con la tangente $PA$?", "Il triangolo $OAP$ è rettangolo in $A$: $OP$ è l'ipotenusa. Il quadrilatero è fatto di due triangoli così."];
    case "window":
      return ["Dividi la finestra in due figure che sai misurare.", "Il semicerchio è alto quanto il suo raggio: toglilo dall'altezza totale per avere quella del rettangolo."];
    case "semiRectangle":
      return ["Dove sta il centro della semicirconferenza, rispetto alla base?", "Unisci il centro a un vertice in alto: è un raggio. Chiama $x$ l'altezza e scrivi Pitagora."];
    case "claims":
      return ["I rapporti non dipendono dalla grandezza della figura: scegli tu una lunghezza comoda.", "Trova prima i segmenti che le figure hanno in comune (quale è un raggio, quale un diametro?), poi controlla le affermazioni una alla volta."];
    case "frustum":
      return ["Che solido taglia via il piano, e com'è rispetto al cono intero?", "Trova l'altezza dall'apotema, poi il volume intero. Il cono tagliato via è simile: i volumi stanno come i cubi delle lunghezze."];
    case "sphereInCone":
      return ["Taglia il cono con un piano che contiene l'asse: che figure vedi?", "Il raggio della sfera nel punto di contatto è perpendicolare all'apotema: cerca due triangoli rettangoli simili con il vertice del cono in comune."];
    case "coneInSphere":
      return ["Unisci il centro della sfera al vertice del cono e a un punto del bordo della base: quanto misurano i due segmenti?", "Sono due raggi. Il primo ti dà l'altezza del cono, il secondo il raggio di base."];
    case "cylinderInSphere":
      return ["Dove sta il centro della sfera, rispetto alle due basi del cilindro?", "È a metà dell'altezza. Uniscilo a un punto del bordo di una base: è un raggio della sfera."];
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** La misura chiesta, dalle coordinate: vertici messi nel piano, area di Gauss, fette per i solidi. */
function measured(model: Exclude<Model, { form: "claims" }>): number {
  /** Il vertice di un trapezio o di un rettangolo sulla semicirconferenza, trovato per bisezione sull'angolo. */
  const onArc = (r: number, wrong: (p: Point) => number): Point => {
    let [low, high] = [0, Math.PI / 2];
    for (let i = 0; i < 80; i++) {
      const middle = (low + high) / 2;
      if (wrong([r * Math.cos(middle), r * Math.sin(middle)]) > 0) low = middle;
      else high = middle;
    }
    return [r * Math.cos(low), r * Math.sin(low)];
  };
  switch (model.form) {
    case "square": {
      const points = regularPolygon(4, model.r);
      return model.ask === "area" ? polygonArea(points) : perimeter(points);
    }
    case "rectangle": {
      // Il centro è equidistante dai vertici: il raggio si misura.
      const r = distance([model.a / 2, model.b / 2], [0, 0]);
      return model.ask === "area" ? 2 * Math.PI * r * (r / 2) : 2 * Math.PI * r;
    }
    case "semiTriangle": {
      // Il terzo vertice sulla circonferenza, a distanza c da un estremo del diametro.
      const p = onArcFull(model.r, model.c);
      return polygonArea([[-model.r, 0], [model.r, 0], p]);
    }
    case "trapezoidBases": {
      const p = onArc(model.r, ([x]) => x - model.k);
      const points: Point[] = [[-model.r, 0], [model.r, 0], p, [-p[0], p[1]]];
      return model.ask === "area" ? polygonArea(points) : perimeter(points);
    }
    case "trapezoidHeight": {
      const p = onArc(model.r, ([, y]) => model.h - y);
      return polygonArea([[-model.r, 0], [model.r, 0], p, [-p[0], p[1]]]);
    }
    case "semiRectangle": {
      const p = onArc(model.r, ([x, y]) => 2 * x - model.m * y);
      return polygonArea([[-p[0], 0], [p[0], 0], p, [-p[0], p[1]]]);
    }
    case "equilateralCircle": {
      const points = regularPolygon(3, 1);
      const scale = model.l / distance(points[0] as Point, points[1] as Point);
      const r = model.inside ? distanceToLine([0, 0], points[0] as Point, points[1] as Point) : distance([0, 0], points[0] as Point);
      return Math.PI * (r * scale) ** 2;
    }
    case "circleEquilateral": {
      const points = regularPolygon(3, 1);
      const r = model.inscribed ? 1 : distanceToLine([0, 0], points[0] as Point, points[1] as Point);
      return polygonArea(points) * (model.r / r) ** 2;
    }
    case "tangents": {
      // Il punto di contatto A è quello con OA ⟂ AP: prodotto scalare nullo, trovato per bisezione.
      const p: Point = [model.d, 0];
      const contact = onArc(model.r, ([x, y]) => -(x * (x - p[0]) + y * (y - p[1])));
      const points: Point[] = [p, contact, [0, 0], [contact[0], -contact[1]]];
      return model.ask === "area" ? polygonArea(points) : perimeter(points);
    }
    case "window": {
      // Il contorno: tre lati del rettangolo e tanti punti sul semicerchio.
      const top = model.h - model.r;
      const arc = Array.from({ length: 20_001 }, (_, i): Point => [model.r * Math.cos((Math.PI * i) / 20_000), top + model.r * Math.sin((Math.PI * i) / 20_000)]);
      return polygonArea([[-model.r, 0], [model.r, 0], ...arc]);
    }
    case "frustum": {
      const h = Math.sqrt(model.g ** 2 - model.r ** 2);
      const cut = (model.p / model.q) * h;
      return sliceVolume((z) => (model.r * (cut + z)) / h, h - cut);
    }
    case "sphereInCone": {
      // Nella sezione: triangolo isoscele; il centro dista ugualmente dalla base e dal lato obliquo.
      const [apex, foot]: [Point, Point] = [[0, model.h], [model.r, 0]];
      let [low, high] = [0, model.h];
      for (let i = 0; i < 80; i++) {
        const x = (low + high) / 2;
        if (distanceToLine([0, x], apex, foot) > x) low = x;
        else high = x;
      }
      const volume = (r: number): number => sliceVolume((z) => Math.sqrt(Math.max(0, r * r - (z - r) ** 2)), 2 * r);
      return model.ask === "volume" ? volume(low) : (volume(low + 1e-3) - volume(low - 1e-3)) / 2e-3;
    }
    case "coneInSphere": {
      // Il bordo della base è dove la sfera incontra il piano a quota −d; il cono arriva fino in cima, a quota r.
      const edge = onArc(model.r, ([, y]) => model.d - y)[0];
      return sliceVolume((z) => (edge * z) / (model.r + model.d), model.r + model.d);
    }
    case "cylinderInSphere": {
      const edge = onArc(model.r, ([, y]) => model.d - y)[0];
      const cylinder = sliceVolume(() => edge, 2 * model.d);
      return model.rest ? sliceVolume((z) => Math.sqrt(Math.max(0, model.r ** 2 - (z - model.r) ** 2)), 2 * model.r) - cylinder : cylinder;
    }
  }
}

/** Il punto della circonferenza di raggio r a distanza c dal punto (r; 0), per bisezione. */
function onArcFull(r: number, c: number): Point {
  let [low, high] = [0, Math.PI];
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2;
    if (distance([r * Math.cos(middle), r * Math.sin(middle)], [r, 0]) < c) low = middle;
    else high = middle;
  }
  return [r * Math.cos(low), r * Math.sin(low)];
}

/** I cinque rapporti di ogni scena, misurati sulle coordinate (nello stesso ordine delle affermazioni). */
function sceneRatios(scene: number): readonly number[] {
  const [tri, quad, hex] = [regularPolygon(3), regularPolygon(4), regularPolygon(6)];
  const side = (p: readonly Point[]): number => distance(p[0] as Point, p[1] as Point);
  const apothem = (p: readonly Point[]): number => distanceToLine([0, 0], p[0] as Point, p[1] as Point);
  // Il cerchio come poligono con tantissimi lati.
  const circle = polygonArea(regularPolygon(100_000));
  const ballOf = (r: number): number => sliceVolume((z) => Math.sqrt(Math.max(0, r * r - (z - r) ** 2)), 2 * r);
  const skinOf = (r: number): number => (ballOf(r + 1e-3) - ballOf(r - 1e-3)) / 2e-3;
  switch (scene) {
    case 0:
      return [side(hex) / side(quad), perimeter(hex) / perimeter(quad), polygonArea(hex) / polygonArea(quad), polygonArea(quad) / circle, polygonArea(hex) / circle];
    case 1:
      return [side(tri) / side(hex), perimeter(tri) / perimeter(hex), polygonArea(hex) / polygonArea(tri), polygonArea(tri) / circle, apothem(hex)];
    case 2: {
      const inner = apothem(quad);
      return [1 / inner, 1 / inner, 1 / inner ** 2, polygonArea(quad) / (circle * inner ** 2), circle / polygonArea(quad)];
    }
    case 3: {
      // Cubo con i vertici in (±1; ±1; ±1): la sfera circoscritta arriva a un vertice, l'inscritta al centro di una faccia.
      const outer = Math.hypot(1, 1, 1);
      return [outer, skinOf(outer) / skinOf(1), ballOf(outer) / ballOf(1), ballOf(1) / 8, 24 / skinOf(1)];
    }
    default: {
      const [cylinder, cone] = [sliceVolume(() => 1, 2), sliceVolume((z) => z / 2, 2)];
      // Superfici laterali: rettangolo e settore aperti sul piano (apotema dalle coordinate).
      return [ballOf(1) / cylinder, cone / ballOf(1), cone / cylinder, skinOf(1) / (2 * Math.PI * 2), distance([0, 2], [1, 0])];
    }
  }
}

function verify(exercise: Exercise): boolean {
  const { model, answer } = build(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  if (model.form === "claims") {
    if (exercise.answer.kind !== "choice") return false;
    const ratios = sceneRatios(model.scene);
    // Ogni affermazione mostrata è vera solo se il suo numero coincide con quello misurato: deve essercene una sola.
    const options = [exercise.answer.correct, ...exercise.answer.wrong.map((item) => item.value)];
    const shown = shownClaims(model).map(({ claim, value }, index) => ({ text: claimText(claim.what, value), holds: close(monomialNumber(value), at(ratios, index), 1e-5) }));
    return shown.every(({ text }) => options.includes(text)) && shown.filter(({ holds }) => holds).length === 1 && shown.find(({ holds }) => holds)?.text === exercise.answer.correct;
  }
  const value = measured(model);
  if (exercise.answer.kind === "number") return close(evaluate(exercise.answer.correct), value);
  if (exercise.answer.kind !== "choice" || answer.kind !== "choice") return false;
  // Il valore di ogni opzione dalla catena, confrontato con quello misurato: giusta solo la prima.
  const composite = solveMeasure(START, chainOf(model), MAX_INTEGER, MAX_DENOMINATOR);
  return composite !== null && exercise.answer.correct === `$${withUnit(composite.correct, CM2)}$` && close(measureNumber(composite.correct), value) && composite.wrong.every((item) => !close(measureNumber(item.value), value));
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A08",
  lesson: "V1.M15.L05",
  title: "Geometria con più figure",
  levels: [2, 3, 4, 5],
  parts: [PYTHAGORAS, SIMILARITY, CIRCLE, AREAS, POLYHEDRA, ROUND],
  errors: ["GEO.RAGGIO_DIAMETRO", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.LATO_ALTEZZA", "GEO.FORMULA_SOLIDO", "GEO.SETTORE_ARCO", "GEO.SIMILITUDINE", "ALG.COEFFICIENTE_INVERTITO"],
  limits: { maxInteger: MAX_INTEGER, maxDenominator: MAX_DENOMINATOR },
  generate: ({ level, rng }): ExerciseDraft => {
    const { model, answer, steps } = build(level, rng);
    return { prompt: promptOf(model), answer, steps, hints: hintsOf(model) };
  },
  verify,
});
