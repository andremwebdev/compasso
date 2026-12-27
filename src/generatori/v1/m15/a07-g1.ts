// V1.M15.A07.g1 — Probabilità e conteggi da un testo (risposta: un numero; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A05.g1 (REGOLE.md, «Come scrivere un composto», «Problemi con un testo»): ogni
// forma è una catena di pezzi percorsa da `compose`, che scrive da sola `part` e `step` di ogni sbagliata.
// All'indietro: si scelgono le percentuali (intere) in modo che le regioni del diagramma siano tutte non vuote,
// oppure i pochi oggetti da contare; il testo e le risposte vengono da lì.
//
// Livello 2: un conteggio con un vincolo: due ai due estremi della fila, due vicini, uno obbligato e uno escluso.
// Livello 3: due percentuali e la parte comune: quanti hanno almeno una, una sola, nessuna delle due cose;
//            la parte comune da «nessuna», e la probabilità condizionata.
// Livello 4: la forma del TOL: difetti di due tipi (C9), due tiri indipendenti con probabilità diverse, file di
//            oggetti in parte uguali, la parte comune più piccola possibile, gruppi con almeno uno di un tipo.
// Livello 5: Bayes da tre percentuali, di cui una detta al contrario; due prove della stessa persona scelta a
//            caso; almeno uno di due amici a un estremo della fila.
//
// Errori tipici, con il pezzo in cui nascono:
//   STAT.SCELTE_SOMMATE (M13.A01)             i modi delle tappe sommati;
//   STAT.ORDINE_CONTA (M13.A02, M13.A03)      lo scambio dei due dimenticato, disposizioni invece di combinazioni;
//   STAT.RIPETIZIONE (M13.A02, M13.A03)       lo stesso posto o la stessa persona presi due volte;
//   STAT.ELEMENTI_UGUALI (M13.A02)            oggetti uguali contati come diversi;
//   STAT.CASI_NON_EQUIPROBABILI (M13.A04)     due gruppi di grandezza diversa trattati come uguali;
//   STAT.EVENTI_NON_DISGIUNTI (M13.A05)       percentuali sommate senza togliere la parte comune;
//   STAT.CONTRARIO (M13.A05)                  evento contrario sbagliato, o non completato;
//   STAT.INDIPENDENZA (M13.A06)               prodotto dove l'indipendenza non c'è;
//   STAT.CONDIZIONATA_SCAMBIATA (M13.A06)     P(A|B) al posto di P(B|A);
//   STAT.PERCORSO_SOLO (M13.A07)              un percorso solo dell'albero;
//   LOG.INCLUSIONE_ESCLUSIONE (M01.A03)       la parte comune tolta troppe volte o troppo poche;
//   LOG.UNIONE_INTERSEZIONE (M01.A03)         «almeno uno» letto come «tutti e due»;
//   CALC.PERCENTUALE (M03.A10)                percentuale di tutti invece che di una parte;
//   LOG.DATI_INSUFFICIENTI, LOG.DA_UN_ESEMPIO lettura del testo: strategia, senza `part`.
//
// Verifica: contando. Per le percentuali una popolazione vera costruita regione per regione (100 persone, oppure
// 10.000 casi), per i conteggi tutte le file o tutti i gruppi, uno per uno: il numero trovato deve essere quello
// letto dalla risposta mostrata.

