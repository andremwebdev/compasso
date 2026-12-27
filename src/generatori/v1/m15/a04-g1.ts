// V1.M15.A04.g1 — Percentuali e proporzioni nei problemi (risposta: un numero; al livello 4 cinque opzioni).
//
// Composto costruito come V1.M15.A02.g1 (REGOLE.md, «Come scrivere un composto»): ogni forma è una catena di
// pezzi percorsa da `compose`, che scrive da sola `part` e `step` di ogni risposta sbagliata. Lo stato è
// quello che si sa a quel punto del problema; appena c'è la risposta, i pezzi dopo non fanno più niente.
// All'indietro: si sceglie il risultato (persone intere, percentuali pulite), poi i dati del testo.
//
// Livello 2: dal dato di una parte al totale («il 40% sono esperti, gli altri 45 principianti»), una
//            percentuale di una percentuale, che percentuale del totale è una parte.
// Livello 3: il valore iniziale dopo due variazioni (dal valore finale, oppure dalla differenza in euro);
//            la percentuale di tutto il gruppo da due parti in rapporto a : b.
// Livello 4: la forma del TOL: di quanto aumentare per tornare all'inizio; il rapporto tra due gruppi da due
//            percentuali uguali in numero; la percentuale complessiva di due gruppi; che cosa succede a un
//            prodotto (incasso, area) quando cambiano i due fattori.
// Livello 5: tre variazioni con quella di mezzo incognita; la percentuale di una parte dal dato complessivo.
//
// Errori tipici, con il pezzo in cui nascono:
//   CALC.PERCENTUALE (M03.A10)              percentuale riferita alla quantità sbagliata, fattore preso come
//                                           variazione, solo l'ultima variazione annullata, euro presi per punti;
//   CALC.PERCENTUALI_SUCCESSIVE (M03.A10)   variazioni sommate; per tornare indietro la stessa percentuale;
//   CALC.REGOLA_SEGNI (M03.A10)             una diminuzione data come aumento;
//   ALG.COEFFICIENTE_INVERTITO (M05.A01)    da ax = b, x = a/b;
//   CALC.SEGNO_TRASPORTO (M05.A01)          il termine portato dall'altra parte senza cambiare segno;
//   CALC.DIVISIONE_FRAZIONI (M03.A03)       divisione senza capovolgere la seconda frazione;
//   STAT.MEDIA_PONDERATA (M14.A03)          media semplice delle due percentuali;
//   CALC.RAPPORTO_PARTE_TUTTO, LOG.DATI_INSUFFICIENTI   lettura del testo: strategia, senza `part`.
//
// Verifica: con una popolazione (o un prezzo) vera costruita con la risposta letta dal testo mostrato: si
// contano le persone, si applicano le variazioni una per una, e devono tornare i dati del problema.

import { defineGenerator, type Exercise, type ExerciseDraft, type GeneratorContext, type Level } from "../../../esercizi";
import { Rational } from "../../../motore/numbers/rational";
import { Rng } from "../../../motore/random/rng";
import type { ChainPart, Composite } from "../../comuni/composti";
import { decLatex, factorOf, productOf, signedPercent } from "../../comuni/percentages";
import { gcd, R } from "../../comuni/statistics";
import { answerOf, byPercent, cap, del, il, insufficientSlip, isTidy, lastLook, numberLatex, percentLatex, piece, shownValue, solveProblem, type Solving, type Value } from "../../comuni/word-problems";

const CODE = "V1.M15.A04.g1";
type Rng_ = GeneratorContext["rng"];

// Le abilità di base che il composto combina.
const PERCENTAGES = "V1.M03.A10";
const EQUATIONS = "V1.M05.A01";
const FRACTIONS = "V1.M03.A03";
const MEANS = "V1.M14.A03";

type Model =
  /** Il p% ha una proprietà, gli altri sono n: quanti in tutto? */
  | { readonly form: "others"; readonly ctx: number; readonly p: number; readonly n: number }
  /** Il q% del p% sono n: quanti in tutto? */
  | { readonly form: "nested"; readonly ctx: number; readonly p: number; readonly q: number; readonly n: number }
  /** a da una parte e b dall'altra: che percentuale del totale sono i primi? */
  | { readonly form: "share"; readonly ctx: number; readonly a: number; readonly b: number }
  /** Dopo le variazioni p e q il prezzo è `end`: quanto era all'inizio? */
  | { readonly form: "undo"; readonly ctx: number; readonly p: number; readonly q: number; readonly end: Rational }
  /** Dopo le variazioni p e q il prezzo è cambiato di `gap` euro (con il segno): quanto era all'inizio? */
  | { readonly form: "gap"; readonly ctx: number; readonly p: number; readonly q: number; readonly gap: Rational }
  /** Due parti in rapporto a : b, con percentuali r e s: che percentuale di tutti? */
  | { readonly form: "mixed"; readonly ctx: number; readonly a: number; readonly b: number; readonly r: number; readonly s: number }
  /** Dopo p e q, di quanto per cento si torna all'inizio? */
  | { readonly form: "restore"; readonly ctx: number; readonly p: number; readonly q: number }
  /** r dei primi sono tanti quanti s dei secondi: rapporto tra primi e secondi. r e s in percentuale o come frazioni. */
  | { readonly form: "equal"; readonly ctx: number; readonly r: Rational; readonly s: Rational; readonly percent: boolean }
  /** I primi sono il p% di tutti; l'r% dei primi e l's% degli altri: che percentuale di tutti? */
  | { readonly form: "groups"; readonly ctx: number; readonly p: number; readonly r: number; readonly s: number }
  /** Un prodotto di due fattori che variano di p e q: di quanto varia? */
  | { readonly form: "product"; readonly ctx: number; readonly p: number; readonly q: number }
  /** Tre variazioni, quella di mezzo incognita; in tutto `total` per cento, oppure da `start` a `end` euro. */
  | { readonly form: "middle"; readonly p: number; readonly q: number; readonly total: number; readonly start: number | null }
  /** Due parti in rapporto a : b, l'r% dei primi e l'm% di tutti: che percentuale dei secondi? */
  | { readonly form: "hidden"; readonly ctx: number; readonly a: number; readonly b: number; readonly r: number; readonly m: Rational };

type Form = Model["form"];
type Part<S extends Solving> = ChainPart<S>;

// ───────────────────────────── i testi ─────────────────────────────

const L = decLatex;
const ONLY_NUMBER = "Scrivi solo il numero.";
const ONLY_PERCENT = "Scrivi solo il numero, senza il simbolo $\\%$.";
/** «aumenta del 25% e poi diminuisce del 40%». */
const change = (p: number): string => `${p > 0 ? "aumenta" : "diminuisce"} ${del(Math.abs(p))}`;

const OTHERS: readonly { readonly text: (p: number, n: number) => string; readonly rest: string; readonly whole: string }[] = [
  { text: (p, n) => `${cap(il(p))} degli iscritti a un corso di nuoto sono esperti, gli altri $${n}$ sono principianti. Quanti sono gli iscritti in tutto?`, rest: "i principianti", whole: "degli iscritti" },
  { text: (p, n) => `In un parcheggio ${il(p)} dei posti è occupato e i posti liberi sono $${n}$. Quanti posti ha il parcheggio?`, rest: "i posti liberi", whole: "dei posti" },
  { text: (p, n) => `Luca ha già letto ${il(p)} delle pagine di un libro e gliene mancano $${n}$. Quante pagine ha il libro?`, rest: "le pagine che mancano", whole: "delle pagine" },
  { text: (p, n) => `In un bosco ${il(p)} degli alberi sono pini, gli altri $${n}$ sono querce. Quanti alberi ci sono in tutto?`, rest: "le querce", whole: "degli alberi" },
];

