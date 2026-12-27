// V1.M15.A09.g1 — Trigonometria nei problemi (risposta: una lunghezza esatta; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A02.g1 e A05.g1 (REGOLE.md, «Come scrivere un composto»): una catena di pezzi
// per ogni forma, percorsa da `compose`. Il testo non dice mai «triangolo»: la prima mossa è trovarlo, e capire
// quali lati sono cateti e quale è l'ipotenusa.
// All'indietro: si scelgono angoli multipli di 15° e una lunghezza intera, e le altre vengono con una radice.
//
// Livello 2: un triangolo rettangolo da un testo (scala, aquilone, ombra, rampa, cavo), oppure un albero spezzato.
// Livello 3: due angoli: un palo visto da due punti (15° e 30°, 30° e 60°), un'antenna su un tetto, il palazzo di
//            fronte visto sopra e sotto l'orizzontale.
// Livello 4: la forma del TOL: tra quali valori sta l'angolo del sole (C11), tra quali una lunghezza se l'angolo è
//            di 1 radiante, il palo visto da due punti con «non si può dire» tra le opzioni.
// Livello 5: due triangoli, con il teorema dei seni o del coseno: larghezza di un fiume, altezza di una torre
//            lontana, un campo con quattro lati.
//
// Errori tipici, con il pezzo in cui nascono:
//   TRIG.SENO_COSENO (M10.A12, A13)          cateto opposto e adiacente scambiati, la tangente al posto del seno;
//   ALG.COEFFICIENTE_INVERTITO (M10.A12, A13) diviso invece di moltiplicato, proporzione dei seni capovolta;
//   GEO.PITAGORA_IPOTENUSA (M11.A04)         un cateto preso come ipotenusa;
//   ALG.RADICE_SOMMA (M11.A04)               √(a² + b²) = a + b;
//   GEO.LATO_ALTEZZA (M10.A12)               la distanza obliqua al posto dell'altezza;
//   CALC.CONFRONTO_NUMERI (M03.A11)          √3 confrontata male con un numero, 1 radiante creduto più di π/3;
//   TRIG.GRADI_RADIANTI (M10.A01)            1 radiante preso per 1 grado;
//   TRIG.SOMMA_ARGOMENTI (M10.A07, A13)      tan β − tan α = tan(β − α), sin(α + β) = sin α + sin β;
//   TRIG.SEGNO_QUADRANTE (M10.A13)           cos 120° preso positivo;
//   CALC.PRECEDENZA (M10.A13)                (a² + b² − 2ab) cos γ nel teorema del coseno;
//   LOG.RISPOSTA_IMPLAUSIBILE, LOG.DATI_INSUFFICIENTI   lettura del testo: strategia, senza `part`.
//
// Verifica: i punti nel piano, con la risposta mostrata al suo posto; gli angoli del testo si ricalcolano con atan2.

import type { ErrorCode } from "../../../errori";
import { defineGenerator, exact, type AnswerSpec, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { evaluate } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Surd } from "../../../motore/numbers/surd";
import { Rng } from "../../../motore/random/rng";
import { compose, tolWrongsOf, type ChainPart, type Composite } from "../../comuni/composti";
import { angleAt, close, degreesLatex, distance, isTidyMeasure, lengthExpr, lengthLatex, meet, plain, rootOf, sinCos15, surd, withUnit, type Point } from "../../comuni/figures";
import { decLatex } from "../../comuni/percentages";
import { piece } from "../../comuni/word-problems";
import { distinctWrong, type WrongCandidate } from "../../comuni/wrong";

const CODE = "V1.M15.A09.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const RIGHT = "V1.M10.A12";
const ANY = "V1.M10.A13";
const ANGLES = "V1.M10.A01";
const ADDITION = "V1.M10.A07";
const PYTHAGORAS = "V1.M11.A04";
const COMPARE = "V1.M03.A11";

const MAX_INTEGER = 6_000;
const MAX_DENOMINATOR = 12;

/** I tre lati di un triangolo rettangolo rispetto all'angolo del testo. */
type Side = "opposite" | "adjacent" | "hypotenuse";

type Model =
  /** Un triangolo rettangolo: dato un lato lungo n e l'angolo, un altro lato (`story` dice quali). */
  | { readonly form: "right"; readonly story: number; readonly n: number; readonly angle: 30 | 60 }
  /** L'albero spezzato: la cima tocca terra a n metri dalla base, con questo angolo. */
  | { readonly form: "broken"; readonly story: number; readonly n: number; readonly angle: 30 | 45 | 60 }
  /** La cima vista sotto α, poi, avvicinandosi di d, sotto 2α. */
  | { readonly form: "approach"; readonly story: number; readonly d: number; readonly alpha: 15 | 30 }
  /** Da distanza s la base dell'antenna si vede sotto α, la cima sotto β. */
  | { readonly form: "antenna"; readonly story: number; readonly s: number; readonly alpha: 30 | 45; readonly beta: 45 | 60 }
  /** Da un'altezza h: la base di fronte sotto l'orizzontale di `down`, la cima sopra di `up`. */
  | { readonly form: "facing"; readonly story: number; readonly h: number; readonly down: 30 | 45 | 60; readonly up: 30 | 45 | 60 }
  /** Altezza e ombra (o due cateti qualsiasi) in rapporto a : b; se `k` è 0 il testo dà solo il rapporto. */
  | { readonly form: "interval"; readonly story: number; readonly a: number; readonly b: number; readonly k: number }
  /** Un segmento lungo n inclinato di x radianti (`tenths` decimi, da 0,4 a 1,3): tra quali valori sta un cateto. */
  | { readonly form: "radian"; readonly story: number; readonly n: number; readonly tenths: number }
  /** Il fiume: A e B a distanza d, C sull'altra riva sotto α e β. */
  | { readonly form: "river"; readonly story: number; readonly d: number; readonly alpha: number; readonly beta: number }
  /** La cima vista sotto α, poi, avvicinandosi di d, sotto β (non il doppio). */
  | { readonly form: "tower"; readonly story: number; readonly d: number; readonly alpha: number; readonly beta: number }
  /** Quadrilatero ABCD: AB = a, AD = b, angolo in A, angolo retto in C, angolo CBD; si chiede CD o BC. */
  | { readonly form: "field"; readonly story: number; readonly a: number; readonly b: number; readonly gamma: 60 | 120; readonly angle: 30 | 60; readonly want: "CD" | "BC" };

type Form = Model["form"];
type Of<F extends Form> = Extract<Model, { form: F }>;

/** Una risposta: una lunghezza esatta, oppure il testo di un'opzione (un intervallo, «è notte», «non si può dire…»). */
type Value = Surd | string;

interface State {
  readonly answer: Value | null;
  /** Le lunghezze che passano da un pezzo al successivo. */
  readonly u: Surd;
  readonly v: Surd;
  /** Per gli intervalli: in quale dei quattro cade l'angolo (0: sotto 30°, 1: 30°-45°, 2: 45°-60°, 3: da 60°). */
  readonly zone: number;
}
const START: State = { answer: null, u: Surd.ZERO, v: Surd.ZERO, zone: -1 };
type Part = ChainPart<State>;
type Slips = Part["slips"];

const L = lengthLatex;
const D = degreesLatex;
const M = "\\text{m}";
/** Una lunghezza in metri: 15√3 m, (60 − 20√3) m. */
const U = (value: Surd): string => withUnit(plain(value), M);
const at = <T>(list: readonly T[], index: number): T => list[index] as T;
const sin = (d: number): Surd => sinCos15(d).sin;
const cos = (d: number): Surd => sinCos15(d).cos;
const tan = (d: number): Surd => sin(d).div(cos(d));
/** Un fattore dentro un prodotto: tra parentesi se è una somma. */
const factor = (value: Surd): string => (/ [+-] /.test(L(value)) ? `\\left(${L(value)}\\right)` : L(value));