import { defineGenerator, exact, type AnswerSpec, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { num } from "../../../motore/expr";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import type { ChainPart, Composite, Slip } from "../../comuni/composti";
import { binomial, dispositions, factorialOf } from "../../comuni/counting";
import { R } from "../../comuni/statistics";
import { answerOf, cap, il, insufficientSlip, isTidy, numberLatex, percentLatex, piece, shownValue, solveProblem, type Solving, type Value } from "../../comuni/word-problems";

const CODE = "V1.M15.A07.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const STAGES = "V1.M13.A01";
const ROWS = "V1.M13.A02";
const GROUPS = "V1.M13.A03";
const CLASSIC = "V1.M13.A04";
const EVENTS = "V1.M13.A05";
const CONDITIONAL = "V1.M13.A06";
const PATHS = "V1.M13.A07";
const VENN = "V1.M01.A03";
const PERCENTAGES = "V1.M03.A10";

/** Che cosa si chiede di due proprietà: almeno una, una sola, nessuna. */
type Ask = "any" | "one" | "none";
type Pair = readonly [number, number];

type Model =
  /** n in fila, due (gli elementi `who` dell'elenco) ai due estremi, oppure vicini: quante file? */
  | { readonly form: "ends" | "near"; readonly ctx: number; readonly who: Pair; readonly n: number }
  /** Se ne scelgono k tra n: uno c'è di sicuro, un altro è escluso. */
  | { readonly form: "fixed"; readonly ctx: number; readonly who: Pair; readonly n: number; readonly k: number }
  /** Il p% ha la prima cosa, il q% la seconda, il b% tutte e due. */
  | { readonly form: "survey" | "defect"; readonly ctx: number; readonly ask: Ask; readonly p: number; readonly q: number; readonly b: number }
  /** Il p%, il q%, e l'n% non ha nessuna delle due: quanti le hanno tutte e due? (`given`: tra chi ha la prima) */
  | { readonly form: "common" | "given"; readonly ctx: number; readonly p: number; readonly q: number; readonly none: number }
  /** Due prove indipendenti con probabilità p% e q%: esattamente un successo, o almeno uno. */
  | { readonly form: "trials"; readonly ctx: number; readonly ask: "any" | "one"; readonly p: number; readonly q: number }
  /** a, b, c oggetti di tre colori: i primi ai due estremi, oppure tutti vicini. */
  | { readonly form: "colours"; readonly ctx: number; readonly palette: number; readonly block: boolean; readonly a: number; readonly b: number; readonly c: number }
  /** Il p% e il q%, con p + q > 100: la parte comune più piccola possibile. */
  | { readonly form: "least"; readonly ctx: number; readonly p: number; readonly q: number }
  /** a di un tipo e b dell'altro, se ne scelgono k: gruppi con almeno uno del secondo tipo. */
  | { readonly form: "group"; readonly ctx: number; readonly a: number; readonly b: number; readonly k: number }
  /** Il p% è del primo tipo; segnale per l'r% del primo tipo, nessun segnale per l's% dell'altro. */
  | { readonly form: "bayes"; readonly ctx: number; readonly p: number; readonly r: number; readonly s: number }
  /** Il p% riesce l'r% delle volte, gli altri l's%: uno a caso riesce due volte su due. */
  | { readonly form: "twice"; readonly ctx: number; readonly p: number; readonly r: number; readonly s: number }
  /** n in fila a caso: almeno uno dei due (o nessuno dei due) a un estremo. */
  | { readonly form: "random"; readonly ctx: number; readonly who: Pair; readonly none: boolean; readonly n: number };

type Form = Model["form"];
type Of<F extends Form> = Extract<Model, { form: F }>;
type Part<S extends Solving> = ChainPart<S>;

const at = <T>(list: readonly T[], index: number): T => list[index] as T;
const ONLY_NUMBER = "Scrivi solo il numero.";
const ONLY_PERCENT = "Scrivi solo il numero, senza il simbolo $\\%$.";
const EXACT = "Scrivi il valore esatto, come frazione o come decimale.";
const P = percentLatex;
const N = numberLatex;
/** «all'$80\%$», «al $70\%$». */
const al = (value: number): string => il(value).replace(/^il /, "al ").replace(/^l'/, "all'");

// ───────────────────────────── i testi ─────────────────────────────

/** Le persone (o le cose) della fila: come si nominano la prima volta e dopo. */
type Named = readonly [first: string, then: string];
const person = (name: string): Named => [name, name];
const PEOPLE: readonly Named[] = ["Anna", "Bruno", "Carla", "Dario", "Elena", "Fabio", "Giulia", "Hassan", "Irene", "Luca", "Marta", "Nadia"].map(person);
const BOOKS: readonly Named[] = [["un atlante", "l'atlante"], ["un dizionario", "il dizionario"], ["un romanzo", "il romanzo"], ["un manuale", "il manuale"], ["un ricettario", "il ricettario"], ["un album", "l'album"]];
const TUNES: readonly Named[] = [["un valzer", "il valzer"], ["un tango", "il tango"], ["un notturno", "il notturno"], ["un preludio", "il preludio"], ["un minuetto", "il minuetto"], ["un bolero", "il bolero"]];

interface RowText {
  readonly pool: readonly Named[];
  readonly text: (n: number, x: Named, y: Named, ends: boolean) => string;
}
const ROW_TEXTS: readonly RowText[] = [
  { pool: PEOPLE, text: (n, [x], [y], ends) => `$${n}$ amici, tra cui ${x} e ${y}, si siedono in fila su $${n}$ sedie. In quanti modi si possono sedere, se ${x} e ${y} occupano ${ends ? "le due sedie agli estremi" : "due sedie vicine"}?` },
  { pool: PEOPLE, text: (n, [x], [y], ends) => `Per una foto $${n}$ persone, tra cui ${x} e ${y}, si mettono in fila. In quanti modi possono farlo, se ${x} e ${y} hanno ${ends ? "i due posti agli estremi" : "due posti vicini"}?` },
  { pool: BOOKS, text: (n, x, y, ends) => `Su uno scaffale si mettono in fila $${n}$ libri diversi, tra cui ${x[0]} e ${y[0]}. In quanti modi si possono disporre, se ${x[1]} e ${y[1]} stanno ${ends ? "ai due estremi" : "uno accanto all'altro"}?` },
  { pool: TUNES, text: (n, x, y, ends) => `In un concerto si suonano $${n}$ brani diversi, tra cui ${x[0]} e ${y[0]}. In quanti ordini si possono suonare, se ${x[1]} e ${y[1]} sono ${ends ? "il primo e l'ultimo, o viceversa" : "uno subito dopo l'altro, non importa quale prima"}?` },
];

const FIXED_TEXTS: readonly { readonly pool: readonly Named[]; readonly text: (n: number, k: number, x: Named, y: Named) => string }[] = [
  { pool: PEOPLE, text: (n, k, [x], [y]) => `Tra $${n}$ studenti se ne scelgono $${k}$ per una gara a squadre, senza ruoli. ${x} deve esserci, ${y} quel giorno non può. In quanti modi si può formare la squadra?` },
  { pool: PEOPLE, text: (n, k, [x], [y]) => `Un'associazione ha $${n}$ soci e manda a un incontro una delegazione di $${k}$ persone, senza ruoli. ${x} ne fa parte di sicuro, ${y} ha rinunciato. Quante delegazioni diverse sono possibili?` },
  { pool: TUNES, text: (n, k, x, y) => `Da un elenco di $${n}$ brani se ne scelgono $${k}$ per un disco; l'ordine non conta. Dell'elenco fanno parte ${x[0]}, che va scelto per forza, e ${y[0]}, che non si può usare. Quante scelte sono possibili?` },
];

/** Due proprietà di una popolazione. */
interface Survey {
  readonly two: (p: number, q: number) => string;
  /** «il 20% studia tutte e due le lingue», «il 20% non ne studia nessuna». */
  readonly both: string;
  readonly neither: string;
  /** Le domande, dopo «Quale percentuale…». */
  readonly ask: Readonly<Record<Ask | "both", string>>;
  readonly given: string;
  /** Le due proprietà, dette dopo «solo» e dopo «per cento di». */
  readonly names: readonly [string, string];
  readonly who: string;
}
const SURVEYS: readonly Survey[] = [
  {
    two: (p, q) => `In una scuola ${il(p)} degli studenti studia inglese e ${il(q)} studia francese`,
    both: "studia tutte e due le lingue",
    neither: "non studia nessuna delle due lingue",
    ask: { any: "degli studenti studia almeno una delle due lingue?", one: "degli studenti studia una sola delle due lingue?", none: "degli studenti non studia nessuna delle due lingue?", both: "degli studenti studia tutte e due le lingue?" },
    given: "Si sceglie a caso uno studente tra quelli che studiano inglese. Qual è la probabilità che studi anche francese?",
    names: ["inglese", "francese"],
    who: "chi studia inglese",
  },
  {
    two: (p, q) => `In un quartiere ${il(p)} delle famiglie ha un'auto e ${il(q)} ha una bicicletta`,
    both: "ha tutte e due le cose",
    neither: "non ha né l'una né l'altra",
    ask: { any: "delle famiglie ha almeno uno dei due mezzi?", one: "delle famiglie ha uno solo dei due mezzi?", none: "delle famiglie non ha nessuno dei due mezzi?", both: "delle famiglie ha tutti e due i mezzi?" },
    given: "Si sceglie a caso una famiglia tra quelle che hanno un'auto. Qual è la probabilità che abbia anche una bicicletta?",
    names: ["auto", "bicicletta"],
    who: "chi ha un'auto",
  },
  {
    two: (p, q) => `In una palestra ${il(p)} degli iscritti fa yoga e ${il(q)} fa nuoto`,
    both: "fa tutte e due le attività",
    neither: "non fa nessuna delle due attività",
    ask: { any: "degli iscritti fa almeno una delle due attività?", one: "degli iscritti fa una sola delle due attività?", none: "degli iscritti non fa nessuna delle due attività?", both: "degli iscritti fa tutte e due le attività?" },
    given: "Si sceglie a caso un iscritto tra quelli che fanno yoga. Qual è la probabilità che faccia anche nuoto?",
    names: ["yoga", "nuoto"],
    who: "chi fa yoga",
  },
  {
    two: (p, q) => `In un paese ${il(p)} degli abitanti legge il giornale e ${il(q)} ascolta la radio`,
    both: "fa tutte e due le cose",
    neither: "non fa né l'una né l'altra",
    ask: { any: "degli abitanti fa almeno una delle due cose?", one: "degli abitanti fa una sola delle due cose?", none: "degli abitanti non fa nessuna delle due cose?", both: "degli abitanti fa tutte e due le cose?" },
    given: "Si sceglie a caso un abitante tra quelli che leggono il giornale. Qual è la probabilità che ascolti anche la radio?",
    names: ["giornale", "radio"],
    who: "chi legge il giornale",
  },
];

/** Un oggetto difettoso se ha almeno uno di due difetti (esempio C9). */
interface Defect {
  readonly text: (p: number, q: number, b: number) => string;
  readonly ask: Readonly<Record<"any" | "none", string>>;
  readonly names: readonly [string, string];
  readonly count: string;
}
const DEFECTS: readonly Defect[] = [
  {
    text: (p, q, b) => `Un bullone è difettoso se ha il peso o le dimensioni sbagliate. ${cap(il(p))} dei bulloni ha il peso sbagliato, ${il(q)} le dimensioni sbagliate, ${il(b)} entrambi.`,
    ask: { any: "Che percentuale dei bulloni è difettosa?", none: "Che percentuale dei bulloni non è difettosa?" },
    names: ["peso", "dimensioni"],
    count: "quanti sono i bulloni",
  },
  {
    text: (p, q, b) => `Una maglietta si scarta se è sbagliata la stampa o la cucitura. ${cap(il(p))} delle magliette ha la stampa sbagliata, ${il(q)} la cucitura sbagliata, ${il(b)} tutte e due.`,
    ask: { any: "Che percentuale delle magliette si scarta?", none: "Che percentuale delle magliette non si scarta?" },
    names: ["stampa", "cucitura"],
    count: "quante sono le magliette",
  },
  {
    text: (p, q, b) => `Un modulo va rifatto se manca la firma o la data. ${cap(il(p))} dei moduli è senza firma, ${il(q)} è senza data, ${il(b)} è senza tutte e due.`,
    ask: { any: "Che percentuale dei moduli va rifatta?", none: "Che percentuale dei moduli non va rifatta?" },
    names: ["firma", "data"],
    count: "quanti sono i moduli",
  },
  {
    text: (p, q, b) => `Una bottiglia torna indietro se ha il tappo o l'etichetta fuori posto. ${cap(il(p))} delle bottiglie ha il tappo fuori posto, ${il(q)} l'etichetta fuori posto, ${il(b)} tutti e due.`,
    ask: { any: "Che percentuale delle bottiglie torna indietro?", none: "Che percentuale delle bottiglie non torna indietro?" },
    names: ["tappo", "etichetta"],
    count: "quante sono le bottiglie",
  },
];

/** Due prove indipendenti. */
interface Trials {
  readonly text: (p: number, q: number) => string;
  readonly ask: Readonly<Record<"any" | "one", string>>;
  readonly success: string;
  readonly names: readonly [string, string];
  readonly extra: string;
  /** Percentuali credibili: dalla più bassa alla più alta. */
  readonly lo: number;
}
const TRIALS: readonly Trials[] = [
  {
    text: (p, q) => `Un calciatore segna ${il(p)} dei rigori che tira in casa e ${il(q)} di quelli che tira in trasferta. Ne tira uno in casa e uno in trasferta, con esiti indipendenti.`,
    ask: { any: "La probabilità che ne segni almeno uno è:", one: "La probabilità che ne segni esattamente uno è:" },
    success: "un rigore segnato",
    names: ["in casa", "in trasferta"],
    extra: "Quanti rigori ha tirato finora non serve.",
    lo: 50,
  },
  {
    text: (p, q) => `Una cestista segna ${il(p)} dei tiri liberi e ${il(q)} dei tiri da tre punti. Fa un tiro libero e un tiro da tre, con esiti indipendenti.`,
    ask: { any: "La probabilità che ne segni almeno uno è:", one: "La probabilità che ne segni esattamente uno è:" },
    success: "un tiro segnato",
    names: ["tiro libero", "tiro da tre"],
    extra: "Quanti tiri ha fatto finora non serve.",
    lo: 30,
  },
  {
    text: (p, q) => `Un telefono e un vecchio orologio fanno da sveglia: il telefono suona ${il(p)} delle volte, l'orologio ${il(q)}, in modo indipendente.`,
    ask: { any: "La probabilità che domani ne suoni almeno uno è:", one: "La probabilità che domani ne suoni esattamente uno è:" },
    success: "una sveglia che suona",
    names: ["telefono", "orologio"],
    extra: "Da quanti giorni si usano non serve.",
    lo: 30,
  },
  {
    text: (p, q) => `Per andare a scuola Sara incontra due semafori: il primo è verde ${il(p)} delle volte, il secondo ${il(q)}, in modo indipendente.`,
    ask: { any: "La probabilità che ne trovi verde almeno uno è:", one: "La probabilità che ne trovi verde esattamente uno è:" },
    success: "un semaforo verde",
    names: ["primo semaforo", "secondo semaforo"],
    extra: "Quante volte ci è passata non serve.",
    lo: 20,
  },
];

interface Coloured {
  /** Il testo, dal primo gruppo e dagli altri due: «4 [bandierine] rosse, 2 blu e 3 bianche». */
  readonly text: (first: string, others: string, a: number) => string;
  readonly rule: (first: string, block: boolean) => string;
  /** Vero per un nome femminile: rosse, gialle. */
  readonly feminine: boolean;
  /** «Le bandierine», «delle» (nere): per la soluzione. */
  readonly the: string;
  readonly of: string;
}
const COLOURED: readonly Coloured[] = [
  { feminine: true, the: "Le bandierine", of: "delle", text: (first, others, a) => `Su un filo si appendono in fila $${a}$ bandierine ${first}, ${others}; quelle dello stesso colore sono uguali.`, rule: (first, block) => (block ? `Le file possibili con le bandierine ${first} tutte vicine sono:` : `Le file possibili con una bandierina ${first.replace(/e$/, "a")} a ognuno dei due estremi sono:`) },
  { feminine: true, the: "Le perline", of: "delle", text: (first, others, a) => `Si mettono in fila $${a}$ perline ${first}, ${others}; quelle dello stesso colore sono uguali.`, rule: (first, block) => (block ? `Le file possibili con le perline ${first} tutte vicine sono:` : `Le file possibili con una perlina ${first.replace(/e$/, "a")} a ognuno dei due estremi sono:`) },
  { feminine: false, the: "I gettoni", of: "dei", text: (first, others, a) => `Si mettono in fila $${a}$ gettoni ${first}, ${others}; quelli dello stesso colore sono uguali.`, rule: (first, block) => (block ? `Le file possibili con i gettoni ${first} tutti vicini sono:` : `Le file possibili con un gettone ${first.replace(/i$/, "o")} a ognuno dei due estremi sono:`) },
];
/** Colori al femminile e al maschile plurale. Il primo è quello del vincolo. */
const PALETTES: readonly (readonly (readonly [string, string])[])[] = [
  [["rosse", "rossi"], ["blu", "blu"], ["bianche", "bianchi"]],
  [["gialle", "gialli"], ["rosse", "rossi"], ["blu", "blu"]],
  [["bianche", "bianchi"], ["nere", "neri"], ["rosse", "rossi"]],
];
const coloursOf = ({ ctx, palette }: Of<"colours">): readonly [string, string, string] => {
  const { feminine } = at(COLOURED, ctx);
  const [x, y, z] = at(PALETTES, palette).map(([f, m]) => (feminine ? f : m));
  return [x as string, y as string, z as string];
};

const LEASTS: readonly { readonly text: (p: number, q: number) => string; readonly names: readonly [string, string] }[] = [
  { text: (p, q) => `In un'azienda ${il(p)} dei dipendenti parla inglese e ${il(q)} parla spagnolo. La percentuale dei dipendenti che parlano tutte e due le lingue è, come minimo:`, names: ["inglese", "spagnolo"] },
  { text: (p, q) => `In una scuola ${il(p)} degli studenti ha un computer e ${il(q)} ha un tablet. La percentuale degli studenti che hanno tutti e due è, come minimo:`, names: ["computer", "tablet"] },
  { text: (p, q) => `In un paese ${il(p)} delle case ha un balcone e ${il(q)} ha una cantina. La percentuale delle case che hanno tutti e due è, come minimo:`, names: ["balcone", "cantina"] },
  { text: (p, q) => `In un gruppo di lettori ${il(p)} ha letto il primo volume di una saga e ${il(q)} ha letto il secondo. La percentuale dei lettori che li hanno letti tutti e due è, come minimo:`, names: ["il primo volume", "il secondo volume"] },
];

const GROUP_TEXTS: readonly { readonly text: (a: number, b: number, k: number) => string; readonly few: string; readonly one: string; readonly nobody: string; readonly other: string }[] = [
  { text: (a, b, k) => `Da un gruppo di $${a}$ ragazzi e $${b}$ ragazze si scelgono $${k}$ persone per una giuria, senza ruoli. Le giurie possibili con almeno una ragazza sono:`, few: "ragazze", one: "una ragazza", nobody: "nessuna ragazza", other: "ragazzi" },
  { text: (a, b, k) => `Su uno scaffale ci sono $${a}$ romanzi e $${b}$ fumetti, tutti diversi. Se ne scelgono $${k}$ da portare in vacanza. Le scelte possibili con almeno un fumetto sono:`, few: "fumetti", one: "un fumetto", nobody: "nessun fumetto", other: "romanzi" },
  { text: (a, b, k) => `Un coro ha $${a}$ canzoni italiane e $${b}$ straniere. Ne sceglie $${k}$ per una serata, senza badare all'ordine. Le scelte possibili con almeno una canzone straniera sono:`, few: "canzoni straniere", one: "una straniera", nobody: "nessuna straniera", other: "canzoni italiane" },
];

/** Due tipi, e un segnale che non è perfetto. */
interface Signal {
  readonly text: (p: number, r: number, s: number) => string;
  readonly kinds: readonly [string, string];
  /** La percentuale detta al contrario: che cosa dice il testo e che cosa se ne ricava (la formula la segue). */
  readonly reverse: (s: number) => string;
  /** Il segnale nei due gruppi, e in tutto. */
  readonly flagged: readonly [string, string, string];
  /** Quanti sono i primi, e quanto è affidabile il segnale sugli altri. */
  readonly lo: number;
  readonly hi: number;
  readonly least: number;
}
const SIGNALS: readonly Signal[] = [
  {
    text: (p, r, s) => `${cap(il(p))} dei messaggi che riceve Sara è spam. Un filtro blocca ${il(r)} dei messaggi di spam e lascia passare ${il(s)} di quelli normali. Un messaggio è stato bloccato: qual è la probabilità che sia spam?`,
    kinds: ["messaggi di spam", "messaggi normali"],
    reverse: (s) => `Il filtro lascia passare ${il(s)} dei messaggi normali, quindi ne blocca`,
    flagged: ["Di spam e bloccati", "Normali e bloccati", "I messaggi bloccati"],
    lo: 10,
    hi: 60,
    least: 75,
  },
  {
    text: (p, r, s) => `In una fabbrica ${il(p)} dei pezzi è difettoso. Un controllo scarta ${il(r)} dei pezzi difettosi e accetta ${il(s)} di quelli buoni. Un pezzo è stato scartato: qual è la probabilità che sia difettoso?`,
    kinds: ["pezzi difettosi", "pezzi buoni"],
    reverse: (s) => `Il controllo accetta ${il(s)} dei pezzi buoni, quindi ne scarta`,
    flagged: ["Difettosi e scartati", "Buoni e scartati", "I pezzi scartati"],
    lo: 5,
    hi: 30,
    least: 75,
  },
  {
    text: (p, r, s) => `${cap(il(p))} degli iscritti a un esame ha seguito il corso. Supera l'esame ${il(r)} di chi ha seguito il corso, e non lo supera ${il(s)} degli altri. Un iscritto ha superato l'esame: qual è la probabilità che abbia seguito il corso?`,
    kinds: ["chi ha seguito il corso", "gli altri"],
    reverse: (s) => `Tra chi non ha seguito il corso, ${il(s)} non supera l'esame, quindi lo supera il`,
    flagged: ["Hanno seguito il corso e superato l'esame", "Non l'hanno seguito e hanno superato l'esame", "Quelli che hanno superato l'esame"],
    lo: 40,
    hi: 80,
    least: 60,
  },
  {
    text: (p, r, s) => `In una città piove ${il(p)} dei giorni. Un'app annuncia la pioggia per ${il(r)} dei giorni in cui piove, e non la annuncia per ${il(s)} degli altri. Per domani annuncia la pioggia: qual è la probabilità che piova?`,
    kinds: ["giorni di pioggia", "giorni senza pioggia"],
    reverse: (s) => `Nei giorni senza pioggia l'app non la annuncia per ${il(s)} dei casi, quindi la annuncia per il`,
    flagged: ["Piove e l'app lo annuncia", "Non piove e l'app annuncia la pioggia", "I giorni con la pioggia annunciata"],
    lo: 10,
    hi: 60,
    least: 60,
  },
];

const TWICE: readonly { readonly text: (p: number, r: number, s: number) => string; readonly kinds: readonly [string, string]; readonly each: string }[] = [
  {
    text: (p, r, s) => `In una squadra ${il(p)} dei giocatori è esperto e segna ${il(r)} dei rigori; gli altri ne segnano ${il(s)}. Si sceglie a caso un giocatore, che tira due rigori: per uno stesso giocatore gli esiti sono indipendenti. Con quale probabilità, in percentuale, li segna tutti e due?`,
    kinds: ["un esperto", "uno degli altri"],
    each: "segna due rigori su due",
  },
  {
    text: (p, r, s) => `Una ditta serve ${il(p)} dei clienti con il corriere A, che consegna in tempo ${il(r)} dei pacchi, e gli altri con il corriere B, che ne consegna in tempo ${il(s)}. Un cliente scelto a caso aspetta due pacchi: per uno stesso corriere i ritardi sono indipendenti. Con quale probabilità, in percentuale, arrivano in tempo tutti e due?`,
    kinds: ["un cliente di A", "un cliente di B"],
    each: "riceve in tempo due pacchi su due",
  },
  {
    text: (p, r, s) => `${cap(il(p))} dei concorrenti di un quiz è preparato e risponde giusto ${al(r)} delle domande; gli altri rispondono giusto ${al(s)}. A un concorrente scelto a caso si fanno due domande: per uno stesso concorrente gli esiti sono indipendenti. Con quale probabilità, in percentuale, risponde giusto a tutte e due?`,
    kinds: ["uno preparato", "uno degli altri"],
    each: "risponde giusto due volte su due",
  },
];

const RANDOM_TEXTS: readonly { readonly pool: readonly Named[]; readonly text: (n: number, x: Named, y: Named) => string; readonly any: (x: Named, y: Named) => string; readonly none: (x: Named, y: Named) => string }[] = [
  {
    pool: PEOPLE,
    text: (n, [x], [y]) => `$${n}$ amici, tra cui ${x} e ${y}, si siedono a caso in fila su $${n}$ sedie.`,
    any: ([x], [y]) => `Qual è la probabilità che almeno una delle due sedie agli estremi sia di ${x} o di ${y}?`,
    none: ([x], [y]) => `Qual è la probabilità che nessuna delle due sedie agli estremi sia di ${x} o di ${y}?`,
  },
  {
    pool: BOOKS,
    text: (n, x, y) => `Su uno scaffale si mettono in fila, a caso, $${n}$ libri diversi, tra cui ${x[0]} e ${y[0]}.`,
    any: (x, y) => `Qual è la probabilità che almeno uno tra ${x[1]} e ${y[1]} sia a un estremo della fila?`,
    none: (x, y) => `Qual è la probabilità che né ${x[1]} né ${y[1]} siano a un estremo della fila?`,
  },
  {
    pool: TUNES,
    text: (n, x, y) => `Una lista di $${n}$ brani diversi, tra cui ${x[0]} e ${y[0]}, viene suonata in ordine casuale.`,
    any: (x, y) => `Qual è la probabilità che almeno uno tra ${x[1]} e ${y[1]} sia il primo o l'ultimo brano?`,
    none: (x, y) => `Qual è la probabilità che né ${x[1]} né ${y[1]} siano il primo o l'ultimo brano?`,
  },
];

// ───────────────────────────── le catene dei conteggi ─────────────────────────────

/** I modi di ogni tappa; il prodotto si fa in fondo. */
interface StageState extends Solving {
  readonly first: number;
  readonly second: number;
}
const STAGE: StageState = { first: 1, second: 1, answer: null };

/** L'ultimo passaggio di un conteggio in due tappe. */
const productPiece = <S extends StageState>(note = ""): Part<S> =>
  piece<S>(
    STAGES,
    (s) => ({ ...s, answer: R(s.first * s.second) }),
    (s, after) => `**Il prodotto.** Le due scelte si fanno una dopo l'altra, quindi i modi si moltiplicano: $${s.first} \\cdot ${s.second} = ${N(after.answer as Rational)}$.${note}`,
    [{ error: "STAT.SCELTE_SOMMATE", apply: (s) => ({ ...s, answer: R(s.first + s.second) }) }],
  );

const whoOf = (pool: readonly Named[], [i, j]: Pair): readonly [Named, Named] => [at(pool, i), at(pool, j)];

function rowChain({ form, ctx, who, n }: Of<"ends" | "near">): Part<StageState>[] {
  const [x, y] = whoOf(at(ROW_TEXTS, ctx).pool, who).map(([, then]) => then) as [string, string];
  const pair: readonly Slip<StageState>[] = [
    {
      error: "LOG.ALTRA_DOMANDA",
      late: true,
      apply: (s) => ({ ...s, answer: R(factorialOf(n)), anySize: true }),
      note: `Questi sono i modi di mettere in fila tutti e $${n}$ **senza** la condizione su ${x} e ${y}: la maggior parte non la rispetta.`,
    },
    { error: "STAT.ORDINE_CONTA", apply: (s) => ({ ...s, first: 1 }) },
    // Due possibilità anche per il secondo, come se il posto del primo fosse ancora libero.
    { error: "STAT.RIPETIZIONE", apply: (s) => ({ ...s, first: 4 }) },
  ];
  if (form === "ends") {
    return [
      piece<StageState>(ROWS, (s) => ({ ...s, first: 2 }), () => `**I due estremi.** Si comincia dal vincolo. A sinistra può esserci ${x} oppure ${y}: $2$ possibilità. A destra resta una possibilità sola. In tutto $2 \\cdot 1 = 2$ modi.`, pair),
      piece<StageState>(ROWS, (s) => ({ ...s, second: factorialOf(n - 2) }), (_, after) => `**Gli altri.** Restano $${n - 2}$ posti per gli altri $${n - 2}$, tutti diversi: $${n - 2}! = ${after.second}$ modi.`),
      productPiece(),
    ];
  }
  return [
    piece<StageState>(ROWS, (s) => ({ ...s, first: 2 }), () => `**La coppia.** ${cap(x)} e ${y} stanno vicini: si trattano come un blocco solo. Dentro il blocco l'ordine può essere uno o l'altro: $2$ modi.`, pair),
    piece<StageState>(ROWS, (s) => ({ ...s, second: factorialOf(n - 1) }), (_, after) => `**Gli altri.** Ora in fila ci sono il blocco e gli altri $${n - 2}$: $${n - 1}$ oggetti diversi, che si ordinano in $${n - 1}! = ${after.second}$ modi.`),
    productPiece(),
  ];
}

interface PickState extends StageState {
  /** Tra quanti si sceglie ancora. */
  readonly from: number;
}

function fixedChain({ ctx, who, n, k }: Of<"fixed">): Part<PickState>[] {
  const [x, y] = whoOf(at(FIXED_TEXTS, ctx).pool, who).map(([, then]) => then) as [string, string];
  return [
    piece<PickState>(
      GROUPS,
      (s) => ({ ...s, from: n - 2 }),
      () => `**I posti liberi.** ${cap(x)} ha già un posto: ne restano $${k} - 1 = ${k - 1}$. Si sceglie tra chi rimane, senza ${x} e senza ${y}: $${n} - 2 = ${n - 2}$.`,
      // Chi ha già il posto resta tra quelli da scegliere.
      [{
        error: "LOG.ALTRA_DOMANDA",
        late: true,
        apply: (s) => ({ ...s, answer: R(binomial(n, k)) }),
        note: `Questi sono tutti i gruppi di $${k}$ scelti tra $${n}$, **senza** le due condizioni: ${x} deve esserci, ${y} no.`,
      }, { error: "STAT.RIPETIZIONE", apply: (s) => ({ ...s, from: n - 1 }), note: `Dal gruppo escono in **due**: ${x}, che ha già il suo posto, e ${y}, che non può esserci. Per gli altri posti si sceglie quindi tra $${n} - 2 = ${n - 2}$, non tra $${n - 1}$.` }],
    ),
    piece<PickState>(
      GROUPS,
      (s) => ({ ...s, second: binomial(s.from, k - 1) }),
      (s, after) => `**Le combinazioni.** L'ordine non conta: $\\dbinom{${s.from}}{${k - 1}} = ${after.second}$.`,
      [{ error: "STAT.ORDINE_CONTA", apply: (s) => ({ ...s, second: dispositions(s.from, k - 1) }) }],
    ),
    productPiece(` Il primo fattore è il modo, uno solo, di scegliere ${x}.`),
  ];
}

function coloursChain(model: Of<"colours">): Part<StageState & { readonly times: number }>[] {
  type S = StageState & { readonly times: number };
  const { block, a, b, c } = model;
  const [red, blue, green] = coloursOf(model);
  const { the, of, feminine } = at(COLOURED, model.ctx);
  const [near, those] = feminine ? ["tutte vicine", "ordinarle"] : ["tutti vicini", "ordinarli"];
  const [rest, same] = block ? [1, factorialOf(a)] : [a - 2, 2];
  const m = b + c + rest;
  return [
    piece<S>(
      ROWS,
      (s) => s,
      () =>
        block
          ? `**Il vincolo.** ${the} ${red} stanno ${near}: contano come un blocco solo. Dentro il blocco sono uguali, quindi c'è $1$ modo di ${those}. In fila vanno $${m}$ cose: il blocco, $${b}$ ${blue}, $${c}$ ${green}.`
          : `**Il vincolo.** Due ${the.split(" ")[1]} ${red} vanno ai due estremi. Sono uguali: scambiarli non cambia la fila, quindi c'è $1$ modo. Restano $${m}$ posti, per $${b}$ ${blue}, $${c}$ ${green} e $${a} - 2 = ${rest}$ ${red}.`,
      [{ error: "STAT.ELEMENTI_UGUALI", apply: (s) => ({ ...s, times: same }) }],
    ),
    piece<S>(
      ROWS,
      (s) => s,
      () => `**Gli altri.** Non si usa $${m}! = ${factorialOf(m)}$, che vale per $${m}$ cose tutte diverse. Basta decidere **quali posti** prende ogni colore.`,
      [
        { error: "STAT.ELEMENTI_UGUALI", apply: (s) => ({ ...s, answer: R(factorialOf(m)) }) },
        { error: "STAT.RIPETIZIONE", apply: (s) => ({ ...s, answer: R(3 ** m) }), minor: true },
      ],
    ),
    piece<S>(
      GROUPS,
      (s) => ({ ...s, first: binomial(m, b), second: binomial(m - b, c) }),
      (_, after) => `**Le posizioni.** I posti ${of} ${blue} si scelgono in $\\dbinom{${m}}{${b}} = ${after.first}$ modi; poi quelli ${of} ${green} in $\\dbinom{${m - b}}{${c}} = ${after.second}$. Quello che resta va nei posti rimasti: $1$ modo.`,
      [{ error: "STAT.ORDINE_CONTA", apply: (s) => ({ ...s, first: dispositions(m, b), second: dispositions(m - b, c) }) }],
    ),
    piece<S>(
      STAGES,
      (s) => ({ ...s, answer: R(s.times * s.first * s.second) }),
      (s, after) => `**Il prodotto.** Le scelte si fanno una dopo l'altra: $${s.first} \\cdot ${s.second} = ${N(after.answer as Rational)}$.`,
      [{ error: "STAT.SCELTE_SOMMATE", apply: (s) => ({ ...s, answer: R(s.first + s.second) }) }],
    ),
  ];
}

interface GroupState extends Solving {
  readonly all: number;
  readonly bad: number;
  /** Quanti sono quelli del tipo che nel gruppo contrario c'è da solo. */
  readonly alone: number;
}

function groupChain({ ctx, a, b, k }: Of<"group">): Part<GroupState>[] {
  const { few, one, nobody, other } = at(GROUP_TEXTS, ctx);
  const n = a + b;
  return [
    piece<GroupState>(
      EVENTS,
      (s) => ({ ...s, alone: a }),
      () => `**Il contrario.** Il contrario di «almeno ${one}» è «${nobody}», cioè solo ${other}. Si contano tutti i gruppi e si tolgono quelli.`,
      [
        { error: "STAT.CONTRARIO", apply: (s) => ({ ...s, alone: b }) },
        // «Almeno uno» letto come «uno solo».
        { error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: R(b * binomial(a, k - 1)) }) },
      ],
    ),
    piece<GroupState>(
      VENN,
      (s) => s,
      () => `**Le regioni.** Scegliere prima ${one} ($${b}$ modi) e poi ${k === 2 ? "un altro elemento" : `altri $${k - 1}$ elementi`} tra tutti quelli che restano ($${n - 1}$) non va bene: un gruppo con due ${few} verrebbe contato due volte, a seconda di quale si sceglie all'inizio.`,
      [{ error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => ({ ...s, answer: R(b * binomial(n - 1, k - 1)) }) }],
    ),
    piece<GroupState>(
      GROUPS,
      (s) => ({ ...s, all: binomial(n, k), bad: binomial(s.alone, k) }),
      (s, after) => `**Le combinazioni.** L'ordine non conta. Tutti i gruppi: $\\dbinom{${n}}{${k}} = ${after.all}$. Solo ${other}: $\\dbinom{${s.alone}}{${k}} = ${after.bad}$.`,
      [{ error: "STAT.ORDINE_CONTA", apply: (s) => ({ ...s, all: dispositions(n, k), bad: dispositions(s.alone, k) }) }],
    ),
    piece<GroupState>(EVENTS, (s) => ({ ...s, answer: R(s.all - s.bad) }), (s, after) => `**La differenza.** $${s.all} - ${s.bad} = ${N(after.answer as Rational)}$.`),
  ];
}

