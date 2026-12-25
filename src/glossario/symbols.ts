// I simboli matematici del glossario: come si leggono, che cosa vogliono dire, un esempio. Le definizioni
// complete restano nelle lezioni (il testo rimanda al termine con [[…]]); qui si cerca «che cos'è questo segno».
//
// Per aggiungerne uno: una voce nel gruppo giusto. `commands` elenca i comandi LaTeX che lo disegnano: il test
// test/glossario.test.ts legge le formule di tutte le lezioni e di tutti gli esercizi e chiede che ogni simbolo
// usato abbia la sua voce. I codici non si rinominano.

import type { LessonCode } from "../codici";

export const SYMBOL_GROUPS = {
  insiemi: "Insiemi",
  numeri: "Numeri e confronti",
  calcolo: "Calcolo",
  logica: "Logica",
  funzioni: "Funzioni",
  geometria: "Angoli e geometria",
  dati: "Combinatoria, probabilità e statistica",
  analisi: "Analisi e matrici",
} as const;

export type SymbolGroup = keyof typeof SYMBOL_GROUPS;

export interface SymbolEntry {
  readonly code: `simbolo-${string}`;
  readonly group: SymbolGroup;
  /** Il simbolo come si disegna nell'elenco (LaTeX). */
  readonly latex: string;
  readonly name: string;
  /** Altre parole con cui cercarlo, compreso il carattere («inclusione ⊆»). */
  readonly words: string;
  /** Come si legge, che cosa vuol dire, un esempio (testo ricco). */
  readonly body: string;
  /** La lezione che lo spiega; per i simboli dei Volumi 2 e 3, non ancora scritti, il volume. */
  readonly lesson: LessonCode | "V2" | "V3";
  /** I comandi LaTeX che lo disegnano. */
  readonly commands?: readonly string[];
}

// Le stringhe «grezze» tengono le barre del LaTeX così come sono.
const r = String.raw;