const answers = (error: ErrorCode, value: (s: State) => Value | null, minor = false): Slips[number] => ({
  error,
  apply: (s) => {
    const answer = value(s);
    return answer === null ? null : { ...s, answer };
  },
  minor,
});
const lengths = (error: ErrorCode, key: "u" | "v", value: (s: State) => Surd | null): Slips[number] => ({
  error,
  apply: (s) => {
    const found = value(s);
    return found === null || found.sign() <= 0 ? null : { ...s, [key]: found };
  },
});
/** La prima mossa di ogni problema: il triangolo dentro il testo. */
const picture = (text: string, slips: Slips = []): Part => piece<State>(null, (s) => s, () => `**Il triangolo.** ${text}`, slips);

// ───────────────────────────── livello 2 ─────────────────────────────

/** Un testo con un triangolo rettangolo: che lato dà, che lato chiede, che cosa sono nella storia. */
interface RightStory {
  readonly given: Side;
  readonly want: Side;
  readonly text: (n: number, angle: string) => string;
  /** «la scala è l'ipotenusa e l'altezza è il cateto opposto all'angolo». */
  readonly roles: string;
  readonly lo: number;
  readonly hi: number;
  readonly step: number;
}
const RIGHT_STORIES: readonly RightStory[] = [
  {
    given: "hypotenuse",
    want: "opposite",
    text: (n, a) => `Una scala lunga $${n}$ m è appoggiata a un muro verticale e forma con il terreno orizzontale un angolo di $${a}$. A che altezza tocca il muro, in metri?`,
    roles: "Muro e terreno formano l'angolo retto: la scala è l'ipotenusa, l'altezza cercata è il cateto opposto all'angolo dato.",
    lo: 3,
    hi: 12,
    step: 1,
  },
  {
    given: "hypotenuse",
    want: "adjacent",
    text: (n, a) => `Una scala lunga $${n}$ m è appoggiata a un muro verticale e forma con il terreno orizzontale un angolo di $${a}$. Quanto dista dal muro il piede della scala, in metri?`,
    roles: "Muro e terreno formano l'angolo retto: la scala è l'ipotenusa, la distanza cercata è il cateto adiacente all'angolo dato.",
    lo: 3,
    hi: 12,
    step: 1,
  },
  {
    given: "hypotenuse",
    want: "opposite",
    text: (n, a) => `Il filo di un aquilone, ben teso, è lungo $${n}$ m e forma con il terreno orizzontale un angolo di $${a}$. A che altezza da terra è l'aquilone, in metri?`,
    roles: "Il filo è l'ipotenusa, l'altezza dell'aquilone è il cateto opposto all'angolo dato.",
    lo: 20,
    hi: 90,
    step: 5,
  },
  {
    given: "adjacent",
    want: "opposite",
    text: (n, a) => `Quando i raggi del sole formano con il terreno orizzontale un angolo di $${a}$, un albero proietta un'ombra lunga $${n}$ m. Quanto è alto l'albero, in metri?`,
    roles: "Albero e ombra formano l'angolo retto: sono i due cateti. L'ombra è adiacente all'angolo dato, l'altezza è opposta; l'ipotenusa è il raggio di sole, che non serve.",
    lo: 4,
    hi: 24,
    step: 1,
  },
  {
    given: "opposite",
    want: "adjacent",
    text: (n, a) => `Un campanile è alto $${n}$ m. Quanto è lunga la sua ombra sul terreno orizzontale, in metri, quando i raggi del sole formano con il terreno un angolo di $${a}$?`,
    roles: "Campanile e ombra formano l'angolo retto: sono i due cateti. L'altezza è opposta all'angolo dato, l'ombra è adiacente; l'ipotenusa è il raggio di sole, che non serve.",
    lo: 15,
    hi: 60,
    step: 3,
  },
  {
    given: "opposite",
    want: "adjacent",
    text: (n, a) => `Dalla cima di un faro alto $${n}$ m sul mare si vede una barca nella direzione che forma con l'orizzontale, verso il basso, un angolo di $${a}$. Quanto dista la barca dalla base del faro, in metri?`,
    roles: "L'angolo verso il basso è uguale a quello che la linea di vista forma con il mare, perché sono alterni interni. Il faro è il cateto opposto a quell'angolo, la distanza sul mare è il cateto adiacente.",
    lo: 15,
    hi: 60,
    step: 3,
  },
  {
    given: "opposite",
    want: "hypotenuse",
    text: (n, a) => `Un nastro trasportatore porta le scatole a un piano più alto di $${n}$ m ed è inclinato di $${a}$ sull'orizzontale. Quanto è lungo il nastro, in metri?`,
    roles: "Il nastro è l'ipotenusa, il dislivello è il cateto opposto all'angolo dato.",
    lo: 3,
    hi: 15,
    step: 1,
  },
  {
    given: "adjacent",
    want: "hypotenuse",
    text: (n, a) => `Un'antenna verticale è tenuta da un cavo teso, che va dalla sua cima a un punto del terreno a $${n}$ m dalla sua base. Il cavo forma con il terreno un angolo di $${a}$. Quanto è lungo il cavo, in metri?`,
    roles: "Antenna e terreno formano l'angolo retto: il cavo è l'ipotenusa, la distanza dalla base è il cateto adiacente all'angolo dato.",
    lo: 4,
    hi: 24,
    step: 1,
  },
];

/** Quanto è lungo un lato se l'ipotenusa è 1. */
const partOfHypotenuse = (side: Side, angle: number): Surd => (side === "opposite" ? sin(angle) : side === "adjacent" ? cos(angle) : Surd.ONE);

function rightChain({ story, n, angle }: Of<"right">): Part[] {
  const { given, want, roles } = at(RIGHT_STORIES, story);
  const legs = given !== "hypotenuse" && want !== "hypotenuse";
  // La funzione che lega i due lati, e come si scrive: x = n · f oppure x = n / f.
  const leg = given === "hypotenuse" ? want : given;
  const name = legs ? "\\tan" : leg === "opposite" ? "\\sin" : "\\cos";
  const value = legs ? tan(angle) : partOfHypotenuse(leg, angle);
  const multiplies = legs ? want === "opposite" : given === "hypotenuse";
  const other = 90 - angle;
  const fraction = legs ? (multiplies ? `\\dfrac{x}{${n}}` : `\\dfrac{${n}}{x}`) : multiplies ? `\\dfrac{x}{${n}}` : `\\dfrac{${n}}{x}`;
  const sides = legs ? "I due cateti sono legati dalla tangente, opposto diviso adiacente" : leg === "opposite" ? "Cateto opposto e ipotenusa sono legati dal seno" : "Cateto adiacente e ipotenusa sono legati dal coseno";
  return [
    picture(roles),
    piece<State>(
      RIGHT,
      (s) => ({ ...s, u: value }),
      () => `**La funzione giusta.** ${sides}: $${name} ${D(angle)} = ${fraction}$, con $${name} ${D(angle)} = ${L(value)}$.`,
      [
        // Opposto e adiacente scambiati: è come usare l'altro angolo acuto.
        lengths("TRIG.SENO_COSENO", "u", () => (legs ? tan(other) : partOfHypotenuse(leg, other))),
        // La tangente al posto del seno o del coseno, o il contrario.
        lengths("TRIG.SENO_COSENO", "u", () => (legs ? (multiplies ? sin(angle) : cos(angle)) : tan(angle))),
        ...(legs ? [lengths("TRIG.SENO_COSENO", "u", () => (multiplies ? cos(angle) : sin(angle)))] : []),
      ],
    ),
    piece<State>(
      RIGHT,
      (s) => ({ ...s, answer: multiplies ? s.u.mul(n) : surd(n).div(s.u) }),
      (s, after) => `**Il conto.** $x = ${multiplies ? `${n} \\cdot ${L(s.u)}` : `${n} : ${L(s.u)}`} = ${U(after.answer as Surd)}$.`,
      [answers("ALG.COEFFICIENTE_INVERTITO", (s) => (multiplies ? surd(n).div(s.u) : s.u.mul(n)))],
    ),
  ];
}

const BROKEN = [
  (n: number, a: string): string => `Il vento spezza un albero verticale: la parte alta resta attaccata al tronco e la cima tocca il terreno a $${n}$ m dalla base, formando con il terreno un angolo di $${a}$. Quanto era alto l'albero, in metri?`,
  (n: number, a: string): string => `Un palo verticale si spezza: la parte alta si piega, senza staccarsi, e la punta tocca il terreno orizzontale a $${n}$ m dalla base, formando con il terreno un angolo di $${a}$. Quanto era lungo il palo, in metri?`,
];