// ───────────────────────────── le catene del diagramma ─────────────────────────────

/** Le regioni di due insiemi; `center` è la parte comune come la conta chi risponde. */
interface VennState extends Solving {
  readonly inter: Rational;
  readonly onlyA: Rational;
  readonly onlyB: Rational;
  readonly center: Rational;
  readonly union: Rational;
}
const EMPTY: VennState = { inter: R(0), onlyA: R(0), onlyB: R(0), center: R(0), union: R(0), answer: null };

/**
 * Dalla parte comune (già nello stato) alle regioni, all'unione e, se serve, al contrario. `total` è 100 per le
 * percentuali e 1 per le probabilità, `show` scrive un valore.
 */
function vennPieces(ask: Ask, a: Rational, b: Rational, [x, y]: readonly [string, string], total: Rational, show: (value: Rational) => string): Part<VennState>[] {
  const regions = (s: VennState): VennState => ({ ...s, onlyA: a.sub(s.inter), onlyB: b.sub(s.inter), center: s.inter });
  const texts = (s: VennState, after: VennState) =>
    `**Le regioni.** La parte comune si toglie da tutte e due. Solo ${x}: $${show(a)} - ${show(s.inter)} = ${show(after.onlyA)}$. Solo ${y}: $${show(b)} - ${show(s.inter)} = ${show(after.onlyB)}$. Tutti e due: $${show(s.inter)}$.`;
  if (ask === "one") {
    return [
      // La parte comune tolta una volta sola.
      piece<VennState>(VENN, regions, texts, [{ error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => ({ ...regions(s), onlyB: b }) }]),
      piece<VennState>(
        EVENTS,
        (s) => ({ ...s, answer: s.onlyA.add(s.onlyB) }),
        (s, after) => `**La somma delle regioni.** «Una sola» sono le due regioni senza la parte comune, che non hanno elementi in comune: $${show(s.onlyA)} + ${show(s.onlyB)} = ${show(after.answer as Rational)}$.`,
        [{ error: "STAT.EVENTI_NON_DISGIUNTI", apply: (s) => ({ ...s, answer: a.add(b) }) }],
      ),
    ];
  }
  const finish = (union: Rational) => (ask === "any" ? { union, answer: union as Value } : { union });
  return [
    // Contati solo quelli con una cosa sola.
    piece<VennState>(VENN, regions, texts, [{ error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => ({ ...regions(s), center: R(0) }) }]),
    piece<VennState>(
      EVENTS,
      (s) => ({ ...s, ...finish(s.onlyA.add(s.onlyB).add(s.center)) }),
      (s, after) => `**L'unione.** «Almeno uno dei due» sono le tre regioni insieme: $${show(s.onlyA)} + ${show(s.onlyB)} + ${show(s.center)} = ${show(after.union)}$. È lo stesso di $${show(a)} + ${show(b)} - ${show(s.inter)}$: nella somma la parte comune è contata due volte, e una va tolta.`,
      [{ error: "STAT.EVENTI_NON_DISGIUNTI", apply: (s) => ({ ...s, ...finish(a.add(b)) }) }],
    ),
    ...(ask === "none"
      ? [
          piece<VennState>(
            EVENTS,
            (s) => ({ ...s, answer: total.sub(s.union) }),
            (s, after) => `**Il contrario.** «Nessuno dei due» è il contrario di «almeno uno»: $${show(total)} - ${show(s.union)} = ${show(after.answer as Rational)}$.`,
            // «Nessuno dei due» confuso con «non tutti e due».
            [{ error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: total.sub(s.inter) }) }],
          ),
        ]
      : []),
  ];
}