const NESTED: readonly { readonly text: (p: number, q: number, n: number) => string; readonly inner: string; readonly whole: string }[] = [
  { text: (p, q, n) => `${cap(il(p))} degli iscritti a una palestra sono ragazzi, e ${il(q)} dei ragazzi fa nuoto. I ragazzi che fanno nuoto sono $${n}$. Quanti sono gli iscritti in tutto?`, inner: "i ragazzi che fanno nuoto", whole: "degli iscritti" },
  { text: (p, q, n) => `${cap(il(p))} dei libri di una biblioteca sono romanzi, e ${il(q)} dei romanzi è in inglese. I romanzi in inglese sono $${n}$. Quanti libri ha la biblioteca?`, inner: "i romanzi in inglese", whole: "dei libri" },
  { text: (p, q, n) => `${cap(il(p))} degli studenti di una scuola viene in autobus, e ${il(q)} di chi viene in autobus ha l'abbonamento. Gli abbonati sono $${n}$. Quanti studenti ha la scuola?`, inner: "gli abbonati", whole: "degli studenti" },
];

const SHARES: readonly { readonly text: (a: number, b: number) => string; readonly total: string }[] = [
  { text: (a, b) => `In un coro cantano $${a}$ uomini e $${b}$ donne. Quale percentuale dei coristi sono gli uomini?`, total: "I coristi" },
  { text: (a, b) => `Un sacchetto contiene $${a}$ palline rosse e $${b}$ palline blu. Quale percentuale delle palline è rossa?`, total: "Le palline" },
  { text: (a, b) => `Una squadra ha vinto $${a}$ partite, ne ha perse $${b}$ e non ne ha pareggiata nessuna. Quale percentuale delle partite ha vinto?`, total: "Le partite" },
];

const PRICES: readonly { readonly subject: string; readonly now: (v: string) => string; readonly ask: string }[] = [
  { subject: "Il prezzo di un articolo", now: (v) => `ora è di $${v}$ euro. Quanto costava l'articolo all'inizio, in euro?`, ask: "Quanto costava l'articolo all'inizio, in euro?" },
  { subject: "Il canone di un abbonamento", now: (v) => `ora è di $${v}$ euro. Quant'era il canone all'inizio, in euro?`, ask: "Quant'era il canone all'inizio, in euro?" },
  { subject: "Il valore di un titolo in borsa", now: (v) => `ora è di $${v}$ euro. Quanto valeva il titolo all'inizio, in euro?`, ask: "Quanto valeva il titolo all'inizio, in euro?" },
];

/** Due parti A e B di un gruppo, e una proprietà che si conta in tutte e due. */
interface Pair {
  /** «In un'azienda per ogni 3 uomini ci sono 5 donne.» */
  readonly ratio: (a: number, b: number) => string;
  /** «Va al lavoro in bicicletta», detto di «il r% degli uomini e il s% delle donne». */
  readonly does: string;
  readonly ofA: string;
  readonly ofB: string;
  readonly ofAll: string;
  /** La domanda sul totale e quella sulla seconda parte. */
  readonly askAll: string;
  readonly askB: string;
  readonly names: readonly [string, string];
}

const PAIRS: readonly Pair[] = [
  {
    ratio: (a, b) => `In un'azienda gli uomini e le donne sono in rapporto $${a} : ${b}$.`,
    does: "Va al lavoro in bicicletta",
    ofA: "degli uomini",
    ofB: "delle donne",
    ofAll: "di tutti i dipendenti",
    askAll: "Quale percentuale dei dipendenti va al lavoro in bicicletta?",
    askB: "Quale percentuale delle donne va al lavoro in bicicletta?",
    names: ["gli uomini", "le donne"],
  },
  {
    ratio: (a, b) => `In una scuola per ogni ${a === 1 ? "ragazzo" : `$${a}$ ragazzi`} ci sono $${b}$ ragazze.`,
    does: "Porta gli occhiali",
    ofA: "dei ragazzi",
    ofB: "delle ragazze",
    ofAll: "di tutti gli studenti",
    askAll: "Quale percentuale degli studenti porta gli occhiali?",
    askB: "Quale percentuale delle ragazze porta gli occhiali?",
    names: ["i ragazzi", "le ragazze"],
  },
  {
    ratio: (a, b) => `In un club i soci adulti e i soci ragazzi sono in rapporto $${a} : ${b}$.`,
    does: "Gioca a scacchi",
    ofA: "degli adulti",
    ofB: "dei ragazzi",
    ofAll: "di tutti i soci",
    askAll: "Quale percentuale dei soci gioca a scacchi?",
    askB: "Quale percentuale dei ragazzi gioca a scacchi?",
    names: ["gli adulti", "i ragazzi"],
  },
];

const RESTORES: readonly { readonly subject: string; readonly must: (up: boolean) => string; readonly start: string }[] = [
  { subject: "Il prezzo di un articolo", must: (up) => `Di quanto per cento deve ${up ? "aumentare" : "diminuire"} per tornare al prezzo iniziale?`, start: "prezzo" },
  { subject: "Il numero degli abitanti di un paese", must: (up) => `Di quanto per cento deve ${up ? "aumentare" : "diminuire"} per tornare al numero iniziale?`, start: "numero" },
  { subject: "Il livello dell'acqua in una vasca", must: (up) => `Di quanto per cento deve ${up ? "aumentare" : "diminuire"} per tornare al livello iniziale?`, start: "livello" },
];

const EQUALS: readonly { readonly text: (r: string, s: string) => string; readonly names: readonly [string, string]; readonly of: readonly [string, string]; readonly letters: readonly [string, string]; readonly count: string }[] = [
  {
    text: (r, s) => `In una scuola portano gli occhiali ${r} dei ragazzi e ${s} delle ragazze, e i ragazzi con gli occhiali sono tanti quante le ragazze con gli occhiali. Il rapporto tra il numero dei ragazzi e quello delle ragazze è:`,
    names: ["i ragazzi", "le ragazze"],
    of: ["dei ragazzi", "delle ragazze"],
    letters: ["m", "f"],
    count: "quanti studenti ci sono",
  },
  {
    text: (r, s) => `In una cassetta sono mature ${r} delle mele e ${s} delle pere, e le mele mature sono tante quante le pere mature. Il rapporto tra il numero delle mele e quello delle pere è:`,
    names: ["le mele", "le pere"],
    of: ["delle mele", "delle pere"],
    letters: ["m", "p"],
    count: "quanti frutti ci sono",
  },
  {
    text: (r, s) => `In un'azienda parlano inglese ${r} degli operai e ${s} degli impiegati, e gli operai che parlano inglese sono tanti quanti gli impiegati che lo parlano. Il rapporto tra il numero degli operai e quello degli impiegati è:`,
    names: ["gli operai", "gli impiegati"],
    of: ["degli operai", "degli impiegati"],
    letters: ["x", "y"],
    count: "quante persone ci lavorano",
  },
];

const GROUPS: readonly { readonly text: (p: number, r: number, s: number) => string; readonly names: readonly [string, string]; readonly unit: string; readonly count: string; readonly small: boolean }[] = [
  {
    text: (p, r, s) => `In una scuola ${il(p)} degli studenti sono ragazze. Porta gli occhiali ${il(r)} delle ragazze e ${il(s)} dei ragazzi. La percentuale degli studenti che porta gli occhiali è:`,
    names: ["le ragazze", "i ragazzi"],
    unit: "degli studenti",
    count: "quanti studenti ci sono",
    small: false,
  },
  {
    text: (p, r, s) => `Una macchina produce ${il(p)} dei pezzi di una fabbrica, una seconda macchina tutti gli altri. È difettoso ${il(r)} dei pezzi della prima e ${il(s)} dei pezzi della seconda. La percentuale dei pezzi difettosi è:`,
    names: ["i pezzi della prima macchina", "i pezzi della seconda"],
    unit: "dei pezzi",
    count: "quanti pezzi si producono",
    small: true,
  },
  {
    text: (p, r, s) => `${cap(il(p))} dei clienti di un negozio paga con la carta, gli altri in contanti. Chiede il sacchetto ${il(r)} di chi paga con la carta e ${il(s)} di chi paga in contanti. La percentuale dei clienti che chiede il sacchetto è:`,
    names: ["i clienti con la carta", "i clienti in contanti"],
    unit: "dei clienti",
    count: "quanti clienti ha il negozio",
    small: false,
  },
];