const brokenChain = ({ n, angle }: Of<"broken">): Part[] => [
  picture(`I cateti sono la parte rimasta in piedi, opposta all'angolo, e i $${n}$ m sul terreno; la parte caduta è l'ipotenusa. L'altezza di prima è la somma delle due parti.`),
  piece<State>(
    RIGHT,
    (s) => ({ ...s, u: tan(angle).mul(n) }),
    (_, after) => `**La parte in piedi.** $${n} \\cdot \\tan ${D(angle)} = ${n} \\cdot ${L(tan(angle))}${angle === 45 ? "" : ` = ${L(after.u)}`}$ m.`,
    [lengths("TRIG.SENO_COSENO", "u", () => surd(n).div(tan(angle))), lengths("TRIG.SENO_COSENO", "u", () => sin(angle).mul(n))],
  ),
  piece<State>(
    PYTHAGORAS,
    (s) => ({ ...s, v: rootOf(s.u.mul(s.u).add(n * n)) ?? surd(-1) }),
    (s, after) => `**La parte caduta.** Con Pitagora: $\\sqrt{${n}^2 + ${L(s.u.mul(s.u))}} = \\sqrt{${L(s.u.mul(s.u).add(n * n))}} = ${L(after.v)}$ m.`,
    [lengths("GEO.PITAGORA_IPOTENUSA", "v", (s) => { const square = s.u.mul(s.u).sub(n * n); return rootOf(square.sign() < 0 ? square.neg() : square); }), lengths("ALG.RADICE_SOMMA", "v", (s) => s.u.add(n))],
  ),
  piece<State>(null, (s) => ({ ...s, answer: s.v.sign() > 0 ? s.u.add(s.v) : null }), (s, after) => `**In tutto.** $${L(s.u)} + ${L(s.v)} = ${U(after.answer as Surd)}$.`),
];

// ───────────────────────────── livello 3 (e il 4 con le opzioni) ─────────────────────────────

/** Che cosa si guarda, con gli articoli: «la cima di un palo», «il palo». */
const THINGS = [
  { of: "di un palo", it: "il palo", high: "alto" },
  { of: "di una torre", it: "la torre", high: "alta" },
  { of: "di un campanile", it: "il campanile", high: "alto" },
  { of: "di un albero", it: "l'albero", high: "alto" },
  { of: "di una ciminiera", it: "la ciminiera", high: "alta" },
] as const;
/** «dal palo», «dalla torre», «dall'albero». */
const from = (it: string): string => (it.startsWith("il ") ? `dal ${it.slice(3)}` : it.startsWith("la ") ? `dalla ${it.slice(3)}` : `dal${it}`);

const approachChain = ({ story, d, alpha }: Of<"approach">, insufficient: boolean): Part[] => {
  const angle = 2 * alpha;
  const { it } = at(THINGS, story);
  return [
    picture(
      `Chiamo $A$ e $B$ i due punti, $T$ la cima e $H$ la base. L'angolo di $${D(angle)}$ in $B$ è esterno al triangolo $ABT$, quindi è la somma dei due interni non adiacenti: l'angolo in $T$ è $${D(angle)} - ${D(alpha)} = ${D(alpha)}$, uguale a quello in $A$. Il triangolo $ABT$ è isoscele e $\\overline{BT} = \\overline{AB} = ${d}$ m. La distanza ${from(it)} non serve.`,
      insufficient ? [{ ...answers("LOG.DATI_INSUFFICIENTI", () => `non si può dire senza conoscere la distanza ${from(it)}`), rare: true }] : [],
    ),
    piece<State>(
      RIGHT,
      (s) => ({ ...s, answer: sin(angle).mul(d) }),
      (_, after) => `**L'altezza.** Nel triangolo $BHT$, rettangolo in $H$, l'ipotenusa è $\\overline{BT} = ${d}$ e l'altezza è opposta all'angolo di $${D(angle)}$: $${d} \\sin ${D(angle)} = ${d} \\cdot ${L(sin(angle))} = ${U(after.answer as Surd)}$.`,
      [
        answers("TRIG.SENO_COSENO", () => cos(angle).mul(d)),
        // I d metri presi come distanza dal piede.
        answers("TRIG.SENO_COSENO", () => tan(angle).mul(d)),
        answers("GEO.LATO_ALTEZZA", () => surd(d)),
      ],
    ),
  ];
};

const ANTENNAS = [
  (s: number, a: string, b: string): string => `Sul tetto di un palazzo c'è un'antenna verticale. Da un punto del terreno a $${s}$ m dalla base del palazzo si vede il piede dell'antenna sotto un angolo di $${a}$ con l'orizzontale e la sua cima sotto un angolo di $${b}$. Quanto è lunga l'antenna, in metri?`,
  (s: number, a: string, b: string): string => `In cima a una torre c'è un'asta verticale con una bandiera. Da un punto del terreno a $${s}$ m dalla base della torre il piede dell'asta si vede sotto un angolo di $${a}$ con l'orizzontale, la punta sotto un angolo di $${b}$. Quanto è lunga l'asta, in metri?`,
];

const antennaChain = ({ s: base, alpha, beta }: Of<"antenna">): Part[] => [
  picture(`Sono due triangoli rettangoli con lo stesso cateto sul terreno, $${base}$ m: uno arriva al piede, l'altro alla cima. La lunghezza cercata è la differenza dei due cateti verticali.`),
  piece<State>(
    RIGHT,
    (s) => ({ ...s, u: tan(alpha).mul(base), v: tan(beta).mul(base) }),
    (_, after) => `**Le due altezze.** Cateto opposto e adiacente: serve la tangente. Fino alla cima $${base} \\tan ${D(beta)} = ${L(after.v)}$ m, fino al piede $${base} \\tan ${D(alpha)} = ${L(after.u)}$ m.`,
    [
      { error: "TRIG.SENO_COSENO", apply: (s) => ({ ...s, u: sin(alpha).mul(base), v: sin(beta).mul(base) }) },
      // I raggi visivi, obliqui, al posto delle altezze.
      { error: "GEO.LATO_ALTEZZA", apply: (s) => ({ ...s, u: surd(base).div(cos(alpha)), v: surd(base).div(cos(beta)) }) },
    ],
  ),
  piece<State>(
    ADDITION,
    (s) => ({ ...s, answer: s.v.sub(s.u) }),
    (s, after) => `**La differenza.** $${L(s.v)} - ${factor(s.u)} = ${U(after.answer as Surd)}$. Non è $${base} \\tan(${D(beta)} - ${D(alpha)})$: la tangente di una differenza non è la differenza delle tangenti.`,
    [answers("TRIG.SOMMA_ARGOMENTI", () => tan(beta - alpha).mul(base))],
  ),
];

const FACINGS = [
  (h: number, a: string, b: string): string => `Da una finestra a $${h}$ m di altezza si guarda il palazzo di fronte. La sua base si vede sotto un angolo di $${a}$ al di sotto dell'orizzontale, la sua cima sotto un angolo di $${b}$ al di sopra. Quanto è alto il palazzo, in metri?`,
  (h: number, a: string, b: string): string => `Da una terrazza alta $${h}$ m sul livello della strada si vede una torre. La linea di vista verso la base della torre forma con l'orizzontale un angolo di $${a}$ verso il basso, quella verso la cima un angolo di $${b}$ verso l'alto. Quanto è alta la torre, in metri?`,
];