/** La parte comune è un dato: non è il prodotto. */
const givenCommon = (p: number, q: number, b: number): Part<VennState> =>
  piece<VennState>(
    CONDITIONAL,
    (s) => ({ ...s, inter: R(b) }),
    () => `**La parte comune.** Chi ha tutte e due le cose è ${il(b)}: lo dice il testo. Il prodotto $${P(p)} \\cdot ${P(q)}$ varrebbe solo per due eventi indipendenti, e qui darebbe un altro numero ($${P(R(p * q, 100))}$).`,
    [{ error: "STAT.INDIPENDENZA", apply: (s) => ({ ...s, inter: R(p * q, 100) }) }],
  );

const surveyChain = ({ ctx, ask, p, q, b }: Of<"survey" | "defect">, names: readonly [string, string]): Part<VennState>[] => [givenCommon(p, q, b), ...vennPieces(ask, R(p), R(q), names, R(100), P)];

const defectChain = (model: Of<"survey" | "defect">): Part<VennState>[] => {
  const { names, count } = at(DEFECTS, model.ctx);
  return [
    piece<VennState>(null, (s) => s, () => `**La domanda.** La «o» del testo vuol dire «almeno uno dei due»: chi ha tutti e due i problemi è compreso. Le tre percentuali bastano; ${count} non serve, perché la risposta è una percentuale.`, [insufficientSlip()]),
    ...surveyChain(model, names),
  ];
};