const PRODUCTS: readonly { readonly text: (p: number, q: number) => string; readonly law: string; readonly letters: readonly [string, string]; readonly missing: string }[] = [
  {
    text: (p, q) => `Un cinema ${p > 0 ? "aumenta" : "abbassa"} ${del(Math.abs(p))} il prezzo del biglietto e vende ${il(Math.abs(q))} di biglietti in ${q > 0 ? "più" : "meno"}. L'incasso:`,
    law: "L'incasso è il prezzo $p$ per il numero $n$ dei biglietti",
    letters: ["p", "n"],
    missing: "senza conoscere il prezzo iniziale",
  },
  {
    text: (p, q) => `In un rettangolo la base ${change(p)} e l'altezza ${change(q)}. L'area:`,
    law: "L'area è la base $b$ per l'altezza $h$",
    letters: ["b", "h"],
    missing: "senza conoscere le misure dei lati",
  },
  {
    text: (p, q) => `La paga oraria di un lavoratore ${change(p)} e le ore lavorate ${q > 0 ? "aumentano" : "diminuiscono"} ${del(Math.abs(q))}. Lo stipendio:`,
    law: "Lo stipendio è la paga oraria $p$ per il numero $h$ delle ore",
    letters: ["p", "h"],
    missing: "senza conoscere la paga iniziale",
  },
];

/** «resta uguale», «aumenta del 4%», «diminuisce del 4%». */
const verdict = (v: Rational): string => (v.isZero() ? "resta uguale" : `${v.sign() > 0 ? "aumenta" : "diminuisce"} ${del(v.abs())}`);

const at = <T>(list: readonly T[], index: number): T => list[index] as T;

// ───────────────────────────── le catene ─────────────────────────────

const fraction = (p: number | Rational): Rational => R(0).add(p).div(100);
const percent = (x: Rational): Rational => x.mul(100);
/** (100 − p)% scritto come frazione su 100. */
const over100 = (p: number): string => `\\dfrac{${p}}{100}`;

/** Da una parte al totale: quale frazione del totale vale il dato (`share`), e il totale. */
interface TotalState extends Solving {
  readonly share: Rational;
}
const TOTAL: TotalState = { share: R(0), answer: null };

const totalEquation = (n: number, slips: Part<TotalState>["slips"]): Part<TotalState> =>
  piece<TotalState>(
    PERCENTAGES,
    (s) => s,
    (s) => `**L'equazione.** Chiamo $x$ il totale. La percentuale è riferita a $x$, che non conosco, non a $${n}$: $${over100(Number(percent(s.share).n))}\\,x = ${n}$.`,
    slips,
  );
const totalSolution = (n: number): Part<TotalState> =>
  piece<TotalState>(
    EQUATIONS,
    (s) => ({ ...s, answer: R(n).div(s.share) }),
    (s, after) => `**Il totale.** Si divide per il coefficiente di $x$: $x = ${n} \\cdot \\dfrac{100}{${percent(s.share).n}} = ${L(after.answer as Rational)}$. Controllo: ${il(percent(s.share))} di $${L(after.answer as Rational)}$ è $${n}$.`,
    [{ error: "ALG.COEFFICIENTE_INVERTITO", apply: (s) => ({ ...s, answer: s.share.div(n) }) }],
  );

function othersChain({ ctx, p, n }: Extract<Model, { form: "others" }>): Part<TotalState>[] {
  const { rest, whole } = at(OTHERS, ctx);
  return [
    piece(
      PERCENTAGES,
      (s) => ({ ...s, share: fraction(100 - p) }),
      () => `**A quale percentuale corrisponde il dato.** Il numero $${n}$ non è ${il(p)}: ${rest} sono il $100\\% - ${p}\\% = ${100 - p}\\%$ ${whole}.`,
      [{ error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, share: fraction(p) }) }],
    ),
    totalEquation(n, [
      // Al dato si aggiunge il p% del dato stesso.
      { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: factorOf(p).mul(n) }) },
      // La percentuale del dato, invece di quella del totale.
      { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: s.share.mul(n) }), minor: true },
    ]),
    totalSolution(n),
  ];
}

function nestedChain({ ctx, p, q, n }: Extract<Model, { form: "nested" }>): Part<TotalState>[] {
  const { inner, whole } = at(NESTED, ctx);
  return [
    piece(
      PERCENTAGES,
      (s) => ({ ...s, share: fraction(p).mul(fraction(q)) }),
      (_, after) => `**La percentuale sul totale.** ${cap(il(q))} è riferito a una parte, non a tutti: ${inner} sono ${il(q)} ${del(p)} ${whole}, cioè $${over100(q)} \\cdot ${over100(p)} = ${L(after.share)}$, ${il(percent(after.share))}.`,
      [
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, share: fraction(q) }) },
        { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, share: fraction(p + q) }) },
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, share: fraction(p) }) },
      ],
    ),
    piece(
      PERCENTAGES,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ il totale: $${L(s.share)}\\,x = ${n}$.`,
    ),
    piece(
      EQUATIONS,
      (s) => ({ ...s, answer: R(n).div(s.share) }),
      (s, after) => `**Il totale.** Si divide per il coefficiente di $x$: $x = ${n} : ${L(s.share)} = ${L(after.answer as Rational)}$. Controllo: ${il(p)} di $${L(after.answer as Rational)}$ è $${L((after.answer as Rational).mul(fraction(p)))}$, e ${il(q)} di $${L((after.answer as Rational).mul(fraction(p)))}$ è $${n}$.`,
    ),
  ];
}

interface ShareState extends Solving {
  readonly total: number;
}

function shareChain({ ctx, a, b }: Extract<Model, { form: "share" }>): Part<ShareState>[] {
  return [
    piece<ShareState>(
      null,
      (s) => ({ ...s, total: a + b }),
      () => `**Il totale.** ${at(SHARES, ctx).total} sono $${a} + ${b} = ${a + b}$: la percentuale è riferita a tutto il gruppo, non all'altra parte.`,
      [{ error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (s) => ({ ...s, total: b }) }],
    ),
    piece<ShareState>(
      PERCENTAGES,
      (s) => ({ ...s, answer: R(100 * a, s.total) }),
      (s, after) => `**La percentuale.** La parte diviso il totale, per $100$: $\\dfrac{${a}}{${s.total}} \\cdot 100 = ${L(after.answer as Rational)}$, cioè ${il(after.answer as Rational)}.`,
      [
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: R(a, s.total) }) },
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: R(a) }) },
      ],
    ),
  ];
}

/** Variazioni una dopo l'altra: il fattore complessivo `k` e la variazione `v` (k − 1). */
interface ChangeState extends Solving {
  readonly k: Rational;
  readonly v: Rational;
}
const CHANGE: ChangeState = { k: R(1), v: R(0), answer: null };

const factorsText = (ps: readonly number[]): string => ps.map((p) => `$${signedPercent(R(p))}$ è «per $${L(factorOf(p))}$»`).join(", ");
/** I fattori moltiplicati, con le due sviste più comuni: sommare, contare solo l'ultima variazione. */
const factorsPiece = (p: number, q: number): Part<ChangeState> =>
  piece<ChangeState>(
    PERCENTAGES,
    (s) => ({ ...s, k: productOf([p, q]) }),
    (_, after) => `**I fattori.** ${factorsText([p, q])}. Una dopo l'altra si moltiplicano: $${L(factorOf(p))} \\cdot ${L(factorOf(q))} = ${L(after.k)}$.`,
    [
      // Due diminuzioni che sommate fanno il 100% (o più) non lasciano niente: errore impossibile.
      { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => (p + q <= -100 ? null : { ...s, k: factorOf(p + q) }) },
      { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, k: factorOf(q) }) },
    ],
  );