const facingChain = ({ h, down, up }: Of<"facing">): Part[] => [
  picture(`L'orizzontale dal punto di osservazione divide la costruzione in due parti: quella sotto è alta $${h}$ m. I due triangoli rettangoli hanno in comune il cateto orizzontale, la distanza.`),
  piece<State>(
    RIGHT,
    (s) => ({ ...s, u: surd(h).div(tan(down)) }),
    (_, after) => `**La distanza.** Nel triangolo sotto, $${h}$ è opposto all'angolo di $${D(down)}$ e la distanza è adiacente: $\\dfrac{${h}}{\\tan ${D(down)}} = ${L(after.u)}$ m.`,
    [lengths("TRIG.SENO_COSENO", "u", () => tan(down).mul(h)), lengths("TRIG.SENO_COSENO", "u", () => surd(h).div(sin(down)))],
  ),
  piece<State>(
    RIGHT,
    (s) => ({ ...s, v: tan(up).mul(s.u) }),
    (s, after) => `**La parte sopra.** È opposta all'angolo di $${D(up)}$, e la distanza è adiacente: $${L(s.u)} \\cdot \\tan ${D(up)} = ${L(after.v)}$ m.`,
    [lengths("TRIG.SENO_COSENO", "v", (s) => s.u.div(tan(up))), lengths("TRIG.SENO_COSENO", "v", (s) => sin(up).mul(s.u)), lengths("TRIG.SENO_COSENO", "v", (s) => cos(up).mul(s.u))],
  ),
  piece<State>(null, (s) => ({ ...s, answer: s.v.add(h) }), (s, after) => `**In tutto.** $${h} + ${L(s.v)} = ${U(after.answer as Surd)}$.`),
];

// ───────────────────────────── livello 4: intervalli ─────────────────────────────

/** I quattro intervalli di un angolo acuto, come nell'esempio C11. */
const ZONES = [`$\\alpha < ${D(30)}$`, `$${D(30)} \\le \\alpha < ${D(45)}$`, `$${D(45)} \\le \\alpha < ${D(60)}$`, `$\\alpha \\ge ${D(60)}$`] as const;
/** In quale intervallo sta l'angolo con questa tangente, questo seno o questo coseno: confronti esatti sui quadrati. */
const zoneOf = (square: Rational, bounds: readonly (readonly [number, number])[]): number => bounds.filter(([n, d]) => square.cmp(Rational.of(n, d)) >= 0).length;
const tangentZone = (t: Rational): number => zoneOf(t.mul(t), [[1, 3], [1, 1], [3, 1]]);
const sineZone = (s: Rational): number => zoneOf(s.mul(s), [[1, 4], [1, 2], [3, 4]]);
/** Il coseno decresce: lo stesso confronto, con i versi rovesciati. */
const cosineZone = (c: Rational): number => [[3, 4], [1, 2], [1, 4]].filter(([n, d]) => c.mul(c).cmp(Rational.of(n as number, d as number)) <= 0).length;

interface IntervalStory {
  /** I due cateti dati come numeri (opposto e adiacente all'angolo). */
  readonly numbers: (high: number, wide: number) => string;
  /** Solo il rapporto: il cateto più corto come parte dell'altro. */
  readonly shareOfHigh: ((part: string) => string) | null;
  readonly shareOfWide: ((part: string) => string) | null;
  readonly angle: string;
  readonly high: string;
  readonly wide: string;
  readonly slope: string;
  readonly impossible: string;
}
const SUN = { angle: "l'angolo del sole sull'orizzonte", slope: "il raggio di sole", impossible: "è notte" };
const sunOf = (thing: string, the: string, own: string): IntervalStory => ({
  numbers: (high, wide) => `${thing} ${own} $${high}$ m proietta sul terreno orizzontale un'ombra lunga $${wide}$ m.`,
  shareOfHigh: (part) => `L'ombra di ${thing.toLowerCase()} è lunga ${part} della sua altezza.`,
  shareOfWide: (part) => `L'altezza di ${thing.toLowerCase()} è uguale ${part} della lunghezza della sua ombra.`,
  high: `l'altezza ${the}`,
  wide: "l'ombra",
  ...SUN,
});
const INTERVAL_STORIES: readonly IntervalStory[] = [
  sunOf("Un campanile", "del campanile", "alto"),
  sunOf("Un albero", "dell'albero", "alto"),
  sunOf("Una torre", "della torre", "alta"),
  {
    numbers: (high, wide) => `Una scala appoggiata a un muro verticale lo tocca a $${high}$ m di altezza e ha il piede a $${wide}$ m dal muro.`,
    shareOfHigh: null,
    shareOfWide: null,
    angle: "l'angolo della scala con il terreno orizzontale",
    high: "l'altezza a cui arriva",
    wide: "la distanza dal muro",
    slope: "la scala",
    impossible: `$\\alpha > ${D(90)}$`,
  },
];
/** «la metà», oppure «i 4/7» («gli 8/15»); con la preposizione «ai 4/7», «agli 8/15». */
const partText = (n: number, d: number, to = false): string => (n === 1 && d === 2 ? `${to ? "al" : ""}la metà` : `${to ? "a" : ""}${n === 8 ? "gli" : "i"} $\\dfrac{${n}}{${d}}$`);

/** L'intervallo in cui finisce chi sbaglia il confronto con √3 o con √3/3: quello dall'altra parte del valore. */
const ACROSS = [1, 0, 3, 2] as const;

/** Il confronto della tangente con i valori notevoli, intervallo per intervallo, scritto con i quadrati. */
function tangentComparison(t: Rational): string {
  const ratio = L(t);
  const square = t.isInteger() ? `${ratio}^2 = ${L(t.mul(t))}` : `\\left(${ratio}\\right)^2 = ${L(t.mul(t))}`;
  switch (tangentZone(t)) {
    case 0:
      return `$${ratio} < \\dfrac{\\sqrt3}{3}$, perché $${square} < \\dfrac13$`;
    case 1:
      return `$\\dfrac{\\sqrt3}{3} < ${ratio} < 1$, perché $${square} > \\dfrac13$`;
    case 2:
      return `$1 < ${ratio} < \\sqrt3$, perché $${square} < 3$`;
    default:
      return `$${ratio} > \\sqrt3$, perché $${square} > 3$`;
  }
}

function intervalChain({ story, a, b }: Of<"interval">): Part[] {
  const { high, wide, slope, impossible } = at(INTERVAL_STORIES, story);
  const t = Rational.of(a, b);
  const steep = a > b;
  const ratioLatex = L(t);
  return [
    picture(`${high.charAt(0).toUpperCase()}${high.slice(1)} è il cateto opposto ad $\\alpha$, ${wide} il cateto adiacente. L'angolo è acuto: sta tra $${D(0)}$ e $${D(90)}$.`, [answers("LOG.RISPOSTA_IMPLAUSIBILE", () => impossible)]),
    piece<State>(
      PYTHAGORAS,
      (s) => s,
      () => `**L'ipotenusa.** È ${slope}, che il testo non dà. Seno e coseno la contengono, la tangente no: si usa la tangente.`,
      // Il cateto più lungo preso come ipotenusa.
      [{ error: "GEO.PITAGORA_IPOTENUSA", apply: (s) => ({ ...s, zone: steep ? sineZone(t.inv()) : cosineZone(t) }) }],
    ),
    piece<State>(
      RIGHT,
      (s) => (s.zone >= 0 ? s : { ...s, u: surd(t) }),
      () => `**La tangente.** Opposto diviso adiacente: $\\tan\\alpha = ${ratioLatex}$.`,
      [lengths("TRIG.SENO_COSENO", "u", (s) => (s.zone >= 0 ? null : surd(t.inv())))],
    ),
    piece<State>(
      COMPARE,
      (s) => ({ ...s, answer: at(ZONES, s.zone >= 0 ? s.zone : tangentZone(s.u.toRational())) }),
      () =>
        `**Il confronto.** $\\tan ${D(30)} = \\dfrac{\\sqrt3}{3}$, $\\tan ${D(45)} = 1$, $\\tan ${D(60)} = \\sqrt3$. ${tangentComparison(t)}. La tangente cresce con l'angolo, quindi ${at(ZONES, tangentZone(t))}.`,
      [answers("CALC.CONFRONTO_NUMERI", (s) => (s.zone >= 0 ? null : at(ZONES, at(ACROSS, tangentZone(s.u.toRational())))))],
    ),
  ];
}