interface CommonState extends Solving {
  readonly union: Rational;
  readonly inter: Rational | null;
  readonly base: Rational;
}
const COMMON: CommonState = { union: R(0), inter: null, base: R(100), answer: null };

function commonChain({ form, ctx, p, q, none }: Of<"common" | "given">): Part<CommonState>[] {
  const { names: [x, y], who } = at(SURVEYS, ctx);
  const given = form === "given";
  const done = (s: CommonState, inter: Rational): CommonState => ({ ...s, inter, ...(given ? {} : { answer: inter }) });
  const sum = R(p + q);
  return [
    piece<CommonState>(
      EVENTS,
      (s) => ({ ...s, union: R(100 - none) }),
      (_, after) => `**Il contrario.** «Nessuna delle due» è il contrario di «almeno una»: hanno almeno una delle due cose $${P(100)} - ${P(none)} = ${P(after.union)}$ di tutti.`,
      [{ error: "STAT.CONTRARIO", apply: (s) => ({ ...s, union: R(none) }) }],
    ),
    piece<CommonState>(
      CONDITIONAL,
      (s) => s,
      () => `**La parte comune.** Il testo non dice che le due cose sono indipendenti: il prodotto $${P(p)} \\cdot ${P(q)}$ non è giustificato. La parte comune si ricava dal diagramma.`,
      [{ error: "STAT.INDIPENDENZA", apply: (s) => done(s, R(p * q, 100)) }],
    ),
    piece<CommonState>(
      VENN,
      (s) => (s.inter === null ? done(s, sum.sub(s.union)) : s),
      (s, after) => `**Le regioni.** Nella somma ${x} più ${y}, $${P(p)} + ${P(q)} = ${P(sum)}$, chi ha tutte e due le cose è contato due volte. Quello che supera $${P(s.union)}$ è la parte comune: $${P(sum)} - ${P(s.union)} = ${P(after.inter as Rational)}$.`,
      // L'eccesso diviso ancora per due.
      [{ error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => done(s, sum.sub(s.union).div(2)) }],
    ),
    ...(given
      ? [
          piece<CommonState>(
            PERCENTAGES,
            (s) => ({ ...s, base: R(p) }),
            (s) => `**Il nuovo totale.** Si sceglie solo tra ${who}: il totale non è più $${P(100)}$, è $${P(p)}$. Chi ha anche l'altra cosa è ${il(s.inter as Rational)} di tutti, e sta tutto lì dentro.`,
            [{ error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, base: R(100) }) }],
          ),
          piece<CommonState>(
            CONDITIONAL,
            (s) => ({ ...s, answer: (s.inter as Rational).div(s.base) }),
            (s, after) => `**La condizionata.** Parte comune divisa per il nuovo totale: $\\dfrac{${N(s.inter as Rational)}}{${N(s.base)}} = ${fractionLatex(after.answer as Rational)}$.`,
            [{ error: "STAT.CONDIZIONATA_SCAMBIATA", apply: (s) => ({ ...s, answer: (s.inter as Rational).div(q) }) }],
          ),
        ]
      : []),
  ];
}

function leastChain({ ctx, p, q }: Of<"least">): Part<Solving & { readonly lack: Rational }>[] {
  type S = Solving & { readonly lack: Rational };
  const [x, y] = at(LEASTS, ctx).names;
  return [
    piece<S>(
      null,
      (s) => s,
      () => `**La domanda.** Quanti hanno tutte e due le cose non si sa: dipende da come i due gruppi si sovrappongono. Se il più piccolo sta dentro il più grande sono ${il(Math.min(p, q))}, ma è solo un caso, quello con la sovrapposizione massima. Si chiede il **minimo**, e per quello i dati bastano.`,
      [insufficientSlip(), { error: "LOG.DA_UN_ESEMPIO", apply: (s) => ({ ...s, answer: R(Math.min(p, q)) }) }],
    ),
    piece<S>(
      CONDITIONAL,
      (s) => s,
      () => `**La parte comune.** Il prodotto $${P(p)} \\cdot ${P(q)}$ sarebbe la parte comune se le due cose fossero indipendenti. Il testo non lo dice.`,
      [{ error: "STAT.INDIPENDENZA", apply: (s) => ({ ...s, answer: R(p * q, 100) }) }],
    ),
    piece<S>(
      EVENTS,
      (s) => ({ ...s, lack: R(200 - p - q) }),
      (_, after) => `**Il contrario.** A chi non ha tutte e due le cose ne manca almeno una. Senza la prima (${x}): $${P(100 - p)}$. Senza la seconda (${y}): $${P(100 - q)}$. Insieme sono al massimo $${P(100 - p)} + ${P(100 - q)} = ${P(after.lack)}$, quando i due gruppi non hanno elementi in comune.`,
    ),
    piece<S>(
      EVENTS,
      (s) => ({ ...s, answer: R(100).sub(s.lack) }),
      (s, after) => `**La differenza.** Tutti gli altri le hanno tutte e due: almeno $${P(100)} - ${P(s.lack)} = ${P(after.answer as Rational)}$.`,
      [
        { error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: s.lack }) },
        // L'eccesso diviso ancora per due.
        { error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => ({ ...s, answer: R(100).sub(s.lack).div(2) }) },
      ],
    ),
  ];
}

