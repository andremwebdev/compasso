// V1.M11.A08.g1 — Ordinare i passi delle costruzioni con riga e compasso (risposta: riordino).
//
// È il generatore di riferimento per i riordini (REGOLE.md, «Come replicare un generatore»).
//
// Costruzione all'indietro: il modello è la costruzione (quale, con quali lettere, con quale formulazione);
// `draftOf` scrive i passi nell'ordine giusto. Il rng sceglie costruzione e lettere, non l'ordine: lo mescola
// l'app (`orderingStart`). Ogni passo nomina un punto, un arco o una retta costruiti al passo prima («lo
// stesso raggio», «il precedente», «la retta s»), così l'ordine giusto è uno solo; due archi indipendenti
// (centri diversi, stesso raggio) stanno nello stesso passo. Il primo elemento («Sono dati…») è fisso.
//
// Livello 1: una costruzione in tre passi più i dati: asse di un segmento, bisettrice di un angolo,
//            perpendicolare per un punto fuori dalla retta o su di essa. I punti hanno già il loro nome.
// Livello 2: cinque passi più i dati, con i punti da nominare lungo la strada: punto medio (attraverso
//            l'asse), bisettrice con gli archi uno per volta, distanza di un punto da una retta (il piede H
//            della perpendicolare).
// Livello 3: due costruzioni concatenate, sei passi più i dati: la parallela (perpendicolare alla
//            perpendicolare, come nella lezione V1.M11.L08) e l'angolo di 45° (perpendicolare, poi bisettrice
//            dell'angolo retto).
//
// Errore tipico: GEO.COSTRUZIONE_ORDINE per ogni ordine sbagliato (un passo che usa un punto, un arco o una
// retta che non è ancora stato costruito).
//
// Verifica: ogni passo dichiara che cosa usa e che cosa crea, e come (archi, rette, intersezioni). `verify`
// rifà la costruzione con le coordinate, in virgola mobile, seguendo i passi nell'ordine giusto: controlla
// che ogni passo usi solo oggetti già costruiti e che il risultato sia davvero l'asse, il punto medio, la
// bisettrice, la perpendicolare, la parallela o l'angolo di 45°.

import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext } from "../../../esercizi";
import { Rng } from "../../../motore/random/rng";

const CODE = "V1.M11.A08.g1";
type Rng_ = GeneratorContext["rng"];

// ───────────────────────────── il modello ─────────────────────────────

/** Le operazioni con riga e compasso, sugli oggetti con un nome (punti, archi, rette). */
type Op =
  /** Arco di centro `center` con raggio `k` volte la distanza tra `of[0]` e `of[1]` (oppure uguale al raggio di un arco già tracciato). */
  | { readonly op: "circle"; readonly name: string; readonly center: string; readonly radius: { readonly k: number; readonly of: readonly [string, string] } | { readonly sameAs: string } }
  /** Un raggio scelto ma non ancora usato («apri il compasso…»): vale come arco senza centro. */
  | { readonly op: "radius"; readonly name: string; readonly k: number; readonly of: readonly [string, string] }
  /** Arco di centro `center` con un raggio già scelto. */
  | { readonly op: "circleWith"; readonly name: string; readonly center: string; readonly radius: string }
  /** I punti d'incontro di due archi (o di un arco e una retta): `names` nell'ordine stabilito da `pick`. */
  | { readonly op: "meet"; readonly a: string; readonly b: string; readonly names: readonly string[]; readonly pick: Pick }
  /** La retta (o la semiretta) per due punti. */
  | { readonly op: "line"; readonly name: string; readonly p: string; readonly q: string }
  /** Il punto d'incontro di due rette. */
  | { readonly op: "cross"; readonly name: string; readonly a: string; readonly b: string };

/** Quale dei due punti d'incontro tenere, o in che ordine nominarli. */
type Pick =
  | { readonly kind: "both"; readonly along: string } // tutti e due, nell'ordine della direzione della retta `along` (o da sinistra a destra)
  | { readonly kind: "farFrom"; readonly point: string } // quello più lontano da `point`
  | { readonly kind: "nearTo"; readonly point: string }; // quello più vicino a `point`

interface Step {
  /** Il testo dell'elemento (con le lettere in $…$) e il perché, per la soluzione. */
  readonly text: string;
  readonly why: string;
  readonly ops: readonly Op[];
}

type Construction = "axis" | "bisector" | "perpendicularOut" | "perpendicularOn" | "midpoint" | "bisectorSplit" | "distance" | "parallel" | "angle45";

