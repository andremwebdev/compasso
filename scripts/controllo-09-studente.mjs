// Studenti finti: 60 giorni di Compasso con la schermata Oggi vera (docs/controllo/parte-09.md). Uso, dalla
// cartella del repository:
//   node scripts/controllo-09-studente.mjs                            undici studenti, tre semi: tabella delle misure (circa 7 minuti)
//   node scripts/controllo-09-studente.mjs medio bravo --semi 1       solo questi
//   node scripts/controllo-09-studente.mjs medio --diario --semi 1    che cosa ha proposto Oggi, giorno per giorno
//   node scripts/controllo-09-studente.mjs medio --giorni 160         più a lungo, fino alla fine del programma
//   node scripts/controllo-09-studente.mjs medio --varianti studiate,corretti    una modifica di prova, senza toccare l'app
//   node scripts/controllo-09-studente.mjs --difetti                  difetto per difetto, «C'È» o «non si vede più» (un minuto)
// Non cambia niente nel repository e non fa parte di `npm test`. La logica è in test/strumenti/controllo-09-*.ts.

import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { contentIndexDefine } from "./indice-contenuti.mjs";

// L'app legge la data locale del dispositivo: qui sempre quella italiana.
process.env.TZ = "Europe/Rome";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const OGGI = "src/app/schermate/Oggi.tsx";
const PLAN = "src/app/oggi/plan.ts";
/**
 * Modifiche di prova all'app, fatte solo in memoria mentre si compila: servono a dire ad Andrea che cosa
 * cambierebbe con ogni scelta (docs/controllo/parte-09.md, «Domande per Andrea»). Non sono le correzioni.
 */
const VARIANTS = {
  // Nelle scelte automatiche entrano solo le abilità con la lezione fatta, non solo i composti.
  studiate: [["src/app/programma.ts", "generator.parts === undefined || lessonCovered(generator.lesson, known)", "lessonCovered(generator.lesson, known)"]],
  // Flashcard: prima quelle già viste e scadute, poi le nuove.
  carte: [["src/dati/flashcards.ts", "return [...unseen, ...due];", "return [...due, ...unseen];"]],
  // Flashcard: prima quelle segnate «Non la sapevo» l'ultima volta, poi le nuove, poi le altre scadute.
  sbagliate: [["src/dati/flashcards.ts", "return [...unseen, ...due];", "const failed = (card: string): boolean => schedules.get(card)?.lastGrade === 0;\n  return [...due.filter(failed), ...unseen, ...due.filter((card) => !failed(card))];"]],
  // 40 minuti: 16 al ripasso, presi dagli esercizi sulla lezione e dai punti deboli.
  "ripasso-16": [[PLAN, "40: [8, 16, 9, 5, 2]", "40: [16, 16, 4, 2, 2]"]],
  // Con più di 15 abilità in scadenza oggi niente lezione nuova: il suo tempo va al ripasso.
  pausa: [
    [OGGI, "const lesson = track ? nextLessonOfTrack(track) : null;", "const lesson = track && eligibleGenerators(dueSkills(masteries.value, t).flatMap((m) => generatorOfSkill(m.skill) ?? [])).length <= 15 ? nextLessonOfTrack(track) : null;"],
    [PLAN, "[review, 0, exercises + lesson, weak, closing]", "[review + lesson, 0, exercises, weak, closing]"],
  ],
  // Punti deboli: un errore esce dopo tre risposte giuste di fila sulle abilità che lo prevedono.
  corretti: [[OGGI, "weakestErrors(attempts.value, new Date(), 3)", `weakestErrors(attempts.value, new Date(), 99)
    .filter((code) => {
      const declaring = new Set(generators.filter((g) => (g.errors as readonly string[]).includes(code)).map((g) => g.code as string));
      const last = attempts.value.findLastIndex((a) => a.error === code && !a.distraction);
      return attempts.value.slice(last + 1).filter((a) => a.outcome === "correct" && declaring.has(a.generator ?? "")).length < 3;
    })
    .slice(0, 3)`]],
  // Prima le lezioni delle abilità che escono nella simulazione del TOL (livello 4), poi le altre.
  "percorso-tol": [["src/app/programma.ts", "const started = candidates.find((lesson) => lessonProgress.value[lesson.code] !== undefined);", `const tol = (lesson: PlannedLesson): number => (generatorsOfLesson(lesson).some((generator) => generator.levels.includes(4)) ? 0 : 1);
  candidates.sort((a, b) => tol(a) - tol(b));
  const started = candidates.find((lesson) => lessonProgress.value[lesson.code] !== undefined);`]],
  // Solo quelle lezioni: finite, si passa ad allenarsi (da usare con «trascurate»).
  "solo-tol": [["src/app/programma.ts", "isWritten(lesson.code) && !lessonCovered(lesson.code, known)", "isWritten(lesson.code) && !lessonCovered(lesson.code, known) && generatorsOfLesson(lesson).some((generator) => generator.levels.includes(4))"]],
  // Senza lezione nuova: le abilità del binario già fatte, dalla più trascurata.
  trascurate: [[OGGI, "if (pool.length === 0) pool = eligibleGenerators((findVolume(track)?.modules ?? []).flatMap((m) => generatorsOfModule(m.code)));", `if (!lesson) {
    const last = (g: GeneratorInfo): string => masteries.value.get(g.skill)?.lastDate ?? "";
    pool = (findVolume(track)?.modules ?? []).flatMap((m) => generatorsOfModule(m.code)).filter((g) => lessonProgress.value[g.lesson]?.completed || masteries.value.has(g.skill)).sort((a, b) => last(a).localeCompare(last(b)));
  }`]],
};