function randomChain({ ctx, who, none, n }: Of<"random">): Part<VennState>[] {
  const [x, y] = whoOf(at(RANDOM_TEXTS, ctx).pool, who).map(([, then]) => then) as [string, string];
  const single = R(2, n);
  const pairs = n * (n - 1);
  return [
    piece<VennState>(CLASSIC, (s) => s, () => `**I posti.** ${cap(x)} può finire in uno qualunque ${n === 8 || n === 11 ? "degli" : "dei"} $${n}$ posti, tutti ugualmente probabili, e $2$ sono agli estremi: probabilità $\\dfrac{2}{${n}}${n % 2 === 0 ? ` = ${fractionLatex(single)}` : ""}$. Lo stesso vale per ${y}.`),
    piece<VennState>(
      ROWS,
      (s) => ({ ...s, inter: R(2, pairs) }),
      (_, after) => `**I due estremi.** Tutti e due agli estremi: i posti per la coppia sono $${n} \\cdot ${n - 1} = ${pairs}$ (prima ${x}, poi ${y}), e quelli buoni sono $2$, uno per ogni ordine. Probabilità $\\dfrac{2}{${pairs}} = ${fractionLatex(after.inter)}$.`,
      [
        { error: "STAT.ORDINE_CONTA", apply: (s) => ({ ...s, inter: R(1, pairs) }) },
        // Tutti e due nello stesso posto: n · n casi, 2 · 2 favorevoli.
        { error: "STAT.RIPETIZIONE", apply: (s) => ({ ...s, inter: R(4, n * n) }) },
      ],
    ),
    ...vennPieces(none ? "none" : "any", single, single, [x, y], R(1), fractionLatex),
  ];
}

const fractionLatex = (x: Rational): string => (x.d === 1n ? `${x.n}` : `\\dfrac{${x.n}}{${x.d}}`);

// ───────────────────────────── le catene dell'albero ─────────────────────────────

interface PathState extends Solving {
  /** Quanto pesano i due casi (in percentuale). */
  readonly w1: Rational;
  readonly w2: Rational;
  /** La probabilità di non riuscire, o del falso segnale. */
  readonly miss: Rational;
  readonly a: Rational;
  readonly b: Rational;
}
const PATH: PathState = { w1: R(0), w2: R(0), miss: R(0), a: R(0), b: R(0), answer: null };
const part100 = (x: Rational | number, y: Rational | number): Rational => (typeof x === "number" ? R(x) : x).mul(y).div(100);

function trialsChain({ ctx, ask, p, q }: Of<"trials">): Part<PathState>[] {
  const { success, names: [x, y], extra } = at(TRIALS, ctx);
  const both = part100(p, q);
  const start = piece<PathState>(null, (s) => s, () => `**La domanda.** Chiamo «successo» ${success}. Le due percentuali sono le probabilità di successo, e i due esiti sono indipendenti: basta. ${extra}`, [insufficientSlip()]);
  const misses = `Probabilità di insuccesso: ${x} $${P(100)} - ${P(p)} = ${P(100 - p)}$, ${y} $${P(100)} - ${P(q)} = ${P(100 - q)}$.`;
  if (ask === "one") {
    return [
      start,
      // Il contrario di «tutti e due» non è «uno solo».
      piece<PathState>(EVENTS, (s) => s, () => `**Il contrario.** ${misses}`, [
        { error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: R(100).sub(both) }) },
        { error: "LOG.UNIONE_INTERSEZIONE", apply: (s) => ({ ...s, answer: both }) },
        // La parte comune tolta una volta sola: è la probabilità di «almeno uno».
        { error: "LOG.INCLUSIONE_ESCLUSIONE", apply: (s) => ({ ...s, answer: R(p + q).sub(both) }) },
      ]),
      piece<PathState>(
        CONDITIONAL,
        (s) => ({ ...s, a: part100(p, 100 - q), b: part100(100 - p, q) }),
        (_, after) => `**I percorsi.** «Esattamente uno» succede in due modi. Solo il primo successo (${x}): $${P(p)} \\cdot ${P(100 - q)} = ${P(after.a)}$. Solo il secondo (${y}): $${P(100 - p)} \\cdot ${P(q)} = ${P(after.b)}$.`,
      ),
      piece<PathState>(
        PATHS,
        (s) => ({ ...s, answer: s.a.add(s.b) }),
        (s, after) => `**La somma.** I due percorsi non possono succedere insieme, quindi si sommano: $${P(s.a)} + ${P(s.b)} = ${P(after.answer as Rational)}$.`,
        [{ error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: s.a }) }, { error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: s.b }) }],
      ),
    ];
  }
  return [
    start,
    piece<PathState>(VENN, (s) => s, () => `**Le regioni.** «Almeno uno» comprende tre casi: solo il primo, solo il secondo, tutti e due. Resta fuori un caso solo: nessuno.`, [{ error: "LOG.UNIONE_INTERSEZIONE", apply: (s) => ({ ...s, answer: both }) }]),
    piece<PathState>(EVENTS, (s) => s, () => `**Il contrario.** Conviene calcolare «nessuno». ${misses}`, [
      { error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: R(100).sub(both) }) },
      { error: "STAT.EVENTI_NON_DISGIUNTI", apply: (s) => ({ ...s, answer: R(p + q) }) },
    ]),
    piece<PathState>(CONDITIONAL, (s) => ({ ...s, miss: part100(100 - p, 100 - q) }), (_, after) => `**I percorsi.** Gli esiti sono indipendenti, quindi si moltiplica: $${P(100 - p)} \\cdot ${P(100 - q)} = ${P(after.miss)}$.`, [
      // Dimenticato il caso «tutti e due»: è la probabilità di «esattamente uno».
      { error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: R(p + q).sub(both.mul(2)) }) },
    ]),
    piece<PathState>(EVENTS, (s) => ({ ...s, answer: R(100).sub(s.miss) }), (s, after) => `**La differenza.** Almeno un successo: $${P(100)} - ${P(s.miss)} = ${P(after.answer as Rational)}$.`, [{ error: "STAT.CONTRARIO", apply: (s) => ({ ...s, answer: s.miss }) }]),
  ];
}

/** I due gruppi non sono grandi uguali. */
const weightsPiece = (p: number, [x, y]: readonly [string, string]): Part<PathState> =>
  piece<PathState>(
    CLASSIC,
    (s) => ({ ...s, w1: R(p), w2: R(100 - p) }),
    () => `**I casi.** I due casi di partenza non sono ugualmente probabili: ${x} $${P(p)}$, ${y} $${P(100)} - ${P(p)} = ${P(100 - p)}$.`,
    [{ error: "STAT.CASI_NON_EQUIPROBABILI", apply: (s) => ({ ...s, w1: R(50), w2: R(50) }) }],
  );

function bayesChain({ ctx, p, r, s: right }: Of<"bayes">): Part<PathState>[] {
  const { kinds, reverse, flagged: [first, second, all] } = at(SIGNALS, ctx);
  return [
    piece<PathState>(
      EVENTS,
      (s) => ({ ...s, miss: R(100 - right) }),
      (_, after) => `**Il contrario.** L'ultima percentuale è detta al contrario. ${reverse(right)} $${P(100)} - ${P(right)} = ${P(after.miss)}$.`,
      [{ error: "STAT.CONTRARIO", apply: (s) => ({ ...s, miss: R(right) }) }],
    ),
    weightsPiece(p, kinds),
    piece<PathState>(
      CONDITIONAL,
      (s) => ({ ...s, a: part100(s.w1, r), b: part100(s.w2, s.miss) }),
      (s, after) => `**I percorsi.** ${first}: $${P(s.w1)} \\cdot ${P(r)} = ${P(after.a)}$ di tutti. ${second}: $${P(s.w2)} \\cdot ${P(s.miss)} = ${P(after.b)}$ di tutti. ${cap(il(r))} del testo non è la risposta: parte dal gruppo e arriva al segnale, mentre qui si sa il segnale e si chiede il gruppo.`,
      [{ error: "STAT.CONDIZIONATA_SCAMBIATA", apply: (s) => ({ ...s, answer: R(r, 100) }) }],
    ),
    piece<PathState>(
      PATHS,
      (s) => ({ ...s, answer: s.a.div(s.a.add(s.b)) }),
      (s, after) => `**La formula di Bayes.** ${all} sono in tutto $${P(s.a)} + ${P(s.b)} = ${P(s.a.add(s.b))}$. Il primo percorso, diviso per questo totale: $\\dfrac{${N(s.a)}}{${N(s.a.add(s.b))}} = ${fractionLatex(after.answer as Rational)}$.`,
      [
        { error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: s.a.div(100) }) },
        {
          error: "LOG.ALTRA_DOMANDA",
          late: true,
          apply: (s) => ({ ...s, answer: s.a.add(s.b).div(100) }),
          note: `Questo numero dice quanti sono, su tutti, ${all.charAt(0).toLowerCase()}${all.slice(1)}. È il **denominatore**: la domanda parte da loro e chiede quale parte viene dal primo percorso.`,
        },
      ],
    ),
  ];
}

function twiceChain({ ctx, p, r, s: other }: Of<"twice">): Part<PathState>[] {
  const { kinds, each } = at(TWICE, ctx);
  const [x, y] = kinds;
  const square = (v: number): Rational => part100(v, v);
  return [
    weightsPiece(p, kinds),
    piece<PathState>(
      CONDITIONAL,
      (s) => ({ ...s, a: part100(s.w1, square(r)), b: part100(s.w2, square(other)) }),
      (s, after) =>
        `**I percorsi.** I due esiti sono indipendenti solo **dopo** aver scelto chi: ${x} ${each} con probabilità $${P(r)} \\cdot ${P(r)} = ${P(square(r))}$, ${y} con probabilità $${P(other)} \\cdot ${P(other)} = ${P(square(other))}$. I percorsi: $${P(s.w1)} \\cdot ${P(square(r))} = ${P(after.a)}$ e $${P(s.w2)} \\cdot ${P(square(other))} = ${P(after.b)}$.`,
      // La probabilità di un successo, al quadrato: come se la seconda volta si scegliesse di nuovo a caso.
      [{ error: "STAT.INDIPENDENZA", apply: (s) => { const one = part100(s.w1, r).add(part100(s.w2, other)); return { ...s, answer: part100(one, one) }; } }],
    ),
    piece<PathState>(
      PATHS,
      (s) => ({ ...s, answer: s.a.add(s.b) }),
      (s, after) => `**La somma.** $${P(s.a)} + ${P(s.b)} = ${P(after.answer as Rational)}$.`,
      [{ error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: s.a }) }, { error: "STAT.PERCORSO_SOLO", apply: (s) => ({ ...s, answer: s.b }) }],
    ),
  ];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const isCount = (x: Rational): boolean => x.sign() > 0 && x.isInteger() && x.cmp(25_000) <= 0;
const isPercent = (x: Rational): boolean => x.sign() > 0 && x.cmp(100) < 0 && isTidy(x, 2);
const isProbability = (maxDenominator: number) => (x: Rational): boolean => x.sign() > 0 && x.cmp(1) < 0 && x.d <= BigInt(maxDenominator);