function undoChain({ p, q, end }: Extract<Model, { form: "undo" }>): Part<ChangeState>[] {
  return [
    factorsPiece(p, q),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ il valore iniziale: dopo le due variazioni è $${L(s.k)}\\,x$, quindi $${L(s.k)}\\,x = ${L(end)}$.`,
      [
        // Tornare indietro con le percentuali cambiate di segno.
        { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, answer: productOf([-p, -q]).mul(end) }) },
        // Le variazioni applicate di nuovo, invece che tolte.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: s.k.mul(end) }) },
      ],
    ),
    piece<ChangeState>(
      EQUATIONS,
      (s) => ({ ...s, answer: end.div(s.k) }),
      (s, after) => `**Il valore iniziale.** Si divide per il coefficiente di $x$: $x = ${L(end)} : ${L(s.k)} = ${L(after.answer as Rational)}$ euro.`,
    ),
  ];
}

function gapChain({ p, q, gap }: Extract<Model, { form: "gap" }>): Part<ChangeState>[] {
  const size = gap.abs();
  return [
    factorsPiece(p, q),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => ({ ...s, v: s.k.sub(1) }),
      (s, after) => `**La variazione in tutto.** $${L(s.k)} - 1 = ${L(after.v)}$: il valore è ${gap.sign() > 0 ? "salito" : "sceso"} ${del(percent(after.v.abs()))} rispetto all'inizio.`,
      // Il fattore preso come variazione (con il verso del testo).
      [{ error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, v: gap.sign() > 0 ? s.k : s.k.neg() }) }],
    ),
    piece<ChangeState>(
      EQUATIONS,
      (s) => ({ ...s, answer: s.v.isZero() ? null : gap.div(s.v) }),
      (s, after) => `**Il valore iniziale.** Chiamo $x$ il valore iniziale: ${il(percent(s.v.abs()))} di $x$ è $${L(size)}$ euro, cioè $${L(s.v.abs())}\\,x = ${L(size)}$. Quindi $x = ${L(size)} : ${L(s.v.abs())} = ${L(after.answer as Rational)}$ euro.`,
    ),
  ];
}

/** Due parti di un gruppo: le frazioni del totale (`wa`, `wb`) e quanto pesa ognuna sul totale (`ca`, `cb`), in percentuale. */
interface MixState extends Solving {
  readonly wa: Rational;
  readonly wb: Rational;
  readonly ca: Rational;
  readonly cb: Rational;
}
const MIX: MixState = { wa: R(0), wb: R(0), ca: R(0), cb: R(0), answer: null };

/** Dal rapporto a : b alle frazioni del totale; la svista è leggere a/b come frazione del totale. */
const weightsPiece = (a: number, b: number, [first, second]: readonly [string, string]): Part<MixState> =>
  piece<MixState>(
    null,
    (s) => ({ ...s, wa: R(a, a + b), wb: R(b, a + b) }),
    () => `**Dal rapporto alle frazioni del totale.** Con il rapporto $${a} : ${b}$ il totale è fatto di $${a} + ${b} = ${a + b}$ quote uguali: ${first} $\\dfrac{${a}}{${a + b}}$ del totale, ${second} $\\dfrac{${b}}{${a + b}}$.`,
    [{ error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (s) => ({ ...s, wa: R(a, b), wb: R(b - a, b) }) }],
  );

/** Le percentuali delle due parti riportate al totale, poi sommate. */
function mixParts(r: number, s2: number, weights: readonly [string, string], [first, second]: readonly [string, string]): Part<MixState>[] {
  return [
    piece<MixState>(
      PERCENTAGES,
      (s) => ({ ...s, ca: s.wa.mul(r), cb: s.wb.mul(s2) }),
      (_, after) =>
        `**Ogni percentuale, riportata al totale.** Le due percentuali sono riferite a gruppi diversi. ${cap(first)}: ${il(r)} ${weights[0]} del totale è ${il(after.ca)} del totale. ${cap(second)}: ${il(s2)} ${weights[1]} è ${il(after.cb)}.`,
      [
        // Tutte e due lette come percentuali del totale.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, ca: R(r), cb: R(s2) }) },
        // Ognuna attaccata all'altro gruppo.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, ca: s.wa.mul(s2), cb: s.wb.mul(r) }) },
      ],
    ),
    piece<MixState>(
      MEANS,
      (s) => ({ ...s, answer: s.ca.add(s.cb) }),
      (s, after) => `**Tutto il gruppo.** Ora le due percentuali sono dello stesso totale e si sommano: $${numberLatex(s.ca)} + ${numberLatex(s.cb)} = ${numberLatex(after.answer as Rational)}$, cioè ${il(after.answer as Rational)}. È una media di $${r}\\%$ e $${s2}\\%$ con i pesi dei due gruppi.`,
      [
        { error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: R(r + s2, 2) }) },
        // Contato un gruppo solo.
        { error: "CALC.PERCENTUALE", note: `Questa è solo la parte che viene da un gruppo (${first}). La domanda è su tutti: va aggiunta quella che viene dall'altro (${second}).`, apply: (s) => ({ ...s, answer: s.ca }) },
      ],
    ),
  ];
}

const mixedChain = ({ ctx, a, b, r, s }: Extract<Model, { form: "mixed" }>): Part<MixState>[] => {
  const { names } = at(PAIRS, ctx);
  return [weightsPiece(a, b, names), ...mixParts(r, s, [`di $\\dfrac{${a}}{${a + b}}$`, `di $\\dfrac{${b}}{${a + b}}$`], names)];
};

function groupsChain({ ctx, p, r, s }: Extract<Model, { form: "groups" }>): Part<MixState>[] {
  const { names, unit } = at(GROUPS, ctx);
  return [
    piece<MixState>(
      null,
      (state) => ({ ...state, wa: fraction(p), wb: fraction(100 - p) }),
      () => `**Il totale non serve.** Si chiede una percentuale, non quanti sono: qualunque sia il numero ${unit}, ${names[0]} sono ${il(p)} del totale e ${names[1]} sono il $100\\% - ${p}\\% = ${100 - p}\\%$.`,
      [insufficientSlip()],
    ),
    ...mixParts(r, s, [del(p), del(100 - p)], names),
  ];
}