interface RadianStory {
  readonly text: (n: number, x: string) => string;
  readonly want: "opposite" | "adjacent";
  readonly letter: string;
  readonly roles: string;
  readonly long: string;
}
const RADIAN_STORIES: readonly RadianStory[] = [
  {
    text: (n, x) => `Il filo di un aquilone, ben teso, è lungo $${n}$ m e forma con il terreno orizzontale un angolo di $${x}$. L'altezza $h$ dell'aquilone, in metri, è tale che:`,
    want: "opposite",
    letter: "h",
    roles: "Il filo è l'ipotenusa, l'altezza $h$ è il cateto opposto all'angolo",
    long: "del filo",
  },
  {
    text: (n, x) => `Una scala lunga $${n}$ m è appoggiata a un muro verticale e forma con il terreno orizzontale un angolo di $${x}$. L'altezza $h$ a cui tocca il muro, in metri, è tale che:`,
    want: "opposite",
    letter: "h",
    roles: "La scala è l'ipotenusa, l'altezza $h$ è il cateto opposto all'angolo",
    long: "della scala",
  },
  {
    text: (n, x) => `Una scala lunga $${n}$ m è appoggiata a un muro verticale e forma con il terreno orizzontale un angolo di $${x}$. La distanza $d$ del suo piede dal muro, in metri, è tale che:`,
    want: "adjacent",
    letter: "d",
    roles: "La scala è l'ipotenusa, la distanza $d$ è il cateto adiacente all'angolo",
    long: "della scala",
  },
  {
    text: (n, x) => `Un cavo teso lungo $${n}$ m va dalla cima di un'antenna verticale al terreno orizzontale, con cui forma un angolo di $${x}$. La distanza $d$ tra il punto a terra e la base dell'antenna, in metri, è tale che:`,
    want: "adjacent",
    letter: "d",
    roles: "Il cavo è l'ipotenusa, la distanza $d$ è il cateto adiacente all'angolo",
    long: "del cavo",
  },
];
const radianText = (tenths: number): string => (tenths === 10 ? "1" : `${Math.floor(tenths / 10)}{,}${tenths % 10}`);

/** Quattro intervalli per l'angolo, con i due confronti che lo dimostrano sapendo solo che π sta tra 3 e 3,2. */
const RADIAN_ZONES = [
  { from: "0", to: "\\dfrac{\\pi}{6}", why: "$\\pi > 3$ dà $\\dfrac{\\pi}{6} > 0{,}5$" },
  { from: "\\dfrac{\\pi}{6}", to: "\\dfrac{\\pi}{4}", why: "$\\pi < 3{,}2$ dà $\\dfrac{\\pi}{6} < 0{,}54$ e $\\pi > 3$ dà $\\dfrac{\\pi}{4} > 0{,}75$" },
  { from: "\\dfrac{\\pi}{4}", to: "\\dfrac{\\pi}{3}", why: "$\\pi < 3{,}2$ dà $\\dfrac{\\pi}{4} < 0{,}8$ e $\\pi > 3$ dà $\\dfrac{\\pi}{3} > 1$" },
  { from: "\\dfrac{\\pi}{3}", to: "\\dfrac{\\pi}{2}", why: "$\\pi < 3{,}2$ dà $\\dfrac{\\pi}{3} < 1{,}07$ e $\\pi > 3$ dà $\\dfrac{\\pi}{2} > 1{,}5$" },
] as const;
const radianZone = (tenths: number): number => (tenths < 5 ? 0 : tenths < 8 ? 1 : tenths <= 10 ? 2 : 3);

/** I limiti del cateto quando l'angolo sta in un intervallo tra 0°, 30°, 45°, 60°, 90°. */
function radianOption(letter: string, n: number, want: "opposite" | "adjacent", zone: number): string {
  // Il coseno decresce: l'intervallo degli angoli si legge al contrario.
  const k = want === "opposite" ? zone : 3 - zone;
  const bounds = [Surd.ZERO, sin(30).mul(n), sin(45).mul(n), sin(60).mul(n), surd(n)];
  return k === 0 ? `$${letter} < ${L(at(bounds, 1))}$` : `$${L(at(bounds, k))} < ${letter} < ${L(at(bounds, k + 1))}$`;
}

function radianChain({ story, n, tenths }: Of<"radian">): Part[] {
  const { want, letter, roles, long } = at(RADIAN_STORIES, story);
  const x = radianText(tenths);
  const name = want === "opposite" ? "\\sin" : "\\cos";
  const zone = radianZone(tenths);
  const { from, to, why } = at(RADIAN_ZONES, zone);
  const edges = [0, 30, 45, 60, 90] as const;
  const [first, last] = [at(edges, zone), at(edges, zone + 1)];
  const [low, high] = want === "opposite" ? [first, last] : [last, first];
  const f = want === "opposite" ? sin : cos;
  return [
    picture(`${roles}: è più corto ${long}, quindi $${letter} < ${n}$.`, [answers("LOG.RISPOSTA_IMPLAUSIBILE", () => `$${letter} > ${n}$`)]),
    piece<State>(
      ANGLES,
      (s) => s,
      () => `**L'angolo.** ${tenths === 10 ? "$1$ radiante è $\\dfrac{180^{\\circ}}{\\pi}$, circa $57^{\\circ}$" : `$${x}$ radianti sono $${x} \\cdot \\dfrac{180^{\\circ}}{\\pi}$, circa $${Math.round((18 * tenths) / Math.PI)}^{\\circ}$`}, non $${x}^{\\circ}$.`,
      [{ error: "TRIG.GRADI_RADIANTI", apply: (s) => ({ ...s, zone: 0 }) }],
    ),
    piece<State>(
      COMPARE,
      (s) => (s.zone >= 0 ? s : { ...s, zone }),
      () => `**Il confronto.** $${from} < ${x} < ${to}$, perché ${why}. L'angolo sta tra $${D(first)}$ e $${D(last)}$.`,
      [{ error: "CALC.CONFRONTO_NUMERI", apply: (s) => (s.zone >= 0 ? null : { ...s, zone: at(ACROSS, zone) }) }],
    ),
    piece<State>(
      RIGHT,
      (s) => ({ ...s, answer: radianOption(letter, n, want, s.zone) }),
      () =>
        `**${want === "opposite" ? "Il seno" : "Il coseno"}.** $${letter} = ${n} ${name} ${x}$. ${want === "opposite" ? "Il seno cresce" : "Il coseno decresce"} tra $${D(0)}$ e $${D(90)}$, quindi $${n} ${name} ${D(low)} < ${letter} < ${n} ${name} ${D(high)}$, cioè $${L(f(low).mul(n))} < ${letter} < ${L(f(high).mul(n))}$.`,
      [answers("TRIG.SENO_COSENO", (s) => radianOption(letter, n, want === "opposite" ? "adjacent" : "opposite", s.zone))],
    ),
  ];
}

// ───────────────────────────── livello 5: due triangoli ─────────────────────────────

const RIVERS = [
  (d: number, a: string, b: string): string => `Le rive di un fiume sono parallele. Da due punti $A$ e $B$ della stessa riva, distanti $${d}$ m, si vede un albero $C$ sulla riva opposta: $C\\hat AB = ${a}$ e $A\\hat BC = ${b}$. Quanto è largo il fiume, in metri?`,
  (d: number, a: string, b: string): string => `Una strada è rettilinea. Da due suoi punti $A$ e $B$, distanti $${d}$ m, si vede una casa $C$, con $C\\hat AB = ${a}$ e $A\\hat BC = ${b}$. Quanto dista la casa dalla strada, in metri?`,
];

/** Il seno di un angolo, con il conto se non è notevole: \sin 75° = (√6 + √2)/4. */
const sineText = (d: number): string => `\\sin ${D(d)} = ${L(sin(d))}`;

/** Il lato dal teorema dei seni (u), poi l'altezza con il seno: gli stessi due passi per il fiume e per la torre. */
const sinesPart = (d: number, opposite: number, third: number, side: string, wrongSine: Surd): Part =>
  piece<State>(
    ANY,
    (s) => ({ ...s, u: sin(opposite).mul(d).div(sin(third)) }),
    (_, after) =>
      `**Il teorema dei seni.** $\\dfrac{\\overline{${side}}}{\\sin ${D(opposite)}} = \\dfrac{${d}}{\\sin ${D(third)}}$, con $${sineText(opposite)}$ e $${sineText(third)}$. Quindi $\\overline{${side}} = \\dfrac{${d} \\sin ${D(opposite)}}{\\sin ${D(third)}} = ${U(after.u)}$.`,
    [
      lengths("ALG.COEFFICIENTE_INVERTITO", "u", () => sin(third).mul(d).div(sin(opposite))),
      lengths("TRIG.SOMMA_ARGOMENTI", "u", () => (wrongSine.sign() > 0 ? sin(opposite).mul(d).div(wrongSine) : null)),
    ],
  );