export const SYMBOLS: readonly SymbolEntry[] = [
  // ───────────────────────────── insiemi ─────────────────────────────
  {
    code: "simbolo-appartiene", group: "insiemi", latex: r`\in`, name: "Appartiene", words: "∈ sta in elemento appartenenza", lesson: "V1.M01.L01", commands: [r`\in`],
    body: r`$a \in A$ si legge «$a$ appartiene ad $A$»: $a$ è uno degli elementi dell'insieme $A$. Per esempio $2 \in \{1, 2, 3\}$.

A sinistra c'è un [[elemento]], a destra un [[insieme]]. Per dire che un insieme sta dentro un altro si usa $\subseteq$.`,
  },
  {
    code: "simbolo-non-appartiene", group: "insiemi", latex: r`\notin`, name: "Non appartiene", words: "∉ non sta in elemento", lesson: "V1.M01.L01", commands: [r`\notin`],
    body: r`$a \notin A$ si legge «$a$ non appartiene ad $A$»: $a$ non è un elemento di $A$. Per esempio $5 \notin \{1, 2, 3\}$.

Una barra sopra un simbolo lo nega: vale anche per $\ne$ e $\not\subseteq$.`,
  },
  {
    code: "simbolo-contenuto", group: "insiemi", latex: r`\subseteq`, name: "Contenuto (o uguale)", words: "⊆ inclusione incluso sottoinsieme", lesson: "V1.M01.L01", commands: [r`\subseteq`],
    body: r`$B \subseteq A$ si legge «$B$ è contenuto in $A$» oppure «$B$ è incluso in $A$»: ogni elemento di $B$ è anche elemento di $A$. Per esempio $\{1, 2\} \subseteq \{1, 2, 3\}$. I due insiemi possono anche essere uguali: $A \subseteq A$ è sempre vera.

Lega due insiemi; per un elemento si usa $\in$. Vedi [[sottoinsieme]].`,
  },
  {
    code: "simbolo-contenuto-proprio", group: "insiemi", latex: r`\subset`, name: "Contenuto propriamente", words: "⊂ inclusione stretta incluso sottoinsieme proprio", lesson: "V1.M01.L01", commands: [r`\subset`],
    body: r`$B \subset A$ vuol dire che $B$ è contenuto in $A$ **e non è uguale ad $A$**: in $A$ c'è almeno un elemento che non sta in $B$. Per esempio $\{1, 2\} \subset \{1, 2, 3\}$ è vera, $\{1, 2, 3\} \subset \{1, 2, 3\}$ è falsa.

In altri libri $\subset$ si trova con il significato di $\subseteq$: qui no. Vedi [[sottoinsieme]].`,
  },
  {
    code: "simbolo-non-contenuto", group: "insiemi", latex: r`\not\subseteq`, name: "Non contenuto", words: "⊈ ⊄ non incluso inclusione sottoinsieme", lesson: "V1.M01.L01", commands: [r`\not`],
    body: r`$B \not\subseteq A$ si legge «$B$ non è contenuto in $A$»: almeno un elemento di $B$ non sta in $A$. Per esempio $\{2, 5\} \not\subseteq \{1, 2, 3, 4\}$, perché $5$ non sta nel secondo insieme.`,
  },
  {
    code: "simbolo-unione", group: "insiemi", latex: r`\cup`, name: "Unione", words: "∪ unito", lesson: "V1.M01.L02", commands: [r`\cup`],
    body: r`$A \cup B$ si legge «$A$ unione $B$»: l'insieme degli elementi che stanno in $A$, in $B$ o in tutti e due. Per esempio $\{1, 2\} \cup \{2, 3\} = \{1, 2, 3\}$.

Per ricordarlo: $\cup$ è aperto in alto, come una coppa che raccoglie tutto. Vedi [[unione]].`,
  },
  {
    code: "simbolo-intersezione", group: "insiemi", latex: r`\cap`, name: "Intersezione", words: "∩ intersecato comune", lesson: "V1.M01.L02", commands: [r`\cap`],
    body: r`$A \cap B$ si legge «$A$ intersezione $B$»: gli elementi che stanno **sia** in $A$ **sia** in $B$. Per esempio $\{1, 2\} \cap \{2, 3\} = \{2\}$. Vedi [[intersezione]].`,
  },
  {
    code: "simbolo-differenza", group: "insiemi", latex: r`\setminus`, name: "Differenza di insiemi", words: "∖ \\ meno tranne escluso", lesson: "V1.M01.L02", commands: [r`\setminus`],
    body: r`$A \setminus B$ si legge «$A$ meno $B$»: gli elementi di $A$ che non stanno in $B$. Per esempio $\{1, 2, 3\} \setminus \{3, 4\} = \{1, 2\}$.

Con i numeri reali serve a togliere dei valori: $\mathbb{R} \setminus \{2\}$ sono tutti i reali tranne $2$. Vedi [[differenza-di-insiemi]].`,
  },
  {
    code: "simbolo-complementare", group: "insiemi", latex: r`\overline{A}`, name: "Complementare (lineetta sopra una lettera)", words: "barra sopra evento contrario non", lesson: "V1.M01.L02", commands: [r`\overline`],
    body: r`$\overline{A}$ è il complementare di $A$: gli elementi dell'insieme universo $U$ che non stanno in $A$, cioè $U \setminus A$. Con $U = \{1, 2, 3, 4\}$ e $A = \{1, 2\}$ è $\overline{A} = \{3, 4\}$. In probabilità $\overline{A}$ è l'[[evento-contrario]].

La lineetta ha altri due usi: sopra delle cifre dice che si ripetono ($0{,}\overline{3}$), sopra due punti indica la lunghezza del segmento ($\overline{AB}$). Vedi [[complementare]].`,
  },
  {
    code: "simbolo-insieme-vuoto", group: "insiemi", latex: r`\varnothing`, name: "Insieme vuoto", words: "∅ nessuna soluzione impossibile zero barrato", lesson: "V1.M01.L01", commands: [r`\varnothing`, r`\emptyset`],
    body: r`$\varnothing$, scritto anche $\emptyset$, è l'insieme che non ha elementi. $S = \varnothing$ vuol dire «nessuna soluzione»; $A \cap B = \varnothing$ vuol dire che $A$ e $B$ non hanno elementi in comune.

Non è $0$, che è un numero, e non è $\{0\}$, che un elemento ce l'ha: lo zero. Vedi [[insieme-vuoto]].`,
  },
  {
    code: "simbolo-graffe", group: "insiemi", latex: r`\{\ \}`, name: "Parentesi graffe", words: "{ } insieme elencazione", lesson: "V1.M01.L01", commands: [r`\{`, r`\}`],
    body: r`$\{1, 2, 3\}$ è l'insieme che ha come elementi $1$, $2$ e $3$, e nient'altro. L'ordine e le ripetizioni non contano: $\{3, 1, 2\}$ è lo stesso insieme.

Tra le graffe può stare anche una proprietà: $\{x \in \mathbb{N} \mid x < 3\}$ sono i numeri naturali minori di $3$. Vedi [[insieme]].`,
  },
  {
    code: "simbolo-tale-che", group: "insiemi", latex: r`\mid`, name: "Tale che (barra verticale)", words: "| : tali che due punti sapendo che", lesson: "V1.M01.L01", commands: [r`\mid`],
    body: r`In $\{x \in \mathbb{N} \mid x < 3\}$ la barra si legge «tali che»: «l'insieme degli $x$ appartenenti a $\mathbb{N}$ tali che $x$ è minore di $3$», cioè $\{0, 1, 2\}$.

Al suo posto si trovano anche i due punti: $\exists x \in A : P(x)$ si legge «esiste un $x$ in $A$ tale che $P(x)$». In probabilità la stessa barra si legge «sapendo che»: $P(B \mid A)$.`,
  },
  {
    code: "simbolo-coppia", group: "insiemi", latex: r`(a;\ b)`, name: "Coppia ordinata", words: "( ; ) coordinate punto", lesson: "V1.M01.L02",
    body: r`$(3;\ 2)$ è la coppia con primo elemento $3$ e secondo elemento $2$. L'ordine conta: $(3;\ 2)$ e $(2;\ 3)$ sono diverse. Nel piano cartesiano sono le coordinate di un punto, prima la $x$ e poi la $y$.

Si scrive come un intervallo con gli estremi esclusi: quale dei due è si capisce dal discorso. Vedi [[coppia-ordinata]].`,
  },
  {
    code: "simbolo-prodotto-cartesiano", group: "insiemi", latex: r`\times`, name: "Prodotto cartesiano", words: "× per croce", lesson: "V1.M01.L02", commands: [r`\times`],
    body: r`$A \times B$ si legge «$A$ per $B$»: l'insieme di tutte le coppie $(a;\ b)$ con $a \in A$ e $b \in B$. Per esempio $\{1, 2\} \times \{5\} = \{(1;\ 5),\ (2;\ 5)\}$.

Per moltiplicare due numeri qui si usa il punto, $3 \cdot 4$; altrove si trova anche $3 \times 4$. Vedi [[prodotto-cartesiano]].`,
  },
  {
    code: "simbolo-cardinalita", group: "insiemi", latex: r`|A|`, name: "Numero di elementi di un insieme", words: "| | cardinalità barre quanti", lesson: "V1.M01.L03",
    body: r`Se $A$ è un insieme finito, $|A|$ è il numero dei suoi elementi, cioè la sua cardinalità: $|\{2, 4, 6\}| = 3$.

Con un numero dentro, le stesse barre sono il valore assoluto: $|-3| = 3$. Vedi [[cardinalita]].`,
  },

  // ───────────────────────────── numeri e confronti ─────────────────────────────
  {
    code: "simbolo-naturali", group: "numeri", latex: r`\mathbb{N}`, name: "Numeri naturali", words: "ℕ enne", lesson: "V1.M02.L01", commands: [r`\mathbb{N}`],
    body: r`L'insieme dei numeri $0, 1, 2, 3, \dots$ che si usano per contare. $n \in \mathbb{N}$ vuol dire «$n$ è un numero naturale». Qui lo zero è compreso; in altri libri può non esserlo. Vedi [[numero-naturale]].`,
  },
  {
    code: "simbolo-interi", group: "numeri", latex: r`\mathbb{Z}`, name: "Numeri interi", words: "ℤ zeta relativi", lesson: "V1.M02.L01", commands: [r`\mathbb{Z}`],
    body: r`L'insieme dei numeri $\dots, -2, -1, 0, 1, 2, \dots$: i naturali e i loro opposti. Accanto alle soluzioni di un'equazione goniometrica, $k \in \mathbb{Z}$ vuol dire che $k$ può essere qualunque numero intero. Vedi [[numero-intero]].`,
  },
  {
    code: "simbolo-razionali", group: "numeri", latex: r`\mathbb{Q}`, name: "Numeri razionali", words: "ℚ cu frazioni quozienti", lesson: "V1.M02.L04", commands: [r`\mathbb{Q}`],
    body: r`L'insieme dei numeri che si possono scrivere come frazione $\dfrac{a}{b}$, con $a$ e $b$ interi e $b \ne 0$. Per esempio $\dfrac{1}{2}$, $-3$, $0{,}25$ e $0{,}\overline{3}$. Vedi [[numero-razionale]].`,
  },
  {
    code: "simbolo-reali", group: "numeri", latex: r`\mathbb{R}`, name: "Numeri reali", words: "ℝ erre tutti i numeri", lesson: "V1.M02.L06", commands: [r`\mathbb{R}`],
    body: r`L'insieme di tutti i numeri della retta, razionali e irrazionali: $-2$, $\dfrac{1}{2}$, $\sqrt{2}$, $\pi$. $x \in \mathbb{R}$ vuol dire «$x$ è un numero reale»; $S = \mathbb{R}$ vuol dire che la soluzione è un numero qualunque. Vedi [[numero-reale]].`,
  },
  {
    code: "simbolo-infinito", group: "numeri", latex: r`\infty`, name: "Infinito", words: "∞ più infinito meno infinito illimitato", lesson: "V1.M02.L07", commands: [r`\infty`],
    body: r`$+\infty$ si legge «più infinito», $-\infty$ «meno infinito». Non sono numeri: $(2;\ +\infty)$ è l'insieme di tutti i reali maggiori di $2$, che verso destra non finisce mai. Accanto a $\infty$ la parentesi è sempre tonda.`,
  },
  {
    code: "simbolo-intervallo", group: "numeri", latex: r`[a;\ b)`, name: "Intervallo (parentesi quadre e tonde)", words: "[ ] ( ) estremi compreso escluso quadra tonda", lesson: "V1.M02.L07",
    body: r`La parentesi **quadra** dice che l'estremo è compreso, la **tonda** che è escluso: $[1;\ 3)$ sono i reali $x$ con $1 \le x < 3$, $(1;\ 3]$ quelli con $1 < x \le 3$.

In altri libri l'estremo escluso si scrive con la quadra girata al contrario: $[1;\ 3[$. Vedi [[intervallo]].`,
  },
  {
    code: "simbolo-diverso", group: "numeri", latex: r`\ne`, name: "Diverso", words: "≠ non uguale disuguale", lesson: "V1.M01.L02", commands: [r`\ne`, r`\neq`],
    body: r`$a \ne b$ si legge «$a$ diverso da $b$». $x \ne 2$ vuol dire che $x$ può essere qualunque numero tranne $2$.`,
  },
  {
    code: "simbolo-minore-maggiore", group: "numeri", latex: r`<\ \ >`, name: "Minore e maggiore", words: "< > più piccolo più grande verso", lesson: "V1.M03.L09",
    body: r`$a < b$ si legge «$a$ minore di $b$», $a > b$ «$a$ maggiore di $b$»: la punta sta dalla parte del numero più piccolo. Attenzione ai negativi: $-5 < -2$, perché sulla retta $-5$ sta più a sinistra. Vedi [[disuguaglianza]].`,
  },
  {
    code: "simbolo-minore-uguale", group: "numeri", latex: r`\le\ \ \ge`, name: "Minore o uguale, maggiore o uguale", words: "≤ ≥ almeno al massimo", lesson: "V1.M03.L09", commands: [r`\le`, r`\ge`, r`\leq`, r`\geq`],
    body: r`$a \le b$ si legge «$a$ minore o uguale a $b$», $a \ge b$ «$a$ maggiore o uguale a $b$». Sono vere anche quando i due numeri sono uguali: $3 \le 3$ è vera, $3 < 3$ è falsa. $x \ge 0$ vuol dire che $x$ è positivo oppure zero. Vedi [[disuguaglianza]].`,
  },
  {
    code: "simbolo-maggiore-o-minore", group: "numeri", latex: r`\gtrless`, name: "Maggiore oppure minore", words: "≷ due versi", lesson: "V1.M09.L07", commands: [r`\gtrless`],
    body: r`Un simbolo solo per due casi: $A \gtrless B$ sta al posto di $A > B$ oppure di $A < B$, quando un passaggio si fa allo stesso modo per i due versi.`,
  },
  {
    code: "simbolo-circa", group: "numeri", latex: r`\approx`, name: "Circa uguale", words: "≈ approssimazione arrotondamento quasi", lesson: "V1.M03.L07", commands: [r`\approx`],
    body: r`$\sqrt{2} \approx 1{,}41$ si legge «radice di $2$ circa uguale a $1{,}41$»: il secondo numero è un'approssimazione, non il valore esatto. Se è chiesta la forma esatta si lascia $\sqrt{2}$. Vedi [[arrotondamento]].`,
  },

  // ───────────────────────────── calcolo ─────────────────────────────
  {
    code: "simbolo-per", group: "calcolo", latex: r`\cdot`, name: "Per (punto di moltiplicazione)", words: "· moltiplicazione prodotto puntino", lesson: "V1.M03.L01", commands: [r`\cdot`],
    body: r`$3 \cdot 4$ si legge «$3$ per $4$». Davanti a una lettera o a una parentesi il punto si può non scrivere: $2x$ è $2 \cdot x$, e $3(x + 1)$ è $3 \cdot (x + 1)$. Tra due numeri serve sempre: $34$ è trentaquattro.`,
  },
  {
    code: "simbolo-piu-o-meno", group: "calcolo", latex: r`\pm`, name: "Più o meno", words: "± due soluzioni", lesson: "V1.M05.L02", commands: [r`\pm`],
    body: r`$x = \pm 3$ si legge «$x$ uguale a più o meno $3$» e riassume due numeri, $3$ e $-3$. In $x = \dfrac{-b \pm \sqrt{\Delta}}{2a}$ con il $+$ si trova una soluzione, con il $-$ l'altra.`,
  },
  {
    code: "simbolo-meno-o-piu", group: "calcolo", latex: r`\mp`, name: "Meno o più", words: "∓", lesson: "V1.M04.L07", commands: [r`\mp`],
    body: r`Si usa nella stessa formula insieme a $\pm$: dove $\pm$ è $+$, $\mp$ è $-$, e viceversa. Così $A^3 \pm B^3 = (A \pm B)(A^2 \mp AB + B^2)$ riunisce due formule:

$$A^3 + B^3 = (A + B)(A^2 - AB + B^2)$$

$$A^3 - B^3 = (A - B)(A^2 + AB + B^2)$$`,
  },
  {
    code: "simbolo-valore-assoluto", group: "calcolo", latex: r`|x|`, name: "Valore assoluto", words: "| | modulo barre distanza", lesson: "V1.M02.L07",
    body: r`$|x|$ si legge «valore assoluto di $x$» (o «modulo di $x$»): è la distanza di $x$ da $0$, quindi non è mai negativo. $|3| = 3$ e $|-3| = 3$. Vedi [[valore-assoluto]].

Con un insieme dentro, le stesse barre contano gli elementi: $|\{2, 4, 6\}| = 3$.`,
  },
  {
    code: "simbolo-radice", group: "calcolo", latex: r`\sqrt{a}`, name: "Radice quadrata", words: "√ radicale", lesson: "V1.M02.L06", commands: [r`\sqrt`],
    body: r`$\sqrt{9} = 3$ si legge «radice quadrata di $9$»: il numero **non negativo** che al quadrato dà $9$. Quindi $\sqrt{9}$ non è $\pm 3$, e tra i numeri reali la radice quadrata di un negativo non esiste. Quello che sta sotto il segno è il [[radicando]].`,
  },
  {
    code: "simbolo-radice-ennesima", group: "calcolo", latex: r`\sqrt[n]{a}`, name: "Radice n-esima", words: "∛ cubica indice", lesson: "V1.M03.L05",
    body: r`$\sqrt[3]{8} = 2$ si legge «radice cubica di $8$»: il numero che elevato alla terza dà $8$. Il numero piccolo è l'indice; quando manca è $2$. Se $a > 0$, $\sqrt[n]{a}$ si scrive anche $a^{\frac{1}{n}}$. Vedi [[radice-n-esima]].`,
  },
  {
    code: "simbolo-potenza", group: "calcolo", latex: r`a^{n}`, name: "Potenza (numero piccolo in alto)", words: "² ³ esponente elevato alla quadrato cubo", lesson: "V1.M03.L04",
    body: r`$2^5$ si legge «$2$ alla quinta»: cinque fattori uguali a $2$, cioè $32$. $a^2$ si legge «$a$ al quadrato», $a^3$ «$a$ al cubo».

L'esponente può essere anche $0$, negativo o una frazione: se $a > 0$, $a^0 = 1$, $a^{-n} = \dfrac{1}{a^n}$ e $a^{\frac{1}{2}} = \sqrt{a}$. Vedi [[potenza]].`,
  },
  {
    code: "simbolo-indice-in-basso", group: "calcolo", latex: r`x_1`, name: "Numero o lettera piccola in basso", words: "indice pedice x uno x due x con base", lesson: "V1.M05.L02",
    body: r`$x_1$ si legge «$x$ uno». Quello che sta in basso è un'etichetta, non un calcolo: $x_1$ e $x_2$ sono due soluzioni della stessa equazione, $x_A$ è l'ascissa del punto $A$.

Sotto un numero dice invece in che base è scritto: $101_2$ è in base $2$ e vale $5$. Vedi [[base-di-numerazione]].`,
  },
  {
    code: "simbolo-per-cento", group: "calcolo", latex: r`\%`, name: "Per cento", words: "% percentuale", lesson: "V1.M03.L08", commands: [r`\%`],
    body: r`$25\%$ si legge «venticinque per cento» e vale $\dfrac{25}{100} = 0{,}25$. Il $25\%$ di $80$ è $0{,}25 \cdot 80 = 20$. Vedi [[percentuale]].`,
  },
  {
    code: "simbolo-periodo", group: "calcolo", latex: r`0{,}\overline{3}`, name: "Periodo (lineetta sopra le cifre)", words: "periodico barra si ripete", lesson: "V1.M02.L05", commands: [r`\overline`],
    body: r`Le cifre sotto la lineetta si ripetono senza fine: $0{,}\overline{3} = 0{,}333\ldots$ e $0{,}1\overline{6} = 0{,}1666\ldots$. Quando rispondi a un esercizio il periodo si scrive tra parentesi: 0,(3) e 0,1(6). Vedi [[numero-periodico]].`,
  },
  {
    code: "simbolo-mcd-mcm", group: "calcolo", latex: r`\mathrm{MCD}`, name: "Massimo comune divisore (MCD), minimo comune multiplo (mcm)", words: "MCD mcm divisore multiplo", lesson: "V1.M02.L03",
    body: r`$\mathrm{MCD}(12, 18) = 6$: il più grande numero che divide sia $12$ sia $18$. $\mathrm{mcm}(12, 18) = 36$: il più piccolo multiplo di tutti e due, a parte lo zero. Vedi [[massimo-comune-divisore]] e [[minimo-comune-multiplo]].`,
  },
  {
    code: "simbolo-max-min", group: "calcolo", latex: r`\max`, name: "Il più grande (max), il più piccolo (min)", words: "massimo minimo tra", lesson: "V1.M02.L03", commands: [r`\max`, r`\min`],
    body: r`$\max(3, 5) = 5$ è il più grande dei due numeri, $\min(3, 5) = 3$ il più piccolo.`,
  },
  {
    code: "simbolo-delta", group: "calcolo", latex: r`\Delta`, name: "Delta (discriminante)", words: "Δ discriminante secondo grado triangolino", lesson: "V1.M05.L02", commands: [r`\Delta`],
    body: r`È la lettera greca «delta» maiuscola. Nell'equazione $ax^2 + bx + c = 0$ (con $a \ne 0$) è il numero $\Delta = b^2 - 4ac$, e dice quante soluzioni reali ci sono: due se $\Delta > 0$, una se $\Delta = 0$, nessuna se $\Delta < 0$. Vedi [[discriminante]].`,
  },
  {
    code: "simbolo-puntini", group: "calcolo", latex: r`\dots`, name: "Puntini", words: "… ... e così via", lesson: "V1.M01.L01", commands: [r`\dots`, r`\ldots`, r`\cdots`],
    body: r`$0, 1, 2, 3, \dots$ vuol dire «e così via, con la stessa regola». In $1 + 2 + \dots + n$ i puntini stanno al posto dei termini non scritti: è la somma di tutti i numeri naturali da $1$ a $n$.`,
  },
  {
    code: "simbolo-sommatoria", group: "calcolo", latex: r`\sum`, name: "Sommatoria", words: "∑ Σ sigma maiuscola somma serie", lesson: "V1.M13.L07", commands: [r`\sum`],
    body: r`$\sum$ è la lettera greca «sigma» maiuscola e vuol dire «somma di». Si legge così: «somma, per $i$ da $1$ a $4$, di $x_i$».

$$\sum_{i=1}^{4} x_i = x_1 + x_2 + x_3 + x_4$$

Quando gli estremi non sono scritti si sommano tutti i termini di cui si parla. Con $+\infty$ in alto è una serie: si studia nel Volume 2.`,
  },
  {
    code: "simbolo-graffa-sistema", group: "calcolo", latex: r`\begin{cases} \cdot \\ \cdot \end{cases}`, name: "Graffa del sistema", words: "{ parentesi sistema casi", lesson: "V1.M07.L01",
    body: r`Le equazioni o disequazioni accanto alla graffa devono valere **tutte insieme**:

$$\begin{cases} x + y = 5 \\ x - y = 1 \end{cases}$$

è vero per $x = 3$ e $y = 2$. Vedi [[sistema-di-equazioni]].

La stessa graffa elenca i casi di una definizione: allora vale una riga sola, quella con la condizione vera.

$$|x| = \begin{cases} x & \text{se } x \ge 0 \\ -x & \text{se } x < 0 \end{cases}$$`,
  },

  // ───────────────────────────── logica ─────────────────────────────
  {
    code: "simbolo-non", group: "logica", latex: r`\neg`, name: "Non (negazione)", words: "¬ negazione contrario", lesson: "V1.M01.L04", commands: [r`\neg`],
    body: r`$\neg A$ si legge «non $A$»: è vera quando $A$ è falsa, falsa quando $A$ è vera. Nega solo quello che ha subito dopo: in $\neg A \wedge B$ è negata solo $A$. Vedi [[negazione]].`,
  },
  {
    code: "simbolo-e", group: "logica", latex: r`\wedge`, name: "E (congiunzione)", words: "∧ ^ and congiunzione e", lesson: "V1.M01.L04", commands: [r`\wedge`, r`\land`],
    body: r`$A \wedge B$ si legge «$A$ e $B$»: è vera solo quando $A$ e $B$ sono vere tutte e due. Somiglia a $\cap$: un elemento sta in $A \cap B$ se sta in $A$ **e** in $B$. Vedi [[congiunzione]].`,
  },
  {
    code: "simbolo-o", group: "logica", latex: r`\vee`, name: "O, oppure (disgiunzione)", words: "∨ v or disgiunzione oppure", lesson: "V1.M01.L04", commands: [r`\vee`, r`\lor`],
    body: r`$A \vee B$ si legge «$A$ o $B$», anche «$A$ oppure $B$»: è vera quando è vera almeno una delle due, quindi anche quando lo sono tutte e due. In una soluzione, $x < 1 \lor x > 3$ vuol dire che vanno bene sia i numeri minori di $1$ sia quelli maggiori di $3$. Vedi [[disgiunzione]].`,
  },
  {
    code: "simbolo-implica", group: "logica", latex: r`\Rightarrow`, name: "Implica (se… allora)", words: "⇒ → freccia implicazione allora quindi", lesson: "V1.M01.L05", commands: [r`\Rightarrow`, r`\Longrightarrow`],
    body: r`$A \Rightarrow B$ si legge «se $A$ allora $B$» oppure «$A$ implica $B$»: è falsa solo quando $A$ è vera e $B$ è falsa. Non si può girare: da $x = 2$ segue $x^2 = 4$, ma da $x^2 = 4$ non segue $x = 2$, perché può essere $x = -2$. Vedi [[implicazione]].`,
  },
  {
    code: "simbolo-se-e-solo-se", group: "logica", latex: r`\Leftrightarrow`, name: "Se e solo se", words: "⇔ ⟺ doppia freccia equivale implicazione", lesson: "V1.M01.L05", commands: [r`\Leftrightarrow`, r`\iff`],
    body: r`$A \Leftrightarrow B$, scritto anche $A \iff B$, si legge «$A$ se e solo se $B$»: sono vere tutte e due o false tutte e due. Per esempio $2x = 6 \iff x = 3$. Vedi [[doppia-implicazione]].`,
  },
  {
    code: "simbolo-equivalente", group: "logica", latex: r`\equiv`, name: "Equivalente", words: "≡ tre lineette stessa tavola", lesson: "V1.M01.L05", commands: [r`\equiv`],
    body: r`Tra due proposizioni, $A \equiv B$ si legge «$A$ è equivalente a $B$»: hanno la stessa [[tavola-di-verita|tavola di verità]]. Per esempio $\neg(\neg A) \equiv A$.`,
  },
  {
    code: "simbolo-per-ogni", group: "logica", latex: r`\forall`, name: "Per ogni", words: "∀ tutti quantificatore universale a rovesciata", lesson: "V1.M01.L06", commands: [r`\forall`],
    body: r`$\forall x \in \mathbb{R},\ x^2 \ge 0$ si legge «per ogni $x$ appartenente a $\mathbb{R}$, $x^2$ è maggiore o uguale a $0$». Basta un solo valore che non va bene, un [[controesempio]], per renderla falsa. Vedi [[quantificatore-universale]].`,
  },
  {
    code: "simbolo-esiste", group: "logica", latex: r`\exists`, name: "Esiste", words: "∃ almeno uno quantificatore esistenziale e rovesciata", lesson: "V1.M01.L06", commands: [r`\exists`],
    body: r`$\exists x \in \mathbb{R} : x^2 = 2$ si legge «esiste almeno un $x$ appartenente a $\mathbb{R}$ tale che $x^2 = 2$». «Almeno uno» non vuol dire uno solo: qui sono due, $\sqrt{2}$ e $-\sqrt{2}$. Vedi [[quantificatore-esistenziale]].`,
  },
  {
    code: "simbolo-non-esiste", group: "logica", latex: r`\nexists`, name: "Non esiste", words: "∄ impossibile tabella dei segni", lesson: "V1.M06.L04", commands: [r`\nexists`],
    body: r`Si legge «non esiste». Nella [[tabella-dei-segni]] sta nei punti dove il denominatore vale $0$: lì la frazione non ha un valore. Davanti a una $x$, $\nexists x$ vuol dire «non esiste nessun $x$».`,
  },
  {
    code: "simbolo-vero-falso", group: "logica", latex: r`\mathrm{V}\ \ \mathrm{F}`, name: "Vero e falso", words: "V F verità", lesson: "V1.M01.L04",
    body: r`Nelle tavole di verità $\mathrm{V}$ vuol dire «vero» e $\mathrm{F}$ «falso». Vedi [[valore-di-verita]].`,
  },

  // ───────────────────────────── funzioni ─────────────────────────────
  {
    code: "simbolo-funzione-da-a", group: "funzioni", latex: r`f\colon A \!\to\! B`, name: "Funzione da un insieme a un altro", words: "f: A → B freccia due punti dominio codominio", lesson: "V1.M08.L01", commands: [r`\colon`, r`\to`],
    body: r`$f\colon A \to B$ si legge «$f$ da $A$ a $B$»: a ogni elemento di $A$, il [[dominio]], la funzione $f$ associa uno e un solo elemento di $B$, il [[codominio]]. Vedi [[funzione]].`,
  },
  {
    code: "simbolo-valore-funzione", group: "funzioni", latex: r`f(x)`, name: "Valore di una funzione", words: "f di x effe di x immagine", lesson: "V1.M08.L01",
    body: r`$f(x)$ si legge «$f$ di $x$»: è il valore che la funzione $f$ associa a $x$. Se $f(x) = x^2 + 1$, allora $f(3) = 3^2 + 1 = 10$. Non è una moltiplicazione tra $f$ e $x$. Vedi [[immagine-di-un-elemento]].`,
  },
  {
    code: "simbolo-manda-in", group: "funzioni", latex: r`\mapsto`, name: "Va in", words: "↦ freccia con la sbarretta associa manda in", lesson: "V1.M10.L04", commands: [r`\mapsto`],
    body: r`$x \mapsto x^2$ si legge «$x$ va in $x^2$»: è la funzione che a ogni numero associa il suo quadrato, scritta senza darle un nome.`,
  },
  {
    code: "simbolo-composizione", group: "funzioni", latex: r`f \circ g`, name: "Composizione di funzioni", words: "∘ cerchietto composto composta dopo", lesson: "V1.M08.L04", commands: [r`\circ`],
    body: r`$f \circ g$ si legge «$f$ composto $g$»: si applica **prima** $g$, poi $f$ al risultato, cioè $(f \circ g)(x) = f\big(g(x)\big)$. L'ordine conta. Vedi [[funzione-composta]].

Lo stesso cerchietto, piccolo e in alto accanto a un numero, è il grado: $30^\circ$.`,
  },
  {
    code: "simbolo-funzione-inversa", group: "funzioni", latex: r`f^{-1}`, name: "Funzione inversa", words: "f alla meno uno invertibile", lesson: "V1.M08.L05",
    body: r`$f^{-1}$ è l'inversa di $f$: riporta indietro. Se $f(2) = 5$, allora $f^{-1}(5) = 2$. Qui $-1$ non è un esponente: $f^{-1}(x)$ non è $\dfrac{1}{f(x)}$. Vedi [[funzione-inversa]].`,
  },
  {
    code: "simbolo-insieme-immagine", group: "funzioni", latex: r`\operatorname{Im} f`, name: "Insieme immagine", words: "Im immagine valori presi", lesson: "V1.M08.L03", commands: [r`\operatorname{Im}`],
    body: r`$\operatorname{Im} f$ è l'insieme dei valori che $f$ prende davvero. Per $f\colon \mathbb{R} \to \mathbb{R}$ con $f(x) = x^2$ è $\operatorname{Im} f = [0;\ +\infty)$. Vedi [[insieme-immagine]].`,
  },
  {
    code: "simbolo-identita", group: "funzioni", latex: r`\operatorname{id}`, name: "Funzione identità", words: "id identica", lesson: "V1.M08.L05", commands: [r`\operatorname{id}`],
    body: r`$\operatorname{id}_A$ è la funzione che lascia ogni elemento di $A$ com'è: $\operatorname{id}_A(x) = x$. Vedi [[funzione-identita]].`,
  },
  {
    code: "simbolo-logaritmo", group: "funzioni", latex: r`\log_a b`, name: "Logaritmo in base a", words: "log logaritmo esponente", lesson: "V1.M09.L03", commands: [r`\log`],
    body: r`$\log_2 8 = 3$ si legge «logaritmo in base $2$ di $8$»: è l'esponente da dare a $2$ per ottenere $8$. La base è il numero piccolo in basso. Vedi [[logaritmo]].`,
  },
  {
    code: "simbolo-log-ln", group: "funzioni", latex: r`\log\ \ \ln`, name: "Logaritmo decimale e naturale", words: "log ln base 10 base e logaritmo", lesson: "V1.M09.L03", commands: [r`\log`, r`\ln`],
    body: r`$\log b$, senza la base, qui è il logaritmo in base $10$: $\log 1000 = 3$. $\ln b$ è il logaritmo in base $e$: $\ln e = 1$.

Nei libri di Analisi dell'università $\log$ senza base è spesso il logaritmo naturale. Vedi [[logaritmo-decimale]] e [[logaritmo-naturale]].`,
  },
  {
    code: "simbolo-e-nepero", group: "funzioni", latex: r`e`, name: "Numero di Nepero", words: "e esponenziale nepero eulero 2,718", lesson: "V1.M09.L01",
    body: r`$e = 2{,}71828\ldots$ è un numero fisso, come $\pi$: la base più usata per gli esponenziali ($e^x$) e per i logaritmi ($\ln x$). Vedi [[numero-di-nepero]].`,
  },

  // ───────────────────────────── angoli e geometria ─────────────────────────────
  {
    code: "simbolo-grado", group: "geometria", latex: r`{}^\circ`, name: "Grado", words: "° gradi angolo cerchietto", lesson: "V1.M10.L01", commands: [r`\circ`],
    body: r`$90^\circ$ si legge «novanta gradi». L'angolo giro è $360^\circ$, l'angolo piatto $180^\circ$, l'angolo retto $90^\circ$. Vedi [[grado-sessagesimale]].`,
  },
  {
    code: "simbolo-pi-greco", group: "geometria", latex: r`\pi`, name: "Pi greco", words: "π 3,14 circonferenza radianti", lesson: "V1.M10.L01", commands: [r`\pi`],
    body: r`È il rapporto tra la lunghezza di una circonferenza e il suo diametro: $\pi = 3{,}14159\ldots$, un [[numero-irrazionale]]. Nei risultati esatti si lascia scritto $\pi$. Come angolo in radianti, $\pi$ è l'angolo piatto: $180^\circ$. Vedi [[radiante]].`,
  },
  {
    code: "simbolo-lettere-greche", group: "geometria", latex: r`\alpha\ \beta\ \gamma`, name: "Lettere greche per gli angoli", words: "α β γ φ ρ alfa beta gamma fi ro lettera greca", lesson: "V1.M10.L01", commands: [r`\alpha`, r`\beta`, r`\gamma`, r`\varphi`, r`\rho`],
    body: r`$\alpha$ si legge «alfa», $\beta$ «beta», $\gamma$ «gamma», $\varphi$ «fi», $\rho$ «ro». Sono lettere come le altre: di solito $\alpha$, $\beta$, $\gamma$ e $\varphi$ sono misure di angoli, $\rho$ un raggio. In un triangolo $ABC$, $\alpha$, $\beta$ e $\gamma$ sono gli angoli nei vertici $A$, $B$ e $C$.`,
  },
  {
    code: "simbolo-elle", group: "geometria", latex: r`\ell`, name: "Elle", words: "ℓ l lunghezza arco", lesson: "V1.M10.L01", commands: [r`\ell`],
    body: r`È la lettera $l$ scritta in corsivo, per non confonderla con il numero $1$. Di solito è una lunghezza, per esempio quella di un arco.`,
  },
  {
    code: "simbolo-seno-coseno", group: "geometria", latex: r`\sin\ \ \cos`, name: "Seno e coseno", words: "sin cos sen seno coseno", lesson: "V1.M10.L02", commands: [r`\sin`, r`\cos`],
    body: r`Il punto della circonferenza goniometrica che corrisponde all'angolo $\alpha$ ha ascissa $\cos\alpha$ e ordinata $\sin\alpha$. $\sin^2\alpha$ vuol dire $(\sin\alpha)^2$. In altri libri il seno si scrive $\operatorname{sen}$. Vedi [[seno]] e [[coseno]].`,
  },
  {
    code: "simbolo-tangente", group: "geometria", latex: r`\tan`, name: "Tangente di un angolo", words: "tan tg tangente goniometrica", lesson: "V1.M10.L03", commands: [r`\tan`],
    body: r`$\tan\alpha = \dfrac{\sin\alpha}{\cos\alpha}$, e non esiste quando $\cos\alpha = 0$. In altri libri si scrive $\operatorname{tg}$. Vedi [[tangente-goniometrica]].`,
  },
  {
    code: "simbolo-arcoseno", group: "geometria", latex: r`\arcsin`, name: "Arcoseno, arcocoseno, arcotangente", words: "arcsin arccos arctan funzioni inverse arco", lesson: "V1.M10.L05", commands: [r`\arcsin`, r`\arccos`, r`\arctan`],
    body: r`Riportano dal valore all'angolo:

- $\arcsin x$ è l'angolo tra $-\dfrac{\pi}{2}$ e $\dfrac{\pi}{2}$ che ha seno $x$;
- $\arccos x$ è l'angolo tra $0$ e $\pi$ che ha coseno $x$;
- $\arctan x$ è l'angolo tra $-\dfrac{\pi}{2}$ e $\dfrac{\pi}{2}$, estremi esclusi, che ha tangente $x$.

Per esempio $\arcsin\dfrac{1}{2} = \dfrac{\pi}{6}$. Vedi [[arcoseno]], [[arcocoseno]] e [[arcotangente]].`,
  },
  {
    code: "simbolo-lunghezza-segmento", group: "geometria", latex: r`\overline{AB}`, name: "Lunghezza di un segmento (lineetta sopra due punti)", words: "barra sopra segmento distanza misura", lesson: "V1.M11.L01", commands: [r`\overline`],
    body: r`$AB$ è il segmento che unisce $A$ e $B$; $\overline{AB}$ è la sua lunghezza, cioè un numero: $\overline{AB} = 5$. $\overline{AB}^{\,2}$ è il quadrato della lunghezza. Vedi [[segmento]].`,
  },
  {
    code: "simbolo-angolo", group: "geometria", latex: r`\hat{A}`, name: "Angolo (cappello sopra una lettera)", words: "^ cappello angolo accento vertice", lesson: "V1.M11.L03", commands: [r`\hat`],
    body: r`$\hat A$ è l'angolo con il vertice in $A$. Con tre lettere il vertice è quella con il cappello: $A\hat BC$ è l'angolo di vertice $B$ con i lati che passano per $A$ e per $C$. Vedi [[angolo]].`,
  },
  {
    code: "simbolo-parallele", group: "geometria", latex: r`\parallel`, name: "Parallela", words: "∥ // parallele", lesson: "V1.M11.L02", commands: [r`\parallel`],
    body: r`$r \parallel s$ si legge «$r$ è parallela a $s$». Vedi [[rette-parallele]].`,
  },
  {
    code: "simbolo-perpendicolari", group: "geometria", latex: r`\perp`, name: "Perpendicolare", words: "⊥ perpendicolari angolo retto", lesson: "V1.M11.L02", commands: [r`\perp`],
    body: r`$r \perp s$ si legge «$r$ è perpendicolare a $s$»: le due rette si incontrano formando quattro angoli retti. Vedi [[rette-perpendicolari]].`,
  },
  {
    code: "simbolo-congruente", group: "geometria", latex: r`\cong`, name: "Congruente", words: "≅ congruenti sovrapponibili uguale con l'onda", lesson: "V1.M11.L03", commands: [r`\cong`],
    body: r`$F \cong F'$ si legge «$F$ è congruente a $F'$»: le due figure si possono sovrapporre esattamente. Il segno $=$ si usa per i numeri: due segmenti sono congruenti quando le loro lunghezze sono uguali. Vedi [[figure-congruenti]].`,
  },
  {
    code: "simbolo-area", group: "geometria", latex: r`\mathcal{A}`, name: "Area", words: "area A corsiva superficie", lesson: "V1.M10.L13", commands: [r`\mathcal{A}`],
    body: r`Una $A$ in corsivo, per non confondere l'area di una figura con un punto che si chiama $A$ o con un lato $a$. Per un triangolo di base $b$ e altezza $h$, $\mathcal{A} = \dfrac{1}{2}\,b\,h$.`,
  },
  {
    code: "simbolo-primo", group: "geometria", latex: r`A'`, name: "Apice (primo)", words: "' apostrofo primo secondo derivata minuti", lesson: "V1.M11.L03",
    body: r`$A'$ si legge «$A$ primo»: è un altro oggetto dello stesso tipo, di solito quello che corrisponde ad $A$ dopo una trasformazione o in una seconda figura.

Accanto a un numero di gradi indica i **primi**: $1^\circ = 60'$. Accanto a una funzione, $f'(x)$ è la derivata, che si studia nel Volume 2.`,
  },

  // ───────────────────────────── combinatoria, probabilità e statistica ─────────────────────────────
  {
    code: "simbolo-fattoriale", group: "dati", latex: r`n!`, name: "Fattoriale", words: "! punto esclamativo", lesson: "V1.M13.L01",
    body: r`$5!$ si legge «cinque fattoriale»: $5! = 5 \cdot 4 \cdot 3 \cdot 2 \cdot 1 = 120$. Per definizione $0! = 1$. Vedi [[fattoriale]].`,
  },
  {
    code: "simbolo-disposizioni-combinazioni", group: "dati", latex: r`D_{n,k}`, name: "Disposizioni, permutazioni, combinazioni", words: "D P C raggruppamenti con ripetizione", lesson: "V1.M13.L02",
    body: r`Dati $n$ elementi diversi:

- $D_{n,k}$ è il numero delle sequenze ordinate di $k$ elementi diversi;
- $P_n = n!$ è il numero dei modi di metterli tutti in fila;
- $C_{n,k}$ è il numero dei gruppi di $k$ elementi, senza ordine.

L'apice dice che gli elementi si possono ripetere: $D'_{n,k} = n^k$. Vedi [[disposizione-semplice]], [[permutazione]] e [[combinazione-semplice]].`,
  },
  {
    code: "simbolo-binomiale", group: "dati", latex: r`\binom{n}{k}`, name: "Coefficiente binomiale", words: "n su k binomiale parentesi due numeri", lesson: "V1.M13.L03", commands: [r`\binom`, r`\dbinom`],
    body: r`$\dbinom{5}{2} = 10$ si legge «cinque su due»: è il numero dei gruppi di $2$ elementi scelti tra $5$. Non è una frazione: manca la linea. Vedi [[coefficiente-binomiale]].`,
  },
  {
    code: "simbolo-omega", group: "dati", latex: r`\Omega`, name: "Omega (spazio campionario)", words: "Ω omega tutti gli esiti casi possibili", lesson: "V1.M13.L04", commands: [r`\Omega`],
    body: r`È la lettera greca «omega» maiuscola: l'insieme di tutti gli esiti possibili di un esperimento. Per il lancio di un dado $\Omega = \{1, 2, 3, 4, 5, 6\}$. Vedi [[spazio-campionario]].`,
  },
  {
    code: "simbolo-probabilita", group: "dati", latex: r`P(E)`, name: "Probabilità di un evento", words: "P probabilità di", lesson: "V1.M13.L04",
    body: r`$P(E)$ si legge «probabilità di $E$»: un numero tra $0$ e $1$. Per «esce un numero pari» con un dado, $P(E) = \dfrac{3}{6} = \dfrac{1}{2}$. Vedi [[probabilita-classica]].`,
  },
  {
    code: "simbolo-probabilita-condizionata", group: "dati", latex: r`P(B \mid A)`, name: "Probabilità condizionata", words: "| barra dato sapendo che", lesson: "V1.M13.L06", commands: [r`\mid`],
    body: r`$P(B \mid A)$ si legge «probabilità di $B$ dato $A$»: la probabilità di $B$ **sapendo che** $A$ si è verificato. Dopo la barra sta quello che si sa già. Vedi [[probabilita-condizionata]].`,
  },
  {
    code: "simbolo-media", group: "dati", latex: r`\bar{x}`, name: "Media (lineetta sopra la x)", words: "x segnato medio barra media aritmetica", lesson: "V1.M14.L03", commands: [r`\bar`],
    body: r`$\bar x$ si legge «$x$ segnato» o «$x$ medio»: è la media dei dati $x_1, x_2, \dots, x_n$. Vedi [[media-aritmetica]].`,
  },
  {
    code: "simbolo-sigma", group: "dati", latex: r`\sigma`, name: "Sigma (deviazione standard)", words: "σ sigma minuscola scarto varianza", lesson: "V1.M14.L04", commands: [r`\sigma`],
    body: r`È la lettera greca «sigma» minuscola. $\sigma$ è la [[deviazione-standard]] di un gruppo di dati, $\sigma^2$ la [[varianza]]: dicono quanto i dati sono lontani dalla media.`,
  },

  // ───────────────────────────── analisi e matrici (Volumi 2 e 3) ─────────────────────────────
  {
    code: "simbolo-limite", group: "analisi", latex: r`\lim`, name: "Limite", words: "lim tende si avvicina", lesson: "V2", commands: [r`\lim`],
    body: r`$$\lim_{x \to 2} f(x) = 5$$

si legge «il limite di $f(x)$ per $x$ che tende a $2$ è $5$»: prendendo $x$ abbastanza vicino a $2$, ma diverso da $2$, $f(x)$ si avvicina a $5$ quanto si vuole.`,
  },
  {
    code: "simbolo-tende-a", group: "analisi", latex: r`x \to a`, name: "Tende a", words: "→ freccia si avvicina limite", lesson: "V2", commands: [r`\to`],
    body: r`Sotto il segno di limite, $x \to 2$ si legge «$x$ tende a $2$» e $n \to +\infty$ «$n$ tende a più infinito». Con un segno in alto, $x \to 0^+$ vuol dire che $x$ si avvicina a $0$ restando maggiore di $0$, $x \to 0^-$ restando minore.

Tra due insiemi la freccia ha un altro significato: $f\colon A \to B$ è una funzione da $A$ a $B$. Tra due righe di una matrice, $R_2 \to R_2 - 3R_1$ dice che cosa si scrive al posto della riga $2$.`,
  },
  {
    code: "simbolo-derivata", group: "analisi", latex: r`f'(x)`, name: "Derivata", words: "' primo f primo y primo pendenza", lesson: "V2",
    body: r`$f'(x)$ si legge «$f$ primo di $x$»: è la derivata di $f$, cioè la pendenza del suo grafico in ogni punto. $f''(x)$, «$f$ secondo», è la derivata della derivata. In un'equazione differenziale $y'$ è la derivata della funzione $y$ che si cerca.`,
  },
  {
    code: "simbolo-integrale", group: "analisi", latex: r`\int`, name: "Integrale", words: "∫ dx primitiva area esse lunga", lesson: "V2", commands: [r`\int`],
    body: r`$$\int f(x)\,dx$$

si legge «integrale di $f(x)$ in $dx$»: è l'insieme delle funzioni che hanno come derivata $f$ (integrale **indefinito**). $dx$ dice qual è la variabile.

$$\int_a^b f(x)\,dx$$

è invece un numero (integrale **definito**, da $a$ a $b$): quando $f$ è positiva è l'area tra il suo grafico e l'asse $x$, da $x = a$ a $x = b$.`,
  },
  {
    code: "simbolo-asintotico", group: "analisi", latex: r`\sim`, name: "Asintotico a", words: "∼ ~ onda tilde equivalente asintotica", lesson: "V2", commands: [r`\sim`],
    body: r`$f(x) \sim g(x)$ per $x \to a$ si legge «$f$ è asintotica a $g$»: il rapporto $\dfrac{f(x)}{g(x)}$ tende a $1$, cioè vicino ad $a$ le due funzioni si comportano allo stesso modo. Per esempio $\sin x \sim x$ per $x \to 0$.`,
  },
  {
    code: "simbolo-unita-immaginaria", group: "analisi", latex: r`i`, name: "Unità immaginaria", words: "i numeri complessi radice di meno uno", lesson: "V2",
    body: r`È il numero complesso con $i^2 = -1$. Compare quando un'equazione di secondo grado ha $\Delta < 0$: $\lambda^2 + 9 = 0$ non ha soluzioni reali, ma ha le due soluzioni complesse $\lambda = \pm 3i$.`,
  },
  {
    code: "simbolo-lambda", group: "analisi", latex: r`\lambda`, name: "Lambda", words: "λ lettera greca equazione caratteristica", lesson: "V2", commands: [r`\lambda`],
    body: r`È una lettera greca. Nelle equazioni differenziali è l'incognita dell'**equazione caratteristica**, quella che si scrive mettendo $\lambda^2$ al posto di $y''$, $\lambda$ al posto di $y'$ e $1$ al posto di $y$: da $y'' - 5y' + 6y = 0$ viene $\lambda^2 - 5\lambda + 6 = 0$.`,
  },
  {
    code: "simbolo-matrice", group: "analisi", latex: r`\begin{pmatrix} \cdot & \cdot \\ \cdot & \cdot \end{pmatrix}`, name: "Matrice", words: "tabella di numeri righe colonne parentesi", lesson: "V3",
    body: r`Una **matrice** è una tabella di numeri, disposti per righe e colonne:

$$A = \begin{pmatrix} 1 & 2 \\ 0 & 3 \end{pmatrix}$$

Nella matrice completa di un sistema la linea verticale separa i coefficienti dai termini noti.`,
  },
  {
    code: "simbolo-determinante", group: "analisi", latex: r`\det A`, name: "Determinante", words: "det matrice quadrata", lesson: "V3", commands: [r`\det`],
    body: r`$\det A$ si legge «determinante di $A$»: è un numero che si calcola dagli elementi di una matrice quadrata, cioè con tante righe quante colonne. Per le matrici con due righe e due colonne:

$$\det \begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc$$`,
  },
  {
    code: "simbolo-scambio-righe", group: "analisi", latex: r`\leftrightarrow`, name: "Scambio di righe", words: "↔ doppia freccia sottile gauss", lesson: "V3", commands: [r`\leftrightarrow`],
    body: r`Nel metodo di Gauss $R_1 \leftrightarrow R_2$ vuol dire: scambia la riga $1$ con la riga $2$.`,
  },
];