interface Model {
  readonly construction: Construction;
  /** Le lettere: quelle date e quelle nuove, già scelte. */
  readonly names: Readonly<Record<string, string>>;
  /** Due formulazioni equivalenti del raggio «più grande della metà». */
  readonly wording: 0 | 1;
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const PAIRS: readonly (readonly [string, string])[] = [
  ["A", "B"],
  ["C", "D"],
  ["E", "F"],
  ["M", "N"],
  ["R", "S"],
  ["H", "K"],
];
const LINES: readonly string[] = ["r", "s", "t", "a", "b"];
const POOL = "ABCDEFGHKLMNPQRSTUVZ".split("");

/** I ruoli di ogni costruzione: quali lettere date (punti) e quante lettere nuove. */
const ROLES: Readonly<Record<Construction, { readonly given: "segment" | "angle" | "pointLine"; readonly fresh: readonly string[] }>> = {
  axis: { given: "segment", fresh: ["P", "Q"] },
  midpoint: { given: "segment", fresh: ["P", "Q", "M"] },
  bisector: { given: "angle", fresh: ["A", "B", "P"] },
  bisectorSplit: { given: "angle", fresh: ["A", "B", "P"] },
  perpendicularOut: { given: "pointLine", fresh: ["A", "B", "Q"] },
  perpendicularOn: { given: "pointLine", fresh: ["A", "B", "Q"] },
  distance: { given: "pointLine", fresh: ["A", "B", "Q", "H"] },
  parallel: { given: "pointLine", fresh: ["A", "B", "Q", "C", "D", "R"] },
  angle45: { given: "pointLine", fresh: ["A", "B", "Q", "C", "E"] },
};

function buildModel(level: number, rng: Rng_): Model {
  const construction: Construction =
    level === 1 ? rng.pick(["axis", "bisector", "perpendicularOut", "perpendicularOn"] as const) : level === 2 ? rng.pick(["midpoint", "bisectorSplit", "distance"] as const) : rng.pick(["parallel", "angle45"] as const);
  const role = ROLES[construction];
  const names: Record<string, string> = {};
  if (role.given === "segment") [names["X"], names["Y"]] = rng.pick(PAIRS) as [string, string];
  else if (role.given === "angle") {
    [names["X"], names["Y"]] = rng.pick(PAIRS) as [string, string];
    names["V"] = rng.pick(POOL.filter((l) => l !== names["X"] && l !== names["Y"]));
  } else {
    names["P"] = rng.pick(["P", "O", "C", "T"]);
    // La retta data e, nelle costruzioni concatenate, la perpendicolare costruita.
    [names["r"], names["s"]] = rng.sample(LINES, 2) as [string, string];
  }
  const used = new Set(Object.values(names));
  const fresh = rng.sample(
    POOL.filter((l) => !used.has(l)),
    role.fresh.length,
  );
  role.fresh.forEach((key, i) => {
    names[key] = fresh[i] as string;
  });
  return { construction, names, wording: rng.pick([0, 1] as const) };
}

// ───────────────────────────── i passi ─────────────────────────────

/** I passi nell'ordine giusto, con le lettere del modello. Il primo è quello dei dati (fisso). */
function stepsOf(model: Model): { given: string; title: string; steps: Step[] } {
  const n = model.names;
  const m = (key: string): string => `$${n[key] as string}$`;
  const seg = (a: string, b: string): string => `$\\overline{${n[a] as string}${n[b] as string}}$`;
  const pair = (a: string, b: string): string => `$${n[a] as string}${n[b] as string}$`;
  const bigger = (a: string, b: string): string => (model.wording === 0 ? `maggiore di metà di ${seg(a, b)}` : `più lungo della metà di ${seg(a, b)}`);
  const r = m("r");
  // Oggetti senza lettera mostrata (archi, raggi) hanno nomi interni con «#».
  const circleOn = (name: string, center: string, k: number, of: readonly [string, string]): Op => ({ op: "circle", name, center, radius: { k, of } });
  const same = (name: string, center: string, as: string): Op => ({ op: "circle", name, center, radius: { sameAs: as } });

  // Pezzi comuni: la perpendicolare da P (fuori da r) con i due archi insieme, in tre passi.
  const perpendicularFromOutside = (lineKey: string): Step[] => [
    {
      text: `Con centro ${m("P")}, traccia un arco che incontra ${r} in due punti ${m("A")} e ${m("B")}.`,
      why: `L'arco serve a prendere su ${r} due punti alla stessa distanza da ${m("P")}.`,
      ops: [circleOn("#cP", "P", 1.4, ["P", "r@foot"]), { op: "meet", a: "#cP", b: "r", names: ["A", "B"], pick: { kind: "both", along: "r" } }],
    },
    {
      text: `Con centri ${m("A")} e ${m("B")} e lo stesso raggio, traccia due archi che si incontrano in un punto ${m("Q")} dall'altra parte di ${r} rispetto a ${m("P")}.`,
      why: `${m("Q")} è equidistante da ${m("A")} e da ${m("B")}, come ${m("P")}.`,
      ops: [circleOn("#cA", "A", 0.9, ["A", "B"]), same("#cB", "B", "#cA"), { op: "meet", a: "#cA", b: "#cB", names: ["Q"], pick: { kind: "farFrom", point: "P" } }],
    },
    {
      text: lineKey === "s" ? `Traccia la retta ${pair("P", "Q")} e chiamala ${m("s")}: è perpendicolare a ${r}.` : `Traccia la retta ${pair("P", "Q")}: è la perpendicolare a ${r} per ${m("P")}.`,
      why: `${m("P")} e ${m("Q")} sono equidistanti da ${m("A")} e da ${m("B")}: la retta ${pair("P", "Q")} è l'asse di ${pair("A", "B")}, perpendicolare a ${r}.`,
      ops: [{ op: "line", name: lineKey, p: "P", q: "Q" }],
    },
  ];

  switch (model.construction) {
    case "axis":
      return {
        given: `Sono dati i punti ${m("X")} e ${m("Y")}.`,
        title: `l'asse del segmento ${pair("X", "Y")}`,
        steps: [
          { text: `Con centro ${m("X")} e raggio ${bigger("X", "Y")}, traccia un arco da ciascuna parte del segmento ${pair("X", "Y")}.`, why: "Con un raggio più corto della metà gli archi non si incontrerebbero.", ops: [circleOn("#cX", "X", 0.8, ["X", "Y"])] },
          {
            text: `Con centro ${m("Y")} e lo stesso raggio, traccia un arco che incontra i due archi precedenti in ${m("P")} e in ${m("Q")}.`,
            why: `${m("P")} e ${m("Q")} hanno la stessa distanza da ${m("X")} e da ${m("Y")}.`,
            ops: [same("#cY", "Y", "#cX"), { op: "meet", a: "#cX", b: "#cY", names: ["P", "Q"], pick: { kind: "both", along: "" } }],
          },
          { text: `Traccia la retta ${pair("P", "Q")}: è l'asse del segmento ${pair("X", "Y")}.`, why: "I punti equidistanti dagli estremi stanno sull'asse, e per due punti passa una sola retta.", ops: [{ op: "line", name: "#result", p: "P", q: "Q" }] },
        ],
      };
    case "midpoint":
      return {
        given: `Sono dati i punti ${m("X")} e ${m("Y")}.`,
        title: `il punto medio del segmento ${pair("X", "Y")}`,
        steps: [
          { text: `Apri il compasso con un raggio ${bigger("X", "Y")}.`, why: "Con un raggio più corto della metà gli archi non si incontrerebbero.", ops: [{ op: "radius", name: "#rho", k: 0.8, of: ["X", "Y"] }] },
          { text: `Con centro ${m("X")} e quel raggio, traccia un arco da ciascuna parte del segmento ${pair("X", "Y")}.`, why: "È il primo dei due archi dell'asse.", ops: [{ op: "circleWith", name: "#cX", center: "X", radius: "#rho" }] },
          {
            text: `Con centro ${m("Y")} e lo stesso raggio, traccia un arco che incontra i due archi precedenti in ${m("P")} e in ${m("Q")}.`,
            why: `${m("P")} e ${m("Q")} hanno la stessa distanza da ${m("X")} e da ${m("Y")}.`,
            ops: [{ op: "circleWith", name: "#cY", center: "Y", radius: "#rho" }, { op: "meet", a: "#cX", b: "#cY", names: ["P", "Q"], pick: { kind: "both", along: "" } }],
          },
          { text: `Traccia la retta ${pair("P", "Q")}, l'asse del segmento ${pair("X", "Y")}.`, why: "I punti equidistanti dagli estremi stanno sull'asse.", ops: [{ op: "line", name: "#axis", p: "P", q: "Q" }] },
          { text: `Chiama ${m("M")} il punto in cui la retta ${pair("P", "Q")} incontra il segmento ${pair("X", "Y")}: è il punto medio.`, why: "L'asse passa per il punto medio del segmento.", ops: [{ op: "line", name: "#seg", p: "X", q: "Y" }, { op: "cross", name: "M", a: "#axis", b: "#seg" }] },
        ],
      };
    case "bisector":
      return {
        given: `È dato l'angolo $${n["X"]}\\hat{${n["V"]}}${n["Y"]}$, di vertice ${m("V")}.`,
        title: `la bisettrice dell'angolo $${n["X"]}\\hat{${n["V"]}}${n["Y"]}$`,
        steps: [
          { text: `Con centro ${m("V")}, traccia un arco che incontra i lati dell'angolo in ${m("A")} e in ${m("B")}.`, why: `Così ${seg("V", "A")} e ${seg("V", "B")} sono congruenti.`, ops: [circleOn("#cV", "V", 0.6, ["V", "X"]), { op: "meet", a: "#cV", b: "#sideX", names: ["A"], pick: { kind: "nearTo", point: "X" } }, { op: "meet", a: "#cV", b: "#sideY", names: ["B"], pick: { kind: "nearTo", point: "Y" } }] },
          {
            text: `Con centri ${m("A")} e ${m("B")} e lo stesso raggio, traccia due archi che si incontrano in un punto ${m("P")} interno all'angolo.`,
            why: `${seg("A", "P")} e ${seg("B", "P")} sono congruenti.`,
            ops: [circleOn("#cA", "A", 0.9, ["A", "B"]), same("#cB", "B", "#cA"), { op: "meet", a: "#cA", b: "#cB", names: ["P"], pick: { kind: "farFrom", point: "V" } }],
          },
          { text: `Traccia la semiretta ${pair("V", "P")}: è la bisettrice dell'angolo.`, why: `I triangoli ${n["V"]}${n["A"]}${n["P"]} e ${n["V"]}${n["B"]}${n["P"]} sono congruenti per il terzo criterio: gli angoli in ${m("V")} sono congruenti.`, ops: [{ op: "line", name: "#result", p: "V", q: "P" }] },
        ],
      };
    case "bisectorSplit":
      return {
        given: `È dato l'angolo $${n["X"]}\\hat{${n["V"]}}${n["Y"]}$, di vertice ${m("V")}.`,
        title: `la bisettrice dell'angolo $${n["X"]}\\hat{${n["V"]}}${n["Y"]}$`,
        steps: [
          { text: `Con centro ${m("V")}, traccia un arco che incontra i lati dell'angolo in due punti: chiamali ${m("A")} e ${m("B")}.`, why: `Così ${seg("V", "A")} e ${seg("V", "B")} sono congruenti.`, ops: [circleOn("#cV", "V", 0.6, ["V", "X"]), { op: "meet", a: "#cV", b: "#sideX", names: ["A"], pick: { kind: "nearTo", point: "X" } }, { op: "meet", a: "#cV", b: "#sideY", names: ["B"], pick: { kind: "nearTo", point: "Y" } }] },
          { text: `Apri il compasso con un raggio ${bigger("A", "B")}.`, why: "Con un raggio più corto della metà gli archi non si incontrerebbero.", ops: [{ op: "radius", name: "#rho", k: 0.9, of: ["A", "B"] }] },
          { text: `Con centro ${m("A")} e quel raggio, traccia un arco interno all'angolo.`, why: "È il primo dei due archi.", ops: [{ op: "circleWith", name: "#cA", center: "A", radius: "#rho" }] },
          { text: `Con centro ${m("B")} e lo stesso raggio, traccia un arco che incontra il precedente in un punto: chiamalo ${m("P")}.`, why: `${seg("A", "P")} e ${seg("B", "P")} sono congruenti.`, ops: [{ op: "circleWith", name: "#cB", center: "B", radius: "#rho" }, { op: "meet", a: "#cA", b: "#cB", names: ["P"], pick: { kind: "farFrom", point: "V" } }] },
          { text: `Traccia la semiretta ${pair("V", "P")}: è la bisettrice dell'angolo.`, why: `I triangoli ${n["V"]}${n["A"]}${n["P"]} e ${n["V"]}${n["B"]}${n["P"]} sono congruenti per il terzo criterio.`, ops: [{ op: "line", name: "#result", p: "V", q: "P" }] },
        ],
      };
    case "perpendicularOut":
      return { given: `Sono dati la retta ${r} e il punto ${m("P")} fuori da ${r}.`, title: `la perpendicolare alla retta ${r} per il punto ${m("P")}`, steps: perpendicularFromOutside("#result") };
    case "perpendicularOn":
      return {
        given: `Sono dati la retta ${r} e il punto ${m("P")} di ${r}.`,
        title: `la perpendicolare alla retta ${r} nel punto ${m("P")}`,
        steps: [
          { text: `Con centro ${m("P")}, traccia un arco che incontra ${r} in due punti ${m("A")} e ${m("B")}, alla stessa distanza da ${m("P")}.`, why: `${m("P")} diventa il punto medio di ${pair("A", "B")}.`, ops: [circleOn("#cP", "P", 1, ["P", "r@2"]), { op: "meet", a: "#cP", b: "r", names: ["A", "B"], pick: { kind: "both", along: "r" } }] },
          {
            text: `Con centri ${m("A")} e ${m("B")} e un raggio maggiore di ${seg("P", "A")}, traccia due archi che si incontrano in un punto ${m("Q")} fuori da ${r}.`,
            why: `${m("Q")} è equidistante da ${m("A")} e da ${m("B")}.`,
            ops: [circleOn("#cA", "A", 1.6, ["P", "A"]), same("#cB", "B", "#cA"), { op: "meet", a: "#cA", b: "#cB", names: ["Q"], pick: { kind: "farFrom", point: "r@below" } }],
          },
          { text: `Traccia la retta ${pair("P", "Q")}: è la perpendicolare a ${r} in ${m("P")}.`, why: `${pair("P", "Q")} è l'asse di ${pair("A", "B")}, che passa per il suo punto medio ${m("P")}.`, ops: [{ op: "line", name: "#result", p: "P", q: "Q" }] },
        ],
      };
    case "distance":
      return {
        given: `Sono dati la retta ${r} e il punto ${m("P")} fuori da ${r}.`,
        title: `il punto ${m("H")} di ${r} più vicino a ${m("P")} (il piede della perpendicolare)`,
        steps: [
          perpendicularFromOutside("#perp")[0] as Step,
          { text: `Con centro ${m("A")} e un raggio ${bigger("A", "B")}, traccia un arco dall'altra parte di ${r} rispetto a ${m("P")}.`, why: "È il primo dei due archi.", ops: [circleOn("#cA", "A", 0.9, ["A", "B"])] },
          { text: `Con centro ${m("B")} e lo stesso raggio, traccia un arco che incontra il precedente in un punto: chiamalo ${m("Q")}.`, why: `${m("Q")} è equidistante da ${m("A")} e da ${m("B")}, come ${m("P")}.`, ops: [same("#cB", "B", "#cA"), { op: "meet", a: "#cA", b: "#cB", names: ["Q"], pick: { kind: "farFrom", point: "P" } }] },
          { text: `Traccia la retta ${pair("P", "Q")}: è perpendicolare a ${r}.`, why: `È l'asse di ${pair("A", "B")}.`, ops: [{ op: "line", name: "#perp", p: "P", q: "Q" }] },
          { text: `Chiama ${m("H")} il punto in cui la retta ${pair("P", "Q")} incontra ${r}: ${seg("P", "H")} è la distanza di ${m("P")} da ${r}.`, why: "La distanza di un punto da una retta si misura sulla perpendicolare.", ops: [{ op: "cross", name: "H", a: "#perp", b: "r" }] },
        ],
      };
    case "parallel":
      return {
        given: `Sono dati la retta ${r} e il punto ${m("P")} fuori da ${r}.`,
        title: `la parallela alla retta ${r} per il punto ${m("P")}`,
        steps: [
          ...perpendicularFromOutside("s"),
          { text: `Con centro ${m("P")}, traccia un arco che incontra ${m("s")} in due punti ${m("C")} e ${m("D")}.`, why: `${m("P")} diventa il punto medio di ${pair("C", "D")}.`, ops: [circleOn("#cP2", "P", 0.7, ["P", "Q"]), { op: "meet", a: "#cP2", b: "s", names: ["C", "D"], pick: { kind: "both", along: "s" } }] },
          {
            text: `Con centri ${m("C")} e ${m("D")} e un raggio maggiore di ${seg("P", "C")}, traccia due archi che si incontrano in un punto ${m("R")} fuori da ${m("s")}.`,
            why: `${m("R")} è equidistante da ${m("C")} e da ${m("D")}.`,
            ops: [circleOn("#cC", "C", 1.6, ["P", "C"]), same("#cD", "D", "#cC"), { op: "meet", a: "#cC", b: "#cD", names: ["R"], pick: { kind: "farFrom", point: "r@far" } }],
          },
          { text: `Traccia la retta ${pair("P", "R")}: è perpendicolare a ${m("s")}, quindi parallela a ${r}.`, why: "Due rette perpendicolari alla stessa retta sono parallele.", ops: [{ op: "line", name: "#result", p: "P", q: "R" }] },
        ],
      };
    case "angle45":
      return {
        given: `Sono dati la retta ${r} e il punto ${m("P")} di ${r}.`,
        title: `una semiretta di origine ${m("P")} che forma con ${r} un angolo di $45^{\\circ}$`,
        steps: [
          { text: `Con centro ${m("P")}, traccia un arco che incontra ${r} in due punti ${m("A")} e ${m("B")}.`, why: `${m("P")} diventa il punto medio di ${pair("A", "B")}.`, ops: [circleOn("#cP", "P", 1, ["P", "r@2"]), { op: "meet", a: "#cP", b: "r", names: ["A", "B"], pick: { kind: "both", along: "r" } }] },
          {
            text: `Con centri ${m("A")} e ${m("B")} e un raggio maggiore di ${seg("P", "A")}, traccia due archi che si incontrano in un punto ${m("Q")} fuori da ${r}.`,
            why: `${m("Q")} è equidistante da ${m("A")} e da ${m("B")}.`,
            ops: [circleOn("#cA", "A", 1.6, ["P", "A"]), same("#cB", "B", "#cA"), { op: "meet", a: "#cA", b: "#cB", names: ["Q"], pick: { kind: "farFrom", point: "r@below" } }],
          },
          { text: `Traccia la semiretta ${pair("P", "Q")}: forma con ${r} un angolo retto.`, why: `${pair("P", "Q")} è l'asse di ${pair("A", "B")}.`, ops: [{ op: "line", name: "#perp", p: "P", q: "Q" }] },
          { text: `Con centro ${m("P")} e raggio ${seg("P", "B")}, traccia un arco che incontra la semiretta ${pair("P", "Q")} in un punto ${m("C")}.`, why: `Così ${seg("P", "C")} e ${seg("P", "B")} sono congruenti, sui due lati dell'angolo retto $${n["B"]}\\hat{${n["P"]}}${n["C"]}$.`, ops: [circleOn("#cP3", "P", 1, ["P", "B"]), { op: "meet", a: "#cP3", b: "#perp", names: ["C"], pick: { kind: "nearTo", point: "Q" } }] },
          {
            text: `Con centri ${m("B")} e ${m("C")} e lo stesso raggio, traccia due archi che si incontrano in un punto ${m("E")} interno all'angolo $${n["B"]}\\hat{${n["P"]}}${n["C"]}$.`,
            why: `${m("E")} è equidistante da ${m("B")} e da ${m("C")}.`,
            ops: [circleOn("#cB2", "B", 0.9, ["B", "C"]), same("#cC2", "C", "#cB2"), { op: "meet", a: "#cB2", b: "#cC2", names: ["E"], pick: { kind: "farFrom", point: "P" } }],
          },
          { text: `Traccia la semiretta ${pair("P", "E")}: è la bisettrice dell'angolo retto, e forma con ${r} un angolo di $45^{\\circ}$.`, why: "La bisettrice divide l'angolo di $90^{\\circ}$ in due angoli di $45^{\\circ}$.", ops: [{ op: "line", name: "#result", p: "P", q: "E" }] },
        ],
      };
  }
}

// ───────────────────────────── testo ─────────────────────────────

function draftOf(model: Model): ExerciseDraft {
  const { given, title, steps } = stepsOf(model);
  return {
    prompt: `Metti in ordine i passi per costruire con riga e compasso ${title}. Il primo elemento, con i dati, resta al suo posto.`,
    answer: { kind: "ordering", items: [{ content: given, fixed: true }, ...steps.map((s) => ({ content: s.text }))], error: "GEO.COSTRUZIONE_ORDINE" },
    steps: [{ text: `**I dati.** ${given}` }, ...steps.map((s, i) => ({ text: `**Passo ${i + 1}.** ${s.text} ${s.why}` }))],
    hints: [
      "Da quale dato parti? Il primo passo usa solo quello che è dato.",
      "Guarda l'ultimo passo: quale punto serve per tracciarlo? Da quale passo nasce quel punto? Risali così fino ai dati.",
    ],
  };
}

// ───────────────────────────── verifica indipendente ─────────────────────────────

type Point = readonly [number, number];
type Shape = { readonly kind: "point"; readonly p: Point } | { readonly kind: "line"; readonly p: Point; readonly q: Point } | { readonly kind: "circle"; readonly c: Point; readonly r: number } | { readonly kind: "radius"; readonly r: number };

const sub = (p: Point, q: Point): Point => [p[0] - q[0], p[1] - q[1]];
const dot = (u: Point, v: Point): number => u[0] * v[0] + u[1] * v[1];
const dist = (p: Point, q: Point): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** I punti d'incontro di una circonferenza con una retta o con un'altra circonferenza. */
function intersections(a: Shape, b: Shape): Point[] {
  if (a.kind === "circle" && b.kind === "line") return intersections(b, a);
  if (a.kind === "line" && b.kind === "circle") {
    const d = sub(a.q, a.p);
    const f = sub(a.p, b.c);
    const A = dot(d, d);
    const B = 2 * dot(f, d);
    const C = dot(f, f) - b.r * b.r;
    const disc = B * B - 4 * A * C;
    if (disc <= 1e-12) return [];
    return [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)].map((t) => [a.p[0] + t * d[0], a.p[1] + t * d[1]] as Point);
  }
  if (a.kind === "circle" && b.kind === "circle") {
    const d = dist(a.c, b.c);
    if (d > a.r + b.r - 1e-12 || d < Math.abs(a.r - b.r) + 1e-12) return [];
    const x = (d * d + a.r * a.r - b.r * b.r) / (2 * d);
    const h = Math.sqrt(a.r * a.r - x * x);
    const e = [(b.c[0] - a.c[0]) / d, (b.c[1] - a.c[1]) / d] as const;
    const mid: Point = [a.c[0] + x * e[0], a.c[1] + x * e[1]];
    return [
      [mid[0] - h * e[1], mid[1] + h * e[0]],
      [mid[0] + h * e[1], mid[1] - h * e[0]],
    ];
  }
  return [];
}