/** Sostituisce i pezzi di codice delle varianti scelte mentre si compila; se un pezzo non c'è più, lo dice. */
const patch = (names) => ({
  name: "varianti",
  setup(builder) {
    const changes = names.flatMap((name) => VARIANTS[name] ?? (() => { throw new Error(`Variante sconosciuta: ${name}.`); })());
    for (const file of new Set(changes.map(([where]) => where))) {
      builder.onLoad({ filter: new RegExp(`${file.replaceAll(".", "\\.")}$`) }, async ({ path: where }) => {
        let contents = await readFile(where, "utf8");
        for (const [target, before, after] of changes) {
          if (target !== file) continue;
          if (contents.split(before).length !== 2) throw new Error(`${file}: il pezzo da cambiare non c'è (o c'è più volte): ${before}`);
          contents = contents.replace(before, () => after);
        }
        return { contents, loader: file.endsWith("x") ? "tsx" : "ts" };
      });
    }
  },
});

/** Compila lo strumento insieme all'app, prepara la pagina finta e l'orologio, carica tutti i moduli. */
export async function loadStudents(variants = []) {
  const result = await build({
    stdin: {
      contents: 'export * from "./test/strumenti/controllo-09-studente"; export * from "./test/strumenti/controllo-09-misure"; export { ensureModules } from "./src/moduli/caricamento"; export { moduleCodes } from "./src/moduli/index";',
      resolveDir: root, loader: "ts", sourcefile: "controllo-09.ts",
    },
    tsconfig: path.join(root, "tsconfig.json"), bundle: true, platform: "node", format: "esm", target: "node20", write: false, logLevel: "warning", packages: "external",
    loader: { ".md": "text", ".svg": "text" }, plugins: [patch(variants)],
    define: { __TARGET__: '"pc"', __CONTENT_INDEX__: await contentIndexDefine() },
  });
  const dir = path.join(root, "node_modules", ".cache", "compasso");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `controllo-09-${process.pid}.mjs`);
  await writeFile(file, result.outputFiles[0].text);
  const { window } = new JSDOM('<!doctype html><html lang="it"><body></body></html>', { url: "https://compasso.prova/" });
  Object.assign(globalThis, { window, document: window.document, history: window.history });
  try {
    const tool = await import(pathToFileURL(file).href);
    await tool.ensureModules(tool.moduleCodes);
    tool.clock.install();
    return tool;
  } finally {
    await rm(file, { force: true });
  }
}

// ───────────────────────────── riga di comando ─────────────────────────────

/** Una tabella con le misure sulle righe e gli studenti sulle colonne: la media dei semi. */
function table(byStudent) {
  const ids = [...byStudent.keys()];
  const names = Object.keys(byStudent.get(ids[0])[0]);
  const wide = Math.max(...names.map((name) => name.length));
  const cell = (values) => {
    const known = values.filter(Number.isFinite);
    if (known.length === 0) return "—";
    const mean = known.reduce((sum, value) => sum + value, 0) / known.length;
    return mean.toFixed(mean < 10 && !Number.isInteger(mean) ? 1 : 0).replace(".", ",");
  };
  const width = (id) => Math.max(id.length, 6) + 2;
  return [
    " ".repeat(wide) + ids.map((id) => id.padStart(width(id))).join(""),
    ...names.map((name) => name.padEnd(wide) + ids.map((id) => cell(byStudent.get(id).map((run) => run[name])).padStart(width(id))).join("")),
  ].join("\n");
}

async function main(args) {
  const take = (name) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? undefined : args.splice(at, 2)[1];
  };
  const flag = (name) => {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args.splice(at, 1).length === 1;
  };
  const seeds = (take("semi") ?? "1,2,3").split(",").map(Number);
  const days = take("giorni");
  const variants = (take("varianti") ?? "").split(",").filter(Boolean);
  const [wantDiary, wantDefects] = [flag("diario"), flag("difetti")];
  const unknown = args.find((arg) => arg.startsWith("--"));
  if (unknown) throw new Error(`Opzione sconosciuta: ${unknown} (ci sono --semi, --giorni, --varianti, --diario, --difetti).`);
  const tool = await loadStudents(variants);
  if (wantDefects) {
    let left = 0;
    for (const { code, title, there, seen } of tool.checks()) {
      if (there) left += 1;
      console.log(`${code}  ${there ? "C'È" : "non si vede più"}  ${title}: ${seen}`);
    }
    console.log(`\n${left} difetti ancora presenti.`);
    return;
  }
  const wanted = args.length > 0 ? args : tool.STUDENTS.map((student) => student.id).filter((id) => id !== "tutto-noto");
  const results = new Map();
  for (const id of wanted) {
    const student = tool.STUDENTS.find((profile) => profile.id === id);
    if (!student) throw new Error(`Studente sconosciuto: ${id} (ci sono ${tool.STUDENTS.map((profile) => profile.id).join(", ")}).`);
    const profile = days ? { ...student, days: Number(days) } : student;
    const runs = seeds.map((seed) => tool.simulate(profile, { seed, progress: (day) => process.stderr.write(`${id}, seme ${seed}, giorno ${day}   \r`) }));
    results.set(id, runs.map(tool.measures));
    if (wantDiary) for (const run of runs) console.log(`\n${student.name}, seme ${run.seed} (M01.A02·3 = abilità e livello; + giusta, − sbagliata, ? non lo so, ! lezione mai fatta)\n${tool.diary(run).join("\n")}`);
  }
  console.log(`\n${table(results)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