function compositeOf(model: Model): Composite<Value> | null {
  switch (model.form) {
    case "ends":
    case "near":
      return solveProblem(STAGE, rowChain(model), isCount);
    case "fixed":
      return solveProblem<PickState>({ ...STAGE, from: 0 }, fixedChain(model), isCount);
    case "colours":
      return solveProblem({ ...STAGE, times: 1 }, coloursChain(model), isCount);
    case "group":
      return solveProblem<GroupState>({ all: 0, bad: 0, alone: 0, answer: null }, groupChain(model), isCount);
    case "survey":
      return solveProblem(EMPTY, surveyChain(model, at(SURVEYS, model.ctx).names), isPercent);
    case "defect":
      return solveProblem(EMPTY, defectChain(model), isPercent);
    case "common":
      return solveProblem(COMMON, commonChain(model), isPercent);
    case "given":
      return solveProblem(COMMON, commonChain(model), isProbability(2_000));
    case "least":
      return solveProblem({ lack: R(0), answer: null }, leastChain(model), isPercent);
    case "random":
      return solveProblem(EMPTY, randomChain(model), isProbability(200));
    case "trials":
      return solveProblem(PATH, trialsChain(model), isPercent);
    case "bayes":
      return solveProblem(PATH, bayesChain(model), isProbability(400));
    case "twice":
      return solveProblem(PATH, twiceChain(model), isPercent);
  }
}

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["ends", "near", "fixed"],
  3: ["survey", "survey", "common", "given", "given"],
  4: ["defect", "defect", "trials", "trials", "colours", "least", "group"],
  5: ["bayes", "bayes", "twice", "random"],
};

const pairIn = (rng: Rng_, pool: readonly Named[]): Pair => rng.sample(pool.map((_, i) => i), 2) as [number, number];

function buildForm(form: Form, rng: Rng_): Model | null {
  switch (form) {
    case "ends":
    case "near": {
      const ctx = rng.int(0, ROW_TEXTS.length - 1);
      return { form, ctx, who: pairIn(rng, at(ROW_TEXTS, ctx).pool), n: rng.int(5, 8) };
    }
    case "fixed": {
      const ctx = rng.int(0, FIXED_TEXTS.length - 1);
      return { form, ctx, who: pairIn(rng, at(FIXED_TEXTS, ctx).pool), n: rng.int(7, 12), k: rng.int(3, 5) };
    }
    case "survey": {
      const [p, q] = [rng.int(15, 75), rng.int(15, 75)];
      const b = rng.int(3, Math.min(p, q) - 3);
      // Ogni regione del diagramma, anche quella fuori, ha qualcuno.
      return p !== q && p + q - b <= 96 ? { form, ctx: rng.int(0, SURVEYS.length - 1), ask: rng.pick(["any", "one", "none"] as const), p, q, b } : null;
    }
    case "defect": {
      const [p, q] = [rng.int(2, 15), rng.int(2, 15)];
      const b = rng.int(1, Math.max(1, Math.min(p, q) - 1));
      return p !== q ? { form, ctx: rng.int(0, DEFECTS.length - 1), ask: rng.pick(["any", "any", "none"] as const), p, q, b } : null;
    }
    case "common":
    case "given": {
      const [p, q] = [5 * rng.int(4, 16), 5 * rng.int(4, 16)];
      const none = 5 * rng.int(1, 7);
      const both = p + q - (100 - none);
      return p !== q && both >= 5 && both <= Math.min(p, q) - 5 ? { form, ctx: rng.int(0, SURVEYS.length - 1), p, q, none } : null;
    }
    case "trials": {
      const ctx = rng.int(0, TRIALS.length - 1);
      const { lo } = at(TRIALS, ctx);
      const [p, q] = [10 * rng.int(lo / 10, 9), 10 * rng.int(lo / 10, 9)];
      // Un tiro libero è più facile di un tiro da tre.
      return p !== q && (ctx !== 1 || p > q) ? { form, ctx, ask: rng.pick(["any", "one"] as const), p, q } : null;
    }
    case "colours": {
      const block = rng.bool();
      const [a, b, c] = [rng.int(block ? 2 : 4, 5), rng.int(2, 4), rng.int(2, 4)];
      return b + c + (block ? 1 : a - 2) <= 7 && a + b + c <= 10 ? { form, ctx: rng.int(0, COLOURED.length - 1), palette: rng.int(0, PALETTES.length - 1), block, a, b, c } : null;
    }
    case "least": {
      const [p, q] = [5 * rng.int(11, 18), 5 * rng.int(11, 18)];
      return p !== q ? { form, ctx: rng.int(0, LEASTS.length - 1), p, q } : null;
    }
    case "group": {
      const [a, b, k] = [rng.int(4, 8), rng.int(3, 6), rng.int(2, 4)];
      return b >= k && a !== b ? { form, ctx: rng.int(0, GROUP_TEXTS.length - 1), a, b, k } : null;
    }
    case "bayes": {
      const ctx = rng.int(0, SIGNALS.length - 1);
      const { lo, hi, least } = at(SIGNALS, ctx);
      const p = 5 * rng.int(lo / 5, hi / 5);
      const [r, s] = [5 * rng.int(12, 19), 5 * rng.int(least / 5, 19)];
      const right = R(p * r, p * r + (100 - p) * (100 - s));
      return p !== 50 && right.d <= 60n ? { form, ctx, p, r, s } : null;
    }
    case "twice": {
      const p = 10 * rng.intExcept(1, 9, [5]);
      const [r, s] = [10 * rng.int(5, 9), 10 * rng.int(2, 8)];
      return r > s ? { form, ctx: rng.int(0, TWICE.length - 1), p, r, s } : null;
    }
    case "random": {
      const ctx = rng.int(0, RANDOM_TEXTS.length - 1);
      return { form, ctx, who: pairIn(rng, at(RANDOM_TEXTS, ctx).pool), none: rng.bool(), n: rng.int(5, 12) };
    }
  }
}

/** La forma si sceglie una volta sola: le estrazioni si ripetono dentro la forma, così i pesi restano quelli. */
function buildModel(level: Level, rng: Rng_): { readonly model: Model; readonly composite: Composite<Value> } {
  const form = rng.pick(FORMS[level as 2 | 3 | 4 | 5]);
  for (;;) {
    const model = buildForm(form, rng);
    const composite = model && compositeOf(model);
    if (model && composite && composite.count >= (level >= 4 ? 4 : 3)) return { model, composite };
  }
}

// ───────────────────────────── testo e indizi ─────────────────────────────

function promptOf(model: Model): string {
  switch (model.form) {
    case "ends":
    case "near": {
      const { pool, text } = at(ROW_TEXTS, model.ctx);
      return `${text(model.n, ...whoOf(pool, model.who), model.form === "ends")} ${ONLY_NUMBER}`;
    }
    case "fixed": {
      const { pool, text } = at(FIXED_TEXTS, model.ctx);
      return `${text(model.n, model.k, ...whoOf(pool, model.who))} ${ONLY_NUMBER}`;
    }
    case "survey": {
      const c = at(SURVEYS, model.ctx);
      return `${c.two(model.p, model.q)}; ${il(model.b)} ${c.both}. Quale percentuale ${c.ask[model.ask]} ${ONLY_PERCENT}`;
    }
    case "defect": {
      const c = at(DEFECTS, model.ctx);
      return `${c.text(model.p, model.q, model.b)} ${c.ask[model.ask as "any" | "none"]}`;
    }
    case "common":
    case "given": {
      const c = at(SURVEYS, model.ctx);
      const data = `${c.two(model.p, model.q)}; ${il(model.none)} ${c.neither}.`;
      return model.form === "common" ? `${data} Quale percentuale ${c.ask.both} ${ONLY_PERCENT}` : `${data} ${c.given} ${EXACT}`;
    }
    case "trials": {
      const c = at(TRIALS, model.ctx);
      return `${c.text(model.p, model.q)} ${c.ask[model.ask]}`;
    }
    case "colours": {
      const c = at(COLOURED, model.ctx);
      const [x, y, z] = coloursOf(model);
      return `${c.text(x, `$${model.b}$ ${y} e $${model.c}$ ${z}`, model.a)} ${c.rule(x, model.block)}`;
    }
    case "least":
      return at(LEASTS, model.ctx).text(model.p, model.q);
    case "group":
      return at(GROUP_TEXTS, model.ctx).text(model.a, model.b, model.k);
    case "bayes":
      return `${at(SIGNALS, model.ctx).text(model.p, model.r, model.s)} ${EXACT}`;
    case "twice":
      return `${at(TWICE, model.ctx).text(model.p, model.r, model.s)} ${ONLY_PERCENT}`;
    case "random": {
      const c = at(RANDOM_TEXTS, model.ctx);
      const [x, y] = whoOf(c.pool, model.who);
      return `${c.text(model.n, x, y)} ${model.none ? c.none(x, y) : c.any(x, y)} ${EXACT}`;
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "ends":
      return ["Comincia dal vincolo: chi va ai due estremi, e in quanti modi?", "Sistemati i due estremi, gli altri si mettono in fila liberamente nei posti rimasti. Poi moltiplica."];
    case "near":
      return ["Due che stanno sempre vicini si possono trattare come un oggetto solo.", "Conta le file del blocco con gli altri, poi chiediti in quanti modi ci si può disporre dentro il blocco."];
    case "fixed":
      return ["Chi c'è di sicuro e chi non può esserci non si scelgono: quanti posti restano, e tra quanti si sceglie?", "L'ordine conta? Se no, sono combinazioni."];
    case "survey":
    case "defect":
      return ["Disegna due cerchi che si sovrappongono e scrivi per prima la parte comune.", "Prova con $100$ in tutto: quanti stanno solo nel primo cerchio, solo nel secondo, in tutti e due, fuori?"];
    case "common":
      return ["Prova con $100$ in tutto. Quanti stanno in almeno uno dei due cerchi?", "Se sommi le due percentuali, chi è contato due volte?"];
    case "given":
      return ["Prova con $100$ in tutto e trova prima quanti hanno tutte e due le cose.", "Si sceglie solo dentro il primo gruppo: è quello il nuovo totale."];
    case "trials":
      return model.ask === "one" ? ["In quanti modi diversi può succedere «esattamente uno»?", "Per ogni modo servono un successo e un insuccesso: moltiplica, poi somma i due modi."] : ["Qual è il contrario di «almeno uno»?", "Calcola la probabilità che vada male tutte e due le volte."];
    case "colours":
      return ["Oggetti uguali che si scambiano danno la stessa fila.", "Sistema prima quelli del vincolo. Poi scegli quali posti vanno a ogni colore, un colore alla volta."];
    case "least":
      return ["La parte comune può cambiare: quando è la più piccola possibile?", "A quanti manca la prima cosa? E la seconda? Se sono tutte persone diverse, quante ne restano?"];
    case "group":
      return ["Qual è il contrario di «almeno uno»?", "Conta tutti i gruppi e togli quelli fatti con un tipo solo."];
    case "bayes":
      return ["Prova con $10000$ casi: quanti sono del primo tipo e quanti dell'altro?", "Conta quanti danno il segnale nei due gruppi (attento alla percentuale detta al contrario), poi quanti di questi sono del primo tipo."];
    case "twice":
      return ["Disegna l'albero: prima chi è stato scelto, poi i due esiti.", "Lungo ogni percorso la stessa persona prova due volte: la sua probabilità si moltiplica per se stessa. Poi pesa e somma."];
    case "random":
      return ["Qual è la probabilità che il primo dei due sia a un estremo? E tutti e due insieme?", "«Almeno uno dei due» è un'unione: attento a chi conti due volte."];
  }
}

const NOT_ENOUGH = "non è possibile rispondere con i dati assegnati";
const isPercentForm = (form: Form): boolean => form === "defect" || form === "trials" || form === "least";

/** Le probabilità senza «in percentuale» si mostrano come frazioni, come nei passaggi. */
function specOf(level: Level, form: Form, composite: Composite<Value>): AnswerSpec {
  if (form !== "given" && form !== "bayes" && form !== "random") return answerOf(level, composite, (value) => (value === "insufficient" ? NOT_ENOUGH : `$${isPercentForm(form) ? P(value) : N(value)}$`), form === "survey" || form === "common" || form === "twice");
  const { correct, wrong } = composite;
  return { kind: "number", mode: exact, correct: num(correct as Rational), wrong: wrong.map((item) => ({ ...item, value: num(item.value as Rational) })), decimals: true };
}

const draftOf = (level: Level, model: Model, composite: Composite<Value>): ExerciseDraft => ({
  prompt: promptOf(model),
  answer: specOf(level, model.form, composite),
  steps: composite.steps,
  hints: hintsOf(model),
});

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Un caso della popolazione: che cosa ha. */
interface Member {
  readonly a: boolean;
  readonly b: boolean;
}
/** 100 casi costruiti regione per regione: solo la prima cosa, solo la seconda, tutte e due, nessuna. */
function population(onlyA: number, onlyB: number, both: number): readonly Member[] {
  const members: Member[] = [];
  const add = (count: number, a: boolean, b: boolean) => {
    for (let i = 0; i < count; i++) members.push({ a, b });
  };
  add(onlyA, true, false);
  add(onlyB, false, true);
  add(both, true, true);
  add(100 - onlyA - onlyB - both, false, false);
  return members;
}
const count = (members: readonly Member[], test: (m: Member) => boolean): number => members.filter(test).length;
const TESTS: Readonly<Record<Ask | "both", (m: Member) => boolean>> = { any: (m) => m.a || m.b, one: (m) => m.a !== m.b, none: (m) => !m.a && !m.b, both: (m) => m.a && m.b };

/** 100 · 100 casi ugualmente probabili: (i, j) con i e j da 0 a 99. */
function countGrid(test: (i: number, j: number) => boolean): number {
  let total = 0;
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) if (test(i, j)) total++;
  return total;
}