/** Il punto d'incontro di due rette. */
function cross(a: Shape, b: Shape): Point | null {
  if (a.kind !== "line" || b.kind !== "line") return null;
  const d1 = sub(a.q, a.p);
  const d2 = sub(b.q, b.p);
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(den) < 1e-12) return null;
  const w = sub(b.p, a.p);
  const t = (w[0] * d2[1] - w[1] * d2[0]) / den;
  return [a.p[0] + t * d1[0], a.p[1] + t * d1[1]];
}

/** I nomi che un'operazione usa (già costruiti) e quelli che crea. */
function usesOf(op: Op): string[] {
  switch (op.op) {
    case "circle":
      return "sameAs" in op.radius ? [op.center, op.radius.sameAs] : [op.center, ...op.radius.of];
    case "radius":
      return [...op.of];
    case "circleWith":
      return [op.center, op.radius];
    case "meet":
      return [op.a, op.b];
    case "line":
      return [op.p, op.q];
    case "cross":
      return [op.a, op.b];
  }
}

const createsOf = (op: Op): string[] => (op.op === "meet" ? [...op.names] : [op.name]);

/** I dati della costruzione, in coordinate (con qualche punto di servizio «@» per le scelte). */
function givenShapes(model: Model): Map<string, Shape> {
  const shapes = new Map<string, Shape>();
  const point = (key: string, p: Point): void => void shapes.set(key, { kind: "point", p });
  const role = ROLES[model.construction].given;
  if (role === "segment") {
    point("X", [0, 0]);
    point("Y", [5, 1]);
  } else if (role === "angle") {
    point("V", [0, 0]);
    point("X", [4, 0.7]);
    point("Y", [1.2, 3.8]);
    shapes.set("#sideX", { kind: "line", p: [0, 0], q: [4, 0.7] });
    shapes.set("#sideY", { kind: "line", p: [0, 0], q: [1.2, 3.8] });
  } else {
    const on = model.construction === "perpendicularOn" || model.construction === "angle45";
    shapes.set("r", { kind: "line", p: [0, 0], q: [5, 1] });
    const P: Point = on ? [2.5, 0.5] : [1.5, 3];
    point("P", P);
    // Servizio: il piede della perpendicolare (per scegliere un raggio che taglia r), un punto di r a
    // distanza 1,5 da P, un punto sotto r e uno lontano dal lato di P.
    const d: Point = [5 / Math.hypot(5, 1), 1 / Math.hypot(5, 1)];
    const foot: Point = [d[0] * dot(P, d), d[1] * dot(P, d)];
    point("r@foot", foot);
    point("r@2", [P[0] + 1.5 * d[0], P[1] + 1.5 * d[1]]);
    point("r@below", [P[0] + d[1], P[1] - d[0]]);
    point("r@far", [P[0] - 10 * d[0], P[1] - 10 * d[1]]);
  }
  return shapes;
}