const heightPart = (angle: number, triangle: string, side: string): Part =>
  piece<State>(
    RIGHT,
    (s) => ({ ...s, answer: sin(angle).mul(s.u) }),
    (s, after) => `**L'altezza.** Nel triangolo $${triangle}$, rettangolo in $H$, $\\overline{${side}}$ è l'ipotenusa e l'altezza è opposta all'angolo di $${D(angle)}$: $${factor(s.u)} \\cdot ${factor(sin(angle))} = ${U(after.answer as Surd)}$.`,
    [answers("TRIG.SENO_COSENO", (s) => cos(angle).mul(s.u)), answers("GEO.LATO_ALTEZZA", (s) => s.u)],
  );

const riverChain = ({ d, alpha, beta }: Of<"river">): Part[] => {
  const gamma = 180 - alpha - beta;
  return [
    picture(`La lunghezza cercata è l'altezza $CH$ del triangolo $ABC$ relativa alla base $AB$. Il terzo angolo è $A\\hat CB = ${D(180)} - ${D(alpha)} - ${D(beta)} = ${D(gamma)}$. Prima si trova $\\overline{AC}$, poi $\\overline{CH}$.`),
    sinesPart(d, beta, gamma, "AC", sin(alpha).add(sin(beta))),
    heightPart(alpha, "AHC", "AC"),
  ];
};

const towerChain = ({ d, alpha, beta }: Of<"tower">): Part[] => [
  picture(`Chiamo $A$ e $B$ i due punti, $T$ la cima e $H$ la base. L'angolo di $${D(beta)}$ in $B$ è esterno al triangolo $ABT$: l'angolo in $T$ è $${D(beta)} - ${D(alpha)} = ${D(beta - alpha)}$. Prima si trova $\\overline{BT}$, poi l'altezza.`),
  sinesPart(d, alpha, beta - alpha, "BT", sin(beta).sub(sin(alpha))),
  heightPart(beta, "BHT", "BT"),
];

const FIELDS = [
  (a: number, b: number, g: string, t: string, want: string): string => `Un campo ha la forma di un quadrilatero $ABCD$. Sono noti $\\overline{AB} = ${a}$ m, $\\overline{AD} = ${b}$ m, $D\\hat AB = ${g}$, $B\\hat CD = ${D(90)}$ e $C\\hat BD = ${t}$. Quanto è lungo il lato $${want}$, in metri?`,
  (a: number, b: number, g: string, t: string, want: string): string => `Un cortile $ABCD$ ha quattro lati. Si misurano $\\overline{AB} = ${a}$ m, $\\overline{AD} = ${b}$ m, $D\\hat AB = ${g}$ e $C\\hat BD = ${t}$; l'angolo in $C$ è retto. Quanto misura $\\overline{${want}}$, in metri?`,
];

const fieldChain = ({ a, b, gamma, angle, want }: Of<"field">): Part[] => {
  const square = a * a + b * b - (gamma === 60 ? a * b : -a * b);
  const f = want === "CD" ? sin : cos;
  const name = want === "CD" ? "\\sin" : "\\cos";
  return [
    picture("La diagonale $BD$ divide la figura in due triangoli: di $ABD$ si conoscono due lati e l'angolo compreso, $BCD$ è rettangolo in $C$ e ha per ipotenusa $BD$."),
    piece<State>(
      ANY,
      (s) => ({ ...s, u: Surd.sqrt(square) }),
      (_, after) => `**La diagonale.** Teorema del coseno, con $\\cos ${D(gamma)} = ${gamma === 60 ? "\\dfrac12" : "-\\dfrac12"}$: $\\overline{BD}^2 = ${a}^2 + ${b}^2 - 2 \\cdot ${a} \\cdot ${b} \\cdot ${gamma === 60 ? "\\dfrac12" : "\\left(-\\dfrac12\\right)"} = ${a * a + b * b} ${gamma === 60 ? "-" : "+"} ${a * b} = ${square}$, quindi $\\overline{BD} = ${L(after.u)}$ m.`,
      [
        {
          ...lengths("TRIG.SENO_COSENO", "u", () => Surd.sqrt(a * a + b * b)),
          late: true,
          note: `Questo è il teorema di Pitagora, che vale solo nei triangoli **rettangoli**. In $ABD$ l'angolo tra i due lati noti è di $${D(gamma)}$: serve il teorema del coseno, con il termine $- 2 \\cdot ${a} \\cdot ${b} \\cdot \\cos ${D(gamma)}$.`,
        },
        gamma === 120
          ? // Il segno del coseno dell'angolo ottuso perso.
            lengths("TRIG.SEGNO_QUADRANTE", "u", () => Surd.sqrt(a * a + b * b - a * b))
          : // (a² + b² − 2ab) · cos γ.
            lengths("CALC.PRECEDENZA", "u", () => Surd.sqrt(Rational.of((a - b) ** 2, 2))),
      ],
    ),
    piece<State>(
      RIGHT,
      (s) => ({ ...s, answer: f(angle).mul(s.u) }),
      (s, after) => `**Il lato.** Nel triangolo $BCD$ il lato $${want}$ è ${want === "CD" ? "opposto" : "adiacente"} all'angolo di $${D(angle)}$: $${L(s.u)} ${name} ${D(angle)} = ${L(s.u)} \\cdot ${L(f(angle))} = ${U(after.answer as Surd)}$.`,
      [
        answers("TRIG.SENO_COSENO", (s) => (want === "CD" ? cos : sin)(angle).mul(s.u)),
        answers("ALG.COEFFICIENTE_INVERTITO", (s) => s.u.div(f(angle))),
        answers("TRIG.SENO_COSENO", (s) => tan(angle).mul(s.u)),
      ],
    ),
  ];
};

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

function chainOf(model: Model, level: Level): Part[] {
  switch (model.form) {
    case "right":
      return rightChain(model);
    case "broken":
      return brokenChain(model);
    case "approach":
      return approachChain(model, level === 4);
    case "antenna":
      return antennaChain(model);
    case "facing":
      return facingChain(model);
    case "interval":
      return intervalChain(model);
    case "radian":
      return radianChain(model);
    case "river":
      return riverChain(model);
    case "tower":
      return towerChain(model);
    case "field":
      return fieldChain(model);
  }
}

const sameValue = (a: Value, b: Value): boolean => (typeof a === "string" || typeof b === "string" ? a === b : a.eq(b));
const solve = (model: Model, level: Level): Composite<Value> | null =>
  compose<State, Value>(
    START,
    chainOf(model, level),
    ({ answer }) => (answer === null || typeof answer === "string" || (answer.sign() > 0 && isTidyMeasure(plain(answer), MAX_INTEGER, MAX_DENOMINATOR)) ? answer : null),
    (correct, candidates: readonly WrongCandidate<Value>[]) => distinctWrong(correct, candidates, sameValue),
  );

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["right", "right", "broken"],
  3: ["approach", "antenna", "facing"],
  4: ["interval", "interval", "interval", "radian", "radian", "approach"],
  5: ["river", "river", "tower", "field", "field"],
};

/** Rapporti tra i cateti vicini a √3 ma più grandi: i loro inversi sono vicini a √3/3 ma più piccoli. */
const STEEP = [[2, 1], [7, 4], [9, 5], [11, 6], [13, 7], [15, 8]] as const;
/** I rapporti tra i cateti tra 1 e √3: l'angolo sta tra 45° e 60° (o tra 30° e 45°, se si scambiano). */
const GENTLE = [[5, 4], [4, 3], [3, 2], [6, 5], [7, 5], [8, 5], [9, 7], [7, 6]] as const;
/** Due lati e l'angolo compreso che danno un terzo lato intero, con 60° e con 120°. */
const COSINES: Readonly<Record<60 | 120, readonly (readonly [number, number])[]>> = {
  60: [[5, 8], [3, 8], [7, 15], [8, 15], [5, 21], [16, 21], [10, 16], [6, 16], [9, 24], [15, 24], [14, 30], [16, 30], [20, 32], [12, 32]],
  120: [[3, 5], [7, 8], [5, 16], [6, 10], [9, 15], [14, 16], [12, 20], [10, 32], [15, 25], [21, 24], [18, 30], [11, 24], [7, 33]],
};

