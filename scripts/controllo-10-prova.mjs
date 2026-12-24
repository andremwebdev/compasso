// Misura quanto la simulazione dell'app somiglia ai test veri (docs/controllo/parte-10.md). Uso, dalla
// cartella del repository:
//   node scripts/controllo-10-prova.mjs            200 prove dal seme 4001 (circa dieci secondi)
//   node scripts/controllo-10-prova.mjs 7001 50    50 prove dal seme 7001
// Accanto a ogni numero c'è quello dei quesiti ufficiali (Politest e due Test di autovalutazione),
// misurato a mano nella chat 10: qui dentro non c'è nessun testo dei loro quesiti.

import { loadTool } from "./carica-strumento.mjs";

const [first = 4001, exams = 200] = process.argv.slice(2).map(Number);
const { exportExam, exportExercise, selectGenerators } = await loadTool("esporta");
const { mostAlike } = await loadTool("setaccio");

const papers = [];
for (let k = 0; k < exams; k++) papers.push(await exportExam(first + k));
const all = papers.flat();
const optionsOf = (question) => question.opzioni.map((option) => option.testo);
const perPaper = (accept) => (all.filter(accept).length / exams).toFixed(1).replace(".", ",");
const line = (what, app, official) => console.log(`${what.padEnd(66)} ${String(app).padStart(8)}   ufficiali: ${official}`);

// ── Varietà ──
const types = papers.map((paper) => new Set(paper.map((question) => question.generatore)));
const shared = types.slice(1).reduce((sum, set, k) => sum + [...set].filter((code) => types[k].has(code)).length, 0) / (types.length - 1);
line("Tipi di quesito uguali tra una prova e la successiva, su 25", shared.toFixed(1).replace(".", ","), "6 (Test 1 e Test 2)");
const used = new Set(all.map((question) => question.generatore));
const generators = await selectGenerators(["V1"]);
line(`Generatori che escono almeno una volta, su ${generators.length}`, used.size, "—");

// ── Scegliere senza leggere la domanda ──
const LETTERS = "ABCDE";
const points = all.reduce((sum, question) => {
  const best = mostAlike(optionsOf(question));
  const hit = best.includes(LETTERS.indexOf(question.letteraGiusta)) ? 1 / best.length : 0;
  return sum + hit - 0.25 * (1 - hit);
}, 0);
line("Punti su 25 scegliendo l'opzione più simile alle altre", (points / exams).toFixed(1).replace(".", ","), "1,6");
const undecided = /non si può|non è possibile|servono altri dati|dipende dalle/i;
line("Quesiti per prova con «non si può dire» tra le opzioni", perPaper((question) => optionsOf(question).some((text) => undecided.test(text))), "0,2");
const interval = /\\infty|\\cup|\\emptyset|\\left[([]-?[^$,]*;[^$]*\\right[)\]]/;
line("Quesiti per prova con le opzioni scritte come intervalli", perPaper((question) => optionsOf(question).filter((text) => interval.test(text)).length >= 3), "0");

// ── Che cosa si chiede ──
const text = (question) => question.testo.replace(/\s+/g, " ");
line("Quesiti per prova con un parametro k", perPaper((question) => /\bk\b/.test(text(question)) && !/k\$ intero/.test(text(question))), "0,6 (0 nei due test)");
line("Quesiti per prova sul dominio di una funzione", perPaper((question) => /dominio (naturale )?di/.test(text(question))), "0,2 (0 nei due test)");
line("Quesiti per prova «quante soluzioni»", perPaper((question) => /Quante soluzioni|quanti valori|^L'equazione .* ha:$/.test(text(question))), "2,6");

// ── Opzioni che dicono la stessa cosa (V1.M15.A01: |b| = b e √(b²) = b) ──
/** «|E| = R» e «√(E²) = R» danno la stessa chiave; le altre opzioni danno null. */
function absoluteKey(option) {
  const plain = option.replace(/\\left|\\right|[$\s]/g, "");
  const match = /^\|(.+)\|=(.+)$/.exec(plain) ?? /^\\sqrt\{\(?([^()]+?)\)?\^\{2\}\}=(.+)$/.exec(plain);
  return match && `${match[1]}=${match[2]}`;
}
const [deductions] = await selectGenerators(["V1.M15.A01"]);
const doubles = Array.from({ length: 1000 }, (_, k) => optionsOf(exportExercise(deductions, 4, 7000 + k)).map(absoluteKey).filter(Boolean)).filter((keys) => new Set(keys).size < keys.length).length;
line("V1.M15.A01, livello 4: esercizi su 1000 con due opzioni equivalenti", doubles, "1 su 100 circa");