function execute(op: Op, shapes: Map<string, Shape>): boolean {
  const pt = (key: string): Point | null => {
    const s = shapes.get(key);
    return s?.kind === "point" ? s.p : null;
  };
  switch (op.op) {
    case "circle": {
      const c = pt(op.center);
      let r: number | null = null;
      if ("sameAs" in op.radius) {
        const other = shapes.get(op.radius.sameAs);
        r = other?.kind === "circle" ? other.r : null;
      } else {
        const p = pt(op.radius.of[0]);
        const q = pt(op.radius.of[1]);
        r = p && q ? op.radius.k * dist(p, q) : null;
      }
      if (!c || r === null) return false;
      shapes.set(op.name, { kind: "circle", c, r });
      return true;
    }
    case "radius": {
      const p = pt(op.of[0]);
      const q = pt(op.of[1]);
      if (!p || !q) return false;
      shapes.set(op.name, { kind: "radius", r: op.k * dist(p, q) });
      return true;
    }
    case "circleWith": {
      const c = pt(op.center);
      const rho = shapes.get(op.radius);
      if (!c || rho?.kind !== "radius") return false;
      shapes.set(op.name, { kind: "circle", c, r: rho.r });
      return true;
    }
    case "meet": {
      const a = shapes.get(op.a);
      const b = shapes.get(op.b);
      if (!a || !b) return false;
      let found = intersections(a, b);
      if (found.length !== 2) return false;
      const pick = op.pick;
      if (pick.kind === "both") {
        const along = shapes.get(pick.along);
        const dir: Point = along?.kind === "line" ? sub(along.q, along.p) : [1, 0];
        found = [...found].sort((u, v) => dot(u, dir) - dot(v, dir));
      } else {
        const ref = pt(pick.point);
        if (!ref) return false;
        found = [...found].sort((u, v) => (pick.kind === "farFrom" ? dist(v, ref) - dist(u, ref) : dist(u, ref) - dist(v, ref)));
      }
      op.names.forEach((name, i) => shapes.set(name, { kind: "point", p: found[i] as Point }));
      return true;
    }
    case "line": {
      const p = pt(op.p);
      const q = pt(op.q);
      if (!p || !q || dist(p, q) < 1e-9) return false;
      shapes.set(op.name, { kind: "line", p, q });
      return true;
    }
    case "cross": {
      const a = shapes.get(op.a);
      const b = shapes.get(op.b);
      const p = a && b ? cross(a, b) : null;
      if (!p) return false;
      shapes.set(op.name, { kind: "point", p });
      return true;
    }
  }
}