function buildForm(form: Form, level: Level, rng: Rng_): Model | null {
  switch (form) {
    case "right": {
      const story = rng.int(0, RIGHT_STORIES.length - 1);
      const { lo, hi, step } = at(RIGHT_STORIES, story);
      // Le due storie con la scala: a 30° scivolerebbe.
      const ladder = story < 2;
      return { form, story, n: lo + step * rng.int(0, Math.floor((hi - lo) / step)), angle: ladder ? 60 : rng.pick([30, 60] as const) };
    }
    case "broken": {
      const [n, angle] = [rng.int(3, 18), rng.pick([30, 45, 60] as const)];
      // Un albero credibile: non più alto di 36 metri.
      return tan(angle).add(cos(angle).inv()).mul(n).toNumber() <= 36 ? { form, story: rng.int(0, BROKEN.length - 1), n, angle } : null;
    }
    case "approach":
      return { form, story: rng.int(0, THINGS.length - 1), d: level === 4 ? 2 * rng.int(4, 40) : rng.int(8, 60), alpha: rng.pick([15, 30] as const) };
    case "antenna": {
      const [alpha, beta] = rng.pick([[30, 45], [45, 60], [30, 60]] as const);
      return { form, story: rng.int(0, ANTENNAS.length - 1), s: rng.int(6, 40), alpha, beta };
    }
    case "facing":
      return { form, story: rng.int(0, FACINGS.length - 1), h: rng.int(4, 24), down: rng.pick([30, 45, 60] as const), up: rng.pick([30, 45, 60] as const) };
    case "interval": {
      // Metà delle volte l'angolo sta in uno dei due intervalli centrali: prima la giusta era sempre un estremo (D01-04).
      const extreme = rng.pick(STEEP);
      const middle = rng.fork("centro");
      const [a, b] = middle.bool() ? middle.pick(GENTLE) : extreme;
      const story = rng.int(0, INTERVAL_STORIES.length - 1);
      const sun = at(INTERVAL_STORIES, story).shareOfHigh !== null;
      // Una scala troppo poco ripida scivola: lì il cateto lungo è sempre l'altezza.
      const steep = !sun || rng.bool();
      const share = sun && rng.bool();
      const k = share ? 0 : rng.int(1, 20);
      // Altezze credibili: una scala tra 4 e 12 metri, un albero fino a 30, un campanile o una torre tra 10 e 60.
      const [low, high] = !sun ? [4, 12] : story === 1 ? [4, 30] : [10, 60];
      const height = (steep ? a : b) * k;
      return share || (height >= low && height <= high) ? { form, story, a: steep ? a : b, b: steep ? b : a, k } : null;
    }
    case "radian": {
      const [story, n, near] = [rng.int(0, RADIAN_STORIES.length - 1), 2 * rng.int(2, 15), rng.pick([10, 10, 9] as const)];
      // Anche angoli lontani da 1 radiante, così la giusta non è sempre lo stesso intervallo (D01-04). Una scala poco ripida scivola.
      const other = rng.fork("angolo");
      const ladder = story === 1 || story === 2;
      return { form, story, n, tenths: other.bool(ladder ? 0.5 : 0.7) ? other.pick(ladder ? ([12, 13] as const) : ([4, 6, 7, 12, 13] as const)) : near };
    }
    case "river": {
      const [alpha, beta] = [rng.pick([30, 60, 75] as const), rng.pick([30, 45, 60, 75, 105] as const)];
      return alpha + beta < 180 && alpha + beta !== 90 ? { form, story: rng.int(0, RIVERS.length - 1), d: 10 * rng.int(2, 20), alpha, beta } : null;
    }
    case "tower": {
      const [alpha, beta] = rng.pick([[45, 60], [30, 60], [30, 75], [45, 75], [60, 75]] as const);
      // Quando β è il doppio di α il triangolo è isoscele: è l'esercizio del livello 3.
      return beta === 2 * alpha ? null : { form, story: rng.int(0, THINGS.length - 1), d: 2 * rng.int(4, 30), alpha, beta };
    }
    case "field": {
      const gamma = rng.pick([60, 120] as const);
      const [p, q] = rng.pick(COSINES[gamma]);
      const [a, b] = rng.bool() ? [p, q] : [q, p];
      return { form, story: rng.int(0, FIELDS.length - 1), a, b, gamma, angle: rng.pick([30, 60] as const), want: rng.pick(["CD", "BC"] as const) };
    }
  }
}

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function buildModel(level: Level, rng: Rng_): { readonly model: Model; readonly composite: Composite<Value> } {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(form, level, rng);
    const composite = model && solve(model, level);
    // Negli intervalli centrali la quarta sbagliata è quella di chi fa due errori insieme.
    const count = composite && (model?.form === "interval" || model?.form === "radian" ? tolWrongsOf(composite).length : composite.count);
    if (model && composite && count !== null && count >= (level >= 4 ? 4 : 3)) return { model, composite };
  }
}

const optionText = (value: Value): string => (typeof value === "string" ? value : `$${U(value)}$`);
const answerOf = (level: Level, composite: Composite<Value>): AnswerSpec =>
  level === 4
    ? { kind: "choice", correct: optionText(composite.correct), wrong: tolWrongsOf(composite).map((item) => ({ ...item, value: optionText(item.value) })) }
    : // Fuori dal livello 4 nessuna catena produce un testo.
      { kind: "number", mode: exact, correct: lengthExpr(composite.correct as Surd), wrong: composite.wrong.map((item) => ({ ...item, value: lengthExpr(item.value as Surd) })) };

// ───────────────────────────── testo e indizi ─────────────────────────────

const EXACT = "Scrivi il valore esatto, con le radici se servono.";