function restoreChain({ ctx, p, q }: Extract<Model, { form: "restore" }>): Part<ChangeState>[] {
  const { start } = at(RESTORES, ctx);
  return [
    piece<ChangeState>(
      PERCENTAGES,
      (s) => ({ ...s, k: productOf([p, q]) }),
      (_, after) => `**I fattori.** ${factorsText([p, q])}. Una dopo l'altra si moltiplicano: $${L(factorOf(p))} \\cdot ${L(factorOf(q))} = ${L(after.k)}$. Il ${start} è ora $${L(after.k)}$ volte quello iniziale.`,
      [
        // Le tre variazioni devono «sommare zero».
        { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, answer: R(p + q).abs() }) },
        // Annullata solo l'ultima.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: R(q).abs() }) },
      ],
    ),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => s,
      (s) => `**L'equazione.** Cerco il fattore $x$ che riporta all'inizio: $${L(s.k)}\\,x = 1$. Non basta ${s.k.cmp(1) < 0 ? "aumentare" : "diminuire"} ${del(percent(s.k.sub(1).abs()))}, perché ora la percentuale si calcola su un valore diverso.`,
      [
        { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, answer: percent(s.k.sub(1).abs()) }) },
        // Annullata bene, ma solo l'ultima variazione: anche questa percentuale può essere periodica, come quella giusta.
        { error: "CALC.PERCENTUALE", note: `Questa percentuale annulla solo l'ultima variazione. Per tornare al ${start} iniziale bisogna annullarle tutte e due: si parte dal fattore complessivo $${L(productOf([p, q]))}$ e si cerca quello che lo riporta a $1$.`, apply: (s) => ({ ...s, answer: percent(factorOf(q).inv().sub(1).abs()) }) },
        { error: "CALC.PERCENTUALE", note: `Questa percentuale annulla solo la prima variazione. Per tornare al ${start} iniziale bisogna annullarle tutte e due: si parte dal fattore complessivo $${L(productOf([p, q]))}$ e si cerca quello che lo riporta a $1$.`, apply: (s) => ({ ...s, answer: percent(factorOf(p).inv().sub(1).abs()) }) },
        ...(productOf([p, q]).cmp(1) < 0 ? [{ error: "CALC.PERCENTUALE" as const, apply: (s: ChangeState) => ({ ...s, answer: percent(s.k) }) }] : []),
      ],
    ),
    piece<ChangeState>(
      EQUATIONS,
      (s) => ({ ...s, k: s.k.inv() }),
      (s, after) => `**Il fattore per tornare.** $x = \\dfrac{1}{${L(s.k)}} = ${numberLatex(after.k)}$.`,
    ),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => ({ ...s, answer: percent(s.k.sub(1).abs()) }),
      (s, after) => `**In percentuale.** La differenza tra $${numberLatex(s.k)}$ e $1$ è $${numberLatex(s.k.sub(1).abs())}$: deve ${s.k.cmp(1) > 0 ? "aumentare" : "diminuire"} ${byPercent(after.answer as Rational)}.`,
      // Il fattore letto come variazione: 2,5 volte come «aumenta del 250%». Con due cali è la sola sbagliata più grande della giusta.
      [{ error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: percent(s.k) }), minor: productOf([p, q]).cmp(1) < 0 }],
    ),
  ];
}

const amount = (x: Rational, asPercent: boolean): string => (asPercent ? `${il(percent(x))}` : `i $\\dfrac{${x.n}}{${x.d}}$`);
const coefficient = (x: Rational, asPercent: boolean): string => (asPercent ? over100(Number(percent(x).n)) : `\\dfrac{${x.n}}{${x.d}}`);
function equalChain({ ctx, r, s, percent: asPercent }: Extract<Model, { form: "equal" }>): Part<Solving>[] {
  const { names, of, letters: [u, d] } = at(EQUALS, ctx);
  const [cu, cd] = [coefficient(r, asPercent), coefficient(s, asPercent)];
  const right = s.div(r);
  const [m, n] = [right.n, right.d];
  return [
    piece<Solving>(
      null,
      (state) => state,
      () => `**La traduzione.** Chiamo $${u}$ il numero ${of[0]} e $${d}$ quello ${of[1]}. «Sono tanti quanti» è un'uguaglianza: $${cu}\\,${u} = ${cd}\\,${d}$. Le incognite sono due e l'equazione è una, ma si chiede solo il rapporto $\\dfrac{${u}}{${d}}$, e per quello basta.`,
      [insufficientSlip()],
    ),
    piece<Solving>(
      EQUATIONS,
      (state) => state,
      () => `**Il rapporto.** Si dividono i due membri per $${d}$ e per il coefficiente di $${u}$: $\\dfrac{${u}}{${d}} = ${cd} : ${cu}$. Il coefficiente di $${u}$ è il divisore.`,
      [
        { error: "ALG.COEFFICIENTE_INVERTITO", apply: (state) => ({ ...state, answer: r.div(s) }) },
        // Uguagliati quelli che restano fuori.
        { error: "CALC.PERCENTUALE", note: `Così uguagli quelli che **restano fuori** dalle due parti, $1 - ${cu}$ e $1 - ${cd}$. Il testo dice che sono uguali le due parti: si parte da $${cu}\\,${u} = ${cd}\\,${d}$.`, apply: (state) => ({ ...state, answer: R(1).sub(s).div(R(1).sub(r)) }) },
      ],
    ),
    piece<Solving>(
      FRACTIONS,
      (state) => ({ ...state, answer: right }),
      () => `**La divisione.** Si moltiplica per il reciproco del divisore: $${cd} \\cdot ${asPercent ? `\\dfrac{100}{${percent(r).n}}` : `\\dfrac{${r.d}}{${r.n}}`} = ${n === 1n ? m : `\\dfrac{${m}}{${n}}`}$.`,
      asPercent ? [] : [{ error: "CALC.DIVISIONE_FRAZIONI", apply: (state) => ({ ...state, answer: s.mul(r) }) }],
    ),
    lastLook<Solving>(
      () => `**Che cosa vuol dire.** Il numero ${of[0]} e quello ${of[1]} stanno come $${m} : ${n}$. È il rapporto tra le due parti, non la frazione del totale: ${names[0]} sono $\\dfrac{${m}}{${m + n}}$ di tutti, ${names[1]} $\\dfrac{${n}}{${m + n}}$.`,
      [
        { error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (state) => ({ ...state, answer: right.div(right.add(1)) }) },
        { error: "CALC.RAPPORTO_PARTE_TUTTO", apply: (state) => ({ ...state, answer: right.add(1).inv() }), minor: !asPercent },
      ],
    ),
  ];
}

function productChain({ ctx, p, q }: Extract<Model, { form: "product" }>): Part<ChangeState>[] {
  const { law, letters: [x, y], missing } = at(PRODUCTS, ctx);
  return [
    piece<ChangeState>(
      null,
      (s) => s,
      () => `**La traduzione.** ${law}: all'inizio $${x}${y}$, dopo $${L(factorOf(p))}\\,${x} \\cdot ${L(factorOf(q))}\\,${y}$. Si confronta con $${x}${y}$, che si semplifica: si risponde anche ${missing}.`,
      [insufficientSlip()],
    ),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => ({ ...s, k: productOf([p, q]) }),
      (_, after) => `**I fattori.** $${L(factorOf(p))} \\cdot ${L(factorOf(q))} = ${L(after.k)}$.`,
      [
        { error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, k: factorOf(p + q) }) },
        // Contata una variazione sola.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, k: factorOf(q) }) },
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, k: factorOf(p) }), minor: true },
      ],
    ),
    piece<ChangeState>(
      PERCENTAGES,
      (s) => ({ ...s, answer: percent(s.k.sub(1)) }),
      (s, after) => `**La variazione.** $${L(s.k)} - 1 = ${L(s.k.sub(1))}$: ${verdict(after.answer as Rational)}.`,
      [{ error: "CALC.REGOLA_SEGNI", apply: (s) => ({ ...s, answer: percent(R(1).sub(s.k)) }) }],
    ),
  ];
}

/** La variazione di mezzo: `known` è il prodotto dei fattori noti, `all` il fattore complessivo, `k` quello cercato. */
interface MiddleState extends Solving {
  readonly known: Rational;
  readonly all: Rational;
  readonly k: Rational;
}