/** Il risultato è quello promesso dal titolo? */
function resultHolds(model: Model, shapes: Map<string, Shape>): boolean {
  const close = (u: number, v: number): boolean => Math.abs(u - v) < 1e-7;
  const pt = (key: string): Point => (shapes.get(key) as { p: Point }).p;
  const line = (key: string): { p: Point; q: Point } => shapes.get(key) as { p: Point; q: Point };
  const angleBetween = (u: Point, v: Point): number => Math.acos(Math.max(-1, Math.min(1, dot(u, v) / (Math.hypot(...u) * Math.hypot(...v))))) * (180 / Math.PI);
  const r = shapes.get("r") as { p: Point; q: Point } | undefined;
  switch (model.construction) {
    case "axis": {
      const L = line("#result");
      const X = pt("X");
      const Y = pt("Y");
      // Ogni punto della retta è equidistante dagli estremi.
      return close(dist(L.p, X), dist(L.p, Y)) && close(dist(L.q, X), dist(L.q, Y));
    }
    case "midpoint": {
      const M = pt("M");
      return close(dist(M, pt("X")), dist(M, pt("Y"))) && close(dist(M, pt("X")) * 2, dist(pt("X"), pt("Y")));
    }
    case "bisector":
    case "bisectorSplit": {
      const L = line("#result");
      const u = sub(L.q, L.p);
      return close(angleBetween(u, sub(pt("X"), pt("V"))), angleBetween(u, sub(pt("Y"), pt("V")))) && angleBetween(u, sub(pt("X"), pt("V"))) < 90;
    }
    case "perpendicularOut":
    case "perpendicularOn": {
      const L = line("#result");
      return r !== undefined && close(dot(sub(L.q, L.p), sub(r.q, r.p)), 0) && (close(dist(L.p, pt("P")), 0) || close(dist(L.q, pt("P")), 0));
    }
    case "distance": {
      const H = pt("H");
      // H sta su r e PH è perpendicolare a r.
      return r !== undefined && close((H[0] - r.p[0]) * (r.q[1] - r.p[1]) - (H[1] - r.p[1]) * (r.q[0] - r.p[0]), 0) && close(dot(sub(pt("P"), H), sub(r.q, r.p)), 0);
    }
    case "parallel": {
      const L = line("#result");
      const d = sub(L.q, L.p);
      const e = sub(r?.q ?? [0, 0], r?.p ?? [0, 0]);
      return close(d[0] * e[1] - d[1] * e[0], 0) && close(dist(L.p, pt("P")), 0);
    }
    case "angle45": {
      const L = line("#result");
      return r !== undefined && close(angleBetween(sub(L.q, L.p), sub(r.q, r.p)), 45);
    }
  }
}