function promptOf(model: Model, level: Level): string {
  switch (model.form) {
    case "right":
      return `${at(RIGHT_STORIES, model.story).text(model.n, D(model.angle))} ${EXACT}`;
    case "broken":
      return `${at(BROKEN, model.story)(model.n, D(model.angle))} ${EXACT}`;
    case "approach":
    case "tower": {
      const { of, it, high } = at(THINGS, model.story);
      const second = model.form === "approach" ? 2 * model.alpha : model.beta;
      const seen = `Da un punto del terreno orizzontale si vede la cima ${of} sotto un angolo di $${D(model.alpha)}$ con l'orizzontale. Avvicinandosi di $${model.d}$ m l'angolo diventa di $${D(second)}$.`;
      return level === 4 ? `${seen} L'altezza ${of.replace("di un ", it.startsWith("l'") ? "dell'" : "del ").replace("di una ", "della ")} è:` : `${seen} Quanto è ${high} ${it}, in metri? ${EXACT}`;
    }
    case "antenna":
      return `${at(ANTENNAS, model.story)(model.s, D(model.alpha), D(model.beta))} ${EXACT}`;
    case "facing":
      return `${at(FACINGS, model.story)(model.h, D(model.down), D(model.up))} ${EXACT}`;
    case "interval": {
      const { numbers, shareOfHigh, shareOfWide, angle } = at(INTERVAL_STORIES, model.story);
      const { a, b, k } = model;
      const share = a > b ? shareOfHigh?.(partText(b, a)) : shareOfWide?.(partText(a, b, true));
      return `${k === 0 && share !== undefined ? share : numbers(a * k, b * k)} Detto $\\alpha$ ${angle}, si ha:`;
    }
    case "radian":
      return at(RADIAN_STORIES, model.story).text(model.n, `${radianText(model.tenths)}$ ${model.tenths === 10 ? "radiante" : "radianti"}`).replace(/(radiante|radianti)\$/, "$1");
    case "river":
      return `${at(RIVERS, model.story)(model.d, D(model.alpha), D(model.beta))} ${EXACT}`;
    case "field":
      return `${at(FIELDS, model.story)(model.a, model.b, D(model.gamma), D(model.angle), model.want)} ${EXACT}`;
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "right":
      return ["Fai un disegno: dov'è l'angolo retto? Quale lato è l'ipotenusa?", "Rispetto all'angolo dato, il lato che conosci e quello che cerchi sono opposto, adiacente o ipotenusa? Da lì scegli tra seno, coseno e tangente."];
    case "broken":
      return ["L'altezza di prima è fatta di due pezzi: quali?", "Il pezzo in piedi è un cateto (usa la tangente), quello caduto è l'ipotenusa."];
    case "approach":
      return ["Disegna i due punti di osservazione e la cima. Quanto misurano gli angoli del triangolo che formano?", "Quel triangolo è isoscele: la distanza dal secondo punto alla cima la conosci già."];
    case "antenna":
      return ["Quanti triangoli rettangoli ci sono, e quale lato hanno in comune?", "Calcola con la tangente l'altezza della cima e quella del piede, poi sottrai."];
    case "facing":
      return ["Traccia l'orizzontale dal punto di osservazione: divide la costruzione in due parti.", "Dalla parte sotto, che conosci, ricavi la distanza; con la distanza trovi la parte sopra."];
    case "interval":
      return ["Dei due segmenti che conosci, ce n'è uno che è l'ipotenusa?", "Scrivi $\\tan\\alpha$ e confrontala con $\\tan 30^{\\circ}$, $\\tan 45^{\\circ}$ e $\\tan 60^{\\circ}$. Per confrontare un numero con $\\sqrt3$ si confrontano i quadrati."];
    case "radian":
      return ["Quanti gradi sono, più o meno?", "Trova tra quali angoli notevoli sta, poi usa il seno (o il coseno) di quegli angoli: uno cresce, l'altro decresce."];
    case "river":
      return ["La lunghezza cercata è un'altezza del triangolo $ABC$.", "Trova il terzo angolo, poi il lato $AC$ con il teorema dei seni; l'altezza è un cateto di un triangolo rettangolo con ipotenusa $AC$."];
    case "tower":
      return ["Il triangolo con i due punti di osservazione e la cima ha un lato noto: quanto misurano i suoi angoli?", "L'angolo nella cima è la differenza dei due angoli del testo. Con il teorema dei seni trovi la distanza dalla cima al secondo punto, poi l'altezza."];
    case "field":
      return ["Quale segmento divide la figura in due triangoli che sai risolvere?", "Trova $BD$ con il teorema del coseno. Nel triangolo rettangolo $BCD$ è l'ipotenusa."];
  }
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

const radiansOf = (d: number): number => (d * Math.PI) / 180;
const inDegrees = (y: number, x: number): number => (Math.atan2(y, x) * 180) / Math.PI;

/** Con la risposta al suo posto, gli angoli misurati sulle coordinate sono quelli del testo. */
function anglesMatch(model: Exclude<Model, { form: "interval" | "radian" }>, x: number): boolean {
  switch (model.form) {
    case "right": {
      const { given, want } = at(RIGHT_STORIES, model.story);
      const sides: Partial<Record<Side, number>> = { [given]: model.n, [want]: x };
      const leg = (known: number | undefined): number => Math.sqrt((sides.hypotenuse ?? 0) ** 2 - (known ?? 0) ** 2);
      const [wide, high] = [sides.adjacent ?? leg(sides.opposite), sides.opposite ?? leg(sides.adjacent)];
      return close(inDegrees(high, wide), model.angle);
    }
    case "broken": {
      // Il punto di rottura è alla stessa distanza dalla cima di adesso e da quella di prima: si trova per bisezione.
      const tip: Point = [model.n, 0];
      let [low, high] = [0, x];
      for (let i = 0; i < 80; i++) {
        const middle = (low + high) / 2;
        if (distance([0, middle], tip) < x - middle) low = middle;
        else high = middle;
      }
      return close(angleAt(tip, [0, 0], [0, low]), model.angle);
    }
    case "approach":
    case "tower": {
      const beta = model.form === "approach" ? 2 * model.alpha : model.beta;
      const near = x / Math.tan(radiansOf(beta));
      return close(angleAt([near + model.d, 0], [0, 0], [0, x]), model.alpha);
    }
    case "antenna": {
      const foot = meet([model.s, 0], 180 - model.alpha, [0, 0], 90);
      return close(angleAt([model.s, 0], [0, 0], [0, foot[1] + x]), model.beta);
    }
    case "facing": {
      const eye: Point = [0, model.h];
      const base = meet(eye, -model.down, [0, 0], 0);
      return close(angleAt(eye, [1, model.h], [base[0], x]), model.up);
    }
    case "river":
      return close(meet([0, 0], model.alpha, [model.d, 0], 180 - model.beta)[1], x);
    case "field": {
      const [b, d]: [Point, Point] = [[model.a, 0], [model.b * Math.cos(radiansOf(model.gamma)), model.b * Math.sin(radiansOf(model.gamma))]];
      const diagonal = distance(b, d);
      const other = Math.sqrt(diagonal ** 2 - x ** 2);
      return close(model.want === "CD" ? inDegrees(x, other) : inDegrees(other, x), model.angle);
    }
  }
}

function verify(exercise: Exercise): boolean {
  const { model, composite } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  if (model.form === "interval") {
    // L'angolo vero, misurato: è in un solo intervallo, quello dell'opzione giusta.
    const angle = inDegrees(model.a, model.b);
    const zone = [30, 45, 60].filter((bound) => angle >= bound).length;
    return answer.kind === "choice" && answer.correct === ZONES[zone] && answer.wrong.filter(({ value }) => (ZONES as readonly string[]).includes(value)).length === 3;
  }
  if (model.form === "radian") {
    const { want, letter } = at(RADIAN_STORIES, model.story);
    const x = model.tenths / 10;
    const value = model.n * (want === "opposite" ? Math.sin(x) : Math.cos(x));
    const bounds = [0, 0.5, Math.SQRT1_2, Math.sqrt(0.75), 1].map((f) => f * model.n);
    const k = bounds.filter((bound) => value > bound).length - 1;
    return answer.kind === "choice" && answer.correct === radianOption(letter, model.n, "opposite", k);
  }
  if (answer.kind === "number") return anglesMatch(model, evaluate(answer.correct));
  // Al livello 4: solo il valore dell'opzione giusta rimette a posto gli angoli.
  const number = (value: Value): number | null => (typeof value === "string" ? null : value.toNumber());
  const right = number(composite.correct);
  return (
    answer.kind === "choice" &&
    right !== null &&
    answer.correct === optionText(composite.correct) &&
    anglesMatch(model, right) &&
    composite.wrong.every(({ value }) => {
      const wrong = number(value);
      return wrong === null || !anglesMatch(model, wrong);
    })
  );
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A09",
  lesson: "V1.M15.L05",
  title: "Trigonometria nei problemi",
  levels: [2, 3, 4, 5],
  parts: [RIGHT, ANY, ANGLES, ADDITION, PYTHAGORAS, COMPARE],
  errors: [
    "TRIG.SENO_COSENO", "ALG.COEFFICIENTE_INVERTITO", "GEO.PITAGORA_IPOTENUSA", "ALG.RADICE_SOMMA", "GEO.LATO_ALTEZZA", "CALC.CONFRONTO_NUMERI", "TRIG.GRADI_RADIANTI",
    "TRIG.SOMMA_ARGOMENTI", "TRIG.SEGNO_QUADRANTE", "CALC.PRECEDENZA", "LOG.RISPOSTA_IMPLAUSIBILE", "LOG.DATI_INSUFFICIENTI",
  ],
  limits: { maxInteger: MAX_INTEGER, maxDenominator: MAX_DENOMINATOR },
  generate: ({ level, rng }): ExerciseDraft => {
    const { model, composite } = buildModel(level, rng);
    return { prompt: promptOf(model, level), answer: answerOf(level, composite), steps: composite.steps, hints: hintsOf(model) };
  },
  verify,
});