const memo = new Map<string, number>();
const remember = (key: string, compute: () => number): number => {
  const known = memo.get(key) ?? compute();
  memo.set(key, known);
  return known;
};

/** Le file diverse di oggetti presi da un sacchetto (quanti ce ne sono di ogni tipo) che superano la prova, una per una. */
function countRows(bag: readonly number[], test: (row: readonly number[]) => boolean): number {
  const left = [...bag];
  const row: number[] = [];
  const size = bag.reduce((sum, x) => sum + x, 0);
  const go = (): number => {
    if (row.length === size) return test(row) ? 1 : 0;
    let total = 0;
    for (let kind = 0; kind < left.length; kind++) {
      if ((left[kind] as number) === 0) continue;
      left[kind] = (left[kind] as number) - 1;
      row.push(kind);
      total += go();
      row.pop();
      left[kind] = (left[kind] as number) + 1;
    }
    return total;
  };
  return go();
}

/** I sottoinsiemi di k elementi tra n (bit accesi) che superano la prova, uno per uno. */
function countSubsets(n: number, k: number, test: (set: number) => boolean): number {
  let total = 0;
  for (let set = 0; set < 1 << n; set++) {
    let size = 0;
    for (let rest = set; rest > 0; rest &= rest - 1) size++;
    if (size === k && test(set)) total++;
  }
  return total;
}

/** Il valore giusto, contato. */
function counted(model: Model): Rational {
  switch (model.form) {
    case "ends":
    case "near": {
      const { form, n } = model;
      const last = n - 1;
      // I due del vincolo sono il numero 0 e il numero 1.
      const good = (row: readonly number[]): boolean => {
        const [x, y] = [row.indexOf(0), row.indexOf(1)];
        return form === "ends" ? Math.min(x, y) === 0 && Math.max(x, y) === last : Math.abs(x - y) === 1;
      };
      return R(remember(`${form} ${n}`, () => countRows(Array<number>(n).fill(1), good)));
    }
    case "fixed":
      return R(remember(`fixed ${model.n} ${model.k}`, () => countSubsets(model.n, model.k, (set) => (set & 1) === 1 && (set & 2) === 0)));
    case "colours": {
      const { block, a, b, c } = model;
      const good = (row: readonly number[]): boolean => (block ? row.lastIndexOf(0) - row.indexOf(0) === a - 1 : row[0] === 0 && row[row.length - 1] === 0);
      return R(remember(`colours ${block} ${a} ${b} ${c}`, () => countRows([a, b, c], good)));
    }
    case "group":
      // I primi a bit sono del primo tipo.
      return R(remember(`group ${model.a} ${model.b} ${model.k}`, () => countSubsets(model.a + model.b, model.k, (set) => set >> model.a !== 0)));
    case "survey":
    case "defect": {
      const members = population(model.p - model.b, model.q - model.b, model.b);
      const given = count(members, (m) => m.a) === model.p && count(members, (m) => m.b) === model.q && members.length === 100;
      return R(given ? count(members, TESTS[model.ask]) : -1);
    }
    case "common":
    case "given": {
      // L'unica popolazione che rispetta i tre dati, cercata provando ogni parte comune.
      const found: (readonly Member[])[] = [];
      for (let both = 0; both <= Math.min(model.p, model.q); both++) {
        if (model.p + model.q - both > 100) continue;
        const members = population(model.p - both, model.q - both, both);
        if (count(members, TESTS.none) === model.none) found.push(members);
      }
      const [members] = found;
      if (!members || found.length !== 1) return R(-1);
      return model.form === "common" ? R(count(members, TESTS.both)) : R(count(members, TESTS.both), count(members, (m) => m.a));
    }
    case "least": {
      let least = 100;
      for (let both = 0; both <= Math.min(model.p, model.q); both++) {
        if (model.p + model.q - both <= 100) least = Math.min(least, count(population(model.p - both, model.q - both, both), TESTS.both));
      }
      return R(least);
    }
    case "trials":
      return R(countGrid((i, j) => TESTS[model.ask]({ a: i < model.p, b: j < model.q })), 100);
    case "bayes": {
      const first = (i: number): boolean => i < model.p;
      // Tra gli altri il segnale manca nei primi s casi su 100.
      const signal = (i: number, j: number): boolean => (first(i) ? j < model.r : j >= model.s);
      return R(countGrid((i, j) => first(i) && signal(i, j)), countGrid(signal));
    }
    case "twice":
      // j dà i due esiti: le decine il primo, le unità il secondo (le probabilità sono in decimi).
      return R(countGrid((i, j) => { const ok = (i < model.p ? model.r : model.s) / 10; return Math.floor(j / 10) < ok && j % 10 < ok; }), 100);
    case "random": {
      let [good, all] = [0, 0];
      const isEnd = (seat: number): boolean => seat === 0 || seat === model.n - 1;
      for (let x = 0; x < model.n; x++) {
        for (let y = 0; y < model.n; y++) {
          if (x === y) continue;
          all++;
          if ((isEnd(x) || isEnd(y)) !== model.none) good++;
        }
      }
      return R(good, all);
    }
  }
}

function checks(exercise: Exercise): boolean {
  const { model } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const shown = shownValue(exercise.answer);
  return shown !== null && counted(model).eq(shown);
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A07",
  lesson: "V1.M15.L04",
  title: "Probabilità e conteggi da un testo",
  levels: [2, 3, 4, 5],
  parts: [STAGES, ROWS, GROUPS, CLASSIC, EVENTS, CONDITIONAL, PATHS, VENN, PERCENTAGES],
  errors: [
    "LOG.ALTRA_DOMANDA",
    "STAT.SCELTE_SOMMATE",
    "STAT.ORDINE_CONTA",
    "STAT.RIPETIZIONE",
    "STAT.ELEMENTI_UGUALI",
    "STAT.CASI_NON_EQUIPROBABILI",
    "STAT.EVENTI_NON_DISGIUNTI",
    "STAT.CONTRARIO",
    "STAT.INDIPENDENZA",
    "STAT.CONDIZIONATA_SCAMBIATA",
    "STAT.PERCORSO_SOLO",
    "LOG.INCLUSIONE_ESCLUSIONE",
    "LOG.UNIONE_INTERSEZIONE",
    "LOG.DATI_INSUFFICIENTI",
    "LOG.DA_UN_ESEMPIO",
    "CALC.PERCENTUALE",
  ],
  // 8! = 40.320 è la risposta di chi ignora il vincolo; quelle giuste restano sotto 25.000 (isCount).
  limits: { maxInteger: 45_000, maxDenominator: 2_000 },
  generate: ({ level, rng }) => {
    const { model, composite } = buildModel(level, rng);
    return draftOf(level, model, composite);
  },
  verify: checks,
});