function verify(exercise: Exercise): boolean {
  if (exercise.answer.kind !== "ordering") return false;
  const model = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { steps } = stepsOf(model);
  // Gli elementi del testo sono proprio i passi, nell'ordine giusto, tutti diversi.
  const contents = exercise.answer.items.map((item) => item.content);
  if (contents.slice(1).join("\n") !== steps.map((s) => s.text).join("\n") || new Set(contents).size !== contents.length) return false;
  const shapes = givenShapes(model);
  const known = new Set(shapes.keys());
  for (const s of steps) {
    // Ogni passo usa solo oggetti dati o costruiti nei passi prima (o poco prima, nello stesso passo).
    const createdHere = new Set<string>();
    for (const op of s.ops) {
      if (!usesOf(op).every((name) => known.has(name) || createdHere.has(name))) return false;
      if (!execute(op, shapes)) return false;
      createsOf(op).forEach((name) => createdHere.add(name));
    }
    // Il passo deve creare qualcosa che un passo dopo usa (o il risultato): nessun passo in più.
    createdHere.forEach((name) => known.add(name));
  }
  const usedLater = (i: number): boolean => {
    const created = new Set((steps[i] as Step).ops.flatMap(createsOf));
    return [...created].some((name) => name === "#result" || name === "M" || name === "H" || steps.slice(i + 1).some((t) => t.ops.some((op) => usesOf(op).includes(name))));
  };
  // Un solo ordine giusto: ogni passo usa qualcosa che crea il passo subito prima.
  const chained = steps.every((t, i) => {
    if (i === 0) return true;
    const before = new Set((steps[i - 1] as Step).ops.flatMap(createsOf));
    return t.ops.some((op) => usesOf(op).some((name) => before.has(name)));
  });
  return chained && steps.every((_, i) => usedLater(i)) && resultHolds(model, shapes);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M11.A08",
  lesson: "V1.M11.L08",
  title: "Costruzioni con riga e compasso",
  levels: [1, 2, 3],
  errors: ["GEO.COSTRUZIONE_ORDINE"],
  limits: { maxInteger: 100, maxDenominator: 1 },
  generate: ({ level, rng }) => draftOf(buildModel(level, rng)),
  verify,
});