function middleChain({ p, q, total, start }: Extract<Model, { form: "middle" }>): Part<MiddleState>[] {
  const all = factorOf(total);
  const end = start === null ? null : all.mul(start);
  return [
    piece<MiddleState>(
      PERCENTAGES,
      (s) => ({ ...s, known: productOf([p, q]) }),
      (_, after) => `**I fattori noti.** ${factorsText([p, q])}: insieme $${L(factorOf(p))} \\cdot ${L(factorOf(q))} = ${L(after.known)}$ (l'ordine non conta).`,
      [{ error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, answer: R(total - p - q) }) }],
    ),
    piece<MiddleState>(
      PERCENTAGES,
      (s) => ({ ...s, all }),
      () =>
        end === null
          ? `**Il fattore complessivo.** ${total === 0 ? "Alla fine il valore è quello iniziale: in tutto «per $1$»" : `In tutto $${signedPercent(R(total))}$ è «per $${L(all)}$»`}.`
          : `**Il fattore complessivo.** Da $${start}$ a $${L(end)}$ euro: $\\dfrac{${L(end)}}{${start}} = ${L(all)}$.`,
      [
        // La variazione presa come fattore, oppure gli euro presi per punti percentuali.
        { error: "CALC.PERCENTUALE", apply: (s) => (end === null ? (total === 0 ? null : { ...s, all: fraction(Math.abs(total)) }) : { ...s, all: R(1).add(fraction(end.sub(start as number))) }) },
      ],
    ),
    piece<MiddleState>(
      PERCENTAGES,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ il fattore della variazione di mezzo: $${L(s.known)}\\,x = ${L(s.all)}$.`,
      // Le variazioni note tolte cambiando il segno delle percentuali.
      [{ error: "CALC.PERCENTUALI_SUCCESSIVE", apply: (s) => ({ ...s, known: R(1), all: s.all.mul(productOf([-p, -q])) }) }],
    ),
    piece<MiddleState>(
      EQUATIONS,
      (s) => ({ ...s, k: s.all.div(s.known) }),
      (s, after) => `**Il fattore cercato.** $x = ${L(s.all)} : ${L(s.known)} = ${L(after.k)}$.`,
      [{ error: "ALG.COEFFICIENTE_INVERTITO", apply: (s) => ({ ...s, k: s.known.div(s.all) }) }],
    ),
    piece<MiddleState>(
      PERCENTAGES,
      (s) => ({ ...s, answer: percent(s.k.sub(1)) }),
      (s, after) => `**La variazione.** $${L(s.k)} - 1 = ${L(s.k.sub(1))}$, cioè $${signedPercent(after.answer as Rational)}$.`,
      [
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, answer: percent(s.k) }) },
        { error: "CALC.REGOLA_SEGNI", apply: (s) => ({ ...s, answer: percent(R(1).sub(s.k)) }) },
      ],
    ),
  ];
}

function hiddenChain({ ctx, a, b, r, m }: Extract<Model, { form: "hidden" }>): Part<MixState>[] {
  const { names } = at(PAIRS, ctx);
  return [
    weightsPiece(a, b, names),
    piece<MixState>(
      PERCENTAGES,
      (s) => ({ ...s, ca: s.wa.mul(r) }),
      (_, after) => `**La parte che conosco, riportata al totale.** ${cap(names[0])}: ${il(r)} di $\\dfrac{${a}}{${a + b}}$ del totale è ${il(after.ca)} del totale.`,
      [
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, ca: R(r) }) },
        // Le frazioni dei due gruppi scambiate.
        { error: "CALC.PERCENTUALE", apply: (s) => ({ ...s, ca: s.wb.mul(r), wb: s.wa }) },
      ],
    ),
    piece<MixState>(
      MEANS,
      (s) => s,
      (s) => `**L'equazione.** Chiamo $x$ la percentuale cercata. Le due parti insieme danno ${il(m)}: $${numberLatex(s.ca)} + \\dfrac{${b}}{${a + b}}\\,x = ${L(m)}$.`,
      [{ error: "STAT.MEDIA_PONDERATA", apply: (s) => ({ ...s, answer: m.mul(2).sub(r) }) }],
    ),
    piece<MixState>(
      EQUATIONS,
      (s) => ({ ...s, answer: m.sub(s.ca).div(s.wb) }),
      (s, after) => `**La soluzione.** $\\dfrac{${b}}{${a + b}}\\,x = ${L(m)} - ${numberLatex(s.ca)} = ${numberLatex(m.sub(s.ca))}$, quindi $x = ${numberLatex(m.sub(s.ca))} \\cdot \\dfrac{${a + b}}{${b}} = ${L(after.answer as Rational)}$: ${il(after.answer as Rational)}.`,
      [{ error: "CALC.SEGNO_TRASPORTO", apply: (s) => ({ ...s, answer: m.add(s.ca).div(s.wb) }) }],
    ),
  ];
}

// ───────────────────────────── costruzione all'indietro ─────────────────────────────

const PERCENTS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75] as const;
const FACTORS = [-60, -50, -40, -30, -25, -20, -10, 10, 20, 25, 30, 40, 50, 60] as const;

const isCount = (x: Rational): boolean => x.isInteger() && x.sign() > 0;
const isMoney = (x: Rational): boolean => x.sign() > 0 && isTidy(x, 2) && x.cmp(20_000) < 0;
/** Una percentuale di un gruppo, scritta da Andrea: positiva, con al più due cifre dopo la virgola. */
const isShare = (x: Rational): boolean => x.sign() > 0 && isTidy(x, 3) && x.cmp(300) < 0;

function compositeOf(model: Model): Composite<Value> | null {
  switch (model.form) {
    case "others":
      return solveProblem(TOTAL, othersChain(model), isCount);
    case "nested":
      return solveProblem(TOTAL, nestedChain(model), isCount);
    case "share":
      return solveProblem<ShareState>({ total: 0, answer: null }, shareChain(model), isShare);
    case "undo":
      return solveProblem(CHANGE, undoChain(model), isMoney);
    case "gap":
      return solveProblem(CHANGE, gapChain(model), isMoney);
    case "mixed":
      return solveProblem(MIX, mixedChain(model), isShare);
    case "restore":
      // Sotto il 100%, oppure un aumento fino al 200%; periodici solo con il denominatore 3.
      return solveProblem(CHANGE, restoreChain(model), (x) => x.sign() > 0 && isTidy(x, 1, 3) && x.cmp(productOf([model.p, model.q]).cmp(1) < 0 ? 150 : 99) <= 0);
    case "equal":
      return solveProblem<Solving>({ answer: null }, equalChain(model), (x) => x.sign() > 0 && x.d <= 30n && x.n <= 30n);
    case "groups":
      return solveProblem(MIX, groupsChain(model), (x) => x.sign() > 0 && isTidy(x, 1) && x.cmp(100) <= 0);
    case "product":
      return solveProblem(CHANGE, productChain(model), (x) => isTidy(x, 2) && x.cmp(-100) > 0);
    case "middle":
      return solveProblem<MiddleState>({ known: R(1), all: R(1), k: R(1), answer: null }, middleChain(model), (x) => isTidy(x, 2, 9) && x.cmp(1000) < 0);
    case "hidden":
      return solveProblem(MIX, hiddenChain(model), isShare);
  }
}

const FORMS: Readonly<Record<2 | 3 | 4 | 5, readonly Form[]>> = {
  2: ["others", "others", "nested", "nested", "share"],
  3: ["undo", "undo", "gap", "mixed", "mixed"],
  4: ["restore", "restore", "equal", "groups", "product"],
  5: ["middle", "middle", "hidden"],
};

/** Due parti in rapporto a : b, ridotto, con a < b (così a/b può sembrare una frazione del totale). */
function pickRatio(rng: Rng_): { readonly a: number; readonly b: number } {
  const [a, b] = rng.pick([[1, 2], [1, 3], [1, 4], [2, 3], [3, 5], [3, 4], [3, 7], [2, 5], [1, 5], [4, 5], [7, 9], [9, 11], [3, 17], [7, 13], [9, 16], [2, 8]] as const);
  const g = gcd(a, b);
  return { a: a / g, b: b / g };
}

function buildForm(form: Form, rng: Rng_): Model | null {
  switch (form) {
    case "others": {
      const p = 5 * rng.intExcept(2, 18, [10]);
      const n = R(10 * rng.int(4, 80)).mul(fraction(100 - p));
      return n.isInteger() ? { form, ctx: rng.int(0, OTHERS.length - 1), p, n: Number(n.n) } : null;
    }
    case "nested": {
      const [p, q] = [rng.pick(PERCENTS), rng.pick(PERCENTS)];
      const n = R(10 * rng.int(6, 200)).mul(fraction(p)).mul(fraction(q));
      return n.isInteger() && p + q < 100 && p !== q ? { form, ctx: rng.int(0, NESTED.length - 1), p, q, n: Number(n.n) } : null;
    }
    case "share": {
      const a = rng.int(3, 45);
      const b = rng.int(a + 1, 75);
      return isTidy(R(100 * a, a + b), 1) ? { form, ctx: rng.int(0, SHARES.length - 1), a, b } : null;
    }
    case "undo": {
      const [p, q] = [rng.pick(FACTORS), rng.pick(FACTORS)];
      return { form, ctx: rng.int(0, PRICES.length - 1), p, q, end: productOf([p, q]).mul(10 * rng.int(2, 60)) };
    }
    case "gap": {
      const [p, q] = [rng.pick(FACTORS), rng.pick(FACTORS)];
      const gap = productOf([p, q]).sub(1).mul(10 * rng.int(4, 80));
      return gap.isZero() || !gap.isInteger() ? null : { form, ctx: rng.int(0, PRICES.length - 1), p, q, gap };
    }
    case "mixed": {
      const { a, b } = pickRatio(rng);
      const r = 5 * rng.int(1, 16);
      const s = 5 * rng.intExcept(1, 16, [r / 5]);
      return isTidy(R(a * r + b * s, a + b), 1) ? { form, ctx: rng.int(0, PAIRS.length - 1), a, b, r, s } : null;
    }
    case "restore": {
      const [p, q] = [5 * rng.intExcept(-15, 20, [0]), 5 * rng.intExcept(-15, 20, [0])];
      // La somma e l'ultima variazione vanno nello stesso verso del risultato: così le sbagliate sono credibili.
      const direction = productOf([p, q]).sub(1).sign();
      return direction !== 0 && Math.sign(p + q) === direction && Math.sign(q) === direction ? { form, ctx: rng.int(0, RESTORES.length - 1), p, q } : null;
    }
    case "equal": {
      const ctx = rng.int(0, EQUALS.length - 1);
      if (rng.bool(0.6)) {
        const r = 5 * rng.int(2, 18);
        return { form, ctx, r: fraction(r), s: fraction(5 * rng.intExcept(2, 18, [r / 5])), percent: true };
      }
      const proper = [R(1, 2), R(1, 3), R(2, 3), R(1, 4), R(3, 4), R(2, 5), R(3, 5), R(4, 5), R(1, 5), R(5, 6), R(3, 8), R(2, 7)];
      const [r, s] = rng.sample(proper, 2) as [Rational, Rational];
      return r.n === 1n || s.n === 1n ? null : { form, ctx, r, s, percent: false };
    }
    case "groups": {
      const ctx = rng.int(0, GROUPS.length - 1);
      const small = at(GROUPS, ctx).small;
      const r = small ? rng.int(1, 10) : 5 * rng.int(1, 14);
      const s = small ? rng.intExcept(1, 10, [r]) : 5 * rng.intExcept(1, 14, [r / 5]);
      // La somma sotto il 100%: altrimenti l'opzione si scarta da sola.
      return r + s < 100 ? { form, ctx, p: 10 * rng.intExcept(2, 8, [5]), r, s } : null;
    }
    case "product": {
      const [p, q] = [rng.pick(FACTORS), rng.pick(FACTORS)];
      return p === q ? null : { form, ctx: rng.int(0, PRODUCTS.length - 1), p, q };
    }
    case "middle": {
      const [p, q, x] = [rng.pick(FACTORS), rng.pick(FACTORS), rng.pick(FACTORS)];
      const total = percent(productOf([p, x, q]).sub(1));
      if (!total.isInteger()) return null;
      const start = rng.bool(0.4) && !total.isZero() ? 100 * rng.int(2, 9) : null;
      return { form, p, q, total: Number(total.n), start };
    }
    case "hidden": {
      const { a, b } = pickRatio(rng);
      const r = 5 * rng.int(1, 14);
      const s = 5 * rng.intExcept(1, 18, [r / 5]);
      const m = R(a * r + b * s, a + b);
      return isTidy(m, 1) ? { form, ctx: rng.int(0, PAIRS.length - 1), a, b, r, m } : null;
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
    case "others":
      return `${at(OTHERS, model.ctx).text(model.p, model.n)} ${ONLY_NUMBER}`;
    case "nested":
      return `${at(NESTED, model.ctx).text(model.p, model.q, model.n)} ${ONLY_NUMBER}`;
    case "share":
      return `${at(SHARES, model.ctx).text(model.a, model.b)} ${ONLY_PERCENT}`;
    case "undo": {
      const { subject, now } = at(PRICES, model.ctx);
      return `${subject} ${change(model.p)} e poi ${change(model.q)}: ${now(L(model.end))} ${ONLY_NUMBER}`;
    }
    case "gap": {
      const { subject, ask } = at(PRICES, model.ctx);
      return `${subject} ${change(model.p)} e poi ${change(model.q)}. Alla fine è $${L(model.gap.abs())}$ euro più ${model.gap.sign() > 0 ? "alto" : "basso"} dell'inizio. ${ask} ${ONLY_NUMBER}`;
    }
    case "mixed": {
      const c = at(PAIRS, model.ctx);
      return `${c.ratio(model.a, model.b)} ${c.does} ${il(model.r)} ${c.ofA} e ${il(model.s)} ${c.ofB}. ${c.askAll} ${ONLY_PERCENT}`;
    }
    case "restore": {
      const { subject, must } = at(RESTORES, model.ctx);
      return `${subject} ${change(model.p)} e poi ${change(model.q)}. ${must(productOf([model.p, model.q]).cmp(1) < 0)}`;
    }
    case "equal":
      return at(EQUALS, model.ctx).text(amount(model.r, model.percent), amount(model.s, model.percent));
    case "groups":
      return at(GROUPS, model.ctx).text(model.p, model.r, model.s);
    case "product":
      return at(PRODUCTS, model.ctx).text(model.p, model.q);
    case "middle": {
      const { p, q, total, start } = model;
      const ask = "Qual è la variazione percentuale di mezzo? Scrivi il numero con il segno, senza il simbolo $\\%$ (per esempio $-12{,}5$).";
      if (start !== null) return `Un titolo in borsa vale $${start}$ euro. Prima ${change(p)}, poi cambia ancora, infine ${change(q)}: ora vale $${L(factorOf(total).mul(start))}$ euro. ${ask}`;
      const end = total === 0 ? "Alla fine è uguale a quello iniziale" : `In tutto è ${total > 0 ? "aumentato" : "diminuito"} ${del(Math.abs(total))}`;
      return `Il prezzo di un articolo prima ${change(p)}, poi cambia ancora, infine ${change(q)}. ${end}. ${ask}`;
    }
    case "hidden": {
      const c = at(PAIRS, model.ctx);
      return `${c.ratio(model.a, model.b)} ${c.does} ${il(model.r)} ${c.ofA} e ${il(model.m)} ${c.ofAll}. ${c.askB} ${ONLY_PERCENT}`;
    }
  }
}

function hintsOf(model: Model): readonly [string, string] {
  switch (model.form) {
    case "others":
      return ["Il numero del testo a quale percentuale del totale corrisponde?", "Chiama $x$ il totale e scrivi un'equazione: una percentuale di $x$ è uguale al numero del testo."];
    case "nested":
      return ["La seconda percentuale è riferita a tutti o solo a una parte?", "Trova prima quale percentuale **di tutti** è il gruppo più piccolo: si moltiplicano le due percentuali scritte come frazioni. Poi scrivi l'equazione con $x$ uguale al totale."];
    case "share":
      return ["Percentuale di che cosa? Cerca nel testo a quale gruppo è riferita.", "La percentuale è la parte diviso il **totale**, per $100$. Il totale non è scritto: calcolalo."];
    case "undo":
      return ["Trasforma ogni variazione in un fattore. Che cosa si fa ai fattori di due variazioni una dopo l'altra?", "Chiama $x$ il valore iniziale: $x$ per i due fattori dà il valore di adesso."];
    case "gap":
      return ["Gli euro del testo sono una differenza: a quale percentuale del valore iniziale corrispondono?", "Moltiplica i due fattori e togli $1$: è la variazione in tutto. Applicata a $x$, il valore iniziale, dà la differenza in euro."];
    case "mixed":
      return ["Le due percentuali sono riferite a due gruppi diversi, che non sono grandi uguali.", `Prova con un gruppo piccolo che rispetti il rapporto, per esempio $${model.a * 100}$ e $${model.b * 100}$ persone: quante sono in tutto, e quante quelle che cerchi?`];
    case "restore":
      return ["Dopo le due variazioni, quante volte il valore iniziale è quello di adesso?", "Il fattore che riporta all'inizio è il reciproco del fattore complessivo. Oppure prova partendo da $100$."];
    case "equal":
      return ["Dai un nome ai due numeri che non conosci e traduci «sono tanti quanti» in un'uguaglianza.", "Dall'uguaglianza ricava il primo numero diviso il secondo. Poi controlla con due numeri che hanno quel rapporto."];
    case "groups":
      return ["Il numero totale non è scritto: serve davvero? Prova con $100$, poi con $1000$.", "Riporta ogni percentuale al totale: il $r\\%$ di un gruppo che è il $p\\%$ di tutti è $\\dfrac{r}{100} \\cdot \\dfrac{p}{100}$ del totale."];
    case "product":
      return ["Scrivi la quantità come prodotto di due fattori. Che cosa diventa ognuno?", "Moltiplica i due fattori di variazione e confronta il risultato con $1$."];
    case "middle":
      return ["Trasforma tutto in fattori: due li conosci, uno è l'incognita, e il loro prodotto è il fattore complessivo.", "Chiama $x$ il fattore di mezzo e scrivi l'equazione. Alla fine torna dalla $x$ alla percentuale."];
    case "hidden":
      return ["La percentuale di tutti è una media, ma i due gruppi non sono grandi uguali.", "Scrivi le due parti come frazioni del totale e chiama $x$ la percentuale che manca: le due parti insieme danno la percentuale di tutti."];
  }
}

function optionText(model: Model, value: Value): string {
  switch (model.form) {
    case "equal":
      return value === "insufficient" ? `non si può dire senza sapere ${at(EQUALS, model.ctx).count}` : `$${value.d === 1n ? value.n : `\\dfrac{${value.n}}{${value.d}}`}$`;
    case "groups":
      return value === "insufficient" ? `non si può dire senza sapere ${at(GROUPS, model.ctx).count}` : `$${percentLatex(value)}$`;
    case "product":
      return value === "insufficient" ? `non si può dire ${at(PRODUCTS, model.ctx).missing}` : verdict(value);
    default:
      return byPercent(value as Rational);
  }
}

/**
 * Le variazioni sommate, quando il risultato è un numero brutto: chi le somma lo scrive lo stesso, arrotondato, e il
 * livello 3 è costruito su questo sbaglio (docs/controllo, D04-04). Non entra tra quelle che decidono i numeri.
 */
function withSummed(model: Model, composite: Composite<Value>): Composite<Value> {
  if (model.form !== "undo" || model.p + model.q <= -100) return composite;
  const value = model.end.div(factorOf(model.p + model.q));
  const known = [composite.correct, ...composite.wrong.map((item) => item.value)].some((other) => typeof other !== "string" && other.eq(value));
  return known ? composite : { ...composite, wrong: [...composite.wrong, { error: "CALC.PERCENTUALI_SUCCESSIVE", value, part: PERCENTAGES, step: 1 }] };
}

const draftOf = (level: Level, model: Model, composite: Composite<Value>): ExerciseDraft => ({
  prompt: promptOf(model),
  answer: answerOf(level, withSummed(model, composite), (value) => optionText(model, value), model.form === "share" || model.form === "mixed" || model.form === "middle" || model.form === "hidden"),
  steps: composite.steps,
  hints: hintsOf(model),
});

// ───────────────────────────── verifica indipendente ─────────────────────────────

/** Un valore dopo una variazione del p%: si aggiunge (o si toglie) la parte. */
const after = (value: Rational, p: Rational | number): Rational => value.add(value.mul(p).div(100));

/** Con una popolazione o un prezzo veri: messa la risposta nel testo, tornano i dati. */
function checks(exercise: Exercise): boolean {
  const { model } = buildModel(exercise.level, Rng.forExercise(exercise.generator, exercise.level, exercise.seed));
  const { answer } = exercise;
  const shown = shownValue(answer);
  if (shown === null) return answer.kind === "choice" && model.form === "product" && answer.correct === "resta uguale" && after(after(R(100), model.p), model.q).eq(100);
  switch (model.form) {
    case "others":
      return shown.sub(shown.mul(model.p).div(100)).eq(model.n);
    case "nested": {
      const part = shown.mul(model.p).div(100);
      return part.isInteger() && part.mul(model.q).div(100).eq(model.n);
    }
    case "share":
      return shown.mul(model.a + model.b).div(100).eq(model.a);
    case "undo":
      return after(after(shown, model.p), model.q).eq(model.end);
    case "gap":
      return after(after(shown, model.p), model.q).sub(shown).eq(model.gap);
    case "mixed":
    case "hidden": {
      // 100·a persone da una parte e 100·b dall'altra: si contano quelle con la proprietà.
      const [s, m] = model.form === "mixed" ? [R(model.s), shown] : [shown, model.m];
      return R(model.a * model.r).add(s.mul(model.b)).eq(m.mul(model.a + model.b));
    }
    case "restore": {
      const now = after(after(R(100), model.p), model.q);
      return after(now, now.cmp(100) < 0 ? shown : shown.neg()).eq(100);
    }
    case "equal":
      // Presi numeratore e denominatore come persone dei due gruppi, le due parti sono uguali.
      return model.r.mul(shown.n).eq(model.s.mul(shown.d));
    case "groups": {
      const first = R(10_000).mul(model.p).div(100);
      return first.mul(model.r).add(R(10_000).sub(first).mul(model.s)).div(100).eq(R(10_000).mul(shown).div(100));
    }
    case "product": {
      const text = answer.kind === "choice" ? answer.correct : "";
      return after(R(100), model.p).mul(after(R(100), model.q)).eq(after(R(10_000), text.startsWith("diminuisce") ? shown.neg() : shown));
    }
    case "middle": {
      const start = R(model.start ?? 100);
      return after(after(after(start, model.p), shown), model.q).eq(after(start, model.total));
    }
  }
}

export default defineGenerator({
  code: CODE,
  skill: "V1.M15.A04",
  lesson: "V1.M15.L03",
  title: "Percentuali e proporzioni nei problemi",
  levels: [2, 3, 4, 5],
  parts: [PERCENTAGES, EQUATIONS, FRACTIONS, MEANS],
  errors: [
    "CALC.PERCENTUALE", "CALC.PERCENTUALI_SUCCESSIVE", "CALC.REGOLA_SEGNI", "ALG.COEFFICIENTE_INVERTITO", "CALC.SEGNO_TRASPORTO",
    "CALC.DIVISIONE_FRAZIONI", "STAT.MEDIA_PONDERATA", "CALC.RAPPORTO_PARTE_TUTTO", "LOG.DATI_INSUFFICIENTI",
  ],
  limits: { maxInteger: 200_000, maxDenominator: 1_000 },
  generate: ({ level, rng }) => {
    const { model, composite } = buildModel(level, rng);
    return draftOf(level, model, composite);
  },
  verify: checks,
});
